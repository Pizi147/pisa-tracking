import { t } from '../../../../shared/i18n/index.ts';   // đường tương đối: phép kiểm (Node) nạp thẳng tệp này

export type LoaiTask = 'case' | 'vi-pham' | 'tinh-hinh';
/** Khung việc có sẵn của "+ Task", đúng thứ tự trên menu (chủ SP 14/11, lời 17). Thêm khung mới = thêm một dòng ở đây. */
export const MUC_TASK: readonly [LoaiTask, string][] = [['case', t('Case')], ['vi-pham', t('Vi phạm / Nhắc nhở')], ['tinh-hinh', t('Tình hình học tập')]];

type GrantTask = { role: string; permissions: readonly string[] };
/**
 * N458: mục khung của "+ Task" ở Công việc theo quyền trong phiên (0 request) — cùng luật với cờ máy chủ của Hồ sơ HV (`canReport`, `canRecord`, `coTheBao` / `coTheHoi`).
 * Quyền của vai GV chỉ tính khi đang có lớp. `hoi`: Tình hình là "Hỏi" (phía TVV), không "Báo". `caChiNhanh`: mục có quyền ngoài vai GV → tìm HV cả phạm vi, không chỉ lớp mình dạy.
 */
export function mucTaskCongViec(grants: readonly GrantTask[], coLop: boolean, laTvv: boolean): { muc: LoaiTask[]; hoi: boolean; caChiNhanh: LoaiTask[] } {
  const co = (quyen: string, ngoai: readonly string[] = []) => grants.some((g) => !ngoai.includes(g.role) && (coLop || g.role !== 'teacher') && g.permissions.includes(quyen));
  const bao = !laTvv && co('violation.record', ['cx']);
  const hoi = !bao && (laTvv || co('student.edit_more') || co('request.approve'));
  const ngoaiGv: Record<LoaiTask, boolean> = { case: co('sos.report', ['teacher']), 'vi-pham': co('violation.record', ['teacher']), 'tinh-hinh': hoi || co('violation.record', ['cx', 'teacher']) };
  const muc = MUC_TASK.map(([k]) => k).filter((k) => (k === 'case' ? co('sos.report') : k === 'vi-pham' ? co('violation.record') : bao || hoi));
  return { muc, hoi, caChiNhanh: muc.filter((k) => ngoaiGv[k]) };
}
