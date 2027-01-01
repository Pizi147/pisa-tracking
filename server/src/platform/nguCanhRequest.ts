import { AsyncLocalStorage } from 'node:async_hooks';
import { xoaBoNhoDoc } from './boNhoDoc.ts';
import type { CauDoc } from './docTurso.ts';

/**
 * NGỮ CẢNH REQUEST (PR-TD, tốc độ trên Turso). Turso trả lời qua mạng (~20–50 ms mỗi câu) — các trang tổng quan
 * gọi hàng trăm câu lặp lại cùng một tra cứu (chi nhánh của một lớp, ngày nghiệp vụ, danh sách Case…) trong một
 * request. Kho này giữ (a) bộ nhớ tạm cho những tra cứu đó và (b) bộ đếm câu SQL.
 *
 * GET: bộ nhớ đầy đủ (`coNho()` = true — các hàm chọn đường đọc theo lô / cả bảng lớp đã nhớ). Có một lệnh `run()` (ghi) trong một request GET (ví dụ
 * `ensurePeriod`, cập nhật phiên) thì xoá sạch bộ nhớ ngay — đơn giản hơn nhiều so với theo dõi bảng nào vừa đổi,
 * và đúng: dữ liệu vừa ghi có thể ảnh hưởng bất kỳ tra cứu nào đã nhớ trước đó.
 * TD-GHI (chủ SP 18/11): request GHI mở bộ nhớ HẸP — `nho()` vẫn tắt, `coNho()` vẫn false (đường SQL giữ nguyên như trước); chỉ (a) `nhoTheoId`
 * (luôn trả bản chép) giữ tới câu ghi kế tiếp — mọi `run`, câu `RETURNING`, mọi `exec` trừ SAVEPOINT / RELEASE xoá sạch; (b) `nhoTheoBang` giữ tới
 * câu ghi vào chính bảng nguồn (lưu điểm hỏi lộ trình ×15, phân công lớp ×9…).
 *
 * KHÔNG import db.ts ở đây — db.ts import file này để gọi demCau()/xoaNho() (giống platform/hanGio.ts).
 */

type Kho = {
  /** null = không mở bộ nhớ (ngoài request: `voiXacNhan` không kho). */
  nho: Map<string, unknown> | null;
  /** TD-GHI: request ghi — `nho` chỉ phục vụ `nhoTheoId`, sống tới câu ghi kế tiếp; `nho()` tắt, `coNho()` = false (xem đầu tệp). */
  ghi?: boolean;
  /** TD-GHI: kho ngoài của `trongBoNho` mở trong request ghi — câu ghi bên trong cũng xoá nhớ của kho ngoài. */
  cha?: Kho;
  /** TD-GHI: `nhoTheoBang` của request ghi — khoá → bảng nguồn + giá trị; câu ghi nhắc tới bảng nguồn thì quên khoá đó. */
  theoBang?: Map<string, { bang: readonly string[]; giaTri: unknown }>;
  /** n = số câu SQL, dong = số dòng các câu trả về (TD2-0: `[cham]` in cả hai); top = 3 câu đọc nhiều dòng nhất (TD3-0). */
  dem: Dem;
  /** TL-NEN: mốc chung đọc kèm câu phiên (`MocHeThong`, platform/mocHeThong.ts) — không có = không có phiên. */
  moc?: unknown;
  /** TL-NEN: request này đã ghi DB (sau bước kiểm phiên) → không dùng nhớ tiến trình của bảng tham chiếu nữa. */
  coGhi?: boolean;
  /** Bộ nhớ MỘT request cho giá trị chỉ đổi qua đúng một hàm có tên (xem `nhoCaRequest`) — mở cho MỌI request, kể cả ghi; `xoaNho` KHÔNG xoá. */
  rieng?: Map<string, unknown>;
  /** Đợt 86: câu lùi mốc quét của request ghi qua API (`datSauGhi`) — đi cùng lượt `COMMIT` của giao dịch gộp. */
  sauGhi?: SauGhi;
  /** TOC-PUT: bảng request đã GHI (bảng đích, `ghiNhanBang`); '*' = có câu ghi không rõ bảng (DDL, ROLLBACK…). Chỉ ở kho gốc của request. */
  bangGhi?: Set<string> | '*';
  /** N279 ①: người đang thao tác (phiên của request) — xem `nguoiLam`. */
  nguoiLam?: number;
  /** RKC (chủ SP 07/11 "không chặn cứng"): các câu hỏi người dùng đã đồng ý (header `x-xac-nhan`, mã câu) — xem `canXacNhan` (util.ts). '*' = mọi câu (phép kiểm). */
  xacNhan?: ReadonlySet<string> | '*';
  /** N295 ㉑: việc chính vừa TỰ xong do chính người bấm request này xong việc con cuối — `wrap` trả ở header `x-tu-xong`, web hỏi Hoàn thành / Để mở. */
  tuXong?: ViecTuXong[];
  /** Đợt 43c: id việc chính request này vừa giao, hoặc việc đang mở vừa nhận thêm HV / cặp đổi GV, xem `ghiVuaSinh`. Ở kho GỐC. */
  vuaSinh?: number[];
  /** Đợt 43c: lượt vừa ra SOS (việc chính SOS vừa mở) ở lần lưu điểm này, xem `ghiVuaRaSos`. Ở kho GỐC. */
  vuaRaSos?: number[];
  /** N295 ㉑: request phát từ nút Hoàn tác trên thông báo — id nhật ký các lần tự xong của lần bấm đó (header `x-hoan-tac`), xem `hoanTacTuXong`. */
  hoanTac?: readonly number[];
  /** Đợt 19 (N385): kết quả `docTruoc` (db.ts) đã đọc, chờ nơi dùng — khoá câu + tham số; mọi câu ghi bỏ hết. Ở kho GỐC. */
  truoc?: Map<string, CauTruoc>;
  /** Đợt 21 Việc 6: kết quả các hàm `motLanTinh` (db.ts) đã chạy xong trong `docTruoc`, chờ lượt chạy thật lấy — mọi câu ghi bỏ hết. Ở kho GỐC. */
  xongThu?: Map<object, unknown>;
  /** Đợt 20 (N387): câu đọc lần trước của đúng trang này + câu lần này đã dùng (platform/nhoCau.ts). Ở kho GỐC. */
  nhoCau?: NhoCau;
};
/** `cho` = câu của lần trước chưa ai dùng · `dung` = câu lần này đã dùng, thành danh sách của lần sau · `lan` = số lần đã gửi · `kin` = mã phiên, câu mang nó không được nhớ. */
export type NhoCau = { cho: Map<string, CauDoc>; dung: Map<string, CauDoc>; lan: number; hong?: true; kin?: string };
/** `xong`: đã chạy sau lần ghi cuối, nên lúc trả lời không phải chạy lại. Ở kho gốc của request. */
export type SauGhi = { cau: () => CauDoc; xong: boolean };
export type CauTruoc = { sql: string; dong: unknown[]; xem?: boolean };
/** Tín hiệu dừng của `docTruoc`: hàm đang được hỏi câu đọc kế tiếp. Nơi `catch` lỗi đọc DB phải ném lại. */
export const DUNG_GOM = new Error('docTruoc: dừng ở câu đọc đầu tiên');

/** Việc chính vừa tự xong (chỉ tên — không lộ nội dung khác). `nk` = id nhật ký lần tự xong. */
export type ViecTuXong = { loai: 'van_hanh' | 'sos'; id: number; nk: number; ten: string; /** Đợt 42a: không hỏi "Để mở" (tuyến SOS còn Case), vẫn gửi `nk` để Hoàn tác trả việc chính về. */ ngam?: true };

/**
 * TD3-0: `top` gộp theo câu (`sql` = 80 ký tự đầu, gộp khoảng trắng; không lưu tham số) — câu chạy nhiều lần (theo lô, theo em) cộng dồn,
 * vì câu đọc nhiều dòng thường là câu lặp. `theoCau` chỉ giữ số dòng theo câu của MỘT request.
 */
/** `ghi`: số lần `run` / `exec` (TURSO-LOG-1311: bộ thử lại mất kết nối biết request đã ghi chưa — app.ts `thuLaiKhiMatKetNoi`). */
/** `turso` (chỉ khi đọc / ghi qua `docTurso.ts`): số lượt mạng, ms chờ, dòng Turso phải đọc — vào log mỗi lời gọi, biết ngay đường nào chờ mạng, đường nào đọc nhiều. */
export type Dem = { n: number; dong: number; ghi: number; top: Array<{ sql: string; dong: number }>; theoCau: Map<string, number>; turso?: { luot: number; ms: number; doc: number } };
const demMoi = (): Dem => ({ n: 0, dong: 0, ghi: 0, top: [], theoCau: new Map() });

const kho = new AsyncLocalStorage<Kho>();

/** Tổng câu SQL từ lúc tiến trình khởi động — dùng cho phép kiểm ĐO (chênh lệch trước/sau một đoạn mã). */
let tongCau = 0;
/** Tổng dòng SQL trả về từ lúc tiến trình khởi động (TD2-0) — phép kiểm ĐO trừ trước/sau như `tongCau`. */
let tongDong = 0;

export function chayTrongRequest<T>(method: string, fn: () => T, xacNhan?: ReadonlySet<string>, hoanTac?: readonly number[]): T {
  return kho.run({ nho: new Map(), ghi: method !== 'GET', dem: demMoi(), xacNhan, hoanTac }, fn);
}

/** N279 ①: ghi người của phiên vào request (bước kiểm phiên, auth.ts). */
export function datNguoiLam(userId: number): void {
  const s = kho.getStore();
  if (s) s.nguoiLam = userId;
}
/** Người vừa GÂY RA câu ghi — không nhận tin của chính mình. GET (quét khi đọc, máy tự làm) / việc đêm / lệnh ops → null: ai giữ việc cũng nhận. */
export function nguoiLam(): number | null {
  let s = kho.getStore();
  while (s?.cha) s = s.cha;
  return s?.ghi ? s.nguoiLam ?? null : null;
}
/** Đang nâng cấp DB (`migrate()`, đồng bộ) — việc sinh bù từ dữ liệu cũ không phải việc mới, không gửi chuông. */
let dangNangCap = false;
export const laNangCap = (): boolean => dangNangCap;
export function khiNangCap<T>(fn: () => T): T {
  dangNangCap = true;
  try { return fn(); } finally { dangNangCap = false; }
}

/**
 * RKC: header `x-xac-nhan` = các mã câu đã đồng ý (`encodeURIComponent`, nối ","). MỖI câu hỏi phải được đồng ý riêng — đồng ý câu A không cho qua
 * hậu quả B phát sinh sau (B → 409 lần nữa, web hỏi tiếp). Hỏng mã → bỏ qua (coi như chưa đồng ý).
 */
export function docXacNhan(h: unknown): ReadonlySet<string> | undefined {
  if (typeof h !== 'string' || !h) return undefined;
  const out = new Set<string>();
  for (const m of h.split(',')) { try { out.add(decodeURIComponent(m)); } catch { /* mã hỏng */ } }
  return out;
}

/** RKC: người dùng đã đồng ý câu `ma` trong request hiện tại? Ngoài request → false. */
export function daXacNhan(ma: string): boolean {
  const x = kho.getStore()?.xacNhan;
  return x === '*' || !!x?.has(ma);
}

/** RKC: chạy `fn` (đồng bộ) như mọi câu hỏi ĐÃ được đồng ý. Dùng CHÍNH kho của request, không mở bản sao: câu ghi bên trong phải để dấu (`bangGhi`, `coGhi`) cho phần sau, không thì phần sau đọc giá trị đã nhớ từ trước khi ghi. */
export function voiXacNhan<T>(fn: () => T): T {
  const s = kho.getStore();
  if (!s) return kho.run({ nho: null, dem: demMoi(), xacNhan: '*' }, fn);
  const cu = s.xacNhan;
  s.xacNhan = '*';
  try { return fn(); } finally { s.xacNhan = cu; }
}

/** N239: request này coi câu `ma` là ĐÃ đồng ý từ đây về sau — người dùng đã đồng ý cảnh báo đó ở xem trước (vd Quản trị bấm "Vẫn xếp vào tuần này"
 *  khi xem trước báo vượt thứ tự MT), lúc lưu không hỏi lại lần hai. Ngoài request: không làm gì. */
export function dongYThem(ma: string): void {
  const s = kho.getStore();
  if (s && s.xacNhan !== '*') s.xacNhan = new Set([...(s.xacNhan ?? []), ma]);
}

/** db.ts gọi ở mỗi `run` / `exec`: request đang chạy đã ghi DB (TL-NEN — bảng tham chiếu có thể vừa đổi, xem `nhoThamChieu`). */
export function daGhiDb(): void {
  const s = kho.getStore();
  if (s) { s.coGhi = true; s.dem.ghi++; }
}

/** TURSO-LOG-1311: câu GHI chạy qua `all()` / `get()` (`… RETURNING`) — chỉ đếm cho bộ thử lại; KHÔNG đặt `coGhi` (mocHeThong cố ý giữ nhớ bảng tham chiếu). */
export function demGhi(): void {
  const s = kho.getStore();
  if (s) s.dem.ghi++;
}

/** Đặt mốc chung của request (`resolveSession`, SAU ghi mốc dùng phiên — ghi đó không chạm bảng tham chiếu). Không có kho → bỏ qua. */
export function datMoc(m: unknown): void {
  const s = kho.getStore();
  if (!s) return;
  s.moc = m;
  s.coGhi = false;
}

/** Đổi mốc GIỮA request (lượt quét vừa nhận): giữ dấu "đã ghi" của request — `datMoc` xoá nó, `nhoTheoGhi` sẽ trả số cũ. */
export function doiMoc(m: unknown): void {
  const s = kho.getStore();
  if (s) s.moc = m;
}

/** Mốc chung của request hiện tại (undefined = ngoài request hoặc không có phiên). */
export function layMoc(): unknown {
  return kho.getStore()?.moc;
}

const khoGoc = (): Kho | undefined => { let s = kho.getStore(); while (s?.cha) s = s.cha; return s; };
/** Kho gửi trước của request (`tao` = mở nếu chưa có). */
export const khoTruoc = (tao = false): Map<string, CauTruoc> | undefined => { const s = khoGoc(); return tao && s ? s.truoc ??= new Map() : s?.truoc; };
/** Kết quả chờ lấy của `motLanTinh` (`tao` = mở nếu chưa có). */
export const khoXongThu = (tao = false): Map<object, unknown> | undefined => { const s = khoGoc(); return tao && s ? s.xongThu ??= new Map() : s?.xongThu; };
/** Đợt 20 (N387): danh sách câu của trang đang mở — chỉ request GET đã qua kiểm phiên mới có (`moNhoCau`). */
/** Đợt 86: khai câu chạy ngay sau mỗi `COMMIT` của giao dịch gộp trong request này. */
export const datSauGhi = (cau: () => CauDoc): SauGhi => { const o = { cau, xong: false }, s = khoGoc(); if (s) s.sauGhi = o; return o; };
export const laySauGhi = (): SauGhi | undefined => khoGoc()?.sauGhi;
export const khoNhoCau = (): NhoCau | undefined => khoGoc()?.nhoCau;
export const datNhoCau = (n: NhoCau): void => { const s = khoGoc(); if (s) s.nhoCau = n; };
/** Câu gửi trước chưa ai dùng — phép kiểm báo tên. */
export const cauTruocChuaDung = (): string[] => [...khoTruoc()?.values() ?? []].filter((c) => !c.xem).map((c) => c.sql);

/** N295 ㉑: nhớ việc chính vừa tự xong của request (ngoài request / không phải người bấm → bỏ qua). */
export function ghiTuXong(ds: readonly ViecTuXong[]): void {
  const s = khoGoc();
  if (!s || nguoiLam() === null) return;
  for (const d of ds) if (!s.tuXong?.some((x) => x.loai === d.loai && x.id === d.id)) (s.tuXong ??= []).push(d);
}
/** Đợt 43c (N494 mục 8 ②): nhớ việc chính vừa giao để đường ghi trả cho web mở khung (`viecChinhVuaSinh`). Ngoài request thì bỏ qua. */
export function ghiVuaSinh(ids: readonly number[]): void {
  const s = khoGoc();
  if (s) for (const id of ids) if (!s.vuaSinh?.includes(id)) (s.vuaSinh ??= []).push(id);
}
export const layVuaSinh = (): readonly number[] => khoGoc()?.vuaSinh ?? [];
export function ghiVuaRaSos(attemptId: number): void { const s = khoGoc(); if (s && !s.vuaRaSos?.includes(attemptId)) (s.vuaRaSos ??= []).push(attemptId); }
export const layVuaRaSos = (): readonly number[] => khoGoc()?.vuaRaSos ?? [];
export const layTuXong = (): readonly ViecTuXong[] => khoGoc()?.tuXong ?? [];
/** Header `x-hoan-tac`: id nhật ký, nối "," — chỉ là gợi ý của web, máy chủ kiểm lại từng id. Hỏng → bỏ qua. */
export const docHoanTac = (h: unknown): readonly number[] | undefined =>
  (typeof h === 'string' && /^\d{1,15}(,\d{1,15}){0,499}$/.test(h) ? h.split(',').map(Number) : undefined);
export const layHoanTac = (): readonly number[] => khoGoc()?.hoanTac ?? [];

/**
 * TOC-PUT (chủ SP 30/11, giảm compute): db.ts gọi ở MỌI câu ghi (`run`, `RETURNING`, `exec`) — nhớ bảng đích. BEGIN / COMMIT / SAVEPOINT / RELEASE không đổi
 * dữ liệu; câu không đọc được bảng đích (DDL, ROLLBACK, `exec` nhiều câu) → '*' (coi như đã ghi mọi bảng). Trigger chỉ ghi `attempt_skills`, `sos_cases`,
 * `nghia_vu`, `discipline_measures`, `moc_he_thong` (xem `nhoTheoBang`) — nơi hỏi `chuaGhiBang` không được hỏi năm bảng đó.
 */
export function ghiNhanBang(sql: string | null | undefined): void {
  if (sql && /^\s*(BEGIN|COMMIT|END|SAVEPOINT|RELEASE)\b/i.test(sql)) return;
  khoTruoc()?.clear();   // Đợt 19: ghi rồi thì kết quả gửi trước là cũ
  khoXongThu()?.clear();
  const b = sql ? bangDichGhi(sql) : null;
  if (b !== 'demo_sessions') xoaBoNhoDoc();   // CP-HV-LOP: mọi câu ghi (trừ mốc dùng phiên) xoá bộ nhớ đọc theo tiến trình
  const s = khoGoc();
  if (s?.sauGhi) s.sauGhi.xong = false;
  if (!s || s.bangGhi === '*') return;
  s.bangGhi = !b ? '*' : new Set(s.bangGhi ?? []).add(b);
}

/** TOC-PUT: request hiện tại CHƯA ghi vào bảng nào trong `bang` — nhớ theo tiến trình (khoá phiên bản DB) vẫn dùng được ở request ghi. Ngoài request → true. */
export function chuaGhiBang(bang: readonly string[]): boolean {
  const g = khoGoc()?.bangGhi;
  return !g || (g !== '*' && !bang.some((b) => g.has(b)));
}

/** Request hiện tại đã ghi DB từ lúc đặt mốc chưa? */
export function coGhiTrongRequest(): boolean {
  return !!kho.getStore()?.coGhi;
}

/**
 * Đóng băng một tầng trước khi nhớ (chỉ khi `PISA_DONG_BANG_NHO=1`, dùng trong phép kiểm ĐO): lộ ngay chỗ nơi gọi lỡ
 * sửa giá trị dùng chung (`push`, gán thuộc tính, `sort` tại chỗ…) — sửa sẽ ném lỗi thay vì âm thầm làm hỏng request
 * khác dùng chung bộ nhớ. Chỉ một tầng: mảng → freeze mảng + freeze từng phần tử là object thường; object thường →
 * freeze chính nó. `Map`/`Set` làm giá trị nhớ: `Object.freeze` không ném lỗi nhưng KHÔNG chặn được `.set()/.add()` —
 * đây là giới hạn đã biết, không có cách nào đóng băng nội dung một Map bằng JS thuần.
 */
function dongBangMotTang<T>(giaTri: T): T {
  if (Array.isArray(giaTri)) {
    for (const phanTu of giaTri) {
      if (phanTu && typeof phanTu === 'object') Object.freeze(phanTu);
    }
    Object.freeze(giaTri);
  } else if (giaTri && typeof giaTri === 'object') {
    Object.freeze(giaTri);
  }
  return giaTri;
}

/** Đọc qua bộ nhớ: có kho và đang mở bộ nhớ (GET) → tính một lần rồi nhớ; ngoài ra → tính thẳng, không nhớ. */
export function nho<T>(khoa: string, tinh: () => T): T {
  const s = kho.getStore();
  if (!s || s.nho === null || s.ghi) return tinh();   // TD-GHI: request ghi không nhớ giá trị dùng chung (nơi gọi có thể sửa tại chỗ)
  if (s.nho.has(khoa)) return s.nho.get(khoa) as T;
  let giaTri = tinh();
  if (process.env.PISA_DONG_BANG_NHO === '1') giaTri = dongBangMotTang(giaTri);
  s.nho.set(khoa, giaTri);
  return giaTri;
}

/**
 * Nhớ MỘT request cho giá trị cấu hình ít đổi, đọc ở cả request GHI (nơi `nho` không mở): công tắc "Mở sửa lịch Test" được hỏi mỗi lần kiểm
 * khoá cuối tuần — ghi hàng loạt hỏi từng em thì tốn một câu mỗi em. CHỈ dùng cho giá trị có MỘT nơi duy nhất đổi nó, và nơi đó gọi
 * `quenNhoCaRequest(khoa)` ngay sau khi ghi (ghi từ request khác không ảnh hưởng — request đang chạy chấp nhận thấy bản lúc nó bắt đầu hỏi).
 * Ngoài request (phép kiểm gọi thẳng hàm, lệnh ops) → tính thẳng, không nhớ.
 */
export function nhoCaRequest<T>(khoa: string, tinh: () => T): T {
  const s = kho.getStore();
  if (!s) return tinh();
  const m = (s.rieng ??= new Map());
  if (m.has(khoa)) return m.get(khoa) as T;
  const v = tinh();
  m.set(khoa, v);
  return v;
}
export function quenNhoCaRequest(khoa: string): void {
  kho.getStore()?.rieng?.delete(khoa);
}

/**
 * TD-GHI (chủ SP 18/11): như `nho`, nhưng ở request GHI giá trị sống qua các câu ghi KHÔNG ghi vào bảng nguồn `bang` — lưu điểm hỏi lộ trình (`learning_cycles`)
 * ×15, phân công lớp ×9 xen giữa ~50 câu ghi vào bảng điểm / Case. Câu ghi (`run`, `RETURNING`) có bảng ĐÍCH (INSERT / REPLACE INTO, UPDATE, DELETE FROM)
 * là một bảng nguồn → quên khoá; không đọc được bảng đích, hoặc `exec` (BEGIN / COMMIT / ROLLBACK / DDL, trừ SAVEPOINT / RELEASE) → quên hết.
 * `bang` phải liệt kê ĐỦ mọi bảng `tinh` đọc. Trigger ghi sang bảng khác thì ở đây không thấy: trigger hiện có chỉ ghi `attempt_skills`, `sos_cases`,
 * `nghia_vu`, `moc_he_thong` → KHÔNG dùng hàm này cho giá trị đọc từ bốn bảng đó. GET / `trongBoNho` / ngoài request → đúng như `nho`.
 * Giá trị dùng chung trong request — nơi gọi KHÔNG sửa tại chỗ.
 */
/** TOC-PUT: giá trị `nhoTheoBang` của kho ngoài (request ghi) khi đang trong `trongBoNho`. */
const khoNgoai = (s: Kho | undefined, khoa: string) => { for (let c = s?.cha; c; c = c.cha) { const v = c.theoBang?.get(khoa); if (v) return v; } return undefined; };
export function nhoTheoBang<T>(bang: readonly string[], khoa: string, tinh: () => T): T {
  const s = kho.getStore();
  if (!s?.ghi) {
    /* TOC-PUT: `trongBoNho` trong request ghi (sổ nghĩa vụ) — dùng giá trị kho ngoài đã nhớ (câu ghi bên trong vẫn quên khoá ở kho ngoài). */
    const cu = khoNgoai(s, khoa);
    return cu ? cu.giaTri as T : nho(khoa, tinh);
  }
  const m = (s.theoBang ??= new Map());
  const cu = m.get(khoa);
  if (cu) return cu.giaTri as T;
  let giaTri = tinh();
  if (process.env.PISA_DONG_BANG_NHO === '1') giaTri = dongBangMotTang(giaTri);
  m.set(khoa, { bang, giaTri });
  return giaTri;
}

/** Bảng đích của MỘT câu ghi (câu đầu tiên khớp — CTE của SQLite không chứa câu ghi; upsert `DO UPDATE` cùng bảng với INSERT). null = không đọc được. */
const DICH_GHI = /\b(?:INSERT(?:\s+OR\s+\w+)?\s+INTO|REPLACE\s+INTO|UPDATE(?:\s+OR\s+\w+)?|DELETE\s+FROM)\s+(?:["`[]?\w+["`\]]?\.)?["`[]?(\w+)/i;   // `main.x` → x
export const bangDichGhi = (sql: string): string | null => DICH_GHI.exec(sql)?.[1]?.toLowerCase() ?? null;

/** db.ts gọi ở mỗi câu ghi: `sql` = câu ghi (quên khoá có bảng đích trong `bang`); null = quên hết (`exec`). Cả kho ngoài của `trongBoNho`. */
export function quenTheoBang(sql: string | null | undefined): void {
  let dich: string | null | undefined;
  for (let s = kho.getStore(); s; s = s.cha) {
    if (!s.theoBang?.size) continue;
    if (dich === undefined) dich = sql ? bangDichGhi(sql) : null;
    if (!dich) { s.theoBang.clear(); continue; }
    for (const [k, v] of s.theoBang) if (v.bang.includes(dich)) s.theoBang.delete(k);
  }
}

/** Đặt thẳng một giá trị vào bộ nhớ (dùng khi nạp trước theo lô — `napTruocPhamVi`). Không có bộ nhớ → bỏ qua. */
export function datNho<T>(khoa: string, giaTri: T): void {
  const s = kho.getStore();
  if (!s || s.nho === null || s.ghi) return;   // TD-GHI: request ghi — `nho()` không đọc, chỉ `nhoTheoId` dùng bộ nhớ (`datNhoVao`)
  datNhoVao(s.nho, khoa, giaTri);
}
function datNhoVao(m: Map<string, unknown>, khoa: string, giaTri: unknown): void {
  m.set(khoa, process.env.PISA_DONG_BANG_NHO === '1' ? dongBangMotTang(giaTri) : giaTri);
}

/**
 * TD2-a: đọc NHIỀU id theo lô nhưng nhớ THEO TỪNG ID (`${tienTo}${id}`) — các màn danh sách gọi lại cùng tập lượt 2–3 lần mỗi request
 * (`loadSkillRows`, câu điểm của `loadBundle`). Chỉ hỏi `doc` với id chưa nhớ; id không có dòng nhớ `[]`. Không có bộ nhớ → gọi thẳng
 * `doc(ids)` như cũ. Có bộ nhớ → Map MỚI (chỉ id có dòng, theo thứ tự `ids`), mảng và từng dòng chép nông: nơi gọi sửa tại chỗ không
 * làm hỏng bộ nhớ dùng chung.
 */
export function nhoTheoId<T extends object>(tienTo: string, ids: number[], doc: (thieu: number[]) => Map<number, T[]>,
  /**
   * TOC-PUT: bảng nguồn ĐỦ (như `nhoTheoBang`, kể cả bảng nguồn của trigger ghi vào bảng đọc) — request ghi nhớ theo bảng (sống qua câu ghi không chạm
   * bảng nguồn) thay vì quên ở mọi câu ghi; `trongBoNho` trong request ghi dùng lại bản kho ngoài. Không truyền = như cũ.
   */
  bang?: readonly string[]): Map<number, T[]> {
  const s = kho.getStore();
  if (!s || s.nho === null) return doc(ids);
  const tb = bang && s.ghi ? (s.theoBang ??= new Map()) : null;
  const lay = (k: string): unknown => (tb ? tb.get(k)?.giaTri : s.nho!.get(k) ?? (bang ? khoNgoai(s, k)?.giaTri : undefined));
  /* Xếp theo id: hai nơi hỏi cùng một tập khác thứ tự ra cùng một câu (`docTruoc` gửi một lần). */
  const thieu = [...new Set(ids)].filter((id) => lay(tienTo + id) === undefined).sort((a, b) => a - b);
  if (thieu.length) {
    const moi = doc(thieu);
    for (const id of thieu) {
      if (tb) tb.set(tienTo + id, { bang: bang!, giaTri: process.env.PISA_DONG_BANG_NHO === '1' ? dongBangMotTang(moi.get(id) ?? []) : moi.get(id) ?? [] });
      else datNhoVao(s.nho, tienTo + id, moi.get(id) ?? []);
    }
  }
  const out = new Map<number, T[]>();
  for (const id of ids) {
    const rows = lay(tienTo + id) as T[];
    if (rows.length && !out.has(id)) out.set(id, rows.map((r) => ({ ...r })));
  }
  return out;
}

/** Đang có bộ nhớ mở không (request GET, hoặc bên trong `trongBoNho`)? */
export function coNho(): boolean {
  const s = kho.getStore();
  return !!s && s.nho !== null && !s.ghi;
}

/** Khoá này đã có giá trị nhớ chưa? Dùng để bỏ bớt phần tử đã nạp khi nạp trước theo lô (`napTruocPhamVi`). */
export function coKhoa(khoa: string): boolean {
  const s = kho.getStore();
  return !!s && s.nho !== null && !s.ghi && s.nho.has(khoa);
}
/** PR-21b: tập id GỢI Ý của request GET — hàm nhớ theo id gộp tập này vào lần đọc đầu (một câu cho mọi nơi gọi sau), không ai cần thì không đọc. Request ghi: bỏ qua. */
export const datGoiY = (ten: string, ids: readonly number[]): void => datNho(`goi-y:${ten}`, [...new Set(ids)]);
export const goiY = (ten: string): readonly number[] => (coKhoa(`goi-y:${ten}`) ? nho<number[]>(`goi-y:${ten}`, () => []) : []);

/** Xoá sạch bộ nhớ hiện có (không đóng kho — bộ đếm câu vẫn tiếp tục cộng dồn cho request) — cả kho ngoài của `trongBoNho` (TD-GHI). */
export function xoaNho(): void {
  for (let s = kho.getStore(); s; s = s.cha) s.nho?.clear();
}

/** TD-GHI: câu ghi không qua `run` (`RETURNING` qua `all` / `get`, `exec` trừ SAVEPOINT / RELEASE) — xoá nhớ nếu đang trong request ghi. GET giữ như cũ. */
export function xoaNhoNeuRequestGhi(): void {
  for (let s = kho.getStore(); s; s = s.cha) if (s.ghi) { xoaNho(); return; }
}

/**
 * Mở một bộ nhớ TẠM cho riêng lời gọi của `fn`, dùng khi một hàm đọc nặng (`listCases`) muốn tự nhớ trong lượt gọi
 * của mình dù được gọi NGOÀI một request GET (phép kiểm gọi thẳng hàm, lệnh ops, hàm định kỳ). Đã có bộ nhớ (đang
 * trong một request GET, hoặc lồng trong một `trongBoNho` khác) → dùng lại kho đó, không mở thêm. Dùng chung `dem`
 * với kho ngoài (nếu có) để câu SQL chạy trong bộ nhớ tạm không lọt khỏi bộ đếm của request đang chạy.
 */
export function trongBoNho<T>(fn: () => T): T {
  const s = kho.getStore();
  if (s && s.nho !== null && !s.ghi) return fn();
  return kho.run({ nho: new Map(), dem: s?.dem ?? demMoi(), moc: s?.moc, coGhi: s?.coGhi, cha: s }, fn);   // TL-NEN: giữ mốc phiên — quét vẫn theo mốc
}

/** Gọi mỗi lần chạy một câu SQL thật (`get`/`run`/`iterate` — KHÔNG gọi cho `all`, xem chú thích ở db.ts). */
export function demCau(): void {
  const s = kho.getStore();
  if (s) s.dem.n++;
  tongCau++;
}

/** Gọi với số dòng một câu SQL trả về (`all` → length, `get` → 0/1; chỉ cộng, không JSON hoá — TD2-0) và câu đó (TD3-0, top 3). */
export function demDong(k: number, sql: string): void {
  tongDong += k;
  const s = kho.getStore();
  if (!s) return;
  const d = s.dem;
  d.dong += k;
  if (!k) return;
  const cau = sql.replace(/\s+/g, ' ').trim().slice(0, 80);
  const tong = (d.theoCau.get(cau) ?? 0) + k;
  d.theoCau.set(cau, tong);
  const cu = d.top.find((c) => c.sql === cau);
  if (cu) cu.dong = tong;
  else if (d.top.length < 3 || tong > d.top[2].dong) d.top.splice(2, 1, { sql: cau, dong: tong });
  d.top.sort((a, b) => b.dong - a.dong);
}

/** Một lượt mạng tới Turso: ms chờ + dòng đã đọc (`rows_read` Turso trả kèm mỗi câu). */
export function demTurso(ms: number, doc: number): void {
  const d = kho.getStore()?.dem;
  if (!d) return;
  const t = (d.turso ??= { luot: 0, ms: 0, doc: 0 });
  t.luot++; t.ms += ms; t.doc += doc;
}
/** ` · Turso <lượt> lượt <ms> ms <dòng> đọc` cho log; rỗng khi không đi Turso. */
export const tursoLog = (dem: Dem | undefined): string => (dem?.turso ? ` · Turso ${dem.turso.luot} lượt ${Math.round(dem.turso.ms)} ms ${dem.turso.doc} đọc` : '');

/** `top` dạng một dòng cho log `[cham]`/`[sql]`: ` · top: <dòng> <sql> | …` (rỗng nếu không có). */
export function topLog(dem: Dem | undefined): string {
  return dem?.top.length ? ` · top: ${dem.top.map((c) => `${c.dong} ${c.sql}`).join(' | ')}` : '';
}

/** Tổng dòng SQL trả về từ lúc tiến trình khởi động — phép kiểm ĐO tự trừ trước/sau. */
export function soDongSql(): number {
  return tongDong;
}

/** Tổng câu SQL từ lúc tiến trình khởi động (không riêng một request) — phép kiểm ĐO tự trừ trước/sau. */
export function soCauSql(): number {
  return tongCau;
}

/** Bộ đếm của request đang chạy (tham chiếu sống — đọc `.n` sau khi request xong), hoặc null nếu không trong request. */
export function demHienTai(): Dem | null {
  return kho.getStore()?.dem ?? null;
}
