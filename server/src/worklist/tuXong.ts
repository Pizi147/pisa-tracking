/**
 * N295 ㉑ (chủ SP 20/12, sửa N284 ④): việc chính vẫn TỰ xong khi việc con cuối xong; người vừa xong việc con cuối được hỏi — "Để mở" = việc chính mở lại.
 * Chỉ đúng NGƯỜI đó, đúng LẦN tự xong đó (nhật ký `mgmt_task.tu_xong` / `sos_cha.tu_xong`), khi việc chính chưa ai đụng tiếp; không cần quyền khác trên việc chính và
 * không trả về gì của nó. Giữ hạn. Tin đã gửi đổi thành "Mọi việc con đã xong" (không tin thứ hai — N279 ④).
 */
import { db, tx } from '../db.ts';
import type { Principal } from '../permissions.ts';
import { writeAudit } from '../platform/audit.ts';
import { badRequest, conflict, forbidden, nowIso } from '../util.ts';
import { moChaTuXong } from '../yThuc/sosCha.ts';
import { LY_DO_TU_XONG } from './tuyenChinh.ts';

const LOAI = {
  van_hanh: { hd: 'mgmt_task', thucThe: 'task', tin: 'van_hanh' },
  sos: { hd: 'sos_cha', thucThe: 'assessment_attempt', tin: 'sos' },
} as const;

/** Lúc tự xong của lần đang đứng; null = việc chính không còn ở trạng thái tự xong. */
const lucTuXong = (loai: keyof typeof LOAI, id: number): string | null => (db().prepare(loai === 'sos'
  ? `SELECT xong_luc AS luc FROM viec_sos_cha WHERE attempt_id = ? AND xong_luc IS NOT NULL AND ly_do = 'tu_xong'`
  : `SELECT h.created_at AS luc FROM tasks t JOIN task_history h ON h.id = (SELECT MAX(id) FROM task_history WHERE task_id = t.id AND field = 'progress')
      WHERE t.id = ? AND t.progress = 'done' AND h.reason = '${LY_DO_TU_XONG}'`).get(id) as { luc: string } | undefined)?.luc ?? null;

/** Nhiều việc một hộp: việc nào vừa có người khác đụng thì bỏ qua và trả ở `vuong`, việc còn lại vẫn mở; không mở được việc nào → lỗi như một việc. */
export function deMoViecChinh(p: Principal, body: { viec?: unknown }): { ok: true; vuong?: { loai: string; id: number }[] } {
  const ds = (Array.isArray(body.viec) ? body.viec : []).map((v: any) => ({ loai: v?.loai as keyof typeof LOAI, id: Number(v?.id) }));
  if (!ds.length || ds.length > 500 || ds.some((d) => !Object.hasOwn(LOAI, String(d.loai)) || !Number.isInteger(d.id) || d.id <= 0)) throw badRequest('Chưa chọn việc chính để mở.');
  const vuong: { loai: string; id: number }[] = [];
  let loi: Error | null = null;
  tx(() => {
    for (const { loai, id } of ds) {
      const { hd, thucThe, tin } = LOAI[loai];
      const a = db().prepare('SELECT actor_user_id AS u, created_at AS luc, entity_label AS ten FROM audit_logs WHERE entity_type = ? AND action = ? AND entity_id = ? ORDER BY id DESC LIMIT 1')
        .get(thucThe, `${hd}.tu_xong`, id) as { u: number; luc: string; ten: string } | undefined;
      const luc = a?.u === p.userId ? lucTuXong(loai, id) : null;
      /* Nhật ký ghi SAU lần tự xong của nó; lần tự xong muộn hơn (máy đóng, người khác) không phải lần này. 5 giây: giờ trigger (máy chủ DB) lệch giờ ứng dụng. */
      if (!a || !luc || Date.parse(luc) > Date.parse(a.luc) + 5000) {
        vuong.push({ loai, id });
        loi ??= a?.u === p.userId ? conflict('Việc chính vừa được người khác cập nhật.') : forbidden('Chỉ người vừa xong việc con cuối để mở được việc chính.');
        continue;
      }
      if (loai === 'sos') moChaTuXong(id, p.userId);
      else {
        db().prepare(`UPDATE tasks SET progress = 'not_started', completed_at = NULL, updated_at = ? WHERE id = ?`).run(nowIso(), id);
        db().prepare(`INSERT INTO task_history (task_id, field, old_value, new_value, reason, actor_user_id, created_at) VALUES (?, 'progress', 'done', 'not_started', NULL, ?, ?)`).run(id, p.userId, nowIso());
      }
      const dau = `gv:${tin}:${id}:xong:`;
      db().prepare(`UPDATE notifications SET title = 'Mọi việc con đã xong · ' || ?1, body = NULL WHERE dedup_key = (SELECT MAX(dedup_key) FROM notifications WHERE dedup_key >= ?2 AND dedup_key < ?3 AND dedup_key LIKE ?2 || '____-__-__T%')`)
        .run(a.ten, dau, `${dau.slice(0, -1)};`);
      writeAudit({ actorUserId: p.userId, action: `${hd}.de_mo`, entityType: thucThe, entityId: id, entityLabel: a.ten });
    }
    if (loi && vuong.length === ds.length) throw loi;
  });
  return vuong.length ? { ok: true, vuong } : { ok: true };
}
