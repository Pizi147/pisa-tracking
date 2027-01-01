import { O_CHO_TU_SQL, capNhatConOCho } from '../fasttrack/conOCho.ts';
import { huyLuotChuaDiem } from '../fasttrack/mt0.ts';   // N315
import { batDauChupDiem, ketThucChupDiem, luuCoHoanTacHuy } from '../fasttrack/hoanTacDiem.ts';
import { DS_JSON, THAM_SO_TOI_DA, chenNhieuDong, db, docNho, theoLo, tx } from '../db.ts';
import { HV_DANG_HOC_SQL, LUOT_HIEN_TAI_SQL, QUAY_LAI_SQL, oConNoKhiDung, oDiemTruocQuayLai } from '../students/tamDung.ts';
import { addMilestone, caseKhacChuongTrinh, chuongTrinhCuaLop, followUntilAfter, taoCaseTuDong } from '../cases/sos.ts';
import { dongBoBaoPh, monBaoPh } from '../yThuc/phoiHop.ts';
import { nhacNhoTheoLoTrinh } from '../yThuc/trangThai.ts';
import { raiseSignal, reconcileCorrectedSignals, tinHieuDaCoCase } from '../cases/signals.ts';
import { loTrinhDaDong } from '../cases/systemClose.ts';
import { O_TRONG, daHuyThat, TONG_CAU_MAX, tongHayGap, ATTEMPT_KIND_LABEL, ATTEMPT_KIND_SHORT, checkpointKe, luotLop, LUOT_LOP_SQL, LIEN_TUC_SQL, SO_BAI_GOC, SO_TEST_GOC, laBaiDat, docBaiTest, tenBaiRieng, laBaiTest, laMonRieng, nhoMonRieng, tenLoaiBai, PERMISSIONS, boMonTheoLuot, daGhiLuot, RATIO_PASS_THRESHOLD, boMonLich, monBanGiao, boTroGiuaKhoa, chipCheckpoint, khoaBai, nhanBai, categoryOf, goiYCuoiKhoa, kiemNhanXet, luatVangThuong, CAU_DA_DOI_VANG, duocHoanTacVang, ratioResult, sosFromFailCount, tenMon, tenMonNgan, tuanLich, vangSeRa, type AssessedSkill, type AttemptKind, type RatioOutcome, type SosLevel } from '../../../shared/domain/index.ts';
import { addDays, badRequest, conflict, forbidden, notFound, nowIso, loi } from '../util.ts';
import { CHU_CHAN_NHAP_DIEM, bangLop, boVaiBpxl, can, chiXemCaCn, editableSkills, emChiXemBoTro, giuOCu, isCoreTeacherOf, LOP_NAY_SQL, lopDayDu, qlDiem, require_, scoreEditPath, xemLuotQuaLopDangHoc, type Principal } from '../permissions.ts';
import { choHuyKhoiPhucLichTest, choSuaLichTest, laBpxlXepLich, requireSuaLichTest } from '../platform/moSuaLichTest.ts';
import { demoToday } from '../demoConfig.ts';
import { addJourney, notify, writeAudit } from '../platform/audit.ts';
import { ensurePeriod, ensurePeriods, mondayOf, skillScoreDeadline } from '../platform/week.ts';
import { chamBuBaiCu, oChamBu, scoresOf, chanKhoiPhucThuong, huyCua, kiemChamTrung, kiemNhanXetTrung, moLaiLuotNeuHuy, kckCuaLuot, lichSuCaseCua, lichSuLichCua, lopCuaLuot, nguoiLamCuaLuot, regularSkillViews, scoreHistoryOf, weekStartOf } from '../fasttrack/attempts.ts';
import { giaoCham, giuOGhi, gvTheoCot, nguoiGiuO, oQuaHanCuaToi, vaiGiuBaiQuaHan } from '../worklist/scoreDebt.ts';
import { coNho, nho, nhoTheoBang } from '../platform/nguCanhRequest.ts';
import { nhoThamChieu, thamChieuNhoDuoc } from '../platform/mocHeThong.ts';
import { apMonChoLuotMoi, boMonCuaLuot, lichGopCua, checkSkillWeekMove, doiVeTuanNayNeuChua, ensureSkillRows, loadSkillRows, logSchedule, recomputeCompletionWeek, setSkillWeek, tuanTheoId } from '../fasttrack/skillSchedule.ts';
import { dotHoanTat, dotHoanTatMany, kiemLopKetThuc, laLopKetThuc, quyenSuaSauHoanTat } from '../fasttrack/hoanTat.ts';
import { catDiemO, diemHuyMo, dongBanCat } from '../fasttrack/ketQuaHuy.ts';
import { canRequest, duocGoDau, pendingMovesFor } from '../fasttrack/absence.ts';
import { lan } from '../classes/dongHocVien.ts';
import { classProgress, classProgressMany, lichMtCua, tuanFinalCacLop } from '../classes/schedule.ts';
import { capNhatCuoiKhoaSauChuyen, dongBoCheTaiFinal } from './cuoiKhoa.ts';
import { lamMoiDiemBanChup } from '../loTrinh/banChup.ts';
import { chotYeuCau } from '../duyet/yeuCau.ts';

/**
 * LỚP THƯỜNG (Foundation / Beginner / Elementary).
 *
 * Dùng CHUNG bảng dữ liệu và CHUNG hệ thống Case SOS với lớp FT — cùng `assessment_attempts`,
 * `assessment_scores`, `sos_cases`. Chỉ khác ba thứ:
 *
 *   1. CÁCH CHẤM: nhập `điểm đạt / tổng điểm`, đạt từ 70% trở lên (ngưỡng owner chốt sau
 *      PR15, trước đó là 60%). Không quy ra band IELTS, không có kỳ vọng theo target,
 *      không có Overall. Ngưỡng đọc từ `RATIO_PASS_THRESHOLD`, không gõ lại con số.
 *   2. MỐC KIỂM TRA: theo TUẦN HỌC của lớp (FOU tuần 4 và 8; BE/ELE tuần 5 và 10),
 *      không phải theo lịch MT của FT.
 *   3. KỸ NĂNG: bốn môn L/R/W/S, giống nhau ở mọi chương trình Normal.
 *
 * Ngưỡng SOS giữ nguyên: 1 môn trượt → SOS 1, 2 môn → SOS 2, từ 3 môn → SOS 3.
 */

export type ProgrammeInfo = {
  code: string; name: string; weeks: number | null; scoringMode: string;
  /** PR-Dọn (VN18): chương trình đã ngưng vẫn nạp — lớp cũ của nó vẫn xác định được cách chấm; chỉ danh sách để CHỌN lọc theo cờ này. */
  active: boolean;
  skills: string[];
  checkpoints: { kind: AttemptKind; studyWeek: number }[];
  /** OV-6b1: đạt từ (0.7 = 70 %) — chỉ chương trình đúng/tổng; null với FT. Chép vào lớp lúc tạo (`mocChupVaoLop`). */
  nguongDat: number | null;
  /** OV-6b2: chương trình liên tục — Checkpoint mỗi n tuần; null = có số tuần; 0 = không có Test (Đợt 50a, `weeks` có hoặc trống). Chép vào lớp lúc tạo (`classes.moc_lap`). */
  lapMoiTuan: number | null;
  /** Đợt 50a: ngày bật Báo cáo PH mỗi tháng (chương trình không có Test); không có = tắt. */
  baoCaoPhTu?: string;
  /** Đợt 50b: tên bài tự đặt (JSON `programmes.bai_test`, đọc bằng `docBaiTest`); không có = tên như trước. Chép vào lớp lúc tạo. */
  baiTest?: string;
};

/**
 * Đọc TẤT CẢ chương trình bằng ba câu lệnh, không phải ba câu cho mỗi lớp.
 *
 * Danh sách lớp hỏi chương trình của từng dòng, nên đọc lẻ là đúng cái bẫy N+1 mà cả
 * màn hình này được dựng để tránh.
 */
/** Cách chấm của lớp theo mã chương trình: 'ratio' (lớp thường) hoặc 'ielts_band' (Fast Track, cả khi không rõ chương trình). */
export type CheDo = 'ielts_band' | 'ratio';
export const cheDoCua = (programmeCode: string | null | undefined): CheDo =>
  allProgrammes().get(programmeCode ?? '')?.scoringMode === 'ratio' ? 'ratio' : 'ielts_band';

/** PR-TD: ba câu SQL cho CẢ hệ thống chương trình, nhớ trong request GET — gọi lặp mỗi lớp/mỗi lượt trong một request. TL-NEN: + theo tiến trình, khoá phiên bản DB. */
/**
 * LECH-CACH-CHAM: MỘT luật chọn cách chấm của một lượt — theo chương trình LỚP CỦA LƯỢT (lớp tại thời điểm đánh giá, như `scoringModeOf`), không theo lộ
 * trình. Trả chương trình khi lượt chấm tỷ lệ, `null` = chấm band. `programmes` là hàm: lượt FT không đọc bảng chương trình.
 */
/** LECH-KHONG-LOP: mã chương trình CHẤM của lượt — chương trình lớp của lượt; lượt KHÔNG lớp theo chương trình của lộ trình. Mọi đường chấm lượt đi qua đây. */
export const maCtCuaLuot = (classId: number | null | undefined, ctLop: string | null | undefined, ctLoTrinh: string | null | undefined): string | null =>
  (classId != null ? ctLop : ctLoTrinh) ?? null;

export function chuongTrinhTyLeCuaLuot(ma: string | null | undefined, programmes: () => Map<string, ProgrammeInfo>): ProgrammeInfo | null {
  if (!ma || ma === 'FT') return null;
  const prog = programmes().get(ma);
  return prog?.scoringMode === 'ratio' ? prog : null;
}

export function allProgrammes(): Map<string, ProgrammeInfo> {
  return nhoThamChieu('chuong-trinh', () => {
    /* PANEL-MC (luật Turso): MỘT câu thay ba — môn + mốc gom JSON theo chương trình, xếp lại ở đây (cùng thứ tự `seq, skill` / `study_week` như ba câu cũ). */
    const out = new Map<string, ProgrammeInfo>();
    for (const p of db().prepare(
      `SELECT p.*, (SELECT json_group_array(json_array(ps.seq, ps.skill)) FROM programme_skills ps WHERE ps.programme_code = p.code) AS mon_json,
              (SELECT json_group_array(json_array(pc.study_week, pc.kind)) FROM programme_checkpoints pc WHERE pc.programme_code = p.code) AS moc_json
         FROM programmes p`,
    ).all() as any[]) {
      const mon = (JSON.parse(p.mon_json ?? '[]') as [number, string][]).sort((a, b) => a[0] - b[0] || (a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0));
      const moc = (JSON.parse(p.moc_json ?? '[]') as [number, string][]).sort((a, b) => a[0] - b[0]);
      out.set(p.code, {
        code: p.code, name: p.name, weeks: p.weeks, scoringMode: p.scoring_mode, active: p.status === 'active',
        skills: mon.map((m) => { if (laMonRieng(m[1])) nhoMonRieng(m[1]); return m[1]; }), checkpoints: moc.map(([studyWeek, kind]) => ({ kind: kind as AttemptKind, studyWeek })),
        nguongDat: p.nguong_dat ?? null, lapMoiTuan: p.lap_moi_tuan ?? null, ...(p.bao_cao_ph_tu ? { baoCaoPhTu: p.bao_cao_ph_tu } : {}), ...(p.bai_test ? { baiTest: p.bai_test } : {}),
      });
    }
    return out;
  });
}

export function programmeByCode(code: string | null | undefined): ProgrammeInfo | null {
  if (!code) return null;
  return allProgrammes().get(code) ?? null;
}

/**
 * Bộ môn xếp lịch của chương trình (`boMonLich`) theo bảng `programme_skills` — MON-CT-1311 PR 2: Quản trị sửa được môn cả chương trình gốc.
 * `programmeByCode` nhớ theo tiến trình trong request (0 câu khi không ai sửa); hàm gọi theo từng em NGOÀI request bọc `trongBoNho` (một câu cả lượt gọi).
 */
export const boMonCt = (ct: string | null | undefined): readonly string[] =>
  boMonLich(ct, programmeByCode(ct)?.skills);
/** Bộ môn bàn giao chuyển lớp (`monBanGiao`): FT tách W1 · W2, bỏ môn em không đăng ký (`mon_dang_ky` của lộ trình FT). */
export const boMonBanGiaoCt = (ct: string | null | undefined, monDangKy?: string | null): string[] => monBanGiao(ct, boMonCt(ct), monDangKy);

/**
 * PF1 + OV-6b1: cấu hình chương trình chụp vào lớp lúc tạo / đổi chương trình / đổi lộ trình — Quản trị sửa sau chỉ áp lớp mở sau.
 *   lớp thường  số tuần + mốc Giữa/Cuối khoá + ngưỡng đạt (`so_tuan`, `tuan_giua_khoa`, `tuan_cuoi_khoa`, `nguong_dat`)
 *   FT          tuần học của từng MT theo lộ trình (`lich_mt`, JSON) — ba cột số tuần NULL (FT không có số tuần cố định)
 */
export function mocChupVaoLop(code: string | null | undefined, route: string | null | undefined): {
  so_tuan: number | null; tuan_giua_khoa: number | null; tuan_cuoi_khoa: number | null; lich_mt: string | null; nguong_dat: number | null;
  /** OV-6b2: Checkpoint mỗi n tuần (lớp liên tục); 0 = lớp không có Test. */
  moc_lap: number | null;
  /** Đợt 50b: tên bài tự đặt lúc tạo lớp. */
  bai_test: string | null;
} {
  const prog = programmeByCode(code);
  const moc = (k: AttemptKind) => prog?.checkpoints.find((x) => x.kind === k)?.studyWeek ?? null;
  const coTuan = !!prog?.weeks;
  return {
    so_tuan: coTuan ? prog!.weeks : null, tuan_giua_khoa: coTuan ? moc('progress') : null, tuan_cuoi_khoa: coTuan ? moc('final') : null,
    lich_mt: code === 'FT' ? JSON.stringify(lichMtCua(null, route ?? 'LT1')) : null,
    nguong_dat: prog?.scoringMode === 'ratio' ? prog.nguongDat ?? RATIO_PASS_THRESHOLD : null,
    moc_lap: prog?.scoringMode !== 'ratio' ? null : prog.lapMoiTuan === 0 ? 0 : !prog.weeks ? prog.lapMoiTuan : null,   // Đợt 50a: 0 = không có Test, kể cả khi có số tuần
    bai_test: prog?.baiTest ?? null,
  };
}

/**
 * LECH-KHONG-LOP · đường GHI (chủ SP 10/11 B' mục 8): chương trình chấm của MỘT lượt — lớp của lượt; lượt không lớp theo lộ trình (`maCtCuaLuot`), như đường đọc.
 * Lượt có lớp: không thêm câu; lượt không lớp (hiếm): một câu một dòng.
 */
export function chuongTrinhCuaLuot(a: { class_id?: number | null; cycle_id?: number | null }): ProgrammeInfo | null {
  if (a.class_id) return programmeOfClass(a.class_id);
  const ma = a.cycle_id ? (db().prepare('SELECT programme_code AS m FROM learning_cycles WHERE id = ?').get(a.cycle_id) as any)?.m : null;
  return ma ? allProgrammes().get(ma) ?? null : null;
}

/** Đường ghi điểm / "-" của lượt: có lớp → `scoreEditPath`; lượt không lớp → Quản lý / Quản trị phủ chi nhánh của em (`override`). */
function duongGhiLuot(p: Principal, a: { id: number; class_id: number | null; student_id: number; kind: string | null }, skill: string, chamBu = false): ReturnType<typeof scoreEditPath> {
  if (a.class_id) return scoreEditPath(p, a.class_id, skill, { lich_su: 0, kind: a.kind, id: a.id, chamBu });   // Đợt 7: `kind` — khoá việc Nhập điểm được giao theo loại bài
  const ctx = { studentId: a.student_id };
  return can(p, PERMISSIONS.SCORE_OVERRIDE, ctx) || qlDiem(p, ctx) ? 'override' : null;
}

export function programmeOfClass(classId: number): ProgrammeInfo | null {
  /* TL-HVL: GET đọc bảng lớp đã nhớ — hồ sơ HV hỏi lại cùng lớp cho từng lượt (`typedResult`), mỗi lần một lượt mạng Turso. */
  const c = coNho() || thamChieuNhoDuoc() ? lopDayDu().get(classId)   // TOC-PUT: + request ghi (bảng lớp nhớ theo tiến trình)
    : nhoTheoBang(['classes'], `ct-lop:${classId}`, () => db().prepare(`SELECT ${COT_CT_LOP} FROM classes WHERE id = ?`).get(classId) as any);   // TD-GHI: request ghi
  return ctTheoLop(programmeByCode(c?.programme_code), c);
}
export const COT_CT_LOP = 'programme_code, so_tuan, tuan_giua_khoa, tuan_cuoi_khoa, moc_lap, nguong_dat, bai_test';
/**
 * Đợt 50b-2: chương trình NHƯ LỚP NÀY ĐANG HỌC — số tuần, mốc, kiểu Mốc Test, Đạt từ, tên bài theo bản chụp của lớp (`COT_CT_LOP`), để Quản trị sửa "Lớp mở sau" không đổi gì ở
 * lớp cũ. Tên, môn, cách chấm vẫn của chương trình. Lớp chưa có bản chụp / FT: nguyên bảng chương trình.
 */
export function ctTheoLop(prog: ProgrammeInfo | null, c: any): ProgrammeInfo | null {
  if (!prog || prog.scoringMode !== 'ratio' || !c || (c.so_tuan == null && c.moc_lap == null)) return prog;
  const moc = ([['progress', c.tuan_giua_khoa], ['final', c.tuan_cuoi_khoa ?? c.so_tuan]] as const).flatMap(([kind, studyWeek]) => (studyWeek ? [{ kind, studyWeek: studyWeek as number }] : []));
  return { ...prog, weeks: c.so_tuan ?? null, lapMoiTuan: c.moc_lap ?? null, checkpoints: c.moc_lap == null ? moc : [], nguongDat: c.nguong_dat ?? prog.nguongDat, baiTest: c.bai_test ?? undefined };
}

const baiTestLop = (classId: number): string | null => (coNho() || thamChieuNhoDuoc() ? lopDayDu().get(classId)?.bai_test
  : nhoTheoBang(['classes'], `bai-test:${classId}`, () => (db().prepare('SELECT bai_test FROM classes WHERE id = ?').get(classId) as any)?.bai_test)) ?? null;
/**
 * Đợt 50b: tên riêng của bài ở LỚP CỦA LƯỢT (bản chụp `classes.bai_test`); null = không đặt tên, nơi gọi dùng tên như trước (`tenBaiLop(…) ?? tên cũ`).
 * Đọc bảng lớp đã nhớ như `programmeOfClass`, không thêm câu ở đường đọc.
 */
export function tenBaiLop(classId: number | null | undefined, kind: string | null | undefined, no: number | null | undefined): string | null {
  if (!classId || !kind || kind === 'mock' || kind === 'mtp' || kind === 'mt0') return null;
  return tenBaiTu(baiTestLop(classId), kind, no);
}
/** Như `tenBaiLop` khi nơi gọi đã đọc sẵn cột `classes.bai_test` (hàm ghi: khỏi thêm câu). */
export const tenBaiTu = (bt: string | null | undefined, kind: string, no: number | null | undefined): string | null => (bt ? tenBaiRieng(docBaiTest(bt), kind, no) : null);
/** Đợt 50b: các bài của lớp theo thứ tự tuần (bản chụp, bỏ bài đã bỏ) cho cột bảng; null = lớp không đặt tên bài, nơi gọi dùng mốc chương trình như trước. */
export function cotBaiLop(classId: number): { khoa: string; ten: string }[] | null {
  const bai = docBaiTest(baiTestLop(classId)).bai.filter((b) => !b.bo);
  return bai.length ? bai.map((b) => ({ khoa: khoaBai(b.k, b.so), ten: b.ten })) : null;
}
/** Trường `tenBai` của dòng gửi web / hàm chung — chỉ có khi bài có tên riêng. */
export const kemTenBai = (classId: number | null | undefined, kind: string | null | undefined, no: number | null | undefined): { tenBai?: string } => {
  const ten = tenBaiLop(classId, kind, no);
  return ten ? { tenBai: ten } : {};
};

/** Tên riêng của Progress / Final ở một lớp cho nhãn cột, đầu mục (null = lớp không có bài đó); lớp không đặt tên bài → không có trường. */
export const kemTenMoc = (classId: number): { tenMoc?: { progress: string | null; final: string | null } } => {
  const progress = tenBaiLop(classId, 'progress', null), final = tenBaiLop(classId, 'final', null);
  return progress || final ? { tenMoc: { progress, final } } : {};
};

/** Lớp này có chấm theo tỷ lệ điểm đạt/tổng điểm không (tức là lớp thường). */
export function isRatioClass(classId: number | null | undefined): boolean {
  if (!classId) return false;
  return programmeOfClass(classId)?.scoringMode === 'ratio';
}

/**
 * Mã chương trình của một lộ trình, suy từ lớp của các bài kiểm tra trong lộ trình đó.
 * Dùng khi bản thân lộ trình chưa ghi mã chương trình (dữ liệu cũ).
 */
export function programmeCodeOfCycle(cycleId: number | null | undefined): string | null {
  if (!cycleId) return null;
  /* PR-Dọn (Task 9h): nhớ trong request GET — hồ sơ HV hỏi lại cùng lộ trình nhiều lần. */
  return nho(`ct-lo-trinh:${cycleId}`, () => (db()
    .prepare(
      `SELECT c.programme_code AS code FROM assessment_attempts a
         JOIN classes c ON c.id = a.class_id
        WHERE a.cycle_id = ? AND a.kind != 'mt0' AND c.programme_code IS NOT NULL ORDER BY a.id DESC LIMIT 1`,   // PR-MT0: MT0 nối vào FT vẫn mang lớp thường cũ
    )
    .get(cycleId) as any)?.code ?? null);
}

/**
 * Lộ trình này chấm theo TỶ LỆ (lớp thường) hay theo BAND (Fast Track).
 *
 * Ưu tiên mã chương trình ghi trên chính lộ trình. Dữ liệu cũ có thể thiếu mã đó, nên còn
 * một đường tra dự phòng: lớp của các bài kiểm tra trong lộ trình. Không có căn cứ nào thì
 * coi là lớp band — đó là mặc định của trung tâm.
 *
 * Đây là chỗ DUY NHẤT trả lời câu hỏi này. Trước vòng 5 nó bị chép ở hai file, và hai bản
 * chép là hai chỗ để sau này lệch nhau.
 */
export function isRatioCycle(c: { id?: number | null; route?: string | null; programme_code?: string | null } | null | undefined): boolean {
  if (!c || c.route) return false;
  if (c.programme_code) return programmeByCode(c.programme_code)?.scoringMode === 'ratio';
  return programmeByCode(programmeCodeOfCycle(c.id))?.scoringMode === 'ratio';
}

// ---------------------------------------------------------------- kết luận

export type RegularSkillResult = {
  skill: string;
  label: string;
  score: number | null;
  total: number | null;
  /** Tỷ lệ CHÍNH XÁC, chưa làm tròn. Làm tròn để hiện là việc của giao diện. */
  ratio: number | null;
  outcome: RatioOutcome;
};

export type RegularResult = {
  skills: RegularSkillResult[];
  /** Số kỹ năng đã có điểm hợp lệ trên tổng số kỹ năng của chương trình. */
  scored: number;
  required: number;
  /** Đủ điểm mọi kỹ năng của chương trình. */
  complete: boolean;
  /** Đã kết luận được nhưng chưa đủ điểm — mức SOS còn có thể tăng. */
  provisional: boolean;
  failedCount: number | null;
  sosLevel: SosLevel | null;
  passThreshold: number;
  /** QTV2-BAND (PTA 11/11): `created_at` của lượt — chọn bản "Ngưỡng lớp thường" (dải Cuối khoá). Thiếu = bản mới nhất. */
  mocNguong: string | null;
  /** K5-44, MH7: Σ điểm / Σ tổng — CHỈ khi đủ mọi môn (thiếu → null), không làm tròn. Pre FOU hiện đúng số này. */
  tyLeTong: number | null;
  /** Q-RL1 (chủ SP 29/10): môn "Không dự thi" (dấu "-" ≥ 2 tuần, không điểm) — ra khỏi bộ môn cần đủ; kết quả tính trên môn đã thi, giao diện ghi rõ. */
  khongDuThi: string[];
  /** LG-9b (chủ SP 15/11 "Tính trên môn còn lại"): môn đã huỷ (Huỷ môn / `sit_status = 'cancelled'`), chưa có điểm — ngoài % tổng, đạt / không đạt. */
  daHuy: string[];
  /** N219 A1: phần của `daHuy` là môn HUỶ chưa điểm (không gồm môn không học) — tín hiệu / Case dựng trên điểm đó hết căn cứ. */
  huyChuaDiem: string[];
};

/**
 * Kết luận một bài kiểm tra của lớp thường.
 *
 * KẾT LUẬN NGAY TRÊN PHẦN ĐIỂM ĐANG CÓ (owner chốt 09/09/2026). Chỉ cần một kỹ năng đã
 * chấm là tính được; mức SOS có thể tăng khi các kỹ năng còn lại vào, và `provisional`
 * cho giao diện biết để ghi rõ "mới có 2/4 kỹ năng".
 *
 * THIẾU ĐIỂM VẪN KHÁC TRƯỢT: kỹ năng chưa chấm không bị đếm thành một môn chưa đạt.
 * Lớp thường KHÔNG có cơ chế miễn kỹ năng — dời lịch sang tuần khác thì được, nhưng bộ
 * kỹ năng của chương trình luôn đủ.
 */
export function evaluateRegular(
  skillsVao: readonly string[], rows: { skill: string; raw_score: number | null; raw_total: number | null; no_show_cu?: number | null }[], ct?: string | null,
  nguong: number = RATIO_PASS_THRESHOLD,   // OV-6b1: ngưỡng đạt của LỚP — `nguongDatLop(classId)`
  /** QTV2-BAND: `created_at` của lượt (chọn bản Ngưỡng lớp thường). */
  mocLuot?: string | null,
  /** LG-9b: dòng lịch của lượt (CÙNG nguồn truyền cho `daGhiLuot`) — môn `cancelled` chưa có điểm ra khỏi kết quả. */
  lich?: readonly { skill: string; sit_status?: string | null; huy_vang?: number | null; required?: number | boolean | null }[] | null,
): RegularResult {
  /* Q-RL1 (chủ SP 29/10): môn Không dự thi (chưa có điểm) không còn làm kết quả "chưa đủ môn" mãi — tính trên các môn đã thi. */
  const chuaDiem = (k: string) => !rows.some((r) => r.skill === k && r.raw_score != null);
  const khongDuThi = skillsVao.filter((k) => rows.some((r) => r.skill === k && !!r.no_show_cu && r.raw_score == null));
  /* LG-9b (chủ SP 15/11 "Tính trên môn còn lại"): môn đã huỷ (chưa điểm) cũng tính như vậy — huỷ hết môn thì không có kết quả. */
  /* N155 (như FT D7): môn KHÔNG HỌC (`required = 0`, môn đăng ký lớp thường) ra khỏi kết quả + SOS kể cả bài đã chấm — điểm vẫn giữ. */
  const daHuy = skillsVao.filter((k) => !khongDuThi.includes(k) && !!lich?.some((r) => r.skill === k && (r.required === 0 || r.required === false || (daHuyThat(r) && chuaDiem(k)))));
  const skills = skillsVao.filter((k) => !khongDuThi.includes(k) && !daHuy.includes(k));
  const results: RegularSkillResult[] = skills.map((skill) => {
    const row = rows.find((r) => r.skill === skill);
    const { outcome, ratio } = ratioResult(row?.raw_score ?? null, row?.raw_total ?? null, nguong);
    return {
      skill,
      label: tenMon(ct, skill),
      score: row?.raw_score ?? null,
      total: row?.raw_total ?? null,
      ratio, outcome,
    };
  });
  const scored = results.filter((r) => r.outcome !== 'missing').length;
  const complete = skills.length > 0 && scored === skills.length;
  const failedCount = scored > 0 && nguong !== 0 ? results.filter((r) => r.outcome === 'fail').length : null;   // Đợt 50a: Đạt từ 0 = không xét đạt → không SOS

  /*
   * KẾT LUẬN TẠM THỜI CHỈ ĐƯỢC ĐI LÊN, KHÔNG ĐƯỢC ĐI XUỐNG "ĐẠT".
   *
   * Một môn dưới ngưỡng là kết luận được NGAY — nhập nốt ba môn kia cũng không làm môn đó
   * đạt lại, nên mở Case luôn để người dạy bắt tay vào sớm.
   *
   * Nhưng ba môn đạt mà môn thứ tư chưa nhập thì KHÔNG kết luận được gì: môn còn thiếu có
   * thể chính là môn em trượt. Ghi "Đạt kỳ vọng" lúc đó là báo an toàn giả, và người đọc
   * bảng sẽ bỏ qua em ấy — đúng lỗi owner nêu ở mục 6.3.
   */
  const sosLevel = failedCount === null ? null
    : failedCount === 0 && !complete ? null
    : sosFromFailCount(failedCount);

  return {
    skills: results,
    scored, required: skills.length, complete,
    provisional: scored > 0 && !complete,
    failedCount,
    sosLevel,
    passThreshold: nguong,
    mocNguong: mocLuot ?? null,
    tyLeTong: complete
      ? results.reduce((s, r) => s + (r.score ?? 0), 0) / results.reduce((s, r) => s + (r.total ?? 0), 0)
      : null,
    khongDuThi,
    daHuy,
    huyChuaDiem: daHuy.filter((k) => lich?.some((r) => r.skill === k && daHuyThat(r)) && chuaDiem(k)),
  };
}

/**
 * Hạn nhập điểm của một bài kiểm tra lớp thường: HẾT THỨ TƯ tuần kế tiếp — như Fast Track (T19, PR-MTa, chủ sản phẩm 06/10; trước
 * đây là Chủ nhật của chính tuần đó). Một luật với `skillScoreDeadline`. Chưa có tuần kế hoạch thì KHÔNG có hạn — trả về null thay vì
 * dựng một hạn giả.
 */
export function regularDeadline(attempt: { planned_period_id?: number | null; deadline_override?: string | null }): {
  date: string | null; source: 'override' | 'default' | 'none';
} {
  if (attempt.deadline_override) return { date: attempt.deadline_override, source: 'override' };
  if (!attempt.planned_period_id) return { date: null, source: 'none' };
  const rp = db().prepare('SELECT week_start FROM report_periods WHERE id = ?').get(attempt.planned_period_id) as any;
  return rp ? { date: skillScoreDeadline('ratio', rp.week_start), source: 'default' } : { date: null, source: 'none' };
}

/** `bo`: môn coi như chưa có điểm (N517 ⑤: môn chấm bù, lúc xét Case). */
export function regularResultOf(attemptId: number, bo?: ReadonlySet<string>): RegularResult {
  const conn = db();
  const a = conn.prepare('SELECT class_id, cycle_id, created_at, bo_mon FROM assessment_attempts WHERE id = ?').get(attemptId) as any;
  const prog = a ? chuongTrinhCuaLuot(a) : null;
  const rows = (conn.prepare('SELECT skill, raw_score, raw_total, no_show_cu FROM assessment_scores WHERE attempt_id = ?')
    .all(attemptId) as any[]).filter((x) => !bo?.has(x.skill));
  const lich = lichGopCua([attemptId]).get(attemptId);
  return evaluateRegular(prog ? boMonTheoLuot(prog.skills, daGhiLuot(lich, rows), a?.bo_mon) : [], rows, prog?.code, nguongDatLop(a?.class_id, prog?.code), a?.created_at ?? null, lich);
}

/** Lớp có ngưỡng đạt khác 70 % — MỘT câu, nhớ trong request GET (thường rỗng: chỉ lớp mở sau khi Quản trị đổi "Đạt từ"). */
export const nguongDatKhacMacDinh = (): Map<number, number> => nhoThamChieu('nguong-dat-lop', () => new Map(
  (db().prepare(`SELECT id, nguong_dat FROM classes WHERE nguong_dat IS NOT NULL AND nguong_dat != ?`).all(RATIO_PASS_THRESHOLD) as any[])
    .map((r) => [r.id as number, r.nguong_dat as number])));

/**
 * OV-6b1: ngưỡng đạt của lượt — lớp: bản chụp `classes.nguong_dat` lúc tạo lớp. LUOT-KHONG-LOP-2: lượt KHÔNG lớp → ngưỡng của chương trình chấm
 * (`maCt` = `maCtCuaLuot`, chương trình lộ trình). Thiếu → 70 %. Vòng lặp nhiều lượt: lấy Map một lần.
 */
export function nguongDatLop(classId: number | null | undefined, maCt?: string | null, ds: Map<number, number> = nguongDatKhacMacDinh()): number {
  if (classId) return ds.get(classId) ?? RATIO_PASS_THRESHOLD;   // Đợt 50a: 0 = không xét đạt, không rơi về 70 %
  return (maCt ? allProgrammes().get(maCt)?.nguongDat : null) ?? RATIO_PASS_THRESHOLD;
}

// ---------------------------------------------------------------- lên lịch

/**
 * Tạo hai bài kiểm tra của một khoá lớp thường theo đúng MỐC TUẦN HỌC.
 *
 * Tuần học 4 nghĩa là tuần thứ tư kể từ ngày khai giảng, KHÔNG phải "W4" của một tháng.
 * Không có ngày khai giảng thì không đoán — báo lỗi để người dùng điền vào trước.
 */
export function planRegularTests(p: Principal, classId: number, opts: {
  /** Chỉ tạo cho các em này (Kế hoạch Test xếp từng em — PR-UX2). Không truyền = cả lớp. */
  studentIds?: number[];
  /** Chỉ tạo các mốc này. Không truyền = mọi mốc của chương trình. */
  kinds?: Array<'progress' | 'final'>;
} = {}) {
  const conn = db();
  const cls = conn.prepare('SELECT * FROM classes WHERE id = ?').get(classId) as any;
  if (!cls) throw notFound('Không tìm thấy lớp');
  requireSuaLichTest(p, { classId },
    'Chỉ Head mới lập được kế hoạch kiểm tra của lớp.');

  const prog = programmeOfClass(classId);
  if (!prog || prog.scoringMode !== 'ratio') {
    throw badRequest('Lớp này không phải lớp thường. Lớp FT dùng lịch Mock Test.');
  }
  /*
   * Q13 (23/09): tuần mốc lấy từ `classProgress` — CÙNG nguồn với "đề xuất" của Kế hoạch Test
   * (`bangThuong`, `classes/schedule.ts:199`), tính từ `start_period_id` + mốc Quản lý đã sửa riêng
   * (`progress_week_override`/`final_week_override`). Trước đây hàm này tự tính từ `start_date`, bỏ qua mốc
   * đã sửa — tạo ra khác đề xuất là lỗi thầm lặng.
   */
  const progress = classProgress(classId);
  if (!progress.progressWeekStart && !progress.finalWeekStart) {
    throw badRequest('Lớp chưa có tuần khai giảng nên chưa xếp được bài. GVCN, Head hoặc Admin nhập ở Hồ sơ Lớp › ⋯ › Thông tin lớp.');
  }
  if (!prog.checkpoints.length) throw loi(400, 'Chương trình {name} chưa khai báo mốc kiểm tra nào.', { name: prog.name });

  const chonEm = opts.studentIds?.length ? opts.studentIds : null;
  const students = conn
    .prepare(
      `SELECT s.id FROM students s
         JOIN enrollments e ON e.student_id = s.id AND e.status = 'active'
        WHERE e.class_id = ? AND ${HV_DANG_HOC_SQL('s')}${
          chonEm ? ` AND s.id IN (${chonEm.map(() => '?').join(',')})` : ''}`,
    )
    .all(classId, ...(chonEm ?? [])) as any[];

  const created: number[] = [], loTrinhMoi: number[] = [];
  return tx(() => {
    for (const st of students) {
      /*
       * Lớp thường vẫn cần một "lộ trình" để gắn bài kiểm tra vào — đó chính là khoá học này.
       *
       * Nhưng KHÔNG được mượn lộ trình IELTS đang mở của em: một em chuyển từ lớp FT sang
       * Foundation là bắt đầu một khoá KHÁC, có cách chấm khác và không có target. Gắn bài
       * Foundation vào lộ trình LT1 cũ thì lịch sử học của em thành một mớ lẫn lộn.
       * Lộ trình có `route` là lộ trình IELTS; lớp thường mở lộ trình riêng.
       */
      let cycle = conn
        .prepare(
          `SELECT * FROM learning_cycles
            WHERE student_id = ? AND status = 'active' AND route IS NULL
            ORDER BY seq DESC LIMIT 1`,
        )
        .get(st.id) as any;
      if (!cycle) {
        const seq = ((conn.prepare('SELECT MAX(seq) m FROM learning_cycles WHERE student_id = ?').get(st.id) as any)?.m ?? 0) + 1;
        const info = conn
          .prepare(
            // GHI RÕ CHƯƠNG TRÌNH vào khoá học. Thiếu nó thì sau này không biết khoá này
            // chấm theo tỷ lệ hay theo band, và hồ sơ học viên sẽ dựng ra bảng band IELTS
            // cho một lớp Foundation.
            `INSERT INTO learning_cycles (student_id, seq, route, programme_code, target_score,
                                          started_at, status, note, created_at)
             VALUES (?,?, NULL, ?, NULL, ?, 'active', ?, ?)`,
          )
          .run(st.id, seq, prog.code, cls.start_date, `Khoá ${prog.name} — lớp ${cls.code}`, nowIso());
        cycle = conn.prepare('SELECT * FROM learning_cycles WHERE id = ?').get(Number(info.lastInsertRowid));
        loTrinhMoi.push(st.id);
        addJourney({
          studentId: st.id, eventType: 'cycle_start', eventDate: cls.start_date,
          title: `Bắt đầu khoá ${prog.name}`, detail: `Lớp ${cls.code}`,
          refTable: 'learning_cycles', refId: cycle.id, createdBy: p.userId,
        });
      }

      /* Mốc lấy từ `classProgress` (số tuần chụp vào lớp / bảng) — chương trình không có Giữa khoá (Pre FOU) thì bỏ mốc đó. */
      for (const kind of ['progress', 'final'] as const) {
        if (opts.kinds && !opts.kinds.includes(kind)) continue;
        const week = kind === 'progress' ? progress.progressWeekStart : progress.finalWeekStart;
        const studyWeek = kind === 'progress' ? progress.progressWeek : progress.finalWeek;
        if (!week) continue;
        const dup = conn
          .prepare(`SELECT id FROM assessment_attempts WHERE cycle_id = ? AND kind = ?`)
          .get(cycle.id, kind) as any;
        if (dup) continue;

        const period = ensurePeriod(week);
        const nextNo = ((conn.prepare(`SELECT MAX(attempt_no) m FROM assessment_attempts WHERE cycle_id = ? AND attempt_no <= ${SO_TEST_GOC}`)
          .get(cycle.id) as any)?.m ?? 0) + 1;
        const info = conn
          .prepare(
            `INSERT INTO assessment_attempts (cycle_id, student_id, attempt_no, kind, class_id, planned_period_id,
                                              status, created_by, created_at)
             VALUES (?,?,?,?,?,?, 'planned', ?,?)`,
          )
          .run(cycle.id, st.id, nextNo, kind, classId, period.id, p.userId, nowIso());
        /* Bốn môn cùng tuần khi mới lập; trải ra nhiều tuần là thao tác đổi lịch sau đó. */
        ensureSkillRows(Number(info.lastInsertRowid));
        logSchedule(Number(info.lastInsertRowid), { action: 'created', field: 'planned_period', newValue: period.code, actor: p.userId });   // HSL-MAY-CHU: như lượt FT
        created.push(Number(info.lastInsertRowid));
        addJourney({
          studentId: st.id, eventType: 'mock_scheduled', eventDate: week,
          title: `${tenBaiLop(classId, kind, nextNo) ?? ATTEMPT_KIND_LABEL[kind]} · tuần học ${studyWeek}`,
          detail: `${period.code} · lớp ${cls.code}`,
          refTable: 'assessment_attempts', refId: Number(info.lastInsertRowid), createdBy: p.userId,
        });
      }
    }
    /* Đợt 50b: "Tạo bài còn thiếu" cả lớp gồm bài tự đặt chưa qua tuần. */
    if (!opts.kinds && progress.baiThem) created.push(...taoBaiThuongMacDinh((conn.prepare(
      `SELECT id FROM learning_cycles WHERE student_id IN (${DS_JSON}) AND status = 'active' AND route IS NULL`,
    ).all(JSON.stringify(students.map((x) => x.id))) as any[]).map((r) => r.id as number), p.userId));
    if (loTrinhMoi.length) nhacNhoTheoLoTrinh(loTrinhMoi);   // N301
    writeAudit({ actorUserId: p.userId, action: 'regular.plan', entityType: 'class', entityId: classId,
      entityLabel: cls.code, after: { created: created.length, students: students.length } });
    return { created: created.length, students: students.length, programme: prog };
  });
}

/**
 * M1b (K2-23, Câu 2 = A): em VÀO LỚP THƯỜNG (thêm mới, chuyển vào, Chuyển tiếp lớp) tự có bài Giữa khoá + Cuối khoá theo mốc của lớp — không có bài thì
 * không có Case Giữa khoá. Bỏ mốc có tuần thi KẾT THÚC TRƯỚC `ngayVao`, hoặc trước tuần HV bắt đầu lộ trình (N539 ⑩: vào từ tuần sau) (không dựng bài quá hạn — lớp thường không có "lịch sử"); Pre FOU chỉ Cuối khoá
 * (lớp không có mốc thì bỏ). Việc HỆ THỐNG: KHÔNG kiểm quyền (như `taoMtMacDinh`), gọi TRONG tx của nơi mở lộ trình. Số câu SQL KHÔNG phụ thuộc số em
 * (lô 900). Chạy lại không tạo trùng. `planRegularTests` (Quản lý xếp tay, kể cả tuần đã qua) không đổi. Trả id các lượt mới.
 */
export function taoBaiThuongMacDinh(cycleIds: readonly number[], actorUserId: number | null, ngayVao: string = demoToday(),
  /** Đợt 50b-2: chỉ tạo các bài này (`<lớp>:<khoaBai>`), `chu` ghi ở lịch sử lịch và Hành trình. */ o?: { chi: ReadonlySet<string>; chu: string }): number[] {
  if (!cycleIds.length) return [];
  const conn = db();
  const cys: any[] = [];
  theoLo([...new Set(cycleIds)], (lo, ph) => { cys.push(...(conn.prepare(`SELECT id, student_id, substr(started_at, 1, 10) AS bd FROM learning_cycles WHERE id IN (${ph}) AND route IS NULL AND status = 'active'`).all(...lo) as any[])); });
  if (!cys.length) return [];
  const lopOf = new Map<number, number>();
  theoLo([...new Set(cys.map((c) => c.student_id as number))], (lo, ph) => {
    for (const r of conn.prepare(`SELECT student_id, class_id FROM enrollments WHERE student_id IN (${ph}) AND status = 'active' ORDER BY id DESC`).all(...lo) as any[]) {
      if (!lopOf.has(r.student_id)) lopOf.set(r.student_id, r.class_id);
    }
  });
  const chuongTrinh = allProgrammes();
  const ctLop = new Map<number, string | null>(), baiLop = new Map<number, string | null>();
  theoLo([...new Set(lopOf.values())], (lo, ph) => {
    for (const c of conn.prepare(`SELECT id, programme_code, bai_test FROM classes WHERE id IN (${ph})`).all(...lo) as any[]) { ctLop.set(c.id, c.programme_code ?? null); baiLop.set(c.id, c.bai_test ?? null); }
  });
  const lopThuong = [...ctLop].filter(([, ct]) => ct && chuongTrinh.get(ct)?.scoringMode === 'ratio').map(([id]) => id);
  if (!lopThuong.length) return [];
  const moc = classProgressMany(lopThuong);
  const daCo = new Set<string>(), soLuot = new Map<number, number>();
  theoLo(cys.map((c) => c.id as number), (lo, ph) => {
    for (const a of conn.prepare(`SELECT id, cycle_id, kind, attempt_no FROM assessment_attempts WHERE cycle_id IN (${ph})`).all(...lo) as any[]) {
      daCo.add(`${a.cycle_id}:${a.kind}`); daCo.add(`${a.cycle_id}#${a.attempt_no}`); soLuot.set(a.cycle_id, Math.max(soLuot.get(a.cycle_id) ?? 0, laBaiTest(a.kind, a.attempt_no) ? 0 : a.attempt_no));
    }
  });
  const moi: LuotMoi[] = [];
  for (const cy of cys) {
    const classId = lopOf.get(cy.student_id);
    if (classId === undefined || !lopThuong.includes(classId)) continue;
    const pr = moc.get(classId);
    if (!pr) continue;
    const tu = cy.bd > ngayVao ? cy.bd : ngayVao;
    for (const kind of ['progress', 'final'] as const) {
      const week = kind === 'progress' ? pr.progressWeekStart : pr.finalWeekStart;
      if (!week || daCo.has(`${cy.id}:${kind}`) || addDays(week, 6) < tu || (o && !o.chi.has(`${classId}:${kind}`))) continue;   // không tạo bài quá hạn
      const no = (soLuot.get(cy.id) ?? 0) + 1;
      soLuot.set(cy.id, no);
      moi.push({ cycleId: cy.id, studentId: cy.student_id, kind, classId, week, no });
    }
    for (const b of pr.baiThem ?? []) {   // Đợt 50b: bài tự đặt, số của bài là số chung cả chương trình
      if (b.weekStart && !daCo.has(`${cy.id}#${b.so}`) && addDays(b.weekStart, 6) >= tu && (!o || o.chi.has(`${classId}:${khoaBai('checkpoint', b.so)}`))) moi.push({ cycleId: cy.id, studentId: cy.student_id, kind: 'checkpoint', classId, week: b.weekStart, no: b.so });
    }
  }
  const ids = ghiLuotThuong(moi, ctLop, actorUserId, o?.chu ?? 'Tự xếp khi vào lớp', baiLop);
  if (o) return ids;
  /* OV-6b2, N557: lớp liên tục (PET, KET…) không có Progress / Final — HV vào lớp có luôn Checkpoint sắp tới của lớp. */
  const lienTuc = lopThuong.filter((id) => moc.get(id)?.mocLap);
  return lienTuc.length ? [...ids, ...sinhCheckpointKeTiep(lienTuc, ngayVao, actorUserId, cys.map((c) => c.id as number), true)] : ids;
}

/** N315: lý do huỷ lượt chưa điểm khi HV chuyển sang lớp đã qua mốc (hoặc không có mốc đó). */
export const LY_DO_HUY_CHUYEN_LOP = 'Chuyển lớp: lớp mới đã qua mốc';

/**
 * N315 (chủ SP 21/12): HV lớp thường chuyển lớp giữa khoá → lượt Progress / Final (N557: cả Checkpoint) CHƯA có điểm nào theo lớp MỚI: tuần mốc của lớp mới (lớp + GV chấm
 * đã đổi ở nơi gọi qua `class_id`); lớp mới đã qua mốc (tuần mốc kết thúc trước `ngay`) hoặc không có mốc → huỷ. Lượt có điểm (dù một môn) không đụng (N71).
 * N564: Checkpoint giữ số của HV; mỗi lượt (số nhỏ trước) nhận lượt sắp tới kế tiếp của lớp mới mà HV chưa giữ, không trùng tuần lượt khác của HV. Lượt đã có điểm
 * một phần chỉ gắn vào lượt lớp gần tuần nhất, không dời. `them` = lượt Head đang xếp (`taoCheckpointTay`). `luot` trả lượt lớp của từng Checkpoint.
 * Môn đã huỷ giữ nguyên. Việc HỆ THỐNG: không kiểm quyền, chạy TRONG tx của nơi gọi. Số câu không theo số lượt (≤ 1 đọc + 2 câu mỗi tuần mốc + huỷ theo lô).
 * Chạy lại không đổi thêm (lượt đã đúng tuần bỏ qua). Trả id đã dời / đã huỷ.
 */
export function theoLopMoiKhiChuyen(ids: readonly number[], toClassId: number, ngay: string, actorUserId: number | null,
  them?: { no: number; tuan: string }): { doi: number[]; huy: number[]; luot: Map<number, number> } {
  const ra = { doi: [] as number[], huy: [] as number[], luot: new Map<number, number>() };
  if (!ids.length || programmeOfClass(toClassId)?.scoringMode !== 'ratio') return ra;
  const conn = db();
  const lopMoi = conn.prepare('SELECT code, bai_test, moc_lap FROM classes WHERE id = ?').get(toClassId) as any, ma = lopMoi?.code ?? '';
  const luot: any[] = [], coDiem: any[] = [];
  const CO_DIEM = `EXISTS (SELECT 1 FROM assessment_scores s WHERE s.attempt_id = a.id AND (s.band IS NOT NULL OR s.raw_score IS NOT NULL))`;
  theoLo([...new Set(ids)], (lo, ph) => {
    for (const a of conn.prepare(`SELECT a.id, a.student_id, a.cycle_id, a.kind, a.attempt_no, a.luot_lop, a.planned_period_id, ${CO_DIEM} co_diem,${lopMoi?.moc_lap ? `
        ${CUA_HV_SQL('a')} cua_hv,` : ''}
        EXISTS (SELECT 1 FROM attempt_skills k WHERE k.attempt_id = a.id AND k.sit_status != 'cancelled' AND COALESCE(k.planned_period_id, 0) != COALESCE(a.planned_period_id, 0)) lech
      FROM assessment_attempts a WHERE a.id IN (${ph}) AND (a.kind IN ('progress', 'final') OR (a.kind = 'checkpoint' AND (a.attempt_no > ${SO_BAI_GOC}${lopMoi?.moc_lap ? ` OR a.attempt_no <= ${SO_TEST_GOC}` : ''}))) AND a.status = 'planned'
        AND (NOT ${CO_DIEM}${lopMoi?.moc_lap ? ` OR (a.kind = 'checkpoint' AND a.attempt_no <= ${SO_TEST_GOC})` : ''}) ORDER BY a.attempt_no`).all(...lo) as any[]) (a.co_diem ? coDiem : luot).push(a);
  });
  if (!luot.length && !coDiem.length) return ra;
  const pr = classProgressMany([toClassId]).get(toClassId);
  const cp = lopMoi?.moc_lap ? lichKemThem(toClassId, ids, them) : [];
  const tuanCp = xepLuotLop([...coDiem, ...luot.filter((a) => a.kind === 'checkpoint' && !laBaiTest(a.kind, a.attempt_no))], cp, toClassId, ngay, them, ra.luot);
  ghiLuotLop([...coDiem, ...luot], ra.luot);
  const tuanMoc = (a: { id: number; kind: string; attempt_no: number }) => {
    if (a.kind === 'checkpoint' && !laBaiTest(a.kind, a.attempt_no)) return tuanCp.get(a.id) ?? null;
    const w = a.kind === 'checkpoint' ? pr?.baiThem?.find((b) => b.so === a.attempt_no)?.weekStart : a.kind === 'progress' ? pr?.progressWeekStart : pr?.finalWeekStart;
    return w && addDays(w, 6) >= ngay ? w : null;
  };
  const tuan = ensurePeriods([...new Set(luot.map((a) => tuanMoc(a)).filter((w): w is string => !!w))]);
  const theoTuan = new Map<number, any[]>();
  for (const a of luot) {
    const w = tuanMoc(a);
    if (!w) { ra.huy.push(a.id); continue; }
    const t = tuan.get(w)!;
    if (a.planned_period_id === t.id && !a.lech) continue;
    (theoTuan.get(t.id) ?? theoTuan.set(t.id, []).get(t.id)!).push(a);
  }
  const codeCu = tuanTheoId(luot.map((a) => a.planned_period_id).filter(Boolean));
  const now = nowIso();
  for (const [pid, ds] of theoTuan) {
    const dsId = ds.map((a) => a.id as number);
    theoLo(dsId, (lo, ph) => {
      conn.prepare(`UPDATE assessment_attempts SET planned_period_id = ?, tuan_goc_id = ?, updated_at = ? WHERE id IN (${ph})`).run(pid, pid, now, ...lo);
      conn.prepare(`UPDATE attempt_skills SET planned_period_id = ?, plan_source = 'auto', updated_at = ? WHERE sit_status != 'cancelled' AND attempt_id IN (${ph})`).run(pid, now, ...lo);
    }, THAM_SO_TOI_DA - 3);
    const code = [...tuan.values()].find((t) => t.id === pid)!.code;
    for (const a of ds) logSchedule(a.id, { action: 'moved', field: 'planned_period', oldValue: codeCu.get(a.planned_period_id)?.code ?? null, newValue: code, reason: `Theo lớp ${ma}`, actor: actorUserId });
    chenNhieuDong('INSERT INTO journey_events (student_id, cycle_id, event_type, event_date, title, detail, ref_table, ref_id, created_by, created_at)',
      ds.map((a) => [a.student_id, a.cycle_id, 'mock_scheduled', ngay, `${tenBaiTu(lopMoi?.bai_test, a.kind, a.attempt_no) ?? (a.kind === 'checkpoint' ? nhanBai(khoaBai(a.kind, a.attempt_no)) : ATTEMPT_KIND_LABEL[a.kind as AttemptKind])} theo lớp ${ma} · ${code}`, null, 'assessment_attempts', a.id, actorUserId, now]));
    ra.doi.push(...dsId);
  }
  capNhatConOCho(ra.doi);
  huyLuotChuaDiem(actorUserId, ra.huy, LY_DO_HUY_CHUYEN_LOP);
  return ra;
}

/** Tuần test muộn nhất của lượt (môn còn thi); null = đang trống tuần. */
const TUAN_CP_SQL = (a: string) => `(SELECT MAX(rp.week_start) FROM attempt_skills k JOIN report_periods rp ON rp.id = k.planned_period_id
                  WHERE k.attempt_id = ${a}.id AND k.required = 1 AND k.sit_status != 'cancelled')`;
/** Mọi Checkpoint còn hiệu lực cùng lộ trình với lượt `a`: [id, lớp, lượt của lớp, tuần]. */
const CUA_HV_SQL = (a: string) => `(SELECT json_group_array(json_array(x.id, x.class_id, ${LUOT_LOP_SQL('x')}, ${TUAN_CP_SQL('x')})) FROM assessment_attempts x
          WHERE x.cycle_id = ${a}.cycle_id AND x.kind = 'checkpoint' AND x.attempt_no <= ${SO_TEST_GOC} AND x.status != 'cancelled')`;
/** Ghi lượt của lớp cho các lượt đổi khác (một câu mỗi lượt lớp). */
function ghiLuotLop(ds: readonly any[], luot: ReadonlyMap<number, number>): void {
  const theoLuot = new Map<number, number[]>();
  for (const a of ds) { const l = luot.get(a.id); if (l && l !== luotLop(a)) (theoLuot.get(l) ?? theoLuot.set(l, []).get(l)!).push(a.id); }
  for (const [l, id] of theoLuot) theoLo(id, (lo, ph) => { db().prepare(`UPDATE assessment_attempts SET luot_lop = NULLIF(?, attempt_no) WHERE id IN (${ph})`).run(l, ...lo); }, THAM_SO_TOI_DA - 1);
}
/**
 * N564: Checkpoint đã có điểm tự về lớp HV đang học (`veLopDangHoc`, lớp đã ghi): gắn vào lượt của lớp gần tuần nhất, không đổi tuần.
 * Đợt 71e: lượt đó HV đang giữ bằng bài CHƯA thi ở tuần SAU thì bài chưa thi dời sang lượt sau của lớp. Mọi bài phải dời đều có chỗ, không bài nào sớm lên, thì mới dời;
 * không thì để nguyên và bài có điểm lấy lượt kế: KHÔNG BAO GIỜ huỷ bài chưa thi ở đây. Bài về lớp mà chưa có điểm (gõ "-") không đẩy bài khác (N562).
 * Lượt chỉ mình HV này có (`chung` không thấy) cũng không đẩy: dời đi thì không còn lượt nào để về.
 */
export function ganLuotLop(ids: readonly number[], classId: number): void {
  if (!lopDayDu().get(classId)?.moc_lap) return;
  const CO_DIEM = `EXISTS (SELECT 1 FROM assessment_scores s WHERE s.attempt_id = a.id AND (s.band IS NOT NULL OR s.raw_score IS NOT NULL))`;
  /* `co_diem` = 1 cho `xepLuotLop`: bài đã qua thì gắn lượt gần tuần nhất, không dời; `co_that` = có điểm thật. */
  const ds = db().prepare(`SELECT a.id, a.cycle_id, a.attempt_no, a.luot_lop, 1 AS co_diem, ${CO_DIEM} AS co_that, ${CUA_HV_SQL('a')} AS cua_hv FROM assessment_attempts a
    WHERE a.id IN (${DS_JSON}) AND a.kind = 'checkpoint' AND a.attempt_no <= ${SO_TEST_GOC} ORDER BY a.attempt_no`).all(JSON.stringify(ids)) as any[];
  if (!ds.length) return;
  const homNay = demoToday(), lich = luotCheckpointLop([classId], ids).get(classId) ?? [], cuaHv = new Map(ds.map((a) => [a.id as number, a.cua_hv as string | null]));
  const coThat = [...new Set(ds.filter((a) => a.co_that).map((a) => a.cycle_id as number))];
  const cho = (coThat.length ? db().prepare(`SELECT a.id, a.cycle_id, a.attempt_no, a.luot_lop, ${TUAN_CP_SQL('a')} AS tuan FROM assessment_attempts a
    WHERE a.cycle_id IN (${DS_JSON}) AND a.class_id = ? AND a.kind = 'checkpoint' AND a.attempt_no <= ${SO_TEST_GOC} AND a.status = 'planned' AND a.id NOT IN (${DS_JSON})
      AND NOT ${CO_DIEM} ORDER BY a.attempt_no`)
    .all(JSON.stringify(coThat), classId, JSON.stringify(ids)).filter((a: any) => a.tuan && a.tuan > homNay) : []) as any[];
  const chung = new Set(cho.length ? (luotCheckpointLop([classId], [...ids, ...cho.map((a) => a.id)]).get(classId) ?? []).map((l) => l.no) : []);
  let nhuong = cho.filter((a) => chung.has(luotLop(a)));
  for (;;) {
    const id = new Set(nhuong.map((a) => a.id as number)), luot = new Map<number, number>();
    for (const a of ds) a.cua_hv = JSON.stringify((JSON.parse(cuaHv.get(a.id) ?? '[]') as [number, ...unknown[]][]).filter(([x]) => !id.has(x)));
    xepLuotLop(ds, lich, classId, '', undefined, luot);
    ghiLuotLop(ds, luot);
    for (const a of ds) a.luot_lop = luot.get(a.id);   // vòng sau so với số vừa ghi
    const lay = new Map(ds.map((a) => [`${a.cycle_id}:${luot.get(a.id)}`, !!a.co_that]));
    const dung = nhuong.filter((a) => lay.has(`${a.cycle_id}:${luotLop(a)}`)), day = new Set(dung.map((a) => a.cycle_id as number));
    if (!day.size) return;
    /* Tính trước đúng như `theoLopMoiKhiChuyen` sẽ xếp. Lộ trình nào có bài hết chỗ, sớm lên, hoặc bị bài không điểm chiếm thì thôi dời, xếp lại từ đầu. */
    const di = nhuong.filter((a) => day.has(a.cycle_id)), diId = di.map((a) => a.id as number);
    const cua = new Map((db().prepare(`SELECT a.id, ${CUA_HV_SQL('a')} AS cua_hv FROM assessment_attempts a WHERE a.id IN (${DS_JSON})`).all(JSON.stringify(diId)) as any[]).map((r) => [r.id, r.cua_hv]));
    const tuanMoi = xepLuotLop(di.map((a) => ({ ...a, co_diem: 0, cua_hv: cua.get(a.id) })), lichKemThem(classId, diId), classId, homNay, undefined, new Map());
    const hong = new Set([...dung.filter((a) => !lay.get(`${a.cycle_id}:${luotLop(a)}`)), ...di.filter((a) => !((tuanMoi.get(a.id) ?? '') >= a.tuan))].map((a) => a.cycle_id as number));
    if (!hong.size) { theoLopMoiKhiChuyen(diId, classId, homNay, null); return; }
    nhuong = nhuong.filter((a) => !hong.has(a.cycle_id));
  }
}
/**
 * N564 (phần của `theoLopMoiKhiChuyen`): gắn từng Checkpoint đi theo HV vào một lượt của lớp mới `cp` (ghi vào `luot`), trả tuần của lượt được dời; lượt không có tuần
 * là lượt sẽ huỷ. Lượt huỷ và lượt có điểm mà lớp không còn lượt nào để gắn thì mang lượt kế của lớp, nên khôi phục tay cũng không làm số của lớp nhảy theo số HV.
 */
function xepLuotLop(ds: readonly any[], cp: readonly { no: number; tuan: string | null }[], classId: number, ngay: string, them: { no: number } | undefined, luot: Map<number, number>): Map<number, string> {
  const tuan = new Map<number, string>(), laDi = new Set(ds.map((a) => a.id as number)), giuCua = new Map<number, { luot: Set<number>; tuan: Set<string>; cu: Map<number, string | null> }>();
  for (const a of ds) {
    let g = giuCua.get(a.cycle_id);
    if (!g) {
      giuCua.set(a.cycle_id, g = { luot: new Set(), tuan: new Set(), cu: new Map() });
      const coDiem = new Set(ds.filter((x) => x.co_diem).map((x) => x.id as number));
      for (const [id, lop, l, w] of JSON.parse(a.cua_hv ?? '[]') as [number, number, number, string | null][]) {
        if (!laDi.has(id) && lop === classId) g.luot.add(l);
        if ((!laDi.has(id) || coDiem.has(id)) && w) g.tuan.add(w);
        g.cu.set(id, w);
      }
    }
    const trong = cp.filter((l) => !g.luot.has(l.no));
    const cu = g.cu.get(a.id), xa = (w: string | null) => (w && cu ? Math.abs(Date.parse(w) - Date.parse(cu)) : 1e15);
    const nhan = a.co_diem ? [...trong].sort((x, y) => xa(x.tuan) - xa(y.tuan))[0]
      : trong.find((l) => l.no === them?.no || (conToi(l.tuan, ngay) && !g.tuan.has(l.tuan)));
    const no = nhan?.no ?? 1 + Math.max(0, ...cp.map((l) => l.no), ...g.luot);
    luot.set(a.id, no); g.luot.add(no);
    if (nhan?.tuan && !a.co_diem) { tuan.set(a.id, nhan.tuan); g.tuan.add(nhan.tuan); }
  }
  return tuan;
}

/** Lý do huỷ của Checkpoint tự sinh đã ẩn từ 06/11 (dữ liệu cũ): Head xếp tay hoặc lớp tới đúng số đó thì mở lại đúng lượt; Checkpoint Head bỏ mang lý do khác, hệ thống không tự xếp lại. */
export const LY_DO_TAT_CP = 'Tạm tắt Checkpoint tự sinh (chủ SP 06/11)';
/** Chữ Hành trình / lịch sử lịch của lượt Checkpoint TỰ SINH (`sinhCheckpointKeTiep`). */
export const CHI_TIET_CP_TU_SINH = 'Tự xếp Checkpoint kế tiếp';
/** Chữ của lượt Checkpoint QL xếp tay (Kế hoạch Test, `taoCheckpointTay`). */
export const CHI_TIET_CP_TAY = 'Head xếp Checkpoint';
const CHI_TIET_TEST_TAY = 'Head xếp Test';   // Đợt 50a

type LuotMoi = { cycleId: number; studentId: number; kind: 'progress' | 'final' | 'checkpoint'; classId: number; week: string; no: number; /** N564: lượt của lớp, khi khác `no`. */ luot?: number };

/**
 * GHI lượt lớp thường mới (trong tx của nơi gọi): lượt + dòng lịch từng môn (bộ môn theo chương trình lớp) + Hành trình. Số câu SQL không phụ thuộc
 * số em (lô 900). `attempt_no` duy nhất theo lộ trình nên đọc lại id theo (lộ trình, số). Trả id theo đúng thứ tự `moi`.
 */
function ghiLuotThuong(moi: readonly LuotMoi[], ctLop: Map<number, string | null>, actorUserId: number | null, chiTiet: string,
  /** `classes.bai_test` nơi gọi đã đọc. */ baiLop?: ReadonlyMap<number, string | null>): number[] {
  if (!moi.length) return [];
  const conn = db();
  const tuan = ensurePeriods([...new Set(moi.map((m) => m.week))]);
  const now = nowIso();
  chenNhieuDong(
    'INSERT INTO assessment_attempts (cycle_id, student_id, attempt_no, kind, class_id, planned_period_id, luot_lop, status, created_by, created_at)',
    moi.map((m) => [m.cycleId, m.studentId, m.no, m.kind, m.classId, tuan.get(m.week)!.id, m.luot && m.luot !== m.no ? m.luot : null, 'planned', actorUserId, now]));
  /* INSERT nhiều dòng không trả id → đọc lại theo (lộ trình, số lượt) — khoá duy nhất của bảng. */
  const idOf = new Map<string, number>();
  theoLo([...new Set(moi.map((m) => m.cycleId))], (lo, ph) => {
    for (const a of conn.prepare(`SELECT id, cycle_id, attempt_no FROM assessment_attempts WHERE cycle_id IN (${ph})`).all(...lo) as any[]) {
      idOf.set(`${a.cycle_id}:${a.attempt_no}`, a.id);
    }
  });
  const ids = moi.map((m) => idOf.get(`${m.cycleId}:${m.no}`)!);
  /* = `ensureSkillRows` của lượt mới: bộ môn theo chương trình lớp (FOU/BE/ELE 4 môn, Pre FOU Tổng hợp, PET L+S R+W), tuần theo lượt. Một câu mỗi chương trình. */
  const theoCt = new Map<string | null, { bo: readonly string[]; ids: number[] }>();
  moi.forEach((m, i) => {
    const ct = ctLop.get(m.classId) ?? null;
    if (!theoCt.has(ct)) theoCt.set(ct, { bo: boMonLich(ct, programmeByCode(ct)?.skills), ids: [] });
    theoCt.get(ct)!.ids.push(ids[i]);
  });
  for (const { bo, ids: dsId } of theoCt.values()) {
    const mon = bo.map((_, i) => `SELECT ? AS skill, ${i} AS thu`).join(' UNION ALL ');
    theoLo(dsId, (lo, ph) => {
      conn.prepare(
        `INSERT INTO attempt_skills (attempt_id, skill, required, planned_period_id, plan_source, sit_status, created_at)
         SELECT a.id, k.skill, CASE WHEN EXISTS (SELECT 1 FROM attempt_skill_skips x WHERE x.attempt_id = a.id AND x.skill = k.skill) THEN 0 ELSE 1 END,
                a.planned_period_id, 'auto', 'scheduled', ?
           FROM assessment_attempts a CROSS JOIN (${mon}) k WHERE a.id IN (${ph}) ORDER BY a.id, k.thu`).run(now, ...bo, ...lo);
    }, THAM_SO_TOI_DA - bo.length - 1);
  }
  apMonChoLuotMoi(ids);   // N155: môn đăng ký lớp thường — môn không học rời bài mới
  capNhatConOCho(ids);   // TD7b: lượt mới + dòng lịch chèn bằng SQL lô
  /* HSL-MAY-CHU: dòng "created" của lịch sử lịch như lượt FT (`taoMtMacDinh`) — trang lượt đọc lịch sử từ đây. */
  chenNhieuDong(
    'INSERT INTO attempt_schedule_history (attempt_id, action, field, old_value, new_value, reason, actor_user_id, created_at)',
    moi.map((m, i) => [ids[i], 'created', 'planned_period', null, tuan.get(m.week)!.code, chiTiet, actorUserId, now]));
  chenNhieuDong(
    'INSERT INTO journey_events (student_id, cycle_id, event_type, event_date, title, detail, ref_table, ref_id, created_by, created_at)',
    moi.map((m, i) => [m.studentId, m.cycleId, 'mock_scheduled', m.week,
      `${tenBaiTu(baiLop ? baiLop.get(m.classId) : baiTestLop(m.classId), m.kind, m.no) ?? (m.kind === 'checkpoint' ? nhanBai(khoaBai(m.kind, m.no)) : ATTEMPT_KIND_LABEL[m.kind])} · ${tuan.get(m.week)!.code}`,
      chiTiet, 'assessment_attempts', ids[i], actorUserId, now]));
  return ids;
}

/** N557: các Checkpoint của từng lớp liên tục (số 1–100, chưa huỷ), theo lượt của lớp (`luotLop`, N564): tuần = tuần nhiều HV nhất, null = đang trống tuần. `bo` = lượt không tính. Một câu mỗi lô lớp. */
export function luotCheckpointLop(classIds: readonly number[], bo: readonly number[] = []): Map<number, { no: number; tuan: string | null }[]> {
  const ra = new Map<number, { no: number; tuan: string | null }[]>();
  theoLo([...new Set(classIds)], (lo, ph) => {
    for (const r of db().prepare(
      `SELECT class_id, no, tuan FROM (
         SELECT a.class_id, ${LUOT_LOP_SQL('a')} AS no, ${TUAN_CP_SQL('a')} AS tuan
           FROM assessment_attempts a WHERE a.class_id IN (${ph}) AND a.kind = 'checkpoint' AND a.attempt_no <= ${SO_TEST_GOC} AND a.status != 'cancelled'
            AND a.id NOT IN (SELECT value FROM json_each(?)))
        GROUP BY class_id, no, tuan ORDER BY class_id, no, tuan IS NULL, COUNT(*) DESC, tuan`,
    ).all(...lo, JSON.stringify(bo)) as any[]) {
      const ds = ra.get(r.class_id) ?? ra.set(r.class_id, []).get(r.class_id)!;
      if (ds.at(-1)?.no !== r.no) ds.push({ no: r.no, tuan: r.tuan ?? null });
    }
  }, THAM_SO_TOI_DA - 1);
  return ra;
}
const conToi = (tuan: string | null, homNay: string): tuan is string => !!tuan && addDays(tuan, 6) >= homNay;

/** Một lượt trong lộ trình của HV, đủ để chọn số Checkpoint. */
export type LuotHv = { id: number; attempt_no: number; luot_lop: number | null; kind: string; status: string; cancel_reason: string | null; class_id: number | null; da_thi?: number; o_lai?: number; tuan?: string | null };
const laCp = (a: { kind: string; attempt_no: number }) => a.kind === 'checkpoint' && !laBaiTest(a.kind, a.attempt_no);
/** Mọi lượt của một lộ trình (kể cả đã huỷ), kèm đã thi chưa, tuần, và `o_lai` = còn ô chờ chấm từ trước tuần HV vào lớp đang học (N71, cùng điều kiện `diTheo` ở `luatLoTrinh`). */
export const luotCuaLoTrinh = (cycleId: number): LuotHv[] => db().prepare(
  `SELECT a.id, a.attempt_no, a.luot_lop, a.kind, a.status, a.cancel_reason, a.class_id, ${DA_THI_SQL('a')} AS da_thi, ${TUAN_CP_SQL('a')} AS tuan,
      COALESCE(${O_CHO_TU_SQL} < (SELECT date(substr(MAX(e.started_at), 1, 10), '-6 days', 'weekday 1') FROM enrollments e WHERE e.student_id = a.student_id AND e.status = 'active'), 0) AS o_lai
     FROM assessment_attempts a WHERE a.cycle_id = ? ORDER BY a.attempt_no`).all(cycleId) as any[];
/** Checkpoint HV đang giữ ở lượt `luot` của lớp. */
const giuLuot = (ds: readonly LuotHv[], classId: number, luot: number) => ds.find((a) => laCp(a) && a.status !== 'cancelled' && a.class_id === classId && luotLop(a) === luot);
/** Checkpoint chưa thi còn nằm ở lớp khác (dữ liệu trước N562). Bài đã thi còn chờ GV lớp cũ chấm (`o_lai`) thì không. */
const sotLopKhac = (ds: readonly LuotHv[], classId: number) => ds.filter((a) => laCp(a) && a.status === 'planned' && a.class_id !== classId && !a.da_thi && !a.o_lai);
/**
 * N564: số của HV cho lượt `luot` của lớp = số lớn hơn giữa `luot` và (số lớn nhất HV đang có + 1). `cu` = lượt đã huỷ mang số đó → mở lại, không tạo mới.
 * Lượt của chính lớp này đã huỷ → mở lại đúng lượt đó, trừ khi HV đã có số lớn hơn (số không đi lùi). Lượt SAU `luot` của chính lớp này không tính: xếp bù lượt cũ vẫn mang số của lượt cũ.
 */
export function soCuaHv(ds: readonly LuotHv[], classId: number, luot: number): { no: number; cu: LuotHv | null } {
  const lon = Math.max(0, ...ds.filter((a) => laCp(a) && a.status !== 'cancelled' && (a.class_id !== classId || luotLop(a) < luot)).map((a) => a.attempt_no));
  const huy = ds.find((a) => laCp(a) && a.status === 'cancelled' && a.cancel_reason !== LY_DO_HUY_CHUYEN_LOP && a.class_id === classId && luotLop(a) === luot && a.attempt_no > lon);
  if (huy) return { no: huy.attempt_no, cu: huy };
  let no = Math.max(luot, 1 + lon);
  for (;; no += 1) {
    const cu = ds.find((a) => a.attempt_no === no);
    if (!cu) return { no, cu: null };
    if (laCp(cu) && cu.status === 'cancelled') return { no, cu };
  }
}
/** Lịch lớp kèm lượt Head đang xếp (`them`). */
const lichKemThem = (classId: number, bo: readonly number[], them?: { no: number; tuan: string }) =>
  (luotCheckpointLop([classId], bo).get(classId) ?? []).filter((l) => l.no !== them?.no).concat(them ?? []).sort((x, y) => x.no - y.no);
/** Số bài HV sẽ mang khi Head xếp lượt `luot` của lớp vào `tuan` (tính trước `taoCheckpointTay`, không ghi): lượt chưa thi ở lớp cũ đi theo lịch lớp trước, giữ số. */
export function soSapXep(ds: readonly LuotHv[], classId: number, luot: number, tuan: string): number {
  const sot = sotLopKhac(ds, classId);
  if (!sot.length) return soCuaHv(ds, classId, luot).no;
  const them = { no: luot, tuan }, ganLuot = new Map<number, number>(), cua_hv = JSON.stringify(ds.filter((a) => laCp(a) && a.status !== 'cancelled').map((a) => [a.id, a.class_id, luotLop(a), a.tuan]));
  const coTuan = xepLuotLop(sot.map((a) => ({ id: a.id, cycle_id: 0, cua_hv })), lichKemThem(classId, sot.map((a) => a.id), them), classId, demoToday(), them, ganLuot);
  const sau = ds.map((a): LuotHv => (!ganLuot.has(a.id) ? a : { ...a, class_id: classId, luot_lop: ganLuot.get(a.id)!, ...(coTuan.has(a.id) ? {} : { status: 'cancelled', cancel_reason: LY_DO_HUY_CHUYEN_LOP }) }));
  return giuLuot(sau, classId, luot)?.attempt_no ?? soCuaHv(sau, classId, luot).no;
}
/**
 * Cột Checkpoint của từng lượt trên bảng MỘT lớp mà bảng đó kèm cả lượt HV thi ở lớp cũ (cùng lộ trình): lượt của lớp này → `luotLop`; lượt lớp cũ → số của HV như trước,
 * nhưng HV có lượt lệch số ở lớp này thì null (không vào cột nào: số của lớp cũ không còn cùng nghĩa với cột của lớp). HV chưa có lượt ở lớp này: chỉ vào cột lớp đang có,
 * không làm lớp mọc thêm cột; lớp chưa có lượt nào thì như trước. `ds` = lượt của cả lớp.
 */
export function cotCuaLop(classId: number, ds: readonly any[]): (a: any) => number | null {
  const cua = ds.filter((a) => a.class_id === classId && laCp(a) && a.status !== 'cancelled'), co = new Set(cua.map((a) => a.cycle_id)), cot = new Set(cua.map(luotLop));
  const lech = new Set(cua.filter((a) => a.luot_lop != null).map((a) => a.cycle_id));
  return (a) => (!laCp(a) ? a.attempt_no : a.class_id === classId ? luotLop(a)
    : lech.has(a.cycle_id) || (!co.has(a.cycle_id) && cot.size > 0 && !cot.has(a.attempt_no)) ? null : a.attempt_no);
}
/** Tên bài theo số của HV khi khác lượt của lớp ("Checkpoint 4"); bằng nhau → undefined. Chữ phụ của ô ở màn theo lớp. */
export const nhanHvKhacLop = (classId: number | null, a: { kind: string; attempt_no: number; luot_lop?: number | null }): string | undefined =>
  (luotLop(a) === a.attempt_no ? undefined : tenBaiLop(classId, a.kind, a.attempt_no) ?? nhanBai(khoaBai(a.kind, a.attempt_no)));

/**
 * OV-6b2, N557 — CHECKPOINT KẾ TIẾP của lớp liên tục (PET, KET…), số và tuần chung cả lớp. HV còn Checkpoint chờ thi (hoặc đang trống tuần) ở lớp → chưa xếp gì.
 *  · `vaoLop` (HV vừa vào lớp, công tắc tắt): nhận mọi lượt của lớp từ tuần này trở đi.
 *  · Lớp BẬT "Tự xếp Checkpoint" (`classes.cp_tu_dong`): nhận lượt kế lớp đang có, chưa có thì xếp `checkpointKe` (lớp chưa có lượt nào thì chờ Head). Một lượt một lần.
 * Head đã bỏ lượt đó ở lớp này → không xếp lại; lượt ẩn từ 06/11 (`LY_DO_TAT_CP`) hoặc huỷ lúc chuyển lớp → mở lại, tuần mới. Không xếp lượt trước tuần HV bắt đầu.
 * N564: so theo lượt của lớp (`luotLop`), HV mang số của mình (`soCuaHv`); lượt trùng tuần với Checkpoint HV đang có (kể cả ở lớp cũ) thì bỏ qua.
 * Gọi: HV vào lớp (`taoBaiThuongMacDinh`), sau khi nhập điểm (`refreshRegularOutcome`), quét khi đọc (`quetCheckpoint`), quét thứ Hai, lúc bật (`datCpTuDong`).
 * Chạy lặp vô hại. `classIds` null = mọi lớp đang bật; `cycleIds` = chỉ các lộ trình này. Trả id lượt mới / mở lại.
 */
export function sinhCheckpointKeTiep(classIds: readonly number[] | null, homNay: string = demoToday(), actorUserId: number | null = null,
  cycleIds?: readonly number[], vaoLop = false): number[] {
  const conn = db();
  const lop: any[] = [];
  const cauLop = `SELECT c.id, c.programme_code, c.moc_lap, c.cp_tu_dong FROM classes c
    WHERE ${LIEN_TUC_SQL('c')} AND c.moc_lap > 0 AND c.status = 'active'${vaoLop ? '' : ' AND c.cp_tu_dong = 1'}`;
  if (classIds) theoLo([...new Set(classIds)], (lo, ph) => { lop.push(...(conn.prepare(`${cauLop} AND c.id IN (${ph})`).all(...lo) as any[])); });
  else lop.push(...(conn.prepare(cauLop).all() as any[]));
  if (!lop.length) return [];
  const lichCp = luotCheckpointLop(lop.map((c) => c.id as number));
  /* Đợt 71e: lượt duy nhất toàn bài HV mang từ lớp cũ sang (tạo trước lúc vào lớp, từ đó chưa ai xếp, dời theo lớp này) thì lớp vẫn chưa có lượt nào.
     ponytail: chỉ hỏi khi lớp có đúng một lượt (một câu); một HV mang hai bài dở sang thì chưa bắt, cần thì bỏ điều kiện `size`. */
  const motLuot = [...lichCp].filter(([, l]) => l.length === 1).map(([id]) => id);
  if (motLuot.length) for (const r of conn.prepare(`SELECT a.class_id AS id FROM assessment_attempts a
      LEFT JOIN enrollments e ON e.student_id = a.student_id AND e.class_id = a.class_id AND e.status = 'active'
     WHERE a.class_id IN (${DS_JSON}) AND a.kind = 'checkpoint' AND a.attempt_no <= ${SO_TEST_GOC} AND a.status != 'cancelled'
     GROUP BY a.class_id HAVING MIN(COALESCE(a.created_at < e.created_at AND NOT EXISTS (SELECT 1 FROM attempt_schedule_history h
        WHERE h.attempt_id = a.id AND h.created_at >= e.created_at AND h.action IN ('created', 'recreated', 'moved', 'restored', 'reopened', 'week_set', 'skill_week_set')), 0)) = 1`).all(JSON.stringify(motLuot)) as any[]) lichCp.delete(r.id);
  const lopId = new Map(lop.filter((c) => lichCp.has(c.id)).map((c) => [c.id as number, c]));   // lớp chưa có Checkpoint nào: chờ Head xếp lượt đầu
  if (!lopId.size) return [];
  const chon = cycleIds ? new Set(cycleIds) : null;
  const em: { cycleId: number; studentId: number; classId: number; batDau: string }[] = [];
  theoLo([...lopId.keys()], (lo, ph) => {
    for (const r of conn.prepare(
      `SELECT e.class_id, cy.id AS cycle_id, cy.student_id, substr(cy.started_at, 1, 10) AS bd FROM enrollments e
         JOIN students s ON s.id = e.student_id AND ${HV_DANG_HOC_SQL('s')}
         JOIN learning_cycles cy ON cy.student_id = e.student_id AND cy.status = 'active' AND cy.route IS NULL
        WHERE e.class_id IN (${ph}) AND e.status = 'active'`,
    ).all(...lo) as any[]) if (!chon || chon.has(r.cycle_id)) em.push({ cycleId: r.cycle_id, studentId: r.student_id, classId: r.class_id, batDau: r.bd ?? '' });
  });
  if (!em.length) return [];
  /* Lượt của các lộ trình theo số (khoá duy nhất), kèm tuần thi muộn nhất của môn còn thi. */
  const luotCua = new Map<number, any[]>();
  theoLo([...new Set(em.map((e) => e.cycleId))], (lo, ph) => {
    for (const a of conn.prepare(
      `SELECT a.id, a.cycle_id, a.class_id, a.attempt_no, a.luot_lop, a.kind, a.status, a.cancel_reason, ${TUAN_CP_SQL('a')} AS tuan
         FROM assessment_attempts a WHERE a.cycle_id IN (${ph}) ORDER BY a.attempt_no`,
    ).all(...lo) as any[]) (luotCua.get(a.cycle_id) ?? luotCua.set(a.cycle_id, []).get(a.cycle_id)!).push(a);
  });
  const moi: LuotMoi[] = [], moLai: { id: number; classId: number; week: string; luot: number }[] = [];
  for (const e of em) {
    const c = lopId.get(e.classId), cuaLop = lichCp.get(e.classId)!, cuaEm = luotCua.get(e.cycleId) ?? [];
    const cua = cuaEm.filter((a) => laCp(a) && a.status !== 'cancelled'), tuanBan = new Set(cua.map((a) => a.tuan));
    const cuoi = cua.filter((a) => a.class_id === e.classId).sort((x, y) => luotLop(x) - luotLop(y)).at(-1);
    const cho = !!cuoi && cuoi.status !== 'done' && (!cuoi.tuan || conToi(cuoi.tuan, homNay));   // còn chờ thi, hoặc đang trống tuần
    const toi = cuaLop.filter((l) => l.no > (cuoi ? luotLop(cuoi) : 0) && conToi(l.tuan, homNay) && addDays(l.tuan, 6) >= e.batDau) as { no: number; tuan: string }[];
    const ke = !c.cp_tu_dong ? (vaoLop ? toi : []) : cho ? [] : toi.length ? [toi[0]]
      : cuaLop.at(-1)!.tuan ? [checkpointKe({ mocLap: c.moc_lap, khaiGiang: null, luot: cuaLop, homNay })].filter((l) => addDays(l.tuan, 6) >= e.batDau) : [];
    for (const l of ke) {
      if (tuanBan.has(l.tuan) || cuaEm.some((a) => laCp(a) && a.status === 'cancelled' && a.class_id === e.classId && luotLop(a) === l.no && a.cancel_reason !== LY_DO_TAT_CP && a.cancel_reason !== LY_DO_HUY_CHUYEN_LOP)) continue;
      const { no, cu } = soCuaHv(cuaEm, e.classId, l.no);
      if (cu) moLai.push({ id: cu.id, classId: e.classId, week: l.tuan, luot: l.no });
      else moi.push({ cycleId: e.cycleId, studentId: e.studentId, kind: 'checkpoint', classId: e.classId, week: l.tuan, no, luot: l.no });
      if (cu) cuaEm.splice(cuaEm.indexOf(cu), 1);
      cuaEm.push({ id: 0, attempt_no: no, luot_lop: l.no, kind: 'checkpoint', status: 'planned', cancel_reason: null, class_id: e.classId, tuan: l.tuan });   // lượt sau của cùng lần xếp mang số kế
      tuanBan.add(l.tuan);
    }
  }
  if (moLai.length) {
    const tuan = ensurePeriods([...new Set(moLai.map((m) => m.week))]), now = nowIso();
    for (const m of moLai) {   // ponytail: 3 câu mỗi lượt mở lại; chỉ các lượt ẩn từ 06/11 (15 lượt) và lượt huỷ lúc chuyển lớp, không gộp
      const t = tuan.get(m.week)!;
      conn.prepare(`UPDATE assessment_attempts SET status = 'planned', cancel_reason = NULL, cancelled_at = NULL, class_id = ?, luot_lop = NULLIF(?, attempt_no), planned_period_id = ?, tuan_goc_id = ?, updated_at = ? WHERE id = ?`).run(m.classId, m.luot, t.id, t.id, now, m.id);
      conn.prepare(`UPDATE attempt_skills SET planned_period_id = ?, deadline_override = NULL, updated_at = ? WHERE attempt_id = ? AND sit_status != 'cancelled'`).run(t.id, now, m.id);
      logSchedule(m.id, { action: 'restored', field: 'planned_period', newValue: t.code, reason: CHI_TIET_CP_TU_SINH, actor: actorUserId });
    }
    capNhatConOCho(moLai.map((m) => m.id));
  }
  return [...ghiLuotThuong(moi, new Map(lop.map((x) => [x.id as number, x.programme_code ?? null])), actorUserId, CHI_TIET_CP_TU_SINH), ...moLai.map((m) => m.id)];
}

/**
 * Quét khi đọc một lớp (như `quetLenhDenHan`): Điểm theo lớp / Kế hoạch Test của lớp bật "Tự xếp Checkpoint" xếp lượt kế cho HV đã qua tuần thi — lưới an toàn
 * cạnh lượt quét thứ Hai. Một lần mỗi request. Lỗi không làm hỏng trang đang đọc.
 * TD-QUET: lớp không liên tục / đã đóng / công tắc tắt → dừng TRƯỚC giao dịch (bảng lớp đã nhớ, 0 câu). Trước đây mọi GET Điểm theo lớp mở
 * BEGIN IMMEDIATE … COMMIT (khoá ghi Turso) và bị coi là "đã ghi" → đọc lại cả bảng lớp + chương trình (~104 dòng, 4 câu) dù không sinh gì.
 */
export function quetCheckpoint(classId: number, homNay = demoToday()): void {
  nho(`checkpoint:${classId}:${homNay}`, () => {
    const lop = lopDayDu().get(classId);
    if (!lop?.cp_tu_dong || !lop.moc_lap || lop.status !== 'active') return true;   // = điều kiện câu lớp của sinhCheckpointKeTiep
    try { tx(() => sinhCheckpointKeTiep([classId], homNay)); } catch (e) { console.error('[checkpoint] quét khi đọc', e); }
    return true;
  });
}

/** Đợt 50a: bài "Test" số n của HV đã có (vd bài ở lớp cũ mang cùng số). */
export const CAU_DA_CO_BAI = 'Học viên đã có bài này rồi. Đổi tuần thay vì xếp mới.';
/** N562: lượt đã thi (có điểm một môn, hoặc đánh dấu đã thi) — không dời sang lớp mới. */
export const DA_THI_SQL = (a: string) => `(EXISTS (SELECT 1 FROM assessment_scores s WHERE s.attempt_id = ${a}.id AND (s.band IS NOT NULL OR s.raw_score IS NOT NULL))
    OR EXISTS (SELECT 1 FROM attempt_skills k WHERE k.attempt_id = ${a}.id AND k.sit_status = 'sat'))`;
export const CAU_TRUNG_TEST = 'HV đã có bài Test này, xếp ở cột Test mới.';

/**
 * TAT-CHECKPOINT: QL XẾP TAY Checkpoint n cho MỘT em (Kế hoạch Test, N557: cả khi lớp đang tự xếp) — trong tx của nơi gọi; tuần từng môn nơi gọi đặt (`luuDot`).
 * N564: `n` = lượt của LỚP; HV mang số của mình (`soCuaHv`), nên HV đã thi Checkpoint n ở lớp cũ vẫn xếp được. Số đang là lượt đã huỷ → mở lại đúng lượt đó (điểm / lịch sử giữ).
 * N562: Checkpoint chưa thi còn ở lớp cũ → theo lớp này như lúc chuyển lớp, giữ số; lượt nào nhận lượt `n` là lượt đang xếp.
 * Bài "Test" (số trên 100) và bài tự đặt: `n` là số của bài, số đã có lượt khác → chặn. `ds` = `luotCuaLoTrinh` nơi gọi đã đọc.
 */
export function taoCheckpointTay(classId: number, cycleId: number, studentId: number, n: number, week: string, actorUserId: number | null, ds: LuotHv[] = luotCuaLoTrinh(cycleId)): number {
  const conn = db(), cp = n <= SO_TEST_GOC;
  if (cp && giuLuot(ds, classId, n)) throw loi(400, 'HV đã có bài số {n} — bấm ô Checkpoint đã có để dời tuần.', { n });
  const sot = cp ? sotLopKhac(ds, classId) : [];
  if (sot.length) {
    conn.prepare(`UPDATE assessment_attempts SET class_id = ?, updated_at = ? WHERE id IN (${DS_JSON})`).run(classId, nowIso(), JSON.stringify(sot.map((a) => a.id)));
    const r = theoLopMoiKhiChuyen(sot.map((a) => a.id), classId, demoToday(), actorUserId, { no: n, tuan: week });
    for (const a of sot) { a.class_id = classId; a.luot_lop = r.luot.get(a.id) ?? null; if (r.huy.includes(a.id)) { a.status = 'cancelled'; a.cancel_reason = LY_DO_HUY_CHUYEN_LOP; } }
    const nhan = giuLuot(ds, classId, n);
    if (nhan) {
      conn.prepare('UPDATE attempt_skills SET deadline_override = NULL WHERE attempt_id = ? AND deadline_override IS NOT NULL').run(nhan.id);   // hạn chấm riêng đặt theo tuần cũ: giữ thì vừa xếp đã quá hạn
      return nhan.id;
    }
  }
  const bai = ds.find((a) => a.attempt_no === n), { no, cu } = cp ? soCuaHv(ds, classId, n) : { no: n, cu: bai };
  if (cu) {
    if (cu.kind !== 'checkpoint' || cu.status !== 'cancelled') throw badRequest(laBaiDat('checkpoint', n) ? CAU_DA_CO_BAI : CAU_TRUNG_TEST);
    conn.prepare(`UPDATE assessment_attempts SET status = 'planned', cancel_reason = NULL, cancelled_at = NULL, class_id = ?, luot_lop = NULLIF(?, attempt_no), updated_at = ? WHERE id = ?`)
      .run(classId, n, nowIso(), cu.id);
    if (cu.class_id !== classId) conn.prepare('UPDATE attempt_skills SET deadline_override = NULL WHERE attempt_id = ? AND deadline_override IS NOT NULL').run(cu.id);
    logSchedule(cu.id, { action: 'restored', reason: `Khôi phục ${tenBaiLop(classId, 'checkpoint', no) ?? nhanBai(khoaBai('checkpoint', no))}`, actor: actorUserId });
    return cu.id;
  }
  const ct = (conn.prepare('SELECT programme_code FROM classes WHERE id = ?').get(classId) as any)?.programme_code ?? null;
  return ghiLuotThuong([{ cycleId, studentId, kind: 'checkpoint', classId, week, no, luot: n }], new Map([[classId, ct]]), actorUserId, cp ? CHI_TIET_CP_TAY : CHI_TIET_TEST_TAY)[0];
}

// ---------------------------------------------------------------- nhập điểm

/** Chấm trùng ở ô lớp thường: so [điểm, tổng] lúc mở với dòng ô vừa đọc. */
const kiemTrungThuong = (p: Principal, o: any, lucMo: unknown, today: string, vang = false): void =>
  kiemChamTrung(p, o, lucMo, [o.raw_score ?? null, o.raw_total ?? null], `${o.raw_score ?? O_TRONG}/${o.raw_total ?? O_TRONG}`, today, { loai: 'assessment_score', id: o.id }, vang);

/**
 * Nhập điểm một kỹ năng của bài kiểm tra lớp thường: SỐ CÂU ĐÚNG và TỔNG SỐ CÂU.
 *
 * Cả hai đều phải nhập. Số câu không cố định giữa các kỹ năng và các đề, nên tự điền tổng
 * là đoán bừa — mà đoán sai tổng thì đạt/trượt sai theo.
 */
export function saveRegularScore(
  p: Principal, attemptId: number, skill: string,
  patch: {
    score?: number | null; total?: number | null; note?: string | null; noShow?: boolean; lyDo?: string | null;
    /** OV-4b: nhận xét của môn (`null`/rỗng = xoá) — lưu riêng, không phải điểm: không đổi điểm, "Nhập bởi", kết quả. */
    nhanXet?: string | null;
    /** Chấm trùng (PTA 30/11): [điểm, tổng] lúc mở (`kiemChamTrung`). */
    diemLucMo?: unknown;
    /** Đợt 71e: nhận xét lúc mở (`kiemNhanXetTrung`). */
    nhanXetLucMo?: unknown;
    /** Đợt 26: "-" này là Hoàn tác của lần Bỏ vắng vừa rồi (`lanBoVangVuaRoi`). */
    hoanTac?: boolean;
  },
  today: string = demoToday(),
  /** TOC-PUT: lưới lớp thường đang mở (lớp `hang`) — trả kèm hàng vừa lưu (`hangLuoiThuong`), web khỏi tải lại lưới. */
  o: { hang?: number | null; /** Lượt gọi trong của `luuCoHoanTacHuy` — đã chụp để Hoàn tác. */ daChup?: boolean } = {},
): any {
  const conn = db();
  let a = conn.prepare('SELECT * FROM assessment_attempts WHERE id = ?').get(attemptId) as any;
  if (!a) throw notFound('Không tìm thấy lượt đánh giá');
  if (a.status === 'cancelled') { moLaiLuotNeuHuy(p, a); a = conn.prepare('SELECT * FROM assessment_attempts WHERE id = ?').get(attemptId); }   // RKC
  /* PR-OV1a (lỗi 3.3): MT0 ở lớp thường chấm band — đúng/tổng hay dấu "-" tỷ lệ ghi vào đây làm hỏng lượt. */
  if (a.kind === 'mt0') throw badRequest('MT0 chấm band — nhập ở Test › Lịch Test tuần.');

  const prog = chuongTrinhCuaLuot(a);
  if (!prog || prog.scoringMode !== 'ratio') throw badRequest('Lượt này không thuộc lớp thường.');
  if (!boMonCuaLuot(conn, attemptId).includes(skill)) {   // P13: lượt đã ghi môn gộp cũ (L+S, R+W) nhận đúng môn của lượt
    throw loi(400, 'Lớp {name} không có kỹ năng {x}.', { name: prog.name, x: tenMon(prog.code, skill) });
  }
  /* RKC (mở Q-B1): lớp đã kết thúc — GV đúng môn sửa như thường; Quản lý đi đường `override`. "-" = Không dự thi (`reportRegularNoShow`). */
  const lopKetThuc = kiemLopKetThuc(p, a.class_id);
  /* Dấu "-" đi đường riêng vì nó KHÔNG phải một điểm: nó là một lần dời lịch (C08). */
  if (patch.noShow !== undefined) {
    if (patch.score !== undefined || patch.total !== undefined) {
      throw badRequest('Một lần gửi chỉ làm một việc: nhập điểm, hoặc ghi/gỡ dấu "-".');
    }
    return reportRegularNoShow(p, attemptId, skill, patch.noShow === true, today, patch.lyDo ?? undefined, patch.hoanTac === true, patch.diemLucMo);
  }
  /*
   * Cùng hai đường vào như lớp FT: giáo viên nhập kỹ năng MÌNH ĐƯỢC PHÂN CÔNG, còn Admin
   * chi nhánh và Quản trị hệ thống nhập bù qua quyền riêng (`score.override`) khi giáo viên
   * vắng. Hai đường ghi nhật ký khác nhau để sau này còn siết lại được.
   *
   * LUAT-34 (Luật 3, thay R11 23/09): "Đủ điểm" chỉ còn là trạng thái — GVBM đúng môn sửa / xoá mọi lúc; nhật ký ghi `sauHoanTat`.
   * Lớp đã kết thúc vẫn chỉ Quản lý (`kiemLopKetThuc` ở trên, Q-B1 ①).
   */
  const hoanTat = dotHoanTat(attemptId, today);
  let path = duongGhiLuot(p, a, skill, true);   // N484: kể cả người chấm cũ của ô "chưa chấm"
  if (!path) {
    require_(p, PERMISSIONS.SCORE_EDIT, { classId: a.class_id, studentId: a.student_id, skill, attemptId: a.id }, CHU_CHAN_NHAP_DIEM(p));
  }
  if (lopKetThuc) path = 'override';

  /* OV-4b: chỉ nhận xét — cùng quyền nhập điểm môn đó (đã kiểm ở trên), cùng luật ≤ 1000 ký tự với Mock; một lệnh một việc. */
  if (patch.nhanXet !== undefined) {
    if (patch.score !== undefined || patch.total !== undefined) throw badRequest('Một lần gửi chỉ làm một việc: nhập điểm, hoặc lưu nhận xét.');
    const nx = kiemNhanXet(patch.nhanXet);
    if ('loi' in nx) throw badRequest(nx.loi);
    return tx(() => {
      const cu = conn.prepare('SELECT * FROM assessment_scores WHERE attempt_id = ? AND skill = ?').get(attemptId, skill) as any;
      kiemNhanXetTrung(p, attemptId, skill, patch.nhanXetLucMo, cu?.comment, nx.gt, today);
      if (cu) conn.prepare('UPDATE assessment_scores SET comment = ? WHERE id = ?').run(nx.gt, cu.id);
      else conn.prepare('INSERT INTO assessment_scores (attempt_id, skill, comment) VALUES (?,?,?)').run(attemptId, skill, nx.gt);
      writeAudit({ actorUserId: p.userId, action: 'score.nhan_xet', entityType: 'assessment_attempt', entityId: attemptId,
        entityLabel: skill, before: cu ? { comment: cu.comment ?? null } : null, after: { comment: nx.gt } });
      return { score: conn.prepare('SELECT * FROM assessment_scores WHERE attempt_id = ? AND skill = ?').get(attemptId, skill),
        result: regularResultOf(attemptId) };
    });
  }

  const ghiDiem = patch.score !== undefined && patch.score !== null;
  const lichDau = ensureSkillRows(attemptId).find((r) => r.skill === skill);
  /* N484: chấm bù ô "chưa chấm" — kèm Hoàn tác trả lại đúng dấu (người chấm bù hết quyền ở ô ngay khi có điểm). */
  if (ghiDiem && !o.daChup && lichDau?.sit_status === 'cancelled' && !daHuyThat(lichDau))
    return luuCoHoanTacHuy(conn, p, attemptId, skill, () => saveRegularScore(p, attemptId, skill, patch, today, { ...o, daChup: true }), undefined, 'thuong');
  const buCu = chamBuBaiCu(a, [skill], today);   // N517 ⑤: hỏi TRƯỚC khi ghi
  let existing = conn.prepare('SELECT * FROM assessment_scores WHERE attempt_id = ? AND skill = ?')
    .get(attemptId, skill) as any;
  const before = existing ? { ...existing } : null;
  /* Chấm trùng (PTA 30/11): điểm đè điểm người khác nhập sau lúc mở → hỏi trước (dòng ô đã đọc — 0 câu thêm). "-" kiểm trong `reportRegularNoShow`. */
  if (existing) kiemTrungThuong(p, existing, patch.diemLucMo, today);

  const score = patch.score !== undefined ? patch.score : existing?.raw_score ?? null;
  const total = patch.total !== undefined ? patch.total : existing?.raw_total ?? null;

  // Kiểm tra ở đây chứ không chỉ ở giao diện: gửi thẳng request vẫn phải bị chặn.
  if (total !== null && total !== undefined) {
    if (!Number.isInteger(total) || total <= 0) throw badRequest('Tổng điểm phải là số nguyên lớn hơn 0.');
    if (total > TONG_CAU_MAX && total !== (existing?.raw_total ?? null)) throw loi(400, 'Tổng số câu từ 1 đến {n}.', { n: TONG_CAU_MAX });   // Đợt 81a; số cũ đã lưu thì vẫn sửa được điểm
  }
  if (score !== null && score !== undefined) {
    if (!Number.isInteger(score) || score < 0) throw badRequest('Điểm đạt phải là số nguyên không âm.');
    if (total === null || total === undefined) throw badRequest('Nhập điểm đạt thì phải nhập cả tổng điểm.');
    if (score > total) throw loi(400, 'Điểm đạt ({score}) không thể lớn hơn tổng điểm ({total}).', { score, total });
  }

  /*
   * RB-5 — cùng luật với Fast Track: đổi (hay xoá) một điểm đã có thì phải ghi lý do. Điểm lớp thường là cặp
   * "số câu đúng / tổng số câu" — đổi tổng là đổi tỉ lệ đạt, nên cũng tính là sửa. Lưu lại đúng cặp cũ thì không.
   */
  /* T7 + T22 (PR-MTa): đổi giá trị hay xoá điểm đã có → lý do tuỳ chọn. */

  /* PR-Pb2-b (Q13) · NHAP-DIEM-a (đặc tả 5.4): ngày nghiệp vụ lần đầu ô có điểm — sửa sau giữ, XOÁ điểm cũng giữ (nhập lại không tính muộn). */
  const nhapDau = (score ?? null) !== null ? existing?.nhap_dau_ngay ?? today : existing?.nhap_dau_ngay ?? null;
  return tx(() => {
    const chup = ghiDiem ? batDauChupDiem(conn, attemptId, skill) : null;   // rà chặn cứng ④ (rà #2602): Hoàn tác chỉ khi không hệ quả ngoài ô
    /* NHAP-DIEM-a (cùng luật Mock): điểm đè "-" khi tuần đã dời tới chưa tới = Bỏ vắng (trả lịch về tuần cũ) rồi lưu (tuần mới đã tới = thi bù, giữ);
       môn "Đã huỷ" nhập điểm = bỏ huỷ; chưa tới tuần → tự dời về tuần này. */
    const tuDong: { boVang?: true; boHuy?: true; chamBu?: true; tuan?: string; giuTuan?: string } = {};   // rà chặn cứng ⑤: web báo tại ô việc máy tự làm kèm lần lưu
    const lich0 = ensureSkillRows(attemptId).find((r) => r.skill === skill);
    if (ghiDiem && existing?.no_show_period_id && !existing.no_show_cu && lich0?.week_start && lich0.week_start.slice(0, 10) > mondayOf(today)) {
      reportRegularNoShow(p, attemptId, skill, false, today);
      tuDong.boVang = true;
      existing = conn.prepare('SELECT * FROM assessment_scores WHERE attempt_id = ? AND skill = ?').get(attemptId, skill) as any;
    }
    let lich = ensureSkillRows(attemptId).find((r) => r.skill === skill);
    if (ghiDiem && lich?.sit_status === 'cancelled') {
      conn.prepare(`UPDATE attempt_skills SET sit_status = 'scheduled', huy_vang = 0, updated_at = ? WHERE id = ?`).run(nowIso(), lich.id);
      logSchedule(attemptId, { action: 'skill_bo_huy_tay', field: skill, oldValue: null, newValue: lich.period_code, reason: 'Nhập điểm — bỏ huỷ', actor: p.userId });
      recomputeCompletionWeek(attemptId, p.userId);
      lich = { ...lich, sit_status: 'scheduled' };
      if (daHuyThat(lichDau!)) tuDong.boHuy = true; else tuDong.chamBu = true;   // N484
    }
    const tuanMoi = ghiDiem ? doiVeTuanNayNeuChua(p, a, lich ?? { skill, week_start: null }, today)?.() : undefined;
    if (tuanMoi?.tuan) tuDong.tuan = tuanMoi.tuan;
    if (tuanMoi?.giuTuan) tuDong.giuTuan = tuanMoi.giuTuan;
    /* LUAT-34 (T20, T20b): huỷ điểm → cất ("Khôi phục điểm" một bấm); ô trống nhập điểm mới → bản cất cũ hết hiệu lực. Nhận xét môn lưu riêng — giữ. */
    const coCu = (existing?.raw_score ?? null) !== null;
    if (coCu && (score ?? null) === null) catDiemO(conn, { attemptId, row: existing, actor: p.userId, lyDo: patch.lyDo ? String(patch.lyDo).trim() : null });
    else if (!coCu && (score ?? null) !== null) dongBanCat(conn, attemptId, skill, 'Đã nhập điểm mới');
    /* MT-P09 (như Mock): NGƯỜI NHẬP chỉ có khi ô có điểm — gửi tổng câu / xoá điểm không thành "đã nhập" (ai làm gì vẫn ở nhật ký `score.edit`). */
    const nguoiNhap = (score ?? null) !== null ? p.userId : null;
    const nhapLuc = nguoiNhap ? nowIso() : null;
    if (existing) {
      conn
        .prepare(
          `UPDATE assessment_scores SET raw_score=?, raw_total=?, entered_by=?, entered_at=?, note=?, nhap_dau_ngay=?
            WHERE id=?`,
        )
        .run(score ?? null, total ?? null, nguoiNhap, nhapLuc,
             patch.note !== undefined ? patch.note : existing.note ?? null, nhapDau, existing.id);
    } else {
      conn
        .prepare(
          `INSERT INTO assessment_scores (attempt_id, skill, raw_score, raw_total, entered_by, entered_at, note, nhap_dau_ngay)
           VALUES (?,?,?,?,?,?,?,?)`,
        )
        .run(attemptId, skill, score ?? null, total ?? null, nguoiNhap, nhapLuc, patch.note ?? null, nhapDau);
    }
    const after = conn.prepare('SELECT * FROM assessment_scores WHERE attempt_id = ? AND skill = ?')
      .get(attemptId, skill);
    const afterGhi = (patch.lyDo || hoanTat.hoanTat)
      ? {
          ...(after as any),
          ...(patch.lyDo ? { lyDo: String(patch.lyDo).trim() } : {}),
          ...(hoanTat.hoanTat ? { sauHoanTat: true } : {}),
        }
      : after;
    writeAudit({ actorUserId: p.userId, action: path === 'override' ? 'regular.score.override' : 'regular.score',
      entityType: 'assessment_score',
      entityId: (after as any).id, entityLabel: `${prog.code} · ${skill}`, before,
      after: afterGhi });

    capNhatConOCho([attemptId]);   // TD7b: nhập / sửa / xoá điểm số câu đúng đổi ô chờ
    refreshRegularOutcome(p, attemptId, buCu);
    /* Rà chặn cứng ④: điểm ĐÈ điểm khác, không hệ quả ngoài ô → `dao` (Hoàn tác: POST /diem/hoan-tac). */
    const doiDiem = coCu && (score ?? null) !== null && (existing!.raw_score !== score || (existing!.raw_total ?? null) !== (total ?? null));
    const dao = chup ? ketThucChupDiem(conn, p, chup, attemptId, doiDiem, 'thuong') : null;
    return { score: after, result: regularResultOf(attemptId), ...(Object.keys(tuDong).length ? { tuDong } : {}), ...(dao ? { dao } : {}),
      ...(o.hang ? { hang: hangLuoiThuong(p, attemptId, o.hang, today) } : {}) };
  });
}

/**
 * TOC-PUT (chủ SP 30/11, giảm compute): hàng lưới lớp thường của MỘT lượt vừa lưu — CHÍNH `regularSheet` (một lượt, `chiLuot`) của lưới `classId`, nên web
 * thay hàng thay vì tải lại cả lưới. Lỗi / không xem được → null (web tải lại lưới như cũ) — không bao giờ làm hỏng lần lưu.
 */
export function hangLuoiThuong(p: Principal, attemptId: number, classId: number, today: string = demoToday()) {
  try {
    return regularSheet(p, classId, undefined, today, undefined, attemptId).rows[0] ?? null;
  } catch (e) {
    if ((e as { status?: number })?.status !== 403) console.error('[hang-luoi] lỗi:', (e as Error)?.message ?? e);
    return null;
  }
}

/**
 * Đợt 26: lần Bỏ vắng gần nhất của ô, khi chính người đang bấm vừa làm và còn trong giờ Hoàn tác (`duocHoanTacVang`) — tuần môn đứng trước khi gỡ
 * (`tuanTruoc`), tuần nó về (`tuanVe`), và môn lúc đó đang "Đã huỷ" hay không (`daHuy` — gỡ là mở lại môn). `null`: không có, của người khác, quá giờ, hoặc lần gỡ đó không đổi tuần (gỡ "Không dự thi").
 * `dauTra`: tuần của dấu vắng trước đó mà lần gỡ đã trả lại (`dauTruocDo`), nếu có.
 */
function lanBoVangVuaRoi(p: Principal, attemptId: number, skill: string): { tuanTruoc: string; tuanVe: string; daHuy: boolean; dauTra: string | null } | null {
  const l = db().prepare(
    `SELECT actor_user_id, created_at, before_json, after_json FROM audit_logs WHERE action = 'regular.no_show_cleared' AND entity_type = 'assessment_attempt'
        AND entity_id = ? AND entity_label = ? ORDER BY id DESC LIMIT 1`,
  ).get(attemptId, skill) as any;
  if (!l || l.actor_user_id !== p.userId || !duocHoanTacVang(l.created_at, Date.now())) return null;
  const { week: truoc, sitStatus } = JSON.parse(l.before_json), { week: ve, dauTra } = JSON.parse(l.after_json);
  const tuan = truoc === ve ? null : db().prepare('SELECT week_start FROM report_periods WHERE code = ?').get(truoc) as any;
  return tuan ? { tuanTruoc: tuan.week_start, tuanVe: ve, daHuy: sitStatus === 'cancelled', dauTra: dauTra ?? null } : null;
}

/** Đợt 26: dòng điểm chỉ giữ MỘT dấu vắng, nên vắng lần nữa đè mất dấu lần trước — nhật ký của lần ghi nhớ dấu bị đè, gỡ thì trả lại. */
const dauBiDe = (cu: any, tuan: string | undefined) => (cu?.no_show_period_id && !cu.no_show_cu && tuan ? { dauTruoc: { tuan, id: cu.no_show_period_id, by: cu.no_show_by, at: cu.no_show_at } } : {});
function dauTruocDo(attemptId: number, skill: string, tuanDau: string): { tuan: string; id: number; by: number | null; at: string | null } | null {
  const l = db().prepare(
    `SELECT before_json FROM audit_logs WHERE action = 'regular.no_show' AND entity_type = 'assessment_attempt' AND entity_id = ? AND entity_label = ?
        AND json_extract(before_json, '$.week') = ? ORDER BY id DESC LIMIT 1`,
  ).get(attemptId, skill, tuanDau) as any;
  return l ? JSON.parse(l.before_json).dauTruoc ?? null : null;
}

/**
 * C08 — LỚP THƯỜNG GHI DẤU "-": em không làm bài của tuần này, môn đó TỰ DỜI SANG TUẦN SAU.
 *
 * Khác hẳn dấu "-" của Fast Track (rule book §17.1): ở FT dấu "-" là một lời khai còn sửa được đến hết Chủ nhật, rồi
 * mới chốt thành "không dự thi". Lớp thường không có khái niệm huỷ nghĩa vụ Test — bốn môn vẫn phải đủ — nên dấu "-"
 * ở đây chỉ có đúng một hệ quả: DỜI LỊCH. Vì thế nó dời ngay, và gỡ dấu là trả lịch về chỗ cũ.
 *
 * KHÔNG dựng đường dời lịch thứ hai: dùng `setSkillWeek` như mọi lần đổi tuần khác, nên các luật chống chồng đợt,
 * nhật ký lịch và tuần hoàn tất đều tự áp. Bộ đếm `absence_move_count` (đếm những lần em VẮNG ở Fast Track) không
 * được đụng tới.
 *
 * GHI DẤU VÀ DỜI LỊCH LÀ MỘT GIAO DỊCH: `setSkillWeek` chặn (vượt đợt kế tiếp, đang có đề nghị dời chờ duyệt…) thì
 * dòng dấu vừa ghi cũng cuộn lại theo — không bao giờ còn một dấu "-" mà lịch không dời.
 *
 * DỜI NHIỀU LẦN (Q4): em lại không làm bài ở tuần vừa dời tới thì ghi "-" lần nữa — môn dời tiếp, mỗi lần một dòng nhật
 * ký, không chặn. Dòng điểm chỉ giữ tuần của LẦN GHI GẦN NHẤT, nên gỡ dấu chỉ lùi về đúng tuần vừa dời khỏi. `today`
 * dùng đúng chỗ đó: tuần mới CHƯA TỚI thì ghi lại là vô hại (em chưa có dịp vắng tuần ấy); dời sang tuần sau thì vẫn tính
 * từ TUẦN THI của môn, không từ hôm nay.
 *
 * OV-11a (Q1 14/10) · N38 mục 3 (`luatVangThuong`): dời sang TUẦN NGAY SAU TUẦN THI (như Mock); tuần thi cách tuần hiện tại ≥ 2 tuần →
 * Không dự thi (`no_show_cu`: không dời, không tính lần vắng, hết nợ). Vắng bao nhiêu lần cũng không huỷ. Gỡ "-" trả như cũ.
 */
export function reportRegularNoShow(
  p: Principal, attemptId: number, skill: string, bat: boolean, today: string = demoToday(),
  /** K4-32 (PR-XLMT): "Báo vắng" từ menu ⋯ ô lưới — có lý do (ghi vào nhật ký lịch). Gõ "-" trong ô thì không có. */
  lyDo?: string,
  /** Đợt 26: Hoàn tác "Bỏ vắng" — trả bài về đúng tuần trước khi gỡ, không xét lại luật vắng (tuần cũ đã qua 2 tuần sẽ thành huỷ). */
  hoanTac = false,
  /** Đợt 71e (K8-L02): [điểm, tổng] lúc mở. */
  diemLucMo?: unknown,
): { moved: boolean; tuanCu: string | null; tuanMoi: string | null; result: RegularResult; giuLich?: boolean; khongDuThi?: boolean; daCat?: boolean; /** Gửi lặp ngay sau khi ghi: không ghi gì. */ lapVang?: true } {
  const conn = db();
  let a = conn.prepare('SELECT * FROM assessment_attempts WHERE id = ?').get(attemptId) as any;
  if (!a) throw notFound('Không tìm thấy lượt đánh giá');
  if (a.status === 'cancelled') { moLaiLuotNeuHuy(p, a); a = conn.prepare('SELECT * FROM assessment_attempts WHERE id = ?').get(attemptId); }   // RKC

  const prog = chuongTrinhCuaLuot(a);
  if (!prog || prog.scoringMode !== 'ratio') throw badRequest('Lượt này không thuộc lớp thường.');
  if (!boMonCuaLuot(conn, attemptId).includes(skill)) throw loi(400, 'Lớp {name} không có kỹ năng {x}.', { name: prog.name, x: tenMon(prog.code, skill) });
  const ketThuc = laLopKetThuc(a.class_id);   // RKC: lớp đã kết thúc — "-" = Không dự thi (không còn tuần để dời)

  /*
   * Ghi dấu là việc của NGƯỜI CHẤM môn đó (hoặc người nhập bù) — cùng cửa với nhập điểm.
   * R11: đợt đã hoàn tất thì chỉ người có `PLAN_WEEK`/`SCORE_OVERRIDE` — trên thực tế môn đang ghi "-" chưa có
   * điểm nên đợt hiếm khi đã hoàn tất, nhưng vẫn kiểm để không có đường vòng qua dấu "-".
   */
  /* PR-BV: GỠ dấu = hết vắng — quyền chung với Mock (`duocGoDau`: QL, GV chấm môn, GVCN — mọi lúc từ OV-13h). */
  const dauCu = bat ? null : conn.prepare(
    `SELECT rp.week_start, s.no_show_cu FROM assessment_scores s JOIN report_periods rp ON rp.id = s.no_show_period_id WHERE s.attempt_id = ? AND s.skill = ?`,
  ).get(attemptId, skill) as any;
  let path = duongGhiLuot(p, a, skill);
  const goVuaRoi = bat && hoanTac ? lanBoVangVuaRoi(p, attemptId, skill) : null;
  /* OV-11a: gỡ "Không dự thi" như FT (`no_show_cu`) — người nhập được môn đó, không theo khung gỡ vắng. LUAT-34: "Đủ điểm" không còn khoá.
     Đợt 26: ai gỡ được thì Hoàn tác lần gỡ của mình được. */
  if ((dauCu && !dauCu.no_show_cu) || goVuaRoi) {
    const loi = duocGoDau(p, { classId: a.class_id, skill, today, attemptId: a.id });
    if (loi) throw forbidden(loi);
  } else if (!path && !(lyDo !== undefined && bat && canRequest(p, a))) {   // K4-32: Báo vắng — thêm GVCN của lớp / Quản lý
    require_(p, PERMISSIONS.SCORE_EDIT, { classId: a.class_id, studentId: a.student_id, skill, attemptId: a.id },
      'Bạn chỉ ghi được dấu "-" cho kỹ năng mình được phân công.');
  }

  return tx(() => {
    let row = ensureSkillRows(attemptId).find((r) => r.skill === skill);
    if (!row) throw loi(400, 'Bài này chưa có dòng lịch cho {skill}.', { skill });
    if (!row.required) throw loi(400, 'Kỹ năng {x} không nằm trong phạm vi yêu cầu của bài này.', { x: tenMon(null, skill) });

    const existing = conn.prepare('SELECT * FROM assessment_scores WHERE attempt_id = ? AND skill = ?')
      .get(attemptId, skill) as any;
    /*
     * Ô ĐÃ CÓ ĐIỂM thì không ghi dấu "-" được (ghi là xoá điểm bằng cửa sau). GỠ thì được (PR-BV, rủi ro 1): chỉ hết vắng — bài đã làm ở
     * tuần mới giữ nguyên tuần đó (`giuLich`), không kéo về tuần cũ.
     */
    const coDiem = !!existing && existing.raw_score !== null && existing.raw_score !== undefined;
    const tuanCua = (id: number | null) =>
      (id ? (conn.prepare('SELECT code, week_start FROM report_periods WHERE id = ?').get(id) as any) : null);
    /* Hoàn tác chỉ trả lại đúng lần Bỏ vắng vừa rồi: không bao giờ cất điểm; quá giờ / của người khác thì thôi, không thành một lần vắng mới. */
    if (bat && hoanTac) {
      if (coDiem || (goVuaRoi && ((tuanCua(existing?.no_show_period_id ?? null)?.code ?? null) !== goVuaRoi.dauTra || row.period_code !== goVuaRoi.tuanVe || row.sit_status === 'cancelled'))) {
        throw conflict('Lịch hoặc điểm của môn này đã đổi sau lần bỏ vắng — không hoàn tác được.');
      }
      if (!goVuaRoi) throw conflict('Không hoàn tác được nữa.');
    }
    if (bat && coDiem) {
      kiemTrungThuong(p, existing, diemLucMo, today, true);
      /* NHAP-DIEM-a (thay hỏi RKC-B): cất điểm ("Khôi phục" một bấm) rồi ghi "-" — web báo kèm Hoàn tác. */
      saveRegularScore(p, attemptId, skill, { score: null, lyDo: 'Ghi vắng' }, today);
      return { ...reportRegularNoShow(p, attemptId, skill, bat, today, lyDo), daCat: true };   // NHAP-DIEM-b: web — Hoàn tác = Khôi phục (điểm về)
    }
    if (bat) {
      if (!row.planned_period_id || !row.week_start) {
        throw loi(400, '{skill} chưa có tuần Test nên chưa ghi dấu "-" được.', { skill });
      }
      /*
       * Đã ghi dấu và đã dời rồi: tuần mới CHƯA TỚI thì gọi lại là vô hại, không dời lần hai. Tuần mới ĐÃ TỚI thì đây là
       * một lần vắng MỚI của chính tuần đó (Q4) — đi tiếp xuống dưới: dấu chuyển sang tuần hiện tại, môn dời tiếp.
       */
      if (!goVuaRoi && existing?.no_show_period_id && existing.no_show_period_id !== row.planned_period_id
        && String(row.week_start) > today) {
        const tc = tuanCua(existing.no_show_period_id);
        if (!duocHoanTacVang(existing.no_show_at, Date.now())) throw loi(400, CAU_DA_DOI_VANG, { x: tenMon(prog.code, skill), tuan: tuanLich(row.week_start, today) });
        return { moved: false, lapVang: true, tuanCu: tc ? tuanLich(tc.week_start, today) : null,
          tuanMoi: tuanLich(row.week_start, today), result: regularResultOf(attemptId) };
      }
      /* NHAP-DIEM-a (PTA 14/11, thay RKC "dời về tuần này"): "-" TRƯỚC tuần thi = báo trước em vắng — ghi cho ĐÚNG tuần Test đó, dời sang tuần sau
         tuần Test (N38 mục 3); KHÔNG kéo bài về tuần này (tự dời chỉ khi nhập ĐIỂM sớm). */
      if (!row.week_start || !row.planned_period_id) throw loi(400, '{skill} chưa có tuần Test nên chưa ghi dấu "-" được.', { skill });
      const cu = { id: row.planned_period_id, code: row.period_code, weekStart: row.week_start };
      const dauCuNho = dauBiDe(existing, tuanCua(existing?.no_show_period_id ?? null)?.code);
      const luat = goVuaRoi ? { khongDuThi: false as const, tuanMoi: goVuaRoi.tuanTruoc }
        : ketThuc ? { khongDuThi: true as const } : luatVangThuong(cu.weekStart, today);
      if (luat.khongDuThi) {
        const kq = () => ({ moved: false, khongDuThi: true, tuanCu: tuanLich(cu.weekStart, today), tuanMoi: null, result: regularResultOf(attemptId) });
        if (existing?.no_show_cu && existing.no_show_period_id === cu.id) return { ...kq(), lapVang: true };   // ghi lại cùng tuần: vô hại
        const now = nowIso();
        if (existing) {
          conn.prepare(
            `UPDATE assessment_scores SET no_show_period_id = ?, no_show_by = ?, no_show_at = ?, no_show_late = 1, no_show_settled_at = ?, no_show_cu = 1 WHERE id = ?`,
          ).run(cu.id, p.userId, now, now, existing.id);
        } else {
          conn.prepare(
            `INSERT INTO assessment_scores (attempt_id, skill, no_show_period_id, no_show_by, no_show_at, no_show_late, no_show_settled_at, no_show_cu)
             VALUES (?,?,?,?,?,1,?,1)`,
          ).run(attemptId, skill, cu.id, p.userId, now, now);
        }
        writeAudit({
          actorUserId: p.userId, action: 'regular.no_show', entityType: 'assessment_attempt', entityId: attemptId,
          entityLabel: skill, before: { week: cu.code, ...dauCuNho }, after: { week: cu.code, noShow: true, khongDuThi: true, ...(lyDo?.trim() ? { lyDo: lyDo.trim() } : {}) },
        });
        return kq();
      }
      const moi = ensurePeriod(luat.tuanMoi);
      /*
       * Kiểm T15 TRƯỚC khi ghi gì (đọc thuần, không đụng DB) — dấu "-" tự dời sang tuần sau, nhưng tuần đó có
       * thể trùng/vượt một đợt khác (vd Cuối khoá cùng lộ trình). Giữ NGUYÊN câu chặn gốc của `checkSkillWeekMove`
       * (test PR-Rc1 C08 còn kiểm đúng chữ "vượt qua đợt kế tiếp") — chỉ nối thêm một câu chỉ đường: GV không
       * sửa được lịch ở đây, chỉ Quản lý mới xếp lại được, và chỗ xếp lại là Kế hoạch Test.
       */
      /* PR-LTGON (luật 7): Giữa khoá dời tới đúng tuần Final của em → hoà vào tuần Final (lưu, không chặn). Trùng/vượt chỗ khác vẫn theo luật cũ. */
      const final = a.kind === 'progress' ? conn.prepare(
        `SELECT x.id, MIN(pr.week_start) AS tuan FROM assessment_attempts x JOIN attempt_skills k ON k.attempt_id = x.id AND k.required = 1 AND k.sit_status != 'cancelled'
           JOIN report_periods pr ON pr.id = k.planned_period_id WHERE x.cycle_id = ? AND x.kind = 'final' AND x.status != 'cancelled'`,
      ).get(a.cycle_id) as any : null;
      const hoaVaoFinal = final?.id && final.tuan === moi.weekStart ? final.id as number : undefined;
      const check = checkSkillWeekMove({ attemptId, skill: skill as AssessedSkill, newWeekStart: moi.weekStart, boQua: hoaVaoFinal ? [hoaVaoFinal] : undefined });
      if (check.blockers.length) {
        throw loi(400, '{x} Nhờ Head dời lịch ở Kế hoạch Test.', { x: check.blockers.join(' ') });
      }
      if (existing) {
        conn.prepare(
          `UPDATE assessment_scores SET no_show_period_id = ?, no_show_by = ?, no_show_at = ?, no_show_late = 0 WHERE id = ?`,
        ).run(cu.id, p.userId, nowIso(), existing.id);
      } else {
        /* Cố ý KHÔNG ghi entered_by: người báo "không có bài" chưa nhập điểm nào. */
        conn.prepare(
          `INSERT INTO assessment_scores (attempt_id, skill, no_show_period_id, no_show_by, no_show_at, no_show_late)
           VALUES (?,?,?,?,?,0)`,
        ).run(attemptId, skill, cu.id, p.userId, nowIso());
      }
      /* G1-02: nhớ nguồn lịch TRƯỚC chuỗi "-" (lần đầu; gỡ "-" xoá bản nhớ) — gỡ trả lại đúng (setSkillWeek đặt `manual`). */
      conn.prepare('UPDATE attempt_skills SET plan_source_truoc_vang = COALESCE(plan_source_truoc_vang, plan_source) WHERE id = ?').run(row.id);
      /* Dời bằng ĐÚNG hàm dời lịch chung — `force` chỉ vượt được cảnh báo, không bao giờ vượt được chặn. */
      setSkillWeek(p, attemptId, skill, moi.id, {
        reason: goVuaRoi ? 'Báo "-": hoàn tác bỏ vắng, trả lịch về tuần Test bù.' : lyDo !== undefined ? (lyDo.trim() ? `Báo vắng: ${lyDo.trim()}` : 'Báo vắng') : `Báo "-": HV không làm bài tuần ${tuanLich(cu.weekStart, today)} — môn này dời sang tuần sau (C08).`,
        force: true, today, ghiBuDau: true, hoaVaoFinal, nguon: 'vang',
      });
      if (goVuaRoi?.daHuy) {   // `huy_vang` (lý do huỷ) còn nguyên từ trước khi gỡ
        conn.prepare(`UPDATE attempt_skills SET sit_status = 'cancelled' WHERE id = ?`).run(row.id);
        recomputeCompletionWeek(attemptId, p.userId, 'vang');   // môn huỷ không tính tuần hoàn tất, không còn ô chờ
      }
      writeAudit({
        actorUserId: p.userId, action: 'regular.no_show', entityType: 'assessment_attempt', entityId: attemptId,
        entityLabel: skill, before: { week: cu.code, ...dauCuNho }, after: { week: moi.code, noShow: true, ...(goVuaRoi ? { hoanTac: true } : {}) },
      });
      /* PR-LT2a (K4-23): vắng cùng môn, cùng bài từ LẦN 2 trở đi → thông báo GVCN (lần 1 thì không). Dedup theo lần.
       * PR-BV: lần vắng = số lần ghi "-" trừ số lần gỡ — gỡ "-" (= hết vắng) không để lần vắng thật sau đó thành "lần 2" oan. */
      const lan = (conn.prepare(
        `SELECT COUNT(CASE WHEN action = 'regular.no_show' THEN 1 END) - COUNT(CASE WHEN action = 'regular.no_show_cleared' THEN 1 END) n
           FROM audit_logs WHERE action IN ('regular.no_show', 'regular.no_show_cleared') AND entity_type = 'assessment_attempt' AND entity_id = ? AND entity_label = ?`,
      ).get(attemptId, skill) as any).n as number;
      if (lan >= 2 && a.class_id) {
        const hv = conn.prepare('SELECT full_name FROM students WHERE id = ?').get(a.student_id) as any;
        for (const g of conn.prepare(`SELECT DISTINCT user_id FROM teacher_assignments WHERE class_id = ? AND is_core = 1 AND status = 'active'`).all(a.class_id) as any[]) {
          notify({ nhom: 'viec',
            userId: g.user_id, kind: 'sos', entityType: 'assessment_attempt', entityId: attemptId, dedupKey: `vang-thuong:${attemptId}:${skill}:${lan}`,
            title: `${hv?.full_name ?? 'Học viên'} vắng ${tenMonNgan(prog.code, skill)} ${tenBaiLop(a.class_id, a.kind, a.attempt_no) ?? tenLoaiBai(a.kind, a.attempt_no) ?? 'bài kiểm tra'} lần ${lan} — đã dời sang ${tuanLich(moi.weekStart, today)}`,
            body: 'Vắng từ lần hai trở đi — GVCN xem có cần trao đổi với HV / phụ huynh.',
          });
        }
      }
      /* Rà UXF-b P2 (B5 sót): tuần trả về là CHỮ trên màn (toast) — mã tuần theo `tuanLich`, không phải khoá dữ liệu có năm. */
      return { moved: !goVuaRoi?.daHuy, tuanCu: tuanLich(cu.weekStart, today), tuanMoi: tuanLich(moi.weekStart, today), result: regularResultOf(attemptId) };   // Đợt 45: môn về "Đã huỷ" thì web không báo "dời …"
    }

    /* Gỡ dấu: trả môn về đúng tuần đã lưu trong chính dòng điểm. */
    if (!existing?.no_show_period_id) {
      return { moved: false, tuanCu: null, tuanMoi: row.week_start ? tuanLich(row.week_start, today) : null, result: regularResultOf(attemptId) };
    }
    const ve = tuanCua(existing.no_show_period_id);
    /* OV-11a: gỡ "Không dự thi" (dấu ở chính tuần đang xếp) không dời gì — `moved` false, web không ghi "về W…". */
    const doi = !coDiem && existing.no_show_period_id !== row.planned_period_id;
    /* Lần vắng còn lại (kể cả lần vừa gỡ, trước khi ghi nhật ký gỡ) — đọc một lần cho nguồn lịch + chuông. */
    const lanGo = (conn.prepare(
      `SELECT COUNT(CASE WHEN action = 'regular.no_show' THEN 1 END) - COUNT(CASE WHEN action = 'regular.no_show_cleared' THEN 1 END) n
         FROM audit_logs WHERE action IN ('regular.no_show', 'regular.no_show_cleared') AND entity_type = 'assessment_attempt' AND entity_id = ? AND entity_label = ?`,
    ).get(attemptId, skill) as any).n as number;
    /* SUA-RA-1311: còn lần vắng trước (chuỗi "-" chưa hết) → lịch đang đứng do lần đó: giữ `manual` + bản nhớ. */
    const hetChuoi = lanGo <= 1;
    if (doi) {
      setSkillWeek(p, attemptId, skill, existing.no_show_period_id, {
        reason: 'Gỡ dấu "-": trả lịch về tuần cũ.', force: true, today, ghiBuDau: true, nguon: 'vang',
      });
      if (hetChuoi) conn.prepare(`UPDATE attempt_skills SET plan_source = COALESCE(plan_source_truoc_vang, plan_source) WHERE attempt_id = ? AND skill = ?`).run(attemptId, skill);
      /* #1418 (PTA): Final về lại trong tuần Final của lớp → thẻ Báo QL "dời quá tuần Final" (lúc ghi "-") hết lý do — tự đóng. */
      if (a.kind === 'final' && a.class_id && ve) {
        const cuoi = classProgress(a.class_id).finalWeekStart;
        if (cuoi && ve.week_start <= cuoi) {
          chotYeuCau(conn, { loai: 'bao_len_cuoi_khoa', doiTuongLoai: 'attempt', doiTuongId: attemptId }, 'tu_dong', { lyDo: 'Đã gỡ "-" — bài về trong tuần Final Test của lớp' });
        }
      }
    }
    /* Mọi nhánh gỡ (dời về / giữ lịch vì có điểm / gỡ Không dự thi): chuỗi "-" đã hết thì bỏ bản nhớ nguồn lịch. */
    if (hetChuoi) conn.prepare('UPDATE attempt_skills SET plan_source_truoc_vang = NULL WHERE attempt_id = ? AND skill = ?').run(attemptId, skill);
    /* #1418: chuông "vắng lần n" của chính lần "-" vừa gỡ (GVCN) — vắng đó không còn, gỡ tin. */
    if (lanGo >= 2) conn.prepare('DELETE FROM notifications WHERE dedup_key = ?').run(`vang-thuong:${attemptId}:${skill}:${lanGo}`);
    const tra = coDiem || hetChuoi || !ve ? null : dauTruocDo(attemptId, skill, ve.code);
    conn.prepare(
      `UPDATE assessment_scores SET no_show_period_id = ?, no_show_by = ?, no_show_at = ?, no_show_late = 0, no_show_settled_at = NULL,
              no_show_cu = 0 WHERE id = ?`,
    ).run(tra?.id ?? null, tra?.by ?? null, tra?.at ?? null, existing.id);
    writeAudit({
      actorUserId: p.userId, action: 'regular.no_show_cleared', entityType: 'assessment_attempt', entityId: attemptId,
      entityLabel: skill, before: { week: row.period_code, ...(row.sit_status === 'cancelled' ? { sitStatus: 'cancelled' } : {}) }, after: { week: coDiem ? row.period_code : ve?.code ?? null, noShow: false, giuLich: coDiem, ...(tra ? { dauTra: tra.tuan } : {}) },
    });
    const tuanCu = row.week_start ? tuanLich(row.week_start, today) : null;
    return { moved: doi, tuanCu, tuanMoi: doi && ve ? tuanLich(ve.week_start, today) : tuanCu, result: regularResultOf(attemptId), giuLich: coDiem };
  });
}

/**
 * Tính lại kết luận sau khi nhập điểm và mở/cập nhật Case SOS.
 *
 * Dùng CHUNG bảng `sos_cases` với lớp FT — cùng một hệ thống theo dõi xử lý, chỉ khác cách
 * sinh ra mức SOS. Sửa điểm làm đổi mức thì GIỮ Case và lịch sử, không xoá đi làm lại.
 */
/** N522 ⑤: HV đã có điểm một bài thi sau tuần Final này (Final khác, hoặc MT / Test của khoá kế; MT0 là đầu vào nên không tính) → đã học tiếp. */
const daHocTiep = (a: { id: number; student_id: number; cycle_id: number | null; planned_period_id: number | null }): boolean => !!db().prepare(
  `SELECT 1 FROM assessment_attempts b JOIN report_periods rb ON rb.id = b.planned_period_id JOIN report_periods ra ON ra.id = ?3
    WHERE b.student_id = ?1 AND b.id != ?2 AND b.status != 'cancelled' AND b.kind != 'mt0' AND (b.kind = 'final' OR b.cycle_id IS NOT ?4) AND rb.week_start > ra.week_start
      AND EXISTS (SELECT 1 FROM assessment_scores s WHERE s.attempt_id = b.id AND COALESCE(s.band, s.raw_score) IS NOT NULL) LIMIT 1`,
).get(a.student_id, a.id, a.planned_period_id, a.cycle_id);
/** `chiGhiDiem` (N517 ⑤): chấm bù Progress quá 30 ngày khi HV đã có điểm Final (`chamBuBaiCu`) — không tín hiệu, Case, Trao đổi với PH. Final của HV đã học tiếp cũng vậy (`daHocTiep`): không sinh, không đóng gì. */
export function refreshRegularOutcome(p: Principal, attemptId: number, chiGhiDiem = false) {
  const conn = db();
  lamMoiDiemBanChup(conn, [attemptId]);   // PR-TK (TK-5): lộ trình đã đóng → bản chụp theo điểm mới
  const r = regularResultOf(attemptId);
  const a = conn.prepare('SELECT * FROM assessment_attempts WHERE id = ?').get(attemptId) as any;

  // "Đã xong" vẫn cần ĐỦ điểm mọi kỹ năng — đó là trạng thái của bài, không phải kết luận.
  /* PR-BV: hai chiều như FT (`refreshOutcome`) — xoá một môn của bài đã xong thì bài về "chưa xong". */
  const next = r.complete ? 'done' : 'planned';
  if (a.status !== 'cancelled' && a.status !== next) {
    conn.prepare('UPDATE assessment_attempts SET status = ?, updated_at = ? WHERE id = ?').run(next, nowIso(), attemptId);
  }
  /*
   * OV-11g (Q4, rà #379): lớp đã kết thúc — sửa điểm không tự tạo / rút Case, tín hiệu, Trao đổi với PH ở lớp đã đóng. GIỮ hệ quả Final ở lộ trình MỚI
   * bên dưới (Q30-4: lớp tự đóng khi cả lớp đã chuyển, điểm Final về muộn vẫn sinh bổ trợ / Mini Test ở lớp đích).
   */
  const ketThuc = laLopKetThuc(a.class_id);
  chiGhiDiem ||= a.kind === 'final' && daHocTiep(a);
  if (!ketThuc && !chiGhiDiem) {
    const bu = a.kind === 'progress' ? oChamBu(a, scoresOf(attemptId)) : new Set<string>(), x = bu.size ? regularResultOf(attemptId, bu) : r;
    /*
     * RB-8: môn vừa được sửa thành ĐẠT → rút tín hiệu và xử lý Case dựng trên con số sai — CÙNG hàm với Fast Track. Đặt TRƯỚC lối thoát
     * `sosLevel === null`: sửa một môn lên đạt khi ba môn kia chưa có điểm thì chưa kết luận được mức, nhưng căn cứ của tín hiệu đã mất.
     */
    reconcileCorrectedSignals(p, {
      attemptId, passingSkills: x.skills.filter((m) => m.outcome === 'pass').map((m) => m.skill), passText: 'đạt',
      /* PR-S4F #3: môn nay TRỐNG (xoá điểm có lý do) — tín hiệu dựng trên điểm đó hết căn cứ, như nhánh FT (`reconcileCorrectedScores`). */
      clearedSkills: [...x.skills.filter((m) => m.outcome === 'missing' && !bu.has(m.skill)).map((m) => m.skill), ...x.huyChuaDiem],   // N219 A1: môn Huỷ điểm ra khỏi kết quả, vẫn là điểm đã huỷ
    });
    /*
     * PR-LT2a (K5-01, Q11): CUỐI KHOÁ KHÔNG SINH tín hiệu hay Case mới — kết luận Cuối khoá (% hướng) là việc của PR-LT2b. Pre FOU không có Giữa khoá (PF2).
     * GIỮA KHOÁ: môn trượt TỰ TẠO Case + PA Bổ trợ (N1) — không tín hiệu "Tạo Case / Bỏ qua", không nhãn SOS (T58).
     * Case Giữa khoá còn mở mà môn đó ĐẠT ở lượt sau (Cuối khoá) thì vẫn ghi mốc "Đã đạt" (giữ phép kiểm S4F); không đổi mức, không mở Case.
     */
    // Case mở ngay khi kết luận được, không chờ đủ điểm.
    if (x.sosLevel !== null) taoCaseGiuaKhoa(p, a, x);
    /* OV-6b2: Checkpoint đủ điểm → em có Checkpoint kế tiếp (chưa đạt chỉ chip SOS — `taoCaseGiuaKhoa` chỉ nhận Giữa khoá FOU/BE/ELE). */
    if (a.kind === 'checkpoint' && r.complete && a.class_id) sinhCheckpointKeTiep([a.class_id], demoToday(), p.userId, [a.cycle_id]);
    if (a.kind === 'progress') dongBoBaoPh(a, monBaoPh(a.id, x.skills.filter((m) => m.outcome === 'fail').map((m) => m.skill)));   // PR-UXF-b (R5-4): theo Case, bỏ môn "Không cần theo dõi"
  }
  /*
   * PR-LT2b (Q30-4): Cuối khoá ĐỦ điểm mà em đã chuyển đi → luật Cuối khoá áp ở lộ trình mới. Không sinh tín hiệu / Case ở lớp cũ (T70).
   * PR-CT2 (§8): em CÒN học lớp đó → đồng bộ bổ trợ Final theo điểm + quyết định đang chờ (sinh sớm / huỷ phần chưa ai đụng).
   */
  if (a.kind === 'final' && a.class_id && !chiGhiDiem) {
    if (r.complete || conn.prepare('SELECT 1 FROM mini_test WHERE tu_attempt_id = ?').get(a.id)) dongBoCheTaiFinal(p, a.class_id, [a.student_id]);
    if (r.complete) capNhatCuoiKhoaSauChuyen(p, a);
  }
  return r;
}

/**
 * GIỮA KHOÁ LỚP THƯỜNG → CASE TỰ TẠO + PA BỔ TRỢ (PR-LT2a N1, M-03, Q-F). Chạy lặp được: tín hiệu đã nối vào một Case (kể cả Case nay đã đóng vì
 * "Không cần theo dõi") thì KHÔNG tạo lại; Case đang mở cùng môn thì thêm mốc "Trượt lại" + nối tín hiệu. Tín hiệu luôn `silent` — chỉ là dây nối
 * S08 (sửa điểm lên đạt thì rút Case chưa ai làm) và Không cần theo dõi. OV-12c (chủ SP 14/10, bỏ T58 ở Case): `sos_level` của Case = mức SOS
 * theo số môn trượt của lượt (1 → SOS 1, 2 → SOS 2, ≥ 3 → SOS 3, `r.sosLevel`) — điểm nhập dần thì Case của lượt đi theo mức mới nhất. Em KCK: NULL.
 */
function taoCaseGiuaKhoa(p: Principal, a: any, r: RegularResult) {
  const conn = db();
  const truot = r.skills.filter((x) => x.outcome === 'fail').map((x) => x.skill), cu = oDiemTruocQuayLai(a, truot);   // N539 ①: điểm trước lần quay lại học không sinh Case
  const failing = truot.filter((s) => !cu.has(s));
  /* PR-S4F #3: chỉ môn CÓ ĐIỂM ĐẠT ở lượt này mới là "đã đạt" — môn trống / không thuộc lượt này không nói gì về Case. */
  const passingCats = new Set(r.skills.filter((x) => x.outcome === 'pass').map((x) => categoryOf(x.skill)).filter(Boolean) as string[]);
  /* Mục 9.4: Case có căn cứ từ CHÍNH lượt này → đạt ở đây là SỬA ĐIỂM, không phải tiến bộ — không ghi mốc "đã đạt". */
  const coCanCuLuotNay = conn.prepare(
    `SELECT 1 FROM case_signals WHERE case_id = ? AND attempt_id = ?
     UNION ALL SELECT 1 FROM case_milestones WHERE case_id = ? AND attempt_id = ? AND kind != 'passed' LIMIT 1`,
  );
  /* TÌM CASE THEO HỌC VIÊN, KHÔNG THEO LƯỢT THI (Case sống suốt khoá — `attempt_id` chỉ trỏ lượt mới nhất chạm vào nó). */
  const open = conn.prepare(`SELECT * FROM sos_cases WHERE student_id = ? AND COALESCE(cycle_id, 0) = ? AND status != 'done'`)
    .all(a.student_id, a.cycle_id ?? 0) as any[];
  // Ngày phát hiện = thứ Hai của TUẦN bài kiểm tra; không còn ngày làm bài riêng.
  const detectedAt = weekStartOf(a) ?? demoToday();
  /* PR-DEPLOY (0b-3 · R5-5): Case MỞ Ở CHƯƠNG TRÌNH KHÁC (FOU "G+V" của em đã lên BE) không phải của bài này — không ghi mốc "đã đạt", không nối lần trượt. */
  const ctBai = chuongTrinhCuaLop(a.class_id);
  const cuaBaiNay = (c: any) => !caseKhacChuongTrinh(c, ctBai);
  for (const c of open) {
    const cat = c.category ?? categoryOf(c.topic);
    if (!cat || !passingCats.has(cat) || !cuaBaiNay(c) || coCanCuLuotNay.get(c.id, a.id, c.id, a.id)) continue;
    addMilestone({
      caseId: c.id, kind: 'passed', attemptId: a.id, attemptNo: a.attempt_no, sosLevel: null,
      occurredOn: detectedAt, createdBy: p.userId, dedupKey: `mt:${a.id}:${c.id}:passed`,
    });
  }
  /* Chỉ bài GIỮA KHOÁ của lớp có Giữa khoá (FOU · BE · ELE — Pre FOU không có, PF2) mới tự tạo Case / ghi mốc "Trượt lại". */
  if (a.kind !== 'progress' || !boTroGiuaKhoa(a.class_id ? programmeOfClass(a.class_id)?.code : null)) return;
  if (r.sosLevel === 0 || !failing.length) return;
  if (loTrinhDaDong(a.cycle_id)) return;   // N182: khoá đã kết thúc (em đã lên / sang FT) — Progress nhập muộn không sinh Case / PA Bổ trợ
  const muc = kckCuaLuot(a) ? null : r.sosLevel;   // OV-12c: nhãn SOS theo số môn trượt

  for (const skill of failing) {
    const category = categoryOf(skill);
    if (!category) continue;
    const existing = open.find((c: any) => (c.category ?? categoryOf(c.topic)) === category && cuaBaiNay(c)) ?? null;
    const signal = raiseSignal({
      actorUserId: p.userId, studentId: a.student_id, cycleId: a.cycle_id ?? null, attemptId: a.id, classId: a.class_id ?? null,
      skill, category, sosLevel: null, detectedOn: detectedAt, silent: true,
    });
    if (tinHieuDaCoCase(signal) && signal.case_id == null) continue;   // VIEC-SAU-LOGIC: Case của lượt + môn này đã bị xoá — không sinh lại / không nối
    if (existing) {
      if (signal.status === 'linked' && signal.case_id === existing.id) continue;   // chạy lặp: lượt này đã ghi vào Case
      addMilestone({
        caseId: existing.id, kind: 'repeat', attemptId: a.id, attemptNo: a.attempt_no, sosLevel: muc,
        occurredOn: detectedAt, createdBy: p.userId,
        note: r.skills.find((x) => x.skill === skill)?.label ?? tenMon(null, skill),   // tên môn theo chương trình (FOU G+V)
        dedupKey: `mt:${a.id}:${existing.id}:repeat`,
      });
      conn.prepare('UPDATE sos_cases SET attempt_id = ?, follow_until = COALESCE(?, follow_until), updated_at = ? WHERE id = ?')
        .run(a.id, followUntilAfter(a), nowIso(), existing.id);
      if (signal.status === 'pending') {
        conn.prepare(`UPDATE case_signals SET status = 'linked', case_id = ?, resolved_by = ?, resolved_at = ?, resolution_note = ?, updated_at = ? WHERE id = ?`)
          .run(existing.id, p.userId, nowIso(), 'Nối vào Case đang mở của môn này — cùng một vấn đề, thêm một bằng chứng.', nowIso(), signal.id);
      }
    } else if (!tinHieuDaCoCase(signal)) {
      open.push(taoCaseTuDong(p, {
        attempt: a, category, skill, sosLevel: muc, detectedAt, band: null, expectation: null, signalId: signal.id, pa: 'bo_tro',
        kck: kckCuaLuot(a),   // OV-9: em KCK — Case nhẹ, không PA Bổ trợ, không hạn
      }));
    }
  }
  /* OV-12c: mọi Case đang theo lượt này mang mức SOS mới nhất của lượt (môn nhập sau trượt thêm → SOS tăng). */
  conn.prepare(`UPDATE sos_cases SET sos_level = ?, updated_at = ? WHERE attempt_id = ? AND status != 'done' AND kck = 0 AND sos_level IS NOT ?`)
    .run(muc, nowIso(), a.id, muc);
}

// ---------------------------------------------------------------- bảng điểm lớp

/** Dòng lớp + tên chi nhánh của lưới điểm (`bangCham`, lưới FT, lưới lớp thường) — một câu mỗi request GET. */
export const dongLopLuoi = (classId: number): any =>
  docNho(`SELECT c.*, b.name AS branch_name, (SELECT json_group_array(json_array(t.bai, t.skill, t.tong)) FROM tong_cau_lop t WHERE t.class_id = c.id) AS tong_cau
    FROM classes c JOIN branches b ON b.id = c.branch_id WHERE c.id = ?`, classId)[0];
/** Tổng GV đã gõ cho lớp, theo bài (`khoaBai`) rồi môn — đi kèm `dongLopLuoi`, không thêm câu (Đợt 81a). */
function tongCauCua(cls: any): Record<string, Record<string, number>> {
  const out: Record<string, Record<string, number>> = {};
  for (const [bai, skill, tong] of JSON.parse(cls.tong_cau ?? '[]') as [string, string, number][]) (out[bai] ??= {})[skill] = tong;
  return out;
}
/**
 * N598 · PUT /regular/classes/:classId/tong-cau: GV gõ ở "Tổng số câu" → tổng của lớp, nhớ theo bài của lớp và môn. `tong` null = bỏ nhớ (về số hay gặp nhất).
 * Chỉ đổi số điền sẵn và màu ô, không đổi điểm nào đã lưu. Quyền = nhập được điểm môn đó ở ít nhất một ô của đúng bài đó, hỏi chính lưới (`canEdit`).
 * Trả số đang nhớ trước đó cho Hoàn tác.
 */
export function luuTongCau(p: Principal, classId: number, b: { bai?: unknown; skill?: unknown; tong?: unknown }): { truoc: number | null } {
  const bai = String(b.bai ?? ''), skill = String(b.skill ?? ''), tong = b.tong ?? null;
  if (!/^(progress|final|checkpoint:\d{1,3})$/.test(bai)) throw badRequest('Bài Test không hợp lệ.');
  if (tong !== null && (!Number.isInteger(tong) || (tong as number) < 1 || (tong as number) > TONG_CAU_MAX)) throw loi(400, 'Tổng số câu từ 1 đến {n}.', { n: TONG_CAU_MAX });
  const luoi = regularSheet(p, classId, bai);   // 404, 403 như khi mở lưới
  if (!luoi.rows.some((r) => r.skillSchedule.some((s) => s.skill === skill && s.canEdit))) throw forbidden('Bạn không nhập điểm môn này ở lớp này.');
  const conn = db();
  return tx(() => {
    const truoc = (conn.prepare('SELECT tong FROM tong_cau_lop WHERE class_id = ? AND bai = ? AND skill = ?').get(classId, bai, skill) as { tong: number } | undefined)?.tong ?? null;
    if (truoc === tong) return { truoc };
    if (tong === null) conn.prepare('DELETE FROM tong_cau_lop WHERE class_id = ? AND bai = ? AND skill = ?').run(classId, bai, skill);
    else conn.prepare(`INSERT INTO tong_cau_lop (class_id, bai, skill, tong) VALUES (?,?,?,?) ON CONFLICT (class_id, bai, skill) DO UPDATE SET tong = excluded.tong`).run(classId, bai, skill, tong);
    writeAudit({ actorUserId: p.userId, action: 'regular.tong_cau', entityType: 'class', entityId: classId, entityLabel: `${luoi.class.code} · ${skill}`, before: { bai, tong: truoc }, after: { bai, tong } });
    return { truoc };
  });
}
/** Tổng của lớp cho MỘT lượt (danh sách quá 30 ngày): số GV đã gõ, chưa ai gõ thì số hay gặp nhất như lưới. Thêm 3 câu, trên đúng các HV mà lưới của bài đó có. */
function tongLopCuaBai(cls: any, bai: string, mon: readonly string[]): Record<string, number | null> {
  const ids = luotLuoiThuong(cls.id, cls.status, bai).map((a) => a.id as number), nho = tongCauCua(cls)[bai] ?? {}, diem = ids.length ? diemKemTen(ids) : [];
  return Object.fromEntries(mon.map((k) => [k, nho[k] ?? tongHayGap(diem.filter((d) => d.skill === k && d.raw_score !== null).map((d) => ({ tong: d.raw_total, luc: d.entered_at })))]));
}
/** Các lượt của lưới lớp thường (`regularSheet`). */
function luotLuoiThuong(classId: number, trangThaiLop: string, kind?: string, attemptNo?: number, chiLuot?: number): any[] {
  const params: unknown[] = [classId];
  /* PR-OV1a: MT0 chấm band — chỉ ở `chamSheet(kind: 'mt0')`, không bao giờ thành hàng của bảng tỷ lệ. */
  let where = chiLuot ? `a.class_id = ? AND a.id = ? AND a.kind != 'mt0'` : `a.class_id = ? AND a.status != 'cancelled' AND a.kind != 'mt0'`;
  if (chiLuot) params.push(chiLuot);
  const cp = /^checkpoint:(\d+)$/.exec(kind ?? '');
  if (cp) { kind = 'checkpoint'; attemptNo = Number(cp[1]); }
  if (kind) { where += ' AND a.kind = ?'; params.push(kind); }
  if (kind === 'checkpoint' && attemptNo) { where += ` AND ${LUOT_LOP_SQL('a')} = ?`; params.push(attemptNo); }   // N564: lượt của lớp

  return db()
    .prepare(
      `SELECT a.*, s.full_name, s.dob, s.student_code, s.email AS student_email, s.status AS student_status, s.archived_at AS hv_archived, ${QUAY_LAI_SQL('s.id')} AS hv_quay_lai,
              rp.code AS period_code, rp.week_start, ${LOP_NAY_SQL('a')} AS lop_nay
         FROM assessment_attempts a
         JOIN students s ON s.id = a.student_id
         LEFT JOIN report_periods rp ON rp.id = a.planned_period_id
        WHERE ${where}${chiLuot ? '' : trangThaiLop === 'finished' ? ` AND (s.archived_at IS NULL OR s.status = 'inactive')` :` AND ${LUOT_HIEN_TAI_SQL('a', 's', true)}`}   -- lỗi chủ SP 28/10: lớp đang học chỉ lượt hiện tại (HV Tạm dừng giữ như P7); lớp đã kết thúc giữ như cũ
        ORDER BY a.kind DESC, s.full_name`,
    )
    .all(...params) as any[];
}
const diemKemTen = (ids: readonly number[]): any[] => db()
  .prepare(
    `SELECT sc.*, u.full_name AS entered_by_name FROM assessment_scores sc
           LEFT JOIN users u ON u.id = sc.entered_by
          WHERE sc.attempt_id IN (${ids.map(() => '?').join(',')})`,
  )
  .all(...ids) as any[];
const caseCuaCacEm = (ids: readonly number[]): any[] =>
  db().prepare(`SELECT * FROM sos_cases WHERE student_id IN (${ids.map(() => '?').join(',')})`).all(...ids) as any[];
/** Đợt 28b (`docTruoc`): câu đọc của `regularSheet` không chờ nhau — nơi gọi khai kèm chính hàm bảng. */
export function docRegularSheet(p: Principal, classId: number, kind?: string, today: string = demoToday(), attemptNo?: number): (() => unknown)[] {
  const lop = lopDayDu().get(classId);
  if (!lop) return [];
  const luot = lan(() => luotLuoiThuong(classId, lop.status, kind, attemptNo));
  const khi = (f: (ids: number[]) => unknown) => () => { const ids = luot().map((a) => a.id as number); if (ids.length) f(ids); };
  return [diemKemTen, lichGopCua, loadSkillRows, diemHuyMo, (ids: number[]) => dotHoanTatMany(ids, today), pendingMovesFor, () => giaoCham(), () => nguoiGiuO([classId], today),
    () => can(boVaiBpxl(p), PERMISSIONS.ATTEMPT_VIEW, { classId }) && caseCuaCacEm([...new Set(luot().map((a) => a.student_id as number))]),
    () => luot().some((a) => a.kind === 'final') && tuanFinalCacLop([classId])].map(khi);
}

/** Lớp có thật + quyền xem bảng nhập điểm lớp thường (404 / 403). `xemQua`: nơi gọi đã cho xem qua đường khác. */
export function cuaLuoiThuong(p: Principal, classId: number, xemQua: boolean) {
  const cls = dongLopLuoi(classId);
  if (!cls) throw notFound('Không tìm thấy lớp');
  /* N71 · Q2: GV cũ còn bài thi chưa chấm ở lớp (`giuOCu`) mở được bảng để nhập. */
  if (!xemQua && !giuOCu(p, classId)) require_(p, PERMISSIONS.ATTEMPT_VIEW, { classId }, 'Lớp này nằm ngoài phạm vi bạn được cấp quyền.');
  return cls;
}
/**
 * Bảng nhập điểm của một lớp thường: mỗi dòng một học viên, mỗi kỹ năng hai ô
 * (điểm đạt và tổng điểm).
 *
 * Cho phép đặt TỔNG SỐ CÂU CHUNG cho cả lớp rồi sửa lại ở dòng có đề khác — cả lớp thường
 * làm cùng một đề, gõ lại "40" bốn mươi lần là bắt làm một việc máy đã biết.
 */
export function regularSheet(p: Principal, classId: number, kind?: string, today: string = demoToday(),
  /** OV-6b2: lượt Checkpoint của lớp (`kind = 'checkpoint'`); hoặc gửi thẳng khoá bài `checkpoint:2` ở `kind`. */
  attemptNo?: number,
  /** HSL-MAY-CHU: chỉ MỘT lượt (`regularAttemptDetail`) — kể cả lượt đã huỷ, em đã rời lớp / ở Lưu trữ. */
  chiLuot?: number,
  /** LOP-CU: `regularAttemptDetail` đã cho xem qua lớp em đang học (`xemLuotQuaLopDangHoc`) — bỏ kiểm xem lớp; ô sửa vẫn theo lớp.
   *  Đợt 3 (N287 ③): cả bảng — `chamSheet` đã cho xem qua việc Nhập điểm người xem theo dõi. */
  xemQuaEm: boolean | 'cham' = false) {   // 'cham' (N484): người chấm cũ mở đúng lượt để nhập ô "chưa chấm" — không kèm Case của HV
  const cls = cuaLuoiThuong(p, classId, !!xemQuaEm);

  const progLop = programmeOfClass(classId);
  if (!progLop || progLop.scoringMode !== 'ratio') {
    throw badRequest('Lớp này không phải lớp thường. Dùng bảng điểm Mock Test.');
  }

  const attempts = luotLuoiThuong(classId, cls.status, kind, attemptNo, chiLuot);

  const byAttempt = new Map<number, any[]>();
  if (attempts.length) {
    for (const row of diemKemTen(attempts.map((a) => a.id))) {
      if (!byAttempt.has(row.attempt_id)) byAttempt.set(row.attempt_id, []);
      byAttempt.get(row.attempt_id)!.push(row);
    }
  }
  /* P13 KET-PET: bộ môn theo lượt (`boMonTheoLuot`) — lượt đã ghi môn gộp cũ giữ L+S / R+W; cột bảng = các môn của những dòng đang xem. */
  const lichGop = lichGopCua(attempts.map((a) => a.id));
  const boMonOf = new Map<number, string | null>(attempts.map((a) => [a.id as number, a.bo_mon ?? null]));
  const monDong = (id: number): readonly string[] => boMonTheoLuot(progLop.skills, daGhiLuot(lichGop.get(id), byAttempt.get(id)), boMonOf.get(id));
  const prog = { ...progLop, skills: attempts.length ? [...new Set(attempts.flatMap((a) => monDong(a.id)))] : progLop.skills };

  /*
   * CASE CỦA MỘT DÒNG TÌM THEO HỌC VIÊN + KHOÁ + HẠNG MỤC, KHÔNG THEO `attempt_id`.
   *
   * `sos_cases.attempt_id` luôn trỏ tới LƯỢT MỚI NHẤT đã chạm vào Case (xem `refreshRegularOutcome`). Tìm theo cột đó
   * thì bài Giữa khoá mất sạch trạng thái Case ngay khi bài Cuối khoá được chấm — đúng lỗi đã ghi ở đặc tả §6. Case
   * sống suốt khoá và gắn với một HẠNG MỤC (môn), nên câu hỏi đúng là "môn này của em có Case nào đang mở không".
   */
  const studentIds = [...new Set(attempts.map((a) => a.student_id as number))];
  /* RA-2511 (N57 / N63 ⑤): BPXL không xem Case / PA / Ý thức. */
  const caseRows = studentIds.length && (xemQuaEm === true || can(boVaiBpxl(p), PERMISSIONS.ATTEMPT_VIEW, { classId }))
    ? caseCuaCacEm(studentIds)
    : [];
  const casesOf = (studentId: number, cycleId: number | null, failing: string[]) => {
    /* Hạng mục → môn trượt của chính dòng này; lớp thường thì hai tên trùng nhau (L · R · W · S). */
    const skillOfCat = new Map<string, string>();
    for (const k of failing) {
      const cat = categoryOf(k);
      if (cat && !skillOfCat.has(cat)) skillOfCat.set(cat, k);
    }
    return caseRows
      .filter((c) => c.student_id === studentId
        && (c.cycle_id ?? 0) === (cycleId ?? 0)
        && skillOfCat.has(c.category ?? categoryOf(c.topic) ?? ''))
      /*
       * THỨ TỰ = LUẬT CASE ĐẠI DIỆN của hạng mục (mục 4.3, `skillSupportBoard` ở cases/cases.ts: `mine.find(c => c.status
       * !== 'done') ?? mine[0]`): đang mở trước, mới nhất trước; không còn cái nào mở thì cái đã đóng gần nhất. "Mới nhất"
       * ở đây theo id (bảng này không đọc lịch sử xử lý từng Case). Xếp theo id tăng dần thì `cases[0]` là Case CŨ NHẤT —
       * một Case nhập bù đã đóng sẽ che mất Case đang mở cùng môn.
       */
      .sort((x, y) => Number(x.status === 'done') - Number(y.status === 'done') || y.id - x.id)
      .map((c) => {
        const category = (c.category ?? categoryOf(c.topic)) as string;
        return {
          id: c.id as number, status: c.status as string, level: (c.sos_level ?? null) as number | null,
          skill: skillOfCat.get(category)!, category,
        };
      });
  };

  /* R11: một câu hỏi cho cả bảng (`dotHoanTatMany`) — không hỏi lẻ từng dòng. */
  const hoanTatOf = dotHoanTatMany(attempts.map((a) => a.id), today);
  const suaSauHoanTat = quyenSuaSauHoanTat(p, classId);
  /* OV-11g (HL-10, Q4): lớp đã kết thúc — mọi bài như đã hoàn tất: Quản lý sửa qua hộp lý do, GV chỉ đọc (cùng `kiemLopKetThuc`). */
  const ketThuc = cls.status === 'finished';
  const diemHuy = diemHuyMo(attempts.map((a) => a.id));   // LUAT-34: một câu cho cả bảng
  const editable = editableSkills(p, classId, prog.skills);   // OV-13h: lớp kết thúc — cờ từng ô quyết
  /* Quyền sửa ô tính MỘT lần cho mỗi môn — cùng cửa với `saveRegularScore`, không hỏi lại theo từng dòng. */
  const nhapSkill = new Map(prog.skills.map((k) => [k, scoreEditPath(p, classId, k) !== null]));
  /* RKC (mở Q-B1): lớp đã kết thúc — GV đúng môn sửa như thường, Quản lý sửa mọi môn (đường override). */
  const canEditSkill = new Map(prog.skills.map((k) => [k, nhapSkill.get(k)! || (ketThuc && suaSauHoanTat)]));
  /* CV-LOI (V4B H15): đổi lịch môn (Xếp lại bài vắng) — cùng luật `setSkillWeek`: dời tay chỉ Quản lý (RA-LUONG-2, R14) → tính một lần mỗi môn. */
  const doiLichMon = new Map(prog.skills.map((k) => [k, !!attempts[0] && can(p, PERMISSIONS.PLAN_WEEK, { classId, studentId: attempts[0].student_id })]));
  /* Lịch và hạn chấm RIÊNG từng môn — một bài có thể trải hai ba tuần (mục 10.1). */
  const skillRows = loadSkillRows(attempts.map((a) => a.id));
  const emBoTro = emChiXemBoTro(p, classId);
  /* Mã tuần mà dấu "-" đã dời môn đi (C08) — đọc gộp một lần cho cả bảng. */
  const noShowPeriodIds = [...new Set([...byAttempt.values()].flat()
    .map((r: any) => r.no_show_period_id).filter((x: any) => x))] as number[];
  const periodCode = new Map<number, string>();
  const periodStart = new Map<number, string>();
  if (noShowPeriodIds.length) {
    for (const [id, r] of tuanTheoId(noShowPeriodIds)) { periodCode.set(id, r.code); periodStart.set(id, r.week_start); }   // TOC-DO-2511
  }

  const tuanFinalLop = attempts.some((a) => a.kind === 'final') ? tuanFinalCacLop([classId]).get(classId) : null;   // N335: mốc theo lớp, không theo tuần HV thi bù
  const bang = {
    class: { id: cls.id, code: cls.code, branchName: cls.branch_name, startDate: cls.start_date },
    programme: prog,
    /** MH2: tên môn theo chương trình — FOU `writing` = Grammar + Vocabulary / G+V, `speaking` = Pronunciation / P; Pre FOU Tổng hợp. */
    skillLabels: Object.fromEntries(prog.skills.map((k) => [k, tenMon(prog.code, k)])),
    monNgan: Object.fromEntries(prog.skills.map((k) => [k, tenMonNgan(prog.code, k)])),
    editableSkills: editable,
    canPlan: choSuaLichTest(p, { classId }),
    han: can(p, PERMISSIONS.DEADLINE_OVERRIDE, { classId }),
    /** RA-2511 (N57): false = chỉ xếp lịch nhờ vai BPXL ở lớp này — ô lưới / trang lượt không Vắng / Huỷ điểm / Khôi phục điểm (`QuyenTT.diem`). */
    diem: !laBpxlXepLich(p, { classId }),
    /** PR-XLMT (K4-32): GVCN của lớp — menu ⋯ ô lưới (Báo vắng, Xếp lại bài vắng) theo `thaoTacKyNang`. Một lần cho cả bảng. */
    laGvcn: isCoreTeacherOf(p, classId, today),
    passThreshold: nguongDatLop(classId),
    /** N598: tổng số câu GV đã gõ cho lớp, theo bài rồi môn. */
    tongCau: tongCauCua(cls),
    rows: attempts.map((a) => {
      const rows = byAttempt.get(a.id) ?? [];
      const mon = monDong(a.id);
      const result = evaluateRegular(mon, rows, prog.code, nguongDatLop(classId), a.created_at, skillRows.get(a.id));
      const failing = result.skills.filter((s) => s.outcome === 'fail').map((s) => s.skill);
      const dongCases = casesOf(a.student_id, a.cycle_id ?? null, failing);
      const c = dongCases[0] ?? null;
      const views = regularSkillViews({ ...a, period_start: a.week_start }, skillRows.get(a.id), rows as any, demoToday(), mon);
      /*
       * HẠN CỦA CẢ BÀI chỉ còn là hạn MUỘN NHẤT trong các môn còn phải chấm — một con số
       * để xếp thứ tự, không phải một luật riêng. Luật nằm ở từng môn, và cột "Hạn từng
       * môn" bên dưới mới là thứ giáo viên đọc.
       */
      const pending = mon
        .map((k) => ({ k, v: views.get(k) }))
        .filter((x) => {
          const row = rows.find((r: any) => r.skill === x.k);
          const scored = row?.raw_score !== null && row?.raw_score !== undefined;
          return !scored && !!x.v?.deadline;
        });
      const dl = pending.length
        ? pending.map((x) => x.v!.deadline!).sort().slice(-1)[0]
        : null;
      const ht = hoanTatOf.get(a.id) ?? { hoanTat: false, chuNhatCuoi: null };
      const huy = a.status === 'cancelled';   // HSL-MAY-CHU: chỉ có ở `chiLuot` — máy chủ không nhận ghi gì vào lượt đã huỷ
      const hoanTat = ketThuc ? { hoanTat: true, chuNhatCuoi: ht.chuNhatCuoi ?? cls.finished_at ?? null } : ht;
      return {
        attemptId: a.id,
        deadline: dl,
        deadlineSource: dl ? 'default' : 'none',
        hoanTat: hoanTat.hoanTat,
        chuNhatCuoi: hoanTat.chuNhatCuoi,
        /** Hạn chấm CỦA TỪNG MÔN, kèm tuần thi và trạng thái — mục 10.5. */
        skillSchedule: mon.map((k) => {
          const v = views.get(k)!;
          const row = rows.find((r: any) => r.skill === k);
          const scored = row?.raw_score !== null && row?.raw_score !== undefined;
          /* K5-05: "-" chỉ là "đã dời" khi tuần môn đang giữ SAU tuần của dấu — dấu ở tuần muộn hơn là dấu cũ của lịch trước (dữ liệu trước khi đổi mốc đặt lại dấu), coi như không có. */
          const dau: number | null = row?.no_show_period_id && !((periodStart.get(row.no_show_period_id) ?? '') > (v.weekStart ?? '')) ? row.no_show_period_id : null;
          /* N71 · Q2 (P1-3): GV cũ sửa được đúng ô mình giữ lúc thi. */
          const sua = (canEditSkill.get(k) ?? false) || giuOGhi(p, classId, k, v.weekStart, today, a.kind)
            /* N484: ô "chưa chấm" chưa có điểm — thêm người chấm cũ của ô (như `skillCells`). */
            || (v.huyQuaHan && v.sitStatus === 'cancelled' && !scored && vaiGiuBaiQuaHan(p, { classId, skill: k, kind: a.kind, tuan: v.weekStart }, today));
          const khongDuThi = !scored && !!row?.no_show_cu && row.no_show_period_id === v.periodId;
          /* Đợt 26 (N410): nút "Vắng → …" nói trước kết quả. Đã dời mà tuần mới chưa tới: gõ "-" là vô hại (`reportRegularNoShow`) — không gắn. */
          const vangRa = !huy && sua && !scored && !khongDuThi && v.sitStatus !== 'cancelled'
            && !(row?.no_show_period_id && row.no_show_period_id !== v.periodId && (v.weekStart ?? '') > today)
            ? vangSeRa({ thuong: true, lan: 0, tuanThi: v.weekStart, homNay: today, ketThuc }) : null;
          return {
            skill: k,
            label: tenMon(prog.code, k),
            periodCode: v.periodCode, weekRange: v.weekRange,
            /** Thứ Hai của tuần thi môn này — lưới viết tuần bằng `tuanLich` (G-6), không hiện mã tuần có năm. */
            weekStart: v.weekStart,
            deadline: v.deadline, progress: v.progress, sitStatus: v.sitStatus,
            overdue: !scored && v.overdue && oConNoKhiDung(a.hv_archived, v.weekStart, a.hv_quay_lai),   // Lưu trữ (26/11): em Lưu trữ / ô trước tuần quay lại không quá hạn
            /** C08: ô mang dấu "-" — môn đã tự dời khỏi tuần `movedFrom`. Dấu "-" không phải điểm 0. */
            noShow: !!dau,
            /** OV-11a (Q1): "-" ở tuần thi đã qua ≥ 2 tuần — Không dự thi, không dời, không nợ (`regularSkillViews` đã bỏ khỏi việc). */
            khongDuThi,
            ...(vangRa ? { vangRa } : {}),
            /** LG-9: môn GV đã Huỷ tay (⋯ › Huỷ môn) — web hiện "Khôi phục" một bấm. Cờ từ dòng lịch đã đọc, không thêm câu. */
            huyTay: v.sitStatus === 'cancelled' && (v.huyVang || v.huyTay),
            /** Đợt 81a: huỷ VÌ vắng — chữ lý do (`lyDoHuy`). Dòng cũ không có mã thì theo dấu "-". Môn từng vắng rồi mới bị Huỷ tay: không phải. */
            huyVang: v.sitStatus === 'cancelled' && (v.huyVang || (!!dau && !v.huyTay)),
            /** N81: huỷ vì quá hạn chấm > 30 ngày — chữ "quá hạn chấm", không "Khôi phục" (nhập điểm là hết huỷ). */
            huyQuaHan: v.sitStatus === 'cancelled' && v.huyQuaHan,
            /** OV-4b: nhận xét của môn (nút "Nhận xét" cạnh ô). */
            nhanXet: (row?.comment ?? null) as string | null,
            /** HSL-MAY-CHU: người nhập điểm môn này (null = chưa có điểm). */
            nguoiNhap: (scored ? row?.entered_by_name ?? null : null) as string | null,
            /** Đợt 81a: lúc nhập — hai đề bằng số HV thì tổng của lớp giữ số có trước (`tongHayGap`). */
            nhapLuc: (scored ? row?.entered_at ?? null : null) as string | null,
            movedFrom: dau ? periodCode.get(dau) ?? null : null,
            /** Thứ Hai của tuần `movedFrom` — để lưới viết "trả lịch về W3 SEP" bằng `tuanLich`. */
            movedFromStart: dau ? periodStart.get(dau) ?? null : null,
            /** PR-BV: người xem gỡ được dấu "-" (QL, GV chấm môn, GVCN — mọi lúc từ OV-13h). */
            goDau: !huy && !!dau && duocGoDau(p, { classId, skill: k, today, duocNhap: sua }) === null,
            /** Người đang xem có nhập được điểm / ghi được "-" ở ô này không (phân công hoặc nhập bù). */
            /* NHAP-DIEM-a (thay T19): chưa tới tuần / đã huỷ không khoá ô — lưu thì máy tự dời về tuần này / bỏ huỷ. */
            canEdit: !huy && sua,
            /** LUAT-34 (T20b): ô trống có điểm đã huỷ còn cất → "Khôi phục điểm". */
            diemHuy: !scored && diemHuy.has(`${a.id}:${k}`),
            /** OV-13h (rà #410): nút Nhận xét — GV đúng môn ghi được cả khi lớp đã kết thúc, cùng luật `saveRegularScore`. */
            nhanXetDuoc: !huy && sua,
            /** CV-LOI (V4B H15): người xem đổi được lịch môn này (Xếp lại bài vắng) — cùng luật `setSkillWeek`. */
            doiLich: !huy && (doiLichMon.get(k) ?? false),
          };
        }),
        // Quá hạn khi có ÍT NHẤT MỘT môn đã tới hạn mà chưa chấm — không xét theo cả bài.
        overdue: mon.some((k) => {
          const row = rows.find((r: any) => r.skill === k);
          const scored = row?.raw_score !== null && row?.raw_score !== undefined;
          return !scored && !!views.get(k)?.overdue && oConNoKhiDung(a.hv_archived, views.get(k)!.weekStart, a.hv_quay_lai);
        }),
        /** Khoá bài (`khoaBai`): Progress / Final theo loại, Checkpoint kèm lượt của lớp (`checkpoint:2`) — lưới gom dòng theo khoá này. */
        kind: khoaBai(a.kind, luotLop(a)),
        /* N564: bảng theo lớp ghi lượt của lớp (HV khác số có `nhanHv`); trang một lượt ghi số của HV. */
        kindLabel: ((no) => tenBaiLop(classId, a.kind, no) ?? (a.kind === 'checkpoint' ? nhanBai(khoaBai(a.kind, no)) : ATTEMPT_KIND_LABEL[a.kind as AttemptKind] ?? a.kind))(chiLuot ? a.attempt_no : luotLop(a)),
        ...(chiLuot ? {} : { nhanHv: nhanHvKhacLop(classId, a) }),
        /** OV-6b2: Checkpoint — chip "Đạt" / "SOS · L+S" (chưa đạt chỉ chip, không Case); null khi chưa đủ điểm hoặc bài khác. */
        chip: a.kind === 'checkpoint' ? chipCheckpoint(result, prog.code) : null,
        studentId: a.student_id, studentName: a.full_name, studentCode: a.student_code,
        ...(emBoTro && !emBoTro.has(a.student_id) ? { xemHoSo: false } : { dob: (a.dob ?? null) as string | null }),   // GV-CU-BO-TRO [XM-2]
        /** OV-15i2: Dán từ Excel lớp thường khớp em theo email (như FT). */
        studentEmail: (a.student_email ?? null) as string | null,
        studentStatus: a.student_status,
        ...(a.lop_nay ? { lopNay: a.lop_nay as string } : {}),   // N475: HV đã sang lớp khác
        periodCode: a.period_code ?? null,
        status: a.status,
        result,
        /** PR-LT2b: hướng gợi ý Cuối khoá — chỉ dòng Cuối khoá đủ điểm (null còn lại). Cùng luật `goiYCuoiKhoa` với hồ sơ HV / Excel. */
        goiY: a.kind === 'final' ? goiYCuoiKhoa({ ct: prog.code, tyLe: result.tyLeTong, monTruot: failing, nguong: result.passThreshold, moc: result.mocNguong, tuanFinalLop, mon: result.skills }) : null,
        /** Các Case gắn với những môn CHƯA ĐẠT của chính dòng này (theo học viên + khoá + hạng mục). */
        cases: dongCases,
        caseId: c?.id ?? null, caseStatus: c?.status ?? null, caseLevel: c?.level ?? null,
      };
    }),
    today: demoToday(),
  };
  /* 40a-1: tên GV dưới đầu cột ở trang Test, cùng hàm với lưới FT. */
  return chiLuot ? bang : { ...bang, gvCot: gvTheoCot(classId, bang.rows.flatMap((r, i) => r.skillSchedule.filter((s) => s.progress !== 'cancelled' && s.progress !== 'skipped')
    .map((s) => ({ mon: s.skill, tuan: s.weekStart, kind: attempts[i].kind }))), today) };
}

/**
 * HSL-MAY-CHU — GET /regular/attempts/:id: hồ sơ MỘT lượt lớp thường (Progress / Final / Checkpoint). `dong` = đúng một dòng của `regularSheet`
 * (cùng hàm, cùng quyền — không xem được lớp → 403) + đầu bảng (lớp, chương trình, tên môn, ngưỡng đạt), lịch sử lịch + điểm, lớp hiện tại.
 * Lượt FT / MT0 / không có → 404 (trang FT là `GET /attempts/:id`; web chọn đường theo `kind`).
 */
export function regularAttemptDetail(p: Principal, attemptId: number, kemTong = false) {
  const a = db().prepare('SELECT id, class_id, student_id, kind, cycle_id, attempt_no, luot_lop FROM assessment_attempts WHERE id = ?').get(attemptId) as any;
  if (!a || !a.class_id || !['progress', 'final', 'checkpoint'].includes(a.kind)) throw loi(404, 'Không tìm thấy lượt Test lớp thường.');
  /* LOP-CU (chủ SP 11/11): Hành trình — người xem được lớp em đang học mở lượt lớp cũ, chỉ xem (cờ sửa trong bảng vẫn theo lớp của lượt). */
  const quaEm = !can(p, PERMISSIONS.ATTEMPT_VIEW, { classId: a.class_id }) && (xemLuotQuaLopDangHoc(p, a.student_id) || chiXemCaCn(p, a.student_id, a.class_id));   // N368 ④
  const quaCham = !quaEm && oQuaHanCuaToi(p, { classId: a.class_id, attemptId, kind: a.kind }, demoToday()).length > 0;   // N484: người chấm cũ của ô "chưa chấm"
  const { rows, ...bang } = regularSheet(p, a.class_id, undefined, demoToday(), undefined, attemptId, quaCham ? 'cham' : quaEm);
  const history = lichSuLichCua(attemptId);
  return {
    ...bang,
    dong: rows[0],
    /** Đợt 81a: tổng của lớp, cùng nguồn với lưới — danh sách quá 30 ngày điền sẵn (`?tong=1`; trang lượt không dùng nên không đọc). */
    ...(kemTong ? { tongLop: tongLopCuaBai(dongLopLuoi(a.class_id), rows[0].kind, bang.programme.skills) } : {}),
    /** HSL-LT: lộ trình của lượt — khối Case / PA lấy thẻ từ bảng kỹ năng hồ sơ HV đúng lộ trình này. */
    cycleId: (a.cycle_id ?? null) as number | null,
    /** HSL-LT: Case mở · PA thêm của các Case của lượt — Lịch sử môn / Lịch sử lượt (như FT). */
    lichSuCase: lichSuCaseCua(rows[0].cases.map((c: { id: number }) => c.id)),
    ...lopCuaLuot(p, a),
    /** LUOT-TEN-GV: GV môn được phân công của lớp lúc Test, từng môn của bảng (null = chưa phân công) — cùng luật danh sách lượt. */
    nguoiLam: nguoiLamCuaLuot(a.class_id, bang.programme.skills, a.kind, (k) => rows[0]?.skillSchedule?.find((x: any) => x.skill === k)?.weekStart),
    huy: huyCua(rows[0].status, history),
    canCancel: choHuyKhoiPhucLichTest(p, { classId: a.class_id, studentId: a.student_id }),
    /** LUOT-KHOI-PHUC: lượt đã huỷ — `chan` = câu lý do + bước tiếp khi không khôi phục được (cùng hàm `reopenAttempt` chặn); null = lượt chưa huỷ. */
    khoiPhuc: rows[0].status === 'cancelled' ? { chan: chanKhoiPhucThuong(a, rows[0].kindLabel, p) } : null,
    history,
    scoreHistory: scoreHistoryOf(attemptId),
  };
}
