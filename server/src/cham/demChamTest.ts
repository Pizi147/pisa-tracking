/**
 * CHẤM TEST: MỘT hàm đếm cho Công việc, trang Test, Tổng quan, trang lớp. Đơn vị = bài (kỹ năng × HV).
 * `tong`, `theoLop` = bài của chính người xem (`myPendingDetail`); Speaking của MT / MT0 không có GV mặc định → `chung`, không cộng vào `tong`.
 */
import { ENTRY_SKILLS, PERMISSIONS, canChamCheo, laChamCheo, mondayOfDate, quaHan30, vaoChamTest } from '../../../shared/domain/index.ts';
import { listAttempts } from '../fasttrack/attempts.ts';
import { allProgrammes } from '../normal/regular.ts';
import { bangLop, can, giuOCu, lopDayDu, lopFtChoGvSpeaking, lopMt0ChoGvSpeaking, type Principal } from '../permissions.ts';

type O = { skill: string; weekStart: string | null; periodId: number | null; deadline: string | null; overdue: boolean };
export type DemChamTest = {
  tong: number;
  /** Tuần cũ nhất đứng đầu. */
  theoLop: { classId: number; code: string; bai: number; tuan: { weekStart: string | null; periodId: number | null; bai: number }[] }[];
  chung: { bai: number; lop: number };
};

/** Lớp người xem nhập điểm được ít nhất một kỹ năng (`can` SCORE_EDIT, cùng luật `mySkills` sinh ô "mine") + lớp GV cũ còn bài (`giuOCu`). Đọc bộ nhớ, 0 câu. */
export function lopNhapDiemDuoc(p: Principal): number[] {
  const kn = [...new Set([...ENTRY_SKILLS, ...[...allProgrammes().values()].flatMap((x) => x.skills)])];
  return [...bangLop().keys()].filter((id) => giuOCu(p, id) || kn.some((skill) => can(p, PERMISSIONS.SCORE_EDIT, { classId: id, skill })));
}
/** Lớp mà người xem chấm Speaking chung (GV Speaking, cùng chi nhánh). */
export const lopChamChung = (p: Principal, today: string): Set<number> => new Set([...lopFtChoGvSpeaking(p, today), ...lopMt0ChoGvSpeaking(p, today)]);

/** N81: lớp không còn chạy thì bỏ bài quá hạn trên 30 ngày, như Công việc. */
export const boVi30 = (x: { classId: number | null; deadline: string | null; overdue: boolean }, today: string): boolean =>
  x.overdue && quaHan30(x.deadline, today) && !!x.classId && lopDayDu().get(x.classId)?.status !== 'active';

/** `luot` = dòng `listAttempts` (bỏ lượt huỷ). `laChung`: ô thuộc phần Speaking chung của người xem. */
export function demChamTest(luot: readonly any[], o: { homNay: string; laChung: (a: any, c: O) => boolean }): DemChamTest {
  const tuanNay = mondayOfDate(o.homNay), lop = new Map<number, DemChamTest['theoLop'][number]>(), lopChung = new Set<number>();
  let tong = 0, chung = 0;
  for (const a of luot) {
    if (a.status === 'cancelled' || !a.classId) continue;
    for (const c of (a.myPendingDetail ?? []) as O[]) {
      if (!vaoChamTest(c, tuanNay) || boVi30({ ...c, classId: a.classId }, o.homNay)) continue;
      const l = lop.get(a.classId) ?? { classId: a.classId as number, code: (a.classCode ?? '') as string, bai: 0, tuan: [] };
      lop.set(a.classId, l);
      let w = l.tuan.find((x) => x.weekStart === c.weekStart);
      if (!w) l.tuan.push(w = { weekStart: c.weekStart, periodId: c.periodId, bai: 0 });
      w.bai++; l.bai++; tong++;
    }
    for (const c of (a.pendingDetail ?? []) as O[]) if (o.laChung(a, c)) { chung++; lopChung.add(a.classId); }
  }
  for (const l of lop.values()) l.tuan.sort((x, y) => (x.weekStart ?? '9').localeCompare(y.weekStart ?? '9'));
  return { tong, theoLop: [...lop.values()].sort((x, y) => x.code.localeCompare(y.code, 'vi', { numeric: true })), chung: { bai: chung, lop: lopChung.size } };
}

/** Phần Speaking chung: lớp trong `lopChung`, từ thứ Hai tuần thi (`canChamCheo`). */
export const laChungCua = (lopChung: ReadonlySet<number>, today: string) => (a: any, c: { skill: string; weekStart: string | null }): boolean =>
  lopChung.has(a.classId) && canChamCheo(laChamCheo(a.kind, c.skill), c.weekStart, mondayOfDate(today));

/** Đọc lượt một lần, cho nơi chưa có sẵn dòng `listAttempts`. */
export function demChamTestCua(p: Principal, o: { classIds?: number[]; homNay: string }): DemChamTest {
  const trong = (id: number) => !o.classIds || o.classIds.includes(id);
  const minh = lopNhapDiemDuoc(p).filter(trong), chung = new Set([...lopChamChung(p, o.homNay)].filter(trong));
  const classIds = [...new Set([...minh, ...chung])];
  if (!classIds.length) return { tong: 0, theoLop: [], chung: { bai: 0, lop: 0 } };
  const { rows } = listAttempts(p, { classIds, chiDangHoc: true, chiConO: true, ...(chung.size ? { scope: 'managed' as const, phamViCham: true, chiSCheoNgoai: true } : {}) });
  return demChamTest(rows, { homNay: o.homNay, laChung: laChungCua(chung, o.homNay) });
}
