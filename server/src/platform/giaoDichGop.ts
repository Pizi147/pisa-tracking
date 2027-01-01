/**
 * GIAO DỊCH GỘP (Đợt 21, N399) — thao tác GHI nhiều câu chạy cả giao dịch trên một luồng Turso riêng (Hrana 3, giữ `baton`), mỗi lượt mạng gửi được nhiều câu:
 * `BEGIN` đi cùng các câu đọc đã biết trước, câu nhật ký và SAVEPOINT đi cùng câu kế tiếp. libsql 0.5.29 không gửi được nhiều câu một lượt trong giao dịch và tốn thêm một
 * lượt cho mỗi câu mới. db.ts (`ghiGop`) dựng kết nối bọc quanh lớp này; nghiệp vụ vẫn gọi `db().prepare(…)`, `tx(…)` như cũ.
 *
 * Kho câu đọc: đang giữ khoá ghi nên không ai khác đổi được dữ liệu — kết quả một câu đọc dùng lại được tới khi CHÍNH giao dịch này ghi vào bảng câu đó nhắc tới.
 */
import { giaiMa, loiSql, maHoa, type BoDoc, type CauDoc, type GiaTri } from './docTurso.ts';
import { bangDichGhi } from './nguCanhRequest.ts';
import { khoaCau } from './nhoCau.ts';

/** Bảng mà TRIGGER của bảng khoá ghi thêm. `prDot21a.tests.ts` đối chiếu với `sqlite_master`: thêm trigger mà quên chỗ này thì đỏ. */
export const BANG_TRIGGER_GHI: Readonly<Record<string, readonly string[]>> = {
  assessment_attempts: ['attempt_skills', 'nghia_vu'], classes: ['attempt_skills'], learning_cycles: ['discipline_measures'], students: ['hv_tvv_da_giu'],
  ...Object.fromEntries(['meeting_phan', 'sos_coordination_actions', 'tasks', 'viec_bao_ph'].map((b) => [b, ['viec_giao_lan', 'viec_sos_cha']])),
};
/** Không dùng lại: câu có giờ / số ngẫu nhiên / trạng thái kết nối, kiểm khoá ngoại (tên bảng nằm ở tham số), hoặc đọc view (không thấy tên bảng nguồn). `moc_he_thong`: mọi trigger mốc ghi vào đó. */
const KHONG_NHO = /'now'|\bCURRENT_(TIME|DATE|TIMESTAMP)\b|\brandom(blob)?\s*\(|\b(last_insert_rowid|changes|total_changes)\s*\(|\bpragma_foreign_key_check\b|\bv_sos_cha_dem\b|\bmoc_he_thong\b/i;
/** Khoá ngoại kéo theo dòng con khi xoá dòng cha (cha → con). */
export const SQL_XOA_LAN = `SELECT lower(p."table") AS cha, lower(m.name) AS con FROM sqlite_master m JOIN pragma_foreign_key_list(m.name) p
  WHERE m.type = 'table' AND p.on_delete IN ('CASCADE', 'SET NULL', 'SET DEFAULT')`;
/** Câu đọc mất hiệu lực được đọc lại kèm tối đa chừng này lần mà không ai dùng thì thôi. */
const DOC_KEM_TOI_DA = 4;

type Bang = { cot: string[]; dong: unknown[][] };
/** `mot`: câu chỉ dùng một lần (chụp để Hoàn tác) — hết hạn thì không đọc lại kèm. Đợt 28b: câu có chú thích "mot" ở cuối cũng vậy, nhưng chỉ sau khi đã DÙNG (`daDung`): đọc trước rồi hết hạn lúc chưa ai dùng thì vẫn đọc lại kèm. */
type O = CauDoc & { chu: Set<string>; kq?: Bang; thua: number; mot?: boolean; daDung?: boolean };

export class KhoGop {
  private kho = new Map<string, O>();
  /** cha → các con bị kéo theo khi xoá. Chưa biết → câu xoá bỏ hết kho. */
  xoaLan: Map<string, string[]> | null = null;
  datXoaLan(ds: readonly (readonly unknown[])[]): void {
    this.xoaLan = new Map();
    for (const [cha, con] of ds as string[][]) this.xoaLan.set(cha, [...(this.xoaLan.get(cha) ?? []), con]);
  }
  xoa(): void { this.kho.clear(); }
  khoa(sql: string, args: unknown[]): string | null { return KHONG_NHO.test(sql) ? null : khoaCau(sql, args); }
  lay(khoa: string | null): Bang | undefined {
    const o = khoa === null ? undefined : this.kho.get(khoa);
    if (o && !o.mot) o.thua = 0;
    return o?.kq;
  }
  /** Nghiệp vụ vừa lấy kết quả (khác với chạy thử để gom câu). */
  dung(khoa: string | null): void { const o = khoa === null ? undefined : this.kho.get(khoa); if (o) o.daDung = true; }
  dat(khoa: string, c: CauDoc & { mot?: boolean }, kq: Bang): void {
    const cu = this.kho.get(khoa);
    if (cu) cu.kq = kq; else this.kho.set(khoa, { ...c, kq, thua: 0, chu: new Set(c.sql.toLowerCase().match(/\w+/g)) });
  }
  /** Câu đã mất hiệu lực, đọc lại cùng lượt với câu đang cần. */
  hetHan(tru: ReadonlySet<string | null>): [string, CauDoc][] {
    return [...this.kho].flatMap(([k, o]): [string, CauDoc][] => (o.kq || o.mot || (o.daDung && o.sql.endsWith("/* mot */")) || tru.has(k) || o.thua++ >= DOC_KEM_TOI_DA ? [] : [[k, o]]));
  }
  /** Trước mỗi câu ghi: bỏ kết quả của câu đọc nhắc tới bảng sắp đổi, kể cả bảng do trigger ghi và dòng con xoá theo. Câu không rõ bảng → bỏ hết. */
  ghi(sql: string): void {
    const xoa = /\bDELETE\s+FROM\b|\bREPLACE\s+INTO\b|\bOR\s+REPLACE\b/i.test(sql);
    const b = xoa && !this.xoaLan ? null : bangDichGhi(sql);
    const bang = new Set(b ? [b] : []);
    for (const x of bang) for (const y of [...(BANG_TRIGGER_GHI[x] ?? []), ...(xoa ? this.xoaLan!.get(x) ?? [] : [])]) bang.add(y);
    for (const o of this.kho.values()) if (!b || [...bang].some((x) => o.chu.has(x))) o.kq = undefined;
  }
}

export type KetQuaGhi = { changes: number; lastInsertRowid: number };
type Buoc = CauDoc & { stt?: number; khoa?: string | null; mot?: boolean; ghi?: boolean; cho?: boolean; /** Chạy sau `COMMIT`, ngoài giao dịch; hỏng thì bỏ qua. */ sau?: boolean; nhe?: string | null; xong?: (r: KetQuaGhi & Bang) => void };
type KetQuaBuoc = { cols: { name: string }[]; rows: GiaTri[][]; affected_row_count: number; last_insert_rowid: string | null };

export class LuongGop {
  readonly kho = new KhoGop();
  /** Đang trong giao dịch, theo câu trả lời gần nhất của Turso. `mat` = giao dịch mất mà mã chưa gọi ROLLBACK. */
  trong = false;
  private baton: string | null = null;
  private toi: string | null = null;
  private cho: Buoc[] = [];
  /** Câu ghi gửi sau bị lỗi, nơi gọi nó đã đi qua: dù ai bắt lỗi, giao dịch không được COMMIT. */
  private hong: Error | null = null;
  /** Thứ tự câu ghi trong giao dịch, để biết câu hỏng (`hongStt`) nằm trong điểm lưu nào: cuộn về điểm lưu có trước nó thì nó coi như chưa chạy, COMMIT được. */
  private stt = 0;
  private hongStt = 0;
  private diemLuu: { ten: string; stt: number }[] = [];
  /** Đang trong `ghiNhe`: câu ghi hỏng chỉ ghi log với tên này, giao dịch đi tiếp. */
  nhe: string | null = null;
  constructor(private bo: BoDoc, private han: () => number, private daDoc: (ds: unknown[][], sql: string) => void) {}

  /** `BEGIN` + các câu đọc `kem`. Khoá bận → lỗi SQLITE_BUSY như libsql, chưa có giao dịch. */
  mo(sql: string, kem: readonly CauDoc[]): void {
    this.baton = this.toi = this.hong = null;
    this.cho = [];
    this.diemLuu = [];
    this.kho.xoa();
    try {
      this.gui([{ sql: 'PRAGMA foreign_keys = ON', args: [] }, { sql, args: [], ghi: true }, ...this.cauDoc(kem),
        ...(this.kho.xoaLan ? [] : [{ sql: SQL_XOA_LAN, args: [], xong: (r: Bang) => this.kho.datXoaLan(r.dong) }])], { mo: true });
    } catch (e) { this.trong = false; this.dong(); throw e; }
  }
  /** Đọc trong giao dịch: kho có thì dùng; chưa có thì gửi, kèm mọi câu đã mất hiệu lực. */
  doc(c: CauDoc): Bang {
    const khoa = this.kho.khoa(c.sql, c.args);
    const co = this.kho.lay(khoa);
    if (co) { this.kho.dung(khoa); return co; }
    let ra: Bang | undefined;
    this.gui([...this.lay(), { ...c, khoa, xong: (r) => { ra = r; } }, ...this.docLai([khoa])]);
    this.kho.dung(khoa);
    return ra!;
  }
  /** Gửi nhiều câu đọc một lượt; câu lỗi thì bỏ qua (nơi gọi thật đọc lẻ và tự báo lỗi). */
  docTruoc(ds: readonly CauDoc[], mot = false): void {
    const b = this.cauDoc(ds).map((x) => ({ ...x, mot }));
    this.gui([...this.lay(), ...b, ...this.docLai(b.map((x) => x.khoa!))]);
  }
  /**
   * Câu ghi CHỜ đi cùng lượt kế tiếp (câu đọc chưa có trong kho, COMMIT…); `RETURNING` hoặc nơi gọi hỏi `changes` / `lastInsertRowid` thì gửi ngay. Lỗi của câu chờ hiện ở
   * lượt đó: vẫn đúng lỗi SQLite ấy, và giao dịch không COMMIT được nữa (`hong`).
   */
  ghi(c: CauDoc): KetQuaGhi & Bang {
    this.kho.ghi(c.sql);
    let ra: (KetQuaGhi & Bang) | undefined;
    const b: Buoc = { ...c, ghi: true, stt: ++this.stt, nhe: this.nhe, xong: (r) => { ra = r; } };
    if (/\bRETURNING\b/i.test(c.sql)) { this.gui([...this.lay(), b, ...this.docLai([])]); return ra!; }
    this.cho.push(b);
    b.cho = true;
    const lay = () => {
      if (!ra && this.cho.includes(b)) { b.cho = false; this.gui([...this.lay(), ...this.docLai([])]); }
      if (!ra) throw this.hong ?? new Error('Câu ghi chưa chạy: giao dịch đã cuộn lại.');
      return ra;
    };
    return { get changes() { return lay().changes; }, get lastInsertRowid() { return lay().lastInsertRowid; }, cot: [], dong: [] };
  }
  /** Gửi mọi câu ghi đang chờ và báo lỗi của chúng NGAY: cho nơi bắt lỗi rồi đi tiếp, hoặc chạy thử rồi cuộn lại. Gọi TRONG `tx` cần cuộn. */
  guiHet(): void {
    if (this.cho.length) this.gui([...this.lay(), ...this.docLai([])]);
    if (this.hong) throw this.hong;
  }
  /** SAVEPOINT / RELEASE chờ lượt kế tiếp; cặp rỗng bỏ luôn. ROLLBACK TO: câu chưa gửi thì bỏ, đã gửi thì cuộn ngay. */
  diem(sql: string): void {
    const [, lenh, ten] = /^\s*(SAVEPOINT|RELEASE|ROLLBACK\s+TO)\s+(\w+)/i.exec(sql) ?? [];
    if (!lenh) { this.kho.xoa(); this.gui([...this.lay(), { sql, args: [], ghi: true }]); return; }
    const d = this.diemLuu.map((x) => x.ten).lastIndexOf(ten);
    if (/^SAVEPOINT$/i.test(lenh)) this.diemLuu.push({ ten, stt: ++this.stt });
    else if (/^RELEASE$/i.test(lenh)) this.diemLuu.splice(Math.max(d, 0));
    else if (this.hong && d >= 0 && this.hongStt > this.diemLuu[d].stt) this.hong = null;
    const o = this.cho.map((b) => b.sql).lastIndexOf(`SAVEPOINT ${ten}`);   // tên dùng lại trong một giao dịch (`tx`): SQLite tính điểm lưu mới nhất
    if (/^RELEASE$/i.test(lenh) && o >= 0 && o === this.cho.length - 1) { this.cho.pop(); return; }
    if (!/^ROLLBACK/i.test(lenh)) { this.cho.push({ sql, args: [], ghi: true, cho: true }); return; }
    this.kho.xoa();
    this.cho = o < 0 ? [] : this.cho.slice(0, o + 1);
    if (o < 0) this.gui([{ sql, args: [], ghi: true }]);
  }
  /** `sau` (Đợt 86): câu ghi lẻ đi cùng lượt, chỉ chạy khi `COMMIT` đã xong. Trả nó đã chạy chưa: hỏng (khoá bận…) thì nơi gọi tự chạy lại, lần lưu vẫn là đã lưu. */
  chot(sql: string, sau?: CauDoc): boolean {
    if (this.hong) throw this.hong;
    let xong = false;
    this.gui([...this.lay(), { sql, args: [], ghi: true }, ...(sau ? [{ ...sau, sau: true, xong: () => { xong = true; } }] : [])], { dong: true });
    return xong;
  }
  /** Cuộn lại; luồng đã mất thì Turso tự cuộn. */
  bo_(): void {
    this.cho = [];
    this.kho.xoa();
    this.trong = false;
    this.dong('ROLLBACK');
  }
  private dong(truoc?: string): void {
    if (this.baton === null) return;
    const than = { baton: this.baton, requests: [...(truoc ? [{ type: 'execute', stmt: { sql: truoc } }] : []), { type: 'close' }] };
    this.baton = null;
    this.bo.luong(than, this.han(), this.toi, false);
  }

  private lay(): Buoc[] { const c = this.cho; this.cho = []; return c; }
  private cauDoc(ds: readonly CauDoc[]): Buoc[] { return ds.map((c) => ({ ...c, khoa: this.kho.khoa(c.sql, c.args) })); }
  private docLai(tru: (string | null)[]): Buoc[] { return this.kho.hetHan(new Set(tru)).map(([khoa, { sql, args }]) => ({ sql, args, khoa })); }

  /**
   * Một lượt mạng. Mỗi bước chỉ chạy khi CÒN trong giao dịch và câu ghi liền trước nó thành công: giao dịch mất giữa chừng thì không câu nào ghi lẻ, câu ghi hỏng thì
   * câu sau (kể cả COMMIT) không chạy. Câu ghi `nhe` hỏng chỉ chặn câu sau của chính phần phụ đó.
   */
  private gui(ds: Buoc[], { mo = false, dong = false } = {}): void {
    if (!ds.length) return;
    let ghiTruoc = -1;
    const nheTruoc = new Map<string, number>();
    const steps = ds.map((b, i) => {
      const dk = b.sau ? [{ type: 'is_autocommit' }, { type: 'ok', step: ghiTruoc }] : [...(mo && i < 2 ? [] : [{ type: 'not', cond: { type: 'is_autocommit' } }]), ...[ghiTruoc, nheTruoc.get(b.nhe ?? '') ?? -1].filter((x) => x >= 0).map((step) => ({ type: 'ok', step }))];
      if (b.nhe) nheTruoc.set(b.nhe, i); else if (b.ghi) ghiTruoc = i;
      return { stmt: { sql: b.sql, args: b.args.map(maHoa), want_rows: true }, ...(dk.length ? { condition: { type: 'and', conds: dk } } : {}) };
    });
    const than = { baton: this.baton, requests: [{ type: 'batch', batch: { steps } }, { type: 'get_autocommit' }, ...(dong ? [{ type: 'close' }] : [])] };
    let r: any;
    try { r = this.bo.luong(than, this.han(), this.toi, mo); } catch (e) { this.baton = null; this.trong = false; throw e; }
    this.baton = r.baton ?? null;
    this.toi = r.base_url ?? this.toi;
    const [lo, tuDong] = r.results as { type: string; error?: { message: string; code?: string }; response?: any }[];
    if (lo.type === 'error') { this.trong = false; throw loiSql(lo.error!); }
    this.trong = tuDong.type === 'ok' && !tuDong.response.is_autocommit;
    const { step_results: kq, step_errors: loi } = lo.response.result as { step_results: (KetQuaBuoc | null)[]; step_errors: ({ message: string; code?: string } | null)[] };
    let sai: Error | null = null, boQua = false;
    ds.forEach((b, i) => {
      const k = kq[i];
      if (k) {
        const bang: Bang = { cot: k.cols.map((c) => c.name), dong: k.rows.map((d) => d.map(giaiMa)) };
        if (!b.ghi && !b.sau && !(mo && i < 2)) this.daDoc(bang.dong, b.sql);
        if (b.khoa) this.kho.dat(b.khoa, b, bang);
        b.xong?.({ ...bang, changes: k.affected_row_count, lastInsertRowid: Number(k.last_insert_rowid ?? 0) });
      } else if (b.sau) {
        console.warn(`[turso] câu sau COMMIT chưa chạy: ${loi[i]?.message ?? 'bỏ qua'}`);
      } else if (loi[i]) {
        const e = loiSql(loi[i]!);
        if (b.nhe && b.cho) console.error(`[ghi nhẹ] ${b.nhe} lỗi:`, e.message);
        else {
          if (b.cho && !this.hong) { this.hong = e; this.hongStt = b.stt ?? 0; }
          if (b.ghi || b.xong) sai ??= e;   // câu đọc gửi kèm: bỏ qua
        }
      } else if (!b.nhe) boQua = true;
    });
    if (sai) throw sai;
    if (boQua) throw new Error('Giao dịch bị mất giữa chừng (Turso đã cuộn lại), dữ liệu có thể chưa lưu đủ.');
  }
}
