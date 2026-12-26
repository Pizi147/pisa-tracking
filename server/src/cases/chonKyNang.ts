/**
 * Đợt 41b (N479, đặc tả `docs/superpowers/specs/2026-12-26-sau-v75/41b-chon-buoc-sos.md`): GVCN chọn kỹ năng nào của lượt SOS làm Case.
 * MỌI câu ghi `sos_cases.chon_sos` ở tệp này: `cho` (chờ GVCN, Case tạm hoặc Case đang mở từ MT trước) → NULL (chạy) | `xin_bo` (trong thẻ chờ Head) | `bo` (đã bỏ, Case đóng).
 * Bất biến: Case chưa đóng có `chon_sos` thì lượt `attempt_id` của nó có dòng `chon_buoc_sos` đang `pending`. Mọi hàm ghi gọi TRONG `tx` của nơi gọi.
 */
import { ENTRY_SKILLS, ENTRY_SKILL_LABEL, KIND_CHON_BUOC, type EntrySkill } from '../../../shared/domain/index.ts';
import { db } from '../db.ts';
import { demoToday } from '../demoConfig.ts';
import { ghiHanhTrinh, ghiNhatKy } from '../platform/audit.ts';
import { conflict, nowIso } from '../util.ts';
import { caseTitleOf, chanMoLai, chanMoLaiKhoa, loadCase } from './cases.ts';
import { baoChuCase, chotCaseTam, datHanXacNhan } from './sos.ts';
import { dongKhongTheoDoi, ghiMoc, resyncUnconfirmedPresets, taoPaChoChon } from './sosAuto.ts';
import { LA_CASE_MT } from './sosState.ts';

export type KyNangXinBo = { caseId: number; skill: string; ten: string; lyDo: string };
export type KyNangChon = {
  caseId: number; skill: string; ten: string; band: number | null; thieu: number | null; nguoi: { id: number; ten: string } | null;
  trangThai: 'cho' | 'dang_mo' | 'xin_bo' | 'bo';
  /** Có ô tích: Case tạm chưa có PA nào sống. Còn lại luôn chạy. */ coO: boolean;
  /** Đang có PA (GV thêm lúc tạm, hoặc PA của MT trước). */ coPa: boolean;
  lyDo: string | null;
};

/** Lượt đang chờ GVCN chọn: có dòng chọn `pending` và chưa mở tuyến (mở rồi mà còn thẻ thì dòng chọn vẫn `pending` nhưng đã có bước). */
export function choChon(attemptId: number): boolean {
  return !!db().prepare(`SELECT 1 FROM sos_coordination_actions c WHERE c.attempt_id = ?1 AND c.kind = '${KIND_CHON_BUOC}' AND c.status = 'pending'
    AND NOT EXISTS (SELECT 1 FROM sos_coordination_actions b WHERE b.attempt_id = ?1 AND b.preset = 1 AND b.kind != c.kind)`).get(attemptId);
}

export function datCho(caseIds: readonly number[]): void {
  if (caseIds.length) db().prepare(`UPDATE sos_cases SET chon_sos = 'cho', dismiss_reason_text = NULL WHERE status != 'done' AND id IN (SELECT value FROM json_each(?))`).run(JSON.stringify(caseIds));
}

/** Kỹ năng của lượt, xếp L R W1 W2 S. Một câu. */
export function kyNangCuaLuot(attemptId: number): KyNangChon[] {
  const rows = db().prepare(`SELECT sc.id, sc.topic, sc.tam, sc.chon_sos, sc.dismiss_reason_text, u.id AS uid, u.full_name AS uten, g.band, g.expectation AS kv,
        EXISTS (SELECT 1 FROM case_interventions iv WHERE iv.case_id = sc.id AND iv.status IN ('planned', 'started')) AS co_pa
      FROM sos_cases sc LEFT JOIN users u ON u.id = sc.owner_user_id LEFT JOIN case_signals g ON g.attempt_id = sc.attempt_id AND g.case_id = sc.id AND g.skill = sc.topic
     WHERE sc.attempt_id = ? AND ${LA_CASE_MT('sc')} AND (sc.status != 'done' OR sc.chon_sos = 'bo') ORDER BY sc.id`).all(attemptId) as any[];
  const thuTu = (s: string) => ENTRY_SKILLS.indexOf(s as EntrySkill);
  return rows.filter((r) => thuTu(r.topic) >= 0).sort((a, b) => thuTu(a.topic) - thuTu(b.topic)).map((r) => ({
    caseId: r.id, skill: r.topic, ten: ENTRY_SKILL_LABEL[r.topic as EntrySkill], band: r.band ?? null, thieu: r.band != null && r.kv != null && r.kv > r.band ? r.kv - r.band : null,
    nguoi: r.uid ? { id: r.uid, ten: r.uten } : null, trangThai: r.chon_sos ?? 'dang_mo', coO: r.chon_sos === 'cho' && !!r.tam && !r.co_pa, coPa: !!r.co_pa,
    lyDo: r.chon_sos === 'xin_bo' || r.chon_sos === 'bo' ? r.dismiss_reason_text ?? null : null,
  }));
}

/** Case `'bo'` về đang mở (vẫn `tam = 1`): lấy lại khoá chống trùng, khoá mốc đóng cũ đổi để lần bỏ sau còn ghi được. */
function moLaiBo(actor: number | null, c: any): void {
  const chan = chanMoLai(c);
  if (chan) throw conflict(chan.loi);
  const conn = db(), luc = nowIso(), duoi = `:mo-lai:${luc}`;
  conn.prepare(`UPDATE sos_cases SET status = 'open', closed_at = NULL, closed_by = NULL, outcome_note = NULL, disposition = NULL, dismiss_reason_code = NULL, dedup_key = ?, updated_at = ? WHERE id = ?`)
    .run(chanMoLaiKhoa(c), luc, c.id);
  conn.prepare(`UPDATE case_milestones SET dedup_key = dedup_key || ? WHERE case_id = ? AND kind = 'closed' AND dedup_key IS NOT NULL`).run(duoi, c.id);
  conn.prepare(`UPDATE journey_events SET dedup_key = dedup_key || ? WHERE ref_table = 'sos_cases' AND ref_id = ? AND event_type = 'case_closed' AND dedup_key IS NOT NULL`).run(duoi, c.id);
  conn.prepare(`INSERT INTO sos_case_history (case_id, field, old_value, new_value, actor_user_id, created_at) VALUES (?, 'status', 'done', 'open', ?, ?)`).run(c.id, actor, luc);
  ghiMoc(c.id, 'reopened', demoToday(), null, actor, `reopen:${c.id}:${luc}`);
  ghiHanhTrinh({ studentId: c.student_id, cycleId: c.cycle_id ?? null, eventType: 'case_reopened', eventDate: demoToday(), title: 'Mở lại Case', detail: caseTitleOf(c),
    refTable: 'sos_cases', refId: c.id, createdBy: actor, dedupKey: `case_reopen:${c.id}:${luc}` });
  ghiNhatKy({ actorUserId: actor, action: 'case.reopen', entityType: 'sos_case', entityId: c.id, entityLabel: caseTitleOf(c), before: { status: 'done', lyDo: c.dismiss_reason_text }, after: { status: 'open' } });
}

/**
 * CHẠY các kỹ năng: GVCN mở tuyến, máy mở lúc quá hạn, Head từ chối, Rút, Khôi phục — mọi đường qua đây, đổi có điều kiện nên gọi lặp không sinh PA thứ hai.
 * Hạn từ HÔM NAY. Trả id Case vừa đổi.
 */
export function moKyNang(actor: number | null, attempt: any, sosLevel: number | null, caseIds: readonly number[]): number[] {
  if (!caseIds.length) return [];
  const conn = db(), moi: number[] = [];
  const doc = () => conn.prepare('SELECT * FROM sos_cases WHERE id IN (SELECT value FROM json_each(?)) AND chon_sos IS NOT NULL ORDER BY id').all(JSON.stringify(caseIds)) as any[];
  for (const c of doc()) {
    if (c.chon_sos === 'bo') moLaiBo(actor, loadCase(c.id));
    if (!conn.prepare(`UPDATE sos_cases SET chon_sos = NULL, dismiss_reason_text = NULL, updated_at = ? WHERE id = ? AND chon_sos IN ('cho', 'xin_bo', 'bo') AND status != 'done'`).run(nowIso(), c.id).changes) continue;
    if (c.tam) chotCaseTam(actor, c, attempt, sosLevel, false);
    else { taoPaChoChon({ caseId: c.id, attempt, category: c.category, sosLevel }); datHanXacNhan(c, sosLevel); }
    moi.push(c.id);
  }
  if (moi.length) {
    resyncUnconfirmedPresets(attempt, sosLevel);   // PA chờ có từ MT trước đi theo lượt này
    baoChuCase(attempt, moi, actor);
  }
  return moi;
}

/** Vào thẻ chờ Head: Case đứng yên (vẫn tạm), lý do ở `dismiss_reason_text`. */
export function xinBoKyNang(ds: readonly KyNangXinBo[]): void {
  const cau = db().prepare(`UPDATE sos_cases SET chon_sos = 'xin_bo', dismiss_reason_text = ?, updated_at = ? WHERE id = ? AND chon_sos = 'cho' AND status != 'done'`);
  for (const k of ds) cau.run(k.lyDo, nowIso(), k.caseId);
}

/** Bỏ hẳn: Case đóng, vẫn `tam = 1` nên không vào số đếm nào; nhả khoá để MT sau mở Case mới. PA GV thêm trong lúc chờ Head huỷ như "Không cần theo dõi". */
export function dongKyNangBo(actor: number | null, ds: readonly KyNangXinBo[]): void {
  const conn = db();
  for (const k of ds) {
    const c = conn.prepare(`SELECT * FROM sos_cases WHERE id = ? AND chon_sos IN ('cho', 'xin_bo') AND status != 'done'`).get(k.caseId) as any;
    if (!c) continue;
    dongKhongTheoDoi(conn, c, { reasonCode: 'other', reasonText: k.lyDo, note: `GVCN bỏ lúc chọn · ${k.lyDo}` }, actor);
    conn.prepare(`UPDATE sos_cases SET chon_sos = 'bo', dedup_key = NULL WHERE id = ?`).run(k.caseId);
  }
}
