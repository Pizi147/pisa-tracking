import { db } from '../db.ts';
import { conflict, nowIso } from '../util.ts';
import { LOAI_CUA_BANG, donViec } from '../worklist/giaoViec.ts';

/**
 * GHI ĐỂ ĐẢO (Q-RL2c, N24 ② "không khoá cứng") — thao tác ĐỔI TRẠNG THÁI (Kết thúc PA, Bỏ việc Trao đổi với PH / Phối hợp SOS, Duyệt / Từ chối ở Chờ duyệt)
 * chụp các dòng nó SỬA (trước + sau) và các dòng nó THÊM (sau) vào `ghi_dao` cùng giao dịch. Đảo = trả dòng sửa về "trước", xoá dòng thêm — CHỈ khi
 * mọi dòng hiện tại còn y như "sau" (không ai đổi tiếp, không id bị dùng lại); khác / mất → 409 nói rõ, không đảo nửa chừng.
 * Quyền kiểm ở nơi gọi, theo bản ghi HIỆN TẠI (như thao tác gốc).
 */
type Dong = Record<string, unknown>;
/** `xoa` (Hoàn tác Rút yêu cầu 25/11): dòng thao tác XOÁ — đảo chèn lại nguyên dòng (cả `id`), chỉ khi rowid còn trống. ponytail: bảng không có cột
 *  INTEGER PRIMARY KEY thì rowid chèn lại có thể khác — mới dùng cho `case_milestones` (có `id`). */
type Muc = { k: 'sua' | 'tao' | 'xoa'; bang: string; truoc: Dong[]; sau: Dong[] };

/** PC-GV-A: đọc nguyên dòng theo rowid, một câu mỗi 500 dòng (thay một câu mỗi dòng) — lưu / Hoàn tác phân công nhiều lớp chụp hàng chục dòng. */
function docTheoRowid(conn: any, bang: string, rowids: readonly unknown[]): Map<unknown, Dong> {
  const co = new Map<unknown, Dong>();
  for (let i = 0; i < rowids.length; i += 500) {
    const lo = rowids.slice(i, i + 500);
    for (const r of conn.prepare(`SELECT rowid AS __r, * FROM ${bang} WHERE rowid IN (${lo.map(() => '?').join(',')})`).all(...lo) as Dong[]) co.set(r.__r, r);
  }
  return co;
}

export class GhiDao {
  muc: Muc[] = [];
  constructor(private conn: any) {}
  /** Chụp NGUYÊN dòng sắp bị sửa (gọi TRƯỚC thao tác). Trả dòng đã đọc. */
  sua(bang: string, dieuKien: string, ...args: unknown[]): Dong[] {
    const r = this.conn.prepare(`SELECT rowid AS __r, * FROM ${bang} WHERE ${dieuKien}`).all(...args) as Dong[];
    this.suaDong(bang, r);
    return r;
  }
  /** Như `sua` nhưng dòng đã đọc sẵn (lưu nhiều lớp đọc một lần cho cả lô): mỗi dòng phải có `__r` và đúng thứ tự cột `rowid AS __r, *`. */
  suaDong(bang: string, truoc: Dong[]): void {
    if (!truoc.length) return;
    /* PC-GV-A: cùng bảng → gộp vào MỘT mục (chụp / so / đảo theo lô một câu mỗi bảng); dòng đã chụp giữ bản chụp ĐẦU (đúng "trước"). */
    const cu = this.muc.find((m) => m.k === 'sua' && m.bang === bang);
    if (!cu) { this.muc.push({ k: 'sua', bang, truoc, sau: [] }); return; }
    const co = new Set(cu.truoc.map((d) => d.__r));
    cu.truoc.push(...truoc.filter((d) => !co.has(d.__r)));
  }
  /** Chụp NGUYÊN dòng sắp bị XOÁ (gọi TRƯỚC thao tác) — đảo chèn lại. */
  xoa(bang: string, dieuKien: string, ...args: unknown[]): void {
    const truoc = this.conn.prepare(`SELECT rowid AS __r, * FROM ${bang} WHERE ${dieuKien}`).all(...args) as Dong[];
    if (truoc.length) this.muc.push({ k: 'xoa', bang, truoc, sau: [] });
  }
  /** Chạy `fn`; dòng MỚI xuất hiện trong `bang WHERE dieuKien` ghi là "thêm" (đảo xoá đi). */
  theoDoi<T>(bang: string, dieuKien: string, args: unknown[], fn: () => T): T {
    const co = new Set((this.conn.prepare(`SELECT rowid AS r FROM ${bang} WHERE ${dieuKien}`).all(...args) as any[]).map((x) => x.r));
    const kq = fn();
    const moi = (this.conn.prepare(`SELECT rowid AS __r FROM ${bang} WHERE ${dieuKien}`).all(...args) as Dong[]).filter((x) => !co.has(x.__r));
    if (moi.length) this.muc.push({ k: 'tao', bang, truoc: moi, sau: [] });
    return kq;
  }
  /** Đã chụp "sau" (`chotBo`) — `luuGhiDao` khỏi đọc lại. */
  private daChot = false;
  /** Chụp trạng thái SAU thao tác của mọi dòng đã ghi (gọi SAU thao tác, trước khi lưu). */
  chot(): void {
    if (this.daChot) return;
    for (const m of this.muc) {
      const co = docTheoRowid(this.conn, m.bang, m.truoc.map((d) => d.__r));
      m.sau = m.truoc.map((d) => co.get(d.__r) ?? { __r: d.__r, __mat: 1 });
    }
  }
  /** PC-GV-A: bỏ dòng "sửa" của `bang` mà thao tác KHÔNG đổi (chụp rộng trước khi biết dòng nào bị ghi) — Hoàn tác không bị chặn bởi dòng không liên quan. */
  boKhongDoi(bang: string): void {
    for (const m of this.muc) {
      if (m.k !== 'sua' || m.bang !== bang) continue;
      const co = docTheoRowid(this.conn, bang, m.truoc.map((d) => d.__r));
      m.truoc = m.truoc.filter((d) => JSON.stringify(d) !== JSON.stringify(co.get(d.__r)));
    }
    this.muc = this.muc.filter((m) => m.truoc.length);
  }
  /**
   * PTA 03/12 việc 3: `boKhongDoi` (mọi bảng `boBang`) + `chot` trong MỘT lần đọc mỗi mục (trước: đọc hai lần). Gọi khi thao tác đã ghi XONG, ngay trước `luuGhiDao`
   * (không còn ghi gì giữa hai bước — có thì bản chụp cũ, Hoàn tác báo 409 chứ không đảo sai).
   */
  chotBo(boBang: ReadonlySet<string>): void {
    for (const m of this.muc) {
      const co = docTheoRowid(this.conn, m.bang, m.truoc.map((d) => d.__r));
      if (m.k === 'sua' && boBang.has(m.bang)) m.truoc = m.truoc.filter((d) => JSON.stringify(d) !== JSON.stringify(co.get(d.__r)));
      m.sau = m.truoc.map((d) => co.get(d.__r) ?? { __r: d.__r, __mat: 1 });
    }
    this.muc = this.muc.filter((m) => m.truoc.length);
    this.daChot = true;
  }
  /** Có ghi gì không (thao tác không đổi dòng nào thì khỏi lưu). */
  get rong() { return !this.muc.length; }
}

/** R2 (rà 24/11): Hoàn tác "ngay sau lưu" của thao tác nhiều dòng (xếp lịch lô, thêm HV) — trong chừng này phút sau lưu; quá → 409, sửa từng mục. */
export const HOAN_TAC_PHUT = 15;

/** Một nhóm dòng cần chụp: `sua` chụp dòng có sẵn · `them` theo dõi dòng mới · `ca` cả hai. Bảng cha trước bảng con (đảo xoá dòng thêm con trước). */
export type DongChup = { bang: string; dk: string; args: unknown[]; k: 'sua' | 'them' | 'ca' };

/**
 * Chạy `fn` có chụp nhóm `ds` vào `g` (PTA 03/12 việc 3 — gom câu): nhóm `sua` / `ca` đọc nguyên dòng trước (một câu mỗi nhóm); rowid của nhóm `them` / `ca`
 * trước + sau đọc GỘP — MỘT câu UNION ALL mỗi lần (trước: hai câu mỗi nhóm); nhóm `ca` lấy rowid "trước" từ lần đọc nguyên dòng. Dòng mới ghi "tao" theo thứ tự `ds`.
 */
export function chupQuanh<T>(conn: any, g: GhiDao, ds: readonly DongChup[], fn: () => T): T {
  const truoc = new Map<number, Set<unknown>>();
  ds.forEach((d, i) => {
    if (d.k === 'them') return;
    const r = g.sua(d.bang, d.dk, ...d.args);
    if (d.k === 'ca') truoc.set(i, new Set(r.map((x) => x.__r)));
  });
  const theo = ds.flatMap((d, i) => (d.k === 'sua' ? [] : [i]));
  const rowid = (chi: readonly number[]) => {
    const m = new Map(chi.map((i) => [i, new Set<unknown>()]));
    if (chi.length) {
      for (const x of conn.prepare(chi.map((i) => `SELECT ${i} AS __i, rowid AS __r FROM ${ds[i].bang} WHERE ${ds[i].dk}`).join(' UNION ALL '))
        .all(...chi.flatMap((i) => ds[i].args)) as { __i: number; __r: unknown }[]) m.get(x.__i)!.add(x.__r);
    }
    return m;
  };
  for (const [i, s] of rowid(theo.filter((i) => ds[i].k === 'them'))) truoc.set(i, s);
  const kq = fn();
  const sau = rowid(theo);
  for (const i of theo) {
    const moi = [...sau.get(i)!].filter((r) => !truoc.get(i)!.has(r));
    if (moi.length) g.muc.push({ k: 'tao', bang: ds[i].bang, truoc: moi.map((r) => ({ __r: r })), sau: [] });
  }
  return kq;
}

/** R2: chạy `fn` có chụp các nhóm `ds` (như `chuyenNgayCoHoanTac`) — dòng `sua` mà `fn` không đổi bị bỏ khỏi bản chụp; "sau" chụp luôn (nơi gọi lưu ngay). */
export function chayCoChup<T>(conn: any, ds: readonly DongChup[], fn: () => T): { kq: T; g: GhiDao } {
  const g = new GhiDao(conn);
  const kq = chupQuanh(conn, g, ds, fn);
  g.chotBo(new Set(ds.filter((d) => d.k !== 'them').map((d) => d.bang)));
  return { kq, g };
}

/** Lưu một bản ghi đảo (cùng giao dịch, NGAY SAU thao tác — tự chụp trạng thái sau). Trả id. */
export function luuGhiDao(conn: any, o: { loai: string; bang: string; id: number; nguoi: number | null; ghi: GhiDao }): number {
  o.ghi.chot();
  return Number(conn.prepare(`INSERT INTO ghi_dao (loai, bang, doi_tuong_id, du_lieu, nguoi, luc) VALUES (?, ?, ?, ?, ?, ?)`)
    .run(o.loai, o.bang, o.id, JSON.stringify(o.ghi.muc), o.nguoi, nowIso()).lastInsertRowid);
}

export type BanGhiDao = { id: number; loai: string; bang: string; doi_tuong_id: number; du_lieu: string; nguoi: number | null; luc: string; dao_luc: string | null };
/** Bản ghi đảo MỚI NHẤT chưa đảo của một đối tượng + loại thao tác (null = không có). */
export function timGhiDao(conn: any, loai: string, bang: string, id: number): BanGhiDao | null {
  return (conn.prepare(`SELECT * FROM ghi_dao WHERE loai = ? AND bang = ? AND doi_tuong_id = ? AND dao_luc IS NULL ORDER BY id DESC LIMIT 1`)
    .get(loai, bang, id) as BanGhiDao | undefined) ?? null;
}

/** Cột thay đổi mà KHÔNG phải thay đổi nghiệp vụ — bỏ qua khi so "còn đúng sau": người nhận đọc chuông (`read_at`) không chặn Hoàn tác. */
const BO_QUA: Record<string, readonly string[]> = { notifications: ['read_at'] };
const boQua = (bang: string, d: Dong | undefined): Dong | undefined => {
  const cot = BO_QUA[bang];
  if (!d || !cot) return d;
  const x = { ...d };
  for (const c of cot) delete x[c];
  return x;
};
const KHAC = (bang: string) => `Không hoàn tác được: đã có thay đổi sau thao tác này (${bang}) — sửa trực tiếp ở màn đó.`;
const giongNhau = (a: Dong | undefined, b: Dong) => !!a && JSON.stringify(a) === JSON.stringify(b);

/**
 * ĐẢO một bản ghi (trong giao dịch của nơi gọi). Mọi dòng hiện tại phải còn đúng "sau" — kiểm HẾT trước khi ghi gì; rồi xoá dòng thêm, trả dòng sửa.
 * Mỗi câu ghi phải đổi đúng số dòng của nó (thiếu → 409); đọc / xoá theo lô (PC-GV-A). Đánh dấu bản ghi đã đảo.
 */
export function daoLai(conn: any, g: BanGhiDao, nguoi: number): void {
  if (g.dao_luc) throw conflict('Thao tác này đã được hoàn tác.');
  const muc = JSON.parse(g.du_lieu) as Muc[];
  for (const m of muc) {
    const co = docTheoRowid(conn, m.bang, m.sau.map((s) => s.__r));
    for (const s of m.sau) {
      if (m.k === 'xoa') { if (co.has(s.__r)) throw conflict(KHAC(m.bang)); continue; }   // dòng đã xoá: rowid phải còn trống
      if (s.__mat) throw conflict(KHAC(m.bang));   // dòng đã mất ngay lúc chốt (không đảo được)
      if (!giongNhau(boQua(m.bang, co.get(s.__r)), boQua(m.bang, s)!)) throw conflict(KHAC(m.bang));
    }
  }
  for (const m of [...muc].reverse()) {
    if (m.k === 'tao') {
      for (let i = 0; i < m.truoc.length; i += 500) {
        const lo = m.truoc.slice(i, i + 500).map((d) => d.__r);
        if (conn.prepare(`DELETE FROM ${m.bang} WHERE rowid IN (${lo.map(() => '?').join(',')})`).run(...lo).changes !== lo.length) throw conflict(KHAC(m.bang));
        /* GV-1 (rà PTA A): dòng VIỆC vừa xoá (Hoàn tác duyệt…) → dọn người theo dõi / lịch sử giao / hạn — id được dùng lại. */
        const loai = LOAI_CUA_BANG[m.bang];
        if (loai) donViec(loai, lo.map(Number));
      }
      continue;
    }
    if (m.k === 'xoa') {
      for (const d of m.truoc) {
        const cot = Object.keys(d).filter((c) => c !== '__r');
        conn.prepare(`INSERT INTO ${m.bang} (${cot.join(', ')}) VALUES (${cot.map(() => '?').join(', ')})`).run(...cot.map((c) => d[c]));
      }
      continue;
    }
    for (const [i, d] of m.truoc.entries()) {
      /* Dòng thao tác không đổi (chụp rộng) — hiện tại đã đúng "sau" = "trước", khỏi ghi. */
      if (JSON.stringify(d) === JSON.stringify(m.sau[i])) continue;
      const cot = Object.keys(d).filter((c) => c !== '__r');
      if (!conn.prepare(`UPDATE ${m.bang} SET ${cot.map((c) => `${c} = ?`).join(', ')} WHERE rowid = ?`).run(...cot.map((c) => d[c]), d.__r).changes) {
        throw conflict(KHAC(m.bang));
      }
    }
  }
  conn.prepare('UPDATE ghi_dao SET dao_luc = ?, dao_boi = ? WHERE id = ? AND dao_luc IS NULL').run(nowIso(), nguoi, g.id);
}

/** Có thể đảo không (để web hiện nút): còn bản ghi + mọi dòng còn đúng "sau". Không ném. */
export function daoDuoc(g: BanGhiDao | null): boolean {
  if (!g || g.dao_luc) return false;
  const conn = db();
  return (JSON.parse(g.du_lieu) as Muc[]).every((m) => {
    const co = docTheoRowid(conn, m.bang, m.sau.map((s) => s.__r));
    return m.sau.every((s) => m.k === 'xoa' ? !co.has(s.__r) : !s.__mat && giongNhau(boQua(m.bang, co.get(s.__r)), boQua(m.bang, s)!));
  });
}

/** Giữ bản ghi đảo `GIU_NGAY_DAO` ngày (như thùng rác) — cron thứ Hai xoá bản ghi cũ hơn (đã đảo hay chưa); Huỷ quyết định vốn chỉ trong ngày. */
export const GIU_NGAY_DAO = 30;
export function donGhiDao(homNayIso = nowIso()): number {
  const moc = new Date(Date.parse(homNayIso) - GIU_NGAY_DAO * 86_400_000).toISOString();
  return db().prepare('DELETE FROM ghi_dao WHERE luc < ?').run(moc).changes as number;
}
