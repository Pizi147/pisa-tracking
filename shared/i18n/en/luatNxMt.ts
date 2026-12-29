/** LUAT-NX-MT (chủ SP 22/10, V5 `10` mục 7): nhận xét chỉ nhắc, lệch thứ tự MT chỉ nhắc, ghi chú vắng, S Ex ở Hành trình. */
import type { Dich } from '../en.ts';

export const EN_LUAT_NX_MT = {
  'Nên có nhận xét — dùng làm mô tả vấn đề trên Case': 'Add a comment — it becomes the problem description on the Case',
  'Nên chọn nhóm nguyên nhân': 'Pick a cause group',
  'nên có nhận xét': 'add a comment',
  'nên chọn nguyên nhân': 'pick a cause group',   // NEN-SUA: cùng chữ hộp chấm ("Pick a cause group")
  'Vấn đề học thuật của kỹ năng — không ghi ý thức, chuyện ngoài bài': 'Academic issues in this skill — not conduct or off-test matters',
  'vắng {tuan}': 'absent {tuan}',
  '{ten} sau MT{n}': '{ten} after MT{n}',
  'S Expert {tuan} — chỉ hiện, không tính điểm': 'Expert S {tuan} — shown only, not counted',
  /* N239 (chủ SP 17/12): chặn đảo thứ tự MT — Quản trị vượt qua hộp xác nhận. */
  'MT{n} phải sau MT{m} ({tuan}). Dời MT{m} trước hoặc chọn tuần sau {tuan}.': 'MT{n} must come after MT{m} ({tuan}). Move MT{m} first or pick a week after {tuan}.',
  'MT{n} phải trước MT{m} ({tuan}). Dời MT{m} trước hoặc chọn tuần trước {tuan}.': 'MT{n} must come before MT{m} ({tuan}). Move MT{m} first or pick a week before {tuan}.',
  'MT{a} sẽ đứng trước MT{b} ({tuan}) — vẫn lưu?': 'MT{a} will come before MT{b} ({tuan}) — save anyway?',
  'Lệch thứ tự MT': 'MT order mixed up',
  'Số lượng MT': 'No. of MTs',
  'Số nguyên 1–20': 'Whole number 1–20',
  'Số lượng MT: số nguyên 1–20': 'No. of MTs: whole number 1–20',
  'Trống = mặc định lộ trình': 'Blank = route default',
  'Trống = mặc định lộ trình. Tăng thì hệ thống xếp thêm MT.': 'Blank = route default. Raising it schedules more MTs.',
  'Số MT HV mua (1–20) — hệ thống xếp đủ số này. Trống vẫn lưu, HV vào nhóm Thiếu thông tin tới khi ghi.': 'MTs the student bought (1–20) — the system schedules this many. Blank still saves; the student shows under Missing info until filled.',
  'Đã huỷ hẹn': 'Schedule cancelled',   // N254: Huỷ hẹn Bước tiếp — có Hoàn tác
  'Bước tiếp vừa được người khác đổi, tải lại để xem.': 'Someone else just changed the next step — reload to see it.',   // N254: sửa ô trên panel cũ → 409
  'Hẹn {tuan}': 'Scheduled {tuan}',   // N254: chip hồ sơ HV lúc Học tiếp đang hẹn
} satisfies Record<string, Dich>;
