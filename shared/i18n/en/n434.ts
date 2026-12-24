/** N434: GVCN chọn bước phối hợp SOS rồi tuyến mới mở. */
import type { Dich } from '../en.ts';

export const EN_N434 = {
  'Chọn bước phối hợp': 'Choose coordination steps',
  'Chờ duyệt bỏ': 'Awaiting approval to drop',
  'Bỏ bước SOS': 'Drop SOS step',
  'Việc này không phải bước Chọn bước phối hợp.': 'This task is not the Choose coordination steps step.',
  'Lượt Mock Test này đã huỷ — không còn Phối hợp SOS.': 'This Mock Test was cancelled, so it has no SOS coordination.',
  'Gửi danh sách bước bị bỏ.': 'Send the list of dropped steps.',
  'Bước không có trong tuyến của lượt này — tải lại.': 'This step is not part of this test. Reload.',
  'Một bước gửi hai lần — tải lại.': 'A step was sent twice. Reload.',
  'Ghi lý do bỏ "{ten}" (ít nhất 3 chữ cái).': 'Enter a reason for dropping "{ten}" (at least 3 letters).',
  'Thiếu bản đang xem — tải lại rồi chọn lại.': 'The version you are viewing is missing. Reload and choose again.',
  'Lượt này không còn bước phối hợp (điểm đã đổi) — tải lại.': 'This test no longer needs coordination steps (scores changed). Reload.',
  'Bước bị bỏ đang chờ Head duyệt — tải lại.': 'The dropped step is awaiting approval from the Head. Reload.',
  'Việc đã có người làm. Khôi phục hoặc đề nghị bỏ từng bước.': 'Someone has already worked on a task. Restore or request to drop steps one by one.',
  'Không còn lần mở tuyến nào của bạn để hoàn tác.': 'You have no recent route opening to undo.',
  'Đã quá thời gian hoàn tác. Khôi phục hoặc đề nghị bỏ từng bước.': 'The undo time has passed. Restore or request to drop steps one by one.',
  'Chọn bước phối hợp rồi bấm "Mở tuyến" trước.': 'Choose the coordination steps and press "Open route" first.',
  'Bước này chỉ xong khi bấm "Mở tuyến".': 'This step is only completed by pressing "Open route".',
  'Bước đã có người làm. Đề nghị bỏ từng bước nếu vẫn muốn bỏ.': 'Someone has already worked on a step. Request to drop steps one by one if you still want to.',
  'Bước thành "Đã bỏ" — GVCN Khôi phục được.': 'The step becomes "Dropped". The homeroom teacher can restore it.',
  'Chọn bước phối hợp SOS, mở tuyến': 'SOS coordination steps chosen, route opened',
  'Hoàn tác mở tuyến SOS': 'SOS route opening undone',
} satisfies Record<string, Dich>;
