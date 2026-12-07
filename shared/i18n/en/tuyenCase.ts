/** N126 ㉑ ㉔ — tuyến Case (chặng chưa tới lượt). Khoá = chữ Việt trên web. */
import type { Dich } from '../en.ts';

export const EN_TUYEN_CASE = {
  'chờ Mô tả Case': 'waiting for the case description',
  'Chờ Mô tả Case': 'Awaiting case description',   // L50: thẻ PA cũ của Case chưa mô tả
  'Lý do kết thúc': 'Reason for ending',
  'Ghi lý do (vd HV vắng, không xếp bù)': 'Give a reason (e.g. student absent, no make-up)',
  'Lý do không làm Mini Test': 'Reason for no mini test',
  'Đã xếp bù tuần sau — hạn kỳ dời 1 tuần': 'Make-up next week — period due moved 1 week',
  'HV vắng buổi?': 'Student absent?',
  'Xếp bù tuần sau': 'Make up next week',
  'Ví dụ: HV vắng, không xếp bù được': 'E.g. student absent, no make-up possible',
  'Không làm Mini Test': 'No mini test',
  'cùng lý do kết thúc': 'same reason as ending',
  'Lý do khác': 'Different reason',
  'Cùng lý do kết thúc': 'Same as ending reason',
  'Xếp bù tuần sau (HV vắng)': 'Make-up next week (student absent)',
  'Hoàn tác xếp bù': 'Undo make-up',
  'GV cũ chỉ ghi nốt kết quả lần cuối — không xếp bù được.': 'The previous teacher may only record the final result — no make-up.',
  'PA này không có lần xếp bù nào để hoàn tác.': 'This plan has no make-up to undo.',
  'Case đã hoàn thành — mở lại Case trước khi xếp bù.': 'The case is completed — reopen it before scheduling a make-up.',
  'Không làm Mini Test: {lyDo} — Case để mở, Head xử lý từng trường hợp.': 'No mini test: {lyDo} — the case stays open; a Head handles each one.',
  'Không làm Mini Test: {lyDo} — Head xử lý từng trường hợp': 'No mini test: {lyDo} — a Head handles each one',
  /* L50 · N151 (chủ SP 07/12): ghi Kết quả PA chỉ khi Case đủ, PA đã xác nhận, tới kỳ. */
  'Case chưa có mô tả — ghi Mô tả Case trước, rồi mới ghi kết quả PA.': 'The case has no description yet — write the case description first, then record the plan result.',
  'Xác nhận Case trước (nhóm nguyên nhân + mô tả), rồi mới ghi kết quả PA.': 'Confirm the case first (cause group + description), then record the plan result.',
  'Xác nhận PA trước, rồi mới ghi kết quả PA.': 'Confirm the plan first, then record its result.',
  'Chưa tới kỳ ghi kết quả — mở từ {ngay}.': 'Not yet time to record the result — opens from {ngay}.',
  'Nháp kỳ này': 'Draft this period',
  'mở từ {ngay}': 'opens {ngay}',
  'Chưa tới kỳ · chỉ Lưu nháp, ghi kết quả từ {ngay}': 'Not yet due · draft only, record the result from {ngay}',
} satisfies Record<string, Dich>;
