/** N160 (chủ SP 09/12): bước GVCN "Chọn phối hợp" khi SOS chốt. Khoá = chữ Việt. */
import type { Dich } from '../en.ts';

export const EN_N160 = {
  'Chọn phối hợp': 'Choose coordination',
  'Không chọn lúc Chọn phối hợp': 'Not chosen at Choose coordination',
  'Đã chọn phối hợp rồi — thêm phương án bằng "Thêm phương án", bỏ từng việc ở Tuyến.': 'Coordination already chosen — use "Add option" to add one, remove single tasks in the Route.',
  'Gửi danh sách phương án được chọn.': 'Send the list of chosen options.',
  'Lượt này không còn phương án phối hợp (điểm đã đổi) — tải lại.': 'This attempt no longer has coordination options (scores changed) — reload.',
  'Danh sách phương án vừa đổi theo điểm — tải lại rồi chọn lại.': 'The option list just changed with the scores — reload and choose again.',
  'Việc này không phải bước Chọn phối hợp.': 'This task is not the Choose coordination step.',
  'Chọn phối hợp trước — phương án thêm sau khi xác nhận danh sách.': 'Choose coordination first — options can be added after the list is confirmed.',
  'Phương án này đã bỏ lúc Chọn phối hợp — bấm Khôi phục để thêm lại rồi xác nhận.': 'This option was left out at Choose coordination — click Restore to add it back, then confirm.',
  'Bước Chọn phối hợp: tích phương án rồi bấm Xác nhận; sau đó thêm / bỏ từng phương án ở Tuyến.': 'Choose coordination step: tick the options and click Confirm; then add / remove single options in the Route.',
  'Không còn lần chọn nào của bạn để hoàn tác.': 'There is no choice of yours left to undo.',
  'Đã quá thời gian hoàn tác — bỏ hoặc thêm từng phương án ở Tuyến.': 'The undo window has passed — remove or add single options in the Route.',
  'Không hoàn tác được: TVV đã ghi Trao đổi với PH — giữ nguyên lần chọn; bỏ từng việc ở Tuyến nếu cần.': 'Cannot undo: the consultant has already logged a parent contact — the choice stays; remove single tasks in the Route if needed.',
  'Không hoàn tác được: việc con vừa sinh đã đổi (có người làm hoặc điểm vừa sửa) — giữ nguyên lần chọn; bỏ từng việc ở Tuyến nếu cần.': 'Cannot undo: a new sub-task has changed (someone worked on it or scores were just edited) — the choice stays; remove single tasks in the Route if needed.',
  'Chọn phối hợp SOS': 'Choose SOS coordination',
  'Hoàn tác chọn phối hợp SOS': 'Undo SOS coordination choice',
  'Thêm lại phương án phối hợp': 'Re-add coordination option',
  'Lượt Mock Test này đã huỷ — không còn Phối hợp SOS.': 'This Mock Test attempt is cancelled — there is no SOS coordination any more.',
} satisfies Record<string, Dich>;
