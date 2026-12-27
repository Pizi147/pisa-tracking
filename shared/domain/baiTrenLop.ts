/** SV-BAI-LOP (V5 C11, T18) — Bài trên lớp: ghi tuỳ chọn, thang của bài (/10, /20, /40…), không quy đổi band, không vào MT / KPI, không sinh việc.
 * Biểu đồ Hồ sơ HV đặt chấm L / R thang 40 theo bảng quy đổi của Quản trị (N379): chỉ là chỗ vẽ, chữ vẫn ghi số câu, không lưu band. */
import { kiemBand } from './chamDiem.ts';

export const BAI_LOP_TEN_TOI_DA = 120;
export const BAI_LOP_NHAN_XET_TOI_DA = 500;
export const BAI_LOP_THANG_TOI_DA = 1000;

/** Đợt 42d-1 (N496 ⑤): cách chấm một bài — điểm trên thang · band · không điểm (chỉ đánh dấu đã làm). */
export type KieuBai = 'diem' | 'band' | 'khong';
/** Bài band chưa có band (HV không làm, hoặc bài riêng chưa chấm) lưu `thang` = 0 để còn biết là bài band; thang thật luôn lớn hơn 0. */
export const THANG_BAND_TRONG = 0;
/** Cách chấm của một dòng `bai_tren_lop`, kể cả dòng chưa có điểm. */
export const kieuBai = (b: { diem: number | null; thang: number | null; band: number | null }): KieuBai =>
  b.band != null || b.thang === THANG_BAND_TRONG ? 'band' : b.diem != null || b.thang != null ? 'diem' : 'khong';

/**
 * Đọc số GV vừa gõ ở ô điểm: "7,5" · "7/10" · "7." · "07" · band "65" = 6.5 · "-" = không làm · rỗng = trống.
 * Vượt thang, band lẻ hoặc chữ thì trả `loi`: không tự đoán, ô giữ nguyên số vừa gõ.
 */
export function docDiemGo(s: string, kieu: 'diem' | 'band', thang: number | null): { gt: number | '-' | null; loi: string | null } {
  let v = s.replace(/\s/g, '').replace(',', '.');
  if (!v) return { gt: null, loi: null };
  if (/^[-–]$/.test(v)) return { gt: '-', loi: null };
  if (kieu === 'diem' && v.endsWith(`/${thang}`)) v = v.slice(0, v.lastIndexOf('/'));
  if (kieu === 'band' && /^[1-9][05]$/.test(v) && v !== '10') v = `${v[0]}.${v[1]}`;
  v = v.replace(/\.$/, '');
  const n = Number(v), dung = /^\d+(\.\d{1,2})?$/.test(v) && (kieu === 'diem' ? n <= (thang ?? 0) : kiemBand(n) === null);
  return dung ? { gt: n, loi: null } : { gt: null, loi: kieu === 'diem' ? `0 đến ${thang}` : '0 đến 9, bước 0.5' };
}

/**
 * Ghi chung: HV nào được điền `moi`, HV nào đã có số khác. Không tích thì chỉ điền ô trống; đã tích thì đúng các HV đó, kể cả HV đã có; `de` (nút Ghi đè) thì điền hết.
 * HV đã đúng `moi` không vào danh sách nào. Nhận xét chung: nơi gọi lọc HV theo ô tích rồi truyền `tich` rỗng (nhận xét luôn chỉ điền ô trống).
 */
export function chonDien(o: readonly { hv: number; gt: unknown }[], moi: unknown, tich: ReadonlySet<number>, de: boolean): { ghi: number[]; conLai: number[] } {
  const khac = o.filter((x) => (!tich.size || tich.has(x.hv)) && x.gt !== moi);
  const duoc = (x: { gt: unknown }) => de || tich.size > 0 || x.gt == null || x.gt === '';
  return { ghi: khac.filter(duoc).map((x) => x.hv), conLai: khac.filter((x) => !duoc(x)).map((x) => x.hv) };
}

/** Một HV một nhận xét mỗi kỹ năng × tuần; dữ liệu cũ có thể nằm ở nhiều bài: nối bằng xuống dòng, bỏ trùng. */
export const gopNhanXet = (ds: readonly { nhanXet: string | null }[]): string => [...new Set(ds.map((x) => x.nhanXet?.trim()).filter(Boolean))].join('\n');

/** Mốc của một ô (N265): lần ghi muộn nhất trong các dòng của ô; ô trống = null. */
export const mocO = (ds: readonly { ghiLuc: string; suaLuc: string | null }[]): string | null =>
  ds.reduce<string | null>((m, x) => { const l = x.suaLuc ?? x.ghiLuc; return m === null || l > m ? l : m; }, null);
