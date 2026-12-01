/**
 * Việc CÓ HẠN của Công việc + "người xem QL chi nhánh" — sổ nghĩa vụ (`soNghiaVu.ts` · `tinhViecChiNhanh`) đọc việc mở của chi nhánh qua đây.
 * Nhóm có thể ra dòng quá hạn có hạn + người giữ thật (RA-LOI-0711h, DEM-QUA-HAN): Nhập điểm (bài, sổ riêng), Kết quả PA (nghĩa vụ riêng), Ý thức trừ Xử lý vi phạm
 * bắt buộc, Thiếu dữ liệu (không hạn), việc chưa ai giữ — không vào.
 */
import { db } from '../db.ts';
import { nho } from '../platform/nguCanhRequest.ts';
import type { Principal } from '../permissions.ts';
import type { WorkGroupKey } from '../worklist/mywork.ts';

export const VIEC_CO_HAN: ReadonlySet<WorkGroupKey> = new Set<WorkGroupKey>([
  'cause', 'ghi_nhan_xet', 'xac_nhan_pa', 'xem_nx_s', 'phoi_hop_sos', 'mini_test', 'no_plan', 'bao_ph_yt', 'phoi_hop_tvv', 'buoc_tiep', 'ban_giao', 'yt_xu_ly',
  /* N92 (chủ SP 30/11): mọi việc có hạn + một người — Phân tích vẫn chỉ hiện phần GV (đọc theo người). */
  'yt_thuc_hien', 'yt_tra_lai', 'yt_hoi_tinh_hinh', 'meeting_xep_lich', 'meeting_ket_qua', 'nhan_tin',
  /* Tuyến quá hạn PR-B (spec 5.2, N92): KQ thi thật · Khai bậc HV cũ có hạn → vào sổ (Bảng vận hành đọc sổ). */
  'thi_that', 'khai_bac',
]);

/**
 * Người giữ việc theo Công việc "Tất cả" của QUẢN LÝ chi nhánh (vai `manager` ở `cn`, không là người cụ thể) — bảng, panel bảng và hồ sơ GV (GV tự xem,
 * QL, QT) cùng MỘT cách gán: việc "chưa ai giữ" mà nhiều người làm được (Bước tiếp, Trao đổi với PH dự phòng QL) không thành việc của từng QL / TVV kiêm GV.
 */
export const quanLyCn = (cn: number): Principal => nho(`pt-gv:ql-cn:${cn}`, () => {
  /* TOC-DO-2511c: quyền vai `manager` không theo chi nhánh — một câu cho mọi chi nhánh trong request. */
  const perms = nho('pt-gv:ql-quyen', () => (db().prepare(`SELECT p.key AS k FROM role_permissions rp JOIN roles r ON r.id = rp.role_id JOIN permissions p ON p.id = rp.permission_id
    WHERE r.key = 'manager'`).all() as any[]).map((r) => r.k as string));
  return { userId: -cn, code: '', fullName: '', title: null, roleKeys: ['manager'], assignments: [],
    grants: [{ id: 0, roleKey: 'manager', roleName: '', branchId: cn, branchName: null, permissions: new Set(perms) }] };
});

/**
 * QL của MỌI chi nhánh `cns` (một grant mỗi chi nhánh) — sổ việc nhiều chi nhánh một lượt Công việc / Case (`tinhViecNhieuChiNhanh`).
 * `userId` âm RIÊNG cho từng tập chi nhánh (≤ −1 000 000, không trùng `-cn` của `quanLyCn`): khoá nhớ theo người (`ds-case:<userId>`…) của [A,B] không bị [A,C] dùng lại (rà #2154).
 */
const ID_TAP_CN = new Map<string, number>();
export const quanLyNhieuCn = (cns: readonly number[]): Principal => {
  const khoa = [...new Set(cns)].sort((a, b) => a - b).join(',');
  const userId = ID_TAP_CN.get(khoa) ?? ID_TAP_CN.set(khoa, -1_000_000 - ID_TAP_CN.size).get(khoa)!;
  return { ...quanLyCn(cns[0]), userId, grants: cns.flatMap((cn) => quanLyCn(cn).grants) };
};
