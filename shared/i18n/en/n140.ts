/** N140 PR-A2 / A4 (đặc tả 2026-12-06-ra-soat/A-trach-nhiem-case.md): Case giữ ở GV cũ tới hết kỳ cuối · người nhận chọn Tiếp tục / Dừng hẳn. Khoá = chữ Việt. */
import type { Dich } from '../en.ts';

export const EN_N140 = {
  /* máy chủ — nhóm Công việc, lỗi */
  'Nhận Case': 'Take over case',
  'Chờ nhận Case': 'Awaiting case takeover',
  'GV cũ đã xong kỳ cuối của Case khi HV chuyển sang bạn. Mở Case, chọn Tiếp tục (bạn phụ trách, hạn tính từ hôm nay) hoặc Dừng hẳn.':
    'The previous teacher finished the last cycle of this case after the student moved to you. Open the case and choose Continue (you take charge, due dates restart today) or Stop.',
  '{cu} đã xong kỳ cuối — chọn Tiếp tục hoặc Dừng hẳn': '{cu} finished the last cycle — choose Continue or Stop',
  'Chọn Tiếp tục hoặc Dừng hẳn.': 'Choose Continue or Stop.',
  'Ghi lý do bàn giao ngay.': 'Enter a reason for handing over now.',
  'Case này không còn chờ nhận — tải lại trang.': 'This case is no longer awaiting takeover — reload the page.',
  'Không hoàn tác được nữa.': 'This can no longer be undone.',
  'Không tìm được người nhận ở lớp em đang học — chọn người phụ trách Case.': 'No receiver found in the student\'s current class — choose the case owner.',
  'Người phụ trách Case vừa đổi — tải lại trang.': 'The case owner just changed — reload the page.',
  'Chỉ Head bàn giao ngay được.': 'Only the Head can hand over now.',
  'Chỉ người nhận Case hoặc Head chọn được.': 'Only the case receiver or the Head can choose.',
  'Case này không đang giữ chờ bàn giao.': 'This case is not being held for handover.',
  'Dừng Case sau bàn giao': 'Case stopped after handover',
  /* web — panel Case (BanGiaoCase.tsx) */
  'Bạn giữ Case tới hết kỳ cuối': 'You keep this case until the last cycle ends',
  'Đang ở {ten} tới hết kỳ cuối': 'With {ten} until the last cycle ends',
  'Bàn giao ngay…': 'Hand over now…',
  'Bàn giao ngay': 'Hand over now',
  'Lý do bàn giao ngay': 'Reason for handing over now',
  'Đã bàn giao — chờ người nhận chọn': 'Handed over — waiting for the receiver to choose',
  'Chờ {ten} nhận Case từ {cu} · hạn {ngay}': 'Waiting for {ten} to take over from {cu} · due {ngay}',
  'Nhận Case từ {cu} · hạn {ngay}': 'Take over case from {cu} · due {ngay}',
  '{ten} nhận Case từ {cu} · hạn {ngay}': '{ten} takes over case from {cu} · due {ngay}',
  'Lý do dừng (không bắt buộc)': 'Reason for stopping (optional)',
  'Dừng hẳn Case': 'Stop case',
  'Dừng hẳn…': 'Stop…',
  'Tiếp tục theo dõi': 'Continue follow-up',
  'Đã nhận Case': 'Case taken over',
  'Đã giao Case cho {ten}': 'Case assigned to {ten}',
  'Đã dừng Case': 'Case stopped',
} satisfies Record<string, Dich>;
