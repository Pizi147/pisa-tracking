/**
 * CỜ ĐIỀU HƯỚNG THEO QUYỀN (O6, spec 2026-09-22-ux-toan-web-truoc-deploy-design §3.1).
 *
 * Chỉ đọc quyền đã cấu hình — không cấp thêm quyền nào. Khu vực/tab nào cờ false thì giao diện bỏ hẳn; API vẫn tự chặn.
 * Một hàm thuần để phép kiểm gọi thẳng được (server/src/tests/khung.tests.ts).
 */
import { PERMISSIONS, laVaiQuanLy, type NavQuyen } from '../../../shared/domain/index.ts';
import { activeAt, boVaiCx, can, classScopeSql, coVaiCx, lopFtChoGvSpeaking, scopeFor, xemTestSos, type Principal } from '../permissions.ts';
import { demoToday } from '../demoConfig.ts';
import { db } from '../db.ts';
import { canSeeBoard } from '../worklist/mgmttasks.ts';
import { coPhamViXuat, phamViXuatMt } from '../phanTich/xuatMt.ts';
import { phamViXemViec } from '../worklist/xemViec.ts';
import { laLeadBpxl } from '../worklist/giaoViec.ts';
import { xemDuocBangQuyDoi } from './bangQuyDoi.ts';

export function navOf(p: Principal): NavQuyen {
  const coPhamVi = (perm: string) => !scopeFor(p, perm).none;
  /* OV-14c: GV Speaking không phân công lớp nào (GV nước ngoài) vẫn có Test + Công việc — phạm vi chấm là lớp FT chấm chéo (`scopeXemLuotCham`). */
  const gvS = (perm: string) => lopFtChoGvSpeaking(p).length > 0 && can(p, perm, { anyScope: true });
  const attempt = coPhamVi(PERMISSIONS.ATTEMPT_VIEW) || gvS(PERMISSIONS.ATTEMPT_VIEW);
  const meeting = coPhamVi(PERMISSIONS.MEETING_VIEW);
  const plan = coPhamVi(PERMISSIONS.PLAN_WEEK);
  /* VH-1 (N59): `workOps` giữ nghĩa "vai quản lý" (không gồm CX); CX thấy bảng Vận hành qua cờ `vanHanh` (VH-2). */
  const board = canSeeBoard(boVaiCx(p));
  /* PR-OV2a: Test và Công việc có quyền vào riêng — TVV, CX xem điểm / Case trong hồ sơ (`attempt.view`) mà không có hai khu này. */
  const test = attempt && (coPhamVi(PERMISSIONS.TEST_VIEW) || gvS(PERMISSIONS.TEST_VIEW));
  /* PR-13 (K9-01 / K1-25): GV chưa có lớp → phạm vi lớp rỗng nhưng vẫn được giao việc (N59): Công việc đi cùng cổng máy chủ (`can` anyScope), không đòi có lớp. */
  const viec = can(p, PERMISSIONS.WORK_VIEW, { anyScope: true });
  const support = viec && (attempt || p.roleKeys.includes('teacher'));
  const chamDiem = phamViXemViec(p) === 'cham-diem';
  const analysis = coPhamVi(PERMISSIONS.ANALYSIS_VIEW);
  /* N218: BPXL có mục Phân tích nhưng CHỈ tab Test + SOS (`chiTestSos`); `analysis` ở trên giữ nguyên cho Tổng quan / trang đầu. */
  const chiTestSos = !analysis && xemTestSos(p) !== p;
  const hvCuaToi = p.roleKeys.includes('consultant') && !laVaiQuanLy(p.roleKeys);
  const tutor = coPhamVi(PERMISSIONS.TUTOR_VIEW);
  const students = can(p, PERMISSIONS.STUDENT_VIEW, { anyScope: true });   // PR-13: GV chưa có lớp vẫn có ô tìm (kết quả rỗng)
  /* UI-CV-TVV (03 mục 3 "CẦN QUYỀN" 1, C05): TVV có Công việc — CHỈ việc của chính mình (`/my-work` lọc `NHOM_VIEC_TVV`), không Chấm điểm / Case / duyệt. */
  /* N287: Head tutor như TVV — được giao việc thì có Công việc, chỉ việc của chính mình. */
  const viecTvv = !viec && p.roleKeys.some((k) => k === 'consultant' || k === 'head_tutor');
  const work = support || (viec && (board || meeting)) || viecTvv;
  const overview = !(work && (!analysis || hvCuaToi)) && !(tutor && !analysis && !work && !students);
  /* BPXL-1 (N57): Chuyên viên Xếp lịch (không kèm vai GV, không Tổng quan) — trang đầu Kế hoạch Test, menu Test · Học viên & Lớp · Công việc. */
  const trangDauTest = !overview && plan && test && p.roleKeys.includes('scheduler') && !p.roleKeys.includes('teacher');
  return {
    /* NEN-V5: mọi vai có Tổng quan. GD-1 (Overhaul V6, `04-thiet-ke.md` 5.1): GV (Công việc, không Phân tích, không TVV — cùng điều kiện vai 'gv'
       của `OverviewPage`) không còn Tổng quan: trang đầu = Công việc, số liệu sang Hồ sơ GV. */
    /* GD-8 (mockup v21 ④ R4.1): TVV (Công việc của mình + HV của tôi) cũng không còn Tổng quan — trang đầu = Công việc, dải 5 chỉ số ở đầu trang. */
    /* N56 ⑦ (chủ SP 20/11): tài khoản CHỈ có vai Head tutor (vai 'ht' của `OverviewPage`: không Phân tích / Công việc / Học viên, có Tutor) vào thẳng
       /tutor → không còn mục Tổng quan. Kèm vai GV có Công việc → nhánh GV ở trên (N43). */
    overview,
    trangDauTest,
    students,
    admin: can(p, PERMISSIONS.ADMIN_CONFIG, { anyScope: true }),
    analysis: analysis || chiTestSos,
    chiTestSos,
    phanTichGv: coPhamVi(PERMISSIONS.ANALYSIS_VIEW_TEACHER),
    /* OV-11f (TQ-8): QL / Quản trị kiêm TVV ở vai gốc giữ Tổng quan QL; Học viên của tôi chỉ khi Góc nhìn = TVV (vai QL bị lọc khỏi `roleKeys`). */
    hvCuaToi,
    test, testGrade: test, testSchedule: test, testPlan: test && plan,
    /* Chủ SP 28/10: GV xem Kế hoạch Test lớp mình dạy (chỉ xem). */
    testPlanXem: test && (plan || p.assignments.some((a) => activeAt(a, demoToday())) || lopFtChoGvSpeaking(p).length > 0),
    work,
    workSupport: support || viecTvv, workOps: viec && board, workReports: viec && meeting,
    /* VH-2 (N59): CX tạo / giao việc Vận hành như Head — bảng + "+ Giao việc" (cờ riêng: `workOps` vẫn là "vai quản lý" ở mọi chỗ khác). */
    vanHanh: viec && canSeeBoard(p),
    /* Admin (chỉ nhóm Chấm điểm, `phamViXemViec`), BPXL (N57) không có Yêu cầu của tôi — không gửi yêu cầu nào. */
    /* N52: hộp Chờ bạn duyệt + badge là việc của QL — CX duyệt / làm thay ở hồ sơ em, không có hộp (vai CX không là chủ việc). */
    workApprove: viec && can(boVaiCx(p), PERMISSIONS.REQUEST_APPROVE, { anyScope: true }), workRequests: support && !trangDauTest && (!chamDiem || p.roleKeys.includes('teacher')),   // Admin kiêm GV vẫn gửi Yêu cầu của tôi (phần GV)
    workChamDiem: support && chamDiem,
    workCx: support && coVaiCx(p) && phamViXemViec(p) === 'het',
    /* N118: lead BPXL — Công việc chia "Của tôi · Tất cả" như Lead TVV (Tất cả = việc BPXL của mọi BPXL). */
    workLeadBpxl: work && !phamViXemViec(p) && laLeadBpxl(p),
    xuatMt: coPhamViXuat(phamViXuatMt(p)),
    tutor,
    tutorSua: tutor && can(p, PERMISSIONS.TUTOR_MANAGE, { anyScope: true }),
    bangQuyDoi: xemDuocBangQuyDoi(p),   // BAND-QUY-DOI: cùng hàm với `xemBangQuyDoi`
  };
}

/**
 * UX-2 (5, chủ SP 16/10): khung có lớp ĐANG MỞ trong phạm vi người xem (quyền xem học viên) — công tắc Fast Track / Lớp thường hiện theo đây,
 * không theo dữ liệu trang đang xem (khung rỗng ghi "· 0"). Một câu mỗi lần tải phiên.
 */
export function khungPhamVi(p: Principal): { ft: boolean; thuong: boolean } {
  const sc = scopeFor(p, PERMISSIONS.STUDENT_VIEW);
  if (sc.none) return { ft: false, thuong: false };
  const cs = classScopeSql(sc);
  const ms = (db().prepare(`SELECT DISTINCT COALESCE(pg.scoring_mode, '') AS m FROM classes c LEFT JOIN programmes pg ON pg.code = c.programme_code
     WHERE ${cs.sql} AND c.status = 'active'`).all(...cs.params) as any[]).map((r) => r.m as string);
  return { ft: ms.some((m) => m !== 'ratio'), thuong: ms.includes('ratio') };
}
