/** N126 ㉓ — khối Mini Test (đúng / tổng câu → %) ở thẻ PA Bổ trợ miễn phí và hồ sơ HV. Khoá = chữ Việt trên web. */
import type { Dich } from '../en.ts';

export const EN_MINI_TEST_CAU = {
  'Nhập số câu đúng': 'Enter correct answers',
  'Nhập tổng số câu': 'Enter total questions',
  'Không quá tổng số câu': 'Cannot exceed total questions',
  'Từ {n} %: Case tự hoàn thành. Dưới {n} %: Head quyết.': 'From {n} %: the case completes itself. Below {n} %: the Head decides.',
  'dưới {n} %': 'below {n} %',
  '{d}/{n} câu': '{d}/{n} questions',
  '{form} chưa lưu': '{form} not saved',
  'Tổng từ 1 đến 500 câu': 'Total must be 1–500 questions',
  'HV đã học bổ trợ miễn phí — ghi Kết quả PA lần cuối kèm Mini Test (số câu đúng / tổng). Đạt thì Case tự hoàn thành.': 'Free support finished — record the final action result with the mini test (correct / total). If passed, the case completes itself.',
  'PA không đang chạy — không xếp bù được.': 'The action is not running — cannot schedule a make-up.',
  'Kết thúc PA sớm thì ghi Lý do.': 'Ending an action early needs a reason.',
  'Kết thúc PA sớm ở thẻ PA — bấm "Kết thúc sớm…".': 'End an action early on the action card — tap "End early…".',
  '"Không làm Mini Test" chỉ khi kết thúc PA sớm (HV vắng không bù / Head kết thúc).': '"No mini test" only when the action ends early (absent, no make-up / ended by Head).',
  'Lý do không làm Mini Test tối đa {n} ký tự.': 'Reason for no mini test: at most {n} characters.',
  'Kết quả cuối của bổ trợ miễn phí thì nhập Mini Test (số câu đúng / tổng và ngày làm) — hoặc "Không làm Mini Test" + lý do khi kết thúc sớm.': 'The final result of free support needs the mini test (correct / total and date) — or "No mini test" + reason when ending early.',
} satisfies Record<string, Dich>;
