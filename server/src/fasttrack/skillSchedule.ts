import { capNhatConOCho } from './conOCho.ts';
import { ghiSoLuot } from '../phanTich/soNghiaVu.ts';
import { DS_JSON, THAM_SO_TOI_DA, db, theoLo, theoLoJson, tuanTheoKetNoi, tx } from '../db.ts';
import { laMtFt,
  ASSESSED_SKILLS, laTestTay, CHU_KY_NANG, tenMonNgan, MON_GOP, boMonTheoLuot, daGhiLuot, docBoMonLuot, CO_DIEM_SQL, DAU_KHONG_HOC, LY_DO_KHONG_HOC, dauBoMon, KY_NANG_KE_HOACH, PERMISSIONS, SIT_STATUSES, boMonLich, duongBangDiemThuong, duongDotTest,
  gvcnDoiMtCu, khoaCuoiTuan, khungTuanMt0, kiemTuanMt0, kiemTuanXep, laMtCu, nhanDot, tenMon, tuanLich, tuanMuonNhatMt0, viPhamThuTuMt, type MtTuanXong,
  type AssessedSkill, type SitStatus, type SkillProgress, ngayNgan, nhanBaiThuong, soThuTuLuot } from '../../../shared/domain/index.ts';
import { t, type Bien, type Khoa } from '../../../shared/i18n/index.ts';
import { addDays, badRequest, canXacNhan, forbidden, isIsoDate, notFound, nowIso, loi } from '../util.ts';
import { can, explain, isCoreTeacherOf, loadPrincipal, require_, type Principal } from '../permissions.ts';
import { boKhoaCuoiTuan, chanBpxlCoDiem, choSuaLichTest, duocBoKyNang, laBpxlXepLich, requireSuaLichTest, vuotKhoaCuoiTuan } from '../platform/moSuaLichTest.ts';
import { demoToday } from '../demoConfig.ts';
import { chuaGhiBang, demDong, layMoc, nho, nhoTheoBang, nhoTheoId } from '../platform/nguCanhRequest.ts';
import { NGUON_THAM_CHIEU, nhoThamChieu, thamChieuDayDuKhiKiem, xoaNhoThamChieu, type MocHeThong } from '../platform/mocHeThong.ts';
import { notify, notifyLo, ghiNhatKy, writeAudit } from '../platform/audit.ts';
import { HEAD_CN_SQL, XEP_LICH_SQL, headCua } from '../worklist/nguoiNhan.ts';
import { CN_EM } from '../worklist/hieuLuc.ts';
import { COT_CT_LOP, ctTheoLop, programmeByCode, tenBaiLop } from '../normal/regular.ts';
import { rutDeNghiDoi } from './absence.ts';
import { capNhatTinVang, tuanDauVang } from '../keHoach/tinVang.ts';
import { refreshOutcome } from './attempts.ts';
import { TUAN_VAO_FT_SQL, dauVaoTuMt0, mt0TheoFinal, tuanFinalCuaKhoa } from './mt0.ts';
import { entrySkillsOf } from './scoring.ts';
import { henDienMoc, mtDoiTuan } from '../cases/sosAuto.ts';
import { classProgress } from '../classes/schedule.ts';
import {
  effectiveSkillDeadline, ensurePeriod, mondayOf, quaHanNhapDiem, weekInfo, type ScoringMode,
} from '../platform/week.ts';

/**
 * QUYỀN DỜI LỊCH MỘT KỸ NĂNG (sổ SCH-01, SCH-02) — MỘT capability, dùng CHUNG cho
 * `setSkillWeek` và `setSitStatus`, để giao diện và máy chủ
 * không lệch nhau.
 *
 *   Quản lý / Quản trị  → `PLAN_WEEK` (như cũ, mọi loại lớp).
 *   GVCN / GVBM         → `SCHEDULE_MOVE` (mới) — CHỈ lớp thường, CHỈ lớp/môn mình phụ trách.
 *
 * Không gộp thành một quyền — cấp `PLAN_WEEK` cho giáo viên sẽ vô tình mở luôn xếp lịch Fast
 * Track chủ động (`bulkPlan`), đúng cái sổ cấm.
 */
export function canMoveSkillSchedule(
  p: Principal, ctx: { classId: number; studentId: number; skill?: string },
): boolean {
  return choSuaLichTest(p, ctx) || can(p, PERMISSIONS.SCHEDULE_MOVE, ctx);
}



/**
 * P6 N15 (chủ SP 24–25/10): T6 → CN chặn thêm / huỷ / dời lịch MT, MT0, S Ex có tuần gốc / đích thuộc tuần trước / này / sau — trừ
 * Quản trị hệ thống. Gọi ở từng đường ghi lịch THỦ CÔNG (không có phễu chung); ngoại lệ ("-", vắng, duyệt thẻ dời, khôi phục, Không mock
 * lại) và đường gián tiếp (chuyển lớp, đổi mốc, áp lịch mặc định) không gọi. Lớp thường (`kind` khác) bỏ qua.
 */
export function chanCuoiTuan(p: Principal, a: { kind: string; class_id?: number | null; student_id?: number | null }, tuan: readonly (string | null | undefined)[]): void {
  if (!laLuotMt(a.kind) && a.kind !== 's_expert') return;
  /* Mở sửa lịch Test (chủ SP 06/11): công tắc BẬT → QL / Admin / GVCN lớp đó miễn khoá (đã qua kiểm quyền ghi ở nơi gọi). */
  const ctx = { classId: a.class_id, studentId: a.student_id };
  const cau = khoaCuoiTuan({ tuan: tuan.map((w) => w ?? null), homNay: demoToday(), quanTri: boKhoaCuoiTuan(p, ctx) });
  if (!cau) return;
  /* RKC: QL / Admin vượt khoá N15 sau một câu hỏi nêu đúng luật; GV giữ luật. */
  if (vuotKhoaCuoiTuan(p, ctx)) canXacNhan('Đang khoá đổi lịch MT cuối tuần (T6 – CN) — vẫn đổi lịch?', undefined, 'Vẫn đổi lịch');
  else throw badRequest(cau);
}

/** P6: tuần các kỹ năng bắt buộc của lượt — CHỈ ĐỌC (`ensureSkillRows` tự tạo dòng, làm sai bản khôi phục); chưa có dòng → tuần chung của lượt. */
export function tuanCacKyNang(a: { id: number; planned_period_id?: number | null }): (string | null)[] {
  const rows = loadSkillRows([a.id]).get(a.id);
  if (rows?.length) return rows.filter((r) => r.required).map((r) => r.week_start);
  return [a.planned_period_id ? (db().prepare('SELECT week_start FROM report_periods WHERE id = ?').get(a.planned_period_id) as any)?.week_start ?? null : null];
}

function requireMoveSkillSchedule(
  p: Principal, ctx: { classId: number; studentId: number; skill?: string }, message: string,
) {
  if (canMoveSkillSchedule(p, ctx)) return;
  throw forbidden(message, { hint: explain(p, PERMISSIONS.SCHEDULE_MOVE, ctx) });
}

/**
 * LỊCH THI THEO TỪNG KỸ NĂNG — nơi sở hữu DUY NHẤT của mục 10.
 *
 * Trước vòng 7 một đợt MT chỉ có MỘT tuần và MỘT hạn chấm dùng chung cho cả bốn kỹ năng.
 * Ngoài đời thì không phải vậy: FT hay thi R/L/W một buổi rồi Speaking tuần sau, lớp thường
 * có thể trải bốn môn ra hai ba tuần. Hệ quả của mô hình cũ rất cụ thể và rất sai: dời
 * Speaking sang tuần sau là gia hạn luôn cho ba môn đã thi xong từ tuần trước.
 *
 * Từ đây mỗi kỹ năng mang lịch, phạm vi, trạng thái thi và hạn chấm của riêng nó. Nhưng
 * ĐIỂM VẪN THUỘC MỘT ĐỢT DUY NHẤT: tách tuần không tạo ra MT mới, không đổi số lượt, không
 * ghép điểm từ đợt khác. Đợt vẫn có một định danh, một bảng điểm, một kết luận.
 *
 * Mọi màn hình phải đi qua file này. Tự đọc bảng rồi tính lấy hạn là cách chắc chắn nhất
 * để hai màn nói hai con số khác nhau.
 */

export type SkillRow = {
  id: number;
  attempt_id: number;
  /** FT: một trong 4 kỹ năng đánh giá. Lớp thường: môn của chương trình (Pre FOU `tong_hop`). */
  skill: string;
  required: number;
  scope_reason: string | null;
  planned_period_id: number | null;
  plan_source: string;
  sit_status: SitStatus;
  sit_note: string | null;
  deadline_override: string | null;
  absence_move_count: number;
  /** T3 (PR-MTa): 1 = phần thi huỷ vì vắng lần 2 (`sit_status = 'cancelled'`). */
  huy_vang: number;
  /** P8 (N13): task Writing không học ('writing1' | 'writing2') — Writing = task còn lại; NULL = đủ hai task. */
  bo_task?: string | null;
  /** D7: môn đăng ký của lộ trình của lượt (NULL = đủ môn / MT0) — dấu môn đã bỏ (`boTaskCuaDong`). */
  mon_luot?: string | null;
  /** Ghép sẵn từ bảng tuần để không phải hỏi lại theo từng dòng. */
  week_start: string | null;
  week_end: string | null;
  period_code: string | null;
};

/*
 * TD2-a: đúng các cột của `SkillRow` thay vì `ask.*` — danh sách đọc hàng nghìn dòng mỗi request; người/lúc (`*_by`, `*_at`,
 * `created_at`, `updated_at`) không màn nào đọc từ đây (nhật ký có bảng riêng).
 */
/* S2: `mon_luot` KHÔNG còn là câu con theo từng dòng (Turso tính dòng quét của câu con mỗi dòng) — danh sách đọc môn MỘT lần mỗi lượt trong
   cùng câu (`MON_THEO_LO`), một lượt đọc qua câu con KHÔNG tương quan (`MON_MOT_LUOT_SQL`, SQLite tính một lần). */
/* N385: bỏ `deadline_override_reason`, `absent_from_no_show` — không nơi nào đọc từ dòng này. */
const COT_KN = ['id', 'attempt_id', 'skill', 'required', 'scope_reason', 'planned_period_id', 'plan_source', 'sit_status', 'sit_note', 'deadline_override',
  'absence_move_count', 'huy_vang', 'bo_task'] as const;
const COT_KN_SQL = COT_KN.map((c) => `ask.${c}`).join(', ');
const SELECT_SKILLS = (mon: string) => `
  SELECT ${COT_KN_SQL}, pr.week_start, pr.week_end, pr.code AS period_code, ${mon} AS mon_luot
    FROM attempt_skills ask
    LEFT JOIN report_periods pr ON pr.id = ask.planned_period_id`;

// ---------------------------------------------------------------- đọc

/**
 * Lớp của đợt này chấm theo band (Fast Track) hay theo tỷ lệ điểm đạt (Normal).
 *
 * Quyết định hạn chấm — thứ Tư tuần sau với FT, Chủ nhật cùng tuần với Normal — nên mọi
 * màn đều phải hỏi, kể cả những màn liệt kê hàng trăm dòng. Vì vậy câu trả lời được NHỚ
 * LẠI theo lớp trong một bộ nhớ đệm nhỏ: hỏi lại cho từng dòng chính là cái bẫy N+1 mà
 * cả lớp danh sách được dựng để tránh.
 *
 * Bộ nhớ đệm bị xoá mỗi khi chương trình học được sửa, nên nó không bao giờ giữ một câu
 * trả lời đã cũ. Hàng thô nào đã JOIN sẵn cột `scoring_mode` thì dùng luôn, không hỏi lại.
 * TL-NEN: GET có phiên, chưa ghi → `nhoThamChieu` (khoá phiên bản DB — tiến trình khác sửa chương trình cũng đọc lại). Map riêng còn cho lời gọi
 * ngoài GET có phiên (request ghi, GET sau ghi, phép kiểm gọi thẳng, lệnh định kỳ) để không thành N+1 — nhớ `so` của mốc phiên, khác `so` thì
 * bỏ hết (tiến trình khác sửa chương trình / lớp → request kế đọc lại).
 */
const modeByClass = new Map<number, ScoringMode>();
let soModeByClass: number | null = null;

/** TD4: cách chấm của MỌI lớp một câu (bảng lớp vài trăm dòng) — trước một câu mỗi lớp, N+1 ở Công việc khi hàm mới khởi động. */
const docCheDoLop = (): Map<number, ScoringMode> => new Map(
  (db().prepare(`SELECT c.id, p.scoring_mode AS mode FROM classes c LEFT JOIN programmes p ON p.code = c.programme_code`).all() as any[])
    .map((r) => [r.id as number, r.mode === 'ratio' ? 'ratio' : 'band']));

/** Quản trị hệ thống sửa chương trình học thì bỏ hết câu trả lời đã nhớ. */
export function clearScoringModeCache() {
  modeByClass.clear();
  xoaNhoThamChieu();
}

/** PR-21b: các cột lộ trình mà lần lưu điểm hỏi (lộ trình / KCK / trạng thái / chương trình) — MỘT câu, nhớ tới câu ghi chạm `learning_cycles` (trước ba câu riêng mỗi lần lưu). */
export const chuKyHoc = (cycleId: number): { route: string | null; khong_cam_ket: number | null; status: string | null; programme_code: string | null } | undefined =>
  nhoTheoBang(['learning_cycles'], `chu-ky:${cycleId}`, () => db().prepare('SELECT route, khong_cam_ket, status, programme_code FROM learning_cycles WHERE id = ?').get(cycleId) as any);

const ctLoTrinh = (cycleId: number | null | undefined): string | null => cycleId == null ? null : chuKyHoc(cycleId)?.programme_code ?? null;

export function scoringModeOf(
  attempt: { class_id?: number | null; kind?: string | null; scoring_mode?: string | null; cycle_id?: number | null },
): ScoringMode {
  if (attempt.kind === 'mt0') return 'band';   // PR-MT0: MT0 chấm band dù nằm ở lớp thường
  if (attempt.scoring_mode) return attempt.scoring_mode === 'ratio' ? 'ratio' : 'band';
  /* LECH-KHONG-LOP (`maCtCuaLuot`): lượt không lớp theo chương trình của LỘ TRÌNH — một câu một dòng, chỉ lượt không lớp (hiếm). */
  if (!attempt.class_id) return programmeByCode(ctLoTrinh(attempt.cycle_id))?.scoringMode === 'ratio' ? 'ratio' : 'band';
  const so = (layMoc() as MocHeThong | undefined)?.thamChieu ?? null;
  if (so != null && chuaGhiBang(NGUON_THAM_CHIEU)) return nhoThamChieu('che-do-lop', docCheDoLop).get(attempt.class_id) ?? 'band';   // TOC-PUT: + request ghi chưa ghi bảng tham chiếu
  if (so != null && so !== soModeByClass) { modeByClass.clear(); soModeByClass = so; }
  const cached = modeByClass.get(attempt.class_id);
  if (cached) return cached;
  for (const [id, mode] of docCheDoLop()) modeByClass.set(id, mode);
  const mode = modeByClass.get(attempt.class_id) ?? 'band';
  modeByClass.set(attempt.class_id, mode);
  return mode;
}

/**
 * Bốn dòng kỹ năng của một đợt, TẠO NẾU CHƯA CÓ.
 *
 * Đợt cũ (và đợt vừa được tạo bằng một đường gọi chưa cập nhật) chưa có dòng nào. Thay vì
 * bắt mọi nơi gọi nhớ khởi tạo, hàm đọc tự dựng phần còn thiếu từ tuần chung của đợt và
 * đánh dấu `plan_source = 'auto'` — nói rõ đây là tuần thừa hưởng, chưa ai chốt riêng.
 *
 * KHÔNG bịa trạng thái thi và KHÔNG bịa nguyên nhân vắng: mọi dòng mới đều là 'scheduled'.
 */
/** K5-38, PF6: bộ môn xếp lịch của MỘT lượt — FT 4 kỹ năng đánh giá; lớp thường theo `programme_skills` (Pre FOU một ô). */
export function boMonCuaLuot(conn: any, attemptId: number, dongLich?: readonly { skill: string }[]): readonly string[] {
  const r = nhoTheoBang(['assessment_attempts', 'classes'], `bo-mon-luot:${attemptId}`, () =>   // TD-GHI: request ghi hỏi lại ×3 giữa các câu ghi điểm
    conn.prepare(`SELECT ${COT_CT_LOP}, a.kind, a.bo_mon FROM assessment_attempts a JOIN classes c ON c.id = a.class_id WHERE a.id = ?`).get(attemptId) as any);
  if (r?.kind === 'mt0') return ASSESSED_SKILLS;   // PR-MT0: MT0 luôn bốn kỹ năng IELTS
  const prog = ctTheoLop(programmeByCode(r?.programme_code), r);
  const bo = boMonLich(r?.programme_code ?? null, prog?.skills);
  const chup = docBoMonLuot(r?.bo_mon);   // MON-CT-1311: lượt đã ghi giữ bộ cũ khi Quản trị đổi môn
  if (chup) return chup;
  if (!prog?.lapMoiTuan) return bo;
  /* P13: MỘT luật — dòng lịch ∪ dòng điểm của lượt (`daGhiLuot`): còn dòng lịch / điểm môn gộp → bộ gộp (không chèn thêm 4 môn cạnh nó). */
  const lich = dongLich ?? lichGopCua([attemptId]).get(attemptId);
  return boMonTheoLuot(bo, daGhiLuot(lich, conn.prepare('SELECT skill FROM assessment_scores WHERE attempt_id = ?').all(attemptId) as any[]));
}

/** P13: dòng lịch MÔN GỘP cũ (L+S, R+W) của các lượt — nơi chưa nạp dòng lịch; chỉ trả dòng môn gộp (rất ít, không nâng số dòng đọc). */
export function lichGopCua(ids: readonly number[]): Map<number, { skill: string; sit_status: string | null; huy_vang: number; required?: number }[]> {
  const out = new Map<number, { skill: string; sit_status: string | null; huy_vang: number; required?: number }[]>();
  const gop = Object.keys(MON_GOP);
  theoLo([...new Set(ids)], (lo, ph) => {
    /* LG-9b: cùng câu lấy thêm dòng môn ĐÃ HUỶ (`evaluateRegular` tính trên môn còn lại) — chỉ mục theo lượt nên không thêm dòng đọc. */
    /* N155: + dòng môn KHÔNG HỌC (`required = 0`, môn đăng ký lớp thường) — cũng tính trên môn còn lại. */
    for (const r of db().prepare(`SELECT attempt_id, skill, sit_status, huy_vang, required FROM attempt_skills WHERE attempt_id IN (${ph}) AND (skill IN (${gop.map(() => '?').join(',')}) OR sit_status = 'cancelled' OR required = 0)`)
      .all(...lo, ...gop) as any[]) {
      if (!out.has(r.attempt_id)) out.set(r.attempt_id, []);
      out.get(r.attempt_id)!.push({ skill: r.skill, sit_status: r.sit_status, huy_vang: r.huy_vang, required: r.required });
    }
  }, THAM_SO_TOI_DA - gop.length);
  return out;
}

export function ensureSkillRows(attemptId: number): SkillRow[] {
  const conn = db();
  const existing = conn.prepare(`${SELECT_SKILLS(MON_MOT_LUOT_SQL)} WHERE ask.attempt_id = ?`).all(attemptId, attemptId) as SkillRow[];
  const bo = boMonCuaLuot(conn, attemptId, existing);
  if (bo.every((k) => existing.some((r) => r.skill === k))) return sortRows(existing, bo);

  const a = conn.prepare('SELECT * FROM assessment_attempts WHERE id = ?').get(attemptId) as any;
  if (!a) throw notFound('Không tìm thấy lượt kiểm tra');
  /* Kỹ năng bị đánh dấu "không mock" ở mô hình cũ chuyển thẳng thành "ngoài phạm vi". */
  const legacySkips = new Set(
    (conn.prepare('SELECT skill FROM attempt_skill_skips WHERE attempt_id = ?').all(attemptId) as any[])
      .map((r) => r.skill as string),
  );
  const have = new Set(existing.map((r) => r.skill));
  for (const skill of bo) {
    if (have.has(skill)) continue;
    conn
      .prepare(
        `INSERT INTO attempt_skills (attempt_id, skill, required, planned_period_id, plan_source,
                                     sit_status, created_at)
         VALUES (?,?,?,?, 'auto', 'scheduled', ?)`,
      )
      .run(attemptId, skill, legacySkips.has(skill) ? 0 : 1, a.planned_period_id ?? null, nowIso());
  }
  apMonChoLuotMoi([attemptId]);   // P8: lượt mới theo môn đăng ký
  capNhatConOCho([attemptId]);   // TD7b: dòng lịch mới (kể cả phạm vi "không mock" cũ) có thể đổi ô chờ
  return sortRows(conn.prepare(`${SELECT_SKILLS(MON_MOT_LUOT_SQL)} WHERE ask.attempt_id = ?`).all(attemptId, attemptId) as SkillRow[], bo);
}

function sortRows(rows: SkillRow[], bo: readonly string[] = ASSESSED_SKILLS): SkillRow[] {
  return [...rows].sort((a, b) => (bo.indexOf(a.skill) + 1 || 99) - (bo.indexOf(b.skill) + 1 || 99));
}

/**
 * GIAM-DOC-0611g: tuần (`report_periods`) theo id — MỘT câu cho các id chưa nhớ trong request (`nhoTheoId`, nhớ theo từng id; ngoài request đọc thẳng).
 * Trang gọi `loadSkillRows` nhiều lần chỉ đọc tuần một lần (vài chục dòng, bảng ~67 tuần).
 * TQ-QT-NHE: tiến độ lớp (`classProgressMany`) dùng chung bộ nhớ này — tuần đã đọc cho lịch kỹ năng không đọc lại.
 */
export function tuanTheoId(ids: readonly number[]): Map<number, { week_start: string; week_end: string; code: string }> {
  /*
   * TOC-DO-2511: GET chưa ghi gì → nhớ theo tiến trình (`tuanTheoKetNoi`): dòng tuần đã chèn không đổi, nên chỉ hỏi id chưa từng thấy (thường 0 câu —
   * trước ~1 câu mỗi request, 944 / 1 766 lượt đo). Ngoài request có phiên (phép kiểm `trongBoNho`, lệnh ops), request ghi / GET đã ghi giữ đường cũ: tuần vừa chèn trong giao dịch có thể bị huỷ.
   */
  if (!ids.length) return new Map();
  if (layMoc() != null && chuaGhiBang(['report_periods']) && !thamChieuDayDuKhiKiem.bat) {   // như `nhoThamChieu`: chỉ request có phiên · TOC-PUT: + request ghi chưa ghi bảng tuần
    const conn = db();
    let nhoTt = tuanTheoKetNoi.get(conn);
    if (!nhoTt) tuanTheoKetNoi.set(conn, nhoTt = new Map());
    const thieu = [...new Set(ids)].filter((id) => !nhoTt!.has(id));
    if (thieu.length) {
      for (const t of conn.prepare(`SELECT id, week_start, week_end, code FROM report_periods WHERE id IN (${DS_JSON})`).all(JSON.stringify(thieu)) as any[]) {
        nhoTt.set(t.id, { week_start: t.week_start, week_end: t.week_end, code: t.code });
      }
    }
    const out = new Map<number, { week_start: string; week_end: string; code: string }>();
    for (const id of ids) { const t = nhoTt.get(id); if (t && !out.has(id)) out.set(id, { ...t }); }
    return out;
  }
  const m = nhoTheoId('tuan:', [...new Set(ids)], (thieu) => new Map((db().prepare(`SELECT id, week_start, week_end, code FROM report_periods WHERE id IN (${DS_JSON})`)
    .all(JSON.stringify(thieu)) as any[]).map((t) => [t.id as number, [{ week_start: t.week_start as string, week_end: t.week_end as string, code: t.code as string }]])));
  return new Map([...m].map(([id, [t]]) => [id, t]));
}

/**
 * Nạp lịch kỹ năng của NHIỀU đợt bằng một truy vấn — dùng cho mọi danh sách.
 *
 * Đợt nào chưa có dòng nào thì KHÔNG tự tạo ở đây: danh sách là màn chỉ đọc, và ghi vào
 * database khi người dùng chỉ mở một trang báo cáo là đúng cái side effect mục 18.1 cấm.
 * Nơi gọi tự suy tạm từ tuần chung của đợt, và dòng thật sẽ được tạo ở lần sửa đầu tiên.
 */
export function loadSkillRows(attemptIds: number[]): Map<number, SkillRow[]> {
  if (!attemptIds.length) return new Map();
  /* TD2-a: nhớ theo từng lượt trong request GET — `loadBundle` và nơi gọi thường đọc lại cùng tập lượt. */
  return nhoTheoId('lich-kn:', attemptIds, (ids) => {
    const out = new Map<number, SkillRow[]>();
    theoLoJson(ids, (json) => {
      const mon = new Map<number, string>();
      const rows: SkillRow[] = [];
      /* Danh sách id buộc MỘT lần (CTE `ids`) cho cả hai nhánh. TURSO-LOG-1311 (log 10–11/11: câu #1 theo dòng): `json_each` thay `VALUES (?),(?)…` —
         MỘT văn bản câu cho mọi cỡ lô (trước mỗi số id một câu prepare mới), một tham số, lô `LO_JSON`; cùng kế hoạch (SEARCH ask theo attempt_id), cùng dòng. */
      /* Đợt 48 lượt 2: hai nhánh là hai cột của MỘT dòng, không UNION — UNION bắt SQLite chép lại từng dòng lịch đủ 14 cột (gần nửa số bước của câu nặng nhất). */
      const sqlLo = `WITH ids(id) AS (${DS_JSON})
          SELECT (SELECT json_group_array(json_array(${COT_KN_SQL})) FROM attempt_skills ask WHERE ask.attempt_id IN ids) AS o, (${MON_THEO_LO}) AS mon`;
      const goi = db().prepare(sqlLo).get(json) as { o: string; mon: string };
      for (const d of JSON.parse(goi.o) as unknown[][]) rows.push(Object.fromEntries(COT_KN.map((c, i) => [c, d[i]])) as unknown as SkillRow);
      for (const [id, m] of JSON.parse(goi.mon) as [number, string][]) mon.set(id, m);
      demDong(rows.length + mon.size - 1, sqlLo);   // như `docGoi`: bộ đếm vẫn thấy đủ dòng
      /* GIAM-DOC-0611g (Turso câu #1, ~5,9 K dòng / lần): tuần của dòng lịch lấy từ `tuanTheoId` (nhớ theo kết nối) thay JOIN `report_periods` cho TỪNG dòng lịch
         (4–5 dòng / lượt). Cùng ba cột, cùng giá trị (tuần không có / id NULL → NULL như LEFT JOIN). */
      const tuan = tuanTheoId(rows.map((r) => r.planned_period_id).filter((x): x is number => x != null));
      for (const r of rows) {
        const t = r.planned_period_id != null ? tuan.get(r.planned_period_id) : undefined;
        r.week_start = t?.week_start ?? null; r.week_end = t?.week_end ?? null; r.period_code = t?.code ?? null;
      }
      for (const r of rows) {
        r.mon_luot = mon.get(r.attempt_id) ?? null;
        if (!out.has(r.attempt_id)) out.set(r.attempt_id, []);
        out.get(r.attempt_id)!.push(r);
      }
    });
    for (const [k, v] of out) out.set(k, sortRows(v));
    return out;
  }, NGUON_LICH_KN);   // TOC-PUT: request ghi (lưu điểm) nhớ tới câu ghi chạm bảng nguồn — trước đọc lại ×3 mỗi lần lưu
}
/** TOC-PUT: bảng nguồn của `loadSkillRows` / `skipsOf` — + `classes` (trigger `trg_lop_doi_cn` ghi `attempt_skills`), `attempt_skill_skips` (bảng cũ). */
export const NGUON_LICH_KN = ['attempt_skills', 'assessment_attempts', 'learning_cycles', 'report_periods', 'classes', 'attempt_skill_skips'] as const;

/**
 * Lịch của từng kỹ năng ở dạng đã sẵn sàng cho mọi nơi dùng, kể cả khi đợt chưa có dòng nào.
 *
 * `fallbackPeriod` là tuần chung của đợt: đợt cũ chưa di trú vẫn phải đọc ra được lịch,
 * và tuần chung chính là căn cứ duy nhất đang có. Không có tuần chung thì để trống.
 */
export function skillScheduleOf(
  attempt: { id: number; planned_period_id?: number | null; period_start?: string | null; period_end?: string | null; period_code?: string | null },
  rows: SkillRow[] | undefined,
  skills: readonly string[] = ASSESSED_SKILLS,
): Record<string, SkillRow> {
  const bySkill = new Map<string, SkillRow>((rows ?? []).map((r) => [r.skill, r]));
  const out = {} as Record<string, SkillRow>;
  for (const skill of skills) {
    out[skill] = bySkill.get(skill) ?? {
      id: 0, attempt_id: attempt.id, skill, required: 1, scope_reason: null,
      planned_period_id: attempt.planned_period_id ?? null, plan_source: 'auto',
      sit_status: 'scheduled', sit_note: null,
      deadline_override: null, absence_move_count: 0, huy_vang: 0, bo_task: null,
      week_start: attempt.period_start ?? null, week_end: attempt.period_end ?? null,
      period_code: attempt.period_code ?? null,
    };
  }
  return out;
}

/** Kỹ năng ĐÁNH GIÁ nằm ngoài phạm vi yêu cầu của đợt này. */
export function skippedSkillsOf(rows: SkillRow[] | undefined, attempt?: { id: number }): AssessedSkill[] {
  if (!rows?.length) {
    return attempt
      ? (db().prepare('SELECT skill FROM attempt_skill_skips WHERE attempt_id = ?').all(attempt.id) as any[])
          .map((r) => r.skill as AssessedSkill)
          .filter((s) => (ASSESSED_SKILLS as readonly string[]).includes(s))
      : [];
  }
  return [...rows.filter((r) => !r.required).map((r) => r.skill), ...boTaskCuaDong(rows)] as AssessedSkill[];   // FT: lớp thường không dùng phạm vi
}

/**
 * P8 (N13): task Writing không học của lượt đi CÙNG danh sách kỹ năng bỏ ('writing1' | 'writing2' bên cạnh kỹ năng đánh giá) — mọi nơi đã truyền
 * `skips` vào `evaluateAttempt` / `failingEntrySkills` / `skillCells` đọc được mà không thêm tham số. Lọc theo `ASSESSED_SKILLS` vẫn ra đúng kỹ năng bỏ.
 */
export const boTaskCuaDong = (rows: readonly { skill: string; required: number | boolean; bo_task?: string | null; scope_reason?: string | null; mon_luot?: string | null }[]): string[] => [
  ...rows.filter((r) => r.skill === 'writing' && r.required && r.bo_task).map((r) => r.bo_task!),
  ...(rows.some((r) => !r.required && r.scope_reason === LY_DO_KHONG_HOC) ? [DAU_KHONG_HOC] : []),
  ...dauBoMon(rows[0]?.mon_luot),   // D7 (chủ SP 27/10): bài môn đã bỏ không vào mức SOS / tín hiệu / Case (`boMonDaBo`)
];

/** Môn đăng ký của lộ trình của lượt `<bang>.attempt_id` (`bang` = bảng / alias `attempt_skills`). */
export function monLuotSql(bang: string) {   // ledger: MT0 không áp môn
  return `(SELECT cy.mon_dang_ky FROM assessment_attempts a JOIN learning_cycles cy ON cy.id = a.cycle_id WHERE a.id = ${bang}.attempt_id AND a.kind != 'mt0' AND cy.route IS NOT NULL)`;   // N155: lớp thường đọc riêng (`MON_THUONG_SQL`)
}
const MON_LUOT_SQL = monLuotSql('k');
/** S2: cùng luật cho MỘT lượt (tham số `?` = id lượt) — câu con không tương quan, SQLite tính một lần cho cả câu, không thêm lượt mạng. */
export const MON_MOT_LUOT_SQL = `(SELECT cy.mon_dang_ky FROM assessment_attempts a JOIN learning_cycles cy ON cy.id = a.cycle_id WHERE a.id = ? AND a.kind != 'mt0' AND cy.route IS NOT NULL)`;
/**
 * S2 (giảm dòng đọc Turso): nhánh nối vào câu của `loadSkillRows` — môn đăng ký MỘT lần mỗi lượt (MT0 / không lộ trình / đủ môn → không
 * có cặp = null, cùng luật `monLuotSql`) thay vì câu con theo từng dòng lịch (4–5 dòng / lượt).
 * Cùng một câu (không thêm lượt mạng); một ô JSON các cặp [lượt, môn].
 */
const MON_THEO_LO = `SELECT json_group_array(json_array(a.id, cy.mon_dang_ky))
    FROM assessment_attempts a JOIN learning_cycles cy ON cy.id = a.cycle_id
   WHERE a.id IN ids AND a.kind != 'mt0' AND cy.route IS NOT NULL AND cy.mon_dang_ky IS NOT NULL`;
const KHONG_HOC_SQL = `(CASE k.skill WHEN 'writing' THEN NOT EXISTS (SELECT 1 FROM json_each(${MON_LUOT_SQL}) j WHERE j.value IN ('writing1', 'writing2'))
  ELSE NOT EXISTS (SELECT 1 FROM json_each(${MON_LUOT_SQL}) j WHERE j.value = k.skill) END)`;
const BO_TASK_SQL = `(CASE WHEN k.skill = 'writing' AND (SELECT COUNT(*) FROM json_each(${MON_LUOT_SQL}) j WHERE j.value IN ('writing1', 'writing2')) = 1
  THEN CASE WHEN EXISTS (SELECT 1 FROM json_each(${MON_LUOT_SQL}) j WHERE j.value = 'writing1') THEN 'writing2' ELSE 'writing1' END END)`;

/**
 * P8 (N13): dòng lịch VỪA TẠO của các lượt theo môn đăng ký của lộ trình — môn không học `required = 0` lý do "Không học", chỉ học một task Writing
 * → `bo_task`. Một câu cho cả lô; lộ trình đủ môn (NULL) không chạm. Gọi ngay sau khi chèn dòng, trước `capNhatConOCho`.
 */
export function apMonChoLuotMoi(attemptIds: readonly number[]): void {
  /* N155: CÙNG câu áp cả lớp thường (`MON_THUONG_SQL`, lộ trình không route) — môn không đăng ký (khoá môn chương trình, không tách W1 / W2) → "Không học".
     Hai nhánh loại trừ nhau (route có / không) nên một câu cho cả lô, không thêm vòng mạng. Dòng đã có điểm không tắt. */
  const ft = `${MON_LUOT_SQL} IS NOT NULL`;
  theoLo([...new Set(attemptIds)], (lo, ph) => db().prepare(
    `UPDATE attempt_skills AS k SET required = CASE WHEN ${ft} THEN CASE WHEN ${KHONG_HOC_SQL} THEN 0 ELSE 1 END ELSE 0 END,
            scope_reason = CASE WHEN ${ft} THEN CASE WHEN ${KHONG_HOC_SQL} THEN '${LY_DO_KHONG_HOC}' ELSE scope_reason END ELSE '${LY_DO_KHONG_HOC}' END,
            bo_task = CASE WHEN ${ft} THEN ${BO_TASK_SQL} ELSE bo_task END
      WHERE k.attempt_id IN (${ph}) AND k.required = 1 AND (
        (${ft} AND NOT EXISTS (SELECT 1 FROM assessment_scores sc WHERE sc.attempt_id = k.attempt_id AND (sc.band IS NOT NULL OR sc.raw_score IS NOT NULL)
                         AND sc.skill IN (k.skill, CASE k.skill WHEN 'writing' THEN 'writing1' END, CASE k.skill WHEN 'writing' THEN 'writing2' END)))
        OR (${MON_THUONG_SQL} IS NOT NULL AND NOT EXISTS (SELECT 1 FROM json_each(${MON_THUONG_SQL}) j WHERE j.value = k.skill)
            AND NOT EXISTS (SELECT 1 FROM assessment_scores sc WHERE sc.attempt_id = k.attempt_id AND sc.skill = k.skill AND (sc.band IS NOT NULL OR sc.raw_score IS NOT NULL))))`).run(...lo));
}
/** N155: môn đăng ký của lộ trình LỚP THƯỜNG của lượt `k.attempt_id` (FT / MT0 → NULL). */
const MON_THUONG_SQL = `(SELECT cy.mon_dang_ky FROM assessment_attempts a JOIN learning_cycles cy ON cy.id = a.cycle_id WHERE a.id = k.attempt_id AND a.kind != 'mt0' AND cy.route IS NULL)`;

// ---------------------------------------------------------------- tiến độ và hạn

export type SkillScheduleView = {
  skill: string;
  required: boolean;
  scopeReason: string | null;
  periodId: number | null;
  periodCode: string | null;
  weekStart: string | null;
  weekEnd: string | null;
  weekRange: string | null;
  planSource: string;
  sitStatus: SitStatus;
  sitNote: string | null;
  deadline: string | null;
  deadlineSource: 'skill_override' | 'attempt_override' | 'default' | 'none';
  overdue: boolean;
  scored: boolean;
  progress: SkillProgress;
  absenceMoveCount: number;
  /** Đề nghị dời do vắng đang chờ Quản lý trả lời (mục 10.6), nếu có. */
  pendingMove: { id: number; decideBy: string; toWeek: string | null; moveNo: number } | null;
  /** T3 (PR-MTa): huỷ vì vắng 2 lần — Quản lý "Không mock lại". */
  huyVang: boolean;
  /** NHAP-DIEM-b: "Đã huỷ" do Huỷ điểm tay (`huy_vang = 2`) — chữ không ghi "vắng". */
  huyTay: boolean;
  /** N81: "Đã huỷ" vì chưa chấm quá hạn > 30 ngày (`huy_vang = 3`). */
  huyQuaHan: boolean;
};

/**
 * TRẠNG THÁI CỦA MỘT KỸ NĂNG, gộp lịch riêng của nó với việc đã có điểm hay chưa.
 *
 * Thứ tự xét quan trọng, vì mỗi nhánh dẫn tới một việc khác nhau của người dùng:
 *
 *   ngoài phạm vi → không ai nợ gì
 *   huỷ phần thi  → chờ Quản lý khôi phục và đặt tuần mới
 *   đã có điểm    → xong
 *   vắng          → đã xác minh, chờ xử lý dời
 *   chưa xếp tuần → chờ xếp lịch, KHÔNG phải quá hạn
 *   chưa đến tuần → chưa nợ gì (đây là chỗ mô hình cũ đếm sai)
 *   đã đến tuần   → đang nợ: chưa xác nhận đã thi, hoặc đã thi mà chưa chấm
 */
export function viewSkill(input: {
  row: SkillRow;
  mode: ScoringMode;
  attemptOverride: string | null;
  attemptCancelled: boolean;
  scored: boolean;
  today?: string;
  /**
   * Đang có một đề nghị dời do vắng chờ Quản lý (mục 10.6). Truyền vào từ nơi gọi chứ không
   * tự đọc bảng, để hai module không gọi vòng nhau — và để một màn hình đọc nhiều đợt chỉ
   * phải hỏi một câu chung thay vì hỏi từng dòng.
   */
  pendingMove?: { id: number; decideBy: string; toWeek: string | null; moveNo: number } | null;
  /** PR-MT (T34, M3): lượt MT lịch sử — không nợ, không hạn, không quá hạn. Chốt MỘT chỗ; mọi nơi đếm nợ đọc `progress` này. */
  lichSu?: boolean;
  /** PR-MT0: hạn chấm MT0 = thứ Tư tuần sau (PR-CT2). */
  mt0?: boolean;
  /** N335: Final của lớp có HV lên FT (`finalLenFt`) — hạn chấm thứ Hai. */
  lenFt?: boolean;
}): SkillScheduleView {
  const { row, mode, scored } = input;
  const today = input.today ?? demoToday();
  const required = !!row.required;
  const weekStart = row.week_start ?? null;
  const lichSu = !!input.lichSu;

  const dl = required && !lichSu && !input.attemptCancelled && (row.sit_status !== 'cancelled' || row.huy_vang === 3)   // N81: huỷ quá hạn chấm giữ hạn (sổ nghĩa vụ vẫn Chưa làm)
    ? effectiveSkillDeadline({
        mode, weekStart,
        skillOverride: row.deadline_override,
        attemptOverride: input.attemptOverride,
        mt0: input.mt0, lenFt: input.lenFt,
      })
    : { date: null, source: 'none' as const };

  let progress: SkillProgress;
  if (!required) progress = 'skipped';
  else if (input.attemptCancelled || row.sit_status === 'cancelled') progress = 'cancelled';
  else if (scored) progress = 'scored';
  else if (lichSu) progress = 'lich_su';
  /*
   * CHỜ DUYỆT DỜI đứng TRƯỚC "vắng": lịch cũ vẫn nguyên đó, nhưng điều đang thật sự xảy ra
   * là một đề nghị nằm chờ. Hiện "vắng" lúc này là giấu mất việc phải làm của Quản lý.
   */
  else if (input.pendingMove) progress = 'reschedule_pending';
  else if (row.sit_status === 'absent') progress = 'absent';
  else if (!weekStart) progress = 'not_scheduled';
  else if (weekStart > today) progress = 'upcoming';
  else progress = row.sit_status === 'sat' ? 'sat' : 'due';

  return {
    skill: row.skill,
    required,
    scopeReason: row.scope_reason,
    periodId: row.planned_period_id,
    periodCode: row.period_code,
    weekStart,
    weekEnd: row.week_end,
    weekRange: weekStart ? weekInfo(weekStart).range : null,
    planSource: row.plan_source,
    sitStatus: row.sit_status,
    sitNote: row.sit_note,
    deadline: dl.date,
    deadlineSource: dl.source,
    /*
     * QUÁ HẠN CHỈ KHI ĐÃ ĐẾN LÚC PHẢI CÓ ĐIỂM (mục 10.5).
     *
     * Ba điều kiện, thiếu một là không: kỹ năng đã có tuần thi, tuần đó đã bắt đầu, và hạn
     * của CHÍNH nó đã qua. Môn thi tuần sau không bao giờ là nợ quá hạn — đây là lỗi cũ mà
     * mô hình một-tuần-chung không thể tránh được.
     *
     * Đã xác nhận vắng cũng không phải nợ điểm: không có bài thì không có gì để chấm.
     */
    overdue:
      required && !scored && quaHanNhapDiem(dl.date, weekStart, today)   // PR-UXF-a Q10: tuần thi chưa hết thì chưa quá hạn
      && progress !== 'absent' && progress !== 'cancelled' && !lichSu,
    scored,
    progress,
    absenceMoveCount: row.absence_move_count,
    /** Đề nghị dời do vắng đang chờ Quản lý trả lời, nếu có. */
    pendingMove: input.pendingMove ?? null,
    huyVang: row.huy_vang === 1,
    huyTay: row.huy_vang === 2,
    huyQuaHan: row.huy_vang === 3,
  };
}

// ---------------------------------------------------------------- tuần kế hoạch hoàn tất

export type CompletionWeek = {
  periodId: number | null;
  /**
   * Tuần kế hoạch hoàn tất có ĐẦY ĐỦ CĂN CỨ hay không. `false` khi còn kỹ năng bắt buộc
   * chưa có tuần hoặc đã bị huỷ phần thi — đợt chưa có kế hoạch hoàn tất hợp lệ (mục 10.7).
   */
  valid: boolean;
  /** Kỹ năng làm cho kế hoạch chưa hợp lệ, để màn hình chỉ đúng chỗ cần xử lý. */
  blocking: string[];
};

/**
 * TUẦN KẾ HOẠCH HOÀN TẤT của một đợt = tuần MUỘN NHẤT trong các kỹ năng bắt buộc (mục 10.7).
 *
 * Đây là tuần mà mọi bảng kết quả theo tuần dùng để xếp đợt vào đúng một dòng — thi R/L/W
 * tuần 14–20/9 và Speaking tuần 21–27/9 thì đợt thuộc về tuần 21–27/9, đếm MỘT lần.
 *
 * Nó KHÔNG phải ngày hoàn thành thực tế. Một đợt có thể mang tuần này mà chưa có đủ điểm;
 * giao diện phải nói "tuần kế hoạch hoàn tất", không nói "đã xong tuần đó".
 *
 * Khi còn môn chưa có tuần, kế hoạch CHƯA hợp lệ (`valid = false`, màn hình bày ra hàng cần xử lý). N38 L2: kỹ năng ĐÃ HUỶ (vắng 2 lần,
 * thẻ cũ) là đã xong (thiếu) — không chặn. Vẫn giữ tuần muộn nhất trong các môn đã có lịch để đợt không biến mất khỏi báo cáo.
 */
export function completionWeekOf(rows: SkillRow[]): CompletionWeek {
  const required = rows.filter((r) => r.required);
  /* MT-HUY-XONG (chủ SP 05/11 "hủy là hủy thôi"): không còn kỹ năng bắt buộc (mọi kỹ năng ngoài phạm vi, kể cả dữ liệu cũ "Không mock lại") = đợt kết thúc, không chặn. */
  if (!required.length) return { periodId: null, valid: true, blocking: [] };

  const blocking = required
    .filter((r) => r.sit_status !== 'cancelled' && !r.planned_period_id)
    .map((r) => r.skill);

  const dated = required.filter((r) => r.week_start && r.sit_status !== 'cancelled');
  const latest = dated.length
    ? dated.reduce((a, b) => (a.week_start! >= b.week_start! ? a : b))
    : required.filter((r) => r.week_start).sort((a, b) => (a.week_start! < b.week_start! ? 1 : -1))[0] ?? null;

  return { periodId: latest?.planned_period_id ?? null, valid: blocking.length === 0, blocking };
}

/**
 * N204 ① (chủ SP 13/12, thay luật 11/12) — MỘT chỗ quyết TUẦN GỐC (`assessment_attempts.tuan_goc_id`; mọi chỗ tính vẫn đọc `planned_period_id`).
 * Gốc = tuần lúc tạo lượt (trigger `trg_attempt_tuan_goc`). CHỈ lịch dời vì VẮNG (`vang`: absence.ts, dấu "-" / báo vắng lớp thường) hoặc NGHỈ
 * (`nghi`: Quay lại học / Học lại, `dichLichNghi`) giữ gốc. Mọi đổi tuần khác của lượt (bấm dời, kéo ở Kế hoạch Test, đổi mốc lớp, máy tính lại lịch,
 * nhập điểm sớm / muộn, thi lại…) = kế hoạch mới: gốc theo tuần mới. Đổi gốc khi tuần của lượt ĐỔI (tính lại không đổi tuần thì giữ gốc đang có).
 */
export type NguonDoiTuan = 'vang' | 'nghi';

/**
 * Ghi lại tuần kế hoạch hoàn tất vào chính đợt, và ghi lịch sử khi nó đổi.
 *
 * Cột `assessment_attempts.planned_period_id` vẫn là thứ mọi báo cáo theo tuần đọc. Giữ
 * nguyên tên cột nhưng đổi Ý NGHĨA — từ "tuần thi của cả đợt" thành "tuần kế hoạch hoàn
 * tất" — là cách để một quy tắc chỉ có một nơi sở hữu mà không phải đi vá mười màn hình.
 */
export function recomputeCompletionWeek(attemptId: number, actorUserId: number | null, nguon?: NguonDoiTuan, o: { luiTheo?: boolean; xepTay?: boolean } = {}): CompletionWeek {
  const conn = db();
  const rows = ensureSkillRows(attemptId);
  const cw = completionWeekOf(rows);
  const a = conn.prepare('SELECT id, attempt_no, planned_period_id, tuan_goc_id, kind, cycle_id FROM assessment_attempts WHERE id = ?').get(attemptId) as any;
  if (a?.kind === 'final') mt0TheoFinal(actorUserId, [a.cycle_id]);
  /* N204 ①: tuần của lượt đổi không vì vắng / nghỉ = kế hoạch mới → gốc theo; lượt chưa có gốc (tạo khi chưa xếp tuần) cũng nhận gốc. */
  if (a && cw.periodId != null && a.tuan_goc_id !== cw.periodId && (a.tuan_goc_id == null || (!nguon && a.planned_period_id !== cw.periodId))) {
    conn.prepare('UPDATE assessment_attempts SET tuan_goc_id = ? WHERE id = ?').run(cw.periodId, attemptId);
  }
  if (!a || a.planned_period_id === cw.periodId) { capNhatConOCho([attemptId]); return cw; }

  const codeOf = (id: number | null) =>
    id ? ((conn.prepare('SELECT code, week_start FROM report_periods WHERE id = ?').get(id) as any) ?? null) : null;
  const truoc = codeOf(a.planned_period_id);
  const before = truoc?.code ?? null;
  /* N239: MỌI đường đổi tuần MT đi qua đây — giữ thứ tự MT (máy / migrate / seed: actor null → không chặn). */
  const tuanMoi = cw.periodId != null ? rows.find((r) => r.planned_period_id === cw.periodId)?.week_start ?? null : null;
  /* `xepTay`: người chọn tuần (khôi phục kỹ năng đã huỷ — nguồn 'vang' chỉ cho gốc tuần N204) → chặn như xếp tay, không lùi theo. */
  const luiTheo = (!!nguon && !o.xepTay) || !!o.luiTheo;
  if (a.kind === 'mock' && tuanMoi && (actorUserId != null || luiTheo)) giuThuTuMt(a, tuanMoi, truoc?.week_start ?? null, actorUserId, { luiTheo, nguon: o.xepTay ? undefined : nguon });
  conn.prepare('UPDATE assessment_attempts SET planned_period_id = ?, updated_at = ? WHERE id = ?')
    .run(cw.periodId, nowIso(), attemptId);
  /* Đợt 54 (N517 ①): PA "đến MT" theo tuần mới. Xoá lịch rồi xếp lại đúng tuần gốc không phải là dời. Máy dời (vắng, nghỉ, lưu điểm) chỉ kéo PA đang khớp tuần cũ. */
  if (a.kind === 'mock' && tuanMoi && (truoc || a.tuan_goc_id !== cw.periodId)) mtDoiTuan(attemptId, tuanMoi, (nguon && !o.xepTay) || dangNhapDiem ? truoc?.week_start : null);
  logSchedule(attemptId, {
    action: 'completion_week', field: 'planned_period',
    oldValue: before, newValue: codeOf(cw.periodId)?.code ?? null,
    reason: 'Tính lại theo tuần muộn nhất của các kỹ năng bắt buộc',
    actor: actorUserId,
  });
  /* TD7b: MỌI đổi lịch kỹ năng (đổi tuần, phạm vi, xác nhận vắng / huỷ phần thi, Xoá lịch, khôi phục…) kết thúc ở đây → cờ "còn ô chờ" cập nhật ở cuối. */
  capNhatConOCho([attemptId]);
  return cw;
}

/** Đợt 54: vừa đảo bản ghi `g` mà bản chụp không có PA → MT về tuần cũ thì PA đang theo tuần vừa đảo cũng về theo. */
export function mocPaTheoDao(g: { du_lieu: string }): void {
  const doi = (JSON.parse(g.du_lieu) as { k: string; bang: string; truoc: any[]; sau: any[] }[]).filter((m) => m.k === 'sua' && m.bang === 'assessment_attempts')
    .flatMap((m) => m.truoc.map((t, i) => [t, m.sau[i]])).filter(([t, s]) => t.kind === 'mock' && t.planned_period_id && s.planned_period_id && t.planned_period_id !== s.planned_period_id);
  const tuan = tuanTheoId(doi.flatMap(([t, s]) => [t.planned_period_id, s.planned_period_id]));
  for (const [t, s] of doi) mtDoiTuan(t.id, tuan.get(t.planned_period_id)!.week_start, tuan.get(s.planned_period_id)!.week_start);
  if (doi.length) henDienMoc({ luot: doi.map(([t]) => t.id) });
}

let dangNhapDiem = 0;
/** N239 (PTA 18/12): nhập điểm KHÔNG BAO GIỜ bị chặn vì thứ tự MT (như ô vắng "-") — tuần máy tự đặt khi lưu điểm (bỏ vắng / bỏ huỷ / dời về tuần này)
 *  có đảo thì vẫn lưu, lộ trình hiện chip "Lệch thứ tự MT" (N38). Chỉ đường xếp lịch tay mới chặn. Đồng bộ (trong tx của nơi gọi). */
export function khongChanThuTu<T>(fn: () => T): T {
  dangNhapDiem += 1;
  try { return fn(); } finally { dangNhapDiem -= 1; }
}

/** N239: tuần hoàn thành các MT khác (chưa huỷ) của lộ trình — MỘT câu; `chuaDiem` = chưa có điểm (vắng không tính là điểm); `tuDong` = chưa điểm + mọi kỹ năng lịch tự động. Chỉ đọc. */
export function docMtTuanXong(cycleId: number, boId: number): MtTuanXong[] {
  return (db().prepare(
    `SELECT x.id, x.attempt_no AS "no",
            (SELECT MAX(pr.week_start) FROM attempt_skills k JOIN report_periods pr ON pr.id = k.planned_period_id
              WHERE k.attempt_id = x.id AND k.required = 1 AND k.sit_status != 'cancelled') AS tuan,
            (x.status = 'planned' AND NOT EXISTS (SELECT 1 FROM attempt_skills k WHERE k.attempt_id = x.id AND k.plan_source != 'auto')
              AND NOT EXISTS (SELECT 1 FROM assessment_scores s WHERE s.attempt_id = x.id
                               AND (s.band IS NOT NULL OR s.raw_score IS NOT NULL OR s.no_show_period_id IS NOT NULL))) AS tu_dong,
            NOT EXISTS (SELECT 1 FROM assessment_scores s WHERE s.attempt_id = x.id AND (s.band IS NOT NULL OR s.raw_score IS NOT NULL)) AS chua_diem
       FROM assessment_attempts x WHERE x.cycle_id = ? AND x.kind = 'mock' AND x.status != 'cancelled' AND x.id != ?`,
  ).all(cycleId, boId) as any[]).map((r): MtTuanXong => ({ id: r.id, no: r.no, tuan: r.tuan ? String(r.tuan).slice(0, 10) : null, tuDong: r.tu_dong === 1, chuaDiem: r.chua_diem === 1 }));
}

/**
 * N239 (chủ SP 17/12, sửa N9 + LUAT-NX-MT) — THỨ TỰ MT: tuần hoàn thành MT(n) > MT(n−1). Một câu đọc tuần hoàn thành mọi MT khác của lộ trình
 * (muộn nhất các kỹ năng bắt buộc chưa huỷ — đọc từ kỹ năng nên nơi gọi dời nhiều MT rồi mới tính lại không vướng trạng thái giữa chừng).
 * Vi phạm:
 *   · `luiTheo` (đổi Tuần bắt đầu): MT SAU chưa điểm, lịch tự động → lùi theo cùng số tuần (rồi tính lại — dây chuyền);
 *     MT đã lệch thứ tự từ trước (so với tuần cũ) không chặn — máy không làm người dùng kẹt ở 33 lộ trình lệch sẵn.
 *   · dời do vắng / nghỉ (`nguon`, PTA chốt 18/12 — thiết kế 3.1): ô vắng LUÔN ghi được. MT sau chưa điểm (kể cả xếp tay) lùi theo (N130);
 *     MT sau đã có điểm không lùi — để lệch, lộ trình hiện chip "Lệch thứ tự MT", không việc / thẻ "Xếp lại lịch" (N38 ③). Không bao giờ chặn.
 *   · còn vi phạm (người làm — máy `actorUserId` null thì thôi): Quản trị (vai gốc `system_admin`) → hộp xác nhận nêu đúng "MT3 sẽ đứng trước MT2", ghi nhật ký lịch; vai khác → 400 câu tại chỗ.
 * Gọi trong tx của nơi gọi (lỗi → cuộn lại cả lần lưu).
 */
export function giuThuTuMt(a: { id: number; attempt_no: number; cycle_id: number }, tuanMoi: string, tuanCu: string | null, actorUserId: number | null,
  o: { luiTheo?: boolean; nguon?: NguonDoiTuan } = {}): void {
  const conn = db();
  const ds = docMtTuanXong(a.cycle_id, a.id);
  const v = viPhamThuTuMt(ds, { no: a.attempt_no, tuan: tuanMoi });
  let truoc = v.truoc;
  let sau = v.sau;
  if (!truoc && !sau.length) return;
  const w = tuanMoi.slice(0, 10);
  const cu = tuanCu?.slice(0, 10) ?? null;
  if (o.luiTheo) {
    const daLech = (x: MtTuanXong, laTruoc: boolean) => !!cu && (laTruoc ? x.tuan! >= cu : x.tuan! <= cu);
    if (truoc && daLech(truoc, true)) truoc = null;
    const luiDuoc = (x: MtTuanXong) => (o.nguon ? !!x.chuaDiem : !!x.tuDong) && !daLech(x, false);
    for (const m of sau.filter(luiDuoc)) {
      const soNgay = Math.max(cu ? daysBetween(cu, w) : 0, daysBetween(m.tuan!, w) + 7);
      for (const k of conn.prepare(`SELECT k.id, k.skill, pr.week_start, pr.code FROM attempt_skills k JOIN report_periods pr ON pr.id = k.planned_period_id
          WHERE k.attempt_id = ? AND k.sit_status = 'scheduled'`).all(m.id) as any[]) {
        const t = ensurePeriod(addDays(String(k.week_start).slice(0, 10), soNgay));
        conn.prepare('UPDATE attempt_skills SET planned_period_id = ?, updated_at = ? WHERE id = ?').run(t.id, nowIso(), k.id);
        logSchedule(m.id, { action: 'skill_week_set', field: k.skill, oldValue: k.code, newValue: t.code, reason: `Lùi theo MT${a.attempt_no} — giữ thứ tự MT`, actor: actorUserId });
      }
      recomputeCompletionWeek(m.id, actorUserId, o.nguon, { luiTheo: true });
    }
    sau = sau.filter((x) => !luiDuoc(x) && !daLech(x, false));
  }
  if ((!truoc && !sau.length) || actorUserId == null || o.nguon || dangNhapDiem) return;   // máy (migrate, seed), vắng / nghỉ, nhập điểm: không chặn
  const p = loadPrincipal(actorUserId);
  const c = cauThuTuMt(a.attempt_no, truoc, sau, w);
  if ((p.vaiGoc ?? p.roleKeys).includes('system_admin')) {
    canXacNhan(c.hoi[0], c.hoi[1], 'Vẫn lưu');
    logSchedule(a.id, { action: 'vuot_thu_tu', field: 'planned_period', newValue: tuanLich(w),
      reason: `Vượt thứ tự MT — Quản trị xác nhận (${truoc ? `MT${a.attempt_no} trước MT${truoc.no}` : `MT${sau[0].no} trước MT${a.attempt_no}`})`, actor: actorUserId });
    return;
  }
  throw loi(400, c.chan[0], c.chan[1]);
}

/** N239: câu hỏi Quản trị khi vượt thứ tự MT (mã `canXacNhan`). */
export const HOI_THU_TU_MT = 'MT{a} sẽ đứng trước MT{b} ({tuan}) — vẫn lưu?' satisfies Khoa;

/** N239: câu chặn (vai thường) / câu hỏi (Quản trị) khi MT{no} ở tuần `w` vi phạm thứ tự — một nguồn cho lưu (`giuThuTuMt`) và xem trước (Xếp đợt, Xếp hàng loạt). */
export function cauThuTuMt(no: number, truoc: MtTuanXong | null, sau: MtTuanXong[], w: string): { chan: [Khoa, Bien]; hoi: [Khoa, Bien] } {
  return {
    chan: truoc
      ? ['MT{n} phải sau MT{m} ({tuan}). Dời MT{m} trước hoặc chọn tuần sau {tuan}.', { n: no, m: truoc.no, tuan: tuanLich(truoc.tuan!) }]
      : ['MT{n} phải trước MT{m} ({tuan}). Dời MT{m} trước hoặc chọn tuần trước {tuan}.', { n: no, m: sau[0].no, tuan: tuanLich(sau[0].tuan!) }],
    hoi: [HOI_THU_TU_MT, truoc
      ? { a: no, b: truoc.no, tuan: tuanLich(truoc.tuan!) }
      : { a: sau[0].no, b: no, tuan: tuanLich(w) }],
  };
}

export function logSchedule(attemptId: number, e: {
  action: string; field?: string; oldValue?: unknown; newValue?: unknown;
  reason?: string | null; actor: number | null;
}) {
  db()
    .prepare(
      `INSERT INTO attempt_schedule_history (attempt_id, action, field, old_value, new_value, reason, actor_user_id, created_at)
       VALUES (?,?,?,?,?,?,?,?)`,
    )
    .run(attemptId, e.action, e.field ?? null,
         e.oldValue === undefined || e.oldValue === null ? null : String(e.oldValue),
         e.newValue === undefined || e.newValue === null ? null : String(e.newValue),
         e.reason ?? null, e.actor, nowIso());
  henDienMoc({ luot: [attemptId] });   // mốc PA quy chế theo lịch mới — điền trước COMMIT (logic-cham-case PR2)
}

// ---------------------------------------------------------------- ràng buộc khi đổi lịch

/** RKC: `thuTu` = câu vướng THỨ TỰ lượt (trước là `blockers`, nay nằm trong `warnings` để người xếp lịch xác nhận) — đường TỰ ĐỘNG (chọn tuần, khôi phục) vẫn né tuần vướng. */
export type ScheduleCheck = { blockers: string[]; warnings: string[]; thuTu?: string[] };

/**
 * RÀNG BUỘC THỨ TỰ GIỮA CÁC ĐỢT khi lịch đã tách theo kỹ năng (mục 10.4).
 *
 * Kiểm trên LỊCH HỢP NHẤT chứ không so tuần với tuần: phần CUỐI của đợt trước phải đứng
 * trước phần ĐẦU của đợt sau. Nhờ vậy MT2 thi R/L/W tuần 10 và Speaking tuần 11 vẫn xếp
 * được MT3 từ tuần 12, mà không ai phải nhẩm xem "tuần của MT2" nghĩa là tuần nào.
 *
 * Hai điều hàm này CỐ TÌNH KHÔNG làm:
 *
 *   · Không tự dịch các đợt khác cho lịch mới hợp lệ. Nó nêu tên đợt và kỹ năng xung đột
 *     để người có quyền tự xử lý.
 *   · Không bịa giới hạn khi đợt lân cận chưa có lịch. Chưa có căn cứ thì không chặn.
 *
 * Hai đợt cách nhau đúng một tuần thì CẢNH BÁO, không chặn: người có quyền xác nhận được. Hai đợt CÙNG một tuần thì
 * CHẶN cả hai chiều (T15, Q3 — chốt 23/09): trùng là một sự thật đối xứng, chặn một chiều thì cùng tình huống lúc
 * được lúc không tuỳ ô nào bấm trước.
 * R/L/W và Speaking của CÙNG một đợt không bao giờ bị gọi là "hai MT quá gần".
 */
function labelDot(n: number, kind: string, classId?: number | null): string {
  const rieng = tenBaiLop(classId, kind, n);
  if (rieng) return rieng;
  if (laMtFt({ kind })) return `MT${n}`;
  if (kind === 'progress' || kind === 'final' || kind === 'checkpoint') return nhanBaiThuong(kind, n);
  return `đợt ${n}`;
}

/**
 * PHẦN SO VỚI ĐỢT LÂN CẬN của `checkSkillWeekMove`, tách riêng để kiểm được cả một đợt CHƯA TẠO (`xepMoi`, PR-Rc2
 * Task 4): gọi thẳng bằng `cycleId` + `attemptNo` dự kiến, không cần một `attemptId` đã có trong bảng.
 */
export function checkWeekVsNeighbours(input: {
  cycleId: number;
  attemptNo: number;
  excludeAttemptId: number | null;
  newWeekStart: string;
  /** PR-MT0: loại lượt đang dời — MT0 ở khoá lớp thường không là lân cận của Giữa / Cuối khoá (cùng tuần Final là đúng luật). */
  kind?: string | null;
  /** PR-LTGON: lượt bỏ qua khi so lân cận (Final mà dấu "-" của Giữa khoá được hoà vào). */
  boQua?: readonly number[];
}): ScheduleCheck {
  const conn = db();
  const canhBao: string[] = [];
  const warnings: string[] = [];

  /* Lịch hợp nhất của các đợt khác trong CÙNG lộ trình, bỏ đợt đã huỷ. Đọc THEO TỪNG KỸ NĂNG (không GROUP BY) để câu chặn
   * nêu được kỹ năng nào của đợt lân cận đang ở tuần đó (PR-UX2, Q17) — gom min/max ngay trong JS. */
  /* N130 (rà #2573): đọc lịch MỌI lộ trình của HV trong CÙNG câu (0 câu thêm) — thứ tự lượt chỉ so trong lộ trình này (`a.cycle_id`), tuần bận
     (`laTuanBanMt`) so mọi lộ trình. */
  const tatCaRows = conn
    .prepare(
      `SELECT a.id, a.attempt_no, a.kind, a.cycle_id, a.class_id, ask.skill, pr.week_start, cy.route, cy.status AS cy_status
         FROM assessment_attempts a
         JOIN learning_cycles cy ON cy.id = a.cycle_id
         JOIN attempt_skills ask ON ask.attempt_id = a.id AND ${TUAN_BAN_KN_SQL('ask')}
         JOIN report_periods pr ON pr.id = ask.planned_period_id
        WHERE a.student_id = (SELECT student_id FROM learning_cycles WHERE id = ?) AND a.id != ? AND a.status != 'cancelled'`,
    )
    .all(input.cycleId, input.excludeAttemptId ?? -1) as any[];
  const skillRows = tatCaRows.filter((r) => r.cycle_id === input.cycleId);
  const thuTuKn = (k: string) => (KY_NANG_KE_HOACH as readonly string[]).indexOf(k);
  const byAttempt = new Map<number, {
    attempt_no: number; kind: string; class_id: number | null; route: string | null; first_week: string; last_week: string; rows: Array<{ skill: string; week: string }>;
  }>();
  for (const r of skillRows) {
    if (input.boQua?.includes(r.id)) continue;
    if (laTestTay(r.kind, r.attempt_no) || laTestTay(input.kind, input.attemptNo)) continue;   // Đợt 50a: bài Head thêm ở lớp không có Test đứng riêng, không trước / sau bài nào
    if (!r.route && (r.kind === 'mt0') !== (input.kind === 'mt0')) continue;   // PR-MT0: khoá lớp thường — MT0 có luật tuần riêng
    const g = byAttempt.get(r.id);
    if (!g) byAttempt.set(r.id, { attempt_no: r.attempt_no, kind: r.kind, class_id: r.class_id ?? null, route: r.route ?? null, first_week: r.week_start, last_week: r.week_start, rows: [{ skill: r.skill, week: r.week_start }] });
    else {
      g.rows.push({ skill: r.skill, week: r.week_start });
      if (r.week_start < g.first_week) g.first_week = r.week_start;
      if (r.week_start > g.last_week) g.last_week = r.week_start;
    }
  }
  const knTai = (g: { rows: Array<{ skill: string; week: string }> }, week: string) => g.rows
    .filter((x) => x.week === week).map((x) => x.skill).sort((a, b) => thuTuKn(a) - thuTuKn(b))
    .map((k) => (CHU_KY_NANG as Record<string, string>)[k] ?? tenMonNgan(null, k)).join(' ');
  const others = [...byAttempt.values()];

  /* Khoá lớp thường: Progress luôn trước Final theo LOẠI — attempt_no chỉ là thứ tự tạo (Final tự tạo khi vào lớp lúc mốc Progress
   * đã qua, Progress xếp tay sau → số lớn hơn). Cùng loại / lộ trình FT: theo attempt_no như cũ. */
  const soSanh = (o: { attempt_no: number; kind: string; route: string | null }) =>
    (!o.route ? soThuTuLuot(o, { kind: input.kind ?? '', attempt_no: input.attemptNo }) : o.attempt_no - input.attemptNo);
  for (const o of others) {
    /* LUAT-NX-MT (chủ SP 22/10, `10` mục 7.3): giữa hai MT không chặn vượt / trùng tuần — chỉ nhắc ở Kế hoạch Test (`sauMt`); cảnh báo
       "cách đúng một tuần" giữ như cũ. RKC (chủ SP 07/11, PTA quyết định 6): MT0 ↔ MT1 và lớp thường (Giữa / Cuối khoá, Checkpoint) không còn CHẶN —
       câu cũ thành CẢNH BÁO cần xác nhận (`warnings`: mọi nơi gọi đã đòi `force` / "Xác nhận lại"); người xếp được lịch vẫn làm được. */
    const chan = !(laMtFt(o) && laMtFt(input)), ten = labelDot(o.attempt_no, o.kind, o.class_id);

    if (soSanh(o) < 0) {
      if (input.newWeekStart < o.last_week) {
        if (chan) canhBao.push(t('{dot} có kỹ năng ở tuần {tuan}. Kỹ năng của lượt sau không được xếp trước phần cuối của lượt trước.', { dot: ten, tuan: tuanLich(o.last_week) }));
      } else if (input.newWeekStart === o.last_week) {
        if (chan) canhBao.push(t('Trùng tuần {tuan} với {dot} ({mon}). Hai lượt không làm bài cùng một tuần.', { tuan: tuanLich(o.last_week), dot: ten, mon: knTai(o, o.last_week) }));
      } else if (daysBetween(o.last_week, input.newWeekStart) === 7) {
        warnings.push(t('Chỉ cách {dot} đúng một tuần.', { dot: ten }));
      }
    } else if (soSanh(o) > 0) {
      if (input.newWeekStart > o.first_week) {
        if (chan) canhBao.push(t('{dot} đã có kỹ năng ở tuần {tuan}. Kỹ năng của lượt trước không được xếp vượt qua lượt kế tiếp.', { dot: ten, tuan: tuanLich(o.first_week) }));
      } else if (input.newWeekStart === o.first_week) {
        if (chan) canhBao.push(t('Trùng tuần {tuan} với {dot} ({mon}). Hai lượt không làm bài cùng một tuần.', { tuan: tuanLich(o.first_week), dot: ten, mon: knTai(o, o.first_week) }));
      } else if (daysBetween(input.newWeekStart, o.first_week) === 7) {
        warnings.push(t('Chỉ cách {dot} đúng một tuần.', { dot: ten }));
      }
    }
  }
  /* N130 (chủ SP 02/12 khuya): mỗi tuần tối đa MỘT lượt MT cho một HV — tuần đã có lượt MT khác (chưa huỷ) → CHẶN, lý do tại ô.
     N182 mở rộng (ca HV 479): chỉ lượt của lộ trình này hoặc lộ trình ĐANG CHẠY — MT còn lại của lộ trình đã kết thúc không chặn lộ trình mới. */
  const blockers = laLuotMt(input.kind)
    /* `boQua` cũng bỏ ở đây (GÓP Ý GV F: lượt sau dời theo cùng lần lưu — nơi gọi tự kiểm N130 trên lịch SAU khi dời). */
    ? [...new Set(tatCaRows.filter((r) => laLuotMt(r.kind) && (r.cycle_id === input.cycleId || r.cy_status === 'active') && r.week_start === input.newWeekStart && !input.boQua?.includes(r.id)).map((r) => r.attempt_no as number))].sort((a, b) => a - b)
      .map((n) => t('{tuan} đã có MT{n}', { tuan: tuanLich(input.newWeekStart), n }))
    : [];
  /* RKC: thứ tự lượt thành cảnh báo (xem trên). */
  return { blockers, warnings: [...canhBao, ...warnings], thuTu: canhBao };
}

/**
 * N130: số lượt MT KHÁC (chưa huỷ, có kỹ năng chưa huỷ) của CÙNG HV đã ở tuần `weekStart` — bỏ lượt `boLuot` (lượt đang xếp). MỘT câu.
 * Dùng ở dời do vắng (tìm tuần trống) và lịch mặc định (bỏ qua tuần trùng); chặn xếp / sửa lịch tính từ dòng đã đọc của `checkWeekVsNeighbours`.
 */
export function mtKhacCungTuan(cycleId: number, boLuot: number | null, weekStart: string): number[] {
  return (db().prepare(
    `SELECT DISTINCT a.attempt_no n FROM assessment_attempts a
       JOIN attempt_skills ask ON ask.attempt_id = a.id AND ${TUAN_BAN_KN_SQL('ask')}
       JOIN report_periods pr ON pr.id = ask.planned_period_id
      WHERE a.student_id = (SELECT student_id FROM learning_cycles WHERE id = ?) AND ${TUAN_BAN_LUOT_SQL('a')}
        AND a.id != ? AND pr.week_start = ? ORDER BY a.attempt_no`,
  ).all(cycleId, boLuot ?? -1, weekStart) as any[]).map((r) => r.n as number);
}

/**
 * N130 — MỘT bộ lọc "tuần bận" cho mọi nơi (rà #2573 ⑤; chặn `checkWeekVsNeighbours`, `mtKhacCungTuan`, việc QL "Xếp lại MT trùng tuần"):
 * lượt MT (Mock + MT0 — chủ SP 15/11 "MT0 là MT"; S Ex không phải lượt MT) chưa huỷ, kỹ năng BẮT BUỘC chưa huỷ (bỏ kỹ năng = required 0; đã thi vẫn bận).
 * N182 mở rộng: chỉ lượt của lộ trình ĐANG CHẠY (lộ trình đã kết thúc không chiếm tuần của lộ trình mới) — một lần tra khoá chính / lượt.
 */
export const laLuotMt = (kind: string | null | undefined) => kind === 'mock' || kind === 'mt0' || kind === 'mtp';
export const TUAN_BAN_LUOT_SQL = (a: string) => `${a}.kind IN ('mock', 'mt0', 'mtp') AND ${a}.status != 'cancelled'
  AND EXISTS (SELECT 1 FROM learning_cycles lc_ban WHERE lc_ban.id = ${a}.cycle_id AND lc_ban.status = 'active')`;
export const TUAN_BAN_KN_SQL = (ask: string) => `${ask}.required = 1 AND ${ask}.sit_status != 'cancelled'`;

export function checkSkillWeekMove(input: {
  attemptId: number;
  skill: string;
  newWeekStart: string;
  boQua?: readonly number[];
}): ScheduleCheck {
  const conn = db();
  const a = conn.prepare('SELECT * FROM assessment_attempts WHERE id = ?').get(input.attemptId) as any;
  if (!a) return { blockers: ['Không tìm thấy lượt kiểm tra'], warnings: [] };
  return checkWeekVsNeighbours({
    cycleId: a.cycle_id, attemptNo: a.attempt_no, excludeAttemptId: input.attemptId,
    newWeekStart: input.newWeekStart, kind: a.kind, boQua: input.boQua,
  });
}

// ---------------------------------------------------------------- PR-MT0 + LUAT-NX-MT: luật thứ tự còn chặn

export type KiemVuot = { chan: string | null };

/**
 * Tuần mới của lượt `attemptId` (tuần cuối `tuanCuoiMoi`, tuần đầu `tuanMoi`) có bị CHẶN vì thứ tự không. LUAT-NX-MT (chủ SP 22/10, `10` mục 7.3):
 * giữa các MT không còn chặn (một vài kỹ năng MT trước làm bài sau MT sau — chỉ nhắc ở Kế hoạch Test, `lechThuTuMt`); còn chặn: MT0 trước MT1
 * (`kiemTuanMt0Cho`). Giữa khoá / Cuối khoá của lớp thường giữ luật cũ (`checkWeekVsNeighbours`). Không ghi.
 */
export function kiemVuot(attemptId: number, tuanCuoiMoi: string, tuanMoi: string = tuanCuoiMoi): KiemVuot {
  return { chan: kiemTuanMt0Cho(attemptId, tuanMoi, tuanCuoiMoi) };
}

/**
 * PR-MT0: tuần mới của lượt có hợp luật MT0 không. MT0: tuần muộn nhất (`tuanCuoiMoi`) ≤ thứ Hai tuần 2 FT (chưa có lộ trình FT: tuần
 * Cuối khoá + 14 ngày) và trước MT1. MT1 của lộ trình có MT0: tuần mới (`tuanMoi`, sớm nhất vừa đặt) phải sau tuần muộn nhất của MT0.
 * Lượt khác → null (không đọc thêm gì ngoài một câu).
 */
export function kiemTuanMt0Cho(attemptId: number, tuanMoi: string, tuanCuoiMoi: string = tuanMoi): string | null {
  const conn = db();
  const a = conn.prepare(
    `SELECT a.kind, a.attempt_no, a.cycle_id, a.class_id, a.plan_source, cy.route, sp.week_start AS bat_dau, ${TUAN_VAO_FT_SQL('a')} AS vao
       FROM assessment_attempts a JOIN learning_cycles cy ON cy.id = a.cycle_id LEFT JOIN report_periods sp ON sp.id = cy.start_period_id
      WHERE a.id = ?`,
  ).get(attemptId) as any;
  if (!a || !(a.kind === 'mt0' || (a.kind === 'mock' && a.attempt_no === 1))) return null;
  const tuanLuot = (kind: string, no: number, ham: 'MIN' | 'MAX') => (conn.prepare(
    `SELECT ${ham}(pr.week_start) AS w FROM assessment_attempts x JOIN attempt_skills k ON k.attempt_id = x.id AND k.required = 1 AND k.sit_status != 'cancelled'
       JOIN report_periods pr ON pr.id = k.planned_period_id
      WHERE x.cycle_id = ? AND x.kind = ? AND x.attempt_no = ? AND x.status != 'cancelled'`,
  ).get(a.cycle_id, kind, no) as any)?.w ?? null;
  if (a.kind === 'mt0') {
    /* Đã nối FT: chỉ cần trước MT1, thêm tuần 2 FT khi MT0 do máy xếp (N340: xếp tay thì không). Còn ở lớp thường: theo tuần Final của lớp và của HV. */
    const { tuanSomNhat, tuanMuonNhat } = a.route
      ? { tuanSomNhat: null, tuanMuonNhat: tuanMuonNhatMt0({ tuanBatDauFt: a.plan_source !== 'manual' ? a.bat_dau ?? null : null, tuanCuoiKhoa: null }) }
      : khungTuanMt0(a.class_id ? classProgress(a.class_id).finalWeekStart : null, tuanFinalCuaKhoa([a.cycle_id]).get(a.cycle_id), a.vao);
    return kiemTuanMt0({ tuanMoi: tuanCuoiMoi, tuanDau: tuanMoi, tuanSomNhat, tuanMuonNhat, tuanMt1: a.route ? tuanLuot('mock', 1, 'MIN') : null });
  }
  const cuoiMt0 = tuanLuot('mt0', 0, 'MAX');
  return cuoiMt0 ? kiemTuanMt0({ tuanMoi: cuoiMt0, tuanMuonNhat: null, tuanMt1: tuanMoi }) : null;
}

/** Tuần MUỘN NHẤT của lượt sau khi đặt `tuanMoi` cho các kỹ năng `doi` (kể cả kỹ năng đang huỷ / bỏ sắp được đưa lại — PR-MTGON)
 *  — các kỹ năng bắt buộc khác giữ tuần đang có. */
export function tuanCuoiSauKhiDoi(rows: readonly SkillRow[], doi: ReadonlyMap<string, string>): string | null {
  const tuan = rows
    .filter((r) => doi.has(r.skill) || (r.required && r.sit_status !== 'cancelled'))
    .map((r) => doi.get(r.skill) ?? r.week_start)
    .filter((w): w is string => !!w)
    .map((w) => w.slice(0, 10));
  return tuan.length ? tuan.sort()[tuan.length - 1] : null;
}

/**
 * HUỶ LỊCH một lượt (Q-0310-1) = BỎ TUẦN, GIỮ LƯỢT: lượt còn nguyên số và trạng thái `planned`, mọi kỹ năng bắt buộc đang chờ thi về
 * "Chưa xếp lịch" (`planned_period_id = NULL`, `plan_source = 'manual'` để "Áp lịch" không tự xếp lại). Không đóng Case / việc.
 * Lượt đã có điểm / đã thi → chặn (không bao giờ bỏ lịch phần đã thi). Lý do tuỳ chọn (T7) — trống thì nhật ký ghi "Huỷ lịch".
 */
export function boTuanLuot(p: Principal, attemptId: number, o: { lyDo?: string | null }): { daBo: string[] } {
  const conn = db();
  const a = conn.prepare(`SELECT * FROM assessment_attempts WHERE id = ?`).get(attemptId) as any;
  if (!a) throw notFound('Không tìm thấy lượt kiểm tra');
  requireSuaLichTest(p, { classId: a.class_id, studentId: a.student_id }, 'Chỉ {vai} mới huỷ lịch được một lượt.');
  const nhan = tenBaiLop(a.class_id, a.kind, a.attempt_no) ?? nhanDot(a.kind, a.attempt_no);
  if (a.status === 'cancelled') throw loi(400, '{nhan} đã huỷ.', { nhan });
  const rows = ensureSkillRows(attemptId);
  /* RKC (chủ SP 07/11): đã có điểm / đã làm bài một phần → bỏ tuần PHẦN CHƯA THI, phần có điểm giữ nguyên; đề nghị dời cũ còn chờ tự rút (N38 L5). */
  const bo = rows.filter((r) => r.required && r.sit_status === 'scheduled' && r.planned_period_id && !hasScore(attemptId, r.skill));
  if (!bo.length) throw loi(400, '{nhan} chưa xếp lịch — không có gì để huỷ.', { nhan });
  chanCuoiTuan(p, a, bo.map((r) => r.week_start));
  const lyDo = o.lyDo?.trim() || 'Huỷ lịch';

  return tx(() => {
    const now = nowIso();
    rutDeNghiDoi(attemptId);
    for (const r of bo) {
      conn.prepare(`UPDATE attempt_skills SET planned_period_id = NULL, plan_source = 'manual', updated_at = ? WHERE id = ?`).run(now, r.id);
      logSchedule(attemptId, { action: 'skill_unscheduled', field: r.skill, oldValue: r.period_code, newValue: null, reason: lyDo, actor: p.userId });
    }
    recomputeCompletionWeek(attemptId, p.userId);
    conn.prepare(`UPDATE assessment_attempts SET plan_source = 'manual', updated_at = ? WHERE id = ?`).run(now, attemptId);
    writeAudit({
      actorUserId: p.userId, action: 'attempt.unschedule', entityType: 'assessment_attempt', entityId: attemptId, entityLabel: nhan,
      before: { tuan: bo.map((r) => `${r.skill}:${r.period_code}`) }, after: { lyDo },
    });
    return { daBo: bo.map((r) => r.skill) };
  });
}

/**
 * NGÀY TẠO của lượt theo lịch nghiệp vụ. `created_at` là giờ máy thật; ở demo đồng hồ nghiệp vụ có thể lùi hơn giờ thật, nên lấy
 * ngày sớm hơn trong hai — bản chính `created_at` luôn ≤ hôm nay nên kết quả đúng bằng `created_at`.
 */
export function ngayTaoLuot(createdAt: string, homNay: string = demoToday()): string {
  const d = createdAt.slice(0, 10); const h = homNay.slice(0, 10);
  return d < h ? d : h;
}

/**
 * T1 (PR-MTa, thay `tinhLaiLichSu`): tính lại cờ "MT cũ" (`lich_su`) của lượt Mock sau khi xếp / dời — tuần thi muộn nhất (kỹ năng bắt
 * buộc chưa huỷ) cách tuần của `homNay` ≥ 2 tuần (`laMtCu`). So với NGÀY XẾP, không với `created_at`. Chưa có tuần nào → giữ cờ cũ.
 */
export function tinhLaiMtCu(attemptId: number, homNay: string): void {
  const conn = db();
  const r = conn.prepare(
    `SELECT (SELECT MAX(p.week_end) FROM attempt_skills ask JOIN report_periods p ON p.id = ask.planned_period_id
              WHERE ask.attempt_id = a.id AND ask.required = 1 AND ask.sit_status != 'cancelled') AS kt, a.lich_su AS ls
       FROM assessment_attempts a WHERE a.id = ? AND a.kind IN ('mock', 'mtp')`).get(attemptId) as any;
  if (!r?.kt) return;
  const ls = laMtCu(r.kt, homNay) ? 1 : 0;
  if (r.ls === ls) return;
  conn.prepare('UPDATE assessment_attempts SET lich_su = ? WHERE id = ?').run(ls, attemptId);
  capNhatConOCho([attemptId]);   // TURSO-LOG-1311: cờ "còn ô chờ" phụ thuộc `lich_su` (MT lịch sử FT không chờ điểm)
}

function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000);
}

// ---------------------------------------------------------------- thao tác

function loadOne(attemptId: number, skill: string): { attempt: any; row: SkillRow } {
  if (!boMonCuaLuot(db(), attemptId).includes(skill)) throw badRequest('Kỹ năng không hợp lệ.');
  const attempt = db().prepare('SELECT * FROM assessment_attempts WHERE id = ?').get(attemptId) as any;
  if (!attempt) throw notFound('Không tìm thấy lượt kiểm tra');
  const rows = ensureSkillRows(attemptId);
  const row = rows.find((r) => r.skill === skill)!;
  return { attempt, row };
}

/** Đã có ít nhất một ô điểm của kỹ năng đánh giá này. */
/*
 * (23/09) Lớp thường lưu điểm ở `raw_score`, không có `band` — chỉ nhìn `band` để trước đây một môn lớp thường
 * đã có điểm vẫn dời được như một lịch tương lai. `writing` của FT vẫn xét qua `writing1`/`writing2`.
 */
function hasScore(attemptId: number, skill: string): boolean {
  /* FT tách 'writing' thành writing1/writing2; lớp thường ghi thẳng 'writing' — kiểm cả ba, không cần biết
   * trước chế độ chấm của đợt. */
  const entry = skill === 'writing' ? ['writing', 'writing1', 'writing2'] : [skill];
  const row = db()
    .prepare(
      `SELECT COUNT(*) AS n FROM assessment_scores
        WHERE attempt_id = ? AND (band IS NOT NULL OR raw_score IS NOT NULL) AND skill IN (${entry.map(() => '?').join(',')})`,
    )
    .get(attemptId, ...entry) as any;
  return row.n > 0;
}

/**
 * XẾP HOẶC ĐỔI TUẦN THI của MỘT kỹ năng.
 *
 * `force` cho phép người có quyền xác nhận đi tiếp khi chỉ có cảnh báo (hai đợt cách nhau
 * một tuần). Cảnh báo là cảnh báo; chặn là chặn — `force` không bao giờ vượt được blocker.
 *
 * Phần ĐÃ THI hoặc ĐÃ CÓ ĐIỂM: GV không dời (mục 10.4). Quản lý / Quản trị dời được sang tuần bất kỳ, kể cả tuần cũ hơn —
 * điểm đi theo kỹ năng, không đổi (PR-MTa T20); cờ MT cũ tính lại.
 *
 * N38 L5 (Mock / MT0, không phải "-" lớp thường `ghiBuDau`): CHỌN TUẦN = XẾP LẠI TỪ ĐẦU — lần vắng về 0, mọi dấu "-" cũ (cả Không dự thi) xoá,
 * kỹ năng vắng / huỷ (vắng 2 lần, thẻ cũ) về "đã xếp" tuần đó, thẻ dời cũ đang chờ tự rút (không chặn). Chọn đúng tuần đang có cũng hợp lệ.
 * Có gì được xếp lại thì đợt tính lại kết quả (như "Khôi phục" cũ: về SOS tạm, Case đã có giữ nguyên).
 */
export function setSkillWeek(p: Principal, attemptId: number, skill: string, periodId: number, opts: {
  reason?: string | null;
  force?: boolean;
  /** Đặt tuần cho kỹ năng của lượt VỪA TẠO trong cùng lần xếp — không phải "dời", không đòi lý do (K4-15). */
  khiTao?: boolean;
  /** Dấu "-" lớp thường ghi bù (C08 Q4): ghi lại việc em vắng các tuần ĐÃ QUA — không phải quyết định dời, không chặn tuần đã qua. */
  ghiBuDau?: boolean;
  /** T11 (PR-MTa): xếp hàng loạt lớp thường tự báo GVCN một chuông cả lớp — không báo từng em. */
  khongBaoGvcn?: boolean;
  /** S5 L43: nơi gọi tự báo Head + BPXL một lần (hộp đợt, hàng loạt) — không báo từng kỹ năng. */
  khongBaoMt?: boolean;
  /** PR-LTGON: Giữa khoá lớp thường dời tới ĐÚNG tuần Final (dấu "-") → hoà vào tuần Final, không chặn "trùng tuần". Id lượt Final của em. */
  hoaVaoFinal?: number;
  /** N204 ①: dời vì vắng / nghỉ → giữ tuần gốc (`recomputeCompletionWeek`); bỏ trống = kế hoạch mới. */
  nguon?: NguonDoiTuan;
  today?: string;
} = {}) {
  const { attempt, row } = loadOne(attemptId, skill);
  const homNay = opts.today ?? demoToday();
  const period = db().prepare('SELECT * FROM report_periods WHERE id = ?').get(periodId) as any;
  /* Chủ SP 28/10: GVCN lớp đó dời MT tuần ĐÃ QUA (sang tuần đã qua / tuần này) như Quản lý — kể cả FT, kể cả có điểm. */
  const gvcnCu = !opts.khiTao && !opts.ghiBuDau && !!period && isCoreTeacherOf(p, attempt.class_id, homNay)
    && gvcnDoiMtCu({ tuanCuKetThuc: row.week_end, tuanMoiBatDau: period.week_start, homNay });
  /*
   * RA-LUONG-2 (Rulebook R14, 14/10-Q13): DỜI TAY lịch một kỹ năng / môn — chỉ Quản lý / Quản trị (`PLAN_WEEK`), cả lớp thường. GV lớp thường
   * vẫn qua `SCHEDULE_MOVE` khi máy tự dời do "-" (`ghiBuDau`) hoặc khi tạo lượt (`khiTao`); GVCN dời MT tuần đã qua theo `gvcnCu` (N23).
   */
  if (!gvcnCu && !opts.khiTao && !opts.ghiBuDau) {
    requireSuaLichTest(p, { classId: attempt.class_id, studentId: attempt.student_id },
      'Chỉ {vai} dời lịch Test. Gõ "-" khi HV vắng thì hệ thống tự dời.');
  } else if (!gvcnCu) {
    requireMoveSkillSchedule(
      p, { classId: attempt.class_id, studentId: attempt.student_id, skill: row.skill },
      'Bạn không có quyền đổi lịch Test của kỹ năng này.',
    );
  }
  if (attempt.status === 'cancelled') throw badRequest('Đợt này đã huỷ. Mở lại trước khi đổi lịch.');
  if (!row.required) throw loi(400, 'Kỹ năng {x} không nằm trong phạm vi yêu cầu của đợt này.', { x: tenMon(null, skill) });

  if (!period) throw notFound('Không tìm thấy tuần');
  const xepLai = !opts.ghiBuDau && scoringModeOf(attempt) !== 'ratio';   // N38 L5
  if (periodId === row.planned_period_id && !xepLai) throw badRequest('Tuần mới trùng tuần hiện tại.');
  if (!opts.ghiBuDau) chanCuoiTuan(p, attempt, [row.week_start, period.week_start]);

  /*
   * D3 (PR-LM): MT CŨ đổi tuần được — kể cả kỹ năng đã có điểm — như SỬA HỒ SƠ: nhật ký, điểm giữ nguyên (T7: lý do tuỳ chọn).
   * T1/T4 (PR-MTa): tuần đích đã qua — Quản lý / Quản trị (PLAN_WEEK) xếp được mọi lượt (Mock và Test lớp thường), không chặn theo ngày
   * em vào web; GVCN / GV chỉ từ tuần này. Sau khi lưu, lượt Mock tính lại cờ MT cũ theo tuần muộn nhất (`tinhLaiMtCu`).
   */
  const lichSu = !!attempt.lich_su && !opts.khiTao && !opts.ghiBuDau;
  const quanLy = gvcnCu || choSuaLichTest(p, { classId: attempt.class_id, studentId: attempt.student_id });
  if (!opts.khiTao && !opts.ghiBuDau) {
    const cau = kiemTuanXep({ ketThuc: [period.week_end], homNay, quanLy }).cau;
    if (cau) throw badRequest(cau);
  }
  if (!lichSu && !quanLy) {
    if (hasScore(attemptId, row.skill)) {
      throw badRequest(
        `${skill} đã có điểm ở đợt này. Phần đã làm bài giữ nguyên lịch thật; `
        + 'muốn sửa lịch sử thì dùng hiệu chỉnh có lý do, không dời như một lịch tương lai.',
      );
    }
    if (row.sit_status === 'sat') {
      throw loi(400, '{skill} đã được xác nhận là đã làm bài. Việc còn lại là chấm, không phải dời lịch.', { skill });
    }
  }

  /* PR-MTGON (luật 1): dời vượt lượt sau → chặn, không đổi gì (không còn bỏ lịch / huỷ kết quả lượt bị vượt). */
  const vuot = opts.khiTao ? null
    : kiemVuot(attemptId, tuanCuoiSauKhiDoi(ensureSkillRows(attemptId), new Map([[row.skill, period.week_start]]))!, period.week_start).chan;
  /* RKC (PTA quyết định 6 + luật chung C: N9 "MT0 trước MT1" giữ cho GV, người xếp lịch vượt kèm xác nhận): luật MT0 hỏi thay vì chặn; đã xác nhận cảnh báo
     ở bước xem trước (`force`, luuDot) thì không hỏi lại. */
  if (vuot && !opts.force) canXacNhan('{x} Vẫn xếp vào tuần này?', { x: vuot }, 'Vẫn xếp');

  const boQua = opts.hoaVaoFinal ? [opts.hoaVaoFinal] : undefined;
  const check = checkSkillWeekMove({ attemptId, skill: row.skill, newWeekStart: period.week_start, boQua });
  if (check.blockers.length) throw badRequest(check.blockers.join(' '));
  if (check.warnings.length && !opts.force) {
    throw loi(400, '{x} Xác nhận lại nếu vẫn muốn xếp vào tuần này.', { x: check.warnings.join(' ') });
  }

  /*
   * ĐỀ NGHỊ DỜI CŨ ĐANG CHỜ (thẻ trước N38): lớp thường không có; Mock — chọn tuần là quyết định của Quản lý nên thẻ tự rút trong tx dưới (L5),
   * không còn hai đường cùng đổi một lịch. Đường còn lại (`ghiBuDau`) giữ chặn như cũ.
   */
  if (!xepLai) {
    const waiting = db().prepare(`SELECT id, decide_by FROM skill_move_requests WHERE attempt_id = ? AND skill = ? AND status = 'pending' ORDER BY id DESC LIMIT 1`)
      .get(attemptId, row.skill) as any;
    if (waiting) {
      throw badRequest(
        `${skill} đang có một đề nghị dời do vắng chờ Head trả lời (hạn ${ngayNgan(waiting.decide_by)}). `
        + 'Trả lời đề nghị đó thay vì đổi lịch ở đây — nếu không, HV bị dời hai lần.',
      );
    }
    /* RKC (thay MTG-4c "Khôi phục và đặt tuần trước"): lớp thường — kỹ năng đã huỷ (dữ liệu cũ): đặt tuần = khôi phục luôn (chờ thi ở tuần mới, dưới). */
  }

  return tx(() => {
    const conn = db();
    const oldCode = row.period_code;
    const o = entrySkillsOf(row.skill as AssessedSkill);
    conn
      .prepare(
        `UPDATE attempt_skills SET planned_period_id = ?, plan_source = 'manual',
                sit_status = CASE WHEN ? = 1 AND sit_status IN ('absent', 'cancelled') THEN 'scheduled' ELSE sit_status END,
                huy_vang = CASE WHEN ? = 1 THEN 0 ELSE huy_vang END,
                absent_from_no_show = 0, absence_move_count = CASE WHEN ? = 1 THEN 0 ELSE absence_move_count END, updated_at = ?
          WHERE id = ?`,
      )
      .run(periodId, xepLai || row.sit_status === 'cancelled' ? 1 : 0, xepLai ? 1 : 0, xepLai ? 1 : 0, nowIso(), row.id);
    /*
     * OV-1b (ca thật 08/10) · N38 L5: đổi tuần bằng tay = lịch mới — mọi dấu "-" của lịch cũ (cả Không dự thi) hết nghĩa, bỏ đi để ô ở tuần mới là
     * ô cần nhập bình thường. Lớp thường: "-" là chính lần dời (gỡ "-" trả về tuần cũ) — giữ.
     */
    const tuanTin = xepLai && laMtFt(attempt) ? tuanDauVang(attemptId, o) : [];   // B5-08
    const xoaDau = xepLai ? demDauVang(attemptId, o) : 0;   // Đợt 28a: đếm bằng câu đọc (cùng khoá ghi) — hỏi `changes` thì câu ghi phải đi một lượt riêng
    if (xoaDau) conn.prepare(
      `UPDATE assessment_scores SET no_show_period_id = NULL, no_show_by = NULL, no_show_at = NULL, no_show_late = 0, no_show_settled_at = NULL, no_show_cu = 0
        WHERE attempt_id = ? AND skill IN (${o.map(() => '?').join(',')}) AND no_show_period_id IS NOT NULL`,
    ).run(attemptId, ...o);
    if (xepLai) rutDeNghiDoi(attemptId, row.skill);
    for (const t of tuanTin) capNhatTinVang(attempt.class_id, t, false, homNay);   // B5-08: tin vắng bớt em đã xếp lại (hết em → xoá)
    /* N38 L5: có gì được xếp lại (lần vắng, vắng / huỷ, dấu "-" cũ) — ghi lý do nhật ký và tính lại kết quả đợt. */
    const coXepLai = xepLai && (row.absence_move_count > 0 || row.sit_status === 'absent' || row.sit_status === 'cancelled' || xoaDau > 0);
    logSchedule(attemptId, {
      action: 'skill_week_set', field: skill, oldValue: oldCode, newValue: period.code,
      reason: opts.reason ?? (coXepLai ? 'Xếp lại từ đầu' : null), actor: p.userId,
    });
    const cw = recomputeCompletionWeek(attemptId, p.userId, opts.nguon);
    tinhLaiMtCu(attemptId, homNay);
    if (coXepLai) refreshOutcome(p, attemptId);   // như "Khôi phục" cũ: đợt chờ điểm mới (SOS tạm), Case đã có giữ nguyên
    if (!opts.khiTao && !opts.ghiBuDau && !opts.khongBaoGvcn && scoringModeOf(attempt) === 'ratio') {
      baoGvcnDoiLichThuong(p, attempt, period.week_start, homNay);
    }
    if (!opts.khiTao && !opts.ghiBuDau && !opts.khongBaoMt && oldCode !== period.code) baoDoiLichMt(p, attempt, period.week_start, homNay);   // S5 L43
    ghiNhatKy({
      actorUserId: p.userId, action: 'attempt.skill_week', entityType: 'assessment_attempt',
      entityId: attemptId, entityLabel: `${laMtFt(attempt) ? `MT${attempt.attempt_no}` : attempt.kind} · ${skill}`,
      before: { week: oldCode, ...(coXepLai ? { sitStatus: row.sit_status, moveCount: row.absence_move_count } : {}) },
      after: { week: period.code, ...(coXepLai ? { xepLai: true } : {}) },
    });
    return { ok: true, warnings: check.warnings, completionWeek: cw };
  });
}

/**
 * T19 (PR-MTa, chủ sản phẩm 06/10): KHÔNG AI (kể cả Quản lý, Quản trị) nhập điểm khi kỹ năng / môn chưa tới tuần thi hoặc chưa xếp tuần.
 * Một chốt cho `saveScore` (Mock) và `saveRegularScore` (lớp thường); xoá điểm, dấu "-", nhận xét không qua đây. MT cũ (tuần đã qua) và
 * bài quá hạn vẫn nhập được (tính trễ như cũ).
 */
export function kiemDaToiTuanThi(row: { week_start: string | null }, today: string): void {
  if (!row.week_start) throw badRequest('Chưa xếp tuần Test — chưa nhập điểm được.');
  if (row.week_start.slice(0, 10) > mondayOf(today)) throw loi(400, 'Chưa tới tuần Test {x} — chưa nhập điểm được.', { x: tuanLich(row.week_start, today) });
}

const demDauVang = (attemptId: number, o: readonly string[]): number => (db().prepare(
  `SELECT COUNT(*) AS n FROM assessment_scores WHERE attempt_id = ? AND skill IN (${o.map(() => '?').join(',')}) AND no_show_period_id IS NOT NULL`).get(attemptId, ...o) as { n: number }).n;

/** Đợt 28a: các câu đọc của `setSkillWeek` / `setSkillScope` cho nhiều kỹ năng của một lượt, để gửi cùng `BEGIN` (`docKhiMo`, db.ts). `tuan` = thứ Hai của tuần mới. */
export const docChoDatTuan = (p: Principal, a: { id: number; class_id: number | null; student_id: number; kind: string; attempt_no: number; cycle_id: number },
  ds: readonly { skill: string; periodId: number; tuan: string }[], today: string): (() => unknown)[] => [
  () => scoringModeOf(a), () => choSuaLichTest(p, { classId: a.class_id, studentId: a.student_id }), () => docMtTuanXong(a.cycle_id, a.id),
  () => recomputeCompletionWeek(a.id, null), () => tinhLaiMtCu(a.id, today), () => baoDoiLichMt(p, a, ds[0]?.tuan ?? today, today),
  ...(laLuotMt(a.kind) ? [] : [() => baoGvcnDoiLichThuong(p, a, ds[0]?.tuan ?? today, today)]),
  ...ds.flatMap(({ skill, periodId, tuan }) => {
    const o = entrySkillsOf(skill as AssessedSkill);
    return [() => loadOne(a.id, skill), () => db().prepare('SELECT * FROM report_periods WHERE id = ?').get(periodId), () => checkSkillWeekMove({ attemptId: a.id, skill, newWeekStart: tuan }),
      () => kiemVuot(a.id, tuan), () => demDauVang(a.id, o), () => tuanDauVang(a.id, o), () => rutDeNghiDoi(a.id, skill),
      () => db().prepare('SELECT code, week_start FROM report_periods WHERE id = ?').get(periodId)];
  }),
];

/** Đợt 21: các câu đọc của `doiVeTuanNayNeuChua` khi có dời, để gửi cùng `BEGIN` (`docKhiMo`, db.ts). */
export const docChoDoiVeTuan = (attemptId: number, skill: string, tuan: string, today: string): (() => unknown)[] => [
  () => loadOne(attemptId, skill), () => tuanTheoId([ensurePeriod(tuan).id]), () => checkSkillWeekMove({ attemptId, skill, newWeekStart: tuan }),
  () => kiemVuot(attemptId, tuan), () => recomputeCompletionWeek(attemptId, null), () => tinhLaiMtCu(attemptId, today),
];

/**
 * NHAP-DIEM-a (chủ SP 14/11 "bỏ chặn", đặc tả 5.5 + 6b; thay RKC 07/11 "người dời được lịch hỏi, người khác 400"): nhập ĐIỂM khi kỹ năng
 * CHƯA TỚI tuần thi (hoặc chưa xếp tuần) → máy TỰ DỜI kỹ năng đó (lớp thường: môn đó) VỀ TUẦN NÀY, không hỏi, không cần Quản lý. Nơi gọi đã kiểm
 * quyền nhập ô. Thao tác điểm → ngoại lệ N15 (không khoá cuối tuần). Trái thứ tự lượt / nhảy lượt → vẫn dời, câu cảnh báo vào lịch sử lịch;
 * tuần này đã có lượt MT khác (N130) → không dời, điểm lưu ở tuần đang xếp (`giuTuan`). `tuanThi` (Đợt 9, phần đã huỷ): dời về đúng tuần người
 * nhập chọn, kể cả khi tuần cũ đã qua. Trả hàm ghi (trả mã tuần mới) để nơi lưu gọi TRONG giao dịch của mình (lưu hỏng → không dời). Tuần đã tới → null.
 */
export function doiVeTuanNayNeuChua(p: Principal, a: { id: number; class_id: number | null; student_id: number }, row: { skill: string; week_start: string | null },
  today: string, tuanThi: string | null = null): (() => { tuan?: string; giuTuan?: string; trungTuan?: string; trungMt?: string }) | null {
  const nay = tuanThi ?? mondayOf(today), cu = row.week_start?.slice(0, 10);
  if (cu && (tuanThi ? cu === nay : cu <= nay)) return null;
  return () => {
    const conn = db();
    const { attempt, row: r } = loadOne(a.id, row.skill);
    const pid = ensurePeriod(nay).id as number;
    const check = checkSkillWeekMove({ attemptId: a.id, skill: r.skill, newWeekStart: nay });
    const vuot = kiemVuot(a.id, tuanCuoiSauKhiDoi(ensureSkillRows(a.id), new Map([[r.skill, nay]]))!, nay).chan;
    /*
     * N130 (chủ SP 02/12): tuần này đã có lượt MT khác của HV → KHÔNG dời chồng. Góp ý GV 03/12 (điểm gõ bị 400, ô vẫn trống): bài đã có tuần thì
     * LƯU điểm ở tuần đang xếp, không dời — web báo tại ô "giữ ở {tuần} — tuần này đã có MT khác". Chưa xếp tuần thì không có tuần để giữ → chặn, nói bước tiếp.
     */
    if (check.blockers.length) {
      const mt = tuanThi ? mtKhacCungTuan(attempt.cycle_id, a.id, nay)[0] : undefined;
      if (r.week_start) return { giuTuan: tuanLich(r.week_start, today), ...(mt !== undefined ? { trungTuan: tuanLich(nay, today), trungMt: `MT${mt}` } : {}) };
      if (tuanThi) throw loi(400, '{x} — chọn tuần Test khác.', { x: check.blockers.join(' · ') });
      throw loi(400, '{x} — lưu điểm này sẽ dời bài về tuần này, trùng lượt MT. Kiểm lại đúng lượt chưa, hoặc dời lượt kia sang tuần khác rồi nhập.', { x: check.blockers.join(' · ') });
    }
    const canhBao = [vuot, ...check.warnings].filter(Boolean).join(' ');
    conn.prepare(`UPDATE attempt_skills SET planned_period_id = ?, plan_source = 'manual', updated_at = ? WHERE id = ?`).run(pid, nowIso(), r.id);
    const lyDo = tuanThi ? 'Nhập điểm phần đã huỷ — theo tuần Test' : 'Nhập điểm sớm — dời về tuần này';
    logSchedule(a.id, { action: 'skill_week_set', field: r.skill, oldValue: r.period_code, newValue: weekInfo(nay).code,
      reason: canhBao ? `${lyDo}. ${canhBao}` : lyDo, actor: p.userId });
    recomputeCompletionWeek(a.id, p.userId);
    if (!tuanThi) tinhLaiMtCu(a.id, today);   // "Thi tuần" cách ≥ 2 tuần không biến lượt đang chấm thành MT cũ (mất hạn chấm + nợ của phần còn thiếu)
    ghiNhatKy({
      actorUserId: p.userId, action: 'attempt.skill_week', entityType: 'assessment_attempt', entityId: a.id,
      entityLabel: `${laMtFt(attempt) ? `MT${attempt.attempt_no}` : attempt.kind} · ${r.skill}`,
      before: { week: r.period_code }, after: { week: weekInfo(nay).code, tuDoi: 'diem', ...(canhBao ? { canhBao } : {}) },
    });
    return { tuan: tuanLich(nay, today) };   // rà chặn cứng ⑤: nơi lưu trả về để web báo tại ô "dời về W1 DEC"
  };
}

/**
 * Đợt 9 (chủ SP 22/12): ô "Thi tuần" khi nhập điểm phần ĐÃ HUỶ — tuần gần nhất đã qua mà HV chưa có MT khác, không lùi quá tuần đang xếp (tới đó thì giữ
 * tuần đang xếp). Tuần đang xếp là tuần này trở đi → tuần này (điểm nhập sớm vốn dời về tuần này). Chỉ hỏi khi mở hộp ô đã huỷ.
 */
export function tuanThiGoiY(attemptId: number, skill: string, today: string = demoToday()): string {
  const { attempt, row } = loadOne(attemptId, skill);
  const nay = mondayOf(today), cu = row.week_start?.slice(0, 10) ?? null;
  if (cu && cu >= nay) return nay;
  const ban = new Set((db().prepare(
    `SELECT DISTINCT pr.week_start w FROM assessment_attempts a JOIN attempt_skills ask ON ask.attempt_id = a.id AND ${TUAN_BAN_KN_SQL('ask')}
       JOIN report_periods pr ON pr.id = ask.planned_period_id WHERE a.student_id = ? AND ${TUAN_BAN_LUOT_SQL('a')} AND a.id != ?`,
  ).all(attempt.student_id, attemptId) as any[]).map((r) => r.w.slice(0, 10)));
  let w = addDays(nay, -7);
  while (w !== cu && ban.has(w)) w = addDays(w, -7);
  return w;
}

/** GVCN đang hoạt động của một lớp. */
export const gvcnCua = (classId: number | null): number[] => (db()
  .prepare(`SELECT DISTINCT user_id FROM teacher_assignments WHERE class_id = ? AND is_core = 1 AND status = 'active'`)
  .all(classId ?? -1) as any[]).map((r) => r.user_id as number);

/**
 * T11 (PR-MTa, G16): người KHÁC GVCN dời Test lớp thường → MỘT chuông "để biết" cho GVCN, một em một ngày (nhiều môn gộp nhờ dedupKey).
 * GVCN tự dời → không chuông. Không thẻ, không Case. Chuông một em mở trang lượt (HSL-LT); chuông cả lớp mở bảng điểm lớp thường của đúng bài.
 */
export function baoGvcnDoiLichThuong(p: Principal, a: { id: number; class_id: number | null; student_id: number; kind: string; attempt_no: number },
  tuanMoi: string, homNay: string = demoToday()): void {
  const gv = gvcnCua(a.class_id);
  if (gv.includes(p.userId)) return;
  const conn = db();
  const em = (conn.prepare('SELECT full_name FROM students WHERE id = ?').get(a.student_id) as any)?.full_name ?? 'Học viên';
  const ai = (conn.prepare('SELECT full_name FROM users WHERE id = ?').get(p.userId) as any)?.full_name ?? 'Head';
  for (const userId of gv) {
    notify({ nhom: 'bo',
      userId, kind: 'doi_lich_thuong', title: `${tenBaiLop(a.class_id, a.kind, a.attempt_no) ?? nhanDot(a.kind, a.attempt_no)} · ${em} · dời sang ${tuanLich(tuanMoi, homNay)}`,
      body: `${ai} đổi lịch.`, entityType: 'assessment_attempt', entityId: a.id, dedupKey: `doi-thuong:${a.id}:${homNay}`,
      duong: duongDotTest({ id: a.id, kind: a.kind, classId: a.class_id }),
    });
  }
}

/**
 * S5 L43 (`docs/chuyen-giao-lms/luat-cong-viec.md`): đổi lịch MT (Mock / MT0) của HV → chuông "để biết" cho Head chi nhánh + BPXL (CVXL đã nhận lớp; lớp chưa ai nhận →
 * BPXL gán chi nhánh). KHÔNG tạo việc. Người đổi không nhận. Chi nhánh = lớp của lượt (không lớp → chi nhánh hiện tại của em). Câu: một (em + chi nhánh) · Head (nhớ theo
 * request) · CVXL hoặc nhóm BPXL · một câu chèn tin.
 * Câu: hai — một câu đọc (em + chi nhánh + Head + CVXL / BPXL) và một câu chèn tin theo lô (PTA 08/12: ≤ +2 câu).
 */
type OpBaoMt = { chiXepLich?: boolean; tru?: (number | null)[] };
type DongNhanMt = { ten?: string; cn: number | null; head: string | null; xl: string | null };
/** `o.chiXepLich`: Head quyết thẻ dời (người quyết là Head) → chỉ người xếp lịch. `o.tru`: người luồng duyệt đã báo (người xin). */
const nguoiNhanLichMt = (p: Principal, r: DongNhanMt | undefined, o: OpBaoMt = {}): number[] => {
  if (!r?.cn) return [];
  const head = o.chiXepLich ? [] : JSON.parse(r.head ?? '[]') as number[];
  const ds = new Set([...(head.length || o.chiXepLich ? head : [headCua(r.cn)]), ...(JSON.parse(r.xl ?? '[]') as number[])]);
  ds.delete(p.userId);
  for (const u of o.tru ?? []) ds.delete(u);
  return [...ds].filter((u): u is number => u != null);
};
/** Cột người nhận L43 trên một dòng có `cn` + lớp `lop` (0 câu thêm). */
const COT_NHAN_MT = (lop: string) => `${HEAD_CN_SQL('x.cn')} AS head, ${XEP_LICH_SQL(lop, 'x.cn')} AS xl`;
export function baoDoiLichMt(p: Principal, a: { id: number; class_id: number | null; student_id: number; kind: string; attempt_no: number },
  tuanMoi: string, homNay: string = demoToday(), o: OpBaoMt = {}): void {
  if (!laLuotMt(a.kind)) return;
  const r = db().prepare(`SELECT x.ten, x.cn, ${COT_NHAN_MT('?1')} FROM (SELECT s.full_name AS ten, COALESCE((SELECT branch_id FROM classes WHERE id = ?1), ${CN_EM('s.id')}) AS cn
    FROM students s WHERE s.id = ?2) x`).get(a.class_id ?? -1, a.student_id) as DongNhanMt | undefined;
  notifyLo(nguoiNhanLichMt(p, r, o).map((userId) => ({ nhom: 'bo',
    userId, kind: 'doi_lich_mt', title: `${nhanDot(a.kind, a.attempt_no)} · ${r?.ten ?? 'Học viên'} · dời sang ${tuanLich(tuanMoi, homNay)}`,
    body: `${p.fullName} đổi lịch.`, entityType: 'assessment_attempt', entityId: a.id, dedupKey: `doi-mt:${a.id}:${homNay}`,
    duong: duongDotTest({ id: a.id, kind: a.kind, classId: a.class_id }),
  })));
}
/** S5 L43: bản cả lớp cho xếp hàng loạt MT — `soEm` em đổi lịch → MỘT chuông mỗi người nhận (không từng em). */
export function baoDoiLichMtLop(p: Principal, classId: number, nhan: string, soEm: number, homNay: string = demoToday()): void {
  if (!soEm) return;
  const r = db().prepare(`SELECT x.cn, ${COT_NHAN_MT('?1')} FROM (SELECT branch_id AS cn FROM classes WHERE id = ?1) x`).get(classId) as DongNhanMt | undefined;
  notifyLo(nguoiNhanLichMt(p, r).map((userId) => ({ nhom: 'bo',
    userId, kind: 'doi_lich_mt', title: `${nhan} · ${soEm} HV · đổi lịch`, body: `${p.fullName} đổi lịch.`, entityType: 'class', entityId: classId,
    dedupKey: `doi-mt-lop:${classId}:${homNay}`, duong: `/hoc-vien/lop/${classId}`,
  })));
}

/** T11: bản cả lớp cho xếp hàng loạt lớp thường — `soEm` em đổi lịch → một chuông mỗi GVCN. */
export function baoGvcnDoiLichThuongLop(p: Principal, classId: number, kind: string, soEm: number, homNay: string = demoToday()): void {
  const gv = gvcnCua(classId);
  if (!soEm || gv.includes(p.userId)) return;
  const [k, so] = kind.split(':'), ten = tenBaiLop(classId, k, so ? Number(so) : null);
  for (const userId of gv) {
    notify({ nhom: 'bo',
      userId, kind: 'doi_lich_thuong', title: `${ten ?? nhanDot(kind, null)} · ${soEm} HV · đổi lịch`, entityType: 'class', entityId: classId,
      dedupKey: `doi-thuong-lop:${classId}:${homNay}`, duong: duongBangDiemThuong(classId, kind),
    });
  }
}

/** Câu hỏi khi xoá kỹ năng đã có điểm — `setSkillSkip` đọc cùng khoá để biết người dùng đã đồng ý. */
export const CAU_XOA_DIEM = 'Kỹ năng đã có điểm — Xoá cả điểm?' satisfies Khoa;

/**
 * PHẠM VI YÊU CẦU của một kỹ năng trong đợt (mục 10.1) — "Huỷ kỹ năng" / "Đưa lại vào đợt" của Quản lý và Admin (`duocBoKyNang`).
 *
 * PR-MTGON (luật 3, chủ sản phẩm 08/10): Quản lý huỷ kỹ năng LÚC NÀO CŨNG ĐƯỢC — kể cả MT cũ, đã tới tuần thi, đang vắng. Còn chặn:
 *
 *   1. Lớp thường không có thao tác miễn môn — Giữa khoá / Cuối khoá luôn phải đủ bốn môn.
 *   2. Kỹ năng đã có điểm → 409 `canXacNhan` (`CAU_XOA_DIEM`): web hỏi rồi gửi lại kèm đồng ý (hoặc `xoaDiem`) — `setSkillSkip` xoá điểm trước, cùng tx.
 *
 * "Đưa lại vào đợt": kỹ năng không yêu cầu HOẶC đã huỷ phần thi (dữ liệu cũ, hệ thống huỷ) → bắt buộc, chờ thi. Tuần cũ còn hợp lệ
 * thì giữ; vướng thứ tự đợt (trùng / vượt lượt khác; MT chỉ khi trùng tuần) thì về "Chưa xếp" — không chặn.
 */
export function setSkillScope(
  p: Principal, attemptId: number, skill: string, required: boolean, reason?: string | null,
  /** `khiTao`, `khongMockLai`: nơi gọi cũ — không còn chặn gì riêng. `monDangKy`: P8 đổi môn — nơi gọi đã kiểm quyền Sửa thông tin (`apMonDangKy`). */
  /** `daKiemQuyen`: Xoá / Khôi phục cả MT (`xoaLuot`, `duaLaiCaLuot`) đã kiểm quyền sửa lịch Test.
   *  `giuHuy`: Khôi phục MT đã xoá — môn đã huỷ (vắng 2 lần) TRƯỚC khi xoá về đúng trạng thái huỷ, không thành "chưa thi" (RA-LOI-0711c). */
  _opts: { khiTao?: boolean; khongMockLai?: boolean; today?: string; monDangKy?: boolean; daKiemQuyen?: boolean; giuHuy?: boolean } = {},
) {
  const { attempt, row } = loadOne(attemptId, skill);
  const ctx = { classId: attempt.class_id, studentId: attempt.student_id };
  if (!_opts.monDangKy && !_opts.daKiemQuyen && !duocBoKyNang(p, ctx)) {
    /* RA-2511 Q5 (N63 ②): BPXL Xoá / Khôi phục một kỹ năng ở Kế hoạch Test KHI CHƯA CÓ ĐIỂM (kể cả điểm đang cất) — cùng luật Xoá / Khôi phục cả MT. */
    if (!laBpxlXepLich(p, ctx)) require_(p, PERMISSIONS.ATTEMPT_SKIP_SKILL, ctx, 'Chỉ Head, Admin mới đổi được phạm vi kỹ năng của một đợt.');
    chanBpxlCoDiem(p, attempt, entrySkillsOf(row.skill as AssessedSkill), `${tenMon(null, row.skill)} đã có điểm — nhờ Head.`);
  }
  const giuHuy = required && !!_opts.giuHuy && row.sit_status === 'cancelled';
  const duaLaiHuy = required && row.sit_status === 'cancelled' && !giuHuy;
  if (!!row.required === required && !duaLaiHuy) return { ok: true, unchanged: true };
  if (!_opts.khongMockLai) chanCuoiTuan(p, attempt, [row.week_start]);   // "Không mock lại" là ngoại lệ N15

  if (!required) {
    if (scoringModeOf(attempt) === 'ratio' && !_opts.monDangKy) {   // N155: môn đăng ký lớp thường được bỏ môn
      throw badRequest(
        'Lớp thường luôn phải đủ bốn môn L/R/W/S. Không có thao tác miễn môn để hoàn tất Progress Test / Final Test.',
      );
    }
    if (hasScore(attemptId, row.skill)) canXacNhan(CAU_XOA_DIEM, undefined, 'Xoá cả điểm');
  }
  /* Đưa lại: tuần đang giữ vướng thứ tự đợt → Chưa xếp (kiểm như dời một kỹ năng). MT0 ↔ MT1 lệch thứ tự chỉ là câu hỏi lúc xếp (N340 ⑦) → giữ tuần;
     chỉ trùng đúng tuần với MT khác (N130) mới bỏ. */
  const ktTuan = required && !giuHuy && row.week_start ? checkSkillWeekMove({ attemptId, skill: row.skill, newWeekStart: row.week_start }) : null;
  const boTuan = !!(laLuotMt(attempt.kind) ? ktTuan?.blockers : ktTuan?.thuTu)?.length;   // giữa hai MT `thuTu` luôn rỗng

  return tx(() => {
    db()
      .prepare(
        `UPDATE attempt_skills SET required = ?, scope_reason = ?, scope_by = ?, scope_at = ?, updated_at = ?,
                sit_status = CASE WHEN ? = 1 AND sit_status = 'cancelled' THEN 'scheduled' ELSE sit_status END,
                huy_vang = CASE WHEN ? = 1 THEN 0 ELSE huy_vang END,
                planned_period_id = CASE WHEN ? = 1 THEN NULL ELSE planned_period_id END
          WHERE id = ?`,
      )
      .run(required ? 1 : 0, required ? null : reason?.trim() || null,
           p.userId, nowIso(), nowIso(), required && !giuHuy ? 1 : 0, required && !giuHuy ? 1 : 0, boTuan ? 1 : 0, row.id);
    /* Giữ bảng cũ đồng bộ để dữ liệu và nhật ký đã trỏ vào nó không nói ngược lại. */
    if (required) {
      db().prepare('DELETE FROM attempt_skill_skips WHERE attempt_id = ? AND skill = ?').run(attemptId, skill);
    } else {
      db()
        .prepare('INSERT OR IGNORE INTO attempt_skill_skips (attempt_id, skill, reason, created_by, created_at) VALUES (?,?,?,?,?)')
        .run(attemptId, skill, reason ?? null, p.userId, nowIso());
    }
    /* Đề nghị dời đang chờ hết nghĩa cả hai chiều — đưa lại mà không rút thì hết hạn quét huỷ lại kỹ năng vừa đưa lại. */
    rutDeNghiDoi(attemptId, row.skill);
    logSchedule(attemptId, {
      action: required ? 'skill_restored' : 'skill_skipped', field: skill,
      oldValue: row.required ? (row.sit_status === 'cancelled' ? 'cancelled' : 'required') : 'skipped',
      newValue: required ? (boTuan ? 'required:chua-xep' : 'required') : 'skipped',
      reason: reason ?? null, actor: p.userId,
    });
    if (attempt.kind === 'mt0') dauVaoTuMt0(attemptId);   // N340: xoá hết kỹ năng → đầu vào về trống; khôi phục → nối lại
    const cw = recomputeCompletionWeek(attemptId, p.userId);
    ghiNhatKy({
      actorUserId: p.userId, action: required ? 'attempt.restore_skill' : 'attempt.skip_skill',
      entityType: 'assessment_attempt', entityId: attemptId, entityLabel: `${attemptId} · ${skill}`,
      before: { required: !!row.required, sitStatus: row.sit_status }, after: { required, reason: reason ?? null, boTuan },
    });
    return { ok: true, completionWeek: cw };
  });
}

/**
 * XÁC NHẬN TRẠNG THÁI THI của một kỹ năng.
 *
 * "Điểm trống chưa đủ để xác nhận vắng" (mục 10.6) — nên đây là một thao tác của người,
 * có tên và có thời điểm, chứ không phải một kết luận hệ thống tự rút ra.
 *
 * Xác nhận vắng KHÔNG tự dời lịch và KHÔNG tự tăng bộ đếm dời: dời là một quyết định riêng
 * với quyền riêng (việc 25). Ở đây chỉ ghi nhận sự thật "em không thi buổi đó".
 */
export function setSitStatus(p: Principal, attemptId: number, skill: string, status: string, note?: string | null) {
  const { attempt, row } = loadOne(attemptId, skill);
  if (!(SIT_STATUSES as readonly string[]).includes(status)) throw badRequest('Trạng thái làm bài không hợp lệ.');
  requireMoveSkillSchedule(
    p, { classId: attempt.class_id, studentId: attempt.student_id, skill: row.skill },
    'Bạn không có quyền xác nhận trạng thái làm bài của kỹ năng này.',
  );
  if (!row.required) throw loi(400, 'Kỹ năng {x} không nằm trong phạm vi yêu cầu của đợt này.', { x: tenMon(null, skill) });
  if (status === 'absent' && hasScore(attemptId, row.skill)) {
    throw loi(400, '{skill} đã có điểm ở đợt này, không thể xác nhận là vắng.', { skill });
  }
  if (status !== 'scheduled' && !row.planned_period_id) {
    throw loi(400, '{skill} chưa có tuần Test, chưa xác nhận được HV đã làm bài hay vắng.', { skill });
  }
  if (row.sit_status === status) return { ok: true, unchanged: true };
  return ghiSitStatus(p, attemptId, row, status, note, skill);
}

/**
 * Phần GHI của `setSitStatus` (quyền + điều kiện kiểm ở nơi gọi). RKC (chủ SP 07/11): nhập điểm vào kỹ năng đang "vắng" / "đã huỷ" — người nhập
 * được ô đó đã xác nhận ở hộp hỏi (`saveScore`) → kỹ năng về "đã làm bài" qua đây, nhật ký lịch + audit như đổi trạng thái tay.
 */
export function ghiSitStatus(p: Principal, attemptId: number, row: { id: number; skill: string; sit_status: string }, status: string,
  note?: string | null, skill: string = row.skill) {
  return tx(() => {
    db()
      .prepare(`UPDATE attempt_skills SET sit_status = ?, sit_by = ?, sit_at = ?, sit_note = ?, absent_from_no_show = 0,
                huy_vang = CASE WHEN ? = 'cancelled' THEN huy_vang ELSE 0 END, updated_at = ? WHERE id = ?`)   // NHAP-DIEM-a: rời "Đã huỷ" thì hết cờ huỷ
      .run(status, p.userId, nowIso(), note ?? null, status, nowIso(), row.id);
    if (row.sit_status === 'absent') rutDeNghiDoi(attemptId, row.skill);
    logSchedule(attemptId, {
      action: 'skill_sit_status', field: skill, oldValue: row.sit_status, newValue: status,
      reason: note ?? null, actor: p.userId,
    });
    const cw = recomputeCompletionWeek(attemptId, p.userId);
    writeAudit({
      actorUserId: p.userId, action: 'attempt.sit_status', entityType: 'assessment_attempt',
      entityId: attemptId, entityLabel: `${attemptId} · ${skill}`,
      before: { sitStatus: row.sit_status }, after: { sitStatus: status, note: note ?? null },
    });
    return { ok: true, completionWeek: cw };
  });
}

/** Hạn chấm riêng cho ĐÚNG một kỹ năng. Đè lên hạn riêng của cả đợt và hạn mặc định. */
export function setSkillDeadline(p: Principal, attemptId: number, skill: string, date: string | null, reason?: string | null) {
  const { attempt, row } = loadOne(attemptId, skill);
  require_(p, PERMISSIONS.DEADLINE_OVERRIDE, { classId: attempt.class_id, studentId: attempt.student_id },
    'Chỉ Head mới đặt được hạn chấm riêng.');
  if (date && !isIsoDate(date)) throw badRequest('Hạn không hợp lệ.');
  db()
    .prepare(
      `UPDATE attempt_skills SET deadline_override = ?, deadline_override_by = ?, deadline_override_at = ?,
              deadline_override_reason = ?, updated_at = ? WHERE id = ?`,
    )
    .run(date, date ? p.userId : null, date ? nowIso() : null, date ? reason ?? null : null, nowIso(), row.id);
  logSchedule(attemptId, {
    action: date ? 'skill_deadline_set' : 'skill_deadline_cleared', field: skill,
    oldValue: row.deadline_override, newValue: date, reason: reason ?? null, actor: p.userId,
  });
  ghiSoLuot([attemptId]);   // SỔ NGHĨA VỤ: hạn ô đổi
  return { ok: true };
}

