import { db, tx } from '../db.ts';
import { soTenViet } from '../../../shared/domain/tenViet.ts';
import { NGUONG_KY_VONG, ketLuanKyVong, PERMISSIONS, CAU_LIEN_TUC, cungThangTarget, ghepMucTieu, laLienTuc, PROGRAMME_TEMPLATES, boMonLich, chuanHoaHuong, maHocLai, tenMonNgan, dienSanChuyenTiep, kiemDongChuyenTiep, tuanChonDuoc, kyHieuLop, soSanhLop, tachSoLop, nextStepsAfter, programmeOf, tuanHocTai, tuanKhoa, tuanMuonNhatMt0, type DongChuyenTiep, type Huong, type HuongLenh, type ProgrammeCode } from '../../../shared/domain/index.ts';
import { addDays, badRequest, forbidden, isIsoDate, notFound } from '../util.ts';
import { can, require_, type Principal } from '../permissions.ts';
import { demoToday } from '../demoConfig.ts';
import { writeAudit } from '../platform/audit.ts';
import { ensurePeriod, mondayOf } from '../platform/week.ts';
import { classProgress, classProgressMany } from './schedule.ts';
import { nguonChotLop, nhanTinCacLop } from './lienPhongBan.ts';
import { setStudentStatus } from '../students/students.ts';
import { gomKetThucHoc } from '../worklist/tuyenLe.ts';
import { apDungBaoLuuCaLop, apDungCaLop, type DongCaLop } from './luatLoTrinh.ts';
import { nhapRowToView, tiepTheoTheoHocVien } from './loTrinhTiep.ts';
import { coTheChotLoTrinh, coTheRaLenh, phanCongO } from './quyenChuyenLop.ts';
import { duocGiao } from '../worklist/khungViec.ts';
import { headCua } from '../worklist/nguoiNhan.ts';

const tenNguoi = (uid: number | null): string | null => uid ? (db().prepare('SELECT full_name FROM users WHERE id = ?').get(uid) as { full_name: string } | undefined)?.full_name ?? null : null;
import { standingFor } from '../students/standing.ts';
import { cuoiKhoaTheoHocVien, tyLeTongLo } from '../normal/cuoiKhoa.ts';
import { boMonCt, kemTenBai } from '../normal/regular.ts';
import { HV_DANG_HOC_SQL, LUOT_HIEN_TAI_SQL, khoangTamDung } from '../students/tamDung.ts';
import { mt0TheoHocVien } from '../fasttrack/mt0.ts';
import { mt0TheoLop } from '../normal/kyVong.ts';
import { trangThaiYThuc } from '../yThuc/trangThai.ts';

/**
 * CHUYỂN TIẾP KHI MỘT LỚP HỌC HẾT CHƯƠNG TRÌNH — mục 6.1, đặc tả §3.9.2 (PR-LT thay khung cũ).
 *
 * Luồng mặc định: FOU → BE, và BE/ELE → Fast Track. Mỗi em CHỌN RIÊNG một hướng (lên lớp, học
 * lại, sang Fast Track, tạm dừng học (bảo lưu), dừng học hẳn, chưa quyết) — hệ thống không tự chuyển ai.
 */

// ==================================================================== Kế hoạch (chỉ đọc)

/** Số lớp gợi ý: số lớn nhất của các lớp CÙNG ký hiệu (`FT`, `FT RF`, `BE`…) trong chi nhánh + 1 — đọc cột, không `LIKE` tên (K2 §4d). */
export function soGoiY(branchCode: string, ct: string, route: string | null): string {
  const kh = kyHieuLop(ct, route);
  const rows = db().prepare(
    `SELECT c.code, c.programme_code, c.route FROM classes c JOIN branches b ON b.id = c.branch_id WHERE b.code = ? AND c.programme_code = ?`,
  ).all(branchCode, ct) as any[];
  const so = rows.filter((r) => kyHieuLop(r.programme_code, r.route) === kh)
    .map((r) => parseInt(tachSoLop(r.code, branchCode) ?? '', 10)).filter((n) => Number.isInteger(n));
  return String(Math.max(0, ...so) + 1);
}

/**
 * LỚP ĐÍCH GỢI Ý của trang Cuối khoá / Chuyển tiếp: đúng MỘT TRONG các chương trình `optionCodes` (bậc kế, FT, hoặc cùng / thấp hơn để học lại), còn đang
 * chạy và (lớp thường) chưa học quá nửa chương trình. `khac` = false: cùng chi nhánh `branchId` (N17); true: chi nhánh khác (N50 câu 7 — chỉ tải khi cần).
 * `classProgressMany` MỘT LẦN cho cả danh sách ứng viên — không classProgress trong vòng lặp (N+1).
 */
function ungVienLop(classId: number, branchId: number, optionCodes: readonly string[], ft: boolean, khac: boolean) {
  const rows = (db()
    .prepare(
      `SELECT c.id, c.code, c.programme_code, c.is_fast_track, c.route, c.branch_id, b.code AS branch_code,
              (SELECT COUNT(*) FROM enrollments e WHERE e.class_id = c.id AND e.status='active') AS n
         FROM classes c JOIN branches b ON b.id = c.branch_id
        WHERE c.status = 'active' AND c.id != ? AND c.branch_id ${khac ? '!=' : '='} ?
          AND c.programme_code IN (${optionCodes.map(() => '?').join(',')})
        ORDER BY c.code`,
    )
    .all(classId, branchId, ...optionCodes) as any[])
    .sort((a, b) => soSanhLop({ code: a.code }, { code: b.code }));
  const tienDo = classProgressMany(rows.map((c) => c.id));
  return rows
    .filter((c) => {
      const pr = tienDo.get(c.id);
      return ft || !pr || pr.totalWeeks === null || pr.currentWeek === null || pr.currentWeek <= Math.ceil(pr.totalWeeks / 2);
    })
    .map((c) => {
      const pr = tienDo.get(c.id);
      return {
        id: c.id, code: c.code, programmeCode: c.programme_code as ProgrammeCode | null,
        programmeName: c.programme_code ? PROGRAMME_TEMPLATES[c.programme_code as ProgrammeCode]?.name ?? null : null,
        ft: !!c.is_fast_track, route: (c.route ?? null) as string | null,
        branchId: c.branch_id as number, branchCode: c.branch_code as string,
        tuan: pr?.currentWeek && pr.totalWeeks && pr.currentWeek >= 1 ? tuanKhoa(pr.currentWeek, pr.totalWeeks) : null,
        studentCount: c.n as number,
      };
    });
}

/** Chương trình lớp đích hợp lệ của lớp nguồn (bậc kế + FT + học lại cùng / thấp hơn; lớp FT: FT). */
function maUngVien(cls: any): { from: ProgrammeCode | null; steps: ProgrammeCode[]; optionCodes: string[] } {
  const from = programmeOf(cls.programme_code ?? cls.kind) as ProgrammeCode | null;
  const steps = from ? nextStepsAfter(from) : [];
  return { from, steps, optionCodes: cls.is_fast_track ? ['FT'] : [...new Set([...(from ? [from] : []), ...steps, ...maHocLai(from)])] };
}

/**
 * GET /classes/:id/transition/lop-khac — N50 (7) (chủ SP 16/11, rà PTA ⑨): lớp thường Cuối khoá, lớp đích ở CHI NHÁNH KHÁC cho ô lớp của MỘT em — chỉ tải
 * khi QL mở ô đó (trang Cuối khoá không đọc lớp + tiến độ mọi chi nhánh mỗi lần mở). Chỉ người ra lệnh được (`coTheRaLenh`); lớp FT: rỗng (R-B3).
 */
export function lopKhacChiNhanh(p: Principal, classId: number) {
  const cls = db().prepare('SELECT * FROM classes WHERE id = ?').get(classId) as any;
  if (!cls) throw notFound('Không tìm thấy lớp');
  if (!coTheChotLoTrinh(p, classId)) throw forbidden('Chỉ Head của lớp này xem được lớp chuyển đến.');
  if (cls.is_fast_track) return [];
  const { optionCodes } = maUngVien(cls);
  const ds = optionCodes.length ? ungVienLop(classId, cls.branch_id, optionCodes, false, true) : [];
  const nt = nhanTinCacLop(ds, false, classId, p.userId);   // N367: hộp báo giao việc
  /* Đợt 24 mục 9: cùng phép kiểm lúc chốt (`raLenh`) — web báo ngay khi chọn lớp, trước hộp giao việc. */
  return ds.map((c) => ({ ...c, nhanTin: nt.get(c.id) ?? null, chotDuoc: can(p, PERMISSIONS.CLASS_EDIT, { classId: c.id }) }));
}

export function transitionPlan(p: Principal, classId: number) {
  const conn = db();
  const cls = conn
    .prepare('SELECT c.*, b.code AS branch_code, b.name AS branch_name FROM classes c JOIN branches b ON b.id = c.branch_id WHERE c.id = ?')
    .get(classId) as any;
  if (!cls) throw notFound('Không tìm thấy lớp');
  /* N295 ⑯ (Đợt 3): người được giao việc Chốt lộ trình lớp này (kể cả không chốt được) đọc được trang — nút chốt theo `coTheRaLenh`, `nguoiChot` nói ai chốt. */
  if (!can(p, PERMISSIONS.ATTEMPT_VIEW, { classId }) && !duocGiao(p, 'chot_lo_trinh', classId)) require_(p, PERMISSIONS.ATTEMPT_VIEW, { classId }, 'Lớp này nằm ngoài phạm vi bạn được xem.');

  /* OV-6b2: lớp liên tục (PET, KET…) không có Chuyển tiếp lớp / Lộ trình tiếp theo. */
  if (laLienTuc(cls)) throw badRequest(CAU_LIEN_TUC.loTrinhTiep);
  const progress = classProgress(classId);
  /* Chương trình Quản trị tạo (có số tuần) không có bậc kế: chỉ "học lại" cùng chương trình + Lên FT. */
  const from = programmeOf(cls.programme_code ?? cls.kind) as ProgrammeCode | null;
  const steps = from ? nextStepsAfter(from) : [];
  const defaultProgramme = steps[0] ?? null;
  /* Q8: mỗi bước bậc kế/FT nói rõ hướng; "học lại" (cùng chương trình) luôn có, cạnh chúng — không phải mặc định. */
  const options = [
    ...(from ? [{ code: from, name: PROGRAMME_TEMPLATES[from]?.name ?? from, huong: 'hoc_lai' as Huong }] : []),
    ...steps.map((c) => ({ code: c, name: PROGRAMME_TEMPLATES[c].name, huong: (c === 'FT' ? 'fast_track' : 'len_lop') as Huong })),
  ];
  /* PR-CT (màn I): lớp FT chuyển giữa lộ trình — lớp chuyển đến là mọi lớp FT còn chạy (mọi lộ trình), không lọc "quá nửa". */
  const ft = !!cls.is_fast_track;
  /* OV-3b: Học lại được xuống lộ trình dưới (BE → FOU) — lớp chuyển đến gồm cả chương trình thấp hơn. */
  const optionCodes = ft ? ['FT'] : [...new Set([...options.map((o) => o.code), ...maHocLai(from)])];
  /* PR-LCa (LCa-7): panel gộp — GVCN (không ra lệnh) không nhận ứng viên / lớp mới / tuần, và không tính chúng (`goiYLopMoi` ghi kỳ). */
  const raLenhDuoc = coTheChotLoTrinh(p, classId);   // N63 ①: CX xem Cuối khoá, không chốt

  const students = (conn
    .prepare(
      `SELECT s.id, s.student_code, s.full_name, s.status, s.dob, s.consultant_user_id, e.started_at AS vao_lop,
              (SELECT lc.mon_dang_ky FROM learning_cycles lc WHERE lc.student_id = s.id ORDER BY lc.seq DESC LIMIT 1) AS mdk,
              cy.id AS cycle_id, cy.target_score, cy.khong_cam_ket, cy.route, cy.programme_code AS cy_ct, sp.week_start AS start_week
         FROM enrollments e
         JOIN students s ON s.id = e.student_id
         LEFT JOIN learning_cycles cy ON cy.student_id = s.id AND cy.status = 'active'
         LEFT JOIN report_periods sp ON sp.id = cy.start_period_id
        WHERE e.class_id = ? AND e.status = 'active'
          AND ${HV_DANG_HOC_SQL('s')}
        ORDER BY s.id`,
    )
    .all(classId) as any[]).sort((x: any, y: any) => soTenViet(x.full_name, y.full_name));   // L41 (N123): tên kiểu Việt
  const sids = students.map((s) => s.id as number);
  /* PR-UXF-a Q6: lớp FT — "tuần học n" của từng em (bỏ tuần Tạm dừng), MỘT câu khoảng dừng cho cả lớp. Lớp thường không cần. */
  const dungCua = ft && sids.length ? khoangTamDung(sids) : {};
  const tuanNay = mondayOf(demoToday());

  /* Lộ trình tiếp theo đã ghi (điền sẵn) — một câu cho cả lớp. */
  const loTrinhTiepMap = tiepTheoTheoHocVien([classId]);
  /* B9: kết quả gần nhất của từng em (cột Kết quả) — MỘT lần `standingFor` cho cả lớp. */
  const ketQua = sids.length ? standingFor(sids) : new Map();
  /* PR-LT2b: % Cuối khoá + hướng gợi ý của cả lớp — MỘT lần (PR-CT dựng cột "Hệ thống gợi ý" từ đây). */
  const cuoiKhoa = sids.length ? cuoiKhoaTheoHocVien(classId, sids) : new Map();

  /*
   * PR-CT: quyết định chuyển lớp đang chờ của cả lớp — MỘT câu (chỉ mục duy nhất một phần: mỗi em tối đa một lệnh `cho`).
   * PR-LCb: + mã lớp chuyển đến và ngày ra lệnh — GVCN (không có `candidates`) vẫn đọc được "Lên FT · CP FT 12" và "Quản lý đã xác nhận …".
   */
  const lenhCho = new Map((conn.prepare(
    `SELECT l.id, l.student_id, l.huong, l.lop_dich_id, d.code AS lop_dich_ma, l.ngay_ra_lenh, l.tuan_bat_dau, l.muc_tieu, l.khong_cam_ket,
            l.ngay_thi, l.ngay_xem_lai, l.ly_do, l.khac_goi_y, l.loi, l.han_gvbm, l.han_gvcn, l.xac_nhan_luc,
            (SELECT GROUP_CONCAT(b.mon) FROM ban_giao_mon b WHERE b.lenh_id = l.id AND b.lam_lai = 0) AS mon_xong,
            EXISTS (SELECT 1 FROM ban_giao_mon b WHERE b.lenh_id = l.id AND b.lam_lai = 1) AS lam_lai
       FROM lenh_chuyen_lop l LEFT JOIN classes d ON d.id = l.lop_dich_id WHERE l.lop_nguon_id = ? AND l.trang_thai = 'cho'`,
  ).all(classId) as any[]).map((l) => [l.student_id as number, {
    id: l.id as number, huong: l.huong as string, lopDichId: (l.lop_dich_id ?? null) as number | null,
    lopDichMa: (l.lop_dich_ma ?? null) as string | null, ngayRaLenh: (l.ngay_ra_lenh ?? null) as string | null, tuan: l.tuan_bat_dau as string,
    mucTieu: ghepMucTieu(l.muc_tieu, l.khong_cam_ket), ngayThi: (l.ngay_thi ?? null) as string | null,
    ngayXemLai: (l.ngay_xem_lai ?? null) as string | null, lyDo: (l.ly_do ?? null) as string | null, khacGoiY: !!l.khac_goi_y,
    loi: (l.loi ?? null) as string | null,
    /** OV-3b: cột Bàn giao — CN đã xác nhận, môn GVBM đã ghi (chưa tính dòng cần làm lại), hạn. */
    banGiao: {
      xacNhan: !!l.xac_nhan_luc, monXong: l.mon_xong ? String(l.mon_xong).split(',') : [], lamLai: !!l.lam_lai,
      hanGvbm: (l.han_gvbm ?? null) as string | null, hanGvcn: (l.han_gvcn ?? null) as string | null,
    },
  }]));
  /* OV-3b: nháp — CHỈ người ra lệnh đọc (máy chủ không trả cho GV). Một câu cho cả lớp. */
  const nhap = raLenhDuoc ? new Map((conn.prepare('SELECT * FROM lo_trinh_nhap WHERE class_id = ?').all(classId) as any[])
    .map((r) => [r.student_id as number, nhapRowToView(r)])) : null;
  /*
   * OV-3b: Kết quả đầu ra — em có lệnh Lên FT đang chờ từ lớp FOU / BE / ELE: MT0 (≥ 3/4 kỹ năng, luật A) + gợi ý + đề xuất GVCN + kết quả QL chốt.
   * Hai câu MT0 (`mt0TheoLop`) + một câu Lộ trình tiếp theo cho cả lớp.
   */
  const nguong = ft ? undefined : NGUONG_KY_VONG[cls.programme_code ?? ''];
  const emKq = nguong === undefined ? [] : [...lenhCho].filter(([, l]) => l.huong === 'fast_track').map(([sid]) => sid);
  const mt0Kq = emKq.length ? mt0TheoLop(emKq.map((sid) => ({ sid, lop: classId, ct: cls.programme_code }))) : new Map();
  const kqLtt = new Map(emKq.length ? (conn.prepare(
    `SELECT t.*, u.full_name AS de_xuat_ten FROM lo_trinh_tiep_theo t LEFT JOIN users u ON u.id = t.kq_de_xuat_boi
      WHERE t.class_id = ? AND t.student_id IN (${emKq.map(() => '?').join(',')})`,
  ).all(classId, ...emKq) as any[]).map((r) => [r.student_id as number, r]) : []);
  const mang = (x: string | null) => { try { const v = JSON.parse(x ?? '[]'); return Array.isArray(v) ? v.map(String) : []; } catch { return []; } };
  const homNayKq = demoToday();
  const kqdrCua = (sid: number) => {
    if (!emKq.includes(sid)) return null;
    const m = mt0Kq.get(sid), r = kqLtt.get(sid);
    /* N22 ② (P9b): MT0 quá tuần muộn nhất (tuần 2 FT) vẫn < 3 band → QL tự đánh — cùng luật `emKyVong.moTay`. */
    const muonNhat = tuanMuonNhatMt0({ tuanBatDauFt: lenhCho.get(sid)?.tuan ?? null, tuanCuoiKhoa: progress.finalWeekStart });
    return {
      nguong: nguong!, goiY: m?.goiY ?? null, mt0: m?.goiY ? { ...m.bands, overall: m.goiY.overall } : null,
      moTay: !m?.goiY && !!muonNhat && homNayKq > addDays(muonNhat, 6),
      /** Band từng kỹ năng (kể cả khi < 3 band) — ô "L 4.0 · R 3.5 · W — · S 3.5". */
      bands: m?.bands ?? null,
      deXuat: r && r.kq_de_xuat_dat !== null ? {
        dat: !!r.kq_de_xuat_dat, nguyenNhan: r.kq_de_xuat_nguyen_nhan ?? null, mon: mang(r.kq_de_xuat_mon), ghiChu: r.kq_de_xuat_ghi_chu ?? null,
        boi: (r.de_xuat_ten ?? null) as string | null, luc: (r.kq_de_xuat_luc ?? null) as string | null,
      } : null,
      /* KY-VONG-MT0 (chủ SP 14/11): MT0 đạt mốc, QL chưa chốt → tự Đạt (`ketLuanKyVong`, cùng `emKyVong`). */
      chot: ketLuanKyVong(r && r.ky_vong_dat !== null ? {
        dat: !!r.ky_vong_dat, nguyenNhan: r.ky_vong_nguyen_nhan ?? null, mon: mang(r.ky_vong_mon), ghiChu: r.ky_vong_ghi_chu ?? null,
      } : null, m?.goiY),
    };
  };

  /*
   * P9b (trang Cuối khoá, một lời gọi): Progress giữa khoá theo môn (dòng phụ "Progress {ngày} · 3/4 môn đạt · Không đạt: P") + Nhận xét GVCN
   * (`danh_gia_dau_ra.nhan_xet`, như `xemDanhGiaDauRa`: em ngoài phạm vi xem không lộ). Hai + hai câu + một câu cho cả lớp.
   */
  const luotPg = new Map<number, { id: number; tuan: string | null }>();
  if (!ft && sids.length) {
    for (const r of conn.prepare(
      `SELECT a.id, a.student_id, rp.week_start FROM assessment_attempts a LEFT JOIN report_periods rp ON rp.id = a.planned_period_id
         JOIN students s ON s.id = a.student_id AND ${LUOT_HIEN_TAI_SQL('a', 's')}   -- lỗi chủ SP 28/10: Progress của lộ trình hiện tại
        WHERE a.class_id = ? AND a.kind = 'progress' AND a.status != 'cancelled' ORDER BY a.id`,
    ).all(classId) as any[]) luotPg.set(r.student_id, { id: r.id, tuan: r.week_start ?? null });
  }
  const tlPg = tyLeTongLo([...luotPg.values()].map((x) => x.id));
  const tenPg = kemTenBai(classId, 'progress', null);
  const progressCua = (sid: number) => {
    const l = luotPg.get(sid), x = l ? tlPg.get(l.id) : undefined;
    /* MOCKUP-1111 màn 3 (chủ SP 11/11): chưa có Final → hộp điểm ghi % + câu đúng / tổng từng môn của lượt Progress — `mon` cùng lần tính, 0 câu thêm. */
    return l && x ? { tuan: l.tuan, scored: x.scored, required: x.required, monTruot: x.monTruot, tyLe: x.tyLe, mon: x.mon, nguong: x.nguong, mocNguong: x.mocNguong, ...tenPg } : null;
  };
  const nhanXet = new Map(ft ? [] : (conn.prepare('SELECT student_id, nhan_xet, sua_luc FROM danh_gia_dau_ra WHERE class_id = ?').all(classId) as any[])
    .filter((r) => can(p, PERMISSIONS.ATTEMPT_VIEW, { classId, studentId: r.student_id }))
    .map((r) => [r.student_id as number, { chu: (r.nhan_xet ?? null) as string | null, luc: r.sua_luc as string }]));

  /* Case đang mở + bài chưa làm — đọc theo lô, không hỏi lại theo từng em. */
  const caseRows = sids.length
    ? (conn
      .prepare(`SELECT id, student_id, category FROM sos_cases WHERE student_id IN (${sids.map(() => '?').join(',')}) AND status != 'done'`)
      .all(...sids) as any[])
    : [];
  const caseByStudent = new Map<number, number>();
  for (const c of caseRows) caseByStudent.set(c.student_id, (caseByStudent.get(c.student_id) ?? 0) + 1);
  const cycleIds = students.map((s) => s.cycle_id).filter(Boolean);
  const baiChuaLamRows = cycleIds.length
    ? (conn
      .prepare(`SELECT cycle_id, COUNT(*) n FROM assessment_attempts WHERE cycle_id IN (${cycleIds.map(() => '?').join(',')}) AND status = 'planned' AND kind NOT IN ('mt0', 'mtp') GROUP BY cycle_id`)   /* PR-MT0, Đợt 44: MT0, MT thêm đi theo em, không là bài chưa làm */
      .all(...cycleIds) as any[])
    : [];
  const baiChuaLamByCycle = new Map(baiChuaLamRows.map((r) => [r.cycle_id, r.n as number]));

  /* LỚP ĐÍCH GỢI Ý: CÙNG chi nhánh lớp nguồn (`ungVienLop`). N50 (7) (rà PTA ⑨): lớp chi nhánh khác chỉ tải khi QL mở ô lớp của MỘT em (`lopKhacChiNhanh`). */
  const candidates = raLenhDuoc && optionCodes.length ? ungVienLop(classId, cls.branch_id, optionCodes, ft, false) : [];

  /* N367: ai nhận việc nếu chốt — hộp báo giao việc đọc sẵn, mở hộp không gọi máy chủ. */
  const canGiao = raLenhDuoc && sids.length > 0, nhanTin = nhanTinCacLop(canGiao ? candidates : [], true, classId, p.userId);
  const nguonGiao = canGiao ? nguonChotLop({ id: classId, cn: cls.branch_id ?? null }, students.map((s) => ({ id: s.id, tvv: s.consultant_user_id ?? null, vao: s.vao_lop, mdk: s.mdk })), candidates.filter((c) => !nhanTin.get(c.id)?.nguoi).length, p.userId) : null;

  /* "+ Mở lớp mới" (K2-16) mở panel Tạo lớp điền sẵn các giá trị này; panel tự nạp giáo viên. Tuần khai giảng = tuần sau ngày chuyển. */
  const loTrinhGoiY = defaultProgramme === 'FT' ? 'LT1' : null;
  const goiYLopMoi = raLenhDuoc && defaultProgramme ? {
    branchId: cls.branch_id as number, chuongTrinh: defaultProgramme, loTrinh: loTrinhGoiY,
    so: soGoiY(cls.branch_code, defaultProgramme, loTrinhGoiY),
    startPeriodId: ensurePeriod(addDays(mondayOf(demoToday()), 7)).id,
  } : null;

  /* Đợt 25b b6 (K8): HV đã sang lớp mới theo quyết định Cuối khoá — việc chốt đã xong mở lại vẫn đủ HV. */
  const daChuyen = ft ? [] : (conn.prepare(
    `SELECT l.student_id AS id, s.full_name AS ten, l.huong, d.code AS lopDichMa, l.tuan_bat_dau AS tuan FROM lenh_chuyen_lop l JOIN students s ON s.id = l.student_id
       LEFT JOIN classes d ON d.id = l.lop_dich_id WHERE l.lop_nguon_id = ? AND l.boi_canh = 'cuoi-khoa' AND l.trang_thai = 'da_chuyen'`,
  ).all(classId) as { id: number; ten: string; huong: HuongLenh; lopDichMa: string | null; tuan: string }[]).sort((x, y) => soTenViet(x.ten, y.ten));

  const mt0Em = ft ? new Map() : mt0TheoHocVien(students.map((s) => s.id as number));
  /* N36: +3 câu (đã nhớ theo request) — chỉ khi Quản lý ra lệnh được ở lớp thường. */
  const bacEm = new Map(!ft && raLenhDuoc ? [...trangThaiYThuc(students.map((s: any) => s.id as number))].map(([id, e]) => [id, e.bac]) : []);
  return {
    from: {
      id: cls.id, code: cls.code, branchId: cls.branch_id, branchCode: cls.branch_code,
      branchName: cls.branch_name,
      programmeCode: cls.programme_code, programmeName: progress.programmeName, route: (cls.route ?? null) as string | null,
      phase: progress.phase, phaseLabel: progress.phaseLabel,
      totalWeeks: progress.totalWeeks, currentWeek: progress.currentWeek,
    },
    defaultProgramme,
    options,
    goiYLopMoi,
    candidates: candidates.map((c) => ({ ...c, nhanTin: nhanTin.get(c.id) ?? null })),
    nguonGiao,
    /** Tuần Cuối khoá (đổi tên từ `tuanKetThuc` cũ) và tuần kết thúc = tuần học cuối (Q13): lớp thường tới hết tuần này mà còn em chưa có lệnh thì Báo QL. */
    tuanCuoiKhoa: progress.finalWeekStart,
    tuanKetThuc: progress.startWeekStart && progress.totalWeeks ? addDays(progress.startWeekStart, (progress.totalWeeks - 1) * 7) : null,
    cheDo: (ft ? 'ft' : 'thuong') as 'ft' | 'thuong',
    /** GVCN của lớp nguồn — câu "Sau khi gửi: GVCN … có việc Bàn giao" ở bước Xác nhận. */
    gvcn: ((conn.prepare(`SELECT u.full_name FROM teacher_assignments ta JOIN users u ON u.id = ta.user_id WHERE ta.class_id = ? AND ta.is_core = 1 AND ta.status = 'active' ORDER BY ta.id LIMIT 1`).get(classId) as any)?.full_name ?? null) as string | null,
    tuanChon: raLenhDuoc ? tuanChonDuoc(demoToday()) : [],
    students: students.map((s) => ({
      id: s.id, studentCode: s.student_code, fullName: s.full_name, dob: (s.dob ?? null) as string | null,   // K4-18: chữ phụ khi trùng tên
      /** N36: bậc vi phạm hiện tại (chỉ lớp thường, người ra lệnh được) — có em > 0 thì chân trang hiện ô chung "Reset bậc vi phạm". */
      bacYThuc: bacEm.get(s.id) ?? 0,
      cycleId: s.cycle_id ?? null, target: s.target_score ?? null,
      /** PR-LCb: Target khoá là KCK — panel Lộ trình tiếp theo coi như đã có Target (không hỏi lại, §7). */
      kck: !!s.khong_cam_ket,
      /** PR-UXF-a (mockup 20 màn I): FT `{ tuan, tong: null }` — "LT1 · tuần học 9"; lớp thường null (cột Khoá đã có tuần của lớp). */
      route: (s.route ?? null) as string | null,
      tuanHoc: ft && s.start_week ? (() => { const th = tuanHocTai(s.start_week, tuanNay, dungCua[s.id] ?? []); return th ? { tuan: th.tuan, tong: null, dangDung: th.dangDung } : null; })() : null,
      loTrinhTiep: loTrinhTiepMap.get(s.id) ?? null,
      /** PR-LCa (LCa-4): dòng điền sẵn từ Lộ trình tiếp theo (Hướng, Target Lên FT, lớp chuyển đến) — lớp thường; lớp FT null. */
      /* P13: Target khoá chỉ mang sang Lên FT (band) khi cùng thang (`cungThangTarget`) — khoá KET / PET (điểm Cambridge) không. */
      dienSan: ft ? null : dienSanChuyenTiep(loTrinhTiepMap.get(s.id) ?? null,
        cungThangTarget(s.route ? null : s.cy_ct, null) ? { target: s.target_score ?? null, kck: !!s.khong_cam_ket } : null,
        candidates, { maTu: from, branchId: cls.branch_id }),
      ketQua: ketQua.get(s.id) ?? null,
      cuoiKhoa: cuoiKhoa.get(s.id) ?? null,
      caseMo: { tong: caseByStudent.get(s.id) ?? 0, seDongNeuSangFt: caseByStudent.get(s.id) ?? 0 },
      baiChuaLam: s.cycle_id ? (baiChuaLamByCycle.get(s.cycle_id) ?? 0) : 0,
      lenh: lenhCho.get(s.id) ?? null,
      /** PR-MT0: ô MT0 (mockup ⑥) — trạng thái + chip SOS hiển thị; không có MT0 → null. */
      mt0: mt0Em.get(s.id) ?? null,
      ...(nhap ? { nhap: nhap.get(s.id) ?? null } : {}),
      kqdr: kqdrCua(s.id),
      progress: progressCua(s.id),
      /** Nhận xét cuối khoá của GVCN (không bắt buộc) — QL đọc dưới cột Gợi ý. */
      nhanXet: nhanXet.get(s.id)?.chu ?? null,
      /** `sua_luc` bản GVCN đang thấy — gửi lại khi Lưu nhận xét (409 nếu người khác vừa sửa, không đè im lặng). */
      nhanXetLuc: nhanXet.get(s.id)?.luc ?? null,
    })),
    daChuyen,
    /** OV-3b: môn của phiếu bàn giao lớp nguồn (cột Bàn giao: CN + từng môn). */
    monBanGiao: ft ? [] : boMonCt(cls.programme_code ?? null).map((ma) => ({ ma, ngan: tenMonNgan(cls.programme_code ?? null, ma) })),
    /** Lớp này đã từng chuyển tiếp sang đâu chưa — để không mở hai lớp kế tiếp cho một lớp. */
    alreadyLinked: (conn
      .prepare('SELECT id, code FROM classes WHERE previous_class_id = ? ORDER BY id')
      .all(classId) as any[]).map((c) => ({ id: c.id, code: c.code })),
    canEdit: can(p, PERMISSIONS.CLASS_EDIT, { classId }),
    /** Quản lý ra quyết định + nháp (`coTheRaLenh`). OV-3b: GVCN thôi ghi Hướng; GVCN lớp đề xuất Kết quả đầu ra. */
    coTheRaLenh: raLenhDuoc,
    /** N295 ⑯ (Đợt 3): không chốt được → tên Head chi nhánh lớp (người sẽ chốt). Một câu, chỉ khi không chốt được. */
    nguoiChot: raLenhDuoc ? null : tenNguoi(headCua(cls.branch_id)),
    laGvcn: !raLenhDuoc && phanCongO(conn, p.userId, classId).gvcn,
    coTheChotKq: can(p, PERMISSIONS.REQUEST_APPROVE, { classId }),
    today: demoToday(),
  };
}

// ==================================================================== Xác nhận (ghi)

export type TransitionDong = {
  studentId: number; huong?: Huong | null; toClassId?: number | null;
  mucTieu?: number | null; thangThi?: string | null; lyDo?: string | null; ngayXemLai?: string | null; luuY?: string | null;
  /** N36: lộ trình mới mở chuỗi đếm thang Ý thức mới (từ lệnh `reset_bac`). */ resetBac?: boolean;
};
export type TransitionInput = {
  fromClassId: number;
  dongs?: TransitionDong[];
  /** Dạng cũ (trước PR-LT) — vẫn nhận để phép kiểm cũ chạy; web mới chỉ gửi `dongs`. */
  moves?: { studentId: number; toClassId?: number | null; handoverNote?: string | null; receiverUserId?: number | null }[];
  effectiveDate: string;
  note?: string | null;
  handoverNote?: string | null;
  receiverUserId?: number | null;
};

/**
 * XÁC NHẬN CHUYỂN TIẾP. Mở lớp mới (nếu có) rồi chuyển từng em theo HƯỚNG đã chọn.
 *
 * Kiểm mỗi dòng bằng `kiemDongChuyenTiep` TRƯỚC — dòng lỗi vào `failed`, dòng đúng nhóm lại
 * theo hướng rồi ghi THEO LÔ (Q20): `len_lop/hoc_lai/fast_track` → `apDungCaLop`; `bao_luu` →
 * `apDungBaoLuuCaLop`; `dung_hoc` → Kết thúc học (ngoại lệ đi từng em, hiếm gặp); `chua_quyet` →
 * chỉ ghi dự định.
 */
export function applyTransition(p: Principal, input: TransitionInput, o?: { daDuyet?: true }) {
  const conn = db();
  const from = conn.prepare('SELECT * FROM classes WHERE id = ?').get(input.fromClassId) as any;
  if (!from) throw notFound('Không tìm thấy lớp');
  /* PR-CT: `daDuyet` chỉ do `thiHanhLenhDenHan` truyền — lệnh đã được kiểm quyền lúc ra; đường web cũ không tới đây nữa. */
  if (!o?.daDuyet) require_(p, PERMISSIONS.CLASS_EDIT, { classId: input.fromClassId }, 'Bạn không có quyền chuyển tiếp lớp này.');
  if (!isIsoDate(input.effectiveDate)) throw badRequest('Ngày chuyển không hợp lệ.');

  const maTu = (from.programme_code ?? null) as ProgrammeCode | null;

  return tx(() => {
    /* PR-Dọn (Q22): không còn mở lớp mới ở đây — web tạo lớp trước bằng panel Tạo lớp (`taoLopVaPhanCong`) rồi gán vào dòng. */

    /*
     * TẬP HỌC VIÊN HỢP LỆ — đúng em còn ghi danh `active` ở LỚP NGUỒN (cùng tập `transitionPlan`
     * đọc), không phải "mọi id gửi lên". Không có kiểm này thì một `studentId` không thuộc lớp
     * (khác chi nhánh, đã rời lớp…) vẫn lọt qua bước 1 (đóng enrollment — 0 dòng khớp) rồi bị
     * bước 2 CHÈN THẲNG một enrollment mới vào lớp chuyển đến, xếp nhầm em chưa từng ở lớp này.
     */
    const eligibleIds = new Set(
      (conn
        .prepare(
          `SELECT s.id FROM enrollments e JOIN students s ON s.id = e.student_id
            WHERE e.class_id = ? AND e.status = 'active' AND ${HV_DANG_HOC_SQL('s')}`,
        )
        .all(input.fromClassId) as any[]).map((r) => r.id as number),
    );

    /*
     * Đọc thông tin lớp chuyển đến THEO LÔ — một câu cho mọi lớp chuyển đến khác nhau, không hỏi lại theo
     * từng em. Chỉ lớp CÒN HOẠT ĐỘNG và KHÁC lớp nguồn mới hợp lệ — lớp đã kết thúc/id không
     * tồn tại thì `classInfoOf` không có, dòng đó rơi vào "Lớp chuyển đến không hợp lệ" bên dưới.
     */
    const rawToClassIds = new Set<number>();
    for (const m of input.moves ?? []) if (m.toClassId) rawToClassIds.add(m.toClassId);
    for (const d of input.dongs ?? []) if (d.toClassId) rawToClassIds.add(d.toClassId);
    const classInfoOf = new Map<number, { ma: ProgrammeCode | null; ft: boolean; code: string; branchId: number; route: string | null }>();
    if (rawToClassIds.size) {
      const ids = [...rawToClassIds];
      for (const c of conn
        .prepare(
          `SELECT id, code, programme_code, is_fast_track, branch_id, route FROM classes
            WHERE id IN (${ids.map(() => '?').join(',')}) AND status = 'active' AND id != ?`,
        )
        .all(...ids, input.fromClassId) as any[]) {
        classInfoOf.set(c.id, { ma: (c.programme_code ?? null) as ProgrammeCode | null, ft: !!c.is_fast_track, code: c.code, branchId: c.branch_id, route: c.route ?? null });
      }
    }

    /* Dạng cũ → dạng mới: suy hướng từ luật lộ trình so với lớp chuyển đến đã chọn (giữ tương thích phép kiểm cũ). */
    const legacyDongs: TransitionDong[] = (input.moves ?? []).map((m) => {
      const toClassId = m.toClassId ?? null;
      const toClass = toClassId ? classInfoOf.get(toClassId) ?? null : null;
      /* Không có lớp chuyển đến thì vẫn cần một hướng cụ thể để kiemDongChuyenTiep báo đúng "thiếu lớp chuyển đến", không phải "thiếu hướng". */
      const huong: Huong = !toClass ? 'len_lop'
        : toClass.ft ? 'fast_track' : toClass.ma === maTu ? 'hoc_lai' : 'len_lop';
      return {
        studentId: m.studentId, huong, toClassId,
        luuY: (m.handoverNote ?? '').trim() || (input.handoverNote ?? '').trim() || null,
      };
    });
    /* PR-K26: form cũ còn gửi `xep_sau` → `chua_quyet`; hướng lạ → null ("Thiếu hướng"). */
    const dongs: TransitionDong[] = (input.dongs?.length ? input.dongs : legacyDongs)
      .map((d) => ({ ...d, huong: d.huong ? chuanHoaHuong(d.huong) : null }));
    if (!dongs.length) throw badRequest('Chưa chọn học viên nào để chuyển.');

    const failed: { studentId: number; message: string }[] = [];
    const okChuyenLop: DongCaLop[] = [];
    const okBaoLuu: { sid: number; lyDo: string }[] = [];
    const okDungHoc: { sid: number; lyDo: string }[] = [];
    const okChuaQuyet: { sid: number; lyDo: string; ngayXemLai: string }[] = [];
    const doneList: { studentId: number; toClassId: number }[] = [];

    for (const dg of dongs) {
      if (!eligibleIds.has(dg.studentId)) { failed.push({ studentId: dg.studentId, message: 'Học viên không thuộc lớp này.' }); continue; }
      const toClassId = dg.toClassId ?? null;
      const toClass = toClassId ? classInfoOf.get(toClassId) ?? null : null;
      if (toClassId && !toClass) { failed.push({ studentId: dg.studentId, message: 'Lớp chuyển đến không hợp lệ.' }); continue; }
      const kiemTra: DongChuyenTiep = {
        huong: dg.huong ?? null, toClassId, toClass,
        mucTieu: dg.mucTieu ?? null, thangThi: dg.thangThi ?? null, lyDo: dg.lyDo ?? null, ngayXemLai: dg.ngayXemLai ?? null,
      };
      const loi = kiemDongChuyenTiep(kiemTra, { maTu });
      if (loi) { failed.push({ studentId: dg.studentId, message: loi }); continue; }

      const huong = dg.huong as Huong;
      if (huong === 'len_lop' || huong === 'hoc_lai' || huong === 'fast_track') {
        okChuyenLop.push({ sid: dg.studentId, huong, toClassId: toClassId!, toClass: toClass!, mucTieu: dg.mucTieu ?? null, thangThi: dg.thangThi ?? null, resetBac: !!dg.resetBac });
        doneList.push({ studentId: dg.studentId, toClassId: toClassId! });
      } else if (huong === 'bao_luu') {
        okBaoLuu.push({ sid: dg.studentId, lyDo: dg.lyDo! });
      } else if (huong === 'dung_hoc') {
        okDungHoc.push({ sid: dg.studentId, lyDo: dg.lyDo! });
        doneList.push({ studentId: dg.studentId, toClassId: input.fromClassId });
      } else if (huong === 'chua_quyet') {
        okChuaQuyet.push({ sid: dg.studentId, lyDo: dg.lyDo!, ngayXemLai: dg.ngayXemLai! });
      }
    }

    /* PR-LT2b (Q30-3): 50–59% không còn thẻ — Quản lý chuyển em là Quản lý ĐÃ QUYẾT. Đọc TRƯỚC `apDungCaLop` (đóng ghi danh). */
    const quyetCk = okChuyenLop.length && can(p, PERMISSIONS.REQUEST_APPROVE, { classId: from.id })
      ? cuoiKhoaTheoHocVien(from.id, okChuyenLop.map((d) => d.sid)) : null;
    if (okChuyenLop.length) apDungCaLop(p, { fromClass: { id: from.id, code: from.code }, ngay: input.effectiveDate, dongs: okChuyenLop });
    if (okBaoLuu.length) apDungBaoLuuCaLop(p, { fromClassId: from.id, ngay: input.effectiveDate, dongs: okBaoLuu });
    /* Dừng học hẳn = Kết thúc học — ngoại lệ đi từng em (hiếm, thường 0-1 em mỗi đợt), tái dùng đúng một luật S16. */
    if (okDungHoc.length) gomKetThucHoc(p.userId, () => { for (const d of okDungHoc) setStudentStatus(p, d.sid, 'finished', input.effectiveDate, d.lyDo, 'dung_hoc'); });   // N553: một tin mỗi người cho cả lô

    /*
     * Lộ trình tiếp theo: ghi/cập nhật dự định cho MỌI dòng hợp lệ — một INSERT nhiều dòng, ON CONFLICT cập nhật. PR-LCa (LCa-3): dòng đã có
     * chỉ đổi hướng, mốc áp dụng và Target thật; ghi chú, lý do, ngày xem lại, tháng thi trống thì GIỮ cái đã lưu (lệnh không mang chúng).
     */
    const okAll = [...okChuyenLop.map((d) => ({ sid: d.sid, huong: d.huong as Huong, applied: true })),
      ...okBaoLuu.map((d) => ({ sid: d.sid, huong: 'bao_luu' as Huong, applied: false })),
      ...okDungHoc.map((d) => ({ sid: d.sid, huong: 'dung_hoc' as Huong, applied: true })),
      ...okChuaQuyet.map((d) => ({ sid: d.sid, huong: 'chua_quyet' as Huong, applied: false }))];
    if (okAll.length) {
      const now = new Date().toISOString();
      const byId = new Map(dongs.map((d) => [d.studentId, d]));
      const rows = okAll.map(() => '(?,?,?,?,?,?,?,?,?,?,?)').join(',');
      const params = okAll.flatMap((o) => {
        const dg = byId.get(o.sid)!;
        return [
          o.sid, from.id, o.huong, dg.mucTieu ?? null, dg.thangThi ?? null, dg.luuY ?? null, dg.lyDo ?? null,
          dg.ngayXemLai ?? null, o.applied ? input.effectiveDate : null, now, now,
        ];
      });
      conn
        .prepare(
          `INSERT INTO lo_trinh_tiep_theo
             (student_id, class_id, huong, muc_tieu, thang_thi, ghi_chu, ly_do, ngay_xem_lai, da_ap_dung_luc, created_at, updated_at)
           VALUES ${rows}
           ON CONFLICT(student_id, class_id) DO UPDATE SET
             huong = excluded.huong, muc_tieu = COALESCE(excluded.muc_tieu, lo_trinh_tiep_theo.muc_tieu),
             thang_thi = COALESCE(excluded.thang_thi, lo_trinh_tiep_theo.thang_thi), ghi_chu = COALESCE(excluded.ghi_chu, lo_trinh_tiep_theo.ghi_chu),
             ly_do = COALESCE(excluded.ly_do, lo_trinh_tiep_theo.ly_do), ngay_xem_lai = COALESCE(excluded.ngay_xem_lai, lo_trinh_tiep_theo.ngay_xem_lai),
             da_ap_dung_luc = excluded.da_ap_dung_luc, updated_at = excluded.updated_at`,
        )
        .run(...params);
    }

    const sidsQuyet = quyetCk ? okChuyenLop.filter((d) => quyetCk.get(d.sid)?.goiY?.canQuanLy).map((d) => d.sid) : [];
    if (sidsQuyet.length) {
      const luc = new Date().toISOString();
      conn.prepare(`UPDATE lo_trinh_tiep_theo SET quyet_boi = ?, quyet_luc = ? WHERE class_id = ? AND student_id IN (${sidsQuyet.map(() => '?').join(',')})`)
        .run(p.userId, luc, from.id, ...sidsQuyet);
      writeAudit({
        actorUserId: p.userId, action: 'cuoi_khoa.quyet', entityType: 'class', entityId: from.id, entityLabel: from.code,
        after: { hocVien: sidsQuyet, huong: Object.fromEntries(okChuyenLop.filter((d) => sidsQuyet.includes(d.sid)).map((d) => [d.sid, d.huong])) },
      });
    }

    /* N229 (chủ SP 15/12 khuya): lớp thường KHÔNG đóng ngay khi hết khoá — lượt quét ngày (`dongLopTrong`) đóng khi đủ Báo cáo PH + điểm. */

    const theoHuong: Record<string, number> = {};
    for (const o of okAll) theoHuong[o.huong] = (theoHuong[o.huong] ?? 0) + 1;
    /* PR-S5F-a: không em nào qua được luật (lệnh lỗi thử lại) → không có gì để ghi nhật ký. */
    if (okAll.length) writeAudit({
      actorUserId: p.userId, action: 'class.transition', entityType: 'class', entityId: from.id, entityLabel: from.code,
      after: { theoHuong, failed: failed.length, effectiveDate: input.effectiveDate },
    });

    return {
      done: doneList, failed,
    };
  });
}
