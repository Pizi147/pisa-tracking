import { db, docTruocGhi } from '../db.ts';
import { boDongLuot } from '../classes/tinLuotChuyen.ts';
import { conflict, loi, nowIso } from '../util.ts';
import { demLaiNhanCase, tinNhanCaseCua } from '../cases/tinNhanCase.ts';
import { LOAI_CUA_BANG, donViec } from '../worklist/giaoViec.ts';
import { xoaTepSauGiaoDich } from './attachments.ts';
import { dienKy4TuanBanChup } from '../migrate/prDot35Pa4Tuan.ts';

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

/** 43b: tin "Nhận Case · n HV" đếm lại sau khi đảo (`demLaiNhanCase`), không chụp — HV khác sang cùng ngày không chặn Hoàn tác. */
const loc = (bang: string, dk: string) => (bang === 'notifications' ? `(${dk}) AND dedup_key NOT GLOB 'nhan_case:*'` : dk);
/* `mot`: chụp trước thao tác, dùng một lần (db.ts `docKhiMo`). */
const CHUP = (bang: string, dk: string) => `SELECT rowid AS __r, * FROM ${bang} WHERE ${loc(bang, dk)} /* mot */`;
const ROWID = (bang: string, dk: string) => `SELECT rowid AS r FROM ${bang} WHERE ${loc(bang, dk)} /* mot */`;
const ROWID_SAU = (bang: string, dk: string) => `SELECT rowid AS __r FROM ${bang} WHERE ${loc(bang, dk)}`;

export class GhiDao {
  muc: Muc[] = [];
  constructor(private conn: any) {}
  /** Các câu mà `sua` / `xoa` / `theoDoi` sắp hỏi, để khai cho `docKhiMo`. */
  cauCho(ds: readonly DongChup[]): (() => unknown)[] {
    return ds.flatMap((d) => [...(d.k !== 'them' ? [() => this.conn.prepare(CHUP(d.bang, d.dk)).all(...d.args)] : []),
      ...(d.k !== 'sua' ? [() => this.conn.prepare(ROWID(d.bang, d.dk)).all(...d.args)] : [])]);
  }
  /** Đợt 21: gửi trước, một lượt, các câu ấy (`docTruocGhi`, db.ts). */
  docCho(ds: readonly DongChup[]): void { docTruocGhi(this.cauCho(ds), true); }
  /** Đợt 21: như trên cho lần hỏi SAU thao tác của `theoDoi`. */
  docChoSau(ds: readonly Pick<DongChup, 'bang' | 'dk' | 'args'>[]): void {
    docTruocGhi(ds.map((d) => () => this.conn.prepare(ROWID_SAU(d.bang, d.dk)).all(...d.args)), true);
  }
  /** Đợt 21: đọc lại các dòng đã chụp, mọi bảng một lượt. */
  private docChoSo(): void { if (this.muc.length > 1) docTruocGhi(this.muc.map((m) => () => docTheoRowid(this.conn, m.bang, m.truoc.map((d) => d.__r))), true); }
  /** Chụp NGUYÊN dòng sắp bị sửa (gọi TRƯỚC thao tác). */
  sua(bang: string, dieuKien: string, ...args: unknown[]): void {
    this.suaDong(bang, this.conn.prepare(CHUP(bang, dieuKien)).all(...args) as Dong[]);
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
    const truoc = this.conn.prepare(CHUP(bang, dieuKien)).all(...args) as Dong[];
    if (truoc.length) this.muc.push({ k: 'xoa', bang, truoc, sau: [] });
  }
  /** Chạy `fn`; dòng MỚI xuất hiện trong `bang WHERE dieuKien` ghi là "thêm" (đảo xoá đi). */
  theoDoi<T>(bang: string, dieuKien: string, args: unknown[], fn: () => T): T {
    const co = new Set((this.conn.prepare(ROWID(bang, dieuKien)).all(...args) as any[]).map((x) => x.r));
    /* Đợt 24a: dòng đã chụp "xoá" mà `fn` xoá rồi thêm lại thì SQLite cấp lại đúng rowid đó → vẫn là dòng MỚI (không thì Hoàn tác bị từ chối oan). */
    for (const m of this.muc) if (m.k === 'xoa' && m.bang === bang) for (const d of m.truoc) co.delete(d.__r);
    const kq = fn();
    const moi = (this.conn.prepare(ROWID_SAU(bang, dieuKien)).all(...args) as Dong[]).filter((x) => !co.has(x.__r));
    if (moi.length) this.muc.push({ k: 'tao', bang, truoc: moi, sau: [] });
    return kq;
  }
  /** Chụp trạng thái SAU thao tác của mọi dòng đã ghi (gọi SAU thao tác, trước khi lưu). */
  chot(): void {
    this.docChoSo();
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
  /** PR-54 (N273 23): chụp rộng thao tác vừa sửa vừa xoá (gọi SAU thao tác) — dòng "sửa" đã mất thành "xoá" (đảo chèn lại, sau cùng); dòng "xoá" còn nguyên thì bỏ. `bang`: chỉ bảng đó (mỗi nhóm một câu đọc). */
  xoaThat(bang?: string): void {
    this.docChoSo();   // `boKhongDoi` sau đó hỏi cùng các câu này
    const mat: Muc[] = [], tao = rowidTao(this.muc);
    for (const m of this.muc) {
      if (m.k === 'tao' || (bang && m.bang !== bang)) continue;
      const co = docTheoRowid(this.conn, m.bang, m.truoc.map((d) => d.__r));
      /* rowid đang có mà là dòng thao tác vừa TẠO (SQLite dùng lại rowid vừa xoá) → dòng cũ vẫn là đã mất. */
      const con = (d: Dong) => co.has(d.__r) && !tao.has(`${m.bang}:${d.__r}`);
      if (m.k === 'xoa') { m.truoc = m.truoc.filter((d) => !con(d)); continue; }
      const het = m.truoc.filter((d) => !con(d));
      if (het.length) { m.truoc = m.truoc.filter(con); mat.push({ k: 'xoa', bang: m.bang, truoc: het, sau: [] }); }
    }
    this.muc = [...mat, ...this.muc].filter((m) => m.truoc.length);
  }
  /** Đợt 53c: gộp các bản chụp ĐÃ `chot` của nhiều HV thành một, mỗi (kiểu, bảng) một mục; `bang` = thứ tự bảng lúc chụp (cha trước con). */
  static gop(conn: any, ds: readonly GhiDao[], bang: readonly string[]): GhiDao {
    const g = new GhiDao(conn), muc = ds.flatMap((x) => x.muc);
    for (const k of ['xoa', 'sua', 'tao'] as const) for (const b of new Set(bang)) {
      const cung = muc.filter((m) => m.k === k && m.bang === b);
      if (cung.length) g.muc.push({ k, bang: b, truoc: cung.flatMap((m) => m.truoc), sau: cung.flatMap((m) => m.sau) });
    }
    return g;
  }
  /** Có ghi gì không (thao tác không đổi dòng nào thì khỏi lưu). */
  get rong() { return !this.muc.length; }
}

/** R2 (rà 24/11): Hoàn tác "ngay sau lưu" của thao tác nhiều dòng (xếp lịch lô, thêm HV) — trong chừng này phút sau lưu; quá → 409, sửa từng mục. */
export const HOAN_TAC_PHUT = 15;

/** Một nhóm dòng cần chụp: `sua` chụp dòng có sẵn · `them` theo dõi dòng mới · `ca` cả hai. Bảng cha trước bảng con (đảo xoá dòng thêm con trước). */
export type DongChup = { bang: string; dk: string; args: unknown[]; k: 'sua' | 'them' | 'ca' };

/** R2: chạy `fn` có chụp các nhóm `ds` (như `chuyenNgayCoHoanTac`) — dòng `sua` mà `fn` không đổi bị bỏ khỏi bản chụp. */
export function chayCoChup<T>(conn: any, ds: readonly DongChup[], fn: () => T): { kq: T; g: GhiDao } {
  const g = new GhiDao(conn);
  const theo = ds.filter((d) => d.k !== 'sua');
  g.docCho(ds);
  for (const d of ds) if (d.k !== 'them') g.sua(d.bang, d.dk, ...d.args);
  const kq = theo.reduce<() => T>((f, d) => () => g.theoDoi(d.bang, d.dk, d.args, f), () => { const r = fn(); g.docChoSau(theo); return r; })();
  for (const b of ['viec_theo_doi', 'notifications', 'viec_han_lan']) g.xoaThat(b);   // PR-84, Đợt 32e: như `chuyenNgayCoHoanTac`
  for (const b of new Set(ds.filter((d) => d.k !== 'them').map((d) => d.bang))) g.boKhongDoi(b);
  return { kq, g };
}

/** Sổ đi theo việc (người theo dõi, hạn, chuông…): đảo phải xoá chúng TRƯỚC việc — `donViec` dọn theo việc, xoá sau thì thiếu dòng. */
const SO_PHU = /^(viec_(theo_doi|giao_lan|han_lan|mo_ta|ten|ket_qua|khan|binh_luan)|task_\w+|notifications)$/;

/** Câu đọc của `chupKhac` trước thao tác, để khai cho `docKhiMo`. */
export const docChupKhac = (conn: any, d: DongChup): Dong[] => conn.prepare(CHUP(d.bang, d.dk)).all(...d.args) as Dong[];
/**
 * N279 ⑦: như `chayCoChup` nhưng tự SO trước | sau thay vì khai từng kiểu ghi — dùng khi `fn` đi nhiều đường (Huỷ quyết định: mỗi loại một đường đảo). Mỗi nhóm hai câu đọc:
 * dòng đổi → "sửa", dòng mất → "xoá", dòng mới → "thêm" (nhóm khai `sua` thì không tính dòng mới). Điều kiện `dk` phải BỀN qua `fn` (theo khoá, không theo trạng thái) — dòng
 * cũ mà sau `fn` mới khớp sẽ bị coi là dòng mới và bị XOÁ lúc đảo; không chắc thì khai `sua`.
 */
export function chupKhac<T>(conn: any, ds: readonly DongChup[], fn: () => T): { kq: T; g: GhiDao } {
  const doc = (d: DongChup) => docChupKhac(conn, d);
  docTruocGhi(ds.map((d) => () => doc(d)), true);
  const truoc = new Map<string, Map<unknown, Dong>>();
  for (const d of [...ds.filter((x) => !SO_PHU.test(x.bang)), ...ds.filter((x) => SO_PHU.test(x.bang))]) {
    if (!truoc.has(d.bang)) truoc.set(d.bang, new Map());
    for (const r of doc(d)) truoc.get(d.bang)!.set(r.__r, r);
  }
  const kq = fn();
  const tao: Muc[] = [], sua: Muc[] = [], xoa: Muc[] = [];
  docTruocGhi([...[...truoc].map(([bang, cu]) => () => docTheoRowid(conn, bang, [...cu.keys()])), ...ds.filter((d) => d.k !== 'sua').map((d) => () => doc(d))], true);
  for (const [bang, cu] of truoc) {
    const nay = docTheoRowid(conn, bang, [...cu.keys()]);
    const moi = new Map<unknown, Dong>();
    for (const d of ds) if (d.bang === bang && d.k !== 'sua') for (const r of doc(d)) if (!cu.has(r.__r)) moi.set(r.__r, r);
    const het = [...cu.values()];
    /* N555: tin gỡ rồi tin khác dùng lại đúng rowid → gỡ + thêm, không phải "sửa" (tin thêm sau đó bị gộp, gỡ thì Hoàn tác vẫn chạy). Đợt 76a: người theo dõi của việc vừa gỡ, việc mới dùng lại đúng số, cũng vậy. */
    const laDong = (r: Dong) => (bang === 'notifications' ? r.dedup_key : bang === 'viec_theo_doi' ? `${r.loai}|${r.ref_id}|${r.user_id}` : null);
    const thay = new Set(het.filter((r) => nay.has(r.__r) && laDong(nay.get(r.__r)!) !== laDong(r)).map((r) => r.__r));
    for (const r of thay) { moi.set(r, nay.get(r)!); nay.delete(r); }
    /* Kèm sẵn "sau" (vừa đọc ở trên): nơi gọi không ghi gì thêm thì lưu `daChot`, khỏi đọc lại; không thì `chot` ghi đè. */
    const doi = het.filter((r) => nay.has(r.__r) && JSON.stringify(r) !== JSON.stringify(nay.get(r.__r))), mat = het.filter((r) => !nay.has(r.__r));
    tao.push({ k: 'tao', bang, truoc: [...moi.values()], sau: [...moi.values()] });
    sua.push({ k: 'sua', bang, truoc: doi, sau: doi.map((r) => nay.get(r.__r)!) });
    xoa.push({ k: 'xoa', bang, truoc: mat, sau: mat.map((r) => ({ __r: r.__r, __mat: 1 })) });
  }
  const g = new GhiDao(conn);
  /* N434: việc chính SOS (`viec_sos_cha`) chèn lại TRƯỚC khi trả các bước — bước về "đã bỏ / xong" thì trigger tự khép sinh đúng dòng đó, trùng khoá. */
  const laCha = (m: Muc) => m.bang === 'viec_sos_cha';
  g.muc = [...xoa.filter((m) => !laCha(m)).reverse(), ...sua, ...xoa.filter(laCha), ...tao].filter((m) => m.truoc.length);   // `daoLai` đi ngược: xoá dòng thêm (con trước cha) → trả dòng sửa → chèn lại dòng mất (cha trước con)
  return { kq, g };
}

/** Lưu một bản ghi đảo (cùng giao dịch, NGAY SAU thao tác — tự chụp trạng thái sau). Trả id. */
export function luuGhiDao(conn: any, o: { loai: string; bang: string; id: number; nguoi: number | null; ghi: GhiDao; /** Đã `chot` trong giao dịch của từng HV (Đợt 53c). */ daChot?: boolean }): number {
  if (!o.daChot) o.ghi.chot();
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
const BO_QUA: Record<string, readonly string[]> = { notifications: ['read_at', 'danh_dau'] };
const boQua = (bang: string, d: Dong | undefined): Dong | undefined => {
  const cot = BO_QUA[bang];
  if (!d || !cot) return d;
  const x = { ...d };
  for (const c of cot) delete x[c];
  return x;
};
/**
 * Đợt 69: mã bậc của lần xử lý đi theo lộ trình (trigger `trg_lo_trinh_rf_bac`, migrate), không thao tác nào khác đổi nó → bản chụp không so và không trả lại hai cột này: HV sang / rời RF
 * sau quyết định thì vẫn đảo được, mã giữ theo lộ trình bây giờ. Dòng đã XOÁ thì cần đủ cột để chèn lại.
 */
const docMuc = (g: BanGhiDao): Muc[] => (JSON.parse(g.du_lieu) as Muc[]).map((m) => {
  if (m.bang !== 'discipline_measures' || m.k === 'xoa') return m;
  const bo = ({ kind: _k, kind_goc: _g, ...d }: Dong) => d;
  return { ...m, truoc: m.truoc.map(bo), sau: m.sau.map(bo) };
});
export const DA_DOI_SAU = 'Không hoàn tác được: đã có thay đổi sau thao tác này — sửa trực tiếp ở màn đó.';
/**
 * PR-09 (B1-18, B4-10): câu 409 nói TÊN HV của dòng đã bị đổi — không lộ tên bảng dữ liệu. Tên tìm từ dòng chụp: `students.id` · `student_id` · `cycle_id` (lộ trình)
 * · `attempt_id` (lượt). Một câu, chỉ khi chặn. Không tìm được → câu không tên.
 */
function KHAC(bang: string, d: Dong | undefined) {
  const so = (k: string) => (d && typeof d[k] === 'number' ? d[k] : null);
  const ten = d ? (db().prepare(`SELECT full_name AS t FROM students WHERE id = COALESCE(?1, (SELECT student_id FROM learning_cycles WHERE id = COALESCE(?2,
      (SELECT cycle_id FROM assessment_attempts WHERE id = ?3))))`).get(bang === 'students' ? so('id') : so('student_id'), so('cycle_id'), so('attempt_id')) as { t: string } | undefined)?.t : undefined;
  return ten ? loi(409, 'Không hoàn tác được: {ten} đã có thay đổi sau thao tác này — sửa trực tiếp ở màn đó.', { ten })
    : loi(409, DA_DOI_SAU);
}
/** Dòng đủ cột để tìm tên: "trước" (sửa, xoá) đè bằng "sau" khi còn (thêm chỉ có rowid ở "trước"). */
const dongDu = (m: Muc, i: number): Dong | undefined => (m.sau[i] && !m.sau[i].__mat ? { ...m.truoc[i], ...m.sau[i] } : m.truoc[i]);
/** Chỉ so các cột có trong bản chụp `b`: cột thêm ở lần lên bản sau (Đợt 35a) không phải ai đó đã sửa. */
const giongNhau = (a: Dong | undefined, b: Dong) => !!a && JSON.stringify(Object.fromEntries(Object.keys(b).map((k) => [k, a[k]]))) === JSON.stringify(b);

/** SQLite dùng lại rowid lớn nhất vừa xoá: dòng CHÍNH thao tác này tạo sau đó có thể nằm đúng rowid dòng đã xoá — đảo xoá dòng tạo trước rồi mới chèn lại,
 *  không phải xung đột (`bang:rowid`). */
const rowidTao = (muc: readonly Muc[]) => new Set(muc.filter((m) => m.k === 'tao').flatMap((m) => m.truoc.map((d) => `${m.bang}:${d.__r}`)));

/** PR-84: bảng không nơi nào trỏ vào `id`, dòng khác hay thêm → id của dòng đã xoá bị dùng lại KHÔNG phải xung đột: đảo chèn lại với id mới. */
const ID_TU_DO = new Set(['viec_theo_doi', 'notifications', 'viec_binh_luan_cam_xuc', 'viec_han_lan', 'viec_han_gio',   // N360, Đợt 37c: bảng không cột id, rowid do SQLite cấp lại
  'attempt_skill_skips',   // Đợt 35d: bảng bỏ môn cũ, đọc theo (lượt, môn); id vừa trống có thể đã cấp cho HV khác
  'attachments',   // Đợt 76a: tệp của đề xuất đã rút; nơi trỏ tới số tệp (`bang_chung` của thẻ) sửa theo sau khi đảo (`traBangChung`)
  'measure_violations',   // Đợt 83b: đọc theo (lần xử lý, vi phạm), không cột id; rowid vừa trống có thể đã cấp cho HV khác
  'lo_trinh_nhap']);   // Đợt 61: nháp đọc theo (HV, lớp); chốt xong Head lưu nháp HV khác là dùng lại id vừa trống
/** Dòng đã xoá chèn lại được không: id còn trống hoặc id tự do. `viec_han_lan`: id do dòng mới của CHÍNH việc đó dùng thì vẫn là xung đột (Đợt 32e). */
const chenLaiDuoc = (m: Muc, i: number, nay: Dong | undefined) => !nay || (ID_TU_DO.has(m.bang) && !(m.bang === 'viec_han_lan' && nay.viec_id === m.truoc[i].viec_id));

/** Đợt 25b (Q8): tin thao tác này gửi mà sau đó đã gỡ hoặc gộp vào tin của lượt sau — không chặn Hoàn tác; dòng của nó trong tin gộp gỡ theo khoá. */
const tinDaGo = (m: Muc, s: Dong, nay: Dong | undefined) => m.k === 'tao' && m.bang === 'notifications' && nay?.dedup_key !== s.dedup_key;

/** N629: tin "HV vắng" đã đổi tiếp (HV vắng thêm, bớt một kỹ năng) thì không chặn Hoàn tác, để nguyên dòng đó: nơi gọi tính lại từ dấu vắng (`capNhatTinVang`). */
const tinTuTinh = (m: Muc, s: Dong, nay: Dong | undefined) => m.bang === 'notifications' && /^vang_lop:/.test(String(s.dedup_key)) && !giongNhau(boQua(m.bang, nay), boQua(m.bang, s)!);

/** Bảng việc / Case → loại của nó ở bình luận, kết quả, mô tả và ở tệp. Không tính tệp vi phạm, lần xử lý: web tải tệp lên ngay sau khi lưu, chính là tệp của thao tác. */
const LOAI_CHU: Readonly<Record<string, readonly string[]>> = { tasks: ['van_hanh', 'task'], sos_cases: ['case', 'sos_case'], case_interventions: ['case_intervention'],
  assessment_attempts: ['sos', 'gv_sos'], sos_coordination_actions: ['phoi_hop', 'gv_phoi_hop', 'sos_coordination_action'] };
const loaiChu = (bang: string) => LOAI_CHU[bang] ?? (LOAI_CUA_BANG[bang] ? [LOAI_CUA_BANG[bang], `gv_${LOAI_CUA_BANG[bang]}`] : []);
/**
 * Đợt 37a: có người ghi bình luận / tệp / kết quả / mô tả vào các việc, Case này sau `luc` ('' = bất kỳ lúc nào)? Dòng việc không đổi nên phép so "còn đúng sau"
 * không thấy, mà Hoàn tác xoá việc là mất chữ của họ. Không việc nào → 0 câu, ngược lại một câu theo chỉ mục.
 */
export function coNguoiGhi(conn: any, viec: readonly (readonly [bang: string, id: number, luc?: string])[]): boolean {
  const ds = viec.flatMap(([bang, id, luc = '']) => loaiChu(bang).map((loai) => [loai, id, luc]));
  if (!ds.length) return false;
  const co = (bang: string, loai: string, id: string, luc: string, dk = '') => `SELECT 1 FROM v CROSS JOIN ${bang} x ON x.${loai} = v.loai AND x.${id} = v.id AND x.${luc} > v.luc${dk}`;
  return !!conn.prepare(`WITH v AS MATERIALIZED (SELECT json_extract(value, '$[0]') AS loai, json_extract(value, '$[1]') AS id, json_extract(value, '$[2]') AS luc FROM json_each(?))
    ${co('viec_binh_luan', 'loai', 'ref_id', 'tao_luc', ' AND x.xoa_luc IS NULL')} UNION ALL ${co('viec_ket_qua', 'loai', 'ref_id', 'sua_luc', ' AND x.sua_boi IS NOT NULL')}
    UNION ALL ${co('viec_mo_ta', 'loai', 'ref_id', 'sua_luc', ' AND x.sua_boi IS NOT NULL')} UNION ALL ${co('attachments', 'owner_type', 'owner_id', 'created_at')} LIMIT 1`).get(JSON.stringify(ds));
}
/** Việc, Case mà bản ghi THÊM, kèm lúc lưu: chữ do chính thao tác ghi thì không tính. */
const viecThem = (muc: readonly Muc[], luc: string) => muc.flatMap((m) => (m.k === 'tao' ? m.truoc.map((d) => [m.bang, d.__r as number, luc] as const) : []));

/** Đợt 28d: câu đọc của `daoLai`, để khai cho `docKhiMo`. */
export const cauDaoLai = (conn: any, g: BanGhiDao): (() => unknown)[] => {
  const muc = JSON.parse(g.du_lieu) as Muc[];
  return [...muc.map((m) => () => docTheoRowid(conn, m.bang, m.sau.map((s) => s.__r))), () => coNguoiGhi(conn, viecThem(muc, g.luc))];
};

/**
 * ĐẢO một bản ghi (trong giao dịch của nơi gọi). Mọi dòng hiện tại phải còn đúng "sau", việc nó thêm chưa ai ghi gì vào — kiểm HẾT trước khi ghi gì; rồi xoá dòng thêm, trả dòng sửa.
 * Trả dòng sửa mà dòng đó đã mất → 409; đọc / xoá theo lô (PC-GV-A). Đánh dấu bản ghi đã đảo.
 * Đợt 39b-4: xoá dòng thêm KHÔNG đếm lại số dòng: mọi dòng vừa được kiểm còn đủ ở trên, thiếu chỉ vì đã đi theo dòng cha vừa xoá (ON DELETE CASCADE, `donViec`) — đếm thì 409 oan.
 */
export function daoLai(conn: any, g: BanGhiDao, nguoi: number): void {
  if (g.dao_luc) throw conflict('Thao tác này đã được hoàn tác.');
  const muc = docMuc(g);
  const tao = rowidTao(muc), tinMat = new Map<unknown, string>(), deYen = new Set<unknown>();
  for (const m of muc) {
    const co = docTheoRowid(conn, m.bang, m.sau.map((s) => s.__r));
    for (const [i, s] of m.sau.entries()) {
      if (m.k === 'xoa') { if (!chenLaiDuoc(m, i, co.get(s.__r)) && !tao.has(`${m.bang}:${s.__r}`)) throw KHAC(m.bang, dongDu(m, i)); continue; }   // dòng đã xoá: rowid phải còn trống
      if (tinTuTinh(m, s, co.get(s.__r))) { deYen.add(s.__r); continue; }
      if (s.__mat) throw KHAC(m.bang, dongDu(m, i));   // dòng đã mất ngay lúc chốt (không đảo được)
      if (tinDaGo(m, s, co.get(s.__r))) { tinMat.set(s.__r, String(s.dedup_key)); continue; }
      if (!giongNhau(boQua(m.bang, co.get(s.__r)), boQua(m.bang, s)!)) throw KHAC(m.bang, dongDu(m, i));
    }
  }
  if (coNguoiGhi(conn, viecThem(muc, g.luc))) throw loi(409, DA_DOI_SAU);
  if (tinMat.size) boDongLuot({ khoa: [...tinMat.values()], chiLuot: true });
  const tinNhan = tinNhanCaseCua(muc.flatMap((m) => (m.k === 'tao' && m.bang === 'viec_han_lan' ? m.sau.filter((s) => s.loai === 'chuyen_lop:moc').map((s) => s.viec_id as number) : [])));
  for (const m of [...muc].reverse()) {
    if (m.k === 'tao') {
      const them = m.bang === 'notifications' ? m.truoc.filter((d) => !tinMat.has(d.__r) && !deYen.has(d.__r)) : m.truoc;
      for (let i = 0; i < them.length; i += 500) {
        const lo = them.slice(i, i + 500).map((d) => d.__r);
        conn.prepare(`DELETE FROM ${m.bang} WHERE rowid IN (${lo.map(() => '?').join(',')})`).run(...lo);
        /* GV-1 (rà PTA A): dòng VIỆC vừa xoá (Hoàn tác duyệt…) → dọn người theo dõi / lịch sử giao / hạn — id được dùng lại. */
        const loai = LOAI_CUA_BANG[m.bang];
        if (loai) donViec(loai, lo.map(Number));
      }
      continue;
    }
    if (m.k === 'xoa') {
      const idMoi = ID_TU_DO.has(m.bang);   // dòng y hệt đã có người thêm lại thì giữ dòng đó
      const co = new Set<unknown>(idMoi ? docTheoRowid(conn, m.bang, m.truoc.map((d) => d.__r)).keys() : []);   // số đã có người dùng, kể cả dòng vừa chèn lại nhận số mới
      for (const d of m.truoc) {
        const trung = co.has(d.__r);
        const cot = Object.keys(d).filter((c) => c !== '__r' && !(trung && c === 'id'));
        const r = conn.prepare(`INSERT${idMoi ? ' OR IGNORE' : ''} INTO ${m.bang} (${cot.join(', ')}) VALUES (${cot.map(() => '?').join(', ')})`).run(...cot.map((c) => d[c]));
        if (trung) co.add(Number(r.lastInsertRowid));
      }
      continue;
    }
    /* Đợt 50b-2: sửa chương trình đổi hàng nghìn dòng lịch → trả theo lô 500 dòng một câu. Vài dòng thì từng dòng như trước; bước SOS cần đúng thứ tự, PA có phần điền thêm. */
    const sauCua = new Map(m.sau.map((s) => [s.__r, s])), bo = (d: Dong) => m.bang === 'notifications' && deYen.has(d.__r), doi = m.truoc.filter((d) => !bo(d) && JSON.stringify(d) !== JSON.stringify(sauCua.get(d.__r)));
    if (doi.length > 3 && !['sos_coordination_actions', 'case_interventions'].includes(m.bang)) {
      const cot = Object.keys(doi[0]).filter((c) => doi.some((d) => d[c] !== sauCua.get(d.__r)?.[c]));   // chỉ cột đã đổi: ghi lại cả `id` thì SQLite quét mọi bảng trỏ tới
      for (let i = 0; i < doi.length; i += 500) {
        const lo = doi.slice(i, i + 500);
        const { changes } = conn.prepare(`UPDATE ${m.bang} SET ${cot.map((c, n) => `${c} = json_extract(j.value, '$[${n + 1}]')`).join(', ')} FROM json_each(?) j WHERE ${m.bang}.rowid = json_extract(j.value, '$[0]')`)
          .run(JSON.stringify(lo.map((d) => [d.__r, ...cot.map((c) => d[c])])));
        if (changes !== lo.length) throw KHAC(m.bang, undefined);
      }
      continue;
    }
    /* N434: bước SOS về "đang chờ" ghi TRƯỚC — bước khép ghi trước thì có lúc lượt không còn việc mở, trigger khép luôn việc chính. */
    const cho = (d: Dong) => Number(m.bang === 'sos_coordination_actions' && d.status === 'pending');
    for (const [i, d] of [...m.truoc.entries()].sort((x, y) => cho(y[1]) - cho(x[1]))) {
      /* Dòng thao tác không đổi (chụp rộng) — hiện tại đã đúng "sau" = "trước", khỏi ghi. */
      if (bo(d) || JSON.stringify(d) === JSON.stringify(m.sau[i])) continue;
      const cot = Object.keys(d).filter((c) => c !== '__r');
      if (!conn.prepare(`UPDATE ${m.bang} SET ${cot.map((c) => `${c} = ?`).join(', ')} WHERE rowid = ?`).run(...cot.map((c) => d[c]), d.__r).changes) {
        throw KHAC(m.bang, d);
      }
      if (m.bang === 'case_interventions' && !('ky_4_tuan_tu' in d)) dienKy4TuanBanChup(conn, [Number(d.__r)]);   // bản chụp trước Đợt 35a: hạn vừa về hạn cũ
    }
  }
  demLaiNhanCase(tinNhan);
  conn.prepare('UPDATE ghi_dao SET dao_luc = ?, dao_boi = ? WHERE id = ? AND dao_luc IS NULL').run(nowIso(), nguoi, g.id);
}

/** Có thể đảo không (để web hiện nút): còn bản ghi + `daoLai` sẽ không từ chối. Không ném. */
export function daoDuoc(g: BanGhiDao | null): boolean {
  return !!g && daoDuocLuot([g]);
}
/** Nhiều bản ghi của MỘT lượt, đảo mới trước: bản cũ so với dòng SAU KHI đã đảo bản mới hơn (hai bản cùng chạm một dòng vẫn đúng). Mỗi bảng một câu đọc. */
export function daoDuocLuot(ds: readonly BanGhiDao[]): boolean {
  if (ds.some((g) => g.dao_luc)) return false;
  const conn = db();
  const xep = [...ds].sort((a, b) => b.id - a.id), luot = xep.map(docMuc);
  const can = new Map<string, Set<number>>();
  for (const m of luot.flat()) for (const s of m.sau) (can.get(m.bang) ?? can.set(m.bang, new Set()).get(m.bang)!).add(s.__r as number);
  const nay = new Map([...can].map(([bang, r]) => [bang, docTheoRowid(conn, bang, [...r])]));
  const du = luot.every((muc) => {
    const tao = rowidTao(muc);
    const du = muc.every((m) => {
      const co = nay.get(m.bang)!;
      return m.sau.every((s, i) => m.k === 'xoa' ? chenLaiDuoc(m, i, co.get(s.__r)) || tao.has(`${m.bang}:${s.__r}`) : tinTuTinh(m, s, co.get(s.__r)) || !s.__mat && (tinDaGo(m, s, co.get(s.__r)) || giongNhau(boQua(m.bang, co.get(s.__r)), boQua(m.bang, s)!)));
    });
    for (const m of muc) if (m.k === 'tao') for (const d of m.truoc) nay.get(m.bang)?.delete(d.__r);
    for (const m of muc) if (m.k !== 'tao') for (const d of m.truoc) nay.get(m.bang)?.set(d.__r, d);
    return du;
  });
  return du && !coNguoiGhi(conn, luot.flatMap((muc, i) => viecThem(muc, xep[i].luc)));
}

/** Giữ bản ghi đảo `GIU_NGAY_DAO` ngày (như thùng rác) — cron thứ Hai xoá bản ghi cũ hơn (đã đảo hay chưa); Huỷ quyết định vốn chỉ trong ngày. */
export const GIU_NGAY_DAO = 30;
export function donGhiDao(homNayIso = nowIso()): number {
  const moc = new Date(Date.parse(homNayIso) - GIU_NGAY_DAO * 86_400_000).toISOString();
  /* Đợt 76a: rút đề xuất xử lý vi phạm giữ tệp trong kho để Hoàn tác được; hết hạn mà chưa Hoàn tác thì tệp đi theo (`xoaTepSauGiaoDich` giữ tệp còn bản ghi khác dùng). */
  const tep = (db().prepare(`SELECT json_extract(d.value, '$.url') AS url FROM ghi_dao g, json_each(g.du_lieu) m, json_each(m.value, '$.truoc') d
      WHERE g.luc < ? AND g.loai = 'rut' AND g.dao_luc IS NULL AND json_extract(m.value, '$.k') = 'xoa' AND json_extract(m.value, '$.bang') = 'attachments' AND json_extract(d.value, '$.kind') = 'file'`).all(moc) as { url: string }[]).map((r) => r.url);
  const n = db().prepare('DELETE FROM ghi_dao WHERE luc < ?').run(moc).changes as number;
  if (tep.length) xoaTepSauGiaoDich(tep);
  return n;
}
