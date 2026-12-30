/** GD-4b dòng quy chế — nhóm Case. Khoá = chữ Việt trên web. */
import type { Dich } from '../en.ts';

export const EN_QUY_CHE_CASE = {
  'PA quy chế chạy từ {tu} · ghi kết quả {n} tuần một lần': 'Rule PA runs from {tu} · record results every {n} weeks',
  'PA quy chế chạy từ hôm nay · ghi kết quả {n} tuần một lần': 'Rule PA runs from today · record results every {n} weeks',
  'Không cần theo dõi: Head duyệt trong {n} ngày · duyệt thì Case đóng': 'No follow-up: Head approves within {n} days · approved closes the Case',
  'Loại này cần Head duyệt · Head nhận thẻ khi bạn lưu': 'This type needs Head approval · Head gets a card when you save',
  'Hạn {han} · lưu xong PA chạy': 'Due {han} · the PA runs once saved',
  'Hạn {hang:cn_4} · lưu xong PA chạy': 'Due {hang:cn_4} · the PA runs once saved',
  'Lưu xong PA chạy': 'The PA runs once saved',
  'Từ 70 %: Case tự hoàn thành · dưới 70 %: Head quyết': 'From 70 %: Case completes itself · below 70 %: Head decides',
  'Kết quả cuối: lưu xong PA khép': 'Final result: the PA closes once saved',
  'Xin ý kiến: PA vẫn chạy · Head nhận thẻ': 'Ask Head: the PA keeps running · Head gets a card',
  'Kết thúc PA · Case còn mở · không hạn': 'End PA · Case stays open · no deadline',
  'Điều chỉnh / Thay PA cần lý do': 'Adjust / Replace PA needs a reason',
  'PA quy chế: không thay, không kết thúc sớm': 'Rule PA: no replacing, no early end',
  'PA quy chế: không thay · kết thúc sớm ở thẻ PA': 'Rule PA: no replacing · end early on the PA card',
  'Viết khác: tối thiểu {n} ký tự · thay nhận xét người chấm': 'Write your own: at least {n} characters · replaces the marker comment',
  'Nhận xét của {ten} thành mô tả Case': "{ten}'s comment becomes the Case description",
  'Nhận xét người chấm thành mô tả Case': "The marker's comment becomes the Case description",
  'Còn {n} PA đang chạy: PA dừng khi bạn chốt Case': '{n} PA(s) still running: they stop when you complete the Case',
  'Kết luận tối thiểu {n} ký tự · mở lại được': 'Conclusion at least {n} characters · can be reopened',
  'Mô tả ít nhất {a} ký tự · hạn thêm PA: {hang:cn_4}': 'Description at least {a} characters · add a PA by: {hang:cn_4}',
  'Kết quả xem ở Yêu cầu của tôi.': 'See the result in My requests.',
} satisfies Record<string, Dich>;
