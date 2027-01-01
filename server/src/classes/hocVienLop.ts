/**
 * TRANG HỌC VIÊN & LỚP (PR-Qa, đặc tả §3.6) — một request cho cả trang: các lớp trong phạm vi đang chọn, số đếm của từng chip lọc,
 * và cờ lọc của từng học viên để web lọc tại chỗ (lọc xong lớp nào không còn em thì ẩn).
 *
 * Danh sách lớp đi qua ĐÚNG `listClassSummaries`; phần thêm ở đây: phạm vi "Lớp tôi dạy", GVCN, số Case đang mở, tuần kết thúc khoá,
 * cờ nút theo quyền, và cờ lọc của học viên (Case: cùng `listCases`; SOS: cùng `standingFor`; thiếu thông tin: cùng `missingForStudent`).
 */
import { DS_JSON, db, docTruoc, theoLo, theoLoJson } from '../db.ts';
import {
  ENTRY_SKILLS, LUOT_MT_TINH_SQL, LUOT_MT_XONG_SQL, MOC_KE_TIEP_SQL, PERMISSIONS, chiNhanhMacDinh, chuanHoaMaLop, coMocTiepTheo, coMocTiepTheoThuong, demLoc, mondayOfDate, phamViCoThe, phamViMacDinh,
  NHAN_BP_SQL, laVaiQuanLy, XEM_TOI_KHI_XONG, xemCuDen, kyNangLoc, ketQuaLoc, nhomCaseEm, dauVaoXem, trangThaiLichThi, type HangHv, type LichThi, type LocHocVien, type PhamVi, type YThucDongHv, type ThemEm, type KetQuaVao, tenRoute
} from '../../../shared/domain/index.ts';
import { demoToday } from '../demoConfig.ts';
import { addDays } from '../util.ts';
import { duocChuyenLop } from './quyenChuyenLop.ts';
import { CON_VIEC_LOP_CU_SQL, bangLop, can, duocTaoLop, duocThemHv, editableSkills, hasAssignment, laAdminCua, laHeadHoacQt, lopXemTam, napTruocPhamVi, phanCongDaNap, phanCongDangHoatDong, scopeFor, type Principal } from '../permissions.ts';
import { coNho, nho } from '../platform/nguCanhRequest.ts';
import { soHvDoiDuoc } from '../platform/chiaNghi.ts';
import { listClassSummaries, lopKhopTim, lopTrongPhamVi, type ClassSummary } from './classes.ts';
import { lichMtCua, missingForStudent } from './schedule.ts';
import { caseMoTheoEm, standingFor, type Standing } from '../students/standing.ts';
import { diemCuaLuot } from '../fasttrack/attempts.ts';
import { MT0_DAU_VAO_SQL, dauVaoCua } from '../loTrinh/dauVao.ts';
import { examPlanOf } from '../fasttrack/cycles.ts';
import { luotTheoLoTrinh, luotTruocCoOverall } from '../fasttrack/overallLuot.ts';
import { listCases, type MappedCase } from '../cases/cases.ts';
import type { CaseChiTiet } from '../cases/caseLop.ts';
import { allProgrammes } from '../normal/regular.ts';
import { demLuuTru as demLuuTruChiDem } from './luuTru.ts';
import { docViecTheoLop, emCoBacYThuc, nhapDiemTheoEm, viecHocVienTheoLop, lan } from './dongHocVien.ts';
import { coTheNhapThiThat, loTrinhChoKetQuaThi } from '../loTrinh/thiThat.ts';
import { dsTvv } from '../students/students.ts';
import { attemptsNewestFirst } from '../worklist/danhGia.ts';
import { lopKetThucCuaGv } from '../worklist/tongQuan.ts';

export type LopHocVienLop = ClassSummary & {
  gvcn: { id: number; name: string } | null;
  soCaseMo: number;
  /** B4: yêu cầu đang chờ Quản lý duyệt của lớp (chỉ người duyệt được ở lớp đó, người khác 0) và số em có việc đã quá hạn — badge `cho-duyet` / `qua-han`. */
  soChoDuyet: number; soEmQuaHan: number;
  /** Thứ Hai của tuần học cuối — lớp thường; FT null. */
  tuanKetThuc: string | null;
  viewer: {
    coTheSuaHocVien: boolean; coTheThemHocVien: boolean; coTheBaoCase: boolean; coTheGhiViPham: boolean; coTheNhapDiem: boolean; coTheChuyenTiep: boolean;
    /** OV-10b: ⋯ dòng của Admin / TVV / CX — Sửa thông tin (`student.edit_info`), Tạm dừng / Kết quả thi thật (`student.edit_more`). */
    coTheSuaThongTin: boolean; coTheSuaThem: boolean;
    /** F14: ⋯ dòng = ⋯ hồ sơ HV — Quay lại học / Xoá (`cycle.edit` ở lớp), Kết quả thi thật của Admin chi nhánh (N143, `laAdminCua`). */
    coTheSuaLoTrinh: boolean; coTheNhapThiThat: boolean; laGvLop: boolean;
    /** N143: Chuyển lớp (`class.edit` hoặc Admin chi nhánh — `duocChuyenLop`), Tạm dừng / Kết thúc (`cycle.edit` hoặc Admin chi nhánh) — như `lopHocCua` của hồ sơ. */
    coTheChuyenLop: boolean; coTheTamDung: boolean;
  };
};

export type TrangHocVienLop = {
  rows: LopHocVienLop[];
  scopeEmpty: boolean;
  phamVi: { coThe: PhamVi[]; dangDung: PhamVi; chiNhanh: number | null;
    /** HV-LOC-TVV: ô "TVV ▾" — `dang`: 'toi' · id TVV · 'chua' (chưa có TVV) · null (tất cả); `ds`: TVV của chi nhánh đang xem. */
    tvv: { dang: number | 'chua' | 'toi' | null; ds: { id: number; ten: string }[]; /** Số HV của TVV đang lọc mà người xem đổi được TVV. */ doi: number } };
  dem: Record<LocHocVien, number>;
  /** `khung`: Fast Track hay lớp thường của em — công tắc `Tất cả · Fast Track · Lớp thường` đếm chip bằng `demLoc(hocVien, khung)`. */
  hocVien: { id: number; classId: number; loc: LocHocVien[]; khung: 'ft' | 'thuong'; ten: string; ma: string; thieu?: string[]; ketThuc?: true; them?: ThemEm; hang?: HangHv;
    /** Đợt 40c-1 (N493): cột ngày sinh, Đầu vào (`dauVaoCua`, cùng số hồ sơ HV), Target, Ý thức — cả lớp thường (`hang` chỉ có ở Fast Track). BPXL không có `yThuc`. */
    ngaySinh: string | null; dauVao: number | null; /** N539 ㉓: số lấy từ MT0. */ dauVaoMt0?: true; /** N539 ㉔, N593: "3/4" — còn thiếu kỹ năng, `dauVao` là số tạm. */ dauVaoDu?: string; target?: { so: number | null; kck: boolean }; yThuc?: YThucDongHv;
    /** UI-HV-LOP (khu d): TVV của em + lịch thi thật (`trangThaiLichThi`, cùng hàm góc Lịch thi) — cột Học viên / Lịch thi, chip "Thi tháng này". */
    tvv?: string | null; lich?: LichThi;
    nhapDiem?: { kind: string; attemptNo: number; luotLop?: number; dot: string | null };
    /** Chủ SP 26/11: em Đã thi · chờ KQ — lộ trình + người xem nhập được KQ thi thật (⋯ dòng "Ghi KQ thi thật"; máy chủ vẫn kiểm lúc lưu). */
    choKq?: { cycleId: number; coTheNhap: boolean } }[];
  /** Người xem có tạo được lớp MỚI ở chi nhánh nào không — không gắn với lớp đã tồn tại nào (điểm a rà soát cuối). */
  coTheTaoLop: boolean;
  /** HL-14: "+ Học viên" đầu trang — có lớp trong phạm vi thêm được học viên, KHÔNG phụ thuộc ô tìm (tìm không ra em là lúc cần thêm). */
  coTheThemHocVien: boolean;
  /** Số ở mục ⋯ "Lưu trữ" đầu trang (PR-LT, Q16) — cùng phạm vi, cùng hàm với `/hoc-vien-lop/luu-tru` (khớp G-10 theo cấu tạo). */
  demLuuTru: { lop: number; hv: number };
  /**
   * N550: "Lớp từng dạy" — lớp GV đã bị đổi khỏi (`lopXemTam`) hoặc lớp đã kết thúc (`lopKetThucCuaGv`); không là hàng / không tính chip, việc, chỉ số. `conXem` = còn hạn xem N68
   * hoặc còn việc cũ; false (chỉ lớp đã kết thúc): web giữ dòng khi `/my-work` còn việc ở lớp đó, như "Lớp của tôi".
   */
  lopChiXem: { id: number; code: string; den: string; conXem: boolean; soHv: number; gvcn: { id: number; name: string } | null }[];
};

const demRong = (): Record<LocHocVien, number> => demLoc([], 'tat-ca');

/** Phạm vi đang dùng của trang (Lớp tôi dạy · Chi nhánh · Toàn hệ thống) + chi nhánh đang xem — dùng chung cho `/hoc-vien-lop` và `/hoc-vien-lop/ids`. */
/** HV-LOC-TVV (chủ SP 28/11): điều kiện em theo TVV — id TVV · `chua` = em chưa có TVV · null = mọi em. `s` = bảng `students`. */
export const sqlTvv = (tvv: number | 'chua' | null | undefined): { sql: string; ts: number[] } =>
  tvv == null ? { sql: '', ts: [] } : tvv === 'chua' ? { sql: ' AND s.consultant_user_id IS NULL', ts: [] } : { sql: ' AND s.consultant_user_id = ?', ts: [tvv] };
/** Em của TVV (`sqlTvv`) — MỘT câu; nơi gọi lọc tập đã nạp (Đang SOS, danh sách theo vai). */
export const emTheoTvv = (tvv: number | 'chua'): Set<number> => {
  const w = sqlTvv(tvv);
  return new Set((db().prepare(`SELECT s.id FROM students s WHERE 1 = 1${w.sql}`).all(...w.ts) as any[]).map((r) => r.id as number));
};

export function phamViTrang(p: Principal, f: { branchId?: number | null; phamVi?: string | null; cnNho?: number | null; tvv?: string | null }, today: string) {
  const conn = db();
  const scope = scopeFor(p, PERMISSIONS.ATTEMPT_VIEW);
  const phanCong = p.assignments.filter((a) => a.effectiveFrom <= today && (!a.effectiveTo || a.effectiveTo >= today));
  /* PR-OV2a: lớp có em mình phụ trách tư vấn (chỉ vai TVV được gán em) — rỗng thì không có lựa chọn "HV của tôi". */
  const lopCuaToi = new Set(!p.roleKeys.includes('consultant') ? [] : nho(`lop-cua-tvv:${p.userId}`, () => conn.prepare(
    `SELECT DISTINCT e.class_id FROM students s JOIN enrollments e ON e.student_id = s.id AND e.status = 'active'
      WHERE s.consultant_user_id = ? AND s.archived_at IS NULL`,
  ).all(p.userId) as any[]).map((r) => r.class_id as number));
  const coThe = phamViCoThe({
    dayLop: phanCong.length > 0 && !laHeadHoacQt(p), capChiNhanh: scope.branchIds.length > 0,
    toanHeThong: scope.all, soChiNhanh: scope.branchIds.length, cuaToi: lopCuaToi.size > 0,
  });
  /* Chi nhánh người xem CÓ THỂ THẤY — dùng lại cho cả "chọn chi nhánh đang xem" (dưới) lẫn "+ Lớp mới" (điểm a rà soát cuối). */
  const duocXemChiNhanh = scope.all
    ? nho('cn-dang-mo', () => conn.prepare(`SELECT id FROM branches WHERE status = 'active' ORDER BY id`).all() as any[]).map((r) => r.id as number)
    : scope.branchIds;
  /*
   * HV-LOC-TVV (chủ SP 28/11): ô "TVV ▾" — `tvv` = `toi` · id TVV · `-` / `chua` (chưa có TVV) · `tat-ca`; tên TVV = link cũ (lọc `tvv=` trước PR).
   * "Tôi" không kèm phạm vi = "HV của tôi" (`cua-toi`, như cũ); kèm Chi nhánh / Mọi chi nhánh = em của tôi trong phạm vi đó. Chọn TVV khác / Chưa có / Tất cả
   * thì bỏ `cua-toi`. Lọc chỉ HẸP phạm vi đang xem — không mở thêm em nào ngoài quyền.
   */
  const raw = f.tvv || null;
  const toiCuaToi = raw === 'toi' && coThe.includes('cua-toi') && (!f.phamVi || f.phamVi === 'cua-toi');
  const tvv: number | 'chua' | null = raw === null || raw === 'tat-ca' || toiCuaToi ? null : raw === 'toi' ? p.userId : raw === '-' || raw === 'chua' ? 'chua'
    : /^\d+$/.test(raw) ? Number(raw) : (conn.prepare('SELECT id FROM users WHERE full_name = ?').get(raw) as any)?.id ?? null;
  const coTheChon = raw !== null && !toiCuaToi ? coThe.filter((v) => v !== 'cua-toi') : coThe;
  /* Link cũ `/hoc-vien?branchId=` (bảng chi nhánh, báo cáo tuần) không ghi phạm vi → coi là xem MỘT chi nhánh. */
  const muon = toiCuaToi ? 'cua-toi' : f.phamVi ?? (f.branchId && coThe.includes('chi-nhanh') ? 'chi-nhanh' : null);
  const dangDung: PhamVi = (coTheChon as string[]).includes(muon ?? '') ? (muon as PhamVi) : phamViMacDinh(coTheChon, p.roleKeys.some((k) => k === 'manager' || k === 'system_admin'));
  let chiNhanh: number | null = null;
  if (dangDung === 'chi-nhanh') {
    /* PR-NV (T9): link `branchId` → lần chọn trước (`cnNho`, web nhớ; ngoài phạm vi thì bỏ, không 403) → gợi ý theo vai → chi nhánh đầu.
       Màn này không có "Tất cả" trong ô chi nhánh. `cnNho` không đổi Phạm vi (khác `branchId`, dòng `muon`). */
    const hopLe = (b: number | null | undefined): b is number => !!b && duocXemChiNhanh.includes(b);
    const goiY = goiYChiNhanh(p, today);
    chiNhanh = hopLe(f.branchId) ? f.branchId : hopLe(f.cnNho) ? f.cnNho : hopLe(goiY) ? goiY : duocXemChiNhanh[0] ?? null;
  }
  /* Ô TVV: đang chọn ('toi' = "HV của tôi" hoặc em của tôi trong phạm vi) + chi nhánh của danh sách TVV (đang xem; TVV "HV của tôi" một chi nhánh → chi nhánh đó). */
  const tvvDang: number | 'chua' | 'toi' | null = dangDung === 'cua-toi' || raw === 'toi' ? 'toi' : tvv;
  const cnTvv = chiNhanh ?? (!scope.all && scope.branchIds.length === 1 ? scope.branchIds[0] : null);
  return { coThe, dangDung, chiNhanh, phanCong, lopCuaToi, tvv, tvvDang, cnTvv };
}

/**
 * PR-TD2-b: id lớp (+ cách chấm) của `/hoc-vien-lop` mặc định, cùng phạm vi và thứ tự — cho danh sách Trước/Sau của hồ sơ lớp mở bằng link.
 * Không nạp lượt/Case/học viên như trang đầy đủ (đường đó ~1,6 MB trên bản chính).
 */
export function idsHocVienLop(p: Principal): { rows: { id: number; scoringMode: string | null }[] } {
  const { dangDung, chiNhanh, phanCong } = phamViTrang(p, {}, demoToday());
  const lopToi = new Set(phanCong.map((a) => a.classId));
  const lops = (lopTrongPhamVi(p, chiNhanh ?? undefined) ?? []).filter((c) => dangDung !== 'toi' || lopToi.has(c.id));
  return { rows: lops.map((c) => ({ id: c.id as number, scoringMode: (c.scoring_mode ?? null) as string | null })) };
}

/** S3: chỉ phép kiểm đặt — sáu cột câu con theo từng em (câu cũ, giữ trong phép kiểm) để so với `SO_LUOT_SQL`. */
export const hocVienLopCuKhiKiem = { soLuot: null as string | null };

/**
 * Sáu số lượt của lộ trình cho dòng em (cột Lộ trình, cờ "thiếu mốc tiếp theo") — MỘT câu con đọc lượt của lộ trình MỘT lần, trả sáu số ghép chuỗi
 * (`tachSoLuot` tách lại trong JS). S3 (giảm dòng đọc Turso): trước là sáu câu con tương quan, mỗi câu đọc lại mọi lượt của lộ trình. Cùng điều kiện
 * từng số; em không lộ trình / lộ trình chưa lượt → 0 như COUNT / EXISTS cũ. Câu chính, số câu, số dòng trả và thứ tự dòng không đổi
 * (câu theo lô riêng từng thử: thêm một dòng trả mỗi lộ trình → vượt trần dòng TD3-b-2). Điều kiện rẻ đặt trước câu con "huỷ hết kỹ năng"
 * (`CASE` không tự xếp lại như WHERE): tuần đã qua / lượt chưa xong không chạy câu con đó — điều kiện lặp lại, cùng nghĩa.
 */
const SO_LUOT_SQL = `(SELECT printf('%d,%d,%d,%d,%d,%d',
              COALESCE(SUM(CASE WHEN a.status = 'planned' AND a.kind NOT IN ('mt0', 'mtp') THEN 1 ELSE 0 END), 0),   /* PR-MT0: MT0 không đếm */
              COALESCE(MAX(CASE WHEN a.kind = 'final' AND a.status != 'cancelled' THEN 1 ELSE 0 END), 0),
              /* K2-05: FT đếm theo luật mốc kế tiếp (lichMt.ts) — MT lịch sử / tuần đã qua không phải "mốc tiếp theo". */
              COALESCE(SUM(CASE WHEN a.kind NOT IN ('mt0', 'mtp') AND a.status = 'planned' AND rp.week_start >= ? AND ${MOC_KE_TIEP_SQL('a', 'rp')} THEN 1 ELSE 0 END), 0),
              /* PR-LM: lượt đã huỷ lịch không phải "đã tới MT" */
              COALESCE(MAX(CASE WHEN a.status != 'cancelled' AND a.kind NOT IN ('mt0', 'mtp') AND (a.status != 'planned' OR a.planned_period_id IS NOT NULL) THEN a.attempt_no END), 0),
              /* P2 MT-DEM: bộ đếm Lộ trình = lượt MT đã xong / đã tạo (lichMt.ts). */
              COALESCE(SUM(CASE WHEN a.status = 'done' AND ${LUOT_MT_XONG_SQL('a')} THEN 1 ELSE 0 END), 0),
              COALESCE(SUM(CASE WHEN ${LUOT_MT_TINH_SQL('a')} THEN 1 ELSE 0 END), 0))
            FROM assessment_attempts a LEFT JOIN report_periods rp ON rp.id = a.planned_period_id WHERE a.cycle_id = cy.id) AS so_luot`;
const COT_SO_LUOT = ['so_luot_ke_hoach', 'co_cuoi_khoa', 'so_moc_ke_tiep', 'mt_cuoi', 'so_mt_xong', 'so_mt_tong'] as const;
function tachSoLuot(hv: any[]): void {
  for (const h of hv) {
    const so = String(h.so_luot).split(',').map(Number);
    delete h.so_luot;
    COT_SO_LUOT.forEach((k, i) => { h[k] = so[i]; });
  }
}

/** Ô còn thiếu của một dòng em (`docHocVien`) — chip / cờ "Thiếu thông tin". */
const thieuCua = (h: any, ft: boolean) => missingForStudent({
  cycle: h.cycle_id
    ? { start_period_id: h.start_period_id, exam_month: h.exam_month, target_score: h.target_score, khong_cam_ket: h.khong_cam_ket, so_mt: h.so_mt,
        baseline: h.baseline_attempt_id !== null || h.baseline_score !== null }
    : null,
  student: { dob: h.dob, email: h.email },
  isFastTrack: ft,
  hasNextMilestone: h.status !== 'active' ? undefined
    : ft
      ? coMocTiepTheo({ coMoc: h.so_moc_ke_tiep > 0, soMt: lichMtCua({ lich_mt: h.lop_lich_mt, route: h.lop_route }, h.route).length, mtCuoi: h.mt_cuoi, coNgayThi: !!(h.exam_month || h.exam_period_id) })
      : coMocTiepTheoThuong({ soLuotKeHoach: h.so_luot_ke_hoach, coCuoiKhoa: !!h.co_cuoi_khoa }),
});

/** Em đang học (ghi danh active, chưa lưu trữ) của các lớp `ids` — MỘT câu; dùng chung `danhSachHocVienLop` và cờ Thiếu thông tin (`thieuThongTinHocVien`). */
function docHocVien(ids: readonly number[], f: { tvv?: number | 'chua' | null }): any[] {
  const w = sqlTvv(f.tvv);
  const ph = ids.map(() => '?').join(',');
  const thu2 = mondayOfDate(demoToday());   // tuần này — mốc kế tiếp (SO_LUOT_SQL dùng hai lần)
  const hv = db().prepare(
    `SELECT e.class_id, s.id, s.full_name, s.normalized_name, s.student_code, s.dob, s.email, s.status,
            cy.id AS cycle_id, cy.start_period_id, cy.exam_month, cy.target_score, cy.khong_cam_ket, cy.so_mt, cy.baseline_attempt_id, cy.baseline_score,
            cy.baseline_listening, cy.baseline_reading, cy.baseline_writing, cy.baseline_speaking, cy.baseline_writing1, cy.baseline_writing2, cy.baseline_grammar,
            /* Đầu vào từ MT0 của lộ trình / MT liên kết (như luotDauVao): điểm của bài đọc ngay ở đây — không thêm câu. */
            mt0.id AS mt0_dau_vao,
            (SELECT json_group_object(b.skill, b.band) FROM assessment_scores b WHERE b.attempt_id = COALESCE(mt0.id, cy.baseline_attempt_id)) AS dau_vao_mt,
            cy.route, cy.route_ten, cy.exam_period_id, cy.exam_date, cy.thi_that_ngay, erp.week_start AS exam_week_start, erp.code AS exam_week_code, tv.full_name AS tvv,
            c.lich_mt AS lop_lich_mt, c.route AS lop_route,
            ${hocVienLopCuKhiKiem.soLuot ?? SO_LUOT_SQL}
       FROM enrollments e
       JOIN classes c ON c.id = e.class_id
       JOIN students s ON s.id = e.student_id
       LEFT JOIN learning_cycles cy ON cy.student_id = s.id AND cy.status = 'active'
       LEFT JOIN assessment_attempts mt0 ON mt0.id = ${MT0_DAU_VAO_SQL('cy')}
       LEFT JOIN report_periods erp ON erp.id = cy.exam_period_id
       LEFT JOIN users tv ON tv.id = s.consultant_user_id
      WHERE e.class_id IN (${ph}) AND e.status = 'active' AND s.archived_at IS NULL${w.sql}`,
  ).all(...(hocVienLopCuKhiKiem.soLuot ? [thu2] : [thu2, thu2]), ...ids, ...w.ts) as any[];
  if (!hocVienLopCuKhiKiem.soLuot) tachSoLuot(hv);
  return hv;
}

export function danhSachHocVienLop(
  p: Principal, f: { branchId?: number | null; q?: string | null; phamVi?: string | null; cnNho?: number | null; them?: boolean; tvv?: string | null } = {},
  /** Phần nơi gọi sẽ đọc thêm trong cùng request (nhóm "Lớp khác" của ô tìm, số "Đang SOS"): chỉ để gửi câu chung lượt mạng. `emSos` = tập HV của số SOS. */
  kem: { doc?: readonly (() => unknown)[]; emSos?: () => readonly number[]; docSos?: readonly (() => unknown)[] } = {},
): TrangHocVienLop {
  const today = demoToday();
  const conn = db();
  const { coThe, dangDung, chiNhanh, phanCong, lopCuaToi, tvv, tvvDang, cnTvv } = phamViTrang(p, f, today);
  /* TL-HVL: Toàn hệ thống — ba nơi đọc phân công lọc từ một câu. Phạm vi hẹp hơn giữ câu theo lớp: ít dòng hơn cả bảng (đo QL: 2 595 so với 2 630 dòng, thêm 2 câu). */
  const napPhanCong = () => coNho() && dangDung === 'tat-ca' && phanCongDangHoatDong();
  /*
   * Đợt 20 Việc 3 (N387): câu không chờ nhau đi chung lượt mạng. Mỗi `doc…` là phần thân hàm dưới dùng thật; `lan` giữ kết quả đã xong để các vòng gửi không tính lại.
   * `lopGon`: tập lớp có ngay sau câu lớp (`lopTrongPhamVi`, cùng tập + thứ tự với `listClassSummaries`; đang tìm thì cùng luật khớp `lopKhopTim`), không chờ các số đếm của lớp.
   */
  const q = (f.q ?? '').trim();
  const xt = [...lopXemTam(p, today).map((x) => ({ ...x, conXem: true })), ...lopKetThucCuaGv(p).map((x) => ({ classId: x.classId, den: xemCuDen(x.ketThuc, false), conXem: x.conXem }))]
    .filter((x) => can(p, PERMISSIONS.ATTEMPT_VIEW, { classId: x.classId }));   // hết vai ở chi nhánh của lớp thì bấm vào là 403
  const lopToi = new Set(phanCong.map((a) => a.classId));
  const locLop = <T extends { id: number }>(rows: T[]): T[] => (dangDung === 'toi' ? rows.filter((r) => lopToi.has(r.id)) : dangDung === 'cua-toi' ? rows.filter((r) => lopCuaToi.has(r.id)) : rows);
  const docLopXt = () => (conn.prepare(
    `SELECT c.id, c.code, (SELECT COUNT(DISTINCT e.student_id) FROM enrollments e JOIN students s ON s.id = e.student_id WHERE e.class_id = c.id AND (c.status = 'finished' OR (e.status = 'active' AND s.archived_at IS NULL))) AS soHv,
            u.id AS gv, u.full_name AS gvTen, c.status = 'finished' AND ${CON_VIEC_LOP_CU_SQL(String(Number(p.userId)), 'c.id')} AS conViec
       FROM classes c LEFT JOIN users u ON u.id = (SELECT ta.user_id FROM teacher_assignments ta WHERE ta.class_id = c.id AND ta.is_core = 1 AND ta.status = 'active' ORDER BY ta.id LIMIT 1)
      WHERE c.id IN (${xt.map(() => '?').join(',')})`).all(...xt.map((x) => x.classId)) as any[]);
  const docTomTat = lan(() => listClassSummaries(p, {
    branchId: chiNhanh ?? undefined,
    q: f.q ?? undefined,
    /* Phạm vi quyết luôn badge chấm bài: "Lớp tôi dạy" đếm phần mình phải chấm (Q12 — thay cặp nút Tôi / Tất cả). */
    scope: dangDung === 'toi' ? 'mine' : 'managed',
  }));
  const lopPv = lan(() => lopTrongPhamVi(p, chiNhanh ?? undefined) ?? []);
  const lopGon = lan(() => locLop(lopPv().filter(q ? lopKhopTim(q) : () => true).map((c) => ({ id: c.id as number, code: c.code as string, branchId: c.branch_id as number, programmeCode: (c.programme_code ?? null) as string | null }))));
  const docGvcn = (ids: number[]) => conn.prepare(
    `SELECT ta.class_id, u.id, u.full_name FROM teacher_assignments ta JOIN users u ON u.id = ta.user_id
      WHERE ta.class_id IN (${ids.map(() => '?').join(',')}) AND ta.is_core = 1 AND ta.status = 'active' ORDER BY ta.id`,
  ).all(...ids) as any[];
  const docHv = lan(() => (lopGon().length ? docHocVien(lopGon().map((r) => r.id), { tvv: dangDung === 'cua-toi' ? p.userId : tvv }) : []));
  const docCase = lan(() => {
    const chiNhanhCuaLops = [...new Set(lopGon().map((r) => r.branchId))];
    /* RA-2711: nhiều chi nhánh (CX / Admin / BPXL / QT) → MỘT lần `branchIds` (trước một lần mỗi chi nhánh: ×3 câu); xếp lại theo chi nhánh như gọi lần lượt. */
    const thuTuCn = new Map(chiNhanhCuaLops.map((b, i) => [b, i]));
    return chiNhanhCuaLops.length > 1 && chiNhanhCuaLops.every((b) => b != null)
      ? listCases(p, { branchIds: chiNhanhCuaLops as number[], anSauThi: true, chiMo: true }).rows.map((c, i) => ({ c, i }))
        .sort((x, y) => thuTuCn.get(x.c.branchId!)! - thuTuCn.get(y.c.branchId!)! || x.i - y.i).map((x) => x.c)
      : chiNhanhCuaLops.flatMap((b) => listCases(p, { branchId: b, anSauThi: true, chiMo: true }).rows);   // D-01 (N46)
  });
  const docEmTheoLop = lan(() => {
    const emTheoLop = new Map<number, number[]>();
    /* PR-CT: lớp rỗng (em đã chuyển đi hết, GVCN còn phải xác nhận bàn giao) vẫn có thẻ Báo QL theo lớp → cũng nằm trong tập lớp để đếm. */
    for (const { id } of lopGon()) emTheoLop.set(id, []);
    for (const h of docHv()) emTheoLop.set(h.class_id, [...(emTheoLop.get(h.class_id) ?? []), h.id as number]);
    return emTheoLop;
  });
  /* Tìm theo tên/mã HỌC VIÊN thì chỉ em khớp được đếm và được hiện; tìm theo MÃ LỚP thì cả lớp. */
  const docHvKhop = lan(() => {
    const ql = q.toLowerCase();
    const qMa = chuanHoaMaLop(q);
    const maLop = new Map(lopGon().map((r) => [r.id, chuanHoaMaLop(r.code)]));
    const khop = (h: any) => !q
      || (!!qMa && (maLop.get(h.class_id) ?? '').includes(qMa))
      || String(h.full_name ?? '').toLowerCase().includes(ql)
      || String(h.normalized_name ?? '').includes(ql)
      || String(h.student_code ?? '').toUpperCase().includes(q.toUpperCase());
    return docHv().filter(khop);
  });
  const docStanding = lan(() => standingFor(docHvKhop().map((h) => h.id)));
  /* Lượt của HV trong trang và của tập SOS đọc một câu, trước `docStanding`: số SOS không phải đọc lại phần còn thiếu sau trang. */
  const docLuotHv = lan(() => attemptsNewestFirst([...new Set([...docHvKhop().map((h) => h.id as number), ...(kem.emSos?.() ?? [])])]));
  const hvFt = () => { const ft = new Set(lopGon().filter((r) => r.programmeCode === 'FT').map((r) => r.id)); return docHvKhop().filter((h) => ft.has(h.class_id)); };
  const hvChoKq = () => { const cho = new Map(loTrinhChoKetQuaThi(today).map((x) => [x.c.student_id as number, x.c])); return docHvKhop().flatMap((h) => cho.get(h.id) ?? []); };
  /* `docCase` rồi `demLuuTru` rồi HV chờ KQ: cả ba nạp phạm vi HV (`napTruocPhamVi` bỏ em đã nạp) nên nối nhau, không thì câu gửi trước lệch tập em. */
  const docPhamViHv = () => { docCase(); demLuuTruChiDem(p, chiNhanh); napTruocPhamVi(hvChoKq().map((c) => c.student_id as number)); };
  const docDoi = lan(() => (typeof tvvDang === 'number' ? soHvDoiDuoc(p, tvvDang) : 0));   // Đợt 77e
  docTruoc([...(kem.doc ?? []), docDoi, () => kem.emSos?.(), () => q && lopKhopTim(q), napPhanCong, () => chiNhanhTaoLop(p), () => dsTvv(null, cnTvv), () => xt.length && docLopXt(), docTomTat, () => lopGon().length && docPhamViHv(),
    () => lopGon().length && !phanCongDaNap() && docGvcn(lopGon().map((r) => r.id)), () => nhapDiemTheoEm(p, lopGon().map((r) => r.id), today, () => undefined),
    ...docViecTheoLop(p, docEmTheoLop, docCase), () => caseMoTheoEm(docHvKhop().map((h) => h.id)), docLuotHv, docStanding,
    /* Sau `docStanding`, trước `luotXuHuong`: ba nơi cùng nhớ lịch + điểm theo lượt, nơi sau chỉ hỏi lượt nơi trước chưa hỏi. */
    ...(kem.docSos ?? []).map((v) => () => { docLuotHv(); docStanding(); v(); }), () => f.them && tuanThiCuaLuot(docHvKhop().map((h) => h.id as number), docStanding()),
    () => { const ft = new Set(lopGon().filter((r) => r.programmeCode === 'FT').map((r) => r.id)); docHvKhop().forEach((h) => thieuCua(h, ft.has(h.class_id))); }, () => luotXuHuong(hvFt(), docStanding()), () => tuanCuaLuot(hvFt(), docStanding()),
    () => { const bac = emCoBacYThuc(p, docEmTheoLop()); docBaoPhHv(docHvKhop().map((h) => h.id as number).filter((id) => bac.has(id))); }, () => docHvKhop().forEach((h) => examPlanOf(h)),
    /* ponytail: 20 HV chờ KQ đầu tiên hỏi quyền chung lượt, HV thứ 21 trở đi hỏi lẻ như cũ. */
    ...Array.from({ length: 20 }, (_, i) => () => { if (!lopGon().length) return; docPhamViHv(); const c = hvChoKq()[i]; if (c) coTheNhapThiThat(p, c); })]);
  napPhanCong();
  /*
   * "+ LỚP MỚI" đầu trang: không gắn với lớp nào — PR-QU (B) kiểm `CLASS_CREATE` theo TỪNG chi nhánh đang hoạt động (không chỉ chi nhánh
   * người xem thấy được: GV được cấp riêng `class.create` ở một chi nhánh vẫn chỉ "thấy" lớp mình dạy).
   */
  const coTheTaoLop = chiNhanhTaoLop(p).length > 0;
  /* HV-LOC-TVV: ô "TVV ▾" — đang chọn + TVV của chi nhánh (`dsTvv`, cùng ô Lịch Test); MỘT câu. */
  const phamVi = { coThe, dangDung, chiNhanh, tvv: { dang: tvvDang, ds: dsTvv(null, cnTvv).map(({ id, ten }) => ({ id, ten })), doi: docDoi() } };
  const demLuuTru = demLuuTruChiDem(p, chiNhanh);   // N201: chỉ đếm · PR-18 (K4-02): theo chi nhánh đang xem = `?cn=` của link Lưu trữ
  /* N359 ③, N550: mục "Lớp từng dạy" cuối danh sách — số HV đang học + GVCN đọc ngay trong câu mã lớp. */
  const lopXt = new Map<number, any>(xt.length ? docLopXt().map((r) => [r.id, r]) : []);
  const lopChiXem = xt.filter((x) => lopXt.has(x.classId)).map((x) => {
    const l = lopXt.get(x.classId)!;
    return { id: x.classId, code: l.code as string, den: l.conViec ? XEM_TOI_KHI_XONG : x.den, conXem: x.conXem || !!l.conViec, soHv: l.soHv as number, gvcn: l.gv ? { id: l.gv as number, name: l.gvTen as string } : null };
  });
  /* Đang tìm: hỏi theo mọi lớp trong phạm vi (không lọc tìm); không tìm thì đọc cờ của các hàng (dưới). */
  const themTheoPhamVi = q
    ? lopPv().some((c) => duocThemHv(p, c.id))
    : null;

  const base = docTomTat();
  if (base.scopeEmpty) return { rows: [], scopeEmpty: true, phamVi, dem: demRong(), hocVien: [], coTheTaoLop, coTheThemHocVien: false, demLuuTru, lopChiXem };
  const lops = locLop(base.rows);
  if (!lops.length) return { rows: [], scopeEmpty: false, phamVi, dem: demRong(), hocVien: [], coTheTaoLop, coTheThemHocVien: !!themTheoPhamVi, demLuuTru, lopChiXem };

  const ids = lops.map((r) => r.id);

  const gvcn = new Map<number, { id: number; name: string }>();
  const da = phanCongDaNap(), trongTrang = new Set(ids);
  for (const r of da ? da.filter((a) => a.isCore && trongTrang.has(a.classId)).map((a) => ({ class_id: a.classId, id: a.userId, full_name: a.ten })) : docGvcn(ids)) if (!gvcn.has(r.class_id)) gvcn.set(r.class_id, { id: r.id, name: r.full_name });

  /*
   * Học viên đang học, không tính em đã lưu trữ — đúng cách `studentCount` của lớp đếm (Q18).
   *
   * PR-Qa (17, sửa theo rà soát planning): dựng TRƯỚC bước tính Case — `hv` đã có sẵn `class_id`
   * HIỆN TẠI của từng em, dùng lại để gom Case về đúng lớp em đang học, thay vì tự viết thêm một
   * câu SQL enrollment→class riêng (như hàm dựng riêng cũ ở `dongHocVien.ts` từng làm).
   */
  const hv = docHv();
  const lopCuaHv = new Map<number, number>(hv.map((h) => [h.id as number, h.class_id as number]));

  /*
   * Case của cả lô, đọc MỘT LẦN CHO MỖI CHI NHÁNH thực sự xuất hiện trong `lops` — không phải một lần
   * cho TOÀN BỘ hệ thống (`listCases(p, {})` không lọc phạm vi gì từng khiến hàm dựng riêng cũ quét
   * mọi Case rồi gọi `can()` từng dòng, chậm hàng chục giây trên Turso), và không gọi lần thứ hai cho
   * cùng việc (bản cũ gọi riêng một lần cho số Case từng lớp, một lần khác cho cờ lọc từng học viên).
   * Khi đang xem MỘT chi nhánh (`chiNhanh` đã set), `lops` chỉ có đúng một branchId nên đây gọn lại
   * thành đúng MỘT lời gọi — y hệt hành vi cũ.
   */
  const allCases = docCase();

  /* Số Case đang mở của mỗi lớp — tra lớp HIỆN TẠI của học viên qua `lopCuaHv`, chỉ tính em đang học. */
  const soCaseByClass = new Map<number, number>();
  for (const c of allCases) {
    if (c.status === 'done' || c.studentId === null) continue;
    const classId = lopCuaHv.get(c.studentId);
    if (classId === undefined) continue;
    soCaseByClass.set(classId, (soCaseByClass.get(classId) ?? 0) + 1);
  }

  /* Việc tiếp theo của em (chip Cần làm), yêu cầu chờ duyệt, em quá hạn theo lớp — MỘT hàm dùng chung với `classOverview`. */
  const emTheoLop = docEmTheoLop();
  const ndEm = nhapDiemTheoEm(p, ids, today, (sid) => lopCuaHv.get(sid));
  const vl = viecHocVienTheoLop(p, {
    emTheoLop, cases: allCases, homNay: today, chuongTrinhTheoLop: new Map(lops.map((r) => [r.id, r.programmeCode ?? null])),
    nhapDiemTheoEm: ndEm,
  });

  /*
   * KỸ NĂNG SỬA ĐƯỢC của từng lớp, đọc MỘT LẦN cho cả lô — cùng khuôn `classes.ts` dùng để dựng `mySkills`/`editableByClass`
   * (mục "Lớp FT và lớp thường có bộ kỹ năng khác nhau"). `editableSkills` tự gọi `can(p, SCORE_EDIT, {classId, skill})`
   * cho từng môn, kèm đường sửa hộ `SCORE_OVERRIDE` — nên "có nhập điểm được không" ở đây khớp đúng công thức
   * `viewer.canEnterScores` của `classOverview` (Task 6), không tự chế một logic quyền song song đọc thẳng `phanCong`.
   */
  const programmes = allProgrammes();
  const skillsByClass = new Map<number, string[]>();
  for (const r of lops) {
    const prog = r.programmeCode ? programmes.get(r.programmeCode) ?? null : null;
    skillsByClass.set(r.id, prog?.skills ?? [...ENTRY_SKILLS]);
  }

  const rows: LopHocVienLop[] = lops.map((r) => {
    return {
      ...r,
      gvcn: gvcn.get(r.id) ?? null,
      soCaseMo: soCaseByClass.get(r.id) ?? 0,
      soChoDuyet: vl.soChoDuyet.get(r.id) ?? 0, soEmQuaHan: vl.soEmQuaHan.get(r.id) ?? 0,
      tuanKetThuc: r.startWeekStart && r.totalWeeks ? addDays(r.startWeekStart, (r.totalWeeks - 1) * 7) : null,
      viewer: {
        coTheSuaHocVien: can(p, PERMISSIONS.STUDENT_EDIT, { classId: r.id }),
        /* OV-13p: "+ Học viên" theo `duocThemHv` (TVV / CX / Admin có, không có `student.edit`). */
        coTheThemHocVien: duocThemHv(p, r.id),
        coTheBaoCase: can(p, PERMISSIONS.SOS_REPORT, { classId: r.id }),
        coTheGhiViPham: can(p, PERMISSIONS.VIOLATION_RECORD, { classId: r.id }),
        coTheNhapDiem: editableSkills(p, r.id, skillsByClass.get(r.id) ?? [...ENTRY_SKILLS]).length > 0,
        /* PR-LT: badge "Hết khoá" bấm được — cùng luật với classOverview.viewer.coTheChuyenTiep (Q2). */
        coTheChuyenTiep: can(p, PERMISSIONS.CLASS_EDIT, { classId: r.id }),
        coTheSuaThongTin: can(p, PERMISSIONS.STUDENT_EDIT_INFO, { classId: r.id }),
        coTheSuaThem: can(p, PERMISSIONS.STUDENT_EDIT_MORE, { classId: r.id }),
        /* F14: cùng cờ ⋯ hồ sơ lớp; suy từ quyền đã nạp, 0 câu thêm (chi nhánh của lớp đã nhớ từ các cờ trên). */
        coTheSuaLoTrinh: can(p, PERMISSIONS.CYCLE_EDIT, { classId: r.id }),
        coTheNhapThiThat: laAdminCua(p, { classId: r.id }),
        laGvLop: hasAssignment(p, { classId: r.id }, 'any'),
        coTheChuyenLop: duocChuyenLop(p, r.id),
        coTheTamDung: can(p, PERMISSIONS.CYCLE_EDIT, { classId: r.id }) || laAdminCua(p, { classId: r.id }),
      },
    };
  });

  const hvKhop = docHvKhop();

  const standing = docStanding();

  /* OV-15h2 (ý 3): nhãn Bộ lọc thêm — CHỈ khi web hỏi (`them=1`, người dùng mở Bộ lọc thêm): lần mở trang thường không thêm câu đọc. */
  const them = f.them ? nhanLocThem(hvKhop.map((h) => h.id as number), allCases, standing, vl.chiTiet) : null;
  const laFt = new Map(lops.map((r) => [r.id, r.programmeCode === 'FT']));
  /* OV-14b: lọc "Đã thi · chờ kết quả" — cùng tập với chip TVV / CX (`hvCuaToi.ts`). */
  const daThi = new Map(loTrinhChoKetQuaThi(today).map((x) => [x.c.student_id as number, x.c]));
  const hang = hangHvFt(hvKhop.filter((h) => laFt.get(h.class_id)), standing, allCases, vl);
  /* K7: Trao đổi với PH, họp của lần xử lý (HV có chip bậc) — MỘT câu. */
  const sauXuLy = docBaoPhHv(hvKhop.map((h) => h.id as number).filter((id) => vl.yThucHop.has(id)));
  /* RA-2711: `coTheNhapThiThat` hỏi chi nhánh của từng em chờ KQ — nạp một câu cho cả lô (trước 2 câu mỗi em). */
  napTruocPhamVi(hvKhop.filter((h) => daThi.has(h.id)).map((h) => h.id as number));
  const hocVien: TrangHocVienLop['hocVien'] = hvKhop.map((h) => {
    const loc: LocHocVien[] = ['tat-ca'];
    const ft = !!laFt.get(h.class_id);
    /* T58/K2-02: "Đang SOS" chỉ Fast Track — lớp thường có "SOS n" theo số môn trượt nhưng không phải cờ của chip này. */
    if (ft && (standing.get(h.id)?.sosLevel ?? 0) > 0) loc.push('sos');
    const v = vl.theoEm.get(h.id);
    if (v?.viec.some((x) => x.tone === 'danger' || x.tone === 'warn')) loc.push('can-lam');
    /* PR-S4F #4: cùng điều kiện với `soEmQuaHan` (viecHocVienTheoLop) — badge "n HV quá hạn việc" = số dòng khi bấm. */
    if (v?.viec.some((x) => x.tone === 'danger')) loc.push('qua-han');
    if (v?.choDuyet) loc.push('cho-duyet');
    const thieu = thieuCua(h, ft);
    if (thieu.length) loc.push('thieu_tt');
    if (daThi.has(h.id)) loc.push('da-thi');
    /* OV-12f: tên + mã + ô thiếu — dòng "Thiếu thông tin" / "Chờ duyệt" của góc Cần làm (em không có việc ở Công việc vẫn có tên). */
    const nd = ndEm.get(h.id);
    const kq = daThi.get(h.id);
    const y = vl.yThucHop.get(h.id), sx = sauXuLy.get(h.id);
    const dv = dauVaoCua(h, JSON.parse(h.dau_vao_mt)), vao = ft ? dauVaoXem(dv) : { v: dv?.overall ?? null };   // N539 ㉔, N593: thiếu kỹ năng thì số tạm
    return { id: h.id as number, classId: h.class_id as number, loc, khung: ft ? 'ft' as const : 'thuong' as const,
      ten: h.full_name as string, ma: (h.student_code ?? '') as string, ...(thieu.length ? { thieu: thieu.map((m) => m.label) } : {}),
      ...(them ? { them: them.get(h.id as number) } : {}), ...(ft && hang.has(h.id) ? { hang: hang.get(h.id) } : {}),
      ngaySinh: h.dob ?? null, dauVao: vao.v, ...(dv?.mt0 ? { dauVaoMt0: true as const } : {}), ...(vao.du ? { dauVaoDu: vao.du } : {}),
      ...(h.cycle_id ? { target: { so: h.target_score ?? null, kck: !!h.khong_cam_ket } } : {}),
      ...(y ? { yThuc: { bac: y.bac, dang: y.dang || !!sx?.hop || (!!sx?.baoPh && !sx.baoPh.xong), hop: { canLam: y.canLam, viPhamCho: y.viPhamCho, lanNay: y.lanNay, baoPh: sx?.baoPh ?? null } } } : {}),
      tvv: h.tvv ?? null, lich: trangThaiLichThi(h, examPlanOf(h), today),
      /* UI-HV-LOP (XM-2): ⋯ dòng em có "Nhập điểm" chỉ khi người xem còn ô chờ nhập của em — lượt sớm nhất còn nợ (`nhapDiemTheoEm`, cùng nguồn Công việc). */
      ...(nd?.thuTu ? { nhapDiem: { kind: nd.thuTu.kind, attemptNo: nd.thuTu.attempt_no, luotLop: nd.thuTu.luot_lop, dot: nd.dot } } : {}),
      ...(kq ? { choKq: { cycleId: kq.id as number, coTheNhap: coTheNhapThiThat(p, kq) } } : {}) };
  });
  /* U04-3 (chủ SP 03/11 khuya): em Kết thúc học không còn trong danh sách — xem ở hồ sơ lớp tab Học viên · Lưu trữ · Ctrl K (bỏ khối OV-11g, bớt 1 câu). */
  const coTheThemHocVien = themTheoPhamVi ?? rows.some((r) => r.viewer.coTheThemHocVien);
  return { rows, scopeEmpty: false, phamVi, dem: demLoc(hocVien, 'tat-ca'), hocVien, coTheTaoLop, coTheThemHocVien, demLuuTru, lopChiXem };
}

/**
 * GIAM-DOC-0611: CHỈ cờ "Thiếu thông tin" của từng em (chip TVV / CX — `chipHocVien`), không dựng cả trang Học viên & Lớp (Case, việc, điểm, lưu trữ…).
 * Cùng phạm vi (`phamViTrang`), cùng tập lớp (`lopTrongPhamVi` = hàng của `listClassSummaries` khi không tìm), cùng câu em (`docHocVien`), cùng `thieuCua`
 * → cùng kết quả với `danhSachHocVienLop(p, f).hocVien` (thứ tự dòng, em học hai lớp hai dòng). Chỉ trả dòng có ô thiếu.
 */
export function thieuThongTinHocVien(p: Principal, f: { branchId?: number | null; phamVi?: string | null }): { id: number; thieu: string[] }[] {
  const { dangDung, chiNhanh, phanCong, lopCuaToi, tvv } = phamViTrang(p, f, demoToday());
  const lopToi = new Set(phanCong.map((a) => a.classId));
  const lops = (lopTrongPhamVi(p, chiNhanh ?? undefined) ?? [])
    .filter((c) => (dangDung === 'toi' ? lopToi.has(c.id) : dangDung === 'cua-toi' ? lopCuaToi.has(c.id) : true));
  if (!lops.length) return [];
  const laFt = new Map(lops.map((c) => [c.id as number, c.programme_code === 'FT']));
  return docHocVien(lops.map((c) => c.id as number), { tvv: dangDung === 'cua-toi' ? p.userId : tvv })
    .map((h) => ({ id: h.id as number, thieu: thieuCua(h, !!laFt.get(h.class_id)).map((m) => m.label) }))
    .filter((h) => h.thieu.length);
}

/** Chỉ lộ trình của em có Overall ở lượt ≥ MT1 — mới có Xu hướng (TD3-b: không đọc lượt của em không cần). */
const luotXuHuong = (hv: readonly any[], standing: Map<number, Standing>) =>
  luotTheoLoTrinh(hv.map((h) => standing.get(h.id)).filter((st) => st?.overall != null && (st.attemptNo ?? 0) > 0).map((st) => st!.cycleId!).filter(Boolean));
function tuanCuaLuot(hv: readonly any[], standing: Map<number, Standing>): Map<string, string> {
  /* Tuần thi của lượt `standing` theo nhãn tuần (`periodCode` "W1 SEP 2026" kèm năm) — một câu, mỗi tuần một dòng. */
  const tuanCua = new Map<string, string>();
  theoLo([...new Set(hv.map((h) => standing.get(h.id)?.periodCode).filter((x): x is string => !!x))], (lo, ph) => {
    for (const r of db().prepare(`SELECT code, week_start FROM report_periods WHERE code IN (${ph})`).all(...lo) as any[]) tuanCua.set(r.code, r.week_start);
  });
  return tuanCua;
}

/** Phần sau khi xử lý vi phạm của từng HV: Trao đổi với PH (`baoPh`) + còn họp của lần xử lý chưa xong (`hop`). MỘT câu mỗi lô. */
function docBaoPhHv(ids: number[]): Map<number, { baoPh: YThucDongHv['hop']['baoPh']; hop?: true }> {
  const ra = new Map<number, { baoPh: YThucDongHv['hop']['baoPh']; hop?: true }>();
  theoLoJson(ids, (json) => {
    for (const r of db().prepare(`SELECT v.student_id AS student_id, ${NHAN_BP_SQL('v')} AS nhan, v.trang_thai AS trang_thai,
        (SELECT MIN(l.ngay) FROM viec_bao_ph_lan l WHERE l.viec_id = v.id AND l.ket_qua = 'da_bao') AS ngay
        FROM viec_bao_ph v WHERE v.id IN (SELECT COALESCE(MIN(CASE WHEN x.trang_thai = 'mo' THEN x.id END), MAX(x.id)) FROM viec_bao_ph x
          WHERE x.student_id IN (${DS_JSON}) AND x.phoi_hop_id IS NULL AND x.tinh_hinh_id IS NULL AND x.lenh_chuyen_id IS NULL AND x.nhac_nho_id IS NULL GROUP BY x.student_id)
        UNION ALL SELECT m.student_id, NULL, 'hop', NULL FROM meeting_phan m WHERE m.student_id IN (${DS_JSON}) AND m.xu_ly_id IS NOT NULL AND m.trang_thai = 'mo'`).all(json, json) as any[]) {
      if (r.trang_thai === 'hop') { ra.set(r.student_id, { baoPh: null, ...ra.get(r.student_id), hop: true }); continue; }
      /* Rà 25/11 PR 2: CÙNG việc với hàng em tab Ý thức (`baoPhMoiNhat`, board.ts) — việc mở cũ nhất, hết việc mở thì mới nhất; việc bị bỏ không có chip. */
      if (r.trang_thai !== 'bo') ra.set(r.student_id, { ...ra.get(r.student_id), baoPh: { lan: r.nhan, xong: r.trang_thai === 'xong', ngay: r.ngay ?? null } });
    }
  });
  return ra;
}

/**
 * TRƯỜNG HÀNG HV (SV-SO3, `HangHv`) cho em Fast Track. MT gần nhất = lượt của `standing` với CHÍNH Overall / kỳ vọng / SOS của nó (cùng số cột Kết quả các màn);
 * tuần (theo `periodCode`) + 5 ô điểm (`diemCuaLuot` đã nạp ở `standingFor`); Xu hướng = `luotTruocCoOverall` (cùng hàm So lượt trước của Kết quả MT). Case / PA đọc từ
 * `viecHocVienTheoLop` đã chạy cho trang. Thêm: tuần (1 câu) + `luotTheoLoTrinh` (1 câu / lô, chỉ em có Xu hướng).
 */
function hangHvFt(hv: readonly any[], standing: Map<number, Standing>, allCases: readonly MappedCase[],
  vl: { hoTro: Map<number, { soPa: number; quaHan: boolean }> }): Map<number, HangHv> {
  const out = new Map<number, HangHv>();
  if (!hv.length) return out;
  const theoCy = luotXuHuong(hv, standing);
  const tuanCua = tuanCuaLuot(hv, standing);
  const diem = diemCuaLuot(hv.map((h) => standing.get(h.id)?.attemptId).filter((x): x is number => !!x));
  const soCase = new Map<number, number>();
  for (const c of allCases) if (c.status !== 'done' && c.studentId !== null) soCase.set(c.studentId, (soCase.get(c.studentId) ?? 0) + 1);
  for (const h of hv) {
    const st = standing.get(h.id);
    const ds = st?.cycleId ? theoCy.get(st.cycleId) : undefined;
    const coLuot = st?.attemptId != null && st.attemptNo != null;
    const truoc = coLuot && st!.overall !== null ? luotTruocCoOverall(ds, st!.attemptNo!) : null;
    const dong = (k: string) => (coLuot ? diem.get(st!.attemptId!)?.find((r) => r.skill === k) : undefined);
    const band = (k: string) => dong(k)?.band ?? null;
    /* U04-1: L, R [số câu, tổng] · W, S [c1–c4] — chỉ ô có thành phần (ô chỉ có band không bấm được). */
    const tp = (k: string) => { const r = dong(k); if (!r) return undefined;
      const x = k === 'listening' || k === 'reading' ? [r.raw_score, r.raw_total] : [r.c1, r.c2, r.c3, r.c4];
      return x.some((v) => v != null) ? x : undefined; };
    const sos = st?.sosLevel && st.sosLevel > 0 ? st.sosLevel : null;
    out.set(h.id, {
      loTrinh: { mt: h.so_mt_xong ?? 0, soMt: h.so_mt_tong ?? 0,
        target: h.target_score ?? null, kck: !!h.khong_cam_ket, ...(h.route && h.lop_route && h.route !== h.lop_route ? { khacLop: tenRoute(h)! } : {}) },
      mtGan: coLuot ? { id: st!.attemptId!, mt: st!.attemptNo!, tuan: st!.periodCode ? tuanCua.get(st!.periodCode) ?? null : null, ovr: st!.overall, kyVong: st!.expectation,
        kn: { L: band('listening'), R: band('reading'), W1: band('writing1'), W2: band('writing2'), S: band('speaking') },
        tp: Object.fromEntries(([['L', 'listening'], ['R', 'reading'], ['W1', 'writing1'], ['W2', 'writing2'], ['S', 'speaking']] as const)
          .map(([n, k]) => [n, tp(k)]).filter((x) => x[1])) } : null,
      xuHuong: truoc ? { lech: st!.overall! - truoc.ovr, soMt: truoc.mt } : null,
      ke: st?.nextAttemptLabel ? { luot: st.nextAttemptLabel, kyVong: st.nextKyVong ?? null } : null,
      hoTro: { sos, kyNang: sos ? (st?.belowSkills ?? []).map((b) => b.skill) : [], soCase: soCase.get(h.id) ?? 0,
        soPa: vl.hoTro.get(h.id)?.soPa ?? 0, quaHan: vl.hoTro.get(h.id)?.quaHan ?? false },
    });
  }
  return out;
}

/** Tuần thi của lượt gần nhất từng em (Bộ lọc thêm). */
function tuanThiCuaLuot(ids: readonly number[], standing: Map<number, unknown>): Map<number, string> {
  const luot = [...new Set(ids.map((id) => (standing.get(id) as KetQuaVao | undefined)?.attemptId).filter((x): x is number => !!x))];
  const tuan = new Map<number, string>();
  theoLo(luot, (lo, ph) => {
    for (const r of db().prepare(
      `SELECT k.attempt_id, MIN(pr.week_start) AS tuan FROM attempt_skills k JOIN report_periods pr ON pr.id = k.planned_period_id
        WHERE k.attempt_id IN (${ph}) AND k.required = 1 AND k.sit_status != 'cancelled' GROUP BY k.attempt_id`).all(...lo) as any[]) tuan.set(r.attempt_id, String(r.tuan).slice(0, 10));
  });
  return tuan;
}

/**
 * NHÃN BỘ LỌC THÊM của từng em (OV-15h2 ý 3) — cùng nguồn trang đã đọc: Case đang mở (`ct` — `chiTietCaseMo` của `viecHocVienTheoLop`, trạng thái V4 + PA), kết quả gần nhất
 * (`standing`). Thêm: một câu tuần thi của lượt gần nhất (mỗi lô ≤ 900 lượt).
 */
function nhanLocThem(ids: readonly number[], allCases: readonly MappedCase[], standing: Map<number, unknown>, ct: ReadonlyMap<number, CaseChiTiet>): Map<number, ThemEm> {
  const co = new Set(ids);
  const mo = allCases.filter((c) => c.status !== 'done' && c.studentId !== null && co.has(c.studentId));
  const caseEm = new Map<number, { k: string; pa: { xong: boolean }[] }[]>();
  for (const c of mo) {
    const x = ct.get(c.id);
    if (x) caseEm.set(c.studentId!, [...(caseEm.get(c.studentId!) ?? []), { k: x.trangThai.k, pa: x.pas }]);
  }
  const st = (id: number) => (standing.get(id) as KetQuaVao | undefined) ?? null;
  const tuan = tuanThiCuaLuot(ids, standing);
  return new Map(ids.map((id) => {
    const s = st(id);
    return [id, { case: nhomCaseEm(caseEm.get(id) ?? []), kn: kyNangLoc(s), kq: ketQuaLoc(s), tuan: s?.attemptId ? tuan.get(s.attemptId) ?? null : null }];
  }));
}

/** PR-QU (B): chi nhánh đang hoạt động mà người này tạo lớp được (`duocTaoLop`: `class.create` phủ chi nhánh đó, hoặc Admin chi nhánh đó). */
export function chiNhanhTaoLop(p: Principal): number[] {
  return (db().prepare(`SELECT id FROM branches WHERE status = 'active' ORDER BY id`).all() as any[])
    .map((r) => r.id as number).filter((b) => duocTaoLop(p, b));
}

/**
 * PR-NV (T9): chi nhánh mặc định gợi ý cho Quản lý / Quản trị — vai Quản lý ở chi nhánh nào (nhiều → nơi dạy nhiều lớp hơn), không thì
 * chi nhánh có nhiều lớp mình dạy / chủ nhiệm nhất. Vai khác (GV dạy hai chi nhánh giữ "Tất cả") hoặc không chọn được → null.
 */
export function goiYChiNhanh(p: Principal, homNay: string): number | null {
  if (!laVaiQuanLy(p.roleKeys)) return null;
  const quanLy = [...new Set(p.grants.filter((g) => g.roleKey === 'manager' && g.branchId !== null).map((g) => g.branchId as number))];
  const lop = bangLop();
  const lopDay = [...new Set(p.assignments
    .filter((a) => a.effectiveFrom <= homNay && (!a.effectiveTo || a.effectiveTo >= homNay)).map((a) => a.classId))]
    .map((id) => lop.get(id)?.branchId).filter((b): b is number => typeof b === 'number');
  return chiNhanhMacDinh({ daChon: null, quanLy, lopDay, cuoi: null });
}
