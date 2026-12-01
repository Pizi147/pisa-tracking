/** N126 ㉑ ㉔ — tuyến Case (chặng chưa tới lượt). Khoá = chữ Việt trên web. */
import type { Dich } from '../en.ts';

export const EN_TUYEN_CASE = {
  'chờ Mô tả Case': 'waiting for the case description',
  'Lý do kết thúc': 'Reason for ending',
  'Ghi lý do (vd HV vắng, không xếp bù)': 'Give a reason (e.g. student absent, no make-up)',
  'Lý do không làm Mini Test': 'Reason for no mini test',
  'Ghi lý do ngắn': 'Give a short reason',
  'Đã xếp bù tuần sau — hạn kỳ dời 1 tuần': 'Make-up next week — period due moved 1 week',
  'HV vắng buổi?': 'Student absent?',
  'Xếp bù tuần sau': 'Make up next week',
  'Ví dụ: HV vắng, không xếp bù được': 'E.g. student absent, no make-up possible',
  'Không làm Mini Test': 'No mini test',
} satisfies Record<string, Dich>;
