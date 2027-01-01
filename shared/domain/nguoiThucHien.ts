/**
 * NGƯỜI THỰC HIỆN — MỘT kiểu chọn dùng chung cho mọi ô "Người thực hiện" / "Phụ trách" (PR-Form, F-2).
 *
 * Trước PR-Form mỗi ô tự làm theo cách riêng: có ô ghi tên tự do (`performerName`), có ô ngầm định
 * "bỏ trống = chính người ghi" mà không lưu ai. Nay một ô chọn — `ChonNguoi` (`web/src/ui/PeoplePicker.tsx`) —
 * dùng chung một kiểu dữ liệu và một luật đổi ra payload, để máy chủ chỉ phải kiểm ở MỘT chỗ
 * (`server/src/cases/nguoiThucHien.ts`).
 */

import { chuanTieuDe } from './nhapHocVien.ts';
import { t } from '../i18n/index.ts';

/** Lọc danh sách CÓ SẴN của ô `ChonNguoi` kiểu `ds` (phân công GV, học viên của lớp, lớp — `ChonLop`) theo chữ gõ — không dấu,
 *  bỏ khoảng trắng ("ft101" ra "MB FT 101"); ai khớp đúng chữ nhất lên trước, bằng nhau thì giữ thứ tự. */
export function locNguoiChon<T extends { ten: string; nhom?: string }>(ds: readonly T[], go: string): T[] {
  const gon = (s: string) => chuanTieuDe(s).replace(/ /g, '');
  const q = gon(go);
  return q ? xepKhop(ds.filter((x) => gon(x.ten).includes(q)), go, (x) => x.ten, (x) => x.nhom) : [...ds];
}
/** 0 trọn chữ, đúng dấu · 1 đầu chữ, đúng dấu · 2 trọn chữ, bỏ dấu · 3 đầu chữ, bỏ dấu · 4 khớp giữa chữ. */
function hangKhop(ten: string, go: string): number {
  const dau = (s: string) => ` ${s.normalize('NFC').toLowerCase().replace(/\s+/g, ' ').trim()}`, tron = (s: string) => ` ${chuanTieuDe(s)}`;
  return [dau, tron].flatMap((f) => [` ${f(ten)} `.includes(`${f(go)} `), f(ten).includes(f(go))]).concat(true).indexOf(true);
}
/** Đợt 79c: gõ "Hà Thu" thì "Nguyễn Hà Thu" đứng trên "Hà Thuỳ", "Kha Thu". Nhóm (`nhom`) vẫn liền nhau: nhóm có người khớp nhất lên trước. `ds` đã xếp theo luật của ô. */
export function xepKhop<T>(ds: readonly T[], go: string, ten: (x: T) => string, nhom: (x: T) => unknown): T[] {
  if (!go.trim()) return [...ds];
  const hang = new Map(ds.map((x) => [x, hangKhop(ten(x), go)])), cua = new Map<unknown, number>();
  for (const x of ds) cua.set(nhom(x), Math.min(cua.get(nhom(x)) ?? 9, hang.get(x)!));
  const thuTu = [...cua.keys()];
  return [...ds].sort((a, b) => cua.get(nhom(a))! - cua.get(nhom(b))! || thuTu.indexOf(nhom(a)) - thuTu.indexOf(nhom(b)) || hang.get(a)! - hang.get(b)!);
}

/** Rời ô gõ mà chưa chọn: chữ gõ khớp ĐÚNG MỘT người → người đó; còn lại → null (xoá chữ gõ, không chọn bừa). */
export function chotChuGo<T>(go: string, khop: readonly T[]): T | null {
  return go.trim() && khop.length === 1 ? khop[0] : null;
}

/** Nhóm người hợp lệ cho một ô chọn: PA học thuật chỉ nhận giáo viên, Ý thức nhận cả giáo viên lẫn quản lý. */
/** `gv_speaking` (chủ SP 10/11): người chấm Speaking chéo — giáo viên có kỹ năng S trong hồ sơ. */
export const NHOM_NGUOI = ['giao_vien', 'nhan_vien', 'gv_speaking'] as const;
export type NhomNguoi = (typeof NHOM_NGUOI)[number];

export type NguoiChon =
  | { kieu: 'toi' }
  | { kieu: 'tai_khoan'; id: number; ten: string; phu?: string }
  | { kieu: 'ngoai'; ten: string; /** TU-a: dòng phụ khi hiện (Tutor, Tutor khác) — không gửi máy chủ. */ phu?: string };

/** Payload gửi máy chủ cho PA HỌC THUẬT — cột `performer_user_id` / `performer_name`. */
export function nguoiThanhPayload(v: NguoiChon | null): {
  performerSelf?: true; performerUserId?: number; performerName?: string;
} {
  if (!v) return {};
  if (v.kieu === 'toi') return { performerSelf: true };
  if (v.kieu === 'tai_khoan') return { performerUserId: v.id };
  return { performerName: v.ten.trim() };
}

/**
 * Payload gửi máy chủ cho Ý THỨC — cột `performed_by` / `performer_name`.
 *
 * `toi` gửi KHÔNG GÌ CẢ: máy chủ tự lấy người đang đăng nhập khi thiếu người (K2-6d) — khác PA
 * học thuật, nơi `performerSelf: true` là một lựa chọn tường minh.
 */
export function nguoiThanhPayloadYThuc(v: NguoiChon | null): { performedBy?: number; performerName?: string } {
  if (!v || v.kieu === 'toi') return {};
  if (v.kieu === 'tai_khoan') return { performedBy: v.id };
  return { performerName: v.ten.trim() };
}

/** Câu báo thiếu gì, hoặc `null` nếu đã đủ. */
export function nguoiThieu(v: NguoiChon | null, batBuoc: boolean): string | null {
  if (!v) return batBuoc ? t('Chọn người thực hiện.') : null;
  if (v.kieu === 'ngoai' && v.ten.trim().length < 2) return t('Gõ tên ngoài hệ thống (ít nhất 2 ký tự).');
  return null;
}
