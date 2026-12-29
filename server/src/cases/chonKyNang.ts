/**
 * Đợt 41b (N479, đặc tả `docs/superpowers/specs/2026-12-26-sau-v75/41b-chon-buoc-sos.md`): GVCN chọn kỹ năng nào của lượt SOS làm Case.
 * MỌI câu ghi `sos_cases.chon_sos` ở tệp này: `cho` (chờ GVCN, Case tạm hoặc Case đang mở từ MT trước) → NULL (chạy) | `xin_bo` (trong thẻ chờ Head) | `bo` (đã bỏ, Case đóng).
 * Bất biến: Case chưa đóng có `chon_sos` thì lượt `attempt_id` của nó có dòng `chon_buoc_sos` đang `pending`. Mọi hàm ghi gọi TRONG `tx` của nơi gọi.
 */
import { ENTRY_SKILLS, ENTRY_SKILL_LABEL, INTERVENTION_KIND_LABEL, KIND_CHON_BUOC, tenKhac, type EntrySkill, type InterventionKind } from '../../../shared/domain/index.ts';
import { db, henTruocCommit } from '../db.ts';
import { demoToday } from '../demoConfig.ts';
import { ghiHanhTrinh, ghiNhatKy, notify } from '../platform/audit.ts';
import type { DongChup } from '../platform/ghiDao.ts';
import { resultOf } from '../fasttrack/attempts.ts';
import { conflict, nowIso } from '../util.ts';
import { caseTitleOf, chanMoLai, chanMoLaiKhoa, loadCase } from './cases.ts';
import { baoChuCase, chotCaseTam, datHanXacNhan, xoaCaseTamThua } from './sos.ts';
import { dongKhongTheoDoi, ghiMoc, resyncUnconfirmedPresets, taoPaChoChon } from './sosAuto.ts';
import { LA_CASE_MT, UNCONFIRMED_PRESET } from './sosState.ts';
import { nguoiBoTinSos } from '../yThuc/sosCha.ts';

export type KyNangXinBo = { caseId: number; skill: string; ten: string; lyDo: string };
export type KyNangChon = {
  caseId: number; skill: string; ten: string; band: number | null; thieu: number | null; nguoi: { id: number; ten: string } | null;
  trangThai: 'cho' | 'dang_mo' | 'xin_bo' | 'bo';
  /** Có ô tích: Case tạm chưa có PA nào sống. Còn lại luôn chạy. */ coO: boolean;
  /** Có PA đang chạy (PA chờ GV chọn chưa tính). */ coPa: boolean;
  lyDo: string | null;
};

/** Lượt đang chờ GVCN chọn: có dòng chọn `pending` và chưa mở tuyến (mở rồi mà còn thẻ thì dòng chọn vẫn `pending` nhưng đã có bước). */
export function choChon(attemptId: number): boolean {
  return !!db().prepare(`SELECT 1 FROM sos_coordination_actions c WHERE c.attempt_id = ?1 AND c.kind = '${KIND_CHON_BUOC}' AND c.status = 'pending'
    AND NOT EXISTS (SELECT 1 FROM sos_coordination_actions b WHERE b.attempt_id = ?1 AND b.preset = 1 AND b.kind != c.kind)`).get(attemptId);
}

/** Chỉ Case đang theo CHÍNH lượt này: MT cũ đủ điểm muộn thì Case đã theo MT sau giữ nguyên (không thì kẹt "chờ chọn", dòng chọn của MT sau đã xong). */
export function datCho(attemptId: number, caseIds: readonly number[]): void {
  if (caseIds.length) db().prepare(`UPDATE sos_cases SET chon_sos = 'cho', dismiss_reason_text = NULL WHERE status != 'done' AND attempt_id = ? AND id IN (SELECT value FROM json_each(?))`).run(attemptId, JSON.stringify(caseIds));
}

/** Kỹ năng của lượt, xếp L R W1 W2 S. Một câu. */
export function kyNangCuaLuot(attemptId: number): KyNangChon[] {
  const rows = db().prepare(`SELECT sc.id, sc.topic, sc.tam, sc.chon_sos, sc.dismiss_reason_text, u.id AS uid, u.full_name AS uten, g.band, g.expectation AS kv,
        EXISTS (SELECT 1 FROM case_interventions iv WHERE iv.case_id = sc.id AND iv.status IN ('planned', 'started')) AS co_pa,
        EXISTS (SELECT 1 FROM case_interventions iv WHERE iv.case_id = sc.id AND iv.status = 'started') AS pa_chay
      FROM sos_cases sc LEFT JOIN users u ON u.id = sc.owner_user_id LEFT JOIN case_signals g ON g.attempt_id = sc.attempt_id AND g.case_id = sc.id AND g.skill = sc.topic
     WHERE sc.attempt_id = ? AND ${LA_CASE_MT('sc')} AND (sc.status != 'done' OR sc.chon_sos = 'bo') ORDER BY sc.id`).all(attemptId) as any[];
  const thuTu = (s: string) => ENTRY_SKILLS.indexOf(s as EntrySkill);
  const moiNhat = new Map(rows.map((r) => [r.topic, r]));   // kỹ năng đã bỏ mà nay có Case mới ở cùng lượt: chỉ Case mới
  return [...moiNhat.values()].filter((r) => thuTu(r.topic) >= 0).sort((a, b) => thuTu(a.topic) - thuTu(b.topic)).map((r) => ({
    caseId: r.id, skill: r.topic, ten: ENTRY_SKILL_LABEL[r.topic as EntrySkill], band: r.band ?? null, thieu: r.band != null && r.kv != null && r.kv > r.band ? r.kv - r.band : null,
    nguoi: r.uid ? { id: r.uid, ten: r.uten } : null, trangThai: r.chon_sos ?? 'dang_mo', coO: r.chon_sos === 'cho' && !!r.tam && !r.co_pa, coPa: !!r.pa_chay,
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
    xetXongPa({ luot: attempt.id });   // GV đã thêm PA đúng loại quy chế lúc chờ: không còn lần xác nhận nào để báo TVV
  }
  return moi;
}

/** Khôi phục lượt đang chờ chọn: Case mở từ MT trước mà lúc huỷ lượt đã thôi chờ (`chinhKyNangCho`) lại chờ GVCN, để mở tuyến còn hỏi PA. */
export function datLaiCho(attemptId: number): void {
  if (choChon(attemptId)) db().prepare(`UPDATE sos_cases SET chon_sos = 'cho' WHERE attempt_id = ? AND status != 'done' AND tam = 0 AND chon_sos IS NULL AND kck = 0 AND ${LA_CASE_MT('sos_cases')}
      AND NOT EXISTS (SELECT 1 FROM case_interventions iv WHERE iv.case_id = sos_cases.id AND ${UNCONFIRMED_PRESET('iv')} AND iv.status = 'planned')`).run(attemptId);
}

/** `moKyNang` theo mức SOS hiện tại của lượt. */
export function chayKyNang(actor: number | null, attemptId: number, caseIds: readonly number[]): number[] {
  if (!caseIds.length) return [];
  const a = db().prepare('SELECT * FROM assessment_attempts WHERE id = ?').get(attemptId) as any, r = resultOf(a);
  return moKyNang(actor, a, r.kckDuoi ? 0 : r.sosLevel, caseIds);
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
    xetXongPa({ caseId: k.caseId });
  }
}

/** Kỹ năng của lượt đang nằm trong thẻ chờ Head, đọc từ Case (chữ lưu ở thẻ chỉ để hiện). */
export const kyNangXinBo = (attemptId: number): KyNangXinBo[] => kyNangCuaLuot(attemptId).flatMap((k) => (k.trangThai === 'xin_bo' ? [{ caseId: k.caseId, skill: k.skill, ten: k.ten, lyDo: k.lyDo ?? '' }] : []));

/**
 * Các dòng mà một lần chạy / bỏ kỹ năng đụng tới, cha trước con (để Hoàn tác, Huỷ quyết định). Tin gộp `case-mt:` KHÔNG chụp: nhiều HV chung một tin, HV khác vào sau
 * không được chặn Hoàn tác; đảo xong gọi `goChuCase`.
 */
export function dongCaseChup(caseIds: readonly number[]): DongChup[] {
  if (!caseIds.length) return [];
  const ids = JSON.stringify(caseIds), C = 'IN (SELECT value FROM json_each(?1))';
  const theo = (bang: string, dk: string, k: DongChup['k'] = 'ca'): DongChup => ({ bang, dk, args: [ids], k });
  return [theo('sos_cases', `id ${C}`, 'sua'), ...['case_interventions', 'case_issues', 'case_sources', 'case_milestones', 'sos_case_history', 'case_signals'].map((b) => theo(b, `case_id ${C}`)),
    theo('journey_events', `ref_table = 'sos_cases' AND ref_id ${C}`),
    theo('notifications', `(entity_type = 'sos_case' AND entity_id ${C}) OR (entity_type = 'case_intervention' AND entity_id IN (SELECT id FROM case_interventions WHERE case_id ${C}))`)];
}
export const BANG_CASE_CHUP: readonly string[] = [...new Set(dongCaseChup([0]).map((d) => d.bang))];

/** Nhật ký Case do MÁY ghi dưới tên người lưu ở lần lưu sau và lúc Hoàn tác lần đó: không phải có người làm Case (D35-20; máy đổi Case thật thì dòng Case đổi, `daoDuoc` thấy). */
const NHAT_KY_MAY = `'case.hoan_tac_chot', 'case.retired_score_fixed'`;
/** Các Case có người ghi gì sau lúc lưu mà dòng đã chụp không đổi: bình luận, PA / kết quả thêm (nhật ký có người), tệp, việc gắn Case. Phần việc SOS: `coNguoiLam`. */
export function caseCoNguoiLam(ids: readonly number[], luc: string): Set<number> {
  const PA = 'SELECT case_id FROM case_interventions WHERE id =';
  return new Set((db().prepare(`WITH c AS (SELECT value AS id FROM json_each(?1))
      SELECT ref_id AS id FROM viec_binh_luan WHERE loai = 'case' AND ref_id IN c AND tao_luc > ?2
      UNION SELECT entity_id FROM audit_logs WHERE entity_type = 'sos_case' AND entity_id IN c AND actor_user_id IS NOT NULL AND action NOT IN (${NHAT_KY_MAY}) AND created_at > ?2
      UNION SELECT iv.case_id FROM case_interventions iv JOIN audit_logs l ON l.entity_type = 'case_intervention' AND l.entity_id = iv.id WHERE iv.case_id IN c AND l.actor_user_id IS NOT NULL AND l.created_at > ?2
      UNION SELECT CASE owner_type WHEN 'sos_case' THEN owner_id ELSE (${PA} owner_id) END FROM attachments WHERE created_at > ?2
        AND ((owner_type = 'sos_case' AND owner_id IN c) OR (owner_type = 'case_intervention' AND (${PA} owner_id) IN c))
      UNION SELECT case_id FROM task_case_links WHERE case_id IN c AND created_at > ?2`)
    .all(JSON.stringify(ids), luc) as { id: number }[]).map((r) => Number(r.id)));
}

/** Khôi phục tay từ Thùng rác một Case đang chờ chọn mà lượt không còn chờ → Case thường (như N406 ④: Case tạm đã rút mà mở lại tay). */
export function thoiChoKhiKhoiPhuc(caseId: number): void {
  db().prepare(`UPDATE sos_cases SET chon_sos = NULL, sos_level = CASE WHEN tam = 1 THEN NULL ELSE sos_level END, tam = 0 WHERE id = ? AND chon_sos IS NOT NULL
      AND NOT EXISTS (SELECT 1 FROM sos_coordination_actions c WHERE c.attempt_id = sos_cases.attempt_id AND c.kind = '${KIND_CHON_BUOC}' AND c.status = 'pending')`).run(caseId);
}

/**
 * Dọn Case còn `chon_sos` mà dòng chọn của lượt không còn chờ, hoặc còn `cho` khi tuyến đã mở (Case đóng lúc chờ rồi mở lại sau) (MT mới thay, điểm hết SOS, huỷ lượt, Lưu trữ, thẻ tự đóng). Tuyến đã mở → chạy, hạn từ hôm nay. Chưa mở → Case tạm bỏ như
 * Case tạm thừa (có PA thì giữ, có Mô tả thì "Đã rút", trống thì Thùng rác), Case thật đang mở chạy tiếp PA cũ. Một câu đọc; không có gì thì dừng.
 */
export function chinhKyNangCho(actor: number | null, studentId: number): void {
  const conn = db();
  const ds = conn.prepare(`SELECT sc.id, sc.tam, sc.attempt_id AS luot, c.status AS tt, c.remove_reason_code AS ma,
        EXISTS (SELECT 1 FROM sos_coordination_actions b WHERE b.attempt_id = sc.attempt_id AND b.preset = 1 AND b.kind != '${KIND_CHON_BUOC}') AS da_mo
      FROM sos_cases sc LEFT JOIN sos_coordination_actions c ON c.attempt_id = sc.attempt_id AND c.kind = '${KIND_CHON_BUOC}'
     WHERE sc.student_id = ? AND sc.status != 'done' AND sc.chon_sos IS NOT NULL AND (COALESCE(c.status, '') != 'pending' OR (sc.chon_sos = 'cho' AND da_mo)) ORDER BY sc.id`).all(studentId) as { id: number; tam: number; luot: number; tt: string | null; ma: string | null; da_mo: number }[];
  for (const luot of new Set(ds.map((x) => x.luot))) {
    const cua = ds.filter((x) => x.luot === luot), ids = cua.map((x) => x.id);
    if (cua[0].tt === 'done' || cua[0].tt === 'pending' || (cua[0].ma === 'system_luu_tru' && cua[0].da_mo)) { chayKyNang(actor, luot, ids); continue; }
    xoaCaseTamThua(actor, luot, studentId, cua.filter((x) => x.tam).map((x) => x.id));
    conn.prepare(`UPDATE sos_cases SET chon_sos = NULL, dismiss_reason_text = NULL WHERE status != 'done' AND id IN (SELECT value FROM json_each(?))`).run(JSON.stringify(ids));
  }
}

/* ---------------------------------------------------------------- tin cho TVV khi GV đã chọn xong PA */

const choXet = { luot: new Set<number>(), cs: new Map<number, boolean>() };
/** PA hoặc kỹ năng của lượt vừa đổi: xét MỘT lần trước COMMIT, nhiều Case trong một lần lưu vẫn một tin. `them`: GV thêm PA, chỉ PA đầu của Case mới là "chọn xong". */
export function xetXongPa(o: { luot?: number; caseId?: number; them?: boolean }): void {
  if (o.luot) choXet.luot.add(o.luot);
  if (o.caseId) choXet.cs.set(o.caseId, !!o.them);
  if (!henTruocCommit('chon-xong-pa', baoXongChonPa)) baoXongChonPa();
}

/**
 * Đợt 41b: mọi Case SOS còn mở của lượt đều đã có PA GV xác nhận, không còn gì chờ GVCN, GV hay Head → một tin "để biết" cho TVV của HV, một lần mỗi lượt.
 * Lùi lại (Hoàn tác xác nhận, thẻ về chờ duyệt) thì gỡ tin chưa đọc.
 */
function baoXongChonPa(): void {
  const luot = JSON.stringify([...choXet.luot]), cs = JSON.stringify([...choXet.cs.keys()]), them = new Set([...choXet.cs].flatMap(([id, x]) => (x ? [id] : [])));
  choXet.luot.clear(); choXet.cs.clear();
  const conn = db();
  const ds = conn.prepare(`SELECT a.id, a.attempt_no AS mt, s.full_name AS ten, s.consultant_user_id AS tvv, n.id AS tin, n.read_at AS doc,
        (SELECT json_group_array(json_object('id', sc.id, 'kn', sc.topic, 'cho', sc.chon_sos IS NOT NULL OR EXISTS (SELECT 1 FROM case_interventions iv WHERE iv.case_id = sc.id AND iv.status IN ('planned', 'started')
              AND (${UNCONFIRMED_PRESET('iv')} OR iv.approval_state = 'pending')),
            'pa', json((SELECT json_group_array(json_object('kind', iv.kind, 'description', iv.description)) FROM case_interventions iv WHERE iv.case_id = sc.id AND iv.status != 'cancelled'
              AND NOT ${UNCONFIRMED_PRESET('iv')} AND COALESCE(iv.closed_reason, '') != 'superseded'))))
          FROM sos_cases sc WHERE sc.attempt_id = a.id AND sc.status != 'done' AND sc.kck = 0 AND ${LA_CASE_MT('sc')}) AS cs
      FROM assessment_attempts a JOIN students s ON s.id = a.student_id LEFT JOIN notifications n ON n.dedup_key = 'sos:' || a.id || ':chon_xong_pa' AND n.user_id = s.consultant_user_id
     WHERE a.id IN (SELECT value FROM json_each(?) UNION SELECT attempt_id FROM sos_cases WHERE id IN (SELECT value FROM json_each(?))) AND COALESCE(a.kind, 'mock') = 'mock' AND s.consultant_user_id IS NOT NULL`)
    .all(luot, cs) as { id: number; mt: number; ten: string; tvv: number; tin: number | null; doc: string | null; cs: string }[];
  for (const r of ds) {
    const cases = JSON.parse(r.cs) as { id: number; kn: EntrySkill; cho: number; pa: { kind: InterventionKind; description: string | null }[] }[];
    if (cases.some((c) => c.cho || !c.pa.length)) {
      if (r.tin && !r.doc) conn.prepare('DELETE FROM notifications WHERE id = ?').run(r.tin);
      continue;
    }
    if (r.tin || !cases.length || cases.some((c) => them.has(c.id) && c.pa.length > 1) || nguoiBoTinSos(r.id).has(r.tvv)) continue;   // N539 ㉒
    notify({ nhom: 'biet', userId: r.tvv, kind: 'giao_viec', title: `GV đã chọn xong PA · ${r.ten}`, entityType: 'assessment_attempt', entityId: r.id, dedupKey: `sos:${r.id}:chon_xong_pa`, duong: `/cong-viec?viec=sos_cha:${r.id}`,
      body: cases.sort((x, y) => ENTRY_SKILLS.indexOf(x.kn) - ENTRY_SKILLS.indexOf(y.kn)).map((c) => `${ENTRY_SKILL_LABEL[c.kn]}: ${c.pa.map((x) => tenKhac(x) ?? INTERVENTION_KIND_LABEL[x.kind]).join(', ')}`).join('\n') });
  }
}
