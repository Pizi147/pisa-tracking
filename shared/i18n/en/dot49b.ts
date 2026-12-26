/** ĐỢT 49b (N508) — tin "… chờ bạn duyệt": tên loại yêu cầu viết thường ở dòng việc (`baoYeuCauMoi`). Thêm loại thẻ mới thì thêm khoá ở đây (phép `prDot49b`). */
import type { Dich } from '../en.ts';

export const EN_DOT49B = {
  'đề xuất PA': 'PA proposal',
  'xin ý kiến': 'question for Head',
  'kết thúc PA': 'PA end request',
  'kết thúc Case': 'Case end request',
  'dời lịch Test lần 2': '2nd test move',
  'đề xuất sửa': 'change request',
  'không cần theo dõi': 'stop tracking',
  'xử lý vi phạm': 'incident action',
  'đề xuất chuyển lớp': 'class transfer proposal',
  'kế hoạch bổ trợ': 'extra-class plan',
  'xin xoá': 'delete request',
  'sửa cấp bậc vi phạm': 'incident level edit',
  'đề nghị đổi hạn': 'due date change request',
  'đề nghị bỏ bước': 'request to drop a step',
  'bỏ bước SOS': 'drop SOS step',
  'Trao đổi với PH mở lại': 'Parent talk reopened',
  'GVCN trả lại vi phạm': 'homeroom teacher returned an incident',
  'Chuông báo từng yêu cầu mới; hoặc tab <b>Chờ duyệt</b>: bấm dòng.': 'The bell reports each new request; or the <b>Pending</b> tab: click the row.',
} satisfies Record<string, Dich>;
