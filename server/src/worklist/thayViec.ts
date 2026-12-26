/**
 * Đợt 41c (N226 ④, N409, N502): MỘT hàm "người này thấy việc của ai" cho Hồ sơ Lớp (`classes/viecTheoEm.ts`) và Hồ sơ HV (`students/viecHocVien.ts`).
 * Chỉ quyền XEM danh sách. Làm được gì vẫn do `lamThayCua` và máy chủ kiểm lúc lưu, bằng tài khoản thật.
 */
import { PERMISSIONS } from '../../../shared/domain/index.ts';
import { can, isCoreTeacherOf, type Principal } from '../permissions.ts';
import { quyenQuanLy } from './xemViec.ts';
import type { WorkGroupKey } from './mywork.ts';

/** `het`: mọi việc · `cx`: việc mình + `NHOM_VIEC_CX` · `doi`: việc mình + TVV trong đội · `toi`: chỉ việc mình. Việc tự giao của người khác không ở mức nào. */
export type MucThay = 'het' | 'cx' | 'doi' | 'toi';

/** Nhóm việc của người khác mà CX thấy: SOS, vi phạm, tình hình, trao đổi với PH. Không Case, PA, bài chấm. */
export const NHOM_VIEC_CX: ReadonlySet<WorkGroupKey> = new Set<WorkGroupKey>([
  'phoi_hop_sos', 'meeting_xep_lich', 'meeting_ket_qua', 'yt_xu_ly', 'yt_tra_lai', 'khai_bac', 'yt_hoi_tinh_hinh', 'bao_ph_yt', 'phoi_hop_tvv', 'phoi_hop',
]);

/** Mức thấy việc ở MỘT lớp (`null` = HV chưa có lớp). Tài khoản nhiều vai lấy mức rộng nhất. 0 câu với người có lớp. */
export function mucThayViec(p: Principal, lop: { id: number; branchId: number | null } | null): MucThay {
  if (lop && isCoreTeacherOf(p, lop.id)) return 'het';
  if (can(p, PERMISSIONS.CASE_APPROVE, lop ? { classId: lop.id } : { anyScope: true })) return 'het';
  const cx = p.grants.filter((g) => g.roleKey === 'cx' && (g.branchId === null || !lop || g.branchId === lop.branchId));
  if (cx.some((g) => g.vaiThat !== 'lead_consultant')) return 'cx';
  return cx.length ? 'doi' : 'toi';
}

/**
 * Góc nhìn GĐCN của chi nhánh lớp cho GVCN: giữ `userId`, thêm một grant Quản lý. CHỈ để đọc danh sách việc của một lớp hay một HV: không đưa vào đường ghi,
 * không dùng tính `lamThay`, không trả ra ngoài khi chưa lọc đúng lớp / HV. Vai thật là `branch_director`: GĐCN không bao giờ giữ việc của Head (`giuViecQl`),
 * nên không việc nào thành "của bạn" nhờ góc nhìn này. Grant CX của tài khoản bỏ ra (nhánh CX của `myWork` tính lại "của tôi" theo vai khác).
 */
export function nhinCaLop(p: Principal, branchId: number): Principal {
  return { ...p, roleKeys: [...new Set([...p.roleKeys.filter((k) => k !== 'cx'), 'manager'])],
    grants: [...p.grants.filter((g) => g.roleKey !== 'cx'),
      { id: -1, roleKey: 'manager', vaiThat: 'branch_director', roleName: 'Góc nhìn lớp', branchId, branchName: null, permissions: quyenQuanLy() }] };
}
