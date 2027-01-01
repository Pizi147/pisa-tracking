import { ngayNgan } from '../../../shared/domain/display.ts';   // N268 ⑤
import { khoaDauVao } from '../../../shared/domain/lienHe.ts';
import { DS_JSON, db, docTruocGhi, tx } from '../db.ts';
import { thoiHenQuayLai } from '../worklist/viecHen.ts';
import { viecKhiTraHen } from './trangThaiHv.ts';
import { baoLopCuLtm, dongLoTrinh, gonLoTrinh, dongXemMtThem, dungTuyenLe, ghiKetThucHoc, tuyenLeHv, type HenVuaBo } from '../worklist/tuyenLe.ts';
import { ghiSoHocVien } from '../phanTich/soNghiaVu.ts';
import { chotTruocDoiNguoi } from '../phanTich/viecDaXong.ts';
import { O_TRONG, BO_MT_THEM_SQL, laVaiQuanLy, tuanHopLe, chuTargetKck, NO_HANDOVER_NOTE, PERMISSIONS, STUDENT_STATUSES, luatDoiLop, NGAY_SINH_TOI_THIEU, docEmail, docNgayNhap, type LoaiLop, type ProgrammeCode, CHI_SUA_THONG_TIN, LIEN_HE_TOI_DA, NHAN_LIEN_HE, docSoDienThoai, CAU_KET_THUC_CHUYEN_LOP, CAU_LO_TRINH_MOI_LUU_TRU, TRUONG_LIEN_HE, coONhapLienHe, soTenViet, tenRoute } from '../../../shared/domain/index.ts';
import { demoToday } from '../demoConfig.ts';
import { badRequest, canXacNhan, chuTuDo, conflict, forbidden, isIsoDate, kiemKieuO, normalizeName, notFound, nowIso, loi } from '../util.ts';
import { ganChuCaseThieu } from '../cases/owner.ts';
import { can, classScopeSql, laAdminCua, nhomXuLy, quyenHoanTac, quyenTamXuLy, quyenTrangThai, require_, scopeFor, vaiVoiEm, xemGhiChuHv, type Principal } from '../permissions.ts';
import { addJourney, ghiNhatKy, notify, writeAudit } from '../platform/audit.ts';
import { HOAN_TAC_PHUT } from '../platform/ghiDao.ts';
import { CASE_THAT, NOT_UNCONFIRMED_PRESET } from '../cases/sosState.ts';
import { closeCasesBySystem, moLaiCaseHeThongDong, type ChupCaseDong } from '../cases/systemClose.ts';
import { datLaiHanCase } from '../cases/sosAuto.ts';
import { ghiHanDoi } from '../cases/hanChuyenLop.ts';
import { chotHanXuLy, docHanChot, nhacNhoTheoLoTrinh, traHanChot } from '../yThuc/trangThai.ts';
import { entryBandsOf, kckCuaLuot, scoresOf, skipsOf } from '../fasttrack/attempts.ts';
import { evaluateAttempt, roundToHalf, writingBand } from '../fasttrack/scoring.ts';
import { periodById } from '../platform/week.ts';
import { currentCycle, docDuKienThi, docTarget, examPlanOf } from '../fasttrack/cycles.ts';
import { isRatioCycle } from '../normal/regular.ts';
import {
  apDungMotDong, danhSachLopDich, doiTg, lopDichHopLe, lopHienTaiCua, moLoTrinhMoi, thongBaoChuyenVao, type LoTrinhMoiSauThi,
  chuKqGan,
} from '../classes/luatLoTrinh.ts';
import { tinhLaiBaoPh } from '../classes/lienPhongBan.ts';
import { moLaiLop } from '../classes/xoaKetThucLop.ts';
import { rutBaoPhRoiLop } from '../yThuc/phoiHop.ts';
import { goTinVeBaoPh, veLeadBaoPh, viecBaoPhTheoLuat } from '../yThuc/baoPhTvv.ts';
import { ghiBanChup } from '../loTrinh/banChup.ts';
import { moLaiMtLoTrinh } from '../fasttrack/mt0.ts';
import { boQuyetDinhNghi, docQuyetDinhNghi, duocHuyLenh, traQuyetDinhNghi } from '../classes/lenhChuyen.ts';
import { boHenKetThuc, docHenCho, traHenKetThuc, type HenBo, type HuyLenhCho } from '../loTrinh/henKetThuc.ts';
import { cauEmailTrung, emailDangDung } from './emailHocVien.ts';
import { boOKhongDoi } from '../platform/oVuaDoi.ts';
import { xetDongTinGom } from '../platform/tinNghi.ts';

import { veLanTamDung, HANH_DONG_TRANG_THAI, LUOT_HIEN_TAI_SQL, LUOT_LO_TRINH_CUOI_SQL, VIEC_CUOI_SQL, docViecCuoi, type ViecCuoi } from './tamDung.ts';
import { sauDoiChiNhanhEm, theoTvvHienTai } from '../worklist/giaoViec.ts';
import { trongTraHen, xetLaiHen, type ViecHen } from '../worklist/viecHen.ts';



/**
 * OV6-DOC-CHON (ô tìm thanh trên): `gioiHan` = LIMIT trong SQL (không áp khi `needAttention` — lọc sau khi dựng dòng); `gon` = chỉ trường ô tìm
 * cần (tên, email, lớp, Lưu trữ, Case mở) — bỏ lộ trình / kết quả gần nhất / MT sắp tới (`latestResult` đọc mọi lượt của em).
 */
export function listStudents(p: Principal, f: { q?: string; branchId?: number; classId?: number; needAttention?: boolean; gioiHan?: number; gon?: boolean } = {}) {
  const scope = scopeFor(p, PERMISSIONS.STUDENT_VIEW);
  if (scope.none) return { rows: [], scopeEmpty: true };
  const conn = db();
  const cs = classScopeSql(scope, 'c');
  const where = [
    `EXISTS (SELECT 1 FROM enrollments e JOIN classes c ON c.id = e.class_id
              WHERE e.student_id = s.id AND ${cs.sql})`,
  ];
  const params: unknown[] = [...cs.params];
  if (f.q) {
    /* OV-13f: mã HV không hiện nhưng gõ mã vẫn ra em; email cũng tìm được. */
    where.push('(s.normalized_name LIKE ? OR s.full_name LIKE ? OR s.student_code LIKE ? OR lower(s.email) LIKE ?)');
    params.push(`%${normalizeName(f.q)}%`, `%${f.q}%`, `%${f.q.toUpperCase()}%`, `%${f.q.trim().toLowerCase()}%`);
  }
  if (f.branchId) {
    where.push(`EXISTS (SELECT 1 FROM enrollments e2 JOIN classes c2 ON c2.id = e2.class_id
                 WHERE e2.student_id = s.id AND c2.branch_id = ? AND e2.status='active')`);
    params.push(f.branchId);
  }
  if (f.classId) {
    where.push(`EXISTS (SELECT 1 FROM enrollments e3 WHERE e3.student_id = s.id AND e3.class_id = ? AND e3.status='active')`);
    params.push(f.classId);
  }

  /* NGHI-HOC-LUU-TRU: em Lưu trữ (nghỉ học, tạm dừng) vẫn tìm ra để mở hồ sơ, xếp CUỐI + cờ `archived` (web ghi "Lưu trữ"). */
  const gioiHan = f.gioiHan && !f.needAttention ? f.gioiHan : null;
  const rows = conn.prepare(`SELECT s.* FROM students s WHERE ${where.join(' AND ')} ORDER BY s.archived_at IS NOT NULL, s.full_name${gioiHan ? ' LIMIT ?' : ''}`)
    .all(...params, ...(gioiHan ? [gioiHan] : [])) as any[];
  /* TD-QUET: lớp đang học + Case mở của MỌI em một câu mỗi loại (trước: hai câu mỗi em). Dòng đầu mỗi em theo cùng thứ tự `id DESC` = `LIMIT 1` cũ. */
  const dauMoiEm = (sql: string) => {
    const m = new Map<number, any>();
    if (rows.length) for (const { sid, ...r } of conn.prepare(sql).all(JSON.stringify(rows.map((s) => s.id))) as any[]) if (!m.has(sid)) m.set(sid, r);
    return m;
  };
  const curCua = dauMoiEm(`SELECT e.student_id AS sid, c.id, c.code, c.branch_id, b.name AS branch_name FROM enrollments e
           JOIN classes c ON c.id = e.class_id JOIN branches b ON b.id = c.branch_id
          WHERE e.student_id IN (SELECT value FROM json_each(?)) AND e.status = 'active' ORDER BY e.id DESC`);
  const caseCua = dauMoiEm(`SELECT a.student_id AS sid, sc.id, sc.sos_level, sc.status FROM sos_cases sc JOIN assessment_attempts a ON a.id = sc.attempt_id
          WHERE a.student_id IN (SELECT value FROM json_each(?)) AND sc.sos_level > 0 AND sc.status != 'done' AND ${CASE_THAT('sc')} ORDER BY sc.id DESC`);
  const mapped = rows.map((s) => {
    const cur = curCua.get(s.id);
    const openCase = caseCua.get(s.id);
    const goc = {
      id: s.id, studentCode: s.student_code, fullName: s.full_name, dob: (s.dob ?? null) as string | null, email: s.email ?? null, status: s.status, archived: !!s.archived_at,
      classId: cur?.id ?? null, classCode: cur?.code ?? null, branchName: cur?.branch_name ?? null, openCase: openCase ?? null,
    };
    if (f.gon) return goc;
    const cycle = currentCycle(s.id);
    const latest = latestResult(s.id);
    const next = conn
      .prepare(
        `SELECT a.id, a.attempt_no, a.status, pr.code AS period_code, pr.week_start
           FROM assessment_attempts a LEFT JOIN report_periods pr ON pr.id = a.planned_period_id
           JOIN students s ON s.id = a.student_id AND ${LUOT_HIEN_TAI_SQL('a', 's')} AND ${LUOT_LO_TRINH_CUOI_SQL('a', true)}   -- lỗi chủ SP 28/10: MT sắp tới của lộ trình hiện tại (LOP-CU: không bài nợ khoá cũ)
          WHERE a.student_id = ? AND a.status = 'planned' AND a.lich_su = 0 AND ${BO_MT_THEM_SQL('a')} ORDER BY pr.week_start IS NULL, pr.week_start, a.attempt_no LIMIT 1`,
      )
      .get(s.id) as any;   /* PR-MT: MT lịch sử (tuần thi đã qua) không phải "MT sắp tới" */
    return {
      id: s.id, studentCode: s.student_code, fullName: s.full_name, dob: goc.dob, email: s.email ?? null, status: s.status, archived: !!s.archived_at,
      cycleId: cycle?.id ?? null, route: cycle?.route ?? null,
      target: cycle?.target_score ?? null, examPlan: examPlanOf(cycle),
      classId: cur?.id ?? null, classCode: cur?.code ?? null, branchName: cur?.branch_name ?? null,
      latest,
      nextMock: next
        ? { id: next.id, attemptNo: next.attempt_no, periodCode: next.period_code,
            weekStart: next.week_start ?? null }
        : null,
      openCase: goc.openCase,
    };
  });
  return {
    rows: f.needAttention ? mapped.filter((m) => m.openCase) : mapped,
    scopeEmpty: false,
  };
}

/**
 * N368 ④: nhóm "Lớp khác" của hai ô tìm (đầu trang, trang Học viên) — HV ĐANG HỌC ở chi nhánh người xem có vai GV mà không học lớp nào trong phạm vi của họ.
 * Chỉ tìm theo TÊN, chỉ trả tên + mã lớp, tối đa 6. Vai khác / gõ < 2 ký tự → {} (0 câu); người đã xem cả chi nhánh thì câu không ra dòng nào.
 */
export function timLopKhac(p: Principal, q: string | undefined | null, boQua: readonly number[] = []): { lopKhac?: { id: number; fullName: string; lop: string }[] } {
  const needle = normalizeName((q ?? '').trim());
  const gv = p.grants.filter((g) => g.roleKey === 'teacher' && g.permissions.has(PERMISSIONS.STUDENT_VIEW));
  if (needle.length < 2 || !gv.length) return {};
  const cn = gv.some((g) => g.branchId === null) ? null : [...new Set(gv.map((g) => g.branchId!))];
  const scope = scopeFor(p, PERMISSIONS.STUDENT_VIEW);
  if (scope.all) return {};
  const toi = classScopeSql(scope, 'c2');
  const lopKhac = db().prepare(
    `SELECT s.id, s.full_name AS fullName, c.code AS lop FROM students s JOIN enrollments e ON e.student_id = s.id AND e.status = 'active' JOIN classes c ON c.id = e.class_id
      WHERE s.archived_at IS NULL AND s.normalized_name LIKE ? ${cn ? `AND c.branch_id IN (${cn.map(() => '?').join(',')})` : ''}
        AND s.id NOT IN (SELECT value FROM json_each(?))
        AND NOT EXISTS (SELECT 1 FROM enrollments e2 JOIN classes c2 ON c2.id = e2.class_id WHERE e2.student_id = s.id AND e2.status = 'active' AND ${toi.sql})
      GROUP BY s.id ORDER BY s.full_name LIMIT 6`,
  ).all(`%${needle}%`, ...(cn ?? []), JSON.stringify(boQua), ...toi.params) as { id: number; fullName: string; lop: string }[];
  return lopKhac.length ? { lopKhac } : {};
}

/**
 * GD-1 "+ Task" (Overhaul V6, mockup v21 K5): ô gõ tên em — MỘT câu, em đang học (chưa lưu trữ) trong phạm vi xem học viên, kèm lớp đang học + tên TVV
 * (hộp Tình hình học tập ghi "Gửi tới"). Nhẹ hơn `listStudents` (không đọc kết quả / Case từng em). Gõ < 2 ký tự → [] (0 câu).
 * `chiLopToi` (GD-4a [XM-A], ⑤ [XM-3]; luat/3 Y-01, Y-17 — GV chỉ ghi / báo cho em lớp mình): người gọi không phải QL / Quản trị → chỉ em các lớp
 * mình được phân công (dạy / chủ nhiệm), bỏ phạm vi chi nhánh của vai khác. QL / Quản trị giữ phạm vi xem đủ. Cùng một câu, không thêm câu.
 */
export function timHocVien(p: Principal, q: string | undefined, chiLopToi = false): { id: number; ten: string; dob: string | null; lopId: number; lop: string; tvv: string | null }[] {
  const chu = (q ?? '').trim();
  const needle = normalizeName(chu);
  if (needle.length < 2) return [];
  const xem = scopeFor(p, PERMISSIONS.STUDENT_VIEW);
  /* Lớp phân công (vai teacher) nằm ở `classIds`; vai theo chi nhánh ở `all` / `branchIds` — bỏ hai phần đó khi chỉ lấy lớp của tôi. */
  const scope = chiLopToi && !laVaiQuanLy(p.roleKeys) ? { all: false, branchIds: [], classIds: xem.classIds, none: !xem.classIds.length } : xem;
  if (scope.none) return [];
  const cs = classScopeSql(scope, 'c');
  const rows = db().prepare(
    `SELECT s.id, s.full_name AS ten, s.dob, c.id AS lopId, c.code AS lop, tv.full_name AS tvv
       FROM students s JOIN enrollments e ON e.student_id = s.id AND e.status = 'active'
       JOIN classes c ON c.id = e.class_id AND ${cs.sql}
       LEFT JOIN users tv ON tv.id = s.consultant_user_id
      WHERE s.archived_at IS NULL AND (s.normalized_name LIKE ? OR s.student_code LIKE ?)
      ORDER BY s.full_name, e.id DESC LIMIT 40`,
  ).all(...cs.params, `%${needle}%`, `%${chu.toUpperCase()}%`) as { id: number; ten: string; dob: string | null; lopId: number; lop: string; tvv: string | null }[];
  const da = new Set<number>();
  return rows.filter((r) => !da.has(r.id) && !!da.add(r.id));   // em học hai lớp: lớp ghi danh mới nhất
}

/**
 * Kết quả gần nhất đã đủ căn cứ kết luận.
 * Sắp theo lộ trình rồi mới tới số lần, vì số MT được đánh lại từ đầu ở lộ trình mới.
 */
export function latestResult(studentId: number) {
  const attempts = db()
    .prepare(
      `SELECT a.*, cy.seq AS cycle_seq, COALESCE(a.route_at_attempt, cy.route) AS route, cy.khong_cam_ket, pr.week_end AS period_end FROM assessment_attempts a
         JOIN learning_cycles cy ON cy.id = a.cycle_id LEFT JOIN report_periods pr ON pr.id = a.planned_period_id
        WHERE a.student_id = ? AND a.status != 'cancelled' AND a.kind NOT IN ('mt0', 'mtp')   /* PR-MT0, Đợt 44: MT0, MT thêm không là "kết quả gần nhất" */
        ORDER BY cy.seq DESC, a.attempt_no DESC`,
    )
    .all(studentId) as any[];
  for (const a of attempts) {
    const r = evaluateAttempt(a.target_at_attempt, a.attempt_no, entryBandsOf(scoresOf(a.id)), skipsOf(a.id), a.route, [], kckCuaLuot(a), a.created_at);   // OV-11e (Q8)
    if (r.evaluable) {
      return {
        attemptId: a.id, attemptNo: a.attempt_no, route: a.route, cycleSeq: a.cycle_seq,
        overall: r.overall, sosLevel: r.sosLevel, kckDuoi: r.kckDuoi, expectation: r.expectation, scopeNote: r.scopeNote,
      };
    }
  }
  return null;
}

/**
 * NHỮNG THỨ CÒN DỞ khi một em sắp chuyển lớp — để màn hình bày sẵn, người chuyển không phải
 * chép tay (mục 6.4).
 *
 * Trước vòng này, chuyển lớp xong là Case còn mở rơi vào khoảng trống: giáo viên cũ không
 * còn dạy em, giáo viên mới không biết em đang dở chuyện gì. Nay chuyển lớp BẮT BUỘC có
 * thông tin bàn giao, và đây là nguồn để viết thông tin đó.
 */
export function handoverBrief(studentId: number) {
  const conn = db();
  const cases = conn
    .prepare(
      `SELECT sc.id, sc.title, sc.category, sc.status,
              u.full_name AS owner_name,
              (SELECT COUNT(*) FROM case_interventions iv
                WHERE iv.case_id = sc.id AND iv.status IN ('planned','started')
                  AND ${NOT_UNCONFIRMED_PRESET('iv')}) AS open_plans,
              (SELECT MIN(iv.action_due) FROM case_interventions iv
                WHERE iv.case_id = sc.id AND iv.status IN ('planned','started')
                  AND ${NOT_UNCONFIRMED_PRESET('iv')}
                  AND iv.action_due IS NOT NULL) AS next_due
         FROM sos_cases sc LEFT JOIN users u ON u.id = sc.owner_user_id
        WHERE sc.student_id = ? AND sc.status != 'done'
        ORDER BY sc.id DESC`,
    )
    .all(studentId) as any[];
  return {
    cases: cases.map((c) => ({
      id: c.id, title: c.title, category: c.category,
      ownerName: c.owner_name ?? null, openPlans: c.open_plans as number,
      nextDue: c.next_due as string | null,
    })),
    openPlans: cases.reduce((n, c) => n + (c.open_plans as number), 0),
  };
}

export function transferStudent(p: Principal, studentId: number, toClassId: number, effectiveDate: string, reason: string, handover?: {
  /** Ghi chú bàn giao — BẮT BUỘC khi em còn Case chưa xong. */
  note?: string | null;
  /** Chọn rõ "Không có lưu ý" (RB-3) — chỉ nhận khi em không còn Case dở. */
  noNote?: boolean;
  /** Người tiếp nhận CŨ — áp dụng cho MỌI Case còn mở (giữ tương thích phép kiểm cũ). `nguoiNhan` thắng nếu có (Q14). */
  receiverUserId?: number | null;
  /** caseId → userId người nhận (Q14, panel Chuyển lớp gợi ý theo Case). */
  nguoiNhan?: Record<number, number> | null;
  /** Lên FT (thật): bắt buộc (Q7). */
  mucTieu?: number | null;
  thangThi?: string | null;
}) {
  /*
   * Q3 (chủ sản phẩm 23/09): quyền kiểm Ở LỚP NGUỒN — GVCN của lớp đó (hoặc QL phạm vi lớp đó).
   * KHÔNG đòi quyền ở lớp chuyển đến: GVCN chuyển được sang MỌI chi nhánh đang hoạt động.
   *
   * Em CHƯA TỪNG ghi danh (xếp lớp lần đầu, không phải "chuyển lớp") thì không có lớp nguồn để
   * kiểm theo Q3 — giữ đúng luật cũ: quyền theo phạm vi của em (branch_id) VÀ quyền ở lớp chuyển đến.
   */
  const enr = lopHienTaiCua(studentId);
  if (enr) {
    /* PR-CT (Q30-1): thi hành chuyển lớp là việc của lệnh do Quản lý ra; hàm này chỉ còn nội bộ (thi hành, phép kiểm, seed). */
    require_(p, PERMISSIONS.CLASS_EDIT, { classId: enr.class_id }, 'Bạn không có quyền chuyển lớp học viên này.');
  } else {
    /* OV-11d (rà bảo mật): em Tạm dừng GIỮ lớp (`paused`) — không phải "xếp lớp lần đầu"; GVCN lớp đó nay có `student.edit` với em nên phải đòi quyền
       ra lệnh ở lớp nguồn như em đang học (Quản lý), không để GVCN gọi thẳng API chuyển em đi. */
    const lopGiu = (db().prepare(`SELECT class_id FROM enrollments WHERE student_id = ? AND status = 'paused' ORDER BY id DESC LIMIT 1`).get(studentId) as any)?.class_id;
    if (lopGiu) require_(p, PERMISSIONS.CLASS_EDIT, { classId: lopGiu }, 'Bạn không có quyền chuyển lớp học viên này.');
    require_(p, PERMISSIONS.STUDENT_EDIT, { studentId }, 'Bạn không có quyền chuyển lớp học viên này.');
    require_(p, PERMISSIONS.STUDENT_EDIT, { classId: toClassId }, 'Lớp chuyển đến nằm ngoài phạm vi bạn được cấp quyền.');
  }
  /* Em Tạm dừng (Lưu trữ) xếp sang lớp khác được — hết tạm dừng, ra khỏi Lưu trữ. Em KẾT THÚC học (lộ trình đã đóng): chuyển lớp = Quay lại học › lớp
     mới (`hocLai`, mở lộ trình đúng luật) — câu chỉ đường (RKC). */
  const luu = db().prepare('SELECT archived_at, status FROM students WHERE id = ?').get(studentId) as any;
  if (luu?.archived_at && luu.status === 'finished') throw badRequest(CAU_KET_THUC_CHUYEN_LOP);
  const toClass = lopDichHopLe(toClassId, enr?.class_id ?? -1);
  if (!toClass) throw badRequest('Lớp chuyển đến không hợp lệ.');
  if (!isIsoDate(effectiveDate)) throw badRequest('Ngày hiệu lực không hợp lệ.');

  const why = String(reason ?? '').trim();   // N56 ②: tuỳ chọn
  /*
   * LƯU Ý BÀN GIAO BẮT BUỘC, có lựa chọn "Không có lưu ý" (RB-3). Còn Case dở thì KHÔNG được chọn "Không có lưu ý": người nhận lớp
   * đọc đúng dòng này để biết em đang vướng gì (mục 6.4) — plan PR-S1 Q10.
   */
  const brief = handoverBrief(studentId);
  const typed = (handover?.note ?? '').trim();
  if (brief.cases.length > 0 && !typed) {
    throw badRequest(
      `HV còn ${brief.cases.length} Case chưa xong. Ghi thông tin bàn giao để người nhận lớp `
      + 'biết HV đang vướng gì và đang làm dở đến đâu.',
    );
  }
  if (!typed && !handover?.noNote) throw loi(400, 'Ghi lưu ý bàn giao, hoặc chọn "{NO_HANDOVER_NOTE}".', { NO_HANDOVER_NOTE });
  const handoverNote = typed || NO_HANDOVER_NOTE;

  if (handover?.mucTieu != null) docTarget(handover.mucTieu);   // VN-1: cùng luật band 0–9 bước 0,5
  /* Q7: chuyển THẬT sang Fast Track (không phải chỉ ghi dự định) bắt buộc Target. Không áp dụng khi xếp lớp lần đầu. */
  if (enr) {
    const luatXem = luatDoiLop(
      { ma: (enr.programme_code ?? null) as ProgrammeCode | null, ft: !!enr.is_fast_track, lt: enr.route },
      { ma: (toClass.programme_code ?? null) as ProgrammeCode | null, ft: !!toClass.is_fast_track, lt: toClass.route },
      'giua-khoa',
    );
    if (luatXem.canMucTieu && (handover?.mucTieu === null || handover?.mucTieu === undefined)) {
      throw badRequest('Lên FT cần Target.');
    }
  }

  let nguoiNhan: Record<number, number> | null = handover?.nguoiNhan ?? null;
  if (!nguoiNhan && handover?.receiverUserId) {
    nguoiNhan = {};
    for (const c of brief.cases) nguoiNhan[c.id] = handover.receiverUserId;
  }

  const r = apDungMotDong(p, {
    sid: studentId, toClassId, ngay: effectiveDate, lyDo: why, luuY: handoverNote,
    mucTieu: handover?.mucTieu ?? null, thangThi: handover?.thangThi ?? null,
    nguoiNhan, boiCanh: 'giua-khoa',
  });
  return { newClassCode: r.toClassCode, endKind: r.luat?.endKind ?? null };
}

/**
 * Trạng thái học viên chỉ có ba: active đang học · inactive tạm dừng · finished dừng hẳn.
 * Lưu trữ (archive) là cách ẩn khỏi danh sách, KHÔNG phải trạng thái thứ tư, và không đóng gì.
 * Kết thúc học (`finished`) thì Case còn mở được hệ thống tự đóng theo S16.
 * P7 SV-LO-TRINH (N11): Tạm dừng CŨNG vào Lưu trữ (`archived_at` = ngày tạm dừng); em tạm dừng (Lưu trữ) Quay lại học / Kết thúc học được — em kết thúc
 * đã lưu trữ thì vẫn chỉ qua `hocLai` (Quay lại học). `o.lopKetThucDuoc`: Quay lại học vào lớp đã kết thúc để chuyển ngay sang lớp mới (`quayLaiHoc`).
 */
const docEm = (id: number): any => db().prepare('SELECT * FROM students WHERE id = ?').get(id);
const ngayCuoi = (id: number, loai: 'pause' | 'resume'): string | null =>
  (db().prepare(`SELECT MAX(event_date) d FROM journey_events WHERE student_id = ? AND event_type = '${loai}'`).get(id) as any)?.d ?? null;
const lopGanNhat = (id: number): any => db()
  .prepare(`SELECT class_id FROM enrollments WHERE student_id = ? AND status IN ('active','paused') ORDER BY id DESC LIMIT 1`).get(id);
const ghiDanhDangHoc = (id: number): number[] => (db().prepare(`SELECT id FROM enrollments WHERE student_id = ? AND status = 'active'`).all(id) as any[]).map((r) => r.id as number);
const ghiDanhMo = (id: number): any[] => db().prepare(`SELECT e.id, e.status AS truoc, e.class_id, c.status AS lop FROM enrollments e JOIN classes c ON c.id = e.class_id
      WHERE e.student_id = ? AND e.status IN ('active','paused')`).all(id) as any[];
const loTrinhDangChay = (id: number): number[] => (db().prepare(`SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'`).all(id) as any[]).map((r) => r.id as number);
/** Đợt 28a: câu đọc đầu của các đường đổi trạng thái (`setStudentStatus`, Hoàn tác), mỗi hàm một câu để đi chung lượt mạng (`docTruocGhi`). */
export const docChoTrangThai = (id: number, /** Quay lại học. */ veHoc = false): (() => unknown)[] => [() => docEm(id), () => ngayCuoi(id, 'pause'), () => ngayCuoi(id, 'resume'), () => lopGanNhat(id),
  () => ghiDanhDangHoc(id), () => ghiDanhMo(id), () => loTrinhDangChay(id), () => viecTrangThaiCuoi(id), () => docHenCho(id), ...(veHoc ? [() => docQuyetDinhNghi(id)] : [])];
export function setStudentStatus(
  p: Principal, studentId: number, status: 'active' | 'inactive' | 'finished', date: string, reason?: string,
  /** PR-LT: "Kết thúc vì" của dòng enrollment đóng lại (Q18). Mặc định theo `status` khi không truyền. */
  endKind?: 'bao_luu' | 'dung_hoc' | 'ket_thuc' | null,
  /** `giuViec` (rà #2219 P1-1): Kết thúc chỉ là bước nối của Lộ trình mới (Học lại ngay sau) — em vẫn đang học, không đóng việc Lưu trữ. */
  o: { lopKetThucDuoc?: boolean; giuViec?: boolean; /** N224 ⑦: việc do Bước tiếp làm — hoàn tác ở Bước tiếp, không có nút Hoàn tác cố định (`loaiHoanTac`). */ buocTiep?: boolean;
    /** Đợt 40c-2: sửa một ô của lựa chọn đang có việc — lúc giao việc đó, vào nhật ký để mọi đường Hoàn tác còn tìm ra việc giao TRƯỚC lần ghi này. */ viecLuc?: string;
    /** N555: quyết định chuyển lớp đang chờ, huỷ cùng lần Kết thúc học. */ lenh?: HuyLenhCho; /** Hẹn nơi gọi vừa bỏ, ghi vào tin Kết thúc học. */ hen?: HenVuaBo } = {},
) {
  /* N224 (thay N143 "Admin không Quay lại học"): nhóm xử lý Lưu trữ (`nhomXuLy`) mọi hướng; GV theo `student.edit` (OV-11d). Cùng hàm cờ web `quyenTrangThai`. */
  if (!nhomXuLy(p, studentId)) require_(p, PERMISSIONS.STUDENT_EDIT, { studentId });
  if (!(STUDENT_STATUSES as readonly string[]).includes(status)) throw badRequest('Trạng thái không hợp lệ.');
  if (!isIsoDate(date)) throw badRequest('Ngày không hợp lệ.');
  /* PR-S3F #11: ngày hiệu lực không ở tương lai — và ngày Quay lại không trước ngày Tạm dừng. */
  if (date > demoToday()) throw badRequest('Ngày hiệu lực không được sau hôm nay.');
  const conn = db();
  docTruocGhi(docChoTrangThai(studentId, status === 'active'));
  const s = docEm(studentId);
  if (!s) throw notFound('Không tìm thấy học viên');
  if (s.status === status) return s;
  /* RKC (chủ SP 07/11): em KẾT THÚC học → Tạm dừng đi THẲNG (`ketThucSangTamDung`, nhật ký); → đang học = Quay lại học (`hocLai`, chọn lớp) — chỉ đường. */
  if (s.status === 'finished' && status === 'inactive') return tx(() => ketThucSangTamDung(p, studentId, date, String(reason ?? '').trim() || 'Tạm dừng', o));
  if (s.status === 'finished' && status === 'active') throw badRequest('HV đã kết thúc học — dùng Quay lại học (về lớp cũ hoặc chọn lớp mới).');
  if (status === 'active' && s.status === 'inactive') {
    const tamDung = ngayCuoi(studentId, 'pause');
    if (tamDung && date < tamDung) throw loi(400, 'Ngày quay lại không được trước ngày tạm dừng ({x}).', { x: ngayNgan(tamDung) });
  }
  /* PR-S6F-b: ngày Tạm dừng không trước lần Quay lại gần nhất — `khoangTamDung` ghép cặp theo ngày, ghi lùi thì mất khoảng đang dừng. */
  if (status === 'inactive') {
    const quayLai = ngayCuoi(studentId, 'resume');
    if (quayLai && date < quayLai) throw loi(400, 'Ngày tạm dừng không được trước lần quay lại học gần nhất ({x}).', { x: ngayNgan(quayLai) });
  }

  const curEnr = lopGanNhat(studentId);

  /* Q17: Quay lại học vào lớp mà enrollment tạm dừng đang đứng — lớp đó có thể đã kết thúc từ đó tới nay. */
  if (status === 'active' && s.status === 'inactive' && curEnr && !o.lopKetThucDuoc) {
    const cls = conn.prepare('SELECT status, code FROM classes WHERE id = ?').get(curEnr.class_id) as any;
    if (cls?.status === 'finished') {
      throw loi(400, 'Lớp {code} đã kết thúc — Quay lại học ở Lưu trữ để chọn lớp đang học.', { code: cls.code });
    }
  }

  /* PR-XOA §2: thôi học (finished) tự vào Lưu trữ từ ngày hiệu lực. P7 (N11): tạm dừng cũng vào Lưu trữ; quay lại học thì ra khỏi Lưu trữ.
     NGHI-HOC-LUU-TRU (chủ SP 05/11, thay PR-TK / OV-8a): em FT có lộ trình chạy cũng vào Lưu trữ ngay — KQ thi thật nhập sau ở hồ sơ (OV-13h). */
  const archivedAt: string | null = status === 'active' ? null : status === 'finished' && s.status === 'inactive' ? s.archived_at ?? date : date;
  return tx(() => {
    /* PR-LUI-b: nhớ ĐÚNG những ghi danh / lộ trình lần Kết thúc học này đóng (+ Case / tín hiệu, bên dưới) — Học lại và Hoàn tác chỉ đụng chúng, không đụng cái đã đóng từ trước. */
    /* N224 ⑥: + lớp ĐÃ kết thúc từ trước lần này (em Tạm dừng ở lớp đã xong) — Hoàn tác Kết thúc học không mở lại chúng. */
    const tuHen = nowIso(), henBo = status === 'finished' && !o.giuViec ? boHenKetThuc(p, studentId, s, o.lenh) : null, denHen = nowIso();
    const gd = status === 'finished' ? ghiDanhMo(studentId) : [];
    const dongBoiLanNay = status === 'finished' ? {
      ghiDanhDong: gd.map((r) => ({ id: r.id as number, truoc: r.truoc as string })),
      lopDaKetThuc: [...new Set(gd.filter((r) => r.lop === 'finished').map((r) => r.class_id as number))],
      loTrinhDong: loTrinhDangChay(studentId),
    } : null;
    /* OV-11d (HV-21): nhớ ghi danh lần Tạm dừng này dừng — Hoàn tác trả đúng chúng về `active`. */
    const ghiDanhDung = status === 'inactive' ? ghiDanhDangHoc(studentId) : null;
    if (status === 'active') { thoiHenQuayLai(p, studentId, s.hen_quay_lai); xetLaiHen(p.userId, { hv: [studentId] }); }   // hẹn Bước tiếp còn chờ: việc sống lại
    conn.prepare('UPDATE students SET status = ?, finished_at = ?, archived_at = ? WHERE id = ?')
      .run(status, status === 'finished' ? date : null, archivedAt, studentId);
    // Enrollment đi theo nhưng vẫn giữ nguyên lịch sử lớp.
    const enrollmentStatus = status === 'active' ? 'active' : status === 'inactive' ? 'paused' : 'completed';
    const kind = status === 'finished' ? (endKind ?? 'ket_thuc') : status === 'inactive' ? (endKind ?? 'bao_luu') : null;
    conn.prepare(`UPDATE enrollments SET status = ?, end_kind = ? WHERE student_id = ? AND status IN ('active','paused')`)
      .run(enrollmentStatus, kind, studentId);
    /*
     * S16: em KẾT THÚC học → Case còn mở của em hệ thống tự đóng "Học viên kết thúc khoá". Tạm dừng thì không.
     * PR-LT: lộ trình ĐANG CHẠY cũng khép lại — `updateCycle`/`setOutcome` chỉ đóng khi nơi gọi truyền cờ, và
     * setStudentStatus trước đây không đóng gì (Nhật ký PR-LT, mục 6 "Mâu thuẫn nguồn ↔ mã thật").
     */
    /* N539 ① (thay N276): Quay lại học không mở lại việc cũ — Case, chọn bước SOS lần Tạm dừng đóng thì giữ đóng, SOS mới tạo việc mới. */
    const lenhBo = status === 'active' && s.status === 'inactive' ? boQuyetDinhNghi(studentId, date, p.userId) : null;   // Đợt 39b-3 (N499)
    let dongCase: ChupCaseDong[] = []; let rutTinHieu: number[] = [];
    if (status === 'finished') {
      const cs = closeCasesBySystem({ actorUserId: p.userId, studentId, reason: 'course_ended', on: date });
      dongCase = cs.chup; rutTinHieu = cs.withdrawnSignalIds;
      conn.prepare(`UPDATE learning_cycles SET status = 'abandoned', ended_at = ? WHERE student_id = ? AND status = 'active'`)
        .run(date, studentId);
      /* PR-TK: cùng giao dịch; mọi đường Kết thúc học (một em, nhiều em, dừng học ở Chuyển tiếp) đều đi qua đây. */
      ghiBanChup(conn, dongBoiLanNay!.loTrinhDong, { lyDo: 'ket_thuc', ngay: date });
    }
    /* Lưu trữ (chủ SP 26/11): vào Lưu trữ → việc còn mở của em đóng hẳn (Tạm dừng: cả Case / PA); Hoàn tác trả lại đúng chúng, Quay lại học không mở lại. */
    const dongLuuTru = status !== 'active' && !o.giuViec ? dongViecLuuTru(p.userId, studentId, date, status === 'inactive' ? 'luu_tru' : null) : null;
    const journeyId = addJourney({
      studentId, eventType: status === 'inactive' ? 'pause' : status === 'active' ? 'resume' : 'finish',
      eventDate: date,
      title: status === 'inactive' ? 'Tạm dừng học' : status === 'active' ? 'Quay lại học' : 'Kết thúc học',
      detail: reason ?? null, createdBy: p.userId,
    });
    /* PR-Pb2-b (Q14) + Lưu trữ (chủ SP 26/11): Quay lại học → vi phạm chưa xử lý TRƯỚC lần quay lại dừng hẳn (hết bắt buộc → hạn chốt bỏ); vi phạm còn bắt buộc
       chốt lại hạn từ mốc mới (`ghiDe` — màn Ý thức và Phân tích GV cùng hạn). Sau `addJourney`: mốc đọc sự kiện resume. */
    const hanVp = status === 'active' && s.status === 'inactive' ? docHanChot(studentId) : [];
    if (status === 'active' && s.status === 'inactive') chotHanXuLy([studentId], { ghiDe: true });
    /* N198 ⑧: Quay lại học → MT chưa thi từ tuần dừng dời sau đúng số tuần nghỉ (Hoàn tác trả lại — `dichLich` trong nhật ký). */
    const dichLich = status === 'active' && s.status === 'inactive'
      ? dichLichSauNghi(p.userId, studentId, ngayCuoi(studentId, 'pause')!, date) : [];
    ghiNhatKy({ actorUserId: p.userId, action: 'student.status', entityType: 'student', entityId: studentId,
      entityLabel: s.student_code, before: { status: s.status, archivedAt: s.archived_at ?? null }, after: { status, date, reason, archivedAt, ...dongBoiLanNay, dongCase, rutTinHieu, ...(o.viecLuc ? { viecLuc: o.viecLuc } : {}), ...(henBo ? { henBo } : {}), ...(dongLuuTru ? { dongLuuTru } : {}), ...(ghiDanhDung ? { ghiDanhDung, journeyId } : {}), ...(status === 'active' || (status === 'finished' && !ghiDanhDung) ? { journeyId } : {}), ...(dichLich.length ? { dichLich } : {}), ...(lenhBo ? { lenhBo } : {}), ...(hanVp.length ? { hanVp } : {}), ...(o.buocTiep ? { buocTiep: true } : {}) } });
    /* S5 N177: Kết thúc học bình thường → chỉ chuông GVCN · TVV · BPXL (không việc). Lộ trình mới (`giuViec`) không phải kết thúc thật. */
    if (status === 'finished' && !o.giuViec) ghiKetThucHoc(p.userId, studentId, curEnr?.class_id, henBo || o.lenh ? { chu: henBo?.chu, tu: tuHen, den: denHen } : o.hen);
    ghiSoHocVien([studentId]);   // SỔ NGHĨA VỤ: em đang học tại hạn đổi theo trạng thái
    return conn.prepare('SELECT * FROM students WHERE id = ?').get(studentId);
  });
}

/** N224 ⑦: câu chặn chung của mọi đường Hoàn tác trạng thái (`quyenHoanTac`). */
export const LY_DO_HOAN_TAC = 'Chỉ người đã làm việc này hoặc nhóm xử lý Lưu trữ mới hoàn tác được.';
/** PR-09 (B4-02): toast Hoàn tác (`chiCuaToi`) chỉ đảo lần CHÍNH người bấm vừa làm — việc cuối của người khác giữ nguyên. */
const KHONG_PHAI_CUA_TOI = 'Không hoàn tác — người khác đã đổi trạng thái HV này sau lần bạn làm.';

/** Nhật ký lần Kết thúc học GẦN NHẤT của em (`student.status` → finished): đúng id ghi danh / lộ trình / Case đã đóng. Em kết thúc từ trước PR-LUI-b thì không có → `null`. */
type NhatKyKetThuc = {
  ghiDanhDong: { id: number; truoc: string }[]; loTrinhDong: number[]; dongCase: ChupCaseDong[]; rutTinHieu: number[]; truocStatus: string; truocArchivedAt: string | null;
  dongLuuTru: DongLuuTru | null; /** Lớp đã kết thúc TRƯỚC lần này (nhật ký cũ không có → rỗng). */ lopDaKetThuc: number[];
  /** Mốc "Kết thúc học" của lần này (nhật ký trước rà #2939 không có). */ journeyId: number | null;
  /** N224 ⑦: người Kết thúc — GV chỉ hoàn tác việc mình làm (`quyenHoanTac`). */ actor: number | null;
  /** Kết thúc do panel Bước tiếp — Hoàn tác ở panel đó. */ buocTiep: boolean; /** N555: hẹn bị bỏ cùng lần này. */ henBo: HenBo | null;
  /** Việc dừng học của lần này giao từ lúc đó: lúc ghi nhật ký, hoặc lúc giao trước lần sửa ô (`viecLuc`). */ viecTu: string;
};
export function nhatKyKetThucGanNhat(studentId: number): NhatKyKetThuc | null {
  const r = db().prepare(`SELECT before_json, after_json, actor_user_id, created_at AS luc FROM audit_logs WHERE entity_type = 'student' AND entity_id = ? AND action = 'student.status' ORDER BY id DESC LIMIT 1`).get(studentId) as any;
  try {
    const a = JSON.parse(r?.after_json ?? 'null');
    if (a?.status !== 'finished' || !Array.isArray(a.ghiDanhDong)) return null;
    return {
      ghiDanhDong: a.ghiDanhDong.map((x: any) => (typeof x === 'number' ? { id: x, truoc: 'active' } : x)), loTrinhDong: a.loTrinhDong ?? [],
      dongCase: a.dongCase ?? [], rutTinHieu: a.rutTinHieu ?? [], truocStatus: JSON.parse(r.before_json ?? '{}')?.status ?? 'active',
      truocArchivedAt: JSON.parse(r.before_json ?? '{}')?.archivedAt ?? null, dongLuuTru: a.dongLuuTru ?? null, lopDaKetThuc: a.lopDaKetThuc ?? [], journeyId: a.journeyId ?? null,
      actor: r.actor_user_id ?? null, buocTiep: !!a.buocTiep, henBo: a.henBo ?? null, viecTu: a.viecLuc ?? r.luc,
    };
  } catch { return null; }
}
/** Hành động `student.status` / `student.rejoin` mới nhất của em — Hoàn tác chỉ cho việc ĐANG là việc cuối. */
export function viecTrangThaiCuoi(studentId: number): ViecCuoi | null {
  return docViecCuoi((db().prepare(`SELECT ${VIEC_CUOI_SQL('?')} AS j`).get(studentId) as any)?.j);   // N224 ⑦: cùng câu với cờ Hoàn tác (dòng Lưu trữ, hồ sơ)
}
function targetCu(studentId: number, c?: any): string {
  const cy = c ?? db().prepare('SELECT * FROM learning_cycles WHERE student_id = ? ORDER BY seq DESC LIMIT 1').get(studentId) as any;
  return chuTargetKck(cy?.target_score ?? null, !!cy?.khong_cam_ket);   // OV-9: "6.5 KCK" · "KCK" · "6.5" · ""
}
const tenLoTrinh = (c: { route?: string | null; route_ten?: string | null; programme_code?: string | null } | null | undefined): string | null => (c ? tenRoute(c) ?? c.programme_code ?? null : null);

/**
 * HỌC LẠI (PR-LUI-b, chủ sản phẩm 06/10) — đường lui của "Kết thúc học", CHỈ Quản lý / Quản trị (`cycle.edit` của học viên; PR-OV2a: Admin có `plan.week` nhưng không học lại được). CHỌN ĐÍCH:
 *  (a) VỀ LỚP CŨ (`lopMoiId` trống): làm ngược đúng những gì `setStudentStatus(…, 'finished')` đã làm — về ghi danh `completed` mà CHÍNH lần đó đóng, lộ trình bị đóng LÚC ĐÓ
 *      (`abandoned`) chạy tiếp, ra khỏi Lưu trữ. Lộ trình đã đóng bằng Kết luận (`completed`) thì không có gì chạy tiếp → mở lộ trình MỚI ở lớp cũ. Lớp cũ đã kết thúc: `moLaiLop` = true
 *      thì mở lại lớp CÙNG giao dịch, không thì 400.
 *  (b) SANG LỚP MỚI (`lopMoiId`): lớp đang hoạt động ≠ lớp cũ; ghi danh mới, lộ trình MỚI theo luật lộ trình (`moLoTrinhMoi`), lộ trình cũ ở nguyên `abandoned` (giữ ở
 *      Hành trình), ghi danh cũ ở nguyên `completed`. Sang Fast Track từ lớp thường bắt buộc Target (như `transferStudent`). Không đòi quyền ở lớp mới (Q3, 23/09).
 * Case đã đóng "Học viên kết thúc khoá" GIỮ đóng. Ghi `resume` ("Học lại") để hạn Ý thức / Case tính lại từ ngày học lại như Quay lại học. Nhật ký `student.rejoin` ghi đủ id để `hoanTacHocLai` gỡ đúng.
 */
export function hocLai(p: Principal, studentId: number, o: {
  date?: string; lyDo?: unknown; moLaiLop?: boolean; lopMoiId?: number | null; mucTieu?: number | string | null; thangThi?: string | null;
  /** S3 L32 / L34: ô "Tạo việc" (không gửi = mặc định: lộ trình mới BẬT, quay lại TẮT). */ taoViec?: unknown;
  /** P7 (N12): Học lại do Bước tiếp › Lộ trình mới gọi — lộ trình mới theo lựa chọn ở panel (`moLoTrinhMoi.sauThi`). */
  sauThi?: LoTrinhMoiSauThi | null;
  /** N224 ⑥ Quay lại học › Lộ trình mới: không chạy tiếp lộ trình dở — mở lộ trình MỚI (lớp cũ hoặc `lopMoiId`), MT mặc định từ `date`, reset bậc vi phạm (`resetBac`).
   *  `tuTamDung`: em Tạm dừng được Kết thúc (nối) ngay trước — Hoàn tác Quay lại học trả về Tạm dừng. */
  moiLoTrinh?: boolean; resetBac?: boolean; tuTamDung?: boolean;
  /** N224 ⑥: Quay lại học › Học tiếp ở lớp cũ — nơi gọi (`quayLaiHoc`) đã kiểm `quyenTrangThai` (GV có `student.edit` làm như với em Tạm dừng). Route không truyền. */
  daKiem?: boolean;
  /** Rà PTA #2939 ③④: lớp cũ đã kết thúc — ghi danh / lộ trình dở mở lại NHƯ em Tạm dừng (`setStudentStatus` `lopKetThucDuoc`), KHÔNG mở lại lớp; nơi gọi Chuyển lớp
   *  ngay trong cùng giao dịch. `quayLai`: Học lại do Lưu trữ › Quay lại học — chỉ lần này `hoanTacQuayLai` gỡ được (Bước tiếp / hàng loạt có đường Hoàn tác riêng). */
  lopKetThucDuoc?: boolean; quayLai?: boolean;
  /** Nơi gọi chuyển lớp ngay sau đó rồi tự báo (`tuyenLeHv` ở lớp mới) — không báo ở lớp cũ đã kết thúc. */ baoSau?: boolean;
  /** N539 ⑳: Bước tiếp › Lộ trình mới của HV đang ở Lưu trữ, hàng loạt Học lại = quay lại học, báo đủ người. */ baoDu?: boolean;
  /** Đợt 61: như `SuKienLe.vaoLop`. */ vaoLop?: string | null;
} = {}) {
  /* N224: nhóm xử lý Lưu trữ — một cổng với `lopChoHocLai`, cờ `quyen.hocLai`, hàng loạt `hoc-lai`; phía TVV / Admin làm bằng quyền tạm cùng phạm vi. */
  const p0 = p;
  if (o.daKiem && o.lopMoiId) throw forbidden('Chỉ người xử lý Lưu trữ chọn lớp mới cho học viên.');
  if (!o.daKiem) p = quyenTamXuLy(p, studentId, 'Chỉ người xử lý Lưu trữ cho học viên học lại được.');
  if (p !== p0 && o.lopMoiId && !can(p, PERMISSIONS.CLASS_EDIT, { classId: Number(o.lopMoiId) })) throw forbidden('Lớp chuyển đến nằm ngoài chi nhánh của bạn.');   // như Bước tiếp (OV-12a)
  const conn = db();
  const s = conn.prepare('SELECT * FROM students WHERE id = ?').get(studentId) as any;
  if (!s) throw notFound('Không tìm thấy học viên');
  if (s.status !== 'finished') throw badRequest('Chỉ cho học lại được học viên đã kết thúc học.');
  const date = o.date ?? demoToday();
  if (!isIsoDate(date)) throw badRequest('Ngày không hợp lệ.');
  if (date > demoToday()) throw badRequest('Ngày hiệu lực không được sau hôm nay.');
  if (s.finished_at && date < s.finished_at) throw loi(400, 'Ngày học lại không được trước ngày kết thúc học ({x}).', { x: ngayNgan(String(s.finished_at)) });
  const lyDo = chuTuDo(o.lyDo, 'Lý do', 2000);
  /*
   * Ghi danh bị `setStudentStatus(…, 'finished')` đóng: nhật ký lần Kết thúc học ghi đúng id. Em kết thúc từ trước PR-LUI-b (không có id) thì dùng quy tắc cũ: mọi dòng `completed` chưa có
   * `ended_at` (kết thúc học không đặt `ended_at`; chuyển lớp thì có), không có nữa thì dòng `completed` mới nhất. `enr` = dòng mới nhất (lớp "cũ" để hiện, và để so lớp mới).
   */
  const dongCompleted = conn.prepare(
    `SELECT e.id, e.class_id, e.ended_at, e.end_kind, c.code, c.status AS class_status, c.finished_at AS class_finished_at, c.programme_code, c.is_fast_track, c.route, c.branch_id,
            b.name AS branch_name
       FROM enrollments e JOIN classes c ON c.id = e.class_id JOIN branches b ON b.id = c.branch_id WHERE e.student_id = ? AND e.status = 'completed' ORDER BY e.id DESC`,
  ).all(studentId) as any[];
  const nhatKy = nhatKyKetThucGanNhat(studentId);
  const khoiPhuc = nhatKy
    ? dongCompleted.filter((e) => nhatKy.ghiDanhDong.some((x) => x.id === e.id))
    : dongCompleted.some((e) => e.ended_at == null) ? dongCompleted.filter((e) => e.ended_at == null) : dongCompleted.slice(0, 1);
  /* RKC (chủ SP 07/11): em kết thúc CHƯA TỪNG có lớp — Học lại sang lớp mới vẫn được (trước: "dùng Chuyển lớp" mà Chuyển lớp lại bắt Quay lại học trước —
     vòng lặp). "Lớp cũ" rỗng: không lớp để loại trừ, lộ trình mới theo luật như từ lớp thường, cùng nhật ký + Hoàn tác học lại. */
  if (!khoiPhuc[0] && !o.lopMoiId) throw badRequest('HV chưa có lớp cũ — chọn lớp mới để HV học lại.');
  const enr = khoiPhuc[0] ?? { id: null, class_id: -1, code: O_TRONG, branch_name: '', branch_id: s.branch_id, programme_code: null, is_fast_track: 0, route: null, class_status: null };
  const lopDong = [...new Map(khoiPhuc.filter((e) => e.class_status === 'finished').map((e) => [e.class_id, e])).values()];
  const lopDaDong = lopDong.length > 0;

  /* (b) sang lớp mới */
  const lopMoi = o.lopMoiId ? lopDichHopLe(Number(o.lopMoiId), enr.class_id) : null;
  if (o.lopMoiId && !lopMoi) throw badRequest('Lớp chuyển đến không hợp lệ.');
  const tuLop: LoaiLop = { ma: (enr.programme_code ?? null) as ProgrammeCode | null, ft: !!enr.is_fast_track, lt: enr.route };
  const denLop: LoaiLop | null = lopMoi ? { ma: (lopMoi.programme_code ?? null) as ProgrammeCode | null, ft: !!lopMoi.is_fast_track, lt: lopMoi.route } : null;
  const tg = o.mucTieu === undefined || o.mucTieu === null || o.mucTieu === '' ? null : docTarget(o.mucTieu);
  if (denLop?.ft && !tuLop.ft && !tg) throw badRequest('Lên FT cần Target.');
  /* Dự kiến thi của lộ trình MỚI: cùng cách kiểm với ô Dự kiến thi ở hồ sơ (`docDuKienThi`, cận năm, độ dài). */
  const thangThi = o.thangThi ? docDuKienThi({}, o.thangThi) : null;   // N224 ⑧: cả lộ trình mới ở lớp cũ (Quay lại học › Thi tiếp)
  if (!lopMoi && lopDaDong && !o.moLaiLop && !o.lopKetThucDuoc) throw loi(400, 'Lớp {x} đã kết thúc — mở lại lớp để học viên học lại.', { x: lopDong[0].code });

  return tx(() => {
    thoiHenQuayLai(p, studentId, s.hen_quay_lai);
    xetLaiHen(p.userId, { hv: [studentId] });
    conn.prepare(`UPDATE students SET status = 'active', finished_at = NULL, archived_at = NULL WHERE id = ?`).run(studentId);
    const cuCycle = conn.prepare(
      `SELECT * FROM learning_cycles WHERE student_id = ? AND status = 'abandoned' AND ended_at IS ? ORDER BY seq DESC LIMIT 1`,
    ).get(studentId, s.finished_at ?? null) as any;
    const moi: { ghiDanhId: number | null; loTrinhId: number | null } = { ghiDanhId: null, loTrinhId: null };
    const lopMoLai: { id: number; finishedAt: string | null }[] = [];
    let ghiDanhKhoiPhuc: { id: number; truoc: string | null }[] = [];
    let loTrinhKhoiPhuc: number[] = [];
    let cycleId: number | null = cuCycle?.id ?? null;
    let dichLich: DichLich = [];
    const kq = o.sauThi?.cuoiId ? chuKqGan(conn.prepare('SELECT * FROM learning_cycles WHERE id = ?').get(o.sauThi.cuoiId)) : null;   // N559
    let ltm: string | null = null;
    let tgDoi = doiTg(null, null);   // OV-13o: lộ trình mới ở lớp mới đổi Target / KCK → Lịch sử sửa có dòng
    if (lopMoi && denLop) {
      /* ghi danh cũ + lộ trình cũ ở nguyên; ghi danh mới + lộ trình mới */
      const ins = conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`)
        .run(studentId, lopMoi.id, date, nowIso());
      moi.ghiDanhId = Number(ins.lastInsertRowid);
      const sangCn = conn.prepare('UPDATE students SET branch_id = ?1 WHERE id = ?2 AND branch_id IS NOT ?1').run(lopMoi.branch_id, studentId).changes > 0;
      sauDoiChiNhanhEm([studentId], p.userId, sangCn ? [studentId] : []);   // GV-1 (rà PTA C): nhận lại em vào lớp (có thể chi nhánh khác) — phần Meeting, người được giao, theo dõi GVCN
      moi.loTrinhId = cycleId = moLoTrinhMoi(p, { sid: studentId, ngay: date, toClass: lopMoi, tuLop, denLop, cuCycle, target: tg?.target ?? null, kck: !!tg?.kck, thangThi, sauThi: o.sauThi, resetBac: o.resetBac }).moiId;
      tgDoi = doiTg(cuCycle, conn.prepare('SELECT target_score, khong_cam_ket FROM learning_cycles WHERE id = ?').get(moi.loTrinhId) as any);
      if (o.sauThi) ltm = gonLoTrinh(moi.loTrinhId!, kq?.gon);
      thongBaoChuyenVao({
        sid: studentId, tenHocVien: s.full_name, enrollmentMoiId: moi.ghiDanhId, actorUserId: p.userId,
        tuMa: enr.code, tuChiNhanh: enr.branch_name, lyDo, ltm, denLop: { id: lopMoi.id, code: lopMoi.code, branchId: lopMoi.branch_id },
      });
    } else {
      if (!o.lopKetThucDuoc) for (const l of lopDong) lopMoLai.push({ id: l.class_id, finishedAt: moLaiLop(p, l.class_id, { lyDo: `Học lại: ${s.full_name}` }).finishedAt });
      ghiDanhKhoiPhuc = khoiPhuc.map((e) => ({ id: e.id as number, truoc: (e.end_kind ?? null) as string | null }));
      conn.prepare(`UPDATE enrollments SET status = 'active', end_kind = NULL WHERE id IN (${khoiPhuc.map(() => '?').join(',')})`).run(...khoiPhuc.map((e) => e.id));
      /* Mọi lộ trình bị đóng LÚC Kết thúc học chạy tiếp — dữ liệu cũ có thể có hơn một lộ trình đang chạy. */
      loTrinhKhoiPhuc = o.moiLoTrinh ? [] : loTrinhDoKetThuc(studentId, s.finished_at, nhatKy);
      for (const id of loTrinhKhoiPhuc) conn.prepare(`UPDATE learning_cycles SET status = 'active', ended_at = NULL WHERE id = ?`).run(id);
      moLaiMtLoTrinh(p.userId, loTrinhKhoiPhuc, 'Học lại — lộ trình chạy tiếp');   // N182 mở rộng
      /* N198 ⑧: MT chưa thi dời theo số tuần em nghỉ — N224 ⑦: từ ngày vào Lưu trữ (em Tạm dừng → Kết thúc học: ngày Tạm dừng), như em Tạm dừng quay lại. */
      if (!o.moiLoTrinh) dichLich = dichLichSauNghi(p.userId, studentId, s.archived_at ?? s.finished_at, date);
      /* Lộ trình đã đóng bằng Kết luận (`completed`) thì không có gì chạy tiếp → mở lộ trình MỚI ở lớp cũ (như vào lớp lần đầu), giữ Target / Dự kiến thi theo luật PR-NT. */
      if (!conn.prepare(`SELECT 1 FROM learning_cycles WHERE student_id = ? AND status = 'active'`).get(studentId)) {
        const lopCu = conn.prepare('SELECT * FROM classes WHERE id = ?').get(enr.class_id) as any;
        const gan = conn.prepare('SELECT * FROM learning_cycles WHERE student_id = ? ORDER BY seq DESC LIMIT 1').get(studentId) as any;
        /* OV-13m: Target gửi kèm (Bước tiếp "Target · Sửa") → lộ trình mới mang Target đó; không gửi → giữ Target cũ như trước. */
        moi.loTrinhId = cycleId = moLoTrinhMoi(p, { sid: studentId, ngay: date, toClass: lopCu, tuLop, denLop: tuLop, cuCycle: gan ?? null, target: tg?.target ?? null, kck: !!tg?.kck, thangThi, sauThi: o.sauThi, resetBac: o.resetBac }).moiId;
      }
    }
    const lenhBo = boQuyetDinhNghi(studentId, date, p.userId);   // Đợt 39b-3 (N499)
    /* CV-LOI: Học lại (lớp mới hoặc khôi phục lớp cũ) — Case chưa có người phụ trách của em gán theo lớp đang học, cùng giao dịch. */
    ganChuCaseThieu({ studentIds: [studentId], actorId: p.userId, luc: nowIso(), ngay: date });
    const journeyId = addJourney({
      studentId, cycleId, eventType: 'resume', eventDate: date, title: 'Học lại',
      detail: [lyDo, lopMoi ? `sang lớp ${lopMoi.code}` : null].filter(Boolean).join(' — ') || null, createdBy: p.userId,
    });
    const hanVp = docHanChot(studentId);
    chotHanXuLy([studentId], { ghiDe: true });   // sau `addJourney`: mốc quay lại — vi phạm cũ dừng hẳn (hạn chốt bỏ), còn bắt buộc thì chốt lại (Lưu trữ 26/11)
    writeAudit({
      actorUserId: p.userId, action: 'student.rejoin', entityType: 'student', entityId: studentId, entityLabel: s.student_code,
      before: { status: 'finished', finishedAt: s.finished_at, archivedAt: s.archived_at, branchId: s.branch_id, ...tgDoi.truoc },
      after: { ...tgDoi.sau, status: 'active', date, lyDo, classId: lopMoi?.id ?? enr.class_id, lopMoi: !!lopMoi, moLaiLop: !lopMoi && lopDaDong && !o.lopKetThucDuoc, soGhiDanh: khoiPhuc.length, ghiDanhKhoiPhuc, loTrinhKhoiPhuc, lopMoLai, moi, journeyId, ...(hanVp.length ? { hanVp } : {}), ...(dichLich.length ? { dichLich } : {}), ...(lenhBo ? { lenhBo } : {}), ...(o.tuTamDung ? { tuTamDung: true } : {}), ...(o.quayLai ? { quayLai: true } : {}), ...(o.baoDu ? { baoDu: true } : {}) },
    });
    if (!o.quayLai) tinhLaiBaoPh([studentId]);   // Đợt 76b (N581 câu 28); `quayLai`: `quayLaiHoc` tính sau khi HV vào đúng lớp
    ghiSoHocVien([studentId]);   // SỔ NGHĨA VỤ: em đang học tại hạn đổi theo trạng thái
    /* S3 L32 (lộ trình mới) / L34 (học lại về lộ trình cũ): việc chính + GVCN · BPXL nhận thông tin, hoặc chỉ chuông. */
    /* N227: mô tả ghi lộ trình (+ trước) · Target · lớp trước (sang lớp mới) · tuần bắt đầu (mã tuần) · lý do. */
    const lopViec = { lop: lopMoi?.code ?? (khoiPhuc[0] ? enr.code : null), tuLop: lopMoi && khoiPhuc[0] ? enr.code : null };   // N227: "Lớp: {cũ} → {mới} · …"
    if (o.baoSau) { /* nơi gọi báo */ } else if (moi.loTrinhId) {
      const luc = nowIso(), giao = tuyenLeHv(p, 'lo_trinh_moi', studentId, moi.loTrinhId, [...dongLoTrinh(conn, 'lo_trinh_moi', moi.loTrinhId, { ngay: date, lyDo, ...lopViec }), ...(kq ? [kq.dong] : [])], o.taoViec, !!lopMoi, o.vaoLop, { quayLai: !!(o.quayLai || o.baoDu) });
      if (lopMoi && o.sauThi) baoLopCuLtm(p, { sid: studentId, ten: s.full_name, khoa: moi.loTrinhId, lop: enr.class_id, vaoLop: lopMoi.code, ngay: date, gon: ltm! }, luc, giao);
    }
    else tuyenLeHv(p, 'quay_lai', studentId, studentId, [...dongLoTrinh(conn, 'quay_lai', loTrinhKhoiPhuc[0] ?? null, { ngay: date, lyDo, ...lopViec }), ...dongXemMtThem(studentId, date)], o.taoViec, !!lopMoi);
    return conn.prepare('SELECT * FROM students WHERE id = ?').get(studentId);
  });
}

/** Lộ trình còn "trắng" (gỡ hẳn được) → null; không thì tên thứ đã có: mọi lượt còn `planned`, không bảng nào khác tham chiếu lượt / lộ trình (trừ Hành trình, lịch từng kỹ năng). */
export function vuongGoLoTrinh(cycleId: number): string | null {
  const conn = db();
  const luot = conn.prepare('SELECT id, status FROM assessment_attempts WHERE cycle_id = ?').all(cycleId) as { id: number; status: string }[];
  if (luot.some((l) => l.status !== 'planned')) return 'điểm / bài đã làm';
  /* Kết quả, lịch thi thật nằm ngay trên dòng lộ trình: gỡ lộ trình là mất theo. */
  if (conn.prepare(`SELECT 1 FROM learning_cycles WHERE id = ? AND COALESCE(thi_that_l, thi_that_r, thi_that_w, thi_that_s, thi_that_ngay, outcome_score, lich_thi_ket_luan, lich_thi_ghi_chu) IS NOT NULL`).get(cycleId)) return 'kết quả thi thật';
  const ids = JSON.stringify(luot.map((l) => l.id));
  const canh = (bang: string, bo: string) => conn.prepare(`SELECT m.name AS bang, f."from" AS cot FROM sqlite_master m JOIN pragma_foreign_key_list(m.name) f WHERE m.type = 'table' AND f."table" = '${bang}' AND m.name NOT IN (${bo})`).all() as { bang: string; cot: string }[];
  const co = (c: { bang: string; cot: string }, ds: string, dk = '') => !!conn.prepare(`SELECT 1 FROM ${c.bang} WHERE ${c.cot} IN (${DS_JSON})${dk} LIMIT 1`).get(ds);
  /* Lịch MT mặc định (`taoMtMacDinh` ghi `attempt_schedule_history` action 'created') do máy tự tạo — không tính là dữ liệu của người dùng; gỡ cùng lượt. */
  if (luot.length && canh('assessment_attempts', "'attempt_skills'").some((c) => co(c, ids, c.bang === 'attempt_schedule_history' ? " AND action != 'created'" : ''))) return 'dữ liệu theo bài';
  return canh('learning_cycles', "'assessment_attempts', 'journey_events'").some((c) => co(c, JSON.stringify([cycleId]))) ? 'dữ liệu theo lộ trình' : null;
}
/** TRONG tx: gỡ hẳn một lộ trình trắng (`vuongGoLoTrinh` = null). Rà PTA #2939 ②: mốc máy tự ghi cho nó (bắt đầu, lịch MT mặc định) đi cùng. */
export function goLoTrinhTrang(cycleId: number): void {
  const conn = db(), luot = 'SELECT id FROM assessment_attempts WHERE cycle_id = ?';
  for (const bang of ['attempt_schedule_history', 'attempt_skills']) conn.prepare(`DELETE FROM ${bang} WHERE attempt_id IN (${luot})`).run(cycleId);
  conn.prepare('DELETE FROM assessment_attempts WHERE cycle_id = ?').run(cycleId);
  conn.prepare(`DELETE FROM journey_events WHERE cycle_id = ? AND event_type IN ('cycle_start', 'mock_scheduled')`).run(cycleId);
  conn.prepare('UPDATE journey_events SET cycle_id = NULL WHERE cycle_id = ?').run(cycleId);
  conn.prepare('DELETE FROM learning_cycles WHERE id = ?').run(cycleId);
}

/**
 * HOÀN TÁC HỌC LẠI (PR-LUI-b, sau rà #213) — đưa học viên về ĐÚNG trạng thái ngay sau lần Kết thúc học (ngày kết thúc, ngày lưu trữ cũ), chỉ khi Học lại vẫn là việc trạng thái CUỐI của em.
 * Về lớp cũ: ghi danh / lộ trình mở lại đóng lại như cũ; lớp được mở cùng lúc đóng lại (nếu không còn ai đang học). Sang lớp mới / lộ trình mới: gỡ ghi danh, lộ trình, lịch mặc định và
 * chuông chuyển vào — CHỈ khi lộ trình mới chưa có điểm / dữ liệu nào (409, báo rõ, nếu đã có).
 */
export function hoanTacHocLai(p: Principal, studentId: number, o: { daKiem?: boolean; /** Nơi gọi trả HV về đang học ngay sau đó (Lộ trình mới chọn lúc đang học): việc đang mở giữ. */ veDangHoc?: boolean } = {}) {   // Học lại `tuTamDung` (Quay lại học › Lộ trình mới của em TD) → gỡ nốt Kết thúc nối, về Tạm dừng
  if (!o.daKiem) p = quyenTamXuLy(p, studentId, 'Chỉ người xử lý Lưu trữ hoàn tác được việc Học lại.');   // N224: cùng cổng `hocLai` (⑥ `daKiem`: Hoàn tác Quay lại học đã kiểm)
  const conn = db();
  const s = conn.prepare('SELECT * FROM students WHERE id = ?').get(studentId) as any;
  if (!s) throw notFound('Không tìm thấy học viên');
  const cuoi = viecTrangThaiCuoi(studentId);
  if (s.status !== 'active' || cuoi?.action !== 'student.rejoin') throw conflict('Không còn hoàn tác được — học viên đã đổi trạng thái hoặc chuyển lớp sau lần Học lại.');
  const { before: b, after: a } = cuoi;
  const moi: { ghiDanhId: number | null; loTrinhId: number | null } = a.moi ?? { ghiDanhId: null, loTrinhId: null };
  return tx(() => {
    if (moi.loTrinhId) {
      const vuong = vuongGoLoTrinh(moi.loTrinhId);
      if (vuong) throw loi(409, 'Lộ trình mới đã có {n} — không hoàn tác được.', { n: vuong });
      goLoTrinhTrang(moi.loTrinhId);
    }
    if (moi.ghiDanhId) {
      conn.prepare(`DELETE FROM notifications WHERE dedup_key = ?`).run(`transfer:${moi.ghiDanhId}`);
      conn.prepare('DELETE FROM enrollments WHERE id = ?').run(moi.ghiDanhId);
    }
    for (const e of (a.ghiDanhKhoiPhuc ?? []) as { id: number; truoc: string | null }[]) {
      conn.prepare(`UPDATE enrollments SET status = 'completed', end_kind = ? WHERE id = ?`).run(e.truoc, e.id);
    }
    /* PR-TK: đóng lại lộ trình đã mở lại → bản chụp MỚI (`lan` kế tiếp); bản cũ giữ nguyên. */
    const dongLai: number[] = [];
    for (const id of (a.loTrinhKhoiPhuc ?? []) as number[]) {
      if (conn.prepare(`UPDATE learning_cycles SET status = 'abandoned', ended_at = ? WHERE id = ? AND status = 'active'`).run(b.finishedAt, id).changes) dongLai.push(id);
    }
    if (moi.loTrinhId && !moi.ghiDanhId) {
      for (const r of conn.prepare(`SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'`).all(studentId) as any[]) dongLai.push(r.id as number);
      conn.prepare(`UPDATE learning_cycles SET status = 'abandoned', ended_at = ? WHERE student_id = ? AND status = 'active'`).run(b.finishedAt, studentId);
    }
    traLichSauNghi(p.userId, a?.dichLich);   // N198 ⑧: trả lịch MT trước khi đóng lại (lượt tuần chưa tới lại huỷ theo ngày kết thúc cũ)
    ghiHanDoi(a?.hanDoi ?? [], true);   // Đợt 39b-3: chỉ nhật ký trước Đợt 62 có
    if (a?.lenhBo) traQuyetDinhNghi(a.lenhBo, p.userId);
    ghiBanChup(conn, dongLai, { lyDo: 'ket_thuc', ngay: b.finishedAt ?? demoToday() });
    conn.prepare('UPDATE students SET status = ?, finished_at = ?, archived_at = ?, branch_id = ? WHERE id = ?').run('finished', b.finishedAt, b.archivedAt ?? b.finishedAt ?? demoToday(), b.branchId ?? s.branch_id, studentId);   // NGHI-HOC-LUU-TRU: kết thúc = Lưu trữ (nhật ký cũ của em FT chờ KQ có archivedAt null)
    for (const l of (a.lopMoLai ?? []) as { id: number; finishedAt: string | null }[]) {
      const conHoc = conn.prepare(`SELECT 1 FROM enrollments WHERE class_id = ? AND status = 'active'`).get(l.id);
      if (conHoc) continue;   // còn em đang học (kể cả em khác cũng vừa Học lại vào lớp) → lớp ở lại hoạt động
      const dong = conn.prepare(`UPDATE classes SET status = 'finished', finished_at = ? WHERE id = ? AND status = 'active'`).run(l.finishedAt, l.id).changes;
      if (dong) {
        rutBaoPhRoiLop({ classIds: [l.id] });   // N215 (rà PTA #2897): như `ketThucLop` — nguồn hồi lúc Mở lại lớp không thành việc mồ côi
        writeAudit({ actorUserId: p.userId, action: 'class.finished', entityType: 'class', entityId: l.id, entityLabel: (conn.prepare('SELECT code FROM classes WHERE id = ?').get(l.id) as any)?.code,
          before: { status: 'active' }, after: { status: 'finished', on: l.finishedAt, lyDo: `Hoàn tác Học lại: ${s.full_name}` } });
      }
    }
    /* Rà #2217 P1: bỏ mốc "Học lại" lần đó (như Hoàn tác Quay lại) — không thì ô thi trước lần Học lại bị ẩn vĩnh viễn (`QUAY_LAI_SQL`). */
    if (a?.journeyId) conn.prepare(`DELETE FROM journey_events WHERE id = ? AND student_id = ? AND event_type = 'resume'`).run(a.journeyId, studentId);
    traHanChot(a?.hanVp);
    /* N224 ⑦ (thay rà #2939 ②): không thêm mốc "Hoàn tác Học lại" — mốc Học lại đã gỡ, em về đúng lần Kết thúc học cũ (mốc của nó còn). */
    /* `veKetThuc`: em về lại đúng lần Kết thúc học ở hồ sơ → nút "Hoàn tác Kết thúc học" hiện lại (`loaiHoanTac`; lần kết thúc của Bước tiếp thì hoàn tác ở panel đó). */
    const kt = nhatKyKetThucGanNhat(studentId);
    writeAudit({ actorUserId: p.userId, action: 'student.rejoin_undo', entityType: 'student', entityId: studentId, entityLabel: s.student_code, before: a,
      after: { status: 'finished', finishedAt: b.finishedAt, archivedAt: b.archivedAt, ...(kt && !kt.buocTiep ? { veKetThuc: { ghiDanhDong: kt.ghiDanhDong, actor: kt.actor } } : {}) } });
    const chuHoan = a.quayLai ? 'Hoàn tác Quay lại học' : 'Hoàn tác Học lại';
    if (!o.veDangHoc) dongBaoPhLuuTru(studentId);
    if (moi.loTrinhId) dungTuyenLe('lo_trinh_moi', moi.loTrinhId, chuHoan, '', p.userId);
    if (!moi.loTrinhId || a.baoDu || a.quayLai) dungTuyenLe('quay_lai', studentId, chuHoan, cuoi.luc, p.userId);   // S3 L32 / L34
    ghiSoHocVien([studentId]);   // SỔ NGHĨA VỤ: em đang học tại hạn đổi theo trạng thái
    nhacNhoTheoLoTrinh([studentId]);   // N301
    if (a.tuTamDung) {   // mọi đường gỡ (Lưu trữ, hàng loạt) đều về Tạm dừng; việc sinh sau lần quay lại đóng theo
      const kq = hoanTacKetThuc(p, studentId, { boMoc: true });
      ghiVeTamDung(p, s, b.archivedAt ?? null);
      return kq;
    }
    return conn.prepare('SELECT * FROM students WHERE id = ?').get(studentId);
  });
}

/**
 * HOÀN TÁC KẾT THÚC HỌC (PR-LUI-b, chủ sản phẩm 06/10) — mở lại ĐÚNG ghi danh / lộ trình / Case / PA / tín hiệu mà CHÍNH lần Kết thúc học gần nhất đóng (nhật ký ghi id + trạng thái cũ);
 * cái đóng từ trước giữ đóng. Chỉ khi Kết thúc học vẫn là việc trạng thái CUỐI. Lớp tự đóng vì lần đó thì mở lại. Khác `hocLai`: Case đóng được mở lại.
 */
/** Lộ trình bị đóng LÚC Kết thúc học gần nhất, còn đóng (dữ liệu cũ có thể có hơn một) — "lộ trình dở" mà Học lại / Quay lại học › Học tiếp mở lại. */
export function loTrinhDoKetThuc(studentId: number, finishedAt: string | null, nk: NhatKyKetThuc | null = nhatKyKetThucGanNhat(studentId)): number[] {
  const conn = db();
  return ((nk
    ? nk.loTrinhDong.length ? conn.prepare(`SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'abandoned' AND id IN (${nk.loTrinhDong.map(() => '?').join(',')})`).all(studentId, ...nk.loTrinhDong) : []
    : conn.prepare(`SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'abandoned' AND ended_at IS ?`).all(studentId, finishedAt ?? null)) as any[]).map((r) => r.id as number);
}

/** N224: quyền Hoàn tác Kết thúc học — một hàm cho máy chủ và cờ web (`nk` = nhật ký lần Kết thúc gần nhất; không truyền → đọc). */
/** N224 ⑦: + GV chỉ hoàn tác lần Kết thúc CHÍNH mình làm (`quyenHoanTac`). */
export function coTheHoanTacKetThuc(p: Principal, studentId: number, nk: NhatKyKetThuc | null = nhatKyKetThucGanNhat(studentId)): boolean {
  const ids = nk?.ghiDanhDong.map((e) => e.id) ?? [];
  return quyenHoanTac(p, studentId, 'ket_thuc', { action: 'student.status', actor: nk?.actor ?? null, after: null }, () => (ids.length
    ? (db().prepare(`SELECT DISTINCT class_id FROM enrollments WHERE id IN (${ids.map(() => '?').join(',')})`).all(...ids) as { class_id: number }[]).map((l) => l.class_id) : []));
}
/** N273 c13 (chủ SP 18/12): Hoàn tác Tạm dừng / Kết thúc học mà phải mở lại lớp đã kết thúc → hỏi trước. Hàng loạt hỏi một câu cho cả lô rồi `dongYThem` câu này.
 *  N275: câu nêu đủ việc · HV · hệ quả; hai nút đúng hành động. */
export const CAU_MO_LAI_LOP = { tamDung: 'Hoàn tác Tạm dừng của {ten}? Lớp {x} đã kết thúc sẽ mở lại, {ten} về học ở lớp này.',
  ketThuc: 'Hoàn tác Kết thúc học của {ten}? Lớp {x} đã kết thúc sẽ mở lại, {ten} về học ở lớp này.' } as const;
export const NUT_MO_LAI_LOP = ['Mở lại lớp và hoàn tác', { khong: 'Để nguyên' }] as const;
/** Mã các lớp đã kết thúc mà Hoàn tác sẽ mở lại (ghi danh lần đó đóng; `tru` = lớp vốn đã kết thúc lúc đó, Hoàn tác không mở). Một câu. */
function lopSeMoLai(enrIds: readonly number[], tru: readonly number[] = []): string[] {
  if (!enrIds.length) return [];
  return (db().prepare(`SELECT DISTINCT c.id, c.code FROM enrollments e JOIN classes c ON c.id = e.class_id WHERE e.id IN (SELECT value FROM json_each(?)) AND c.status = 'finished'`)
    .all(JSON.stringify(enrIds)) as { id: number; code: string }[]).filter((l) => !tru.includes(l.id)).map((l) => l.code);
}
export function hoiMoLaiLop(studentId: number, ketThuc: boolean, ma: string[]): void {
  if (!ma.length) return;
  const ten = (db().prepare('SELECT full_name FROM students WHERE id = ?').get(studentId) as any)?.full_name ?? 'HV';
  canXacNhan(CAU_MO_LAI_LOP[ketThuc ? 'ketThuc' : 'tamDung'], { ten, x: ma.join(', ') }, NUT_MO_LAI_LOP[0], NUT_MO_LAI_LOP[1]);
}
/** Hàng loạt: lớp Hoàn tác của em này sẽ mở lại (đọc như hàm Hoàn tác; không còn hoàn tác được → [] — hàm Hoàn tác tự báo lỗi). */
export function lopMoLaiKhiHoanTac(studentId: number, ketThuc: boolean): string[] {
  if (ketThuc) { const nk = nhatKyKetThucGanNhat(studentId); return nk ? lopSeMoLai(nk.ghiDanhDong.map((e) => e.id), nk.lopDaKetThuc) : []; }
  const c = viecTrangThaiCuoi(studentId), a = c?.action === 'student.status' ? c.after : null;
  return a?.status === 'inactive' && !a.tuKetThuc && Array.isArray(a.ghiDanhDung) ? lopSeMoLai(a.ghiDanhDung) : [];
}

export function hoanTacKetThuc(p: Principal, studentId: number, o: { /** Kết thúc nối (`giuViec`) của Lộ trình mới: bỏ mốc của nó, không thêm mốc. */ boMoc?: boolean;
  /** PR-09: toast Hoàn tác — chỉ lần Kết thúc của chính người bấm (nút Hoàn tác cố định không gửi: nhóm xử lý hoàn tác cả việc người khác). */ chiCuaToi?: boolean;
  /** Việc của lần này (Đợt 40c-2): `null` = giữ nguyên (sửa một ô của lựa chọn đã lưu) · chuỗi = dừng việc tạo từ lúc đó · không gửi = từ lúc ghi lần này. */ viecTu?: string | null; } = {}) {
  const conn = db();
  const s = conn.prepare('SELECT * FROM students WHERE id = ?').get(studentId) as any;
  if (!s) throw notFound('Không tìm thấy học viên');
  const cuoi = viecTrangThaiCuoi(studentId);
  const nk = nhatKyKetThucGanNhat(studentId);
  /* N224 ⑦: nhóm xử lý Lưu trữ, hoặc CHÍNH người Kết thúc khi còn `student.edit` ở lớp mà lần đó đóng (④, lệch 10). */
  if (!coTheHoanTacKetThuc(p, studentId, nk)) throw forbidden(LY_DO_HOAN_TAC);
  /* OV-11d: Học lại rồi Hoàn tác Học lại (`rejoin_undo`) trả đúng trạng thái ngay sau Kết thúc học — vẫn hoàn tác được (Bước tiếp đổi lựa chọn). */
  if (s.status !== 'finished' || (cuoi?.action !== 'student.status' && cuoi?.action !== 'student.rejoin_undo') || !nk) throw conflict('Không còn hoàn tác được — học viên đã đổi trạng thái hoặc chuyển lớp sau lần Kết thúc học.');
  if (o.chiCuaToi && nk.actor !== p.userId) throw conflict(KHONG_PHAI_CUA_TOI);
  hoiMoLaiLop(studentId, true, lopSeMoLai(nk.ghiDanhDong.map((e) => e.id), nk.lopDaKetThuc));
  return tx(() => {
    const date = demoToday();
    /* P7 (N11): về Tạm dừng → em vẫn ở Lưu trữ đúng ngày cũ (dữ liệu trước P7 chưa ghi → hôm nay); về đang học → ra khỏi Lưu trữ. */
    const veTamDung = nk.truocStatus === 'inactive';
    if (!veTamDung) thoiHenQuayLai(p, studentId, s.hen_quay_lai);
    xetLaiHen(p.userId, { hv: [studentId] });
    conn.prepare('UPDATE students SET status = ?, finished_at = NULL, archived_at = ? WHERE id = ?')
      .run(veTamDung ? 'inactive' : 'active', veTamDung ? nk.truocArchivedAt ?? date : null, studentId);
    for (const e of nk.ghiDanhDong) {
      conn.prepare('UPDATE enrollments SET status = ?, end_kind = ? WHERE id = ?').run(e.truoc, e.truoc === 'paused' ? 'bao_luu' : null, e.id);
      const l = conn.prepare(`SELECT c.id FROM enrollments e JOIN classes c ON c.id = e.class_id WHERE e.id = ? AND c.status = 'finished'`).get(e.id) as any;
      if (l && !nk.lopDaKetThuc.includes(l.id)) moLaiLop(p, l.id, { lyDo: `Hoàn tác Kết thúc học: ${s.full_name}`, heQua: true });
    }
    const moLaiLt = nk.loTrinhDong.filter((id) => conn.prepare(`UPDATE learning_cycles SET status = 'active', ended_at = NULL WHERE id = ? AND student_id = ? AND status = 'abandoned'`).run(id, studentId).changes);
    moLaiMtLoTrinh(p.userId, moLaiLt, 'Hoàn tác Kết thúc học');   // N182 mở rộng: MT đã huỷ "Kết thúc lộ trình" về như trước
    const cs = moLaiCaseHeThongDong({ actorUserId: p.userId, studentId, reason: 'course_ended', chup: nk.dongCase, tinHieu: nk.rutTinHieu });
    if (cs.moLai.length) datLaiHanCase(studentId, date, s.finished_at ?? date);
    moLaiViecLuuTru(p.userId, studentId, nk.dongLuuTru, 'Hoàn tác Kết thúc học');
    nhacNhoTheoLoTrinh([studentId]);   // N301: Hoàn tác Lộ trình mới gỡ lộ trình lúc HV còn ở Lưu trữ — nay việc về lại
    if (o.viecTu !== null) dungTuyenLe('dung_hoc', studentId, 'Hoàn tác Kết thúc học', o.viecTu ?? nk.viecTu, p.userId);   // N177: việc dừng học giữa chừng của lần này Dừng hẳn
    /* N224 ⑦: về Tạm dừng → không mốc "Hoàn tác Kết thúc học" (mốc resume đóng sớm khoảng tạm dừng — `khoangTamDung`), gỡ mốc Kết thúc như Hoàn tác Tạm dừng. */
    if (!o.boMoc && !veTamDung) addJourney({ studentId, eventType: 'resume', eventDate: date, title: 'Hoàn tác Kết thúc học', detail: null, createdBy: p.userId });
    else if (nk.journeyId) conn.prepare(`DELETE FROM journey_events WHERE id = ? AND student_id = ? AND event_type = 'finish'`).run(nk.journeyId, studentId);
    /* PR-09 (B4-04): về Tạm dừng → nhật ký lần Kết thúc thành "đã hoàn tác" + ghi `student.finish_undo_td` (không phải việc trạng thái), như `hoanTacKetThucSangTamDung`
       → lần Tạm dừng trước lại là việc cuối: người đã Tạm dừng vẫn Hoàn tác được. */
    if (veTamDung) veLanTamDung(studentId);
    writeAudit({ actorUserId: p.userId, action: veTamDung ? 'student.finish_undo_td' : 'student.finish_undo', entityType: 'student', entityId: studentId, entityLabel: s.student_code,
      before: { status: 'finished', finishedAt: s.finished_at, archivedAt: s.archived_at }, after: { status: nk.truocStatus, archivedAt: veTamDung ? nk.truocArchivedAt ?? date : null, caseMoLai: cs.moLai, caseBoQua: cs.boQua } });
    ghiSoHocVien([studentId]);   // SỔ NGHĨA VỤ: em đang học tại hạn đổi theo trạng thái
    const canhBao = nk.henBo ? traHenKetThuc(p, studentId, nk.henBo, (id) => duocHuyLenh(p, id)) : undefined;
    return { ...(conn.prepare('SELECT * FROM students WHERE id = ?').get(studentId) as any), ...(canhBao === undefined ? {} : { canhBao }) };
  });
}

/**
 * HOTFIX-MO-KHOA (chủ SP 07/11): em Kết thúc học (Lưu trữ) → Tạm dừng THẲNG, không bắt hoàn tác trước — Bước tiếp đổi "Kết thúc học" sang "Tạm dừng" khi
 * hoàn tác chính xác không còn được. Em vẫn ở Lưu trữ (giữ ngày cũ), ghi danh lần Kết thúc học đóng (không có nhật ký: ghi danh `completed` mới nhất) về `paused`;
 * lộ trình / Case giữ như lúc Kết thúc. Sau đó Quay lại học như mọi em Tạm dừng. Cùng quyền Tạm dừng; nơi gọi mở giao dịch.
 */
export function ketThucSangTamDung(p: Principal, studentId: number, date: string, reason: string, o: { buocTiep?: boolean } = {}) {
  if (!nhomXuLy(p, studentId)) require_(p, PERMISSIONS.STUDENT_EDIT, { studentId });   // N224: cùng quyền đổi trạng thái (`quyenTrangThai`)
  const conn = db();
  const s = conn.prepare('SELECT * FROM students WHERE id = ?').get(studentId) as any;
  if (!s) throw notFound('Không tìm thấy học viên');
  if (s.status !== 'finished') return s;
  const nk = nhatKyKetThucGanNhat(studentId);
  const ids = nk?.ghiDanhDong.map((x) => x.id)
    ?? (conn.prepare(`SELECT id FROM enrollments WHERE student_id = ? AND status = 'completed' ORDER BY id DESC LIMIT 1`).all(studentId) as any[]).map((r) => r.id as number);
  const archivedAt = s.archived_at ?? date;
  /* N224: kiểu kết thúc cũ của từng ghi danh — Hoàn tác (`hoanTacTamDung` › `tuKetThuc`) trả đúng. */
  const endKindCu = ids.length ? Object.fromEntries((conn.prepare(`SELECT id, end_kind FROM enrollments WHERE id IN (${ids.map(() => '?').join(',')})`).all(...ids) as any[]).map((r) => [r.id, r.end_kind ?? null])) : {};
  conn.prepare(`UPDATE students SET status = 'inactive', finished_at = NULL, archived_at = ? WHERE id = ?`).run(archivedAt, studentId);
  for (const id of ids) conn.prepare(`UPDATE enrollments SET status = 'paused', end_kind = 'bao_luu' WHERE id = ? AND student_id = ? AND status = 'completed'`).run(id, studentId);
  const journeyId = addJourney({ studentId, eventType: 'pause', eventDate: date, title: 'Tạm dừng học', detail: reason, createdBy: p.userId });
  writeAudit({ actorUserId: p.userId, action: 'student.status', entityType: 'student', entityId: studentId, entityLabel: s.student_code,
    before: { status: 'finished', finishedAt: s.finished_at ?? null, archivedAt: s.archived_at ?? null }, after: { status: 'inactive', date, reason, archivedAt, ghiDanhDung: ids, journeyId, tuKetThuc: true, endKindCu, ...(o.buocTiep ? { buocTiep: true } : {}) } });
  ghiSoHocVien([studentId]);   // N203 (C): mọi đường gọi (cả Bước tiếp sau thi) — trước chỉ nơi gọi ở setStudentStatus ghi
  return conn.prepare('SELECT * FROM students WHERE id = ?').get(studentId);
}

/**
 * HOÀN TÁC TẠM DỪNG (OV-11d, HV-21) — bấm nhầm Tạm dừng: trả NGUYÊN TRẠNG (em đang học, đúng ghi danh lần đó dừng, bỏ mốc "Tạm dừng học" của lần đó),
 * KHÔNG tính lại hạn Case / Ý thức (khác Quay lại học — hạn chưa từng dừng). Chỉ khi Tạm dừng vẫn là việc trạng thái CUỐI. Ai Tạm dừng được thì Hoàn tác được.
 * Lớp tự đóng vì lần dừng đó (em là người cuối) thì mở lại.
 */
export function hoanTacTamDung(p: Principal, studentId: number, o: { /** PR-09: toast Hoàn tác — chỉ lần Tạm dừng của chính người bấm. */ chiCuaToi?: boolean;
  /** Việc của lần này (Đợt 40c-2): `null` = giữ nguyên (sửa một ô của lựa chọn đã lưu) · chuỗi = dừng việc tạo từ lúc đó · không gửi = từ lúc ghi lần này. */ viecTu?: string | null; } = {}) {
  const conn = db();
  docTruocGhi(docChoTrangThai(studentId));   // Đợt 28a
  const s = docEm(studentId);
  if (!s) throw notFound('Không tìm thấy học viên');
  const cuoi = viecTrangThaiCuoi(studentId);
  /* N224 ⑦: nhóm xử lý, hoặc chính người Tạm dừng (còn `student.edit`) — cùng hàm cờ nút Hoàn tác cố định. */
  if (!quyenHoanTac(p, studentId, 'tam_dung', cuoi ?? { action: '', actor: null, after: null }, () => [])) throw forbidden(LY_DO_HOAN_TAC);
  if (o.chiCuaToi && cuoi?.actor !== p.userId) throw conflict(KHONG_PHAI_CUA_TOI);
  if (s.status === 'inactive' && cuoi?.action === 'student.status' && cuoi.after?.tuKetThuc) return hoanTacKetThucSangTamDung(p, s, cuoi);   // N224: TD ↔ KT có Hoàn tác
  if (s.status !== 'inactive' || cuoi?.action !== 'student.status' || cuoi.after?.status !== 'inactive' || cuoi.before?.status !== 'active' || !Array.isArray(cuoi.after?.ghiDanhDung)) {
    throw conflict('Không còn hoàn tác được — học viên đã đổi trạng thái sau lần Tạm dừng.');
  }
  const { ghiDanhDung, journeyId, dongLuuTru } = cuoi.after as { ghiDanhDung: number[]; journeyId?: number; dongLuuTru?: DongLuuTru };
  hoiMoLaiLop(studentId, false, lopSeMoLai(ghiDanhDung));
  return tx(() => {
    thoiHenQuayLai(p, studentId, s.hen_quay_lai);
    xetLaiHen(p.userId, { hv: [studentId] });
    conn.prepare(`UPDATE students SET status = 'active', archived_at = NULL WHERE id = ?`).run(studentId);   // P7 (E10): Tạm dừng nay vào Lưu trữ — Hoàn tác ra khỏi Lưu trữ
    for (const id of ghiDanhDung) {
      conn.prepare(`UPDATE enrollments SET status = 'active', end_kind = NULL WHERE id = ? AND student_id = ? AND status = 'paused'`).run(id, studentId);
      const l = conn.prepare(`SELECT c.id FROM enrollments e JOIN classes c ON c.id = e.class_id WHERE e.id = ? AND c.status = 'finished'`).get(id) as any;
      if (l) moLaiLop(p, l.id, { lyDo: `Hoàn tác Tạm dừng: ${s.full_name}`, heQua: true });
    }
    if (journeyId) conn.prepare(`DELETE FROM journey_events WHERE id = ? AND student_id = ? AND event_type = 'pause'`).run(journeyId, studentId);
    moLaiViecLuuTru(p.userId, studentId, dongLuuTru);   // Lưu trữ (26/11): việc lần Tạm dừng này đóng mở lại đúng như cũ
    /* Rà #2219 P2-2: em Tạm dừng trước luật mới — migrate LUU-TRU-DONG đóng việc sau lần dừng này (nhật ký riêng) → trả cùng lúc, đánh dấu đã trả. */
    for (const h of conn.prepare(`SELECT id AS id, after_json AS sau FROM audit_logs WHERE entity_type = 'student' AND entity_id = ? AND action = 'student.luu_tru_dong'
        AND id > (SELECT MAX(id) FROM audit_logs WHERE entity_type = 'student' AND entity_id = ? AND action = 'student.status')`).all(studentId, studentId) as any[]) {
      moLaiViecLuuTru(p.userId, studentId, JSON.parse(h.sau)?.dongLuuTru);
      conn.prepare(`UPDATE audit_logs SET action = 'student.luu_tru_dong_khoi_phuc' WHERE id = ?`).run(h.id);
    }
    ghiNhatKy({ actorUserId: p.userId, action: 'student.pause_undo', entityType: 'student', entityId: studentId, entityLabel: s.student_code,
      before: { status: 'inactive', ...cuoi.after }, after: { status: 'active' } });
    if (o.viecTu !== null) dungTuyenLe('tam_dung', studentId, 'Hoàn tác Tạm dừng', o.viecTu ?? cuoi.after?.viecLuc ?? cuoi.luc, p.userId);   // S3 L34
    ghiSoHocVien([studentId]);   // SỔ NGHĨA VỤ: em ra khỏi Lưu trữ — ô của em tính lại (rà #2217 P2-2)
    return conn.prepare('SELECT * FROM students WHERE id = ?').get(studentId);
  });
}

/**
 * N224: HOÀN TÁC Kết thúc học → Tạm dừng (`ketThucSangTamDung`) — em về Kết thúc học + Lưu trữ đúng ngày cũ, ghi danh về `completed` (kiểu kết thúc cũ), bỏ mốc "Tạm dừng học".
 * Nhật ký lần đổi đánh dấu đã hoàn tác (`student.status_hoan_tac`) → lần Kết thúc học trước đó lại là việc trạng thái cuối (Học lại / Hoàn tác Kết thúc dùng lại nhật ký của nó).
 */
function hoanTacKetThucSangTamDung(p: Principal, s: any, cuoi: { before: any; after: any; luc: string }) {
  const conn = db();
  const a = cuoi.after as { ghiDanhDung: number[]; journeyId?: number; endKindCu?: Record<string, string | null> };
  return tx(() => {
    conn.prepare(`UPDATE students SET status = 'finished', finished_at = ?, archived_at = ? WHERE id = ?`).run(cuoi.before?.finishedAt ?? null, cuoi.before?.archivedAt ?? s.archived_at, s.id);
    for (const id of a.ghiDanhDung ?? []) {
      conn.prepare(`UPDATE enrollments SET status = 'completed', end_kind = ? WHERE id = ? AND student_id = ? AND status = 'paused'`).run(a.endKindCu?.[id] ?? 'ket_thuc', id, s.id);
    }
    if (a.journeyId) conn.prepare(`DELETE FROM journey_events WHERE id = ? AND student_id = ? AND event_type = 'pause'`).run(a.journeyId, s.id);
    dungTuyenLe('tam_dung', s.id, 'Hoàn tác Tạm dừng', cuoi.luc, p.userId);   // rà PTA #2939 ⑥: như `hoanTacTamDung` — việc Tạm dừng của lần này Dừng hẳn
    const r = conn.prepare(`SELECT id FROM audit_logs WHERE entity_type = 'student' AND entity_id = ? AND action = 'student.status' ORDER BY id DESC LIMIT 1`).get(s.id) as any;
    conn.prepare(`UPDATE audit_logs SET action = 'student.status_hoan_tac' WHERE id = ?`).run(r.id);
    writeAudit({ actorUserId: p.userId, action: 'student.ket_thuc_sang_td_undo', entityType: 'student', entityId: s.id, entityLabel: s.student_code,
      before: { status: 'inactive' }, after: { status: 'finished', finishedAt: cuoi.before?.finishedAt ?? null, archivedAt: cuoi.before?.archivedAt ?? null } });
    ghiSoHocVien([s.id]);
    return conn.prepare('SELECT * FROM students WHERE id = ?').get(s.id);
  });
}

/**
 * HOÀN TÁC QUAY LẠI HỌC (P7, N11 — Lưu trữ › Quay lại học về lớp cũ, toast 10 s): trả em về Tạm dừng + Lưu trữ đúng ngày lưu trữ cũ, ghi danh về `paused`,
 * bỏ mốc "Quay lại học" của lần đó. Chỉ khi Quay lại học vẫn là việc trạng thái CUỐI. Ai Quay lại học được thì Hoàn tác được.
 */
/**
 * TRONG tx, cuối mọi đường Hoàn tác Quay lại học đưa HV về Tạm dừng: việc SINH SAU lần quay lại đóng như lúc Tạm dừng (N203; nhật ký riêng giữ id, không lẫn với việc của lần Tạm dừng)
 * và lần Tạm dừng lại là việc trạng thái cuối (`veLanTamDung`). `caseDaVe`: lần quay lại trước Đợt 62 đã lấy Case ra khỏi Thùng rác, nhật ký lần Tạm dừng không trả được nữa
 * → giữ cách cũ (không Hoàn tác Tạm dừng tiếp).
 */
export function ghiVeTamDung(p: Principal, s: { id: number; student_code: string }, archivedAt: string | null, caseDaVe = false): void {
  const dongLuuTru = dongViecLuuTru(p.userId, s.id, demoToday(), 'luu_tru', false);
  if (!caseDaVe) veLanTamDung(s.id);
  writeAudit({ actorUserId: p.userId, action: caseDaVe ? 'student.resume_undo' : 'student.resume_undo_td', entityType: 'student', entityId: s.id, entityLabel: s.student_code,
    before: { status: 'active' }, after: { status: 'inactive', archivedAt, dongLuuTru } });
}
/** TRONG tx: gỡ một lần Quay lại học (`lan` = dòng nhật ký của nó), HV về đúng lần Tạm dừng trước. */
function goLanQuayLai(p: Principal, s: { id: number; student_code: string }, lan: Pick<ViecCuoi, 'before' | 'after' | 'luc'>): void {
  const conn = db(), archivedCu = (lan.before?.archivedAt ?? null) as string | null;
  conn.prepare(`UPDATE students SET status = 'inactive', archived_at = ? WHERE id = ?`).run(archivedCu ?? demoToday(), s.id);
  conn.prepare(`UPDATE enrollments SET status = 'paused', end_kind = 'bao_luu' WHERE student_id = ? AND status = 'active'`).run(s.id);
  if (lan.after?.journeyId) conn.prepare(`DELETE FROM journey_events WHERE id = ? AND student_id = ? AND event_type = 'resume'`).run(lan.after.journeyId, s.id);
  traLichSauNghi(p.userId, lan.after?.dichLich);   // N198 ⑧
  ghiHanDoi(lan.after?.hanDoi ?? [], true);   // Đợt 39b-3: chỉ nhật ký trước Đợt 62 có
  traHanChot(lan.after?.hanVp);
  if (lan.after?.lenhBo) traQuyetDinhNghi(lan.after.lenhBo, p.userId);
  dungTuyenLe('quay_lai', s.id, 'Hoàn tác Quay lại học', lan.luc, p.userId);   // S3 L34; trước `ghiVeTamDung` để thu cả tin của việc
  ghiVeTamDung(p, s, archivedCu, !!lan.after?.caseVe);
  ghiSoHocVien([s.id]);   // SỔ NGHĨA VỤ: em về Lưu trữ (rà #2217 P2-2)
}
/** TRONG tx: Hoàn tác Lộ trình mới chọn lúc HV Tạm dừng (Bước tiếp) → gỡ lần Quay lại học mà lựa chọn đó đã ghi. */
export function goQuayLaiCuaBuocTiep(p: Principal, studentId: number): void {
  const conn = db();
  const r = conn.prepare(`SELECT before_json AS b, after_json AS a, created_at AS luc FROM audit_logs WHERE entity_type = 'student' AND entity_id = ? AND action = 'student.status'
      AND json_extract(after_json, '$.status') = 'active' ORDER BY id DESC LIMIT 1`).get(studentId) as { b: string; a: string; luc: string };
  goLanQuayLai(p, conn.prepare('SELECT id, student_code FROM students WHERE id = ?').get(studentId) as any, { before: JSON.parse(r.b), after: JSON.parse(r.a), luc: r.luc });
}
export function hoanTacQuayLai(p: Principal, studentId: number) {
  /* N224 ⑥: Quay lại học bằng Học lại (em Kết thúc · Lộ trình mới) → gỡ Học lại; em vốn Tạm dừng (Kết thúc nối trước) → gỡ nốt Kết thúc, về Tạm dừng như cũ. */
  const cuoi0 = viecTrangThaiCuoi(studentId);
  const hen = henBoKhiQuayLai(studentId);   // rà #2939 ⑩-3: đọc TRƯỚC khi Hoàn tác ghi dòng trạng thái mới
  if (cuoi0?.action === 'student.rejoin') {
    /* Rà PTA #2939 ①: chỉ Học lại do CHÍNH Quay lại học tạo (`quayLai`) — Học lại của Bước tiếp / hàng loạt hoàn tác ở đó (có gỡ phần riêng của chúng). */
    if (!cuoi0.after?.quayLai) throw conflict('Lần học lại này không làm từ Quay lại học — hoàn tác ở Bước tiếp hoặc Hàng loạt.');
    if (!quyenHoanTac(p, studentId, 'quay_lai', cuoi0, () => [])) throw forbidden(LY_DO_HOAN_TAC);   // N224 ⑦: GV chỉ gỡ lần mình làm
    return tx(() => { traThiMonQuayLai(p, studentId); const kq = trongTraHenQuayLai(hen, () => hoanTacHocLai(p, studentId, { daKiem: !nhomXuLy(p, studentId) })); traHenQuayLai(p, studentId, hen); return kq; });   // ⑧: Thi tiếp / môn trước
  }
  if (!quyenHoanTac(p, studentId, 'quay_lai', cuoi0 ?? { action: '', actor: null, after: null }, () => [])) throw forbidden(LY_DO_HOAN_TAC);   // N224 ⑦
  const conn = db();
  const s = conn.prepare('SELECT * FROM students WHERE id = ?').get(studentId) as any;
  if (!s) throw notFound('Không tìm thấy học viên');
  const cuoi = viecTrangThaiCuoi(studentId);
  if (s.status !== 'active' || cuoi?.action !== 'student.status' || cuoi.after?.status !== 'active' || cuoi.before?.status !== 'inactive') {
    throw conflict('Không còn hoàn tác được — học viên đã đổi trạng thái sau lần Quay lại học.');
  }
  return tx(() => {
    traThiMonQuayLai(p, studentId);   // N224 ⑧: lộ trình còn mở — trả Thi tiếp / môn trước khi về Lưu trữ
    trongTraHenQuayLai(hen, () => goLanQuayLai(p, s, cuoi));
    traHenQuayLai(p, studentId, hen);
    return conn.prepare('SELECT * FROM students WHERE id = ?').get(studentId);
  });
}

/** N224 ⑩ (rà #2939 ③): hẹn mà lần Quay lại học ngay đã bỏ — dòng `student.hen_quay_lai` (`_hen`) ghi SAU dòng trạng thái cuối của lần đó. */
function henBoKhiQuayLai(studentId: number): string | null {
  const r = db().prepare(`SELECT after_json FROM audit_logs WHERE entity_type = 'student' AND entity_id = ? AND action = 'student.hen_quay_lai'
    AND id > (SELECT COALESCE(MAX(id), 0) FROM audit_logs WHERE entity_type = 'student' AND entity_id = ? AND action IN (${HANH_DONG_TRANG_THAI})) ORDER BY id DESC LIMIT 1`).get(studentId, studentId) as any;
  return (r ? JSON.parse(r.after_json)?._hen : null) ?? null;
}
/** Tuần của hẹn trả lại được (còn sau tuần này). */
function tuanTraHen(j: string | null): string | null {
  const tuan = j ? (JSON.parse(j) as { tuan?: string }).tuan : null, homNay = demoToday();
  return tuan && tuan !== homNay && tuanHopLe(tuan, homNay) ? tuan : null;
}
/** Hẹn cũ sẽ trở lại → gỡ lần quay lại học mà giữ việc của hẹn. */
function trongTraHenQuayLai<T>(j: string | null, fn: () => T): T {
  const h = tuanTraHen(j) ? (JSON.parse(j!) as { viecHen?: ViecHen }).viecHen : null;
  return h && !h.huy ? trongTraHen(h, fn) : fn();
}
/** Hoàn tác Quay lại học: HV về Lưu trữ → hẹn cũ trở lại nếu tuần hẹn còn sau tuần này (tới / qua rồi → bỏ, mở hộp hẹn lại). */
export function traHenQuayLai(p: Principal, studentId: number, j: string | null) {
  const tuan = tuanTraHen(j);
  if (!j || !tuan) return;
  if (!db().prepare(`UPDATE students SET hen_quay_lai_tuan = ?, hen_quay_lai = ? WHERE id = ? AND status IN ('inactive', 'finished')`).run(tuan, j, studentId).changes) return;
  const sau = viecKhiTraHen(p, studentId, j, tuan);
  if (sau !== j) db().prepare('UPDATE students SET hen_quay_lai = ? WHERE id = ?').run(sau, studentId);
  writeAudit({ actorUserId: p.userId, action: 'student.hen_quay_lai', entityType: 'student', entityId: studentId, before: { henQuayLai: null }, after: { henQuayLai: tuan, _nguon: 'Hoàn tác' } });
}

const COT_THI = ['exam_month', 'exam_date', 'exam_period_id'] as const;
const lichThiCua = (id: number): Record<string, unknown> => db().prepare(`SELECT ${COT_THI.join(', ')} FROM learning_cycles WHERE id = ?`).get(id) as any;
/**
 * N224 ⑧ (chủ SP 15/12): Quay lại học › Học tiếp — "Thi tiếp" (ngày / tháng) + Kỹ năng học áp vào lộ trình đang chạy, như Học tiếp ở Bước tiếp (`updateCycle` +
 * `apMonDangKy`, môn chỉ lộ trình FT). Ghi dòng `student.quay_lai_lich` (giá trị cũ / mới) SAU dòng trạng thái — Hoàn tác đọc dòng này (`traThiMonQuayLai`).
 */
export function apThiMonQuayLai(p: Principal, studentId: number, thiTiep: string | null, mon: string | null | undefined) {
  if (!thiTiep && mon === undefined) return;
  const conn = db();
  const c = conn.prepare(`SELECT id, route, mon_dang_ky FROM learning_cycles WHERE student_id = ? AND status = 'active' ORDER BY seq DESC LIMIT 1`).get(studentId) as any;
  if (!c) return;
  const q = nhomXuLy(p, studentId) ? quyenTamXuLy(p, studentId) : p;
  const ghi: Record<string, unknown> = { cycleId: c.id };
  if (thiTiep) { ghi.thiCu = lichThiCua(c.id); updateCycle(q, c.id, { examDate: thiTiep }); ghi.thiMoi = lichThiCua(c.id); }
  if (mon !== undefined && c.route && mon !== (c.mon_dang_ky ?? null)) {
    ghi.monCu = c.mon_dang_ky ?? null; ghi.monMoi = mon;
    const tm = apMonDangKy(q, c.id, (mon ? JSON.parse(mon) : null) as MonVao);
    if (tm.chupCase) ghi.dongCaseMon = tm.chupCase;   // Case môn bỏ đóng lần này — Hoàn tác mở lại
  }
  if (Object.keys(ghi).length > 1) writeAudit({ actorUserId: p.userId, action: 'student.quay_lai_lich', entityType: 'student', entityId: studentId, after: ghi });
}
/** N224 ⑧: Hoàn tác Quay lại học — trả lịch thi / môn mà lần đó đặt, CHỈ khi vẫn là giá trị lần đó đặt (người khác đã sửa sau → giữ). Gọi khi lộ trình còn mở. */
function traThiMonQuayLai(p: Principal, studentId: number) {
  const conn = db();
  const r = conn.prepare(`SELECT after_json FROM audit_logs WHERE entity_type = 'student' AND entity_id = ? AND action = 'student.quay_lai_lich'
    AND id > (SELECT COALESCE(MAX(id), 0) FROM audit_logs WHERE entity_type = 'student' AND entity_id = ? AND action IN (${HANH_DONG_TRANG_THAI})) ORDER BY id DESC LIMIT 1`).get(studentId, studentId) as any;
  if (!r) return;
  const g = JSON.parse(r.after_json);
  const c = conn.prepare(`SELECT id, status, mon_dang_ky, ${COT_THI.join(', ')} FROM learning_cycles WHERE id = ?`).get(g.cycleId) as any;
  if (!c) return;
  if (g.thiMoi && COT_THI.every((k) => (c[k] ?? null) === (g.thiMoi[k] ?? null))) {
    conn.prepare(`UPDATE learning_cycles SET ${COT_THI.map((k) => `${k} = ?`).join(', ')} WHERE id = ?`).run(...COT_THI.map((k) => g.thiCu?.[k] ?? null), c.id);
    henDienMoc({ hv: [studentId] });   // mốc PA quy chế "đến lúc thi" tính lại (như updateCycle)
  }
  if (g.monCu !== undefined && c.status === 'active' && (c.mon_dang_ky ?? null) === (g.monMoi ?? null)) {
    apMonDangKy(nhomXuLy(p, studentId) ? quyenTamXuLy(p, studentId) : p, c.id, (g.monCu ? JSON.parse(g.monCu) : null) as MonVao);
    if (g.dongCaseMon?.chup?.length) moLaiCaseHeThongDong({ actorUserId: p.userId, studentId, reason: 'khong_con_hoc_mon', chup: g.dongCaseMon.chup, tinHieu: g.dongCaseMon.tinHieu, lyDo: 'Hoàn tác Quay lại học' });
  }
}

/* OV-13q: `coQuyenBuocTiep` chuyển sang permissions.ts (thiThat.ts dùng — tránh vòng import thiThat → students → buocTiep → thiThat). */
import { coQuyenBuocTiep, grantPhiaTvv } from '../permissions.ts';
import { dongBaoPhLuuTru, dongViecLuuTru, moLaiViecLuuTru, type DongLuuTru } from './dongLuuTru.ts';
import { dichLichSauNghi, traLichSauNghi, type DichLich } from '../fasttrack/dichLichNghi.ts';
import { duocGiao, ghiNguoiLam, truongDaLam } from '../worklist/khungViec.ts';
import { truongGiaoLoTrinh, updateCycle } from '../fasttrack/cycles.ts';
import { apMonDangKy } from '../fasttrack/monDangKy.ts';
import { henDienMoc } from '../cases/sosAuto.ts';
import type { MonVao } from '../../../shared/domain/index.ts';
export { coQuyenBuocTiep };

/** GET /students/:id/hoc-lai/lop-dich — lớp cũ + lộ trình sẽ chạy tiếp (hay mở mới) + lớp ĐANG hoạt động để chọn "Sang lớp mới" (panel Học lại). Quản lý / Quản trị của học viên;
 * N224: nhóm xử lý Lưu trữ (cùng cổng `hocLai`); không có `cycle.edit` → chỉ lớp chi nhánh của vai. */
export function lopChoHocLai(p: Principal, studentId: number, /** N499 ②: GVCN chọn bước tiếp cho HV của lớp mình — chi nhánh HV (`cnGvcnChon`). */ cnGvcn: number | null = null) {
  if (cnGvcn === null && !nhomXuLy(p, studentId)) throw forbidden('Chỉ người xử lý Lưu trữ cho học viên học lại được.');   // N224: một cổng với `hocLai` (lệch 14)
  const conn = db();
  /* OV-11d (HV-6): em còn ghi danh (Bước tiếp sau lộ trình đã đóng) — lớp cũ = lớp đang giữ; máy chủ Kết thúc học rồi Học lại cùng giao dịch, lộ trình MỚI. */
  const conHoc = (conn.prepare('SELECT status FROM students WHERE id = ?').get(studentId) as any)?.status !== 'finished';
  const nk = conHoc ? null : nhatKyKetThucGanNhat(studentId);
  const dong = conn.prepare(
    `SELECT e.id, e.class_id, e.ended_at, c.code, c.status AS class_status, c.programme_code, c.route, c.is_fast_track FROM enrollments e JOIN classes c ON c.id = e.class_id
      WHERE e.student_id = ? AND e.status IN (${conHoc ? "'active', 'paused'" : "'completed'"}) ORDER BY e.id DESC`,
  ).all(studentId) as any[];
  const khoi = conHoc ? dong.slice(0, 1) : nk ? dong.filter((e) => nk.ghiDanhDong.some((x) => x.id === e.id)) : dong.some((e) => e.ended_at == null) ? dong.filter((e) => e.ended_at == null) : dong.slice(0, 1);
  const enr = khoi[0] ?? null;
  const dongBoi = conHoc ? [] : (nk && nk.loTrinhDong.length
    ? conn.prepare(`SELECT * FROM learning_cycles WHERE student_id = ? AND status = 'abandoned' AND id IN (${nk.loTrinhDong.map(() => '?').join(',')}) ORDER BY seq DESC`).all(studentId, ...nk.loTrinhDong)
    : nk ? [] : conn.prepare(`SELECT * FROM learning_cycles WHERE student_id = ? AND status = 'abandoned' ORDER BY seq DESC LIMIT 1`).all(studentId)) as any[];
  /* OV-12a: TVV (không `cycle.edit`) chỉ thấy lớp chi nhánh của vai TVV — cùng phạm vi `chonBuocTiep` cho Học tiếp. */
  const ds = danhSachLopDich(enr?.class_id ?? -1, true);
  const cnTvv = can(p, PERMISSIONS.CYCLE_EDIT, { studentId }) ? null
    : new Set(p.grants.filter((g) => grantPhiaTvv(g) || g.roleKey === 'office_admin').map((g) => g.branchId).concat(cnGvcn ?? []));   // N52: CX như TVV · N224: Admin theo chi nhánh mình
  const dsLop = cnTvv ? { ...ds, lop: ds.lop.filter((l) => cnTvv.has(null) || cnTvv.has(l.chiNhanhId)) } : ds;
  return {
    conHoc,
    lopCu: enr ? { id: enr.class_id as number, code: enr.code as string, daKetThuc: enr.class_status === 'finished', ft: !!enr.is_fast_track } : null,
    /** `chayTiep`: lộ trình bị Kết thúc học đóng chạy tiếp; không có (đã đóng bằng Kết luận) thì Học lại về lớp cũ mở lộ trình MỚI — tên là của lộ trình đó. */
    /* `target`: Target của lộ trình gần nhất ("6.5 KCK" / 'KCK' = có dấu KCK, '' = chưa có) — Học lại FT → FT máy chủ GIỮ Target này, web điền sẵn chứ không bắt nhập lại. */
    loTrinh: { chayTiep: dongBoi.length > 0, ten: tenLoTrinh(dongBoi[0]) ?? tenLoTrinh(enr), target: targetCu(studentId, dongBoi[0]) },
    ...dsLop,
  };
}

/**
 * LƯU TRỮ HỌC VIÊN — QUẢN LÝ BẤM (RB-9, quyết định 4.17 ngày 22/09/2026), và từ PR-XOA (24/09) em thôi học TỰ vào Lưu trữ ngay lúc
 * `setStudentStatus(…, 'finished')`. Nút này còn dùng khi QL đã "Bỏ lưu trữ" rồi muốn lưu trữ lại.
 *
 * Không có tác vụ ngầm "sau N ngày tự lưu trữ" (hàm `archiveDueStudents` cũ đã gỡ — nó chưa từng được gọi ở đâu ngoài phép kiểm).
 * Lưu trữ chỉ ẩn khỏi danh sách mặc định: không đổi trạng thái, không xoá dữ liệu, không đóng việc còn dở. Chỉ em đã kết thúc học.
 */
export function archiveStudent(p: Principal, studentId: number) {
  require_(p, PERMISSIONS.CYCLE_EDIT, { studentId }, 'Chỉ Head mới lưu trữ được học viên.');
  const conn = db();
  const s = conn.prepare('SELECT * FROM students WHERE id = ?').get(studentId) as any;
  if (!s) throw notFound('Không tìm thấy học viên');
  if (s.status !== 'finished') throw badRequest('Chỉ lưu trữ được học viên đã kết thúc học.');
  if (s.archived_at) return s;
  const on = demoToday();
  conn.prepare('UPDATE students SET archived_at = ? WHERE id = ?').run(on, studentId);
  writeAudit({ actorUserId: p.userId, action: 'student.archive', entityType: 'student', entityId: studentId,
    entityLabel: s.student_code, before: { archivedAt: null }, after: { archivedAt: on } });
  return conn.prepare('SELECT * FROM students WHERE id = ?').get(studentId);
}

export function unarchiveStudent(p: Principal, studentId: number) {
  require_(p, PERMISSIONS.CYCLE_EDIT, { studentId }, 'Chỉ Head mới bỏ lưu trữ được học viên.');
  const conn = db();
  const s = conn.prepare('SELECT * FROM students WHERE id = ?').get(studentId) as any;
  if (!s) throw notFound('Không tìm thấy học viên');
  if (!s.archived_at) return s;
  conn.prepare('UPDATE students SET archived_at = NULL WHERE id = ?').run(studentId);
  writeAudit({ actorUserId: p.userId, action: 'student.unarchive', entityType: 'student', entityId: studentId,
    entityLabel: s.student_code, before: { archivedAt: s.archived_at }, after: { archivedAt: null } });
  return conn.prepare('SELECT * FROM students WHERE id = ?').get(studentId);
}

/**
 * Kiểm ở biên (PR-NHAP): họ tên không rỗng, ngày sinh có thật và không sau hôm nay (trống → NULL, OV-11d), email trống → NULL, có gõ thì đúng dạng (T8, PR-OV2c). Trả bản đã chuẩn
 * hoá; sai → 400. Chung cho `updateStudent` và Sửa cả lớp (PR-SL, kiểm trước khi ghi).
 */
export function chuanHoaSuaHoSo(patch: any) {
  patch = { ...patch };
  kiemKieuO(patch, ['fullName', 'dob', 'email', 'consultantName', 'note', 'phone', 'parentName', 'parentRelation', 'parentPhone'], ['consultantUserId'],
    (k) => ({ fullName: 'Họ tên', dob: 'Ngày sinh', email: 'Email', consultantName: 'Tư vấn viên', note: 'Ghi chú', consultantUserId: 'TVV', ...NHAN_LIEN_HE } as Record<string, string>)[k] ?? k);
  if (patch.fullName !== undefined) {
    patch.fullName = String(patch.fullName ?? '').trim();
    if (!patch.fullName) throw badRequest('Họ tên không được trống.');
  }
  if (patch.dob !== undefined) {
    const d = docNgayNhap(patch.dob, demoToday(), { toiThieu: NGAY_SINH_TOI_THIEU, toiDa: demoToday() });
    if (d.loi) throw badRequest('Ngày sinh: ' + d.loi);
    patch.dob = d.iso ?? null;   // OV-11d (Q3 chủ SP 14/10): không bắt buộc — trống = NULL (em thiếu nằm ở "Thiếu thông tin" để TVV cập nhật)
  }
  if (patch.email !== undefined) {
    const e = docEmail(patch.email);
    if (e.loi) throw badRequest('Email: ' + e.loi);
    patch.email = e.email;
  }
  /* OV-10b: liên hệ không bắt buộc — trống = xoá; câu lỗi không lặp lại số đã gõ (dữ liệu cá nhân). */
  for (const k of ['phone', 'parentPhone'] as const) {
    if (patch[k] === undefined) continue;
    const d = docSoDienThoai(patch[k]);
    if (d.loi) throw badRequest(`${NHAN_LIEN_HE[k]}: ${d.loi}.`);
    patch[k] = d.sdt;
  }
  for (const k of ['parentName', 'parentRelation'] as const) if (patch[k] !== undefined) patch[k] = chuTuDo(patch[k], NHAN_LIEN_HE[k], LIEN_HE_TOI_DA[k]);
  if (patch.consultantUserId !== undefined && patch.consultantUserId !== null) {
    const id = Number(patch.consultantUserId);
    if (!Number.isInteger(id) || !laTvvHoatDong(id)) throw badRequest('TVV: chọn một tài khoản Tư vấn viên đang hoạt động.');
    patch.consultantUserId = id;
  }
  return patch;
}

export const CHAN_LIEN_HE = 'Chỉ Head, TVV hoặc CX sửa được thông tin liên hệ — báo TVV / Head cập nhật.';
/** Cột `students` của từng ô Liên hệ. */
const COT_LIEN_HE = { phone: 'phone', parentName: 'parent_name', parentRelation: 'parent_relation', parentPhone: 'parent_phone' } as const;

/**
 * QUYEN-LIEN-HE (luật chủ SP 13/10, rà sâu #729): ô Liên hệ (SĐT em, tên / quan hệ / SĐT phụ huynh) chỉ QL, Quản trị, TVV, CX, Admin đổi được
 * (`coONhapLienHe` — cùng hàm web ẩn ô). GV gửi thẳng API mà ĐỔI giá trị → 403; gửi lại nguyên giá trị (sau chuẩn hoá) không chặn.
 * `vao` = patch gửi lên (chưa chuẩn hoá), `s` = dòng `students`. Một cửa cho mọi đường ghi: PATCH hồ sơ (`updateStudent`) · Sửa cả lớp (xem trước + lưu).
 */
export function chanDoiLienHe(p: Principal, vao: Record<string, unknown> | null | undefined, s: Record<string, any>): void {
  const doi = TRUONG_LIEN_HE.some((k) => {
    if (vao?.[k] === undefined) return false;
    let moi: unknown;
    try { moi = chuanHoaSuaHoSo({ [k]: vao[k] })[k]; } catch { moi = Symbol('sai'); }   // sai định dạng vẫn là đổi
    return (moi ?? null) !== (s[COT_LIEN_HE[k]] ?? null);
  });
  /* QUYEN-THEO-CN (chủ SP 02/11): vai có quyền liên hệ phải ở CHI NHÁNH CỦA EM (`vaiVoiEm` ⊆ `roleKeys`, cả khi đổi góc nhìn) — chỉ đọc chi nhánh khi thật sự đổi. */
  if (doi && !coONhapLienHe(vaiVoiEm(p, s.id))) throw loi(403, CHAN_LIEN_HE);
}

/** PR-OV2b: tài khoản vai TVV còn hoạt động (đã duyệt, chưa xoá, vai chưa gỡ). */
export const TVV_SQL = `SELECT u.id, u.full_name, ur.branch_id, b.name AS cn FROM users u
  JOIN user_roles ur ON ur.user_id = u.id AND ur.status = 'active' JOIN roles r ON r.id = ur.role_id AND r.key = 'consultant'
  LEFT JOIN branches b ON b.id = ur.branch_id
  WHERE u.status = 'active' AND u.approval_state = 'approved'`;
const laTvvHoatDong = (id: number) => !!db().prepare(`${TVV_SQL} AND u.id = ?`).get(id);

/** Chi nhánh của em: lớp đang học / tạm dừng mới nhất, không có thì `students.branch_id`. */
function chiNhanhCuaEm(studentId: number): number | null {
  const conn = db();
  return (conn.prepare(`SELECT c.branch_id b FROM enrollments e JOIN classes c ON c.id = e.class_id
    WHERE e.student_id = ? AND e.status IN ('active','paused') ORDER BY e.id DESC LIMIT 1`).get(studentId) as any)?.b
    ?? (conn.prepare('SELECT branch_id b FROM students WHERE id = ?').get(studentId) as any)?.b ?? null;
}

/** OV-8b (chủ SP 13/10): TVV chia theo chi nhánh — gán TVV khác chi nhánh của em → 400. Không biết chi nhánh (`cn` null) thì không chặn. */
export function kiemTvvCungChiNhanh(id: number, cn: number | null) {
  if (cn != null && !db().prepare(`${TVV_SQL} AND u.id = ? AND ur.branch_id = ?`).get(id, cn)) {
    throw badRequest('TVV: chọn Tư vấn viên cùng chi nhánh của học viên.');
  }
}

/**
 * Ô chọn TVV (PR-OV2b; OV-8b chủ SP 13/10): CHỈ TVV đang hoạt động cùng chi nhánh của em (hoặc `branchId`), A→Z. Không biết chi nhánh → mọi TVV.
 * Dòng phụ "TVV · {chi nhánh}" (CX toàn hệ thống không phải TVV — không lọt).
 */
export function dsTvv(studentId: number | null, branchId?: number | null): { id: number; ten: string; phu: string }[] {
  const cn = branchId ?? (studentId == null ? null : chiNhanhCuaEm(studentId));
  const nguoi = new Map<number, { id: number; ten: string; cns: string[]; cung: boolean }>();
  for (const r of db().prepare(TVV_SQL).all() as any[]) {
    const x = nguoi.get(r.id) ?? { id: r.id, ten: r.full_name, cns: [] as string[], cung: false };
    if (r.cn && !x.cns.includes(r.cn)) x.cns.push(r.cn);
    if (cn != null && r.branch_id === cn) x.cung = true;
    nguoi.set(r.id, x);
  }
  return [...nguoi.values()].filter((x) => cn == null || x.cung).sort((a, b) => soTenViet(a.ten, b.ten))
    .map((x) => ({ id: x.id, ten: x.ten, phu: ['TVV', ...(x.cns.length ? x.cns : ['toàn hệ thống'])].join(' · ') }));
}

/**
 * ĐIỂM ĐẦU VÀO ở Sửa thông tin (PR-OV2b; F09 / N144 chủ SP 06/12). FT: L R W1 W2 S — đủ W1 + W2 thì W = `writingBand` (1:2, cùng hàm MT);
 * `writing` (W gộp cũ / phiếu IELTS) chỉ dùng khi không đủ W1 + W2 — không tự chia. Đủ L R W S → Overall tự tính (TB, làm tròn 0.5 như IELTS),
 * thiếu → lưu phần đã có, Overall trống tới khi đủ (chủ SP 31/12 "ít hơn cũng được", như Thêm HV). Lớp thường (`thuong`, N195): cùng ô L · R · W1 · W2 · W gộp · S, mọi ô tuỳ chọn, Overall tuỳ chọn (Grammar ghi qua `dauVaoGrammar`).
 * `null` → xoá. Ghi vào `learning_cycles.baseline_*` của lộ trình hiện tại (cùng chỗ dòng "Đầu vào" đọc).
 */
export function docDauVao(v: any, thuong: boolean): { overall: number | null; bands: (number | null)[]; w1: number | null; w2: number | null } | null {
  if (v === null) return null;
  if (typeof v !== 'object' || Array.isArray(v)) throw badRequest('Điểm đầu vào không hợp lệ.');
  const band = (x: unknown, ten: string): number | null => {
    if (x === undefined || x === null || x === '') return null;
    const n = Number(x);
    if (!Number.isFinite(n) || n < 0 || n > 9 || n * 2 !== Math.round(n * 2)) throw loi(400, 'Điểm đầu vào {ten}: band 0–9, bước 0.5.', { ten });
    return n;
  };
  const [w1, w2, wGop] = [band(v.writing1, 'W1'), band(v.writing2, 'W2'), band(v.writing, 'W')];
  const bands = [band(v.listening, 'L'), band(v.reading, 'R'), wDauVao(w1, w2, wGop), band(v.speaking, 'S')];
  /* N195 (chủ SP 10/12): lớp thường cùng bộ ô với FT — W1 · W2 · W gộp như FT; không Overall band bắt buộc (lớp thường tính theo tỉ lệ). */
  if (thuong) {
    const overall = band(v.overall, 'Overall');
    return [...bands, w1, w2].some((b) => b !== null) || overall !== null ? { overall, bands, w1, w2 } : null;
  }
  const overall = overallDauVao(bands) ?? band(v.overall, 'Overall');
  return [...bands, w1, w2, overall].some((b) => b !== null) ? { overall, bands, w1, w2 } : null;
}

/** N195: đủ L R W S → Overall đầu vào (TB, làm tròn 0.5 như IELTS); thiếu → null. Thêm HV và Sửa thông tin cùng hàm này. */
export const overallDauVao = (bands: readonly (number | null)[]): number | null =>
  (bands.every((b) => b !== null) ? roundToHalf((bands as number[]).reduce((a, b) => a + b, 0) / bands.length) : null);

/** F09: W đầu vào — đủ W1 + W2 thì tính như MT (`writingBand`), không thì W gộp đã có (không chia ngược). */
export function wDauVao(w1: number | null, w2: number | null, wGop: number | null): number | null {
  return w1 !== null && w2 !== null ? writingBand(w1, w2) : wGop;
}

/** F09 / N144: Grammar đầu vào — chữ tự do giữ nguyên cách nhập ("35/50", "70%"), một dòng, tối đa 20 ký tự; trống = không có. Không quy band. */
export const GRAMMAR_TOI_DA = 20;
export function docGrammar(v: unknown): { chu: string | null; loi?: undefined } | { loi: string } {
  if (v === undefined || v === null) return { chu: null };
  if (typeof v !== 'string' && typeof v !== 'number') return { loi: 'Grammar: gõ chữ, ví dụ 35/50 hoặc 70 %.' };
  const chu = String(v).trim();
  if (/[\r\n]/.test(chu)) return { loi: 'Grammar: một dòng.' };
  if (chu.length > GRAMMAR_TOI_DA) return { loi: `Grammar: tối đa ${GRAMMAR_TOI_DA} ký tự.` };
  return { chu: chu || null };
}

/** Lộ trình có điểm đầu vào nào chưa (MT liên kết, Overall, band, W1 / W2, Grammar). */
export function coDauVao(c: any): boolean {
  return c.baseline_attempt_id != null || c.baseline_score != null || c.baseline_grammar != null
    || [c.baseline_listening, c.baseline_reading, c.baseline_writing, c.baseline_speaking, c.baseline_writing1, c.baseline_writing2].some((x) => x != null);
}

/** PR-OV2a: trường `student.edit_info` (Admin, TVV, CX) sửa được ở hồ sơ — gửi trường khác thì 403. OV-8b: `student.edit_more` (TVV, CX) thêm ghi chú. OV-10b: liên hệ. */
const TRUONG_THONG_TIN = new Set(['fullName', 'dob', 'email', 'consultantName', 'consultantUserId', 'dauVao', 'dauVaoGrammar', 'phone', 'parentName', 'parentRelation', 'parentPhone']);

/**
 * `POST /students/:id/cycles` — em đã Lưu trữ: mở lộ trình mới cần lớp để học, nên đi đường có chọn lớp (Quay lại học › lớp mới, hoặc Bước tiếp ›
 * Lộ trình mới). RKC (chủ SP 07/11): câu chỉ đường thay "Quay lại học trước rồi sửa". Sửa lộ trình đang có của em lưu trữ thì không chặn (đường `/cycles/:id…`).
 */
export function chanLuuTruHv(p: Principal, studentId: number) {
  const r = db().prepare('SELECT archived_at FROM students WHERE id = ?').get(studentId) as any;
  if (r?.archived_at && can(p, PERMISSIONS.STUDENT_VIEW, { studentId })) throw badRequest(CAU_LO_TRINH_MOI_LUU_TRU);
}

/** LPB-1: ô hồ sơ người được giao "Bổ sung hồ sơ thiếu" sửa được — ô còn thiếu + ô CHÍNH người này vừa bổ sung (dòng việc còn mở — Hoàn tác ngắn). */
const oHoSoGiao = (p: Principal, studentId: number, s: any) =>
  new Set([...(s?.dob ? [] : ['dob']), ...(s?.email ? [] : ['email']), ...truongDaLam(p, 'bo_sung_ho_so', studentId).filter((k) => k === 'dob' || k === 'email')]);
/**
 * N287 ③: panel "Bổ sung hồ sơ" cho người KHÔNG sửa được HV (người được giao ở chi nhánh khác, người theo dõi): chỉ tên HV + các ô họ được điền (`viewer.chiO`),
 * không kèm gì khác của hồ sơ — cùng danh sách ô với đường ghi (`updateStudent`, `updateCycle`). Người sửa được HV → null (dùng hồ sơ đầy đủ). Nơi gọi kiểm quyền đọc việc.
 */
export function hoSoChiThieu(p: Principal, studentId: number) {
  if (can(p, PERMISSIONS.STUDENT_EDIT, { studentId }) || can(p, PERMISSIONS.STUDENT_EDIT_INFO, { studentId })) return null;
  const s = db().prepare('SELECT id, full_name, dob, email FROM students WHERE id = ?').get(studentId) as any;
  if (!s) throw notFound();
  const c = currentCycle(studentId) as any;
  const giao = duocGiao(p, 'bo_sung_ho_so', studentId);
  const o = giao ? oHoSoGiao(p, studentId, s) : new Set<string>();
  const lt = giao && c ? truongGiaoLoTrinh(p, c) : [];
  const tuan = lt.includes('startWeek'), target = lt.includes('targetScore'), soMt = lt.includes('soMt');
  return {
    id: s.id, fullName: s.full_name, dob: o.has('dob') ? s.dob : null, email: o.has('email') ? s.email : null,
    cycle: tuan || target || soMt ? { id: c.id, ratio: false, route: soMt ? c.route : null, soMt: soMt ? c.so_mt : null, target: target ? c.target_score : null,
      startWeek: tuan && c.start_period_id ? periodById(c.start_period_id) : null } : null,
    viewer: { canEdit: false, chiO: [o.has('dob') && 'ngay-sinh', o.has('email') && 'email', tuan && 'tuan', target && 'target', soMt && 'so-mt'].filter(Boolean) },
  };
}

const TEN_O_HV = { fullName: 'Họ tên', dob: 'Ngày sinh', email: 'Email', note: 'Ghi chú', consultantUserId: 'TVV', ...NHAN_LIEN_HE, dauVao: 'Điểm đầu vào', dauVaoGrammar: 'Điểm đầu vào' } as const;
/**
 * Đợt 61 ý 84: ô không đổi so với lúc mở form thì bỏ, ô người khác vừa đổi thì 409 (`boOKhongDoi`). Điểm đầu vào so cả cụm.
 * Web bản cũ không gửi `cu` mà luôn gửi kèm Họ tên, Ngày sinh, Email: ô nào gửi lại đúng giá trị TRƯỚC lần người khác vừa sửa thì form đó là bản cũ, 409.
 */
function boOHoSoKhongDoi(p: Principal, patch: any, s: any) {
  const conn = db();
  if (!patch.cu) {
    if (!('fullName' in patch && 'dob' in patch && 'email' in patch)) return patch;
    for (const [k, cot] of [['fullName', 'full_name'], ['dob', 'dob'], ['email', 'email'], ['note', 'note']] as const) {
      if (patch[k] === undefined || (patch[k] || null) === (s[cot] || null)) continue;
      const x = conn.prepare(`SELECT a.actor_user_id AS boi, u.full_name AS ten, json_extract(a.before_json, '$.' || ?1) AS truoc FROM audit_logs a LEFT JOIN users u ON u.id = a.actor_user_id
          WHERE a.entity_type = 'student' AND a.action = 'student.update' AND a.entity_id = ?2 AND json_type(a.after_json, '$.' || ?1) IS NOT NULL ORDER BY a.id DESC LIMIT 1`).get(cot, s.id) as any;
      if (x && x.boi !== p.userId && (x.truoc || null) === (patch[k] || null)) throw loi(409, '{o}: {ai} vừa sửa sau khi bạn mở. Chưa lưu, tải lại trang.', { o: TEN_O_HV[k], ai: x.ten ?? 'người khác' });
    }
    return patch;
  }
  const c = patch.dauVao !== undefined || patch.dauVaoGrammar !== undefined ? currentCycle(s.id) as any : null;
  const laDv = (k: string) => k === 'dauVao' || k === 'dauVaoGrammar';
  return boOKhongDoi(patch, { fullName: s.full_name, dob: s.dob, email: s.email, note: s.note, consultantUserId: s.consultant_user_id,
    phone: s.phone, parentName: s.parent_name, parentRelation: s.parent_relation, parentPhone: s.parent_phone,
    ...(c ? { dauVao: khoaDauVao(c.baseline_attempt_id, [c.baseline_score, c.baseline_listening, c.baseline_reading, c.baseline_writing, c.baseline_speaking, c.baseline_writing1, c.baseline_writing2]), dauVaoGrammar: c.baseline_grammar } : {}) }, TEN_O_HV, {
    ai: (k) => (conn.prepare(`SELECT u.full_name AS ten FROM audit_logs a JOIN users u ON u.id = a.actor_user_id WHERE a.entity_type = ? AND a.entity_id = ? AND a.action LIKE ? ORDER BY a.id DESC LIMIT 1`)
      .get(...(laDv(k) ? ['learning_cycle', c.id, 'cycle.baseline%'] : ['student', s.id, 'student.update'])) as any)?.ten,
    chuan: (k, v) => (laDv(k) ? v : chuanHoaSuaHoSo({ [k]: v })[k]),
    hienChu: (k, v) => (k === 'dauVao' ? null : k === 'dob' ? ngayNgan(v) : k === 'consultantUserId' ? ((conn.prepare('SELECT full_name AS ten FROM users WHERE id = ?').get(v) as any)?.ten ?? null) : String(v)),
  });
}

/** `emailRoiDi`: em cùng lô Sửa cả lớp đang bỏ email cũ (VN-1: hai em đổi email cho nhau) — không tính là đang dùng. */
export function updateStudent(p: Principal, studentId: number, patch: any, emailRoiDi: readonly number[] = [],
  /** Đợt 71k: sửa cả lớp tự chuyển việc Trao đổi với PH sang Lead TVV một lần cho cả lô. Đợt 79c: gỡ dấu của TVV nhận tạm cũng một lần (`goDauTvv`), dồn vào đây. */ trongLo?: DauTvv[]) {
  const { cu, ...gui } = patch ?? {};
  patch = gui;
  /* LPB-1 (N73 ⑤): người được giao "Bổ sung hồ sơ thiếu" của em (không có vai sửa thông tin em) — chỉ Ngày sinh / Email khi CÒN THIẾU. */
  let giaoHs = false;
  if (!can(p, PERMISSIONS.STUDENT_EDIT, { studentId }) && !can(p, PERMISSIONS.STUDENT_EDIT_INFO, { studentId }) && duocGiao(p, 'bo_sung_ho_so', studentId)) {
    const s0 = db().prepare('SELECT dob, email FROM students WHERE id = ?').get(studentId) as any;
    /* Rà #2280 P1-A: người được giao đã làm việc này giữ quyền sửa lại đúng hai trường của việc. */
    /* Rà #2280 vòng 3: trường còn thiếu + trường CHÍNH người này vừa bổ sung (dòng việc còn mở — Hoàn tác ngắn). */
    const duoc = oHoSoGiao(p, studentId, s0);
    giaoHs = true;
    if (!Object.keys(patch ?? {}).length || Object.keys(patch ?? {}).some((k) => !duoc.has(k))) throw forbidden('Bạn chỉ bổ sung được trường hồ sơ còn thiếu của HV này (Ngày sinh · Email).');
  } else if (!can(p, PERMISSIONS.STUDENT_EDIT, { studentId })) {
    require_(p, PERMISSIONS.STUDENT_EDIT_INFO, { studentId });
    if (Object.keys(patch ?? {}).some((k) => !TRUONG_THONG_TIN.has(k) && k !== 'note')) throw forbidden(CHI_SUA_THONG_TIN);
  }
  if (patch?.note !== undefined && !xemGhiChuHv(p, studentId)) throw forbidden('Chỉ Tư vấn viên của HV sửa được Ghi chú.');   // N412 a5
  const conn = db();
  const s = conn.prepare('SELECT * FROM students WHERE id = ?').get(studentId) as any;
  if (!s) throw notFound();
  chanDoiLienHe(p, patch, s);   // QUYEN-LIEN-HE: GV không đổi ô Liên hệ (máy chủ, không chỉ ẩn ô)
  patch = boOHoSoKhongDoi(p, { ...patch, cu }, s);
  /* RKC (chủ SP 07/11, mở Q-B1 — thay SUA-LUU-TRU "chỉ trường không đụng lộ trình"): em đã lưu trữ sửa được mọi trường như em đang học, có lịch sử. */
  // Target và ngày thi IELTS nằm ở LỘ TRÌNH, sửa qua updateCycle chứ không qua hồ sơ.
  const map: Record<string, string> = {
    fullName: 'full_name', note: 'note', dob: 'dob', consultantName: 'consultant_name', email: 'email', consultantUserId: 'consultant_user_id',
    phone: 'phone', parentName: 'parent_name', parentRelation: 'parent_relation', parentPhone: 'parent_phone',
  };
  const { dauVao: dauVaoGui, dauVaoGrammar: grammarGui, ...hoSo } = patch ?? {};
  patch = chuanHoaSuaHoSo(hoSo);
  /* OV-13f (Q8): chỉ lần ĐỔI email bị kiểm trùng — em cũ đang trùng gửi lại đúng email cũ vẫn lưu được các ô khác. Kiểm lại trong giao dịch khi ghi. */
  const kiemEmail = () => {
    if (!patch.email || patch.email === String(s.email ?? '').trim().toLowerCase()) return;
    const em = emailDangDung(p, [patch.email], [studentId, ...emailRoiDi]).get(patch.email);
    if (em) throw badRequest(cauEmailTrung(em));
  };
  kiemEmail();
  /* OV-8b: TVV phải cùng chi nhánh của em; TVV cũ (khác chi nhánh, gán trước luật này) gửi lại nguyên thì không chặn. */
  if (patch.consultantUserId != null && patch.consultantUserId !== s.consultant_user_id) kiemTvvCungChiNhanh(patch.consultantUserId, chiNhanhCuaEm(studentId));
  if (dauVaoGui !== undefined || grammarGui !== undefined) {
    const c = currentCycle(studentId);
    if (!c) throw badRequest('HV chưa có lộ trình — chưa ghi được điểm đầu vào.');
    /* F09 / N144 (chủ SP 06/12): lớp thường CÓ đầu vào L · R · Grammar · S (bỏ chặn "Lớp thường không có điểm đầu vào"). */
    const dv = dauVaoGui === undefined ? undefined : docDauVao(dauVaoGui, isRatioCycle(c));
    const g = grammarGui === undefined ? undefined : docGrammar(grammarGui);
    if (g?.loi !== undefined) throw badRequest(g.loi);
    tx(() => {
      /* Band gõ tay thay MT0 liên kết (như cũ). Grammar ghi riêng — KHÔNG gỡ liên kết MT0 (MT0 không có Grammar). */
      if (dv !== undefined) {
        conn.prepare(`UPDATE learning_cycles SET baseline_attempt_id = NULL, baseline_score = ?, baseline_source = ?, baseline_note = NULL,
            baseline_listening = ?, baseline_reading = ?, baseline_writing = ?, baseline_speaking = ?, baseline_writing1 = ?, baseline_writing2 = ? WHERE id = ?`)
          .run(dv?.overall ?? null, dv ? 'manual' : null, ...(dv?.bands ?? [null, null, null, null]), dv?.w1 ?? null, dv?.w2 ?? null, c.id);
      }
      if (g && 'chu' in g) conn.prepare('UPDATE learning_cycles SET baseline_grammar = ? WHERE id = ?').run(g.chu, c.id);
      const sau = conn.prepare('SELECT * FROM learning_cycles WHERE id = ?').get(c.id) as any;
      writeAudit({ actorUserId: p.userId, action: coDauVao(sau) ? 'cycle.baseline.set' : 'cycle.baseline.clear', entityType: 'learning_cycle', entityId: c.id,
        before: c, after: sau });   // OV-13j: cùng dạng dòng — Lịch sử sửa so từng cột
    });
  }
  const sets: string[] = []; const params: unknown[] = [];
  for (const [k, v] of Object.entries(patch)) {
    if (!map[k]) continue;
    sets.push(`${map[k]} = ?`); params.push(v);
    if (k === 'fullName') { sets.push('normalized_name = ?'); params.push(normalizeName(String(v))); }
  }
  if (!sets.length) return s;
  params.push(studentId);
  let hoanTvv = false;
  tx(() => {
    kiemEmail();
    const doiTvv = patch.consultantUserId !== undefined && (patch.consultantUserId ?? null) !== (s.consultant_user_id ?? null);
    if (doiTvv) chotTruocDoiNguoi({ studentIds: [studentId] });   // XM-2 N142: việc TVV đã xong giữ người lúc xong
    const tvvCu = !trongLo && doiTvv && !patch.consultantUserId ? s.consultant_user_id as number : null, baoPh = tvvCu ? viecBaoPhTheoLuat(tvvCu, [studentId]) : [];
    conn.prepare(`UPDATE students SET ${sets.join(', ')} WHERE id = ?`).run(...params);
    if (tvvCu) veLeadBaoPh(baoPh, { id: tvvCu }, p.userId, 'hv');   // Đợt 71k (N76b)
    if (giaoHs) ghiNguoiLam(p, 'bo_sung_ho_so', studentId, Object.keys(patch).filter((k) => k === 'dob' || k === 'email'));   // rà #2280: đúng trường vừa lưu
    /* GV-1 (N58): đổi TVV → người theo dõi mặc định (TVV cũ) của việc còn mở chuyển sang TVV mới. */
    if (doiTvv) {
      theoTvvHienTai(studentId);
      if (!trongLo) xetDongTinGom({ hv: [studentId] });
      xetLaiHen(p.userId, { hv: [studentId] });
      /* Đợt 23 (N397, bật lại tin tắt ở N209): đổi TVV → tin để biết cho TVV MỚI, trừ khi chính họ bấm. TVV cũ không nhận. */
      const u = patch.consultantUserId;
      const x = xetDoiTvv(p.userId, studentId, s.consultant_user_id ?? null, u ?? null);
      hoanTvv = !!x.hoan;
      if (x.hoan) { const d = [studentId, s.consultant_user_id as number, x.hoan] as const; if (trongLo) trongLo.push(d); else goDauTvv([d]); }
      if (x.tinPh && !tvvCu && !trongLo) goTinVeBaoPh();   // Đợt 71k
      if (hoanTvv) conn.prepare('DELETE FROM notifications WHERE read_at IS NULL AND dedup_key >= ? AND dedup_key < ?').run(`doi-tvv:${studentId}:${s.consultant_user_id}:`, `doi-tvv:${studentId}:${s.consultant_user_id};`);
      else if (u && u !== p.userId) notify({ nhom: 'biet', userId: u, kind: 'doi_tvv', title: `HV mới về bạn · ${patch.fullName ?? s.full_name}`,
        entityType: 'student', entityId: studentId, hv: [studentId], dedupKey: `doi-tvv:${studentId}:${u}:${nowIso()}` });
    }
  });
  const sau = conn.prepare('SELECT * FROM students WHERE id = ?').get(studentId) as any;
  /* OV-13j: chỉ ghi trường thực sự đổi; gửi lại nguyên giá trị cũ thì không có dòng nhật ký. */
  const doi = Object.keys(sau).filter((k) => k !== 'normalized_name' && sau[k] !== s[k]);
  if (doi.length) {
    writeAudit({ actorUserId: p.userId, action: 'student.update', entityType: 'student', entityId: studentId, entityLabel: s.student_code,
      before: Object.fromEntries(doi.map((k) => [k, s[k]])), after: { ...Object.fromEntries(doi.map((k) => [k, sau[k]])), ...(hoanTvv ? { _hoan: true } : {}) } });
  }
  return sau;
}
/** HV · người vừa thôi là TVV · lúc của lần đổi đang được hoàn tác. */
export type DauTvv = readonly [hv: number, tvv: number, luc: string];
/**
 * Đợt 79c, TRONG tx, sau khi HV đã về TVV cũ: người nhận tạm thôi xem được hồ sơ (dấu `hv_tvv_da_giu` của `tungLaTvv`). Dấu có từ trước giữ `tu_luc` cũ (trigger ghi `ON CONFLICT DO NOTHING`) nên không bị gỡ.
 * Trừ 10 giây: nhật ký của lần đổi ghi sau câu đổi, đồng hồ của DB có thể lệch.
 */
export function goDauTvv(ds: readonly DauTvv[]): void {
  if (!ds.length) return;
  db().prepare(`DELETE FROM hv_tvv_da_giu WHERE (student_id, user_id) IN (SELECT value ->> 0, value ->> 1 FROM json_each(?1)) AND tu_luc >= (SELECT j.value ->> 2 FROM json_each(?1) j WHERE j.value ->> 0 = student_id)
    AND user_id IS NOT (SELECT s.consultant_user_id FROM students s WHERE s.id = student_id)`).run(JSON.stringify(ds.map(([hv, tvv, luc]) => [hv, tvv, new Date(Date.parse(luc) - 10_000).toISOString()])));
}
/**
 * Đợt 61: Hoàn tác đổi TVV (web gửi lại TVV cũ) → tin "HV mới về bạn" chưa đọc của người gán nhầm gỡ, TVV cũ không nhận thêm tin (như Hoàn tác đổi người xếp lịch, `ganXepLich`).
 * Nhận ra bằng: lần đổi TVV gần nhất do chính người này làm, trong `HOAN_TAC_PHUT`, từ đúng TVV đó. Lần đó đã là Hoàn tác (`_hoan`) thì đây là gán lại thật.
 * `hoan`: lúc của lần đổi đang được hoàn tác, null = không phải Hoàn tác. `tinPh`: đang có tin gộp "việc Trao đổi với PH về bạn" chưa đọc (`goTinVeBaoPh`), đọc cùng câu.
 */
function xetDoiTvv(boi: number, studentId: number, dang: number | null, ve: number | null): { hoan: string | null; tinPh: boolean } {
  const r = db().prepare(`SELECT EXISTS (SELECT 1 FROM notifications WHERE read_at IS NULL AND dedup_key >= 'bao-ph-ve:' AND dedup_key < 'bao-ph-ve;') AS tin_ph, (SELECT luc FROM (SELECT actor_user_id AS u, before_json AS b, after_json AS a, created_at AS luc FROM audit_logs WHERE entity_type = 'student' AND action = 'student.update' AND entity_id = ?1
      AND json_type(after_json, '$.consultant_user_id') IS NOT NULL ORDER BY id DESC LIMIT 1)
    WHERE u = ?2 AND luc >= ?3 AND json_extract(b, '$.consultant_user_id') IS ?4 AND json_extract(a, '$.consultant_user_id') IS ?5 AND json_extract(a, '$._hoan') IS NULL) AS hoan`)
    .get(studentId, boi, new Date(Date.now() - HOAN_TAC_PHUT * 60_000).toISOString(), ve, dang) as { hoan: string | null; tin_ph: number };
  return { hoan: r.hoan, tinPh: !!r.tin_ph };
}
