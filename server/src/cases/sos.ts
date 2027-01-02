import { chuCaseTamTheoLop, oCuaHangMuc, phanCongCuaLuot, suggestCaseOwner } from './owner.ts';
import { db, docTruocGhi, henTruocCommit } from '../db.ts';
import { O_TRONG, BO_MT_THEM_SQL,
  ENTRY_SKILLS, ENTRY_SKILL_LABEL,
  DUOI_KY_VONG_KCK, LY_DO_CHO_DUYET_BO, SIGNAL_WITHDRAW_SCORE_FIXED, SOS_LABEL, SYSTEM_CLOSE_REASON_LABEL, caseDedupKey, categoryOf, hanXacNhan, khongKyVong, luotSinhViec,
  type CaseCategory, type EntrySkill, type MilestoneKind, type SosLevel,
} from '../../../shared/domain/index.ts';
import { demoToday, nowNghiepVu } from '../demoConfig.ts';
import { addDays, nowIso } from '../util.ts';
import { lopDayDu, type Principal } from '../permissions.ts';
import { thamChieuNhoDuoc } from '../platform/mocHeThong.ts';
import { ghiHanhTrinh, ghiNhatKy, notify, notifyLo, writeAudit } from '../platform/audit.ts';
import { TIN_HIEU_CASE_DA_XOA, caseDongDoXoaSql, raiseSignal, labelOf, retireCaseForCorrectedScore, tinHieuDaCoCase } from './signals.ts';
import { failingEntrySkills, type AttemptResult, type EntryBands } from '../fasttrack/scoring.ts';
import { oDiemTruocQuayLai } from '../students/tamDung.ts';
import { resultOf, scoresOf, weekStartOf } from '../fasttrack/attempts.ts';
import { laLopKetThuc } from '../fasttrack/hoanTat.ts';
import { nho } from '../platform/nguCanhRequest.ts';

/** TOC-PUT: kết nối đã có cột `sos_cases.tam` (DB đã migrate). */
const coCotTam = new WeakSet<object>();
import { scoringModeOf } from '../fasttrack/skillSchedule.ts';
import { announceAutoCase, baoXacNhanCase, createPresetPlan, dienMocQuyChe, hanKqLucChot, hoiLaiPa, isFastTrackMock, paQuyCheCua, paQuyCheTheoGv, paSangKetQuaCuoi, lopVaEmCua, resyncUnconfirmedPresets, taoPaChoChon, tenHvCua } from './sosAuto.ts';
import { CHO_GV_LAM, CO_THE_KHONG_THEO_DOI, LA_CASE_MT, PA_QUY_CHE_CHUA_GHI, dongBoTrangThaiCase, dongBoTrangThaiCaseLo, rutPaChoCuaLuot } from './sosState.ts';
import { closeCasesBySystem, loTrinhDaDong } from './systemClose.ts';
import { boCaseTamVaoThungRac, docChoXoaCase, xoaCaseHeThong } from './cases.ts';
import { dongViecLuotCu, goBuocKhoiThe, ketQuaWCu, loadAction, syncSosCoordination } from '../yThuc/phoiHop.ts';
import { dongBoViecTvvLuot } from '../yThuc/baoPhTvv.ts';
import { mondayOf } from '../platform/week.ts';
import { ngayTaoLuot } from '../classes/schedule.ts';
import { khepLuotCu, xetTuXongSos } from '../yThuc/sosCha.ts';
import { veTamSos } from '../yThuc/sosVeTam.ts';
import { taoPaBoTro } from './boTro.ts';
import { chuCaseCua } from './taoPa.ts';
import { cauHinhDangDung } from '../platform/cauHinhCaseSos.ts';
import { VAI_THEO_DOI_BAO_PH, theoDoiCxMeeting } from '../worklist/giaoViec.ts';
import { dongBoNguyenNhanMt, ganMoTaTuO } from './nguyenNhanO.ts';
import { choChon, chinhKyNangCho, datCho } from './chonKyNang.ts';
import { tenBaiLop } from '../normal/regular.ts';
import { KIND_CHON_BUOC, boMonDaBo, hanPhoiHop, soThuTuLuot, tenCaseThuong, tenMonNgan } from '../../../shared/domain/index.ts';
import { fmtBand } from '../../../shared/domain/display.ts';

/**
 * Hành động phối hợp theo Lần MT × mức SOS, lấy nguyên từ 'Quy trinh SOS' của trung tâm.
 *
 * Đây là CHECKLIST cần phối hợp, không phải thứ hệ thống tự làm: SOS không tự cấp buổi học,
 * không tự lùi lịch thi, không tự đóng Case và không tự xác nhận Head.
 */
export type SosStep = {
  key: 'talk_student' | 'talk_parent' | 'academic' | 'ops' | 'meeting';
  label: string;
  detail: string;
  required: boolean;
};

export function stepsFor(attemptNo: number, level: SosLevel): SosStep[] {
  if (level === 0) return [];
  const steps: SosStep[] = [];

  // Ai trao đổi với học viên: SOS 2 từ MT2 trở đi là GVBM, còn lại GVCN + GVBM.
  const byGvbmOnly = level === 2 && attemptNo >= 2;
  steps.push({
    key: 'talk_student', label: 'Trao đổi với học viên',
    detail: byGvbmOnly ? 'GVBM trao đổi ngắn với HV' : 'GVCN + GVBM trao đổi ngắn với HV',
    required: true,
  });

  // Bảng DOCX bỏ sót bước này ở MT2 SOS3, nhưng sheet 'Quy trinh SOS' đang vận hành thì có.
  steps.push({
    key: 'talk_parent', label: 'Trao đổi với phụ huynh',
    detail: 'CS trao đổi ngắn với PH (thực hiện ngoài hệ thống, ghi lại người và ngày)',
    required: true,
  });

  let academic: string;
  if (attemptNo === 1) academic = level === 3 ? 'Kèm 1-1 với GV cho đến lần mock 2' : 'Xếp tự học trong 1 tháng tiếp theo';
  else if (attemptNo === 2)
    academic = level === 3
      ? 'Kèm 1-1 với GV cho đến lần mock 3 (ưu tiên) HOẶC đề xuất lùi lịch thi kèm phương án — chọn một'
      : 'Xếp tự học trong 1 tháng tiếp theo';
  else if (attemptNo === 5) academic = 'Bổ sung hành động chuyên môn (nguồn chưa quy định hình thức/thời lượng)';
  else academic = level === 3 ? 'Kèm 1-1 với GV cho đến lúc thi (ưu tiên lịch này)' : 'Kèm 1-1 với GV cho đến lúc thi';
  steps.push({ key: 'academic', label: 'Hỗ trợ học thuật', detail: academic, required: true });

  if (attemptNo >= 3 && level >= 2) {
    steps.push({
      key: 'ops', label: 'Chính sách vận hành',
      detail: 'P. Vận hành đưa chính sách hỗ trợ (buổi bổ trợ với Tutor / GV cơ hữu) — quyết định theo từng Case',
      required: false,
    });
  }

  let meeting: string | null = null;
  if (attemptNo === 1 && level === 3) meeting = 'GVCN meeting với HV';
  else if (attemptNo >= 2 && level === 3) meeting = 'GĐCN / CX meeting với HV';
  else if (attemptNo >= 2 && level === 2) meeting = 'GVCN meeting với HV';
  if (meeting) {
    steps.push({ key: 'meeting', label: 'Meeting bổ sung', detail: `${meeting}: động viên, tìm hiểu nguyên nhân`, required: true });
  }
  return steps;
}

/*
 * NĂM CỘT HỖ TRỢ CŨ (trao đổi HS / trao đổi PH / hỗ trợ học thuật / chính sách / meeting)
 * KHÔNG CÒN ĐƯỜNG GHI NÀO.
 *
 * Chúng chỉ còn tồn tại trong bảng để dữ liệu cũ của trung tâm không mất, và bước nâng cấp
 * đọc chúng một lần để dựng lại thành các bản ghi tác động. Mọi việc đã làm từ nay ghi qua
 * `cases.recordIntervention` — có người thực hiện, ngày thật, trạng thái và lần xem lại,
 * là những thứ năm cột kia không tả được.
 */

/**
 * HẠN BÁO KẾT QUẢ CỦA CẢ CASE — hết CHỦ NHẬT của tuần có MT KẾ TIẾP.
 *
 * Đây là mốc thứ hai trong hai mốc owner giữ (xác nhận 13/09/2026): mốc kia là hạn LÀM từng
 * phương án (3/5/7 ngày theo mức SOS), mốc này là hạn BÁO KẾT QUẢ của cả case.
 *
 * Vì sao neo vào MT kế tiếp chứ không phải một số ngày cố định: câu hỏi "phương án vừa rồi
 * có ăn thua không" chỉ trả lời được khi có điểm mới. Ép báo trước đó thì giáo viên chỉ có
 * thể đoán.
 *
 * Chưa xếp MT kế tiếp thì KHÔNG đặt hạn — để trống là đúng sự thật, còn bịa ra một ngày thì
 * hệ thống sẽ báo quá hạn cho một việc chưa đến lúc làm được.
 */
export function followUntilAfter(attempt: any): string | null {
  const conn = db();
  /* Lượt kế theo `soThuTuLuot`: lớp thường Progress → Final theo loại (Final tự tạo có thể mang attempt_no nhỏ hơn); FT theo attempt_no như cũ. */
  const next = (conn
    .prepare(
      `SELECT a.id, a.kind, a.attempt_no, p.week_start, cy.route
         FROM assessment_attempts a
         JOIN learning_cycles cy ON cy.id = a.cycle_id
         LEFT JOIN report_periods p ON p.id = a.planned_period_id
        WHERE a.cycle_id = ? AND a.id != ? AND a.status != 'cancelled' AND ${BO_MT_THEM_SQL('a')}`,
    )
    .all(attempt.cycle_id, attempt.id ?? -1) as any[])
    .filter((x) => (x.route || x.kind !== 'mt0') && soThuTuLuot(x, attempt) > 0)
    .sort(soThuTuLuot)[0];   // khoá lớp thường: MT0 không là lượt kế (Case Final giữ follow_until null)
  if (!next) return null;
  const anchor = next.week_start;
  if (!anchor) return null;
  return addDays(mondayOf(anchor), 6);   // hết Chủ nhật của tuần đó
}

/**
 * PR-DEPLOY (0b-3 · R5-5): Case đang mở có CHƯƠNG TRÌNH GỐC (`goc_programme_code`, ghi lúc Case mở, không đổi khi em chuyển lớp) KHÁC chương trình em đang học
 * thì lần trượt mới ở chương trình mới KHÔNG nối vào Case đó — mở Case mới. Chỉ so khi cả hai đều biết (lớp Fast Track không có mã chương trình → không đổi gì).
 */
export function caseKhacChuongTrinh(c: { goc_programme_code?: string | null }, ctMoi: string | null | undefined): boolean {
  return !!c.goc_programme_code && !!ctMoi && c.goc_programme_code !== ctMoi;
}

/** Mã chương trình của lớp (null: lớp không có mã — Fast Track — hoặc không có lớp). */
export function chuongTrinhCuaLop(classId: number | null | undefined): string | null {
  if (!classId) return null;
  if (thamChieuNhoDuoc()) return lopDayDu().get(classId)?.programme_code ?? null;   // TOC-PUT: bảng lớp nhớ theo tiến trình
  return ((db().prepare('SELECT programme_code FROM classes WHERE id = ?').get(classId) as any)?.programme_code ?? null) as string | null;
}

/**
 * TÌM HOẶC MỞ CASE CHO MỘT HẠNG MỤC — và đây là chỗ vòng 4 khác hẳn vòng 3.
 *
 * Khoá gộp là `(học viên, lộ trình, hạng mục)`, KHÔNG có lượt MT trong đó. Nên MT2 trượt lại
 * Listening thì hàm này trả về ĐÚNG cái Case Listening đang có, kèm một mốc mới — chứ không
 * mở Case thứ hai. Đó chính là điều owner muốn: mở Case ra là thấy phương án cũ đã làm gì
 * và có ăn thua không.
 *
 * Ba tình huống, ba loại mốc khác nhau, vì ba thứ này người đọc cần phân biệt:
 *   opened      lần đầu
 *   repeat      Case đang mở mà lại trượt   → "phương án cũ chưa đạt kết quả"
 *   recurrence  Case đã CHỐT KẾT THÚC mà lại trượt → "tưởng xong rồi mà hỏng lại"
 */
export function upsertCategoryCase(
  p: Principal, attempt: any, category: CaseCategory, topic: string,
  sosLevel: number | null, detectedAt: string,
): { id: number; kind: MilestoneKind | 'reopened' } {
  const conn = db();
  const key = caseDedupKey({
    category, studentId: attempt.student_id, cycleId: attempt.cycle_id,
  });
  const existing = key
    ? (conn.prepare('SELECT * FROM sos_cases WHERE dedup_key = ?').get(key) as any)
    : null;

  const followUntil = followUntilAfter(attempt);

  /* PR-DEPLOY (0b-3): Case MỞ của chương trình khác (FOU "G+V" → BE "Writing") nhả khoá cho Case mới; Case cũ giữ nguyên mọi thứ, vẫn là Case "Từ lớp trước". */
  const cuaChuongTrinhKhac = !!existing && existing.status !== 'done' && caseKhacChuongTrinh(existing, chuongTrinhCuaLop(attempt.class_id));
  if (cuaChuongTrinhKhac) conn.prepare('UPDATE sos_cases SET dedup_key = NULL, updated_at = ? WHERE id = ?').run(nowIso(), existing.id);

  /*
   * PR-BV (G5): NHẬP LẠI ĐIỂM SAU KHI XOÁ — Case mà lần xoá đó đóng (cùng lượt + cùng kỹ năng) MỞ LẠI, không tạo Case mới: PA bị huỷ lúc
   * xoá về trạng thái cũ, lịch sử giữ cả hai lần. Sửa thành đạt / thi lại / lượt khác vẫn theo luật dưới.
   */
  if (!existing || cuaChuongTrinhKhac || existing.status === 'done') {
    const cu = conn.prepare(
      `SELECT * FROM sos_cases sc WHERE sc.student_id = ? AND COALESCE(sc.cycle_id, 0) = ? AND sc.category = ?
          AND ${caseDongDoXoaSql('sc')} ORDER BY sc.id DESC LIMIT 1`,
    ).get(attempt.student_id, attempt.cycle_id ?? 0, category, `${attempt.id}:${topic}`) as any;
    if (cu) {
      if (existing && existing.status === 'done') conn.prepare('UPDATE sos_cases SET dedup_key = NULL, updated_at = ? WHERE id = ?').run(nowIso(), existing.id);
      const truoc = (conn.prepare(`SELECT old_value FROM sos_case_history WHERE case_id = ? AND field = 'status' AND new_value = 'done' ORDER BY id DESC LIMIT 1`)
        .get(cu.id) as any)?.old_value ?? 'open';
      conn.prepare(
        `UPDATE sos_cases SET status = ?, closed_at = NULL, closed_by = NULL, outcome_note = NULL, dedup_key = ?, sos_level = ?, updated_at = ? WHERE id = ?`,
      ).run(truoc, key, sosLevel, nowIso(), cu.id);
      const paLai = conn.prepare(
        `UPDATE case_interventions SET status = substr(closed_reason, 15), closed_reason = NULL, updated_at = ?
          WHERE case_id = ? AND status = 'cancelled' AND closed_reason LIKE 'score_cleared:%'`,
      ).run(nowIso(), cu.id).changes;
      recordChange(cu.id, 'status', 'done', truoc, p.userId);
      if (cu.sos_level !== sosLevel) recordChange(cu.id, 'sos_level', String(cu.sos_level), String(sosLevel), p.userId);
      writeAudit({
        actorUserId: p.userId, action: 'case.mo_lai_xoa_diem', entityType: 'sos_case', entityId: cu.id, entityLabel: topic,
        before: { status: 'done' }, after: { status: truoc, attemptId: attempt.id, paMoLai: paLai },
      });
      return { id: cu.id, kind: 'reopened' };
    }
  }

  if (!existing || cuaChuongTrinhKhac) {
    const info = conn
      .prepare(
        `INSERT INTO sos_cases (attempt_id, student_id, cycle_id, topic, category,
                                origin_kind, detected_at, sos_level, status, dedup_key,
                                follow_until, owner_user_id, created_at)
         VALUES (?,?,?, ?,?, 'mock', ?,?, 'open', ?,?,?,?)`,
      )
      .run(attempt.id, attempt.student_id, attempt.cycle_id, topic, category,
           detectedAt, sosLevel, key, followUntil,
           /* Gợi ý người phụ trách theo phân công; không tìm được thì để trống, không gán bừa. */
           suggestCaseOwner({ classId: attempt.class_id ?? null, category, studentId: attempt.student_id }),   // N219 A2: người giữ phần đó ở lớp của lượt
           nowNghiepVu());   // N479: gốc hạn Thêm PA
    return { id: Number(info.lastInsertRowid), kind: 'opened' };
  }

  /*
   * CASE ĐÃ ĐÓNG MÀ TRƯỢT LẠI → MỞ CASE MỚI, NỐI VÀO CASE CŨ (mục 7.5, vòng 5).
   *
   * ĐÂY LÀ ĐẢO LẠI QUYẾT ĐỊNH CỦA VÒNG 4, và lý do đảo rất cụ thể: mở lại Case cũ thì phải
   * xoá kết luận đã chốt của nó, mà kết luận ấy là một quyết định có thật của một người có
   * thật, ở một thời điểm mà lúc đó nó đúng. Đè lên nó là làm hồ sơ nói dối.
   *
   * Case mới thừa kế khoá chống trùng (vì nó mới là Case đang mở của hạng mục này), còn
   * Case cũ nhả khoá ra và giữ nguyên mọi thứ nó đã có.
   *
   * Case cũ CÒN MỞ thì KHÔNG mở Case thứ hai — chỉ cập nhật mức và ghi thêm một mốc, đúng
   * như bảng ở mục 7.5.
   */
  if (existing.status === 'done') {
    conn.prepare('UPDATE sos_cases SET dedup_key = NULL, updated_at = ? WHERE id = ?')
      .run(nowIso(), existing.id);
    const info = conn
      .prepare(
        `INSERT INTO sos_cases (attempt_id, student_id, cycle_id, topic, category,
                                origin_kind, detected_at, sos_level, status, dedup_key,
                                follow_until, previous_case_id, owner_user_id, created_at)
         VALUES (?,?,?, ?,?, 'mock', ?,?, 'open', ?,?,?,?,?)`,
      )
      .run(attempt.id, attempt.student_id, attempt.cycle_id, topic, category,
           detectedAt, sosLevel, key, followUntil, existing.id,
           /* Case tái phát thừa kế người phụ trách của Case cũ nếu người đó còn dạy lớp (RA-LUONG-7: trước đây không kiểm — GV đã thôi dạy vẫn giữ Case, việc "Mô tả Case" không tới GV mới).
              N207 ①: còn dạy ĐÚNG kỹ năng của Case — GVCN giữ Case cũ khi lớp chưa phân công kỹ năng đó (chủ tạm) không thừa kế sang Case mới khi đã có GV kỹ năng.
              PTA rà #2907 (3): `tong_hop` — lớp FOU / BE / ELE không có ô `tong_hop`, GVCN (`is_core`) là đúng ô (như `chonChuCase`). */
           (existing.owner_user_id && attempt.class_id && phanCongCuaLuot(attempt.class_id, attempt.student_id)
             .some((r) => r.user_id === existing.owner_user_id && (oCuaHangMuc(category).includes(r.skill as string) || (category === 'tong_hop' && r.is_core === 1)))
             ? existing.owner_user_id : null)
             ?? suggestCaseOwner({ classId: attempt.class_id ?? null, category, studentId: attempt.student_id }),
           nowNghiepVu());
    const id = Number(info.lastInsertRowid);
    /* Ghi vào CASE CŨ một mốc nói rõ chuyện chưa dừng ở đó — để đọc hồ sơ là ra một mạch. */
    addMilestone({
      caseId: existing.id, kind: 'recurrence', attemptId: attempt.id,
      attemptNo: attempt.attempt_no, sosLevel, occurredOn: detectedAt,
      note: 'Tái diễn sau khi Case này đã đóng — đã mở Case mới nối tiếp',
      createdBy: p.userId, dedupKey: `recur-link:${existing.id}:${attempt.id}`,
    });
    return { id, kind: 'recurrence' };
  }

  conn
    .prepare(
      `UPDATE sos_cases
          SET attempt_id = ?, sos_level = ?, status = ?,
              closed_at = NULL, closed_by = NULL,
              outcome = NULL, outcome_note = NULL, outcome_decision = NULL,
              outcome_by = NULL, outcome_at = NULL,
              follow_until = COALESCE(?, follow_until),
              updated_at = ?
        WHERE id = ?`,
    )
    .run(attempt.id, sosLevel, existing.status, followUntil, nowIso(), existing.id);
  if (existing.sos_level !== sosLevel) {
    recordChange(existing.id, 'sos_level', String(existing.sos_level), String(sosLevel), p.userId);
  }
  return { id: existing.id, kind: 'repeat' };
}

/** Ghi một mốc. Chấm lại hay sửa điểm không nhân đôi nhờ khoá chống trùng. */
export function addMilestone(input: {
  caseId: number; kind: MilestoneKind; attemptId?: number | null; attemptNo?: number | null;
  band?: number | null; expectation?: number | null; sosLevel?: number | null;
  occurredOn: string; note?: string | null; createdBy?: number | null; dedupKey?: string | null;
}) {
  db()
    .prepare(
      `INSERT OR IGNORE INTO case_milestones
         (case_id, kind, attempt_id, attempt_no, band, expectation, sos_level,
          occurred_on, note, created_by, created_at, dedup_key)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
    )
    .run(input.caseId, input.kind, input.attemptId ?? null, input.attemptNo ?? null,
         input.band ?? null, input.expectation ?? null, input.sosLevel ?? null,
         input.occurredOn, input.note ?? null, input.createdBy ?? null, nowIso(),
         input.dedupKey ?? null);
}

/**
 * KẾT QUẢ MỘT ĐỢT ĐÁNH GIÁ SINH RA TÍN HIỆU — KHÔNG SINH CASE, KHÔNG SINH PHƯƠNG ÁN.
 *
 * Đây là thay đổi lớn nhất của vòng 7 trong luồng SOS (mục 6.2). Trước đây hàm này tự mở
 * Case hoàn chỉnh cho từng môn trượt, và tự sinh một phương án "xếp tự học" hoặc "học tutor".
 * Tất cả đã bị bỏ. (SOS chỉ sinh từ Mock Test và chỉ thuộc Học thuật — từ 21/09/2026 không còn
 * tín hiệu Ý thức/Khác nào.)
 *
 * Lý do bỏ, nói gọn: máy đọc được "band 5.5 < kỳ vọng 6.0", nhưng nó không biết VÌ SAO và
 * không xếp được tutor thay người. Những Case và phương án tự sinh ấy làm bảng tổng hợp đầy
 * số mà không có một việc thật nào đứng sau.
 *
 * Nay hàm làm đúng hai việc:
 *
 *   1. Ghi mốc "đã đạt kỳ vọng" vào Case đang mở của hạng mục lần này đã đạt, hạ mức về 0 —
 *      nhưng KHÔNG tự đóng case. Một lần đạt chưa chứng minh vấn đề đã hết.
 *   2. Với môn dưới kỳ vọng: nếu hạng mục ĐÃ CÓ Case đang mở thì thêm một mốc vào chính Case
 *      đó và gắn tín hiệu vào nó — "không mặc định thêm Case/phương án mới". Nếu chưa có
 *      Case nào thì ghi một TÍN HIỆU CHỜ XÁC MINH, giao cho giáo viên bộ môn, hạn ba ngày.

 * Case đã ĐÓNG mà trượt lại cũng chỉ ra tín hiệu: mở Case mới nối vào Case cũ là một quyết
 * định có chủ đích của người dạy, không phải phản xạ của máy.
 */
const tuanKetThucLuot = (attempt: any): string | null => (attempt.planned_period_id
  ? (db().prepare('SELECT week_end FROM report_periods WHERE id = ?').get(attempt.planned_period_id) as any)?.week_end ?? null : null);
/** Case đang mở của HV trong lộ trình của lượt. */
const caseDangMo = (attempt: any): any[] => db().prepare(
  `SELECT * FROM sos_cases
        WHERE student_id = ? AND COALESCE(cycle_id, 0) = ? AND status != 'done'`).all(attempt.student_id, attempt.cycle_id ?? 0) as any[];
const caseTheoId = (id: number): any => db().prepare('SELECT * FROM sos_cases WHERE id = ?').get(id);

/**
 * HẠNG MỤC ĐÃ ĐẠT LẦN NÀY: ghi mốc "đã đạt kỳ vọng" và hạ mức, nhưng KHÔNG tự đóng case.
 *
 * Một lần đạt chưa chứng minh vấn đề đã hết, và đóng hộ người ta thì mất luôn cơ hội ghi
 * lại phương án nào đã ăn thua. Người có thẩm quyền chốt kết quả, máy chỉ đưa tin.
 * Trả các Case đang mở cùng lộ trình (nơi gọi dùng tiếp cho môn dưới kỳ vọng).
 * `chiCaseMtCu`: chỉ Case đang theo một MT SỐ NHỎ HƠN lượt này (MT lịch sử nhập bù không ghi "đạt" vào Case của MT mới hơn).
 */
function ghiMocDaDat(p: Principal, attempt: any, result: AttemptResult, failing: readonly string[], entry: EntryBands, detectedAt: string, chiCaseMtCu = false): any[] {
  const conn = db();
  const mtCu = chiCaseMtCu ? new Set((conn.prepare('SELECT id FROM assessment_attempts WHERE cycle_id = ? AND attempt_no < ?')
    .all(attempt.cycle_id ?? 0, attempt.attempt_no) as any[]).map((r) => r.id as number)) : null;
  const failingCats = new Set(failing.map((sk) => categoryOf(sk)).filter(Boolean) as string[]);
  const boMon = boMonDaBo(result.boQua);   // D7: Case môn đã bỏ còn mở không xét "đã đạt" — bài môn đó không còn là căn cứ
  const openHere = caseDangMo(attempt);
  for (const c of openHere) {
    if (!c.category || failingCats.has(c.category) || boMon.has(c.category) || (mtCu && !mtCu.has(c.attempt_id))) continue;
    const cat = c.category as CaseCategory;
    const band = entry[cat as EntrySkill] ?? null;
    if (band === null || result.expectation === null) continue;
    addMilestone({
      caseId: c.id, kind: 'passed', attemptId: attempt.id, attemptNo: attempt.attempt_no,
      band, expectation: result.expectation, sosLevel: result.sosLevel,
      occurredOn: detectedAt, createdBy: p.userId,
      dedupKey: `mt:${attempt.id}:${c.id}:passed`,
    });
    paSangKetQuaCuoi([c.id], detectedAt, p.userId);   // OV-13a (A): kỹ năng đạt ở lượt sau → PA quy chế sang "Kết quả cuối"
    if (c.sos_level !== 0) {
      conn.prepare('UPDATE sos_cases SET sos_level = 0, updated_at = ? WHERE id = ?').run(nowIso(), c.id);
      recordChange(c.id, 'sos_level', String(c.sos_level), '0', p.userId);
    }
  }
  return openHere;
}

/** `diem`: điểm để xét khi không phải mọi ô của lượt (N484 ③: bỏ ô chấm bù). */
export function raiseSignalsForResult(p: Principal, attempt: any, result: AttemptResult, diem?: ReturnType<typeof scoresOf>) {
  /* N169 (PTA chốt): lượt Mock đã chụp lúc deploy, W1 / W2 chưa đổi → xét SOS (mức, kỹ năng trượt, Phối hợp, Case / PA, "đã đạt") theo W tròn cũ (`ketQuaWCu`). */
  const wCu = isFastTrackMock(attempt, scoringModeOf(attempt)) ? ketQuaWCu(attempt, result, diem) : null;
  if (wCu) result = wCu.result;
  /* OV-9: em KCK dưới kỳ vọng không có mức SOS (`sosLevel` null) nhưng vẫn mở Case nhẹ — `kck` đi suốt hàm. */
  const kck = result.kckDuoi;
  if (result.sosLevel === null && !kck) {
    /* OV-13a: lượt không còn điểm dưới kỳ vọng nào để xét (xoá hết điểm) — Case tạm của lượt xoá theo. */
    if (isFastTrackMock(attempt, scoringModeOf(attempt))) {
      const k = keHoachCaseTam(attempt, []);
      if (k.coViec && !diem && result.overall === null) henVeTam(attempt.id);
      xoaCaseTamThua(p.userId, attempt.id, attempt.student_id, k.xoa);
    }
    return null;
  }
  if (khongKyVong(attempt)) return null;   // MT0: SOS chỉ hiển thị (T5); MT thêm không SOS (Đợt 44) — không tín hiệu / Case / PA / Phối hợp / thông báo
  if (loTrinhDaDong(attempt.cycle_id)) return null;   // N182: lộ trình đã kết thúc — điểm nhập muộn không sinh Case / PA
  const conn = db();
  /*
   * PR-S3F #3 → OV-9: lộ trình HIỆN TẠI của em có dấu KCK (`kckCuaLuot` trong `resultOf`) thì lượt — kể cả lượt đã có điểm một phần — không sinh
   * SOS / PA quy chế / Phối hợp / chuông mới: kỹ năng dưới kỳ vọng chỉ mở Case nhẹ (`kck`). Lịch sử đã có giữ nguyên.
   */
  /*
   * PR-MT (M4, M-14, K5-15): MT LỊCH SỬ chỉ sinh Case / PA quy chế / Phối hợp / thông báo khi tuần thi nằm trong 4 tuần trước ngày tạo
   * lượt. Chặn ĐÚNG MỘT CHỖ ở đầu hàm — không để tín hiệu `pending` rơi vào nhánh "silent" bên dưới.
   */
  const lichSu = !!attempt.lich_su;
  const ngoaiCuaSo = lichSu && !luotSinhViec({
    lich_su: 1, created_at: ngayTaoLuot(attempt.created_at),
    tuanKetThuc: tuanKetThucLuot(attempt),
  });
  const rows = wCu?.rows ?? diem ?? scoresOf(attempt.id);   // TOC-PUT: điểm đã nhớ trong request (cùng bảng, cùng dòng); N169: W1 = W2 = W cũ
  const entry: EntryBands = {};
  for (const r of rows) entry[r.skill as EntrySkill] = r.band;
  const failing = failingEntrySkills(result.expectation, entry, result.boQua);   // D7: trừ môn đã bỏ (`boMonDaBo` trong danh sách bỏ của lượt)
  /*
   * MT-LS-DAT-CASE (Việc để sau #860): MT lịch sử NGOÀI cửa sổ vẫn ghi mốc "đã đạt" vào Case đang mở của MT CŨ HƠN (như MT thường — Mock FT chỉ khi
   * lượt đã chốt), nhưng KHÔNG gì khác: không tín hiệu / Case / PA / Phối hợp / chuông mới (UA-19).
   */
  /* RA-2511: em đã Kết thúc học — sửa điểm MT cũ thành trượt không sinh Case / PA quy chế / Phối hợp / hạn / chuông mới (như tín hiệu đã thu hồi
     không mở lại, `raiseSignal`); chỉ ghi mốc "đã đạt" như MT lịch sử ngoài cửa sổ. */
  /* N203 #1: em Tạm dừng (Lưu trữ đã đóng Case, `dongViecLuuTru`) cũng không sinh Case mới từ điểm nhập muộn. */
  const daKetThuc = attempt.em_status === 'finished' || attempt.em_status === 'inactive';   // `refreshOutcome` nạp kèm lượt (một câu)
  if (ngoaiCuaSo || daKetThuc) {
    if (result.chot || !isFastTrackMock(attempt, scoringModeOf(attempt))) ghiMocDaDat(p, attempt, result, failing, entry, demoToday(), true);
    return null;
  }

  /* N539 ①: HV đã nghỉ rồi quay lại — ô điểm cũ không sinh Case; lượt chỉ còn ô cũ dưới kỳ vọng thì cũng không Phối hợp. Chỉ chặn sinh mới: Case đang mở, bước SOS đang chờ thì đi theo điểm như thường. */
  let giuBuoc = false;
  const cu = oDiemTruocQuayLai(attempt, failing), failingMoi = failing.filter((s) => !cu.has(s));

  /*
   * NGÀY PHÁT HIỆN = thứ Hai của TUẦN THI. Đây là ngày NGHIỆP VỤ của kết quả.
   * Nó KHÁC ngày ghi nhận tín hiệu (hôm nay) — và hạn ba ngày đếm từ ngày ghi nhận, không
   * từ ngày này, để điểm nhập muộn không làm giáo viên quá hạn ngay lúc điểm vừa công bố.
   */
  /* Q7: MT lịch sử trong cửa sổ → phát hiện HÔM NAY (thứ Hai tuần thi đã qua lâu thì hạn 3 ngày quá hạn ngay lúc nhập). */
  const detectedAt = lichSu ? demoToday() : weekStartOf(attempt) ?? demoToday();

  /*
   * OV-1c → OV-13a (chủ SP 15/10, Q2): Mock FT CHƯA CHỐT = "SOS tạm thời" — không tín hiệu chờ, PA, Phối hợp, hạn, chuông; ô dưới kỳ vọng có điểm +
   * nhận xét thì có CASE TẠM ("Chờ chốt SOS", hiện + sửa được). Lần xét đầu tiên lượt chốt (cùng giao dịch với thao tác làm lượt chốt) chạy phần dưới:
   * Case tạm thành Case thật (hạn xác nhận từ ngày chốt) hoặc xoá hẳn (Overall đạt / kỹ năng hết dưới). N541 (chủ SP 29/12): lượt đã chốt mà HẾT CHỐT vì
   * bất kỳ lý do nào → việc SOS chưa ai ghi rút ngay, Case chưa ai đụng về tạm (`veTamSos`); chốt lại đi qua nhánh "tín hiệu đã nối" nên không Case trùng.
   */
  if (isFastTrackMock(attempt, scoringModeOf(attempt))) {
    if (!result.chot) {
      dongBoCaseTam(p.userId, attempt, result, failingMoi, entry, detectedAt, !diem);   // `diem`: xét bỏ ô chấm bù (N484 ③), "chưa chốt" đó không phải lượt hết chốt
      return null;
    }
    const { xoa: thua, coViec } = keHoachCaseTam(attempt, failingMoi);
    if (cu.size) tinTheoMuc(attempt.id, result.sosLevel);   // kỹ năng khác: `raiseSignal` ở vòng dưới ghi mức
    giuBuoc = coViec;
    xoaCaseTamThua(p.userId, attempt.id, attempt.student_id, thua);
    if (thua.length) goBuocKhoiThe(attempt.id);   // Đợt 41b: kỹ năng đang chờ Head duyệt bỏ mà nay đạt
  }

  /*
   * PHỐI HỢP SOS (rulebook v3, P01–P03) — CHỈ Mock Test FT. Đồng bộ TRƯỚC các lối thoát sớm bên dưới: SOS hết (mức 0) cũng phải tự bỏ những việc
   * điền sẵn chưa làm (P03). Điểm sửa qua sửa lại thì việc theo mức SOS thật; việc đã xong không bao giờ bị xoá.
   */
  if (isFastTrackMock(attempt, scoringModeOf(attempt))) {
    syncSosCoordination(attempt, kck || (cu.size && !failingMoi.length && !giuBuoc) ? 0 : result.sosLevel);   // OV-9: KCK = không Phối hợp
    if (result.complete && (kck || result.sosLevel === 0)) dongViecLuotCu(attempt);   // N331: MT mới đủ điểm, không SOS → việc MT cũ "Thay bởi MTn"
  }

  const openHere = ghiMocDaDat(p, attempt, result, failing, entry, detectedAt);

  /* OV-1c: còn kỹ năng dưới kỳ vọng mà mức 0 = Overall ≥ kỳ vọng → xoá SOS của chính lượt này. */
  if (result.sosLevel === 0 && failing.length) xoaSosOverallDat(p.userId, attempt, result, failing);
  if (result.sosLevel === 0 || !failingMoi.length) {
    if (openHere.some((c) => c.chon_sos)) chinhKyNangCho(p.userId, attempt.student_id);
    return null;
  }

  /*
   * RULEBOOK v3 (21/09/2026 tối, S01): CHỈ lượt Mock Test FAST TRACK mới TỰ TẠO Case cho kỹ năng trượt mà chưa có Case đang mở. Lớp thường
   * (Progress/Final, chấm theo tỷ lệ) giữ nguyên mô hình tín hiệu cũ — Q-V3-1. Đây là cái công tắc duy nhất giữa hai mô hình.
   */
  const autoCases = isFastTrackMock(attempt, scoringModeOf(attempt));
  const followUntil = followUntilAfter(attempt);
  /* Đợt 41b (N479): GVCN chưa chọn → Case đứng ở dạng tạm (`chon_sos = 'cho'`), PA quy chế, hạn, tin sang lúc mở tuyến (`moKyNang`). Kỹ năng tụt sau khi đã mở: sinh thẳng. */
  const cho = autoCases && !kck && choChon(attempt.id), giuCho: number[] = [];

  const raised: { skill: string; signalId: number; linkedCaseId: number | null }[] = [];
  const coViec = new Set<number>();   // N503 2a: Case vừa sinh việc Mô tả Case / Chọn PA ở lượt này
  let paQC: any[] | null = null;   // PA quy chế của mọi Case đang mở — một câu cho cả vòng, đọc lại khi vòng này vừa ghi PA
  for (const skill of failingMoi) {
    const category = categoryOf(skill);
    if (!category) continue;
    const band = (wCu ? scoresOf(attempt.id).find((r) => r.skill === skill)?.band : entry[skill]) ?? null;   // N169: tín hiệu ghi band thật của ô

    /*
     * CASE ĐANG MỞ CHO HẠNG MỤC NÀY thì tín hiệu về thẳng Case đó — không mở Case thứ hai,
     * không sinh phương án. Vấn đề vẫn là vấn đề cũ; cái mới chỉ là một bằng chứng nữa.
     */
    let open = openHere.find((c) => c.category === category) ?? null;
    const signal = raiseSignal({
      actorUserId: p.userId,
      studentId: attempt.student_id, cycleId: attempt.cycle_id ?? null,
      attemptId: attempt.id, classId: attempt.class_id ?? null,
      skill, category,
      band, expectation: result.expectation, sosLevel: result.sosLevel,
      detectedOn: detectedAt,
      /* Mock FT: tín hiệu được gắn NGAY vào một Case, nên không có gì để "xác minh" — không báo. */
      silent: autoCases,
    });

    /*
     * TÍN HIỆU ĐÃ NỐI VÀO MỘT CASE rồi (kể cả Case đó nay đã ĐÓNG — `Không cần theo dõi`, hay chốt kết quả thường) thì KHÔNG tạo Case mới cho chính
     * lượt này: chạy lặp (lưu lại điểm, nhập kỹ năng khác, chấm lại) không được đảo quyết định của GVBM. Case chỉ được tạo lại khi tín hiệu được MỞ LẠI
     * (bị thu hồi rồi trượt lại — `raiseSignal` xoá `case_id`), hoặc ở MỘT LƯỢT SAU (tín hiệu của lượt đó là dòng khác).
     */
    const alreadyLinked = tinHieuDaCoCase(signal);   // VIEC-SAU-LOGIC: kể cả Case đã bị người dùng xoá
    /* OV-13a: Case tạm của chính lượt này → lượt vừa chốt dưới kỳ vọng: thành Case thật ("Chờ xác nhận PA", hạn từ hôm nay). */
    if (open?.tam && autoCases && !cho && (kck || !open.chon_sos)) { chotCaseTam(p.userId, open, attempt, result.sosLevel, kck); open.tam = 0; paQC = null; coViec.add(open.id); }
    if (!open && autoCases && !alreadyLinked) {
      open = taoCaseTuDong(p, {
        attempt, category, skill, sosLevel: result.sosLevel, detectedAt, band, expectation: result.expectation, signalId: signal.id, kck, ...(cho ? { tam: true, choGvcn: true } : {}),
      });
      openHere.push(open); paQC = null; if (cho) giuCho.push(open.id); else if (!open.moLai) coViec.add(open.id);
    } else if (open && !(alreadyLinked && signal.case_id == null)) {   // Case của lượt này đã xoá: không ghi lượt này vào Case khác
      /*
       * TÍN HIỆU ĐÃ NỐI VÀO CHÍNH CASE NÀY (chạy lặp: lưu lại điểm, nhập thêm kỹ năng khác, chấm lại) thì KHÔNG ghi thêm mốc "Trượt lại" — lượt
       * này vừa mở hoặc đã được ghi vào Case rồi. Chỉ mức SOS của cả lượt là có thể đổi, và chỉ khi Case còn đang theo lượt này.
       */
      const already = signal.status === 'linked' && signal.case_id === open.id;
      if (already) {
        if (!kck && open.attempt_id === attempt.id) {
          /* N331 E: GV đã chọn PA rồi sửa điểm làm quy chế nặng lên → hỏi lại, hạn từ hôm nay. */
          const doiMuc = open.sos_level !== result.sosLevel;
          if (autoCases && !open.kck && !cho && !open.chon_sos && hoiLaiPa({ caseId: open.id, attempt, category, sosLevel: result.sosLevel }, doiMuc, paQC ??= paQuyCheCua(openHere.map((c) => c.id)))) { datHanXacNhan(open, result.sosLevel); paQC = null; coViec.add(open.id); }
          if (doiMuc) {
            conn.prepare('UPDATE sos_cases SET sos_level = ?, updated_at = ? WHERE id = ?').run(result.sosLevel, nowIso(), open.id);
            recordChange(open.id, 'sos_level', String(open.sos_level), String(result.sosLevel), p.userId);
          }
        }
      } else {
        addMilestone({
          caseId: open.id, kind: 'repeat', attemptId: attempt.id, attemptNo: attempt.attempt_no,
          band, expectation: result.expectation, sosLevel: result.sosLevel,
          occurredOn: detectedAt, createdBy: p.userId,
          dedupKey: `mt:${attempt.id}:${open.id}:repeat`,
        });
        conn
          .prepare(
            `UPDATE sos_cases SET attempt_id = ?, sos_level = ?,
                    follow_until = COALESCE(?, follow_until), updated_at = ? WHERE id = ?`,
          )
          .run(attempt.id, kck ? open.sos_level : result.sosLevel, followUntil, nowIso(), open.id);   // OV-9: lượt KCK không đổi mức SOS của Case
        /* OV-12c: Case theo lượt mới → nguyên nhân = nhận xét + nhóm của ô lượt mới (lượt cũ giữ nhận xét của nó — `nguyenNhanTheoLuot`). */
        if (autoCases) dongBoNguyenNhanMt({ caseIds: [open.id] });
        if (!kck && open.sos_level !== result.sosLevel) {
          recordChange(open.id, 'sos_level', String(open.sos_level), String(result.sosLevel), p.userId);
        }
        /* OV-9: Case nhẹ (KCK) mà lượt sau trượt theo luật SOS thường (đã bỏ KCK) → thành Case SOS: hạn xác nhận + PA quy chế chờ xác nhận. */
        if (autoCases && open.kck && !kck) {
          conn.prepare('UPDATE sos_cases SET kck = 0, updated_at = ? WHERE id = ?').run(nowIso(), open.id);
          recordChange(open.id, 'kck', '1', '0', p.userId);
          open.kck = 0;
        }
        /*
         * N331 (thay PR-SOS Q6): mỗi MT mới còn SOS → một PA quy chế chờ theo hàng lượt này để GV Chọn PA, kể cả khi Case chưa mô tả (việc vẫn là Mô tả Case
         * trước) hay PA đang chạy trùng loại. PA cũ chạy tiếp tới lúc GV chọn. MT trước chưa chọn → vẫn MỘT PA chờ, đi theo lượt mới; hạn tính lại từ hôm nay.
         */
        if (autoCases && !kck && !cho) {
          taoPaChoChon({ caseId: open.id, attempt, category, sosLevel: result.sosLevel }); paQC = null;
          datHanXacNhan(open, result.sosLevel); coViec.add(open.id);
        }
        /* Gắn thẳng, không qua tay người: Case này đã có người phụ trách và đang chạy. */
        if (signal.status === 'pending') {
          conn
            .prepare(
              `UPDATE case_signals SET status = 'linked', case_id = ?, resolved_by = ?, resolved_at = ?,
                      resolution_note = ?, updated_at = ? WHERE id = ?`,
            )
            .run(open.id, p.userId, nowIso(),
                 'Nối vào Case đang mở của hạng mục này — cùng một vấn đề, thêm một bằng chứng.',
                 nowIso(), signal.id);
        }
      }
      if (cho) giuCho.push(open.id);
    }
    raised.push({ skill, signalId: signal.id, linkedCaseId: open?.id ?? null });
  }

  /* Mức SOS của cả lượt có thể đã đổi: gợi ý điền sẵn CHƯA xác nhận đi theo mức mới nhất (đặc tả §4). Cái đã xác nhận không bị đụng. */
  datCho(attempt.id, giuCho);
  /* Kỹ năng chờ chọn ở MT trước mà lượt này không còn dưới, hoặc lượt này không hỏi (KCK, mốc không có bước): SAU vòng trên, Case lượt này nhận thì đã theo lượt này. */
  if (openHere.some((c) => c.chon_sos && (!cho || !giuCho.includes(c.id)))) chinhKyNangCho(p.userId, attempt.student_id);
  if (autoCases && !kck) {
    docTruocGhi([() => resyncUnconfirmedPresets(attempt, result.sosLevel), () => lopVaEmCua(attempt.id), ...docChoBaoGvcn(attempt), () => coViec.size && docChuCase(attempt, [...coViec])]);   // Đợt 21
    resyncUnconfirmedPresets(attempt, result.sosLevel);
  }

  if (raised.length) {
    ghiHanhTrinh({
      studentId: attempt.student_id, cycleId: attempt.cycle_id,
      eventType: 'mock_result', eventDate: detectedAt,
      title: `MT${attempt.attempt_no}: ${kck ? DUOI_KY_VONG_KCK : SOS_LABEL[result.sosLevel!]}`,
      detail: [
        result.overall !== null ? `Overall ${fmtBand(result.overall)}` : null,
        `kỳ vọng ${result.expectation ?? O_TRONG}`,
        failing.map((s) => ENTRY_SKILL_LABEL[s]).join(', '),
        result.provisional ? `mới có ${result.scoredRequired}/${result.required.length} kỹ năng` : null,
      ].filter(Boolean).join(' · '),
      refTable: 'assessment_attempts', refId: attempt.id, createdBy: p.userId,
      dedupKey: `mock_result:${attempt.id}`,
    });
    if (!kck) {   // OV-9: Case nhẹ không chuông SOS
      if (coViec.size) baoChuCase(attempt, [...coViec], p.userId);   // trước `notifyTeachers`: câu đọc còn dùng được bản đọc trước
      notifyTeachers(attempt, result.sosLevel!);
    }
    ghiNhatKy({ actorUserId: p.userId, action: 'signal.raised', entityType: 'assessment_attempt',
      entityId: attempt.id, entityLabel: `MT${attempt.attempt_no} ${kck ? 'KCK' : `SOS ${result.sosLevel}`}`,
      after: { level: result.sosLevel, skills: failing, signals: raised.length } });
  }
  return raised;
}

/**
 * Case TỰ TẠO chưa có PA được xác nhận (OV-1c → OV-12c, chủ SP 14/10): chính lượt `attemptSql` mở (mốc `opened`), không thẻ "Không cần theo
 * dõi" chờ duyệt, không tệp (của Case hay PA — xoá không để mất bằng chứng), mọi PA còn sống là PA quy chế máy gán chưa ghi gì (chưa xác nhận, chưa PA GV thêm). Nguyên nhân KHÔNG còn là dấu
 * "đã đụng" — Case MT có nguyên nhân từ nhận xét ngay khi ra đời. `sc` là bí danh `sos_cases`. Dùng cho xoá SOS (em đạt lại → xoá hẳn).
 * Migrate `prOv1c` giữ luật cũ (`CASE_CHUA_DUNG_OV1C`, có điều kiện chưa nguyên nhân) — chạy lại không đổi kết quả đã ra.
 */
export const CASE_CHUA_DUNG = (sc = 'sc', attemptSql = '?') => `(${sc}.status != 'done'
  AND EXISTS (SELECT 1 FROM case_milestones m_o WHERE m_o.case_id = ${sc}.id AND m_o.kind = 'opened' AND m_o.attempt_id = ${attemptSql})
  AND NOT ${CO_THE_KHONG_THEO_DOI(sc)}
  AND NOT EXISTS (SELECT 1 FROM attachments t_o WHERE (t_o.owner_type = 'sos_case' AND t_o.owner_id = ${sc}.id)
    OR (t_o.owner_type = 'case_intervention' AND t_o.owner_id IN (SELECT iv_t.id FROM case_interventions iv_t WHERE iv_t.case_id = ${sc}.id)))
  AND NOT EXISTS (SELECT 1 FROM case_interventions iv_o WHERE iv_o.case_id = ${sc}.id AND iv_o.status != 'cancelled' AND NOT ${PA_QUY_CHE_CHUA_GHI('iv_o')}))`;
/** Luật OV-1c nguyên bản (thêm "chưa nguyên nhân") — chỉ cho migrate `prOv1c`. */
export const CASE_CHUA_DUNG_OV1C = (sc = 'sc', attemptSql = '?') => `(${CASE_CHUA_DUNG(sc, attemptSql)}
  AND NOT EXISTS (SELECT 1 FROM case_issues ci_o WHERE ci_o.case_id = ${sc}.id AND ci_o.role = 'primary'))`;

/** Case đang mở của các kỹ năng `failing` đang theo lượt này (`attempt_id`, nối tín hiệu của lượt — CHỈ ĐỌC): `dong` = chưa ai đụng, `giu` = đã có người làm. */
export function caseXoaSos(attemptId: number, failing: readonly string[], dieuKien = CASE_CHUA_DUNG): { dong: number[]; giu: number[] } {
  const cats = [...new Set(failing.map((k) => categoryOf(k)).filter(Boolean))] as string[];
  if (!cats.length) return { dong: [], giu: [] };
  const ds = db().prepare(
    `SELECT DISTINCT sc.id, ${dieuKien('sc', '?')} AS chua_dung FROM case_signals g JOIN sos_cases sc ON sc.id = g.case_id
      WHERE g.attempt_id = ? AND g.status = 'linked' AND sc.status != 'done' AND sc.attempt_id = g.attempt_id
        AND sc.category IN (${cats.map(() => '?').join(',')}) ORDER BY sc.id`,
  ).all(attemptId, attemptId, ...cats) as { id: number; chua_dung: number }[];
  return { dong: ds.filter((c) => c.chua_dung).map((c) => c.id), giu: ds.filter((c) => !c.chua_dung).map((c) => c.id) };
}

/**
 * XOÁ SOS (OV-1c, đặc tả 3.2.3): lượt đã chốt có Case, rồi kỹ năng dời có điểm và Overall thành ≥ kỳ vọng. Case của các kỹ năng còn dưới
 * kỳ vọng nối với lượt này: OV-12c (chủ SP 14/10) chưa có PA được xác nhận → XOÁ HẲN (thu hồi tín hiệu trước; trượt lại thì tín hiệu mở lại,
 * sinh Case mới; GV muốn theo dõi thì + Case tay); đã có PA được xác nhận / GV thêm → GIỮ, ghi mốc "Overall đã đạt" để GV tự đóng. Phối hợp còn
 * chờ do `syncSosCoordination(…, 0)` bỏ. Chạy lặp vô hại. Gọi trong giao dịch của nơi gọi (`refreshOutcome`, migrate).
 * `luatOv1c`: migrate `prOv1c` chạy lại — luật cũ (chưa nguyên nhân mới là "chưa đụng") và ĐÓNG "Overall đạt" thay xoá.
 */
export function xoaSosOverallDat(actor: number | null, attempt: any, result: AttemptResult, failing: readonly string[], luatOv1c = false) {
  const conn = db();
  const { dong, giu } = caseXoaSos(attempt.id, failing, luatOv1c ? CASE_CHUA_DUNG_OV1C : CASE_CHUA_DUNG);
  const on = demoToday();
  const boRac = new Set<number>();
  if (dong.length) {
    conn.prepare(
      `UPDATE case_signals SET status = 'withdrawn', withdrawn_reason = ?, updated_at = ?
        WHERE attempt_id = ? AND status = 'linked' AND case_id IN (${dong.map(() => '?').join(',')})`,
    ).run(SYSTEM_CLOSE_REASON_LABEL.overall_dat, nowIso(), attempt.id, ...dong);
    if (luatOv1c) closeCasesBySystem({ actorUserId: actor, studentId: attempt.student_id, reason: 'overall_dat', on, caseIds: dong });
    else for (const id of dong) {
      /* N271 f: Case tạm có PA → giữ; không PA → Thùng rác (Khôi phục được). */
      if (tamCua(id)) { if (!giuCaseTamDaLam(actor, id, attempt, `Overall ${fmtBand(result.overall)} ≥ kỳ vọng ${fmtBand(result.expectation)}`)) boCaseTamVaoThungRac(id); continue; }
      xoaCaseHeThong(conn, id, actor, `${SYSTEM_CLOSE_REASON_LABEL.overall_dat} — HV đạt lại, Case chưa có PA được xác nhận`);
    }
  }
  if (!luatOv1c && giu.length) {
    rutPaChoCuaLuot(giu, attempt.id);   // N331: hết SOS khi GV chưa chọn PA
    paSangKetQuaCuoi(giu, on, actor);   // OV-13a (A): Overall đạt mà Case đã có PA → PA quy chế sang "Kết quả cuối" → Hoàn thành được
    /* N271 f: Case tạm có PA → Case thường + mốc (`giuCaseTamDaLam`); không PA → Thùng rác. Còn tạm = điểm mới nhập dần (nhập nốt thì Overall đạt), không phải sửa điểm: không theo N406 ④. */
    for (const r of conn.prepare(`SELECT id FROM sos_cases WHERE tam = 1 AND id IN (${giu.map(() => '?').join(',')})`).all(...giu) as any[]) {
      if (!giuCaseTamDaLam(actor, r.id, attempt, `Overall ${fmtBand(result.overall)} ≥ kỳ vọng ${fmtBand(result.expectation)}`)) { boCaseTamVaoThungRac(r.id); boRac.add(r.id); }
    }
  }
  for (const id of giu) {
    if (boRac.has(id)) continue;
    addMilestone({
      caseId: id, kind: 'overall_dat', attemptId: attempt.id, attemptNo: attempt.attempt_no, band: result.overall, expectation: result.expectation,
      occurredOn: on, note: `Overall ${fmtBand(result.overall)} ≥ kỳ vọng ${fmtBand(result.expectation)} — GV xem và tự đóng Case`, createdBy: actor,
      dedupKey: `mt:${attempt.id}:${id}:overall_dat`,
    });
  }
  return { dong, giu };
}

/** Hạn Mô tả Case / Chọn PA tính từ hôm nay theo mức SOS của lượt. */
export const datHanXacNhan = (c: any, sosLevel: number | null) =>
  db().prepare('UPDATE sos_cases SET han_xac_nhan = ? WHERE id = ?').run(hanXacNhan(demoToday(), { sosLevel, urgency: c.urgency }), c.id);

const tamCua = (id: number) => !!(db().prepare('SELECT tam FROM sos_cases WHERE id = ?').get(id) as any)?.tam;

function recordChange(caseId: number, field: string, oldValue: string | null, newValue: string | null, actor: number | null) {
  db()
    .prepare(
      `INSERT INTO sos_case_history (case_id, field, old_value, new_value, actor_user_id, created_at)
       VALUES (?,?,?,?,?,?)`,
    )
    .run(caseId, field, oldValue, newValue, actor, nowIso());
}

/**
 * CASE TỰ TẠO TỪ SOS (S01, S4-1) — mỗi kỹ năng trượt một Case, W1/W2 tách (S02 — `failing` đã là kết quả của luật hai tầng nên không bao giờ
 * có case "Writing tổng"). Case đã ĐÓNG mà trượt lại thì `upsertCategoryCase` mở Case mới NỐI vào Case cũ. Case mới có PA theo quy chế
 * CHỜ XÁC NHẬN (Q28-3) + hạn xác nhận 5 ngày (SOS 3: 3 ngày — `hanXacNhan`) tính từ NGÀY CASE RA ĐỜI (không phải tuần thi — K5 §4 #6).
 * Tách hàm (Q15) để PR-LT2a gọi lại với PA Bổ trợ — không đổi luật FT. Trả dòng `sos_cases`.
 * PR-LT2a: `pa: 'bo_tro'` = Giữa khoá lớp thường — PA Bổ trợ thay PA quy chế, tên `[Giữa khoá] G+V không đạt`, không nhãn SOS (`sosLevel` null).
 */
export function taoCaseTuDong(p: Principal, x: {
  attempt: any; category: CaseCategory; skill: string; sosLevel: number | null; detectedAt: string;
  band: number | null; expectation: number | null; signalId: number;
  pa?: 'quy_che' | 'bo_tro';
  /** OV-9: em KCK — Case NHẸ: không PA (quy chế / bổ trợ), không hạn xác nhận; GV vẫn xác nhận nguyên nhân (không hạn), tự thêm PA nếu cần. */
  kck?: boolean;
  /** OV-13a (Q2): Case TẠM của lượt chưa chốt — chỉ Case + nguyên nhân từ ô; không hạn / PA / chuông / hành trình (lúc chốt: `chotCaseTam`). */
  tam?: boolean;
  /** Đợt 41b: lượt ĐÃ chốt, Case tạm vì chờ GVCN chọn kỹ năng. */
  choGvcn?: boolean;
}): any {
  const conn = db();
  const { attempt } = x;
  const up = upsertCategoryCase(p, attempt, x.category, x.skill, x.sosLevel, x.detectedAt);
  const boTro = x.pa === 'bo_tro';
  /* PR-BV: Case mở lại sau khi nhập lại điểm — giữ hạn, mốc, PA cũ; chỉ nối tín hiệu vừa mở lại vào đúng Case đó. */
  if (up.kind === 'reopened') {
    conn.prepare(`UPDATE case_signals SET status = 'linked', case_id = ?, resolved_at = ?, resolution_note = ?, updated_at = ? WHERE id = ?`)
      .run(up.id, nowIso(), 'Nhập lại điểm sau khi xoá — mở lại Case cũ.', nowIso(), x.signalId);
    const lai = conn.prepare('SELECT * FROM sos_cases WHERE id = ?').get(up.id) as any;
    if (!lai.tam) {
      /* Đợt 87: lúc đóng, tin chưa đọc đã gỡ (`retireCaseForCorrectedScore`) → còn việc của GV thì báo lại; người còn tin cũ (đã đọc) thì không. */
      if (!boTro) traChuCase([up.id], p.userId);
      else if (lai.owner_user_id && conn.prepare(`SELECT 1 FROM sos_cases sc WHERE sc.id = ? AND ${CHO_GV_LAM('sc')} AND NOT EXISTS (SELECT 1 FROM notifications n WHERE n.dedup_key = 'sos-case:' || sc.id)`).get(up.id)) {
        const ct = chuongTrinhCuaLop(attempt.class_id), tenDot = tenBaiLop(attempt.class_id, 'progress', null) || 'Progress Test';
        baoXacNhanCase({ caseId: up.id, studentId: attempt.student_id, skillLabel: labelOf({ skill: x.skill, programme_code: ct }), ownerUserId: lai.owner_user_id, tenDot, hanXacNhan: lai.han_xac_nhan,
          ten: tenCaseThuong({ dot: 'progress', tenBai: tenDot, giua: `${tenMonNgan(ct, x.skill)} không đạt`, sos: x.sosLevel }) });
      }
      return { ...lai, moLai: true };
    }
    /* N406 ④: Case tạm đã rút nay mở lại — lượt đã chốt thì thành Case thật; còn tạm thì người phụ trách + mô tả theo hiện tại. */
    if (!x.tam) chotCaseTam(p.userId, lai, attempt, x.sosLevel, !!x.kck);
    else {
      conn.prepare('UPDATE sos_cases SET kck = ? WHERE id = ?').run(x.kck ? 1 : 0, up.id);
      chuCaseTamTheoLop({ studentIds: [attempt.student_id], actorId: p.userId, luc: nowIso() });
      dongBoNguyenNhanMt({ caseIds: [up.id] });
    }
    return caseTheoId(up.id);
  }
  if (x.tam) {
    conn.prepare('UPDATE sos_cases SET tam = 1, han_xac_nhan = NULL, kck = ?, updated_at = ? WHERE id = ?').run(x.kck ? 1 : 0, nowIso(), up.id);
    /* Đợt 21: các câu đọc cần tới id Case vừa có (và mốc quy chế điền trước COMMIT) — một lượt mạng. */
    docTruocGhi([() => chuCaseTamTheoLop({ studentIds: [attempt.student_id], actorId: p.userId, luc: '' }), () => dongBoNguyenNhanMt({ caseIds: [up.id] }), () => caseTheoId(up.id), () => dienMocQuyChe({ studentIds: [attempt.student_id] })]);
    chuCaseTamTheoLop({ studentIds: [attempt.student_id], actorId: p.userId, luc: nowIso() });   // N271 d: lượt của lớp cũ → GV lớp đang học
    addMilestone({
      caseId: up.id, kind: 'opened', attemptId: attempt.id, attemptNo: attempt.attempt_no, band: x.band, expectation: x.expectation, sosLevel: x.sosLevel,
      occurredOn: x.detectedAt, note: x.choGvcn ? 'Case chờ GVCN chọn' : 'Case tạm — chờ chốt SOS (lượt chưa đủ điểm)', createdBy: p.userId, dedupKey: `mt:${attempt.id}:${up.id}:opened`,
    });
    dongBoNguyenNhanMt({ caseIds: [up.id] });
    conn.prepare(`UPDATE case_signals SET status = 'linked', case_id = ?, resolved_by = NULL, resolved_at = ?, resolution_note = ?, updated_at = ? WHERE id = ?`)
      .run(up.id, nowIso(), x.choGvcn ? 'Chờ GVCN chọn kỹ năng: chưa hạn, chưa PA.' : 'Case tạm — lượt Mock Test chưa chốt SOS: không hạn, không PA.', nowIso(), x.signalId);
    ghiNhatKy({ actorUserId: p.userId, action: 'case.tam', entityType: 'sos_case', entityId: up.id, entityLabel: x.skill, after: { attemptId: attempt.id, sosLevel: x.sosLevel } });
    return caseTheoId(up.id);
  }
  const han = x.kck ? null : hanXacNhan(demoToday(), { sosLevel: x.sosLevel, thuong: boTro });   // OV-12c: Progress 5 ngày cố định
  const ct = boTro ? (conn.prepare('SELECT programme_code FROM classes WHERE id = ?').get(attempt.class_id ?? 0) as any)?.programme_code ?? null : null;
  conn.prepare('UPDATE sos_cases SET han_xac_nhan = ?, kck = ? WHERE id = ?').run(han, x.kck ? 1 : 0, up.id);
  const taoPa = () => { if (!x.kck && !boTro) createPresetPlan({ caseId: up.id, attempt, category: x.category, sosLevel: x.sosLevel }); };
  docTruocGhi([() => caseTheoId(up.id), taoPa, () => chuCaseCua([up.id]), () => !boTro && dongBoNguyenNhanMt({ caseIds: [up.id] }), () => tenHvCua(attempt.student_id)]);   // Đợt 21
  const open = caseTheoId(up.id), tenGiua = (boTro && tenBaiLop(attempt.class_id, 'progress', null)) || 'Progress Test';
  addMilestone({
    caseId: up.id, kind: 'opened', attemptId: attempt.id, attemptNo: attempt.attempt_no,
    band: x.band, expectation: x.expectation, sosLevel: x.sosLevel,
    occurredOn: x.detectedAt, note: x.kck ? `${boTro ? tenGiua : 'Mock Test'}: HV KCK dưới kỳ vọng — Case nhẹ, không PA quy chế, không hạn`
      : boTro ? `${tenGiua} tự tạo Case` : 'SOS tự tạo Case từ kết quả Mock Test', createdBy: p.userId,
    dedupKey: `mt:${attempt.id}:${up.id}:opened`,
  });
  /* OV-9: Case nhẹ (KCK) — không PA tự sinh */
  if (boTro && !x.kck) taoPaBoTro(conn, { caseId: up.id, attempt, skill: x.skill, category: x.category, ct });
  else taoPa();
  /* OV-12c: Case MT ra đời đã có nguyên nhân = nhận xét + nhóm của ô → thẳng "Chờ xác nhận PA" (không việc / chuông / thẻ nguyên nhân). */
  if (!boTro) dongBoNguyenNhanMt({ caseIds: [up.id] });
  /* Dây nối SOS ↔ Case (Q-V3-2): tín hiệu `linked` — thu hồi khi sửa điểm (S08) dùng lại nguyên vẹn. Hạn xác nhận ở `sos_cases.han_xac_nhan`. */
  conn
    .prepare(
      `UPDATE case_signals SET status = 'linked', case_id = ?, resolved_by = NULL, resolved_at = ?,
              resolution_note = ?, updated_at = ? WHERE id = ?`,
    )
    .run(up.id, nowIso(), x.kck ? (boTro ? 'HV KCK dưới kỳ vọng — đã mở Case nhẹ (không PA Bổ trợ, không hạn), chờ GV xác nhận Case.'
        : 'HV KCK dưới kỳ vọng — đã mở Case nhẹ (không PA quy chế, không hạn), nguyên nhân từ nhận xét MT.')
      : boTro ? `${tenGiua} đã tự tạo Case và PA Bổ trợ cho môn này — chờ GV xác nhận Case.`
      : 'Mock Test có SOS đã tự tạo Case và PA theo quy chế cho kỹ năng này (nguyên nhân từ nhận xét MT) — chờ xác nhận PA.', nowIso(), x.signalId);
  announceAutoCase({
    caseId: up.id, studentId: attempt.student_id, cycleId: attempt.cycle_id ?? null, skillLabel: labelOf({ skill: x.skill, programme_code: ct }),
    attemptNo: attempt.attempt_no, sosLevel: x.sosLevel, ownerUserId: open.owner_user_id ?? null,
    ...(boTro ? { ten: tenCaseThuong({ dot: 'progress', tenBai: tenGiua, giua: `${tenMonNgan(ct, x.skill)} không đạt`, sos: x.sosLevel }), dot: 'giua-khoa' as const, tenDot: tenGiua } : {}),
    detectedOn: x.detectedAt, hanXacNhan: han, actorUserId: p.userId, kck: x.kck,
  });
  return open;
}

// ---------------------------------------------------------------- OV-13a (chủ SP 15/10, Q2): Case tạm khi lượt chưa chốt

/**
 * KẾ HOẠCH CASE TẠM của một lượt Mock FT — CHỈ ĐỌC. `tao` = kỹ năng dưới kỳ vọng mà ô có điểm + nhận xét, chưa có Case
 * đang mở cùng hạng mục, tín hiệu chưa nối Case nào (vd Case đã "Không cần theo dõi"). `xoa` = Case tạm của lượt mà kỹ năng không còn thế (đạt, xoá điểm,
 * bỏ nhận xét) — lượt chưa chốt; lượt đã chốt cũng dọn đúng tập này (Case tạm còn lại thành Case thật ở `chotCaseTam`).
 * `mucTin`: các mức SOS đang ghi ở tín hiệu còn hiệu lực, chỉ khi lượt đã có việc SOS hay Case thật (chưa có thì không màn nào đọc mức này, lúc chốt `raiseSignal` ghi lại), cùng câu.
 * `coViec` (N541): lượt đang mang việc của lượt đã chốt (bước chờ, thẻ xin bỏ, Case thật / chờ chọn) — hỏi trong cùng câu, lượt thường không thêm câu nào.
 */
export function keHoachCaseTam(attempt: { id: number; student_id: number; cycle_id?: number | null }, failing: readonly string[]): { tao: string[]; xoa: number[]; coViec: boolean; mucTin: (number | null)[] } {
  const conn = db();
  /* SOS-TAM-PA (Q1, chủ SP 11/11): ô dưới kỳ vọng CÓ ĐIỂM là đủ (không cần nhận xét) — GV ghi mô tả thẳng ở Case tạm. */
  const coDiem = new Set(scoresOf(attempt.id).filter((r) => r.band != null || r.raw_score != null).map((r) => r.skill as string));   // TOC-PUT: điểm đã nhớ trong request
  const muon = failing.filter((s) => coDiem.has(s) && !!categoryOf(s));
  /* DB CHƯA migrate (chưa có cột `tam`) → chưa có Case tạm nào để xoá. */
  const coCot = coCotTam.has(conn) || nho('co_cot_tam', () => !!conn.prepare(`SELECT 1 FROM pragma_table_info('sos_cases') WHERE name = 'tam'`).get());
  if (coCot) coCotTam.add(conn);   // TOC-PUT: cột đã có thì có mãi — khỏi hỏi lược đồ mỗi lần lưu điểm
  /* PR-21b: ba tập (Case tạm của lượt · Case đang mở của em · kỹ năng có tín hiệu đã nối) MỘT câu, `k` phân loại — trước ba câu mỗi lần lưu điểm. */
  const ba = conn.prepare(`${coCot ? `SELECT 0 AS k, id AS id, topic AS v FROM sos_cases WHERE attempt_id = ?1 AND tam = 1 AND status != 'done' UNION ALL ` : ''}
      SELECT 1 AS k, id AS id, category AS v FROM sos_cases WHERE student_id = ?2 AND COALESCE(cycle_id, 0) = ?3 AND status != 'done'
      UNION ALL SELECT 2 AS k, NULL AS id, skill AS v FROM case_signals WHERE attempt_id = ?1 AND status = 'linked' AND (case_id IS NOT NULL OR resolution_note = ?4)
      UNION ALL SELECT 3, NULL, NULL WHERE EXISTS (SELECT 1 FROM sos_coordination_actions WHERE attempt_id = ?1 AND preset = 1 AND (status = 'pending' OR (status = 'removed' AND remove_reason_code = '${LY_DO_CHO_DUYET_BO}')))
        ${coCot ? `OR EXISTS (SELECT 1 FROM sos_cases WHERE attempt_id = ?1 AND status != 'done' AND (tam = 0 OR chon_sos IS NOT NULL))` : ''}
      UNION ALL SELECT DISTINCT 4, sos_level, NULL FROM case_signals WHERE attempt_id = ?1 AND status != 'withdrawn'
        AND (EXISTS (SELECT 1 FROM sos_coordination_actions WHERE attempt_id = ?1)${coCot ? ' OR EXISTS (SELECT 1 FROM sos_cases WHERE attempt_id = ?1 AND tam = 0)' : ''})`)
    .all(attempt.id, attempt.student_id, attempt.cycle_id ?? 0, TIN_HIEU_CASE_DA_XOA) as { k: number; id: number | null; v: string }[];
  const xoa = ba.filter((r) => r.k === 0 && !muon.includes(r.v)).map((r) => r.id as number);
  const mo = new Set(ba.filter((r) => r.k === 1 && !xoa.includes(r.id as number)).map((r) => r.v));
  const noi = new Set(ba.filter((r) => r.k === 2).map((r) => r.v));
  return { tao: muon.filter((s) => !mo.has(categoryOf(s) as string) && !noi.has(s)), xoa, coViec: ba.some((r) => r.k === 3), mucTin: ba.filter((r) => r.k === 4).map((r) => r.id) };
}

const coPaSong = (caseId: number): boolean => !!db().prepare(`SELECT 1 FROM case_interventions WHERE case_id = ? AND status != 'cancelled' LIMIT 1`).get(caseId);
/**
 * N271 f (chủ SP 18/12, thay SOS-TAM-PA Q5): Case tạm HẾT LÝ DO (không còn SOS) — có PA GV ghi (chưa huỷ) → Case thường (hết tạm, bỏ mức SOS khỏi tên, không hạn,
 * không PA quy chế), PA chạy tiếp (hạn ghi kết quả từ hôm nay), mốc "giữ Case + PA". Không PA → false: nơi gọi bỏ Case (`boCaseTam`).
 */
function giuCaseTamDaLam(actor: number | null, id: number, attempt: { id: number; attempt_no?: number | null } | null, ghiChu: string): boolean {
  if (!coPaSong(id)) return false;
  giuCaseHetSos(actor, id, attempt, `${ghiChu} — giữ Case + PA (PA chạy tiếp)`);
  return true;
}
/** Case tạm hết SOS mà phải giữ → Case thường (N271 f; Đợt 63c: đã có người viết, lần lưu điểm được Hoàn tác). */
export function giuCaseHetSos(actor: number | null, id: number, attempt: { id: number; attempt_no?: number | null } | null, note: string): void {
  const conn = db();
  conn.prepare('UPDATE sos_cases SET tam = 0, chon_sos = NULL, han_xac_nhan = NULL, sos_level = NULL, updated_at = ? WHERE id = ?').run(nowIso(), id);
  recordChange(id, 'tam', '1', '0', actor);
  hanKqLucChot(id);
  addMilestone({ caseId: id, kind: 'overall_dat', attemptId: attempt?.id ?? null, attemptNo: attempt?.attempt_no ?? null, occurredOn: demoToday(),
    note, createdBy: actor, dedupKey: `mt:${attempt?.id ?? 0}:${id}:overall_dat` });   // cùng khoá mốc của `xoaSosOverallDat` — không hai mốc
  dongBoTrangThaiCase(id);
}

const caseCoMoTa = (caseId: number) => db().prepare(`SELECT topic FROM sos_cases WHERE id = ? AND (NULLIF(TRIM(summary), '') IS NOT NULL OR EXISTS (SELECT 1 FROM case_issues WHERE case_id = sos_cases.id))`).get(caseId) as { topic: string } | undefined;
/**
 * N406 ④ (chủ SP 24/12, thay N271 f phần Thùng rác): Case tạm mà kỹ năng đã sửa điểm lên đạt / xoá điểm, không PA. Đã có Mô tả → đóng, giữ ở lịch sử "Đã rút (sửa điểm)", thu hồi tín hiệu
 * để điểm xuống lại thì mở lại đúng Case này (`caseDongDoXoaSql`); trống → Thùng rác, gỡ mốc "Tái diễn" đã ghi vào Case cũ.
 */
function boCaseTam(actor: number | null, id: number, attemptId: number): void {
  const c = caseCoMoTa(id);
  if (!c) {
    db().prepare(`DELETE FROM case_milestones WHERE kind = 'recurrence' AND attempt_id = ? AND case_id = (SELECT previous_case_id FROM sos_cases WHERE id = ?)`).run(attemptId, id);
    boCaseTamVaoThungRac(id);
    return;
  }
  const conDiem = scoresOf(attemptId).some((r) => r.skill === c.topic && (r.band != null || r.raw_score != null));
  retireCaseForCorrectedScore({ userId: actor } as Principal, id, labelOf({ skill: c.topic }), 'đạt kỳ vọng', !conDiem, false, { attemptId, skill: c.topic });
  db().prepare(`UPDATE case_signals SET status = 'withdrawn', withdrawn_reason = ?, updated_at = ? WHERE attempt_id = ? AND case_id = ? AND status = 'linked'`)
    .run(SIGNAL_WITHDRAW_SCORE_FIXED, nowIso(), attemptId, id);
}

const docChoBoCaseTam = (id: number, hocVienId: number): (() => unknown)[] => [() => coPaSong(id), () => caseCoMoTa(id), ...docChoXoaCase(id, hocVienId)];
/** Bỏ Case tạm thừa (thu hồi tín hiệu). Case tạm có PA → giữ (`giuCaseTamDaLam`); còn lại theo `boCaseTam`. */
export function xoaCaseTamThua(actor: number | null, attemptId: number, hocVienId: number, ids: readonly number[]) {
  const conn = db();
  const luot = () => conn.prepare('SELECT id, attempt_no FROM assessment_attempts WHERE id = ?').get(attemptId) as any;
  if (ids.length) docTruocGhi([luot, ...ids.flatMap((id) => docChoBoCaseTam(id, hocVienId))]);   // Đợt 21
  const a = ids.length ? luot() : null;
  for (const id of ids) {
    conn.prepare(`UPDATE case_signals SET status = 'withdrawn', withdrawn_reason = ?, updated_at = ? WHERE attempt_id = ? AND case_id = ? AND status = 'linked'`)
      .run('Case tạm — kỹ năng không còn dưới kỳ vọng trước khi lượt chốt', nowIso(), attemptId, id);
    if (giuCaseTamDaLam(actor, id, a ?? null, 'Kỹ năng không còn dưới kỳ vọng trước khi SOS chốt')) continue;
    boCaseTam(actor, id, attemptId);
  }
}

/**
 * Đợt 21: các câu đọc mà xét SOS của một ô có thể cần (tín hiệu, Case của kỹ năng, người phụ trách, lượt kế, Case tạm) — nơi ghi điểm gửi trước (`docKhiMo`, db.ts).
 * Chạy thử chính hàm sẽ gọi: hàm nào có câu ghi thì dừng ở câu ghi đầu tiên.
 */
export function docChoCaseCuaO(p: Principal, attempt: any, skill: string): (() => unknown)[] {
  const category = categoryOf(skill) as CaseCategory | null;
  if (!category) return [];
  const ft = () => isFastTrackMock(attempt, scoringModeOf(attempt));   // Phối hợp SOS: chỉ lượt Mock FT hỏi tới
  return [
    () => raiseSignal({ actorUserId: p.userId, studentId: attempt.student_id, cycleId: attempt.cycle_id ?? null, attemptId: attempt.id, classId: attempt.class_id ?? null, skill, category, detectedOn: '', silent: true }),
    () => upsertCategoryCase(p, attempt, category, skill, null, ''), () => followUntilAfter(attempt),
    () => suggestCaseOwner({ classId: attempt.class_id ?? null, category }), () => phanCongCuaLuot(attempt.class_id ?? null, attempt.student_id),
    () => keHoachCaseTam(attempt, [skill]),
    () => loTrinhDaDong(attempt.cycle_id), () => caseDangMo(attempt), () => !!attempt.lich_su && tuanKetThucLuot(attempt),
    /* `ghiMocDaDat`: PA của từng Case đang mở có kỹ năng đạt (hàm dừng ở câu ghi đầu tiên). */
    ...ENTRY_SKILLS.map((_, i) => () => { const c = caseDangMo(attempt)[i]; return c && paSangKetQuaCuoi([c.id], '', null); }),
    () => ft() && syncSosCoordination(attempt, 0), () => ft() && dongViecLuotCu(attempt), () => ft() && khepLuotCu(attempt),
    /* Lượt vừa chốt SOS: phần việc chung mà việc phối hợp / việc TVV / PA hỏi tới. */
    () => ft() && cauHinhDangDung('moc_sos'), () => ft() && hanXacNhan(demoToday()) /* mốc lên bản của hạn */, () => ft() && VAI_THEO_DOI_BAO_PH('v', 's'), () => ft() && theoDoiCxMeeting({ studentIds: [attempt.student_id] }),
    () => ft() && xetTuXongSos(), () => ft() && dongBoViecTvvLuot([attempt.id]),
    /* Việc phối hợp sắp thêm: đoán hai id kế (đang giữ khoá ghi). Câu này tự đọc lại sau mỗi lần thêm; đoán sai thì chỉ thừa một câu đọc. */
    ...[1, 2].map((k) => () => ft() && loadAction(((db().prepare('SELECT MAX(id) AS id FROM sos_coordination_actions').get() as any)?.id ?? 0) + k)),
    ...docChoBaoGvcn(attempt).map((d) => () => ft() && d()),
    /* Ô đang có Case tạm mà điểm mới đạt: Case đó vào Thùng rác. */
    ...Array.from(docChoBoCaseTam(0, attempt.student_id), (_, i) => () => {
      const id = ft() ? keHoachCaseTam(attempt, ENTRY_SKILLS.filter((s) => s !== skill)).xoa[0] : undefined;
      return id && docChoBoCaseTam(id, attempt.student_id)[i]?.();
    }),
  ];
}
/** Đợt 21: như trên, phần chỉ biết khi điểm mới đã ghi (tập kỹ năng dưới kỳ vọng) — gọi đầu `refreshOutcome`. */
export function docChoXetSos(attempt: any, result: AttemptResult, failing: readonly string[]): (() => unknown)[] {
  const wCu = () => ketQuaWCu(attempt, result);
  if (!failing.length) return [wCu];
  return [wCu, () => oDiemTruocQuayLai(attempt, failing), () => caseXoaSos(attempt.id, failing), ...(result.chot ? [] : [() => keHoachCaseTam(attempt, failing), () => caseCuChuaMoTa(attempt, failing)])];
}

/**
 * N541: rút việc SOS ở CUỐI lần lưu, và chỉ khi lúc đó lượt vẫn chưa chốt: một lần lưu có thể đi qua lúc "hết chốt" rồi chốt lại (xoá kỹ năng đã có điểm: xoá điểm, rồi bỏ kỹ năng) —
 * rút ngay thì việc sinh lại với hạn mới, tin mới dù không ai đổi gì. Hỏi lại từ dữ liệu vì phần hẹn còn cả khi savepoint của một HV trong lô đã cuộn lại.
 */
function henVeTam(attemptId: number): void {
  const xet = () => {
    const a = db().prepare('SELECT * FROM assessment_attempts WHERE id = ?').get(attemptId) as any, r = a && a.status !== 'cancelled' ? resultOf(a) : null;
    if (r && (!r.chot || (r.overall === null && r.sosLevel === null))) veTamSos(db(), [attemptId], true);
  };
  if (!henTruocCommit(`sos-ve-tam:${attemptId}`, xet)) xet();
}

/** L2-L07: mức SOS là của cả lượt — điểm nhập / sửa sau làm mức đổi mà không thêm kỹ năng rớt thì tín hiệu cũ theo (dòng việc đọc tín hiệu, Mô tả tính từ điểm). */
function tinTheoMuc(attemptId: number, muc: number | null): void {
  if (muc) db().prepare(`UPDATE case_signals SET sos_level = ?1, updated_at = ?2 WHERE attempt_id = ?3 AND status != 'withdrawn' AND sos_level IS NOT ?1`).run(muc, nowIso(), attemptId);
}

/** Đồng bộ Case tạm của lượt chưa chốt (gọi từ `raiseSignalsForResult`): xoá Case tạm thừa, sinh Case tạm còn thiếu. Trả số Case tạm vừa sinh. */
function dongBoCaseTam(actor: number | null, attempt: any, result: AttemptResult, failing: readonly string[], entry: EntryBands, detectedAt: string, rutViec = false): string[] {
  const k = keHoachCaseTam(attempt, failing);
  if (rutViec && k.coViec) henVeTam(attempt.id);
  xoaCaseTamThua(actor, attempt.id, attempt.student_id, k.xoa);
  for (const skill of k.tao) {
    const category = categoryOf(skill) as CaseCategory;
    const band = entry[skill as EntrySkill] ?? null;
    const signal = raiseSignal({
      actorUserId: actor, studentId: attempt.student_id, cycleId: attempt.cycle_id ?? null, attemptId: attempt.id, classId: attempt.class_id ?? null,
      skill, category, band, expectation: result.expectation, sosLevel: result.sosLevel, detectedOn: detectedAt, silent: true,
    });
    taoCaseTuDong({ userId: actor } as Principal, {
      attempt, category, skill, sosLevel: result.sosLevel, detectedAt, band, expectation: result.expectation, signalId: signal.id, kck: result.kckDuoi, tam: true,
    });
  }
  if (k.mucTin.some((m) => m !== result.sosLevel)) tinTheoMuc(attempt.id, result.sosLevel);
  moTaCaseCuTuLuotTam(attempt, failing);
  return k.tao.map((s) => `${attempt.id}:${s}`);
}

/** Case MT mở (không tạm) chưa có mô tả của các kỹ năng — CHỈ ĐỌC (`moTaCaseCuTuLuotTam`). */
const caseCuChuaMoTa = (attempt: any, failing: readonly string[]): any[] =>
  db().prepare(`SELECT sc.id, sc.topic, s.comment, s.nhom_nguyen_nhan FROM sos_cases sc
      JOIN assessment_scores s ON s.attempt_id = ? AND s.skill = sc.topic AND COALESCE(s.cho_phu_trach_xem, 0) = 0 AND TRIM(COALESCE(s.comment, '')) != ''
     WHERE sc.student_id = ? AND COALESCE(sc.cycle_id, 0) = ? AND sc.status != 'done' AND sc.tam = 0 AND sc.mo_ta_attempt_id IS NULL AND ${LA_CASE_MT('sc')}
       AND sc.topic IN (${failing.map(() => '?').join(',')}) AND NOT EXISTS (SELECT 1 FROM case_issues ci WHERE ci.case_id = sc.id)`)
    .all(attempt.id, attempt.student_id, attempt.cycle_id ?? 0, ...failing) as any[];

/**
 * N271 g (chủ SP 18/12): kỹ năng dưới kỳ vọng ở lượt CHƯA CHỐT mà em đã có Case MT mở (không tạm) của kỹ năng đó — nhận xét ô lượt này vào Case cũ NHƯ LÚC CHỐT
 * (N8 ②): chỉ khi Case chưa có mô tả (chưa theo nhận xét nào, không ai ghi). Từ đó mô tả theo ô này (`dongBoNguyenNhanMt`). Ô S chờ GV phụ trách xác nhận → không.
 */
function moTaCaseCuTuLuotTam(attempt: any, failing: readonly string[]) {
  if (!failing.length) return;
  const conn = db();
  const rows = caseCuChuaMoTa(attempt, failing);
  const doi = rows.filter((r) => ganMoTaTuO(conn, r.id, r.topic, attempt.id, String(r.comment).trim(), r.nhom_nguyen_nhan)).map((r) => r.id as number);
  if (doi.length) dongBoTrangThaiCaseLo(doi);
}

/** Lượt có thuộc luật Case tạm không (Mock FT, chưa chốt, không MT0, MT cũ trong cửa sổ, lớp chưa kết thúc) + dữ liệu cần — CHỈ ĐỌC. */
function luotCaseTam(attemptId: number): { attempt: any; result: AttemptResult; failing: string[]; entry: EntryBands; detectedAt: string } | null {
  const conn = db();
  const attempt = conn.prepare('SELECT * FROM assessment_attempts WHERE id = ?').get(attemptId) as any;
  if (!attempt || attempt.status === 'cancelled' || khongKyVong(attempt) || !isFastTrackMock(attempt, scoringModeOf(attempt)) || laLopKetThuc(attempt.class_id)) return null;
  const result = resultOf(attempt);
  if (result.chot || (result.sosLevel === null && !result.kckDuoi)) return null;
  if (attempt.lich_su) {
    const tuanKetThuc = tuanKetThucLuot(attempt);
    if (!luotSinhViec({ lich_su: 1, tuanKetThuc, created_at: ngayTaoLuot(attempt.created_at) })) return null;
  }
  const entry: EntryBands = {};
  for (const r of scoresOf(attempt.id)) entry[r.skill as EntrySkill] = r.band;   // TOC-PUT: điểm đã nhớ trong request
  const failing = failingEntrySkills(result.expectation, entry, result.boQua) as string[];
  return { attempt, result, failing, entry, detectedAt: attempt.lich_su ? demoToday() : weekStartOf(attempt) ?? demoToday() };
}
/** Migrate `prOv13a` (e): Case tạm còn thiếu của một lượt (`ghi` = sinh luôn). Trả khoá `lượt:kỹ năng`. */
export function caseTamCuaLuot(attemptId: number, ghi: boolean): string[] {
  const l = luotCaseTam(attemptId);
  if (!l) return [];
  if (!ghi) return keHoachCaseTam(l.attempt, l.failing).tao.map((s) => `${attemptId}:${s}`);
  return dongBoCaseTam(null, l.attempt, l.result, l.failing, l.entry, l.detectedAt);
}

/**
 * Lượt CHỐT dưới kỳ vọng: Case tạm thành Case thật — hết tạm, hạn xác nhận từ HÔM NAY (`hanXacNhan`, theo mức SOS + mức gấp đã sửa), PA quy chế chờ
 * xác nhận (KCK: không), hành trình + nhật ký "Tạo Case từ SOS" như Case mới. Chuông SOS của lượt do nơi gọi gửi (`notifyTeachers`).
 */
export function chotCaseTam(actor: number | null, c: any, attempt: any, sosLevel: number | null, kck: boolean) {
  const conn = db();
  const han = kck ? null : hanXacNhan(demoToday(), { sosLevel, urgency: c.urgency });
  conn.prepare('UPDATE sos_cases SET tam = 0, chon_sos = NULL, kck = ?, han_xac_nhan = ?, sos_level = ?, updated_at = ? WHERE id = ?').run(kck ? 1 : 0, han, sosLevel, nowIso(), c.id);
  recordChange(c.id, 'tam', '1', '0', actor);
  /* SOS-TAM-PA: PA GV ghi lúc tạm — trùng loại PA quy chế thì giữ (không PA mới); hạn ghi kết quả của PA GV tính từ ngày chốt. */
  if (!kck) paQuyCheTheoGv({ caseId: c.id, attempt, category: c.category, sosLevel }, actor);
  hanKqLucChot(c.id);
  dongBoNguyenNhanMt({ caseIds: [c.id] });
  dongBoTrangThaiCase(c.id);   // có PA quy chế chờ xác nhận → "Chưa xử lý" (Q28-5), như Case mới
  announceAutoCase({
    caseId: c.id, studentId: attempt.student_id, cycleId: attempt.cycle_id ?? null, skillLabel: labelOf({ skill: c.topic }),
    attemptNo: attempt.attempt_no, sosLevel, ownerUserId: c.owner_user_id ?? null, detectedOn: c.detected_at ?? demoToday(), hanXacNhan: han, actorUserId: actor, kck,
  });
}

const gvcnCuaLop = (classId: number): any[] => db()
  .prepare(`SELECT DISTINCT user_id FROM teacher_assignments WHERE class_id = ? AND status = 'active' AND is_core = 1`).all(classId) as any[];
const docChoBaoGvcn = (attempt: any): (() => unknown)[] => (attempt.class_id ? [() => gvcnCuaLop(attempt.class_id), () => tenHvCua(attempt.student_id)] : []);
/**
 * Thông báo trong ứng dụng cho GVCN của lớp (PR-SOS K1-38, K5-15: GV bộ môn nhận tin Case riêng ở `baoChuCase` — không gửi kép).
 * Không gửi email/Zalo ở bản demo.
 */
function notifyTeachers(attempt: any, level: SosLevel) {
  if (!attempt.class_id) return;
  const teachers = gvcnCuaLop(attempt.class_id);
  const student = tenHvCua(attempt.student_id);
  const chon = teachers.length ? db().prepare(`SELECT created_at, han_chon FROM sos_coordination_actions WHERE attempt_id = ? AND kind = '${KIND_CHON_BUOC}' AND status = 'pending'`).get(attempt.id) as any : undefined;   // N631: hạn của việc Chọn bước
  for (const t of teachers) {
    notify({ nhom: 'viec',
      userId: t.user_id, kind: 'sos', title: `${SOS_LABEL[level]} · ${student.full_name}`,
      body: `MT${attempt.attempt_no}`,   // OV-13f: không hiện mã HV
      entityType: 'assessment_attempt', entityId: attempt.id, dedupKey: `sos:${attempt.id}:${level}`, han: chon ? hanPhoiHop(KIND_CHON_BUOC, chon.created_at, chon.han_chon) : null,
    });
  }
}

/**
 * N503 (mục 2a), N629: Case của lượt vừa sinh việc Mô tả Case / Chọn PA → người giữ Case MỘT tin cho lần chốt đó (khoá `case-mt:{lớp}:{MT}:{lượt}:{Case đầu}`); tin về chính lượt này còn chưa đọc thì thôi, đã đọc (SOS về tạm rồi chốt lại) thì tin mới, khoá thêm giờ.
 * Không gửi người vừa nhập điểm, GVCN của lớp (đã có tin SOS), Case GV đã làm xong từ lúc tạm. Một câu đọc, một câu ghi.
 */
const khoaTinCase = (a: { class_id: number; attempt_no: number; id: number }) => `case-mt:${a.class_id}:${a.attempt_no}:${a.id}:`;
/** Tin Case của lượt `a`, kể cả tin chung nhiều HV gửi trước Đợt 92 (khoá không có lượt). */
const TIN_CASE = (n: string, a: string) => `(${n}.dedup_key = 'case-mt:' || ${a}.class_id || ':' || ${a}.attempt_no OR (${n}.dedup_key >= 'case-mt:' || ${a}.class_id || ':' || ${a}.attempt_no || ':' || ${a}.id || ':'
    AND ${n}.dedup_key < 'case-mt:' || ${a}.class_id || ':' || ${a}.attempt_no || ':' || ${a}.id || ';')) AND EXISTS (SELECT 1 FROM json_each(${n}.hv) j WHERE j.value = ${a}.student_id)`;
const docChuCase = (attempt: any, caseIds: readonly number[]) => (!attempt.class_id ? [] : db().prepare(`SELECT sc.owner_user_id AS u, MIN(sc.id) AS dau, (SELECT code FROM classes WHERE id = a.class_id) AS lop,
        (SELECT MIN(n.read_at IS NOT NULL) FROM notifications n WHERE n.user_id = sc.owner_user_id AND ${TIN_CASE('n', 'a')}) AS da_doc
      FROM sos_cases sc JOIN assessment_attempts a ON a.id = ?2 WHERE sc.id IN (SELECT value FROM json_each(?1)) AND sc.owner_user_id IS NOT NULL AND ${CHO_GV_LAM('sc')} GROUP BY sc.owner_user_id`)
    .all(JSON.stringify(caseIds), attempt.id)) as { u: number; dau: number; lop: string; /** null = chưa có tin về lượt này, 0 = còn tin chưa đọc. */ da_doc: number | null }[];
export function baoChuCase(attempt: any, caseIds: readonly number[], actor: number | null) {
  if (!attempt.class_id) return;
  const gvcn = new Set(gvcnCuaLop(attempt.class_id).map((t) => t.user_id as number));
  const ds = docChuCase(attempt, caseIds).filter((x) => x.u !== actor && !gvcn.has(x.u) && x.da_doc !== 0);
  notifyLo(ds.map((x) => ({
    nhom: 'viec' as const, userId: x.u, kind: 'giao_viec', title: `Việc mới · Case SOS · MT${attempt.attempt_no} · ${tenHvCua(attempt.student_id).full_name} · ${x.lop}`, entityType: 'assessment_attempt', entityId: attempt.id, dedupKey: `${khoaTinCase(attempt)}${x.dau}${x.da_doc ? `:${Date.now()}` : ''}`,   // gắn lượt: Hoàn tác chụp được tin (`dongSos`, `dongLich`)
    hv: [attempt.student_id], duong: `/cong-viec?nhom=case-hoc-thuat&lop=${attempt.class_id}`,
  })));
}
/**
 * Hoàn tác lần lưu làm chốt lượt (`daoSosKem`): HV không còn Case mở của lượt ở người nhận → gỡ tin `case-mt:` của lượt; tin chung nhiều HV gửi trước Đợt 92 thì chỉ bớt HV đó.
 * `chuaDoc` (N541, SOS về tạm): tin đã đọc giữ. Lượt chốt nhiều lần thì chỉ gỡ tin của lần cuối, tin đã đọc của lần trước giữ.
 */
export function goChuCase(luot: readonly number[], chuaDoc = false): void {
  const conn = db();
  const ds = conn.prepare(`SELECT n.id, n.user_id AS u, n.read_at IS NOT NULL AS doc, n.hv, a.student_id AS sid, a.attempt_no AS so, c.code AS lop FROM assessment_attempts a JOIN classes c ON c.id = a.class_id
      JOIN notifications n ON ${TIN_CASE('n', 'a')}
      WHERE a.id IN (SELECT value FROM json_each(?)) ${chuaDoc ? 'AND n.read_at IS NULL ' : ''}AND NOT EXISTS (SELECT 1 FROM sos_cases sc WHERE sc.attempt_id = a.id AND sc.owner_user_id = n.user_id AND sc.tam = 0 AND sc.chon_sos IS NULL AND sc.status != 'done') ORDER BY n.id DESC`)
    .all(JSON.stringify(luot)) as { id: number; u: number; doc: number; hv: string; sid: number; so: number; lop: string }[];
  for (const [i, r] of ds.entries()) {
    if (r.doc && ds.findIndex((x) => x.u === r.u && x.sid === r.sid && x.so === r.so) < i) continue;
    const con = (JSON.parse(r.hv) as number[]).filter((x) => x !== r.sid);
    if (!con.length) conn.prepare('DELETE FROM notifications WHERE id = ?').run(r.id);
    else conn.prepare('UPDATE notifications SET title = ?, hv = ? WHERE id = ?')
      .run(`Việc mới · Case SOS · MT${r.so} · ${con.length === 1 ? tenHvCua(con[0]).full_name : `${con.length} HV`} · ${r.lop}`, JSON.stringify(con), r.id);
  }
}
/** Hoàn tác lần lưu làm SOS về tạm (N541 ⑤): Case vừa chạy lại → báo lại người giữ. Người còn tin về lượt này (đã đọc nên không gỡ) thì không báo lại. */
export function traChuCase(caseIds: readonly number[], actor: number | null): void {
  if (!caseIds.length) return;
  const ds = db().prepare(`SELECT c.id, a.id AS aid FROM sos_cases c JOIN assessment_attempts a ON a.id = c.attempt_id WHERE c.id IN (SELECT value FROM json_each(?))
      AND NOT EXISTS (SELECT 1 FROM notifications n WHERE n.user_id = c.owner_user_id AND ${TIN_CASE('n', 'a')})`).all(JSON.stringify(caseIds)) as { id: number; aid: number }[];
  for (const aid of new Set(ds.map((c) => c.aid))) baoChuCase(db().prepare('SELECT * FROM assessment_attempts WHERE id = ?').get(aid), ds.filter((c) => c.aid === aid).map((c) => c.id), actor);
}


/*
 * "Head xác nhận" ĐÃ BỎ khỏi luồng xử lý case.
 *
 * Đối chiếu code cũ: `confirmCase` chỉ ghi tên và ngày; nó không khoá điểm, không là điều
 * kiện để đổi trạng thái Case, không mở khoá bước nào và không gắn với một trách nhiệm
 * riêng nào. Tức là một bước duyệt không bảo vệ điều gì. Case kết thúc dựa trên chính
 * TRẠNG THÁI XỬ LÝ (chưa xử lý / đang xử lý / đã xử lý), không cần thêm một người bấm nút.
 *
 * Dữ liệu xác nhận cũ (`head_confirmed_by/at` và các dòng lịch sử) được GIỮ NGUYÊN để tra
 * lại, chỉ không còn thao tác tạo mới.
 */
