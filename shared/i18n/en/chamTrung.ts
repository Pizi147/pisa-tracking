/** logic-cham-case (PTA 30/11, kiểm kê 1 Q4): hai người cùng chấm một ô — máy chủ hỏi trước khi ghi đè điểm người khác. */
export const EN_CHAM_TRUNG = {
  'Đã chấm bởi {ten} lúc {luc}: {diem} — ghi đè bằng điểm của bạn?': 'Already marked by {ten} at {luc}: {diem} — overwrite with your score?',
  'Giữ điểm': 'Keep score',
  'Đã xoá điểm bởi {ten} lúc {luc} — vẫn lưu điểm của bạn?': 'Score cleared by {ten} at {luc} — save your score anyway?',
  'Giữ ô trống': 'Keep it empty',
  'Điểm lúc mở không hợp lệ.': 'Invalid score-at-open.',
} as const;
