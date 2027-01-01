import { capNhatConOCho, lopDangHocCua } from './conOCho.ts';
import { vaiViecMtEm } from '../worklist/viecKhoa.ts';
import { docChoSoNghiaVu, ghiSoLuot } from '../phanTich/soNghiaVu.ts';
import { DS_JSON, db, docGoi, docKhiMo, docNho, docTruocGhi, ghiGop, theoLo, theoLoJson, tx } from '../db.ts';
import { ngayNgan, O_TRONG, laMtFt, tieuChiNganCua, luotLop, laMtThem, khongKyVong, MAU_MO_TA_CASE, gonMau, caseCategoryLabel, ASSESSED_SKILLS, ASSESSED_SKILL_LABEL, tenKhac, boMonDaBo, duongDotTest, ENTRY_SKILLS, ENTRY_SKILL_SHORT, LY_DO_KHONG_HOC, NO_SHOW_OVERRIDDEN_NOTE, CHAM_CHEO, O_FT_XONG_SQL, addDaysIso, canChamCheo, dotGvCham, mondayOfDate, soSanhLop, LOI_MOT_KIEU, caHaiKieu, PERMISSIONS, awaitingScore, kyNangXongThieu, laChamCheo, cachHuyLuot, kiemBand, kiemTieuChi, LOI_TIEU_CHI_NGUYEN, kiemNhanXet, TRAN_CHU, kiemNhomNguyenNhan, kiemMt0Moi, kiemSoMtMoi, coMt0, nenCoNhanXetMt, canNhomNguyenNhan, docNhomNguyenNhan, issueLabel, thieuNhanXetMt, type ThieuNhanXet, daHuyThat, kyNangHuy, kyNangSosMt0, laMt0, laMtCu, laMtCuKyNang, ngay, dauTruCuaO, noShowText, pendingSkillsOf, soMtKeTiep, tenGvCham, tenMon, tuanHocCuaMt, tuanLich, vangSeRa, type VangRa, type CachHuy, CASE_CATEGORY_LABEL, INTERVENTION_KIND_LABEL, SYSTEM_CLOSE_REASON_LABEL, categoryOf, type CaseCategory, type InterventionKind, type AssessedSkill, type EntrySkill, CAU_DA_DOI_VANG, duocHoanTacVang, type KetQuaVang, type NoShowState, type PendingCell, type SkillProgress, type WorkScope, boMonTheoLuot, daGhiLuot, khoaBai, nhanBai, baiQuaHan30, viPhamThuTuMt } from '../../../shared/domain/index.ts';
import { demoToday } from '../demoConfig.ts';
import { giaoCham, giuOGhi, gvTheoCot, nguoiGiuO, oCuaToi, oQuaHanCuaToi, phanCongDangHieuLuc, vaiGiuBaiQuaHan } from '../worklist/scoreDebt.ts';
import { docGvChamCot, docGvChamCotLo } from '../cham/gvChamCot.ts';
import { badRequest, canXacNhan, chuTuDo, forbidden, isIsoDate, loi, notFound, nowIso } from '../util.ts';
import { diemGon, dotHoanTat, dotHoanTatMany, kiemLopKetThuc, laLopKetThuc, quyenSuaSauHoanTat } from './hoanTat.ts';
import {
  CHU_CHAN_NHAP_DIEM, bangLop, can, giuOCu, themLopCu, classScopeSql, coTheXemLuotCham, emChiXemBoTro, xemLuotQuaLopDangHoc, defaultWorkScope, editableSkills, isCoreTeacherOf, laGvSpeaking, lopDayDu, lopFtChoGvSpeaking, lopMt0ChoGvSpeaking, LOP_NAY_SQL, lopSChiNhanhKhac, mySkills, qlDiem, require_, requireXemLuotCham, scopeFor, scopeLichTest, scopeXemLuotCham, scoreEditPath, type LuotQuyen,
  type Principal,
} from '../permissions.ts';
import { bpxlVuongDiem, chanBpxlCoDiem, choHuyKhoiPhucLichTest, choKhoiPhucLuot, choSuaLichTest, duocBoKyNang, laBpxlXepLich, requireSuaLichTest } from '../platform/moSuaLichTest.ts';
import { addJourney, ghiHanhTrinh, notify, ghiNhatKy, writeAudit } from '../platform/audit.ts';
import { baoTheoDoi } from '../worklist/giaoViec.ts';
import {
  ScoreError, assessedSkillOf, bandFromCriteria, bandFromRaw, entrySkillsOf, evaluateAttempt,
  boTaskTrong, oNhapHoc, expectationFor, failingEntrySkills, isCriteriaSkill, isRawSkill, type AttemptResult,
} from './scoring.ts';
import { mondayOf, quaHanNhapDiem, weekInfo } from '../platform/week.ts';
import { DUNG_GOM, coKhoa, datGoiY, daXacNhan, datNho, nho, nhoTheoBang, nhoTheoId } from '../platform/nguCanhRequest.ts';
import { LOAI_BO_VANG, chupSauLuu, chupTruocLuu, luuCoHoanTacHuy, luuHoanTacDiem } from './hoanTacDiem.ts';
import {
  boMonCuaLuot, checkWeekVsNeighbours, completionWeekOf, ensureSkillRows, kiemDaToiTuanThi, kiemVuot, tuanCuoiSauKhiDoi, loadSkillRows, logSchedule, recomputeCompletionWeek, scoringModeOf, tinhLaiMtCu,
  CAU_XOA_DIEM, setSkillScope, setSkillWeek, skillScheduleOf, skippedSkillsOf, viewSkill, boTaskCuaDong, MON_MOT_LUOT_SQL,
  type SkillRow, type SkillScheduleView,
  chanCuoiTuan, docChoDoiVeTuan, doiVeTuanNayNeuChua, docMtTuanXong, giuThuTuMt, khongChanThuTu, ghiSitStatus, tuanCacKyNang, tuanTheoId, NGUON_LICH_KN, chuKyHoc, tuanThiGoiY,
  laLuotMt,
} from './skillSchedule.ts';
import {
  canRequest as canRequestAbsence, chotVangNgay, dauDaChot, duocGoDau, goVangDaChot, pendingMove, pendingMovesFor, rutDeNghiDoi,
} from './absence.ts';
import { docChoCaseCuaO, docChoXetSos, raiseSignalsForResult } from '../cases/sos.ts';
import { reconcileCorrectedSignals, tinHieuConHieuLuc, withdrawSignalsNoLongerValid } from '../cases/signals.ts';
import { LY_DO_KHI_MO_LAI } from '../cases/sosState.ts';
import { chinhKyNangCho, datLaiCho } from '../cases/chonKyNang.ts';
import { dongBoNguyenNhanMt } from '../cases/nguyenNhanO.ts';
import { dienMocQuyChe, hvCuaMoc, mtDoiTuan } from '../cases/sosAuto.ts';
import { currentCycle, cycleById, examPlanOf, luotSoCuaLoTrinh, soMtThemCua } from './cycles.ts';
import { closeCasesBySystem, moLaiCaseHeThongDong } from '../cases/systemClose.ts';
import {
  banHuyLuotCua, banMoCuaO, catDiemO, catHuyLuot, dongBanCat, ketQuaHuyCua, traBanDoiVuot, traBanHuyLuot, traYeuCauCat, yeuCauChoCua, type BanHuyLuot,
} from './ketQuaHuy.ts';
import { chuanHoaNguoiThucHien } from '../cases/nguoiThucHien.ts';
import { caseCuaLuot, docCaseCuaLuot } from '../cases/caseLop.ts';
import { allProgrammes, chuongTrinhCuaLuot, chuongTrinhTyLeCuaLuot, dongLopLuoi, evaluateRegular, isRatioClass, kemTenBai, maCtCuaLuot, nguongDatLop, refreshRegularOutcome, tenBaiLop } from '../normal/regular.ts';
import { HV_DANG_HOC_SQL, LOP_CON_VIEC_SQL, LUOT_HIEN_TAI_SQL, QUAY_LAI_SQL, oConNoKhiDung } from '../students/tamDung.ts';
import { lamMoiDiemBanChup } from '../loTrinh/banChup.ts';
import { dongBoCheTaiFinal } from '../normal/cuoiKhoa.ts';
import { lichMtCua } from '../classes/schedule.ts';
import { lan } from '../classes/dongHocVien.ts';
import { moLaiLop } from '../classes/xoaKetThucLop.ts';
import { sExCuaHv } from '../cham/sExpert.ts';
import { tuanKnSql, MT0_THEO_EM_SQL, MT_THEO_EM_SQL, dauVaoTuMt0, finalLenFt } from './mt0.ts';
import { LT_DONG_SQL, MOC_N199_SQL, chanLtDong, choDiemLtDong, khoaLtDong, luotLtChiXem, luotLtDong, nhanLoTrinhCua } from './loTrinhDong.ts';
import { fmtBand, thoiGianThongBao } from '../../../shared/domain/display.ts';
import { chuHeThong } from '../../../shared/domain/chuHeThong.ts';
import { dongBoViecTvvLuot } from '../yThuc/baoPhTvv.ts';

export type ScoreRow = {
  id: number; skill: EntrySkill;
  raw_score: number | null; raw_total: number | null;
  c1: number | null; c2: number | null; c3: number | null; c4: number | null;
  band: number | null; result_date: string | null; note: string | null;
  entered_by: number | null; entered_at: string | null;
  entered_by_name?: string | null;
  /** Dấu '-' "không có bài" (PR-G) — tuần lịch lúc báo, người báo, lúc báo, báo muộn (C10), đã chốt chưa. */
  no_show_period_id?: number | null; no_show_by?: number | null; no_show_at?: string | null;
  no_show_late?: number | null; no_show_settled_at?: string | null; no_show_cu?: number | null;
  /** PR-BV: thứ Hai của tuần có dấu "-" (JOIN sẵn — ô `daChot` không hỏi lẻ từng ô). */
  no_show_week_start?: string | null;
  /** OV-4b: tên người ghi "-" (JOIN sẵn — hộp ô Vắng "Ghi 11/10 bởi …"). */
  no_show_by_name?: string | null;
  /** PR-HSM (T39): nhận xét của bài nhập (W1/W2/S) + GV chấm Speaking (tài khoản hoặc tên ngoài; tên tài khoản join sẵn). */
  comment?: string | null; examiner_user_id?: number | null; examiner_name?: string | null; examiner_user_name?: string | null;
  /** PR-Pb2-b (Q13): ngày nghiệp vụ lần đầu ô có điểm. */
  nhap_dau_ngay?: string | null;
  /** OV-12b: JSON mảng mã nhóm nguyên nhân (thứ tự chọn) — chỉ ô MT dưới kỳ vọng. */
  nhom_nguyen_nhan?: string | null;
  /** OV-13k: nhận xét GV phụ trách Speaking (lưu riêng) + người lưu (tên join sẵn) / lúc; cờ chờ GV phụ trách xem. */
  nhan_xet_phu_trach?: string | null; nhan_xet_phu_trach_by?: number | null; nhan_xet_phu_trach_by_name?: string | null; nhan_xet_phu_trach_at?: string | null;
  cho_phu_trach_xem?: number;
};

/** OV-12b: kỳ vọng của lượt cho chip nhóm nguyên nhân (MT0 không kỳ vọng) — cùng `expectationFor` với `resultOf`. */
export const kyVongCuaLuot = (a: any): number | null => (khongKyVong(a) ? null : expectationFor(a.target_at_attempt ?? null, a.attempt_no, routeCuaLuot(a), a.created_at));

/** LUAT-34 (T20b): ô có điểm đã huỷ còn cất (`ket_qua_huy` loại `huy_diem`) — cột trong CÂU ĐỌC ĐIỂM sẵn có (không thêm câu SQL). */
const DIEM_HUY_SQL = `EXISTS (SELECT 1 FROM ket_qua_huy k WHERE k.attempt_id = s.attempt_id AND k.loai = 'huy_diem' AND k.khoi_phuc_luc IS NULL
  AND instr(k.diem_json, '"skill":"' || s.skill || '"') > 0) AS diem_huy`;

/** PR-TD: nhớ trong request GET theo attemptId — hồ sơ HV gọi lặp cho mỗi lượt của em (`profile.ts`, `students.ts`). */
export function scoresOf(attemptId: number): ScoreRow[] {
  /* TOC-PUT: request ghi (lưu điểm) nhớ tới câu ghi chạm bảng nguồn — trước đọc lại ×3–4 mỗi lần lưu (`refreshOutcome`, đối soát, `resultOf`). */
  return nhoTheoBang(NGUON_DIEM, `diem:${attemptId}`, () => db()
    .prepare(
      `SELECT s.*, u.full_name AS entered_by_name, g.full_name AS examiner_user_name, ns.week_start AS no_show_week_start,
              nb.full_name AS no_show_by_name, pt.full_name AS nhan_xet_phu_trach_by_name, ${DIEM_HUY_SQL} FROM assessment_scores s
         LEFT JOIN users u ON u.id = s.entered_by LEFT JOIN users g ON g.id = s.examiner_user_id LEFT JOIN users nb ON nb.id = s.no_show_by
         LEFT JOIN users pt ON pt.id = s.nhan_xet_phu_trach_by LEFT JOIN report_periods ns ON ns.id = s.no_show_period_id WHERE s.attempt_id = ?`,
    )
    .all(attemptId) as ScoreRow[]);
}

/** Đợt 20 Việc 3 (N387): cột của `assessment_scores` cho `docGoi` (nó cần tên cột của `s.*`) — thêm cột vào bảng thì thêm ở đây, phép kiểm DC-6 so với bảng thật. */
export const COT_DIEM = ['id', 'attempt_id', 'skill', 'raw_score', 'raw_total', 'c1', 'c2', 'c3', 'c4', 'band', 'result_date', 'entered_by', 'entered_at', 'note', 'no_show_period_id', 'no_show_by',
  'no_show_at', 'no_show_late', 'no_show_settled_at', 'comment', 'examiner_user_id', 'examiner_name', 'nhap_dau_ngay', 'no_show_cu', 'nhom_nguyen_nhan', 'nhan_xet_phu_trach', 'nhan_xet_phu_trach_by',
  'nhan_xet_phu_trach_at', 'cho_phu_trach_xem'];
const COT_DIEM_GON = ['attempt_id', 'skill', 'raw_score', 'raw_total', 'c1', 'c2', 'c3', 'c4', 'band', 'comment', 'nhap_dau_ngay', 'nhom_nguyen_nhan', 'cho_phu_trach_xem', 'no_show_period_id', 'no_show_late',
  'no_show_settled_at', 'no_show_cu', 'no_show_week_start', 'diem_huy'];

/**
 * Điểm của NHIỀU lượt (một tham số JSON — S5), nhớ theo từng lượt trong request GET dưới CÙNG khoá `diem:` của `scoresOf` (TD2-a) —
 * `loadBundle`, hồ sơ HV và `scoresOf` dùng chung một lần đọc. Chỉ lượt có điểm mới có trong Map.
 */
export function diemCuaLuot(attemptIds: number[]): Map<number, ScoreRow[]> {
  const gon = coKhoa(DIEM_GON);
  return nhoTheoId(gon ? 'diem-gon:' : 'diem:', attemptIds, (ids) => {
    const out = new Map<number, ScoreRow[]>();
    theoLoJson(ids, (json) => {
      for (const r of docGoi(gon
          ? `SELECT s.attempt_id, s.skill, s.raw_score, s.raw_total, s.c1, s.c2, s.c3, s.c4, s.band, s.comment, s.nhap_dau_ngay, s.nhom_nguyen_nhan,
                    s.cho_phu_trach_xem, s.no_show_period_id, s.no_show_late, s.no_show_settled_at, s.no_show_cu, ns.week_start AS no_show_week_start,
                    ${DIEM_HUY_SQL} FROM assessment_scores s LEFT JOIN report_periods ns ON ns.id = s.no_show_period_id WHERE s.attempt_id IN (${DS_JSON})`
          : `SELECT s.*, u.full_name AS entered_by_name, g.full_name AS examiner_user_name, ns.week_start AS no_show_week_start,
                  nb.full_name AS no_show_by_name, pt.full_name AS nhan_xet_phu_trach_by_name, ${DIEM_HUY_SQL} FROM assessment_scores s
             LEFT JOIN users u ON u.id = s.entered_by LEFT JOIN users g ON g.id = s.examiner_user_id LEFT JOIN users nb ON nb.id = s.no_show_by
             LEFT JOIN users pt ON pt.id = s.nhan_xet_phu_trach_by LEFT JOIN report_periods ns ON ns.id = s.no_show_period_id WHERE s.attempt_id IN (${DS_JSON})`,
        gon ? COT_DIEM_GON : [...COT_DIEM, 'entered_by_name', 'examiner_user_name', 'no_show_week_start', 'no_show_by_name', 'nhan_xet_phu_trach_by_name', 'diem_huy'], json) as (ScoreRow & { attempt_id: number })[]) {
        if (!out.has(r.attempt_id)) out.set(r.attempt_id, []);
        out.get(r.attempt_id)!.push(r);
      }
    });
    return out;
  }, NGUON_DIEM);
}
/**
 * N201 (cắt cột): ĐIỂM GỌN cho màn danh sách (Học viên & Lớp, Tổng quan — route gọi `batDiemGon()` đầu request GET). `diemCuaLuot` chỉ đọc cột tính
 * kết quả / việc (điểm, vắng, nhận xét để nhắc, nhóm nguyên nhân, ngày nhập đầu, điểm đã huỷ); bỏ cột chỉ ô điểm hiển thị đọc (id, ghi chú, ngày KQ, người
 * nhập / chấm / ghi vắng / phụ trách + 4 phép nối `users`). Khoá nhớ riêng `diem-gon:` → `scoresOf` và màn cần đủ cột vẫn đọc câu đủ, không nhận dòng gọn.
 */
const DIEM_GON = 'che-do:diem-gon';
export const batDiemGon = (): void => datNho(DIEM_GON, true);
/** TOC-PUT: bảng nguồn của câu đọc điểm (`scoresOf`, `diemCuaLuot` — cùng khoá `diem:`). */
const NGUON_DIEM = ['assessment_scores', 'users', 'report_periods', 'ket_qua_huy'] as const;

/**
 * Kỹ năng ĐÁNH GIÁ nằm NGOÀI phạm vi yêu cầu của lượt này. Không có dòng nào = phải đủ bốn.
 *
 * Từ vòng 7 phạm vi thuộc về bảng lịch từng kỹ năng, không còn là một bảng ngoại lệ riêng.
 * Bảng cũ vẫn được giữ đồng bộ để nhật ký và dữ liệu chưa di trú đọc ra cùng một kết luận.
 */
export function skipsOf(attemptId: number): AssessedSkill[] {
  return nhoTheoBang(NGUON_LICH_KN, `bo-mon:${attemptId}`, () => {   // TOC-PUT: request ghi nhớ tới câu ghi chạm bảng nguồn
    const rows = db().prepare(`SELECT skill, required, bo_task, scope_reason, ${MON_MOT_LUOT_SQL} AS mon_luot FROM attempt_skills WHERE attempt_id = ?`).all(attemptId, attemptId) as any[];
    if (rows.length) return [...rows.filter((r) => !r.required).map((r) => r.skill), ...boTaskCuaDong(rows)] as AssessedSkill[];   // P8: + task Writing bỏ
    return (db().prepare('SELECT skill FROM attempt_skill_skips WHERE attempt_id = ?').all(attemptId) as any[])
      .map((r) => r.skill as AssessedSkill)
      .filter((s) => (ASSESSED_SKILLS as readonly string[]).includes(s));
  });
}

/**
 * Nạp điểm, kỹ năng không mock và Case của NHIỀU lượt bằng ba truy vấn.
 * Danh sách lớp và danh sách lượt đều dùng hàm này thay vì hỏi lại theo từng dòng.
 */
export type AttemptBundle = {
  scores: Map<number, ScoreRow[]>;
  skips: Map<number, AssessedSkill[]>;
  /** Lịch/phạm vi/trạng thái thi RIÊNG từng kỹ năng — nguồn duy nhất của hạn chấm. */
  skillRows: Map<number, SkillRow[]>;
  cases: Map<number, {
    id: number; status: string; sos_level: number;
    /** Câu tóm tắt "đã có ai làm gì chưa" — để nhìn danh sách là biết, không phải mở chi tiết. */
    followUp: string | null;
  }>;
};

/** Đọc theo lô (một tham số JSON, `ph` = `DS_JSON` — S5) → dòng gom theo `attempt_id` — dạng `nhoTheoId` cần. */
function docTheoLo<T extends { attempt_id: number }>(ids: number[], sql: (ph: string) => string): Map<number, T[]> {
  const out = new Map<number, T[]>();
  theoLoJson(ids, (json) => {
    for (const r of db().prepare(sql(DS_JSON)).all(json) as T[]) {
      if (!out.has(r.attempt_id)) out.set(r.attempt_id, []);
      out.get(r.attempt_id)!.push(r);
    }
  });
  return out;
}

/**
 * SV-NX-CASE (plan.md 1.6 N8 ①, chủ SP 23/10) — MỘT HÀM "MT MỚI NHẤT CỦA EM": lượt Mock (không MT0) chưa huỷ mà em KHÔNG có lượt Mock chưa huỷ nào
 * có band ở số MT lớn hơn (lộ trình mới hơn tính là sau). Chỉ ô của MT này nhắc vàng "nên có nhận xét / nhóm" (kể cả MT ≥ 2 tuần); MT trước không nhắc.
 * Không đổi luật "-" của MT cũ (N4 — `lich_su`). Trả tập id lượt (trong `attemptIds`) là MT mới nhất; nhớ theo lượt trong request GET (`loadBundle` nạp trước).
 */
const LA_MT_MOI_NHAT_SQL = `a.kind = 'mock' AND a.status != 'cancelled'
                AND NOT EXISTS (SELECT 1 FROM assessment_attempts b WHERE b.student_id = a.student_id AND b.kind = 'mock' AND b.status != 'cancelled'
                      AND (COALESCE(b.cycle_id, 0) > COALESCE(a.cycle_id, 0) OR (COALESCE(b.cycle_id, 0) = COALESCE(a.cycle_id, 0) AND b.attempt_no > a.attempt_no))
                      AND EXISTS (SELECT 1 FROM assessment_scores sb WHERE sb.attempt_id = b.id AND sb.band IS NOT NULL))`;

export function laMtMoiNhatCuaEm(attemptIds: number[]): Set<number> {
  /* Lượt `loadBundle` đã nạp trong request mà chưa hỏi: gộp vào câu đầu tiên có người hỏi (một câu cả trang; trang không hỏi — xuất Excel, Tổng hợp — không tốn câu). */
  const cho = nho(MT_MOI_NHAT_CHO, () => new Set<number>());
  const hoi = cho.size ? [...new Set([...attemptIds, ...cho])] : attemptIds;
  cho.clear();
  const m = nhoTheoId('mt-moi-nhat:', hoi, (ids) => docTheoLo<{ attempt_id: number }>(ids,
    (ph) => `SELECT a.id AS attempt_id FROM assessment_attempts a WHERE a.id IN (${ph}) AND ${LA_MT_MOI_NHAT_SQL}`));
  return new Set(attemptIds.filter((id) => m.has(id)));
}
const MT_MOI_NHAT_CHO = 'mt-moi-nhat-cho';

const docCaseLuot = (attemptIds: number[]) => nhoTheoId('case-luot:', attemptIds, (ids) => docTheoLo<any>(ids,
    (ph) => `SELECT c.attempt_id, MIN(c.id) AS id,
                MAX(c.sos_level) AS sos_level,
                MIN(CASE c.status WHEN 'open' THEN 0 WHEN 'in_progress' THEN 1 ELSE 2 END) AS st,
                MAX(COALESCE(iv.completed_date, iv.started_date)) AS last_done
           FROM sos_cases c
           /* TD6: nối thẳng theo Case (idx_intervention_case) — bảng con gộp cũ đọc MỌI PA mỗi lần gọi. MIN / MAX không đổi khi dòng Case lặp. */
           LEFT JOIN case_interventions iv ON iv.case_id = c.id AND iv.status != 'cancelled'
          WHERE c.attempt_id IN (${ph}) AND c.tam = 0   /* OV-13a: Case tạm không vào số đếm / cột Case (SOS-TAM-PA: có cả ô chưa nhận xét) */
          GROUP BY c.attempt_id`));
/** Đợt 28b (`docTruoc`): ba câu của `loadBundle` không chờ nhau. */
export const docBundle = (ids: () => number[], boCase = false): (() => unknown)[] =>
  [loadSkillRows, diemCuaLuot, ...(boCase ? [] : [docCaseLuot])].map((f) => () => { const ds = ids(); if (ds.length) f(ds); });

/** TD7: `boCase` — người gọi không đọc `bundle.cases` (đánh giá lượt mới nhất) thì bỏ câu Case theo lượt. */
export function loadBundle(attemptIds: number[], o: { boCase?: boolean } = {}): AttemptBundle {
  const bundle: AttemptBundle = { scores: new Map(), skips: new Map(), skillRows: new Map(), cases: new Map() };
  if (!attemptIds.length) return bundle;
  bundle.skillRows = loadSkillRows(attemptIds);
  bundle.scores = diemCuaLuot(attemptIds);
  for (const id of attemptIds) nho(MT_MOI_NHAT_CHO, () => new Set<number>()).add(id);   // SV-NX-CASE: `laMtMoiNhatCuaEm` hỏi cả trang một câu khi cần
  for (const id of attemptIds) {
    const rows = bundle.skillRows.get(id);
    if (rows?.length) bundle.skips.set(id, skippedSkillsOf(rows));
  }
  /*
   * Phạm vi lấy từ bảng lịch kỹ năng khi đợt đã có; đợt cũ chưa di trú thì đọc bảng ngoại lệ cũ. Danh sách là màn CHỈ ĐỌC nên không tự tạo
   * dòng ở đây (mục 18.1). OV-6b2: hai câu dưới nhớ THEO LƯỢT trong request GET (`nhoTheoId`, như lịch kỹ năng và điểm) — một trang gọi
   * `loadBundle` hai lần cùng tập lượt không đọc lại, nên mỗi lô 900 lượt thêm đúng một câu mỗi bảng.
   */
  /* PANEL-MC (luật Turso): bảng cũ chỉ dùng cho lượt CHƯA có lịch kỹ năng — lượt đã có thì không hỏi (trước: hỏi mọi lượt rồi bỏ qua). */
  for (const [id, rows] of nhoTheoId('skip-cu:', attemptIds.filter((id) => !bundle.skillRows.get(id)?.length), (ids) => docTheoLo<{ attempt_id: number; skill: string }>(ids,
    (ph) => `SELECT attempt_id, skill FROM attempt_skill_skips WHERE attempt_id IN (${ph})`))) {
    bundle.skips.set(id, rows.map((r) => r.skill as AssessedSkill));
  }
  /*
   * Một lượt nay sinh NHIỀU vấn đề (mỗi kỹ năng một cái), nên gộp lại thành một dòng tóm tắt cho lượt: mức cao nhất, và mốc mới nhất đã thực
   * sự xảy ra. Người dùng phải nhìn một lượt là biết đã được làm hay chưa; không có gì thì nói thẳng "chưa có follow-up".
   */
  if (!o.boCase) for (const [id, [r]] of docCaseLuot(attemptIds)) {
    const status = r.st === 0 ? 'open' : r.st === 1 ? 'in_progress' : 'done';
    bundle.cases.set(id, {
      id: r.id, status, sos_level: r.sos_level,
      followUp: r.last_done
        ? `Đã hỗ trợ · ${ngayNgan(r.last_done)}`
        : null,
    });
  }
  return bundle;
}

export function entryBandsOf(rows: ScoreRow[]) {
  const map: Partial<Record<EntrySkill, number | null>> = {};
  for (const r of rows) map[r.skill] = r.band;
  return map;
}

/**
 * LỘ TRÌNH CỦA LƯỢT (K5-49) — `route_at_attempt` (ghi khi em đổi lộ trình mà lượt đã có điểm) rồi `learning_cycles.route` theo `cycle_id`. Hàng đã JOIN `cy.route` thì
 * dùng luôn; không thì một câu, nhớ theo `cycle_id` trong request. Danh sách phải JOIN sẵn — không hỏi theo từng dòng.
 */
/** Quyền theo lượt (MT lịch sử): cờ + các ô đã có điểm của CHÍNH lượt — đọc từ điểm đã nạp sẵn, không hỏi lại. */
function luotQuyen(a: any, today?: string): LuotQuyen {
  return { lich_su: a.lich_su ?? 0, today, kind: a.kind };
}

export function routeCuaLuot(attempt: any): string | null {
  if (attempt.route_at_attempt) return attempt.route_at_attempt;   // LO-TRINH-THEO-HV: lượt đã có điểm lúc em đổi lộ trình giữ lộ trình lúc thi
  if ('route' in attempt) return attempt.route ?? null;
  if (!attempt.cycle_id) return null;
  return chuKyHoc(attempt.cycle_id)?.route ?? null;
}

/**
 * OV-9: dấu KCK của lượt = `learning_cycles.khong_cam_ket` HIỆN TẠI của lộ trình lượt (như số liệu PR-KCK: bỏ KCK thì lượt lại tính SOS). Hàng đã JOIN
 * `cy.khong_cam_ket` (`khong_cam_ket` / `cy_kck`) thì dùng luôn; không thì một câu, nhớ theo `cycle_id` trong request (mẫu `routeCuaLuot`).
 * OV-11e (HV-18, Q8 chủ SP chốt): lượt ĐÃ CHỐT giữ dấu KCK lúc chốt (`kck_at_attempt`, như `target_at_attempt`) — tích / bỏ KCK sau đó không viết lại
 * kết luận + Case của lượt đó; lượt chưa chốt (NULL) theo cờ hiện tại. Hàng không có cột (câu chọn cột riêng) → một câu, nhớ theo lượt.
 */
export function kckCuaLuot(attempt: any): boolean {
  const chup = 'kck_at_attempt' in attempt ? attempt.kck_at_attempt
    : attempt.id ? nhoTheoBang(['assessment_attempts'], `kck-luot:${attempt.id}`, () => (db().prepare('SELECT kck_at_attempt k FROM assessment_attempts WHERE id = ?').get(attempt.id) as any)?.k ?? null)
    : null;
  if (chup !== null && chup !== undefined) return !!chup;
  if ('cy_kck' in attempt) return !!attempt.cy_kck;
  if ('khong_cam_ket' in attempt) return !!attempt.khong_cam_ket;
  if (!attempt.cycle_id) return false;
  return !!chuKyHoc(attempt.cycle_id)?.khong_cam_ket;
}

/** `skillRows` bỏ trống → `loadSkillRows` (nhớ trong request GET; danh sách đã nạp ở `loadBundle` không hỏi lại). */
export function resultOf(attempt: any, rows?: ScoreRow[], skips?: AssessedSkill[], skillRows?: SkillRow[]): AttemptResult {
  const scores = rows ?? scoresOf(attempt.id);
  return evaluateAttempt(
    khongKyVong(attempt) ? null : attempt.target_at_attempt,   // PR-MT0, Đợt 44: không kỳ vọng / mức SOS — chip SOS riêng (`kyNangSosMt0`)
    attempt.attempt_no,
    entryBandsOf(scores),
    skips ?? skipsOf(attempt.id),
    routeCuaLuot(attempt),
    kyNangXongThieu(skillRows ?? loadSkillRows([attempt.id]).get(attempt.id) ?? [], scores),
    kckCuaLuot(attempt),
    attempt.created_at,   // QTV2-BAND: kỳ vọng theo bản lúc tạo lượt
  );
}

/**
 * Tuần của một lượt MT — thứ Hai của tuần kế hoạch, hoặc null nếu chưa xếp tuần.
 *
 * Cả năm kỹ năng trong một lượt dùng chung tuần này. Không còn ngày riêng cho Speaking.
 *
 * Hàng thô của hầu hết truy vấn đã JOIN sẵn bảng tuần (`period_start` / `week_start`), nên
 * dùng luôn giá trị đó. CHỈ khi hàng không mang tuần theo thì mới hỏi lại cơ sở dữ liệu —
 * hỏi theo từng dòng trong một vòng lặp là cách chắc chắn biến một màn thành trăm câu lệnh.
 */
export function weekStartOf(attempt: any): string | null {
  if (attempt.period_start) return attempt.period_start;
  if (attempt.week_start) return attempt.week_start;
  if (!attempt.planned_period_id) return null;
  return tuanTheoId([attempt.planned_period_id]).get(attempt.planned_period_id)?.week_start ?? null;   // TOC-PUT: bảng tuần đã nhớ (lưu điểm từng hỏi lại mỗi lần)
}

export type SkillCell = {
  skill: EntrySkill;
  /** P8 (N13): em không học ô này (môn đăng ký) — web vẽ "Không học", không nhận gõ, không là nợ / việc. */
  khongHoc?: boolean;
  /** PR-XLMT (rà #126): ô này là VIỆC nhập điểm của người xem (khác quyền sửa `canEdit`). */
  viec: boolean;
  assessedSkill: AssessedSkill;
  required: boolean;
  rawScore: number | null;
  criteria: [number | null, number | null, number | null, number | null];
  band: number | null;
  resultDate: string | null;
  enteredByName: string | null;
  enteredAt: string | null;
  /** OV-14c: người nhập (id) — hộp chấm S "Đã chấm bởi … lúc …" khi là người khác. */
  enteredById: number | null;
  deadline: string | null;
  deadlineSource: 'skill_override' | 'attempt_override' | 'default' | 'none';
  overdue: boolean;
  progress: SkillProgress;
  canEdit: boolean;
  /** R11: đợt đã hoàn tất nên ô bị khoá với người không có `PLAN_WEEK`/`SCORE_OVERRIDE` — khác lý do khoá khác (huỷ, ngoài phạm vi…). */
  khoa: boolean;
  /** LUAT-34 (T20b): ô trống có điểm đã huỷ còn cất — "Khôi phục điểm". */
  diemHuy: boolean;
  /** Kỹ năng NÀY được phân công cho chính người đang xem — khác với "được phép sửa". */
  mine: boolean;
  /** TUẦN THI CỦA CHÍNH KỸ NĂNG NÀY — W1 và W2 dùng chung lịch của môn Writing. */
  periodId: number | null;
  periodCode: string | null;
  weekStart: string | null;
  weekRange: string | null;
  sitStatus: string;
  /** N484: ô "chưa chấm". */ huyQuaHan?: boolean;
  /**
   * DẤU '-' CỦA Ô NÀY (PR-G) — `null` khi không có dấu nào còn hiệu lực. Trạng thái là HÀM THUẦN theo
   * (dấu, tuần của bài, ngày nghiệp vụ) chứ không phải thứ được cập nhật bởi một tác vụ nền.
   */
  noShow: {
    state: Exclude<NoShowState, 'none'>;
    /** Câu hiển thị: "Không có bài · Có thể sửa đến hết Chủ nhật 20/09", "Không dự thi · Tuần W3 SEP" (năm chỉ hiện khi khác năm), … */
    text: string;
    effectiveOn: string | null;
    editableUntil: string | null;
  } | null;
  /** S13: một dòng giải thích khi Quản lý đã đổi kết luận "không dự thi" của chính tuần này. `null` là bình thường. */
  noShowNote: string | null;
  /**
   * PR-BV (G3): dấu "-" ĐÃ CHỐT còn trên ô (Mock, không phải MT cũ) — ô hiện "-" tới khi có điểm; xoá "-" = trả như trước khi gõ.
   * Không đổi việc / nợ của ô (`noShow` giữ nguyên nghĩa). `doiSang` = mã tuần hiện tại khi đã dời; `goDuoc` = người xem gỡ được lúc này
   * (OV-13h: không còn hạn gỡ).
   */
  daChot: {
    doiSang: string | null; goDuoc: boolean;
    /** OV-11a: mã tuần có "-" (tuần gốc). */
    tuTuan: string;
    /** OV-4b (hộp "Vắng lần n · đã dời sang …"): lần vắng của kỹ năng · lúc ghi "-" · người ghi. */
    lan: number; ghiLuc: string | null; ghiBoi: string | null;
  } | null;
  /** NEN-SUA (nợ #544): ô ĐÃ CÓ ĐIỂM của kỹ năng đã dời do vắng — mã tuần cũ ("W3 SEP 2026") cho dòng "vắng W3 SEP"; ô chưa điểm dùng `daChot.tuTuan`. Chỉ gửi khi có. */
  doiTu?: string;
  /** Đợt 26 (N410): ghi vắng bây giờ thì ra sao — chỉ gửi khi người xem ghi "-" được vào ô chưa có điểm. */
  vangRa?: VangRa;
  /** PR-HSM (YC-13.5), OV-4b: nhận xét của bài nhập này (L/R/W1/W2/S); OV-12b → LUAT-NX-MT: MT nên có (`nenCoNhanXet`). */
  nhanXet: string | null;
  /** OV-12b: nhóm nguyên nhân đã chọn (thứ tự, phần tử đầu = chính) · lượt MT đòi nhận xét · kỳ vọng của lượt (chip khi band dưới) ·
   *  ô đã có điểm mà còn thiếu (dữ liệu trước luật) — lưới ghi chữ "thiếu nhận xét" / "thiếu nhóm nguyên nhân". */
  nhomNguyenNhan: string[];
  nenCoNhanXet: boolean;
  /** SV-NX-CASE: ô Mock có chip "Nhóm nguyên nhân" (mọi MT, kể cả MT trước — giữ thao tác cũ); `nenCoNhanXet` nay chỉ là NHẮC của MT mới nhất. */
  coNhom: boolean;
  kyVong: number | null;
  thieuNhanXet: ThieuNhanXet | null;
  /** ô XONG = có band (LUAT-NX-MT: thiếu nhận xét chỉ nhắc — `thieuNhanXet`) — mọi nơi đếm bài / nợ / việc đọc cờ này. */
  xong: boolean;
  /** PR-HSM (T39): GV chấm Speaking — tài khoản (`userId`) hoặc người ngoài (`userId: null`). Chỉ ô `speaking`. */
  gvCham: { userId: number | null; ten: string } | null;
};

/**
 * MỘT HÀM "Ô FT XONG" (V5 SV-SO1; LUAT-NX-MT — chủ SP 22/10, `10` mục 7.2): xong = CÓ BAND. `thieuNx` (`thieuNhanXetMt` — MT thường, không MT cũ / MT0)
 * chỉ để NHẮC (ô vàng), không làm ô thành chưa xong / việc / nợ. `skillCells`, chi tiết lượt, Kế hoạch Test (`xongKyNang`) cùng gọi; SQL: `O_FT_XONG_SQL`.
 */
/** SV-NX-CASE (N8 ①): ô của lượt này có NHẮC nhận xét / nhóm không — chỉ MT mới nhất của em (`laMtMoiNhatCuaEm`), không còn phân biệt MT cũ. */
export const nhacNhanXetCua = (attempt: { id: number; kind?: string | null }): boolean =>
  nenCoNhanXetMt({ kind: attempt.kind, lichSu: false }) && laMtMoiNhatCuaEm([attempt.id]).has(attempt.id);

export function oXongCua(attempt: any, rows: readonly { skill: string; band?: number | null; raw_score?: number | null; comment?: string | null; nhom_nguyen_nhan?: string | null }[]) {
  /* SV-NX-CASE: hỏi "MT mới nhất" chỉ khi ô có điểm cần xét nhắc — nơi chỉ đọc `xong` (Kế hoạch Test, Tổng hợp) không tốn câu nào. */
  let nhac: boolean | null = null;
  /* Kỳ vọng (đọc lộ trình của lượt) chỉ tính khi cần — lượt không đòi nhận xét / ô không band không hỏi DB (Kế hoạch Test nhiều lượt). */
  let kv: { v: number | null } | null = null;
  const thieuNx = (k: string) => {
    const r = rows.find((x) => x.skill === k);
    const coDiem = (r?.band ?? null) !== null || (r?.raw_score ?? null) !== null;
    if (!coDiem || attempt.kind !== 'mock') return null;
    nhac ??= nhacNhanXetCua(attempt);
    if (!nhac) return null;
    kv ??= { v: kyVongCuaLuot(attempt) };
    return thieuNhanXetMt({ nenCo: nhac, coDiem, band: r?.band ?? null, kyVong: kv.v, nhanXet: r?.comment, nhom: docNhomNguyenNhan(r?.nhom_nguyen_nhan) });
  };
  return { thieuNx, xong: (k: string) => (rows.find((r) => r.skill === k)?.band ?? null) !== null };
}

/** Đưa ô điểm về đúng hình dạng mà luật đếm dùng chung cần. */
export function pendingInputOf(cells: SkillCell[]): PendingCell[] {
  return cells.map((c) => ({
    skill: c.skill,
    required: c.required,
    scored: c.xong,
    progress: c.progress,
    mine: c.mine,
    /* Bài đã báo "không có bài" không phải bài cần chấm. */
    noShow: c.noShow !== null,
  }));
}

/**
 * NĂM Ô NHẬP ĐIỂM của một lượt, mỗi ô kèm LỊCH VÀ HẠN CỦA CHÍNH MÔN NÓ.
 *
 * W1 và W2 là hai ô chấm riêng nhưng luôn làm trong cùng một buổi, nên chúng đọc chung
 * một dòng lịch — dòng của môn Writing. Đây là lý do lịch được giữ theo kỹ năng ĐÁNH GIÁ
 * chứ không theo ô nhập điểm.
 */
/**
 * NEN-SUA (nợ #544): mã tuần CŨ của kỹ năng đã dời do vắng — dòng `skill_week_moved_absence` MỚI NHẤT của lịch sử đợt (cùng nguồn
 * Kế hoạch Test, `dungLuiLich`). Một câu cho cả bảng. Khoá `${attemptId}:${kỹ năng đánh giá}`.
 */
export function tuanVangCu(attemptIds: number[]): Map<string, string> {
  const out = new Map<string, string>();
  theoLoJson([...new Set(attemptIds)], (json) => {
    for (const r of db().prepare(
      `SELECT attempt_id, field, old_value FROM attempt_schedule_history
        WHERE action = 'skill_week_moved_absence' AND attempt_id IN (${DS_JSON}) AND old_value IS NOT NULL ORDER BY id`,
    ).all(json) as any[]) out.set(`${r.attempt_id}:${r.field}`, r.old_value);
  });
  return out;
}

export function skillCells(
  p: Principal, attempt: any, rows: ScoreRow[], skips: AssessedSkill[],
  today = demoToday(), skillRows?: SkillRow[],
  /** R11: truyền từ nơi gọi (`dotHoanTatMany` cho cả bảng) — không tự hỏi lại lẻ từng dòng ở đây. */
  hoanTat: { hoanTat: boolean; chuNhatCuoi: string | null } = { hoanTat: false, chuNhatCuoi: null },
  /** NEN-SUA: `tuanVangCu` của các màn vẽ ô điểm (ô có điểm ghi "vắng W3 SEP"); nơi chỉ đếm việc không truyền — không thêm câu đọc. */
  vangCu?: Map<string, string>,
  /** TD-HVL: nơi chỉ ĐẾM ô (nợ điểm, số cần chấm — đọc required / xong / progress / noShow / hạn) — không tính cờ nhắc nhận xét
      (`nenCoNhanXet` false, `thieuNhanXet` null), nên không hỏi "MT mới nhất" (`laMtMoiNhatCuaEm`: câu con quét mọi MT của em, ~800 dòng ở Tổng quan). */
  chiDem = false,
  /** N363: hồ sơ lượt mở từ Hồ sơ HV — GV / GVCN của lớp sửa được điểm MT lộ trình cũ. Mọi lưới giữ khoá (N198: gõ nhầm điểm RF vào MT cũ). */
  moLtCu = false,
): SkillCell[] {
  const editable = attempt.class_id ? editableSkills(p, attempt.class_id, ENTRY_SKILLS, luotQuyen(attempt, today)) : [];
  /* PR-XLMT (rà #126): "việc nhập điểm" không tính vế Quản lý sửa mọi lúc. */
  const viecList = attempt.class_id ? editableSkills(p, attempt.class_id, ENTRY_SKILLS, luotQuyen(attempt, today), true) : [];
  const mine = attempt.class_id ? mySkills(p, attempt.class_id, ENTRY_SKILLS) : [];
  const mode = scoringModeOf(attempt);
  const schedule = skillScheduleOf(attempt, skillRows);
  const cancelled = attempt.status === 'cancelled';
  /* RKC: quyền khôi phục lượt / dời lịch hỏi MỘT lần mỗi lớp trong request (bảng lớp vẽ hàng trăm ô — không một câu mỗi lượt). Chỉ hỏi khi cần. */
  /* N63 ②: + BPXL với lượt MT (bài lớp thường BPXL không khôi phục — rà PTA #1950 P2-b); có điểm thì máy chủ chặn lúc ghi, kèm câu lý do. */
  const thuongO = LOAI_THUONG.includes(attempt.kind);
  const khoiPhucDuoc = cancelled && nho(`rkc-khoi-phuc:${attempt.class_id}:${thuongO}`, () => (thuongO ? choHuyKhoiPhucLichTest : choKhoiPhucLuot)(p, { classId: attempt.class_id, studentId: attempt.student_id }));
  const suaSauHoanTat = hoanTat.hoanTat && attempt.class_id ? quyenSuaSauHoanTat(p, attempt.class_id, !!attempt.lich_su) : false;
  /* SV-NX-CASE: cờ nhắc chỉ cần khi người xem sửa được ô (nhắc chỉ hiện ở ô sửa được, cả hộp đang gõ điểm đầu) — quét nền / người chỉ xem không tốn câu;
     trang GET gộp một câu cho cả trang (`loadBundle`). */
  /* N71 · Q2: + GV cũ còn ô ở lớp (`giuOCu`) — ô của họ sửa được thì cũng được nhắc nhận xét. */
  const nhacNx = !chiDem && (editable.length > 0 || (!!attempt.class_id && giuOCu(p, attempt.class_id))) && nhacNhanXetCua(attempt);   // LUAT-NX-MT: chỉ nhắc, không bắt buộc
  const kyVong = kyVongCuaLuot(attempt);
  /* N198: lộ trình FT đã kết thúc — ô không còn là việc / quá hạn của ai; chỉ Head / Quản trị sửa (máy chủ chặn lúc ghi). N199: còn chờ điểm thì như cũ. */
  const ltDong = luotLtChiXem(attempt);
  const khoaLt = ltDong && khoaLtDong(p, attempt, moLtCu);
  let hetTuan: boolean | undefined;   // Đợt 26: "-" ở đây = Không dự thi, như `saveScore`; hỏi lớp chỉ khi có ô cần nút "Vắng" (danh sách, Công việc: 0 câu)

  const { thieuNx: thieuNxCua, xong: xongO } = oXongCua(attempt, rows);
  /* Một kỹ năng đánh giá coi là ĐÃ CÓ ĐIỂM khi mọi ô nhập của nó đã xong (W cần cả W1 và W2; P8: trừ task không học). */
  const boTask = skillRows?.length ? (schedule.writing?.required ? schedule.writing.bo_task ?? null : null) : boTaskTrong(skips);   // cùng luật `boTaskCuaDong`
  const scoredAssessed = (assessed: AssessedSkill): boolean => entrySkillsOf(assessed).filter((k) => k !== boTask).every(xongO);

  return ENTRY_SKILLS.map((skill) => {
    const assessed = assessedSkillOf(skill);
    const scheduleRow = schedule[assessed];
    /*
     * Phạm vi đọc từ chính dòng lịch khi có; `skips` là đường dự phòng cho đợt chưa di trú.
     * Hai nguồn phải cho cùng kết luận, nên nơi nào cũng hỏi qua đây chứ không tự so.
     */
    const required = (skillRows?.length ? !!scheduleRow.required : !skips.includes(assessed)) && skill !== boTask;
    const view = viewSkill({
      row: { ...scheduleRow, required: required ? 1 : 0 },
      mode,
      attemptOverride: attempt.deadline_override ?? null,
      attemptCancelled: cancelled,
      scored: scoredAssessed(assessed),
      today,
      pendingMove: pendingView(attempt.id, assessed),
      lichSu: !!attempt.lich_su,
      mt0: laMt0(attempt), lenFt: finalLenFt(attempt, scheduleRow.week_start),
    });
    const row = rows.find((r) => r.skill === skill);
    /* T18 (PR-LT3): Speaking của Mock không có GV mặc định — không là việc / "của tôi" của ai; quyền sửa (`canEdit`) giữ nguyên. */
    const chamCheo = laChamCheo(attempt.kind, skill);

    /*
     * Ô nhập điểm có tiến độ RIÊNG trong một trường hợp: Writing đã có W1 mà chưa có W2.
     * Lúc đó môn Writing chưa xong, nhưng ô W1 thì đã xong — nói ngược lại là giục giáo
     * viên đã nộp bài đi nộp lại.
     */
    const coBand = (row?.band ?? null) !== null;
    const cellScored = xongO(skill);
    const progress: SkillProgress =
      !required ? 'skipped'
      : cellScored ? 'scored'
      : view.progress === 'scored' ? 'due'
      : view.progress;

    /*
     * DẤU '-' CỦA Ô NÀY (PR-G). Một ô "có điểm" gồm cả điểm số câu đúng lẫn band: raw_score của L/R
     * cũng là điểm thật, nên không dùng riêng `band`.
     */
    const hasScore = coBand || (row?.raw_score ?? null) !== null;
    const coGiaTri = hasScore || [row?.c1, row?.c2, row?.c3, row?.c4].some((v) => v !== null && v !== undefined);
    /* OV-1b: một luật với hàng lớp Lịch Test (`dauTruCuaO`) — "-" có hiệu lực ngay khi ghi, không chờ chốt cuối Chủ nhật. */
    const ns = dauTruCuaO({
      marked: !!row?.no_show_period_id,
      hasScore,
      sameWeek: !!row?.no_show_period_id && row.no_show_period_id === view.periodId,
      weekEnd: view.weekEnd,
      today,
      settled: !!row?.no_show_settled_at, cu: !!row?.no_show_cu, sitStatus: view.sitStatus,
    });
    /* N38 L2: huỷ vắng 2 lần không phải "Quản lý đổi kết luận" — không ghi câu này ở ô đã huỷ. */
    const noShowNote = row?.no_show_settled_at && !row.no_show_cu && row.no_show_period_id === view.periodId && view.sitStatus !== 'absent' && view.sitStatus !== 'cancelled'
      ? NO_SHOW_OVERRIDDEN_NOTE : null;
    /* N71 · Q2 (P1-3): GV cũ (`giuOCu`) sửa được / có việc ĐÚNG ô mình giữ lúc thi (`oCuaToi` với `nay` = false); Đợt 7: + người được giao việc Nhập điểm (`giuOGhi`). */
    const giuCu = !!attempt.class_id && giuOGhi(p, attempt.class_id, skill, view.weekStart, today, attempt.kind);
    /* N484: ô "chưa chấm" (dấu 3) chưa có điểm — thêm người chấm cũ của ô (`giuBaiQuaHan`, dòng lịch đã đọc: 0 câu lịch / điểm thêm). */
    const suaDuoc = editable.includes(skill) || giuCu || (!!attempt.class_id && view.huyQuaHan && view.sitStatus === 'cancelled' && !hasScore
      && vaiGiuBaiQuaHan(p, { classId: attempt.class_id, skill, kind: attempt.kind, tuan: view.weekStart }, today));
    const daChot = row?.no_show_settled_at && !row.no_show_cu && !hasScore && row.no_show_period_id && attempt.class_id
      ? (() => {
          const tuanGoc = row.no_show_week_start
            ?? (db().prepare('SELECT week_start FROM report_periods WHERE id = ?').get(row.no_show_period_id) as any).week_start as string;
          /* `editable` đã tính cho cả dòng — không hỏi quyền nhập lại cho từng ô (PR-TD: trần câu SQL). */
          /* CV-SUA-1011: gỡ mọi lúc, cả vắng 2 lần (huỷ phần thi) — người nhập ô / GVCN / QL (`duocGoDau`). */
          const boVang = view.periodId !== row.no_show_period_id;
          const loi = duocGoDau(p, { classId: attempt.class_id, skill, today, kind: attempt.kind, duocNhap: suaDuoc, daHuyPhan: view.sitStatus === 'cancelled' });
          return {
            doiSang: boVang && view.weekStart ? tuanLich(view.weekStart, today) : null,
            /* OV-11a (TE-2): tuần gốc của lần vắng — hộp ở tuần thi bù ghi "vắng lần 1 · dời từ W2 SEP". */
            tuTuan: tuanLich(tuanGoc, today),
            goDuoc: loi === null,
            /* Vắng lần n huỷ phần thi (`huyVangNoi`) không cộng bộ đếm dời — ô huỷ ghi đúng "vắng 2 lần" (CA3-3). */
            lan: view.absenceMoveCount + (view.huyVang && view.sitStatus === 'cancelled' ? 1 : 0),
            ghiLuc: row.no_show_at ?? null, ghiBoi: row.no_show_by_name ?? null,
          };
        })()
      : null;
    const doiTu = hasScore && view.absenceMoveCount > 0 ? vangCu?.get(`${attempt.id}:${assessed}`) ?? null : null;
    /* RKC (thay E8 "vắng / huỷ không nhập ở đâu cả"): ô vắng / huỷ nhập được — `saveScore` hỏi rồi đổi trạng thái thi; lượt đã huỷ: người
       khôi phục được (QL…) nhập được, máy hỏi rồi khôi phục lượt. */
    /* NHAP-DIEM-a: chưa tới tuần thi / chưa xếp tuần không còn khoá ô — lưu thì máy tự dời về tuần này (`doiVeTuanNayNeuChua`). */
    const canEdit = required && (!cancelled || khoiPhucDuoc)
      /* LUAT-34 (L3): "Đủ điểm" không còn khoá — GV đúng ô sửa mọi lúc (cùng `saveScore`). */
      && suaDuoc && !khoaLt;
    const noShow = ns.state === 'none' ? null : {
      /* Tuần viết bằng `tuanLich` (G-6): "W3 SEP", chỉ kèm năm khi khác năm hôm nay — không in mã tuần có năm. */
      state: ns.state, text: noShowText(ns, view.weekStart ? tuanLich(view.weekStart, today) : view.periodCode, today) ?? '',
      effectiveOn: ns.effectiveOn, editableUntil: ns.editableUntil,
    };

    /* Đợt 26 (N410): nút "Vắng → …" nói trước kết quả — chỉ khi người xem ghi "-" vào ô này được và ghi thì có việc xảy ra. */
    const vangRa = !chiDem && canEdit && !hasScore && view.sitStatus !== 'cancelled' && view.sitStatus !== 'absent'
      && !(row?.no_show_period_id && (row.no_show_period_id === view.periodId || (view.weekStart ?? '') > today))   // đã dời mà tuần mới chưa tới: `saveScore` từ chối (Đợt 61 ý 47)
      ? vangSeRa({ thuong: thuongO, lan: view.absenceMoveCount, tuanThi: view.weekStart, homNay: today, ketThuc: hetTuan ??= ltDong || laLopKetThuc(attempt.class_id) }) : null;

    return {
      skill,
      ...(!required && (skill === boTask || scheduleRow.scope_reason === LY_DO_KHONG_HOC) ? { khongHoc: true } : {}),
      ...(cancelled ? { luotHuy: true } : {}),   // NHAP-DIEM-b (5.5): ô chỉ đọc nói đúng lý do "Lượt đã huỷ" — chỉ gửi khi có
      assessedSkill: assessed,
      required,
      rawScore: row?.raw_score ?? null,
      criteria: [row?.c1 ?? null, row?.c2 ?? null, row?.c3 ?? null, row?.c4 ?? null],
      band: row?.band ?? null,
      /* OV-4c: ô W / S nhập Band thẳng được không — cùng hàm với `saveScore` (web chỉ đọc cờ này). */
      resultDate: row?.result_date ?? null,
      /* OV-15b (mục 7): "Nhập bởi …" chỉ khi ô có giá trị điểm (cả tiêu chí dở dang — PR-I) — ô chỉ nhận xét / đã xoá điểm / GV chấm chéo đã gán thì không. */
      enteredByName: coGiaTri ? row?.entered_by_name ?? null : null,
      enteredAt: coGiaTri ? row?.entered_at ?? null : null,
      enteredById: coGiaTri ? row?.entered_by ?? null : null,
      deadline: view.deadline,
      deadlineSource: view.deadlineSource,
      /* Quá hạn tính trên Ô NÀY: W2 còn trống thì W2 quá hạn, W1 đã nộp thì không. */
      overdue: required && !cellScored && quaHanNhapDiem(view.deadline, view.weekStart, today)   // PR-UXF-a Q10: cùng luật `viewSkill`
        && progress !== 'absent' && progress !== 'cancelled' && !attempt.lich_su
        /* Đã báo "không có bài" thì không nợ điểm ở ô này — hạn nhập điểm chỉ áp cho bài CÓ thực hiện. */
        && noShow === null && !ltDong,
      progress,
      canEdit,
      ...(khoaLt ? { ltDong: true } : {}),   // N198: ô chỉ xem vì lộ trình đã kết thúc (web nói đúng lý do)
      /* Việc nhập điểm của người xem (bảng lớp "Nhập điểm …") — như `canEdit` nhưng trước hoàn tất bỏ quyền sửa mọi lúc của Quản lý. */
      viec: required && !cancelled && !chamCheo && !ltDong && view.sitStatus !== 'cancelled' && view.sitStatus !== 'absent'
        && (hoanTat.hoanTat ? suaSauHoanTat : viecList.includes(skill) || giuCu),
      /* LUAT-34: "Đủ điểm" — chỉ là trạng thái của đợt (tên trường giữ từ R11), không còn khoá ô. */
      khoa: hoanTat.hoanTat,
      /* LUAT-34 (T20b): ô có điểm đã huỷ còn cất → "Khôi phục điểm". */
      diemHuy: !hasScore && !!(row as any)?.diem_huy,
      /*
       * "TÔI SỬA ĐƯỢC" KHÁC "ĐÂY LÀ VIỆC CỦA TÔI" (mục 3.3).
       * Người có quyền sửa hộ vẫn bấm vào ô được, nhưng không vì thế mà nợ việc đó.
       */
      /* N71 · Q2: ô đã thi là việc của người được phân công LÚC THI (`oCuaToi`) — GV cũ giữ, GV mới không nhận bài cũ. */
      mine: required && !cancelled && !chamCheo && !ltDong && view.sitStatus !== 'cancelled' && oCuaToi(p, attempt.class_id, skill, view.weekStart, today, mine.includes(skill)),
      periodId: view.periodId,
      periodCode: view.periodCode,
      weekStart: view.weekStart,
      weekRange: view.weekRange,
      sitStatus: view.sitStatus,
      ...(view.huyQuaHan && view.sitStatus === 'cancelled' ? { huyQuaHan: true } : {}),   // N484: ô "chưa chấm"
      noShow,
      noShowNote,
      daChot,
      ...(doiTu ? { doiTu } : {}),
      ...(vangRa ? { vangRa } : {}),
      nhanXet: row?.comment ?? null,
      nhomNguyenNhan: docNhomNguyenNhan(row?.nhom_nguyen_nhan),
      nenCoNhanXet: nhacNx,
      coNhom: nenCoNhanXetMt({ kind: attempt.kind, lichSu: false }),
      kyVong,
      /* LUAT-NX-MT: chỉ NHẮC (ô vàng "Nên có nhận xét") ở ô người xem sửa được — không chặn, không thành việc. */
      thieuNhanXet: !canEdit || chiDem ? null : thieuNxCua(skill),
      xong: cellScored,
      gvCham: skill === 'speaking' && row && (row.examiner_user_id || row.examiner_name)
        ? { userId: row.examiner_user_id ?? null, ten: tenGvCham({ examinerUserName: row.examiner_user_name, examinerName: row.examiner_name }) ?? '' }
        : null,
      /* OV-13k: nhận xét GV phụ trách Speaking (riêng, dưới nhận xét người chấm) — hộp chấm, hồ sơ MT đọc. */
      /* Chỉ gắn khi có — ô không có nhận xét phụ trách giữ nguyên JSON cũ (ảnh chụp bảng điểm, Công việc). */
      ...(row?.nhan_xet_phu_trach ? { nhanXetPhuTrach: { chu: row.nhan_xet_phu_trach, ten: row.nhan_xet_phu_trach_by_name ?? null } } : {}),
    };
  });
}

/**
 * LỊCH VÀ HẠN TỪNG MÔN CỦA MỘT BÀI LỚP NORMAL.
 *
 * Lớp thường chấm theo `điểm đạt / tổng điểm`, không có band và không tách W1/W2, nên nó
 * dùng đúng bốn môn L/R/W/S — trùng với bộ kỹ năng đánh giá. Nhờ vậy nó dùng lại được
 * nguyên bảng lịch kỹ năng, chỉ khác một chỗ: HẠN CHẤM là hết Chủ nhật của chính tuần thi
 * môn đó, thay vì thứ Tư tuần sau như Fast Track.
 *
 * Không dùng lại hàm của Fast Track cho Normal khi luật khác nhau (mục 0.3) — khác biệt đó
 * nằm gọn trong `skillScoreDeadline`, và cả hai bên cùng hỏi một nơi.
 */
export function regularSkillViews(
  attempt: any, skillRows: SkillRow[] | undefined, scores: ScoreRow[], today: string,
  /** Bộ môn của chương trình lớp (K5-38, PF6) — BẮT BUỘC để mọi nơi gọi nói rõ bộ nào (Pre FOU một ô `tong_hop`). */
  skills: readonly string[],
): Map<string, SkillScheduleView> {
  const schedule = skillScheduleOf(attempt, skillRows, skills);
  const out = new Map<string, SkillScheduleView>();
  for (const skill of skills) {
    const row = schedule[skill];
    const entry = scores.find((r) => r.skill === skill);
    const scored = entry?.raw_score !== null && entry?.raw_score !== undefined;
    const v = viewSkill({
      row,
      mode: 'ratio',
      attemptOverride: attempt.deadline_override ?? null,
      attemptCancelled: attempt.status === 'cancelled',
      scored,
      today,
      pendingMove: pendingView(attempt.id, skill),
      lenFt: finalLenFt(attempt, row.week_start),
    });
    /* OV-11a (Q1): "-" lớp thường ở tuần thi đã qua ≥ 2 tuần = Không dự thi — không còn là việc / nợ ở MỌI nơi đọc hàm này
     * (lưới, Lịch Test, Công việc, Tổng quan, Phân tích). */
    const khongDuThi = !scored && !!entry?.no_show_cu && entry.no_show_period_id === row.planned_period_id;
    out.set(skill, khongDuThi ? { ...v, progress: 'skipped', overdue: false, deadline: null, deadlineSource: 'none' } : v);
  }
  return out;
}

// ---------------------------------------------------------------- danh sách

/**
 * MỘT DÒNG CÒN VIỆC CHẤM theo phạm vi đang xem — luật của `need: 'my_scores'`. Xuất ra để Cần chấm (đọc cả dòng đã
 * chấm xong để biết "Chấm tiếp") lọc bằng ĐÚNG luật này, không chép lại một bản thứ hai.
 */
export const conBaiCanCham = (m: { pendingSkills: string[]; status: string }): boolean =>
  m.pendingSkills.length > 0 && m.status !== 'cancelled';

/**
 * BẰNG CHỨNG MỘT MÔN ĐÃ BỊ DỜI LỊCH (Q15 "lùi lịch") — chỉ hai nguồn có thật, KHÔNG suy từ thứ tự tuần: lịch tách
 * tuần theo kế hoạch (lớp thường trải bốn môn qua hai tuần, FT xếp Speaking tuần sau) không phải là dời.
 *
 *   `no_show`  dấu "-" của lớp thường: `no_show_period_id` còn đó và KHÁC tuần hiện tại của môn — cùng luật với
 *              `movedFrom` của `regularSheet`. Tuần cũ chính là `no_show_period_id`.
 *   `absence`  dời do vắng (`absence_move_count > 0`, chỉ `applyMove` tăng nó). Tuần cũ đọc ở lịch sử lịch đợt.
 *
 * Xếp riêng tuần bằng `setSkillWeek` thì KHÔNG tính: kế hoạch tách tuần cũng đi đường đó.
 */
/** `lanVang` (PR-MT, YC-13.1): số lần đã dời do vắng — Lịch Test ghi thẳng "dời từ W3 SEP · vắng lần 1". */
export type MonDoiLich = { by: 'no_show' | 'absence'; fromPeriodId: number | null; lanVang: number | null };

function monDoiLich(
  score: { no_show_period_id?: number | null } | undefined, currentPeriodId: number | null, absenceMoves: number,
): MonDoiLich | null {
  if (score?.no_show_period_id && score.no_show_period_id !== currentPeriodId) {
    return { by: 'no_show', fromPeriodId: score.no_show_period_id, lanVang: absenceMoves > 0 ? absenceMoves : null };
  }
  return absenceMoves > 0 ? { by: 'absence', fromPeriodId: null, lanVang: absenceMoves } : null;
}

/** Số ô đã có điểm trong phạm vi đang xem (cùng tiêu chí "được yêu cầu" và "của tôi" với `pendingSkillsOf`). */
function scoredInScopeOf(cells: PendingCell[], scope: WorkScope): number {
  return cells.filter((c) => c.required && c.scored && (scope === 'mine' ? c.mine : true)).length;
}

export type AttemptFilters = {
  periodId?: number;
  branchId?: number;
  classId?: number;
  studentId?: number;
  status?: string;
  need?: 'my_scores' | 'missing_scores' | 'overdue' | 'sos_open';
  q?: string;
  /** Phạm vi đếm bài cần chấm — mặc định theo vai nếu không truyền (`defaultWorkScope`). */
  scope?: WorkScope;
  /** PR-UXF-a: chỉ lượt của các lớp này (≤ 900 id — `theoLo` không cần vì một trang không tới số đó). */
  classIds?: readonly number[];
  /** PR-UXF-a T65: chỉ em đang học (không Tạm dừng, không lưu trữ) — em Tạm dừng không sinh nợ điểm. */
  chiDangHoc?: boolean;
  /** PR-LT3 (rà #218 I2): CHỈ ĐỌC cho Lịch Test — phạm vi `scopeXemLuotCham` (thêm lớp FT cùng chi nhánh của GV Speaking chấm chéo),
   *  cùng phạm vi khối 2/3. Đường ghi vẫn kiểm quyền riêng (`scoreEditPath`). */
  phamViCham?: boolean;
  /** VAI-0 (N77): khối "Test quá hạn chấm" của Lịch Test — phạm vi như hàng lớp (`scopeLichTest`: BPXL mọi chi nhánh). */
  phamViLich?: boolean;
  /**
   * TURSO-LOG-1311: kèm `phamViCham` — lớp CHỈ vào nhờ chấm S chéo (ngoài `scopeFor`) chỉ đọc lượt Mock / MT0 mà ô Speaking chưa có band (tập cha của ô S
   * chéo còn chờ). Nơi gọi chỉ dùng ô S chéo ở các lớp đó (Công việc `vaoChamS`); log 10–11/11: GV Speaking đọc mọi lượt còn ô chờ của cả chi nhánh.
   */
  chiSCheoNgoai?: boolean;
  /** N475: dòng kèm `lopNay` — mã lớp HV đang học khi khác lớp của bài (Công việc). */
  kemLopNay?: boolean;
  /** TD3-a: chỉ lượt CÓ THỂ còn ô cần chấm (`CON_O_SQL`) — tập cha của `conBaiCanCham`; nơi gọi vẫn lọc JS như cũ. */
  chiConO?: boolean;
  /** TD4: cùng `chiConO`, giữ thêm lượt chưa xếp tuần (`planned`, không tuần) — việc "Chốt tuần MT" của Công việc. */
  kemChuaTuan?: boolean;
  /** TD7c: kèm `chiConO` — chỉ lượt có ô chờ thi TRƯỚC thứ Hai này (`o_cho_tu < …`); nơi gọi chỉ dùng ô cũ hơn mốc đó (khối 1 Lịch Test). Không dùng với `kemChuaTuan`. */
  chiTruocTuan?: string;
  /** 39a-2: kèm `chiTruocTuan` — các lớp này vẫn lấy mọi lượt có ô chờ (số Chấm Test cần cả tuần trước, tuần này). */
  lopDuTuan?: readonly number[];
  /** N480 ⑥: giữ ô quá 30 ngày (`baiQuaHan30`) trong tập cần chấm — chỉ Phân tích. */
  kemQuaHan30?: boolean;
};

/*
 * TD3-a → TD7b: lượt CÓ THỂ còn ô cần chấm — TẬP CHA của `pendingSkills` (lọc JS giữ nguyên phía sau), chỉ để bớt dòng đọc từ Turso.
 * Có ô chờ điểm mà tuần thi đã tới (`a.o_cho_tu <= hôm nay`; cờ do `conOCho.ts` giữ, chỉ mục một phần `idx_attempt_o_cho`) — định nghĩa "ô chờ"
 * nằm ở đó: ô của bộ kỹ năng chưa có điểm ("-" vẫn tính chưa có — dời "-" phải còn hiện), dòng lịch `required = 1`, không huỷ / vắng. Một `?` = hôm nay.
 */
/* GIAM-DOC-BC: + bỏ lượt MT lịch sử chấm band — `viewSkill` cho ô của chúng `progress = 'lich_su'` (không bao giờ chờ chấm), nhưng cờ vẫn ghi ô trống:
 * bản chính 07/11 ~650 lượt, Công việc QL đọc lịch + điểm của chúng mỗi lần mở. Lượt lịch sử ở chương trình tỷ lệ (`regularSkillViews` không xét `lich_su`) giữ.
 * Vế "Chốt tuần MT" (`kemChuaTuan`) cũng bỏ lượt lịch sử — `myWork` không tạo việc cho chúng. */
/* `c` = lớp của lượt (JOIN sẵn ở mọi câu dùng hằng này) — chương trình chấm như `maCtCuaLuot`; chỉ lượt không lớp mới hỏi lộ trình. */
export const CON_O_SQL = `a.status != 'cancelled' AND a.o_cho_tu <= ? AND NOT ${LT_DONG_SQL('a')}
  AND (a.lich_su = 0 OR (CASE WHEN a.class_id IS NOT NULL THEN c.programme_code ELSE (SELECT y.programme_code FROM learning_cycles y WHERE y.id = a.cycle_id) END)
    IN (SELECT pg.code FROM programmes pg WHERE pg.scoring_mode = 'ratio' AND pg.code != 'FT'))`;

/**
 * AI PHỤ TRÁCH TỪNG MÔN của một lớp, cho CẢ DANH SÁCH lượt trong một lần đọc.
 *
 * Danh sách ở phạm vi quản lý là để ĐÔN ĐỐC nên phải kèm tên; nạp theo từng lớp một lần,
 * đừng hỏi lại cho từng hàng — một trang danh sách có thể có hàng chục lượt.
 */
/**
 * T18 (PR-LT3): người làm từng môn — Speaking Mock → "GV chấm chéo" (không phải GVBM S, không phải "chưa phân công"); null = chưa phân công.
 * Danh sách lượt (`pendingOwners`) + hồ sơ lượt FT / lớp thường (`nguoiLam`, LUOT-TEN-GV) cùng một luật. PR-Dọn (Q13) → N71 · Q2: người giữ ô lúc thi
 * (`nguoiGiuO`, tuần thi của từng môn `tuanOf`) — cùng luật Công việc / nợ điểm.
 */
function nguoiLamMon(giu: ReturnType<typeof nguoiGiuO>, classId: number | null, skills: readonly string[], kind: string,
  tuanOf: (s: string) => string | null | undefined): Record<string, string | null> {
  const out: Record<string, string | null> = {};
  const giao = giaoCham();   // Đợt 7 · Việc 2: ô có người được giao việc Nhập điểm → tên người được giao
  for (const s of skills) {
    if (laChamCheo(kind, s)) { out[s] = CHAM_CHEO; continue; }
    const luat = classId === null ? null : giu(classId, s, tuanOf(s));
    out[s] = (classId !== null && giao.o(classId, kind, tuanOf(s), luat?.userId ?? null)?.ten) || (luat?.ten ?? null);
  }
  return out;
}

/** LUOT-TEN-GV: người làm từng môn của MỘT lượt (lớp lúc Test) — tên ở "Còn lại" / cột Trạng thái của trang lượt. */
export function nguoiLamCuaLuot(classId: number | null, skills: readonly string[], kind: string,
  tuanOf: (s: string) => string | null | undefined = () => null): Record<string, string | null> {
  return nguoiLamMon(nguoiGiuO(classId !== null ? [classId] : [], demoToday()), classId, skills, kind, tuanOf);
}

/** QUET-THEO-KY Q1: CHỈ phép kiểm bật — `listAttempts` `kemChuaTuan` đi câu `OR` cũ để so với `UNION ALL`. */
export const listAttemptsOrKhiKiem = { bat: false };

const luotSelect = (them = '') => `
  SELECT a.*, ${them} s.full_name, s.dob, s.student_code, s.email AS student_email, s.status AS student_status, s.archived_at AS student_archived_at, ${QUAY_LAI_SQL('s.id')} AS hv_quay_lai,
         cy.route, cy.target_score, cy.khong_cam_ket, cy.programme_code AS cy_programme_code, cy.exam_month, cy.exam_period_id, cy.exam_date, cy.seq AS cycle_seq,
         cy.status AS cycle_status, cy.route_ten, cy.ended_at AS cycle_ended_at, ${MOC_N199_SQL} AS moc_n199,   -- N198 / N199: lộ trình đã kết thúc → chỉ xem (khoaLtDong)
         c.code AS class_code, c.programme_code, c.lich_mt AS lop_lich_mt, c.route AS lop_route, c.branch_id, b.name AS branch_name, b.code AS branch_code,
         pr.code AS period_code, pr.week_start AS period_start, pr.week_end AS period_end
    FROM assessment_attempts a
    JOIN students s ON s.id = a.student_id
    JOIN learning_cycles cy ON cy.id = a.cycle_id
    LEFT JOIN classes c ON c.id = a.class_id
    LEFT JOIN branches b ON b.id = c.branch_id
    LEFT JOIN report_periods pr ON pr.id = a.planned_period_id`;
const ATTEMPT_SELECT = luotSelect();
/** N475: kèm lớp HV đang học. */
const LUOT_KEM_LOP_NAY = luotSelect(`${LOP_NAY_SQL('a')} AS lop_nay,`);

/** Đợt 86: danh sách lượt dựng một lần cho mọi hàm khai trước (trước: mỗi hàm dựng lại cả danh sách). */
const dongLuotMotLan = (p: Principal, f: AttemptFilters): (() => any[]) => { let r: any[] | undefined; return () => (r ??= dongLuot(p, f).rows ?? []); };
/** Đợt 28b (`docTruoc`): câu đọc của `listAttempts` — danh sách lượt, rồi lịch · điểm · Case · người giữ · ghi đè đi chung. */
export function docListAttempts(p: Principal, f: AttemptFilters = {}, rows = dongLuotMotLan(p, f)): (() => unknown)[] {
  return [() => listAttempts(p, f), ...docBundle(() => rows().map((r) => r.id)),
    () => { const lop = rows().map((r) => r.class_id).filter((id): id is number => id !== null); if (lop.length) phanCongDangHieuLuc([...new Set(lop)], demoToday()); }];
}
/** Đợt 86: câu của `listAttempts` cho Công việc (khai kèm chính `listAttempts`), thêm hai câu vòng lặp hỏi ở dòng đầu: người giữ ô, việc MT của người xem. */
export function docLuotCongViec(p: Principal, f: AttemptFilters): (() => unknown)[] {
  const rows = dongLuotMotLan(p, f);
  return [...docListAttempts(p, f, rows).slice(1), () => { const lop = rows().map((r) => r.class_id).filter((id): id is number => id !== null); if (lop.length) nguoiGiuO(lop, demoToday()); },
    () => { const r = rows()[0]; if (r) choSuaLichTest(p, { classId: r.class_id }, r.student_id); }];
}
/** Danh sách lượt theo bộ lọc; `rows: null` = khỏi đọc. */
function dongLuot(p: Principal, f: AttemptFilters): { rows: any[] | null; scopeEmpty: boolean } {
  const scope = f.phamViLich ? scopeLichTest(p) : f.phamViCham ? scopeXemLuotCham(p) : themLopCu(p, scopeFor(p, PERMISSIONS.ATTEMPT_VIEW));   // VAI-0: khối quá hạn Lịch Test cùng phạm vi hàng lớp   // N71 · Q2: + lớp GV cũ còn bài chưa chấm
  /* LOP-THUONG-QUYEN: đường chấm còn đọc lượt MT0 của lớp thường mà GV Speaking chấm S chéo — chỉ lượt `mt0`, không Progress / Final. */
  const lopMt0 = f.phamViCham && !scope.all ? lopMt0ChoGvSpeaking(p).filter((id) => !scope.classIds.includes(id)) : [];
  if (scope.none && !lopMt0.length) return { rows: null, scopeEmpty: true };
  const conn = db();
  const cs = classScopeSql(scope);
  /* Danh sách `?,?,…` như `classScopeSql` (S5: json_each đổi kế hoạch câu). */
  const where: string[] = [lopMt0.length ? `(${cs.sql} OR (c.id IN (${lopMt0.map(() => '?').join(',')}) AND a.kind = 'mt0'))` : cs.sql];
  const params: unknown[] = [...cs.params, ...lopMt0];
  if (f.phamViCham && f.chiSCheoNgoai && !scope.all) {
    const goc = scopeFor(p, PERMISSIONS.ATTEMPT_VIEW);
    const ngoai = goc.all ? [] : [...scope.classIds, ...lopMt0]
      .filter((id) => !goc.classIds.includes(id) && !goc.branchIds.includes(bangLop().get(id)?.branchId ?? -1));
    if (ngoai.length) {
      where.push(`(c.id NOT IN (${ngoai.map(() => '?').join(',')}) OR (a.kind IN ('mock', 'mt0', 'mtp')
        AND NOT EXISTS (SELECT 1 FROM assessment_scores sx WHERE sx.attempt_id = a.id AND sx.skill = 'speaking' AND sx.band IS NOT NULL)))`);
      params.push(...ngoai);
    }
  }

  if (f.branchId) { where.push('c.branch_id = ?'); params.push(f.branchId); }
  if (f.classId) { where.push('a.class_id = ?'); params.push(f.classId); }
  if (f.classIds) {
    if (!f.classIds.length) return { rows: null, scopeEmpty: false };
    where.push(`a.class_id IN (${DS_JSON})`); params.push(JSON.stringify(f.classIds));
  }
  /* PR-S6F-a Q2: một điều kiện "em đang học" — cả danh sách "cần chấm" (`my_scores`), đích của badge "n bài chờ chấm" (số = danh sách). */
  /* PR-Dọn (Q9) → LOP-CU (chủ SP 11/11): CÙNG luật Nợ điểm (`scoreDebt.ts`) — lớp đã kết thúc còn việc theo `LOP_CON_VIEC_SQL`. */
  /* Lỗi chủ SP 28/10: "đang học" của danh sách hiện tại = lượt hiện tại (lộ trình mới nhất + em đang học) — Lịch Test, Công việc, chip GVCN. */
  if (f.chiDangHoc || f.need === 'my_scores') where.push(LUOT_HIEN_TAI_SQL('a', 's'), LOP_CON_VIEC_SQL('a', 'c'));   // LOP-CU: + lớp kết thúc còn nợ
  if (f.studentId) { where.push('a.student_id = ?'); params.push(f.studentId); }
  if (f.status) { where.push('a.status = ?'); params.push(f.status); }
  const today = demoToday();
  /* `my_scores` = `conBaiCanCham` (có môn đang chờ nhập) ⊆ CON_O_SQL → lọc ở SQL, JSON trùng. */
  /*
   * QUET-THEO-KY Q1: `kemChuaTuan` tách `OR` thành `UNION ALL` — `OR` làm SQLite bỏ chỉ mục ô chờ (SCAN cả bảng lượt). Vế 2 loại lượt đã thuộc vế 1
   * (`planned` ≠ cancelled ⇒ thuộc vế 1 ⇔ `o_cho_tu <= hôm nay`) nên không trùng; điều kiện chung (kể cả `chiTruocTuan`) lặp ở hai vế.
   */
  const conO = f.chiConO || f.need === 'my_scores';
  const tachHaiVe = conO && !!f.kemChuaTuan && !listAttemptsOrKhiKiem.bat;
  if (conO) {
    if (!tachHaiVe) {
      where.push(f.kemChuaTuan ? `(${CON_O_SQL} OR (a.planned_period_id IS NULL AND a.status = 'planned' AND a.lich_su = 0))` : CON_O_SQL);
      params.push(today);
    }
    if (f.chiTruocTuan && f.lopDuTuan?.length) { where.push(`(a.o_cho_tu < ? OR a.class_id IN (${DS_JSON}))`); params.push(f.chiTruocTuan, JSON.stringify(f.lopDuTuan)); }
    else if (f.chiTruocTuan) { where.push('a.o_cho_tu < ?'); params.push(f.chiTruocTuan); }
  }
  // Tuần kết quả LUÔN là tuần kế hoạch của lượt, kể cả khi các kỹ năng mock lệch tuần.
  if (f.periodId) { where.push('a.planned_period_id = ?'); params.push(f.periodId); }
  if (f.q) {
    where.push('(s.full_name LIKE ? OR s.normalized_name LIKE ? OR s.student_code LIKE ? OR c.code LIKE ?)');
    params.push(`%${f.q}%`, `%${f.q.toLowerCase()}%`, `%${f.q.toUpperCase()}%`, `%${f.q}%`);
  }

  const w = where.join(' AND ');
  /* TD-QUET: dòng danh sách không có cờ nhắc nhận xét (ô dựng `chiDem` bên dưới) → không đọc "MT mới nhất" (trước: câu con mỗi dòng ~100 bước, TL-VIEC). */
  const CHON = f.kemLopNay ? LUOT_KEM_LOP_NAY : ATTEMPT_SELECT;
  /* `a.id` phá hoà: trùng tuần + tên thì thứ tự không còn tuỳ SQLite. Câu ghép: ORDER BY theo tên cột kết quả. */
  const rows = (tachHaiVe
    ? conn.prepare(`${CHON} WHERE ${w} AND ${CON_O_SQL}
        UNION ALL ${CHON} WHERE ${w} AND a.planned_period_id IS NULL AND a.status = 'planned' AND a.lich_su = 0 AND (a.o_cho_tu IS NULL OR a.o_cho_tu > ?)
        ORDER BY period_start DESC, full_name, id`).all(...params, today, ...params, today)
    : conn.prepare(`${CHON} WHERE ${w} ORDER BY pr.week_start DESC, s.full_name, a.id`).all(...params)) as any[];
  return { rows, scopeEmpty: false };
}

export function listAttempts(p: Principal, f: AttemptFilters = {}) {
  const dong = dongLuot(p, f), rows = dong.rows;
  if (!rows) return { rows: [], scopeEmpty: dong.scopeEmpty };
  const today = demoToday();

  const lopLuot = rows.map((r) => r.class_id).filter((id): id is number => id !== null);
  datGoiY('lop-giu-o', lopLuot);   // PR-21b: quyền nhập ô trong `loadBundle` (`laNguoiGiuO`) nạp người giữ cho cả tập lớp một lần
  const bundle = loadBundle(rows.map((r) => r.id));
  /* Tập bài cần chấm THEO PHẠM VI ĐANG XEM — cùng hàm với badge ở danh sách lớp. */
  const workScope: WorkScope = f.scope ?? defaultWorkScope(p);
  const giuLop = nguoiGiuO(lopLuot, today);
  const ownersOf = (classId: number | null, skills: string[], kind: string, tuanOf: (s: string) => string | null | undefined) =>
    nguoiLamMon(giuLop, classId, skills, kind, tuanOf);

  /*
   * Lớp thường chấm theo số câu đúng chứ không theo band, nên KHÔNG được đo bằng bộ kỹ năng
   * IELTS. Hỏi nhầm bộ thì hàng đợi "cần nhập điểm" sẽ đòi giáo viên Foundation nhập một ô
   * Writing task 1 không tồn tại. Đọc chương trình một lần cho mỗi lớp rồi dùng lại.
   */
  const programmes = allProgrammes();          // đọc một lượt, không phải mỗi lớp một lượt

  let mapped = rows.map((a) => {
    const scores = bundle.scores.get(a.id) ?? [];
    const skips = bundle.skips.get(a.id) ?? [];
    /* Lưu trữ (chủ SP 26/11): em Lưu trữ không còn ô nào là việc; ô thi trước tuần quay lại học không mở lại (cùng luật nợ điểm `scoreDebt.ts`). */
    /* N480 ⑥: ô quá 30 ngày chưa chấm cũng không còn là việc ngay từ 0 giờ, không đợi hàm đêm đánh dấu (`huyQuaHan30`). */
    const conNo = (o: { weekStart?: string | null; deadline?: string | null }) => oConNoKhiDung(a.student_archived_at, o.weekStart, a.hv_quay_lai) && (!!f.kemQuaHan30 || !baiQuaHan30({ tuan: o.weekStart, han: o.deadline }, today));
    /* HOTFIX-3: MT0 chấm band dù ở lớp thường (`scoringModeOf`) — không đi nhánh đúng/tổng, nếu không đủ band vẫn là việc "Nhập điểm MT0". */
    /* LECH-KHONG-LOP: cùng luật `evaluateAttemptRow` — lớp của lượt, lượt không lớp theo lộ trình. */
    const ma = maCtCuaLuot(a.class_id, a.programme_code, a.cy_programme_code);
    const boLop = a.kind === 'mt0' ? null : chuongTrinhTyLeCuaLuot(ma, () => programmes)?.skills;
    const regularSkills = boLop && [...boMonTheoLuot(boLop, daGhiLuot(bundle.skillRows.get(a.id), scores), a.bo_mon)];   // P13: lượt đã ghi môn gộp cũ giữ L+S / R+W

    if (regularSkills) {
      const r = evaluateRegular(regularSkills, scores, null, nguongDatLop(a.class_id, ma), a.created_at, bundle.skillRows.get(a.id));
      /* Việc của CHÍNH người này = kỹ năng được phân công, không tính quyền sửa hộ (mục 3.3). */
      /*
       * LỚP NORMAL CŨNG TÁCH LỊCH THEO MÔN (mục 10.1): bốn môn có thể trải hai ba tuần.
       * Nên "đã đến lúc phải nhập điểm" phải hỏi theo TỪNG MÔN, không hỏi theo tuần của
       * cả bài. Hạn của lớp thường là hết thứ Tư tuần sau tuần thi môn đó (T19, như Fast Track).
       */
      const views = regularSkillViews(a, bundle.skillRows.get(a.id), scores, today, regularSkills);
      /* N71 · Q2: môn đã thi là việc của người được phân công LÚC THI (`oCuaToi`). */
      const phanCongToi = a.class_id ? new Set(mySkills(p, a.class_id, regularSkills)) : new Set<string>();
      const mineSkills = a.class_id ? regularSkills.filter((k) => oCuaToi(p, a.class_id, k, views.get(k)?.weekStart, today, phanCongToi.has(k))) : [];
      const pendingOf = (k: string) => {
        const v = views.get(k);
        if (!v) return null;
        const row = scores.find((x) => x.skill === k);
        const scored = row?.raw_score !== null && row?.raw_score !== undefined;
        return !scored && awaitingScore(v.progress) && conNo(v) ? v : null;
      };
      const c = bundle.cases.get(a.id);
      /* Cùng hình dạng PendingCell mà luật đếm dùng chung cần — dựng thẳng, không qua bộ chuyển. */
      const pendingCells: PendingCell[] = regularSkills.map((k) => {
        const v = views.get(k);
        const row = scores.find((x) => x.skill === k);
        const scoredFlag = row?.raw_score !== null && row?.raw_score !== undefined;
        return {
          skill: k, required: !!v && (scoredFlag || conNo(v)), scored: scoredFlag,
          progress: v?.progress ?? 'upcoming', mine: mineSkills.includes(k),
        };
      });
      const pending = pendingSkillsOf(pendingCells, workScope);
      return {
        id: a.id,
        kind: a.kind,
        studentId: a.student_id, studentName: a.full_name, studentCode: a.student_code,
        lopNay: a.lop_nay as string | null | undefined,   // N475: chỉ khi `kemLopNay`
        classId: a.class_id, classCode: a.class_code, branchId: a.branch_id, branchName: a.branch_name,
        /** MH2: mã chương trình lớp — tên môn FOU G+V/P ở danh sách. */
        programmeCode: ma,
        cycleId: a.cycle_id, cycleSeq: a.cycle_seq, route: null,
        attemptNo: a.attempt_no, luotLop: luotLop(a), ...kemTenBai(a.class_id, a.kind, a.attempt_no),   // N564: `luotLop` cho nơi gom theo lớp
        target: null,
        period: a.planned_period_id
          ? { id: a.planned_period_id, code: a.period_code, weekStart: a.period_start, weekEnd: a.period_end }
          : null,
        status: a.status,
        // Lớp thường không có kỳ vọng theo target, không có band, không có Overall.
        expectation: null, bands: null, overall: null,
        required: regularSkills, skipped: [],
        scoredRequired: r.scored, requiredCount: r.required,
        complete: r.complete, evaluable: r.complete,
        sosLevel: r.sosLevel,
        scopeNote: null, scopeDetail: null,
        overdueSkills: regularSkills.filter((k) => {
          const v = views.get(k);
          const row = scores.find((x) => x.skill === k);
          const scored = row?.raw_score !== null && row?.raw_score !== undefined;
          return !!v && !scored && v.overdue && conNo(v);
        }).length,
        myPendingSkills: mineSkills.filter((k) => !!pendingOf(k)),
        /*
         * Cùng danh sách trên nhưng KÈM HẠN, để màn Tổng quan nói được "quá hạn 3 ngày"
         * chứ không chỉ nói "còn thiếu điểm". Giữ `myPendingSkills` nguyên dạng mảng chuỗi
         * vì nhiều chỗ khác đang dùng.
         */
        myPendingDetail: mineSkills
          .map((k) => ({ skill: k, v: pendingOf(k) }))
          .filter((x) => !!x.v)
          .map((x) => ({ skill: x.skill, deadline: x.v!.deadline, weekCode: x.v!.periodCode, periodId: x.v!.periodId ?? null, weekStart: x.v!.weekStart ?? null, overdue: !!x.v!.overdue })),
        /* Tập bài cần chấm THEO PHẠM VI ĐANG XEM — cùng hàm với badge ở danh sách lớp. */
        pendingSkills: pending,
        /* Hạn và tuần của CHÍNH các môn còn nợ theo phạm vi đang xem — Cần chấm cần hạn của cả dòng, không chỉ phần của tôi. */
        pendingDetail: pending.map((k) => {
          const v = views.get(k);
          return {
            skill: k, deadline: v?.deadline ?? null, periodId: v?.periodId ?? null,
            weekCode: v?.periodCode ?? null, weekStart: v?.weekStart ?? null, overdue: !!v?.overdue,
            moved: monDoiLich(scores.find((x) => x.skill === k), v?.periodId ?? null, v?.absenceMoveCount ?? 0),
          };
        }),
        /* Số ô ĐÃ CÓ ĐIỂM trong cùng phạm vi — Cần chấm phân biệt "Chấm" với "Chấm tiếp". */
        scoredInScope: scoredInScopeOf(pendingCells, workScope),
        /* Ai phụ trách từng bài — danh sách của Quản lý là để ĐÔN ĐỐC, nên phải có tên. */
        pendingOwners: ownersOf(a.class_id, pending, a.kind, (k) => views.get(k)?.weekStart),
        /** Tuần thi của CHÍNH các môn còn nợ — để hàng đợi nói "nợ từ tuần nào". */
        pendingWeeks: [...new Set(pending.map((k) => views.get(k)?.periodCode).filter(Boolean))],
        /** Lịch từng môn của bài này — bốn môn có thể ở ba tuần khác nhau. */
        skillWeeks: [...new Set(regularSkills.map((k) => views.get(k)?.periodCode).filter(Boolean))],
        caseStatus: c?.status ?? null,
        caseId: c?.id ?? null,
        caseLevel: c?.sos_level ?? null,
        caseFollowUp: c?.followUp ?? null,
        canPlanWeek: choSuaLichTest(p, { classId: a.class_id }, a.student_id),
        activeSkillCount: regularSkills.length,
      };
    }

    const result = resultOf(a, scores, skips, bundle.skillRows.get(a.id) ?? []);
    /* Không truyền `hoanTat` (R11) có chủ ý: dòng này chỉ đọc band/noShow/mine/lịch, không đọc canEdit/khoa — đỡ 3 câu SQL. */
    /* TD-QUET: `chiDem` — dòng chỉ đọc band / noShow / mine / lịch / hạn; cờ nhắc nhận xét (`nenCoNhanXet`, `thieuNhanXet`) không vào dòng trả về. */
    const cells = skillCells(p, a, scores, skips, today, bundle.skillRows.get(a.id), undefined, undefined, true);
    const active = cells.filter((c) => c.required);
    /* Lưu trữ (chủ SP 26/11): em Lưu trữ không còn ô nào là việc; ô thi trước tuần quay lại học không mở lại (`oConNoKhiDung`). */
    const cellsNo = cells.map((c) => (!c.required || conNo(c) ? c : { ...c, required: false, mine: false }));
    const pending = pendingSkillsOf(pendingInputOf(cellsNo), workScope);
    return {
      id: a.id,
      /*
       * LOẠI BÀI phải đi kèm mọi dòng, để giao diện mở ĐÚNG màn.
       * Bài giữa/cuối khoá của lớp thường mà mở bằng màn Mock Test thì nó hiện ra "MT1" —
       * đúng lỗi owner báo ở mục 6.3.
       */
      kind: a.kind,
      studentId: a.student_id,
      studentName: a.full_name,
      studentCode: a.student_code,
      lopNay: a.lop_nay as string | null | undefined,   // N475: HV đã sang lớp khác, chỉ khi `kemLopNay`
      classId: a.class_id,
      classCode: a.class_code,
      branchId: a.branch_id,
      branchCode: a.branch_code,
      branchName: a.branch_name,
      cycleId: a.cycle_id,
      cycleSeq: a.cycle_seq,
      route: a.route,
      attemptNo: a.attempt_no,
      /** PR-MT (T34): MT lịch sử — nhập bù, không hạn, không nợ. */
      lichSu: !!a.lich_su,
      target: a.target_at_attempt,
      /** TUẦN của lượt MT. Đây là thứ duy nhất định vị lượt này trên lịch. */
      period: a.planned_period_id
        ? { id: a.planned_period_id, code: a.period_code, weekStart: a.period_start, weekEnd: a.period_end }
        : null,
      status: a.status,
      expectation: result.expectation,
      bands: result.bands,
      overall: result.overall,
      required: result.required,
      skipped: result.skipped,
      scoredRequired: result.scoredRequired,
      requiredCount: result.required.length,
      complete: result.complete,
      evaluable: result.evaluable,
      sosLevel: result.sosLevel,
      scopeNote: result.scopeNote,
      overdueSkills: cells.filter((c) => c.overdue && conNo(c)).length,
      /*
       * ĐANG NỢ ĐIỂM = đã đến tuần thi CỦA CHÍNH MÔN ĐÓ mà chưa có điểm. Bao gồm cả môn
       * đã xác nhận đã thi nhưng chưa chấm. Môn thi tuần sau KHÔNG tính là nợ.
       */
      myPendingSkills: cellsNo
        .filter((c) => c.mine && !c.xong && awaitingScore(c.progress) && !c.noShow)
        .map((c) => c.skill),
      /* Bài đã báo "-" không còn là việc phải chấm — cùng luật với `pendingSkillsOf`, không hai luật đếm. */
      myPendingDetail: cellsNo
        .filter((c) => c.mine && !c.xong && awaitingScore(c.progress) && !c.noShow)
        .map((c) => ({ skill: c.skill, deadline: c.deadline, weekCode: c.periodCode, periodId: c.periodId ?? null, weekStart: c.weekStart ?? null, overdue: !!c.overdue })),
      /* Tập bài cần chấm THEO PHẠM VI ĐANG XEM — cùng hàm với badge ở danh sách lớp. */
      pendingSkills: pending,
      /* Hạn và tuần của CHÍNH các môn còn nợ theo phạm vi đang xem — cùng ý như nhánh lớp thường. */
      pendingDetail: pending.map((k) => {
        const c = cells.find((x) => x.skill === k);
        const lich = bundle.skillRows.get(a.id)?.find((r) => r.skill === c?.assessedSkill);
        return {
          skill: k, deadline: c?.deadline ?? null, periodId: c?.periodId ?? null,
          weekCode: c?.periodCode ?? null, weekStart: c?.weekStart ?? null, overdue: !!c?.overdue,
          moved: monDoiLich(scores.find((x) => x.skill === k), c?.periodId ?? null, lich?.absence_move_count ?? 0),
        };
      }),
      scoredInScope: scoredInScopeOf(pendingInputOf(cells), workScope),
      /* Ai phụ trách từng bài — danh sách của Quản lý là để ĐÔN ĐỐC, nên phải có tên. */
      pendingOwners: ownersOf(a.class_id, pending, a.kind, (k) => cells.find((x) => x.skill === k)?.weekStart),
      /** Tuần thi của CHÍNH các môn còn nợ — để hàng đợi nói "nợ từ tuần nào". */
      pendingWeeks: [...new Set(
        pending.map((k) => cells.find((c) => c.skill === k)?.periodCode).filter(Boolean),
      )],
      /** Các tuần thi khác nhau trong đợt — có nhiều hơn một tức là đợt này tách tuần. */
      skillWeeks: [...new Set(cells.filter((c) => c.required && c.periodCode).map((c) => c.periodCode))],
      caseStatus: bundle.cases.get(a.id)?.status ?? null,
      caseId: bundle.cases.get(a.id)?.id ?? null,
      caseLevel: bundle.cases.get(a.id)?.sos_level ?? null,
      caseFollowUp: bundle.cases.get(a.id)?.followUp ?? null,
      canPlanWeek: choSuaLichTest(p, { classId: a.class_id }, a.student_id),
      activeSkillCount: active.length,
    };
  });

  switch (f.need) {
    case 'my_scores':
      mapped = mapped.filter(conBaiCanCham);
      break;
    /* MT lịch sử (T34) không phải "thiếu điểm" — khớp đếm `missing_scores` ở signals.ts. */
    case 'missing_scores': mapped = mapped.filter((m) => m.status !== 'cancelled' && !m.lichSu && !m.complete && m.scoredRequired > 0); break;
    case 'overdue': mapped = mapped.filter((m) => m.overdueSkills > 0); break;
    /* CÙNG luật với huy hiệu ở bảng lớp: Case có mức SOS > 0 và chưa xong. Case không mang mức SOS (giáo viên báo) không phải Case SOS. */
    case 'sos_open': mapped = mapped.filter((m) => m.caseId && m.caseStatus !== 'done' && (m.caseLevel ?? 0) > 0); break;
  }
  return { rows: mapped, scopeEmpty: false };
}

// ---------------------------------------------------------------- chi tiết

/** Một dòng chữ mô tả một ô điểm, để "trước → sau" trong lịch sử đọc được mà không cần biết bảng dữ liệu. */
export function scoreSummaryText(row: Partial<ScoreRow> | null | undefined): string {
  if (!row) return 'Chưa có';
  const band = row.band !== null && row.band !== undefined ? ` · Band ${fmtBand(row.band)}` : '';
  if (row.raw_score !== null && row.raw_score !== undefined) return `${row.raw_score} câu đúng${band}`;
  const crit = [row.c1, row.c2, row.c3, row.c4];
  if (crit.some((v) => v !== null && v !== undefined)) {
    return `Tiêu chí ${crit.map((v) => (v === null || v === undefined ? '–' : v)).join(' / ')}${band}`;
  }
  if (row.no_show_period_id) return 'Báo "-" (không có bài)';
  if (band) return `Band ${fmtBand(row.band)}`;   // T10: band nhập thẳng
  return 'Trống';
}

/**
 * LỊCH SỬ ĐIỂM của một lượt: ai sửa, trước → sau, lúc nào (PR-I Step 9). Đọc từ nhật ký `score.*` — điểm không có
 * bảng lịch sử riêng như lịch. Ô điểm chỉ giữ NGƯỜI NHẬP hiện tại; câu "ai đã sửa gì" nằm ở đây.
 */
export function scoreHistoryOf(attemptId: number, chiTiet = false) {
  /* FIX-DTL3: đọc cột theo VỊ TRÍ (`raw`), không theo tên. Trên Turso thật `l.action` vẫn undefined dù đã đặt AS và tách hết UNION
   * (hồ sơ MT 500, 09/10) — tên khoá dòng không đáng tin ở đường này; vị trí cột thì cố định theo câu SELECT. */
  const cot = `l.id AS id, l.action AS action, l.entity_label AS entity_label, l.before_json AS before_json, l.after_json AS after_json,
              l.created_at AS created_at, u.full_name AS actor_name`;
  /* PR-XOA: xoá hẳn học viên thì SQLite có thể cấp lại id lượt Test cũ cho lượt mới, còn nhật ký (Q1) vẫn giữ — chỉ lấy dòng nhật ký
   * KHÔNG cũ hơn chính lượt này, để lượt mới không hiện lịch sử điểm của em đã xoá. */
  const dongLuot = db()
    .prepare(
      `SELECT ${cot}
         FROM audit_logs l LEFT JOIN users u ON u.id = l.actor_user_id
         JOIN assessment_attempts a ON a.id = l.entity_id
        WHERE l.entity_type = 'assessment_attempt' AND l.entity_id = ? AND l.created_at >= a.created_at
          AND l.action IN ('score.edit', 'score.lich_su', 'score.override', 'score.no_show', 'score.no_show_cleared', 'score.nhan_xet', 'score.nhan_xet_phu_trach',
                           'score.huy_vuot', 'score.khoi_phuc', 'regular.no_show', 'regular.no_show_cleared')`,
    )
    .raw(true).all(attemptId) as unknown[][];
  /* PR-BV: lớp thường ghi điểm vào nhật ký theo DÒNG ĐIỂM (`assessment_score`, `regular.score*`) và dấu "-" là `regular.no_show*`. */
  const dongDiem = db()
    .prepare(
      `SELECT ${cot}
         FROM assessment_scores s JOIN assessment_attempts a ON a.id = s.attempt_id
         JOIN audit_logs l ON l.entity_type = 'assessment_score' AND l.entity_id = s.id
         LEFT JOIN users u ON u.id = l.actor_user_id
        WHERE s.attempt_id = ? AND l.created_at >= a.created_at AND l.action IN ('regular.score', 'regular.score.override')`,
    )
    .raw(true).all(attemptId) as unknown[][];
  const rows = [...dongLuot, ...dongDiem].map((r) => {
    if (!Array.isArray(r) || r.length < 7) throw new Error(`scoreHistoryOf: dòng nhật ký sai hình dạng: ${JSON.stringify(r)?.slice(0, 300)}`);
    const [id, action, entity_label, before_json, after_json, created_at, actor_name] = r;
    return { id, action, entity_label, before_json, after_json, created_at, actor_name } as any;
  }).sort((x, y) => y.id - x.id);
  /* Điểm lớp thường là "đạt / tổng" (16/20); nhãn nhật ký lớp thường là "FOU · listening". */
  const diemThuong = (r: any) => (!r ? 'Chưa có' : r.raw_score !== null && r.raw_score !== undefined ? `${r.raw_score}/${r.raw_total ?? '?'}` : 'Trống');
  /* Dn7: nhận xét W/S — trước → sau rút gọn 80 ký tự; lần chỉ đổi GV chấm (nhận xét giữ nguyên) không thành dòng. */
  const rutGon = (s: unknown) => { const t = typeof s === 'string' ? s.trim() : ''; return !t ? 'Trống' : t.length > 80 && !chiTiet ? `${t.slice(0, 79)}…` : t; };
  /* OV-15g `chiTiet` (Lịch sử thay đổi, C22): nhận xét đủ chữ + dòng GV chấm S đổi (`phan: 'gv'`); hồ sơ MT giữ dạng cũ. */
  /* GV chấm là nhân viên (id) hoặc người ngoài (tên) — nhân viên ghi `@id`, nơi đọc (`lichSu.ts`) đổi ra tên một câu. */
  const gvCham = (x: any): string | null => {
    const id = x?.examinerUserId ?? x?.examiner_user_id ?? null;
    return x?.examinerName ?? x?.examiner_name ?? (id ? `@${id}` : null);
  };
  return rows.flatMap<{
    id: number; kind: 'edit' | 'override' | 'no_show' | 'nhan_xet'; skill: string; skillLabel: string;
    before: string; after: string; actorName: string | null; createdAt: string; lyDo: string | null; phan?: 'nhom' | 'gv';
  }>((l) => {
    const before = l.before_json ? JSON.parse(l.before_json) : null;
    const after = l.after_json ? JSON.parse(l.after_json) : null;
    if (l.action === 'score.nhan_xet' || l.action === 'score.nhan_xet_phu_trach') {
      /* OV-12b: chỉ đổi nhóm nguyên nhân (chip) → dòng ghi nhóm trước → sau. OV-13k: nhận xét GV phụ trách cùng dạng (khoá `nhanXetPhuTrach`). */
      const khoa = l.action === 'score.nhan_xet' ? 'comment' : 'nhanXetPhuTrach';
      const doiNx = (before?.[khoa] ?? null) !== (after?.[khoa] ?? null);
      const nhom = (x: any) => docNhomNguyenNhan(x?.nhom).map((c) => issueLabel(c)).join(', ') || 'Trống';
      /* OV-13o: một lần lưu đổi CẢ nhận xét lẫn nhóm → hai dòng (dòng nhóm mang `phan: 'nhom'` — khoá riêng ở web). */
      const dong = (phan: 'nx' | 'nhom' | 'gv') => ({
        id: l.id, kind: 'nhan_xet' as const, skill: l.entity_label as string,
        skillLabel: `${tenMon(null, l.entity_label)}${khoa === 'comment' ? '' : ' · GV phụ trách'}`,
        before: phan === 'nx' ? rutGon(before?.[khoa]) : phan === 'gv' ? gvCham(before) ?? 'Trống' : nhom(before),
        after: phan === 'nx' ? rutGon(after?.[khoa]) : phan === 'gv' ? gvCham(after) ?? 'Trống' : nhom(after),
        actorName: l.actor_name as string | null, createdAt: l.created_at as string, lyDo: null as string | null,
        ...(phan === 'nx' ? {} : { phan }),
      });
      return [...(doiNx ? [dong('nx')] : []), ...(nhom(before) !== nhom(after) ? [dong('nhom')] : []),
        ...(chiTiet && khoa === 'comment' && gvCham(before) !== gvCham(after) ? [dong('gv')] : [])];
    }
    /* T2 (PR-MTa): huỷ do dời vượt / khôi phục là `override` (web khỏi thêm loại); lý do nằm ở `after.lyDo`. */
    const vuot = l.action === 'score.huy_vuot', khoiPhuc = l.action === 'score.khoi_phuc';
    const thuong = l.action.startsWith('regular.score');
    const vang = l.action === 'score.no_show' || l.action === 'regular.no_show';
    const goVang = l.action === 'score.no_show_cleared' || l.action === 'regular.no_show_cleared';
    const skill = thuong ? String(l.entity_label).split(' · ').pop()! : l.entity_label as string;
    const afterText = vang ? 'Báo "-" (không có bài)'
      : goVang ? 'Gỡ dấu "-"'
      : vuot ? 'Huỷ do dời vượt'
      : thuong ? diemThuong(after)
      : scoreSummaryText(after);
    const chinh = {
      id: l.id,
      kind: (l.action === 'score.override' || l.action === 'regular.score.override' || vuot || khoiPhuc ? 'override'
        : l.action === 'score.edit' || l.action === 'score.lich_su' || l.action === 'regular.score' ? 'edit' : 'no_show') as 'override' | 'edit' | 'no_show',
      skill,
      skillLabel: tenMon(null, skill),   // gồm cả môn lớp thường (trước đây `writing` hiện mã thô)
      before: khoiPhuc ? 'Đã huỷ' : thuong ? diemThuong(before) : l.action === 'regular.no_show' ? 'Trống'
        : l.action === 'regular.no_show_cleared' ? 'Báo "-" (không có bài)' : scoreSummaryText(before),
      after: afterText,
      actorName: l.actor_name as string | null, createdAt: l.created_at as string,
      /* RB-5 — lý do hiệu chỉnh nằm ngay trong bản "sau" của nhật ký; lần nhập đầu không có. */
      lyDo: (after && typeof after === 'object' ? (after as any).lyDo ?? null : null) as string | null,
    };
    /* OV-15g `chiTiet`: lần lưu điểm kèm nhận xét / GV chấm (dòng ô đầy đủ trước → sau) cũng ra dòng nhận xét / GV chấm. */
    const doi = (k: (x: any) => unknown) => !!before && !!after && (k(before) ?? null) !== (k(after) ?? null);
    return [chinh, ...(chiTiet && doi((x) => x.comment) ? [{ ...chinh, kind: 'nhan_xet' as const, before: rutGon(before.comment), after: rutGon(after.comment), lyDo: null }] : []),
      ...(chiTiet && doi(gvCham) ? [{ ...chinh, kind: 'nhan_xet' as const, before: gvCham(before) ?? 'Trống', after: gvCham(after) ?? 'Trống', lyDo: null, phan: 'gv' as const }] : [])];
  });
}

/** Đợt 9: tuần chọn sẵn ở ô "Thi tuần" — người xem được lượt chấm. */
export function tuanThiCuaO(p: Principal, attemptId: number, skill: string) {
  if (!(ENTRY_SKILLS as readonly string[]).includes(skill)) throw badRequest('Kỹ năng không hợp lệ.');
  const a = loadAttempt(attemptId);
  requireXemLuotCham(p, { classId: a.class_id, studentId: a.student_id, kind: a.kind }, 'Lượt Mock này nằm ngoài phạm vi của bạn.');
  return { tuan: tuanThiGoiY(attemptId, assessedSkillOf(skill as EntrySkill)) };
}

const docLuotCt = (attemptId: number) => docNho(`${ATTEMPT_SELECT} WHERE a.id = ?`, attemptId)[0];
const docBoMon = (attemptId: number) => db()
  .prepare(
    `SELECT k.*, u.full_name AS actor_name FROM attempt_skill_skips k
           LEFT JOIN users u ON u.id = k.created_by WHERE k.attempt_id = ?`,
  )
  .all(attemptId) as any[];
/** Đọc lượt + kiểm quyền xem (404 / 403) — cũng là cổng `docTruocSauCong` của `GET /attempts/:id`. */
export function cuaLuot(p: Principal, attemptId: number): any {
  const a = docLuotCt(attemptId);
  if (!a) throw notFound('Không tìm thấy lượt Mock Test');
  /* LOP-CU: hoặc người xem được lớp em đang học (Hành trình mở lượt lớp cũ) — chỉ xem, ô / nút sửa vẫn theo lớp của lượt. */
  const ctx = { classId: a.class_id, studentId: a.student_id, kind: a.kind };
  /* Sửa N287 (Đợt 3): người phụ trách / theo dõi việc dữ liệu MT của đúng HV này — mở lượt trong panel Lịch MT của việc (ô điểm vẫn theo quyền của họ). */
  /* N484: người chấm cũ của ô "chưa chấm" mở đúng lượt đó (`oQuaHanCuaToi`), không mở lượt khác của lớp. */
  if (!coTheXemLuotCham(p, ctx) && !xemLuotQuaLopDangHoc(p, a.student_id) && !oQuaHanCuaToi(p, { classId: a.class_id, attemptId, kind: a.kind }, demoToday()).length && vaiViecMtEm(p.userId, a.student_id, ['mt_trung', 'xep_lai_vang', 'mt_thi', 'du_kien_thi']) === null) requireXemLuotCham(p, ctx, 'Lượt Mock này nằm ngoài phạm vi bạn được xem.');
  return a;
}
/** Đợt 28b (`docTruocSauCong`): câu đọc của `attemptDetail` không chờ nhau, khai sau khi qua `cuaLuot`. */
export function docAttemptDetail(p: Principal, id: number): (() => unknown)[] {
  const co = (f: (a: any) => unknown) => () => { const a = docLuotCt(id); if (a) f(a); }, today = demoToday();
  return [...[
    () => scoresOf(id), (a: any) => viewerLuot(p, a, ensureSkillRows(id)), () => dotHoanTat(id, today, []), () => tuanVangCu([id]), () => laMtMoiNhatCuaEm([id]),
    () => pendingMovesFor([]), () => giaoCham(), (a: any) => nguoiGiuO(a.class_id !== null ? [a.class_id] : [], today), () => lichSuLichCua(id), examPlanOf,
    (a: any) => lopHienTaiCua(a.student_id, a.class_id), (a: any) => sExCuaHv(p, [a.student_id], today), () => ketQuaHuyCua([id]), khoiPhucCua, () => docBoMon(id), () => scoreHistoryOf(id),
    (a: any) => a.route && nhanLoTrinhCua(a.cycle_id),
  ].map((f) => co(f)), ...docCaseCuaLuot(p, () => docLuotCt(id), lichSuCaseCua).map((f) => co(f))];
}

export function attemptDetail(p: Principal, attemptId: number) {
  const conn = db();
  const a = cuaLuot(p, attemptId);

  const scores = scoresOf(attemptId);
  /*
   * Màn CHI TIẾT được phép dựng dòng lịch còn thiếu: người dùng đang đứng trước đúng một
   * đợt và sắp thao tác trên nó. Danh sách thì không — mở một bảng báo cáo không được
   * ghi gì vào dữ liệu (mục 18.1).
   */
  const skillRows = ensureSkillRows(attemptId);
  const skips = skippedSkillsOf(skillRows);
  const result = resultOf(a, scores, skips, skillRows);
  const today = demoToday();
  /* R11 (Z2c-c, A3): đợt đã hoàn tất thì ô chỉ sửa được bởi Quản lý — thiếu dòng này GVBM thấy nút "Sửa điểm" rồi bị máy chủ chặn. */
  const cells = skillCells(p, a, scores, skips, today, skillRows, dotHoanTat(attemptId, today, skillRows), tuanVangCu([attemptId]), false, true);   // TD-QUET: lịch đã đọc ở trên
  const khoaLt = khoaLtDong(p, a), khoaDiem = khoaLtDong(p, a, true);
  const viewer = viewerLuot(p, a, skillRows);
  const mode = scoringModeOf(a);
  const completion = completionWeekOf(skillRows);
  /* FIX-DTL: bài lớp thường bộ môn khác (PREFOU `tong_hop`) không có dòng L/R/W/S — bỏ qua thay vì 500, để màn nhận `kind` rồi chuyển trang. */
  const scheduleRows = ASSESSED_SKILLS.flatMap((skill) => {
    const row = skillRows.find((r) => r.skill === skill);
    if (!row) return [];
    const view = viewSkill({
      row, mode,
      attemptOverride: a.deadline_override ?? null,
      attemptCancelled: a.status === 'cancelled',
      scored: oNhapHoc(skill, row.bo_task).every(oXongCua(a, scores).xong),   // cùng luật "xong" với ô (LUAT-NX-MT: có band; thiếu nhận xét chỉ nhắc; P8: bỏ task không học)
      pendingMove: pendingView(a.id, skill),
      lichSu: !!a.lich_su,
      mt0: laMt0(a), lenFt: finalLenFt(a, row.week_start),
    });
    return [{ ...view, label: ASSESSED_SKILL_LABEL[skill] }];
  });
  const history = lichSuLichCua(attemptId);
  /*
   * PR-HSM (K4-30): "dời từ" = tuần cũ của lần dời do vắng MỚI NHẤT từng kỹ năng (`history` đã xếp mới trước). Mã tuần → ngày
   * bằng MỘT câu, chỉ khi có dời.
   */
  const doiMa = new Map<string, string>();
  for (const h of history) if (h.action === 'skill_week_moved_absence' && h.field && h.oldValue && !doiMa.has(h.field)) doiMa.set(h.field, h.oldValue);
  const doiNgay = new Map<string, string>();
  if (doiMa.size) {
    const ma = [...new Set(doiMa.values())];
    for (const r of conn.prepare(`SELECT code, week_start FROM report_periods WHERE code IN (${ma.map(() => '?').join(',')})`).all(...ma) as any[]) {
      doiNgay.set(r.code, r.week_start);
    }
  }
  /* HSL-MAY-CHU: tuần của lượt = tuần thi từng kỹ năng (+ tuần kế hoạch) — S Ex cùng tuần hiện ở trang lượt, chỉ đọc. */
  const caseLuot = caseCuaLuot(p, a);
  const tuanLuot = new Set([a.period_start, ...scheduleRows.map((r) => r.weekStart)].filter(Boolean).map((w) => mondayOf(String(w))));

  return {
    id: a.id,
    /** Loại bài. Màn này CHỈ dựng cho `mock`; loại khác phải chuyển sang màn của lớp thường. */
    kind: a.kind,
    student: { id: a.student_id, name: a.full_name, code: a.student_code },
    cycle: { id: a.cycle_id, seq: a.cycle_seq, route: a.route, routeTen: a.route_ten ?? null, target: a.target_score, khongCamKet: !!a.khong_cam_ket, examPlan: examPlanOf(a) },
    classId: a.class_id, classCode: a.class_code, branchId: a.branch_id, branchName: a.branch_name,
    /** HSL-MAY-CHU: lớp đang học khi em đã rời lớp của lượt (`classCode` = lớp lúc Test); null = còn ở lớp đó. */
    ...lopCuaLuot(p, a),
    /** HSL-MAY-CHU (N10): lượt S Ex của em trong các tuần của lượt — chỉ đọc, ngoài Overall / SOS. */
    sEx: (sExCuaHv(p, [a.student_id], today).get(a.student_id) ?? []).filter((x) => tuanLuot.has(x.tuan)),
    /** LUOT-TEN-GV: người được phân công từng ô (`writing1` / `writing2` riêng — như phân công FT; Speaking Mock = "GV chấm chéo", null = chưa phân công). */
    nguoiLam: nguoiLamCuaLuot(a.class_id, ENTRY_SKILLS, a.kind, (k) => cells.find((c) => c.skill === k)?.weekStart),
    /* OV-13k: người xem ghi được "Nhận xét GV phụ trách" + sửa nhóm ô S chấm chéo (GV phụ trách S, GVCN, QL). */
    phuTrachS: laChamCheo(a.kind, 'speaking') && quyenPhuTrachS(p, a.class_id),
    attemptNo: a.attempt_no,
    targetAtAttempt: a.target_at_attempt,
    studyWeekHint: a.route ? tuanHocCuaMt(lichMtCua({ lich_mt: a.lop_lich_mt, route: a.lop_route }, a.route), a.attempt_no) : null,   // OV-6b1: theo lịch của lớp
    /** PR-MT (T34): MT lịch sử — nhập bù, không hạn, không luồng vắng. */
    lichSu: !!a.lich_su,
    /*
     * TUẦN KẾ HOẠCH HOÀN TẤT của cả đợt — tuần muộn nhất trong các kỹ năng bắt buộc.
     * Đây KHÔNG phải ngày thi và cũng không phải ngày hoàn thành thực tế (mục 10.7).
     */
    period: a.planned_period_id
      ? { id: a.planned_period_id, code: a.period_code, weekStart: a.period_start, weekEnd: a.period_end,
          range: weekInfo(a.period_start).range }
      : null,
    completionWeek: {
      valid: completion.valid,
      blocking: completion.blocking,
      blockingLabels: completion.blocking.map((k: string) => ASSESSED_SKILL_LABEL[k as AssessedSkill] ?? tenMon(null, k)),
    },
    /** Lịch, phạm vi, trạng thái thi và hạn chấm của TỪNG kỹ năng (mục 10.1 · 10.5). */
    skillSchedule: scheduleRows.map((r) => {
      const ma = doiMa.get(r.skill);
      return { ...r, doiTu: ma ? (doiNgay.has(ma) ? tuanLich(doiNgay.get(ma)!, today) : ma) : null };
    }),
    /** T2 (PR-MTa): kết quả đã huỷ do dời vượt, chưa khôi phục (Quản lý: nút Khôi phục — PR-MTb). */
    ketQuaHuy: ketQuaHuyCua([a.id]).get(a.id) ?? null,
    /** PR-HSM (K4 §4h): lượt đã huỷ — lý do, ai, khi (dòng `cancelled` mới nhất của lịch sử). */
    huy: huyCua(a.status, history),
    /** PR-OV4a: bản Huỷ cả lượt còn khôi phục được (hộp Khôi phục) + câu chặn khi số MT đã được xếp lại. */
    khoiPhuc: khoiPhucCua(a),
    /** Đợt này có tách tuần không — nhiều hơn một tuần trong các kỹ năng bắt buộc. */
    splitWeeks: [...new Set(scheduleRows.filter((r) => r.required && r.periodCode).map((r) => r.periodCode))].length > 1,
    scoringMode: mode,
    deadlineOverride: a.deadline_override
      ? {
          date: a.deadline_override,
          reason: a.deadline_override_reason,
          at: a.deadline_override_at,
          by: (conn.prepare('SELECT full_name FROM users WHERE id = ?').get(a.deadline_override_by) as any)?.full_name ?? null,
        }
      : null,
    status: a.status,
    cancelReason: a.cancel_reason,
    note: a.note,
    /* PR-MT0 (T5): MT0 không có kỳ vọng / mức SOS — chỉ chip `W 4.0 SOS` để nhìn (`mt0.sos`), không Case / PA. */
    result,
    /** OV-12d: khối "Case & phương án" (thay Rulebook 17.5 cũ) — null = không có khối (chấm chéo, Admin). */
    caseLuot,
    /** HSL-FT: Case mở · PA thêm của các Case ở khối trên — Lịch sử kỹ năng / Lịch sử lượt (cùng tập Case, không bịa sự kiện). */
    lichSuCase: lichSuCaseCua(caseLuot?.map((c) => c.id) ?? []),
    mt0: laMt0(a) ? { sos: kyNangSosMt0(result.bands, a.target_at_attempt ?? null, a.programme_code, kyNangHuy(skillRows)) } : null,
    cells,
    skips: docBoMon(attemptId),
    history,
    /*
     * HỒ SƠ TEST KHÔNG CÒN KHỐI CASE (PR-I, rule book §17.5): vấn đề, phương án và việc gắn với Case nằm ở hồ sơ
     * học viên và bảng Case — nên payload này không còn `sosCase` · `caseSteps` · `caseHistory` · `tasks`.
     * Điểm sửa được ai, lúc nào thì có ở `scoreHistory`.
     */
    scoreHistory: scoreHistoryOf(attemptId),
    /** N198: nhãn lộ trình ("LT1", "RF 2") cho tiêu đề hồ sơ lượt (chỗ rộng) · `dong` = lộ trình đã kết thúc · `chiXem` = người xem chỉ xem vì vậy. */
    loTrinh: a.route ? { nhan: nhanLoTrinhCua(a.cycle_id), dong: luotLtDong(a), choDiem: choDiemLtDong(a), chiXem: khoaDiem } : null,
    viewer: khoaLt ? viewerChiXem(viewer, !khoaDiem) : viewer,
  };
}

/** N198: người xem không sửa được lượt của lộ trình đã kết thúc — tắt mọi cờ thao tác (máy chủ vẫn chặn lúc ghi). `suaDiem` (N363): GV / GVCN của lớp giữ cờ điểm. */
function viewerChiXem<T extends Record<string, unknown>>(v: T, suaDiem: boolean): T {
  /* `canEditSos`: Báo SOS là việc theo Case, không sửa MT — giữ. */
  return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, k === 'canEditSos' || (suaDiem && (k === 'editableSkills' || k === 'diem')) ? x : typeof x === 'boolean' ? false : Array.isArray(x) ? [] : x])) as T;
}

function viewerLuot(p: Principal, a: any, skillRows: SkillRow[]) {
  const ctx = { classId: a.class_id, studentId: a.student_id };   // như lúc bấm (`xoaLuot`, `khoiPhucKetQua`): HV đã sang chi nhánh khác thì tắt
  return {
      canPlanWeek: choSuaLichTest(p, ctx),
      /** PR-XLMT (T38): GVCN của lớp — Báo vắng / Xếp lại bài vắng theo bảng thao tác `thaoTacKyNang`. */
      laGvcn: !!a.class_id && isCoreTeacherOf(p, a.class_id),
      canCancel: choHuyKhoiPhucLichTest(p, ctx),
      ...coKhoiPhuc(p, a, skillRows),
      /* OV-15i2: bỏ `huyLuot` (hệ quả huỷ) — web không còn hộp huỷ đọc nó (OV-15c: Mock / MT0 Xoá = về Chưa xếp); `heQuaHuyLuot` vẫn dùng khi huỷ. */
      /** Xử lý vắng (dời lần đầu / xin duyệt) — GVCN của lớp và Quản lý; giáo viên bộ môn thì không. */
      canHandleAbsence: canRequestAbsence(p, a),
      canSkipSkill: duocBoKyNang(p, ctx),
      canOverrideDeadline: can(p, PERMISSIONS.DEADLINE_OVERRIDE, { classId: a.class_id }),
      /** RA-2511 (N57): false = chỉ xếp lịch nhờ vai BPXL — web không vẽ Vắng / Huỷ điểm / Khôi phục điểm (`QuyenTT.diem`). */
      diem: !laBpxlXepLich(p, { classId: a.class_id }),
      /* Không có kỹ năng cụ thể ở mức cả đợt — dùng SOS_REPORT (rộng), đúng nghĩa "báo được". */
      canEditSos: can(p, PERMISSIONS.SOS_REPORT, { classId: a.class_id, studentId: a.student_id }),
      editableSkills: a.class_id ? editableSkills(p, a.class_id, ENTRY_SKILLS, luotQuyen(a)) : [],
  };
}

/** Lịch sử lịch của một lượt (mới trước) — hồ sơ lượt FT và lớp thường (HSL-MAY-CHU) cùng một câu. */
export function lichSuLichCua(attemptId: number): {
  id: number; action: string; field: string | null; oldValue: string | null; newValue: string | null;
  reason: string | null; actorName: string | null; createdAt: string;
}[] {
  return (db().prepare(
    `SELECT h.*, u.full_name AS actor_name FROM attempt_schedule_history h
       LEFT JOIN users u ON u.id = h.actor_user_id WHERE h.attempt_id = ? ORDER BY h.id DESC`,
  ).all(attemptId) as any[]).map((h) => ({
    id: h.id, action: h.action, field: h.field, oldValue: h.old_value, newValue: h.new_value,
    reason: chuHeThong(h.reason), actorName: h.actor_name, createdAt: h.created_at,
  }));
}

/** PR-HSM (K4 §4h): lượt đã huỷ — lý do, ai, khi (dòng `cancelled` mới nhất của lịch sử, `history` mới trước); null khi lượt chưa huỷ. */
export function huyCua(status: string, history: ReturnType<typeof lichSuLichCua>) {
  const h = status === 'cancelled' ? history.find((x) => x.action === 'cancelled') : null;
  return h ? { lyDo: h.reason ?? null, ai: h.actorName ?? null, khi: h.createdAt } : null;
}

/** HSL-FT: dòng Lịch sử của Case — `case` = Case mở (tên), `pa` = thêm PA (mô tả · người ghi). `topic` = kỹ năng của Case. */
export function lichSuCaseCua(caseIds: readonly number[]): { id: string; loai: 'case' | 'pa'; topic: string | null; ten: string; actorName: string | null; createdAt: string }[] {
  if (!caseIds.length) return [];
  const ph = caseIds.map(() => '?').join(',');
  const conn = db();
  const mo = conn.prepare(`SELECT sc.id, sc.topic, sc.title, sc.created_at, u.full_name AS ai FROM sos_cases sc LEFT JOIN users u ON u.id = sc.reported_by WHERE sc.id IN (${ph})`).all(...caseIds) as any[];
  const pa = conn.prepare(`SELECT iv.id, sc.topic, COALESCE(iv.description, iv.kind) AS ten, iv.created_at, u.full_name AS ai FROM case_interventions iv
    JOIN sos_cases sc ON sc.id = iv.case_id LEFT JOIN users u ON u.id = iv.recorded_by WHERE iv.case_id IN (${ph}) AND iv.status != 'cancelled'`).all(...caseIds) as any[];
  return [
    ...mo.map((r) => ({ id: `c${r.id}`, loai: 'case' as const, topic: r.topic ?? null, ten: String(r.title ?? ''), actorName: r.ai ?? null, createdAt: String(r.created_at) })),
    ...pa.map((r) => ({ id: `p${r.id}`, loai: 'pa' as const, topic: r.topic ?? null, ten: String(r.ten), actorName: r.ai ?? null, createdAt: String(r.created_at) })),
  ];
}

/** HSL-MAY-CHU: lớp đang học mới nhất của em khi em không còn ở `classId` (đã chuyển lớp) — null khi còn ở đó hoặc không còn lớp nào. */
export function lopHienTaiCua(studentId: number, classId: number | null): { id: number; code: string } | null {
  const ds = db().prepare(`SELECT c.id, c.code FROM enrollments e JOIN classes c ON c.id = e.class_id
     WHERE e.student_id = ? AND e.status = 'active' ORDER BY e.id DESC`).all(studentId) as { id: number; code: string }[];
  return ds.some((c) => c.id === classId) ? null : ds[0] ?? null;
}

/** `xemLop`: lớp lúc Test / lớp hiện tại mà người xem mở được (cùng quyền `classOverview`) — web chỉ vẽ link cho các lớp này. */
export function lopCuaLuot(p: Principal, a: { student_id: number; class_id: number | null }) {
  const lopHienTai = lopHienTaiCua(a.student_id, a.class_id);
  return { lopHienTai, xemLop: [a.class_id, lopHienTai?.id].filter((id): id is number => !!id && can(p, PERMISSIONS.ATTEMPT_VIEW, { classId: id })) };
}

// ---------------------------------------------------------------- tạo lượt

/**
 * Tạo một lượt MT. Quản lý chốt TUẦN — và tuần là thứ duy nhất phải khai.
 */
/** Đợt 28a: các câu đọc của `createAttempt` khi đã biết lộ trình và số MT, để gửi cùng `BEGIN` (`docKhiMo`, db.ts). */
export const docChoTaoLuot = (p: Principal, i: { studentId: number; cycleId: number; attemptNo: number; periodId: number }): (() => unknown)[] => [
  () => db().prepare('SELECT * FROM students WHERE id = ?').get(i.studentId), () => cycleById(i.cycleId), () => luotSoCuaLoTrinh(i.cycleId), () => demoToday(),
  () => choSuaLichTest(p, { classId: (db().prepare(`SELECT class_id FROM enrollments WHERE student_id = ? AND status = 'active' ORDER BY id DESC LIMIT 1`).get(i.studentId) as any)?.class_id ?? null, studentId: i.studentId }),
  () => db().prepare('SELECT * FROM report_periods WHERE id = ?').get(i.periodId),
  () => db().prepare('SELECT * FROM assessment_attempts WHERE cycle_id = ? AND attempt_no = ?').get(i.cycleId, i.attemptNo),
];

export function createAttempt(p: Principal, input: {
  studentId: number; cycleId?: number; attemptNo?: number;
  periodId: number; note?: string | null;
  /** Đợt 44: MT thêm (MT4.1) — số luôn do máy chọn. */ them?: boolean;
}) {
  const conn = db();
  const student = conn.prepare('SELECT * FROM students WHERE id = ?').get(input.studentId) as any;
  if (!student) throw notFound('Không tìm thấy học viên');
  /* PR-Dọn (Q26, quét #1): lớp của lượt LUÔN là lớp em đang học (ghi danh `active`) — không nhận lớp do nơi gọi gửi. */
  const enr = conn
    .prepare(`SELECT class_id FROM enrollments WHERE student_id = ? AND status = 'active' ORDER BY id DESC LIMIT 1`)
    .get(student.id) as any;
  const classId = enr?.class_id ?? null;
  requireSuaLichTest(p, { classId, studentId: student.id },
    'Chỉ {vai} mới lập được kế hoạch tuần MT.');

  const cycle = input.cycleId ? cycleById(input.cycleId) : currentCycle(student.id);
  if (!cycle) throw badRequest('Học viên chưa có lộ trình nào. Mở lộ trình trước khi lên lịch MT.');
  /* Q26 (lỗi mức Cao): lộ trình phải của ĐÚNG em — không thì hồi sinh / ghi đè lượt của em khác (chi nhánh khác) qua `hoiSinhLuot`. */
  if (cycle.student_id !== student.id) throw badRequest('Lộ trình không thuộc học viên này.');
  chanLtDong(p, cycle, classId);   // N198: em không còn lộ trình đang chạy → `currentCycle` trả lộ trình đã kết thúc
  const period = conn.prepare('SELECT * FROM report_periods WHERE id = ?').get(input.periodId) as any;
  if (!period) throw notFound('Không tìm thấy tuần kế hoạch');
  /* N340: số 0 = MT0 xếp tay (Kế hoạch Test) — mọi lộ trình FT, và lớp thường có đường Lên FT (FOU, BE, ELE). */
  const them = input.them === true, mt0 = !them && input.attemptNo === 0;
  if (mt0 && !cycle.route && !coMt0(cycle.programme_code, 'fast_track')) throw badRequest('Lớp này không có MT0.');
  const kind = them ? 'mtp' : mt0 ? 'mt0' : 'mock';
  chanCuoiTuan(p, { kind, class_id: classId, student_id: student.id }, [period.week_start]);

  /*
   * ĐÁNH SỐ LIỀN MẠCH — MỘT CHỐT cho mọi đường tạo lượt (POST /attempts, bulk-plan, Kế hoạch Test xếp mới / hàng loạt; K4-08, T36).
   * MT(n) chỉ tạo khi đã có MT(n−1); số huỷ KHÔNG điểm dùng lại được (Q-B) bằng cách HỒI SINH chính dòng đó (giữ UNIQUE — Q3).
   */
  const ds = them ? [] : luotSoCuaLoTrinh(cycle.id);
  const attemptNo = them ? soMtThemCua(cycle) : input.attemptNo ?? soMtKeTiep(ds);
  const loiSo = them ? null : mt0 ? kiemMt0Moi(ds) : kiemSoMtMoi(ds, attemptNo);
  if (loiSo) throw badRequest(loiSo);

  return tx(() => {
    const cu = conn.prepare('SELECT * FROM assessment_attempts WHERE cycle_id = ? AND attempt_no = ?')
      .get(cycle.id, attemptNo) as any;
    if (cu && cu.status !== 'cancelled' && !them) throw loi(400, 'Lộ trình này đã có MT{attemptNo}. Đổi tuần thay vì tạo mới.', { attemptNo });
    /* N239: MT tạo / hồi sinh ở tuần vừa chọn phải đúng thứ tự MT (Quản trị vượt qua hộp xác nhận) — `giuThuTuMt`, cùng chốt với mọi đường đổi tuần. */
    const thuTu = (id: number) => { if (mt0) dauVaoTuMt0(id); else if (!them) giuThuTuMt({ id, attempt_no: attemptNo, cycle_id: cycle.id }, period.week_start, null, p.userId); };
    if (cu) { const r = hoiSinhLuot(p, cu, { classId, period, targetScore: cycle.target_score, note: input.note ?? null, studentCode: student.student_code }); thuTu(cu.id); return r; }
    const info = conn
      .prepare(
        `INSERT INTO assessment_attempts (cycle_id, student_id, attempt_no, kind, class_id, planned_period_id,
                                          status, target_at_attempt, note, created_by, created_at, lich_su)
         VALUES (?,?,?,?,?,?, 'planned', ?,?,?,?,?)`,
      )
      /* T1 (PR-MTa): xếp vào tuần cách tuần này ≥ 2 tuần = MT cũ ngay lúc tạo; tuần trước vẫn là MT thường (có hạn chấm). */
      .run(cycle.id, student.id, attemptNo, kind, classId, period.id, cycle.target_score, input.note ?? null, p.userId, nowIso(),
        !mt0 && laMtCu(period.week_end, demoToday()) ? 1 : 0);
    const id = Number(info.lastInsertRowid);
    docTruocGhi([() => ensureSkillRows(id), () => docMtTuanXong(cycle.id, id), () => boMonCuaLuot(conn, id), () => skipsOf(id)]);
    /*
     * Bốn dòng lịch kỹ năng được dựng NGAY khi tạo đợt, tất cả cùng tuần vừa chọn và mang
     * dấu 'auto'. Xếp cả đợt vào một tuần là trường hợp phổ biến nhất; tách R/L/W với
     * Speaking là thao tác tiếp theo trên chính bốn dòng này, không phải một đợt khác.
     */
    ensureSkillRows(id);
    thuTu(id);
    logSchedule(id, { action: 'created', field: 'planned_period', newValue: period.code, actor: p.userId });
    ghiHanhTrinh({
      studentId: student.id, eventType: 'mock_scheduled', eventDate: period.week_start,
      title: `Lên kế hoạch MT${attemptNo} · ${period.code}`,
      refTable: 'assessment_attempts', refId: id, createdBy: p.userId,
    });
    ghiNhatKy({ actorUserId: p.userId, action: 'attempt.create', entityType: 'assessment_attempt', entityId: id,
      entityLabel: `${student.student_code} MT${attemptNo}`, after: { period: period.code } });
    return conn.prepare('SELECT * FROM assessment_attempts WHERE id = ?').get(id);
  });
}

/**
 * Q-B: tạo lại số MT đã "Huỷ cả lượt" (không điểm) = HỒI SINH chính dòng đó — cùng id, lịch kỹ năng dựng lại ở tuần mới, dấu "-" cũ
 * (không phải điểm) bỏ đi, đề nghị dời cũ rút. `created_at` = LÚC XẾP LẠI và cờ MT cũ tính theo HÔM NAY — cửa sổ Case 4 tuần (M4) đo
 * từ đây, không từ lần tạo đầu. Gọi trong tx của `createAttempt` / `ghiSuaLichMt` (N348).
 */
export function hoiSinhLuot(p: Principal, cu: any, o: { classId: number | null; period: any; targetScore: number | null; note: string | null; studentCode: string }) {
  const conn = db();
  conn.prepare(
    `UPDATE assessment_attempts SET status = 'planned', cancel_reason = NULL, cancelled_at = NULL, class_id = ?, planned_period_id = ?, tuan_goc_id = ?,
            plan_source = 'manual', target_at_attempt = ?, note = ?, lich_su = ?, created_at = ?, updated_at = ? WHERE id = ?`,
  ).run(o.classId, o.period.id, o.period.id, o.targetScore, o.note, laMtFt(cu) && laMtCu(o.period.week_end, demoToday()) ? 1 : 0, nowIso(), nowIso(), cu.id);
  rutDeNghiDoi(cu.id);   // phòng dữ liệu cũ: đề nghị của lượt đã huỷ không được sống lại cùng lượt
  conn.prepare('DELETE FROM assessment_scores WHERE attempt_id = ? AND band IS NULL AND raw_score IS NULL').run(cu.id);
  /* PR-OV4a: bản cất (`ket_qua_huy`, cả huỷ lượt lẫn dời vượt) GIỮ khi xếp lại — huỷ lượt mới này rồi Khôi phục lượt cũ vẫn đưa điểm về. */
  conn.prepare('DELETE FROM attempt_skills WHERE attempt_id = ?').run(cu.id);
  if (laMtThem(cu)) conn.prepare('DELETE FROM attempt_skill_skips WHERE attempt_id = ?').run(cu.id);   // MT thêm đã bỏ (`xoaLuot`) xếp lại: đủ kỹ năng
  ensureSkillRows(cu.id);
  if (cu.kind === 'mock' && cu.planned_period_id !== o.period.id) mtDoiTuan(cu.id, o.period.week_start);   // Đợt 54: MT huỷ xếp lại tuần khác → PA "đến MT" theo
  logSchedule(cu.id, { action: 'recreated', field: 'planned_period', newValue: o.period.code, reason: `Tạo lại MT${cu.attempt_no} (số dùng lại)`, actor: p.userId });
  addJourney({
    studentId: cu.student_id, eventType: 'mock_scheduled', eventDate: o.period.week_start,
    title: `Tạo lại MT${cu.attempt_no} · ${o.period.code}`, refTable: 'assessment_attempts', refId: cu.id, createdBy: p.userId,
  });
  writeAudit({ actorUserId: p.userId, action: 'attempt.recreate', entityType: 'assessment_attempt', entityId: cu.id,
    entityLabel: `${o.studentCode} MT${cu.attempt_no}`, before: { status: 'cancelled' }, after: { period: o.period.code } });
  return conn.prepare('SELECT * FROM assessment_attempts WHERE id = ?').get(cu.id);
}

// ---------------------------------------------------------------- lịch: tuần và ngày tách nhau

/**
 * OV-1d (chủ SP 13/10): em ĐÃ KẾT THÚC HỌC hoặc LƯU TRỮ — lưới chấm FT làm mờ hàng (chữ ở cột Kết quả), ô không phải việc / quá hạn.
 * RKC (chủ SP 07/11, mở Q-B1 "hồ sơ Lưu trữ khoá"): em Lưu trữ / Kết thúc học / Tạm dừng VẪN nhập bù / sửa điểm, "-", nhận xét như em đang học —
 * nhật ký điểm như thường; không bắt Quay lại học trước. Hàng chỉ mờ + nhãn; số đếm vẫn theo `HV_DANG_HOC_SQL`. `null` = hàng bình thường.
 */
export function ngungHocCua(status: string | null | undefined, archivedAt: string | null | undefined): { nhan: string } | null {
  if (status === 'inactive') return { nhan: 'Tạm dừng' };
  if (archivedAt) return { nhan: 'Lưu trữ' };
  if (status === 'active') return null;
  return { nhan: 'Đã kết thúc học' };
}

export function loadAttempt(attemptId: number) {
  const a = db().prepare('SELECT * FROM assessment_attempts WHERE id = ?').get(attemptId) as any;
  if (!a) throw notFound('Không tìm thấy lượt Mock Test');
  return a;
}

/**
 * ĐỔI TUẦN CHO CẢ ĐỢT — một lối tắt, không phải một lịch thứ hai.
 *
 * Từ vòng 7 lịch thật nằm ở từng kỹ năng. Thao tác này áp MỘT tuần cho mọi kỹ năng còn
 * dời được, rồi để hệ thống tính lại tuần kế hoạch hoàn tất. Phần đã có điểm dời theo, điểm giữ (PR-MTGON luật 1).
 *
 * Nhờ đi qua đúng một hàm nghiệp vụ cho từng kỹ năng, mọi ràng buộc thứ tự đợt, cảnh báo
 * hai đợt quá gần và nhật ký đều giữ nguyên — đường hàng loạt không lỏng hơn đường lẻ.
 */
export function setPlanningWeek(p: Principal, attemptId: number, periodId: number, reason?: string,
  opts: { force?: boolean } = {}) {
  const a = loadAttempt(attemptId);
  requireSuaLichTest(p, { classId: a.class_id, studentId: a.student_id },
    'Chỉ {vai} mới chốt được tuần kế hoạch.');
  if (a.status === 'cancelled') throw badRequest('Lượt này đã huỷ. Mở lại trước khi đổi tuần.');
  const period = db().prepare('SELECT * FROM report_periods WHERE id = ?').get(periodId) as any;
  if (!period) throw notFound('Không tìm thấy tuần');

  const rows = ensureSkillRows(attemptId);
  /* PR-MTGON (luật 1): Quản lý dời cả đợt = mọi kỹ năng bắt buộc chưa huỷ, kể cả đã có điểm / đã thi — điểm giữ, chỉ dời (như hộp một đợt). */
  const movable = rows.filter((r) => r.required && r.sit_status !== 'cancelled' && r.planned_period_id !== periodId);
  if (!movable.length) {
    throw badRequest('Không kỹ năng nào còn đổi được tuần: các kỹ năng bắt buộc đã huỷ hoặc vốn đã ở tuần này.');
  }
  /* Kiểm vượt trên CẢ lần dời (không từng kỹ năng) — 400 trước khi ghi bất cứ gì. */
  const vuot = kiemVuot(attemptId, tuanCuoiSauKhiDoi(rows, new Map(movable.map((r) => [r.skill, period.week_start])))!).chan;
  if (vuot) canXacNhan('{x} Vẫn xếp vào tuần này?', { x: vuot }, 'Vẫn xếp');   // RKC: luật MT0 hỏi thay vì chặn

  return tx(() => {
    const warnings: string[] = [];
    const kept: string[] = [];
    for (const r of movable) {
      const res = setSkillWeek(p, attemptId, r.skill, periodId, { reason, force: opts.force });
      warnings.push(...res.warnings);
      kept.push(r.skill);
    }
    addJourney({
      studentId: a.student_id, eventType: 'mock_rescheduled', eventDate: period.week_start,
      title: `MT${a.attempt_no}: đổi tuần ${kept.length} kỹ năng sang ${period.code}`, detail: reason ?? null,
      refTable: 'assessment_attempts', refId: attemptId, createdBy: p.userId,
    });
    const frozen = rows.filter((r) => r.required && !kept.includes(r.skill) && r.planned_period_id !== periodId);
    return {
      ok: true,
      moved: kept,
      /** Kỹ năng KHÔNG dời — đã huỷ phần thi. Giao diện phải nói ra, không im lặng. */
      keptInPlace: frozen.map((r) => r.skill),
      warnings: [...new Set(warnings)],
    };
  });
}

/**
 * ĐỔI PHẠM VI YÊU CẦU của một kỹ năng trong đợt.
 *
 * Luật nằm ở nơi sở hữu lịch kỹ năng — kể cả hai điều cấm quan trọng: lớp thường không có
 * thao tác miễn môn, và không bỏ một môn khỏi phạm vi SAU khi đã xác nhận em vắng môn đó.
 * Ở đây chỉ còn việc tính lại kết luận của đợt sau khi phạm vi đổi.
 */
export function setSkillSkip(p: Principal, attemptId: number, skill: string, skipped: boolean, reason?: string | null,
  /** `xoaDiem` (PR-MTGON luật 3): Quản lý / Admin đã xác nhận "Xoá điểm và huỷ kỹ năng?" — điểm xoá qua đường Huỷ điểm, cùng tx. */
  opts: { khiTao?: boolean; khongMockLai?: boolean; xoaDiem?: boolean } = {}) {
  return tx(() => {
    const a = loadAttempt(attemptId);
    const ctx = { classId: a.class_id, studentId: a.student_id };
    /* Người dùng tự xoá (không phải máy bỏ kỹ năng vắng 2 lần) một kỹ năng của lượt chưa chốt → sau khi xoá phải xét có chốt lượt không. */
    let daXoaDiem = false;   // Đợt 40a-2: web biết để Hoàn tác trả cả điểm (`huy-diem` huy: false)
    const chuaChot = skipped && !opts.khongMockLai && !opts.khiTao && laLuotMt(a.kind) && !resultOf(a).chot;
    if (skipped && (opts.xoaDiem || (daXacNhan(CAU_XOA_DIEM) && duocBoKyNang(p, ctx)))) {
      if (!duocBoKyNang(p, ctx)) require_(p, PERMISSIONS.ATTEMPT_SKIP_SKILL, ctx, 'Chỉ Head, Admin mới đổi được phạm vi kỹ năng của một đợt.');
      daXoaDiem = xoaDiemCua(p, attemptId, entrySkillsOf(skill as AssessedSkill), reason?.trim() || 'Bỏ khỏi đợt');
    }
    const r = setSkillScope(p, attemptId, skill, !skipped, reason ?? null, opts);
    const sau = refreshOutcome(p, attemptId);
    /* Đợt 35d: xoá kỹ năng trống cuối cùng = máy chốt lượt, có thể mở SOS → hỏi (chưa đồng ý thì cả giao dịch lùi, không gì được ghi). */
    if (chuaChot && sau?.chot && sau.scoredRequired > 0) canXacNhan('Lượt đủ điểm, hệ thống sẽ chốt kết quả. Vẫn xoá?', undefined, 'Xoá');
    return daXoaDiem ? { ...r, daXoaDiem } : r;
  });
}

/**
 * Xoá mọi ô CÓ ĐIỂM trong `o` (W1 + W2 …) qua `saveScore` — nhật ký RB-5 giữ giá trị cũ, xét SOS MỘT lần sau ô cuối: xét từng ô thì xoá xong W1 là Writing hết
 * band, Case W2 đóng như "đã đạt" và nhập lại điểm không mở lại được. Gọi trong tx của nơi gọi.
 */
function xoaDiemCua(p: Principal, attemptId: number, o: readonly string[], lyDo: string): boolean {
  const ds = scoresOf(attemptId).filter((s) => o.includes(s.skill) && ((s.band ?? null) !== null || (s.raw_score ?? null) !== null)).map((s) => s.skill);
  if (!ds.length) return false;
  const chiGhi = luotChiGhiDiem(attemptId, ds);   // N363: hỏi TRƯỚC khi xoá
  for (const k of ds) saveScore(p, attemptId, k, { rawScore: null, criteria: [null, null, null, null], lyDo }, undefined, { xetSau: true });
  refreshOutcome(p, attemptId, false, chiGhi);
  return true;
}

/**
 * PR-VN4 (chủ SP 10/10 chọn (a)): Huỷ cả lượt xoá mọi ô có điểm THEO LÔ — cùng cột và nhật ký từng ô như `saveScore` xoá ô
 * (`score.edit` / `override` / `lich_su`, lý do), nhưng một câu UPDATE và `refreshOutcome` MỘT lần: không tín hiệu / Case / chuông
 * trung gian theo từng ô. Quyền đã kiểm một lần ở `huyLuot` (ATTEMPT_CANCEL). Gọi trong tx, TRƯỚC khi lượt thành `cancelled`.
 */
function xoaDiemLuot(p: Principal, a: ReturnType<typeof loadAttempt>, lyDo: string) {
  const o = db().prepare('SELECT * FROM assessment_scores WHERE attempt_id = ? AND (band IS NOT NULL OR raw_score IS NOT NULL) ORDER BY id')
    .all(a.id) as ScoreRow[];   // dòng gốc như `saveScore` ghi vào nhật ký (không cột nối của `scoresOf`)
  if (!o.length) return;
  /* PR-VN5: bài lớp thường nhận môn của chương trình (`writing`, `tong_hop`…) — cùng nguồn `saveRegularScore`; MT0 ở lớp thường vẫn chấm band. */
  const ct = scoringModeOf(a) === 'ratio' ? chuongTrinhCuaLuot(a) : null;   // LECH-KHONG-LOP: lượt không lớp theo lộ trình
  const thuong = !!ct;
  /* P13: môn theo LƯỢT (`boMonCuaLuot`) — lượt đã chấm L+S / R+W cũ huỷ được như mọi lượt. */
  const boMon: readonly string[] = thuong ? boMonCuaLuot(db(), a.id) : ENTRY_SKILLS;
  if (o.some((s) => !boMon.includes(s.skill))) throw badRequest('Kỹ năng không hợp lệ.');
  /* LUAT-34 (L3): "Đủ điểm" không còn khoá — quyền huỷ lượt đã kiểm ở `huyLuot`; nhật ký vẫn ghi `sauHoanTat`. */
  const hoanTat = dotHoanTat(a.id, demoToday());
  if (thuong) return xoaDiemBaiThuong(p, a, o, lyDo, hoanTat.hoanTat, ct!.code);
  db().prepare(
    `UPDATE assessment_scores SET raw_score = NULL, c1 = NULL, c2 = NULL, c3 = NULL, c4 = NULL, band = NULL, entered_by = NULL, entered_at = NULL,
            comment = NULL, examiner_user_id = NULL, examiner_name = NULL, nhap_dau_ngay = NULL, nhom_nguyen_nhan = NULL,
            nhan_xet_phu_trach = NULL, nhan_xet_phu_trach_by = NULL, nhan_xet_phu_trach_at = NULL, cho_phu_trach_xem = 0
      WHERE attempt_id = ? AND (band IS NOT NULL OR raw_score IS NOT NULL)`).run(a.id);
  for (const s of o) {
    const path = a.class_id ? scoreEditPath(p, a.class_id, s.skill, { lich_su: a.lich_su ?? 0, kind: a.kind, id: a.id }) : null;
    writeAudit({
      actorUserId: p.userId, action: path === 'override' ? 'score.override' : path === 'lich_su' ? 'score.lich_su' : 'score.edit',
      entityType: 'assessment_attempt', entityId: a.id, entityLabel: s.skill, before: s,
      after: {
        ...s, raw_score: null, c1: null, c2: null, c3: null, c4: null, band: null, entered_by: null, entered_at: null,
        comment: null, examiner_user_id: null, examiner_name: null, nhap_dau_ngay: null,
        lyDo, ...(hoanTat.hoanTat ? { sauHoanTat: true } : {}),
      },
    });
  }
  refreshOutcome(p, a.id);
}

/** PR-VN5: phần lô của `xoaDiemLuot` cho bài lớp thường — cột, đường ghi và nhật ký như `saveRegularScore` xoá một ô. */
function xoaDiemBaiThuong(p: Principal, a: ReturnType<typeof loadAttempt>, o: ScoreRow[], lyDo: string, hoanTat: boolean, maCt: string) {
  const luc = nowIso();
  db().prepare(`UPDATE assessment_scores SET raw_score = NULL, entered_by = ?, entered_at = ?, nhap_dau_ngay = NULL
      WHERE attempt_id = ? AND (band IS NOT NULL OR raw_score IS NOT NULL)`).run(p.userId, luc, a.id);
  for (const s of o) {
    const path = scoreEditPath(p, a.class_id!, s.skill, { lich_su: 0, kind: a.kind, id: a.id });
    writeAudit({
      actorUserId: p.userId, action: path === 'override' ? 'regular.score.override' : 'regular.score',
      entityType: 'assessment_score', entityId: s.id, entityLabel: `${maCt} · ${s.skill}`, before: s,
      after: { ...s, raw_score: null, entered_by: p.userId, entered_at: luc, nhap_dau_ngay: null, lyDo, ...(hoanTat ? { sauHoanTat: true } : {}) },
    });
  }
  refreshRegularOutcome(p, a.id);
}

/**
 * XOÁ MT (chủ SP 06/11 — MỘT thao tác "Xoá" ở Kế hoạch Test và hồ sơ MT, thay "Xoá lịch" về Chưa xếp + "Bỏ khỏi đợt" cả 4 kỹ năng): mọi kỹ năng
 * bắt buộc ra khỏi đợt (`required = 0`, tuần GIỮ để Khôi phục), MỘT tx. Quyền như "Xoá lịch" cũ (`requireSuaLichTest`: QL / Admin / Quản trị,
 * GVCN khi công tắc #1064 bật); khoá cuối tuần N15 qua `setSkillScope`. RKC (chủ SP 07/11): đã có điểm → HỎI rồi huỷ điểm (cất — "Khôi phục điểm"
 * ở ô) và xoá; đã làm bài mà chưa có điểm → xoá thẳng (không mất gì).
 * Ô hiện "Đã xoá" + Khôi phục (`duaLaiCaLuot`); Hoàn tác = Khôi phục đúng các kỹ năng vừa xoá.
 */
const LY_DO_XOA_MT = 'Xoá MT';   // `scope_reason` của lần Xoá MT — Khôi phục chỉ đưa lại đúng các môn mang dấu này
export function xoaLuot(p: Principal, attemptId: number) {
  const a = loadAttempt(attemptId);
  requireSuaLichTest(p, { classId: a.class_id, studentId: a.student_id }, 'Chỉ {vai} mới xoá được MT.');
  if (!laLuotMt(a.kind)) throw badRequest('Chỉ xoá được MT của lớp FT.');
  const nhan = `MT${a.attempt_no}`;
  if (a.status === 'cancelled') throw loi(400, '{nhan} đã huỷ.', { nhan });
  const ds = ensureSkillRows(attemptId).filter((r) => r.required);
  if (!ds.length) throw loi(400, '{nhan} đã xoá.', { nhan });
  /* Chỉ ô của kỹ năng đang trong đợt (ô kỹ năng đã bỏ / task không học không đổi khi Xoá). */
  const coDiem = scoresOf(attemptId).filter((s) => (s.band !== null || s.raw_score !== null)
    && ds.some((r) => r.skill === assessedSkillOf(s.skill) && r.bo_task !== s.skill));
  /* BPXL-1 (N57, PTA rà #1923): xoá MT đã có điểm = huỷ điểm — người không sửa được điểm (BPXL) chặn TRƯỚC câu hỏi, không 403 giữa chừng. */
  if (coDiem.some((s) => !scoreEditPath(p, a.class_id, s.skill, { lich_su: a.lich_su ?? 0, kind: a.kind, id: a.id }))) throw loi(403, '{nhan} đã có điểm — nhờ Head xoá.', { nhan });
  chanBpxlCoDiem(p, a, null, `${nhan} đã có điểm — nhờ Head xoá.`);   // N63 ② (rà PTA #1950): cùng luật với Khôi phục — kể cả điểm đang cất
  if (coDiem.length) canXacNhan('{nhan} đã có điểm — huỷ điểm rồi xoá {nhan}? (Khôi phục lại được)', { nhan }, 'Huỷ điểm và xoá');
  return tx(() => {
    for (const s of coDiem) saveScore(p, attemptId, s.skill, { rawScore: null, criteria: [null, null, null, null], lyDo: LY_DO_XOA_MT });
    for (const r of ds) setSkillScope(p, attemptId, r.skill, false, LY_DO_XOA_MT, { daKiemQuyen: true });
    refreshOutcome(p, attemptId);
    return { ok: true as const, kyNang: ds.map((r) => r.skill as string) };
  });
}

/**
 * KHÔI PHỤC MT (PR-MTGON "Đưa lại cả 4 kỹ năng"; chủ SP 06/11 — nút Khôi phục ở ô "Đã xoá" và hồ sơ MT): kỹ năng đã xoá / huỷ về đợt, MỘT tx.
 * `kyNang` (Hoàn tác của Xoá): chỉ các kỹ năng đó. Quyền như Xoá (`requireSuaLichTest`) — ai xoá được thì khôi phục được.
 */
export function duaLaiCaLuot(p: Principal, attemptId: number, kyNang?: readonly string[] | null) {
  const a = loadAttempt(attemptId);
  requireSuaLichTest(p, { classId: a.class_id, studentId: a.student_id }, 'Chỉ {vai} mới khôi phục được MT.');
  if (a.status === 'cancelled') throw loi(400, 'MT{attempt_no} đã huỷ — mở lại lượt trước.', { attempt_no: a.attempt_no });
  /* Môn em không học (môn đăng ký P8) không phải "đã xoá" — chỉ đổi ở Sửa thông tin, không đưa lại ở đây.
     RA-LOI-0711c: MT đã "Xoá MT" → Khôi phục (Hoàn tác lẫn nút ô / hồ sơ) chỉ đưa lại đúng các môn lần xoá đó, về trạng thái trước xoá
     (môn xoá riêng từ trước giữ xoá; môn đã huỷ vắng 2 lần giữ huỷ — N38 L2). */
  const rows = ensureSkillRows(attemptId);
  const { coXoaMt, ds: seDua } = kyNangDuaLai(rows);
  const ds = seDua.filter((r) => !kyNang || kyNang.includes(r.skill));
  if (!ds.length) throw badRequest('Không có kỹ năng nào đã huỷ.');
  /* N63 ② (rà PTA #1950 P2-a): chỉ xét điểm của các kỹ năng đưa lại — khôi phục S vắng không bị chặn vì L / R có điểm. */
  chanBpxlCoDiem(p, a, ds.flatMap((r) => entrySkillsOf(r.skill as AssessedSkill)), `MT${a.attempt_no} đã có điểm — nhờ Head khôi phục.`);
  return tx(() => {
    for (const r of ds) setSkillScope(p, attemptId, r.skill, true, null, { daKiemQuyen: true, giuHuy: coXoaMt });
    refreshOutcome(p, attemptId);
    return { ok: true as const, kyNang: ds.map((r) => r.skill as string) };
  });
}

/** Các kỹ năng "đưa lại" của một lượt — `duaLaiCaLuot` và cờ nút `coKhoiPhuc` cùng một luật. */
function kyNangDuaLai(rows: SkillRow[]) {
  const laXoaMt = (r: SkillRow) => !r.required && r.scope_reason === LY_DO_XOA_MT;
  const coXoaMt = rows.some(laXoaMt);
  const ds = rows.filter((r) => (coXoaMt ? laXoaMt(r) : (!r.required || r.sit_status === 'cancelled') && r.scope_reason !== LY_DO_KHONG_HOC));
  return { coXoaMt, ds };
}

/**
 * Cờ nút khôi phục của hồ sơ lượt — đúng luật máy chủ chặn lúc ghi, gồm BPXL khi chưa có điểm (N63 ②). Câu SQL điểm chỉ chạy với BPXL.
 * `canReopen` = Khôi phục lượt đã huỷ (`reopenAttempt`) · `canDuaLai` = "Đưa lại cả 4 kỹ năng" (`duaLaiCaLuot`) ·
 * `kyNangKhoiPhuc` = môn đã xoá khôi phục được từng môn (`setSkillScope`).
 */
function coKhoiPhuc(p: Principal, a: any, rows: SkillRow[]) {
  const ctx = { classId: a.class_id, studentId: a.student_id };
  const o = (ds: SkillRow[]) => ds.flatMap((r) => entrySkillsOf(r.skill as AssessedSkill));
  const quyenMon = duocBoKyNang(p, ctx) || laBpxlXepLich(p, ctx);
  return {
    canReopen: (LOAI_THUONG.includes(a.kind) ? choHuyKhoiPhucLichTest(p, ctx) : choKhoiPhucLuot(p, ctx)) && !bpxlVuongDiem(p, a, null),
    canDuaLai: choSuaLichTest(p, ctx) && !bpxlVuongDiem(p, a, o(kyNangDuaLai(rows).ds)),
    kyNangKhoiPhuc: quyenMon ? rows.filter((r) => !r.required && !bpxlVuongDiem(p, a, o([r]))).map((r) => r.skill as string) : [],
  };
}

/** Hạn nhập điểm riêng cho cả lượt. Phạm vi từng kỹ năng còn chờ quyết định — xem O02. */
export function setDeadlineOverride(p: Principal, attemptId: number, date: string | null, reason?: string) {
  const a = loadAttempt(attemptId);
  require_(p, PERMISSIONS.DEADLINE_OVERRIDE, { classId: a.class_id, studentId: a.student_id },
    'Chỉ Head và Admin chi nhánh mới đặt được hạn riêng.');
  if (date && !isIsoDate(date)) throw badRequest('Hạn không hợp lệ.');
  db()
    .prepare(
      `UPDATE assessment_attempts SET deadline_override = ?, deadline_override_by = ?,
              deadline_override_at = ?, deadline_override_reason = ?, updated_at = ? WHERE id = ?`,
    )
    .run(date, date ? p.userId : null, date ? nowIso() : null, date ? reason ?? null : null, nowIso(), attemptId);
  logSchedule(attemptId, {
    action: date ? 'deadline_set' : 'deadline_cleared', field: 'deadline_override',
    oldValue: a.deadline_override, newValue: date, reason, actor: p.userId,
  });
  ghiSoLuot([attemptId]);   // SỔ NGHĨA VỤ: hạn đổi
  return db().prepare('SELECT * FROM assessment_attempts WHERE id = ?').get(attemptId);
}

/** Hộp "Huỷ MT{n}?" (PR-OV4a, mockup §5): hệ quả thật, đúng số — lịch, điểm sẽ ẩn, Case / PA đóng, PA giữ, Phối hợp. */
export type HeQuaHuyLuot = {
  cachDuoc: CachHuy; case: number; pa: number; phoiHop: number; caseIds: number[];
  /** Kỹ năng bắt buộc còn hiệu lực có tuần + các tuần (thứ Hai) — "Lịch 4 kỹ năng tuần W2 OCT bỏ khỏi Lịch Test". */
  lich: { soKyNang: number; tuan: string[] };
  /** Ô có điểm (L · R · W1 · W2 · S) — "2 điểm đã nhập (L 6.5 · R 7) ẩn đi". */
  diem: { skill: string; band: number | null; raw: number | null }[];
  caseDong: { id: number; ten: string }[]; paDong: { id: number; ten: string }[]; paGiu: { id: number; ten: string }[];
  /** Lớp thường: điểm bài XOÁ như cũ (không cất, Khôi phục ra lượt trống). */
  xoaDiem: boolean;
};

/**
 * HỆ QUẢ HUỶ LƯỢT — nói trước trong hộp huỷ (K4-10, PR-OV4a). Huỷ cả lượt đóng (T67, đặc tả OV 3.4): Case SINH RIÊNG từ lượt (mọi mốc từ lượt
 * này, chưa PA nào có kết quả — kèm PA của nó) · PA của Case khác gắn lượt có kết quả gần nhất "Chưa đủ dữ liệu" · Phối hợp còn chờ. PA có kết
 * quả khác giữ nguyên (`paGiu`, hộp nói rõ).
 */
export function heQuaHuyLuot(attemptId: number): HeQuaHuyLuot {
  const conn = db();
  const a = loadAttempt(attemptId);
  const ds = luotSoCuaLoTrinh(a.cycle_id);
  const cachDuoc = cachHuyLuot(ds.find((x) => x.attempt_no === a.attempt_no)!, ds);
  const xoaDiem = !!a.class_id && scoringModeOf(a) === 'ratio';
  const rong: HeQuaHuyLuot = { cachDuoc, case: 0, pa: 0, phoiHop: 0, caseIds: [], lich: { soKyNang: 0, tuan: [] }, diem: [], caseDong: [], paDong: [], paGiu: [], xoaDiem };
  if (cachDuoc !== 'ca-luot') return rong;
  const caseIds = caseSinhRieng(attemptId);
  const tenCase = (r: any) => `Case ${CASE_CATEGORY_LABEL[(r.category ?? categoryOf(r.topic)) as CaseCategory] ?? tenMon(null, r.topic ?? '')}`;
  const caseDong = caseIds.length
    ? (conn.prepare(`SELECT id, category, topic FROM sos_cases WHERE id IN (${caseIds.map(() => '?').join(',')}) ORDER BY id`).all(...caseIds) as any[])
      .map((r) => ({ id: r.id as number, ten: tenCase(r) }))
    : [];
  const paCase = caseIds.length
    ? (conn.prepare(`SELECT COUNT(*) n FROM case_interventions WHERE status IN ('planned', 'started') AND case_id IN (${caseIds.map(() => '?').join(',')})`)
      .get(...caseIds) as any).n as number
    : 0;
  const pa = xoaDiem ? { dong: [], giu: [] } : paGanLuot(attemptId, caseIds);   // lớp thường: luồng cũ, không đóng PA theo kết quả
  const phoiHop = (conn.prepare(`SELECT COUNT(*) n FROM sos_coordination_actions WHERE attempt_id = ? AND status = 'pending'`).get(attemptId) as any).n as number;
  const kn = conn.prepare(
    `SELECT p.week_start FROM attempt_skills k JOIN report_periods p ON p.id = k.planned_period_id
      WHERE k.attempt_id = ? AND k.required = 1 AND k.sit_status != 'cancelled'`).all(attemptId) as any[];
  const diem = (conn.prepare(`SELECT skill, band, raw_score FROM assessment_scores WHERE attempt_id = ? AND (band IS NOT NULL OR raw_score IS NOT NULL) ORDER BY id`)
    .all(attemptId) as any[]).map((r) => ({ skill: r.skill as string, band: r.band ?? null, raw: r.raw_score ?? null }));
  return {
    ...rong, case: caseIds.length, pa: paCase + pa.dong.length, phoiHop, caseIds,
    lich: { soKyNang: kn.length, tuan: [...new Set(kn.map((r) => String(r.week_start).slice(0, 10)))].sort() }, diem, caseDong, paDong: pa.dong, paGiu: pa.giu,
  };
}

/** PA đang chạy của Case gắn lượt (có mốc từ lượt) NGOÀI Case sinh riêng, theo kết quả gần nhất: "Chưa đủ dữ liệu" → đóng cùng lượt · kết quả khác → giữ. */
function paGanLuot(attemptId: number, boCase: number[]): { dong: { id: number; ten: string }[]; giu: { id: number; ten: string }[] } {
  const ds = (db().prepare(
    `SELECT iv.id, iv.kind, iv.description, sc.id AS case_id, sc.category, sc.topic,
            (SELECT f.outcome FROM case_followups f WHERE f.intervention_id = iv.id AND f.outcome IS NOT NULL ORDER BY f.observed_on DESC, f.id DESC LIMIT 1) AS kq
       FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id
      WHERE iv.status IN ('planned', 'started') AND sc.status != 'done'
        AND sc.id IN (SELECT m.case_id FROM case_milestones m WHERE m.attempt_id = ?)   -- TURSO-LOG-1311: đi từ mốc của lượt (trước SCAN mọi PA, ~38 K dòng / lần)
      ORDER BY iv.id`).all(attemptId) as any[]).filter((r) => !boCase.includes(r.case_id) && r.kq);
  const ten = (r: any) => `PA ${tenKhac(r) || (r.description ?? '').trim() || INTERVENTION_KIND_LABEL[r.kind as InterventionKind] || r.kind} ${
    (r.category ?? categoryOf(r.topic)) ? caseCategoryLabel(r.category ?? categoryOf(r.topic)) : ''}`.trim();
  return {
    dong: ds.filter((r) => r.kq === 'insufficient').map((r) => ({ id: r.id as number, ten: ten(r) })),
    giu: ds.filter((r) => r.kq !== 'insufficient').map((r) => ({ id: r.id as number, ten: ten(r) })),
  };
}

/**
 * T67 / G8 (PR-MTa): Case SINH RIÊNG từ một lượt — mọi mốc đến từ lượt này, chưa PA nào có kết quả (Q13). Một tập cho hai đường huỷ:
 * Huỷ cả lượt và huỷ kết quả do dời vượt (`huyKetQuaLuot`).
 */
export function caseSinhRieng(attemptId: number): number[] {
  /* TURSO-LOG-1311: đi từ mốc của lượt (`idx_milestone_attempt`) — trước SCAN mọi Case; xếp theo id (trước: thứ tự chỉ mục `idx_case_owner`, tình cờ). */
  return (db().prepare(
    `SELECT sc.id FROM sos_cases sc
      WHERE sc.status != 'done' AND sc.id IN (SELECT m.case_id FROM case_milestones m WHERE m.attempt_id = ?)
        AND ((sc.tam = 1 AND sc.attempt_id = ?) OR NOT EXISTS (SELECT 1 FROM case_milestones m WHERE m.case_id = sc.id AND m.attempt_id IS NOT NULL AND m.attempt_id != ?))   -- Case tạm chỉ của lượt này, dù MT sau đã ghi mốc
        AND NOT EXISTS (SELECT 1 FROM case_followups f WHERE f.case_id = sc.id AND f.outcome IS NOT NULL)`,
  ).all(attemptId, attemptId, attemptId) as any[]).map((r) => r.id as number).sort((x, y) => x - y);
}

/**
 * HUỶ MT{n} (T36, T67; PR-MTGON luật 4; PR-OV4a — đặc tả OV 3.4): Quản lý / Quản trị huỷ MỌI lượt, mọi lúc. Lượt Mock / MT0: điểm KHÔNG xoá
 * mà CẤT (`catHuyLuot`) — mọi chỗ đọc `assessment_scores` tự không thấy, số MT dùng lại được; đóng Case sinh riêng, PA "Chưa đủ dữ liệu", Phối hợp
 * còn chờ, tín hiệu còn chờ của lượt và ghi danh sách đóng vào bản cất để Khôi phục mở lại đúng. MỘT giao dịch. Bài lớp thường: điểm xoá theo
 * lô như cũ (`xoaDiemLuot`, PR-VN5) — không cất.
 */
/** OV-15c (mục 6): loại lượt KHÔNG còn huỷ từ web — Kế hoạch Test chỉ có Xoá (bỏ tuần, về Chưa xếp). Huỷ do hệ thống (MT0, vắng 2 lần) giữ. */
const HUY_MT_DA_BO = ['mock', 'mt0', 'mtp'];

export function huyLuot(p: Principal, attemptId: number, input: { lyDo?: string | null; quaWeb?: boolean }) {
  const a = loadAttempt(attemptId);
  if (!choHuyKhoiPhucLichTest(p, { classId: a.class_id, studentId: a.student_id })) {
    require_(p, PERMISSIONS.ATTEMPT_CANCEL, { classId: a.class_id, studentId: a.student_id }, 'Bạn không có quyền huỷ lượt Mock.');
  }
  if (input.quaWeb && HUY_MT_DA_BO.includes(a.kind)) {
    throw loi(400, 'Không còn huỷ MT{attempt_no} — dùng Xoá ở hộp lịch (Kế hoạch Test): đợt về Chưa xếp, lịch sử giữ.', { attempt_no: a.attempt_no });
  }
  const lyDo = String(input.lyDo ?? '').trim() || `Huỷ MT${a.attempt_no}`;   // rà #282: lý do tuỳ chọn
  const hq = heQuaHuyLuot(attemptId);
  if (!hq.cachDuoc) throw badRequest('Lượt này đã huỷ.');
  chanCuoiTuan(p, a, tuanCacKyNang(a));
  return thanHuyLuot(p, a, lyDo, hq);
}

/** Phần giao dịch của `huyLuot` (không kiểm quyền) — dùng chung với lệnh sửa lịch MT (N348, người làm = hệ thống). */
export function thanHuyLuot(p: Principal, a: any, lyDo: string, hq: HeQuaHuyLuot) {
  const attemptId: number = a.id;
  const conn = db();
  return tx(() => {
    /* Hai người huỷ cùng lúc: kiểm lại TRONG giao dịch — lần sau không được cất một bản rỗng đè lên bản có điểm. */
    if (loadAttempt(attemptId).status === 'cancelled') throw badRequest('Lượt này đã huỷ.');
    /* RKC (LUAT-34 bỏ khoá "Đủ điểm"): huỷ lượt đã có điểm sau hoàn tất không còn chỉ QL — điểm cất, Khôi phục trả lại. */
    if (hq.xoaDiem) xoaDiemLuot(p, a, lyDo);
    conn.prepare(`UPDATE assessment_attempts SET status='cancelled', cancel_reason=?, cancelled_at=?, updated_at=? WHERE id=?`)
      .run(lyDo, nowIso(), nowIso(), attemptId);
    logSchedule(attemptId, { action: 'cancelled', reason: lyDo, actor: p.userId });
    /* Đề nghị dời đang chờ của lượt này hết nghĩa — không rút thì hết hạn sẽ huỷ phần thi của lượt xếp lại sau (cùng id). */
    rutDeNghiDoi(attemptId);
    /* PR-DON (ghi chú CT2): Final lớp thường đã sinh sớm bổ trợ → huỷ bộ chưa ai đụng (cùng luật "đã đụng"). */
    if (a.kind === 'final' && a.class_id && isRatioClass(a.class_id)) dongBoCheTaiFinal(p, a.class_id, [a.student_id]);
    addJourney({ studentId: a.student_id, eventType: 'mock_cancelled', eventDate: demoToday(),
      title: `Huỷ MT${a.attempt_no}`, detail: lyDo, refTable: 'assessment_attempts', refId: attemptId, createdBy: p.userId });
    const phoiHopIds = (conn.prepare(`SELECT id FROM sos_coordination_actions WHERE attempt_id = ? AND status = 'pending' ORDER BY id`).all(attemptId) as any[])
      .map((r) => r.id as number);
    if (phoiHopIds.length) conn.prepare(
      `UPDATE sos_coordination_actions SET status = 'removed', remove_reason_code = 'system_luot_huy', removed_by = NULL,
              removed_at = ?, updated_at = ? WHERE attempt_id = ? AND status = 'pending'`).run(nowIso(), nowIso(), attemptId);
    /* PTA 02/12 (sau #2432): việc con TAY của việc chính "SOS · {HV}" (cha_loai 'sos') là việc người giao, có thể vẫn cần làm — KHÔNG tự dừng (N86 giữ con);
       chỉ tin "Cập nhật" cho người nhận + người theo dõi việc con (cơ chế sẵn có), họ tự Hoàn thành / Dừng. MỘT câu đọc việc con mở; mỗi việc một câu người nhận. */
    const viecCon = conn.prepare(`SELECT t.id, t.title, s.full_name AS ten FROM tasks t JOIN students s ON s.id = ?2
        WHERE t.cha_loai = 'sos' AND t.cha_id = ?1 AND t.progress NOT IN ('done', 'stopped')`).all(attemptId, a.student_id) as { id: number; title: string; ten: string }[];
    for (const v of viecCon) baoTheoDoi('van_hanh', v.id, p.userId, { suKien: 'huy_cha', tieuDe: v.title, khoa: attemptId, studentId: a.student_id,
      chiTiet: `SOS · ${v.ten}: MT${a.attempt_no} đã huỷ. Việc con vẫn giữ — Hoàn thành hoặc Dừng nếu không cần nữa.` });
    /* PHOI-HOP-V2 (rà PTA 9): việc TVV sau Meeting CX đã xác nhận của lượt này — lượt huỷ thì việc còn mở đóng, lý do hệ thống. */
    conn.prepare(`UPDATE viec_bao_ph SET trang_thai = 'bo', bo_ly_do = 'system_luot_huy', bo_luc = ?
                   WHERE trang_thai = 'mo' AND phoi_hop_id IN (SELECT id FROM sos_coordination_actions WHERE attempt_id = ?)`).run(nowIso(), attemptId);
    const caseIds = caseSinhRieng(attemptId);   // lớp thường: đọc lại SAU khi xoá điểm — Case sinh từ điểm vừa xoá cũng đóng
    const chup = caseIds.length
      ? closeCasesBySystem({ actorUserId: p.userId, studentId: a.student_id, reason: 'luot_da_huy', on: demoToday(), caseIds }).chup
      : [];
    chinhKyNangCho(p.userId, a.student_id);   // Đợt 41b: Case mở từ MT trước đang chờ chọn theo lượt này
    let soDiem = 0, paDong: { id: number; status: string }[] = [], tinHieu: number[] = [];
    if (!hq.xoaDiem) {
      paDong = paGanLuot(attemptId, caseIds).dong.map((x) => ({ id: x.id, status: (conn.prepare('SELECT status FROM case_interventions WHERE id = ?').get(x.id) as any).status }));
      if (paDong.length) conn.prepare(`UPDATE case_interventions SET status = 'cancelled', closed_reason = 'system_closed', updated_at = ?
          WHERE id IN (${paDong.map(() => '?').join(',')}) AND status IN ('planned', 'started')`).run(nowIso(), ...paDong.map((x) => x.id));
      /* Tín hiệu còn chờ dựng trên điểm của lượt — điểm ẩn thì hết căn cứ; Khôi phục đưa lại (`moLaiCaseHeThongDong`). */
      tinHieu = (conn.prepare(`SELECT id FROM case_signals WHERE attempt_id = ? AND status = 'pending' ORDER BY id`).all(attemptId) as any[]).map((r) => r.id as number);
      if (tinHieu.length) conn.prepare(`UPDATE case_signals SET status = 'withdrawn', withdrawn_reason = ?, updated_at = ? WHERE attempt_id = ? AND status = 'pending'`)
        .run(SYSTEM_CLOSE_REASON_LABEL.luot_da_huy, nowIso(), attemptId);
      /* OV-11e (PT-4): yêu cầu duyệt đang chờ của Case / PA vừa đóng — cất để Khôi phục trả về đúng như trước. */
      const yeuCau = yeuCauChoCua(chup.map((c) => c.id), [...chup.flatMap((c) => c.pa.map((x) => x.id)), ...paDong.map((x) => x.id)]);
      soDiem = catHuyLuot(p, attemptId, lyDo, { luot: a, case: chup, pa: paDong, phoiHop: phoiHopIds, tinHieu, yeuCau });
    }
    capNhatConOCho([attemptId]);   // TD7b: điểm bị xoá (`xoaDiemLuot`) hoặc cất đi (`catHuyLuot`)
    lamMoiDiemBanChup(conn, [attemptId]);   // PR-VN5: bản chụp (lộ trình đã đóng) thấy `cancelled` + điểm ẩn ngay, không trễ một nhịp
    writeAudit({ actorUserId: p.userId, action: 'attempt.cancel', entityType: 'assessment_attempt', entityId: attemptId,
      before: { status: a.status }, after: { status: 'cancelled', reason: lyDo, ...(hq.xoaDiem ? {} : { diemAn: soDiem }) } });
    return { cach: 'ca-luot' as const, kyNangHuy: [] as string[], dong: { case: chup.length, pa: hq.pa, phoiHop: phoiHopIds.length } };
  });
}

/** Lượt đã huỷ ở hộp Khôi phục (PR-OV4a): bản cất còn khôi phục được, hoặc câu chặn khi số MT đã được xếp lại. */
export function khoiPhucCua(a: any): { ban: BanHuyLuot[]; chan: string | null } {
  const ban = banHuyLuotCua(a.id);
  if (a.status === 'cancelled' || !ban.length) return { ban: a.status === 'cancelled' ? ban : [], chan: null };
  const nhan = `MT${a.attempt_no}`;
  const ws = a.planned_period_id ? (db().prepare('SELECT week_start FROM report_periods WHERE id = ?').get(a.planned_period_id) as any)?.week_start : null;
  return { ban, chan: `Chưa khôi phục được: đã xếp ${nhan} mới${ws ? ` tuần ${tuanLich(ws, demoToday())}` : ''}. Huỷ ${nhan} mới trước, rồi khôi phục ${nhan} cũ.` };
}

const LOAI_THUONG: readonly string[] = ['progress', 'final', 'checkpoint'];

/**
 * LUOT-KHOI-PHUC (luật "không khoá cứng"): lượt lớp thường đã huỷ KHÔNG khôi phục được khi — em không còn học lớp đó ·
 * em đã có bài cùng loại khác chưa huỷ (cùng lộ trình; Checkpoint cùng lượt của lớp, N564). Trả câu lý do + bước tiếp; null = khôi phục được.
 * DUONG-LUI-2 (B1-06): lớp đã kết thúc không còn chặn — `reopenAttempt` hỏi "Mở lại lớp để khôi phục?" rồi mở lại (như Phân công / Kết thúc lớp).
 * Một hàm cho hộp (`GET /regular/attempts/:id` → `khoiPhuc.chan`) và `reopenAttempt` (400).
 */
export function chanKhoiPhucThuong(a: any, nhan: string, p?: Principal): string | null {
  const conn = db();
  const lop = (conn.prepare('SELECT code FROM classes WHERE id = ?').get(a.class_id) as any)?.code ?? '';
  /* Rà PTA ⑤: lớp đã kết thúc chỉ Quản lý lớp (`class.edit`) mở lại được — người khác không được hỏi "Mở lại lớp?" rồi 403: nói lý do + ai làm. */
  if (p && laLopKetThuc(a.class_id) && !can(p, PERMISSIONS.CLASS_EDIT, { classId: a.class_id })) return `Lớp ${lop} đã kết thúc — nhờ Head phụ trách mở lại lớp rồi khôi phục ${nhan}.`;
  /* Em lưu trữ / kết thúc học: lượt khôi phục sẽ bị mọi danh sách hiện tại ẩn. Tạm dừng (chưa lưu trữ) vẫn khôi phục được. */
  if (!conn.prepare(`SELECT 1 FROM students s WHERE s.id = ? AND (${HV_DANG_HOC_SQL('s')} OR (s.status = 'inactive' AND s.archived_at IS NULL))`).get(a.student_id)) {
    return `HV đã lưu trữ / kết thúc học — bỏ lưu trữ trước rồi khôi phục ${nhan}.`;
  }
  if (!conn.prepare(`SELECT 1 FROM enrollments WHERE student_id = ? AND class_id = ? AND status = 'active'`).get(a.student_id, a.class_id)) {
    const nay = lopHienTaiCua(a.student_id, a.class_id);
    return `HV không còn học ${lop}${nay ? ` (nay ${nay.code})` : ''} — không khôi phục được ${nhan} của lớp cũ. Bài của HV xếp ở lớp đang học.`;
  }
  const khac = conn.prepare(`SELECT 1 FROM assessment_attempts WHERE student_id = ? AND cycle_id IS ? AND kind = ? AND id != ? AND status != 'cancelled'
      AND (kind != 'checkpoint' OR (class_id = ? AND COALESCE(luot_lop, attempt_no) = ?))`).get(a.student_id, a.cycle_id ?? null, a.kind, a.id, a.class_id, luotLop(a));
  return khac ? `HV đã có ${nhan} khác đang dùng — không khôi phục lượt này. Nhập điểm vào ${nhan} đang có.` : null;
}

/**
 * RKC (chủ SP 07/11 "không chặn cứng"): thao tác trên lượt ĐÃ HUỶ (nhập điểm, "-", báo vắng…) — người khôi phục được lượt hỏi một câu rồi
 * KHÔI PHỤC lượt (`reopenAttempt`, đủ nhật ký) trong cùng giao dịch của thao tác; người không khôi phục được → câu chỉ đường. Nơi gọi bọc `tx`.
 */
export function moLaiLuotNeuHuy(p: Principal, a: any): void {
  if (a.status !== 'cancelled') return;
  const nhan = LOAI_THUONG.includes(a.kind) ? tenBaiLop(a.class_id, a.kind, a.attempt_no) ?? nhanBai(khoaBai(a.kind, a.attempt_no)) : `MT${a.attempt_no}`;
  if (!choHuyKhoiPhucLichTest(p, { classId: a.class_id, studentId: a.student_id })) {
    throw loi(400, '{nhan} đã huỷ — nhờ Head khôi phục {nhan} rồi làm tiếp.', { nhan });
  }
  canXacNhan('{nhan} đã huỷ — khôi phục {nhan} rồi làm tiếp?', { nhan }, 'Khôi phục rồi làm tiếp');
  reopenAttempt(p, a.id);
}

/**
 * KHÔI PHỤC LƯỢT (PR-OV4a, đặc tả OV 3.4; thay "Mở lại lượt"). Chỉ QL + Quản trị (`ATTEMPT_CANCEL`). MỘT giao dịch:
 *  · bản `huy_luot` (`banId`, mặc định mới nhất): lượt, lịch, điểm như lúc huỷ; đúng Case / PA / Phối hợp / tín hiệu lần huỷ đã đóng mở lại — Case
 *    đã có Case mới cùng kỹ năng (hoặc đã bị đổi) thì giữ đóng, câu nói rõ;
 *  · lượt huỷ TRƯỚC PR này (không bản cất): về 'planned', điểm trống như "Mở lại lượt" cũ;
 *  · bản `doi_vuot` còn treo (ca MT4 của một HV) đi cùng: điểm vào ô còn trống.
 * Tuần cũ nay vướng thứ tự đợt → lượt về "Chưa xếp lịch" (MTG-3c), điểm vẫn về. Số MT đã xếp lại (lượt đang chạy, còn bản cất) → 400 câu chặn.
 */
export function reopenAttempt(p: Principal, attemptId: number, o: { banId?: number | null } = {}) {
  const truoc = loadAttempt(attemptId);
  /* LUOT-KHOI-PHUC: lượt lớp thường (Progress / Final / Checkpoint) đi cùng đường — tên theo bài, chặn riêng (`chanKhoiPhucThuong`). */
  const thuong = LOAI_THUONG.includes(truoc.kind);
  const nhan = thuong ? tenBaiLop(truoc.class_id, truoc.kind, truoc.attempt_no) ?? nhanBai(khoaBai(truoc.kind, truoc.attempt_no)) : `MT${truoc.attempt_no}`;
  const ctxQ = { classId: truoc.class_id, studentId: truoc.student_id };
  /* N63 ②: BPXL khôi phục lượt MT (không bài lớp thường — điểm bài thường đã xoá, không biết "chưa có điểm") khi lượt chưa có điểm (kể cả điểm cất). */
  if (!choHuyKhoiPhucLichTest(p, ctxQ) && !(choKhoiPhucLuot(p, ctxQ) && !thuong)) {
    require_(p, PERMISSIONS.ATTEMPT_CANCEL, ctxQ, 'Chỉ Head khôi phục được lượt đã huỷ.');
  }
  chanBpxlCoDiem(p, truoc, null, `${nhan} đã có điểm — nhờ Head khôi phục.`);
  const lyDo = `Khôi phục ${nhan}`;
  chanCuoiTuan(p, truoc, tuanCacKyNang(truoc));
  return tx(() => {
    const conn = db();
    const a = loadAttempt(attemptId);   // đọc lại trong giao dịch: hai người khôi phục cùng lúc thì lần sau thấy đã khôi phục
    if (a.status !== 'cancelled') {
      const { chan } = khoiPhucCua(a);
      if (chan) throw badRequest(chan);
      throw loi(400, conn.prepare(`SELECT 1 FROM ket_qua_huy WHERE attempt_id = ? AND loai = 'huy_luot' AND khoi_phuc_luc IS NOT NULL`).get(attemptId)
        ? '{x} đã khôi phục.' : '{x} chưa huỷ.', { x: nhan });
    }
    if (thuong) {
      const chan = chanKhoiPhucThuong(a, nhan, p);
      if (chan) throw badRequest(chan);
      /* B1-06: lớp đã kết thúc → hỏi một câu rồi Mở lại lớp (có nhật ký; Kết thúc lại được) cùng giao dịch. */
      if (laLopKetThuc(a.class_id)) {
        const lop = (conn.prepare('SELECT code FROM classes WHERE id = ?').get(a.class_id) as any)?.code ?? '';
        canXacNhan('Lớp {lop} đã kết thúc — Mở lại lớp để khôi phục {nhan}?', { lop, nhan }, 'Mở lại lớp');
        moLaiLop(p, a.class_id);
      }
    }
    const banId = o.banId ?? banHuyLuotCua(attemptId)[0]?.id ?? null;
    const cau: string[] = [];
    let soDiem = 0, soCase = 0, soPa = 0, soPhoiHop = 0;
    if (banId !== null) {
      const tra = traBanHuyLuot(p, attemptId, banId, lyDo);
      const L = tra.dong.luot as any;   // Đợt 54: khôi phục bản huỷ cũ hơn lần xếp đang có → lượt về tuần của bản đó
      if (a.kind === 'mock' && L.planned_period_id && L.planned_period_id !== a.planned_period_id) mtDoiTuan(attemptId, tuanTheoId([L.planned_period_id]).get(L.planned_period_id)!.week_start);
      soDiem = tra.soDiem;
      const cs = moLaiCaseHeThongDong({ actorUserId: p.userId, studentId: a.student_id, reason: 'luot_da_huy', chup: tra.dong.case, tinHieu: tra.dong.tinHieu, lyDo });
      soCase = cs.moLai.length;
      soPa = tra.dong.case.filter((c) => cs.moLai.includes(c.id)).reduce((n, c) => n + c.pa.length, 0);
      for (const id of cs.boQua) {
        const c = conn.prepare('SELECT category, topic, dedup_key FROM sos_cases WHERE id = ?').get(id) as any;
        const trung = tra.dong.case.find((x) => x.id === id)?.dedup_key;
        const ten = (c?.category ?? categoryOf(c?.topic)) ? caseCategoryLabel(c.category ?? categoryOf(c.topic)) : '';
        cau.push(trung && conn.prepare('SELECT 1 FROM sos_cases WHERE dedup_key = ? AND id != ?').get(trung, id)
          ? `1 Case không mở lại: đã có Case ${ten} mới.` : `1 Case ${ten} không mở lại: đã được xử lý sau khi huỷ.`);
      }
      for (const pa of tra.dong.pa) {
        soPa += conn.prepare(`UPDATE case_interventions SET status = ?, closed_reason = ${LY_DO_KHI_MO_LAI}, updated_at = ? WHERE id = ? AND status = 'cancelled' AND closed_reason = 'system_closed'`)
          .run(pa.status, nowIso(), pa.id).changes;
      }
      traYeuCauCat(tra.dong.yeuCau ?? []);   // OV-11e (PT-4): sau khi Case / PA mở lại
      if (tra.dong.phoiHop.length) soPhoiHop = conn.prepare(
        `UPDATE sos_coordination_actions SET status = 'pending', remove_reason_code = NULL, removed_by = NULL, removed_at = NULL, updated_at = ?
          WHERE id IN (${tra.dong.phoiHop.map(() => '?').join(',')}) AND status = 'removed' AND remove_reason_code = 'system_luot_huy'`)
        .run(nowIso(), ...tra.dong.phoiHop).changes;
    } else {
      conn.prepare(`UPDATE assessment_attempts SET status='planned', cancel_reason=NULL, cancelled_at=NULL, updated_at=? WHERE id=?`).run(nowIso(), attemptId);
    }
    /* SUA-RA-1311: việc TVV Trao đổi với PH sau Meeting CX mà lần huỷ đã đóng (`huyLuot` — mọi nhánh, có / không bản cất) mở lại, hạn giữ. Việc người bỏ giữ nguyên. */
    const soViec = conn.prepare(`UPDATE viec_bao_ph SET trang_thai = 'mo', bo_ly_do = NULL, bo_ly_do_chu = NULL, bo_boi = NULL, bo_luc = NULL
        WHERE trang_thai = 'bo' AND bo_ly_do = 'system_luot_huy'
          AND phoi_hop_id IN (SELECT id FROM sos_coordination_actions WHERE attempt_id = ? AND status = 'done')`).run(attemptId).changes;
    dongBoViecTvvLuot([attemptId]);   // BAOPH-0 (rà #2233 P1-1): nguồn TVV đã mở lại → việc TVV mở lại (hạn mới)
    const doiVuot = traBanDoiVuot(p, attemptId, lyDo);
    soDiem += doiVuot;
    if (banId === null && !doiVuot && a.kind === 'mock') cau.push('Lượt huỷ trước 10/2026: không còn điểm để khôi phục.');
    /* ponytail: lượt thường huỷ thì điểm đã XOÁ (PR-VN5, không cất) — khôi phục ra lượt trống; điểm cũ còn ở nhật ký `regular.score`
       (Lịch sử). Nâng cấp khi cần: trả điểm từ nhật ký của lần huỷ (cùng lý do + giờ huỷ) vào ô còn trống. */
    if (thuong) cau.push('Điểm trước khi huỷ xem ở Lịch sử.');
    if (a.kind === 'mt0') conn.prepare(`UPDATE assessment_attempts SET plan_source = 'manual' WHERE id = ?`).run(attemptId);   // N340: người khôi phục = MT0 của người, máy không huỷ lại
    logSchedule(attemptId, { action: 'reopened', reason: lyDo, actor: p.userId });
    /* Đọc thẳng (không `ensureSkillRows`): lượt cũ thiếu dòng kỹ năng thì khôi phục không tự đẻ thêm dòng — trở lại đúng như trước. */
    const tuan = (conn.prepare(`SELECT p.week_start FROM attempt_skills k JOIN report_periods p ON p.id = k.planned_period_id
        WHERE k.attempt_id = ? AND k.required = 1 AND k.sit_status != 'cancelled'`).all(attemptId) as any[])
      .map((r) => String(r.week_start).slice(0, 10)).sort();
    /* N130 (rà #2573): tuần cũ đã có lượt MT khác của HV (`blockers`) cũng về "Chưa xếp lịch" như vướng thứ tự. */
    /* N239: tuần cũ làm đảo thứ tự MT → cũng về "Chưa xếp lịch" (không chặn khôi phục). */
    const daoMt = (w: string) => { const v = viPhamThuTuMt(docMtTuanXong(a.cycle_id, attemptId), { no: a.attempt_no, tuan: w }); return !!v.truoc || v.sau.length > 0; };
    const sai = tuan.length > 0 && (!!kiemVuot(attemptId, tuan[tuan.length - 1], tuan[0]).chan || (a.kind === 'mock' && daoMt(tuan[tuan.length - 1])) || [...new Set(tuan)].some((w) => {
      const c = checkWeekVsNeighbours({ cycleId: a.cycle_id, attemptNo: a.attempt_no, excludeAttemptId: attemptId, newWeekStart: w, kind: a.kind });
      return !!c.thuTu?.length || c.blockers.length > 0;
    }));
    if (sai) {
      conn.prepare(`UPDATE attempt_skills SET planned_period_id = NULL, plan_source = 'manual', updated_at = ? WHERE attempt_id = ? AND required = 1 AND sit_status != 'cancelled'`)
        .run(nowIso(), attemptId);
      conn.prepare(`UPDATE assessment_attempts SET plan_source = 'manual' WHERE id = ?`).run(attemptId);
      logSchedule(attemptId, { action: 'skill_unscheduled', reason: `${lyDo}: tuần cũ vướng thứ tự đợt hoặc đã có lượt MT khác — về Chưa xếp lịch`, actor: p.userId });
      cau.push(`Tuần cũ vướng thứ tự đợt — ${nhan} về "Chưa xếp lịch", điểm vẫn giữ. Xếp lại tuần cho ${nhan}.`);
    }
    if (sai || doiVuot) { recomputeCompletionWeek(attemptId, p.userId); tinhLaiMtCu(attemptId, demoToday()); }
    /* Bản cất đưa về NGUYÊN trạng (điểm, Case, tín hiệu, Phối hợp) — không tính lại; còn lại (lượt cũ / dời vượt / đổi tuần) tính lại như mọi lần sửa. */
    if (banId === null || sai || doiVuot) (thuong ? refreshRegularOutcome : refreshOutcome)(p, attemptId);
    else lamMoiDiemBanChup(conn, [attemptId]);
    if (soCase || soPhoiHop) { datLaiCho(attemptId); chinhKyNangCho(p.userId, a.student_id); }   // Đợt 41b: thẻ đã tự đóng lúc huỷ thì kỹ năng chạy
    capNhatConOCho([attemptId]);   // TD7b: điểm + lịch trả về từ bản cất
    writeAudit({ actorUserId: p.userId, action: 'attempt.khoi_phuc', entityType: 'assessment_attempt', entityId: attemptId, entityLabel: lyDo,
      before: { status: 'cancelled' }, after: { banId, soDiem, soCase, soPa, soPhoiHop, ...(soViec ? { soViecBaoPh: soViec } : {}), chuaXep: sai } });
    return { ok: true as const, soDiem, soCase, soPa, soPhoiHop, chuaXep: sai, cau };
  });
}

// ---------------------------------------------------------------- nhập điểm

export type ScorePatch = {
  rawScore?: number | null;
  /** T10 (PR-MTa): band nhập thẳng — L/R thay số câu, W1/W2/S thay 4 tiêu chí; `null` = xoá. Không gửi = như cũ. */
  band?: number | null;
  rawTotal?: number | null;
  criteria?: (number | null)[];
  resultDate?: string | null;
  note?: string | null;
  /**
   * DẤU '-' (PR-G): `true` = báo em có lịch nhưng KHÔNG LÀM BÀI ("Không có bài"); `false` = gỡ dấu (trước
   * khi tuần kết thúc). Không phải điểm 0, và không bao giờ xoá một điểm chính thức.
   */
  noShow?: boolean;
  /**
   * RB-5 — LÝ DO HIỆU CHỈNH. Bắt buộc khi ô ĐÃ CÓ điểm chính thức và lần ghi này làm đổi giá trị đó (kể cả xoá). Lần
   * nhập đầu tiên không phải hiệu chỉnh nên không đòi; lưu lại đúng con số cũ (tự lưu) hay chỉ sửa ghi chú cũng không.
   * Lý do đi vào nhật ký `score.edit`/`score.override` — chỗ `scoreHistoryOf` đang đọc — nên không cần bảng mới.
   */
  lyDo?: string | null;
  /** PR-HSM (YC-13.5), OV-4b: nhận xét L/R/W1/W2/S — `null`/rỗng = xoá. Không phải điểm: không lý do, không đổi "Nhập bởi", không tính lại SOS. */
  nhanXet?: string | null;
  /** PR-HSM (T39): GV chấm Speaking, dạng `nguoiThanhPayload` — `null` = xoá. */
  gvCham?: { performerSelf?: boolean; performerUserId?: number | null; performerName?: string | null } | null;
  /** OV-12b: nhóm nguyên nhân (mã `issuesForTopic`, thứ tự chọn) — chỉ giữ khi band của ô dưới kỳ vọng. `null` = bỏ hết. */
  nhomNguyenNhan?: string[] | null;
  /** Chấm trùng (PTA 30/11): điểm ô lúc người lưu MỞ — [số câu, band, 4 tiêu chí] (`kiemChamTrung`). Không gửi = không kiểm (đường máy). */
  diemLucMo?: unknown;
  /** Đợt 71e: ghi "-" ở một task Writing cất cả điểm task kia: điểm task kia lúc mở, `{ writing2: [số câu, band, 4 tiêu chí] }`. Không gửi = không kiểm. */
  diemLucMoKia?: Record<string, unknown>;
  /** Đợt 71e (K8-L01): nhận xét lúc người lưu MỞ ô (`kiemChuTrung`). Không gửi = không kiểm (trang cũ, đường máy). */
  nhanXetLucMo?: unknown;
  /** Đợt 9: "Thi tuần" — chỉ có nghĩa khi ghi điểm vào phần ĐÃ HUỶ: bỏ huỷ rồi xếp phần thi về tuần này (ngày bất kỳ trong tuần). Không gửi = giữ tuần cũ. */
  tuanThi?: unknown;
};

/**
 * CHẤM TRÙNG (PTA 30/11, kiểm kê 1 B1 / Q4 — chống mất dữ liệu): ô GIỜ khác điểm người lưu thấy lúc mở (`lucMo`; lúc mở trống cũng là khác) mà người đổi
 * cuối là NGƯỜI KHÁC → không ghi, hỏi MỘT câu (`canXacNhan`). Ô có điểm: người đổi cuối = `entered_by` (chỉ có khi ô có giá trị — MT-P09) → "Đã chấm bởi …
 * Ghi đè / Giữ điểm". Ô đã bị xoá điểm sau lúc mở (`entered_by` trống — PTA rà #2370): người xoá = dòng nhật ký cuối của ô (`nhatKy`) → "Điểm đã bị … xoá
 * Vẫn lưu / Giữ ô trống". Người đổi cuối là chính người lưu (lưới chưa tải lại sau lần lưu của mình) → không hỏi. Ghi đè: nhật ký ô có cả hai. FT + lớp thường.
 */
export function kiemChamTrung(p: Principal, row: any, lucMo: unknown, hienTai: readonly (number | null)[], diem: string, today: string,
  nhatKy: { loai: string; id: number; nhan?: string }, /** Lần lưu là ghi vắng: điểm người kia sẽ bị cất. */ vang = false,
  /** Đợt 71e (K8-L11): các tiêu chí đã chấm khi ô chưa có band ("TA 5, CC 5"). */ tieuChi = ''): void {
  if (lucMo === undefined || !row) return;
  if (!Array.isArray(lucMo) || lucMo.length !== hienTai.length || lucMo.some((v) => v !== null && typeof v !== 'number')) throw badRequest('Điểm lúc mở không hợp lệ.');
  if (lucMo.every((v, i) => v === hienTai[i])) return;
  const conn = db();
  const xoa = row.entered_by == null;
  if (vang && xoa) return;   // không còn điểm nào để mất
  const cuoi = xoa
    ? conn.prepare(`SELECT actor_user_id AS ai, created_at AS luc FROM audit_logs WHERE entity_type = ? AND entity_id = ?${nhatKy.nhan ? ' AND entity_label = ?' : ''}
        ORDER BY id DESC LIMIT 1`).get(nhatKy.loai, nhatKy.id, ...(nhatKy.nhan ? [nhatKy.nhan] : [])) as any
    : { ai: row.entered_by, luc: row.entered_at };
  if (cuoi?.ai == null || cuoi.ai === p.userId) return;
  const ten = (conn.prepare('SELECT full_name FROM users WHERE id = ?').get(cuoi.ai) as any)?.full_name ?? O_TRONG;
  const luc = thoiGianThongBao(cuoi.luc, today, false);
  if (tieuChi) canXacNhan(vang ? '{ten} đang chấm dở lúc {luc}: {diem} — vẫn ghi vắng?' : '{ten} đang chấm dở lúc {luc}: {diem} — ghi đè bằng điểm của bạn?', { ten, luc, diem: tieuChi }, vang ? 'Ghi vắng' : 'Ghi đè', { khong: 'Giữ điểm', chamTrung: true });
  else if (vang) canXacNhan('{ten} vừa chấm {diem} lúc {luc} — vẫn ghi vắng?', { ten, luc, diem }, 'Ghi vắng', { khong: 'Giữ điểm', chamTrung: true });
  else if (xoa) canXacNhan('Điểm đã bị {ten} xoá lúc {luc} — vẫn lưu điểm của bạn?', { ten, luc }, 'Vẫn lưu', { khong: 'Giữ ô trống', chamTrung: true });
  else canXacNhan('Đã chấm bởi {ten} lúc {luc}: {diem} — ghi đè bằng điểm của bạn?', { ten, luc, diem }, 'Ghi đè', { khong: 'Giữ điểm', chamTrung: true });
}

/** `kiemChamTrung` cho một ô MT: so [số câu, band, 4 tiêu chí] lúc mở với dòng ô vừa đọc. */
export const kiemTrungMt = (p: Principal, o: any, lucMo: unknown, attemptId: number, skill: string, today: string, vang = false): void => {
  const dangDo = o.band == null && o.raw_score == null ? (tieuChiNganCua(skill as EntrySkill) ?? []).flatMap((n, i) => (o[`c${i + 1}`] == null ? [] : [`${n} ${o[`c${i + 1}`]}`])).join(', ') : '';
  kiemChamTrung(p, o, lucMo, [o.raw_score, o.band, o.c1, o.c2, o.c3, o.c4].map((v) => v ?? null), o.band != null ? fmtBand(o.band) : String(o.raw_score ?? O_TRONG), today,
    { loai: 'assessment_attempt', id: attemptId, nhan: skill }, vang, dangDo);
};
const loiVangTaskKia = (k: string) => loi(403, '{o} đã có điểm — nhờ GV {o}, GVCN hoặc Head ghi vắng (huỷ điểm {o}).', { o: ENTRY_SKILL_SHORT[k as EntrySkill] });
/** Đợt 83a: ghi vắng cả Writing cất điểm CẢ HAI task. Người khác vừa chấm cả hai thì MỘT câu kể đủ hai điểm; một điểm mới thì câu như một ô. */
export function kiemTrungVangMt(p: Principal, attemptId: number, ds: readonly { o: any; lucMo: unknown; skill: string }[], today: string): void {
  const trung: { skill: string; ten: string; luc: string; diem: string; vao: string }[] = [];
  let hoi: unknown = null;
  for (const x of ds) {
    try { kiemTrungMt(p, x.o, x.lucMo, attemptId, x.skill, today, true); }
    catch (e: any) { if (!e?.details?.chamTrung) throw e; hoi ??= e; trung.push({ skill: ENTRY_SKILL_SHORT[x.skill as EntrySkill], ten: e.bien.ten, luc: e.bien.luc, diem: e.bien.diem, vao: x.o.entered_at ?? '' }); }
  }
  if (trung.length < 2) { if (hoi) throw hoi; return; }
  const [a, b] = trung, nut = { khong: 'Giữ điểm', chamTrung: true } as const;
  if (a.ten === b.ten) canXacNhan('{ten} vừa chấm {ds} lúc {luc} — vẫn ghi vắng?', { ten: a.ten, ds: `${a.skill} ${a.diem}, ${b.skill} ${b.diem}`, luc: (a.vao > b.vao ? a : b).luc }, 'Ghi vắng', nut);
  else canXacNhan('{ten} vừa chấm {ds}, {ten2} vừa chấm {ds2} — vẫn ghi vắng?', { ten: a.ten, ds: `${a.skill} ${a.diem}`, ten2: b.ten, ds2: `${b.skill} ${b.diem}` }, 'Ghi vắng', nut);
}

/**
 * Đợt 71e (K8-L01, L05): CHỮ (hoặc band S Expert) của ô `truong` đã khác bản lúc mở `cu` mà người đổi cuối (`cuoi`, chỉ hỏi khi lệch) không phải mình → 409, không ghi.
 * `details` đủ để web vẽ hai bản (`HaiBan`): bản đang lưu, ai, lúc nào. Không gửi `cu`, hoặc gửi đúng bản đang lưu → qua.
 */
export function kiemChuTrung(p: Principal, o: { truong: string; cu: unknown; nay: string | null | undefined; moi: string | null | undefined; cuoi: () => { ai: number | null; luc: string | null } | undefined }, today: string): void {
  if (o.cu === undefined) return;
  if (o.cu !== null && typeof o.cu !== 'string') throw badRequest('Bản lúc mở không hợp lệ.');
  const gon = (v: string | null | undefined) => (v ?? '').trim(), nay = gon(o.nay);
  if (gon(o.cu) === nay || gon(o.moi) === nay) return;
  const c = o.cuoi();
  if (c?.ai === p.userId) return;
  const ai = (c?.ai != null && (db().prepare('SELECT full_name FROM users WHERE id = ?').get(c.ai) as any)?.full_name) || null, luc = c ? thoiGianThongBao(c.luc, today, false) : '';
  throw loi(409, !ai ? 'Ô này vừa có người sửa' : nay ? '{nguoi} vừa sửa lúc {luc}' : '{nguoi} vừa xoá lúc {luc}', { nguoi: ai ?? '', luc }, { truong: o.truong, hien: nay || null, ai: ai ?? 'Người khác', luc, chu: nay || 'trống' });
}
/** `kiemChuTrung` cho nhận xét của một ô điểm (MT và lớp thường): người sửa chữ cuối ở nhật ký ô, không phải người chấm. */
export const kiemNhanXetTrung = (p: Principal, attemptId: number, skill: string, cu: unknown, nay: string | null | undefined, moi: string | null | undefined, today: string,
  /** Đợt 71c: khoá của chữ trong nhật ký; `nhanXetPhuTrach` = nhận xét GV phụ trách của ô S. */ khoa: 'comment' | 'nhanXetPhuTrach' = 'comment'): void =>
  kiemChuTrung(p, { truong: 'nhanXet', cu, nay, moi, cuoi: () => db().prepare(`SELECT actor_user_id AS ai, created_at AS luc FROM audit_logs WHERE entity_label = ?2
      AND ((entity_type = 'assessment_attempt' AND entity_id = ?1) OR (entity_type = 'assessment_score' AND entity_id = (SELECT id FROM assessment_scores WHERE attempt_id = ?1 AND skill = ?2)))
      AND json_type(after_json, ?3) IS NOT NULL AND json_extract(after_json, ?3) IS NOT json_extract(before_json, ?3) ORDER BY id DESC LIMIT 1`).get(attemptId, skill, `$.${khoa}`) as any }, today);

/**
 * OV-12b: nhóm nguyên nhân sẽ lưu (JSON hoặc NULL) — chỉ giữ khi band của ô dưới kỳ vọng. LUAT-NX-MT (chủ SP 22/10, `10` mục 7.2): thiếu nhận xét /
 * nhóm chỉ NHẮC (ô vàng — `thieuNhanXet` của `skillCells`), không 400.
 */
function nhomSeLuu(a: any, o: { band: number | null; nhomGui: string[] | undefined; nhomCu: string | null | undefined }): string | null {
  const nhom = canNhomNguyenNhan(o.band, kyVongCuaLuot(a)) ? (o.nhomGui ?? docNhomNguyenNhan(o.nhomCu)) : [];
  return nhom.length ? JSON.stringify(nhom) : null;
}

/** GV chấm hợp lệ: nhân viên đang làm việc, hoặc tên người ngoài 2–100 ký tự (luật `chuanHoaNguoiThucHien`). */
/** Chủ SP 10/11 (spec 1.2 c): Speaking CHẤM CHÉO — người chấm có tài khoản phải là GV có kỹ năng S (hoặc tên ngoài → không tính ai). */
/**
 * ponytail: 2.4 — công tắc CHỈ cho dữ liệu dựng sẵn (seed demo, bộ kiểm cũ dựng điểm bằng Admin): bật thì giữ luật cũ ghi người nhập là người chấm S chéo.
 * Máy thật luôn tắt (`runSeed` bật rồi trả lại). Bỏ khi seed / phép kiểm cũ đều gửi GV chấm.
 */
export const GHI_NGAM_NGUOI_CHAM = { bat: false };
function gvChamHopLe(p: Principal, g: NonNullable<ScorePatch['gvCham']>, cheo = false) {
  if (typeof g !== 'object') throw badRequest('GV chấm không hợp lệ.');
  /* L4: "Tôi" cũng phải qua đúng nhóm (QL / Admin chọn "Tôi" ở ô S chéo không thành người chấm). */
  const g2 = cheo && g.performerSelf && !g.performerUserId && !(g.performerName ?? '').trim() ? { performerUserId: p.userId } : g;
  try {
    return chuanHoaNguoiThucHien(p, g2, { nhom: cheo ? 'gv_speaking' : 'nhan_vien', batBuoc: false });
  } catch {
    throw badRequest(cheo ? 'Người chấm Speaking chéo phải là GV Speaking (có kỹ năng S trong hồ sơ hoặc đang dạy Speaking một lớp FT), hoặc gõ tên người ngoài (2–100 ký tự).'
      : 'GV chấm phải là nhân viên đang làm việc, hoặc gõ tên người ngoài (2–100 ký tự).');
  }
}

/**
 * CHỈ NHẬN XÉT / GV CHẤM (K4 §4f) — không đụng điểm, "Nhập bởi", SOS. `undefined` = giữ cột đó. Chưa có dòng thì tạo dòng
 * không điểm (GV ghi nhận xét trước khi chấm — Q7). Nhật ký `score.nhan_xet` giữ trước/sau.
 */
function luuNhanXet(
  p: Principal, a: any, skill: string,
  nhanXet: string | null | undefined, gv: { userId: number | null; name: string | null } | null | undefined,
  nhomGui: string[] | undefined, lucMo: unknown, today: string,
) {
  const conn = db();
  const attemptId = a.id as number;
  const cu = conn.prepare('SELECT * FROM assessment_scores WHERE attempt_id = ? AND skill = ?').get(attemptId, skill) as ScoreRow | undefined;
  if (nhanXet !== undefined) kiemNhanXetTrung(p, attemptId, skill, lucMo, cu?.comment, nhanXet, today);
  const comment = nhanXet !== undefined ? nhanXet : cu?.comment ?? null;
  const exUser = gv !== undefined ? gv?.userId ?? null : cu?.examiner_user_id ?? null;
  const exName = gv !== undefined ? gv?.name ?? null : cu?.examiner_name ?? null;
  const band = cu?.band ?? null;
  const nhom = nhomSeLuu(a, { band, nhomGui, nhomCu: cu?.nhom_nguyen_nhan });
  if (cu) {
    conn.prepare('UPDATE assessment_scores SET comment = ?, examiner_user_id = ?, examiner_name = ?, nhom_nguyen_nhan = ? WHERE id = ?')
      .run(comment, exUser, exName, nhom, cu.id);
  } else {
    conn.prepare('INSERT INTO assessment_scores (attempt_id, skill, comment, examiner_user_id, examiner_name, nhom_nguyen_nhan) VALUES (?,?,?,?,?,?)')
      .run(attemptId, skill, comment, exUser, exName, nhom);
  }
  writeAudit({
    actorUserId: p.userId, action: 'score.nhan_xet', entityType: 'assessment_attempt', entityId: attemptId, entityLabel: skill,
    before: cu ? { comment: cu.comment ?? null, examinerUserId: cu.examiner_user_id ?? null, examinerName: cu.examiner_name ?? null, nhom: cu.nhom_nguyen_nhan ?? null } : null,
    after: { comment, examinerUserId: exUser, examinerName: exName, nhom },
  });
  if (skill === 'speaking') baoPhuTrachS(p, a, comment, cu?.comment, gv !== undefined ? exUser : null);   // người chấm chỉ tính khi CHÍNH lần lưu này ghi
  dongBoNguyenNhanMt({ attemptId, skill });   // OV-12c: nhận xét + nhóm của ô = nguyên nhân Case MT (liên kết sống)
  if (skill === 'speaking') ghiSoLuot([attemptId]);   // SỔ NGHĨA VỤ: GV chấm Speaking chéo đổi người chịu trách nhiệm
  const fresh = conn.prepare('SELECT * FROM assessment_attempts WHERE id = ?').get(attemptId) as any;
  return {
    score: conn.prepare('SELECT * FROM assessment_scores WHERE attempt_id = ? AND skill = ?').get(attemptId, skill),
    result: resultOf(fresh), attemptStatus: fresh.status,
  };
}

/**
 * Tính lại trạng thái lượt và mức SOS từ dữ liệu hiện có.
 *
 * "Đã xong" = đã có điểm mọi kỹ năng BẮT BUỘC, không suy từ việc ngày kế hoạch đã trôi qua.
 * Sửa điểm làm đổi mức SOS thì Case giữ nguyên ID, hành động và lịch sử.
 */
/** PR-21b: lượt + trạng thái HV (+ lộ trình của lượt, N363), MỘT câu, nhớ tới câu ghi chạm lượt / HV — `refreshOutcome` và `saveScore` dùng chung (trước đọc lại lượt). Bản sao: nơi gọi sửa tại chỗ. */
const luotVaEm = (attemptId: number): any => {
  const r = nhoTheoBang(['assessment_attempts', 'students', 'learning_cycles', 'demo_config'], `luot-em:${attemptId}`, () =>
    db().prepare(`SELECT a.*, (SELECT s.status FROM students s WHERE s.id = a.student_id) AS em_status,
        cy.route, cy.status AS cycle_status, cy.ended_at AS cycle_ended_at, ${MOC_N199_SQL} AS moc_n199
      FROM assessment_attempts a LEFT JOIN learning_cycles cy ON cy.id = a.cycle_id WHERE a.id = ?`).get(attemptId) as any);
  return r ? { ...r } : r;
};

/** N363: lượt của lộ trình đã kết thúc và không còn chờ điểm (N199) — ghi điểm chỉ là ghi điểm. Hỏi TRƯỚC khi ghi: lưu ô cuối làm hết "chờ điểm" nhưng lần lưu đó vẫn là của lượt đang chờ. */
export const luotChiGhiDiem = (attemptId: number, o: readonly string[] = []): boolean => {
  const a = luotVaEm(attemptId);
  return !!a && (luotLtChiXem(a) || (luotLtDong(a) && o.length > 0 && scoresOf(attemptId).some((s) => o.includes(s.skill) && oCoTruocKhiDong(a, s))) || chamBuBaiCu(a, o));
};
/**
 * N484 (MT), N517 ⑤ (Progress): chấm bù bài quá 30 ngày mà HV đã có bài sau có điểm (MT sau / Final) → chỉ ghi điểm, không tín hiệu, không Case. Hỏi TRƯỚC khi ghi.
 * Xét theo mốc ở ngày ô có điểm lần đầu (`nhap_dau_ngay`; chưa có thì hôm nay), không theo dấu 3: lưu xong là dấu mất mà xoá, khôi phục, Hoàn tác vẫn phải
 * ra cùng câu trả lời. Ô có điểm từ trước mốc giữ như cũ; điểm chấm muộn đã từng sinh tín hiệu SOS (trước luật này, hoặc lúc chưa có bài sau) cũng vậy, để sửa lên đạt thì Case đóng theo. Câu "bài sau" hỏi cuối cùng, chỉ khi ô đã quá mốc.
 */
export const chamBuBaiCu = (a: LuotBu, o: readonly string[], today = demoToday()): boolean => {
  if (!o.length || (a.kind !== 'mock' && a.kind !== 'progress')) return false;
  const lich = loadSkillRows([a.id]).get(a.id) ?? [], diem = scoresOf(a.id);
  /* Mọi ô của thao tác: lẫn một ô chấm trong hạn (Huỷ điểm Writing, W1 đang có Case) thì xét như thường, `oChamBu` bỏ ô chấm bù ra. */
  if (!o.every((k) => oNhapMuon(a, k, lich, diem, today)
    && !(diem.some((x) => x.skill === k) && db().prepare('SELECT 1 FROM case_signals WHERE attempt_id = ? AND skill = ? LIMIT 1').get(a.id, k)))) return false;
  return a.kind === 'mock' ? !laMtMoiNhatCuaEm([a.id]).has(a.id)
    : !!db().prepare(`SELECT 1 FROM assessment_attempts f JOIN assessment_scores s ON s.attempt_id = f.id AND s.raw_score IS NOT NULL
        WHERE f.student_id = ? AND f.cycle_id IS ? AND f.kind = 'final' AND f.status != 'cancelled' LIMIT 1`).get(a.student_id, a.cycle_id);
};
type LuotBu = { id: number; kind: string; status: string; student_id: number; cycle_id: number | null; attempt_no: number; deadline_override?: string | null };
/** Ô có điểm lần đầu (chưa có thì hôm nay) sau mốc 30 ngày. */
const oNhapMuon = (a: LuotBu, k: string, lich: readonly any[], diem: readonly ScoreRow[], today: string | null): boolean => {
  const s = diem.find((x) => x.skill === k), r = lich.find((x) => x.skill === (a.kind === 'mock' ? assessedSkillOf(k) : k));
  const ngay = s?.nhap_dau_ngay ?? ((s?.band ?? s?.raw_score ?? null) !== null ? null : today);   // có điểm mà không có ngày = nhập trước khi có cột
  return !!ngay && baiQuaHan30({ tuan: r?.week_start, han: r?.deadline_override ?? a.deadline_override }, ngay);
};
/**
 * N484 ③, N517 ⑤: các ô ĐÃ chấm bù của lượt (điểm vào khi HV đã có điểm bài sau, chưa từng sinh tín hiệu). Lần xét SOS / Case do ô KHÁC của lượt gây ra coi chúng như chưa có điểm —
 * không thì sửa một ô chấm trong hạn là ô chấm bù mở Case. Không ô nào nhập muộn (thường gặp) thì chỉ cần `lich` nơi gọi đã nạp; có thì một câu, khai ở `docChoXetLuot`.
 */
export function oChamBu(a: LuotBu, diem: readonly ScoreRow[], lichCo?: readonly SkillRow[]): ReadonlySet<string> {
  const co = a.kind === 'mock' || a.kind === 'progress' ? diem.filter((s) => (s.band ?? s.raw_score ?? null) !== null) : [];
  if (!co.length) return new Set();
  const lich = lichCo ?? loadSkillRows([a.id]).get(a.id) ?? [];
  const muon = co.filter((s) => oNhapMuon(a, s.skill, lich, diem, null));
  if (!muon.length) return new Set();
  const r = db().prepare(`SELECT (SELECT json_group_array(skill) FROM case_signals WHERE attempt_id = ?4) AS tin, MIN(COALESCE(s.nhap_dau_ngay, '')) AS sau FROM assessment_attempts b JOIN assessment_scores s ON s.attempt_id = b.id AND COALESCE(s.band, s.raw_score) IS NOT NULL
      WHERE b.student_id = ?1 AND b.status != 'cancelled' AND ${a.kind === 'mock'
        ? `b.kind = 'mock' AND (COALESCE(b.cycle_id, 0) > COALESCE(?2, 0) OR (COALESCE(b.cycle_id, 0) = COALESCE(?2, 0) AND b.attempt_no > ?3))`
        : `b.kind = 'final' AND b.cycle_id IS ?2 AND ?3 = ?3`}`).get(a.student_id, a.cycle_id, a.attempt_no, a.id) as { tin: string; sau: string | null };
  const tin = JSON.parse(r.tin) as string[];
  return new Set(muon.filter((s) => r.sau !== null && r.sau <= s.nhap_dau_ngay! && !tin.includes(s.skill)).map((s) => s.skill as string));
}
/** N363: ô đã có điểm từ trước (hoặc trong ngày) lộ trình kết thúc — sửa / xoá / khôi phục nó chỉ là sửa điểm cũ, kể cả khi lượt còn chờ điểm kỹ năng khác (N199). `nhap_dau_ngay` giữ khi xoá ô. */
const oCoTruocKhiDong = (a: { cycle_ended_at?: string | null }, s: { nhap_dau_ngay?: string | null; band?: number | null; raw_score?: number | null } | null | undefined): boolean => {
  const tu = s?.nhap_dau_ngay ?? ((s?.band ?? s?.raw_score ?? null) !== null ? '' : null);   // có điểm mà không có ngày = nhập trước khi có cột
  return tu !== null && !!a.cycle_ended_at && tu <= a.cycle_ended_at.slice(0, 10);
};

/** `chiGhiDiem` (N363): đường GHI ĐIỂM vào lượt lộ trình đã kết thúc truyền `luotChiGhiDiem` — không tín hiệu / Case. Đường lịch giữ như cũ. */
export function refreshOutcome(p: Principal, attemptId: number, thiLai = false, chiGhiDiem = false): AttemptResult | undefined {
  const conn = db();
  /* Đợt 28a: câu đọc đầu của hàm đi một lượt; đã có trong kho của giao dịch (`docChoLuuDiem`) thì không gửi lại. */
  docTruocGhi([() => lamMoiDiemBanChup(conn, [attemptId]), () => { const a = luotVaEm(attemptId); if (a) resultOf(a, scoresOf(attemptId), skipsOf(attemptId)); }, () => scoresOf(attemptId), () => skipsOf(attemptId)]);
  lamMoiDiemBanChup(conn, [attemptId]);   // PR-TK (TK-5): lộ trình đã đóng → bản chụp theo điểm mới
  /* RA-2511: trạng thái em đọc CÙNG câu nạp lượt — `raiseSignalsForResult` bỏ sinh Case cho em đã Kết thúc học, không thêm câu. */
  const fresh = luotVaEm(attemptId);
  if (!fresh || fresh.status === 'cancelled') return;
  const rows = scoresOf(attemptId);
  const skips = skipsOf(attemptId), lich = loadSkillRows([attemptId]).get(attemptId) ?? [];
  let result = resultOf(fresh, rows, skips, lich);
  /* OV-11e (Q8, planning 14/10): như `target_at_attempt` — dấu KCK chụp lúc chốt GIỮ khi lượt còn điểm (huỷ / sửa một điểm không đổi kết luận
     lượt cũ); chỉ xoá khi lượt không còn điểm nào (lượt theo cờ hiện tại, tính lại kết quả). `chot` không phụ thuộc KCK. */
  if (!result.chot && (fresh.kck_at_attempt ?? null) !== null && !rows.some((r) => r.band != null || r.raw_score != null)) {
    conn.prepare('UPDATE assessment_attempts SET kck_at_attempt = NULL WHERE id = ?').run(attemptId);
    fresh.kck_at_attempt = null;
    result = resultOf(fresh, rows, skips, lich);
  }

  const giu = oGiuKhiDong(fresh, rows);
  docTruocGhi(docChoXetLuot(fresh, rows, result, lich));

  const nextStatus = result.complete ? 'done' : 'planned';
  if (nextStatus !== fresh.status) {
    conn.prepare('UPDATE assessment_attempts SET status = ?, updated_at = ? WHERE id = ?')
      .run(nextStatus, nowIso(), attemptId);
  }
  if (result.chot && (fresh.kck_at_attempt ?? null) === null) {
    conn.prepare('UPDATE assessment_attempts SET kck_at_attempt = ? WHERE id = ?').run(kckCuaLuot(fresh) ? 1 : 0, attemptId);
  }
  dongBoNguyenNhanMt({ attemptId });   // OV-12c: Case MT đang theo lượt này — nguyên nhân theo nhận xét + nhóm mới của ô
  if (laLopKetThuc(fresh.class_id)) return result;   // OV-11g (Q4): lớp đã kết thúc — chỉ điểm + nhật ký, không tín hiệu / Case
  if (chiGhiDiem) return result;   // N363: lộ trình đã kết thúc — như trên
  const bu = oChamBu(fresh, rows, lich);
  const xet = bu.size ? rows.filter((r) => !bu.has(r.skill)) : undefined, kqXet = xet ? resultOf(fresh, xet, skips, lich) : result;
  raiseSignalsForResult(p, { ...fresh, status: nextStatus }, kqXet, xet);

  /*
   * ĐỐI SOÁT NGƯỢC SAU KHI SỬA ĐIỂM (mục 9.4).
   *
   * `raiseSignalsForResult` ở trên lo chiều "trượt". Chiều còn lại — một ô vừa được sửa từ
   * trượt thành ĐẠT — cũng phải được dọn, nếu không hệ thống sẽ giữ mãi một tín hiệu và có
   * khi cả một Case dựng trên một con số đã biết là sai.
   *
   * Phân biệt then chốt của mục 9.4 nằm ở đây: nhập sai rồi sửa KHÁC với thi lại rồi tiến
   * bộ. Nên đường này KHÔNG ghi mốc "đã tiến bộ" nào cả — nó chỉ rút lại thứ không còn căn
   * cứ. Và Case đã có việc thật diễn ra thì không bị đụng tới, chỉ được nhắc xem lại.
   */
  /* N363: ô có điểm từ trước khi lộ trình kết thúc không rút tín hiệu / Case, kể cả khi lần này lưu ô KHÁC nhập lần đầu (N199). */
  reconcileCorrectedScores(p, attemptId, kqXet, thiLai, bu.size ? new Set([...(giu ?? []), ...bu]) : giu);
  return result;
}

const oGiuKhiDong = (a: any, rows: ScoreRow[]) => (luotLtDong(a) ? new Set(rows.filter((r) => oCoTruocKhiDong(a, r)).map((r) => r.skill as string)) : undefined);
/** Đợt 21: câu đọc xét SOS + đối soát tín hiệu theo điểm `rows` (đã ghi, hoặc điểm giả định của `docChoLuuDiem`). */
function docChoXetLuot(a: any, rows: ScoreRow[], result: AttemptResult, lich?: readonly SkillRow[]): (() => unknown)[] {
  const xet = oDuoiDatTrong(rows, result, oGiuKhiDong(a, rows));
  return [...docChoXetSos(a, result, [...xet.failing]), ...[xet.passing, xet.cleared].map((ds) => () => tinHieuConHieuLuc(a.id, ds)), () => oChamBu(a, rows, lich)];
}

/** Ô nhập điểm của lượt theo kết quả hiện tại: dưới kỳ vọng · đang đạt · trống. */
function oDuoiDatTrong(rows: ScoreRow[], result: AttemptResult, giu?: ReadonlySet<string>) {
  const entry = entryBandsOf(rows);
  const failing = new Set(failingEntrySkills(result.expectation, entry, result.boQua));
  /* Ô đã có điểm mà KHÔNG nằm trong danh sách dưới kỳ vọng = ô đang đạt. D7: ô môn đã bỏ không "đạt" — tín hiệu / Case cũ của nó giữ như lúc bỏ. */
  const boMon = boMonDaBo(result.boQua);
  const passing = ENTRY_SKILLS.filter((k) => (entry[k] ?? null) !== null && !failing.has(k) && !boMon.has(k) && !giu?.has(k)) as string[];
  /* PR-S3F #1: ô nay TRỐNG và không bị bỏ (Huỷ điểm / Thi lại xoá điểm) — tín hiệu dựng trên điểm đó cũng hết căn cứ. */
  const cleared = ENTRY_SKILLS.filter((k) => (entry[k] ?? null) === null && !result.skipped.includes(assessedSkillOf(k)) && !giu?.has(k)) as string[];
  return { failing, passing, cleared, boMon };
}

/**
 * Những ô nhập điểm nay đã ĐẠT kỳ vọng thì rút lại tín hiệu tương ứng, và xử lý Case đi kèm.
 *
 * Hai nhánh, đúng như mục 9.4:
 *
 *   · Case CHỈ có căn cứ từ con số vừa sửa  → rút khỏi danh sách đang xử lý với lý do rõ
 *     ràng, huỷ các phương án chưa ai làm, giữ nguyên toàn bộ lịch sử.
 *   · Case còn căn cứ khác (mốc từ đợt khác, quan sát, phương án đã chạy) → GIỮ, và báo
 *     người phụ trách xem lại xem có cần theo tiếp không. Không xoá việc đã diễn ra.
 */
function reconcileCorrectedScores(p: Principal, attemptId: number, result: AttemptResult, thiLai = false, giu?: ReadonlySet<string>) {
  const { passing, cleared, boMon } = oDuoiDatTrong(scoresOf(attemptId), result, giu);
  /* D11: tín hiệu chờ (`pending`) có từ trước của môn đã bỏ → thu hồi "Không còn học môn" (Case mở của môn đó `apMonDangKy` đã đóng). */
  withdrawSignalsNoLongerValid({ actorUserId: p.userId, attemptId, passingSkills: [...boMon], reason: SYSTEM_CLOSE_REASON_LABEL.khong_con_hoc_mon });
  reconcileCorrectedSignals(p, { attemptId, passingSkills: passing, passText: 'đạt kỳ vọng', clearedSkills: cleared, thiLai });
}

/** OV-13k: GV phụ trách Speaking của lớp — phân công kỹ năng speaking đang hiệu lực (cùng luật Nợ điểm / Lịch Test). */
export function gvPhuTrachS(classId: number | null, ngayXet = demoToday()): number | null {
  return classId ? phanCongDangHieuLuc([classId], ngayXet).get(`${classId}|speaking`)?.userId ?? null : null;
}

/** OV-13k: ghi "Nhận xét GV phụ trách" / sửa nhóm nguyên nhân ô S chấm chéo — GV phụ trách S của lớp, GVCN, Quản lý (làm thay). */
export function quyenPhuTrachS(p: Principal, classId: number | null): boolean {
  if (!classId) return false;
  return gvPhuTrachS(classId) === p.userId || isCoreTeacherOf(p, classId)
    || can(p, PERMISSIONS.SCORE_OVERRIDE, { classId }) || qlDiem(p, { classId });
}

/**
 * OV-13k → SV-NX-CASE (N8 ③): người chấm chéo (không phải GV phụ trách S) lưu ô S Mock có nhận xét mới → ô chờ (`cho_phu_trach_xem`): nhận xét KHÔNG tự
 * thành mô tả Case; GV phụ trách S có thông báo + việc "Xác nhận Case" khi em có Case S (`xacNhanCaseS` hạ cờ). GV phụ trách tự lưu nhận xét (hoặc lần lưu
 * này ghi người chấm = GV phụ trách — QL nhập hộ) → thành mô tả ngay (hạ cờ nếu đang chờ). `nguoiCham` = người chấm CHÍNH lần lưu này ghi (null = không ghi):
 * người chấm chéo sửa nhận xét của ô mà người chấm cũ là GV phụ trách vẫn phải chờ xác nhận.
 */
function baoPhuTrachS(p: Principal, a: any, comment: string | null, cu: string | null | undefined, nguoiCham: number | null) {
  if (luotLtChiXem(a)) return;   // N363: lượt của lộ trình đã kết thúc — chỉ ghi, không chuông, không việc Xác nhận Case
  if (!laChamCheo(a.kind, 'speaking') || !comment?.trim() || comment.trim() === (cu ?? '').trim()) return;
  const gv = gvPhuTrachS(a.class_id);
  const conn = db();
  if (!gv || gv === p.userId || gv === nguoiCham) {   // GV phụ trách tự chấm (hoặc được ghi là người chấm) — nhận xét của họ là mô tả, không chờ ai
    conn.prepare(`UPDATE assessment_scores SET cho_phu_trach_xem = 0 WHERE attempt_id = ? AND skill = 'speaking' AND cho_phu_trach_xem = 1`).run(a.id);
    return;
  }
  conn.prepare(`UPDATE assessment_scores SET cho_phu_trach_xem = 1 WHERE attempt_id = ? AND skill = 'speaking'`).run(a.id);
  const r = conn.prepare(`SELECT s.full_name, c.code FROM students s LEFT JOIN classes c ON c.id = ? WHERE s.id = ?`).get(a.class_id, a.student_id) as any;
  notify({ nhom: 'viec',
    userId: gv, kind: 'nhan_xet_speaking', title: `Nhận xét Speaking chấm chéo · ${r?.full_name ?? ''} · MT${a.attempt_no}`,
    body: [r?.code, `chấm bởi ${p.fullName}`].filter(Boolean).join(' · '),
    entityType: 'assessment_attempt', entityId: a.id, dedupKey: `nxs:${a.id}`, gop: `nxs:${a.class_id}:${a.attempt_no}`, duong: attemptHref({ id: a.id, kind: a.kind, classId: a.class_id }),
  });
  /* Việc quay lại (người chấm sửa nhận xét) → chuông chưa đọc lại, lên đầu (`notify` chỉ cập nhật chữ khi trùng khoá). */
  conn.prepare('UPDATE notifications SET read_at = NULL, created_at = ? WHERE user_id = ? AND dedup_key = ?').run(nowIso(), gv, `nxs:${a.id}`);
}

/** Đợt 39b: ô nhận xét MT có nhãn điền sẵn — bỏ nhãn chưa viết gì, chỉ có nhãn thì NULL (nhận xét thành mô tả Case MT). */
const gonNx = (x: string | null): string | null => (x && gonMau(x, MAU_MO_TA_CASE)) || null;

/**
 * OV-13k — "NHẬN XÉT GV PHỤ TRÁCH" + NHÓM NGUYÊN NHÂN của ô S Mock chấm chéo. Không đụng điểm, nhận xét người chấm, "Nhập bởi". Nhận xét không bắt
 * buộc (`null` / rỗng = xoá); nhóm cùng luật ô MT (thứ tự chọn, ≥ 1 khi dưới kỳ vọng). SV-NX-CASE: KHÔNG hạ cờ `cho_phu_trach_xem` — việc chỉ hết khi Xác nhận Case.
 * Nhật ký `score.nhan_xet_phu_trach`; Case MT nguyên nhân đồng bộ lại (`dongBoNguyenNhanMt`).
 */
export function luuNhanXetPhuTrach(p: Principal, attemptId: number, body: { nhanXetPhuTrach?: unknown; nhomNguyenNhan?: unknown; /** Đợt 71c: nhận xét lúc mở ô. */ nhanXetLucMo?: unknown }) {
  const conn = db();
  const a = loadAttempt(attemptId);
  if (!quyenPhuTrachS(p, a.class_id)) throw forbidden('Chỉ GV phụ trách Speaking của lớp, GVCN hoặc Head ghi được nhận xét GV phụ trách.');   // PR-27 A8: phạm vi trước kiểu bài
  if (!laChamCheo(a.kind, 'speaking')) throw badRequest('Chỉ bài Speaking Mock Test (chấm chéo) có nhận xét GV phụ trách.');
  const coNx = body.nhanXetPhuTrach !== undefined, coNhom = body.nhomNguyenNhan !== undefined;
  if (!coNx && !coNhom) throw badRequest('Không có gì để lưu.');
  /* N35: nhận xét MT ≤ 500 (thành mô tả Case); chữ cũ dài gửi lại nguyên văn thì giữ — chỉ đọc chữ cũ khi chữ mới đã vượt. */
  const nx = coNx ? kiemNhanXet(body.nhanXetPhuTrach, TRAN_CHU.nhanXetMt,
    () => (conn.prepare(`SELECT nhan_xet_phu_trach AS c FROM assessment_scores WHERE attempt_id = ? AND skill = 'speaking'`).get(attemptId) as any)?.c) : null;
  if (nx && 'loi' in nx) throw badRequest(nx.loi);
  /* CAU-HINH-CASE-SOS: nhóm ô đang có (Quản trị đã ẩn) vẫn giữ được. */
  const nhomKiem = coNhom ? kiemNhomNguyenNhan(body.nhomNguyenNhan, 'speaking', null, nhomCuaO(attemptId, 'speaking')) : null;
  if (nhomKiem && 'loi' in nhomKiem) throw badRequest(nhomKiem.loi);
  return tx(() => {
    /* RKC (N8 ③ không đòi điểm trước): GV phụ trách ghi nhận xét trước khi người chấm nhập điểm — chưa có dòng ô thì tạo dòng trống. */
    const docO = () => conn.prepare(`SELECT * FROM assessment_scores WHERE attempt_id = ? AND skill = 'speaking'`).get(attemptId) as ScoreRow | undefined;
    if (!docO()) conn.prepare(`INSERT INTO assessment_scores (attempt_id, skill) VALUES (?, 'speaking')`).run(attemptId);
    const cu = docO()!;
    const band = cu.band ?? null;
    const nhomGui = nhomKiem && 'gt' in nhomKiem ? nhomKiem.gt : undefined;
    const chu = coNx ? (nx && 'gt' in nx ? gonNx(nx.gt) : null) : cu.nhan_xet_phu_trach ?? null;
    if (coNx) kiemNhanXetTrung(p, attemptId, 'speaking', body.nhanXetLucMo, cu.nhan_xet_phu_trach, chu, demoToday(), 'nhanXetPhuTrach');
    const nhom = nhomSeLuu(a, { band, nhomGui, nhomCu: cu.nhom_nguyen_nhan });
    /* Lưu mà không đổi gì → người / lúc lưu và nhật ký giữ như cũ. */
    const doi = chu !== (cu.nhan_xet_phu_trach ?? null) || nhom !== (cu.nhom_nguyen_nhan ?? null);
    conn.prepare(`UPDATE assessment_scores SET nhan_xet_phu_trach = ?, nhom_nguyen_nhan = ?,
                         nhan_xet_phu_trach_by = ?, nhan_xet_phu_trach_at = ? WHERE id = ?`)
      .run(chu, nhom, doi ? p.userId : cu.nhan_xet_phu_trach_by ?? null, doi ? nowIso() : cu.nhan_xet_phu_trach_at ?? null, cu.id);
    if (doi) {
      writeAudit({
        actorUserId: p.userId, action: 'score.nhan_xet_phu_trach', entityType: 'assessment_attempt', entityId: attemptId, entityLabel: 'speaking',
        before: { nhanXetPhuTrach: cu.nhan_xet_phu_trach ?? null, nhom: cu.nhom_nguyen_nhan ?? null },
        after: { nhanXetPhuTrach: chu, nhom },
      });
    }
    dongBoNguyenNhanMt({ attemptId, skill: 'speaking' });
    return { score: conn.prepare(`SELECT * FROM assessment_scores WHERE id = ?`).get(cu.id) };
  });
}

/** Đợt 9: "Thi tuần" gửi lên → thứ Hai của tuần đó; không phải ngày / tuần chưa tới → 400. */
function kiemTuanThi(v: unknown, today: string): string {
  if (!isIsoDate(v)) throw badRequest('Tuần Test không hợp lệ.');
  const w = mondayOf(v);
  if (w > mondayOf(today)) throw badRequest('Tuần Test chưa tới — chọn tuần này trở về trước.');
  return w;
}

/** HOTFIX-2 (chủ SP 15/10): lệnh chỉ gồm nhận xét và / hoặc nhóm nguyên nhân. Route gửi đủ khoá (`undefined` khi không gửi) — chỉ xét khoá có giá trị. */
function chiNhanXetNhom(patch: ScorePatch): boolean {
  const khoa = Object.keys(patch).filter((k) => (patch as Record<string, unknown>)[k] !== undefined);
  return khoa.length > 0 && khoa.every((k) => k === 'nhanXet' || k === 'nhomNguyenNhan');
}

const dongDiem = (attemptId: number, skill: string) => db().prepare('SELECT * FROM assessment_scores WHERE attempt_id = ? AND skill = ?').get(attemptId, skill);

/**
 * Đợt 21 (N399): các câu đọc của một lần lưu điểm, gửi cùng `BEGIN` (sau khi đã giữ khoá ghi). Mỗi dòng là CHÍNH hàm mà lần lưu sẽ gọi — hàm có câu ghi thì
 * dừng ở câu ghi đầu tiên (`docKhiMo`, db.ts). Hàm lá liệt kê riêng để các câu đi cùng vòng. Khai thừa / thiếu không đổi kết quả, chỉ đổi số lượt mạng.
 */
function docChoLuuDiem(p: Principal, a: any, skill: string, hang: number | null, today: string): (() => unknown)[] {
  const id = a.id as number, conn = db();
  /* Chưa biết band mới sẽ dưới hay đạt kỳ vọng: khai cả hai (band 0 và 9). Tính trong hàm chạy thử — điểm cũ chỉ đọc sau `BEGIN`. */
  const xetThu = (band: number) => {
    const cu = scoresOf(id);
    const rows = [...cu.filter((r) => r.skill !== skill), { ...cu.find((r) => r.skill === skill), skill, band } as ScoreRow];
    return docChoXetLuot(a, rows, resultOf(a, rows, skipsOf(id)));
  };
  const xet = [0, 9].flatMap((band) => Array.from({ length: 7 }, (_, i) => () => xetThu(band)[i]?.()));   // 7 = số hàm nhiều nhất của `docChoXetLuot`
  return [
    ...xet, () => chupTruocLuu(conn, a), () => banMoCuaO(conn, id, [skill]), () => lopDangHocCua(conn, [id]),
    ...(isRawSkill(skill) ? [() => bandFromRaw(skill, 0)] : []),
    () => lamMoiDiemBanChup(conn, [id]), () => luotVaEm(id), () => scoresOf(id), () => skipsOf(id), () => loadSkillRows([id]), () => resultOf(a),
    () => dongBoNguyenNhanMt({ attemptId: id }), ...docChoCaseCuaO(p, a, skill), () => a.class_id && phanCongDangHieuLuc([a.class_id], today),
    () => hvCuaMoc([id], []), () => dienMocQuyChe({ studentIds: [a.student_id] }),
    ...(hang ? [() => hangLuoiFt(p, id, hang, today), () => loadBundle([id]), () => dotHoanTat(id, today), () => tuanVangCu([id]), () => laMtMoiNhatCuaEm([id]), () => pendingMove(id, skill), () => giaoCham()] : []),
    ...docChoSoNghiaVu(id, a.student_id),
  ];
}

/** Đợt 28a: các câu đọc của phần tự chạy trước COMMIT sau một lần đổi lịch (mốc PA quy chế, sổ nghĩa vụ). */
export const docChoSoSauLich = (a: { id: number; student_id: number; class_id: number | null }, skills: readonly string[], today: string): (() => unknown)[] => [
  () => hvCuaMoc([a.id], []), () => dienMocQuyChe({ studentIds: [a.student_id] }), () => a.class_id && phanCongDangHieuLuc([a.class_id], today), () => giaoCham(),
  () => loadSkillRows([a.id]), ...skills.map((s) => () => pendingMove(a.id, s)), ...docChoSoNghiaVu(a.id, a.student_id),
];

/** Đợt 21 (N399): cả lần lưu đi giao dịch gộp (`ghiGop`, db.ts) — Turso nhận nhiều câu mỗi lượt mạng; luật và câu ghi ở `luuDiem`. */
export const saveScore = (...a: Parameters<typeof luuDiem>): ReturnType<typeof luuDiem> => ghiGop(() => luuDiem(...a));
function luuDiem(
  p: Principal, attemptId: number, skill: string, patch: ScorePatch, today: string = demoToday(),
  /** PR-BV: `thiLai` — ô xoá để THI LẠI (Case đóng theo không mở lại khi nhập điểm mới). Chỉ `keHoach.thiLai` truyền.
   */
  o: {
    thiLai?: boolean;
    /** TOC-PUT: lưới đang mở (`GET /classes/:id/cham` của lớp này) — trả kèm `hang` (hàng vừa lưu, `hangLuoiFt`) để web thay hàng, khỏi tải lại lưới. */
    hang?: number | null;
    /** Đợt 9: lượt gọi trong của `luuCoHoanTacHuy` — đã chụp để Hoàn tác. */
    daChup?: boolean;
    /** Đợt 35d: xoá nhiều ô một lần (`xoaDiemCua`) — nơi gọi tự `refreshOutcome` sau ô cuối. */
    xetSau?: boolean;
    /** Đợt 63c: người dùng xoá trắng ô (đường của web) → trả kèm Hoàn tác. Hàm khác gọi xoá điểm giữa chừng (Ghi vắng, Xoá kỹ năng) có Hoàn tác riêng. */
    hoanTacXoa?: boolean;
  } = {},
) {
  const conn = db();
  /* Đợt 21: các câu đọc vốn đứng trước giao dịch — gửi một lượt. */
  docTruocGhi([() => luotVaEm(attemptId), () => dotHoanTat(attemptId, today), () => diemGon([attemptId]), () => ensureSkillRows(attemptId), () => giaoCham(),
    () => { const r = ensureSkillRows(attemptId).find((x) => x.skill === assessedSkillOf(skill)); return r && (r.week_start ?? '9') > mondayOf(today) && dauDaChot(attemptId, skill); },
    () => scoresOf(attemptId)]);   // `chamBuBaiCu`
  let a = luotVaEm(attemptId);
  if (!a) throw notFound('Không tìm thấy lượt Mock Test');
  if (!(ENTRY_SKILLS as readonly string[]).includes(skill)) throw badRequest('Kỹ năng không hợp lệ.');
  if (a.status === 'cancelled') { moLaiLuotNeuHuy(p, a); a = luotVaEm(attemptId); }   // RKC: hỏi rồi khôi phục lượt, lưu tiếp
  const ltCu = luotLtChiXem(a);   // N363: lượt của lộ trình đã kết thúc — chỉ ghi điểm + nhật ký, không tự dời tuần, không chuông, không Case
  const buCu = chamBuBaiCu(a, [skill], today);   // N484: chỉ không tín hiệu / Case; tuần, chuông như thường
  /* T19: có ghi một giá trị điểm (không phải xoá) → kỹ năng phải tới tuần thi (kiểm dưới). */
  const ghiDiem = (patch.rawScore !== undefined && patch.rawScore !== null) || (patch.band !== undefined && patch.band !== null)
    || (Array.isArray(patch.criteria) && patch.criteria.some((v) => v !== null && v !== undefined && (v as unknown) !== ''));
  const xoaTrang = !!o.hoanTacXoa && !ghiDiem && (patch.rawScore !== undefined || patch.band !== undefined || patch.criteria !== undefined);
  /*
   * HOTFIX-2 (chủ SP 15/10: "không chặn cứng người đúng nhiệm vụ dù đã lâu"): lệnh chỉ nhận xét / nhóm — GV đúng kỹ năng (cả GV Speaking
   * chấm chéo), GVCN, Quản lý sửa MỌI LÚC: sau hoàn tất, cả khi lớp đã kết thúc. Kiểm nhập vẫn đủ (`luuNhanXet`); kèm điểm → luật dưới như cũ.
   */
  const nxMoiLuc = chiNhanXetNhom(patch) && !!a.class_id
    && (!!scoreEditPath(p, a.class_id, skill, { lich_su: a.lich_su ?? 0, kind: a.kind, id: a.id, chamBu: true }) || isCoreTeacherOf(p, a.class_id));
  /* RKC (mở Q-B1 "lớp đã kết thúc chỉ QL sửa điểm"): GV đúng môn sửa / xoá / "-" như lớp đang chạy (nhật ký thường); Quản lý đi đường `override`. */
  const lopKetThuc = nxMoiLuc ? laLopKetThuc(a.class_id) : kiemLopKetThuc(p, a.class_id);
  /*
   * T23 · N38 L3: MT cũ CỦA KỸ NĂNG (tuần thi cách ≥ 2 tuần) nhận "-" = em không dự thi kỹ năng đó (`no_show_cu`) — không tính lần vắng, không tự
   * dời, không Case / thẻ / chuông; ô không còn đếm "còn trống" (nhánh "-" bên dưới).
   */
  /*
   * DẤU "-" CỦA LỚP THƯỜNG ĐI CỬA KHÁC (C08, chốt 21/09/2026 đêm). Ở lớp thường, "-" không phải lời khai chờ chốt
   * Chủ nhật như Fast Track mà là một lần DỜI LỊCH: môn đó sang tuần sau ngay. Luật ấy nằm ở `normal/regular.ts`
   * (`reportRegularNoShow`), cùng chỗ với bảng điểm lớp thường — nên ở đây chỉ chỉ đường, không dựng luật thứ hai.
   */
  if (patch.noShow !== undefined && scoringModeOf(a) === 'ratio') {
    throw badRequest('Bài của lớp thường ghi dấu "-" ở bảng điểm lớp thường — ở đó môn được ghi "-" tự dời sang tuần sau.');
  }

  /* PR-BV: xoá "-" ĐÃ CHỐT (Mock) = trả như trước khi gõ — quyền / khung riêng (`duocGoDau`), đi trước chặn vắng / huỷ bên dưới. */
  if (patch.noShow === false) {
    const dau = dauDaChot(attemptId, skill);
    if (dau) {
      const { dao, ...r } = luuCoHoanTacHuy(conn, p, attemptId, assessedSkillOf(skill), () => goVangDaChot(p, attemptId, skill, dau, today), LOAI_BO_VANG);
      return { ...r, goVang: { ...r.goVang, dao } };   // Đợt 45: Hoàn tác của web = đảo đúng lần gỡ này
    }
  }
  /*
   * LUAT-34 (Luật 3, thay R11 23/09): "Đủ điểm" (hết Chủ nhật tuần bắt buộc muộn nhất / MT cũ 7 ngày sau lần nhập cuối) chỉ còn là TRẠNG THÁI —
   * GVBM đúng ô sửa / xoá điểm mọi lúc qua đường của mình; nhật ký ghi `sauHoanTat`. Lớp đã kết thúc vẫn chỉ Quản lý (`kiemLopKetThuc`, Q-B1 ①).
   */
  const hoanTat = dotHoanTat(attemptId, today);
  let path = a.class_id ? scoreEditPath(p, a.class_id, skill, { lich_su: a.lich_su ?? 0, kind: a.kind, id: a.id, chamBu: patch.noShow === undefined }) : null;
  if (!path && !nxMoiLuc) {
    require_(p, PERMISSIONS.SCORE_EDIT, { classId: a.class_id, studentId: a.student_id, skill, attemptId: a.id }, CHU_CHAN_NHAP_DIEM(p));
  }
  if (lopKetThuc) path = 'override';
  const assessed = assessedSkillOf(skill);
  let scheduleRow = ensureSkillRows(attemptId).find((r) => r.skill === assessed)!;
  if (!scheduleRow?.required) {   // không có dòng: lượt của chương trình không có kỹ năng này (Pre FOU chỉ `tong_hop`)
    throw loi(400, 'Kỹ năng {x} không nằm trong phạm vi yêu cầu của đợt này.', { x: tenMon(null, assessed) });
  }
  if (scheduleRow.bo_task === skill) throw loi(400, 'HV không học {o} — ô này không nhập điểm (Writing = task HV học).', { o: ENTRY_SKILL_SHORT[skill as EntrySkill] });   // P8 (N13)
  /*
   * PHẦN ĐÃ HUỶ (vắng 2 lần) / ĐÃ XÁC NHẬN VẮNG (mục 10.6). RKC (chủ SP 07/11, thay "sửa trạng thái trước rồi mới nhập"): NHẬP ĐIỂM = em đã làm
   * bài — hỏi một câu rồi đổi trạng thái thi sang "đã làm bài" (`ghiSitStatus`, nhật ký lịch) TRONG giao dịch lưu điểm (kiểm điểm hỏng → không đổi
   * gì). Nhận xét lưu thẳng; "-" vào phần đã vắng / huỷ không có nghĩa → câu chỉ đường.
   */
  const sitChan = scheduleRow.sit_status === 'cancelled' || scheduleRow.sit_status === 'absent';
  /* NHAP-DIEM-a (chủ SP 14/11, đặc tả 6b): gõ điểm đè "-" ĐÃ CHỐT khi tuần đã dời tới CHƯA TỚI = sửa "-" nhầm → Bỏ vắng (`goVangDaChot`: về tuần
     gốc, trừ một lần vắng) rồi lưu, cùng MỘT lần lưu. Tuần dời tới đã tới = em thi bù → giữ tuần mới + lần vắng (BV V6). Kỹ năng vắng / "Đã huỷ"
     (huỷ tay hay vắng 2 lần) mà nhập điểm = em đã làm bài — không hỏi (thay câu hỏi RKC 07/11). */
  const dauChot = ghiDiem && !ltCu && (!scheduleRow.week_start || scheduleRow.week_start.slice(0, 10) > mondayOf(today)) ? dauDaChot(attemptId, skill) : null;
  /* CV-SUA-1011 (chủ SP 10/11): "-" ở task Writing kia đã ghi luôn ô này và chốt (vắng / huỷ / dời sang tuần sau) — gõ lại "-" ở ô này
     (hai ô cùng lô, hai thẻ) là vô hại: không hỏi dời, không lỗi. NHAP-DIEM-a: mọi kỹ năng — gõ lại "-" vào ô "-" đã chốt (đã dời sang tuần chưa tới /
     đã huỷ) không được thành "-" sớm (tự dời về rồi vắng thêm một lần). */
  if (patch.noShow === true && (sitChan || (scheduleRow.week_start ?? '').slice(0, 10) > mondayOf(today))) {
    const dau = dauDaChot(attemptId, skill);
    /* Đợt 61 ý 47: chỉ lần gửi lặp ngay sau khi ghi (ô W kia, bấm đúp) là vô hại; ngoài ra không ghi gì thì nói rõ, không trả như đã ghi (Hoàn tác của web từng gỡ mất lần vắng trước). */
    if (dau && duocHoanTacVang(dau.no_show_at, Date.now())) { const fresh = conn.prepare('SELECT * FROM assessment_attempts WHERE id = ?').get(attemptId) as any; return { score: dau, result: resultOf(fresh), attemptStatus: fresh.status, lapVang: true }; }
    if (dau && !sitChan) throw loi(400, CAU_DA_DOI_VANG, { x: tenMon(null, assessed), tuan: tuanLich(scheduleRow.week_start!, today) });
  }
  /* Đợt 9 (GV báo 18/12): phần đã huỷ mà nhập điểm → phần thi về đúng tuần HV thi (hạn chấm theo tuần đó), không nằm lại tuần đã huỷ. */
  /* N363: lộ trình đã kết thúc — chỉ Head / Quản trị đổi tuần; GV, GVCN lưu điểm ở tuần đang xếp. */
  /* N484: ô "chưa chấm" (quá 30 ngày) giữ tuần thi cũ, không nhận "Thi tuần"; kèm Hoàn tác trả lại đúng dấu — người chấm bù hết quyền ở ô ngay khi có điểm. */
  const boChuaCham = ghiDiem && scheduleRow.sit_status === 'cancelled' && !daHuyThat(scheduleRow);
  const tuanThi = ghiDiem && daHuyThat(scheduleRow) && patch.tuanThi != null && !(ltCu && khoaLtDong(p, a)) ? kiemTuanThi(patch.tuanThi, today) : null;
  if ((tuanThi || boChuaCham) && !o.daChup) return luuCoHoanTacHuy(conn, p, attemptId, assessed, (): any => saveScore(p, attemptId, skill, patch, today, { ...o, daChup: true }));
  if (sitChan && patch.noShow !== undefined) {
    throw loi(400, '{x} đã ghi vắng / đã huỷ — muốn thi lại thì chọn tuần ở hộp lịch.', { x: tenMon(null, assessed) });
  }

  /*
   * PR-HSM — NHẬN XÉT / GV CHẤM đi cùng đường này (một route, một hàm) và đã qua đủ kiểm quyền, hoàn tất, huỷ, vắng ở trên.
   * Chỉ gửi hai trường đó → nhánh riêng, TRƯỚC nhánh "-" và nhánh điểm (không ghi đè `entered_by`, không `refreshOutcome`).
   */
  const coNhanXet = patch.nhanXet !== undefined, coGvCham = patch.gvCham !== undefined;
  if (coGvCham && skill !== 'speaking') throw badRequest('Chỉ Speaking có GV chấm.');
  const nx = coNhanXet ? kiemNhanXet(patch.nhanXet, TRAN_CHU.nhanXetMt,   // N35 — như nhận xét GV phụ trách
    () => (conn.prepare('SELECT comment AS c FROM assessment_scores WHERE attempt_id = ? AND skill = ?').get(attemptId, skill) as any)?.c) : null;
  if (nx && 'loi' in nx) throw badRequest(nx.loi);
  const nxGt = nx && 'gt' in nx ? gonNx(nx.gt) : undefined;
  /* PR-S4F #10: xoá GV chấm phải gửi `null` rõ — false / 0 / "" là dữ liệu hỏng, không hiểu thành "xoá". */
  if (coGvCham && patch.gvCham !== null && (typeof patch.gvCham !== 'object' || Array.isArray(patch.gvCham))) {
    throw badRequest('GV chấm không hợp lệ — gửi người chấm, hoặc null để xoá.');
  }
  const gv = coGvCham ? (patch.gvCham ? gvChamHopLe(p, patch.gvCham, laChamCheo(a.kind, skill)) : null) : undefined;
  const coNhom = patch.nhomNguyenNhan !== undefined;
  const nhomKiem = coNhom ? kiemNhomNguyenNhan(patch.nhomNguyenNhan, skill, null, nhomCuaO(attemptId, skill)) : null;   // CAU-HINH-CASE-SOS: giữ nhóm đã ẩn
  if (nhomKiem && 'loi' in nhomKiem) throw badRequest(nhomKiem.loi);
  const nhomGui = nhomKiem && 'gt' in nhomKiem ? nhomKiem.gt : undefined;
  const chiNhanXet = (coNhanXet || coGvCham || coNhom) && patch.rawScore === undefined && patch.band === undefined && patch.rawTotal === undefined
    && patch.criteria === undefined && patch.noShow === undefined && patch.resultDate === undefined && patch.note === undefined;
  if (chiNhanXet) return tx(() => luuNhanXet(p, a, skill, nxGt, gv, nhomGui, patch.nhanXetLucMo, today));

  docKhiMo([...docChoLuuDiem(p, a, skill, o.hang ?? null, today),
    ...(ghiDiem && !ltCu && doiVeTuanNayNeuChua(p, a, scheduleRow, today) ? [...docChoDoiVeTuan(attemptId, assessed, mondayOf(today), today), () => dongDiem(attemptId, skill)] : [])]);
  return tx(() => {
    /* N539 ⑦: chụp mọi dòng của HV TRƯỚC mọi ghi — Hoàn tác trả cả Case, PA, SOS, tin của lần lưu (`hoanTacDiem.ts`). `daChup`: đường ngoài đã chụp. */
    const chup = (ghiDiem || xoaTrang) && !o.thiLai && !o.daChup ? chupTruocLuu(conn, a) : null;
    const sosTruoc = chup && xoaTrang ? resultOf(a) : null;   // Đợt 63c: xoá điểm làm SOS hết chốt (N541) thì web nói rõ
    /* Rà chặn cứng ⑤: việc máy TỰ làm kèm lần lưu (bỏ vắng / bỏ huỷ / dời tuần) trả về `tuDong` — web báo tại ô, không lặng lẽ. */
    const tuDong: { boVang?: true; boHuy?: true; /** N484 */ chamBu?: true; tuan?: string; giuTuan?: string; trungTuan?: string; trungMt?: string } = {};
    /* N239: tuần máy tự đặt khi lưu điểm (ba việc dưới) không bao giờ bị chặn vì thứ tự MT — `khongChanThuTu`. */
    if (dauChot) { khongChanThuTu(() => goVangDaChot(p, attemptId, skill, dauChot, today)); scheduleRow = ensureSkillRows(attemptId).find((r) => r.skill === assessed)!; tuDong.boVang = true; }
    const sitTruoc = scheduleRow.sit_status;
    if (ghiDiem && (scheduleRow.sit_status === 'cancelled' || scheduleRow.sit_status === 'absent')) {
      if (boChuaCham) tuDong.chamBu = true; else if (scheduleRow.sit_status === 'cancelled') tuDong.boHuy = true; else tuDong.boVang = true;
      khongChanThuTu(() => ghiSitStatus(p, attemptId, scheduleRow, 'sat', 'Nhập điểm'));
      scheduleRow = { ...scheduleRow, sit_status: 'sat' };
    }
    /* NHAP-DIEM-a: chưa tới tuần thi → tự dời về tuần này, không hỏi (`doiVeTuanNayNeuChua`; N130 trùng lượt MT → chặn). */
    const doiTuan = ghiDiem && (!ltCu || tuanThi) ? doiVeTuanNayNeuChua(p, a, scheduleRow, today, tuanThi) : null;
    const kqDoi = doiTuan ? khongChanThuTu(doiTuan) : undefined;
    if (kqDoi?.tuan) { tuDong.tuan = kqDoi.tuan; scheduleRow = ensureSkillRows(attemptId).find((r) => r.skill === assessed)!; }
    if (kqDoi?.giuTuan) Object.assign(tuDong, kqDoi);   // N130: tuần này (hoặc "Thi tuần" đã chọn) đã có MT khác — điểm lưu ở tuần đang xếp
    /* PR-21b: chưa ghi gì từ lúc chụp (không bỏ vắng / bỏ huỷ / dời tuần) → ô = dòng vừa chụp, khỏi đọc lại. */
    const daGhiTuChup = !!dauChot || sitTruoc === 'cancelled' || sitTruoc === 'absent' || kqDoi !== undefined;
    const chupO = chup && !daGhiTuChup ? [...chup.bang.get('assessment_scores')!.values()].find((d) => d.skill === skill) : undefined;
    let existing = (chup && !daGhiTuChup ? chupO && (({ __r: _r, ...o }) => o)(chupO as any)
      : dongDiem(attemptId, skill)) as ScoreRow | undefined;
    const before = existing ? { ...existing } : null;
    /* Chấm trùng: trong giao dịch (đọc ô = ghi ô) — điểm hay "-" đè điểm người khác vừa nhập → hỏi; Giữ = cuộn lại sạch. */
    if (nxGt !== undefined) kiemNhanXetTrung(p, attemptId, skill, patch.nhanXetLucMo, existing?.comment, nxGt, today);
    if (patch.noShow === true) {
      /* Task Writing kia đang có điểm cũng bị cất (vòng CV-SUA-1011 dưới) → hỏi chung một câu. */
      const kia = existing?.no_show_period_id != null && existing.no_show_period_id === scheduleRow.planned_period_id ? []
        : entrySkillsOf(assessed).filter((x) => x !== skill && x !== scheduleRow.bo_task).map((k) => ({ o: dongDiem(attemptId, k) as any, lucMo: patch.diemLucMoKia?.[k], skill: k as string })).filter(({ o }) => o && (o.band !== null || o.raw_score !== null));
      /* Đợt 85: không được xoá điểm task kia thì nói ngay, không hỏi "vẫn ghi vắng?" rồi mới từ chối. */
      for (const k of kia) if (!(a.class_id && scoreEditPath(p, a.class_id, k.skill, { lich_su: a.lich_su ?? 0, kind: a.kind, id: a.id, chamBu: true }))
        && !can(p, PERMISSIONS.SCORE_EDIT, { classId: a.class_id, studentId: a.student_id, skill: k.skill, attemptId: a.id })) throw loiVangTaskKia(k.skill);   // cùng hai lối của `saveScore` xoá điểm dưới
      const ca = [...(existing ? [{ o: existing as any, lucMo: patch.diemLucMo, skill: skill as string }] : []), ...kia];
      kiemTrungVangMt(p, attemptId, ca.sort((a, b) => (a.skill < b.skill ? -1 : 1)), today);
    } else if (existing) kiemTrungMt(p, existing, patch.diemLucMo, attemptId, skill, today);

    /*
     * DẤU '-' — một lệnh, không phải một điểm (PR-G). Trả về NGAY, không đụng tới điểm hay bài khác:
     * '-' ở W1 không xoá điểm W2 hay S, không tạo điểm 0, và không kéo theo tính toán band (W2 trống nhận cùng dấu — CV-SUA-1011).
     */
    if (patch.noShow !== undefined) {
      const hasOfficial = (existing?.band ?? null) !== null || (existing?.raw_score ?? null) !== null;
      const done = () => {
        refreshOutcome(p, attemptId, false, ltCu || buCu || (luotLtDong(a) && oCoTruocKhiDong(a, existing)));   // OV-1c: "-" / Vắng / Không dự thi / gỡ "-" có thể làm lượt chốt (hoặc hết chốt)
        const fresh = conn.prepare('SELECT * FROM assessment_attempts WHERE id = ?').get(attemptId) as any;
        return {
          score: conn.prepare('SELECT * FROM assessment_scores WHERE attempt_id = ? AND skill = ?').get(attemptId, skill),
          result: resultOf(fresh), attemptStatus: fresh.status,
        };
      };
      if (patch.noShow === true) {
        let daCat = hasOfficial;   // NHAP-DIEM-b: có điểm bị cất (ô này / task Writing kia) → web: Hoàn tác = Khôi phục
        if (hasOfficial) {
          /* NHAP-DIEM-a (thay hỏi RKC-B): "-" vào ô đã có điểm → cất điểm ("Khôi phục" một bấm, `catDiemO`) rồi ghi "-"; web báo kèm Hoàn tác. */
          saveScore(p, attemptId, skill, { rawScore: null, criteria: [null, null, null, null], lyDo: 'Ghi vắng' }, today);
          existing = conn.prepare('SELECT * FROM assessment_scores WHERE attempt_id = ? AND skill = ?').get(attemptId, skill) as ScoreRow | undefined;
        }
        if (!scheduleRow.planned_period_id || !scheduleRow.week_end) {
          throw loi(400, '{assessed} chưa có tuần Test nên chưa báo "không có bài" được — xếp tuần ở hộp lịch của ô trước.', { assessed });   // rà chặn cứng ⑩
        }
        /* Báo lại cùng một tuần là VÔ HẠI: không đổi gì, và không biến một dấu báo đúng hạn thành báo muộn. */
        if (existing?.no_show_period_id === scheduleRow.planned_period_id) return { ...done(), lapVang: true };
        /*
         * OV-1b (đặc tả 3.3): "-" CÓ TÁC DỤNG NGAY, không chờ hết Chủ nhật. N38 (`chuyenVang`, một luật cho mọi lối "-"):
         *   · MT cũ CỦA KỸ NĂNG (`laMtCuKyNang`, cả lượt `lich_su`) → Không dự thi (`no_show_cu`): không dời, không đếm, không chuông.
         *   · Còn lại (trong tuần thi HOẶC ghi muộn) → đủ mọi ô của buổi "-" (Writing: task kia "-" hoặc có điểm) thì chốt vắng ngay:
         *     lần 1 dời tuần sau TUẦN THI (vướng lượt khác vẫn dời, cảnh báo), lần 2 huỷ. Không thẻ.
         *   Chủ SP 14/11: MỌI Test trong khung cần chấm, KỂ CẢ MT0, theo cùng luật này (trước: MT0 ghi muộn → Không dự thi, trong tuần treo chờ).
         *   Lớp thường đi `reportRegularNoShow` (trên).
         * Ô `sat` mà không ô nào của buổi có điểm (điểm đã xoá — ca thật 09/10) vẫn nhận "-" như ô chưa thi.
         */
        /* NHAP-DIEM-a (PTA 14/11, thay RKC "dời về tuần này"): "-" TRƯỚC tuần thi = báo trước em vắng — ghi cho ĐÚNG tuần Test đó, xử lý theo N38
           (lần 1 dời tuần sau tuần Test, lần 2 huỷ); KHÔNG kéo bài về tuần này (tự dời chỉ khi nhập ĐIỂM sớm). */
        if (!scheduleRow.week_end || !scheduleRow.planned_period_id) throw loi(400, '{assessed} chưa có tuần Test nên chưa báo "không có bài" được — xếp tuần ở hộp lịch của ô trước.', { assessed });
        const late = today > scheduleRow.week_end.slice(0, 10);
        /* RKC: lớp đã kết thúc (không còn tuần để dời) → "-" = Không dự thi, như MT cũ. */
        const cu = (ltCu || laLopKetThuc(a.class_id) || laMtCuKyNang(scheduleRow.week_start ?? scheduleRow.week_end, today)) ? 1 : 0;
        const now = nowIso();
        if (existing) {
          conn
            .prepare(
              `UPDATE assessment_scores SET no_show_period_id = ?, no_show_by = ?, no_show_at = ?,
                      no_show_late = ?, no_show_settled_at = ?, no_show_cu = ? WHERE id = ?`,
            )
            .run(scheduleRow.planned_period_id, p.userId, now, late ? 1 : 0, cu ? now : null, cu, existing.id);
        } else {
          /* Cố ý KHÔNG ghi entered_by: người báo "không có bài" chưa nhập điểm nào (MT-P09). */
          conn
            .prepare(
              `INSERT INTO assessment_scores (attempt_id, skill, no_show_period_id, no_show_by, no_show_at, no_show_late, no_show_settled_at, no_show_cu)
               VALUES (?,?,?,?,?,?,?,?)`,
            )
            .run(attemptId, skill, scheduleRow.planned_period_id, p.userId, now, late ? 1 : 0, cu ? now : null, cu);
        }
        writeAudit({
          actorUserId: p.userId, action: 'score.no_show', entityType: 'assessment_attempt', entityId: attemptId,
          entityLabel: skill, before, after: { noShow: true, week: scheduleRow.period_code, late, khongDuThi: !!cu },
        });
        /*
         * CV-SUA-1011 (chủ SP 10/11: "nhập '-' ở kĩ năng W thì cả 2 W đều bị coi là vắng"): "-" ở MỘT task Writing = CẢ buổi Writing vắng — task kia
         * (em có học) nhận cùng dấu, rồi chốt (dời / huỷ) hoặc Không dự thi như một. Task kia đã có điểm → hỏi rồi huỷ điểm đó (cất, Khôi phục điểm được —
         * như "Báo vắng"), không để một W điểm một W vắng / huỷ. Thay "W1 '-' một mình chờ ô kia" (OV-1b) và "task kia có điểm → dời cả W, điểm đi theo" (LUAT-34).
         */
        for (const k of entrySkillsOf(assessed).filter((x) => x !== skill && x !== scheduleRow.bo_task)) {
          let kia = conn.prepare('SELECT * FROM assessment_scores WHERE attempt_id = ? AND skill = ?').get(attemptId, k) as ScoreRow | undefined;
          if (kia && (kia.band !== null || kia.raw_score !== null)) {
            daCat = true;
            try {
              saveScore(p, attemptId, k, { rawScore: null, criteria: [null, null, null, null], lyDo: 'Ghi vắng cả Writing' }, today);
            } catch (e) {
              if ((e as any)?.status === 403) throw loiVangTaskKia(k);
              throw e;
            }
            kia = conn.prepare('SELECT * FROM assessment_scores WHERE attempt_id = ? AND skill = ?').get(attemptId, k) as ScoreRow | undefined;
          }
          /* W-LECH: dấu cùng tuần của task kia giữ nguyên — trừ khi lần này là Không dự thi mà dấu kia chưa (ca lệch cũ: W kia "-" chưa chốt) → cả hai Không dự thi. */
          if (kia?.no_show_period_id === scheduleRow.planned_period_id && (!cu || kia.no_show_cu)) continue;
          if (kia?.no_show_period_id === scheduleRow.planned_period_id) {
            /* nâng lên Không dự thi: giữ người / giờ / báo muộn của dấu gốc */
            conn.prepare('UPDATE assessment_scores SET no_show_settled_at = ?, no_show_cu = 1 WHERE id = ?').run(now, kia.id);
          } else if (kia) {
            conn.prepare(`UPDATE assessment_scores SET no_show_period_id = ?, no_show_by = ?, no_show_at = ?, no_show_late = ?, no_show_settled_at = ?, no_show_cu = ? WHERE id = ?`)
              .run(scheduleRow.planned_period_id, p.userId, now, late ? 1 : 0, cu ? now : null, cu, kia.id);
          } else {
            conn.prepare(`INSERT INTO assessment_scores (attempt_id, skill, no_show_period_id, no_show_by, no_show_at, no_show_late, no_show_settled_at, no_show_cu)
               VALUES (?,?,?,?,?,?,?,?)`).run(attemptId, k, scheduleRow.planned_period_id, p.userId, now, late ? 1 : 0, cu ? now : null, cu);
          }
          writeAudit({
            actorUserId: p.userId, action: 'score.no_show', entityType: 'assessment_attempt', entityId: attemptId,
            entityLabel: k, before: kia ? { ...kia } : null, after: { noShow: true, week: scheduleRow.period_code, late, khongDuThi: !!cu, theo: skill },
          });
        }
        const chot = !cu ? chotVangNgay(conn, p, a, scheduleRow, today) : false;
        /* OV-11a (CA3-1): hậu quả thật của lần ghi — web nói đúng ("· dời W4 SEP" / "· huỷ (vắng 2 lần)" / "Không dự thi"). */
        const sau = ensureSkillRows(attemptId).find((r) => r.skill === assessed)!;
        const vang: KetQuaVang = cu ? { kq: 'khong-du-thi' }
          : sau.sit_status === 'cancelled' ? { kq: 'huy' }
          : sau.planned_period_id !== scheduleRow.planned_period_id
            ? { kq: 'doi', tuanMoi: sau.week_start ? tuanLich(sau.week_start, today) : null, canhBao: chot ? chot.canhBao : null }
          : { kq: 'cho-o-kia' };
        return { ...done(), vang, ...(daCat ? { daCat: true } : {}) };
      }
      /* patch.noShow === false: gỡ dấu chưa chốt / Không dự thi. Vắng đã chốt đi `goVangDaChot` (trên). */
      if (!existing?.no_show_period_id) return done();
      /* CV-SUA-1011: gỡ "-" ở một task Writing gỡ luôn dấu cùng tuần (chưa chốt / Không dự thi) của task kia — một thao tác (vắng đã chốt: `goVangDaChot` gỡ cả buổi). */
      const kia = conn.prepare(
        `SELECT * FROM assessment_scores WHERE attempt_id = ? AND skill IN (${entrySkillsOf(assessed).map(() => '?').join(',')}) AND skill != ?
            AND no_show_period_id = ? AND (no_show_settled_at IS NULL OR no_show_cu = 1)`,
      ).all(attemptId, ...entrySkillsOf(assessed), skill, existing.no_show_period_id) as ScoreRow[];
      for (const r of [existing, ...kia]) {
        conn
          .prepare(
            `UPDATE assessment_scores SET no_show_period_id = NULL, no_show_by = NULL, no_show_at = NULL,
                    no_show_late = 0, no_show_settled_at = NULL, no_show_cu = 0 WHERE id = ?`,
          )
          .run(r.id);
        writeAudit({
          actorUserId: p.userId, action: 'score.no_show_cleared', entityType: 'assessment_attempt', entityId: attemptId,
          entityLabel: r.skill, before: r === existing ? before : { ...r }, after: { noShow: false, ...(r === existing ? {} : { theo: skill }) },
        });
      }
      /* KIEM-TAY-1011 (3): gỡ "Không dự thi" — web báo "Đã bỏ vắng · Hoàn tác" như ô vắng đã chốt (dấu chưa chốt: chỉ "✓ Đã lưu"). */
      return existing.no_show_cu ? { ...done(), boKhongDuThi: true } : done();
    }

    const resultDate = patch.resultDate !== undefined ? patch.resultDate : existing?.result_date ?? null;
    if (resultDate && !isIsoDate(resultDate)) throw badRequest('Ngày có kết quả không hợp lệ.');
    /* PR-Dọn (quét #19): ngày có kết quả MỚI gửi lên không được ở tương lai (theo ngày nghiệp vụ). */
    if (patch.resultDate && patch.resultDate > demoToday()) throw badRequest('Ngày có kết quả không được ở tương lai.');
    chuTuDo(patch.note, 'Ghi chú', 2000);   // PR-Dọn (Q4, quét #24)

    let raw: number | null = existing?.raw_score ?? null;
    let total: number | null = existing?.raw_total ?? null;
    let crit: (number | null)[] = [existing?.c1 ?? null, existing?.c2 ?? null, existing?.c3 ?? null, existing?.c4 ?? null];
    let band: number | null = existing?.band ?? null;

    /* T10 (PR-MTa): band trực tiếp — bậc 0.5 trong 0..9; không gửi cùng số câu / tiêu chí có giá trị. */
    /* RA-LOI-0711g: `band: null` (ô Band trống) kèm tiêu chí có số = chỉ tiêu chí — không đi nhánh band (từng xoá trắng cả ô mà trả 200). */
    const bandTrongKemTieuChi = patch.band === null && Array.isArray(patch.criteria) && patch.criteria.some((v: unknown) => v != null && v !== '');
    const coBand = patch.band !== undefined && !bandTrongKemTieuChi;
    if (coBand && patch.band !== null) { const loi = kiemBand(patch.band); if (loi) throw badRequest(loi); }
    if (coBand && isRawSkill(skill) && patch.rawScore !== undefined) throw badRequest('Nhập số câu hoặc band, không cả hai.');
    /* BAND-THANG (thay OV-4c): W1 / W2 / S ở mọi lượt — 4 tiêu chí (Band tự tính) HOẶC chỉ Band, không cả hai (cùng hàm + câu với web). */
    if (coBand && Array.isArray(patch.criteria) && caHaiKieu(patch.criteria, patch.band)) throw badRequest(LOI_MOT_KIEU);
    try {
      if (coBand) {
        raw = null;
        crit = [null, null, null, null];
        band = patch.band ?? null;
        total = null;   // PR-19 K5-03: band nhập thẳng không có số câu
      } else if (isRawSkill(skill)) {
        if (patch.rawScore !== undefined) raw = patch.rawScore;
        /* PR-19 K5-03: L/R bài FT luôn 40 câu — không nhận tổng tuỳ ý; ô mất số câu (xoá / huỷ rồi nhập lại) không giữ tổng cũ. */
        if (patch.rawTotal != null && patch.rawTotal !== 40) throw loi(400, 'Listening / Reading luôn {n} câu.', { n: 40 });
        total = raw === null || raw === undefined ? null : patch.rawTotal !== undefined ? patch.rawTotal : existing?.raw_score == null ? null : total;
        /* Ô chỉ có band nhập thẳng (T10) mà lần ghi này không đụng số câu → giữ band. BAND-QUY-DOI: band tính lại theo bảng ĐANG DÙNG chỉ khi số câu
           đổi (hoặc xoá, hoặc ô chưa có band) — sửa ghi chú / ngày / gửi lại y số cũ (dán lại cả bảng) giữ band đã lưu, nên đổi bảng không đổi điểm cũ.
           Ô cũ có số câu mà band NULL (dữ liệu cũ): lần ghi không gửi số câu vẫn tính band như trước (rà #666). */
        const doiSoCau = (patch.rawScore !== undefined && (patch.rawScore === null || patch.rawScore !== (existing?.raw_score ?? null) || band === null))
          || (patch.rawScore === undefined && raw !== null && raw !== undefined && band === null);
        if (doiSoCau) band = raw === null || raw === undefined ? null : bandFromRaw(skill, raw);
        crit = [null, null, null, null];
      } else if (isCriteriaSkill(skill)) {
        if (patch.criteria !== undefined) {
          if (!Array.isArray(patch.criteria) || patch.criteria.length !== 4) throw badRequest('Cần đủ bốn ô tiêu chí.');
          const cu = crit;
          crit = patch.criteria.map((v) => (v === null || v === undefined || v === ('' as any) ? null : Number(v)));
          /* P1 (chủ SP 24/10): tiêu chí chỉ số nguyên 0–9 ("abc", 6.5 → 400). Ô cũ có tiêu chí lẻ gửi lại y nguyên (dán lại cả bảng) không lỗi oan. */
          if (crit.some((v) => kiemTieuChi(v)) && !crit.every((v, i) => v === cu[i])) throw badRequest(LOI_TIEU_CHI_NGUYEN);
        }
        /* N169 (rà code-review): band chỉ tính lại khi tiêu chí ĐỔI, ô chưa có band, hoặc xoá hết tiêu chí — sửa ghi chú / ngày / dán lại y nguyên
           giữ band đã lưu (ô lưu trước N169 không bị làm tròn xuống âm thầm). */
        const doiTieuChi = !crit.every((v, i) => v === [existing?.c1 ?? null, existing?.c2 ?? null, existing?.c3 ?? null, existing?.c4 ?? null][i]);
        if ((patch.criteria !== undefined || crit.some((v) => v !== null)) && (doiTieuChi || band === null || crit.every((v) => v === null))) band = bandFromCriteria(crit);
        raw = null;
      }
    } catch (e) {
      if (e instanceof ScoreError) throw badRequest(e.message);
      throw e;
    }

    /*
     * RB-5 — SỬA MỘT Ô ĐÃ CÓ ĐIỂM THÌ PHẢI NÓI VÌ SAO.
     *
     * Câu lỗi của dấu "-" đã nhắc tới "hiệu chỉnh điểm có ghi lý do" từ lâu mà đường ấy chưa tồn tại (kiểm kê RB-5).
     * Nay nó tồn tại và là ĐƯỜNG DUY NHẤT: không có lý do thì không đổi được một con số mà người khác đã đọc. So trên
     * giá trị SẼ ĐƯỢC LƯU (điểm thô / bốn tiêu chí / band), chưa ghi gì nên chặn ở đây là cuộn lại sạch. Lưu lại đúng
     * con số cũ không phải hiệu chỉnh — tự lưu không bị hỏi lý do.
     */
    const daCoDiem = (existing?.band ?? null) !== null || (existing?.raw_score ?? null) !== null;
    /* T7 + T22 (PR-MTa): sửa giá trị hay xoá trắng ô đã có điểm → lý do tuỳ chọn (menu "Huỷ điểm" tự đòi lý do ở `huyDiem`). */

    /*
     * NGƯỜI NHẬP CHỈ CÓ KHI Ô CÓ GIÁ TRỊ (MT-P09). Xoá điểm là một thao tác, nhưng KHÔNG phải một lần "nhập điểm":
     * ô trống mà còn ghi "Người nhập: X" là dùng tác giả của thao tác làm bằng chứng rằng đã có điểm. Ai đã sửa
     * gì, lúc nào vẫn nằm trong nhật ký (`score.edit`) — hiện ở "Lịch sử thay đổi" của hồ sơ Test.
     */
    const hasValue = raw !== null || band !== null || crit.some((v) => v !== null);
    const enteredBy = hasValue ? p.userId : null;
    const enteredAt = hasValue ? nowIso() : null;
    /*
     * PR-HSM (Q6) · LUAT-34 (T20): ô VỪA MẤT HẾT điểm — Huỷ điểm, xoá tay, Bỏ khỏi đợt: điểm CẤT (`catDiemO`, "Khôi phục điểm" một bấm), nhận xét +
     * nhóm nguyên nhân + GV chấm GIỮ trên ô. Thi lại (bài mới) thì cả ba về NULL như cũ. Bản cũ còn trong `before` của nhật ký.
     */
    const matHet = !hasValue && daCoDiem;
    const boKem = matHet && !!o.thiLai;
    const comment = boKem ? null : nxGt !== undefined ? nxGt : existing?.comment ?? null;
    let exUser = boKem ? null : gv !== undefined ? gv?.userId ?? null : existing?.examiner_user_id ?? null;
    const exName = boKem ? null : gv !== undefined ? gv?.name ?? null : existing?.examiner_name ?? null;
    /*
     * 2.4 (chủ SP 13/11, thay Q3 PR-LT3): ô S chấm chéo CÓ ĐIỂM mà chưa có người chấm — GV Speaking tự nhập: người chấm = chính họ; người khác
     * (QL / Admin nhập hộ) phải chọn "GV chấm" — không ghi ngầm người nhập là người chấm (đúng hạn / trễ tính sai người).
     */
    if (hasValue && laChamCheo(a.kind, skill) && exUser == null && !exName) {
      if (!laGvSpeaking(p) && !GHI_NGAM_NGUOI_CHAM.bat) throw badRequest('Chọn "GV chấm" trước khi lưu điểm Speaking chấm chéo — bạn không phải GV Speaking nên hệ thống không ghi bạn là người chấm.');
      exUser = p.userId;
    }
    const gvMacDinh = exUser === p.userId && gv === undefined && existing?.examiner_user_id !== p.userId;   // người chấm vừa đặt mặc định ở lần lưu này
    /*
     * PR-Pb2-b (Q13): ngày NGHIỆP VỤ lần đầu ô có điểm — sửa sau giữ nguyên, ô mất hết điểm về NULL (nhập lại tính lần đầu mới).
     * PR-S6F-a (Q18, P0): "có điểm" = điểm THẬT (điểm thô hoặc band) — ô tiêu chí mới gõ 1/4 (band còn NULL) chưa phải lần nhập đầu.
     */
    const coDiemThat = raw !== null || band !== null;
    /* NHAP-DIEM-a (đặc tả 5.4): xoá ô KHÔNG reset ngày nhập đầu (nhập lại không bị tính muộn); Thi lại = bài mới → NULL. */
    const nhapDau = coDiemThat ? existing?.nhap_dau_ngay ?? today : o.thiLai ? null : existing?.nhap_dau_ngay ?? null;
    /* LUAT-34: Huỷ điểm giữ nhóm cũ (Thi lại → NULL như nhận xét). */
    const nhom = matHet && !boKem ? existing?.nhom_nguyen_nhan ?? null
      : nhomSeLuu(a, { band, nhomGui, nhomCu: existing?.nhom_nguyen_nhan });
    /* LUAT-34 (T20, T20b): cất điểm vừa huỷ; ô trống nhập điểm mới / Thi lại → bản cất cũ hết hiệu lực. */
    if (matHet && !boKem) catDiemO(conn, { attemptId, row: existing!, actor: p.userId, lyDo: patch.lyDo ? String(patch.lyDo).trim() : null });
    else if ((hasValue && !daCoDiem) || boKem) dongBanCat(conn, attemptId, skill, boKem ? 'Thi lại' : 'Đã nhập điểm mới');
    /*
     * ĐIỂM THẬT THẮNG DẤU '-': nhập số hoặc tiêu chí thì dấu "không có bài" hết hiệu lực — sửa "-" thành
     * điểm hợp lệ trước cuối tuần thì không tính lần vắng nào (rule book §17.1). Xoá dấu luôn cả cột chốt.
     * PR-21b: xoá dấu đi CÙNG câu ghi điểm (dòng mới chèn đã không có dấu); `RETURNING *` = dòng sau khi ghi, khỏi đọc lại.
     */
    const enteringScore = (patch.rawScore !== undefined && patch.rawScore !== null)
      || (Array.isArray(patch.criteria) && patch.criteria.some((v) => v !== null && v !== undefined && (v as unknown) !== ''))
      || raw !== null || band !== null;
    const boDau = enteringScore ? `, no_show_period_id = NULL, no_show_by = NULL, no_show_at = NULL, no_show_late = 0, no_show_settled_at = NULL, no_show_cu = 0` : '';
    let after: any;
    if (existing) {
      after = conn
        .prepare(
          `UPDATE assessment_scores SET raw_score=?, raw_total=?, c1=?, c2=?, c3=?, c4=?, band=?,
                                        result_date=?, entered_by=?, entered_at=?, note=?,
                                        comment=?, examiner_user_id=?, examiner_name=?, nhap_dau_ngay=?, nhom_nguyen_nhan=?${boDau} WHERE id=? RETURNING *`,
        )
        .get(raw, total, crit[0], crit[1], crit[2], crit[3], band, resultDate, enteredBy, enteredAt,
             patch.note !== undefined ? patch.note : existing.note ?? null, comment, exUser, exName, nhapDau, nhom, existing.id);
    } else {
      after = conn
        .prepare(
          `INSERT INTO assessment_scores (attempt_id, skill, raw_score, raw_total, c1, c2, c3, c4, band,
                                          result_date, entered_by, entered_at, note, comment, examiner_user_id, examiner_name, nhap_dau_ngay, nhom_nguyen_nhan)
           VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) RETURNING *`,
        )
        .get(attemptId, skill, raw, total, crit[0], crit[1], crit[2], crit[3], band,
             resultDate, enteredBy, enteredAt, patch.note ?? null, comment, exUser, exName, nhapDau, nhom);
    }

    if (enteringScore) {
      /* CV-SUA-1011: Writing — có điểm một task = em CÓ làm buổi Writing → dấu "-" chưa chốt của task kia hết hiệu lực (cả hai cùng trạng thái; thay
         LUAT-34 "task kia đang '-' → buổi vắng, dời cả W, điểm đi theo"). Task kia vẫn chờ điểm của nó. */
      const kia = entrySkillsOf(assessed).filter((x) => x !== skill);
      if (kia.length) {
        conn.prepare(
          `UPDATE assessment_scores SET no_show_period_id = NULL, no_show_by = NULL, no_show_at = NULL, no_show_late = 0
            WHERE attempt_id = ? AND skill IN (${kia.map(() => '?').join(',')}) AND no_show_period_id IS NOT NULL AND no_show_settled_at IS NULL AND no_show_cu = 0`,
        ).run(attemptId, ...kia);
      }
    }

    /* OV-13k: Thi lại → nhận xét GV phụ trách hết nghĩa như nhận xét người chấm; có nhận xét mới của người chấm chéo → báo GV phụ trách. */
    if (boKem && skill === 'speaking') {
      conn.prepare(`UPDATE assessment_scores SET nhan_xet_phu_trach = NULL, nhan_xet_phu_trach_by = NULL, nhan_xet_phu_trach_at = NULL, cho_phu_trach_xem = 0
                     WHERE attempt_id = ? AND skill = ?`).run(attemptId, skill);
    } else if (skill === 'speaking' && !matHet) baoPhuTrachS(p, a, comment, existing?.comment, gv !== undefined || gvMacDinh ? exUser : null);

    /* Speaking: hai nhánh trên có thể ghi lại dòng ô (`cho_phu_trach_xem`, nhận xét GV phụ trách) → đọc lại. */
    if (skill === 'speaking') after = conn.prepare('SELECT * FROM assessment_scores WHERE attempt_id = ? AND skill = ?').get(attemptId, skill);
    const afterGhi = (patch.lyDo || hoanTat.hoanTat)
      ? {
          ...(after as any),
          ...(patch.lyDo ? { lyDo: String(patch.lyDo).trim() } : {}),
          ...(hoanTat.hoanTat ? { sauHoanTat: true } : {}),
        }
      : after;
    ghiNhatKy({
      actorUserId: p.userId,
      action: path === 'override' ? 'score.override' : path === 'lich_su' ? 'score.lich_su' : 'score.edit',
      entityType: 'assessment_attempt', entityId: attemptId, entityLabel: skill,
      before, after: afterGhi,
    });

    /*
     * CÓ ĐIỂM THÌ CHẮC CHẮN ĐÃ THI. Đây là suy luận duy nhất được phép ở đây, và nó chỉ đi
     * MỘT CHIỀU: từ 'theo lịch' sang 'đã thi'. Chiều ngược lại — ô điểm trống suy ra vắng —
     * là điều mục 10.6 cấm, vì ô trống cũng có thể chỉ là giáo viên chưa chấm.
     */
    if ((band ?? null) !== null && scheduleRow.sit_status === 'scheduled') {
      conn.prepare(`UPDATE attempt_skills SET sit_status = 'sat', updated_at = ? WHERE id = ?`)
        .run(nowIso(), scheduleRow.id);
      logSchedule(attemptId, {
        action: 'skill_sit_status', field: assessed, oldValue: 'scheduled', newValue: 'sat',
        reason: 'Suy từ việc đã có điểm', actor: p.userId,
      });
    } else if (matHet && !ltCu && scheduleRow.sit_status === 'sat') {
      /* N362 mục 15: xoá hết điểm của kỹ năng (Writing: cả hai Task) → về "chưa thi", trừ khi lần đổi sang "đã thi" gần nhất là người bấm xác nhận (không phải máy suy từ điểm). */
      const oKn = entrySkillsOf(assessed);
      const con = conn.prepare(`SELECT 1 FROM assessment_scores WHERE attempt_id = ? AND skill IN (${oKn.map(() => '?').join(',')}) AND (band IS NOT NULL OR raw_score IS NOT NULL) LIMIT 1`).get(attemptId, ...oKn);
      const xn = con ? undefined : conn.prepare(`SELECT new_value AS moi, reason AS ly FROM attempt_schedule_history WHERE attempt_id = ? AND action = 'skill_sit_status' AND field = ? ORDER BY id DESC LIMIT 1`)
        .get(attemptId, assessed) as { moi: string; ly: string | null } | undefined;
      if (!con && !(xn?.moi === 'sat' && xn.ly !== 'Suy từ việc đã có điểm' && xn.ly !== 'Nhập điểm')) {
        conn.prepare(`UPDATE attempt_skills SET sit_status = 'scheduled', updated_at = ? WHERE id = ?`).run(nowIso(), scheduleRow.id);
        logSchedule(attemptId, { action: 'skill_sit_status', field: assessed, oldValue: 'sat', newValue: 'scheduled', reason: 'Đã xoá hết điểm', actor: p.userId });
      }
    }
    capNhatConOCho([attemptId]);   // TD7b: nhập / sửa / xoá điểm đổi ô chờ
    /* N363: ô có điểm từ trước khi lộ trình kết thúc, hoặc ô xoá trắng rồi gõ lại (`nhap_dau_ngay` còn; Thi lại thì đã NULL) là SỬA điểm cũ, dù lượt đang / vừa về "chờ điểm". */
    if (!o.xetSau) refreshOutcome(p, attemptId, !!o.thiLai, ltCu || buCu || (luotLtDong(a) && (oCoTruocKhiDong(a, existing) || (!daCoDiem && !!existing?.nhap_dau_ngay))));
    docTruocGhi([() => luotVaEm(attemptId), ...(chup ? [() => chupSauLuu(conn, a, chup)] : []),
      ...(o.hang ? [() => hangLuoiFt(p, attemptId, o.hang!, today), () => loadBundle([attemptId])] : []), ...docChoSoNghiaVu(attemptId, a.student_id)]);   // Đợt 21
    const fresh = luotVaEm(attemptId);
    /* TOC-PUT: hàng lưới tính TRONG giao dịch (bộ nhớ request còn ấm: điểm, lịch kỹ năng vừa đọc) — sổ nghĩa vụ ghi trước COMMIT không đổi gì hàng đọc. */
    const critCu = [before?.c1 ?? null, before?.c2 ?? null, before?.c3 ?? null, before?.c4 ?? null];
    const doiDiem = (daCoDiem || coDiemThat) && ((before?.raw_score ?? null) !== raw || (before?.band ?? null) !== band || critCu.some((v, i) => v !== crit[i]));
    const kq = { score: after, result: resultOf(fresh), attemptStatus: fresh.status, ...(Object.keys(tuDong).length ? { tuDong } : {}), ...(o.hang ? { hang: hangLuoiFt(p, attemptId, o.hang, today) } : {}) };
    const sosVeTam = !!sosTruoc?.chot && !!sosTruoc.sosLevel && !kq.result.chot;
    /* N539 ⑦: ô có điểm mới (nhập lần đầu hay đè) hoặc vừa xoá trắng → `dao` (Hoàn tác: POST /diem/hoan-tac). Sau hàng lưới: bộ nhớ request còn ấm. */
    return { ...kq, ...(sosVeTam ? { sosVeTam } : {}), ...(chup && doiDiem ? luuHoanTacDiem(conn, p, chup, a) : {}) };
  });
}

/**
 * Chọn hàng cho bảng điểm FT (PR-DL): theo TUẦN kế hoạch (như cũ; số/null ở nơi gọi cũ) hoặc theo SỐ LƯỢT MT — mọi attempt `mock`
 * số lượt đó của lớp, KHÔNG lọc tuần, nên có cả lượt đã qua (MT lịch sử) và lượt chưa xếp tuần (PR-LM, tuần NULL).
 */
export type ChonLuotFT = { theo: 'tuan'; periodId: number | null } | { theo: 'luot'; attemptNo: number }
  /** PR-MT0: các MT0 của lớp thường (lưới band ở lớp chấm tỷ lệ), tuỳ chọn một tuần. */
  | { theo: 'mt0'; periodId: number | null };

const chonLuoi = (c: number | null | ChonLuotFT): ChonLuotFT => (c !== null && typeof c === 'object' ? c : { theo: 'tuan', periodId: c });
/** Các lượt của lưới FT (`classScoreSheet`). `periodId`: tuần có thật, null = không lọc tuần. */
function luotLuoiFt(classId: number, trangThaiLop: string, lopThuong: boolean, chon: ChonLuotFT, periodId: number | null): any[] {
  const params: unknown[] = [classId];
  /* MT0-THEO-EM (chủ SP 06/11): lưới MT0 của lớp FT = MT0 em mang từ lớp thường (`class_id` vẫn lớp cũ — quyền, hạn theo lớp cũ). */
  const mt0TheoEm = chon.theo === 'mt0' && !lopThuong;
  /* MT-CU-CHUYEN-LOP (chủ SP 02/12): bảng theo lượt của lớp đang học có cả MT em thi ở lớp FT cũ (chỉ xem, ghi lớp cũ — `lopCu`). Bảng tuần (lịch thi của lớp) giữ lớp lúc thi. */
  const mtTheoEm = chon.theo === 'luot' && trangThaiLop !== 'finished';
  let sql = `${LUOT_KEM_LOP_NAY} WHERE ${mt0TheoEm ? `a.id IN (SELECT id FROM (${MT0_THEO_EM_SQL('?')}))`
    : mtTheoEm ? `a.id IN (SELECT id FROM assessment_attempts WHERE class_id = ?1 UNION SELECT id FROM (${MT_THEO_EM_SQL('?1')}))` : 'a.class_id = ?'} AND a.status != 'cancelled'`;
  /* Lỗi chủ SP 28/10: lớp đang học chỉ hiện lượt hiện tại (lộ trình mới nhất, em đang học hoặc Tạm dừng); lớp đã kết thúc (Lưu trữ) giữ đủ lịch sử. */
  if (trangThaiLop !== 'finished') sql += ` AND ${LUOT_HIEN_TAI_SQL('a', 's', true)}`;
  /*
   * LỌC THEO LỊCH TỪNG KỸ NĂNG, KHÔNG THEO TUẦN CỦA CẢ ĐỢT.
   *
   * RLW thi tuần này còn Speaking tuần sau thì đợt HOÀN TẤT ở tuần sau. Lọc theo
   * `a.planned_period_id` như bản trước làm cả đợt biến mất khỏi bảng tuần này — giáo viên
   * mở ra thấy trống trong khi đang có ba bài phải chấm.
   *
   * Quy ước "kết quả của đợt thuộc tuần hoàn tất" KHÔNG đổi. Chỗ này chỉ quyết định
   * HÀNG NÀO HIỆN RA ĐỂ CHẤM.
   */
  if (periodId) {
    /* TD5: IN (… UNION …) thay OR + EXISTS — hai nhánh đều đi chỉ mục tuần (idx_attempt_period, idx_attempt_skills_period).
       DON-LUONG K6: vế ba — em có dấu "-" của tuần này mà mọi kỹ năng đã dời (chỉ mục idx_scores_no_show) vẫn có hàng ở tuần gốc,
       ô "Vắng → W? MON" như em dời một phần. */
    sql += ` AND a.id IN (
      SELECT a2.id FROM assessment_attempts a2 WHERE a2.planned_period_id = ?
      UNION SELECT ask.attempt_id FROM attempt_skills ask WHERE ask.planned_period_id = ? AND ask.required = 1
      UNION SELECT sc.attempt_id FROM assessment_scores sc WHERE sc.no_show_period_id = ?
    )`;
    params.push(periodId, periodId, periodId);
  } else if (chon.theo === 'luot') {
    sql += ` AND a.kind IN ('mock', 'mtp') AND a.attempt_no = ?`;
    params.push(chon.attemptNo);
  }
  /* PR-MT0: lưới MT0 chỉ MT0; lưới FT theo tuần không có MT0 (MT0 gắn lớp thường — lớp FT chỉ hiện ở lượt `mt:0`). */
  if (chon.theo === 'mt0') sql += ` AND a.kind = 'mt0'`;
  sql += ' ORDER BY s.full_name';
  return db().prepare(sql).all(...params) as any[];
}
/** Đợt 28b (`docTruoc`): câu đọc của `classScoreSheet` không chờ nhau — nơi gọi khai kèm chính hàm bảng. */
export function docClassScoreSheet(p: Principal, classId: number, chonVao: number | null | ChonLuotFT, today: string = demoToday()): (() => unknown)[] {
  const chon = chonLuoi(chonVao), lop = lopDayDu().get(classId);
  if (!lop) return [];
  const tuan = () => (chon.theo !== 'luot' && chon.periodId && tuanTheoId([chon.periodId]).has(chon.periodId) ? chon.periodId : null);
  const luot = lan(() => luotLuoiFt(classId, lop.status, isRatioClass(classId), chon, tuan())), ids = () => luot().map((a) => a.id as number);
  const khi = (f: () => unknown) => () => { if (luot().length) f(); };
  return [...docBundle(ids), khi(() => dotHoanTatMany(ids(), today)), khi(() => tuanVangCu(ids())), khi(() => pendingView(0, '')), khi(() => giaoCham()), khi(() => nguoiGiuO([classId], today)),
    khi(() => luot().some((a) => nenCoNhanXetMt({ kind: a.kind, lichSu: false }) && (editableSkills(p, a.class_id, ENTRY_SKILLS, luotQuyen(a, today)).length || giuOCu(p, a.class_id))) && laMtMoiNhatCuaEm(ids())),
    () => docGvChamCot(p, classId, dotGvCham(tuan(), luot().map((a) => a.attempt_no as number)))];
}

/** Lớp có thật + quyền xem lưới MT (404 / 403), TRƯỚC mọi truy vấn dữ liệu HV (PR-DL). `quaViec`: nơi gọi đã cho xem qua việc. */
export function cuaLuoiFt(p: Principal, classId: number, kind: string | null | undefined, quaViec: boolean) {
  const cls = dongLopLuoi(classId);
  if (!cls) throw notFound('Không tìm thấy lớp');
  /* LOP-THUONG-QUYEN: lưới MT0 — GV Speaking chấm S chéo mở được ở lớp thường cùng chi nhánh (`kind`). */
  if (!quaViec) requireXemLuotCham(p, { classId, kind: kind === 'mt0' ? 'mt0' : null }, 'Lớp này nằm ngoài phạm vi bạn được xem.');
  return cls;
}
/** Bảng nhập điểm theo lớp × tuần kế hoạch, hoặc lớp × số lượt MT (`ChonLuotFT`). */
export function classScoreSheet(
  p: Principal, classId: number, chonVao: number | null | ChonLuotFT, today: string = demoToday(),
  /** Đợt 3 (N287 ③): `chamSheet` đã cho xem qua việc Nhập điểm người xem theo dõi — bỏ kiểm xem lớp; ô sửa vẫn theo quyền người xem. */
  quaViec = false,
) {
  const chon = chonLuoi(chonVao);
  if (chon.theo === 'luot' && !(chon.attemptNo > 0 && Number.isInteger(chon.attemptNo * 10))) {
    throw badRequest('Số lượt MT không hợp lệ.');
  }
  const emBoTro = emChiXemBoTro(p, classId);   // GV-CU-BO-TRO [XM-2]
  const cls = cuaLuoiFt(p, classId, chon.theo, quaViec);
  /*
   * BẢNG NÀY LÀ BẢNG MOCK TEST. Lớp thường có bảng riêng (`regularSheet`): chấm theo số câu đúng/tổng số câu, bài tên
   * "Giữa khoá"/"Cuối khoá". Mở nhầm bảng là đọc sai cả kết quả — bảng này gọi mọi lượt là "MT{n}" và chấm theo band.
   * Chặn ở MÁY CHỦ chứ không chỉ ở giao diện: gõ thẳng đường dẫn vẫn phải ra đúng bảng.
   */
  const lopThuong = isRatioClass(classId);
  if (chon.theo !== 'mt0' && lopThuong) {
    throw badRequest('Lớp thường dùng bảng điểm riêng (số câu đúng / tổng số câu), không dùng bảng điểm Mock Test.');
  }
  const period = chon.theo !== 'luot' && chon.periodId
    ? (db().prepare('SELECT * FROM report_periods WHERE id = ?').get(chon.periodId) as any) : null;
  const attempts = luotLuoiFt(classId, cls.status, lopThuong, chon, period?.id ?? null);
  const rows = dongFt(p, classId, cls, attempts, today, emBoTro);

  const kq = {
    classId, classCode: cls.code, branchName: cls.branch_name,
    period: period ? { id: period.id, code: period.code, weekStart: period.week_start, weekEnd: period.week_end } : null,
    /* OV-13h: lớp đã kết thúc GV vẫn nhập ô trống — cờ từng ô (`canEdit`) quyết, không tắt cả môn. */
    editableSkills: editableSkills(p, classId, ENTRY_SKILLS, chon.theo === 'mt0' ? { lich_su: 0, kind: 'mt0' } : undefined),
    rows,
    gvCot: gvTheoCot(classId, rows.flatMap((r) => r.cells.filter((c) => c.required && (!period || c.weekStart === period.week_start))
      .map((c) => ({ mon: c.skill, tuan: c.weekStart, kind: chon.theo === 'mt0' ? 'mt0' : 'mock' }))), today),
    /* LG-5c: "GV chấm S" đầu cột đã chọn (người xem × lớp × đợt — `dotGvCham`), 1 câu theo khoá chính. */
    gvChamCot: docGvChamCot(p, classId, dotGvCham(period?.id ?? null, attempts.map((a) => a.attempt_no as number))),
    /* Chủ SP 26/11: cờ quyền cho ⋯ đầu hộp chấm (Dời lịch · Huỷ điểm — `thaoTacKyNang`, một nguồn với hồ sơ Mock); máy chủ vẫn kiểm lại ở từng đường lưu. */
    quyen: { canPlan: choSuaLichTest(p, { classId }), laGvcn: isCoreTeacherOf(p, classId), diem: !laBpxlXepLich(p, { classId }),
      boKyNang: duocBoKyNang(p, { classId }) },   // Đợt 40a-2: ⋯ "Xoá {kỹ năng} khỏi {đợt}"
  };
  /* N71 · Q2: GV cũ — môn có ô họ giữ lúc thi (`canEdit` từng ô) vào `editableSkills`: nút "Nhập điểm" / "Lưu · bài tiếp" như GV đang dạy. */
  if (p.phanCongCu?.length) {
    const sua = new Set<string>([...kq.editableSkills, ...kq.rows.flatMap((r: any) => r.cells.filter((c: any) => c.canEdit).map((c: any) => c.skill as string))]);
    kq.editableSkills = ENTRY_SKILLS.filter((k) => sua.has(k));
  }
  return kq;
}

/**
 * Hàng của lưới FT (`classScoreSheet`) cho các lượt đã đọc bằng `ATTEMPT_SELECT` — `cls` = dòng lớp của LƯỚI (`status`, `finished_at`).
 * TOC-PUT: PUT điểm trả hàng vừa lưu bằng CHÍNH hàm này (`hangLuoiFt`) — web khỏi tải lại cả lưới.
 */
function dongFt(p: Principal, classId: number, cls: { status?: string | null; finished_at?: string | null }, attempts: any[], today: string,
  emBoTro: ReturnType<typeof emChiXemBoTro>) {
  const bundle = loadBundle(attempts.map((a) => a.id));
  /* R11: một câu hỏi cho cả bảng (`dotHoanTatMany`) — không hỏi lẻ từng dòng. */
  const hoanTatOf = dotHoanTatMany(attempts.map((a) => a.id), today);
  const vangCu = tuanVangCu(attempts.map((a) => a.id));
  /* OV-11g: lớp đã kết thúc — đợt coi như hoàn tất (Quản lý sửa qua hộp lý do). RKC: GV đúng môn sửa như thường (`saveScore`). */
  const ketThuc = cls.status === 'finished';
  return attempts.map((a) => {
  const scores = bundle.scores.get(a.id) ?? [];
  const skips = bundle.skips.get(a.id) ?? [];
  const ht = hoanTatOf.get(a.id) ?? { hoanTat: false, chuNhatCuoi: null };
  const hoanTat = ketThuc ? { hoanTat: true, chuNhatCuoi: ht.chuNhatCuoi ?? cls.finished_at ?? null } : ht;
  const ngung = ngungHocCua(a.student_status, a.student_archived_at);
  const cells0 = skillCells(p, a, scores, skips, today, bundle.skillRows.get(a.id), hoanTat, vangCu);
  /* MT0-THEO-EM: MT0 hiện ở lớp FT không là việc / trễ của lớp FT (vẫn ở lớp thường cũ); sửa được hay không giữ theo quyền lớp cũ. */
  const cells1 = a.class_id !== classId ? cells0.map((c) => ({ ...c, viec: false, overdue: false })) : cells0;
  /* Lưu trữ (chủ SP 26/11, rà #2217 P2-1): em đã quay lại học — ô thi trước tuần quay lại không còn là việc / quá hạn (cùng `oConNoKhiDung` của nợ điểm). */
  const cells = cells1.map((c) => (oConNoKhiDung(null, c.weekStart, a.hv_quay_lai) ? c : { ...c, viec: false, overdue: false }));
  return {
    attemptId: a.id,
    studentId: a.student_id,
    studentName: a.full_name,
    studentCode: a.student_code,
    ...(emBoTro && !emBoTro.has(a.student_id) ? { xemHoSo: false } : { dob: (a.dob ?? null) as string | null }),   // GV-CU-BO-TRO [XM-2]
    /* OV-15b: Dán từ Excel — phân biệt hai em trùng tên (cột đã có trong ATTEMPT_SELECT, không thêm câu đọc). */
    studentEmail: a.student_email ?? null,
    attemptNo: a.attempt_no,
    status: a.status,
    ...(laMtFt(a) && a.class_id !== classId ? { lopCu: a.class_code } : {}),   // MT-CU-CHUYEN-LOP: MT thi ở lớp cũ
    ...(a.lop_nay && a.class_id === classId ? { lopNay: a.lop_nay as string } : {}),   // N475: HV đã sang lớp khác
    /* OV-1d: em đã Kết thúc học / Lưu trữ — ô không việc / quá hạn; vẫn sửa được (RKC). */
    cells: ngung ? cells.map((c) => ({ ...c, viec: false, overdue: false })) : cells,
    ...(ngung ? { ngungHoc: ngung.nhan } : {}),
    result: resultOf(a, scores, skips, bundle.skillRows.get(a.id) ?? []),
    /* PR-MT0: chip SOS chỉ để nhìn (band ≤ Target − 2.0) thay cho mức SOS. */
    ...(laMt0(a) ? { mt0Sos: kyNangSosMt0(resultOf(a, scores, skips).bands, a.target_at_attempt ?? null, a.programme_code, kyNangHuy(bundle.skillRows.get(a.id))) } : {}),
    hoanTat: hoanTat.hoanTat,
    chuNhatCuoi: hoanTat.chuNhatCuoi,
  };
  });
}

/**
 * TOC-PUT (chủ SP 30/11, giảm compute): hàng lưới FT của MỘT lượt vừa lưu — cùng `dongFt` với `GET /classes/:id/cham` (lưới `classId`), nên web thay hàng
 * thay vì tải lại cả lưới (trước: 2 lần × 12 câu sau mỗi ô). Lỗi / không xem được → null (web tải lại lưới như cũ) — không bao giờ làm hỏng lần lưu.
 */
export function hangLuoiFt(p: Principal, attemptId: number, classId: number, today: string = demoToday()) {
  try {
    const a = db().prepare(`${LUOT_KEM_LOP_NAY} WHERE a.id = ?`).get(attemptId) as any;
    const cls = lopDayDu().get(classId);
    if (!a || !cls) return null;
    requireXemLuotCham(p, { classId, kind: a.kind === 'mt0' ? 'mt0' : null }, 'Lớp này nằm ngoài phạm vi bạn được xem.');
    return dongFt(p, classId, cls, [a], today, emChiXemBoTro(p, classId))[0] ?? null;
  } catch (e) {
    if (e === DUNG_GOM) throw e;   // gửi trước câu đọc (db.ts)
    if ((e as { status?: number })?.status !== 403) console.error('[hang-luoi] lỗi:', (e as Error)?.message ?? e);
    return null;
  }
}

/** OV-14c: tuần thi của ô S (lịch riêng của kỹ năng, không có thì tuần của lượt) — chỉ dựa vào `a` (không `pr`): SQLite loại lượt ngoài tuần / đã chấm TRƯỚC khi nối các bảng khác. */
const TUAN_S_SQL = tuanKnSql('a.id', `'speaking'`, '(SELECT rpl.week_start FROM report_periods rpl WHERE rpl.id = a.planned_period_id)');

/**
 * OV-14c (chủ SP 18/10) — HÀNG ĐỢI "CHẤM SPEAKING" của GV Speaking ở Công việc: mỗi dòng một em = ô S Mock ở lớp FT `lopFtChoGvSpeaking`.
 *  · chưa chấm (`cho`): cùng tập dòng Công việc — `pendingSkillsOf(…, 'managed')` + `canChamCheo` (từ thứ Hai tuần thi, tới khi chấm);
 *  · đã có điểm, tuần thi S từ tuần trước: vẫn hiện kèm "Nhập bởi …" — tìm em không ra trống, thấy ai đã chấm.
 * Ô = đúng ô của bảng FT (`skillCells` + R11 `dotHoanTatMany`) — hộp chấm dùng lại, ghi qua `saveScore` như mọi nơi.
 */
export function baiChamSpeaking(p: Principal, today = demoToday(),
  /** CV-SUA-1011: QL theo dõi việc GV `ai` ("Của GV") — hàng đợi của GV đó, chỉ lớp ở chi nhánh `cn` của người xem (như `viecCuaNguoi`); ô (quyền sửa) theo người xem. */
  xem?: { ai: Principal; cn: readonly number[] | null } | null,
  /** S-CHEO-CN (chủ SP 16/11): mục "Chi nhánh khác" — lớp chi nhánh ngoài grant GV (`lopSChiNhanhKhac`); chỉ tải khi mở, không vào số việc / chuông. */
  cnKhac = false) {
  /* LOP-THUONG-QUYEN (chủ SP 08/11): + S MT0 các lớp thường cùng chi nhánh — SQL dưới chỉ lấy lượt `mt0` ở các lớp này. */
  const ai = xem?.ai ?? p;
  const lopS = (cnKhac ? lopSChiNhanhKhac(ai, today) : [...lopFtChoGvSpeaking(ai, today), ...lopMt0ChoGvSpeaking(ai, today)])
    .filter((id) => !xem?.cn || xem.cn.includes(bangLop().get(id)?.branchId ?? -1));
  /* CV-SUA-1011 (chủ SP 10/11, thay T18 06/11 phần GVCN): GVCN không là GV Speaking không còn hàng đợi này. */
  const lop = lopS;
  if (!lop.length) return { rows: [] as any[], soBai: 0 };
  const tuanNay = mondayOfDate(today);
  const tuanTruoc = mondayOfDate(addDaysIso(tuanNay, -7));
  const conn = db();
  const attempts: any[] = [];
  theoLo(lop, (lo, ph) => {
    attempts.push(...conn.prepare(
      `${LUOT_KEM_LOP_NAY}
        WHERE a.class_id IN (${ph}) AND a.kind IN ('mock', 'mt0', 'mtp') AND a.status != 'cancelled' AND a.lich_su = 0
          AND ${TUAN_S_SQL} <= ?
          AND (NOT EXISTS (SELECT 1 FROM assessment_scores sc WHERE sc.attempt_id = a.id AND sc.skill = 'speaking' AND ${O_FT_XONG_SQL('sc', 'a')})
            OR ${TUAN_S_SQL} >= ?
            /* Rà 11/11 G1-07: bài CHÍNH người này vừa chấm (≤ 7 ngày) ở lại nhóm "Đã có điểm" — sửa tại chỗ, không phải đi tìm hồ sơ Mock. */
            OR EXISTS (SELECT 1 FROM assessment_scores sv WHERE sv.attempt_id = a.id AND sv.skill = 'speaking' AND sv.entered_by = ? AND sv.entered_at >= ?))
          AND ${LUOT_HIEN_TAI_SQL('a', 's')} AND ${LOP_CON_VIEC_SQL('a', 'c')}`,
    ).all(...lo, today, tuanTruoc, ai.userId, `${addDaysIso(today, -7)}T00:00:00.000Z`) as any[]);
  });
  const bundle = loadBundle(attempts.map((a) => a.id));
  const hoanTatOf = dotHoanTatMany(attempts.map((a) => a.id), today);
  const vangCu = tuanVangCu(attempts.map((a) => a.id));
  const rows = attempts.flatMap((a) => {
    const scores = bundle.scores.get(a.id) ?? [];
    const cells = skillCells(p, a, scores, bundle.skips.get(a.id) ?? [], today, bundle.skillRows.get(a.id), hoanTatOf.get(a.id), vangCu);
    const cell = cells.find((c) => c.skill === 'speaking');
    if (!cell?.required) return [];
    const cho = pendingSkillsOf(pendingInputOf(cells), 'managed').includes('speaking') && canChamCheo(true, cell.weekStart, tuanNay);
    if (!cho && cell.band === null) return [];
    if (cho && baiQuaHan30({ tuan: cell.weekStart, han: cell.deadline }, today)) return [];   // N104 → N480 ⑥: bài quá 30 ngày không vào danh sách, mọi chi nhánh
    /* GD-2 (V6 K3): panel gom tuần → lớp, mỗi ngăn là lưới FT (`LuoiFT`) — dòng mang đủ ô + kết quả lượt như `bangFt` (cột Kết quả "Chờ W2, S" / SOS).
       Tính từ `bundle` đã nạp: không thêm câu đọc. */
    const skillRows = bundle.skillRows.get(a.id) ?? [];
    const skips = bundle.skips.get(a.id) ?? [];
    const result = resultOf(a, scores, skips, skillRows);
    return [{
      attemptId: a.id as number, studentId: a.student_id as number, studentName: a.full_name as string, studentEmail: (a.student_email ?? null) as string | null,
      studentCode: a.student_code as string, status: a.status as string,
      classId: a.class_id as number, classCode: a.class_code as string, attemptNo: a.attempt_no as number,
      /* S-CHEO-CN: lớp thường có bài lên đầu panel (`soSanhLopCham`) — từ `bangLop` đã nạp, không thêm câu. */
      laThuong: !bangLop().get(a.class_id)?.isFastTrack,
      weekStart: cell.weekStart, kyVong: kyVongCuaLuot(a), cho, cell, cells, result,
      ...(a.lop_nay ? { lopNay: a.lop_nay as string } : {}),   // N475: HV đã sang lớp khác
      ...(laMt0(a) ? { mt0Sos: kyNangSosMt0(result.bands, a.target_at_attempt ?? null, a.programme_code, kyNangHuy(skillRows)) } : {}),
    }];
  }).sort((x, y) => soSanhLop({ code: x.classCode }, { code: y.classCode }) || x.studentName.localeCompare(y.studentName, 'vi') || x.attemptNo - y.attemptNo);
  /* S-CHEO-CN: tên chi nhánh cho đầu nhóm "Chi nhánh khác" — một câu theo lô id. L45 (chủ SP 07/12): `dsCn` = MỌI chi nhánh khác có lớp chấm chéo
     (`lopS`, kể cả chưa có bài) cho ô Chi nhánh — cùng câu, không thêm request. */
  let dsCn: { id: number; name: string }[] | undefined;
  if (cnKhac) {
    const ids = [...new Set(lop.map((id) => bangLop().get(id)?.branchId ?? -1))];
    const ten = new Map((conn.prepare(`SELECT id, name FROM branches WHERE id IN (${ids.map(() => '?').join(',')})`).all(...ids) as any[]).map((b) => [b.id as number, b.name as string]));
    /* `xemHoSo: false` (mẫu GV-CU-BO-TRO): chỉ mở quyền SỬA ô S, không mở hồ sơ em / lượt chi nhánh khác — tên + MTn chữ thường, không link dẫn tới 403. */
    for (const r of rows as any[]) { const b = bangLop().get(r.classId)?.branchId ?? -1; r.branchId = b; r.branchName = ten.get(b) ?? ''; r.xemHoSo = false; }

    dsCn = [...ten].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name, 'vi'));
  }
  /* GD-2: ô "GV chấm" đầu ngăn lớp × tuần — lựa chọn của NGƯỜI XEM (người lưu), một câu theo lô. */
  return { rows, soBai: rows.filter((r) => r.cho).length, gvChamCot: docGvChamCotLo(p, rows.map((r) => r.classId)), ...(dsCn ? { dsCn } : {}) };
}

export { notify };

/**
 * ĐƯỜNG DẪN TỚI ĐIỂM CỦA MỘT LƯỢT — chọn ĐÚNG MÀN theo loại bài.
 *
 * Bài `mock` về màn Mock Test; bài giữa/cuối khoá của lớp thường về bảng điểm của lớp đó.
 * Mở nhầm màn là đọc sai cả kết quả: màn Mock Test gọi mọi lượt là "MT{n}" và chấm theo
 * band, cả hai đều sai với một bài Progress Test.
 *
 * Máy chủ dựng sẵn đường dẫn cho mọi danh sách việc, để không màn nào phải tự ghép lấy.
 */
export function attemptHref(a: { id: number; kind?: string | null; classId?: number | null }): string {
  return duongDotTest(a);   // PR-UXF-b (Q9): một đường — giữ tên để không sửa nơi gọi
}

/**
 * Đề nghị dời do vắng đang chờ, gói lại đúng ba con số màn hình cần (mục 10.6).
 *
 * Để ở đây chứ không trong `skillSchedule.ts`: module lịch không được biết tới module vắng,
 * nếu không hai file gọi vòng nhau và không file nào nạp được trước.
 */
function pendingView(attemptId: number, skill: string) {
  const r = pendingMove(attemptId, skill);
  if (!r) return null;
  return { id: r.id, decideBy: r.decide_by, toWeek: r.to_code ?? null, moveNo: r.move_no };
}

/** CAU-HINH-CASE-SOS: mã nhóm nguyên nhân ô đang có (một câu, chỉ khi người gửi đổi nhóm). */
function nhomCuaO(attemptId: number, skill: string): string[] {
  return docNhomNguyenNhan((db().prepare('SELECT nhom_nguyen_nhan AS n FROM assessment_scores WHERE attempt_id = ? AND skill = ?').get(attemptId, skill) as any)?.n);
}
