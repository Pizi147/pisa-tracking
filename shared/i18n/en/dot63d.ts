/** Đợt 63d: dừng cả tuyến ở việc chính (N167), Hoàn tác khi người khác vừa sửa, Kết thúc lớp hỏi một lần. */
import type { Dich } from '../en.ts';

export const EN_DOT63D = {
  'Việc chính đã dừng': 'Main task stopped',
  '{ai} vừa đổi thành {x}, không hoàn tác được': '{ai} just changed this to {x}, so it cannot be undone',
  '{ai} vừa sửa, không hoàn tác được': '{ai} just changed this, so it cannot be undone',
  'Lớp vừa đổi, xem lại rồi bấm lần nữa': 'The class just changed. Check the details, then press again.',
  '{n} quyết định chuyển đến lớp này sẽ huỷ.': (b) => `${b.n} ${b.n === 1 ? 'transfer' : 'transfers'} into this class will be cancelled.`,
} satisfies Record<string, Dich>;
