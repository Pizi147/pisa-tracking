import { db, docKhiMo, docNhoTheoId, docTruocGhi, DS_JSON, ghiGop, ghiNhe, henTruocCommit, theoLo, tx } from '../db.ts';
import { capNhatMoTaLuc } from '../migrate/prNgayXong0711.ts';
import { BO_MT_THEM_SQL, TUAN_MT_KE_SQL, maNhomHopLe, cauHinh, DANH_MUC_DOI,
  CASE_DISMISS_REASONS, CASE_DISMISS_REASON_LABEL, CONFIRM_EDIT_REASON, URGENCY_LEVELS, academicSupportFor, caseTopicLabel, coNguoiPa, issueBranchOf, MOC_QUY_CHE_SOS, tenMonNgan,
  hanXacNhan, issuesForTopic, kiemGhiRoKhac, laKhac, mocQuyChe, ngay, reasonNeedsText, tenCaseSos, hanKhiDat, hanKhiDoiMoc, hanKyGhiKetQua, hanTuNgay, kyMoiTuNgay, canKy4Tuan, paKyCua, MOC_DAT_KY_VONG, HAN_HANG,
  type AcademicSupportPreset, type AcademicSupportSpan, type CaseDismissReason, type MilestoneKind, nhanBaiThuong, duocHoanTacPa, quyCheNangHon, canHeadDuyetGiu, LUA_CHON_PA, TRAN_CHU, TRAN_CHU_DAI, vuotTran, MAU_MO_TA_CASE, MAU_NOI_DUNG_PA, chuThat, gonMau, LY_DO_TU_CHOT_PA, LUOT_DA_XOA_SQL, CHU_TOI_THIEU_CASE } from '../../../shared/domain/index.ts';
import { demoToday } from '../demoConfig.ts';
import { addDays, badRequest, canXacNhan, conflict, diffDays, isIsoDate, loi, forbidden, notFound, nowIso } from '../util.ts';
import type { Principal } from '../permissions.ts';
import { addJourney, ghiHanhTrinh, ghiNhatKy, notify, writeAudit } from '../platform/audit.ts';
import { suggestCaseOwner } from './owner.ts';
import { examPlanOf } from '../fasttrack/cycles.ts';
import { routeCuaLuot } from '../fasttrack/attempts.ts';
import { addIssues, caseAccess, caseCuaPa, caseDetail, caseTitleOf, coTheXacNhanCase, ctCuaCase, docChoQuyenCase, maNhomCuaCase, moLaiRoiLam, paChoKetThuc, rutTheKetThuc, suaPa, trangThaiCaseCuaPa } from './cases.ts';
import { chenPa, datKy4Tuan } from './taoPa.ts';
import { ghiHanDoi, hanThemPaTuNgay, type HanDoi } from './hanChuyenLop.ts';
import { mondayOf } from '../platform/week.ts';
import { chotYeuCau, taoYeuCau } from '../duyet/yeuCau.ts';
import { pbCuaLuot, dongBoBaoPhCuaBai } from '../yThuc/phoiHop.ts';
import { CHO_DOI_PA, LA_CASE_MT, LY_DO_DU_PA, PA_GV_MO, PA_QUY_CHE_CHUA_GHI, TOI_DA_PA_CHAY, UNCONFIRMED_PRESET, choDoiPa, donPaChoCu, dongBoTrangThaiCase, kiemCoMoTa, soPaDangChay, sosCaseState } from './sosState.ts';
import { xetXongPa } from './chonKyNang.ts';
import { COT_PA_XAC_NHAN, chanTraChonPa, chupPa, conPaChay, docChoChonPa, ghiLichSuChon, keoPaToiMoc, ngayTinhMoc, paBiThay, paDangChay, paVuaXong, rutTheCu, sangPaChay, thayPa, theoDoiChon, traChonPa, traPa } from './chonPa.ts';
import { ghiBanDieuChinh, nguoiSauSua, soBuoiMoi } from './planRevisions.ts';
import { chayPaBoTro, mocCuoiKhoa } from './boTro.ts';
import { moLaiCaseHeThongDong, type ChupCaseDong } from './systemClose.ts';
import { nho, nhoTheoBang } from '../platform/nguCanhRequest.ts';

export { UNCONFIRMED_PRESET, NOT_UNCONFIRMED_PRESET, PA_QUY_CHE_CHUA_GHI } from './sosState.ts';

/**
 * SOS TỰ TẠO CASE — PHẦN GHI DỮ LIỆU (SOS v4, PR-SOS; đặc tả 27/09 §3.1d + §5.3 S4-1…S4-7, Q28-3).
 *
 * Chỉ lượt Mock Test FAST TRACK mới đi qua đây (Q-V3-1). Lớp thường KHÔNG có SOS: Giữa khoá tự tạo Case + PA Bổ trợ (PR-LT2a, `cases/boTro.ts`), Cuối khoá không tín
 * hiệu (LT2b) — không phương án điền sẵn theo mức SOS, không Phối hợp SOS.
 *
 * `cases/sos.ts` (nơi sở hữu `raiseSignalsForResult`, `taoCaseTuDong`) quyết định KHI NÀO tạo hay gắn Case; file này lo phần "PA theo quy chế":
 *   · dựng PA theo bảng MT × mức SOS (`shared/domain/sos.ts`) — PA "CHỜ XÁC NHẬN", KHÔNG tự chạy (Q28-3),
 *   · đồng bộ PA quy chế chờ xác nhận khi mức SOS của lượt đổi (Q24),
 *   · Xác nhận Case → Xác nhận PA, Không cần theo dõi (thẻ Chờ duyệt) — phần dưới.
 *
 * PA QUY CHẾ CHỜ XÁC NHẬN = `preset = 1 AND confirmed_at IS NULL AND status = 'planned'` (`UNCONFIRMED_PRESET`) — biểu diễn có sẵn, mọi
 * lọc (việc Ghi kết quả, hiệu quả PA, `updateResult`) tự loại nó. Loại mốc lưu `moc_quy_che`; mốc (`followup_due`) tính lúc Xác nhận PA,
 * từ NGÀY XÁC NHẬN (K3-46). Chỉ Xác nhận PA mới đặt `confirmed_at` + `confirmed_by`.
 */

/**
 * Lượt này có phải Mock Test Fast Track không. Chỉ lượt Mock của lớp chấm theo band mới tự tạo Case / phối hợp; Giữa khoá / Cuối khoá của
 * lớp thường (chấm theo tỷ lệ) thì không.
 */
export function isFastTrackMock(attempt: { kind?: string | null }, scoringMode: 'band' | 'ratio'): boolean {
  return (attempt.kind ?? 'mock') === 'mock' && scoringMode === 'band';
}

/**
 * NGÀY THI DỰ KIẾN của lộ trình, chỉ khi ĐÃ CHỐT TUẦN (`examPlanOf` mức `week`): hết Chủ nhật của tuần thi. Mới biết tháng thì để TRỐNG —
 * bịa một ngày là tạo hạn giả. (Đặc tả §4: "dự kiến thi nếu có".)
 */
export function examDateOf(cycleId: number | null | undefined): string | null {
  if (!cycleId) return null;
  return examDateTu(db().prepare('SELECT exam_period_id, exam_month, exam_date FROM learning_cycles WHERE id = ?').get(cycleId) as any);
}
/** Như `examDateOf` nhưng từ hàng lộ trình đã có sẵn (PR-S3F #4: dòng được JOIN `exam_week_*` thì không hỏi tuần thi lại). */
function examDateTu(c: Parameters<typeof examPlanOf>[0]): string | null {
  if (c?.exam_date) return c.exam_date;   // PR-SOS: ngày thi cụ thể (T9) thắng tuần
  const plan = examPlanOf(c);
  return plan.confidence === 'week' && plan.weekStart ? addDays(plan.weekStart, 6) : null;
}

/** Loại + mô tả + loại mốc (span) của PA quy chế cho một lượt ở mức SOS đó. `null` khi không có gì để điền. Mốc tính lúc Xác nhận PA. */
export function presetFor(attempt: { id?: number; attempt_no: number; cycle_id?: number | null }, sosLevel: number | null | undefined): AcademicSupportPreset | null {
  /* CAU-HINH-CASE-SOS: ô của bản mốc SOS của lượt (như việc phối hợp) — đổi cấu hình không đổi PA của SOS đang chạy. */
  const pb = attempt.id ? nhoTheoBang(['sos_coordination_actions'], `pb-luot:${attempt.id}`, () =>   // TD-GHI: tạo Case hỏi ×11
    pbCuaLuot(db().prepare('SELECT preset, pb_moc FROM sos_coordination_actions WHERE attempt_id = ?').all(attempt.id) as any[])) : undefined;
  return academicSupportFor(attempt.attempt_no, sosLevel, routeCuaLuot(attempt), pb);   // T4: RF theo hàng RF
}

/**
 * DỰNG PA THEO QUY CHẾ CHO MỘT CASE (S03, S4-1). Người thực hiện mặc định là GVBM đúng kỹ năng ở lớp em đang học.
 * Q28-3: PA "CHỜ XÁC NHẬN" — không ngày bắt đầu, không hạn ghi kết quả, không mốc; chạy khi GVBM bấm Xác nhận PA.
 */
export function createPresetPlan(input: {
  caseId: number;
  attempt: { id?: number; attempt_no: number; cycle_id?: number | null; class_id?: number | null; student_id?: number | null };
  category: string; sosLevel: number | null;
}): number | null {
  const p = presetFor(input.attempt, input.sosLevel);
  if (!p) return null;
  /* PA-TRUNG (07/11): "đến lúc thi" không hết ở MT nào — Case đã có PA quy chế cùng loại "đến lúc thi" đang chạy / chờ thì MT sau trượt lại
     (MT3 → MT4, MT5) không sinh PA thứ hai. "Đến MTn" / "1 tháng" thì PA cũ hết ở mốc của nó → PA mới theo hàng lượt mới (K3-16). */
  if (p.span === 'until_exam' && db().prepare(`SELECT 1 FROM case_interventions WHERE case_id = ? AND preset = 1 AND kind = ? AND moc_quy_che = 'until_exam'
      AND status IN ('planned', 'started')`).get(input.caseId, p.kind)) return null;
  return chenPaCho(input);
}
/** Chèn PA quy chế CHỜ theo hàng của lượt; `mocTuLuot` = lượt MT mới mà mốc tính theo (N331), không có = theo mốc opened / repeat. */
function chenPaCho(input: Parameters<typeof createPresetPlan>[0], mocTuLuot: number | null = null): number | null {
  const p = presetFor(input.attempt, input.sosLevel);
  if (!p) return null;
  const performer = suggestCaseOwner({ classId: input.attempt.class_id ?? null, category: input.category, studentId: input.attempt.student_id ?? null });   // N219 A2: người giữ phần đó ở lớp của lượt
  // Q28-3: PA quy chế KHÔNG tự chạy. Chờ xác nhận = preset=1, planned, confirmed_at NULL (UNCONFIRMED_PRESET). Mốc tính lúc Xác nhận PA.
  return chenPa(db(), [{ caseId: input.caseId, kind: p.kind, description: p.description, performerUserId: performer, status: 'planned', preset: true, mocQuyChe: p.span, mocTuLuot }])[0];
}

export const lopVaEmCua = (attemptId: number): any => db().prepare('SELECT class_id, student_id FROM assessment_attempts WHERE id = ?').get(attemptId);
export const tenHvCua = (studentId: number): any => db().prepare('SELECT full_name FROM students WHERE id = ?').get(studentId);

/**
 * ĐỒNG BỘ PA QUY CHẾ CHỜ XÁC NHẬN với mức SOS hiện tại của lượt (PR-N1 Q24, PR-SOS).
 *
 * Điểm thường được nhập từng kỹ năng, bởi từng GVBM, vào những lúc khác nhau — nên Case đầu tiên ra đời khi lượt mới ở SOS1, trước khi
 * SOS3 xuất hiện. Đặc tả §4 nói phương án theo MỨC SOS CỦA CẢ LƯỢT, nên PA chờ xác nhận phải theo mức mới nhất. PA đã xác nhận thì
 * không bao giờ bị đụng.
 *
 * Áp cho Case ĐANG theo lượt này (mở `opened` hoặc trượt lại `repeat`) — sửa điểm MT cũ không kéo PA chờ của MT mới về hàng cũ (N331).
 */
export function resyncUnconfirmedPresets(
  attempt: { id: number; attempt_no: number; cycle_id?: number | null },
  sosLevel: number | null,
) {
  const p = presetFor(attempt, sosLevel);   // một lần cho cả lượt (đọc pb_moc của lượt một câu)
  if (!p) return;
  /* PR-SOS: chỉ PA CHỜ XÁC NHẬN (PA đã xác nhận là việc thật — không đụng); `followup_due` luôn NULL tới lúc xác nhận. */
  const rows = (db()
    .prepare(
      `SELECT iv.id, iv.case_id, iv.kind, iv.description, iv.moc_quy_che, iv.performer_user_id, iv.performer_name, iv.moc_tu_luot, sc.category,
              EXISTS (SELECT 1 FROM case_milestones m WHERE m.case_id = sc.id AND m.attempt_id = ?1 AND m.kind = 'opened') AS luot_mo
         FROM case_interventions iv
         JOIN sos_cases sc ON sc.id = iv.case_id
        WHERE ${PA_QUY_CHE_CHUA_GHI('iv')} AND ${UNCONFIRMED_PRESET('iv')} AND iv.status = 'planned' AND NOT ${CHO_DOI_PA('iv')} AND sc.status != 'done' AND sc.attempt_id = ?1 AND sc.chon_sos IS NULL   -- 41b: chờ GVCN chọn
          AND sc.id IN (SELECT m.case_id FROM case_milestones m WHERE m.attempt_id = ?1 AND m.kind IN ('opened', 'repeat'))`,
    )
    /* TURSO-LOG-1311 (Turso Top Queries 12/11: 40 lần × 38,6 K dòng): đi từ mốc của lượt (`idx_milestone_attempt`) — trước quét mọi PA chờ xác nhận;
       xếp theo id như thứ tự cũ (đọc PA theo `idx_iv_cho_xac_nhan` = id). */
    .all(attempt.id) as any[]).sort((x, y) => x.id - y.id);
  const luot = rows.length ? lopVaEmCua(attempt.id) : null;
  for (const iv of rows) {
    /* PR-PA (§8): đổi loại thì người theo loại mới — Tự học không người; Tutor chưa có người → GVBM đúng kỹ năng (như lúc dựng). */
    const nguoi = coNguoiPa(p.kind) ? iv.performer_user_id ?? (iv.performer_name ? null : suggestCaseOwner({ classId: luot?.class_id ?? null, category: iv.category, studentId: luot?.student_id ?? null })) : null;
    const ten = coNguoiPa(p.kind) ? iv.performer_name : null;
    const tuLuot = iv.luot_mo ? iv.moc_tu_luot : attempt.id;   // N331: PA chờ đi theo MT mới
    if (iv.kind === p.kind && iv.description === p.description && iv.moc_quy_che === p.span && iv.moc_tu_luot === tuLuot && nguoi === iv.performer_user_id && ten === iv.performer_name) continue;
    db()
      /* CAU-HINH-CASE-SOS: đổi loại → phiên bản danh sách PA đang dùng (như PA mới tạo, `chenPa`); giữ loại → giữ bản cũ. */
      .prepare('UPDATE case_interventions SET pb_loai = CASE WHEN kind = ? THEN pb_loai ELSE ? END, kind = ?, description = ?, moc_quy_che = ?, moc_tu_luot = ?, performer_user_id = ?, performer_name = ?, updated_at = ? WHERE id = ?')
      .run(p.kind, cauHinh('phuong_an').id || null, p.kind, p.description, p.span, tuLuot, nguoi, ten, nowIso(), iv.id);
    /* SOS-TAM-PA (3.4): loại PA quy chế đổi thành trùng PA của GV → PA của GV mang dấu quy chế, PA quy chế chờ thôi (hết việc "Chọn PA").
       N331: chỉ khi chính lượt này mở Case (PA GV vừa viết cho lượt đó); MT sau trượt lại, hoặc PA hỏi lại vì sửa điểm (`moc_tu_luot`) → GV tự chọn. */
    if (iv.kind !== p.kind && iv.luot_mo && !iv.moc_tu_luot) {
      const g = paGvMo(iv.case_id).find((x) => x.kind === p.kind);
      if (g) {
        ganDauQuyChe(g, p, null);
        db().prepare(`UPDATE case_interventions SET status = 'cancelled', closed_reason = 'dismissed', updated_at = ? WHERE id = ?`).run(nowIso(), iv.id);
        /* Cùng nhật ký migrate prSosTamPa — `khoiPhucSosTamPa` trả lại được (PA quy chế về chờ, PA GV bỏ dấu). */
        db().prepare(`INSERT INTO sos_case_history (case_id, field, old_value, new_value, actor_user_id, created_at) VALUES (?, 'pa_quy_che_trung_gv', ?, 'cancelled', NULL, ?)`)
          .run(iv.case_id, JSON.stringify({ q: iv.id, g: g.id, status: 'planned', closed_reason: null }), nowIso());
        dongBoTrangThaiCase(iv.case_id);
      }
    }
  }
}

// ---------------------------------------------------------------- SOS-TAM-PA (chủ SP 11/11): PA của GV ↔ PA quy chế lúc SOS chốt

/** PA của GV đang mở trên Case (`PA_GV_MO`), cũ trước. */
export function paGvMo(caseId: number): any[] {
  return db().prepare(`SELECT g.* FROM case_interventions g WHERE g.case_id = ? AND ${PA_GV_MO('g')} ORDER BY g.id`).all(caseId) as any[];
}

/**
 * PA GV TRÙNG LOẠI PA quy chế → mang dấu quy chế: `preset`, loại mốc + mốc tính từ NGÀY BẮT ĐẦU của PA GV (`mocPaQuyChe` — SUA-RA-1311: cùng luật đường đọc,
 * migrate chạy lại không đổi), người xác nhận = người ghi PA. Nội dung, người dạy, ngày bắt đầu, kết quả giữ nguyên — không việc mới. Lịch sử `pa_gv_quy_che`
 * giữ bản cũ (`khoiPhucSosTamPa` trả lại).
 */
export function ganDauQuyChe(g: any, p: Partial<AcademicSupportPreset> & Pick<AcademicSupportPreset, 'span'>, actor: number | null, batDau: string = g.started_date ?? g.cycle_started_on ?? demoToday()): void {
  const conn = db();
  const moc = mocPaQuyChe(g.id, p.span, batDau);
  const han = hanKhiDoiMoc(g, { ...g, preset: 1, moc_quy_che: p.span, followup_due: moc }, demoToday());   // N469: mốc đổi thì hạn đổi theo
  conn.prepare(`UPDATE case_interventions SET preset = 1, moc_quy_che = ?, followup_due = ?, action_due = ?, confirmed_by = COALESCE(confirmed_by, recorded_by, performer_user_id, ?),
      confirmed_at = COALESCE(confirmed_at, ?), updated_at = ? WHERE id = ?`).run(p.span, moc, han, actor, nowIso(), nowIso(), g.id);
  conn.prepare(`INSERT INTO sos_case_history (case_id, field, old_value, new_value, actor_user_id, created_at) VALUES (?, 'pa_gv_quy_che', ?, ?, ?, ?)`)
    .run(g.case_id, JSON.stringify({ pa: g.id, moc_quy_che: g.moc_quy_che ?? null, followup_due: g.followup_due ?? null, action_due: g.action_due ?? null, confirmed_by: g.confirmed_by ?? null, confirmed_at: g.confirmed_at ?? null }),
      p.span, actor, nowIso());
}

/**
 * PA QUY CHẾ CHO CASE TẠM LÚC SOS CHỐT (thay `createPresetPlan` ở đường đó — luật chủ SP 11/11; MT sau trượt lại: `taoPaChoChon`): PA GV cùng loại → gắn dấu, KHÔNG PA mới ('trung');
 * không → PA quy chế chờ xác nhận như cũ (id; có PA GV khác loại thì việc là "Chọn PA"); không có gì để điền / PA-TRUNG → null.
 */
export function paQuyCheTheoGv(input: Parameters<typeof createPresetPlan>[0] & { attempt: any }, actor: number | null): 'trung' | number | null {
  const p = presetFor(input.attempt, input.sosLevel);
  if (!p) return null;
  const g = paGvMo(input.caseId).find((x) => x.kind === p.kind);
  if (g) { ganDauQuyChe(g, p, actor); return 'trung'; }
  return createPresetPlan(input);
}

/**
 * MT MỚI CÒN SOS trên Case đang mở (N331) → LUÔN có đúng một PA quy chế chờ để GV Chọn PA (Case không còn PA chạy: Xác nhận PA như thường), kể cả khi PA đang
 * chạy trùng loại / "đến lúc thi" (chọn sẵn Giữ). Đã có PA chờ (chưa gửi Head) → giữ nó, `resyncUnconfirmedPresets` đưa theo lượt mới. Trả id.
 */
export function taoPaChoChon(input: Parameters<typeof createPresetPlan>[0] & { attempt: any }): number | null {
  const cu = db().prepare(`SELECT iv.id FROM case_interventions iv WHERE iv.case_id = ? AND ${UNCONFIRMED_PRESET('iv')} AND iv.status = 'planned'
      AND iv.kind NOT IN ('bo_tro', 'bo_tro_mien_phi') AND NOT ${CHO_DOI_PA('iv')}`).get(input.caseId) as any;
  return cu?.id ?? chenPaCho(input, input.attempt.id);
}

export const paQuyCheCua = (caseIds: readonly number[]): any[] => db().prepare(`SELECT case_id, kind, status, closed_reason, moc_tu_luot, moc_quy_che, confirmed_at, superseded_by FROM case_interventions
    WHERE case_id IN (SELECT value FROM json_each(?)) AND preset = 1 AND kind NOT IN ('bo_tro', 'bo_tro_mien_phi') ORDER BY id`).all(JSON.stringify(caseIds)) as any[];

/**
 * SỬA ĐIỂM cùng MT sau khi GV đã chọn PA (N331 E, F): hỏi lại khi quy chế NẶNG LÊN (Tự học → Tutor) mà lượt này chưa hỏi loại đó và Case chưa chạy PA quy
 * chế loại đó, hoặc khi điểm lượt này từng sửa thành đạt: PA chờ đã rút, hay mọi PA quy chế đang chạy đã sang Kết quả cuối (`datRoiTruot`). Nhẹ đi / cùng loại / mức không đổi (`doiMuc` sai — lưu lại điểm MT cũ không
 * hỏi hồi tố): không hỏi. Trả true khi vừa tạo PA chờ. `paQuyChe`: PA quy chế của các Case đọc một câu (`paQuyCheCua`).
 */
export function hoiLaiPa(input: Parameters<typeof taoPaChoChon>[0], doiMuc: boolean, paQuyChe: readonly any[]): boolean {
  const moi = presetFor(input.attempt, input.sosLevel);
  if (!moi) return false;
  const ds = paQuyChe.filter((x) => x.case_id === input.caseId);
  if (ds.some((x) => x.status === 'planned' && !x.confirmed_at && !choDoiPa(x))) return false;
  const cuaLuot = ds.filter((x) => x.moc_tu_luot === input.attempt.id);
  const daRut = cuaLuot.some((x) => x.status === 'cancelled' && x.closed_reason === 'score_fixed') && !cuaLuot.some((x) => x.status !== 'cancelled');
  const daCo = ds.some((x) => x.kind === moi.kind && x.status !== 'cancelled' && (x.moc_tu_luot === input.attempt.id || (x.status === 'started' && !x.closed_reason)));
  const cu = ds.filter((x) => x.status !== 'cancelled').at(-1)?.kind ?? null;   // PA quy chế hỏi gần nhất
  if (!daRut && !(doiMuc && datRoiTruot(input.caseId, input.attempt.id, ds)) && (!doiMuc || daCo || !quyCheNangHon(moi.kind, cu))) return false;
  return chenPaCho(input, input.attempt.id) !== null;
}

/** Điểm lượt này từng đạt nên mọi PA quy chế đang chạy đã sang "Kết quả cuối" (`paSangKetQuaCuoi`). MT SAU mới là lượt đạt thì không tính: lưu lại điểm MT cũ không hỏi. */
function datRoiTruot(caseId: number, attemptId: number, ds: readonly any[]): boolean {
  const chay = ds.filter((x) => x.status === 'started' && !x.closed_reason);
  if (!chay.length || chay.some((x) => x.moc_quy_che !== MOC_DAT_KY_VONG)) return false;
  return (db().prepare(`SELECT attempt_id AS a FROM case_milestones WHERE case_id = ? AND kind IN ('passed', 'overall_dat') ORDER BY attempt_no DESC, id DESC LIMIT 1`).get(caseId) as any)?.a === attemptId;
}

/** Đặt hạn ghi kết quả (từ hôm nay) cho PA đang chạy chưa có hạn của Case vừa hết tạm — PA ghi lúc SOS tạm không có hạn (`HAN_KQ_NGOAI_TAM`). */
/* ponytail: PA nhập bù đang chạy (không hạn) trên Case tạm cũng nhận hạn ở đây — hiếm; cần tách thì thêm cờ nhập bù trên PA. */
export function hanKqLucChot(caseId: number): void {
  datHanPaTuNgay(db().prepare(`SELECT ${COT_KY_PA} FROM case_interventions WHERE case_id = ? AND status = 'started' AND action_due IS NULL AND cycle_started_on IS NOT NULL
      AND NOT ${UNCONFIRMED_PRESET('case_interventions')}`).all(caseId) as any[], demoToday());
}

/** Cột cho `paKyCua` / `hanTuNgay` (N469). */
const COT_KY_PA = 'id, action_due, started_date, cycle_started_on, so_buoi, followup_due, preset, closed_reason, moc_quy_che, kind, ky_4_tuan_tu';
/** Hạn kỳ kế của từng PA tính từ `ngay` — số tuần theo ngày bắt đầu của chính PA (N469), PA 1 buổi 1 tuần (rà #2561). Lưới các kỳ sau giữ nguyên. */
function datHanPaTuNgay(ds: readonly any[], ngay: string): void {
  const ghi = db().prepare('UPDATE case_interventions SET action_due = ?, updated_at = ? WHERE id = ?');
  for (const iv of ds) {
    const pa = paKyCua(iv);
    ghi.run(hanTuNgay(ngay, pa), nowIso(), iv.id);
    datKy4Tuan(db(), iv.id, iv.kind, pa.batDau, iv.so_buoi);
  }
}

/**
 * GIỮ PA đang chạy khi MT mới còn SOS (N331, N334) — đường `chon: 'giu'` của Xác nhận PA, và `/giu-pa-gv` của web cũ.
 *   · Có PA cùng loại quy chế mới → xong ngay, không qua Head: PA quy chế chờ "Đổi PA", PA đã tới mốc kéo theo quy chế mới, PA GV cùng loại mang dấu quy chế.
 *   · Không PA nào cùng loại → thẻ `giu_pa_gv` cho Head (đối tượng = PA quy chế chờ, hạn 3 ngày — quá hạn chốt theo GV); mốc kéo lúc duyệt.
 *   · Xong ngay mà PA cùng loại đang có thẻ chờ Kết thúc → thẻ đó tự rút cùng giao dịch, Hoàn tác trả lại (Đợt 42a).
 * Lý do không bắt buộc (Q3), ≤ 500 ký tự (N35). Đợt 42a: `nhanXet` (nhận xét kỳ này, không bắt buộc) vào dòng lịch sử Case; thành thẻ Head thì làm lý do khi chưa có lý do. Quyền như Xác nhận PA.
 */
export function giuPaGv(p: Principal, qId: number, input: { lyDo?: unknown; nhanXet?: unknown } = {}, o: { chiGhi?: boolean } = {}) {
  if (o.chiGhi) return giuPaGvGoc(p, qId, input, o);
  /* Rà chặn cứng ⑦: Case đã hoàn thành → hỏi rồi Mở lại Case cùng giao dịch (thay câu chặn "Case đã đóng"). */
  return moLaiRoiLam(p, caseCuaPa(qId), 'Case đã chốt — mở lại Case rồi chọn PA?', () => giuPaGvGoc(p, qId, input, o));
}
/** Nhận xét kỳ này lúc chọn PA ở SOS mới: chữ, trống được. */
function docNhanXetKy(v: unknown): string | null {
  if (v == null) return null;
  if (typeof v !== 'string') throw badRequest('Nhận xét không hợp lệ.');
  if (v.trim().length > TRAN_CHU_DAI) throw loi(400, '{label} quá dài (tối đa {max} ký tự).', { label: 'Nhận xét', max: TRAN_CHU_DAI });
  return v.trim() || null;
}
function giuPaGvGoc(p: Principal, qId: number, input: { lyDo?: unknown; nhanXet?: unknown }, o: { chiGhi?: boolean }) {
  const conn = db();
  const docQ = () => conn.prepare(`SELECT iv.*, sc.status AS case_status, sc.student_id AS sid FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id WHERE iv.id = ?`).get(qId) as any;
  const kiem = () => {
    const q = docQ();
    if (!q) throw notFound('Không tìm thấy phương án.');
    caseAccess(q.case_id).requireEdit(p, EDIT_MESSAGE);
    if (q.case_status === 'done') throw badRequest('Case đã đóng — không còn chọn PA được.');
    if (!q.preset || q.kind === 'bo_tro' || q.confirmed_at || q.status !== 'planned') throw badRequest('PA quy chế này không còn chờ chọn.');
    if (choDoiPa(q)) throw badRequest('Đang chờ Head duyệt — Rút trước nếu muốn chọn lại.');
    kiemCoMoTa(sosCaseState(q.case_id));
    return q;
  };
  docTruocGhi([docQ, ...docChoCase(p, () => docQ()?.case_id)]);
  const q0 = kiem();
  /* GD-3 (mockup v21 K4b, chủ SP 14/11): ô Lý do — vẫn không bắt buộc (Q3); N35: quá 500 ký tự báo, không cắt lặng. */
  const lyDo = typeof input.lyDo === 'string' ? input.lyDo.trim() || null : null;
  if (lyDo && lyDo.length > 500) throw badRequest('Lý do tối đa 500 ký tự.');
  const nhanXet = docNhanXetKy(input.nhanXet);
  docKhiMo([docQ, ...docChoCase(p, () => q0.case_id), ...docChoChonPa(p, q0), () => paChoKetThuc(conn, paDangChay(p, q0.case_id).map((g) => g.id)), () => dongBoTrangThaiCase(q0.case_id)]);
  return tx(() => {
    const q = kiem();
    rutTheCu([q.case_id], p.userId);
    const ds = paDangChay(p, q.case_id);
    if (!ds.length) throw paVuaXong();
    const cung = ds.filter((g) => g.kind === q.kind);
    if (canHeadDuyetGiu(ds.map(sangPaChay), { loai: q.kind, mocQuyChe: q.moc_quy_che })) {
      const id = taoYeuCau(conn, { loai: 'giu_pa_gv', doiTuongLoai: 'intervention', doiTuongId: q.id, hocVienId: q.sid, nguoiXin: p.userId, lyDo: lyDo ?? nhanXet,
        duLieu: { paGv: ds.map((g) => g.id), kindQ: q.kind, kindG: ds[0].kind } });
      if (id == null) throw badRequest('Đã gửi Head duyệt rồi.');
      conn.prepare('UPDATE case_interventions SET superseded_by = ?, updated_at = ? WHERE id = ?').run(ds[0].id, nowIso(), q.id);
      dongBoTrangThaiCase(q.case_id);
      ghiNhatKy({ actorUserId: p.userId, action: 'case.plan.giu_pa_gv', entityType: 'case_intervention', entityId: q.id, entityLabel: `Case ${q.case_id} · ${q.kind}`,
        after: { yeuCau: id, paGv: ds.map((g) => g.id), lyDo: lyDo ?? nhanXet } });
    } else {
      const chon = theoDoiChon(ds, q.case_id, () => {
        keoPaToiMoc(ds, q);
        /* PA GV cùng loại mang dấu quy chế (như lúc SOS chốt) khi chưa PA cùng loại nào là PA quy chế. */
        if (q.moc_quy_che && !cung.some((g) => g.preset === 1)) {
          conn.prepare('UPDATE case_interventions SET moc_tu_luot = COALESCE(?, (SELECT attempt_id FROM sos_cases WHERE id = ?)) WHERE id = ?').run(q.moc_tu_luot, q.case_id, cung[0].id);
          ganDauQuyChe(cung[0], { span: q.moc_quy_che }, p.userId, ngayTinhMoc(cung[0], q.moc_quy_che, demoToday()));
        }
        conn.prepare(`UPDATE case_interventions SET status = 'completed', completed_date = ?, closed_reason = 'doi_pa', superseded_by = ?, updated_at = ? WHERE id = ?`).run(demoToday(), cung[0].id, nowIso(), q.id);
        ghiLichSuChon(q, 'giu', ds, p.userId, null, nhanXet);
      });
      const theRut = rutTheKetThuc(conn, cung.map((g) => g.id), p.userId);
      dongBoTrangThaiCase(q.case_id);
      xetXongPa({ caseId: q.case_id });
      /* Cùng nhật ký Xác nhận PA → dải "✓ · Hoàn tác" và `hoanTacXacNhanPa` dùng chung. */
      ghiNhatKy({ actorUserId: p.userId, action: 'case.preset.confirm', entityType: 'case_intervention', entityId: q.id, entityLabel: `Case ${q.case_id} · ${q.kind}`,
        before: { description: q.description, hoanTac: chupPa(q) }, after: { chon: 'giu', lyDo, ...chon, ...(theRut.length ? { theRut } : {}) } });
    }
    return o.chiGhi ? null : caseDetail(p, q.case_id);
  });
}

/**
 * HỆ QUẢ thẻ `giu_pa_gv` lên PA (trong giao dịch của hộp / quét):
 *   · `duyet` (QL Duyệt, hoặc quá 3 ngày QL chưa trả lời): PA quy chế "Đã kết thúc · Đổi PA" — PA đang chạy giữ, PA đã tới mốc kéo theo quy chế mới (N331);
 *   · `tu_choi` (Q4): PA quy chế chạy từ hôm nay (người xác nhận = QL), PA GV vẫn chạy (N157);
 *   · `tra` (người gửi Rút / thẻ tự đóng): PA quy chế về chờ chọn (MT sau đã có PA chờ thì thôi).
 */
export function apDungGiuPaGv(yc: { doi_tuong_id: number; du_lieu: string | null }, kieu: 'duyet' | 'tu_choi' | 'tra', actor: number | null): void {
  const conn = db();
  const q = conn.prepare('SELECT * FROM case_interventions WHERE id = ?').get(yc.doi_tuong_id) as any;
  if (!q || q.confirmed_at) return;
  /* Case đóng đã khép PA chờ: thẻ hết hiệu lực thì PA thôi trỏ PA GV — Case mở lại là chọn được ngay (khôi phục cả thẻ: `traYeuCauCat` trỏ lại). */
  if (q.status === 'cancelled' && kieu === 'tra') conn.prepare('UPDATE case_interventions SET superseded_by = NULL WHERE id = ?').run(q.id);
  if (q.status !== 'planned') return;
  const today = demoToday();
  if (kieu === 'duyet') {
    const ids = (JSON.parse(yc.du_lieu ?? '{}').paGv ?? []) as number[];
    const ds = paDangChay(null, q.case_id).filter((g) => ids.includes(g.id));
    keoPaToiMoc(ds, q);
    ghiLichSuChon(q, 'giu', ds, actor, actor === null ? 'Head chưa trả lời, chốt theo GV' : 'Head duyệt');
    conn.prepare(`UPDATE case_interventions SET status = 'completed', completed_date = ?, closed_reason = 'doi_pa', updated_at = ? WHERE id = ?`).run(today, nowIso(), q.id);
  } else if (kieu === 'tra') {
    conn.prepare('UPDATE case_interventions SET superseded_by = NULL, updated_at = ? WHERE id = ?').run(nowIso(), q.id);
    donPaChoCu(q.case_id);
  } else {
    /* N157 (chủ SP 09/12): PA của GV KHÔNG khép — chạy song song với PA quy chế; đủ 3 PA đang chạy → chặn lúc Head bấm (PTA 09/12; quá hạn tự duyệt không thêm PA). */
    if (soPaDangChay(q.case_id, q.id) >= TOI_DA_PA_CHAY) throw badRequest(LY_DO_DU_PA);
    /* Q4: chạy ngay — Tutor máy gán không cần Số buổi (TU11, chủ SP 19/11: như Xác nhận PA; GV ghi "a / b" ở lần Ghi kết quả đầu). */
    const moc = q.moc_quy_che ? mocPaQuyChe(q.id, q.moc_quy_che, today) : null;
    conn.prepare(`UPDATE case_interventions SET superseded_by = NULL, status = 'started', started_date = ?, cycle_no = 1, cycle_started_on = ?, action_due = ?, followup_due = ?,
        confirmed_by = ?, confirmed_at = ?, updated_at = ? WHERE id = ?`).run(today, today, hanKyGhiKetQua(today, today, q.so_buoi, moc), moc, actor, nowIso(), nowIso(), q.id);
    datKy4Tuan(conn, q.id, q.kind, today, q.so_buoi);
  }
  dongBoTrangThaiCase(q.case_id);
  xetXongPa({ caseId: q.case_id });
}

/** Quét (`quetYeuCau`): thẻ `giu_pa_gv` quá hạn (hết ngày gửi + 3) QL chưa trả lời → chốt theo PA của GV (`tu_dong`). Trả số thẻ. */
export function quetGiuPaGv(conn: any, homNay: string): number {
  const doc = () => conn.prepare(`SELECT id, doi_tuong_id, du_lieu FROM yeu_cau_duyet WHERE loai = 'giu_pa_gv' AND trang_thai = 'cho' AND han_duyet IS NOT NULL AND han_duyet < ?`).all(homNay) as any[];
  let ds = doc();
  if (!ds.length) return 0;
  tx(() => {
    for (const y of ds = doc()) {   // câu đầu có thể đã gửi trước (`quetGop`): đọc lại trong giao dịch
      apDungGiuPaGv(y, 'duyet', null);
      chotYeuCau(conn, { loai: 'giu_pa_gv', doiTuongLoai: 'intervention', doiTuongId: y.doi_tuong_id }, 'tu_dong',
        { lyDo: LY_DO_TU_CHOT_PA });
    }
  });
  return ds.length;
}

/** Ghi hành trình + audit + báo GVBM (người phụ trách) cho một Case vừa được SOS tự tạo. `hanXacNhan` = `sos_cases.han_xac_nhan`. */
export function announceAutoCase(input: {
  caseId: number; studentId: number; cycleId: number | null; skillLabel: string; attemptNo: number;
  sosLevel: number | null; ownerUserId: number | null; detectedOn: string; hanXacNhan: string | null; actorUserId: number | null;
  /** OV-9: Case nhẹ của em KCK — không hạn, không PA quy chế. */
  kck?: boolean;
  /** PR-LT2a: Giữa khoá lớp thường — tên Case dựng sẵn (không `[MT n]`/`[SOS n]`) + chữ hành trình riêng. */
  ten?: string; dot?: 'giua-khoa'; tenDot?: string;
}) {
  const st = tenHvCua(input.studentId);
  const ten = input.ten ?? tenCaseSos({ mt: input.attemptNo, giua: `${input.skillLabel} không đạt`, sos: input.sosLevel, kck: input.kck });
  ghiHanhTrinh({
    studentId: input.studentId, cycleId: input.cycleId, eventType: 'case_opened', eventDate: input.detectedOn,
    title: input.dot === 'giua-khoa' ? `${input.tenDot ?? 'Progress Test'} tự tạo Case ${ten}` : `SOS tự tạo Case ${ten}`,
    detail: input.kck ? (input.dot === 'giua-khoa' ? 'HV KCK dưới kỳ vọng — Case nhẹ: GV xác nhận Case, không hạn, không PA Bổ trợ.'
        : 'HV KCK dưới kỳ vọng — Case nhẹ: nguyên nhân từ nhận xét MT, không hạn, không PA quy chế.')
      : input.dot === 'giua-khoa' ? 'Chờ GV xác nhận Case — nhóm nguyên nhân, mô tả và PA Bổ trợ.' : 'Nguyên nhân từ nhận xét MT — PA theo quy chế chờ xác nhận.',
    refTable: 'sos_cases', refId: input.caseId, createdBy: input.actorUserId,
    dedupKey: `case_open:${input.caseId}`,
  });
  ghiNhatKy({
    actorUserId: input.actorUserId, action: input.dot ? 'case.auto_from_giua_khoa' : 'case.auto_from_sos', entityType: 'sos_case', entityId: input.caseId,
    entityLabel: `${st?.full_name ?? ''} · ${input.skillLabel}`, after: { attemptNo: input.attemptNo, sosLevel: input.sosLevel },
  });
  /* Case MT: một tin cho mỗi lớp + MT ở `baoChuCase` (sos.ts, N503). Progress: chuông "Xác nhận Case" mỗi Case. */
  if (input.ownerUserId && input.dot === 'giua-khoa') baoXacNhanCase({ ...input, ownerUserId: input.ownerUserId, ten });
}
/** Chuông "Xác nhận Case" của một Case Progress cho người giữ; Case mở lại mà tin đã gỡ thì gửi lại (Đợt 87). */
export function baoXacNhanCase(input: { caseId: number; studentId: number; skillLabel: string; ownerUserId: number; ten: string; tenDot?: string; hanXacNhan: string | null }) {
  /* PR-VAI-a (K1-42, Q20): tiêu đề = việc + em + lớp; thân nói Case sinh ra từ đợt nào và hạn. */
  const lop = (db().prepare(`SELECT c.code FROM enrollments e JOIN classes c ON c.id = e.class_id WHERE e.student_id = ? AND e.status = 'active' ORDER BY e.id DESC LIMIT 1`)
    .get(input.studentId) as any)?.code ?? null;
  notify({ nhom: 'viec',
    userId: input.ownerUserId, kind: 'sos',
    title: `Xác nhận Case ${input.skillLabel} · ${[tenHvCua(input.studentId)?.full_name, lop].filter(Boolean).join(' · ')}`,
    body: `Case mới sau ${input.tenDot ?? nhanBaiThuong('progress')}: ${input.ten}${input.hanXacNhan ? ` · hạn ${ngay(input.hanXacNhan, demoToday())}` : ' · KCK, không hạn'}`,
    entityType: 'sos_case', entityId: input.caseId, dedupKey: `sos-case:${input.caseId}`,
  });
}

// ---------------------------------------------------------------- Xác nhận Case · Xác nhận PA · Không cần theo dõi (S4-2…S4-7)

const EDIT_MESSAGE = 'Bạn chỉ xử lý được Case của kỹ năng mình được phân công (hoặc là Head trong phạm vi).';

/** Ghi một mốc của Case (khoá chống trùng tuỳ chọn). Viết tại chỗ để không import vòng `sos.ts`. */
export function ghiMoc(caseId: number, kind: MilestoneKind, on: string, note: string | null, actor: number | null, dedupKey: string | null = null) {
  db().prepare(`INSERT OR IGNORE INTO case_milestones (case_id, kind, occurred_on, note, created_by, created_at, dedup_key) VALUES (?,?,?,?,?,?,?)`)
    .run(caseId, kind, on, note, actor, nowIso(), dedupKey);
}

/** Phần giữa của tên Case SOS — người sửa được (lưu `title`), mặc định `{kỹ năng} không đạt`. */
type CaseTen = { title?: string | null; topic?: string | null; category?: string | null; cycle_id?: number | null; attempt_id?: number | null };
/* TURSO-LOG-1311: lượt / lộ trình của tên Case — đọc theo id, nhớ trong request GET (`docNhoTheoId`); danh sách nạp trước MỘT câu mỗi loại (`napTenGiua`). */
const LUOT_CT_SQL = `SELECT a.id, a.kind, cl.programme_code ct FROM assessment_attempts a LEFT JOIN classes cl ON cl.id = a.class_id WHERE a.id IN (${DS_JSON})`;
const LO_TRINH_CT_SQL = `SELECT id, programme_code ct FROM learning_cycles WHERE id IN (${DS_JSON})`;
const luotCt = (ids: number[]) => docNhoTheoId('ten-giua-luot:', ids, LUOT_CT_SQL, 'id');
const loTrinhCt = (ids: number[]) => docNhoTheoId('ten-giua-cy:', ids, LO_TRINH_CT_SQL, 'id');

/** Nạp trước (GET) cho mọi Case chưa đặt tên của một danh sách — sau đó `tenGiuaCua` từng Case không hỏi DB. */
export function napTenGiua(cs: readonly CaseTen[]): void {
  const can = cs.filter((c) => !(c.title ?? '').trim());
  luotCt([...new Set(can.map((c) => c.attempt_id).filter((x): x is number => !!x))]);
  loTrinhCt([...new Set(can.map((c) => c.cycle_id).filter((x): x is number => !!x))]);
}

export function tenGiuaCua(c: CaseTen): string {
  const own = (c.title ?? '').trim();
  if (own) return own;
  /* PR-LT2a: Case Giữa/Cuối khoá lớp thường — tên môn NGẮN (`G+V không đạt`), khớp `caseTitleOf`. */
  const luot = c.attempt_id ? luotCt([c.attempt_id]).get(c.attempt_id)?.[0] ?? null : null;
  if (luot && (luot.kind === 'progress' || luot.kind === 'final')) return `${tenMonNgan(luot.ct ?? null, c.topic ?? c.category ?? '')} không đạt`;
  const ct = c.cycle_id ? loTrinhCt([c.cycle_id]).get(c.cycle_id)?.[0]?.ct ?? null : null;
  return `${caseTopicLabel(c.topic ?? c.category ?? '', ct)} không đạt`;
}

/**
 * KIỂM NỘI DUNG CASE — nhóm nguyên nhân (thuộc bộ của kỹ năng; "Khác" cần Ghi rõ), mức gấp, mô tả 15–2000, tên 3–80. Hàm thuần, dùng chung
 * `xacNhanCase` và `suaCase` (PR-LUI-a2) — cùng luật, cùng câu lỗi.
 */
export function kiemNoiDungCase(topic: string | null, ct: string | null, input: {
  primaryCode?: string | null; observation?: string | null; urgency?: string | null; moTa?: string | null; tenGiua?: string | null;
}, o: { /** N35: mô tả đang lưu — gửi lại nguyên văn chữ cũ dài thì giữ. */ moTaCu?: string | null; khongDoiMoTa?: boolean; /** SV-NX-CASE: Case MT chưa mô tả, người sửa không gửi mô tả / nhóm (chỉ đổi tên, mức độ) — không đòi nhóm. */ boNguyenNhan?: boolean;
  /** CAU-HINH-CASE-SOS: mã nhóm đang gắn trên Case (đã ẩn vẫn giữ được). */ giu?: readonly string[] } = {}) {
  const primaryCode = String(input.primaryCode ?? '').trim();
  if (!primaryCode && !o.boNguyenNhan) throw badRequest('Chọn nhóm nguyên nhân.');
  if (primaryCode && (!issueBranchOf(primaryCode) || !maNhomHopLe(topic as string, ct, o.giu ?? []).has(primaryCode))) {
    throw loi(400, 'Phân loại đã chọn không thuộc bộ phân loại của {chuDe}.', { chuDe: caseTopicLabel(topic ?? '', ct) }, DANH_MUC_DOI);
  }
  const observation = String(input.observation ?? '').trim() || null;
  if (laKhac(primaryCode)) {
    const sai = kiemGhiRoKhac(observation);
    if (sai) throw loi(400, 'Phân loại "Khác": {loi}.', { loi: sai });
  }
  const urgency = String(input.urgency ?? '');
  if (!(URGENCY_LEVELS as readonly string[]).includes(urgency)) throw badRequest('Chọn mức độ gấp.');
  const guiMoTa = String(input.moTa ?? '').trim();
  const moTa = guiMoTa === (o.moTaCu ?? '').trim() ? guiMoTa : gonMau(guiMoTa, MAU_MO_TA_CASE);   // chữ đang lưu gửi lại y nguyên thì không đổi
  /* Hotfix 15/10 (L2): Case MT nguyên nhân từ ô — nhận xét của bài thay Mô tả, không đòi. */
  if (chuThat(moTa, MAU_MO_TA_CASE).length < CHU_TOI_THIEU_CASE && !(o.khongDoiMoTa && !moTa)) throw loi(400, 'Mô tả cần ít nhất {n} ký tự — sai ở đâu, bài hay buổi nào.', { n: CHU_TOI_THIEU_CASE });
  if (vuotTran(moTa, TRAN_CHU.moTaCase, o.moTaCu)) throw loi(400, '{ten}: Tối đa {toiDa} ký tự (đang có {n}).', { ten: 'Mô tả', toiDa: TRAN_CHU.moTaCase, n: moTa.length });   // N35
  const tenGiua = String(input.tenGiua ?? '').trim();
  if (tenGiua.length < 3 || tenGiua.length > 80) throw badRequest('Tên Case (phần giữa) cần từ 3 đến 80 ký tự.');
  return { primaryCode, observation, urgency, moTa: moTa || null, tenGiua };
}

/**
 * XÁC NHẬN CASE (S4-3, M7, YC-12.3) — OV-12c (chủ SP 14/10): CHỈ Case không phải Mock Test (Progress Test lớp thường, Case nhẹ KCK lớp thường).
 * MỘT bước: Nhóm nguyên nhân (`nhom`, thứ tự chọn: 1 = chính, sau = phụ) · Mô tả ngắn · PA Bổ trợ điền sẵn sửa được tại chỗ (`pa`: Số buổi, người
 * dạy, Nội dung) → PA Bổ trợ chạy ngay. Ai xác nhận: người phụ trách Case (GV dạy môn, C02), GVCN / Quản lý trong phạm vi (`requireEdit`). Case MT lấy nguyên
 * nhân từ nhận xét của ô (`nguyenNhanO.ts`) → 400. Mức gấp / tên giữa: không gửi = mặc định (theo SOS / tên máy). Chỉ khi Case còn chờ và KHÔNG
 * có thẻ Không cần theo dõi đang chờ (S4-2 hai lựa chọn loại trừ). Còn nhận `primaryCode` (một nhóm) như trước.
 */
/**
 * OV-5a: `chiGhi`: không đọc lại chi tiết Case để trả; `daKiemQuyen`: quyền sửa Case ĐÃ kiểm bằng đúng `caseAccess(...).requireEdit` trong CÙNG
 * giao dịch (không kiểm lần hai sau mỗi câu ghi — bộ nhớ quyền bị xoá theo câu ghi).
 */
export type XacNhanTrongLo = { chiGhi?: boolean; daKiemQuyen?: boolean;
  /** RKC-2b ③ (chủ SP 11/11): xác nhận NGẦM — lưu sửa Case chưa xác nhận (`sua_case`) / ghi Kết quả PA lần đầu (`ghi_ket_qua`); ghi rõ ở nhật ký + Hành trình. */
  nguon?: 'sua_case' | 'ghi_ket_qua' };
const CHU_NGUON = { sua_case: ' (khi sửa Case)', ghi_ket_qua: ' (khi ghi kết quả)' } as const;

export function xacNhanCase(p: Principal, caseId: number, input: {
  primaryCode?: string | null; nhom?: unknown; observation?: string | null; urgency?: string | null; moTa?: string | null; tenGiua?: string | null;
  /** PA Bổ trợ sửa tại chỗ — cùng khoá với Sửa PA (`soBuoi`, `performerSelf` / `performerUserId` / `performerName`). */
  pa?: { description?: string | null; soBuoi?: unknown; performerSelf?: boolean; performerUserId?: number | null; performerName?: string | null } | null;
}, o: XacNhanTrongLo = {}) {
  const conn = db();
  /* N213a (rà PTA #2897): `eff_cycle_id` như panel / sửa Case — Case cũ không ghi lộ trình lấy lộ trình của bài. */
  const c = conn.prepare(`SELECT sc.*, COALESCE(sc.cycle_id, (SELECT a.cycle_id FROM assessment_attempts a WHERE a.id = sc.attempt_id)) AS eff_cycle_id
      FROM sos_cases sc WHERE sc.id = ?`).get(caseId) as any;
  if (!c) throw notFound('Không tìm thấy Case');
  if (!o.daKiemQuyen && !coTheXacNhanCase(p, caseId)) throw forbidden(EDIT_MESSAGE);   // GV kỹ năng đó · QL (PR-64 a8: GVCN không)
  const st = sosCaseState(caseId);
  if (!st.fromSos) throw badRequest('Chỉ Case hệ thống tạo từ kết quả Test mới có bước Xác nhận Case.');
  if (c.status === 'done') throw badRequest('Case này đã đóng rồi.');
  if (st.laMt) throw badRequest('Case Mock Test lấy nguyên nhân từ nhận xét của bài — ghi hoặc sửa nhận xét ở hộp chấm / hồ sơ MT.');
  if (st.hasCause) throw badRequest('Case đã xác nhận rồi.');
  /* RKC-2b: chờ QL duyệt "Không cần theo dõi" → hỏi; đồng ý = rút đề nghị đó cùng giao dịch Xác nhận. */
  const rutKtd = !!st.choDuyetKhongTheoDoi;
  if (rutKtd) canXacNhan(CAU_RUT_KTD, undefined, NUT_RUT_KTD);
  const ct = ctCuaCase(c.goc_programme_code, c.eff_cycle_id);   // N213a: chương trình GỐC của Case như panel (Case G+V của em đã lên BE → bộ G+V)
  const nhom = input.nhom === undefined || input.nhom === null ? (input.primaryCode ? [String(input.primaryCode)] : []) : input.nhom;
  if (!Array.isArray(nhom) || !nhom.every((x) => typeof x === 'string')) throw badRequest('Nhóm nguyên nhân không hợp lệ.');
  if (new Set(nhom).size !== nhom.length) throw badRequest('Nhóm nguyên nhân bị trùng.');
  const giuNhom = maNhomCuaCase(c.id);
  const boNhom = maNhomHopLe(c.topic as string, ct, giuNhom);
  if (nhom.slice(1).some((x) => !boNhom.has(x))) throw loi(400, 'Phân loại đã chọn không thuộc bộ phân loại của {chuDe}.', { chuDe: caseTopicLabel(c.topic ?? '', ct) }, DANH_MUC_DOI);
  const moTaGui = gonMau(String(input.moTa ?? ''), MAU_MO_TA_CASE);
  const { primaryCode, observation, urgency, moTa, tenGiua } = kiemNoiDungCase(c.topic, ct, {
    ...input, primaryCode: nhom[0] ?? null,
    /* OV-12c: "Khác" không còn ô Ghi rõ riêng — Mô tả ngắn là phần ghi rõ. */
    observation: input.observation ?? (nhom[0] && laKhac(nhom[0]) ? moTaGui : null),
    urgency: input.urgency ?? c.urgency ?? ((c.sos_level ?? 0) >= 3 ? 'urgent' : 'attention'),
    tenGiua: input.tenGiua === undefined || input.tenGiua === null ? tenGiuaCua(c) : input.tenGiua,
  }, { moTaCu: c.summary, giu: giuNhom });
  const today = demoToday();
  const docGiuKhep = () => conn.prepare(`SELECT * FROM viec_han_lan WHERE viec_id = ? AND loai = 'cho_khep'`).all(caseId) as Record<string, unknown>[];
  const docIssues = () => conn.prepare('SELECT id FROM case_issues WHERE case_id = ?').all(caseId) as any[];
  const docRevCuoi = () => conn.prepare('SELECT COALESCE(MAX(id), 0) m FROM case_intervention_revisions').get() as any;
  const docPaNhom = () => conn.prepare(`SELECT * FROM case_interventions WHERE kind IN ('bo_tro', 'bo_tro_mien_phi') AND nhom_bo_tro = (SELECT nhom_bo_tro FROM case_interventions
        WHERE case_id = ? AND kind = 'bo_tro' AND status = 'planned' AND nhom_bo_tro IS NOT NULL ORDER BY id LIMIT 1)`).all(caseId) as any[];
  const docBoTro = () => conn.prepare(`SELECT id, nhom_bo_tro FROM case_interventions WHERE case_id = ? AND kind = 'bo_tro' AND status = 'planned' AND nhom_bo_tro IS NOT NULL ORDER BY id LIMIT 1`).get(caseId) as any;
  docKhiMo([docGiuKhep, docIssues, docRevCuoi, docPaNhom, docBoTro]);
  return tx(() => {
    /* N272 a5 (K5): Case GIỮ ở GV cũ chờ khép (HV đã sang FT / lớp thường — N140): xác nhận = xong kỳ cuối → máy khép ngay. Chụp Case + dòng giữ TRƯỚC
       để Hoàn tác mở lại đúng như cũ (không còn 409 "Case đã đóng"). */
    const giuKhep = docGiuKhep();
    const chupKhep: ChupCaseDong | null = giuKhep.length ? { id: caseId, status: c.status, disposition: c.disposition ?? null, disposition_note: c.disposition_note ?? null,
      outcome_note: c.outcome_note ?? null, dedup_key: c.dedup_key ?? null, closed_at: c.closed_at ?? null, closed_by: c.closed_by ?? null,
      pa: conn.prepare(`SELECT id, status FROM case_interventions WHERE case_id = ? AND status IN ('planned', 'started')`).all(caseId) as { id: number; status: string }[] } : null;
    if (rutKtd) rutKhongTheoDoiTrongTx(conn, p, caseId);
    /* HOAN-TAC-XN: chụp trạng thái trước (Case, nhóm đang có, PA cùng nhóm Bổ trợ — `chayPaBoTro` / Sửa PA chạm cả nhóm); cuối giao dịch chỉ giữ PA lần này đổi. */
    const issuesTruoc = docIssues().map((x) => x.id as number);
    const revTu = docRevCuoi().m as number;
    const paTruoc = new Map(docPaNhom().map((r) => [r.id as number, r]));
    addIssues(caseId, p.userId, { primaryCode, secondaryCodes: nhom.slice(1), observation, topic: c.topic });
    conn.prepare('UPDATE sos_cases SET urgency = ?, summary = ?, title = ?, updated_at = ? WHERE id = ?').run(urgency, moTa, tenGiua, nowIso(), caseId);
    ghiMoc(caseId, 'xac_nhan_case', today, moTa, p.userId, `xac_nhan_case:${caseId}`);
    dongBoTrangThaiCase(caseId);
    /* PR-CT2 (§8): bỏ nộp / duyệt kế hoạch — PA Bổ trợ Giữa khoá chạy ngay (FOU nhóm chung: chỉ môn đã có nguyên nhân). */
    const bt = docBoTro();
    if (bt) {
      chayPaBoTro(conn, bt.nhom_bo_tro, p.userId, today);
      /* OV-12c: PA sửa tại chỗ — sau khi chạy, đi đúng đường Sửa PA (quyền, nhật ký, áp cả nhóm FOU chung). */
      if (input.pa && Object.keys(input.pa).length) suaPa(p, bt.id, input.pa);
    }
    const khep = chupKhep && (conn.prepare('SELECT status FROM sos_cases WHERE id = ?').get(caseId) as any)?.status === 'done' ? { chup: chupKhep, giu: giuKhep } : null;
    const ten = caseTitleOf({ ...c, title: tenGiua });
    /* Chỉ PA lần này thật sự đổi (trước ≠ sau) — PA môn khác còn chờ / chạy từ trước không thuộc lần này. Bản lịch sử: id ghi TRONG giao dịch này (ghi tuần tự). */
    const ids = JSON.stringify([...paTruoc.keys()]);
    const hoanTac = {
      urgency: c.urgency ?? null, summary: c.summary ?? null, title: c.title ?? null, issues: issuesTruoc,
      pa: (conn.prepare('SELECT * FROM case_interventions WHERE id IN (SELECT value FROM json_each(?))').all(ids) as any[]).flatMap((r) => {
        const truoc = chupPa(paTruoc.get(r.id)), sau = chupPa(r);
        return JSON.stringify(truoc) === JSON.stringify(sau) ? [] : [{ id: r.id as number, case_id: r.case_id as number, truoc, sau }];
      }),
      revIds: (conn.prepare('SELECT id FROM case_intervention_revisions WHERE id > ? AND intervention_id IN (SELECT value FROM json_each(?))').all(revTu, ids) as any[]).map((x) => x.id as number),
      ...(khep ? { khep } : {}),
    };
    ghiHanhTrinh({
      studentId: c.student_id, cycleId: c.cycle_id ?? null, eventType: 'intervention', eventDate: today,
      title: `Xác nhận Case${o.nguon ? CHU_NGUON[o.nguon] : ''}: ${ten}`, detail: moTa, refTable: 'sos_cases', refId: caseId, createdBy: p.userId, dedupKey: `case-confirm:${caseId}`,
    });
    ghiNhatKy({
      actorUserId: p.userId, action: 'case.confirm', entityType: 'sos_case', entityId: caseId, entityLabel: ten,
      before: { hoanTac }, after: { primaryCode, secondaryCodes: nhom.slice(1), urgency, tenGiua, ...(o.nguon ? { nguon: o.nguon } : {}) },
    });
    return o.chiGhi ? null : caseDetail(p, caseId);
  });
}

/**
 * OV-13a (B): MT CUỐI của mỗi lộ trình — lượt Mock chưa huỷ có số MT lớn nhất mà đã xếp tuần; `chuNhat` = hết Chủ nhật tuần đó. Một câu mỗi lô.
 * "Đến lúc thi" chưa có ngày thi lấy mốc này (có ngày thi thì theo ngày thi — `mocPaQuyChe`).
 */
export function mtCuoiCuaLoTrinh(cycleIds: readonly (number | null | undefined)[]): Map<number, { so: number; chuNhat: string }> {
  const out = new Map<number, { so: number; chuNhat: string }>();
  theoLo([...new Set(cycleIds.filter((x): x is number => typeof x === 'number'))], (lo, ph) => {
    for (const r of db().prepare(`SELECT a.cycle_id, a.attempt_no, p.week_start FROM assessment_attempts a JOIN report_periods p ON p.id = a.planned_period_id
        WHERE a.cycle_id IN (${ph}) AND a.kind = 'mock' AND a.status != 'cancelled'
          AND a.attempt_no = (SELECT MAX(b.attempt_no) FROM assessment_attempts b WHERE b.cycle_id = a.cycle_id AND b.kind = 'mock'
            AND b.status != 'cancelled' AND b.planned_period_id IS NOT NULL)`).all(...lo) as any[]) {
      out.set(r.cycle_id, { so: r.attempt_no, chuNhat: addDays(mondayOf(r.week_start), 6) });
    }
  });
  return out;
}
/** `mtCuoiCuaLoTrinh` cho MỘT lộ trình, nhớ theo yêu cầu (nhiều Case / PA cùng lộ trình chỉ một câu) — chữ mốc PA (`mocChuPa`). */
export const mtCuoiNho = (cycleId: number | null | undefined): { so: number; chuNhat: string } | null =>
  cycleId ? nho(`mt_cuoi:${cycleId}`, () => mtCuoiCuaLoTrinh([cycleId]).get(cycleId) ?? null) : null;
/** OV-13a (B, rà #406): mốc theo MT cuối KHÔNG sớm hơn ngày xác nhận PA + 4 tuần (PA sinh ngay ở MT cuối không kết thúc ngay). */
export const MOC_MT_CUOI_TOI_THIEU_NGAY = 28;
export const mocTheoMtCuoi = (chuNhatMtCuoi: string | null | undefined, ngayXacNhan: string): string | null => {
  if (!chuNhatMtCuoi) return null;
  const sauNhat = addDays(ngayXacNhan, MOC_MT_CUOI_TOI_THIEU_NGAY);
  return chuNhatMtCuoi > sauNhat ? chuNhatMtCuoi : sauNhat;
};

/**
 * ĐIỀN MỐC QUY CHẾ (K3-14, Q2): PA quy chế đang chạy `đến MT{n+1}` mà lúc xác nhận chưa có lịch thì `followup_due` NULL — PA vẫn chạy; có lịch
 * rồi thì lần đọc sau tự điền. OV-13a (B): `đến lúc thi` LUÔN theo mốc hiện tại = ngày thi, chưa có thì MT cuối của lộ trình — có ngày thi sau /
 * dời MT cuối thì mốc đi theo. Ghi ở ĐƯỜNG GHI lịch (`henDienMoc`, logic-cham-case PR2) + hàm đêm `doi-chieu-so` + migrate `prOv13a`; đường đọc (Công việc) chỉ `keHoachMocQuyChe`, không ghi (PR3).
 * `keHoachMocQuyChe` CHỈ ĐỌC; `dienMocQuyChe` ghi đúng các dòng đó. `theo`: tập Case, mọi Case của một em, hoặc mọi PA (`tatCa`).
 * Đợt 54 (N517 ①): PA `đến MT{n+1}` ĐÃ có mốc cũng đi theo khi MT đó vừa đổi tuần, chỉ ở lần ghi lịch ấy (`doi`, `mtDoiTuan`). Hàm đêm, migrate, đường đọc không truyền
 * `doi` nên không quét lại PA có mốc lệch từ trước ngày lên bản.
 */
type TheoMoc = { caseIds?: readonly number[]; studentId?: number; studentIds?: readonly number[]; tatCa?: boolean; doi?: ReadonlyMap<number, MtDoi> };
/** `tuan`: tuần mới của lượt · `mocCu`: mốc PA phải đang có thì mới đi theo, null = mốc nào cũng theo. */
type MtDoi = { tuan: string; mocCu: string | null };
export function keHoachMocQuyChe(theo: TheoMoc): { id: number; moc: string; span: string; han: string | null; /** hạn, mốc đang có */ cu: [string | null, string | null] }[] {
  const conn = db();
  /* N331: PA của GV được kéo theo MT mới cũng có `moc_tu_luot`; PA "Được thay" chờ Kết quả cuối giữ mốc. */
  /* Theo `studentIds` luôn đọc cả PA đã có mốc (lọc `doi` ở dưới): câu khai trước (`docChoSoSauLich`, chưa biết MT nào đổi) và câu lúc điền phải là MỘT, không thì tốn thêm một lượt mạng. */
  const dk = `(iv.preset = 1 OR iv.moc_tu_luot IS NOT NULL) AND iv.status = 'started' AND iv.closed_reason IS NULL AND ((iv.moc_quy_che = 'until_next_mt'${theo.studentIds ? '' : ' AND iv.followup_due IS NULL'}) OR iv.moc_quy_che = 'until_exam')`;
  const rows: any[] = [];
  if (theo.tatCa) rows.push(...conn.prepare(`${CHON_MOC} WHERE sc.status != 'done' AND ${dk}`).all() as any[]);
  if (theo.studentId != null) {
    rows.push(...conn.prepare(`${CHON_MOC} WHERE sc.student_id = ? AND sc.status != 'done' AND ${dk}`).all(theo.studentId) as any[]);
  }
  if (theo.studentIds?.length) {
    rows.push(...conn.prepare(`${CHON_MOC} WHERE sc.student_id IN (SELECT value FROM json_each(?)) AND sc.status != 'done' AND ${dk}`).all(JSON.stringify(theo.studentIds)) as any[]);
  }
  theoLo([...(theo.caseIds ?? [])], (lo, ph) => { rows.push(...conn.prepare(`${CHON_MOC} WHERE iv.case_id IN (${ph}) AND ${dk}`).all(...lo) as any[]); });
  const ra: ReturnType<typeof keHoachMocQuyChe> = [];
  for (const iv of rows) {
    if (iv.moc_quy_che === 'until_next_mt' && iv.followup_due) {
      const x = theo.doi?.get(iv.mt_ke);   // so cả tuần: lần dời bị cuộn lại thì lượt vẫn ở tuần cũ
      if (!x || x.tuan !== iv.tuan_mt_ke?.slice(0, 10) || (x.mocCu && x.mocCu !== iv.followup_due.slice(0, 10))) continue;
    }
    const moc = mocTuDong(iv, iv.moc_quy_che, iv.started_date ?? iv.cycle_started_on ?? demoToday());
    if (moc && moc !== iv.followup_due && !ra.some((r) => r.id === iv.id)) ra.push({ id: iv.id, moc, span: iv.moc_quy_che, han: hanKhiDoiMoc(iv, { ...iv, followup_due: moc }, demoToday()), cu: [iv.action_due ?? null, iv.followup_due ?? null] });
  }
  return ra;
}

/**
 * SUA-RA-1311 — MỐC PA QUY CHẾ, MỘT LUẬT cho mọi đường (gắn dấu PA GV `ganDauQuyChe`, chọn PA `apDungGiuPaGv`, Xác nhận PA, đường đọc + migrate
 * `keHoachMocQuyChe`): gốc là NGÀY BẮT ĐẦU PA (trước: gắn dấu / chọn PA tính từ hôm nay, đường đọc tính lại từ ngày bắt đầu → hai mốc, migrate chạy lại vẫn đổi).
 *  · "đến MT kế tiếp" = MT ngay sau lượt sinh PA, hết CN tuần đó, phải SAU ngày bắt đầu — PA không có mốc trước / đúng ngày bắt đầu; MT kế
 *    chưa xếp tuần → trống (điền sau); · "đến lúc thi" = ngày thi, chưa có thì MT cuối ≥ bắt đầu + 4 tuần (OV-13a B); · "1 tháng" từ ngày bắt đầu.
 * Lượt tính mốc: `moc_tu_luot` (N331: PA hỏi / kéo ở MT mới), không có thì lượt sinh PA = mốc opened / repeat mới nhất không muộn hơn PA, không có thì mốc cũ nhất (PA GV có trước Case — cùng luật `mtKeTheoPa` của chữ "đến MT{n}").
 * PR-S3F #4: ngày thi + tuần MT kế tiếp + MT cuối lấy NGAY trong câu chọn — không câu thêm mỗi dòng.
 */
const SRC_PA = (thuTu: string, dk: string) => `(SELECT m.attempt_id FROM case_milestones m JOIN assessment_attempts a ON a.id = m.attempt_id
    WHERE m.case_id = iv.case_id AND m.kind IN ('opened', 'repeat')${dk} ORDER BY m.created_at ${thuTu}, m.id ${thuTu} LIMIT 1)`;
const CHON_MOC = `SELECT iv.*, sc.cycle_id AS case_cycle_id, cy.exam_period_id, cy.exam_month, cy.exam_date,
       ep.code AS exam_week_code, ep.week_start AS exam_week_start,
       ${TUAN_MT_KE_SQL('src')} AS tuan_mt_ke,
       (SELECT nx.id FROM assessment_attempts nx WHERE nx.cycle_id = src.cycle_id AND nx.attempt_no > src.attempt_no AND ${BO_MT_THEM_SQL('nx')} AND nx.status != 'cancelled' AND NOT ${LUOT_DA_XOA_SQL('nx')}
         ORDER BY nx.attempt_no LIMIT 1) AS mt_ke,
       (SELECT p.week_start FROM assessment_attempts l JOIN report_periods p ON p.id = l.planned_period_id
         WHERE l.cycle_id = sc.cycle_id AND l.kind = 'mock' AND l.status != 'cancelled'
         ORDER BY l.attempt_no DESC LIMIT 1) AS tuan_mt_cuoi
     FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id
     LEFT JOIN learning_cycles cy ON cy.id = sc.cycle_id
     LEFT JOIN report_periods ep ON ep.id = cy.exam_period_id
     LEFT JOIN assessment_attempts src ON src.id = COALESCE(iv.moc_tu_luot, ${SRC_PA('DESC', ' AND m.created_at <= iv.created_at')}, ${SRC_PA('ASC', '')})`;

/** Mốc từ một dòng `CHON_MOC` (thuần) — `span` / `batDau` truyền vào vì Xác nhận PA tính trước khi ghi. */
function mocTuDong(r: any, span: string, batDau: string): string | null {
  let chuNhatMt: string | null = null;
  if (span === 'until_next_mt') {
    /* Chỉ MT kế tiếp NGAY sau lượt sinh PA (cùng số với chữ "đến MT{n}"): chưa xếp tuần, hoặc tuần đã hết trước / đúng ngày bắt đầu → chưa có mốc (điền khi xếp lại). */
    const cn = r.tuan_mt_ke ? addDays(mondayOf(r.tuan_mt_ke), 6) : null;
    if (cn && cn > batDau) chuNhatMt = cn;
  }
  return mocQuyChe(span as AcademicSupportSpan, {
    ngayXacNhan: batDau, nextMtSunday: chuNhatMt,
    examDate: examDateTu(r) ?? mocTheoMtCuoi(r.tuan_mt_cuoi ? addDays(mondayOf(r.tuan_mt_cuoi), 6) : null, batDau),
  });
}

/** Mốc quy chế của MỘT PA (`span`, bắt đầu `batDau`) — một câu. NULL = chưa có lịch / ngày thi (điền sau). */
export function mocPaQuyChe(ivId: number, span: string, batDau: string): string | null {
  const r = db().prepare(`${CHON_MOC} WHERE iv.id = ?`).get(ivId) as any;
  return r ? mocTuDong(r, span, batDau) : null;
}

/**
 * Đợt 83c: ngày thi vừa bị bỏ (Hoàn tác, xoá trắng ô) mà lộ trình cũng chưa có MT cuối thì PA "đến lúc thi" không còn mốc nào để theo (OV-13a) → về trống, việc "Nhập dự kiến thi"
 * trở lại. Chỉ lần sửa ngày thi của HV đó; còn MT cuối thì `dienMocQuyChe` điền như cũ. Trong tx.
 */
export function boMocHetNgayThi(studentId: number): void {
  const conn = db();
  for (const iv of conn.prepare(`${CHON_MOC} WHERE sc.student_id = ? AND sc.status != 'done' AND (iv.preset = 1 OR iv.moc_tu_luot IS NOT NULL) AND iv.status = 'started' AND iv.closed_reason IS NULL
      AND iv.moc_quy_che = 'until_exam' AND iv.followup_due IS NOT NULL`).all(studentId) as any[]) {
    if (mocTuDong(iv, 'until_exam', iv.started_date ?? iv.cycle_started_on ?? demoToday())) continue;
    conn.prepare('UPDATE case_interventions SET followup_due = NULL, action_due = ?, updated_at = ? WHERE id = ?').run(hanKhiDoiMoc(iv, { ...iv, followup_due: null }, demoToday()), nowIso(), iv.id);
  }
}
export function dienMocQuyChe(theo: TheoMoc): number[] {
  const conn = db();
  docTruocGhi([() => keHoachMocQuyChe(theo), () => paChoCuoiKhoa(theo)]);   // một lượt mạng
  const doi = keHoachMocQuyChe(theo), bt = paChoCuoiKhoa(theo);
  for (const r of doi) conn.prepare('UPDATE case_interventions SET followup_due = ?, action_due = ?, updated_at = ? WHERE id = ?').run(r.moc, r.han, nowIso(), r.id);
  for (const r of bt) {
    const moc = mocCuoiKhoa(r.cycle_id ?? null, r.class_id ?? null);
    if (moc) conn.prepare('UPDATE case_interventions SET followup_due = ?, action_due = ?, updated_at = ? WHERE id = ? AND followup_due IS NULL').run(moc, hanKhiDoiMoc(r, { ...r, followup_due: moc }, demoToday()), nowIso(), r.id);
  }
  return doi.map((r) => r.id);
}
function paChoCuoiKhoa(theo: TheoMoc): any[] {
  const conn = db(), ids = theo.caseIds ?? [];
  /* PR-LT2a: PA Bổ trợ đang chạy mà lúc chạy chưa có lịch Cuối khoá — có lịch rồi thì lần đọc sau tự điền (mốc = hết CN tuần Cuối khoá). */
  const dkBt = `iv.kind = 'bo_tro' AND iv.status = 'started' AND iv.followup_due IS NULL AND iv.moc_quy_che = 'den_cuoi_khoa' AND sc.status != 'done'`;
  const chonBt = `SELECT iv.*, sc.cycle_id, (SELECT a.class_id FROM assessment_attempts a WHERE a.id = sc.attempt_id) AS class_id FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id`;
  const bt: any[] = [];
  if (theo.studentId != null) bt.push(...conn.prepare(`${chonBt} WHERE sc.student_id = ? AND ${dkBt}`).all(theo.studentId) as any[]);
  if (theo.studentIds?.length) bt.push(...conn.prepare(`${chonBt} WHERE sc.student_id IN (SELECT value FROM json_each(?)) AND ${dkBt}`).all(JSON.stringify(theo.studentIds)) as any[]);
  for (let i = 0; i < ids.length; i += 400) {
    const lo = ids.slice(i, i + 400);
    bt.push(...conn.prepare(`${chonBt} WHERE iv.case_id IN (${lo.map(() => '?').join(',')}) AND ${dkBt}`).all(...lo) as any[]);
  }
  return bt;
}

/**
 * logic-cham-case PR2 (PTA rà #2377): mốc PA quy chế điền NGAY ở đường GHI làm mốc đổi — xếp / dời / huỷ / tạo lại lịch lượt (`logSchedule`), lịch cả lớp,
 * lượt mới hàng loạt, đổi ngày thi — không chờ đêm, không ghi trong GET Công việc. Gom học viên trong giao dịch, điền MỘT lần ngay trước COMMIT
 * (`henTruocCommit`, như sổ nghĩa vụ); ngoài giao dịch: ngay. Lỗi điền mốc không chặn lần lưu lịch (hàm đêm `doi-chieu-so` là lưới an toàn).
 */
const choMoc = { luot: new Set<number>(), lop: new Set<number>(), hv: new Set<number>(), doi: new Map<number, MtDoi>() };
/**
 * Đợt 54 (N517 ①): lượt MT VỪA đổi tuần hoàn thành → PA "đến MT" đó đi theo (điền trước COMMIT). `tuanCu` (máy dời vì vắng, nghỉ, và lúc trả lại): chỉ PA đang khớp tuần
 * cũ, để dời đi rồi trả về là đúng mốc cũ; không truyền (người dời): cả PA có mốc lệch từ trước. Chỉ ghi nhớ: nơi gọi `logSchedule` hoặc `henDienMoc` ngay sau đó.
 */
export function mtDoiTuan(id: number, tuan: string, tuanCu?: string | null): void {
  const truoc = choMoc.doi.get(id);   // dời hai lần trong một lần lưu: PA còn ở tuần trước lần đầu
  choMoc.doi.set(id, { tuan: tuan.slice(0, 10), mocCu: !tuanCu || truoc?.mocCu === null ? null : truoc?.mocCu ?? addDays(mondayOf(tuanCu.slice(0, 10)), 6) });
}
export function henDienMoc(o: { luot?: readonly (number | null | undefined)[]; lop?: readonly number[]; hv?: readonly number[] }): void {
  for (const x of o.luot ?? []) if (typeof x === 'number') choMoc.luot.add(x);
  for (const x of o.lop ?? []) choMoc.lop.add(x);
  for (const x of o.hv ?? []) choMoc.hv.add(x);
  if (!henTruocCommit('moc-quy-che', xaMoc)) xaMoc();
}
/** Học viên của các lượt / lớp chờ điền mốc — CHỈ ĐỌC (`saveScore` gửi trước, Đợt 21). */
export const hvCuaMoc = (luot: readonly number[], lop: readonly number[]): number[] =>
  (db().prepare(`SELECT student_id AS id FROM assessment_attempts WHERE id IN (SELECT value FROM json_each(?))
          UNION SELECT student_id FROM enrollments WHERE status = 'active' AND class_id IN (SELECT value FROM json_each(?))`)
    .all(JSON.stringify(luot), JSON.stringify(lop)) as any[]).map((r) => r.id);
/** Điền ngay các mốc đang hẹn (không chờ COMMIT): gọi cuối vùng chụp để Hoàn tác trả được cả mốc, hạn PA. Không có gì hẹn → 0 câu. */
export function xaMoc(): void {
  const luot = [...choMoc.luot], lop = [...choMoc.lop], hv = new Set(choMoc.hv), doi = new Map(choMoc.doi);
  choMoc.luot.clear(); choMoc.lop.clear(); choMoc.hv.clear(); choMoc.doi.clear();
  if (!luot.length && !lop.length && !hv.size) return;
  try {
    if (luot.length || lop.length) {
      for (const id of hvCuaMoc(luot, lop)) hv.add(id);
    }
    if (hv.size) ghiNhe('moc-quy-che', () => dienMocQuyChe({ studentIds: [...hv], doi }));
  } catch (e) { console.error('[moc-quy-che] điền mốc sau đổi lịch lỗi (đêm điền lại)', e); }
}
/**
 * EM QUAY LẠI HỌC (K3-41, Q14): Tạm dừng dừng hạn Case bằng cách LỌC em `inactive` khỏi Việc / Báo QL; quay lại thì hạn tính lại từ ngày
 * quay lại — Case còn chờ (nguyên nhân / xác nhận PA) nhận hạn xác nhận mới, Case chưa có PA nhận hạn Thêm PA mới, PA đang chạy nhận hạn ghi kết quả mới. Chạy trong tx của nơi gọi.
 * Đợt 39b-3 (N499 ⑤): các kỳ PA SAU cũng đủ 4 tuần (`kyMoiTuNgay`). Trả mọi hạn đã đổi (trước, sau) — nhật ký giữ để Hoàn tác trả đúng (`ghiHanDoi(ds, true)`).
 * `ketThucTu` (Hoàn tác Kết thúc học: ngày đã Kết thúc): trả nguyên trạng, chỉ hạn TRÔI QUA trong lúc nghỉ mới tính lại; hạn chưa tới, hạn trễ từ trước và lưới PA giữ nguyên. Số câu không theo số Case, số PA.
 */
export function datLaiHanCase(studentId: number, homNay: string, ketThucTu?: string): HanDoi[] {
  const conn = db(), quayLai = ketThucTu === undefined;
  const docCase = () => conn.prepare(`SELECT id, sos_level, urgency, han_xac_nhan, NOT ${LA_CASE_MT('sos_cases')} AS thuong FROM sos_cases WHERE student_id = ? AND status != 'done' AND han_xac_nhan IS NOT NULL
      AND (NOT EXISTS (SELECT 1 FROM case_issues ci WHERE ci.case_id = sos_cases.id AND ci.role = 'primary')
           OR EXISTS (SELECT 1 FROM case_interventions iv WHERE iv.case_id = sos_cases.id AND ${UNCONFIRMED_PRESET('iv')} AND iv.status = 'planned' AND iv.kind != 'bo_tro'))`)
    .all(studentId) as any[];
  const docPa = () => conn.prepare(`SELECT ${COT_KY_PA} FROM case_interventions WHERE status = 'started' AND action_due IS NOT NULL
      AND COALESCE(approval_state, '') != 'pending' AND case_id IN (SELECT id FROM sos_cases WHERE student_id = ? AND status != 'done')`).all(studentId) as any[];
  /* N219 A3: Mini Test chưa ghi — hạn đã trôi trong lúc dừng tính lại từ ngày quay lại (như Case), không hiện hạn cũ; hạn còn xa giữ nguyên. */
  /* rà A3 (5): chỉ hạn ĐÃ trôi (han < hôm nay); nhóm bổ trợ có Case mà mọi Case đã đóng → không dời. */
  const docMiniTest = () => conn.prepare(`SELECT id, ngay_du_kien, han FROM mini_test WHERE student_id = ? AND ty_le IS NULL AND khong_lam IS NULL AND han < ?
      AND (NOT EXISTS (SELECT 1 FROM case_interventions iv WHERE iv.nhom_bo_tro = mini_test.nhom_bo_tro)
        OR EXISTS (SELECT 1 FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id WHERE iv.nhom_bo_tro = mini_test.nhom_bo_tro AND sc.status != 'done'))`)
    .all(studentId, homNay) as any[];
  const docThemPa = () => (quayLai ? hanThemPaTuNgay(studentId, homNay) : []);
  docKhiMo([docCase, docPa, docMiniTest, docThemPa]);   // một lượt mạng; đọc hết trước câu ghi đầu
  const muon = (a: string, b: string) => (a > b ? a : b);
  const ds: HanDoi[] = [
    /* PR-HAN: hạn theo mức từng Case (5 ngày; Gấp / SOS 3: 3 ngày). */
    ...docCase().map((c): HanDoi => ['xac_nhan', c.id, [c.han_xac_nhan], [hanXacNhan(homNay, { sosLevel: c.sos_level, urgency: c.urgency, thuong: !!c.thuong })]]),
    ...docThemPa(),
    /* OV-12a: quay lại học = hạn kỳ 1 tính từ ngày quay lại (đủ một kỳ, không phải hạn ngay hôm sau). */
    ...docPa().map((iv): HanDoi => {
      const pa = paKyCua(iv), k = quayLai ? kyMoiTuNgay(iv, homNay) : null, han = k?.han ?? hanTuNgay(homNay, pa);
      return ['pa', iv.id, [iv.action_due, iv.ky_4_tuan_tu], [han, k?.ky4Tu ?? iv.ky_4_tuan_tu ?? (canKy4Tuan(iv.kind, pa.batDau, iv.so_buoi) ? han : null)]];
    }),
    ...docMiniTest().map((m): HanDoi => ['mini_test', m.id, [m.ngay_du_kien, m.han], [muon(m.ngay_du_kien, homNay), muon(m.han, addDays(homNay, HAN_HANG.mini_test))]]),
  ].filter(([loai, , truoc]) => { const han = String(truoc[loai === 'mini_test' ? 1 : 0]); return quayLai || (han >= ketThucTu && han < homNay); });
  ghiHanDoi(ds);
  return ds;
}

/**
 * OV-13a (A, chủ SP 15/10): KỸ NĂNG ĐÃ ĐẠT kỳ vọng (lượt MT sau — mốc `passed`; hoặc Overall đạt — mốc `overall_dat`) → PA quy chế ĐANG CHẠY của Case sang
 * "Kết quả cuối": mốc `dat_ky_vong`, `followup_due` = ngày đạt (không muộn hơn hôm nay / mốc cũ) nên lần ghi tới là lần cuối (`laLanGhiCuoi`), hạn ghi
 * như kỳ thường (`action_due` giữ; PA 4 tuần: muộn hơn giữa hạn đang có và HÔM NAY + 2, `ngayDat` là thứ Hai tuần MT nên không dùng — N469, `hanKhiDat`). Ghi xong PA khép → Case Hoàn thành được. PA chờ xác nhận / Bổ trợ không đụng. Một dòng lịch sử mỗi PA. Trả id PA đã đổi.
 */
export function paSangKetQuaCuoi(caseIds: readonly number[], ngayDat: string, actor: number | null, chiPa?: readonly number[]): number[] {
  const conn = db();
  const moc = ngayDat < demoToday() ? ngayDat : demoToday();
  const doi: number[] = [];
  theoLo([...new Set(caseIds)], (lo, ph) => {
    for (const iv of conn.prepare(`SELECT case_id, ${COT_KY_PA} FROM case_interventions WHERE case_id IN (${ph}) AND preset = 1 AND status = 'started'
        AND confirmed_at IS NOT NULL AND moc_quy_che IN ('one_month', 'until_next_mt', 'until_exam')`).all(...lo) as any[]) {
      if (chiPa && !chiPa.includes(iv.id)) continue;
      conn.prepare(`UPDATE case_interventions SET moc_quy_che = ?, followup_due = CASE WHEN followup_due IS NOT NULL AND followup_due < ? THEN followup_due ELSE ? END,
          action_due = ?, updated_at = ? WHERE id = ?`).run(MOC_DAT_KY_VONG, moc, moc, hanKhiDat(iv, demoToday()), nowIso(), iv.id);
      conn.prepare(`INSERT INTO sos_case_history (case_id, field, old_value, new_value, actor_user_id, created_at) VALUES (?, 'pa_moc', ?, ?, ?, ?)`)
        .run(iv.case_id, iv.moc_quy_che, MOC_DAT_KY_VONG, actor, nowIso());
      doi.push(iv.id);
    }
  });
  return doi;
}

/**
 * XÁC NHẬN PA THEO QUY CHẾ (Q28-3, §3.1d Planning tự quyết, K3-46): PA chờ xác nhận → đang chạy TỪ HÔM NAY. Mốc quy chế tính từ ngày
 * xác nhận (`mocQuyChe`); chưa có lịch / ngày thi thì để trống, điền sau (`dienMocQuyChe`). Đổi người thực hiện được; loại PA thì không.
 * Chỉ hàm này đặt `confirmed_at` + `confirmed_by` (người).
 */
export type VaoXacNhanPa = {
  performerSelf?: boolean; performerUserId?: number | null; performerName?: string | null; description?: string | null;
  /** PR-PA (§8): Số buổi — cùng luật Thêm PA (loại có Số buổi, 1–60; không gửi = giữ). TU11: PA Tutor quy chế SOS không nhận (giữ giá trị cũ). */
  soBuoi?: unknown;
  /** OV-13c: ngày bắt đầu (YYYY-MM-DD, lùi ≤ 7 ngày, tới ≤ 30 ngày); không gửi = hôm nay như cũ. Mốc quy chế, hạn kết quả tính từ ngày này. */
  batDau?: unknown;
  /** N331: HV còn PA đang chạy ở kỹ năng này → bắt buộc: Chạy thêm · Thay (`thayIds`) · Giữ (`lyDo` cho Head). Không PA nào chạy: không gửi. */
  chon?: unknown; thayIds?: unknown; lyDo?: unknown;
  /** Đợt 42a: nhận xét kỳ này (SOS mới, quy chế cùng loại) → dòng lịch sử Case. */ nhanXet?: unknown;
};
/** Đợt 28a (N437): cả lần xác nhận đi giao dịch gộp (`ghiGop`, db.ts); luật và câu ghi ở các hàm dưới. */
export const xacNhanPaQuyChe = (...a: Parameters<typeof xacNhanPaGop>): ReturnType<typeof xacNhanPaGop> => ghiGop(() => xacNhanPaGop(...a));
function xacNhanPaGop(p: Principal, interventionId: number, input: VaoXacNhanPa, o: XacNhanTrongLo = {}): ReturnType<typeof xacNhanPaQuyCheGoc> {
  if (input.chon != null && !(LUA_CHON_PA as readonly unknown[]).includes(input.chon)) throw badRequest('Lựa chọn PA không hợp lệ.');
  docTruocGhi([() => docPaXacNhan(interventionId), () => trangThaiCaseCuaPa(interventionId), ...docChoCase(p, () => caseCuaPa(interventionId)),
    () => { const iv = docPaXacNhan(interventionId); if (iv?.moc_quy_che) mocPaQuyChe(iv.id, iv.moc_quy_che, demoToday()); }]);
  if (input.chon === 'giu') return giuPaGv(p, interventionId, input, o);
  /* Rà chặn cứng ⑦: Case đã hoàn thành → hỏi rồi Mở lại Case cùng giao dịch. Ghi kết quả (`chiGhi`) giữ câu chặn như cũ. */
  if (o.chiGhi) return xacNhanPaQuyCheGoc(p, interventionId, input, o);
  return moLaiRoiLam(p, caseCuaPa(interventionId), 'Case đã chốt — mở lại Case rồi xác nhận PA?', () => xacNhanPaQuyCheGoc(p, interventionId, input, o));
}
const docPaXacNhan = (id: number) => db().prepare(`SELECT iv.*, sc.status AS case_status, sc.cycle_id AS case_cycle_id FROM case_interventions iv
      JOIN sos_cases sc ON sc.id = iv.case_id WHERE iv.id = ?`).get(id) as any;
/** Đợt 28a (N437): câu kiểm quyền + trạng thái Case của `caseCua()` — khai để đi chung lượt mạng. */
const docChoCase = (p: Principal, caseCua: () => number | null | undefined): (() => unknown)[] => [
  ...docChoQuyenCase(p, caseCua), () => { const id = caseCua(); if (id) sosCaseState(id); }];
function xacNhanPaQuyCheGoc(p: Principal, interventionId: number, input: VaoXacNhanPa, o: XacNhanTrongLo) {
  const conn = db();
  const iv = docPaXacNhan(interventionId);
  if (!iv) throw notFound('Không tìm thấy phương án.');
  if (!o.daKiemQuyen) caseAccess(iv.case_id).requireEdit(p, EDIT_MESSAGE);
  if (!iv.preset) throw badRequest('Phương án này không phải PA theo quy chế — không cần xác nhận.');
  if (iv.kind === 'bo_tro') throw badRequest('PA bổ trợ chạy khi Xác nhận Case — không xác nhận riêng.');
  if (iv.case_status === 'done') throw badRequest('Case đã đóng — không còn xác nhận PA được.');
  if (iv.confirmed_at || iv.status !== 'planned') throw badRequest('PA này đã được xác nhận rồi.');
  const stCase = sosCaseState(iv.case_id);
  kiemCoMoTa(stCase);
  const rutKtd = !!stCase.choDuyetKhongTheoDoi;   // RKC-2b: như Xác nhận Case
  if (rutKtd) canXacNhan(CAU_RUT_KTD, undefined, NUT_RUT_KTD);
  /* PR-S4F #9 (Q28-5): mô tả phải do người xác nhận gửi lên — không lấy mô tả máy gán thay (xác nhận "nguyên văn" thì gửi lại đúng chữ đó). */
  if (typeof input.description !== 'string' || !input.description.trim()) {
    throw badRequest('Thiếu mô tả PA — ghi hướng dẫn, trọng tâm và ai thực hiện rồi mới xác nhận.');
  }
  const description = gonMau(input.description, MAU_NOI_DUNG_PA);
  if (chuThat(description, MAU_NOI_DUNG_PA).length < CHU_TOI_THIEU_CASE) throw loi(400, 'Mô tả PA cần ít nhất {n} ký tự — nêu hướng dẫn, trọng tâm và ai thực hiện.', { n: CHU_TOI_THIEU_CASE });
  if (vuotTran(description, TRAN_CHU.noiDungPa, iv.description)) throw loi(400, '{ten}: Tối đa {toiDa} ký tự (đang có {n}).', { ten: 'Mô tả ngắn', toiDa: TRAN_CHU.noiDungPa, n: description.length });   // N35
  /* PR-PA (§8): như Sửa PA — không gửi khoá người = giữ người máy gán. */
  const { performerUserId, performerName } = nguoiSauSua(p, iv, input);
  /* TU11 (chủ SP 19/11, gỡ kẹt PA chờ xác nhận): PA Tutor quy chế SOS thôi bắt / thôi nhận "Số buổi / 2 tuần" — GV ghi "a / b" ở lần Ghi kết quả đầu. */
  const tutorQuyChe = iv.kind === 'tutor' && (MOC_QUY_CHE_SOS as readonly string[]).includes(iv.moc_quy_che);
  const soBuoi = tutorQuyChe ? (iv.so_buoi ?? null) as number | null : soBuoiMoi(iv, input.soBuoi, 0);
  const today = demoToday();
  const batDau = batDauHopLe(input.batDau, today);
  const moc = iv.moc_quy_che ? mocPaQuyChe(iv.id, iv.moc_quy_che, batDau) : null;   // OV-13a (B) + OV-13c: mốc tính từ ngày bắt đầu
  const docHvCase = () => conn.prepare('SELECT student_id, cycle_id FROM sos_cases WHERE id = ?').get(iv.case_id) as any;
  docKhiMo([...(input.chon != null ? docChoChonPa(p, iv) : [() => paDangChay(p, iv.case_id)]), () => soPaDangChay(iv.case_id, iv.id), () => dongBoTrangThaiCase(iv.case_id), docHvCase]);
  return tx(() => {
    /* N331: danh sách PA đang chạy đọc TRONG giao dịch (thẻ Head cũ rút trước, PA gốc của thẻ về danh sách). Ghi kết quả lần đầu (`nguon`) = Chạy thêm ngầm. */
    if (input.chon != null) {
      rutTheCu([iv.case_id], p.userId);
      const nay = conn.prepare('SELECT status, superseded_by FROM case_interventions WHERE id = ?').get(iv.id) as any;
      if (nay.status !== 'planned') throw conflict('MT mới hơn đã có PA chờ chọn — mở lại để chọn.');
      iv.superseded_by = nay.superseded_by;
    }
    let ds = paDangChay(p, iv.case_id);
    if (ds.length && input.chon == null && !o.nguon) throw conPaChay();
    let thay = input.chon === 'thay' ? paBiThay(ds, iv.case_id, input.thayIds) : [];
    const caseKia = [...new Set(thay.map((g) => g.case_id as number))].filter((id) => id !== iv.case_id);
    if (caseKia.length) { rutTheCu(caseKia, p.userId); ds = paDangChay(p, iv.case_id); thay = paBiThay(ds, iv.case_id, input.thayIds); }
    const chon = ds.length ? theoDoiChon(ds, iv.case_id, () => {
      for (const g of thay) thayPa(g, iv, p.userId);
      keoPaToiMoc(ds.filter((g) => !thay.includes(g)), iv);
      ghiLichSuChon(iv, thay.length ? 'thay' : 'them', thay, p.userId, null, docNhanXetKy(input.nhanXet));
    }) : null;
    /* N157 (chủ SP 09/12): PA quy chế chạy CÙNG PA của GV — tối đa 3 PA đang chạy, kiểm sau khi trừ PA bị thay. */
    if (soPaDangChay(iv.case_id, iv.id) >= TOI_DA_PA_CHAY) throw badRequest(LY_DO_DU_PA);
    if (rutKtd) rutKhongTheoDoiTrongTx(conn, p, iv.case_id);
    conn.prepare(`UPDATE case_interventions SET description = ?, performer_user_id = ?, performer_name = ?, so_buoi = ?, status = 'started', started_date = ?,
        cycle_no = 1, cycle_started_on = ?, action_due = ?, followup_due = ?, confirmed_by = ?, confirmed_at = ?, closed_reason = NULL, superseded_by = NULL, updated_at = ? WHERE id = ?`)
      .run(description, performerUserId, performerName, soBuoi, batDau, batDau, hanKyGhiKetQua(batDau, today, soBuoi as any, moc), moc, p.userId, nowIso(), nowIso(), interventionId);   // N131 ①
    datKy4Tuan(conn, interventionId, iv.kind, batDau, soBuoi);
    /* Sửa bản máy gán lúc xác nhận thì giữ bản gợi ý trong lịch sử (PR-S2 S2, Q7). */
    let revId: number | null = null;
    if (description !== iv.description || performerUserId !== (iv.performer_user_id ?? null) || performerName !== (iv.performer_name ?? null)
        || soBuoi !== (iv.so_buoi ?? null)) {
      revId = ghiBanDieuChinh({
        iv, source: 'confirm_edit', on: today, actorUserId: p.userId, followupId: null, reason: CONFIRM_EDIT_REASON,
        /* Mốc quy chế, ngày bắt đầu không phải "điều chỉnh". */
        after: { description, performerUserId, performerName, followupDue: iv.followup_due ?? null, soBuoi, startedDate: iv.started_date ?? null },
      });
    }
    dongBoTrangThaiCase(iv.case_id);
    xetXongPa({ caseId: iv.case_id });
    const c = docHvCase();
    ghiHanhTrinh({
      studentId: c.student_id, cycleId: c.cycle_id ?? null, eventType: 'intervention', eventDate: today,
      title: `Xác nhận PA${o.nguon ? CHU_NGUON[o.nguon] : ''}: ${description.slice(0, 60)}`, detail: null,
      refTable: 'case_interventions', refId: interventionId, createdBy: p.userId, dedupKey: `preset-confirm:${interventionId}`,
    });
    ghiNhatKy({
      actorUserId: p.userId, action: 'case.preset.confirm', entityType: 'case_intervention', entityId: interventionId,
      entityLabel: `Case ${iv.case_id} · ${iv.kind}`, before: { description: iv.description, hoanTac: chupPa(iv) }, after: { description, followupDue: moc, performerUserId, revId, ...(o.nguon ? { nguon: o.nguon } : {}), ...(chon ? { chon: input.chon ?? 'them', ...chon } : {}) },
    });
    return o.chiGhi ? null : caseDetail(p, iv.case_id);
  });
}
/**
 * OV-13c: ngày bắt đầu PA khi xác nhận — không gửi = hôm nay. Lùi tối đa 7 ngày (rà #412: lùi xa thì kỳ Ghi kết quả đầu tiên quá hạn ngay),
 * tới tối đa 30 ngày; sai dạng / ngoài khoảng → 400. Hạn kỳ đầu còn được kẹp không trước hôm nay (`hanKyGhiKetQua(batDau, homNay)`).
 */
function batDauHopLe(v: unknown, homNay: string): string {
  if (v === undefined || v === null || v === '') return homNay;
  if (!isIsoDate(v)) throw badRequest('Ngày bắt đầu không hợp lệ.');
  const d = diffDays(v, homNay);
  /* RKC-2b: lùi xa được (ghi bù PA đã làm từ trước) — hạn kỳ đầu vẫn kẹp không trước hôm nay. Tới quá 30 ngày vẫn giữ (PA chưa bắt đầu thì chưa xác nhận). */
  if (d > 30) throw badRequest('Ngày bắt đầu tới tối đa 30 ngày — PA bắt đầu xa hơn thì xác nhận gần ngày đó.');
  return v;
}

// ---------------------------------------------------------------- HOAN-TAC-XN: Hoàn tác Xác nhận PA · Xác nhận Case (luật N3)

/**
 * Kiểm chung của các đường Hoàn tác xác nhận — gọi TRONG giao dịch. Chỉ người đã xác nhận lần gần nhất (`action`) → không thì 403 (kiểm trước); nhật ký MỚI
 * NHẤT của đối tượng phải là chính lần đó — có gì ghi sau (Sửa PA, Sửa Case, đã hoàn tác…) → 409; trong `HOAN_TAC_PA_MS` + 5 s → không thì 409.
 */
export function nhatKyXacNhan(p: Principal, entityType: string, id: number, action: string, buocTiep: 'Sửa PA nếu cần.' | 'Sửa Case nếu cần.'): { nk: any; truoc: any; sau: any } {
  const nk = db().prepare('SELECT * FROM audit_logs WHERE entity_type = ? AND action = ? AND entity_id = ? ORDER BY id DESC LIMIT 1').get(entityType, action, id) as any;
  if (nk && nk.actor_user_id !== p.userId) throw loi(403, 'Chỉ người vừa xác nhận hoàn tác được. {buoc}', { buoc: buocTiep });
  const cuoi = db().prepare('SELECT id FROM audit_logs WHERE entity_type = ? AND entity_id = ? ORDER BY id DESC LIMIT 1').get(entityType, id) as any;
  if (!nk || cuoi?.id !== nk.id) throw loi(409, 'Không còn hoàn tác được — đã có thay đổi sau lần xác nhận. {buoc}', { buoc: buocTiep });
  if (!duocHoanTacPa(nk.created_at, Date.now())) throw loi(409, 'Đã quá thời gian hoàn tác. {buoc}', { buoc: buocTiep });
  let truoc: any = null, sau: any = null;
  try { truoc = JSON.parse(nk.before_json ?? 'null'); sau = JSON.parse(nk.after_json ?? 'null'); } catch { /* nhật ký hỏng — chặn dưới */ }
  if (!truoc?.hoanTac) throw loi(409, 'Lần xác nhận này ghi trước khi có Hoàn tác. {buoc}', { buoc: buocTiep });
  return { nk, truoc, sau };
}
/**
 * Lý do chặn Hoàn tác xác nhận Case (null = được): kết quả ghi từ lúc xác nhận (`nk.created_at`) ở Case, hay mọi kết quả của PA trong `paIds` (PA lần xác nhận
 * này đổi) · PA khác của Case đang được xác
 * nhận từ lúc đó (`nk.created_at`) · PA có nhật ký SAU dòng `nk` ngoài xác nhận / hoàn tác xác nhận (Sửa PA, Kết thúc PA…). Xác nhận rồi hoàn tác PA → không chặn.
 */
export function chanPaSauXacNhan(conn: any, nk: { id: number; created_at: string }, caseId: number, paIds: readonly number[]): string | null {
  const ids = JSON.stringify(paIds);
  if (conn.prepare(`SELECT 1 FROM case_followups WHERE (case_id = ? AND created_at >= ?) OR intervention_id IN (SELECT value FROM json_each(?)) LIMIT 1`).get(caseId, nk.created_at, ids)) {
    return 'PA đã có kết quả — không hoàn tác được; sửa kết quả nếu cần.';
  }
  if (conn.prepare(`SELECT 1 FROM case_interventions WHERE case_id = ? AND id NOT IN (SELECT value FROM json_each(?)) AND confirmed_at >= ? LIMIT 1`).get(caseId, ids, nk.created_at)) {
    return 'Đã xác nhận PA sau đó — hoàn tác Xác nhận PA trước.';
  }
  if (conn.prepare(`SELECT 1 FROM audit_logs WHERE id > ? AND entity_type = 'case_intervention' AND action NOT IN ('case.preset.confirm', 'case.preset.confirm_undo')
      AND entity_id IN (SELECT id FROM case_interventions WHERE case_id = ? UNION SELECT value FROM json_each(?)) LIMIT 1`).get(nk.id, caseId, ids)) {
    return 'PA của Case đã đổi sau lần xác nhận — sửa PA hoặc sửa Case nếu cần.';
  }
  return null;
}

/**
 * HOÀN TÁC XÁC NHẬN PA (HOAN-TAC-XN, dải "✓ Đã xác nhận PA · Hoàn tác") — đảo `xacNhanPaQuyChe`: PA về đúng như trước (chờ xác nhận; mô tả, người,
 * số buổi, ngày, hạn cũ — `before.hoanTac`), bỏ bản lịch sử "sửa lúc xác nhận" + mốc Hành trình; Case đồng bộ lại → việc "Xác nhận PA" hiện lại cùng hạn
 * (hạn ở Case, không đổi), việc "Ghi kết quả" mất. Quyền như Xác nhận PA + chỉ người vừa xác nhận. Chặn (409): quá giờ · đã có kết quả · PA đổi sau đó ·
 * Case đã đóng. Nhật ký `case.preset.confirm_undo`. Trả Case.
 */
export function hoanTacXacNhanPa(p: Principal, interventionId: number) {
  const conn = db();
  const iv = conn.prepare('SELECT * FROM case_interventions WHERE id = ?').get(interventionId) as any;
  if (!iv) throw notFound('Không tìm thấy phương án.');
  caseAccess(iv.case_id).requireEdit(p, EDIT_MESSAGE);
  return tx(() => {
    const { nk, truoc, sau } = nhatKyXacNhan(p, 'case_intervention', interventionId, 'case.preset.confirm', 'Sửa PA nếu cần.');
    if ((conn.prepare('SELECT status FROM sos_cases WHERE id = ?').get(iv.case_id) as any)?.status === 'done') throw conflict('Case đã đóng — Mở lại Case trước.');
    if (conn.prepare('SELECT 1 FROM case_followups WHERE intervention_id = ? LIMIT 1').get(interventionId)) throw conflict('PA đã có kết quả — không hoàn tác được; sửa kết quả nếu cần.');
    const chan = chanTraChonPa(conn, nk, sau);
    if (chan) throw conflict(chan);
    traPa(conn, interventionId, truoc.hoanTac);
    traChonPa(conn, sau);
    if (sau?.revId) conn.prepare('DELETE FROM case_intervention_revisions WHERE id = ? AND intervention_id = ?').run(sau.revId, interventionId);
    conn.prepare('DELETE FROM journey_events WHERE dedup_key = ?').run(`preset-confirm:${interventionId}`);
    dongBoTrangThaiCase(iv.case_id);
    xetXongPa({ caseId: iv.case_id });
    writeAudit({ actorUserId: p.userId, action: 'case.preset.confirm_undo', entityType: 'case_intervention', entityId: interventionId,
      entityLabel: `Case ${iv.case_id} · ${iv.kind}`, before: sau, after: truoc.hoanTac });
    return caseDetail(p, iv.case_id);
  });
}

/**
 * RKC-2b ③: Hoàn tác lần ghi Kết quả ĐẦU TIÊN đã xác nhận ngầm PA → PA về chờ xác nhận đúng như trước (bản chụp `hoanTac` của lần xác nhận đó), bản lịch sử
 * + mốc Hành trình của lần xác nhận gỡ. Giữ xác nhận khi PA còn kết quả khác, PA có thay đổi khác sau lần xác nhận (Sửa PA…), hay người hoàn tác không phải người đã xác nhận. Gọi TRONG giao dịch, sau khi
 * đảo kết quả. Trả `true` khi đã trả PA về chờ.
 */
export function traXacNhanNgam(p: Principal, interventionId: number): boolean {
  const conn = db();
  if (conn.prepare('SELECT 1 FROM case_followups WHERE intervention_id = ? LIMIT 1').get(interventionId)) return false;
  const nk = conn.prepare(`SELECT * FROM audit_logs WHERE entity_type = 'case_intervention' AND action = 'case.preset.confirm' AND entity_id = ? ORDER BY id DESC LIMIT 1`)
    .get(interventionId) as any;
  if (!nk || nk.actor_user_id !== p.userId) return false;   // chỉ người đã ghi (= đã xác nhận ngầm) — như Hoàn tác xác nhận PA
  let truoc: any = null, sau: any = null;
  try { truoc = JSON.parse(nk.before_json ?? 'null'); sau = JSON.parse(nk.after_json ?? 'null'); } catch { return false; }
  if (sau?.nguon !== 'ghi_ket_qua' || !truoc?.hoanTac) return false;
  if (conn.prepare(`SELECT 1 FROM audit_logs WHERE entity_type = 'case_intervention' AND entity_id = ? AND id > ? AND action NOT LIKE 'case.result.%' LIMIT 1`)
    .get(interventionId, nk.id)) return false;
  if (chanTraChonPa(conn, nk, sau)) return false;
  const iv = conn.prepare('SELECT case_id, kind FROM case_interventions WHERE id = ?').get(interventionId) as any;
  traPa(conn, interventionId, truoc.hoanTac);
  traChonPa(conn, sau);
  if (sau.revId) conn.prepare('DELETE FROM case_intervention_revisions WHERE id = ? AND intervention_id = ?').run(sau.revId, interventionId);
  conn.prepare('DELETE FROM journey_events WHERE dedup_key = ?').run(`preset-confirm:${interventionId}`);
  dongBoTrangThaiCase(iv.case_id);
  xetXongPa({ caseId: iv.case_id });
  writeAudit({ actorUserId: p.userId, action: 'case.preset.confirm_undo', entityType: 'case_intervention', entityId: interventionId,
    entityLabel: `Case ${iv.case_id} · ${iv.kind}`, before: sau, after: truoc.hoanTac });
  return true;
}

/**
 * HOÀN TÁC XÁC NHẬN CASE (HOAN-TAC-XN) — đảo `xacNhanCase`: nhóm nguyên nhân vừa thêm gỡ, mức / mô tả / tên về cũ, PA cùng nhóm Bổ trợ về đúng bản chụp
 * — CHỈ PA lần này đổi (PA vừa chạy về chờ; Sửa PA lúc xác nhận bỏ đúng bản lịch sử của lần đó), mốc + Hành trình của lần xác nhận gỡ; Case đồng bộ → việc
 * "Xác nhận Case" hiện lại cùng hạn. PA đó đã đổi tiếp sau (lần xác nhận môn khác cùng nhóm, sửa…) → 409.
 * Quyền như Xác nhận Case + chỉ người vừa xác nhận. Chặn (409): quá giờ · Case đổi sau đó · PA có kết quả / đổi sau đó · Case đã đóng. Nhật ký `case.confirm_undo`.
 */
export function hoanTacXacNhanCase(p: Principal, caseId: number) {
  const conn = db();
  const c = conn.prepare('SELECT * FROM sos_cases WHERE id = ?').get(caseId) as any;
  if (!c) throw notFound('Không tìm thấy Case');
  if (!coTheXacNhanCase(p, caseId)) throw forbidden(EDIT_MESSAGE);
  return tx(() => {
    const { nk, truoc, sau } = nhatKyXacNhan(p, 'sos_case', caseId, 'case.confirm', 'Sửa Case nếu cần.');
    type AnhPa = { id: number; case_id: number; truoc: Record<string, unknown>; sau: Record<string, unknown> };
    const h = truoc.hoanTac as { urgency: string | null; summary: string | null; title: string | null; issues: number[]; revIds: number[]; pa: AnhPa[];
      khep?: { chup: ChupCaseDong; giu: Record<string, unknown>[] } };
    const nay = conn.prepare('SELECT status, system_close_reason FROM sos_cases WHERE id = ?').get(caseId) as any;
    /* N272 a5: Case do CHÍNH lần xác nhận này máy khép (còn đúng lý do khép) → Hoàn tác mở lại; Case đóng cách khác → như cũ. */
    const moKhep = !!h.khep && nay?.status === 'done' && !!nay.system_close_reason;
    if (nay?.status === 'done' && !moKhep) throw conflict('Case đã đóng — Mở lại Case trước.');
    const paIds = h.pa.map((x) => x.id as number);
    const chan = chanPaSauXacNhan(conn, nk, caseId, paIds);
    if (chan) throw conflict(chan);
    /* PA lần này đổi mà dòng hiện tại khác bản "sau" (lần xác nhận khác của nhóm, sửa ngầm) → không đè. Mốc Cuối khoá điền sau (`dienMocQuyChe`) không tính, kể cả hạn đổi theo mốc đó (N469). */
    const hien = new Map((conn.prepare('SELECT * FROM case_interventions WHERE id IN (SELECT value FROM json_each(?))').all(JSON.stringify(paIds)) as any[]).map((r) => [r.id as number, chupPa(r)]));
    const khac = (a: Record<string, unknown> | undefined, b: Record<string, unknown>) => !a || COT_PA_XAC_NHAN.some((k) => k in b && k !== 'followup_due' && a[k] !== b[k] && !(k === 'action_due' && a.followup_due !== b.followup_due));
    if (h.pa.some((x) => khac(hien.get(x.id), x.sau))) throw conflict('PA của Case đã đổi sau lần xác nhận — sửa PA hoặc sửa Case nếu cần.');
    if (moKhep) {
      const r = moLaiCaseHeThongDong({ actorUserId: p.userId, studentId: c.student_id ?? 0, reason: nay.system_close_reason, chup: [h.khep!.chup], tinHieu: [], lyDo: 'Hoàn tác Xác nhận Case' });
      if (!r.moLai.length) throw conflict('Case đã đóng — Mở lại Case trước.');
      for (const g of h.khep!.giu) {
        const cot = Object.keys(g);
        conn.prepare(`INSERT OR IGNORE INTO viec_han_lan (${cot.join(', ')}) VALUES (${cot.map(() => '?').join(', ')})`).run(...cot.map((k) => g[k] as any));
      }
    }
    conn.prepare('DELETE FROM case_issues WHERE case_id = ? AND id NOT IN (SELECT value FROM json_each(?))').run(caseId, JSON.stringify(h.issues));
    capNhatMoTaLuc(conn, caseId);   // XM-VIEC-DUNG-HAN b: hoàn tác Xác nhận Case → ngày xong NULL
    conn.prepare('UPDATE sos_cases SET urgency = ?, summary = ?, title = ?, updated_at = ? WHERE id = ?').run(h.urgency, h.summary, h.title, nowIso(), caseId);
    conn.prepare('DELETE FROM case_milestones WHERE dedup_key = ?').run(`xac_nhan_case:${caseId}`);
    for (const x of h.pa) traPa(conn, x.id, x.truoc);
    conn.prepare('DELETE FROM case_intervention_revisions WHERE id IN (SELECT value FROM json_each(?))').run(JSON.stringify(h.revIds));
    /* Mốc "PA bổ trợ bắt đầu" chỉ của PA lần này chạy (PA môn khác chạy từ trước giữ mốc của nó). */
    const vuaChay = h.pa.filter((x) => x.truoc.status === 'planned' && x.sau.status === 'started').map((x) => `bo-tro-chay:${x.id}`);
    conn.prepare('DELETE FROM journey_events WHERE dedup_key IN (SELECT value FROM json_each(?))').run(JSON.stringify([`case-confirm:${caseId}`, ...vuaChay]));
    for (const id of new Set([caseId, ...h.pa.map((x) => x.case_id as number)])) dongBoTrangThaiCase(id);
    writeAudit({ actorUserId: p.userId, action: 'case.confirm_undo', entityType: 'sos_case', entityId: caseId, entityLabel: caseTitleOf(c),
      before: sau, after: { urgency: h.urgency, summary: h.summary, title: h.title } });
    return caseDetail(p, caseId);
  });
}

/**
 * `KHÔNG CẦN THEO DÕI` (S4-5…S4-7, T23, YC-12.4): GVBM đúng kỹ năng (C02) hoặc Quản lý trong phạm vi GỬI Quản lý duyệt một thẻ `khong_theo_doi`
 * kèm lý do chọn nhanh. Case CHƯA đóng: hàng Case "Chờ Quản lý duyệt · không theo dõi", việc Xác nhận nguyên nhân rời Việc của GVBM và không
 * sinh Báo QL (`awaitingCauseCaseIds` loại thẻ đang chờ). Duyệt → `apDungKhongTheoDoi`; Từ chối → `tuChoiKhongTheoDoi` (hạn mới theo `hanXacNhan`).
 *
 * OV-12c: mở khi Case còn chờ (Xác nhận Case lớp thường · Xác nhận PA của Case MT có nguyên nhân sẵn) — đã có PA chạy / kết quả thì kết thúc bằng Chốt Case.
 * QL kiêm GVBM tự gửi thì tự duyệt được như mọi thẻ (Q-D, Câu hỏi 2 = A: thẻ ghi "tự duyệt", báo Quản trị).
 */
export function guiKhongTheoDoi(p: Principal, caseId: number, input: { reasonCode?: string | null; reasonText?: string | null }) {
  const conn = db();
  const c = conn.prepare('SELECT * FROM sos_cases WHERE id = ?').get(caseId) as any;
  if (!c) throw notFound('Không tìm thấy Case');
  caseAccess(caseId).requireEdit(p, EDIT_MESSAGE);
  if (c.status === 'done') throw badRequest('Case này đã đóng rồi.');
  const st = sosCaseState(caseId);
  if (!st.fromSos) {
    throw badRequest('Chỉ Case hệ thống tạo từ kết quả Test mới gửi "Không cần theo dõi" được — Case này không phải Case hệ thống tạo.');
  }
  if (st.choDuyetKhongTheoDoi) throw badRequest('Case đã gửi "Không cần theo dõi" — đang chờ Head duyệt.');
  /* OV-12c: mở cả ở bước chờ xác nhận PA (Case MT có nguyên nhân sẵn) — chặn chỉ khi đã có PA chạy / kết quả (dưới). */
  const { code, text, lyDo } = lyDoKhongTheoDoi(input);
  const started = conn
    .prepare(`SELECT COUNT(*) n FROM case_interventions iv WHERE iv.case_id = ? AND iv.status != 'cancelled'
                AND NOT ${UNCONFIRMED_PRESET('iv')} AND NOT ${PA_QUY_CHE_CHUA_GHI('iv')}`)
    .get(caseId) as any;
  const followed = conn.prepare('SELECT COUNT(*) n FROM case_followups WHERE case_id = ?').get(caseId) as any;
  /* RKC-2c ④ (PTA 07/11): Case đã có PA chạy / kết quả vẫn gửi được — hỏi nêu hệ quả; QL duyệt thì PA đang chạy dừng (`apDungKhongTheoDoi`). */
  if (started.n > 0 || followed.n > 0) {
    canXacNhan('Case đang có PA chạy — vẫn gửi "Không cần theo dõi"? PA đang chạy sẽ dừng khi Head duyệt.', undefined, 'Vẫn gửi');
  }
  const today = demoToday();
  return tx(() => {
    const id = taoYeuCau(conn, {
      loai: 'khong_theo_doi', doiTuongLoai: 'sos_case', doiTuongId: caseId, hocVienId: c.student_id ?? null,
      nguoiXin: p.userId, lyDo, duLieu: { reasonCode: code, reasonText: reasonNeedsText(code) ? text : null },
    });
    if (id === null) throw badRequest('Case đã gửi "Không cần theo dõi" — đang chờ Head duyệt.');
    ghiMoc(caseId, 'xin_khong_theo_doi', today, lyDo, p.userId);
    writeAudit({
      actorUserId: p.userId, action: 'case.dismiss.request', entityType: 'sos_case', entityId: caseId, entityLabel: `Không cần theo dõi · ${lyDo}`,
      after: { reason: code, yeuCauId: id },
    });
    return caseDetail(p, caseId);
  });
}

/** Lý do chọn nhanh của "Không cần theo dõi" — dùng chung lúc gửi và lúc người gửi Sửa thẻ (OV-7a). */
function lyDoKhongTheoDoi(input: { reasonCode?: unknown; reasonText?: unknown }): { code: string; text: string; lyDo: string } {
  const code = String(input.reasonCode ?? '');
  if (!(CASE_DISMISS_REASONS as readonly string[]).includes(code)) {
    throw loi(400, 'Chọn một lý do: {ds}.', { ds: CASE_DISMISS_REASONS.map((r) => CASE_DISMISS_REASON_LABEL[r]).join(' · ') });
  }
  const text = String(input.reasonText ?? '').trim();
  if (reasonNeedsText(code)) {
    const sai = kiemGhiRoKhac(text);
    if (sai) throw loi(400, 'Lý do "Khác": {loi}.', { loi: sai });
  }
  if (text.length > 500) throw badRequest('Lý do tối đa 500 ký tự.');
  return { code, text, lyDo: `${CASE_DISMISS_REASON_LABEL[code as CaseDismissReason]}${reasonNeedsText(code) ? ` — ${text}` : ''}` };
}

/** OV-7a: người gửi SỬA lý do thẻ "Không cần theo dõi" còn chờ (trong tx của hộp) — mốc "Xin không theo dõi" của Case đổi chữ theo. */
export function suaKhongTheoDoi(conn: any, yc: { doi_tuong_id: number }, input: { reasonCode?: unknown; reasonText?: unknown }) {
  const { code, text, lyDo } = lyDoKhongTheoDoi(input);
  conn.prepare(`UPDATE case_milestones SET note = ? WHERE id = (SELECT MAX(id) FROM case_milestones WHERE case_id = ? AND kind = 'xin_khong_theo_doi')`).run(lyDo, yc.doi_tuong_id);
  return { lyDo, duLieu: { reasonCode: code, reasonText: reasonNeedsText(code) ? text : null } };
}

/**
 * OV-7a: người gửi RÚT thẻ "Không cần theo dõi" còn chờ (trong tx của hộp, thẻ đã đóng) — Case về chờ nguyên nhân như trước khi gửi: mốc xin gỡ,
 * hạn xác nhận giữ nguyên (lúc gửi không đổi hạn), việc Xác nhận nguyên nhân về lại người phụ trách.
 */
/** RKC-2b: câu hỏi chung khi thêm PA / Xác nhận Case / Xác nhận PA lúc Case đang chờ QL duyệt "Không cần theo dõi". */
export const CAU_RUT_KTD = 'Case đang chờ Head duyệt "Không cần theo dõi" — rút đề nghị đó rồi lưu?';
export const NUT_RUT_KTD = 'Rút đề nghị và lưu';
/** RKC-2b: rút thẻ "Không cần theo dõi" đang chờ của Case (như người gửi bấm Rút — thẻ đóng `tu_dong`, mốc xin gỡ). Gọi TRONG giao dịch của nơi gọi. */
export function rutKhongTheoDoiTrongTx(conn: any, p: Principal, caseId: number): void {
  if (chotYeuCau(conn, { loai: 'khong_theo_doi', doiTuongLoai: 'sos_case', doiTuongId: caseId }, 'tu_dong', { nguoiDuyet: p.userId, lyDo: 'Đã thêm / xác nhận PA — rút "Không cần theo dõi"' })) {
    rutKhongTheoDoi(conn, { doi_tuong_id: caseId });
  }
}
export function rutKhongTheoDoi(conn: any, yc: { doi_tuong_id: number }) {
  conn.prepare(`DELETE FROM case_milestones WHERE id = (SELECT MAX(id) FROM case_milestones WHERE case_id = ? AND kind = 'xin_khong_theo_doi')`).run(yc.doi_tuong_id);
}

/**
 * QUẢN LÝ DUYỆT "Không cần theo dõi" — chạy TRONG giao dịch của hộp (`duyetYeuCau`), người duyệt đã được hộp kiểm quyền. Case đóng
 * (`dismiss_reason_*`, giữ lịch sử), PA quy chế chưa có kết quả tuần huỷ `khong_theo_doi` (không tính thất bại, không vào hiệu quả — K5-55); PR-S3F: huỷ MỌI PA planned/started.
 * Lỗi thì ném để hộp rollback cả thẻ.
 */
export function apDungKhongTheoDoi(conn: any, yc: { doi_tuong_id: number; du_lieu: string | null; ly_do: string | null }, nguoiDuyet: number | null) {
  const caseId = yc.doi_tuong_id;
  const c = conn.prepare('SELECT * FROM sos_cases WHERE id = ?').get(caseId) as any;
  if (!c) throw notFound('Không tìm thấy Case');
  if (c.status === 'done') throw badRequest('Case này đã đóng rồi.');
  let d: { reasonCode?: string; reasonText?: string | null } = {};
  try { d = JSON.parse(yc.du_lieu ?? '{}'); } catch { d = {}; }
  const code = String(d.reasonCode ?? 'other');
  dongKhongTheoDoi(conn, c, { reasonCode: code, reasonText: d.reasonText ?? null, note: `Không cần theo dõi · ${yc.ly_do ?? CASE_DISMISS_REASON_LABEL[code as CaseDismissReason] ?? ''}` }, nguoiDuyet);
}
/** Lõi đóng Case "không cần theo dõi" — thẻ Head duyệt và kỹ năng GVCN bỏ lúc chọn (`dongKyNangBo`, đợt 41b) dùng chung. TRONG tx, `c` = dòng `sos_cases` chưa đóng. */
export function dongKhongTheoDoi(conn: any, c: any, { reasonCode: code, reasonText, note }: { reasonCode: string; reasonText: string | null; note: string }, nguoiDuyet: number | null): void {
  const caseId = c.id as number, today = demoToday();
  const cancelled = conn
    .prepare(`UPDATE case_interventions SET status = 'cancelled', closed_reason = 'khong_theo_doi', updated_at = ?
               WHERE case_id = ? AND status IN ('planned', 'started')`)   // PR-S3F #2: MỌI PA còn sống, kể cả PA GV tự thêm lúc thẻ đang chờ (ngoài hiệu quả PA: chỉ `completed` được đếm)
    .run(nowIso(), caseId).changes;
  conn
    .prepare(`UPDATE sos_cases SET status = 'done', closed_at = ?, closed_by = ?, dismiss_reason_code = ?, dismiss_reason_text = ?,
                disposition = COALESCE(disposition, 'no_action'), outcome_note = ?, updated_at = ? WHERE id = ?`)
    .run(today, nguoiDuyet, code, reasonText, note, nowIso(), caseId);
  conn
    .prepare(`INSERT INTO sos_case_history (case_id, field, old_value, new_value, actor_user_id, created_at) VALUES (?, 'status', ?, 'done', ?, ?)`)
    .run(caseId, c.status, nguoiDuyet, nowIso());
  ghiMoc(caseId, 'ql_duyet_khong_theo_doi', today, null, nguoiDuyet);
  ghiMoc(caseId, 'closed', today, note, nguoiDuyet, `dismiss:${caseId}`);
  addJourney({
    studentId: c.student_id, cycleId: c.cycle_id ?? null, eventType: 'case_closed', eventDate: today,
    title: 'Không cần theo dõi', detail: note, refTable: 'sos_cases', refId: caseId, createdBy: nguoiDuyet, dedupKey: `case_dismiss:${caseId}`,
  });
  /* PR-UXF-b (R5-4): Báo phụ huynh theo CASE — môn của Case này rời việc Trao đổi với PH của mọi bài Giữa khoá nối với nó (còn môn khác thì việc còn; hết môn thì việc chưa làm tự rút). */
  for (const r of conn.prepare(`SELECT DISTINCT attempt_id FROM case_signals WHERE case_id = ? AND attempt_id IS NOT NULL`).all(caseId) as any[]) dongBoBaoPhCuaBai(r.attempt_id);
  writeAudit({
    actorUserId: nguoiDuyet, action: 'case.dismiss', entityType: 'sos_case', entityId: caseId, entityLabel: note,
    before: { status: c.status }, after: { status: 'done', reason: code, cancelledPlans: cancelled },
  });
}

/** QUẢN LÝ TỪ CHỐI "Không cần theo dõi" (trong tx của hộp): Case về bước chờ (Xác nhận Case / Xác nhận PA), hạn mới 5 ngày (MT Gấp / SOS 3: 3) từ ngày từ chối; báo GVBM phụ trách. */
export function tuChoiKhongTheoDoi(conn: any, yc: { doi_tuong_id: number; nguoi_xin: number | null }, nguoiDuyet: number, lyDo: string) {
  const caseId = yc.doi_tuong_id;
  const c = conn.prepare(`SELECT id, owner_user_id, sos_level, urgency, kck, NOT ${LA_CASE_MT('sos_cases')} AS thuong,
      (SELECT full_name FROM students WHERE id = sos_cases.student_id) AS hv FROM sos_cases WHERE id = ?`).get(caseId) as any;
  if (!c) throw notFound('Không tìm thấy Case');
  const today = demoToday();
  const han = c.kck ? null : hanXacNhan(today, { sosLevel: c.sos_level, urgency: c.urgency, thuong: !!c.thuong });   // OV-9: Case nhẹ không hạn
  conn.prepare('UPDATE sos_cases SET han_xac_nhan = ?, updated_at = ? WHERE id = ?').run(han, nowIso(), caseId);
  ghiMoc(caseId, 'ql_tu_choi_khong_theo_doi', today, lyDo, nguoiDuyet);
  /* Người xin đã nhận "Quản lý từ chối: …" từ hộp; GVBM phụ trách khác người xin thì báo riêng. */
  if (c.owner_user_id && c.owner_user_id !== yc.nguoi_xin && c.owner_user_id !== nguoiDuyet) {
    notify({ nhom: 'viec',
      userId: c.owner_user_id, kind: 'sos', title: `Bị từ chối · Không cần theo dõi · ${c.hv ?? 'học viên'}`.slice(0, 200),
      body: `${lyDo.slice(0, 120)} — ${c.thuong ? 'xác nhận Case' : 'xác nhận PA'}${han ? ` trước hết ${ngay(han, today)}` : ' (KCK, không hạn)'}`,
      entityType: 'sos_case', entityId: caseId, dedupKey: `tu_choi_ktd:${caseId}:${today}`,
    });
  }
}
