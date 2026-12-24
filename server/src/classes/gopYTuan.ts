/**
 * GÓP Ý HÀNG TUẦN (PR-OV12g) — một ô chữ mỗi em × lớp × tuần × kỹ năng (bảng `gop_y_tuan`).
 * Chỉ đọc từ 27/10 (chủ SP, D14) — ghi đã khoá (`PUT /classes/:id/gop-y` → 403); dữ liệu cũ + Lịch sử `loai=gop-y` giữ.
 * Quyền `cotCua` vẫn dùng cho Tiến độ trên lớp (`students/baiTrenLop.ts`, `tach`: N263 FT tách W1 · W2): GV dạy kỹ năng → ô đó; GVCN, Quản lý / Quản trị → mọi ô.
 */
import { db } from '../db.ts';
import { GOP_Y_SO_TUAN, PERMISSIONS, tenMonNgan, tuanLich } from '../../../shared/domain/index.ts';
import { demoToday } from '../demoConfig.ts';
import { addDays, isIsoDate, notFound } from '../util.ts';
import { activeAt, boVaiCx, can, isCoreTeacherOf, require_, type Principal } from '../permissions.ts';
import { mondayOf } from '../platform/week.ts';
import { boMonBanGiaoCt, boMonCt } from '../normal/regular.ts';

type Lop = { id: number; code: string; programme_code: string | null; status: string };
export type CotGopY = { skill: string; nhan: string; gv: string[]; ghiDuoc: boolean };

export function docLop(classId: number): Lop {
  const c = db().prepare('SELECT id, code, programme_code, status FROM classes WHERE id = ?').get(classId) as Lop | undefined;
  if (!c) throw notFound('Không tìm thấy lớp.');
  return c;
}

/** GV có phân công của lớp — câu của `cotCua`, tách để đọc trước (Đợt 28b). */
export const gvCuaLopGopY = (classId: number, today: string) => db().prepare(
    `SELECT ta.skill, u.full_name FROM teacher_assignments ta JOIN users u ON u.id = ta.user_id
      WHERE ta.class_id = ? AND ta.status = 'active' AND ta.skill IS NOT NULL AND ta.effective_from <= ? AND (ta.effective_to IS NULL OR ta.effective_to >= ?)
      ORDER BY ta.skill, u.full_name`,
  ).all(classId, today, today) as { skill: string; full_name: string }[];

/**
 * Cột của lớp (FT L R W S; lớp thường theo môn chương trình) + GV phân công + người xem ghi được không.
 * `tach` (N263, Tiến độ trên lớp): FT tách W → W1 · W2 như bàn giao (`boMonBanGiaoCt`) — GV W1 chỉ W1, GV W2 chỉ W2, GV Writing chung cả hai.
 */
export function cotCua(p: Principal, c: Lop, today: string, tach = false): CotGopY[] {
  const quanLy = can(boVaiCx(p), PERMISSIONS.CLASS_EDIT, { classId: c.id });   // N52: CX (class.edit để sửa lớp) không ghi góp ý học thuật
  const laGv = p.roleKeys.includes('teacher');   // OV-13h (chủ SP 15/10): lớp đã kết thúc GV / GVCN vẫn ghi góp ý
  const gvcn = laGv && isCoreTeacherOf(p, c.id, today);
  const cuaToi = laGv ? p.assignments.filter((a) => a.classId === c.id && activeAt(a, today)).map((a) => a.skill) : [];
  const w12 = (s: string | null) => s === 'writing1' || s === 'writing2';
  const day = (k: string, s: string | null) => s === k || (k === 'writing' && w12(s)) || (w12(k) && s === 'writing');
  const gv = gvCuaLopGopY(c.id, today);
  return (tach ? boMonBanGiaoCt(c.programme_code) : boMonCt(c.programme_code)).map((k) => ({
    skill: k, nhan: tenMonNgan(c.programme_code, k),
    gv: [...new Set(gv.filter((g) => day(k, g.skill)).map((g) => g.full_name))],
    ghiDuoc: quanLy || gvcn || cuaToi.some((s) => day(k, s)),
  }));
}

/** GET /classes/:id/gop-y?tuan=YYYY-MM-DD — tuần đang xem (mặc định / tương lai → tuần này) + 3 tuần trước, một câu đọc. */
export function gopYTuan(p: Principal, classId: number, tuan?: string | null) {
  require_(p, PERMISSIONS.ATTEMPT_VIEW, { classId }, 'Lớp này nằm ngoài phạm vi bạn được xem.');
  const c = docLop(classId);
  const today = demoToday();
  const nay = mondayOf(today);
  const xem = isIsoDate(tuan) && mondayOf(tuan) < nay ? mondayOf(tuan) : nay;
  const ds = Array.from({ length: GOP_Y_SO_TUAN }, (_, i) => addDays(xem, -7 * i));
  const conn = db();
  const o = (conn.prepare(
    `SELECT g.student_id, g.skill, g.noi_dung, g.ghi_luc, rp.week_start, u.full_name AS ghi_boi
       FROM gop_y_tuan g JOIN report_periods rp ON rp.id = g.period_id LEFT JOIN users u ON u.id = g.ghi_boi
      WHERE g.class_id = ? AND rp.week_start >= ? AND rp.week_start <= ?`,
  ).all(classId, ds[ds.length - 1], xem) as any[]).map((r) => ({
    studentId: r.student_id as number, skill: r.skill as string, tuan: r.week_start as string,
    noiDung: r.noi_dung as string, ghiBoi: (r.ghi_boi ?? null) as string | null, ghiLuc: r.ghi_luc as string,
  }));
  /* Tuần đang xem chưa ai ghi → tuần gần nhất trước đó có góp ý (nút "Xem W2 SEP · 11 em" của người chỉ đọc). */
  const gan = o.some((x) => x.tuan === xem) ? null : conn.prepare(
    `SELECT rp.week_start, COUNT(DISTINCT g.student_id) AS so FROM gop_y_tuan g JOIN report_periods rp ON rp.id = g.period_id
      WHERE g.class_id = ? AND rp.week_start < ? GROUP BY rp.week_start ORDER BY rp.week_start DESC LIMIT 1`,
  ).get(classId, xem) as { week_start: string; so: number } | undefined;
  return {
    tuan: ds.map((w) => ({ weekStart: w, code: tuanLich(w, today) })),
    truoc: addDays(xem, -7), sau: xem < nay ? addDays(xem, 7) : null,
    cot: cotCua(p, c, today), o,
    ganNhat: gan ? { weekStart: gan.week_start, code: tuanLich(gan.week_start, today), soEm: gan.so } : null,
  };
}
