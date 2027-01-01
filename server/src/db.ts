import Database from 'libsql';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cauHinhDb, choPhepSeedTurso, coCoBanChinh, docThang, ghiGopBat } from './moiTruong.ts';
import { moDocTurso, thanhDong, type BoDoc, type CauDoc } from './platform/docTurso.ts';
import { KhoGop, LuongGop, SQL_XOA_LAN } from './platform/giaoDichGop.ts';
import { chanGiaoDichNeuSapHetGio, conLaiMs, KHONG_MO_GIAO_DICH_KHI_CON_MS } from './platform/hanGio.ts';
import { bangDichGhi, coNho, daGhiDb, demCau, demDong, demGhi, DUNG_GOM, ghiNhanBang, khoNhoCau, khoTruoc, khoXongThu, layHoanTac, laySauGhi, nho, nhoTheoId, quenTheoBang, xoaNho, xoaNhoNeuRequestGhi } from './platform/nguCanhRequest.ts';
import { ghiCauDaDung, guiNhoCau, khoaCau } from './platform/nhoCau.ts';
import { demThamSo } from './platform/thamSo.ts';
import { HttpError } from './util.ts';

/** Câu SQL vừa prepare gần nhất — chỉ để ghi log khi giao dịch hỏng (gán trong khối vá `prepare` bên dưới). */
let sqlGanNhat = '';

/** Đợt 19 (N385): kết nối Turso → đường đọc thẳng (platform/docTurso.ts). Không có = tệp cục bộ hoặc `DOC_THANG=0`. */
const nguonDoc = new WeakMap<object, BoDoc>();
/**
 * Đợt 19: kết nối Turso → nối lại NGAY TRONG đối tượng đó (nơi khác giữ biến `conn` vẫn dùng đúng kết nối). Câu đọc đi đường riêng nên luồng của libsql có thể rảnh quá
 * ~10 giây và bị Turso bỏ; libsql không tự mở luồng mới, câu ghi kế tiếp báo `STREAM_EXPIRED`. Trước Đợt 19 câu đọc đầu request gặp lỗi này và `app.ts` chạy lại request.
 */
const noiLai = new WeakMap<object, () => void>();
/** Chỉ các lỗi này chắc chắn câu CHƯA chạy (Turso từ chối luồng trước khi đọc câu). Đứt mạng giữa chừng thì không biết. */
const LUONG_DA_BO = /stream not found|STREAM_EXPIRED|stream has expired/i;
/**
 * Kết nối mà MÃ đang mở giao dịch: thêm khi `BEGIN` xong, bỏ khi `COMMIT` xong, gọi `ROLLBACK`, hoặc `tx` ngoài kết thúc bằng lỗi. Không hỏi `inTransaction` của libsql: giao dịch mất giữa chừng thì cờ đó
 * có thể đã về `false` trong khi mã vẫn tưởng còn trong giao dịch — nối lại lúc ấy là ghi lẻ một phần. Phủ cả `tx`, `conn.transaction()`, `exec('BEGIN')`.
 */
const dangGiaoDich = new WeakSet<object>();
/** Gọi trước mỗi lệnh ghi: giao dịch đã mất mà luồng còn sống thì câu kế tiếp (kể cả `BEGIN` của `tx` lồng) sẽ chạy được và ghi lẻ một phần — ném lỗi thay vì ghi. */
const chanGhiLe = (conn: unknown): void => { if (dangGiaoDich.has(conn as object)) giaoDichConKhong(conn as Database.Database, 'trước câu ghi'); };
/** Chạy `lam`; luồng đã mất từ trước thì nối lại và chạy lại MỘT lần. Không bao giờ nối lại trong giao dịch: phần đã ghi mất theo luồng, phải báo lỗi. */
function quaLuongMat<T>(conn: unknown, lam: (lai: boolean) => T, chuaChay = (e: unknown) => LUONG_DA_BO.test(String((e as Error)?.message))): T {
  try { return lam(false); } catch (e) {
    const noi = noiLai.get(conn as object);
    if (!noi || dangGiaoDich.has(conn as object) || !chuaChay(e)) throw e;
    noi();
    return lam(true);
  }
}
/** Hạn chờ một lượt đọc khi lời gọi không có hạn (lệnh ops, hàm định kỳ). */
const HAN_DOC_MS = 60_000;
/** Dừng chờ sớm hơn hạn của hàm chừng này để còn kịp trả lời người dùng. */
const CHUA_TRA_LOI_MS = 500;
/** Đang hỏi câu cho `docTruoc`: câu đọc đầu tiên chưa có kết quả được ghi vào đây rồi dừng; mọi câu khác (ghi, PRAGMA) cũng dừng, không chạy. */
let dangGom: CauDoc[] | null = null, soDung = 0;
const dungGom = (): Error => { soDung++; return DUNG_GOM; };
const hanDoc = (): number => { const con = conLaiMs(); return con === null ? HAN_DOC_MS : Math.max(con - CHUA_TRA_LOI_MS, 50); };

/** Gửi một lô vào kho gửi trước — gán trong khối vá bên dưới (dùng chung bộ đếm và `thuong`). */
let guiTruoc: (bo: BoDoc, ds: CauDoc[]) => void;
/** Đợt 21 (N399): kết nối đôi của `ghiGop` (gán trong khối vá bên dưới). `docMo` = các hàm đọc gửi cùng `BEGIN` kế tiếp. */
type KetNoiDoi = Database.Database & { gop: LuongGop; docMo: readonly (() => unknown)[]; dangMo: boolean };
let moDoi: (goc: Database.Database, bo: BoDoc) => KetNoiDoi;
/** Phép kiểm (`PISA_KIEM_GOP=1`): câu đọc mà kho của giao dịch gộp còn tin là đúng nhưng dữ liệu đã đổi. Phải luôn rỗng. */
export const loiKhoGop: string[] = [];
/** Bỏ các câu đã chuẩn bị của một kết nối (gán trong khối vá bên dưới). */
let boCauDaNho: (c: object) => void;

/*
 * libsql gắn thêm `_metadata: { duration }` vào MỖI dòng `.get()` trả về (better-sqlite3 thì không). Khoá này lọt
 * ra JSON của API và làm hỏng mọi phép so dòng. Vá một lần ở đây thay vì sửa 686 chỗ gọi.
 */
{
  const tam = new Database(':memory:');
  const proto = Object.getPrototypeOf(tam.prepare('SELECT 1')) as Record<'get' | 'all' | 'run' | 'iterate', (...a: unknown[]) => unknown>;
  tam.close();
  /*
   * Cùng chỗ vá: libsql hiểu ĐÚNG MỘT tham số `null` (`.get(null)`) là "đối tượng tham số có tên" và ném
   * "failed to downcast any to object"; better-sqlite3 thì gắn NULL. Mã có hàng trăm chỗ gọi một tham số, chỗ nào giá trị
   * lỡ là null sẽ thành lỗi 500 — đưa về đúng hành vi cũ bằng cách bọc thành mảng tham số `[null]`.
   */
  /*
   * PR-XOA-b: THAM SỐ ĐẶT TÊN BỊ CẤM. libsql nối Turso qua mạng lặng lẽ BỎ QUA `{ s: 1 }` cho `@s`/`:s`/`$s` — câu chạy như tham số
   * NULL (đo trên DB thử 24/09: "Xoá học viên" luôn "Không tìm thấy"). File cục bộ thì nhận, nên phép kiểm không bao giờ thấy.
   * Ném ngay ở mọi nơi để lỗi lộ ra từ máy dev; dùng `?` hoặc `?1`, `?2` (lặp lại được trong cùng câu).
   */
  /* Đợt 19 (N385): bộ phép kiểm bật — Turso từ chối câu sai số tham số ("expected 2, got 3"), tệp cục bộ bỏ qua nên phép kiểm không thấy. Bản chính không kiểm. */
  const soThamSo = process.env.PISA_KIEM_THAM_SO === '1' ? new Map<string, number>() : null;
  const motNull = (args: unknown[], sql?: string) => {
    if (args.length === 1 && args[0] !== null && typeof args[0] === 'object' && Object.getPrototypeOf(args[0]) === Object.prototype) {
      throw new Error('Không dùng tham số đặt tên ({ … } cho @x/:x/$x) — Turso bỏ qua chúng. Dùng ? hoặc ?1, ?2.');
    }
    if (soThamSo && sql !== undefined && !/^\s*EXPLAIN\b/i.test(sql)) {   // EXPLAIN không chạy câu, thiếu tham số vẫn đúng
      let can = soThamSo.get(sql);
      if (can === undefined) soThamSo.set(sql, can = demThamSo(sql));
      const co = args.flat().length;
      if (co !== can) throw new Error(`Sai số tham số: câu cần ${can}, truyền ${co} — ${sql.replace(/\s+/g, ' ').trim().slice(0, 300)}`);
    }
    return args.length === 1 && args[0] === null ? [[null]] : args;
  };
  /*
   * PR-TD: đếm câu SQL cho `run`/`iterate` (đọc thân bài ở nguCanhRequest.ts) — KHÔNG đếm `all`: trong libsql,
   * `all()` tự gọi lại `iterate()` (node_modules/libsql/index.js:400-403), đếm cả hai là đếm đôi cùng một câu.
   * `run` xoá bộ nhớ TRƯỚC khi chạy: mọi lệnh ghi trong một request GET phải làm mất bộ nhớ đã tích luỹ, vì dữ
   * liệu vừa đổi có thể ảnh hưởng bất kỳ tra cứu nào đã nhớ trước đó.
   */
  /*
   * HOTFIX-MO-KHOA (07/11): bản chính (Turso) tạo bảng ghi cột `action` / `key` thành `ACTION` / `KEY` (audit_logs, attempt_schedule_history, roles,
   * permissions, user_prefs, demo_config — bản chép 17/10 và 07/11) và trả khoá dòng viết hoa, kể cả khi đặt `AS action` (FIX-DTL3). `r.action` = undefined
   * làm mọi Hoàn tác trạng thái báo 409 "Không còn hoàn tác được". Thêm khoá chữ thường một lần ở đây cho mọi nơi đọc; GIỮ khoá viết hoa — sao lưu / khôi phục
   * (`saoLuu.docBang`) đọc dòng theo tên cột của PRAGMA table_info (vẫn viết hoa).
   */
  /* TURSO-LOG-1311: `RETURNING` chỉ có ở câu INSERT / UPDATE / DELETE — đếm là ghi cho `thuLaiKhiMatKetNoi` (app.ts). */
  const CO_RETURNING = /\bRETURNING\b/i;
  const thuong = (row: unknown) => {
    if (row && typeof row === 'object' && !Array.isArray(row)) {
      const r = row as Record<string, unknown>;
      if ('ACTION' in r && !('action' in r)) r.action = r.ACTION;
      if ('KEY' in r && !('key' in r)) r.key = r.KEY;
    }
    return row;
  };
  type Cau = { sql?: string; conn?: Database.Database };
  /** Câu đã chuẩn bị gắn với luồng cũ: nối lại thì chuẩn bị lại câu trên luồng mới. */
  const chayCau = (cau: Cau, chay: (c: Cau) => unknown): unknown =>
    quaLuongMat(cau.conn, (lai) => chay(lai ? prepareNho.call(cau.conn!, cau.sql!) as unknown as Cau : cau));
  for (const ten of ['all', 'run', 'iterate'] as const) {
    const goc = proto[ten];
    if (ten === 'all') {
      /* TD2-0: đếm dòng ở `all` (mọi `get` của câu dùng lại cũng đi qua đây) — chỉ cộng length. */
      proto[ten] = function (this: Cau, ...args: unknown[]) {
        if (CO_RETURNING.test(this.sql ?? '')) { chanGhiLe(this.conn); demGhi(); xoaNhoNeuRequestGhi(); quenTheoBang(this.sql); ghiNhanBang(this.sql); henConSos(this.sql); }   // ghi qua `all()` (trước khi chạy: lỗi giữa chừng vẫn coi như có thể đã ghi) · TD-GHI: request ghi bỏ nhớ
        const a = motNull(args, this.sql);
        const out = CO_RETURNING.test(this.sql ?? '') ? chayCau(this, (c) => goc.apply(c, a)) : goc.apply(this, a);   // câu đọc: chuẩn bị lại sẽ mất `raw` / `safeIntegers`
        if (Array.isArray(out)) { demDong(out.length, this.sql ?? ''); for (const r of out) thuong(r); }
        return out;
      };
      continue;
    }
    proto[ten] = function (this: Cau, ...args: unknown[]) {
      if (ten === 'run') { chanGhiLe(this.conn); xoaNho(); quenTheoBang(this.sql); ghiNhanBang(this.sql); daGhiDb(); henConSos(this.sql); }   // TL-NEN: request đã ghi → phần còn lại không dùng nhớ bảng tham chiếu theo tiến trình
      /* Z2c-d: ghi lẻ NGOÀI giao dịch (mốc dùng phiên, lần thử đăng nhập…) gặp khoá của người khác thì chờ như tx(). */
      const out = ten === 'run' && !instance?.inTransaction
        ? choKhoaGhi(() => chayCau(this, (c) => goc.apply(c, motNull(args, this.sql))))
        : goc.apply(this, motNull(args, this.sql));
      demCau();
      return out;
    };
  }
  const getGoc = proto.get;
  proto.get = function (this: { daLuu?: boolean; sql?: string; all(...a: unknown[]): unknown[] }, ...args: unknown[]) {
    /* PR-BN: `get()` của libsql trên statement DÙNG LẠI trả dòng của lần gọi TRƯỚC (tham số mới bị bỏ qua) — `all()` thì đúng. */
    if (!this.daLuu && CO_RETURNING.test(this.sql ?? '')) { demGhi(); xoaNhoNeuRequestGhi(); quenTheoBang(this.sql); ghiNhanBang(this.sql); henConSos(this.sql); }   // đường `daLuu` đã đếm ở `all`
    const row = this.daLuu ? this.all(...args)[0] : getGoc.apply(this, motNull(args, this.sql));
    if (!this.daLuu) { demCau(); demDong(row ? 1 : 0, this.sql ?? ''); }   // đường `all` đã đếm qua `iterate` / `all`
    if (row && typeof row === 'object' && '_metadata' in row) delete (row as Record<string, unknown>)._metadata;
    return thuong(row);
  };
  /*
   * PR-BN: `prepare()` của libsql 0.5.29 RÒ ~4,9 KB bộ nhớ native MỖI lần gọi và `gc()` không trả lại (đo: 100 000 lần → +480 MB).
   * Mã gọi `db().prepare(...)` ở mọi lần dùng; bộ phép kiểm gọi 6,8 triệu lần (chỉ ~9,5 nghìn câu SQL khác nhau) → RSS tới 6,7 GB.
   * Nhớ đối tượng Rust theo (kết nối, câu SQL). Mỗi lần `prepare` trả một lớp bọc JS MỚI: `pluck` nằm ở lớp bọc nên tự mới;
   * `raw`/`safeIntegers` nằm ở đối tượng Rust nên đặt lại về mặc định (saoLuu dùng `.safeIntegers(true)`). `get()` của câu dùng
   * lại sai (xem trên) nên đi đường `all()[0]` (cờ `daLuu`). Không dùng `.iterate()` ở mã máy chủ; `all()` chạy hết một lượt.
   * Tối đa TOI_DA_CAU câu mỗi kết nối, bỏ câu lâu chưa dùng nhất (SQL ghép động như INSERT nhiều dòng có thể muôn hình).
   */
  const TOI_DA_CAU = 1000;
  type Bao = { stmt: unknown; pluckMode: boolean; daLuu?: boolean; sql?: string; conn?: object; raw(b: boolean): void; safeIntegers(b: boolean): void };
  const boNho = new WeakMap<object, Map<string, Bao>>();
  /* TL-NEN: `exec` (giao dịch, DDL, ghi nhiều câu) cũng là ghi với `nhoThamChieu`. */
  const execGoc = Database.prototype.exec;
  Database.prototype.exec = function (this: object, sql: string) {
    if (dangGom) throw dungGom();
    daGhiDb();
    ghiNhanBang(sql);
    if (!/^\s*(SAVEPOINT|RELEASE)\b/i.test(sql)) { xoaNhoNeuRequestGhi(); quenTheoBang(null); }   // TD-GHI: BEGIN / COMMIT / ROLLBACK / DDL — request ghi đọc lại sau đó
    const [, lenh] = /^\s*(BEGIN|COMMIT|END|ROLLBACK(?!\s+TO\b))\b/i.exec(sql) ?? [];
    if (/^ROLLBACK$/i.test(lenh ?? '')) dangGiaoDich.delete(this); else chanGhiLe(this);
    if (!lenh) return execGoc.call(this, sql);
    const mo = /^BEGIN$/i.test(lenh);
    /* `BEGIN` hỏng vì bất kì lỗi mất kết nối nào cũng chưa ghi gì. */
    const kq = mo ? quaLuongMat(this, () => execGoc.call(this, sql), laLoiMatKetNoiTurso) : execGoc.call(this, sql);
    if (mo) dangGiaoDich.add(this); else dangGiaoDich.delete(this);
    return kq;
  } as unknown as typeof Database.prototype.exec;
  const prepareGoc = Database.prototype.prepare;
  const prepareNho = function (this: object, sql: string) {
    if (dangGom) throw dungGom();
    let theoCau = boNho.get(this);
    if (!theoCau) boNho.set(this, theoCau = new Map());
    /*
     * Khoá thêm TRẠNG THÁI GIAO DỊCH. Trên libsql nối mạng (Hrana), câu GHI prepare NGOÀI giao dịch rồi chạy lại TRONG tx() phá giao dịch
     * đang mở (các câu sau ghi lẻ ngoài giao dịch, `RELEASE sp_1` báo "no such savepoint"). File cục bộ không bị nên `npm run check` không thấy.
     * Trong giao dịch không bao giờ dùng lại câu đã prepare ngoài giao dịch (và ngược lại).
     */
    sqlGanNhat = sql;
    const khoa = ((this as { inTransaction?: boolean }).inTransaction ? 'T|' : 'A|') + sql;
    const cu = theoCau.get(khoa);
    if (cu) {
      theoCau.delete(khoa);
      theoCau.set(khoa, cu);
      const moi = Object.create(Object.getPrototypeOf(cu)) as Bao;
      moi.stmt = cu.stmt;
      moi.pluckMode = false;
      moi.daLuu = true;
      moi.conn = this;
      moi.sql = sql;   // TD3-0: câu cho `top` của bộ đếm dòng
      /* libsql ném lỗi khi đặt chế độ trên câu không trả dữ liệu (PRAGMA, DDL) — câu như vậy cũng không thể đã bị đặt chế độ. */
      try { moi.raw(false); } catch { /* không trả dữ liệu */ }
      try { moi.safeIntegers(false); } catch { /* không trả dữ liệu */ }
      return moi;
    }
    const st = quaLuongMat(this, () => prepareGoc.call(this, sql)) as unknown as Bao;
    if (boNho.get(this) !== theoCau) boNho.set(this, theoCau = new Map());   // vừa nối lại: các câu cũ đã bỏ
    st.daLuu = true;
    st.conn = this;
    st.sql = sql;
    theoCau.set(khoa, st);
    if (theoCau.size > TOI_DA_CAU) theoCau.delete(theoCau.keys().next().value as string);
    return st;
  };
  /*
   * Đợt 19 (N385): câu ĐỌC trên kết nối Turso, ngoài giao dịch, đi thẳng một lượt mạng. `prepare` không gọi libsql; lúc `all` / `get` mới chọn đường — trong giao dịch
   * thì đi libsql (phải thấy dòng chưa commit), kể cả câu đã chuẩn bị trước giao dịch. Cách dùng khác (`raw`, `pluck`, `safeIntegers`…) đi libsql như cũ (bộ nhớ câu PR-BN).
   * Không đọc thẳng: câu có `RETURNING` hoặc chữ của câu ghi, và hàm hỏi trạng thái của chính kết nối ghi.
   */
  const laCauDoc = (sql: string) => /^\s*(SELECT|WITH)\b/i.test(sql) && !CO_RETURNING.test(sql) && bangDichGhi(sql) === null
    && !/\b(last_insert_rowid|changes|total_changes)\s*\(/i.test(sql);
  const demDoc = (ds: unknown[], sql: string) => { demCau(); demDong(ds.length, sql); for (const r of ds) thuong(r); return ds; };
  boCauDaNho = (c) => { boNho.delete(c); };
  guiTruoc = (bo, ds) => {
    const kq = bo.doc(ds, hanDoc());
    const kho = khoTruoc(true);
    ds.forEach((c, i) => kho?.set(khoaCau(c.sql, c.args)!, { sql: c.sql, dong: demDoc(kq[i], c.sql) }));
  };
  class CauDocThang {
    conn: Database.Database; sql: string; bo: BoDoc;
    constructor(conn: Database.Database, sql: string, bo: BoDoc) { this.conn = conn; this.sql = sql; this.bo = bo; }
    all(...args: unknown[]): unknown[] {
      if (this.conn.inTransaction) return (prepareNho.call(this.conn, this.sql) as any).all(...args);
      const cau = { sql: this.sql, args: motNull(args, this.sql).flat() };
      const nhoCau = khoNhoCau();
      const khoa = nhoCau || khoTruoc()?.size ? khoaCau(cau.sql, cau.args) : null;
      if (nhoCau && khoa !== null) guiNhoCau(nhoCau, khoa, (ds) => guiTruoc(this.bo, ds));   // Đợt 20: gửi cả danh sách lần trước, câu này nằm trong đó
      const truoc = khoTruoc();
      const co = khoa === null ? undefined : truoc?.get(khoa);
      if (dangGom) {
        if (!co) { dangGom.push(cau); throw dungGom(); }
        co.xem = true;
        if (nhoCau) ghiCauDaDung(nhoCau, khoa!, cau, true);   // lần chạy thật có thể không đọc lại: hàm đã nhớ giá trị (`nho`)
        return co.dong.map((r) => ({ ...r as object }));   // bản chép: nơi gọi thật vẫn nhận dòng chưa ai sửa
      }
      if (nhoCau && khoa !== null) ghiCauDaDung(nhoCau, khoa, cau);
      if (co) { truoc!.delete(khoa!); return co.dong; }
      const [ds] = this.bo.doc([cau], hanDoc());
      return demDoc(ds, this.sql);
    }
    get(...args: unknown[]): unknown { return this.all(...args)[0]; }
  }
  for (const m of ['run', 'iterate', 'raw', 'pluck', 'safeIntegers', 'columns'] as const) {
    (CauDocThang.prototype as any)[m] = function (this: CauDocThang, ...a: unknown[]) { return (prepareNho.call(this.conn, this.sql) as any)[m](...a); };
  }
  Database.prototype.prepare = function (this: Database.Database, sql: string) {
    const bo = nguonDoc.get(this);
    if (!bo || !laCauDoc(sql)) return prepareNho.call(this, sql);
    sqlGanNhat = sql;
    return new CauDocThang(this, sql, bo);
  } as unknown as typeof Database.prototype.prepare;
  /*
   * Đợt 21 (N399): KẾT NỐI ĐÔI — ngoài giao dịch chuyển tiếp cho kết nối gốc, trong giao dịch đi `LuongGop`. Mọi móc của `run` / `all` / `exec` ở trên (đếm câu, xoá nhớ,
   * chặn ghi lẻ, việc chính SOS tự xong) gọi đủ ở đây.
   */
  moDoi = (goc, bo) => {
    const gop = new LuongGop(bo, hanDoc, (dong, sql) => { demCau(); demDong(dong.length, sql); });
    const doi = Object.create(goc, {
      gop: { value: gop }, docMo: { value: [], writable: true }, dangMo: { value: false, writable: true },
      inTransaction: { get: () => gop.trong },
    }) as KetNoiDoi;
    const chuaHoTro = (m: string) => () => { throw new Error(`Giao dịch gộp chưa hỗ trợ ${m}() — xem platform/giaoDichGop.ts`); };
    doi.prepare = ((sql: string) => {
      sqlGanNhat = sql;
      const doc = laCauDoc(sql), coTra = CO_RETURNING.test(sql);
      let raw = false;
      const cauGoc = (): any => { const st = goc.prepare(sql) as any; return raw ? st.raw(true) : st; };
      const cau = {
        run(...args: unknown[]) {
          if (dangGom) throw dungGom();
          chanGhiLe(doi);
          if (!gop.trong) return cauGoc().run(...args);
          xoaNho(); quenTheoBang(sql); ghiNhanBang(sql); daGhiDb(); henConSos(sql);
          const kq = gop.ghi({ sql, args: motNull(args, sql).flat() });
          demCau();
          return kq;
        },
        all(...args: unknown[]): unknown[] {
          if (dangGom && !doc) throw dungGom();
          if (coTra) chanGhiLe(doi);
          if (!gop.trong && !doi.dangMo) return cauGoc().all(...args);
          const c = { sql, args: motNull(args, sql).flat() };
          if (coTra) { demGhi(); xoaNhoNeuRequestGhi(); quenTheoBang(sql); ghiNhanBang(sql); henConSos(sql); }
          let kq = dangGom ? gop.kho.lay(gop.kho.khoa(sql, c.args)) : undefined;
          if (dangGom && !kq) { dangGom.push(c); throw dungGom(); }
          kq ??= doc ? gop.doc(c) : gop.ghi(c);
          if (!doc) { demCau(); demDong(kq.dong.length, sql); }
          return kq.dong.map((o) => (raw ? [...o] : thuong(thanhDong(kq.cot, o))));
        },
        get(...args: unknown[]) { return cau.all(...args)[0]; },
        raw(b = true) { raw = b; return cau; },
        iterate: chuaHoTro('iterate'), pluck: chuaHoTro('pluck'), safeIntegers: chuaHoTro('safeIntegers'), columns: chuaHoTro('columns'),
      };
      return cau;
    }) as unknown as typeof doi.prepare;
    doi.exec = ((sql: string) => {
      if (dangGom) throw dungGom();
      const lenh = (/^\s*(BEGIN|COMMIT|END|ROLLBACK(?!\s+TO\b))\b/i.exec(sql)?.[1] ?? '').toUpperCase();
      if (lenh === 'ROLLBACK') dangGiaoDich.delete(doi); else chanGhiLe(doi);
      if (!gop.trong && lenh !== 'BEGIN') return goc.exec(sql);
      daGhiDb();
      ghiNhanBang(sql);
      if (!/^\s*(SAVEPOINT|RELEASE)\b/i.test(sql)) { xoaNhoNeuRequestGhi(); quenTheoBang(null); }
      if (lenh === 'BEGIN') moGop(doi, sql);
      else if (lenh === 'ROLLBACK') gop.bo_();
      else if (lenh) { const s = laySauGhi(), xong = gop.chot(sql, s?.cau()); if (s) s.xong = xong; dangGiaoDich.delete(doi); }
      else gop.diem(sql);
      return doi;
    }) as unknown as typeof doi.exec;
    return doi;
  };
  /* Phép kiểm: mọi giao dịch của bộ kiểm chạy kèm kho của giao dịch gộp — câu đọc nào kho còn tin là đúng mà khác dữ liệu thật thì ghi vào `loiKhoGop`. Không thêm câu SQL. */
  if (process.env.PISA_KIEM_GOP === '1') {
    const theoKn = new WeakMap<object, KhoGop>();
    const khoCua = (c: Database.Database | undefined) => {
      if (!c?.inTransaction) return null;
      if (!theoKn.has(c)) {
        const k = new KhoGop();
        k.datXoaLan((allCu.call(c.prepare(SQL_XOA_LAN) as unknown as Cau) as any[]).map((d) => [d.cha, d.con]));
        theoKn.set(c, k);
      }
      return theoKn.get(c)!;
    };
    const [allCu, runCu, execCu] = [proto.all, proto.run, Database.prototype.exec];
    proto.all = function (this: Cau, ...args: unknown[]) {
      const kho = khoCua(this.conn), sql = this.sql ?? '', doc = laCauDoc(sql);
      if (kho && !doc) kho.ghi(sql);
      const out = allCu.apply(this, args) as unknown[];
      if (!kho || !doc) return out;
      const a = args.flat(), k = kho.khoa(sql, a), moi = JSON.stringify(out, (_, v) => (typeof v === 'bigint' ? `${v}n` : v)), cu = kho.lay(k)?.cot[0];
      if (cu !== undefined && cu !== moi && Array.isArray(out[0]) === (cu[1] === '[')) loiKhoGop.push(`${sql.replace(/\s+/g, ' ').slice(0, 300)} · ${a.join(', ').slice(0, 100)}`);
      if (k !== null) kho.dat(k, { sql, args: a }, { cot: [moi], dong: [] });
      return out;
    };
    proto.run = function (this: Cau, ...args: unknown[]) { khoCua(this.conn)?.ghi(this.sql ?? ''); return runCu.apply(this, args); };
    Database.prototype.exec = function (this: Database.Database, sql: string) {
      if (!/^\s*(SAVEPOINT|RELEASE)\b/i.test(sql)) theoKn.get(this)?.xoa();
      return execCu.call(this, sql);
    } as unknown as typeof Database.prototype.exec;
  }
}
/*
 * CẢNH BÁO cho mọi mã sau này — với libsql:
 *   - KHÔNG truyền MỘT `Buffer` làm tham số duy nhất (`.run(buf)`): tiến trình Node chết hẳn (Rust panic). Luôn bọc:
 *     `.run(buf, x)` hoặc tham số có tên.
 *   - `pluck().get()` và `pragma(x, { simple: true })` trả đối tượng thay vì giá trị — hiện mã không dùng, đừng bắt đầu dùng.
 */

/*
 * Thư mục chứa file mã này. Trên Netlify, hàm được gói thành CommonJS nên `import.meta.url` RỖNG (đã tái hiện
 * 22/09: sập ngay lúc nạp). Khi đó rơi về thư mục đang chạy — trên Netlify đường API không đọc file nào theo ROOT.
 * KHÔNG đặt tên biến là `__dirname`: bản gói ESM của Netlify tự khai báo tên đó.
 */
const THU_MUC_MA = import.meta.url ? path.dirname(fileURLToPath(import.meta.url)) : process.cwd();

/**
 * Tìm thư mục gốc dự án bằng cách đi ngược lên tới nơi có package.json.
 * Không neo theo đường dẫn tương đối cố định vì mã có thể chạy từ server/src (lúc phát
 * triển) hoặc từ dist-server (sau khi biên dịch); cũng không neo theo thư mục đang đứng
 * vì người dùng có thể gõ lệnh từ chỗ khác.
 */
function findProjectRoot(start: string): string {
  let dir = start;
  for (let i = 0; i < 10; i++) {
    if (fs.existsSync(path.join(dir, 'package.json'))) return dir;
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return process.cwd();
}

export const ROOT = findProjectRoot(THU_MUC_MA);
const CAU_HINH = cauHinhDb(process.env, path.join(ROOT, 'data', 'pisa-demo.sqlite'));
/**
 * Đường dẫn file khi chạy cục bộ; khi chạy Turso là URL (chỉ để in log, KHÔNG in token). Bỏ phần `?…`/`#…`: "chuỗi kết
 * nối" Turso có thể kèm `?authToken=…` — mọi lệnh đều in DB_PATH. Kết nối vẫn dùng URL gốc (`CAU_HINH.url`).
 */
export const DB_PATH = CAU_HINH.kieu === 'file' ? CAU_HINH.duongDan : CAU_HINH.url.split(/[?#]/)[0];
export const SCHEMA_PATH = path.join(ROOT, 'server', 'src', 'schema.sql');
export function laDbTuXa(): boolean { return CAU_HINH.kieu === 'turso'; }

let instance: Database.Database | null = null;

/** Mở kết nối Turso kèm đường đọc thẳng (`DOC_THANG=0` → chỉ libsql như trước Đợt 19). Phép kiểm gọi với Turso giả. */
export function moKetNoiTurso(url: string, authToken: string): Database.Database {
  /* Kiểu của libsql thiếu `authToken` (TS2353) dù thư viện có đọc nó lúc chạy — ép kiểu, đã thử 22/09. */
  const mo = () => new Database(url, { authToken } as Database.Options);
  if (!docThang() || /^file:/i.test(url)) return mo();
  /* Lớp bọc trỏ tới kết nối libsql hiện dùng: `inTransaction` của libsql gắn chết với kết nối lúc tạo nên không thay thẳng được. */
  let that = mo(), daBatKhoaNgoai = false;
  const c = Object.create(Database.prototype, {
    /* Đợt 28d Việc 7: mọi lệnh tới kết nối ghi đều lấy `db` ở đây, nên khoá ngoại bật ngay trước lệnh đầu tiên — trang chỉ đọc lúc hàm vừa dậy khỏi trả hai lượt mạng ấy. Hỏng thì ném, chưa bật thì chưa ghi. */
    db: { get: () => {
      if (!daBatKhoaNgoai) {
        const cau = sqlGanNhat;
        that.pragma('foreign_keys = ON');
        daBatKhoaNgoai = true;
        sqlGanNhat = cau;
      }
      return (that as unknown as { db: unknown }).db;
    } },
    inTransaction: { get: () => that.inTransaction },
    open: { value: true, writable: true },
  }) as Database.Database;
  nguonDoc.set(c, moDocTurso(url, authToken));
  noiLai.set(c, () => {
    console.warn('[turso] luồng ghi đã bị bỏ lúc rảnh — nối lại, chạy lại câu chưa chạy');
    const k = mo();
    k.pragma('foreign_keys = ON');
    daBatKhoaNgoai = true;
    that = k;   // không đóng kết nối cũ, như `moLaiKetNoi`
    boCauDaNho(c);
  });
  return c;
}

export function db(): Database.Database {
  if (!instance) {
    if (CAU_HINH.kieu === 'turso') {
      instance = moKetNoiTurso(CAU_HINH.url, CAU_HINH.authToken);
    } else {
      fs.mkdirSync(path.dirname(CAU_HINH.duongDan), { recursive: true });
      instance = new Database(CAU_HINH.duongDan);
      instance.pragma('journal_mode = WAL');   // WAL chỉ có nghĩa với file cục bộ
    }
    if (!nguonDoc.has(instance)) instance.pragma('foreign_keys = ON');   // kết nối đọc thẳng tự bật trước lệnh ghi đầu
  }
  return instance;
}

/**
 * Đợt 19 (N385): gửi trước câu đọc của nhiều hàm không chờ nhau (chỉ request GET trên Turso, ngoài giao dịch; nơi khác không làm gì). Mỗi hàm chạy tới câu đọc đầu tiên
 * chưa có kết quả thì dừng; câu của mọi hàm đi MỘT lượt mạng, rồi chạy lại các hàm chưa xong cho câu kế — không chép SQL ra danh sách riêng. Hàm truyền vào chỉ đọc, chạy
 * lại được, và là hàm nơi gọi SẼ chạy sau đó với đúng tham số ấy: lần chạy thật lấy kết quả gửi trước, dùng một lần; có câu ghi xen giữa thì đọc lại. Lô hỏng thì bỏ cả
 * lô, từng câu chạy lẻ và tự báo lỗi như cũ.
 */
export function docTruoc(viec: readonly (() => unknown)[], long = true): void {
  if (doiHienTai()) return docTruocGhi(viec);   // Đợt 28a (N437): hàm đọc gọi trong `ghiGop` (vd. `caseDetail` cuối lần lưu) — gửi qua kho của giao dịch
  if (dangGom) return long ? gomLong(viec) : undefined;
  const bo = boGuiTruoc();
  if (!bo) return;
  let con = [...viec];
  for (let vong = 0; vong < 12 && con.length > 1; vong++) con = motVong(bo, con).con;   // còn một hàm: tự chạy cũng một lượt mỗi câu
}
/**
 * Kiểm quyền trước, đọc trước dữ liệu sau: `cong` = cửa quyền mà lần chạy thật sẽ gọi. Chạy thử tới khi cổng qua mới khai `viec` cho `docTruoc`; cổng báo lỗi (403 / 404) thì
 * dừng, không câu dữ liệu nào đi — lần chạy thật lấy kết quả đã đọc của cổng rồi tự báo đúng lỗi ấy. `kem` = câu đi cùng lượt với cổng, CHỈ khai câu mà lần chạy thật cũng
 * đọc trước khi báo lỗi quyền (người bị từ chối không tốn thêm câu nào).
 */
export function docTruocSauCong(cong: () => unknown, viec: () => readonly (() => unknown)[], kem: readonly (() => unknown)[] = []): void {
  if (doiHienTai()) return docTruocGhi(viec());   // trong lần ghi: đường ghi đã kiểm quyền
  const bo = boGuiTruoc();
  if (!bo) return;
  let con = [cong, ...kem];
  for (let vong = 0; con.includes(cong); vong++) {
    const r = motVong(bo, con, cong);
    if (r.hong || vong > 12) return;
    con = r.con;
  }
  docTruoc([...con, ...viec()]);
}
/** Đợt 86: `docTruoc` gọi bên trong một hàm đang được chạy thử. Trước đây bỏ qua nên các câu của nó đi nối tiếp; nay chạy thử từng hàm con, góp câu đầu chưa có kết quả của MỌI hàm vào lô ngoài rồi dừng. */
function gomLong(viec: readonly (() => unknown)[]): void {
  let dung = false;
  for (const v of viec) try { v(); } catch (e) { if (e === DUNG_GOM) { dung = true; soDung--; } }   // lỗi thật: lần chạy thật tự báo. Hàm con nuốt tín hiệu thì `soDung` còn dư, vòng ngoài thấy
  if (dung) throw dungGom();
}
const boGuiTruoc = (): BoDoc | null => { const c = db(); return !coNho() || c.inTransaction || dangGom ? null : nguonDoc.get(c) ?? null; };
/** Một vòng: chạy thử từng hàm tới câu đọc chưa có kết quả, gửi các câu ấy MỘT lượt. `con` = hàm còn dở; `hong` = có hàm báo lỗi thật, nuốt tín hiệu dừng, hoặc lô gửi hỏng.
 *  Có `cong`: chưa gửi gì khi vòng này có hàm hỏng, hoặc cổng vừa qua (câu còn lại đi cùng lượt với dữ liệu). */
function motVong(bo: BoDoc, viec: readonly (() => unknown)[], cong?: () => unknown): { con: (() => unknown)[]; hong: boolean } {
  const gui = new Map<string, CauDoc>();
  let hong = false;
  const con = viec.filter((v) => {
    const ds: CauDoc[] = dangGom = [];
    let xong = false;
    soDung = 0;
    try { v(); xong = true; } catch { /* dừng ở câu cần đọc, hoặc lỗi thật: lần chạy thật tự báo */ } finally { dangGom = null; }
    const nuot = soDung > (xong ? 0 : 1);   // chạy hết dù đã dừng, hoặc dừng hơn một lần: hàm nuốt tín hiệu → có thể đã nhớ giá trị sai
    if (nuot) {
      xoaNho(); khoXongThu()?.clear();
      if (process.env.PISA_DONG_BANG_NHO === '1') throw new Error(`docTruoc: hàm nuốt tín hiệu dừng (phải ném lại DUNG_GOM) — ${ds[0]?.sql.slice(0, 80) ?? 'câu ghi'}`);
    }
    if (xong && !nuot) return false;
    const k = ds.map((c) => khoaCau(c.sql, c.args));   // hơn một câu: `docTruoc` lồng bên trong (`gomLong`)
    if (!k.length || k.includes(null) || nuot) { hong = true; return false; }
    ds.forEach((c, i) => gui.set(k[i]!, c));
    return true;
  });
  if (!gui.size || (cong && (hong || !con.includes(cong)))) return { con, hong };
  try { guiTruoc(bo, [...gui.values()]); } catch (e) { console.warn(`[turso] gửi trước ${gui.size} câu hỏng, đọc lẻ từng câu: ${(e as Error).message}`); return { con: [], hong: true }; }
  return { con, hong };
}

/**
 * Đợt 21 Việc 6: bọc hàm vừa nằm trong `docTruoc` vừa được gọi thật ngay sau đó — chạy thử tới hết thì lượt thật NHẬN LUÔN kết quả ấy (một lần), khỏi tính lại từ đầu
 * (trước: nửa thời gian tính của `/my-work`). Có câu ghi xen giữa, chưa chạy tới hết, hoặc không có `docTruoc` (tệp cục bộ) → tính như cũ. Phải dùng CÙNG hàm đã bọc ở hai nơi.
 */
export function motLanTinh<T>(fn: () => T): () => T {
  const boc = (): T => {
    const thu = !!dangGom, kho = khoXongThu(thu);
    const v = kho?.has(boc) ? kho.get(boc) as T : fn();
    if (thu) kho?.set(boc, v); else kho?.delete(boc);
    return v;
  };
  return boc;
}

/*
 * Đợt 21 (N399): GHI GỘP. `ghiGop(viec)` chạy `viec` (hàm ghi, đồng bộ) mà mọi `db()` / `tx()` bên trong dùng kết nối đôi: cả giao dịch đi một luồng Turso gửi được nhiều câu mỗi
 * lượt mạng (platform/giaoDichGop.ts). Tệp cục bộ, đã trong giao dịch, gọi lồng hoặc `GHI_GOP=0` → chỉ chạy `viec`. Trong `viec`, khai báo các hàm ĐỌC sẽ chạy sau đó:
 *   · `docTruocGhi(ds)`: gửi ngay — ngoài giao dịch chỉ cho câu đọc vốn đã đứng trước `BEGIN`; trong giao dịch thì vào kho của giao dịch;
 *   · `docKhiMo(ds)`: gửi cùng `BEGIN` kế tiếp, tức sau khi đã giữ khoá ghi.
 * Hàm khai báo chạy thử như ở `docTruoc`: chỉ đọc, gọi lại được, không nuốt `DUNG_GOM`; khai thừa chỉ tốn câu đọc, khai thiếu thì câu đó tự đi một lượt.
 */
const doiCua = new WeakMap<object, KetNoiDoi>();
const doiHienTai = (): KetNoiDoi | null => (instance && Object.prototype.hasOwnProperty.call(instance, 'gop') ? instance as KetNoiDoi : null);
export function ghiGop<T>(viec: () => T): T {
  const goc = db(), bo = nguonDoc.get(goc);
  if (!bo || goc.inTransaction || dangGom || !ghiGopBat()) return viec();
  const doi = doiCua.get(goc) ?? moDoi(goc, bo);
  doiCua.set(goc, doi);
  instance = doi;
  try { return viec(); } finally {
    doi.docMo = [];
    if (instance === doi) instance = goc;
  }
}
/** Đang trong giao dịch của `ghiGop`? */
export const dangGhiGop = (): boolean => !!doiHienTai()?.gop.trong;
/** `fn` ghi phần phụ mà lỗi SQL không được làm hỏng thao tác chính (sổ nghĩa vụ): câu ghi gửi sau của nó hỏng thì chỉ ghi log. Lỗi ném thẳng thì nơi gọi tự bắt. */
export function ghiNhe<T>(ten: string, fn: () => T): T {
  const gop = doiHienTai()?.gop;
  if (!gop) return fn();
  const truoc = gop.nhe;
  gop.nhe = ten;
  try { return fn(); } finally { gop.nhe = truoc; }
}
/** Đợt 28a: gửi hết câu ghi đang chờ của `ghiGop` và ném lỗi của chúng tại đây. Ngoài `ghiGop` câu ghi đã chạy ngay nên không làm gì. */
export function guiHetGhi(): void {
  const gop = doiHienTai()?.gop;
  if (gop?.trong && !dangGom) gop.guiHet();
}
export function docKhiMo(ds: readonly (() => unknown)[]): void {
  const doi = doiHienTai();
  if (doi?.gop.trong) docTruocGhi(ds);   // đã mở (hàm ghi gọi lồng): đang giữ khoá nên gửi luôn
  else if (doi && !dangGom) doi.docMo = ds;
}
/** `mot`: kết quả chỉ dùng một lần (chụp để Hoàn tác) — bảng nguồn đổi thì không đọc lại. */
export function docTruocGhi(ds: readonly (() => unknown)[], mot = false): void {
  const doi = doiHienTai();
  if (!doi || dangGom) return;
  const { gop } = doi;
  if (!gop.trong && !khoTruoc(true)) return;   // ngoài request: không có chỗ giữ kết quả
  try { chayGom(ds, (c) => (gop.trong ? gop.docTruoc(c, mot) : guiTruoc(nguonDoc.get(Object.getPrototypeOf(doi) as object)!, c))); } catch (e) {
    console.warn(`[turso] gửi trước câu đọc hỏng, đọc lẻ từng câu: ${(e as Error).message}`);   // giao dịch mất thì câu ghi kế tiếp báo lỗi (`chanGhiLe`)
  }
}
/** `BEGIN` + vòng câu đọc đầu của `docMo` một lượt, rồi các vòng sau trong giao dịch. */
function moGop(doi: KetNoiDoi, sql: string): void {
  const { gop, docMo } = doi;
  const mo = (c: CauDoc[]) => { gop.mo(sql, c); dangGiaoDich.add(doi); doi.docMo = []; };
  gop.kho.xoa();
  let daMo = false;
  doi.dangMo = true;
  try {
    chayGom(docMo, (c) => { if (daMo) gop.docTruoc(c); else { mo(c); daMo = true; } });
  } catch (e) {
    if (!daMo) throw e;
    console.warn(`[turso] gửi trước câu đọc hỏng: ${(e as Error).message}`);
  } finally { doi.dangMo = false; }
  if (!daMo) mo([]);
}
/** Vòng lặp như `docTruoc`: chạy thử từng hàm tới câu đọc chưa có kết quả, gửi cả vòng một lượt, lặp tới khi các hàm chạy hết. */
function chayGom(viec: readonly (() => unknown)[], gui: (ds: CauDoc[]) => void): void {
  const daGui = new Set<string>();
  for (let con = [...viec], vong = 0; vong < 12 && con.length; vong++) {
    const lo = new Map<string, CauDoc>();
    con = con.filter((v) => {
      const ds: CauDoc[] = dangGom = [];
      let xong = false;
      soDung = 0;
      try { v(); xong = true; } catch { /* dừng ở câu cần đọc, hoặc lỗi thật: lần chạy thật tự báo */ } finally { dangGom = null; }
      const nuot = soDung > (xong ? 0 : 1);
      if (nuot) {
        xoaNho(); quenTheoBang(null);
        if (process.env.PISA_DONG_BANG_NHO === '1') throw new Error(`docTruocGhi: hàm nuốt tín hiệu dừng (phải ném lại DUNG_GOM) — ${ds[0]?.sql.slice(0, 80) ?? 'câu ghi'}`);
      }
      const k = ds.length ? khoaCau(ds[0].sql, ds[0].args) : null;
      if (k === null || xong || nuot || daGui.has(k)) return false;   // đã gửi mà vẫn hỏi: câu không giữ được hoặc bị lỗi
      lo.set(k, ds[0]);
      return true;
    });
    for (const k of lo.keys()) daGui.add(k);
    if (lo.size) gui([...lo.values()]);
  }
}

export function closeDb() {
  if (instance) {
    nguonDoc.get(instance)?.dong();
    try { instance.close(); } catch { /* đã đóng */ }
    instance = null;
  }
}

/*
 * MẤT KẾT NỐI TURSO (PR-Z2c-b; mở rộng 07/10; thêm STREAM_EXPIRED 08/10: luồng Hrana bỏ không quá ~10 s). Kết nối Turso giữ ở cấp module; phía Turso có lúc đã bỏ nó — câu kế tiếp hỏng với
 *   · `Hrana(Api("status=404 … stream not found: …"))` (bản nháp 23/09, log `mã 17476fd8`, 1/~900 lời gọi), hoặc
 *   · `Hrana(Http("connection closed before message completed"))` (bản chính 07/10, `mã fa58786a`, `fbb92cd0`: câu đầu tiên của
 *     request sau lúc rảnh), `fetch failed`, `ECONNRESET`.
 * Kết nối đó coi như chết: bỏ nó, lần gọi db() sau mở kết nối mới. Khi nào được chạy lại: xem thuLaiKhiMatKetNoi (app.ts).
 * migrate/run.ts dùng chung hàm này.
 */
const LOI_MAT_KET_NOI = /stream not found|STREAM_EXPIRED|stream has expired|connection closed|Hrana\(Http|fetch failed|ECONNRESET/i;
/*
 * CHỈ lỗi do libsql ném: `SqliteError` (lỗi SQLite/Hrana đã đổi kiểu) hoặc `Error` thường (lỗi gốc của lớp native). `fetch failed` của
 * fetch Node — kho tệp Netlify Blobs (platform/khoTep.ts) — là `TypeError`: không phải Turso, không bỏ kết nối còn tốt, không thử lại (VIEC-NHO 6).
 */
export function laLoiMatKetNoiTurso(e: unknown): boolean {
  return e instanceof Error && (e.constructor === Error || e.name === 'SqliteError') && LOI_MAT_KET_NOI.test(e.message);
}

/**
 * N546: lỗi TẠM của máy chủ (hết giờ / khoá bận 503, rớt mạng Turso, mất giao dịch) — chưa ghi gì, làm lại là được. Việc hẹn tới tuần gặp lỗi này thì để nguyên cho
 * lượt quét sau, không ghi lỗi, không bỏ cả ngày.
 */
export const laLoiTam = (e: unknown): boolean => (e instanceof HttpError ? e.status === 503 : laLoiBan(e) || laLoiMatKetNoiTurso(e) || /mất giữa chừng/.test(String((e as Error)?.message)));

/**
 * Lượt quét việc hẹn (mỗi nhóm một giao dịch) gặp lỗi ở một nhóm. `dung`: máy bận, sắp hết giờ → các nhóm sau cũng vậy, để cả cho lượt sau. `bo`: riêng nhóm này rớt mạng / mất
 * giao dịch → giữ hẹn của nó, nối lại (luồng cũ coi như chết, cờ `inTransaction` của nó có thể kẹt), làm nhóm kế. null: lỗi khác, nơi gọi tự ghi. Gọi NGOÀI giao dịch.
 * ponytail: nhóm đầu tự nó mất lâu hơn hạn giờ của lượt đọc thì nhóm sau chỉ chạy ở hàm sáng thứ Hai; gặp thật thì cho nhóm vừa hỏng xuống cuối hàng.
 */
export function gapLoiTam(e: unknown): 'dung' | 'bo' | null {
  if (!laLoiTam(e)) return null;
  if (e instanceof HttpError || laLoiBan(e)) return 'dung';
  if (instance) noiLai.get(instance)?.();
  return 'bo';
}

/** Lỗi ném ra từ bên trong tx() — kể cả savepoint lồng. Bộ thử lại bỏ qua các lỗi này: giao dịch có thể đã ghi dở. */
const loiTuGiaoDich = new WeakSet<object>();
export function loiTrongGiaoDich(e: unknown): boolean {
  return typeof e === 'object' && e !== null && loiTuGiaoDich.has(e);
}

/**
 * Bỏ kết nối hiện tại để lần gọi db() sau mở kết nối MỚI. KHÔNG đóng kết nối cũ: mã đang chạy có thể còn giữ tham chiếu tới nó
 * (một biến `conn`); kết nối Turso đã chết thì đóng cũng không được gì, bộ dọn rác của Node tự giải phóng.
 */
export function moLaiKetNoi(): void {
  if (instance) nguonDoc.get(instance)?.dong();   // mã còn giữ kết nối cũ mà đọc tiếp thì luồng đọc tự mở lại
  instance = null;
  savepointDepth = 0;
}

/** CHỈ phép kiểm: đặt lại đúng kết nối harness đang giữ, sau khi một phép kiểm làm máy chủ mở kết nối mới (PR-Z2c-b). */
export function datKetNoiChoPhepKiem(c: Database.Database): void {
  instance = c;
}

/**
 * DOC-IT-1: đã thấy bảng thì nhớ theo KẾT NỐI — `/demo/session` (mỗi lần mở app) thôi SCAN `sqlite_master` (~270 dòng Turso). Bảng chỉ mất qua
 * `recreateSchema` (xoá nhớ trước khi xoá bảng); kết nối mới (mất kết nối Turso, phép kiểm đổi DB) hỏi lại một lần.
 */
const daKhoiTao = new WeakSet<object>();
/**
 * TOC-DO-2511: tuần (`report_periods`) theo id nhớ THEO TIẾN TRÌNH (`tuanTheoId`, fasttrack/skillSchedule.ts). Dòng tuần không đổi sau khi chèn
 * (chỉ INSERT … DO NOTHING; mã tuần chỉ sửa ở migrate) — chỉ mất qua `recreateSchema` (xoá nhớ ở đây) hoặc kết nối mới.
 */
export const tuanTheoKetNoi = new WeakMap<object, Map<number, { week_start: string; week_end: string; code: string }>>();
export function isInitialised(): boolean {
  if (!laDbTuXa() && !fs.existsSync(DB_PATH)) return false;
  const conn = db();
  if (daKhoiTao.has(conn)) return true;
  const co = !!conn.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='students'").get();
  if (co) daKhoiTao.add(conn);
  return co;
}

/**
 * Xoá và tạo lại toàn bộ schema NGAY TRONG file hiện tại.
 *
 * Cố tình không xoá file: nếu người dùng chạy `npm run seed` trong lúc `npm run dev`
 * đang chạy, tiến trình API vẫn giữ kết nối tới file cũ và sẽ phục vụ dữ liệu cũ.
 * Dựng lại tại chỗ giúp API thấy ngay dữ liệu mới mà không cần khởi động lại.
 */
/**
 * CHỐT CHẶN XOÁ SẠCH DATABASE Ở TURSO — nằm ngay trong hàm xoá, nên che MỌI nơi gọi (lệnh seed, bộ phép kiểm, mã sau này).
 * Ngoại lệ duy nhất là database THỬ: `PISA_CHO_PHEP_SEED_TURSO` phải bằng ĐÚNG TÊN MÁY CHỦ trong URL (không phải một
 * đoạn chữ — `turso.io` hay một ký tự sẽ khớp mọi database), không bao giờ khi `BAN_CHINH=1`, và không bao giờ với tên
 * máy chủ kiểu bản chính (luật ở `choPhepSeedTurso`).
 */
export function tuChoiXoaSachNeuTuXa(): void {
  if (CAU_HINH.kieu !== 'turso') return;
  /* Cờ TƯỜNG MINH, không phải laBanChinh(): có Turso thì laBanChinh() luôn đúng — dùng nó ở đây là khoá luôn database thử. */
  if (!coCoBanChinh() && choPhepSeedTurso(CAU_HINH.url, process.env.PISA_CHO_PHEP_SEED_TURSO)) return;
  throw new Error('TỪ CHỐI: đang trỏ tới Turso. Lệnh này XOÁ SẠCH database và chỉ dùng cho máy dev.\n'
    + 'Muốn seed database THỬ: đặt PISA_CHO_PHEP_SEED_TURSO bằng NGUYÊN tên máy chủ, ví dụ pisatracking-demo-xxx.turso.io');
}

export function recreateSchema() {
  tuChoiXoaSachNeuTuXa();
  const conn = db();
  daKhoiTao.delete(conn);
  tuanTheoKetNoi.delete(conn);
  conn.pragma('foreign_keys = OFF');
  const tables = conn
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'")
    .all() as { name: string }[];
  const indexes = conn
    .prepare("SELECT name FROM sqlite_master WHERE type = 'index' AND name NOT LIKE 'sqlite_%'")
    .all() as { name: string }[];
  conn.transaction(() => {
    for (const i of indexes) conn.exec(`DROP INDEX IF EXISTS "${i.name}"`);
    for (const t of tables) conn.exec(`DROP TABLE IF EXISTS "${t.name}"`);
  })();
  conn.exec(fs.readFileSync(SCHEMA_PATH, 'utf8'));
  conn.pragma('foreign_keys = ON');
}

/*
 * GHI ĐỒNG THỜI (PR-Z2c-d). Bản chính 24/09 (log `mã 77e7df8f`): gõ điểm L rồi Tab sang R → hai lần lưu gần như cùng lúc trên
 * hai bản hàm Netlify. Giao dịch mở bằng BEGIN thường chỉ xin khoá ghi ở câu GHI đầu tiên; lúc đó bên kia đang giữ khoá và
 * SQLite trả SQLITE_BUSY NGAY (không chờ được khi nâng từ đọc lên ghi) → giáo viên mất điểm vừa gõ.
 * Nay giao dịch ngoài mở bằng BEGIN IMMEDIATE: xin khoá ghi TRƯỚC mọi câu. Turso tự chờ khoá ở câu này (đo trên DB thử 24/09);
 * file cục bộ thì không chờ (libsql không đặt busy_timeout) — nên vẫn tự thử lại ở đây, nghỉ ngắn dần dài, tối đa
 * CHO_KHOA_GHI_MS và không quá hạn của lời gọi (AN-5). Thử lại an toàn: câu bị BUSY chưa ghi gì, fn chưa chạy.
 */
export const CHO_KHOA_GHI_MS = 5_000;
/**
 * Z2c-e: trên Turso chính câu BEGIN IMMEDIATE có thể nằm chờ khoá phía sqld. Có khoá rồi mà lời gọi còn ít hơn chừng này thì
 * không chạy fn (bị Netlify cắt giữa giao dịch là giữ khoá tới khi Turso tự huỷ) — cuộn lại, trả "đang bận".
 */
export const CON_TOI_THIEU_SAU_KHOA_MS = 1_500;

export function laLoiBan(e: unknown): boolean {
  const x = e as { code?: unknown; message?: unknown } | null;
  return !!x && (x.code === 'SQLITE_BUSY' || /SQLITE_BUSY|database is locked/i.test(String(x.message ?? '')));
}

const O_NGU = new Int32Array(new SharedArrayBuffer(4));
/** Nghỉ đồng bộ — libsql chạy đồng bộ nên cả lời gọi vốn đã chặn; một bản hàm Netlify chỉ phục vụ một lời gọi mỗi lúc. */
function ngu(ms: number): void { Atomics.wait(O_NGU, 0, 0, ms); }

function choKhoaGhi<T>(lam: () => T): T {
  const batDau = Date.now();
  for (let lan = 0; ; lan++) {
    try {
      const out = lam();
      if (lan > 0) console.warn(`[turso] chờ khoá ghi ${Date.now() - batDau} ms (${lan} lần bận) rồi ghi được`);
      return out;
    } catch (e) {
      if (!laLoiBan(e)) throw e;
      const daCho = Date.now() - batDau;
      /* PR-DEPLOY: lần nghỉ cuối cắt cho vừa hạn chờ — bỏ cuộc ĐÚNG ~CHO_KHOA_GHI_MS trên mọi máy (trước đây bỏ cuộc ở 4,6–5 s tuỳ tốc độ mỗi lần thử). */
      const nghi = Math.min(50 * 2 ** lan, 400, CHO_KHOA_GHI_MS - daCho);
      const con = conLaiMs();
      if (nghi <= 0 || (con !== null && con - nghi < KHONG_MO_GIAO_DICH_KHI_CON_MS)) {
        console.warn(`[turso] database bận quá ${daCho} ms (${lan + 1} lần) — trả "máy chủ đang bận", chưa ghi gì`);
        throw new HttpError(503, 'Máy chủ đang bận, chưa lưu gì. Thử lại sau ít phút.');
      }
      ngu(nghi);
    }
  }
}

/*
 * GIAO DỊCH LỒNG. `better-sqlite3` tự biến giao dịch lồng thành SAVEPOINT; `libsql` thì báo lỗi
 * "cannot start a transaction within a transaction". Làm lại đúng hành vi cũ: vòng ngoài là giao dịch
 * thật, vòng trong là savepoint — lỗi ở vòng trong chỉ cuộn lại phần của nó rồi ném tiếp lên.
 */
let savepointDepth = 0;
/**
 * SỔ NGHĨA VỤ: việc hẹn chạy NGAY TRƯỚC COMMIT của giao dịch ngoài (trong cùng giao dịch) — một thao tác chạm nhiều lượt / em ghi sổ MỘT lô thay vì mỗi lượt
 * một lô. null = không trong giao dịch ngoài do `tx` mở (nơi gọi tự chạy ngay).
 */
let henCommit: Map<string, () => void> | null = null;
/** Hẹn `fn` chạy trước COMMIT của giao dịch `tx` đang mở (khoá trùng = một lần). false = không có giao dịch `tx` ngoài — nơi gọi chạy ngay. */
export function henTruocCommit(khoa: string, fn: () => void): boolean {
  if (!henCommit) return false;
  henCommit.set(khoa, fn);
  return true;
}
/**
 * N295 ㉑: việc chính SOS tự xong bằng TRIGGER (`TRIGGER_SOS_CHA`) — ~50 chỗ ghi việc con không biết. Câu ghi đầu tiên trong giao dịch đổi trạng thái một trong bốn bảng
 * việc con → `sosCha.ts` (đăng ký qua `datXetConSos`) chụp mốc rồi hẹn một lần xét trước COMMIT.
 */
const CON_SOS = new Set(['sos_coordination_actions', 'viec_bao_ph', 'meeting_phan', 'tasks']);
let xetConSos: (() => () => void) | null = null;
export const datXetConSos = (fn: () => () => void): void => { xetConSos = fn; };
/** N295 ㉑: request Hoàn tác trên thông báo → trước COMMIT, việc chính tự xong theo lần bấm đó về như trước (`hoanTacTuXong`, tuXong.ts) — cùng giao dịch với việc con. */
let xetHoanTac: (() => void) | null = null;
export const datXetHoanTac = (fn: () => void): void => { xetHoanTac = fn; };
function henConSos(sql: string | undefined): void {
  if (!henCommit || !xetConSos || !sql || henCommit.has('con-sos') || !/\b(status|trang_thai|phoi_hop_id|progress)\s*=/.test(sql) || !CON_SOS.has(bangDichGhi(sql) ?? '')) return;
  henCommit.set('con-sos', xetConSos());
}
/**
 * Chạy NGAY các việc đã hẹn trước COMMIT (vẫn trong giao dịch). DUONG-LUI-2 (bản chép thật 16/11): thao tác chụp để Hoàn tác (`GhiDao`) phải thấy cả dòng sổ
 * nghĩa vụ ghi lúc COMMIT — không thì Hoàn tác trả em về mà sổ còn dòng của lần chuyển.
 */
export function chayHenNgay(): void {
  while (henCommit?.size) { const ds = [...henCommit.values()]; henCommit.clear(); for (const f of ds) f(); }
}

/**
 * Sau fn() mà kết nối không còn trong giao dịch = giao dịch đã MẤT giữa chừng (phần ghi trước bị bỏ, phần sau có thể đã ghi lẻ).
 * Không được chạy tiếp như đã ghi thành công: ghi log rõ rồi ném — tx() cuộn lại phần còn được và báo lỗi.
 */
function giaoDichConKhong(conn: Database.Database, ten: string): void {
  if (conn.inTransaction) return;
  const cau = sqlGanNhat;
  console.error(`[tx] ${ten}: giao dịch đã mất giữa chừng (kết nối không còn trong giao dịch) — câu prepare gần nhất: ${cau.slice(0, 200)}`);
  throw new Error(`Giao dịch bị mất giữa chừng (${ten}), dữ liệu có thể chưa lưu đủ.`);
}

function logRollbackHong(ten: string, e: unknown): void {
  console.error(`[tx] ${ten}: cuộn lại/giải phóng hỏng: ${String((e as Error)?.message ?? e)} — câu prepare gần nhất: ${sqlGanNhat.slice(0, 200)}`);
}
/** Chạy fn trong một transaction; mọi mutation nhiều bảng phải đi qua đây. */
export function tx<T>(fn: () => T): T {
  const conn = db();
  if (!conn.inTransaction) {
    /* AN-5: giao dịch NGOÀI chỉ mở khi lời gọi còn đủ giờ; savepoint bên trong một giao dịch đã mở thì không hỏi lại. */
    chanGiaoDichNeuSapHetGio();
    choKhoaGhi(() => conn.exec('BEGIN IMMEDIATE'));   // Z2c-d: xin khoá ghi trước mọi câu (xem trên)
    const con = conLaiMs();
    if (con !== null && con < CON_TOI_THIEU_SAU_KHOA_MS) {
      try { conn.exec('ROLLBACK'); } catch { /* không có gì để giữ */ }
      console.warn(`[turso] có khoá ghi nhưng lời gọi chỉ còn ${con} ms — cuộn lại, chưa ghi gì`);
      throw new HttpError(503, 'Máy chủ đang bận, chưa lưu gì. Thử lại sau ít phút.');
    }
    henCommit = new Map();
    try {
      const out = fn();
      /* Việc hẹn có thể hẹn thêm — chạy tới khi hết. */
      while (henCommit.size) { const ds = [...henCommit.values()]; henCommit.clear(); for (const f of ds) f(); }
      henCommit = null;
      if (layHoanTac().length) xetHoanTac?.();
      giaoDichConKhong(conn, 'giao dịch ngoài');
      conn.exec('COMMIT');
      return out;
    } catch (e) {
      henCommit = null;
      dangGiaoDich.delete(conn);
      /* Cuộn lại hỏng (mạng Turso đứt…) thì vẫn ném LỖI GỐC — nhưng không im lặng: ghi log. */
      try { if (conn.inTransaction) conn.exec('ROLLBACK'); } catch (e2) { logRollbackHong('giao dịch ngoài', e2); }
      xoaNho();   // PR-Dọn (Q7, quét #27): giá trị đã nhớ trong giao dịch có thể là dữ liệu vừa bị cuộn lại
      if (typeof e === 'object' && e !== null) loiTuGiaoDich.add(e);   // PR-Z2c-b: không thử lại
      throw e;
    }
  }
  const name = `sp_${++savepointDepth}`;
  conn.exec(`SAVEPOINT ${name}`);
  try {
    const out = fn();
    giaoDichConKhong(conn, name);
    conn.exec(`RELEASE ${name}`);
    return out;
  } catch (e) {
    /* Cuộn lại hỏng (mạng Turso đứt, savepoint đã mất…) thì vẫn ném LỖI GỐC — vòng ngoài sẽ cuộn lại cả giao dịch. */
    try { conn.exec(`ROLLBACK TO ${name}`); conn.exec(`RELEASE ${name}`); } catch (e2) { logRollbackHong(name, e2); }
    xoaNho();   // PR-Dọn (Q7, quét #27)
    if (typeof e === 'object' && e !== null) loiTuGiaoDich.add(e);
    throw e;
  } finally {
    savepointDepth--;
  }
}

/**
 * PR-TOC: GHI/ĐỌC THEO LÔ. Trên Turso mỗi câu là một lượt mạng (20–50 ms), nên đường ghi nhiều em không được lặp câu theo từng
 * em. Trần 900 tham số một câu (SQLite cũ 999) — cùng cỡ lô với `loadBundle`. Chỉ tham số theo VỊ TRÍ (`?`), xem chỗ vá ở trên.
 */
export const THAM_SO_TOI_DA = 900;

/** Chia `ds` thành lô ≤ `co` phần tử, gọi `fn(lo, '?,?,…')` — chuỗi `?` đúng số phần tử của lô, để đặt vào `IN (…)`. */
export function theoLo<T>(ds: readonly T[], fn: (lo: T[], ph: string) => void, co = THAM_SO_TOI_DA): void {
  for (let i = 0; i < ds.length; i += co) {
    const lo = ds.slice(i, i + co);
    fn(lo, lo.map(() => '?').join(','));
  }
}

/**
 * S5: DANH SÁCH `IN` MỘT THAM SỐ JSON — `x IN (${DS_JSON})` + tham số `JSON.stringify(ds)`. `IN (?,?,…)` sinh một chuỗi SQL cho MỖI độ dài:
 * Turso nhóm Top Queries theo chuỗi (phân mảnh), bộ nhớ câu PR-BN nhớ từng bản. Đây là MỘT chuỗi cho mọi độ dài.
 * json_each trả INTEGER cho số, TEXT cho chuỗi; so với cột thì SQLite ép theo kiểu cột như với `?` — vẫn dùng chỉ mục
 * (EXPLAIN: `SEARCH t USING INDEX … (col=?)` / `INTEGER PRIMARY KEY`, json_each là vòng ngoài — phép kiểm prS5JsonEach).
 * Chỉ số / chuỗi (không null, Buffer, boolean). Đặt `(${DS_JSON})` ở chỗ trước là `(${ph})`.
 */
/**
 * TOC-DO-2511: câu đọc nhớ trong request GET theo (văn bản, tham số) — `nho()`: câu ghi bất kỳ xoá nhớ, request ghi không nhớ. Dùng cho khối đọc mà một
 * request gọi hai lần với cùng tham số (Tổng quan kèm "Tất cả" + "Của tôi": `myWork` chạy hai lượt). Mảng trả về DÙNG CHUNG — nơi gọi không sửa tại chỗ.
 */
export const docNho = (sql: string, ...args: unknown[]): any[] => nho(`sql:${sql}|${JSON.stringify(args)}`, () => db().prepare(sql).all(...args) as any[]);
/**
 * Đợt 19 (N385): câu nhiều dòng về một ô JSON thay vì từng dòng — qua mạng mỗi ô đỡ phần khung `{"type":…,"value":…}`. `cot` = tên cột của `sql`, đúng thứ tự.
 * KHÔNG dùng khi có blob, số nguyên vượt 2^53, số thực quá 15 chữ số, hay cột là kết quả hàm JSON (`json_…`: sẽ lồng thành mảng / đối tượng thay vì chữ).
 */
export function docGoi(sql: string, cot: readonly string[], ...args: unknown[]): any[] {
  const r = db().prepare(`SELECT json_group_array(json_array(${cot.map((c) => `"${c}"`).join(',')})) AS goi FROM (${sql})`).get(...args) as { goi: string };
  const ds = JSON.parse(r.goi) as unknown[][];
  demDong(ds.length - 1, sql);   // bộ đếm vẫn thấy đủ dòng (ô gói đã đếm 1) — trần `TRAN_DONG` không giảm giả
  return ds.map((d) => Object.fromEntries(cot.map((c, i) => [c, d[i]])));
}
export const DS_JSON = 'SELECT value FROM json_each(?)';
/**
 * Lô của `theoLoJson`: một tham số không chạm trần 900, nhưng giữ trần độ dài chuỗi gửi qua mạng (10 000 id ≤ ~80 KB JSON). Trang thường
 * dưới vài nghìn id nên chỉ một câu; danh sách lớn hơn tách lô như cũ.
 */
export const LO_JSON = 10_000;
/** Như `theoLo` nhưng `fn(json, lo)` — `json` là tham số DUY NHẤT cho `IN (${DS_JSON})` (dùng lại nhiều chỗ trong câu thì truyền lại `json`). */
export function theoLoJson<T extends number | string>(ds: readonly T[], fn: (json: string, lo: T[]) => void, co = LO_JSON): void {
  for (let i = 0; i < ds.length; i += co) {
    const lo = ds.slice(i, i + co);
    fn(JSON.stringify(lo), lo);
  }
}

/**
 * GIAM-COMPUTE: `sql` lọc `WHERE <cot> IN (${DS_JSON})` (một tham số JSON) — gom dòng theo cột `cot` (giữ thứ tự câu), nhớ THEO ID trong request GET
 * (`nhoTheoId`). Hàm một id gọi `[id]`; nơi có cả tập (bảng kỹ năng hồ sơ HV) gọi trước với mọi id CÙNG `tienTo` + `sql` → mỗi id sau đó 0 câu.
 * Ngoài bộ nhớ (request ghi, phép kiểm gọi thẳng) chạy thẳng như cũ. Dòng trả về là bản chép nông — nơi gọi sửa tại chỗ không hỏng nhớ.
 */
export function docNhoTheoId(tienTo: string, ids: readonly number[], sql: string, cot = 'case_id'): Map<number, any[]> {
  return nhoTheoId(tienTo, [...ids], (thieu) => {
    const out = new Map<number, any[]>();
    theoLoJson(thieu, (json) => {
      for (const r of db().prepare(sql).all(json) as any[]) {
        const id = Number(r[cot]);
        if (!out.has(id)) out.set(id, []);
        out.get(id)!.push(r);
      }
    });
    return out;
  });
}

/**
 * PR-GVa (F01 = D13): KHOÁ GỬI mỗi lần mở form. Dòng `bang` của `nguoiCot = nguoiId` có khoá `khoa` → id, không có → null.
 * Khoá gắn người tạo: cùng mã từ người khác không trả dòng của người kia. `bang`/`nguoiCot` là hằng trong mã, không bao giờ từ thân yêu cầu.
 * Nơi gọi kiểm quyền và dữ liệu nhập TRƯỚC rồi mới tra khoá.
 */
export function theoKhoaGui(bang: 'tasks' | 'case_interventions' | 'case_followups', nguoiCot: string, nguoiId: number, khoa: string | null): number | null {
  if (!khoa) return null;
  return (db().prepare(`SELECT id FROM ${bang} WHERE ${nguoiCot} = ? AND idempotency_key = ? /* mot */`).get(nguoiId, khoa) as any)?.id ?? null;
}

/** Lỗi do unique index khoá gửi (hai lần gửi đồng thời cùng khoá) — để nơi gọi đọc lại dòng đã có thay vì báo lỗi. */
export const laTrungKhoa = (e: unknown): boolean =>
  /UNIQUE constraint failed: \w+\.\w+, \w+\.idempotency_key/i.test(String((e as any)?.message ?? e));

/** `INSERT INTO t (a, b, …)` + `VALUES (?,?,…),(…)` + `duoi` nhiều dòng một câu, chia lô theo trần tham số. Mọi dòng cùng số cột. */
export function chenNhieuDong(dau: string, dong: readonly unknown[][], duoi = ''): void {
  if (!dong.length) return;
  const cot = dong[0].length;
  const mot = `(${Array(cot).fill('?').join(',')})`;
  theoLo(dong, (lo) => {
    db().prepare(`${dau} VALUES ${lo.map(() => mot).join(',')}${duoi}`).run(...lo.flat());
  }, Math.max(1, Math.floor(THAM_SO_TOI_DA / cot)));
}

/**
 * AN-5: đầu mỗi lời gọi API, nếu kết nối còn một giao dịch bỏ dở (lần gọi trước trên cùng bản hàm bị cắt) thì cuộn lại. Không mở
 * kết nối mới nếu chưa có (`instance` rỗng → không có gì để dọn, không tốn lượt mạng). Trả true khi đã dọn.
 */
export function donGiaoDichTreo(): boolean {
  if (!instance || !instance.inTransaction) return false;
  try { instance.exec('ROLLBACK'); } catch { /* kết nối đã hỏng — giao dịch cũng mất theo */ }
  savepointDepth = 0;
  return true;
}
