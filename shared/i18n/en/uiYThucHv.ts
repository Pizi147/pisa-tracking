/** UI-Y-THUC-HV — tab Ý thức & Phối hợp của hồ sơ học viên (mockup v7 `ho-so-hv-y-thuc.html`). Khoá = chữ Việt trên web. */
import type { Dich } from '../en.ts';

export const EN_UI_Y_THUC_HV = {
  'Vi phạm chưa xong': 'Open incidents',
  'Luật xử lý vi phạm': 'Incident rules',
  '≥ 3 vi phạm trong tuần này + tuần trước → bắt buộc xử lý, hạn 3 ngày. Vi phạm lẻ: Ghi nhận (đã xem, không cần xử lý) hoặc xử lý nếu nghiêm trọng.':
    '≥ 3 incidents this week + last week → action required within 3 days. A single incident: Note it (seen, no action needed) or act on it if serious.',
  'Ghi nhận tất cả ({n})': 'Note all ({n})',
  'HV không có vi phạm nào chưa xong. Lần gần nhất: {nhan} · {ngay}.': 'No open incidents. Last action: {nhan} · {ngay}.',
  'HV không có vi phạm nào chưa xong.': 'No open incidents.',
  'Nhật ký · {nhan} ({n})': 'Log · {nhan} ({n})',
  'Duyệt · thu hồi · Trao đổi với PH': 'Approval · withdrawal · Parent report',
  'Chưa có lần xử lý · chưa có gì cần báo PH': 'No action yet · nothing to report to parents',
  '— chưa có lần xử lý cần báo': '— no action to report yet',
  'Head đã duyệt {nhan} · chờ "Đã thực hiện"': 'Head approved {nhan} · waiting for "Done"',
  'chưa tới mức bắt buộc': 'not yet required',
  'đề xuất chờ Head': 'proposed, awaiting Head',
  'Head đã duyệt': 'Head approved',
  'Xem lần xử lý': 'View action',
  'Xem lần xử lý · {nhan}': 'View action · {nhan}',
  '· kế tiếp': '· next',
  'Xác nhận hay Đề xuất?': 'Confirm or propose?',
  'Xác nhận xử lý: lưu ngay bậc lần này. Đề xuất Head duyệt: Head duyệt trước khi làm (WL, phương án khác).':
    'Confirm action: saves this step now. Propose for approval: the Head approves first (WL, other actions).',
  // PR-D (N280 ④, N289): hồ sơ HV / lớp — Vi phạm đang chờ · Tình hình học tập
  'Vi phạm đang chờ': 'Open incidents',
  'Không có vi phạm đang chờ': 'No open incidents',
  'Chờ báo PH, meeting': 'Awaiting parent report, meeting',
  'Chờ meeting': 'Awaiting meeting',
  'xin thu hồi': 'withdrawal requested',
  'Tình hình đang mở': 'Open updates',
  'Không có tình hình đang mở': 'No open updates',
  'Lịch sử tình hình': 'Update history',
  'Chưa có tình hình trong lịch sử.': 'No updates in history yet.',
  'Người báo': 'Sent by',
} satisfies Record<string, Dich>;
