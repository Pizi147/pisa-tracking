/** Đợt 61, lô 10 và 11: chữ mới. */
import type { Dich } from '../en.ts';

export const EN_DOT61F = {
  'KQ': 'Result',
  'người khác': 'someone else',
  '{o}: {ai} vừa sửa, chữ của bạn chưa lưu. Lưu lần nữa để thay.': '{o}: {ai} just changed this. Your text is not saved. Save again to replace it.',
  '{o}: {ai} vừa sửa thành “{hien}”, chữ của bạn chưa lưu. Lưu lần nữa để thay.': '{o}: {ai} just changed this to “{hien}”. Your text is not saved. Save again to replace it.',
  '{o}: {ai} vừa sửa sau khi bạn mở. Chưa lưu, tải lại trang.': '{o}: {ai} changed this after you opened it. Not saved. Reload the page.',
} satisfies Record<string, Dich>;
