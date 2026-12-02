/** Rà chặn cứng vùng Case / Chấm / Mini Test (03/12): câu báo + câu chặn có bước tiếp. Khoá = chữ Việt. */
export const EN_CHAN_CUNG = {
  '{x} — lưu điểm này sẽ dời bài về tuần này, trùng lượt MT. Kiểm lại đúng lượt chưa, hoặc dời lượt kia sang tuần khác rồi nhập.':
    '{x} — saving this score would move the test to this week, clashing with another MT. Check it is the right round, or move the other round to another week first.',
  'bỏ vắng': 'absence cleared',
  'bỏ huỷ': 'cancellation cleared',
  'dời về {tuan}': 'moved to {tuan}',
  'Đã lưu {mon}{ai} — {viec}': 'Saved {mon}{ai} — {viec}',
  'Đã sửa {mon}{ai}': 'Changed {mon}{ai}',
  'Chỉ người vừa sửa điểm hoàn tác được — người khác sửa trực tiếp ở ô.': 'Only the person who just changed the score can undo — others edit the cell directly.',
  'Đã quá {n} phút — sửa điểm trực tiếp ở ô.': 'More than {n} minutes have passed — edit the score in the cell directly.',
  'Case đã hoàn thành — nhờ Head (hoặc người hoàn thành được Case) mở lại Case rồi làm tiếp.': 'The case is completed — ask Head (or someone who can complete the case) to reopen it, then continue.',
  'Case đã hoàn thành — mở lại Case rồi xếp bù?': 'The case is completed — reopen it and reschedule the make-up?',
  'Case đã hoàn thành — mở lại Case rồi chọn PA?': 'The case is completed — reopen it and choose the plan?',
  'Case đã hoàn thành — mở lại Case rồi xác nhận PA?': 'The case is completed — reopen it and confirm the plan?',
  'Case đã hoàn thành — mở lại Case rồi đề xuất đổi PA?': 'The case is completed — reopen it and propose a plan change?',
  'Đã có Case {chuDe} đang mở — mở Case đó ở Hồ sơ HV thay vì đổi kỹ năng.': 'An open {chuDe} case already exists — open that case from the student profile instead of changing the skill.',
  '{assessed} chưa có tuần Test nên chưa báo "không có bài" được — xếp tuần ở hộp lịch của ô trước.': '{assessed} has no test week yet, so it cannot be marked "no test" — set the week in the cell schedule box first.',
  'Phương án này đã huỷ — thêm PA mới nếu cần.': 'This plan was cancelled — add a new plan if needed.',
  'Phương án này đã kết thúc — muốn ghi tiếp thì Hoàn tác / Sửa lần ghi cuối, hoặc Mở lại PA ở thẻ PA.': 'This plan has ended — to record more, undo / edit the last entry, or reopen the plan on its card.',
  'PA đã có kết quả — Hoàn tác lần ghi kết quả trước, hoặc Xoá PA (người phụ trách / Head).': 'The plan already has results — undo the result entry first, or delete the plan (owner / Head).',
  'Head đã trả lời đề xuất — nhờ Head Huỷ quyết định (Chờ duyệt › Đã quyết) rồi hoàn tác.': 'Head has answered the proposal — ask Head to cancel the decision (Approvals › Decided), then undo.',
  'Kết quả cuối của bổ trợ miễn phí thì nhập Mini Test (số câu đúng / tổng và ngày làm). HV vắng Mini Test → "Xếp bù tuần sau"; kết thúc sớm → "Không làm Mini Test" + lý do.': 'The final result of free support needs the Mini Test (correct / total and date). Student missed the Mini Test → "Make up next week"; ended early → "No Mini Test" + reason.',
} as const;
