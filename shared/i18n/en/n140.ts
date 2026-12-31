/** N140 PR-A2 / A4 (đặc tả 2026-12-06-ra-soat/A-trach-nhiem-case.md): Case giữ ở GV cũ tới hết kỳ cuối · người nhận chọn Tiếp tục / Dừng hẳn. Khoá = chữ Việt. */
import type { Dich } from '../en.ts';

export const EN_N140 = {
  /* máy chủ — nhóm Công việc, lỗi */
  'Nhận Case': 'Take over case', 'Chờ phân công GV': 'Waiting for a teacher',
  'Chờ nhận Case': 'Awaiting case takeover',
  'GV cũ đã xong kỳ cuối của Case khi HV chuyển sang bạn. Mở Case, chọn Tiếp tục (bạn phụ trách, hạn tính từ hôm nay) hoặc Dừng hẳn.':
    'The previous teacher finished the last cycle of this case after the student moved to you. Open the case and choose Continue (you take charge, due dates restart today) or Stop.',
  '{cu} đã xong kỳ cuối — chọn Tiếp tục hoặc Dừng hẳn': '{cu} finished the last cycle — choose Continue or Stop',
  'Chọn Tiếp tục hoặc Dừng hẳn.': 'Choose Continue or Stop.',
  'Ghi lý do bàn giao ngay.': 'Enter a reason for handing over now.',
  'Case này không còn chờ nhận — tải lại trang.': 'This case is no longer awaiting takeover — reload the page.',
  'Không hoàn tác được nữa.': 'This can no longer be undone.',
  'Không tìm được người nhận ở lớp HV đang học — chọn người phụ trách Case.': 'No receiver found in the student\'s current class — choose the case owner.',
  'Người phụ trách Case vừa đổi — tải lại trang.': 'The case owner just changed — reload the page.',
  'Chỉ Head bàn giao ngay được.': 'Only the Head can hand over now.',
  'Chỉ người nhận Case hoặc Head chọn được.': 'Only the case receiver or the Head can choose.',
  'Case này không đang giữ chờ bàn giao.': 'This case is not being held for handover.',
  'Dừng Case sau bàn giao': 'Case stopped after handover',
  'Nhận Case {mon} · {ten} — Tiếp tục hoặc Dừng hẳn': 'Take over case {mon} · {ten} — Continue or Stop',
  'Nhận Case · {ten} — Tiếp tục hoặc Dừng hẳn': 'Take over case · {ten} — Continue or Stop',
  'Nhận Case · {ten} · từ {cu}': 'Take over case · {ten} · from {cu}',
  'Phải dạy ít nhất một kỹ năng — chọn kỹ năng cho cô/thầy này': 'Must teach at least one skill — pick a skill for this teacher',
  'Nhận Case · {mon} · {ten} · từ {cu}': 'Take over case · {mon} · {ten} · from {cu}',
  /* nhật ký */
  'Nhận Case (Tiếp tục)': 'Case taken over (continue)', 'Hoàn tác nhận Case': 'Undo case takeover', 'Bàn giao Case ngay': 'Case handed over now', 'Hoàn tác bàn giao Case ngay': 'Undo case handover', 'Trả Case về GV cũ': 'Case returned to previous teacher',
  /* Hướng dẫn — thẻ Nhận Case */
  'Mở Case, đọc PA và kết quả GV cũ đã ghi.': 'Open the case and read the actions and results the previous teacher recorded.',
  'Bấm <b>Tiếp tục</b> (bạn phụ trách) hoặc <b>Dừng hẳn…</b> (lý do không bắt buộc).': 'Click <b>Continue</b> (you take charge) or <b>Stop…</b> (reason optional).',
  'Tiếp tục: bạn phụ trách, hạn tính từ hôm nay; Dừng hẳn: Case đóng, PA đang chạy huỷ.': 'Continue: you take charge, due dates restart today; Stop: the case closes and running actions are cancelled.',
  'Bấm <b>Hoàn tác</b> trong 15 phút: Case về chờ nhận.': 'Click <b>Undo</b> within 15 minutes: the case goes back to awaiting takeover.',
  'Tiếp tục → ghi kết quả PA mỗi kỳ như Case của bạn.': 'Continue → record action results each cycle as your own case.',
  /* web — panel Case (BanGiaoCase.tsx) */
  'Bạn giữ Case tới hết kỳ cuối': 'You keep this case until the last cycle ends',
  'Đang ở {ten} tới hết kỳ cuối': 'With {ten} until the last cycle ends',
  'Bàn giao ngay…': 'Hand over now…',
  'Bàn giao ngay': 'Hand over now',
  'Lý do bàn giao ngay': 'Reason for handing over now',
  'Đã bàn giao — chờ người nhận chọn': 'Handed over — waiting for the receiver to choose',
  'Chờ {ten} nhận Case từ {cu} · chọn trước {ngay}': 'Waiting for {ten} to take over from {cu} · choose by {ngay}',
  'Nhận Case từ {cu} · chọn trước {ngay}': 'Take over case from {cu} · choose by {ngay}',
  '{ten} nhận Case từ {cu} · chọn trước {ngay}': '{ten} takes over case from {cu} · choose by {ngay}',
  'Bạn thành người phụ trách Case và nhận các PA đang chạy (PA Bổ trợ vẫn ở người dạy).': 'You become the case owner and take over the running actions (support actions stay with their teacher).',
  '{ten} thành người phụ trách Case và nhận các PA đang chạy (PA Bổ trợ vẫn ở người dạy).': '{ten} becomes the case owner and takes over the running actions (support actions stay with their teacher).',
  'Lý do dừng (không bắt buộc)': 'Reason for stopping (optional)',
  'Dừng hẳn Case': 'Stop case',
  'PA đang chạy sẽ huỷ:': 'Running actions to be cancelled:',
  'Dừng hẳn…': 'Stop…',
  'Tiếp tục': 'Continue',
  'Đã nhận Case': 'Case taken over',
  'Đã giao Case cho {ten}': 'Case assigned to {ten}',
  'Đã dừng Case': 'Case stopped',
} satisfies Record<string, Dich>;
