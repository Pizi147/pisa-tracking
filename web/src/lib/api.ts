/** Lớp gọi API + cache theo tài khoản. Đổi tài khoản là xoá sạch cache cũ. */
import { dich, t } from '../../../shared/i18n/index.ts';

/** Câu khi người dùng tự đóng hộp xác nhận (RKC) — `huy` = không phải lỗi; toast lỗi bỏ qua câu này. */
export const cauHuy = () => t('Đã huỷ — chưa làm gì.');
/** LUU-HET-PHIEN (GV báo 03/12): lời GHI gặp 401 — câu tại chỗ lưu thay "Lỗi 401 — thử lại" (`ChuLuu` không thêm "Không lưu được —" trước câu này). */
export const cauHetPhien = () => t('Bạn cần đăng nhập lại để lưu');

/** OV-14a (F09) + LUU-HET-PHIEN: MỌI lời gọi (tải lẫn ghi) gặp 401 = phiên đã hết — App hỏi lại phiên MỘT lần, hiện hộp đăng nhập lại; không coi như lỗi mạng. */
const ngheHetPhien = new Set<() => void>();
export function onHetPhien(f: () => void): () => void { ngheHetPhien.add(f); return () => { ngheHetPhien.delete(f); }; }
export class ApiError extends Error {
  constructor(public status: number, message: string, public details?: any, public huy = false) {
    super(message);
  }
  get hint(): string | undefined {
    return typeof this.details?.hint === 'string' ? dich(this.details.hint) : this.details?.hint;
  }
}

/** Câu lỗi theo thân lỗi máy chủ (`khoa` + `bien` hoặc `error`) — GET lẻ và phần lỗi của GET gộp (`taiTruocGop`) dùng chung. */
export const cauLoi = (status: number, payload: any): string =>
  typeof payload?.khoa === 'string' ? dich(payload.khoa, payload.bien) : typeof payload?.error === 'string' ? dich(payload.error) : t('Lỗi {status} — thử lại', { status });

const cache = new Map<string, unknown>();
/*
 * PR-CACHE (F01, F04): số lần xoá theo tiền tố ('' = đổi tài khoản, trúng mọi đường). Lời gọi ghi nhớ `theHe(path)` lúc BẮT ĐẦU;
 * phản hồi về mà thế hệ đã đổi thì là dữ liệu trước lần xoá (tài khoản cũ / trước khi ghi) — không được lưu lại.
 */
const lanXoa = new Map<string, number>();
const demXoa = (prefix: string) => lanXoa.set(prefix, (lanXoa.get(prefix) ?? 0) + 1);
/**
 * S5 LAM-MOI-HEP: tiền tố kết thúc bằng `$` (`invalidateDung`) = ĐÚNG đường `p` hoặc `p?…` — không trúng `/students/30` khi sửa `/students/3`, không trúng
 * đường con `/students/3/skill-board`. Mọi chỗ so tiền tố (bản nhớ, thế hệ, hook, gộp) đi qua hàm này.
 */
export function khopTienTo(path: string, prefix: string): boolean {
  if (!prefix.endsWith('$')) return path.startsWith(prefix);
  const p = prefix.slice(0, -1);
  return path === p || path.startsWith(`${p}?`);
}
export function theHe(path: string): number {
  let n = 0;
  for (const [p, c] of lanXoa) if (khopTienTo(path, p)) n += c;
  return n;
}
/**
 * `null` = vô hiệu toàn bộ; chuỗi = chỉ vô hiệu các đường dẫn bắt đầu bằng tiền tố đó. `luc` (chỉ vô hiệu gộp — `xaGop`): lúc lần ghi CUỐI gọi
 * `invalidateGop` cho tiền tố này — hook đã có bản tải bắt đầu từ lúc đó trở đi thì bản đó đã gồm lần ghi, khỏi tải lại (GIAM-COMPUTE).
 */
type InvalidateListener = (prefix: string | null, luc?: number) => void;
const listeners = new Set<InvalidateListener>();

/** Gọi khi đổi tài khoản: mọi dữ liệu của tài khoản cũ bị vô hiệu. */
export function invalidateAll() {
  demXoa('');
  cache.clear();
  listeners.forEach((l) => l(null));
}

/**
 * Vô hiệu hoá theo tiền tố đường dẫn, dùng sau khi ghi dữ liệu.
 * Chỉ các truy vấn khớp tiền tố mới tải lại — nếu đánh thức tất cả, một lần lưu ô này
 * sẽ khiến bảng đang nhập tải lại và làm mất bản nháp người dùng đang gõ ở ô khác.
 */
export function invalidate(prefix: string, luc?: number) {
  demXoa(prefix);
  for (const key of [...cache.keys()]) {
    if (khopTienTo(key, prefix)) cache.delete(key);
  }
  listeners.forEach((l) => l(prefix, luc));
  if (prefix === '/cases') invalidate('/tuyen/phoi_hop', luc);   // Đợt 42a: mỗi Case một dòng trong tuyến SOS — Case đổi thì tuyến đang mở tải lại
}
/** S5: vô hiệu ĐÚNG các đường (`khopTienTo`) — làm mới một em / một lớp / một Case sau lưu, không đánh thức đường con hay em khác. */
export function invalidateDung(p: string) { invalidate(`${p}$`); }
/** S5: Case / PA của MỘT em đổi → hồ sơ + thẻ kỹ năng đúng em (không bài trên lớp, Ý thức, em khác); không rõ em → mọi `/students` như cũ. */
export function lamMoiHoSoEm(sid: number | null | undefined) {
  if (!sid) { invalidate('/students'); return; }
  invalidateDung(`/students/${sid}`);
  invalidate(`/students/${sid}/skill-board`);
}

/*
 * W1 (giảm dòng đọc Turso, PTA 30/10): lưu MỖI ô điểm từng gọi `invalidate` ngay cho /classes, /my-work, /students, /tong-quan, /attempts →
 * mỗi ô kéo cả lưới lớp + /my-work (badge luôn gắn) tải lại. `invalidateGop` gom tiền tố, vô hiệu MỘT lần 1,5 s sau lần gọi cuối.
 * Số vẫn đúng khi người dùng NHÌN: trang / khối nào gắn hoặc đổi đường khớp tiền tố đang chờ thì xả ngay (`xaGop(path)` trong `batDauTai`),
 * đổi trang thì xả hết (App) — không nơi nào còn báo việc đã xong.
 */
export const GOP_VO_HIEU_MS = 1500;
/** Tiền tố đang chờ → lúc lần ghi cuối gọi gộp cho nó (`luc` của listener). */
const choGop = new Map<string, number>();
let henGop: ReturnType<typeof setTimeout> | null = null;
export function invalidateGop(...prefixes: string[]) {
  const bayGio = Date.now();
  for (const p of prefixes) choGop.set(p, bayGio);
  if (henGop) clearTimeout(henGop);
  henGop = setTimeout(() => { henGop = null; xaGop(); }, GOP_VO_HIEU_MS);
}
/** Xả ngay các tiền tố đang chờ: không truyền = tất cả; truyền `path` = chỉ tiền tố mà `path` bắt đầu bằng. */
export function xaGop(path?: string) {
  const ds = [...choGop].filter(([p]) => path === undefined || khopTienTo(path, p));
  if (!ds.length) return;
  for (const [p] of ds) choGop.delete(p);
  if (!choGop.size && henGop) { clearTimeout(henGop); henGop = null; }
  ds.forEach(([p, luc]) => invalidate(p, luc));
}

/** OV-14a (F03): như `invalidate` nhưng KHÔNG gọi tải lại — chỉ để lời gọi đang bay của tiền tố này về sau bị bỏ (đã tự cập nhật tại chỗ). */
export function boLoiGoiDangBay(prefix: string) { demXoa(prefix); }

export function onInvalidate(fn: InvalidateListener) {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}

/*
 * RKC (chủ SP 07/11 "không chặn cứng"): máy chủ trả 409 `{ canXacNhan }` cho thao tác hậu quả lớn (`canXacNhan`, server/src/util.ts) →
 * hỏi người dùng bằng hộp chung (`HopXacNhanChung`), đồng ý thì gửi lại cùng header `x-xac-nhan: 1`. Mọi nơi gọi `api.*` có sẵn, không sửa từng chỗ.
 * Không có hộp (phép kiểm) / bấm Đóng → lỗi đi tiếp như cũ (câu hỏi = câu lỗi).
 */
/** N295 ㉑: việc chính vừa tự xong vì người này xong việc con cuối (header `x-tu-xong`) → `HopTuXong` hỏi Hoàn thành / Để mở. */
export type ViecTuXong = { loai: 'van_hanh' | 'sos'; id: number; nk?: number; ten?: string; /** Đợt 42a: tuyến SOS còn Case — không hỏi "Để mở". */ ngam?: true };
/** Hoàn tác trên thông báo (Toast) trả cả việc chính vừa tự xong: thông báo giữ id nhật ký các lần tự xong ngay trước nó, bấm thì các lần ghi kế tiếp mang theo — máy chủ kiểm lại từng id. */
let vuaTuXong: { nk: number; luc: number }[] = [];
export const nkVuaTuXong = (): number[] => vuaTuXong.filter((v) => Date.now() - v.luc < 5000).map((v) => v.nk);
let dangHoanTac: { nk: number[]; het: number } | null = null;
let khiHoanTac: ((nk: number[]) => void) | null = null;
export function datKhiHoanTac(fn: (nk: number[]) => void): () => void {
  khiHoanTac = fn;
  return () => { if (khiHoanTac === fn) khiHoanTac = null; };
}
/* ponytail: cửa sổ 5 giây thay vì nối từng lời gọi (nút Hoàn tác ở ~145 nơi trả `void`); lần ghi khác lọt vào cửa sổ vô hại vì máy chủ chỉ trả việc chính đang còn việc con mở. */
export function batHoanTac(nk: number[]): void {
  if (!nk.length) return;
  dangHoanTac = { nk, het: Date.now() + 5000 };
  khiHoanTac?.(nk);
}
/*
 * Đợt 81b: lần ghi về trễ hơn người dùng — bấm Hoàn thành rồi sang HV khác trước khi lưu xong, hoặc bấm Hoàn tác trên thông báo của trang trước. Trang đang mở không có bản
 * trước / sau của việc đó để so, nên App tải lại số ở menu ngay lúc ghi xong. Ghi và xem cùng một trang thì không gọi (giữ GIAM-COMPUTE).
 */
let trang = 0, tuTrangCu = 0, luGhiTre = 0, khiGhiTre: (() => void) | null = null, henGhiTre: ReturnType<typeof setTimeout> | undefined;
export const sangTrang = () => { trang++; };
/** Bọc nút của thông báo: bấm khi đã sang trang khác thì các lần ghi kế tiếp (cửa sổ 5 giây như `batHoanTac`) tính là ghi trễ; thông báo của chính lần ghi trễ thì luôn vậy. */
export const nutCuaTrang = (f: () => void) => { const tu = Date.now() - luGhiTre < 1000 ? -1 : trang; return () => { if (trang !== tu) tuTrangCu = Date.now() + 5000; f(); }; };
export function datKhiGhiTre(fn: () => void): () => void {
  khiGhiTre = fn;
  return () => { if (khiGhiTre === fn) khiGhiTre = null; };
}
let khiTuXong: ((ds: ViecTuXong[]) => void) | null = null;
export function datKhiTuXong(fn: (ds: ViecTuXong[]) => void): () => void {
  khiTuXong = fn;
  return () => { if (khiTuXong === fn) khiTuXong = null; };
}
/** `'giu'` = bấm nút không làm có tên riêng ("Giữ bản đó"); `false` = Đóng / Esc. */
type TraLoiHoi = boolean | 'giu';
let hoiXacNhan: ((cau: string, nut?: string, khong?: string) => Promise<TraLoiHoi>) | null = null;
/* Một hộp một lúc: hai request cùng cần hỏi (gõ nhanh hai ô) → hỏi lần lượt, không hộp sau đè hộp trước (promise treo). */
let hangHoi: Promise<unknown> = Promise.resolve();
const hoiLanLuot = (cau: string, nut?: string, khong?: string): Promise<TraLoiHoi> => {
  const p = hangHoi.then(() => (hoiXacNhan ? hoiXacNhan(cau, nut, khong) : false));
  hangHoi = p.catch(() => undefined);
  return p;
};
/** CAU-HINH-CASE-SOS: lỗi "danh mục vừa đổi" (nhóm / loại PA vừa bị ẩn) → phiên tải lại cấu hình (SessionProvider đặt). */
let khiDanhMucDoi: (() => void) | null = null;
export function datKhiDanhMucDoi(fn: () => void): () => void {
  khiDanhMucDoi = fn;
  return () => { if (khiDanhMucDoi === fn) khiDanhMucDoi = null; };
}
export function datHoiXacNhan(fn: (cau: string, nut?: string, khong?: string) => Promise<TraLoiHoi>): () => void {
  hoiXacNhan = fn;
  return () => { if (hoiXacNhan === fn) hoiXacNhan = null; };
}

/* CP-HO-SO-HV: lúc lần ghi (POST / PUT / PATCH / DELETE) gần nhất bắt đầu VÀ xong — bản vừa xem của hồ sơ HV bắt đầu tải trước mốc này thì không dùng lại (xem `conMoi`). */
let luGhi = 0;
export const luGhiCuoi = () => luGhi;
/*
 * KHOI-DONG-LANH #9 (do-compute.md): mỗi request chạy song song trên Netlify chiếm MỘT bản hàm — 20 GET cùng lúc (Xếp lịch MT nhiều lớp,
 * Lịch Test mở nhiều lớp) = tới 20 lần khởi động lạnh (Init ~0,6 s mỗi lần; log 30/11: 163/298 lần lạnh đến theo cụm cùng giây).
 * Trần `tranGet` GET đang chạy cùng lúc; còn lượt thì gọi NGAY (không chờ vi tác vụ). Ghi (POST/PUT…) không xếp hàng — lưu không chờ đọc.
 * Ngoài trình duyệt (phép kiểm giả `fetch`, nhiều lời gọi bỏ treo) không có trần — phép kiểm KHOI-LANH bật bằng `datTranGet`.
 */
let tranGet = 'window' in globalThis ? 4 : Infinity;
export const datTranGet = (n: number) => { tranGet = n; dangGet = 0; };   // chỉ phép kiểm: bỏ lượt của lời gọi giả bị bỏ treo
let dangGet = 0;
const hangGet: (() => void)[] = [];
const xinLuotGet = (): Promise<void> | null => (dangGet < tranGet ? (dangGet++, null) : new Promise<void>((r) => hangGet.push(r)));
const traLuotGet = () => { const tiep = hangGet.shift(); if (tiep) tiep(); else dangGet--; };
/** CV-4 (mockup v30 d2): câu hỏi 409 `canXacNhan` hỏi TẠI CHỖ (vd hàng "Đã chấm bởi … · Giữ / Ghi đè" dưới ô điểm) thay hộp chung. */
export type HoiTaiCho = (cau: string, nut?: string, khong?: string) => Promise<boolean>;
async function request<T>(method: string, path: string, body?: unknown, isForm = false, xacNhan: readonly string[] = [], hoi?: HoiTaiCho): Promise<T> {
  if (method !== 'GET') return guiRequest<T>(method, path, body, isForm, xacNhan, hoi);
  const cho = xinLuotGet();
  if (cho) await cho;
  try { return await guiRequest<T>(method, path, body, isForm, xacNhan); } finally { traLuotGet(); }
}
async function guiRequest<T>(method: string, path: string, body: unknown, isForm: boolean, xacNhan: readonly string[], hoi?: HoiTaiCho): Promise<T> {
  let res: Response;
  const tuTrang = trang;
  const hoanTac = method !== 'GET' && dangHoanTac && Date.now() < dangHoanTac.het ? dangHoanTac.nk : null;
  if (method !== 'GET') luGhi = Date.now();
  try {
    const headers: Record<string, string> = {};
    if (!isForm && body !== undefined) headers['Content-Type'] = 'application/json';
    if (xacNhan.length) headers['x-xac-nhan'] = xacNhan.map(encodeURIComponent).join(',');
    if (hoanTac) headers['x-hoan-tac'] = hoanTac.join(',');
    /* CP-HV-LOP: máy chủ nhớ trang theo cả mốc này — đọc sau lần ghi của chính mình không nhận bản nhớ cũ ở bản hàm Netlify khác. */
    if (method === 'GET' && luGhi) headers['x-lu-ghi'] = String(luGhi);
    res = await fetch(`/api${path}`, {
      method,
      credentials: 'same-origin',
      headers: Object.keys(headers).length ? headers : undefined,
      body: isForm ? (body as FormData) : body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (e) {
    /* Mất mạng / máy chủ không trả lời: trình duyệt ném TypeError "Failed to fetch" — người dùng cần câu tiếng Việt, không phải câu của trình duyệt. */
    if (e instanceof TypeError) throw new ApiError(0, t('Mất kết nối máy chủ — kiểm tra mạng rồi thử lại.'));
    throw e;
  }
  const text = await res.text();
  if (method !== 'GET') luGhi = Date.now();
  let payload: any = null;
  if (text) {
    /* HOTFIX-3: lỗi mà thân không phải JSON (vd 504 HTML của Netlify) → câu "Lỗi {status} — thử lại", không in nguyên HTML. */
    try { payload = JSON.parse(text); } catch {
      /* OV-14a (F10): 2xx mà thân không phải JSON (trang HTML của Netlify / Vite) KHÔNG phải dữ liệu — báo lỗi, không đưa HTML ra màn. */
      if (res.ok) throw new ApiError(res.status, t('Máy chủ trả dữ liệu lạ — thử lại.'));
    }
  }
  if (!res.ok) {
    if (res.status === 401) {
      ngheHetPhien.forEach((f) => f());
      if (method !== 'GET') throw new ApiError(401, cauHetPhien(), payload?.details);
    }
    /* PR-EN: câu lỗi dịch theo khoá (câu có biến) hoặc theo chính câu Việt; chưa có bản Anh → câu Việt máy chủ gửi (không vỡ).
       Mọi chỗ in `e.message` tự đúng tiếng, không phải sửa từng nơi gọi. */
    const cau = cauLoi(res.status, payload);
    const nut = typeof payload?.details?.nut === 'string' ? dich(payload.details.nut) : undefined;
    const khong = typeof payload?.details?.khong === 'string' ? dich(payload.details.khong) : undefined;   // chấm trùng: "Giữ điểm"
    const ma = payload?.details?.canXacNhan && typeof payload.details.ma === 'string' ? payload.details.ma as string : null;
    if (res.status === 409 && ma && !xacNhan.includes(ma) && (hoi || hoiXacNhan)) {
      const traLoi = await (hoi ?? hoiLanLuot)(cau, nut, khong);
      if (traLoi === true) return guiRequest<T>(method, path, body, isForm, [...xacNhan, ma], hoi);   // mỗi câu hỏi riêng — câu mới phát sinh sau thì hỏi tiếp
      /* Người dùng bấm Đóng / Esc = KHÔNG làm, không phải lỗi: dấu `huy` + câu trung tính; Toast bỏ qua, 409 xung đột thật vẫn là lỗi. */
      throw new ApiError(res.status, cauHuy(), traLoi === 'giu' ? { ...payload.details, giu: true } : payload?.details, true);
    }
    if (res.status === 400 && payload?.details?.danhMucDoi && khiDanhMucDoi) {
      khiDanhMucDoi();
      throw new ApiError(res.status, t('Danh mục vừa đổi, đã tải lại'), payload.details);
    }
    throw new ApiError(res.status, cau, payload?.details);
  }
  const tuXong = khiTuXong && method !== 'GET' ? res.headers?.get('x-tu-xong') : null;
  if (tuXong) try {
    const ds = JSON.parse(decodeURIComponent(tuXong)) as ViecTuXong[];
    vuaTuXong = [...vuaTuXong.filter((v) => Date.now() - v.luc < 5000), ...ds.flatMap((d) => (d.nk ? [{ nk: d.nk, luc: Date.now() }] : []))];
    khiTuXong!(ds.filter((d) => !d.ngam));
  } catch { /* hộp hỏi không được làm hỏng lần lưu đã xong */ }
  if (hoanTac) LAM_MOI_VIEC_CHINH.forEach((p) => invalidate(p));
  if (method !== 'GET' && (trang !== tuTrang || Date.now() < tuTrangCu)) { luGhiTre = Date.now(); clearTimeout(henGhiTre); henGhiTre = setTimeout(() => khiGhiTre?.(), 50); }   // sau khi nơi gọi làm mới xong; ghi liền mấy lần thì một lượt
  return payload as T;
}
/** Hoàn tác một ô mà người khác vừa sửa (409 `oVuaDoi`): không đè, nói ai và giá trị mới (không có chữ nào "chưa lưu"). */
export const cauHoanTacTrung = (e: any): string => {
  const d = e?.status === 409 && e.details?.truong ? e.details : null;
  if (!d) return e?.message ?? t('Chưa hoàn tác được — thử lại.');
  return d.chu ? t('{ai} vừa đổi thành {x}, không hoàn tác được', { ai: d.ai, x: dich(d.chu) }) : t('{ai} vừa sửa, không hoàn tác được', { ai: d.ai });
};
/** Việc chính vừa đổi trạng thái (Để mở / Hoàn tác) → danh sách, panel, Tổng quan đọc lại. */
export const LAM_MOI_VIEC_CHINH = ['/my-work', '/mgmt-tasks', '/tuyen', '/giao-viec', '/tong-quan'];

export const api = {
  get: <T,>(path: string) => request<T>('GET', path),
  post: <T,>(path: string, body?: unknown, o?: { hoi?: HoiTaiCho }) => request<T>('POST', path, body, false, [], o?.hoi),
  put: <T,>(path: string, body?: unknown, o?: { hoi?: HoiTaiCho }) => request<T>('PUT', path, body, false, [], o?.hoi),
  patch: <T,>(path: string, body?: unknown, o?: { hoi?: HoiTaiCho }) => request<T>('PATCH', path, body, false, [], o?.hoi),
  del: <T,>(path: string, body?: unknown) => request<T>('DELETE', path, body),
  upload: <T,>(path: string, form: FormData) => request<T>('POST', path, form, true),
  /** N369: gửi thẳng một tệp (trình duyệt tự đặt Content-Type theo loại tệp). */
  putTep: <T,>(path: string, tep: Blob) => request<T>('PUT', path, tep, true),
};

/** Đợt 28c: đặt sẵn bản nhớ của đường tĩnh (phần kèm phiên). */
export const datBanTinh = (path: string, d: unknown) => { cache.set(path, d); };

export async function cachedGet<T>(path: string): Promise<T> {
  if (cache.has(path)) return cache.get(path) as T;
  /* Đổi tài khoản / ghi trúng tiền tố lúc đang chờ → không lưu bản cũ (rà #254, PR-CACHE). */
  const g = theHe(path);
  const data = await api.get<T>(path);
  if (theHe(path) === g) cache.set(path, data);
  return data;
}
