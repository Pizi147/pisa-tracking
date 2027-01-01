import { DS_JSON, db } from '../db.ts';
import { ghiSoTheoLop } from '../phanTich/soNghiaVu.ts';
import { CASE_THAT } from '../cases/sosState.ts';
import { BO_MT_THEM_SQL, baiQuaHan30, conThieuFt, monHocCua, xepLuot, khongCoTest, tenLoaiBai, ENTRY_SKILLS, PERMISSIONS, awaitingScore, chuanHoaMaLop, soSanhLop, kiemPhanCong, nhanKetThucVi, nhanTiepTheo, oPhanCong, pendingSkillsOf, laLienTuc, tenMonNgan, danhGiaDauRa, type AssessedSkill, type DoiChoPc, type SlotPhanCong, type PendingCell, type ProgrammeCode, type WorkScope, coMocTiepTheo, coMocTiepTheoThuong, mocKeTiep, NORMAL_LADDER, chuMonTruot, boTroKhiLen, nhanHuongNgan, trangThaiLichThi, type Huong, boMonTheoLuot, daGhiLuot, soTenViet, locLienHe, huyVangKn, RATIO_PASS_THRESHOLD } from '../../../shared/domain/index.ts';
import { demoToday } from '../demoConfig.ts';
import { mondayOf } from '../platform/week.ts';
import { badRequest, forbidden, loi as loiCo, notFound, nowIso } from '../util.ts';
import { ganChuCaseThieu, type NhanViec } from '../cases/owner.ts';
import {
  boVaiBpxl, bangLop, can, chiXemConViec, classScopeSql, coTheXemLuotCham, emChiXemBoTro, defaultWorkScope, duocDoiChuongTrinhLop, duocKetThucLop, duocSuaLichLop, duocSuaThongTinLop, duocThemHv, editableSkills, hasAssignment, hvRoiLop, isCoreTeacherOf, laAdminCua, lopDayDu, moXemCaCn, mySkills, napTruocPhamVi, phanCongGvDuoc, require_, scopeFor, vaiTaiChiNhanh,
  type Principal,
} from '../permissions.ts';
import { writeAudit } from '../platform/audit.ts';
import { CON_O_SQL, diemCuaLuot, loadBundle, pendingInputOf, regularSkillViews, resultOf, skillCells, tuanVangCu } from '../fasttrack/attempts.ts';
import { pendingMovesFor } from '../fasttrack/absence.ts';
import { examPlanOf } from '../fasttrack/cycles.ts';
import { MT0_DAU_VAO_SQL, dauVaoCua, luotDauVao, type DauVaoFt } from '../loTrinh/dauVao.ts';
export type { DauVaoFt };
import { dotHoanTatMany, quyenSuaSauHoanTat, type HoanTatInfo } from '../fasttrack/hoanTat.ts';
import { caseMoTheoEm, diemHvTuStanding, standingFor, standingLine } from '../students/standing.ts';
import { allProgrammes, cotBaiLop, cotCuaLop, evaluateRegular, kemTenBai, nguongDatLop, programmeOfClass, tenBaiLop } from '../normal/regular.ts';
import { cuoiKhoaTheoHocVien, type EmCuoiKhoa } from '../normal/cuoiKhoa.ts';
import { tomTatLuotCuaLop } from '../cham/diemTheoLuot.ts';
import { lopXemThieuDiem } from '../cham/thieuDiem.ts';
import { chipBaoCaoPh } from './baoCaoPh.ts';
import { classProgressMany, lichMtCua, missingForClasses, missingForStudent, mocKetKhoa, type TienDoMoc } from './schedule.ts';
import { canhBaoTheoHocVien, docViecTheoLop, lan, demYThucLop, nhapDiemTheoEm, viecHocVienTheoLop } from './dongHocVien.ts';
import { tiepTheoTheoHocVien } from './loTrinhTiep.ts';
import { emChuaCoLenh, emChoDuyetChuyenLop } from './lenhChuyen.ts';
import { daiLop } from './daiChuyenLop.ts';
import { duocChuyenLop } from './quyenChuyenLop.ts';
import { listCases } from '../cases/cases.ts';
import { coNho, nho, trongBoNho } from '../platform/nguCanhRequest.ts';
import { ghiDanhLop } from '../yThuc/trangThai.ts';
import { HV_DANG_HOC_SQL, LUOT_HIEN_TAI_SQL, QUAY_LAI_SQL, oConNoKhiDung } from '../students/tamDung.ts';
import { giaoCham, oCuaToi } from '../worklist/scoreDebt.ts';
import { duocSuaCaLop } from './suaCaLop.ts';
import { sauThiTheoEm } from '../loTrinh/thiThat.ts';
import { luuPhanCong } from './phanCongGv.ts';
import { theoGvcnCuaLop } from '../worklist/giaoViec.ts';
import { xetLaiHen } from '../worklist/viecHen.ts';
import { cotMoc, lenhVaMoc } from './mocChuyen.ts';
import { CON_VAI_BPXL } from '../worklist/nguoiNhan.ts';

/**
 * Màn Học viên lấy LỚP làm gốc.
 *
 * Chỉ ba badge, và chỉ những badge trả lời được câu "có gì cần làm?". Sĩ số là thông tin
 * nền nên để dạng chữ, không làm badge. Mỗi badge mở đúng tập bản ghi cấu thành số đó
 * trong cùng phạm vi, nên số đếm ở đây phải dùng chính logic của danh sách lượt.
 */
export type ClassSummary = {
  id: number; code: string; kind: string; route: string | null;
  branchId: number; branchCode: string; branchName: string;
  startDate: string | null;
  studentCount: number;
  /** Phạm vi việc của người xem (`mine` / `managed`). */
  workScope: WorkScope;
  /** Số CASE SOS chưa xử lý xong — đếm Case, không phải học viên. */
  openCases: number;
  programmeCode: string | null;
  programmeName: string | null;
  scoringMode: string | null;
  mySkills: string[];
  myCoreClass: boolean;
  /*
   * TIẾN ĐỘ VÀ CHUYỆN CẦN BÁO CỦA LỚP — mục 7.6, và yêu cầu owner bổ sung 13/09/2026.
   *
   * `progressLabel` là MỘT DÒNG đọc được ngay ("BE · tuần 5/10 · Progress Test tuần này").
   * Dựng ở máy chủ vì nhiều màn cùng cần đúng câu đó; để mỗi màn tự ghép thì sẽ có màn ghép
   * thiếu và hai màn nói khác nhau về cùng một lớp.
   */
  progressLabel: string | null;
  phase: string;
  phaseLabel: string;
  currentWeek: number | null;
  totalWeeks: number | null;
  startWeekStart: string | null;
  /** Lớp đã hết chương trình và còn học viên đang học → phải xếp lớp tiếp cho từng em. */
  needsPlacement: boolean;
  placementOptions: { code: string; name: string }[];
  /** Gom mọi thứ lớp còn thiếu vào MỘT badge, kèm danh sách kỹ năng thiếu giáo viên. */
  missing: { key: string; label: string; who: string }[];
  missingSkills: string[];
  /** Số em THẬT SỰ cần xếp lớp tiếp ngay — badge "Hết khoá" (PR-LT, Q9). */
  canXepLop: number;
  /** Số em lớp thường chưa ghi Lộ trình tiếp theo, chỉ đếm ở hai tuần cuối khoá (PR-LT, Q5). */
  soChuaLoTrinhTiep: number;
  nhacLoTrinh: boolean;
};

/**
 * Phần tiến độ + thiếu thông tin của MỘT LOẠT lớp, gói sẵn cho danh sách lớp.
 *
 * Gộp thành hai hàm hàng loạt chứ không gọi trong vòng lặp: bản đầu biến một trang mười lớp
 * thành tám mươi câu truy vấn, và bài kiểm N+1 bắt đúng chỗ đó. Ở quy mô demo không ai thấy
 * chậm — ở quy mô thật thì thấy ngay.
 *
 * CẢ danh sách lớp lẫn trang chi tiết lớp đều dùng đúng bộ này, nên hai màn không thể nói
 * khác nhau về cùng một lớp.
 */
function progressMapOf(classIds: number[]) {
  const prs = classProgressMany(classIds);
  const ms = missingForClasses(classIds);
  /*
   * PR-Dọn (Câu 2 = B): badge "n HV chưa có quyết định chuyển lớp" — lớp thường đã tới tuần Cuối khoá (`mocKetKhoa`), em đang học chưa có
   * lệnh chờ (`emChuaCoLenh`), chia theo lớp. (PR-LCb bỏ dòng Cần xử lý `hv-chua-co-lenh-chuyen`; việc QL là "Chốt lộ trình".)
   */
  const homNay = demoToday();
  const toiCuoiKhoa = (pr: ReturnType<typeof prs.get>) => !!pr && pr.programmeCode !== 'FT' && mocKetKhoa(pr, homNay).tuCuoiKhoa;
  const chua = emChuaCoLenh(classIds.filter((id) => toiCuoiKhoa(prs.get(id))));
  const out = new Map<number, {
    progressLabel: string | null; phase: string; phaseLabel: string;
    currentWeek: number | null; totalWeeks: number | null;
    /** Đợt 50a: lớp không có Test mà có số tuần, chỉ để hiện. */ soTuan?: number;
    /** PR-S5F-a: mốc để `mocKetKhoa` so HÔM NAY với tuần Cuối khoá / tuần kết thúc (dải, số đủ điểm Cuối khoá). */
    startWeekStart: string | null; finalWeekStart: string | null;
    needsPlacement: boolean; placementOptions: { code: string; name: string }[];
    missing: { key: string; label: string; who: string }[]; missingSkills: string[];
    canXepLop: number; soChuaLoTrinhTiep: number; nhacLoTrinh: boolean;
  }>();
  for (const id of classIds) {
    const pr = prs.get(id);
    const m = ms.get(id);
    /* Chỉ lớp thường, từ tuần Cuối khoá (PR-Dọn Câu 2 = B — trước đây: hai tuần cuối, đếm em chưa ghi lộ trình tiếp theo). */
    const nhacLoTrinh = toiCuoiKhoa(pr);
    out.set(id, {
      progressLabel: pr?.label ?? null,
      phase: (pr?.phase ?? 'unknown') as string,
      phaseLabel: pr?.phaseLabel ?? '',
      currentWeek: pr?.currentWeek ?? null,
      totalWeeks: pr?.totalWeeks ?? null,
      ...(pr?.soTuan ? { soTuan: pr.soTuan } : {}),
      startWeekStart: pr?.startWeekStart ?? null, finalWeekStart: pr?.finalWeekStart ?? null,
      needsPlacement: pr?.needsPlacement ?? false,
      placementOptions: (pr?.placementOptions ?? []) as { code: string; name: string }[],
      missing: m?.items ?? [],
      missingSkills: m?.missingSkills ?? [],
      canXepLop: pr?.canXepLop ?? 0,
      soChuaLoTrinhTiep: chua.get(id)?.length ?? 0,
      nhacLoTrinh,
    });
  }
  return out;
}

/**
 * Lớp đang hoạt động trong phạm vi xem, đúng thứ tự của `listClassSummaries` — KHÔNG nạp lượt (PR-TD2-b: danh sách Trước/Sau).
 * `null` = người xem không có phạm vi nào.
 */
export function lopTrongPhamVi(p: Principal, branchId?: number, classId?: number): any[] | null {
  const scope = scopeFor(p, PERMISSIONS.ATTEMPT_VIEW);
  if (scope.none) return null;
  const cs = classScopeSql(scope);
  const where: string[] = [cs.sql, "c.status = 'active'"];
  const params: unknown[] = [...cs.params];
  if (branchId) { where.push('c.branch_id = ?'); params.push(branchId); }
  if (classId) { where.push('c.id = ?'); params.push(classId); }
  const classes = db()
    .prepare(
      `SELECT c.id, c.code, c.kind, c.programme_code, c.route, c.branch_id, c.start_date,
              b.code AS branch_code, b.name AS branch_name,
              pg.name AS programme_name, pg.scoring_mode,
              (SELECT COUNT(*) FROM enrollments e JOIN students s ON s.id = e.student_id
                WHERE e.class_id = c.id AND e.status = 'active' AND s.archived_at IS NULL) AS student_count
         FROM classes c
         JOIN branches b ON b.id = c.branch_id
         LEFT JOIN programmes pg ON pg.code = c.programme_code
        WHERE ${where.join(' AND ')} ORDER BY b.id, c.code`,
    )
    .all(...params) as any[];
  return classes.sort((a, b) => soSanhLop({ code: a.code, branchId: a.branch_id }, { code: b.code, branchId: b.branch_id }));
}

/** OV6-DOC-CHON: ô chọn lớp (Giao việc) — id, mã, sĩ số như `/classes`, cùng phạm vi + thứ tự; không đếm Case / ô điểm từng lớp. */
export function lopGon(p: Principal, branchId?: number) {
  return { rows: (lopTrongPhamVi(p, branchId) ?? []).map((c) => ({ id: c.id as number, code: c.code as string, studentCount: c.student_count as number })) };
}

/** Một truy vấn cho mỗi loại dữ liệu, không hỏi lại theo từng lớp. */
/*
 * PR-DUYET (K5-28): sổ đề nghị dời đang chờ (`pendingMove`, gọi ở từng ô lịch) nay nhớ THEO REQUEST. Hai trang đọc nặng dưới
 * đây tự mở bộ nhớ tạm (`trongBoNho`, như `listCases`) để gọi ngoài request GET (phép kiểm, lệnh ops) vẫn nạp sổ một lần.
 */
/** `classId` (TD3-b): chỉ dòng của một lớp — hồ sơ lớp không tính tóm tắt mọi lớp rồi lấy một. */
export function listClassSummaries(p: Principal, f: { branchId?: number; classId?: number; q?: string; scope?: WorkScope } = {}) {
  return trongBoNho(() => listClassSummariesThat(p, f));
}
function listClassSummariesThat(p: Principal, f: { branchId?: number; classId?: number; q?: string; scope?: WorkScope }) {
  const classes = lopTrongPhamVi(p, f.branchId, f.classId);
  if (!classes) return { rows: [] as ClassSummary[], scopeEmpty: true };
  const workScope: WorkScope = f.scope ?? defaultWorkScope(p);
  const conn = db();
  if (!classes.length) return { rows: [], scopeEmpty: false };

  const ids = classes.map((c) => c.id);
  const ph = DS_JSON, json = JSON.stringify(ids);   // S5: một tham số JSON
  /* TD3-b: số đếm không nạp cả bundle — Case mở (luật huy hiệu của `loadBundle`: mức cao nhất > 0, còn Case chưa xong) đếm bằng SQL. Chủ SP 29/11: bỏ số bài chờ chấm (badge đã bỏ). */
  /* TD5: một lần duyệt Case của lượt (chỉ mục idx_case_attempt) thay hai subquery tương quan — mức cao nhất tính trên MỌI Case của lượt, như cũ. */
  const openCases = new Map<number, number>();
  for (const r of conn.prepare(
    `SELECT class_id, COUNT(*) AS n FROM (
       SELECT a.class_id FROM assessment_attempts a
         JOIN students s ON s.id = a.student_id AND ${HV_DANG_HOC_SQL('s')}   -- LOC-HIEN-TAI: badge Case theo Case (cùng danh sách Case), không theo lượt
         JOIN sos_cases x ON x.attempt_id = a.id
        WHERE a.class_id IN (${ph}) AND a.status != 'cancelled'
        GROUP BY a.id
       HAVING MAX(x.sos_level) > 0 AND MAX(x.status IN ('open', 'in_progress') AND ${CASE_THAT('x')}) = 1)
      GROUP BY class_id`,
  ).all(json) as any[]) openCases.set(r.class_id, r.n);
  /* Lớp FT và lớp thường có bộ kỹ năng khác nhau → hỏi quyền theo đúng bộ của lớp đó (không hỏi bằng bộ IELTS cho lớp Foundation). */
  const editableByClass = new Map<number, string[]>();
  const skillsByClass = new Map<number, string[]>();
  const programmes = allProgrammes();          // ba câu lệnh cho cả bảng, không phải ba câu mỗi lớp
  for (const c of classes) {
    const prog = c.programme_code ? programmes.get(c.programme_code) ?? null : null;
    const skills = prog?.skills ?? [...ENTRY_SKILLS];
    skillsByClass.set(c.id, skills);
    editableByClass.set(c.id, editableSkills(p, c.id, skills));
  }
  const progressByClass = progressMapOf(classes.map((c) => c.id));

  let rows: ClassSummary[] = classes.map((c) => ({
    id: c.id, code: c.code, kind: c.kind, route: c.route,
    programmeCode: c.programme_code ?? null,
    programmeName: c.programme_name ?? null,
    /** Lớp thường chấm theo điểm đạt/tổng điểm; lớp Fast Track chấm theo band IELTS. */
    scoringMode: c.scoring_mode ?? null,
    branchId: c.branch_id, branchCode: c.branch_code, branchName: c.branch_name,
    startDate: c.start_date,
    studentCount: c.student_count,
    workScope,
    openCases: openCases.get(c.id) ?? 0,
    /*
     * Kỹ năng người ĐANG XEM dạy ở chính lớp này.
     *
     * Một giáo viên dạy nhiều lớp và ở mỗi lớp có thể ôm bộ kỹ năng khác nhau — nhìn danh
     * sách lớp mà không biết mình phụ trách gì ở đâu thì phải mở từng lớp ra dò.
     */
    /*
     * Chỉ có nghĩa khi đây là PHÂN CÔNG của một giáo viên. Admin chi nhánh sửa được mọi kỹ
     * năng nhờ quyền nhập bù, không phải vì được giao dạy — hiện cả bộ kỹ năng ra cho họ chỉ
     * là một dãy chữ vô nghĩa. Bằng đúng bộ kỹ năng của lớp nghĩa là "sửa được tất", không
     * phải "dạy tất".
     */
    mySkills: (editableByClass.get(c.id) ?? []).length === (skillsByClass.get(c.id) ?? []).length
      ? []
      : editableByClass.get(c.id) ?? [],
    myCoreClass: isCoreTeacherOf(p, c.id),
    ...progressByClass.get(c.id)!,
  }));

  // Tìm theo tên học viên phải trả về đúng LỚP chứa em đó, không phải danh sách rỗng.
  if (f.q?.trim()) {
    rows = rows.filter(lopKhopTim(f.q.trim()));
  }
  return { rows, scopeEmpty: false };
}

/** Luật khớp ô tìm của danh sách lớp: theo mã lớp, hoặc lớp có HV khớp tên / mã. Một câu, nhớ trong request GET. */
export function lopKhopTim(q: string): (r: { id: number; code: string }) => boolean {
  const matched = nho(`lop-khop-tim:${q}`, () => new Set(
    (db()
      .prepare(
        /* OV-11g (HL-19): em Kết thúc học chưa Lưu trữ tìm ra ở lớp cuối — như dòng mờ của Học viên & Lớp. */
        `SELECT DISTINCT e.class_id FROM enrollments e JOIN students s ON s.id = e.student_id
          WHERE (e.status = 'active' OR (e.status = 'completed' AND s.status = 'finished' AND s.archived_at IS NULL
                  AND e.id = (SELECT MAX(x.id) FROM enrollments x WHERE x.student_id = s.id)))
            AND (s.full_name LIKE ? OR s.normalized_name LIKE ? OR s.student_code LIKE ?)`,
      )
      .all(`%${q}%`, `%${q.toLowerCase()}%`, `%${q.toUpperCase()}%`) as any[]).map((r) => r.class_id as number),
  ));
  const qMa = chuanHoaMaLop(q);
  return (r) => (!!qMa && chuanHoaMaLop(r.code).includes(qMa)) || matched.has(r.id);
}

/** PR-TD2-b: danh sách Trước/Sau của hồ sơ HV — id + tên, cùng tập, cùng thứ tự, cùng luật quyền với `classRoster`; không nạp lượt. */
export function rosterIds(p: Principal, classId: number) {
  return hocVienCuaLop(p, classId).students.map((s) => ({ id: s.id as number, fullName: s.full_name as string, archived: !!s.archived_at }));
}

/** `ghiDanh` (N359 ③): đúng các ghi danh này (HV cũ — `hvCuCuaLop`) thay cho HV đang học của lớp. */
function hocVienCuaLop(p: Principal, classId: number, q?: string, ghiDanh?: number[]) {
  require_(p, PERMISSIONS.ATTEMPT_VIEW, { classId }, 'Lớp này nằm ngoài phạm vi bạn được xem.');
  const conn = db();
  const cls = (coNho() ? lopDayDu().get(classId) : conn.prepare('SELECT status, lich_mt, route, moc_lap FROM classes WHERE id = ?').get(classId)) as any;   // TL-HVL: GET đọc bảng lớp đã nhớ
  const finished = cls?.status === 'finished';
  const params: unknown[] = [classId];
  /* Đợt 50a: bảng lớp không có Test có cột Môn, Vi phạm — cùng câu; BPXL không xem Ý thức (N63 ⑤) nên không có số vi phạm. */
  const khongTest = khongCoTest(cls), xemViPham = khongTest && can(boVaiBpxl(p), PERMISSIONS.STUDENT_VIEW, { classId });
  const cotKhongTest = khongTest ? `, cy.mon_dang_ky${xemViPham ? ', (SELECT COUNT(*) FROM violations v WHERE v.student_id = s.id AND v.class_id = e.class_id AND v.chi_nhac = 0) AS so_vi_pham' : ''}` : '';
  /*
   * LỚP ĐÃ KẾT THÚC (Q22): bảng học viên đọc MỌI em từng học (mọi trạng thái enrollment), dòng
   * MỚI NHẤT mỗi em — chứ không chỉ em còn `active` (lớp finished thì không còn ai active).
   */
  let sql = `SELECT s.*, e.status AS enrollment_status, e.end_kind AS enrollment_end_kind, e.started_at AS enrollment_started_at,
                    cy.id AS cycle_id, cy.seq AS cycle_seq, cy.route, cy.route_ten, cy.target_score, cy.khong_cam_ket, cy.so_mt,
                    cy.baseline_attempt_id, cy.baseline_score, cy.baseline_listening, cy.baseline_reading, cy.baseline_writing, cy.baseline_speaking,
                    cy.baseline_writing1, cy.baseline_writing2, cy.baseline_grammar, ${MT0_DAU_VAO_SQL('cy')} AS mt0_dau_vao,
                    cy.start_period_id, cy.exam_month, cy.exam_period_id, cy.exam_date, cy.thi_that_ngay, sp.week_start AS start_week,
                    ep.code AS exam_week_code, ep.week_start AS exam_week_start, tv.full_name AS tvv_ten,
                    /* Rà 11/11 G4-17: có quyết định chuyển lớp CHỜ từ lớp này — cùng câu (không thêm câu đọc). */
                    (SELECT json_object('lop', dc.code, 'tuan', l.tuan_bat_dau, ${cotMoc().map((c) => `'${c}', l.${c}`).join(', ')}) FROM lenh_chuyen_lop l LEFT JOIN classes dc ON dc.id = l.lop_dich_id
                      WHERE l.student_id = s.id AND l.lop_nguon_id = e.class_id AND l.trang_thai = 'cho' LIMIT 1) AS lenh_chuyen${cotKhongTest}
               FROM enrollments e
               JOIN students s ON s.id = e.student_id
               LEFT JOIN users tv ON tv.id = s.consultant_user_id   -- PANEL-MC (D): TVV dưới tên HV — cùng câu, thêm một cột
               LEFT JOIN learning_cycles cy ON ${finished
    /* Đợt 71h: lớp đã kết thúc đọc lộ trình HV học ở lớp này (có bài ở lớp, mới nhất), như Tổng kết lớp; không có bài nào thì lộ trình đang mở. */
    ? `cy.id = COALESCE((SELECT MAX(x.cycle_id) FROM assessment_attempts x WHERE x.student_id = s.id AND x.class_id = e.class_id),
                    (SELECT x.id FROM learning_cycles x WHERE x.student_id = s.id AND x.status = 'active'))` : `cy.student_id = s.id AND cy.status = 'active'`}
               LEFT JOIN report_periods sp ON sp.id = cy.start_period_id
               LEFT JOIN report_periods ep ON ep.id = cy.exam_period_id
              WHERE e.class_id = ?`;
  /* GV-CU-BO-TRO (chủ SP 13/11, A): em đã chuyển mà người xem đang dạy PA Bổ trợ miễn phí của em (`p.boTro`, đọc cùng câu phiên) vẫn ở lớp cũ chưa kết thúc —
     dòng "Đã chuyển · đang bổ trợ ›" dẫn về hồ sơ HV (lối vào của GV cũ). Lớp đã kết thúc vốn có mọi em. */
  const boTroSid = finished || ghiDanh ? [] : [...new Set((p.boTro ?? []).map((b) => b.studentId))];
  sql += ghiDanh ? ` AND e.id IN (${DS_JSON})` : finished
    ? ` AND e.id IN (SELECT MAX(id) FROM enrollments WHERE class_id = ? GROUP BY student_id)`
    : boTroSid.length
      ? ` AND (e.status = 'active' OR (e.status = 'transferred' AND s.id IN (${boTroSid.map(() => '?').join(',')})
           AND e.id = (SELECT MAX(x.id) FROM enrollments x WHERE x.class_id = e.class_id AND x.student_id = s.id)))`
      : ` AND e.status = 'active'`;
  if (ghiDanh) params.push(JSON.stringify(ghiDanh));
  else if (finished) params.push(classId);
  else params.push(...boTroSid);
  if (q?.trim()) {
    sql += ' AND (s.full_name LIKE ? OR s.normalized_name LIKE ? OR s.student_code LIKE ?)';
    params.push(`%${q.trim()}%`, `%${q.trim().toLowerCase()}%`, `%${q.trim().toUpperCase()}%`);
  }
  /* N123: HV đang học trước, Lưu trữ sau; trong nhóm xếp tên kiểu Việt (tên → tên đệm → họ). */
  const students = (conn.prepare(sql).all(...params) as any[]).sort((x, y) => Number(x.archived_at != null) - Number(y.archived_at != null) || soTenViet(x.full_name, y.full_name));
  return { conn, finished, khongTest, lop: (cls ?? null) as { lich_mt: string | null; route: string | null } | null, students };
}

/** N254: KQ thi thật gần nhất của em Học tiếp (dòng "Thi thật" vùng mở rộng hồ sơ lớp). */
type ThiThatMoc = { ngay: string | null; l: number | null; r: number | null; w: number | null; s: number | null; ovr: number | null; target: number | null; khongThi: boolean };

/**
 * Danh sách học viên của một lớp — chỉ nạp khi người dùng mở rộng lớp đó.
 * Mỗi em kèm tiến trình MT gọn để không phải mở chi tiết mới biết đang ở đâu.
 */
export function classRoster(p: Principal, classId: number, q?: string) {
  return dongRoster(p, classId, hocVienCuaLop(p, classId, q));
}

const hvCuCua = (p: Principal, classId: number) => new Map(hvRoiLop(p, classId).filter((r) => !p.boTro?.some((b) => b.studentId === r.studentId)).map((r) => [r.studentId, r]));
const hvCuTheoGhiDanh = (p: Principal, classId: number, cu: ReturnType<typeof hvCuCua>) => ({ ...hocVienCuaLop(p, classId, undefined, [...cu.values()].map((r) => r.ghiDanh)), finished: true });
/**
 * N359 ③: nhóm "HV cũ" cuối bảng HV của hồ sơ lớp — GV, GVCN đang dạy lớp thấy HV vừa rời lớp (`hvRoiLop`), cùng các cột, đọc như lớp đã kết thúc (chỉ bài của
 * chính lớp này). ĐƯỜNG RIÊNG, không nhét vào `classRoster`: sĩ số, trung bình, SOS, lưới Nhập điểm, Báo cáo PH, Excel, Chọn nhiều đọc mảng đó.
 * HV đang hiện nhờ bổ trợ (`dangBoTro`) giữ chỗ cũ, không hiện hai lần.
 */
export function hvCuCuaLop(p: Principal, classId: number) {
  require_(p, PERMISSIONS.ATTEMPT_VIEW, { classId }, 'Lớp này nằm ngoài phạm vi bạn được xem.');
  if (lopDayDu().get(classId)?.status === 'finished') return [];   // lớp đã kết thúc: bảng chính vốn có mọi HV từng học
  const cu = hvCuCua(p, classId);
  if (!cu.size) return [];
  const xem = moXemCaCn(p);   // N388 ③: link theo đúng quyền trang Hồ sơ HV (GV xem HV cùng chi nhánh, N368 ④)
  napTruocPhamVi([...cu.keys()]);   // một câu cho cả nhóm, không ba câu mỗi HV
  return dongRoster(p, classId, hvCuTheoGhiDanh(p, classId, cu)).map((d) => {
    const r = cu.get(d.id)!;
    return { ...d, ketThucVi: null, ...(r.daDay || can(xem, PERMISSIONS.STUDENT_VIEW, { studentId: d.id }) ? {} : { xemHoSo: false }), hvCu: { lopMoi: r.lopMoi, den: r.den } };
  });
}

const docLuotCuaEm = (sids: readonly number[]) => db()
    .prepare(
      `SELECT a.*, cy.seq AS cycle_seq, cy.route, cy.khong_cam_ket AS cy_kck, pr.code AS period_code, pr.week_start
         FROM assessment_attempts a
         JOIN learning_cycles cy ON cy.id = a.cycle_id
         LEFT JOIN report_periods pr ON pr.id = a.planned_period_id
        WHERE a.student_id IN (${DS_JSON}) AND ${BO_MT_THEM_SQL('a')}
        ORDER BY cy.seq, a.attempt_no`,
    )
    .all(JSON.stringify(sids)) as any[];
const docThiThatCuaEm = (students: readonly any[]) => {
  const lt = JSON.stringify(students.map((s) => s.cycle_id).filter(Boolean));
  return db().prepare(`SELECT cycle_id, ngay, l, r, w, s, kt, ovr, tg FROM (
      SELECT h.cycle_id, h.ngay_thi AS ngay, h.thi_that_l AS l, h.thi_that_r AS r, h.thi_that_w AS w, h.thi_that_s AS s, h.thi_that_khong_thi AS kt, h.outcome_score AS ovr, h.target AS tg, 0 AS uu, h.id AS k
        FROM thi_that_lich_su h WHERE h.cycle_id IN (${DS_JSON})
      UNION ALL SELECT c.id, c.thi_that_ngay, c.thi_that_l, c.thi_that_r, c.thi_that_w, c.thi_that_s, c.thi_that_khong_thi, c.outcome_score, COALESCE(c.thi_that_target, c.target_score), 1, 0
        FROM learning_cycles c WHERE c.id IN (${DS_JSON}) AND c.thi_that_ngay IS NOT NULL AND EXISTS (SELECT 1 FROM thi_that_lich_su x WHERE x.cycle_id = c.id)
    ) ORDER BY uu DESC, k DESC`).all(lt, lt) as any[];
};
const docDiemDauVao = (students: readonly any[]) => {
  const id = [...new Set(students.map(luotDauVao).filter((x): x is number => !!x))];
  return id.length ? db().prepare(`SELECT attempt_id, skill, band FROM assessment_scores WHERE attempt_id IN (SELECT value FROM json_each(?))`).all(JSON.stringify(id)) as any[] : [];
};

/**
 * Đợt 20 Việc 3 (N387): câu đọc của bảng HV không chờ nhau, để hồ sơ lớp gửi trước (`docTruoc`) — đúng các hàm và tham số `dongRoster` chạy thật.
 * `hv`: HV của bảng (`hocVienCuaLop`, đã giữ bằng `lan`). `ckCu`: % Cuối khoá kèm HV cũ, đọc trước (xem `docHoSoLop`).
 */
function docDongRoster(p: Principal, classId: number, hv: () => ReturnType<typeof hocVienCuaLop>, ckCu?: () => unknown): (() => unknown)[] {
  const sids = () => hv().students.map((s) => s.id as number);
  const luot = lan(() => docLuotCuaEm(sids()).map((a) => a.id as number));
  const ratio = () => programmeOfClass(classId)?.scoringMode === 'ratio', today = demoToday();
  return ([
    /* HV cũ: điểm đi cùng lượt với lịch kỹ năng, xong trước khi `myWork` đọc điểm của lớp (nó chỉ hỏi bài chưa có). */
    () => hv().finished && diemCuaLuot(luot()), () => loadBundle(luot()), () => !ratio() && tuanVangCu(luot()), () => !ratio() && dotHoanTatMany(luot(), today),
    () => sauThiTheoEm(sids(), today), () => docThiThatCuaEm(hv().students), () => caseMoTheoEm(sids()),
    () => standingFor(sids(), hv().finished ? classId : undefined, true), () => canhBaoTheoHocVien(p, classId), () => tiepTheoTheoHocVien([classId]),
    () => ratio() && emChuaCoLenh([classId]), () => ratio() && emChoDuyetChuyenLop(sids()), () => { if (ratio()) { ckCu?.(); cuoiKhoaTheoHocVien(classId, undefined, { daRoi: hv().finished }); } },
    () => ratio() && docLenhDaChot(classId), () => docDiemDauVao(hv().students),
    () => !ratio() && hv().students.forEach((s) => s.status === 'active' && lichMtCua(hv().lop, s.route)),
  ] as (() => unknown)[]).map((f) => () => hv().students.length && f());
}

/** Đợt 28b: đề nghị dời + người được giao chấm của ô điểm bảng HV lớp FT. Hồ sơ lớp có "Việc của tôi" thì không khai: `myWork` đọc điểm sớm hơn, lệch tập câu. */
const docOBang = (classId: number, hv: () => ReturnType<typeof hocVienCuaLop>) => [() => pendingMovesFor([]), () => giaoCham()]
  .map((f) => () => { if (bangLop().get(classId)?.isFastTrack && hv().students.length) f(); });
function dongRoster(p: Principal, classId: number, { conn, finished, khongTest, students, lop }: ReturnType<typeof hocVienCuaLop>) {
  if (!students.length) return [];
  const sids = students.map((s) => s.id);
  const vaiLop = vaiTaiChiNhanh(p, [bangLop().get(classId)?.branchId ?? null]);   // PR-27 A1: vai ở chi nhánh lớp → xem PH (`locLienHe`), 0 câu
  const emBoTro = emChiXemBoTro(p, classId);   // GV-CU-BO-TRO [XM-2]: em khác `xemHoSo: false` (không link tới 403)
  const attempts = docLuotCuaEm(sids);
  const bundle = loadBundle(attempts.map((a) => a.id));
  /* UI-HO-SO-LOP (luật LUAT-NX-MT / NEN-SUA): tuần cũ của kỹ năng đã dời do vắng — ô điểm bảng lớp ghi "vắng W3 SEP". MỘT câu cho cả lớp, chỉ lớp FT. */
  const vangCu = new Map<number, Record<string, string>>();
  if (programmeOfClass(classId)?.scoringMode !== 'ratio') {
    for (const [k, v] of tuanVangCu(attempts.map((a) => a.id))) {
      const [id, kn] = k.split(':');
      vangCu.set(Number(id), { ...(vangCu.get(Number(id)) ?? {}), [kn]: v });
    }
  }
  const today = demoToday();
  const sauThi = sauThiTheoEm(sids, today);
  /*
   * N254 (chủ SP 16/12): em Học tiếp — KQ thi thật gần nhất của lộ trình đang học: lần chọn Học tiếp ghi ở `thi_that_lich_su`; thi lại rồi thì KQ trên lộ trình.
   * Dòng "Thi thật" ở vùng mở rộng (mốc cạnh các lượt MT). Một câu cho cả lớp (`idx_ttls_cycle`); em chưa từng Học tiếp → không dòng.
   */
  const thiThat = new Map<number, ThiThatMoc>();
  for (const h of docThiThatCuaEm(students)) {
    if (!thiThat.has(h.cycle_id)) thiThat.set(h.cycle_id, { ngay: h.ngay ?? null, l: h.l ?? null, r: h.r ?? null, w: h.w ?? null, s: h.s ?? null, ovr: h.ovr ?? null, target: h.tg ?? null, khongThi: !!h.kt });
  }
  const byStudent = new Map<number, any[]>();
  for (const a of attempts) {
    if (!byStudent.has(a.student_id)) byStudent.set(a.student_id, []);
    byStudent.get(a.student_id)!.push(a);
  }

  // Lớp thường chấm khác lớp FT, nên đọc chương trình một lần rồi dùng lại cho mọi dòng.
  const prog = programmeOfClass(classId);
  const isRatio = prog?.scoringMode === 'ratio';
  /* Chỉ lớp FT mới bị nhắc tháng thi và Target — lớp thường chưa thi IELTS. */
  const isFt = prog?.code === 'FT';
  /* PR-XLMT (rà #126): "việc của tôi" giữ nghĩa cũ (`chiViec`) — quyền sửa ô mọi lúc của Quản lý không phải việc nhập điểm. */
  const myRegularSkills = isRatio ? editableSkills(p, classId, prog!.skills, undefined, true) : [];
  /*
   * R11 (Z2c-c, A3): `myPending` của lớp FT đọc canEdit — đợt đã hoàn tất thì chỉ Quản lý còn sửa được. Một câu hỏi cho cả
   * lớp; lớp thường không dùng (nhánh của nó đọc `editableSkills`, và đợt đủ điểm thì không còn ô trống nào).
   */
  const hoanTatOf = isRatio ? new Map<number, HoanTatInfo>() : dotHoanTatMany(attempts.map((a) => a.id), today);

  /*
   * CASE ĐANG MỞ của cả lớp, lấy MỘT LẦN. Hỏi từng em một thì một lớp ba mươi em sinh ba
   * mươi câu truy vấn — đúng kiểu chậm mà không màn nào báo lỗi.
   */
  const openCaseCount = new Map<number, number>();
  const handoverCount = new Map<number, number>();
  const activeCycle = new Map<number, number | null>(students.map((s) => [s.id, s.cycle_id ?? null]));
  /*
   * CASE CỦA LỘ TRÌNH TRƯỚC LÀ VIỆC BÀN GIAO, KHÔNG PHẢI MỨC SOS CỦA LỚP NÀY.
   *
   * Một em học xong Foundation rồi lên Beginner mà còn Case dở thì Case đó vẫn phải nhìn
   * thấy được — bỏ đi là bỏ rơi em. Nhưng gọi em là "SOS 3" ở lớp Beginner vì một bài
   * Foundation chấm trên thang khác thì lại sai: mức SOS là kết luận của MỘT lượt đánh giá
   * trong MỘT chương trình.
   *
   * Nên tách đôi: mức SOS tính theo lộ trình đang chạy; Case cũ còn mở đếm riêng thành việc
   * cần bàn giao, có nhãn riêng ở cột Trạng thái.
   */
  for (const r of [...caseMoTheoEm(sids).values()].flat()) {   // TL-HVL: cùng lượt đọc với `standingFor` bên dưới
    const cur = activeCycle.get(r.student_id) ?? null;
    const carried = cur !== null && r.cycle_id !== null && r.cycle_id !== cur;
    if (carried) handoverCount.set(r.student_id, (handoverCount.get(r.student_id) ?? 0) + 1);
  }
  /* PR-UXF-a G-10 (Q17): cột Case đếm từ `listCases(p, { classId })` — THEO QUYỀN người xem, cùng nguồn với "n Case đang mở" đầu hồ sơ lớp. */
  for (const c of listCases(p, { classId, anSauThi: true }).rows) {   // D-01 (N46)
    if (c.status === 'done' || c.studentId === null) continue;
    openCaseCount.set(c.studentId, (openCaseCount.get(c.studentId) ?? 0) + 1);
  }
  /*
   * TÌNH TRẠNG HỌC THUẬT lấy từ KẾT QUẢ BÀI GẦN NHẤT, không suy từ Case còn mở.
   *
   * Trước đây bảng này đọc mức SOS đã đóng băng trong case: em thi MT3 đạt hết mà Case
   * Reading của MT2 chưa đóng thì vẫn bị gọi là SOS 1. Nay một chỗ tính duy nhất —
   * `standingFor` — dùng chung cho bảng lớp, danh sách học viên và bảng tổng hợp.
   */
  const standing = standingFor(sids, finished ? classId : undefined, true);

  /* PR-Qa: nhãn cảnh báo Ý thức 5 ngày (YT-8) — MỘT lần cho cả lớp. UI-HO-SO-LOP: "Việc tiếp theo" (`viecTiepCuaEm`) bỏ khỏi /roster — việc của em đọc `/classes/:id/viec-theo-em`. */
  const canhBao = canhBaoTheoHocVien(p, classId);
  /* PR-LT: Lộ trình tiếp theo của cả lớp — một câu, cột Khoá dùng ngay, không hỏi lại theo từng em. */
  const tiepTheoLop = tiepTheoTheoHocVien([classId]);
  /* PR-Dọn (Câu 2 = B): cờ dòng = em chưa có quyết định chuyển lớp chờ (cùng `emChuaCoLenh` của badge lớp; badge chỉ bật từ tuần Cuối khoá). */
  const chuaCoLenh = new Set(isRatio ? emChuaCoLenh([classId]).get(classId) ?? [] : []);
  const choDuyetChuyen = isRatio ? emChoDuyetChuyenLop(sids) : new Set<number>();
  const maChuongTrinhHienTai = (prog?.code ?? null) as ProgrammeCode | null;
  /* PR-UXF-a K2-12: % tổng + Hướng gợi ý Cuối khoá — CÙNG hàm panel Chuyển lớp đọc, một lần cho cả lớp. */
  const cuoiKhoaLop = isRatio ? cuoiKhoaTheoHocVien(classId, undefined, { daRoi: finished }) : null;
  /* PR-OV3a: cột "Lộ trình tiếp theo" của Tổng hợp — chỉ hướng Quản lý ĐÃ CHỐT (lệnh chuyển lớp từ lớp này; hoặc quyết khi chuyển tiếp). */
  const loTrinhChot = isRatio ? loTrinhDaChot(classId, maChuongTrinhHienTai, cuoiKhoaLop!) : null;

  const dauTuanNay = mondayOf(demoToday());   // MỘT lần — không tính lại theo từng em (N+1)
  /* N539 ㉓, N153 ④: đầu vào lấy từ MT0 của lộ trình hoặc MT liên kết (`luotDauVao`) → điểm bài đó. Một câu cho cả lớp, chỉ khi có em như vậy. */
  const diemDv = new Map<number, Record<string, number | null>>();
  for (const r of docDiemDauVao(students)) {
    diemDv.set(r.attempt_id, { ...(diemDv.get(r.attempt_id) ?? {}), [r.skill]: r.band ?? null });
  }
  const cot = cotCuaLop(classId, [...byStudent.values()].flat());
  return students.map((s) => {
    /*
     * CHỈ CÁC BÀI CỦA LỘ TRÌNH ĐANG CHẠY.
     *
     * Bảng lớp trả lời câu "lớp này đang thế nào". Một em chuyển từ lớp Foundation sang lớp
     * Beginner thì bài Giữa khoá và Cuối khoá của Foundation KHÔNG phải bài của lớp này —
     * để nguyên thì lớp Beginner mới học tuần 7/10 đã hiện "Cuối khoá SOS3" của một chương
     * trình khác, chấm trên một thang khác.
     *
     * Lịch sử cũ không mất: hồ sơ học viên có bộ chọn lộ trình, và "Toàn bộ hành trình" vẫn
     * mở ra được mọi lớp em từng học.
     */
    /* HSL-KET-THUC-SO: lớp đã kết thúc — chỉ bài của CHÍNH lớp này (lộ trình đang chạy là của lớp em đang học). */
    const list = xepLuot((byStudent.get(s.id) ?? []).filter((a) => finished || khongTest ? a.class_id === classId : !s.cycle_id || a.cycle_id === s.cycle_id));
    const timeline = list.map((a) => {
      const scores = bundle.scores.get(a.id) ?? [];
      const c = bundle.cases.get(a.id);

      if (isRatio) {
        /*
         * Bài kiểm tra lớp thường: không có band, không có Overall, không có kỳ vọng theo
         * target. Chỉ có đạt/trượt theo tỷ lệ điểm đạt/tổng điểm, và số môn trượt ra mức SOS.
         */
        /* P13: bộ môn theo lượt (`boMonTheoLuot`) — lượt đã ghi môn gộp cũ giữ L+S / R+W. */
        const mon = boMonTheoLuot(prog!.skills, daGhiLuot(bundle.skillRows.get(a.id), scores), a.bo_mon);
        const myLuot = mon === prog!.skills ? myRegularSkills : editableSkills(p, classId, mon, undefined, true);
        const r = evaluateRegular(mon, scores, prog!.code, nguongDatLop(a.class_id), a.created_at, bundle.skillRows.get(a.id));
        /* Lịch và hạn của TỪNG môn — bốn môn của một bài có thể trải hai ba tuần. */
        const regViews = regularSkillViews(a, bundle.skillRows.get(a.id), scores, today, mon);
        return {
          id: a.id, attemptNo: a.attempt_no, luotLop: cot(a), cycleSeq: a.cycle_seq, route: null,   // N564: `luotLop` = cột ở bảng lớp, null = lượt lớp cũ không vào cột nào
          kind: a.kind, kindLabel: tenBaiLop(a.class_id, a.kind, a.attempt_no) ?? tenLoaiBai(a.kind, a.attempt_no) ?? a.kind, ...kemTenBai(a.class_id, a.kind, a.attempt_no),
          periodCode: a.period_code, weekStart: (a.week_start ?? null) as string | null, lichSu: false,
          status: a.status,
          scoredRequired: r.scored, requiredCount: r.required,
          // Lớp thường KHÔNG có Overall IELTS — để trống thay vì dựng một con số giả.
          overall: null,
          expectation: null, writing: null,
          passedCount: r.complete && r.failedCount !== null ? r.required - r.failedCount : null,
          failedCount: r.failedCount,
          sosLevel: r.sosLevel, evaluable: r.complete,
          /*
           * ĐIỂM TỪNG MÔN của lớp thường, dạng ĐIỂM ĐẠT / TỔNG ĐIỂM (mục 5.1).
           *
           * Không quy về band và không quy về phần trăm: lớp thường chấm theo điểm đạt trên
           * tổng điểm, và đổi sang một thang khác là đổi luôn ý nghĩa của con số người dạy
           * đã gõ vào.
           */
          ratios: Object.fromEntries(r.skills.map((x: any) => [
            x.skill, { score: x.score, total: x.total, outcome: x.outcome },
          ])),
          nguong: r.passThreshold, mocNguong: r.mocNguong,   // OV-6b1: ngưỡng đạt của lớp lượt này
          bands: null,
          caseStatus: c?.status ?? null,
          myPending: myLuot.filter((k) => {
            const row = scores.find((x) => x.skill === k);
            const scored = row?.raw_score !== null && row?.raw_score !== undefined;
            const v = regViews.get(k);
            return !scored && !!v && awaitingScore(v.progress) && !baiQuaHan30({ tuan: v.weekStart, han: v.deadline }, today);
          }),
          overdueSkills: myLuot.filter((k) => {
            const row = scores.find((x) => x.skill === k);
            const scored = row?.raw_score !== null && row?.raw_score !== undefined;
            const v = regViews.get(k);
            return !scored && !!v?.overdue && !baiQuaHan30({ tuan: v.weekStart, han: v.deadline }, today);
          }).length,
          /* Tuần thi của TỪNG môn (thứ Hai) — ô chưa có điểm ở bảng lớp thường ghi tuần này (đặc tả §3.7, 10b A). */
          tuanMon: Object.fromEntries(mon.map((k) => [k, regViews.get(k)?.weekStart ?? null])),
        };
      }

      const skips = bundle.skips.get(a.id) ?? [];
      const result = resultOf(a, scores, skips, bundle.skillRows.get(a.id) ?? []);
      const cells = skillCells(p, a, scores, skips, today, bundle.skillRows.get(a.id),
        hoanTatOf.get(a.id) ?? { hoanTat: false, chuNhatCuoi: null });
      /* Đợt 42b (bảng Mock Test): ô phải thi còn thiếu điểm, gồm ô "chưa chấm" quá 30 ngày (N484); không tính vắng, huỷ, không học. */
      const oCho = cells.filter((x) => x.required && !x.xong && !x.noShow && (awaitingScore(x.progress) || x.huyQuaHan));
      const qua30 = oCho.filter((x) => x.huyQuaHan || baiQuaHan30({ tuan: x.weekStart, han: x.deadline }, today));
      const hv = huyVangKn(bundle.skillRows.get(a.id), scores);   // N314: ô không điểm ghi "Đã huỷ" / "Vắng" như hồ sơ HV
      return {
        id: a.id, attemptNo: a.attempt_no, cycleSeq: a.cycle_seq, route: a.route,
        periodCode: a.period_code, weekStart: (a.week_start ?? null) as string | null, lichSu: !!a.lich_su,
        status: a.status,
        kind: a.kind, kindLabel: `MT${a.attempt_no}`,
        scoredRequired: result.scoredRequired, requiredCount: result.required.length,
        overall: result.overall,
        /* PR-N1 K2-10: kỳ vọng của ĐÚNG mốc này (không phải target) + Writing tổng (SOS xét cột này, §5.7). */
        expectation: result.expectation, writing: result.bands?.writing ?? null,
        ...hv, huyKn: { ...hv.huyKn, ...Object.fromEntries(qua30.map((x) => [x.skill, 3])) },   // 3 = "chưa chấm", kể cả trước lượt quét đêm
        periodId: (a.planned_period_id ?? null) as number | null,
        cho: oCho.map((x) => x.skill as string),
        /* Ô chờ thi tuần nào (nút "Chấm ›") · ô thiếu từ tuần trước, cùng luật dòng "Thiếu điểm" đầu trang · ô MT nhập bù người xem nhập được. */
        choTuan: Object.fromEntries(oCho.map((x) => [x.skill, x.periodId])) as Record<string, number | null>,
        thieu: oCho.filter((x) => !qua30.includes(x) && !!x.weekStart && x.weekStart < dauTuanNay).map((x) => x.skill as string),
        nhap: a.lich_su ? cells.filter((x) => conThieuFt(x)).map((x) => x.skill as string) : [],
        gvS: cells.find((x) => x.skill === 'speaking')?.gvCham?.ten || null,
        truot: result.verdicts.filter((v) => v.passed === false).map((v) => v.skill), vangCu: vangCu.get(a.id) ?? null,
        /* P8 (N13): ô em không học + Overall "Không đủ bộ môn" — bảng lớp vẽ theo cờ máy chủ. */
        khongHoc: cells.filter((x) => x.khongHoc).map((x) => x.skill), khongDuBoMon: result.khongDuBoMon,
        /*
         * BAND CỦA TỪNG Ô NHẬP, để bảng lớp vẽ được sáu cột điểm.
         *
         * KHÔNG dùng `result.bands`: bộ đó gộp W1 và W2 thành một band "writing" duy nhất
         * (đúng cho việc tính SOS), nên hai cột W1 và W2 của bảng lớp sẽ trống trơn. Ở đây
         * cần đúng con số người dạy đã gõ vào từng ô.
         */
        bands: Object.fromEntries(scores.map((x: any) => [x.skill, x.band ?? null])),
        /* U03 (audit 03/11): 4 tiêu chí W1 · W2 · S (thẻ tiêu chí khi rê ô W / S) — cùng dòng điểm đã đọc, +0 câu. Ô chỉ có band → không có khoá. */
        tieuChi: Object.fromEntries(scores.filter((x: any) => [x.c1, x.c2, x.c3, x.c4].some((v) => v !== null && v !== undefined))
          .map((x: any) => [x.skill, [x.c1 ?? null, x.c2 ?? null, x.c3 ?? null, x.c4 ?? null]])),
        ratios: null,
        passedCount: null, failedCount: result.failedCount,
        sosLevel: result.sosLevel, evaluable: result.evaluable, ...(result.provisional ? { tam: true } : {}),
        caseStatus: c?.status ?? null,
        /* PR-UXF-a (d): như nhánh lớp thường — ô của người xem, gồm 'sat' (đã thi, chờ điểm); quá hạn chỉ đếm ô của người xem. */
        myPending: cells.filter((x) => x.viec && !x.xong && awaitingScore(x.progress) && !x.noShow && !baiQuaHan30({ tuan: x.weekStart, han: x.deadline }, today))
          .map((x) => x.skill),
        overdueSkills: cells.filter((x) => x.viec && x.overdue && !baiQuaHan30({ tuan: x.weekStart, han: x.deadline }, today)).length,
      };
    });
    const done = timeline.filter((t) => t.evaluable);
    const mocFt = isRatio ? null : (() => {
      const m = mocKeTiep(timeline.map((t) => ({ id: t.id, status: t.status, lich_su: t.lichSu ? 1 : 0, weekStart: t.weekStart, attempt_no: t.attemptNo })), today);
      return m ? timeline.find((t) => t.id === m.id) ?? null : null;
    })();
    /*
     * SÁU CỘT ĐIỂM của bảng lớp (mục 8.4): OVR · L · R · S · W1 · W2.
     *
     * Mỗi ô mang ĐIỂM LƯỢT GẦN NHẤT và điểm của lượt TRƯỚC ĐÓ, để vẽ mũi tên lên/xuống.
     * Tính ở máy chủ chứ không ở trình duyệt: cùng một phép so sánh mà mỗi màn tự làm lấy
     * thì sớm muộn cũng có hai màn cho ra hai kết quả khác nhau.
     *
     * Lớp thường không có band nên sáu ô này để trống — không dựng một con số giả.
     */
    const lastTwo = done.slice(-2);
    const cell = (now: number | null, prev: number | null) => ({
      now, prev,
      dir: now === null || prev === null ? 0 : now > prev ? 1 : now < prev ? -1 : 0,
    });
    const bandAt = (t: any, skill: string) => (t ? (t.bands?.[skill] ?? null) : null);
    const cur = lastTwo.length ? lastTwo[lastTwo.length - 1] : null;
    const before = lastTwo.length > 1 ? lastTwo[0] : null;
    const scores = isRatio ? null : {
      overall: cell(cur?.overall ?? null, before?.overall ?? null),
      listening: cell(bandAt(cur, 'listening'), bandAt(before, 'listening')),
      reading: cell(bandAt(cur, 'reading'), bandAt(before, 'reading')),
      speaking: cell(bandAt(cur, 'speaking'), bandAt(before, 'speaking')),
      writing1: cell(bandAt(cur, 'writing1'), bandAt(before, 'writing1')),
      writing2: cell(bandAt(cur, 'writing2'), bandAt(before, 'writing2')),
    };

    /*
     * LỊCH SỬ ĐIỂM 2–3 MỐC (mục 5.4) — MỚI NHẤT LÊN ĐẦU.
     *
     * Lấy những mốc ĐÃ CÓ ÍT NHẤT MỘT Ô ĐIỂM, không chỉ mốc đã chấm xong: một MT mới nhập
     * hai kỹ năng vẫn là thông tin thật, và giấu nó đi thì bảng nói em chưa có gì trong khi
     * giáo viên vừa gõ điểm hôm qua.
     *
     * KHÔNG lấy điểm mốc cũ lấp vào ô trống của mốc mới. Ô trống ở đây nghĩa là CHƯA NHẬP,
     * và đó chính là thông tin cần thấy.
     */
    const history = timeline
      .filter((t) => t.scoredRequired > 0)
      .slice(-3)
      .reverse()
      .map((t) => ({
        id: t.id, label: t.kindLabel, kind: t.kind, periodCode: t.periodCode, weekStart: t.weekStart,
        sosLevel: t.sosLevel, evaluable: t.evaluable,
        /* Rà #119: MT lịch sử có điểm thật nhưng không phải hiện trạng — bảng điểm vẽ xám + nhãn "lịch sử". */
        lichSu: !!t.lichSu,
        scoredRequired: t.scoredRequired, requiredCount: t.requiredCount,
        overall: t.overall,
        expectation: t.expectation, writing: t.writing,
        khongHoc: ((t as any).khongHoc ?? []) as string[], khongDuBoMon: !!(t as any).khongDuBoMon,
        bands: (t as any).bands ?? null,
        tieuChi: ((t as any).tieuChi ?? null) as Record<string, (number | null)[]> | null,
        ratios: (t as any).ratios ?? null,
        /** Kỹ năng đã dời do vắng → mã tuần cũ (`chuDoiVang` ở web). */
        vangCu: vangCu.get(t.id) ?? null,
        /* N314: ô không điểm ghi "Đã huỷ" / "Vắng" (`oHuyVang` ở web). */
        status: t.status, huyKn: ((t as any).huyKn ?? {}) as Record<string, number>, vangKn: ((t as any).vangKn ?? []) as string[],
      }));
    const tt = s.cycle_id ? thiThat.get(s.cycle_id) : undefined;

    return {
      id: s.id, studentCode: s.student_code, fullName: s.full_name, dob: (s.dob ?? null) as string | null, status: s.status, tvv: (s.tvv_ten ?? null) as string | null,
      /*
       * CÁCH CHẤM CỦA LỚP đi kèm từng dòng, để bảng biết bày bộ cột nào (mục 5.1 · 5.2).
       * Lặp lại ở mỗi dòng là thừa một chút, nhưng nó giữ cho mọi màn đang đọc danh sách
       * này chạy y như cũ — đổi hình dạng trả về thì phải sửa cả những chỗ không liên quan.
       */
      scoring: isRatio ? 'ratio' : 'band',
      skills: prog?.skills ?? null,
      ...(khongTest ? { monHoc: monHocCua(s.mon_dang_ky, prog?.skills ?? []), vaoLop: (s.enrollment_started_at ?? null) as string | null, ...(s.so_vi_pham == null ? {} : { viPham: s.so_vi_pham as number }) } : {}),
      scores,
      history,
      /*
       * BA THÔNG TIN TÁCH RỜI, KHÔNG CÁI NÀO SUY RA TỪ CÁI KIA (mục 2.1):
       *   · `standing` — kết quả bài gần nhất, nói mức SOS của CHÍNH bài đó
       *   · `openCases` — số Case đang theo dõi, chỉ là một con số đếm
       *   · `handoverCases` — trong đó bao nhiêu cái mang từ lộ trình trước sang
       */
      standing: standing.get(s.id) ?? null,
      standingLine: standing.has(s.id) ? standingLine(standing.get(s.id)!) : null,
      /** SUA-2211-B (chủ SP 22/11 ý 8): dòng điểm lượt gần nhất (cùng hàm panel một em, 0 câu) — panel "Đạt MT" đầu hồ sơ lớp ghi L R W S · Overall / KV. */
      diemHv: standing.has(s.id) ? diemHvTuStanding(standing.get(s.id)!) : null,
      /** OV-10b: liên hệ — cột Phụ huynh của TVV / CX (mọi vai xem được ở hồ sơ HV). */
      lienHe: locLienHe({ phone: s.phone ?? null, parentName: s.parent_name ?? null, parentRelation: s.parent_relation ?? null, parentPhone: s.parent_phone ?? null }, vaiLop),
      /** Giữ tên cũ cho các màn đang đọc, nhưng nay lấy từ KẾT QUẢ BÀI chứ không từ case. */
      sosLevel: standing.get(s.id)?.sosLevel ?? null,
      /** OV-9: em KCK dưới kỳ vọng — chip trung tính, không SOS. */
      kckDuoi: !!standing.get(s.id)?.kckDuoi,
      provisional: !!standing.get(s.id)?.provisional,
      openCases: openCaseCount.get(s.id) ?? 0,
      /** Case còn mở từ lớp/chương trình TRƯỚC — việc phải bàn giao, không phải mức SOS ở đây. */
      handoverCases: handoverCount.get(s.id) ?? 0,
      /** DỰ KIẾN THI ở đúng mức chắc chắn đang có: tuần, hoặc tháng, hoặc chưa biết. */
      examPlan: examPlanOf(s),
      /** LT-SV: trạng thái lịch thi thật — ô "Sắp tới" (`chuSapToi` → `nhanLichThi`). */
      lichThi: trangThaiLichThi(s, examPlanOf(s), today),
      /** OV-14b: "Đã thi · chờ kết quả" / "Đã xong · chờ bước tiếp" — cùng hàm với panel một em (`sauThiTheoEm`). */
      sauThi: sauThi.get(s.id) ?? null,
      /** N254: em Học tiếp — KQ thi thật gần nhất (dòng "Thi thật" ở vùng mở rộng); `sau` = số lượt trong `history` thi SAU ngày đó (dòng đứng sau chúng). */
      ...(tt ? { thiThat: { ...tt, sau: history.filter((h) => !!tt.ngay && !!h.weekStart && h.weekStart > tt.ngay).length } } : {}),
      archived: !!s.archived_at,
      /** PR-CT (mockup 20 — H): tuần đầu ở lớp mới → nhãn nhỏ "mới vào" cạnh tên (vào lớp từ Thứ Hai của tuần này). */
      moiVao: !!s.enrollment_started_at && s.enrollment_status === 'active' && s.enrollment_started_at >= dauTuanNay,
      /** "Kết thúc vì" (Q18/Q22) — chỉ có nghĩa ở bảng lớp ĐÃ KẾT THÚC, nơi dòng không còn `active`. */
      ketThucVi: finished ? nhanKetThucVi(s.enrollment_end_kind ?? null, s.enrollment_status) : null,
      ...(emBoTro && !emBoTro.has(s.id) ? { xemHoSo: false } : {}),
      /** GV-CU-BO-TRO: em đã chuyển, người xem đang dạy PA Bổ trợ miễn phí của em — mã lớp mới (chip "Đã chuyển · đang bổ trợ ›" → hồ sơ HV). */
      dangBoTro: s.enrollment_status === 'transferred' && (p.boTro ?? []).some((b) => b.studentId === s.id)
        ? { lopMoi: lopDayDu().get((p.boTro ?? []).find((b) => b.studentId === s.id)!.classId ?? -1)?.code ?? null } : null,
      cycle: s.cycle_id
        ? {
          id: s.cycle_id, seq: s.cycle_seq, route: s.route, routeTen: s.route_ten ?? null,
          target: s.target_score, khongCamKet: !!s.khong_cam_ket,
          examMonth: s.exam_month ?? null, examPeriodId: s.exam_period_id ?? null,
          startPeriodId: s.start_period_id ?? null, startWeek: s.start_week ?? null,
        }
        : null,
      /*
       * BADGE "THIẾU THÔNG TIN" — gom mọi thứ còn thiếu vào MỘT nhãn (mục 7.5).
       *
       * Bốn nhãn nhỏ trên một dòng học viên thì dòng nào cũng đầy nhãn và người đọc thôi
       * nhìn chúng. Một nhãn, bấm vào thấy danh sách, là đủ.
       */
      missing: missingForStudent({
        cycle: s.cycle_id
          ? {
            start_period_id: s.start_period_id, exam_month: s.exam_month, target_score: s.target_score, khong_cam_ket: s.khong_cam_ket, so_mt: s.so_mt,
            baseline: s.baseline_attempt_id !== null || s.baseline_score !== null,
          }
          : null,
        student: { dob: s.dob, email: s.email },
        isFastTrack: !!isFt,
        /*
         * THIẾU MỐC ĐÁNH GIÁ TIẾP THEO cản trở việc lên kế hoạch, nên nó thuộc badge này —
         * nhưng chỉ khi em CÒN ĐANG HỌC. Em đã kết thúc thì không cần mốc tiếp nào nữa.
         */
        hasNextMilestone: s.status === 'active'
          ? (isRatio ? coMocTiepTheoThuong({
            soLuotKeHoach: timeline.filter((t) => t.status === 'planned').length,
            coCuoiKhoa: timeline.some((t) => t.kind === 'final' && t.status !== 'cancelled'),
          }) : coMocTiepTheo({
            coMoc: !!mocFt, soMt: lichMtCua(lop, s.route).length, coNgayThi: !!(s.exam_month || s.exam_period_id),
            mtCuoi: Math.max(0, ...timeline.filter((t) => t.status !== 'cancelled' && (t.status !== 'planned' || t.weekStart)).map((t) => t.attemptNo)),   // PR-LM: bỏ lượt đã huỷ lịch
          }))
          : undefined,
      }),
      latest: done.length ? done[done.length - 1] : null,
      /* FT: mốc kế tiếp = lượt planned, không lịch sử, từ tuần này — sớm nhất (K2-05), không phải lượt planned đầu danh sách. */
      next: isRatio ? timeline.find((t) => t.status === 'planned') ?? null : mocFt,
      timeline,
      myPending: [...new Set(timeline.flatMap((t) => t.myPending))],
      canhBaoYThuc: canhBao.get(s.id) ?? null,
      /* Cột Khoá "tiếp theo: …" (PR-LT, Q1/Q4) — chỉ có nghĩa cho lớp thường còn đang học. */
      tiepTheo: isRatio ? nhanTiepTheo(tiepTheoLop.get(s.id) ?? null, maChuongTrinhHienTai) : null,
      chuaLoTrinh: isRatio && chuaCoLenh.has(s.id),
      choDuyetChuyen: choDuyetChuyen.has(s.id),
      coLenhChuyen: !!s.lenh_chuyen,   // G4-17: thanh Chọn nhiều chỉ hiện "Huỷ chuyển lớp" khi có em như vậy
      ...lenhVaMoc(classId, s.lenh_chuyen),   // PR-84 (N291 C1): panel chuyển nhiều HV nêu quyết định đang có
      /* PR-OV3a: chỉ % tổng — hướng gợi ý tự tính không còn ở bảng Tổng hợp (Excel, hồ sơ HV, panel Lộ trình tiếp theo vẫn đọc `cuoiKhoaTheoHocVien`). */
      cuoiKhoa: (() => { const e = cuoiKhoaLop?.get(s.id); return e ? { tyLe: e.tyLe } : null; })(),
      /* SV-LOP (R3a): Đánh giá đầu ra lớp thường — chỉ khi Final đủ điểm, trước đó "cho-final"; lớp FT null (Kết quả đầu ra theo luật hiện có). */
      dauRa: isRatio ? danhGiaDauRa(cuoiKhoaLop?.get(s.id)) : null,
      loTrinhChot: loTrinhChot?.get(s.id) ?? null,
      /* PR-OV3a (M2 §5): FT chưa có MT0 → dòng "Đầu vào" từ điểm đầu vào của lộ trình — chỉ để nhìn, không vào SOS / Overall / Phân tích. */
      /* F09 / N144 (chủ SP 06/12): lớp thường cũng có (L · R · Grammar · S). N539 ㉓: số lấy từ MT0 mang `mt0` — web không vẽ thêm dòng Đầu vào cạnh dòng MT0 (N264). */
      dauVao: dauVaoCua(s, diemDv.get(luotDauVao(s) ?? 0)),
    };
  });
}

const docLenhDaChot = (classId: number) => db().prepare(
    `SELECT l.student_id, l.huong, l.tuan_bat_dau, c.code AS dich, c.is_fast_track FROM lenh_chuyen_lop l LEFT JOIN classes c ON c.id = l.lop_dich_id
      WHERE l.lop_nguon_id = ? AND l.boi_canh = 'cuoi-khoa' AND l.trang_thai IN ('cho', 'da_chuyen') ORDER BY l.id`,
  ).all(classId) as any[];
export type LoTrinhChot = { nhan: string; boTro: string | null; lopDich: string | null; tuan: string | null };
/**
 * Hướng Quản lý đã chốt của mỗi em lớp thường `classId` — lệnh Cuối khoá đang chờ / đã thi hành từ lớp này (Xác nhận = ra lệnh; chuyển lớp giữa khoá không phải lộ trình tiếp theo),
 * không có lệnh thì quyết định ghi lúc chuyển tiếp (`lo_trinh_tiep_theo.quyet_*`). Hướng GVCN ghi / gợi ý tự tính KHÔNG tính. Một câu.
 */
function loTrinhDaChot(classId: number, ma: ProgrammeCode | null, ck: Map<number, EmCuoiKhoa>): Map<number, LoTrinhChot> {
  const lenh = new Map<number, any>();
  for (const r of docLenhDaChot(classId)) lenh.set(r.student_id, r);   // nhiều lệnh → lệnh mới nhất
  const out = new Map<number, LoTrinhChot>();
  const sids = new Set([...lenh.keys(), ...[...ck].filter(([, e]) => e.quyetDinh).map(([sid]) => sid)]);
  for (const sid of sids) {
    const l = lenh.get(sid);
    const huong = (l?.huong ?? ck.get(sid)?.quyetDinh?.huong) as Huong;
    const len = huong === 'len_lop' || huong === 'fast_track';
    const b = len ? boTroKhiLen(ck.get(sid)?.goiY, huong === 'fast_track' || !!l?.is_fast_track) : null;
    out.set(sid, {
      nhan: `${nhanHuongNgan(huong, { ma, maKe: NORMAL_LADDER[ma as ProgrammeCode] ?? null })}${b ? ' + bổ trợ' : ''}`,
      boTro: b ? `${b.soBuoi} buổi${b.theoMon && ma ? ` · ${chuMonTruot(ma, b.mon)}` : ''}` : null,
      lopDich: l?.dich ?? null, tuan: l?.tuan_bat_dau ?? null,
    });
  }
  return out;
}

const docLopTongQuan = (classId: number) => db()
    .prepare(
      /* N585 ⑥: `bpxl` = tên BPXL phụ trách còn vai (cùng luật `xemXepLich`) — đi chung câu lấy lớp, không thêm câu. */
      `SELECT c.*, b.code AS branch_code, b.name AS branch_name,
              (SELECT ux.full_name FROM lop_xep_lich lx JOIN users ux ON ux.id = lx.user_id WHERE lx.class_id = c.id AND ${CON_VAI_BPXL('lx.user_id')}) AS bpxl,
              CASE WHEN c.moc_lap = 0 THEN EXISTS (SELECT 1 FROM assessment_attempts a WHERE a.class_id = c.id AND a.status != 'cancelled') END AS co_bai FROM classes c
         JOIN branches b ON b.id = c.branch_id WHERE c.id = ?`,
    )
    .get(classId) as any;
const docPhanCongLop = (classId: number) => db()
    .prepare(
      `SELECT ta.skill, ta.is_core, u.id AS user_id, u.full_name FROM teacher_assignments ta
         JOIN users u ON u.id = ta.user_id WHERE ta.class_id = ? AND ta.status = 'active' ORDER BY ta.is_core DESC, ta.id`,
    )
    .all(classId) as any[];
const docKyNangLop = (classId: number) => db().prepare('SELECT skill, sessions_per_week FROM class_skills WHERE class_id = ?').all(classId) as any[];
const docDoiChoVaGopY = (classId: number) => db().prepare(
    `SELECT d.id AS id, d.khoa AS khoa, d.nguoi_cu AS nguoi_cu, d.nguoi_moi AS nguoi_moi, d.hieu_luc AS hieu_luc, d.loi AS loi, uc.full_name AS ten_cu, um.full_name AS ten_moi, 0 AS gy
       FROM doi_phan_cong d LEFT JOIN users uc ON uc.id = d.nguoi_cu LEFT JOIN users um ON um.id = d.nguoi_moi
      WHERE d.class_id = ? AND d.trang_thai = 'cho'
     UNION ALL
     SELECT 0, '', NULL, NULL, '', NULL, NULL, NULL, 1 WHERE EXISTS (SELECT 1 FROM gop_y_tuan WHERE class_id = ?)
     ORDER BY 1`,
  ).all(classId, classId) as any[];
const emDangHocCua = (classId: number) => ghiDanhLop(classId).filter((e) => e.status === 'active' && !e.archived).map((e) => e.studentId);
/** Đợt 20 Việc 3 (N387): câu đọc của `classOverview` không chờ nhau, như `docDongRoster`. */
function docTongQuan(p: Principal, classId: number, ckCu: () => unknown): (() => unknown)[] {
  const homNay = demoToday(), finished = lopDayDu().get(classId)?.status === 'finished';
  const tomTat = lan(() => listClassSummaries(p, { classId }).rows.find((r) => r.id === classId));
  const em = lan(() => new Map([[classId, emDangHocCua(classId)]]));
  const cuoiKhoa = () => { const s = tomTat(); return !!s && programmeOfClass(classId)?.scoringMode === 'ratio' && mocKetKhoa(s as TienDoMoc, homNay).tuCuoiKhoa && !!em().get(classId)!.length; };
  return [() => docLopTongQuan(classId), () => docPhanCongLop(classId), () => docKyNangLop(classId), () => docDoiChoVaGopY(classId), () => nhapDiemTheoEm(p, [classId], homNay, () => classId),
    /* Huy hiệu Ý thức gồm cả HV tạm dừng: đọc trước, việc của HV đang học dùng lại. */
    ...docViecTheoLop(p, em, () => listCases(p, { classId }).rows, () => demYThucLop(p, classId)), () => chipBaoCaoPh(p, classId), em,
    ...(finished ? [() => classProgressMany([classId])] : [tomTat,
      () => { const s = tomTat(), l = lopDayDu().get(classId); return s && daiLop(p, classId, { pr: s as TienDoMoc, ft: l?.is_fast_track === 1, ct: l?.programme_code ?? null }); },
      () => { if (cuoiKhoa()) { ckCu(); cuoiKhoaTheoHocVien(classId, em().get(classId)!); } }, () => cuoiKhoa() && tomTatLuotCuaLop(classId)])];
}
/**
 * Đợt 20 Việc 3 (N387): câu đọc của Tổng quan, bảng HV, HV cũ và Case của hồ sơ lớp, để trang gửi trước (`docTruoc`). `co`: phần được xin; `docCases`: phần `cases`.
 * Các lần `listCases` nối nhau: lần sau bỏ HV và Case lần trước đã nạp, chạy song song thì câu gửi trước lệch tập.
 */
export function docHoSoLop(p: Principal, classId: number, co: (phan: string) => boolean, docCases: () => unknown): (() => unknown)[] {
  const hv = lan(() => hocVienCuaLop(p, classId));
  const cu = lan((): ReturnType<typeof hvCuCua> => (lopDayDu().get(classId)?.status === 'finished' ? new Map() : hvCuCua(p, classId)));
  const hvCu = lan(() => (cu().size ? hvCuTheoGhiDanh(p, classId, cu()) : { conn: db(), finished: true, khongTest: false, lop: null, students: [] }));
  /* Nhóm HV cũ cần % Cuối khoá của cả HV đang học lẫn HV đã rời: đọc trước, Tổng quan và bảng HV dùng lại, không gửi câu thứ hai cho cùng lượt. */
  const ckCu = () => co('hvCu') && cu().size && programmeOfClass(classId)?.scoringMode === 'ratio' && cuoiKhoaTheoHocVien(classId, undefined, { daRoi: true });
  return [...(co('overview') ? docTongQuan(p, classId, ckCu) : []), ...(co('roster') ? [...docDongRoster(p, classId, hv, ckCu), ...(co('viecCuaToi') ? [] : docOBang(classId, hv))] : []), ...(co('hvCu') ? docDongRoster(p, classId, hvCu) : []), () => {
    if (co('overview')) listCases(p, { classId });
    const bang = co('roster') && hv().students.length > 0;
    if (bang) listCases(p, { classId, anSauThi: true });
    if (co('hvCu') && cu().size) { napTruocPhamVi([...cu().keys()]); if (!bang) listCases(p, { classId, anSauThi: true }); }   // cùng thứ tự với `hvCuCuaLop`
    if (co('cases')) docCases();
  }];
}
/** Đợt 28b (`docTruoc`): câu đọc của `classRoster` — cùng bộ với phần bảng HV của hồ sơ lớp. */
export function docClassRoster(p: Principal, classId: number, q?: string): (() => unknown)[] {
  const hv = lan(() => hocVienCuaLop(p, classId, q));
  return [() => classRoster(p, classId, q), ...docDongRoster(p, classId, hv), ...docOBang(classId, hv), () => hv().students.length && listCases(p, { classId, anSauThi: true })];
}
/** Trang tổng quan một lớp: thông tin lớp, phân công, và những việc cần chú ý. */
export function classOverview(p: Principal, classId: number) {
  return trongBoNho(() => classOverviewThat(p, classId));
}
function classOverviewThat(p: Principal, classId: number) {
  const cls = docLopTongQuan(classId);
  if (!cls) throw notFound('Không tìm thấy lớp');
  require_(p, PERMISSIONS.ATTEMPT_VIEW, { classId }, 'Lớp này nằm ngoài phạm vi bạn được xem.');
  const finished = cls.status === 'finished';

  /*
   * LỚP ĐÃ KẾT THÚC (Q22, chủ sản phẩm 23/09) — `listClassSummaries` chỉ lọc `status='active'`
   * nên trả rỗng cho lớp này; dựng tóm tắt tối thiểu từ `classProgressMany` (tiến độ thô,
   * không việc cần làm — lớp đã đóng thì không còn gì cần xếp/nhập nữa).
   */
  /* GV-CU-BO-TRO: lớp CHỈ XEM (quyền tạm người dạy bổ trợ — không nằm trong `scopeFor`) cũng không có dòng `listClassSummaries` → cùng tóm tắt tối thiểu
     (trước: chip "0 HV" ở lớp có em). */
  const tomTatToiThieu = () => {
    const pr = classProgressMany([classId]).get(classId) ?? null;
    const studentCount = new Set(ghiDanhLop(classId).filter((e) => finished || e.status === 'active').map((e) => e.studentId)).size;
    return {
      studentCount, workScope: defaultWorkScope(p) as WorkScope,
      phase: pr?.phase ?? 'finished', currentWeek: pr?.currentWeek ?? null, totalWeeks: pr?.totalWeeks ?? null, ...(pr?.soTuan ? { soTuan: pr.soTuan } : {}),
      needsPlacement: false, missing: [] as { key: string; label: string; who: string }[], missingSkills: [] as string[],
      canXepLop: 0, soChuaLoTrinhTiep: 0,
    };
  };
  const summary = finished ? tomTatToiThieu() : listClassSummaries(p, { classId }).rows.find((r) => r.id === classId) ?? tomTatToiThieu();
  const assignments = docPhanCongLop(classId);
  const kyNangLop = docKyNangLop(classId);
  /* PR-D: lịch đổi phân công đang chờ (hàng GV + Thông tin lớp › Phân công) + cờ "có góp ý tuần cũ" — MỘT câu (vế 2 là dòng cờ `gy`), không thêm lượt đọc. */
  const choVaGopY = docDoiChoVaGopY(classId);

  // Bộ kỹ năng của lớp lấy theo CHƯƠNG TRÌNH của lớp đó, không mặc định là bộ IELTS.
  const prog = programmeOfClass(classId);
  const cotBai = cotBaiLop(classId);
  const classSkills = prog?.skills ?? [...ENTRY_SKILLS];
  /* Đợt 50a: môn tự đặt theo thứ tự Quản trị xếp (bảng `class_skills` trả theo chữ cái). */
  const skills = khongCoTest(cls) ? [...kyNangLop].sort((a, b) => classSkills.indexOf(a.skill) - classSkills.indexOf(b.skill)) : kyNangLop;

  /* Em ĐANG HỌC của lớp + Case của họ (lọc quyền) — dùng cho `soCaseMo` và badge `cho-duyet`/`qua-han` (cùng hàm với trang Học viên & Lớp). */
  const emDangHoc = emDangHocCua(classId);
  const caseCuaLop = listCases(p, { classId }).rows;
  /* Đầu hồ sơ lớp thường ở tuần Cuối khoá / đã hết khoá (K2-14): "Cuối khoá: 6/8 em có đủ điểm" — chỉ tính ở hai chặng này. */
  const cuoiKhoa = (() => {
    if (finished || prog?.scoringMode !== 'ratio' || !summary || !mocKetKhoa(summary as TienDoMoc, demoToday()).tuCuoiKhoa || !emDangHoc.length) return null;
    /* PR-LT2b: em Cuối khoá 50–59% — Quản lý cân nhắc trước khi chuyển (không còn thẻ, Q30-3). */
    const canQl = [...cuoiKhoaTheoHocVien(classId, emDangHoc).values()].filter((e) => e.goiY?.canQuanLy).length;
    /* HL-4: cùng `duDiem / coLich` của lượt Final ở khối "Điểm Test của lớp" (`danhSachLuot`) — một mẫu số trên một trang. */
    const f = tomTatLuotCuaLop(classId).find((l) => l.ma === 'thuong:final');
    return f ? { du: f.duDiem, tong: f.coLich, canQl } : null;
  })();
  const vl = viecHocVienTheoLop(p, {
    emTheoLop: new Map([[classId, emDangHoc]]), cases: caseCuaLop, homNay: demoToday(), chuongTrinhTheoLop: new Map([[classId, prog?.code ?? null]]),
    nhapDiemTheoEm: nhapDiemTheoEm(p, [classId], demoToday(), () => classId),
  });

  const yThuc = demYThucLop(p, classId);

  return {
    id: cls.id, code: cls.code, kind: cls.kind, route: cls.route,
    isFastTrack: cls.is_fast_track === 1, startDate: cls.start_date, note: cls.note,
    /** OV-6b2: lớp liên tục (PET, KET…) — web ẩn Lộ trình tiếp theo / Chuyển tiếp lớp / Cuối khoá. */
    lienTuc: laLienTuc(cls),
    /** Đợt 50a: lớp không có Test; `coBai` = Head đã thêm bài nào chưa (chưa thì web ẩn Nhập điểm, dải số, khối điểm). */
    ...(khongCoTest(cls) ? { khongCoTest: true, coBai: cls.co_bai === 1 } : {}),
    branchId: cls.branch_id, branchCode: cls.branch_code, branchName: cls.branch_name,
    programme: prog ? {
      code: prog.code, name: prog.name, weeks: prog.weeks, scoringMode: prog.scoringMode,
      /* Đợt 80b câu 9: mức Đạt từ của lớp này (không phải của chương trình); lớp không có Test thì không gửi. */
      ...(prog.scoringMode === 'ratio' && !khongCoTest(cls) ? { nguongDat: (cls.nguong_dat ?? RATIO_PASS_THRESHOLD) as number } : {}),
      /* K2-12, PF6: nhóm cột bảng điểm lớp theo MỐC của chương trình (Pre FOU chỉ Cuối khoá) — không cố định Giữa/Cuối. */
      checkpoints: cotBai?.map((b) => b.khoa) ?? prog.checkpoints.map((c) => c.kind),
      ...(cotBai ? { tenBai: Object.fromEntries(cotBai.map((b) => [b.khoa, b.ten])) } : {}),   // Đợt 50b
    } : null,
    status: cls.status as string, finishedAt: cls.finished_at ?? null,
    /** N585 ⑥: ai xem được lớp cũng thấy BPXL phụ trách (đổi thì vẫn `ganXepLich`). */
    bpxl: (cls.bpxl ?? null) as string | null,
    summary,
    skills: skills.map((s) => ({ skill: s.skill, sessionsPerWeek: s.sessions_per_week })),
    /** PR-D: ô có lịch đổi chờ — `loi` (lần áp trước bị chặn) chỉ người đổi được GV của lớp (`phanCongGvDuoc`) thấy. Lớp đã kết thúc: không. */
    phanCongCho: finished ? [] : choVaGopY.filter((r) => r.gy === 0).map((r): DoiChoPc & { tenCu: string | null; tenMoi: string | null } => ({
      id: r.id, khoa: r.khoa, nguoiCu: r.nguoi_cu, nguoiMoi: r.nguoi_moi, hieuLuc: r.hieu_luc,
      loi: phanCongGvDuoc(p, { classId }) ? r.loi : null, tenCu: r.ten_cu, tenMoi: r.ten_moi,
    })),
    coreTeachers: assignments.filter((a) => a.is_core === 1).map((a) => ({ id: a.user_id, name: a.full_name })),
    skillTeachers: assignments.filter((a) => a.skill).map((a) => ({ skill: a.skill, id: a.user_id, name: a.full_name })),
    /**
     * "n Case đang mở" ở đầu hồ sơ lớp — cùng tập với cột Case của tab Học viên (Q5).
     *
     * PR-Qa (17, sửa theo rà soát planning): gọi thẳng `listCases(p, { classId })` — ĐÚNG tập mà
     * `BangCanHoTro.tsx` (chế độ "Cần hỗ trợ") gọi qua `GET /cases?classId=`, nên số này TỰ ĐỘNG khớp,
     * không cần một hàm quét toàn hệ thống rồi lọc lại (hàm dựng riêng cũ đã bỏ — chậm trên Turso vì
     * `listCases(p, {})` không lọc phạm vi gì, quét MỌI Case rồi gọi `can()` từng dòng).
     *
     * PR-Qa (17, fix round 2 — review Opus): `listCases(p, { classId })` lọc theo
     * `COALESCE(cur.class_id, a.class_id)`, và `cur` chỉ join enrollment `status = 'active'` — với một em đã
     * TẠM DỪNG (`paused`) mà vẫn còn Case, `cur.class_id` là NULL nên bộ lọc rơi về LỚP LÚC ĐÁNH GIÁ
     * (`a.class_id`), Case đó vẫn có thể khớp `classId` đang xem. Nhưng "Cần hỗ trợ" (`BangCanHoTro.tsx`) chỉ
     * hiện học viên có trong ROSTER (đang active, không lưu trữ) nên KHÔNG hiện em đã tạm dừng — lọc thêm
     * theo đúng tập học viên ĐANG HỌC của `classId` để badge khớp lại với danh sách mở ra.
     */
    soCaseMo: caseCuaLop.filter((c) => c.status !== 'done' && !c.sauThi && c.studentId !== null && emDangHoc.includes(c.studentId)).length,   // D-01 (N46)
    /** B4: cùng hai số với hộp lớp ở trang Học viên & Lớp (`viecHocVienTheoLop`). */
    /** HV đang có bậc Ý thức (không tính HV chỉ có vi phạm chờ); người không xem Ý thức thì 0. */
    soHvCoBac: yThuc.coBac,
    soChoDuyet: vl.soChoDuyet.get(classId) ?? 0, soEmQuaHan: vl.soEmQuaHan.get(classId) ?? 0,
    /** Lớp thường ở Cuối khoá / hết khoá: số em có đủ điểm bài Cuối khoá (null ở chặng khác và với FT). */
    cuoiKhoa,
    /** PR-CT: dải Kết thúc khoá / Bàn giao / Sắp nhận (mockup 20 — A, H). Lớp đã kết thúc: không dải. */
    dai: finished ? null : daiLop(p, classId, { pr: summary as TienDoMoc, ft: cls.is_fast_track === 1, ct: cls.programme_code ?? null }),
    /** Đợt 71h: bằng số ở tầng Cần xử lý của tab Vi phạm. */
    canhBaoYThuc: yThuc.canXuLy,
    /** P3 (PTA Plan 25/10): Góp ý hàng tuần gỡ khỏi giao diện — ⋯ › Lịch sử góp ý tuần chỉ hiện khi lớp có góp ý cũ. */
    coGopY: choVaGopY.some((r) => r.gy === 1),
    /** BAO-CAO-PH: tab "Báo cáo PH" + chip đợt (null = chương trình chưa có mẫu / người xem không có quyền) — tính từ lịch, đọc bảng báo cáo chỉ 7 ngày sau hạn. */
    baoCaoPh: chipBaoCaoPh(p, classId),
    /*
     * LỚP ĐÃ KẾT THÚC (RKC-4a, chủ SP 07/11 "không chặn cứng", PTA mở Q-B1; trước Q22 tắt MỌI cờ): thao tác DỮ LIỆU theo quyền như lớp đang chạy
     * (nhập / sửa điểm, + Case, ghi vi phạm, sửa học viên, lịch lớp) — có lịch sử. Thao tác VÒNG ĐỜI lớp (thêm HV, phân công, xếp tuần MT, chuyển tiếp,
     * sửa tiến độ) vẫn tắt: lớp đã đóng thì "Mở lại lớp" trước (một bấm, có nhật ký).
     */
    viewer: { /** N550: chỉ còn xem nhờ việc cũ — không mời giao việc. */ ...(chiXemConViec(p, classId) ? { khongTask: true as const } : {}), ...(finished ? {
      /* RKC-4b (PTA 07/11): thao tác VÒNG ĐỜI theo quyền như lớp đang chạy — bấm thì hỏi "Mở lại lớp để …?" rồi mở (web `DauTrangLop`, phân công:
         máy chủ `luuPhanCong`). Xếp tuần MT giữ tắt (Kế hoạch Test chỉ lớp đang chạy). */
      canPlanWeek: false,
      canAddStudents: duocThemHv(p, classId),
      canAssign: phanCongGvDuoc(p, { classId }),
      canAssignSubject: phanCongGvDuoc(p, { classId }) || can(p, PERMISSIONS.CLASS_ASSIGN_SUBJECT, { classId }),
      canEditProgress: duocSuaThongTinLop(p, classId),
      /** RA-2511 Q3 (N52): ô Chương trình / Lịch MT mặc định ở Thông tin lớp — CX không đổi (`duocDoiChuongTrinhLop`). */
      canDoiChuongTrinh: duocDoiChuongTrinhLop(p, classId),
      coTheChuyenTiep: can(p, PERMISSIONS.CLASS_EDIT, { classId }),
      coTheSuaHocVien: can(p, PERMISSIONS.STUDENT_EDIT, { classId }),
      canEditSchedule: duocSuaLichLop(p, classId),
      editableSkills: editableSkills(p, classId, classSkills),
      isCoreTeacher: isCoreTeacherOf(p, classId),
      canReportCase: can(p, PERMISSIONS.SOS_REPORT, { classId }),
      canRecordViolation: can(p, PERMISSIONS.VIOLATION_RECORD, { classId }),
      /** Rà 11/11 BD-1: ⋯ dòng HV "Xác nhận xử lý" theo đúng quyền máy chủ đòi (`discipline.manage` — GVCN / QL), không theo quyền ghi vi phạm. */
      canManageDiscipline: can(p, PERMISSIONS.DISCIPLINE_MANAGE, { classId }),
      canEnterScores: editableSkills(p, classId, classSkills).length > 0,
      coTheSuaThongTin: can(p, PERMISSIONS.STUDENT_EDIT_INFO, { classId }),
      coTheSuaThem: can(p, PERMISSIONS.STUDENT_EDIT_MORE, { classId }),
      /** F14: ⋯ dòng HV = ⋯ hồ sơ HV — Quay lại học / Xoá (`cycle.edit`), Kết quả thi thật của Admin chi nhánh (N143), Đề xuất sửa (GV có phân công, như `laGvLopDangHoc`). */
      coTheSuaLoTrinh: can(p, PERMISSIONS.CYCLE_EDIT, { classId }), coTheNhapThiThat: laAdminCua(p, { classId }), laGvLop: hasAssignment(p, { classId }, 'any'),
      coTheSuaCaLop: duocSuaCaLop(p, { classId }),
    } : {
      canPlanWeek: can(p, PERMISSIONS.PLAN_WEEK, { classId }),
      /** Chọn nhiều ở bảng lớp (Lưu trữ / Kết thúc…) — máy chủ đòi `cycle.edit` đúng chi nhánh lớp. */
      canSuaLoTrinh: can(p, PERMISSIONS.CYCLE_EDIT, { classId }),
      /* OV-13p: "+ Học viên" = `duocThemHv`; `coTheSuaHocVien` = `student.edit` (thao tác dòng GVCN / QL: đề xuất chuyển lớp, lộ trình). */
      canAddStudents: duocThemHv(p, classId),
      coTheSuaHocVien: can(p, PERMISSIONS.STUDENT_EDIT, { classId }),
      canAssign: phanCongGvDuoc(p, { classId }),
      /** N461: ô Xếp lịch (gán BPXL) theo `class.assign` — Admin đổi được GV nhưng không gán BPXL. */
      canGanXepLich: can(p, PERMISSIONS.CLASS_ASSIGN, { classId }),
      /** PR-QU (A): GVCN đổi được GV bộ môn lớp mình — nút Phân công hiện khi `canAssign || canAssignSubject`. */
      canAssignSubject: phanCongGvDuoc(p, { classId }) || can(p, PERMISSIONS.CLASS_ASSIGN_SUBJECT, { classId }),
      /** Nút Sửa phần Lớp ở Thông tin lớp (số lớp, chương trình) — `class.edit` hoặc Admin chi nhánh (N496 ⑪). */
      canEditProgress: duocSuaThongTinLop(p, classId),
      /** RA-2511 Q3 (N52): ô Chương trình / Lịch MT mặc định ở Thông tin lớp — CX không đổi (`duocDoiChuongTrinhLop`). */
      canDoiChuongTrinh: duocDoiChuongTrinhLop(p, classId),
      /** SUA-LICH-LOP (chủ SP 06/11): sửa tuần khai giảng + Progress + Final — thêm GVCN lớp và Admin chi nhánh (`duocSuaLichLop`, hẹp hơn `class.edit`). */
      canEditSchedule: duocSuaLichLop(p, classId),
      editableSkills: editableSkills(p, classId, classSkills),
      isCoreTeacher: isCoreTeacherOf(p, classId),
      /** Nút đầu trang và menu ⋯ dòng học viên chỉ hiện khi làm được (Q9) — máy chủ vẫn chặn lại. */
      canReportCase: can(p, PERMISSIONS.SOS_REPORT, { classId }),
      canRecordViolation: can(p, PERMISSIONS.VIOLATION_RECORD, { classId }),
      /** Rà 11/11 BD-1: ⋯ dòng HV "Xác nhận xử lý" theo đúng quyền máy chủ đòi (`discipline.manage` — GVCN / QL), không theo quyền ghi vi phạm. */
      canManageDiscipline: can(p, PERMISSIONS.DISCIPLINE_MANAGE, { classId }),
      canEnterScores: editableSkills(p, classId, classSkills).length > 0,
      /** `class.edit` (Q2; Admin không có, khác `canEditProgress`) — tên riêng để nút Chuyển tiếp lớp/badge/việc đỏ dùng chung một cờ. */
      coTheChuyenTiep: can(p, PERMISSIONS.CLASS_EDIT, { classId }),
      /** N143: Chuyển lớp (một em, chọn nhiều em ở lớp FT) — `class.edit` hoặc Admin chi nhánh; KHÔNG kéo Cuối khoá / Lộ trình (vẫn `coTheChuyenTiep`). */
      coTheChuyenLop: duocChuyenLop(p, classId),
      /** N143 (chủ SP 06/12): Tạm dừng / Kết thúc học (⋯ dòng, Chọn nhiều) — Head (`cycle.edit`) hoặc Admin chi nhánh; cùng luật `hangLoat.ts` `coQuyenViec`. */
      coTheTamDung: can(p, PERMISSIONS.CYCLE_EDIT, { classId }) || laAdminCua(p, { classId }),
      /** OV-10b: ⋯ dòng của Admin / TVV / CX — Sửa thông tin (`student.edit_info`), Tạm dừng / Kết quả thi thật (`student.edit_more`). */
      coTheSuaThongTin: can(p, PERMISSIONS.STUDENT_EDIT_INFO, { classId }),
      coTheSuaThem: can(p, PERMISSIONS.STUDENT_EDIT_MORE, { classId }),
      /** F14: ⋯ dòng HV = ⋯ hồ sơ HV — Quay lại học / Xoá (`cycle.edit`), Kết quả thi thật của Admin chi nhánh (N143), Đề xuất sửa (GV có phân công, như `laGvLopDangHoc`). */
      coTheSuaLoTrinh: can(p, PERMISSIONS.CYCLE_EDIT, { classId }), coTheNhapThiThat: laAdminCua(p, { classId }), laGvLop: hasAssignment(p, { classId }, 'any'),
      /** OV-13i: nút / mục ⋯ "Sửa thông tin học viên" (cả lớp) — cùng hàm máy chủ kiểm ở `/classes/:id/sua-ca-lop`. */
      coTheSuaCaLop: duocSuaCaLop(p, { classId }),
    }),
      /** ⋮ Xoá lớp — Quản lý của lớp hoặc Quản trị (OV-12a: Quản lý xoá được lớp trống); máy chủ kiểm lại ở từng đường. */
      coTheXoaKetThuc: can(p, PERMISSIONS.CLASS_EDIT, { classId }),
      /** PR-LUI-b (06/10): Quản lý của lớp — N499 ①: cả Admin chi nhánh — cũng Kết thúc lớp / Mở lại lớp được (Xoá lớp vẫn chỉ Quản trị). `coTheMoLaiLop` nằm ngoài nhánh `finished`: lớp đã đóng thì mọi cờ khác false. */
      coTheKetThucLop: !finished && duocKetThucLop(p, classId),
      coTheMoLaiLop: finished && duocKetThucLop(p, classId),
      /** PR-02 (HL-10 / Q4): lớp đã kết thúc chỉ người có quyền sửa sau hoàn tất (Quản lý) còn nút Nhập điểm — cùng hàm với máy chủ `kiemLopKetThuc`. */
      coTheSuaDiemKetThuc: finished && quyenSuaSauHoanTat(p, classId),
      /** PR-DL: ⋮ "Điểm MT cả lớp" + khối cuối trang — cùng luật `requireXemLuotCham` của `/classes/:id/diem-theo-luot`. */
      coTheXemDiem: coTheXemLuotCham(p, { classId }),
      /** 40a-1: dòng "Thiếu điểm" đầu hồ sơ Lớp — cùng luật `/cham/thieu-diem?classId=`. */
      coThieuDiem: ((l) => l.ql.includes(classId) || l.chuNhiem.includes(classId))(lopXemThieuDiem(p)),
    },
  };
}

export type { AssessedSkill };

// ==================================================================== phân công giáo viên

/**
 * PHÂN CÔNG GIÁO VIÊN VÀO LỚP.
 *
 * Ai đổi được: Quản lý và Admin chi nhánh (owner chốt — Admin chi nhánh tạo được lớp nên
 * cũng phải xếp được người dạy), trong đúng chi nhánh của lớp. Giáo viên thì không.
 *
 * BỎ PHÂN CÔNG KHÔNG PHẢI LÀ XOÁ. Điểm đã nhập ghi tên người nhập, và báo cáo cũ đọc lại
 * phải thấy đúng ai dạy lúc đó. Nên bỏ phân công chỉ đóng dòng lại bằng `effective_to` và
 * `status`, dòng cũ ở nguyên chỗ.
 *
 * Hai loại phân công tách hẳn nhau:
 *   - GVCN   (`is_core = 1`, `skill` để trống): chăm cả lớp, đóng được Case của lớp.
 *   - GVBM   (`skill` có giá trị): CHỈ nhập được điểm đúng kỹ năng đó.
 * Một người có thể có cả hai dòng ở cùng một lớp — chủ nhiệm và dạy Listening chẳng hạn.
 */
export type TeacherSlot = { userId: number; skill: string | null; isCore: boolean };

/** Người xếp được vào lớp ở chi nhánh này: grant `teacher|manager` phủ chi nhánh (khớp `/ref/teachers`, Q9). `classId` (tuỳ chọn)
 *  chỉ để đếm `here` — lớp chưa tạo thì null. */
export function teacherCandidatesBranch(branchId: number, classId: number | null = null) {
  return db()
    .prepare(
      `SELECT DISTINCT u.id, u.full_name, u.code, u.title,
              (SELECT COUNT(DISTINCT ta.class_id) FROM teacher_assignments ta
                WHERE ta.user_id = u.id AND ta.status = 'active') AS load_classes,
              (SELECT COUNT(*) FROM teacher_assignments ta
                WHERE ta.user_id = u.id AND ta.class_id = ? AND ta.status = 'active') AS here,
              (SELECT GROUP_CONCAT(us.skill) FROM user_skills us WHERE us.user_id = u.id) AS skills
         FROM users u
         JOIN user_roles ur ON ur.user_id = u.id AND ur.status = 'active'
         JOIN roles r ON r.id = ur.role_id
        WHERE u.status = 'active'
          AND r.key IN ('teacher', 'manager')
          AND (ur.branch_id IS NULL OR ur.branch_id = ?)
        ORDER BY u.full_name`,
    )
    .all(classId, branchId) as any[];
}

/**
 * GIÁO VIÊN CÓ THỂ PHÂN CÔNG (`GET /ref/teachers`) — cho form Tạo lớp (lớp chưa tồn tại) và GVCN phân công bộ môn.
 * Quản lý: theo phạm vi `class.assign` (lọc `branchId` nếu gửi). PR-QU (A): người không có `class.assign` chỉ hỏi được cho CHÍNH lớp mình
 * chủ nhiệm (`classId`) — trả GV của chi nhánh lớp đó; không có lớp / không phải GVCN → 403. N461: Admin hỏi được trong chi nhánh mình. Kèm số lớp mỗi người đang dạy.
 */
export function giaoVienPhanCong(p: Principal, q: { branchId?: number; classId?: number }) {
  let cn: number[] | null;
  const quanLy = can(p, PERMISSIONS.CLASS_ASSIGN, { anyScope: true });
  const admin = p.grants.filter((g) => g.roleKey === 'office_admin').map((g) => g.branchId);
  const lop = !quanLy && q.classId ? db().prepare('SELECT branch_id FROM classes WHERE id = ?').get(q.classId) as any : null;
  if (lop && can(p, PERMISSIONS.CLASS_ASSIGN_SUBJECT, { classId: q.classId! })) {
    cn = [lop.branch_id];
  } else if (!quanLy && !admin.length) {
    throw forbidden('Chỉ Head, Admin hoặc GVCN của lớp mới xem được danh sách giáo viên để phân công.');
  } else {
    /* PR-Dọn (quét #9): chi nhánh hỏi phải nằm trong phạm vi phân công của người xem; không gửi → mọi chi nhánh trong phạm vi. */
    const scope = scopeFor(p, PERMISSIONS.CLASS_ASSIGN);
    const trong = [...new Set([...scope.branchIds, ...admin.filter((b): b is number => b !== null)])];
    cn = scope.all || admin.includes(null) ? (q.branchId ? [q.branchId] : null) : trong.filter((b) => !q.branchId || b === q.branchId);
    if (cn && !cn.length) return [];
  }
  return (db()
    .prepare(
      `SELECT u.id, u.code, u.full_name AS name, u.title,
              (SELECT COUNT(DISTINCT ta.class_id) FROM teacher_assignments ta
                WHERE ta.user_id = u.id AND ta.status = 'active') AS classCount,
              (SELECT GROUP_CONCAT(us.skill) FROM user_skills us WHERE us.user_id = u.id) AS skills
         FROM users u
        WHERE u.status = 'active'
          AND EXISTS (SELECT 1 FROM user_roles ur JOIN roles r ON r.id = ur.role_id
                       WHERE ur.user_id = u.id AND ur.status = 'active' AND r.key IN ('teacher', 'manager')
                         AND (ur.branch_id IS NULL${cn ? ` OR ur.branch_id IN (${cn.map(() => '?').join(',')})` : ' OR 1=1'}))
        ORDER BY u.full_name`,
    )
    .all(...(cn ?? [])) as any[])
    /* MH6: kỹ năng tự khai (5 ô) — gợi ý phân công, không phải quyền. */
    .map((u: any) => ({ ...u, skills: String(u.skills ?? '').split(',').filter(Boolean) }));
}

export function classTeachers(p: Principal, classId: number) {
  const conn = db();
  const cls = conn
    .prepare(`SELECT c.*, b.code AS branch_code FROM classes c JOIN branches b ON b.id = c.branch_id WHERE c.id = ?`)
    .get(classId) as any;
  if (!cls) throw notFound('Không tìm thấy lớp');
  require_(p, PERMISSIONS.ATTEMPT_VIEW, { classId }, 'Lớp này nằm ngoài phạm vi bạn được xem.');

  const prog = programmeOfClass(classId);
  const canAssign = phanCongGvDuoc(p, { classId });
  /** PR-QU (A): GVCN lớp này — sửa được ô GV bộ môn, ô GVCN chỉ đọc. */
  const canAssignSubject = canAssign || can(p, PERMISSIONS.CLASS_ASSIGN_SUBJECT, { classId });

  const active = conn
    .prepare(
      `SELECT ta.id, ta.user_id, ta.skill, ta.is_core, ta.effective_from, u.full_name
         FROM teacher_assignments ta JOIN users u ON u.id = ta.user_id
        WHERE ta.class_id = ? AND ta.status = 'active'
        ORDER BY ta.is_core DESC, ta.skill, u.full_name`,
    )
    .all(classId) as any[];

  /* Lịch sử: ai đã từng dạy lớp này và trong khoảng nào. Đọc báo cáo cũ phải tra được. */
  const past = conn
    .prepare(
      `SELECT ta.skill, ta.is_core, ta.effective_from, ta.effective_to, u.full_name
         FROM teacher_assignments ta JOIN users u ON u.id = ta.user_id
        WHERE ta.class_id = ? AND ta.status != 'active'
        ORDER BY COALESCE(ta.effective_to, ta.effective_from) DESC, ta.id DESC LIMIT 20`,
    )
    .all(classId) as any[];

  return {
    classId, classCode: cls.code, branchCode: cls.branch_code,
    /** Web dựng ô phân công bằng `oPhanCong(programmeCode, skills)` — cùng hàm máy chủ kiểm (Pre FOU: một ô GVCN). */
    programmeCode: prog?.code ?? null,
    /** Kỹ năng của lớp lấy theo CHƯƠNG TRÌNH, không mặc định là bộ IELTS. */
    skills: prog?.skills ?? [...ENTRY_SKILLS],
    core: active.filter((a) => a.is_core === 1)
      .map((a) => ({ userId: a.user_id, name: a.full_name, from: a.effective_from })),
    bySkill: active.filter((a) => a.skill)
      .map((a) => ({ skill: a.skill, userId: a.user_id, name: a.full_name, from: a.effective_from })),
    candidates: teacherCandidatesBranch(cls.branch_id, classId)
      .map((u) => ({ id: u.id, name: u.full_name, code: u.code, title: u.title,
                     classCount: u.load_classes, inThisClass: u.here > 0,
                     /* MH6: kỹ năng tự khai — gợi ý phân công (xếp trước, dòng phụ), không tự điền. */
                     skills: String(u.skills ?? '').split(',').filter(Boolean) })),
    past: past.map((a) => ({
      name: a.full_name, skill: a.skill, isCore: a.is_core === 1,
      from: a.effective_from, to: a.effective_to,
    })),
    viewer: { canAssign, canAssignSubject },
    /** SUA-NO-RA (CV-LOI-a): phiên bản = các dòng phân công đang chạy (+ lịch đổi chờ) — gửi kèm khi lưu; người khác vừa đổi thì máy chủ trả 409. */
    phienBan: phienBanPhanCong(active, conn.prepare(`SELECT id FROM doi_phan_cong WHERE class_id = ? AND trang_thai = 'cho'`).all(classId) as any[]),
  };
}

/** Phiên bản phân công của lớp: id các dòng `active` (mọi lần đổi kết thúc / thêm dòng → id khác) + id dòng lịch đổi `cho` (PC-GV-A;
 *  không có lịch đổi thì chuỗi y như cũ). */
export const phienBanPhanCong = (ds: { id: number }[], cho: { id: number }[] = []) => ds.map((a) => a.id).sort((a, b) => a - b).join(',')
  + (cho.length ? '|' + cho.map((a) => a.id).sort((a, b) => a - b).join(',') : '');

/**
 * Đọc danh sách ô phân công gửi lên (dữ liệu từ ngoài) thành `SlotPhanCong` sạch. GVCN không mang kỹ năng; GV bộ môn phải có kỹ năng.
 */
export function docSlots(raw: unknown): SlotPhanCong[] {
  if (raw === undefined || raw === null) return [];
  if (!Array.isArray(raw)) throw badRequest('Danh sách phân công không hợp lệ.');
  return raw.map((s: any) => {
    const userId = Number(s?.userId);
    if (!Number.isInteger(userId) || userId <= 0) throw badRequest('Thiếu người được phân công.');
    const isCore = !!s.isCore;
    const skill = isCore ? null : (s.skill ? String(s.skill) : null);
    if (!isCore && !skill) throw badRequest('Phân công giáo viên bộ môn phải chọn kỹ năng.');
    return { userId, skill, isCore };
  });
}

/**
 * BA LUẬT PHÂN CÔNG (L3, mục 7.7) kiểm TRƯỚC khi ghi — cùng hàm `kiemPhanCong` web dùng để vẽ lỗi tại ô:
 *   1. Mỗi môn một người — hai người cùng Listening thì cả hai tưởng người kia nhập điểm, và không ai nhập.
 *   2. Một người dạy nhiều môn trong lớp thì được.
 *   3. Đúng một GVCN, và GVCN phải dạy ít nhất một môn (owner 13/09/2026); Pre FOU: GVCN dạy luôn.
 * Rồi: mỗi người phải có vai trò giảng dạy ở chi nhánh của lớp — không mượn người chi nhánh khác.
 * `classId` null = lớp chưa tạo (Tạo lớp). Lỗi nói bằng nhãn ô (GVCN, L, W1…), không lộ mã kỹ năng.
 */
export function kiemTruocPhanCong(
  classId: number | null, branchId: number, chuongTrinh: string | null, kyNang: string[], slots: SlotPhanCong[],
  /** PC-GV-A: ứng viên đã đọc (→ null) + người giữ ô không còn là ứng viên (`nghi` | `ngoai-cn`). Không truyền = đọc ứng viên như cũ. */
  duocXep?: Map<number, 'nghi' | 'ngoai-cn' | null>,
  /** Đợt 77e: chỉ kiểm các ô này (người nghỉ: ô vừa chọn người). Không truyền = mọi ô. */
  chiO?: ReadonlySet<string>,
): void {
  const nhanCua = (khoa: string) => oPhanCong(chuongTrinh, kyNang).find((o) => o.khoa === khoa)?.nhan ?? tenMonNgan(chuongTrinh, khoa);
  const loi = kiemPhanCong(chuongTrinh, kyNang, slots).find((l) => !chiO || chiO.has(l.khoa));
  if (loi) throw badRequest(`${nhanCua(loi.khoa)}: ${loi.lyDo}`, { khoa: loi.khoa });
  const xep = duocXep ?? new Map(teacherCandidatesBranch(branchId, classId).map((u) => [u.id as number, null]));
  const sai = slots.find((s) => xep.get(s.userId) !== null && (!chiO || chiO.has(s.isCore ? 'gvcn' : s.skill!)));
  if (!sai) return;
  const khoa = sai.isCore || sai.skill === 'tong_hop' ? 'gvcn' : sai.skill!;
  if (xep.get(sai.userId) === 'nghi') {
    const ten = (db().prepare('SELECT full_name FROM users WHERE id = ?').get(sai.userId) as any)?.full_name ?? '';
    throw loiCo(400, '{o}: {ten} đã nghỉ — chọn người thay hoặc Chưa có', { o: nhanCua(khoa), ten }, { khoa });
  }
  throw badRequest('Người này không có vai trò giảng dạy ở chi nhánh của lớp.', { khoa });
}

/**
 * GHI phân công của lớp — gọi TRONG `tx` (Tạo lớp và Phân công GV dùng chung). Nhận nguyên bức tranh đang hiển thị, không từng
 * thao tác thêm/bớt. Dòng không đổi GIỮ NGUYÊN `effective_from` (đóng rồi mở lại là bịa ra một lần đổi người); dòng bỏ thì kết
 * thúc (`ended` + `effective_to`), không xoá — báo cáo cũ phải tra được ai dạy lúc đó.
 */
export function ghiPhanCong(p: Principal, classId: number, slots: SlotPhanCong[], ngay: string,
  /** PR-QU: thêm vào nhật ký (`via`, `truoc`, `sau`). */
  meta?: Record<string, unknown>,
  /** PC-GV-A: mã lớp đã đọc (lưu nhiều lớp) — khỏi đọc lại cho nhật ký. */
  maLop?: string,
  /** Lưu nhiều lớp: dòng đang chạy của lớp + môn gộp còn cần, đã đọc cho cả lô — khỏi đọc lại từng lớp. */
  san?: { active: readonly any[]; gopCan: ReadonlySet<string>; caseThieu?: Parameters<typeof ganChuCaseThieu>[0]['caseThieu'] },
  /** Đợt 24d: nơi cộng số Case mỗi người vừa đứng tên (tin nhận lớp). */
  nhan?: NhanViec): { added: number; ended: number } {
  const conn = db();
  const keyOf = (userId: number, skill: string | null, isCore: boolean | number) => `${userId}|${skill ?? ''}|${isCore ? 1 : 0}`;
  const wanted = new Map(slots.map((s) => [keyOf(s.userId, s.skill, s.isCore), s] as const));
  const active = san?.active ?? conn
    .prepare(`SELECT * FROM teacher_assignments WHERE class_id = ? AND status = 'active'`)
    .all(classId) as any[];

  let added = 0; let ended = 0; let doiGvcn = false;
  const gopCan = san?.gopCan ?? monGopConCan(classId);
  for (const a of active) {
    const k = keyOf(a.user_id, a.skill, a.is_core);
    if (wanted.has(k)) { wanted.delete(k); continue; }
    /* P13 KET-PET: dòng môn gộp cũ (L+S, R+W) còn ô chưa chấm / Case mở → GIỮ (người phụ trách ô cũ); hết việc thì kết thúc như mọi dòng. */
    if (a.skill && !a.is_core && gopCan.has(a.skill)) continue;
    conn.prepare(`UPDATE teacher_assignments SET status = 'ended', effective_to = ? WHERE id = ?`).run(ngay, a.id);
    ended += 1;
    if (a.is_core) doiGvcn = true;
  }
  if ([...wanted.values()].some((s) => s.isCore)) doiGvcn = true;
  for (const s of wanted.values()) {
    /* Đợt 83c: Hoàn tác trong ngày → mở lại đúng dòng vừa kết thúc, không thành một lần đổi người. */
    if (meta?.hoanTac && conn.prepare(`UPDATE teacher_assignments SET status = 'active', effective_to = NULL WHERE id = (SELECT MAX(id) FROM teacher_assignments WHERE class_id = ? AND user_id = ? AND skill IS ? AND is_core = ? AND status = 'ended' AND effective_to = ?)`)
      .run(classId, s.userId, s.skill, s.isCore ? 1 : 0, ngay).changes) { added += 1; continue; }
    conn
      .prepare(
        `INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at)
         VALUES (?,?,?,?,?, 'active', ?)`,
      )
      .run(s.userId, classId, s.skill, s.isCore ? 1 : 0, ngay, nowIso());
    added += 1;
  }

  /* GV-1 (N58, 7): đổi GVCN → người theo dõi nguồn `gvcn` của việc còn mở của em lớp này theo GVCN HIỆN TẠI (sau khi ghi dòng mới). */
  if (doiGvcn) theoGvcnCuaLop(classId);
  /* CV-LOI (A13): phân công vừa có người cho môn / GVCN → Case mở chưa có người phụ trách của lớp tự có chủ, cùng giao dịch, có lịch sử. */
  if (added) ganChuCaseThieu({ classId, actorId: p.userId, luc: nowIso(), nhan, ...(san?.caseThieu ? { caseThieu: san.caseThieu } : {}) });
  if (added || ended) xetLaiHen(p.userId, { lop: [classId] });   // N543: việc của hẹn chưa tới tuần theo người mới
  if (added || ended) ghiSoTheoLop(classId);   // SỔ NGHĨA VỤ: người chịu trách nhiệm bài của lớp đổi theo phân công
  if (added || ended) {
    const code = maLop ?? (conn.prepare('SELECT code FROM classes WHERE id = ?').get(classId) as any)?.code ?? null;
    writeAudit({
      actorUserId: p.userId, action: 'class.assign', entityType: 'class', entityId: classId,
      entityLabel: code, after: { added, ended, ...meta },
    });
  }
  return { added, ended };
}

/**
 * Môn CŨ (không còn trong bộ môn chương trình — P13 L+S / R+W, MON-CT-1311 Quản trị đổi môn) lớp CÒN cần người phụ trách: lượt chưa huỷ còn ô môn đó
 * chưa có điểm / dấu "-", hoặc Case đang mở theo môn đó của lượt thuộc lớp. Phân công giữ dòng của các môn này (không ai mất việc nhập điểm / xử lý Case cũ).
 * Chỉ lớp chấm đúng / tổng (FT dùng bộ khác ở lịch và phân công).
 */
export function monGopConCan(classId: number): Set<string> {
  return monGopConCanMany([classId]).get(classId)!;
}
/** Như `monGopConCan` cho nhiều lớp — MỘT câu (lưu phân công nhiều lớp). */
export function monGopConCanMany(classIds: readonly number[]): Map<number, Set<string>> {
  const lop = classIds.map(() => '?').join(',');
  const kq = new Map<number, Set<string>>(classIds.map((id) => [id, new Set<string>()]));
  const ngoaiBo = (cot: string) => `NOT EXISTS (SELECT 1 FROM programme_skills ps WHERE ps.programme_code = cl.programme_code AND ps.skill = ${cot})`;
  for (const r of db().prepare(
    `SELECT DISTINCT a.class_id AS c, k.skill AS m FROM attempt_skills k JOIN assessment_attempts a ON a.id = k.attempt_id
       JOIN classes cl ON cl.id = a.class_id JOIN programmes p ON p.code = cl.programme_code AND p.scoring_mode = 'ratio'
      WHERE a.class_id IN (${lop}) AND a.status != 'cancelled' AND a.kind != 'mt0' AND ${ngoaiBo('k.skill')}   -- MT0 luôn 4 kỹ năng IELTS, không phải môn lớp
        AND NOT EXISTS (SELECT 1 FROM assessment_scores s WHERE s.attempt_id = a.id AND s.skill = k.skill AND (s.raw_score IS NOT NULL OR s.no_show_period_id IS NOT NULL))
     UNION SELECT DISTINCT a.class_id, COALESCE(sc.topic, sc.category) FROM sos_cases sc JOIN assessment_attempts a ON a.id = sc.attempt_id
       JOIN classes cl ON cl.id = a.class_id JOIN programmes p ON p.code = cl.programme_code AND p.scoring_mode = 'ratio'
      WHERE a.class_id IN (${lop}) AND sc.status != 'done' AND ${ngoaiBo('COALESCE(sc.topic, sc.category)')}`,
  ).all(...classIds, ...classIds) as any[]) kq.get(r.c)?.add(r.m as string);
  return kq;
}

/**
 * Phân công GV của lớp đã có (`PUT /classes/:id/teachers`, đường cũ): PC-GV-A — đi qua lõi chung `luuPhanCong` (một lớp, hiệu lực hôm nay):
 * cùng ba luật, cùng quyền (QL mọi ô; GVCN chỉ ô bộ môn — chạm GVCN 403; GVCN đổi thì QL nhận thông báo), cùng 409 phiên bản. Trả bức tranh mới.
 */
export function setClassTeachers(p: Principal, classId: number, input: { slots?: unknown; phienBan?: unknown }) {
  if (!db().prepare('SELECT 1 FROM classes WHERE id = ?').get(classId)) throw notFound('Không tìm thấy lớp');
  /* P1-05 (AUDIT-2111 B1-03): thân thiếu / sai `slots` từng là "lớp không ai dạy" (kết thúc hết phân công) → 400 ở lõi `luuPhanCong` (sau quyền). Phiên bản bắt
     buộc ở đường này (web gửi từ SUA-NO-RA) — không gửi thì không biết người khác vừa đổi. Trả `lo` để toast có Hoàn tác (`POST /phan-cong/hoan-tac`). */
  const kq = luuPhanCong(p, { lop: [{ classId, slots: input.slots as TeacherSlot[], phienBan: input.phienBan == null ? undefined : String(input.phienBan) }], phienBanBatBuoc: true });
  return { ...classTeachers(p, classId), lo: kq.lo };
}
