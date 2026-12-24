import { DS_JSON, THAM_SO_TOI_DA, chenNhieuDong, db, docTruocGhi, theoLo, tx } from '../db.ts';
import { SYSTEM_CLOSE_REASON_LABEL, caseDedupKey, categoryOf, laViecTvvBaoPh, type SystemCloseReason } from '../../../shared/domain/index.ts';
import { addDays, nowIso } from '../util.ts';
import { demoToday } from '../demoConfig.ts';
import { mondayOf } from '../platform/week.ts';
import { addJourney, ghiHanhTrinh, ghiNhatKy, writeAudit } from '../platform/audit.ts';
import { dongBoViecTvvLuot } from '../yThuc/baoPhTvv.ts';
import { dongBoViecTvv } from '../yThuc/phoiHop.ts';
import { LY_DO_KHI_MO_LAI } from './sosState.ts';
import { datDongKhep, henChuyenCase, kyCuoiXong } from './hanChuyenLop.ts';
import { chuKyHoc } from '../fasttrack/skillSchedule.ts';

/**
 * HỆ THỐNG TỰ ĐÓNG CASE — nơi DUY NHẤT (S16, S17; bảng luật lộ trình §3.9).
 *
 * Gọi từ (S16 — CHỈ khi em THÔI HỌC): `setStudentStatus(…, 'finished')`; `setOutcome` ("Kết luận lộ trình" FT) và `updateCycle` rời
 * `active` — hai đường này CHỈ khi nơi gọi truyền cờ `dongCaseKhiKetThuc: true`. Luồng "Lên lớp thường tiếp" của PR-LT hoàn tất khoá cũ
 * KHÔNG truyền cờ → Case đi theo em (§3.9). S17: các luồng chuyển lớp khác chương trình của PR-LT gọi `closeCasesOnProgrammeSwitch`.
 *
 * Mỗi Case: đóng (`status = 'done'`, `system_close_reason`), KHÔNG có `outcome`; PA `planned`/`started` → `cancelled` với
 * `closed_reason = 'system_closed'` (không có kết quả → không vào thống kê hiệu quả); PA đã xong giữ nguyên và VẪN tính hiệu quả (Q7);
 * ghi lịch sử, mốc "đóng", hành trình và audit. Tín hiệu còn chờ của cùng phạm vi bị thu hồi với cùng lý do. Chạy lại không làm gì thêm.
 */

/** Không import `normal/regular.ts` ở đây để khỏi vòng import cycles → systemClose → regular → attempts → cycles. */
function ratioOfCycle(cycleId: number | null | undefined): boolean | null {
  if (!cycleId) return null;
  const cy = db()
    .prepare(
      `SELECT cy.route, pg.scoring_mode AS m,
              (SELECT pg2.scoring_mode FROM assessment_attempts a JOIN classes c ON c.id = a.class_id
                 JOIN programmes pg2 ON pg2.code = c.programme_code WHERE a.cycle_id = cy.id ORDER BY a.id DESC LIMIT 1) AS m2
         FROM learning_cycles cy LEFT JOIN programmes pg ON pg.code = cy.programme_code WHERE cy.id = ?`,
    )
    .get(cycleId) as any;
  if (!cy) return null;
  if (cy.route) return false;
  const m = cy.m ?? cy.m2 ?? null;
  return m === null ? null : m === 'ratio';
}

/** Case thuộc chương trình nào: 'ratio' (lớp thường) · 'band' (Fast Track) · null khi không đủ căn cứ — KHÔNG đoán. */
export function programmeOfCase(c: { cycle_id?: number | null; category?: string | null; topic?: string | null; attempt_id?: number | null }): 'ratio' | 'band' | null {
  const byCycle = ratioOfCycle(c.cycle_id);
  if (byCycle !== null) return byCycle ? 'ratio' : 'band';
  const cat = c.category ?? categoryOf(c.topic);
  if (cat === 'writing1' || cat === 'writing2') return 'band';
  if (cat === 'writing') return 'ratio';
  if (c.attempt_id) {
    const r = db()
      .prepare(`SELECT pg.scoring_mode AS m FROM assessment_attempts a JOIN classes cl ON cl.id = a.class_id
                  LEFT JOIN programmes pg ON pg.code = cl.programme_code WHERE a.id = ?`)
      .get(c.attempt_id) as any;
    if (r) return r.m === 'ratio' ? 'ratio' : 'band';
  }
  return null;
}

/**
 * Q-RL3 (chủ SP 29/10): "Lộ trình mới" — việc Phối hợp SOS còn chờ (Trao đổi với PH về kết quả Test, gặp CX, GVCN meeting…) của lượt Test thuộc lộ trình cũ đóng cùng
 * Case / PA (`removed`, lý do hệ thống "Kết thúc lộ trình" — giữ dòng + lịch sử). Trả id để Hoàn tác Lộ trình mới mở lại đúng chúng.
 */
/** N182 (chủ SP 09/12): lộ trình đã kết thúc (`completed` / `abandoned`) — điểm nhập muộn của khoá đó không sinh tín hiệu / Case / PA / Phối hợp mới. Một câu. */
export function loTrinhDaDong(cycleId: number | null | undefined): boolean {
  if (cycleId == null) return false;
  const st = chuKyHoc(cycleId)?.status;   // PR-21b: cùng câu nhớ với lộ trình / KCK của lần lưu điểm
  return st === 'completed' || st === 'abandoned';
}

export function dongPhoiHopLoTrinh(cycleIds: readonly number[], on: string): number[] {
  if (!cycleIds.length) return [];
  const conn = db();
  const rows = conn.prepare(`SELECT x.id, x.attempt_id, x.kind FROM sos_coordination_actions x JOIN assessment_attempts a ON a.id = x.attempt_id
      WHERE x.status = 'pending' AND a.cycle_id IN (${cycleIds.map(() => '?').join(',')})`).all(...cycleIds) as any[];
  const ids = rows.map((r) => r.id as number);
  theoLo(ids, (lo, ph) => {
    conn.prepare(`UPDATE sos_coordination_actions SET status = 'removed', remove_reason_code = 'system_ket_thuc_lo_trinh', removed_by = NULL, removed_at = ?, updated_at = ?
      WHERE id IN (${ph})`).run(on, nowIso(), ...lo);
  });
  dongBoViecTvvLuot([...new Set(rows.map((r) => r.attempt_id as number))]);   // BAOPH-0 (rà #2233 P1-2): việc TVV của nguồn đóng theo
  /* N317 ④ (bấm thử Đợt 4): nguồn khác (Meeting CX / GĐCN, GVCN meeting…) — việc TVV "Trao đổi với PH · Meeting" + hai phần Meeting đóng theo, như khi bỏ dòng. */
  for (const r of rows) if (!laViecTvvBaoPh(r.kind)) dongBoViecTvv(r.id, 'pending');
  return ids;
}
export function moLaiPhoiHopLoTrinh(ids: readonly number[]): void {
  theoLo([...ids], (lo, ph) => {
    db().prepare(`UPDATE sos_coordination_actions SET status = 'pending', remove_reason_code = NULL, removed_by = NULL, removed_at = NULL, updated_at = ?
      WHERE id IN (${ph}) AND status = 'removed' AND remove_reason_code = 'system_ket_thuc_lo_trinh'`).run(nowIso(), ...lo);
  });
  if (!ids.length) return;
  const rows = db().prepare(`SELECT id, attempt_id, kind, status FROM sos_coordination_actions WHERE id IN (SELECT value FROM json_each(?))`).all(JSON.stringify(ids)) as any[];
  dongBoViecTvvLuot([...new Set(rows.map((r) => r.attempt_id as number))]);   // BAOPH-0 (P1-2): mở lại việc TVV
  for (const r of rows) if (!laViecTvvBaoPh(r.kind) && r.status === 'pending') dongBoViecTvv(r.id, 'removed');   // N317 ④: việc TVV Meeting + phần Meeting mở lại
}

export function closeCasesBySystem(input: {
  actorUserId: number | null; studentId: number; reason: SystemCloseReason; on: string;
  /** Chỉ Case/tín hiệu của các lộ trình này. Bỏ trống = mọi lộ trình của em. */
  cycleIds?: number[] | null;
  /** Chỉ Case/tín hiệu của chương trình này (S17). Bỏ trống = mọi chương trình. */
  programme?: 'ratio' | 'band' | null;
  /** PR-MT (T67): chỉ đúng các Case này (huỷ lượt) — không thu hồi tín hiệu nào khác. */
  caseIds?: number[] | null;
  /** N140: Case GIỮ ở GV cũ (đổi chương trình — khép sau kỳ cuối, `henChuyenCase`) — không đóng ở lần này. */
  boQua?: ReadonlySet<number>;
}): { closedCaseIds: number[]; withdrawnSignalIds: number[]; chup: ChupCaseDong[] } {
  const conn = db();
  const label = SYSTEM_CLOSE_REASON_LABEL[input.reason];
  const inScope = (cycleId: number | null, row: any) =>
    (!input.cycleIds?.length || (cycleId !== null && input.cycleIds.includes(cycleId)))
    && (!input.programme || programmeOfCase({ ...row, cycle_id: cycleId }) === input.programme);

  const docMo = () => conn
    .prepare(
      `SELECT sc.*, COALESCE(sc.cycle_id, a.cycle_id) AS eff_cycle_id, ${CO_MINI_TEST_LEN_FT_SQL} AS co_mt_ft FROM sos_cases sc
         LEFT JOIN assessment_attempts a ON a.id = sc.attempt_id
        WHERE COALESCE(sc.student_id, a.student_id) = ? AND sc.status != 'done' ORDER BY sc.id`,
    )
    .all(input.studentId) as any[];
  const docTin = () => conn.prepare(`SELECT * FROM case_signals WHERE student_id = ? AND status = 'pending' ORDER BY id`).all(input.studentId) as any[];
  if (!input.caseIds) docTruocGhi([docMo, docTin]);
  const open = docMo().filter((c) => inScope(c.eff_cycle_id ?? null, c) && (!input.caseIds || input.caseIds.includes(c.id)) && !input.boQua?.has(c.id));
  const pendingSignals = input.caseIds ? [] : docTin().filter((s) => inScope(s.cycle_id ?? null, { category: s.category, topic: s.skill, attempt_id: s.attempt_id }));

  if (!open.length && !pendingSignals.length) return { closedCaseIds: [], withdrawnSignalIds: [], chup: [] };

  return tx(() => {
    const closed: number[] = [];
    const chup: ChupCaseDong[] = [];
    /* PR-LUI-b: chụp trạng thái PA TRƯỚC khi đóng (một câu cho cả lô Case) — Hoàn tác Kết thúc học mở lại đúng Case / PA này (`moLaiCaseHeThongDong`). */
    const paTheoCase = new Map<number, { id: number; status: string }[]>(), idMo = JSON.stringify(open.map((c) => c.id));
    const docPa = () => conn.prepare(`SELECT id, case_id, status FROM case_interventions WHERE case_id IN (${DS_JSON}) AND status IN ('planned', 'started') ORDER BY id`).all(idMo) as any[];
    /* Đợt 28a: Case còn mở đọc một câu trong giao dịch (thay hỏi số dòng đổi sau từng câu ghi) để các câu ghi của mọi Case đi chung lượt. */
    const docConMo = () => conn.prepare(`SELECT id FROM sos_cases WHERE id IN (${DS_JSON}) AND status != 'done'`).all(idMo) as any[];
    docTruocGhi([docPa, docConMo]);
    for (const r of docPa()) paTheoCase.set(r.case_id, [...(paTheoCase.get(r.case_id) ?? []), { id: r.id, status: r.status }]);
    const conMo = new Set(docConMo().map((r) => r.id as number));
    for (const c of open) {
      const truocPa = paTheoCase.get(c.id) ?? [];
      /* P7 (N12, Q2): PA dừng vì mở Lộ trình mới → nhãn "Kết thúc lộ trình" (N200 ③) (`ket_thuc_lo_trinh`); P8: bỏ môn → "Dừng — không còn học môn".
         Vẫn `cancelled` nên không vào Hiệu quả PA. */
      conn
        .prepare(
          `UPDATE case_interventions SET status = 'cancelled', closed_reason = ?, updated_at = ?
            WHERE case_id = ? AND status IN ('planned', 'started')`,
        )
        .run(input.reason === 'ket_thuc_lo_trinh' || input.reason === 'khong_con_hoc_mon' ? input.reason : 'system_closed', nowIso(), c.id);
      conn
        .prepare(
          `UPDATE sos_cases SET status = 'done', closed_at = ?, closed_by = NULL, system_close_reason = ?,
                  disposition = COALESCE(disposition, 'other'), disposition_note = COALESCE(disposition_note, ?),
                  outcome_note = ?, dedup_key = NULL, updated_at = ?
            WHERE id = ? AND status != 'done'`,
        )
        .run(input.on, input.reason, label, `Hệ thống đóng · ${label}`, nowIso(), c.id);
      if (!conMo.has(c.id)) continue;
      conn
        .prepare(`INSERT INTO sos_case_history (case_id, field, old_value, new_value, actor_user_id, created_at) VALUES (?, 'status', ?, 'done', ?, ?)`)
        .run(c.id, c.status, input.actorUserId, nowIso());
      conn
        .prepare(
          `INSERT INTO case_milestones (case_id, kind, occurred_on, note, created_by, created_at, dedup_key)
           VALUES (?, 'closed', ?, ?, ?, ?, ?) ON CONFLICT(dedup_key) DO NOTHING`,
        )
        .run(c.id, input.on, `Hệ thống đóng · ${label}`, input.actorUserId, nowIso(), `system_close:${c.id}`);
      ghiHanhTrinh({
        studentId: input.studentId, cycleId: c.eff_cycle_id ?? null, eventType: 'case_closed', eventDate: input.on,
        title: `Hệ thống đóng Case · ${label}`, detail: null,
        refTable: 'sos_cases', refId: c.id, createdBy: input.actorUserId, dedupKey: `case_system_close:${c.id}`,
      });
      ghiNhatKy({
        actorUserId: input.actorUserId, action: 'case.system_close', entityType: 'sos_case', entityId: c.id, entityLabel: label,
        before: { status: c.status }, after: { status: 'done', reason: input.reason, cancelledPlans: truocPa.length },
      });
      closed.push(c.id);
      chup.push({
        id: c.id, status: c.status, disposition: c.disposition ?? null, disposition_note: c.disposition_note ?? null, outcome_note: c.outcome_note ?? null,
        dedup_key: c.dedup_key ?? null, closed_at: c.closed_at ?? null, closed_by: c.closed_by ?? null, pa: truocPa,
      });
    }
    for (const s of pendingSignals) {
      conn
        .prepare(`UPDATE case_signals SET status = 'withdrawn', withdrawn_reason = ?, updated_at = ? WHERE id = ? AND status = 'pending'`)
        .run(label, nowIso(), s.id);
      ghiNhatKy({
        actorUserId: input.actorUserId, action: 'signal.withdrawn', entityType: 'case_signal', entityId: s.id, entityLabel: label,
        before: { status: 'pending' }, after: { status: 'withdrawn', reason: label },
      });
    }
    if (input.reason === 'moved_to_ft') dongMiniTestHetCase(input.actorUserId, open.filter((c) => c.co_mt_ft).map((c) => c.id as number));
    return { closedCaseIds: closed, withdrawnSignalIds: pendingSignals.map((s) => s.id as number), chup };
  });
}

/** N335: máy khép Case bổ trợ Final của HV đã sang FT → Mini Test chưa ghi của bộ đóng theo, khi không còn Case nào của bộ mở. Trong giao dịch của nơi gọi. */
function dongMiniTestHetCase(actorUserId: number | null, caseIds: readonly number[]): void {
  if (!caseIds.length) return;
  dongMiniTest(actorUserId, db().prepare(
    `SELECT m.id, m.student_id, m.nhom_bo_tro, MIN(iv.case_id) AS case_id FROM case_interventions iv JOIN mini_test m ON m.nhom_bo_tro = iv.nhom_bo_tro
      WHERE iv.case_id IN (SELECT value FROM json_each(?)) AND m.len_ft = 1 AND m.ty_le IS NULL AND m.khong_lam IS NULL AND NOT ${BO_CON_MO_SQL}
      GROUP BY m.id`).all(JSON.stringify(caseIds)) as any[]);
}
/** Case `sc` có bộ bổ trợ lên FT còn Mini Test chưa ghi — đọc cùng câu lấy Case, để chuyển cả lớp không thêm câu mỗi HV. */
const CO_MINI_TEST_LEN_FT_SQL = `EXISTS (SELECT 1 FROM case_interventions iv JOIN mini_test m ON m.nhom_bo_tro = iv.nhom_bo_tro AND m.len_ft = 1
  WHERE iv.case_id = sc.id AND iv.nhom_bo_tro IS NOT NULL AND m.ty_le IS NULL AND m.khong_lam IS NULL)`;
/** Bộ bổ trợ của Mini Test `m` còn Case mở. */
export const BO_CON_MO_SQL = `EXISTS (SELECT 1 FROM case_interventions ivo JOIN sos_cases sco ON sco.id = ivo.case_id WHERE ivo.nhom_bo_tro = m.nhom_bo_tro AND sco.status != 'done')`;
/** Đóng (xoá) Mini Test chưa ghi vì HV sang FT + một dòng lịch sử ở Case đầu của bộ. */
export function dongMiniTest(actorUserId: number | null, mts: readonly { id: number; student_id: number; nhom_bo_tro: string; case_id: number | null }[]): void {
  if (!mts.length) return;
  /* N355 ②: bộ lên FT giữ nguyên dòng vừa xoá trong lịch sử, để mở lại Case thì trả về (`moLaiBoFinal`). */
  const boFt = new Map<number, string>();
  theoLo(mts.map((m) => m.id), (lo, ph) => {
    for (const r of db().prepare(`DELETE FROM mini_test WHERE id IN (${ph}) RETURNING *`).all(...lo) as any[]) if (r.len_ft === 1) boFt.set(r.id, JSON.stringify(r));
  });
  chenNhieuDong('INSERT INTO sos_case_history (case_id, field, old_value, new_value, actor_user_id, created_at)',
    mts.filter((m) => m.case_id !== null).map((m) => [m.case_id, 'dong_mini_test', boFt.get(m.id) ?? m.nhom_bo_tro, 'Đóng Mini Test: HV chuyển Fast Track', actorUserId, nowIso()]));
  writeAudit({ actorUserId, action: 'cuoi_khoa.mini_test_dong', entityType: 'mini_test', entityId: null, after: { miniTest: mts.map((m) => m.id), hocVien: mts.map((m) => m.student_id) } });
}
/**
 * N355 ②: mở lại Case bổ trợ sau Final mà máy đã khép vì HV sang FT → Mini Test chưa ghi và PA của chính Case đó về như trước lúc khép, để ghi bù.
 * Không dựng lại dòng giữ `cho_khep`, nên lượt quét không khép lại. Bộ luật cũ (`len_ft` = 0) và Case khác: không đụng. Trong giao dịch của `moLaiCase`.
 */
export function moLaiBoFinal(caseId: number): void {
  const conn = db();
  conn.prepare(`INSERT OR IGNORE INTO mini_test (student_id, cycle_id, tu_attempt_id, nhom_bo_tro, so_buoi, ngay_du_kien, han, len_ft)
    SELECT j->>'student_id', j->>'cycle_id', j->>'tu_attempt_id', j->>'nhom_bo_tro', j->>'so_buoi', j->>'ngay_du_kien', j->>'han', 1 FROM (
      SELECT h.old_value AS j FROM sos_case_history h WHERE h.field = 'dong_mini_test' AND h.old_value LIKE '{%' AND h.case_id IN (
        SELECT bo.case_id FROM case_interventions iv JOIN case_interventions bo ON bo.nhom_bo_tro = iv.nhom_bo_tro WHERE iv.case_id = ? AND iv.nhom_bo_tro LIKE 'mt:%')
      ORDER BY h.id DESC LIMIT 1)`).run(caseId);
  conn.prepare(`UPDATE case_interventions SET status = CASE WHEN confirmed_at IS NULL THEN 'planned' ELSE 'started' END, closed_reason = NULL, updated_at = ?
    WHERE case_id = ? AND status = 'cancelled' AND closed_reason = 'system_closed' AND nhom_bo_tro IN (SELECT m.nhom_bo_tro FROM mini_test m WHERE m.len_ft = 1)`).run(nowIso(), caseId);
}

/**
 * PR-CT2 (§8): như `closeCasesBySystem({ caseIds })` nhưng THEO LÔ cho nhiều em — số câu cố định mỗi lô, không theo số Case (Turso ≤ 200 câu mỗi lần ghi).
 * Cùng hiệu ứng mỗi Case: PA mở → `cancelled`/`system_closed`, Case `done` + lý do, lịch sử, mốc "đóng", Hành trình, nhật ký. Không thu hồi tín hiệu
 * (như nhánh `caseIds`), không chụp để mở lại. Gọi trong giao dịch của nơi gọi.
 */
export function dongCaseHeThongLo(input: { actorUserId: number | null; reason: SystemCloseReason; on: string; caseIds: readonly number[] }): number[] {
  if (!input.caseIds.length) return [];
  const conn = db();
  const label = SYSTEM_CLOSE_REASON_LABEL[input.reason];
  const open: any[] = [];
  theoLo([...new Set(input.caseIds)], (lo, ph) => {
    open.push(...conn.prepare(
      `SELECT sc.id, sc.status, COALESCE(sc.student_id, a.student_id) AS sid, COALESCE(sc.cycle_id, a.cycle_id) AS eff_cycle_id
         FROM sos_cases sc LEFT JOIN assessment_attempts a ON a.id = sc.attempt_id WHERE sc.id IN (${ph}) AND sc.status != 'done'`,
    ).all(...lo) as any[]);
  });
  if (!open.length) return [];
  const ids = open.map((c) => c.id as number), luc = nowIso();
  theoLo(ids, (lo, ph) => {
    conn.prepare(`UPDATE case_interventions SET status = 'cancelled', closed_reason = 'system_closed', updated_at = ? WHERE case_id IN (${ph}) AND status IN ('planned', 'started')`)
      .run(luc, ...lo);
    conn.prepare(
      `UPDATE sos_cases SET status = 'done', closed_at = ?, closed_by = NULL, system_close_reason = ?, disposition = COALESCE(disposition, 'other'),
              disposition_note = COALESCE(disposition_note, ?), outcome_note = ?, dedup_key = NULL, updated_at = ? WHERE id IN (${ph}) AND status != 'done'`,
    ).run(input.on, input.reason, label, `Hệ thống đóng · ${label}`, luc, ...lo);
  }, THAM_SO_TOI_DA - 5);
  chenNhieuDong('INSERT INTO sos_case_history (case_id, field, old_value, new_value, actor_user_id, created_at)',
    open.map((c) => [c.id, 'status', c.status, 'done', input.actorUserId, luc]));
  chenNhieuDong('INSERT INTO case_milestones (case_id, kind, occurred_on, note, created_by, created_at, dedup_key)',
    open.map((c) => [c.id, 'closed', input.on, `Hệ thống đóng · ${label}`, input.actorUserId, luc, `system_close:${c.id}`]), ' ON CONFLICT(dedup_key) DO NOTHING');
  chenNhieuDong('INSERT INTO journey_events (student_id, cycle_id, event_type, event_date, title, detail, ref_table, ref_id, dedup_key, created_by, created_at)',
    open.map((c) => [c.sid, c.eff_cycle_id ?? null, 'case_closed', input.on, `Hệ thống đóng Case · ${label}`, null, 'sos_cases', c.id, `case_system_close:${c.id}`, input.actorUserId, luc]),
    ' ON CONFLICT(dedup_key) WHERE dedup_key IS NOT NULL DO NOTHING');
  chenNhieuDong('INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, entity_label, before_json, after_json, created_at)',
    open.map((c) => [input.actorUserId, 'case.system_close', 'sos_case', c.id, label, JSON.stringify({ status: c.status }), JSON.stringify({ status: 'done', reason: input.reason }), luc]));
  return ids;
}

/** Trạng thái của MỘT Case trước khi hệ thống đóng (đủ để mở lại đúng như cũ). */
export type ChupCaseDong = {
  id: number; status: string; disposition: string | null; disposition_note: string | null; outcome_note: string | null;
  dedup_key: string | null; closed_at: string | null; closed_by: number | null; pa: { id: number; status: string }[];
};

/**
 * MỞ LẠI ĐÚNG CÁC CASE / PA / TÍN HIỆU mà MỘT lần hệ thống đóng (PR-LUI-b, chủ sản phẩm 06/10 — Hoàn tác Kết thúc học; PR-OV4a — Khôi phục lượt MT). `chup` + `tinHieu` là kết quả của
 * `closeCasesBySystem` lần đó. Case đóng từ trước (không nằm trong `chup`) giữ đóng. Case đã bị người sửa / đóng lại theo cách khác (không còn
 * `system_close_reason = reason`), hoặc đã có Case MỚI cùng khoá chống trùng thì bỏ qua và báo `boQua`. Gọi trong giao dịch của nơi gọi.
 */
export function moLaiCaseHeThongDong(input: {
  actorUserId: number | null; studentId: number; reason: SystemCloseReason; chup: ChupCaseDong[]; tinHieu: number[];
  /** Lý do trong nhật ký `case.system_reopen` (PR-OV4a: "Khôi phục MT2"). Mặc định "Hoàn tác Kết thúc học". */
  lyDo?: string;
}): { moLai: number[]; boQua: number[] } {
  const conn = db();
  const moLai: number[] = [];
  const boQua: number[] = [];
  for (const c of input.chup) {
    const nay = conn.prepare('SELECT status, system_close_reason FROM sos_cases WHERE id = ?').get(c.id) as any;
    const trung = c.dedup_key ? conn.prepare('SELECT 1 FROM sos_cases WHERE dedup_key = ? AND id != ?').get(c.dedup_key, c.id) : null;
    if (!nay || nay.status !== 'done' || nay.system_close_reason !== input.reason || trung) { boQua.push(c.id); continue; }
    conn.prepare(
      `UPDATE sos_cases SET status = ?, closed_at = ?, closed_by = ?, system_close_reason = NULL, disposition = ?, disposition_note = ?, outcome_note = ?,
              dedup_key = ?, updated_at = ? WHERE id = ?`,
    ).run(c.status, c.closed_at, c.closed_by, c.disposition, c.disposition_note, c.outcome_note, c.dedup_key, nowIso(), c.id);
    for (const pa of c.pa) {
      conn.prepare(`UPDATE case_interventions SET status = ?, closed_reason = ${LY_DO_KHI_MO_LAI}, updated_at = ? WHERE id = ? AND status = 'cancelled' AND closed_reason IN ('system_closed', 'ket_thuc_lo_trinh')`)
        .run(pa.status, nowIso(), pa.id);
    }
    conn.prepare(`INSERT INTO sos_case_history (case_id, field, old_value, new_value, actor_user_id, created_at) VALUES (?, 'status', 'done', ?, ?, ?)`)
      .run(c.id, c.status, input.actorUserId, nowIso());
    conn.prepare('DELETE FROM case_milestones WHERE dedup_key = ?').run(`system_close:${c.id}`);
    conn.prepare('DELETE FROM journey_events WHERE dedup_key = ?').run(`case_system_close:${c.id}`);
    writeAudit({
      actorUserId: input.actorUserId, action: 'case.system_reopen', entityType: 'sos_case', entityId: c.id, entityLabel: SYSTEM_CLOSE_REASON_LABEL[input.reason],
      before: { status: 'done' }, after: { status: c.status, lyDo: input.lyDo ?? 'Hoàn tác Kết thúc học' },
    });
    moLai.push(c.id);
  }
  for (const id of input.tinHieu) {
    conn.prepare(`UPDATE case_signals SET status = 'pending', withdrawn_reason = NULL, updated_at = ? WHERE id = ? AND status = 'withdrawn'`).run(nowIso(), id);
  }
  return { moLai, boQua };
}

/**
 * S17 + chiều ngược của §3.9: em sang lớp thường → Case FT; em sang FT → Case lớp thường. PR-LT gọi hàm này.
 * N140 (chủ SP 06/12, T09; PTA XM-3): Case có chủ KHÔNG đóng ngay — GIỮ ở GV cũ (`cho_khep`), GV cũ làm xong kỳ cuối thì máy khép đúng lý do này (`banGiaoCaseCho`;
 * Case không còn gì của GV cũ khép ngay). Case không chủ + tín hiệu chờ của chương trình cũ: đóng / thu hồi như cũ. N273 c10: lên FT không giữ — khép tới mốc.
 */
/** N335: mốc khép Case của bộ bổ trợ Final lên FT = thứ Năm của tuần chứa ngày muộn hơn trong {hạn Mini Test, ngày sang FT} — GV cũ ghi tới hết thứ Tư. */
const mocKhepBoFinal = (han: string, sangFt: string): string => addDays(mondayOf(han > sangFt ? han : sangFt), 3);
/** N335: điểm Final về SAU khi HV đã sang FT — Case bộ vừa sinh được giữ ở GV cũ tới đúng mốc như bộ sinh trước lúc chuyển (`closeCasesOnProgrammeSwitch`). */
export function giuBoFinalSangFt(boi: number | null, ds: readonly { caseId: number; nguoiCu: number | null; han: string; ngay: string }[]): void {
  henChuyenCase(ds.flatMap((x) => (x.nguoiCu ? [{ caseId: x.caseId, nguoiCu: x.nguoiCu, moc: mocKhepBoFinal(x.han, x.ngay), khep: 'moved_to_ft' as const }] : [])), boi);
}
export function closeCasesOnProgrammeSwitch(actorUserId: number | null, studentId: number, to: 'normal' | 'ft', on: string) {
  const reason = to === 'normal' ? 'moved_to_normal' as const : 'moved_to_ft' as const;
  const programme = to === 'normal' ? 'band' as const : 'ratio' as const;
  const giu = (db().prepare(`SELECT sc.id, sc.owner_user_id, sc.category, sc.topic, sc.attempt_id, COALESCE(sc.cycle_id, a.cycle_id) AS cycle_id,
      (SELECT MAX(m.han) FROM case_interventions iv JOIN mini_test m ON m.nhom_bo_tro = iv.nhom_bo_tro AND m.len_ft = 1
        WHERE iv.case_id = sc.id AND iv.nhom_bo_tro IS NOT NULL AND iv.status IN ('planned', 'started')) AS han_bo FROM sos_cases sc
      LEFT JOIN assessment_attempts a ON a.id = sc.attempt_id WHERE COALESCE(sc.student_id, a.student_id) = ? AND sc.status != 'done' AND sc.owner_user_id IS NOT NULL ORDER BY sc.id`)
    .all(studentId) as any[]).filter((c) => programmeOfCase(c) === programme);
  /* Case GV cũ đã xong (không còn gì trước mốc) đóng ngay ở đây như cũ — cùng ảnh chụp Hoàn tác (`chup`) và `closedCaseIds`; chỉ Case còn việc mới giữ. */
  /* N273 c10 (chủ SP 18/12): lên FT — không giữ chờ GV cũ (không Xác nhận / kỳ cuối), khép ngay; mốc tương lai → giữ tới mốc rồi máy khép (`banGiaoCaseCho`). */
  /* N335: Case bổ trợ trong tuần sau Final của HV lên FT (`han_bo`) — GV cũ còn ghi tới hết thứ Tư tuần đầu FT, mốc khép = thứ Năm. Sang FT sớm hơn hạn Mini Test
     thì tính từ tuần của hạn đó, để không cắt ngang tuần bổ trợ. */
  const hanBo = new Map(to === 'ft' ? giu.filter((c) => c.han_bo).map((c) => [c.id as number, mocKhepBoFinal(c.han_bo, on)] as const) : []);
  const nay = giu.length ? demoToday() : '';
  const xong = !giu.length || on > nay ? new Set<number>() : to === 'ft' ? new Set(giu.map((c) => c.id as number).filter((id) => !((hanBo.get(id) ?? '') > nay)))
    : kyCuoiXong(giu.map((c) => ({ caseId: c.id as number, moc: on })));
  const conGiu = giu.filter((c) => !xong.has(c.id));
  henChuyenCase(conGiu.map((c) => ({ caseId: c.id as number, nguoiCu: c.owner_user_id as number, moc: hanBo.get(c.id) ?? on, khep: reason })), actorUserId);
  return closeCasesBySystem({ actorUserId, studentId, on, reason, programme, boQua: new Set(conGiu.map((c) => c.id as number)) });
}

/**
 * K5-60: đổi LT ↔ RF = lộ trình mới, Case đang mở ĐI THEO em — đổi `cycle_id` + khoá chống trùng (dựng bằng `caseDedupKey`, không ghép
 * chuỗi SQL) và ghi mốc "Sang lộ trình …". Lượt `planned` của lộ trình cũ ở lại lộ trình cũ (Q12 của PR-LOP). Gọi trong tx của nơi chuyển.
 */
export function chuyenCaseSangLoTrinh(actorUserId: number | null, studentId: number, tuCycleId: number, denCycleId: number,
  route: string | null, on: string): number {
  const conn = db();
  const ds = conn.prepare(`SELECT id, category, dedup_key FROM sos_cases WHERE student_id = ? AND cycle_id = ? AND status != 'done'`)
    .all(studentId, tuCycleId) as any[];
  for (const c of ds) {
    const khoa = c.dedup_key ? caseDedupKey({ category: c.category, studentId, cycleId: denCycleId }) : null;
    conn.prepare('UPDATE sos_cases SET cycle_id = ?, dedup_key = ?, updated_at = ? WHERE id = ?').run(denCycleId, khoa, nowIso(), c.id);
    /* OV-13m (rà #418): khoá có SỐ THỨ TỰ lần đổi trong ngày — LT1 → LT2 → LT1 → LT2 cùng ngày vẫn đủ bốn mốc (khoá theo route lặp lại thì mất mốc thứ ba). */
    const lan = (conn.prepare(`SELECT COUNT(*) n FROM case_milestones WHERE case_id = ? AND kind = 'route_changed' AND occurred_on = ?`).get(c.id, on) as any).n as number;
    conn.prepare(
      `INSERT INTO case_milestones (case_id, kind, occurred_on, note, created_by, created_at, dedup_key)
       VALUES (?, 'route_changed', ?, ?, ?, ?, ?) ON CONFLICT(dedup_key) DO NOTHING`)
      .run(c.id, on, `Sang lộ trình ${route ?? 'mới'}`, actorUserId, nowIso(), `lo-trinh:${c.id}:${denCycleId}:${route ?? ''}:${on}:${lan + 1}`);
  }
  return ds.length;
}

datDongKhep(closeCasesBySystem);   // N140: hanChuyenLop khép Case `cho_khep` qua hàm này (tránh vòng nạp)
