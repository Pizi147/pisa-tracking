/** Đợt 71a: Xét kỳ vọng gom hai lớp cũ, lịch MT vướng ngày thi. */
import type { Dich } from '../en.ts';

export const EN_DOT71A = {
  '{lop} chưa lưu: {loi}': '{lop} not saved: {loi}',
  '{n} HV đang có Case': (b) => `${b.n} ${Number(b.n) === 1 ? 'student already has' : 'students already have'} a case`,
  'Vướng ngày thi': 'Clashes with exam date',
  '{n} lượt vướng ngày thi': (b) => `${b.n} ${Number(b.n) === 1 ? 'MT clashes' : 'MTs clash'} with the exam date`,
  '{n} MT không cần nữa': (b) => `${b.n} ${Number(b.n) === 1 ? 'MT' : 'MTs'} no longer needed`,
  'Không cần nữa': 'No longer needed',
} satisfies Record<string, Dich>;
