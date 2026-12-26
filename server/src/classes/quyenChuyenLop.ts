import { PERMISSIONS, duocDoiKck } from '../../../shared/domain/index.ts';
import { DS_JSON, db } from '../db.ts';
import { COT_PRINCIPAL, boVaiCx, can, laAdminCua, laTvvChiNhanh, principalTuDong, vaiTaiChiNhanh, type Principal } from '../permissions.ts';

/**
 * QUYỀN CỦA LỆNH CHUYỂN LỚP + BÀN GIAO (PR-CT) — một nơi, không rải `can()` khắp nơi. Không quyền mới: ra lệnh = `class.edit` ở LỚP NGUỒN
 * (Head, Quản trị; CX có `class.edit` để chuyển lớp lẻ — N52 — nhưng KHÔNG chốt lộ trình: `coTheChotLoTrinh`, N63 ①), kiểm theo phân công Ở LỚP NGUỒN của lệnh, không theo ghi danh hiện tại (em đã chuyển rồi
 * GVCN cũ vẫn xác nhận được).
 */
export const coTheRaLenh = (p: Principal, lopNguonId: number): boolean => can(p, PERMISSIONS.CLASS_EDIT, { classId: lopNguonId });
/**
 * N143 (chủ SP 06/12, Q05): CHUYỂN LỚP (ra / sửa / huỷ / khôi phục quyết định chuyển lớp một em, chọn nhiều em ở lớp FT) — người ra lệnh (`class.edit`) HOẶC
 * Admin vận hành phủ chi nhánh lớp nguồn (quyền hẹp suy từ vai, như `duocSuaLichLop`). Admin KHÔNG có `class.edit` (sửa lớp đi hàm riêng, N496 ⑪), KHÔNG chốt lộ trình (`coTheChotLoTrinh`),
 * KHÔNG quyền Head ở bàn giao (`coTheRaLenh`). Chủ SP 07/12: lớp đích chi nhánh khác ĐƯỢC (gợi ý cùng chi nhánh trước — `xepLopDich`); HV phải thuộc
 * chi nhánh Admin (lớp nguồn). Huỷ / khôi phục quyết định chuyển lớp: được (trừ quyết định Head chốt — `khoaLenhNguoiKhac`); Xoá HV: không.
 * N286 (chủ SP 19/12): + TVV được gán chi nhánh lớp nguồn — mọi HV của lớp, cùng giới hạn như Admin.
 */
export const duocChuyenLop = (p: Principal, lopNguonId: number): boolean => coTheRaLenh(p, lopNguonId) || laAdminCua(p, { classId: lopNguonId }) || laTvvChiNhanh(p, { classId: lopNguonId });
/** PR-84: trong `ids`, ai CÒN chuyển lớp được ở lớp này (tài khoản còn hoạt động, còn vai, còn chi nhánh) — một câu cho cả lô, trước khi gửi tin có tên HV. */
export const conChuyenLop = (ids: readonly number[], lopNguonId: number): number[] => (ids.length
  ? db().prepare(`SELECT ${COT_PRINCIPAL} FROM users u WHERE u.id IN (${DS_JSON}) AND u.status = 'active' AND u.deleted_at IS NULL`).all(JSON.stringify(ids)) as any[] : [])
  .filter((r) => duocChuyenLop(principalTuDong(r), lopNguonId)).map((r) => r.u_id as number);
/** Đợt 53 (N52): đặt thêm KCK khi chuyển lớp — `raLenh` chặn và panel Chuyển lớp ẩn ô KCK cùng hỏi hàm này. */
export const datKckKhiChuyen = (p: Principal, lopNguon: { id: number; branch_id: number | null }): boolean =>
  duocDoiKck(vaiTaiChiNhanh(p, [lopNguon.branch_id]), can(p, PERMISSIONS.CYCLE_EDIT, { classId: lopNguon.id }));
/** N63 ①: chốt lộ trình Cuối khoá / Xét lại (Lộ trình tiếp theo, nháp, Chốt cả lớp, quyết Xét lại) — người ra lệnh trừ vai CX (CX chỉ xem). */
export const coTheChotLoTrinh = (p: Principal, lopNguonId: number): boolean => coTheRaLenh(boVaiCx(p), lopNguonId);
/**
 * N63 ① (rà PTA #1950 vòng 2): quyết định Cuối khoá do NGƯỜI KHÁC ra (Head chốt) = chốt lộ trình — CX không sửa / huỷ / khôi phục / ghi đè (`coTheChotLoTrinh`).
 * Lệnh CX tự ra (chuyển lớp lẻ, kể cả sát Final → `boi_canh = 'cuoi-khoa'`) và lệnh giữa khoá: `class.edit` như cũ (không khoá cứng lệnh của chính mình).
 */
export const khoaLenhNguoiKhac = (p: Principal, l: any): boolean => l.boi_canh === 'cuoi-khoa' && l.nguoi_ra_lenh !== p.userId && !coTheChotLoTrinh(p, l.lop_nguon_id);
export const LOI_LENH_HEAD = 'HV đã có quyết định lộ trình do Head chốt — nhờ Head sửa hoặc huỷ.';

/** Phân công ĐANG hiệu lực của một người ở một lớp — không dùng `student.edit` (Quản lý cũng có). Một câu. */
export function phanCongO(conn: any, userId: number, classId: number): { gvcn: boolean; kyNang: Set<string> } {
  const rows = conn.prepare(
    `SELECT is_core, skill FROM teacher_assignments WHERE user_id = ? AND class_id = ? AND status = 'active'`,
  ).all(userId, classId) as { is_core: number; skill: string | null }[];
  return { gvcn: rows.some((r) => !!r.is_core), kyNang: new Set(rows.map((r) => r.skill).filter((s): s is string => !!s)) };
}
