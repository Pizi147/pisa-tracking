/**
 * Đợt 42a (N479, khung v75 màn 5): Đang theo dõi chia năm mục. Mỗi dòng đúng một mục; số đầu trang và số ở cột mục cùng `soTheoDoi`.
 */
import { t } from '../i18n/index.ts';
import { soHanGio } from './hienThiNgay.ts';

export type MucTd = 'giao' | 'ph' | 'vh' | 'case' | 'da';
export const MUC_THEO_DOI: readonly (readonly [MucTd, string])[] = [['giao', t('Bạn giao')], ['ph', t('Đang phối hợp')], ['vh', t('Chuyển lớp')], ['case', t('Chỉ còn Case')], ['da', t('Vừa xong 7 ngày')]];
const VIEC_DOI_LOP: ReadonlySet<string> = new Set(['nhan_tin', 'ban_giao', 'ban_giao_mon', 'ban_giao_gv']);

/** `tuyenLoai` = loại tuyến của dòng (việc chính máy tạo của Chuyển lớp, Đổi GV: loại tuyến của nó). */
export function mucTheoDoi(d: { trangThai: 'mo' | 'xong' | 'bo'; toiGiao: boolean; loai: string; tuyenLoai: string | null; chiConCase: boolean }): MucTd {
  if (d.trangThai !== 'mo') return 'da';
  if (d.toiGiao) return 'giao';
  if (d.chiConCase) return 'case';
  return d.tuyenLoai === 'chuyen_lop' || d.tuyenLoai === 'doi_gv' || VIEC_DOI_LOP.has(d.loai) ? 'vh' : 'ph';
}
/** Việc còn phải theo: không đếm "Chỉ còn Case", "Vừa xong 7 ngày". */
export const soTheoDoi = (ds: readonly MucTd[]): number => ds.filter((m) => m !== 'case' && m !== 'da').length;

/** Dòng cùng lớp đứng liền nhau, lớp xếp theo dòng đầu tiên của nó trong `ds` (đã xếp hạn). Dòng không lớp đứng riêng. */
export function gopLop<T extends { lop: string | null }>(ds: readonly T[]): { lop: string | null; ds: T[] }[] {
  const ra: { lop: string | null; ds: T[] }[] = [], cho = new Map<string, T[]>();
  for (const d of ds) {
    const cu = d.lop && cho.get(d.lop);
    if (cu) { cu.push(d); continue; }
    const nhom = { lop: d.lop, ds: [d] };
    if (d.lop) cho.set(d.lop, nhom.ds);
    ra.push(nhom);
  }
  return ra;
}
type DongXepTd = { khan?: boolean; quaHan: boolean; han: string | null; gio?: string | null; sos?: number | null };
/** Trong mục: Khẩn, quá hạn, hạn gần, rồi SOS cao trước. */
export const xepTheoDoi = (a: DongXepTd, b: DongXepTd): number =>
  Number(!!b.khan) - Number(!!a.khan) || Number(b.quaHan) - Number(a.quaHan) || soHanGio(a.han, a.gio, b.han, b.gio) || (b.sos ?? 0) - (a.sos ?? 0);
