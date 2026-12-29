import { coONhapLienHe } from './hocVienLop.ts';

/**
 * LIÊN HỆ HỌC VIÊN (OV-10b, chủ SP 13/10) — SĐT em · phụ huynh (tên, quan hệ, SĐT). Không bắt buộc, trống = xoá; KHÔNG tính "Thiếu thông tin".
 * SĐT em mọi vai xem; phụ huynh chỉ vai nhập được (PR-27, `locLienHe`). Chỉ nhập ở Sửa thông tin hồ sơ HV + Sửa thông tin cả lớp; GV không thấy ô nhập.
 * Một phụ huynh / em — cần hai người thì ghi chung ô tên ("Long (bố) / Hoa (mẹ)").
 */
/** L42 (chủ SP 07/12): TẠM ẨN tên + SĐT phụ huynh ở mọi màn, không ô nhập nào hỏi PH. Dữ liệu cũ giữ trong CSDL — bật lại: `true`. */
export const HIEN_PH = false;

const KHOA_PH = ['parentName', 'parentRelation', 'parentPhone', 'parent_name', 'parent_relation', 'parent_phone'] as const;
/**
 * PR-27 (A1, rà toàn web 16/12): MỘT luật xem liên hệ PHỤ HUYNH ở MÁY CHỦ — mọi chỗ trả `lienHe` / hàng `students` gọi hàm này.
 * Thấy PH = vai nhập được liên hệ (`coONhapLienHe`: QL, Quản trị, GĐCN, TVV, Lead TVV, CX, Admin) ở chi nhánh của em / lớp (`vai` = `vaiTaiChiNhanh` / `vaiVoiEm`).
 * Vai khác (GV, BPXL, Head tutor…) nhận tên / quan hệ / SĐT PH = null (khoá camelCase lẫn snake_case). `HIEN_PH` chỉ là cờ HIỂN THỊ ở web (L42):
 * máy chủ vẫn gửi cho vai được xem — dữ liệu cũ giữ cho Sửa (không ghi đè) và bật lại cờ là có. Việc có luật riêng (Meeting `xemLienHePh`, Trao đổi với PH `coTheGhi`) giữ luật của việc.
 */
export function locLienHe<T extends object>(o: T, vai: readonly string[] | null | undefined): T {
  if (coONhapLienHe(vai)) return o;
  const r = { ...o } as Record<string, unknown>;
  for (const k of KHOA_PH) if (k in r) r[k] = null;
  return r as T;
}
export type LienHe = { phone: string | null; parentName: string | null; parentRelation: string | null; parentPhone: string | null };
export const TRUONG_LIEN_HE = ['phone', 'parentName', 'parentRelation', 'parentPhone'] as const;
export const NHAN_LIEN_HE: Record<(typeof TRUONG_LIEN_HE)[number], string> = {
  phone: 'SĐT HV', parentName: 'Tên phụ huynh', parentRelation: 'Quan hệ', parentPhone: 'SĐT phụ huynh',
};
/** Trần ký tự của ô chữ (sau khi bỏ khoảng trắng hai đầu). */
export const LIEN_HE_TOI_DA = { parentName: 100, parentRelation: 30, sdt: 25 } as const;
/** Gợi ý ô Quan hệ — gõ tự do, không danh mục. */
export const QUAN_HE_GOI_Y = ['Bố', 'Mẹ', 'Ông', 'Bà', 'Anh', 'Chị'] as const;

/**
 * SĐT: chỉ chữ số, dấu cách, `+` (đầu số), `.`, `-`; 8–15 chữ số. Trống → null. Lưu như người gõ (gộp dấu cách thừa).
 * Câu lỗi KHÔNG lặp lại số đã gõ (dữ liệu cá nhân không vào log máy chủ).
 */
export function docSoDienThoai(raw: unknown): { sdt: string | null; loi: string | null } {
  const s = String(raw ?? '').trim().replace(/\s+/g, ' ');
  if (!s) return { sdt: null, loi: null };
  const so = s.replace(/\D/g, '').length;
  if (s.length > LIEN_HE_TOI_DA.sdt || !/^\+?[\d .-]+$/.test(s) || so < 8 || so > 15) return { sdt: null, loi: 'chỉ gồm chữ số (cho phép dấu cách, +, ., -), 8–15 chữ số' };
  return { sdt: s, loi: null };
}

/** Đợt 25 c12: lỗi ngay ở ô SĐT tài khoản (Quản trị tạo / sửa, tự sửa hồ sơ); số đang lưu gửi lại nguyên thì không báo, như máy chủ. */
export function loiSdtTaiKhoan(moi: string, cu: string | null = null): string | null {
  const l = moi === (cu ?? '') ? null : docSoDienThoai(moi).loi;
  return l && l[0].toUpperCase() + l.slice(1);
}

/** Đợt 61 ý 84: cụm điểm đầu vào của lộ trình thành một chữ để so bản lúc mở form với bản đang lưu. `mt` = MT liên kết; `diem` = Overall, L, R, W, S, W1, W2 (đủ W1, W2 thì W tự tính, không so). */
export const khoaDauVao = (mt: number | null | undefined, diem: (number | null | undefined)[]): string =>
  (mt ? `mt:${mt}` : diem.some((x) => x != null) ? diem.map((x, i) => (i === 3 && diem[5] != null && diem[6] != null ? '' : x ?? '')).join('|') : '');

/** "Phạm Văn Long (bố)" · "Phạm Văn Long" · "(bố)" · null. */
export function chuPhuHuynh(l: Pick<LienHe, 'parentName' | 'parentRelation'> | null | undefined): string | null {
  const ten = l?.parentName?.trim() || null;
  const qh = l?.parentRelation?.trim().toLowerCase() || null;
  return ten && qh ? `${ten} (${qh})` : ten ?? (qh ? `(${qh})` : null);
}
