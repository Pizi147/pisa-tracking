/**
 * N295 ㉑ (chủ SP 20/12, sửa N284 ④): việc chính vẫn TỰ xong khi việc con cuối xong; người vừa xong việc con cuối được hỏi — "Để mở" = việc chính mở lại, về đúng tiến độ trước đó.
 * Chỉ đúng NGƯỜI đó, đúng LẦN tự xong đó (nhật ký `mgmt_task.tu_xong` / `sos_cha.tu_xong`), khi việc chính chưa ai đụng tiếp; không cần quyền khác trên việc chính và
 * không trả về gì của nó. Giữ hạn. Tin đã gửi đổi thành "Mọi việc con đã xong" (không tin thứ hai — N279 ④).
 */
import { DS_JSON, datXetHoanTac, db, tx } from '../db.ts';
import type { Principal } from '../permissions.ts';
import { demoToday } from '../demoConfig.ts';
import { writeAudit } from '../platform/audit.ts';
import { layHoanTac, nguoiLam } from '../platform/nguCanhRequest.ts';
import { badRequest, conflict, forbidden, nowIso } from '../util.ts';
import { KHOA_XONG_SOS, moChaTuXong, veTuXongSos } from '../yThuc/sosCha.ts';
import { LY_DO_TU_XONG, goTin, viecChinhConMo } from './tuyenChinh.ts';

const LOAI = {
  van_hanh: { hd: 'mgmt_task', thucThe: 'task', tin: 'van_hanh' },
  sos: { hd: 'sos_cha', thucThe: 'assessment_attempt', tin: 'sos' },
} as const;

/** Lúc tự xong của lần đang đứng; null = việc chính không còn ở trạng thái tự xong. */
export const lucTuXong = (loai: keyof typeof LOAI, id: number): string | null => (db().prepare(loai === 'sos'
  ? `SELECT xong_luc AS luc FROM viec_sos_cha WHERE attempt_id = ? AND xong_luc IS NOT NULL AND ly_do = 'tu_xong'`
  : `SELECT h.created_at AS luc FROM tasks t JOIN task_history h ON h.id = (SELECT MAX(id) FROM task_history WHERE task_id = t.id AND field = 'progress')
      WHERE t.id = ? AND t.progress = 'done' AND h.reason = '${LY_DO_TU_XONG}'`).get(id) as { luc: string } | undefined)?.luc ?? null;

/** Việc chính giao tay về đúng trước lần tự xong đang đứng: tiến độ cũ (dòng lịch sử), lý do ngưng · ngày xem lại · người hỗ trợ (`truoc` = before_json của nhật ký lần đó). Hạn không đụng. */
function traViecTay(id: number, truoc: string | null): { id: number; cu: string } {
  const h = db().prepare(`SELECT id, old_value AS cu FROM task_history WHERE task_id = ? AND field = 'progress' ORDER BY id DESC LIMIT 1`).get(id) as { id: number; cu: string };
  const t = truoc ? JSON.parse(truoc) : {};
  db().prepare('UPDATE tasks SET progress = ?, completed_at = NULL, stop_reason = ?, review_on = ?, help_user_id = ?, help_name = ?, updated_at = ? WHERE id = ?')
    .run(h.cu, t.stop_reason ?? null, t.review_on ?? null, t.help_user_id ?? null, t.help_name ?? null, nowIso(), id);
  return h;
}

const docViecChinh = (body: { viec?: unknown }) => {
  const ds = (Array.isArray(body.viec) ? body.viec : []).map((v: any) => ({ loai: v?.loai as keyof typeof LOAI, id: Number(v?.id) }));
  if (!ds.length || ds.length > 500 || ds.some((d) => !Object.hasOwn(LOAI, String(d.loai)) || !Number.isInteger(d.id) || d.id <= 0)) throw badRequest('Chưa chọn việc chính để mở.');
  return ds;
};
/** Nhiều việc một hộp: việc nào vừa có người khác đụng thì bỏ qua và trả ở `vuong`, việc còn lại vẫn mở; không mở được việc nào → lỗi như một việc. */
export function deMoViecChinh(p: Principal, body: { viec?: unknown }): { ok: true; vuong?: { loai: string; id: number }[] } {
  const ds = docViecChinh(body);
  const vuong: { loai: string; id: number }[] = [];
  let loi: Error | null = null;
  tx(() => {
    for (const { loai, id } of ds) {
      const { hd, thucThe, tin } = LOAI[loai];
      const a = db().prepare('SELECT actor_user_id AS u, created_at AS luc, entity_label AS ten, before_json AS truoc FROM audit_logs WHERE entity_type = ? AND action = ? AND entity_id = ? ORDER BY id DESC LIMIT 1')
        .get(thucThe, `${hd}.tu_xong`, id) as { u: number; luc: string; ten: string; truoc: string | null } | undefined;
      const luc = a?.u === p.userId ? lucTuXong(loai, id) : null;
      /* Nhật ký ghi SAU lần tự xong của nó; lần tự xong muộn hơn (máy đóng, người khác) không phải lần này. 5 giây: giờ trigger (máy chủ DB) lệch giờ ứng dụng. */
      if (!a || !luc || Date.parse(luc) > Date.parse(a.luc) + 5000) {
        vuong.push({ loai, id });
        loi ??= a?.u === p.userId ? conflict('Việc chính vừa được người khác cập nhật.') : forbidden('Chỉ người vừa xong việc con cuối để mở được việc chính.');
        continue;
      }
      if (loai === 'sos') moChaTuXong(id, p.userId);
      else {
        const { cu } = traViecTay(id, a.truoc);
        db().prepare(`INSERT INTO task_history (task_id, field, old_value, new_value, reason, actor_user_id, created_at) VALUES (?, 'progress', 'done', ?, NULL, ?, ?)`).run(id, cu, p.userId, nowIso());
      }
      const dau = `gv:${tin}:${id}:xong:`;
      db().prepare(`UPDATE notifications SET title = 'Mọi việc con đã xong · ' || ?1, body = NULL, loai = 'con_xong', cua_ban = 1, gop = NULL WHERE dedup_key = (SELECT MAX(dedup_key) FROM notifications WHERE dedup_key >= ?2 AND dedup_key < ?3 AND dedup_key LIKE ?2 || '____-__-__T%')`)
        .run(a.ten, dau, `${dau.slice(0, -1)};`);
      writeAudit({ actorUserId: p.userId, action: `${hd}.de_mo`, entityType: thucThe, entityId: id, entityLabel: a.ten });
    }
    if (loi && vuong.length === ds.length) throw loi;
  });
  return vuong.length ? { ok: true, vuong } : { ok: true };
}

/**
 * N298 ④: Hoàn tác "Để mở" ngay trên thông báo → việc chính tự xong như trước (bỏ dòng lịch sử mở lại), tin về chữ cũ. Chỉ người vừa Để mở (nhật ký `de_mo` mới nhất), việc chính
 * chưa ai đụng tiếp và không có việc con nào mở lại; không được thì trả ở `vuong` như `deMoViecChinh`.
 */
export function hoanTacDeMo(p: Principal, body: { viec?: unknown }): { ok: true; vuong?: { loai: string; id: number }[] } {
  const ds = docViecChinh(body), vuong: { loai: string; id: number }[] = [];
  let loi: Error | null = null;
  tx(() => {
    for (const { loai, id } of ds) {
      const { hd, thucThe, tin } = LOAI[loai];
      const a = db().prepare(`SELECT actor_user_id AS u, action AS hd, entity_label AS ten FROM audit_logs WHERE entity_type = ? AND entity_id = ? AND action IN (?, ?, ?) ORDER BY id DESC LIMIT 1`)
        .get(thucThe, id, `${hd}.tu_xong`, `${hd}.de_mo`, `${hd}.hoan_tac_de_mo`) as { u: number; hd: string; ten: string } | undefined;
      const cuaMinh = a?.u === p.userId;
      if (!cuaMinh || a.hd !== `${hd}.de_mo` || !(loai === 'sos' ? veTuXongSos(id, p.userId) : veTuXongTay(id, p.userId))) {
        vuong.push({ loai, id });
        loi ??= cuaMinh ? conflict('Việc chính vừa được người khác cập nhật.') : forbidden('Chỉ người vừa để mở việc chính hoàn tác được.');
        continue;
      }
      const dau = `gv:${tin}:${id}:xong:`;
      db().prepare(`UPDATE notifications SET title = 'Xong · ' || ?1, body = 'Tự xong theo việc con', loai = 'xong', cua_ban = 0, gop = 'xong' WHERE dedup_key >= ?2 AND dedup_key < ?3 AND title = 'Mọi việc con đã xong · ' || ?1`)
        .run(a.ten, dau, `${dau.slice(0, -1)};`);
      writeAudit({ actorUserId: p.userId, action: `${hd}.hoan_tac_de_mo`, entityType: thucThe, entityId: id, entityLabel: a.ten });
    }
    if (loi && vuong.length === ds.length) throw loi;
  });
  return vuong.length ? { ok: true, vuong } : { ok: true };
}
/** Việc chính giao tay: hai dòng tiến độ cuối là tự xong rồi Để mở của chính người này. */
function veTuXongTay(id: number, boi: number): boolean {
  const [mo, tu] = db().prepare(`SELECT h.id, h.actor_user_id AS u, h.old_value AS cu, h.reason AS ly FROM task_history h JOIN tasks t ON t.id = h.task_id AND t.progress NOT IN ('done', 'stopped')
      WHERE h.task_id = ? AND h.field = 'progress' ORDER BY h.id DESC LIMIT 2`).all(id) as { id: number; u: number | null; cu: string; ly: string | null }[];
  if (mo?.u !== boi || mo.cu !== 'done' || tu?.ly !== LY_DO_TU_XONG || viecChinhConMo([id]).length) return false;
  db().prepare(`UPDATE tasks SET progress = 'done', completed_at = ?, stop_reason = NULL, review_on = NULL, help_user_id = NULL, help_name = NULL, updated_at = ? WHERE id = ?`).run(demoToday(), nowIso(), id);
  db().prepare('DELETE FROM task_history WHERE id = ?').run(mo.id);
  return true;
}

/**
 * N295 ㉑ (PTA 20/12): Hoàn tác NGAY trên thông báo → việc con về trước thì việc chính tự xong theo đúng lần bấm đó cũng về như trước (tiến độ cũ, hạn không đụng).
 * Web chỉ gửi id nhật ký (header `x-hoan-tac`); máy chủ tự kiểm: nhật ký của chính người này, là lần tự xong MỚI NHẤT và đang đứng của việc chính (người khác Hoàn thành / đổi
 * trạng thái sau đó → để nguyên), việc chính đang còn việc con mở. Bỏ dòng lịch sử tự xong thay vì thêm dòng mở lại → không thành "người tự mở lại" (`mo_tay`), lần xong sau vẫn tự xong.
 * Chạy TRONG giao dịch của việc con, trước COMMIT (`datXetHoanTac`). "Mở lại" thường không có header → giữ N284.
 */
export function hoanTacTuXong(boi: number | null = nguoiLam()): void {
  const nk = layHoanTac();
  if (!boi || !nk.length) return;
  const ds = (db().prepare(`SELECT a.entity_type AS tt, a.entity_id AS id, a.entity_label AS ten, a.before_json AS truoc, a.created_at AS luc FROM audit_logs a
      WHERE a.id IN (${DS_JSON}) AND a.actor_user_id = ? AND ((a.entity_type = 'task' AND a.action = 'mgmt_task.tu_xong') OR (a.entity_type = 'assessment_attempt' AND a.action = 'sos_cha.tu_xong'))
        AND a.id = (SELECT MAX(x.id) FROM audit_logs x WHERE x.entity_type = a.entity_type AND x.action = a.action AND x.entity_id = a.entity_id)`)
    .all(JSON.stringify(nk), boi) as { tt: string; id: number; ten: string; truoc: string | null; luc: string }[])
    .filter((a) => { const luc = lucTuXong(a.tt === 'task' ? 'van_hanh' : 'sos', a.id); return luc && Date.parse(luc) <= Date.parse(a.luc) + 5000; });
  const viec = new Set(viecChinhConMo(ds.filter((a) => a.tt === 'task').map((a) => a.id)));
  for (const a of ds) {
    if (a.tt === 'task') {
      if (!viec.has(a.id)) continue;
      db().prepare('DELETE FROM task_history WHERE id = ?').run(traViecTay(a.id, a.truoc).id);
      goTin([a.id], 'xong');
    } else {
      if (!(db().prepare('SELECT con_mo FROM v_sos_cha_dem WHERE attempt_id = ?').get(a.id) as { con_mo: number } | undefined)?.con_mo) continue;
      db().prepare('UPDATE viec_sos_cha SET xong_luc = NULL, xong_boi = NULL, ly_do = NULL WHERE attempt_id = ?').run(a.id);
      db().prepare(`DELETE FROM viec_giao_lan WHERE id = (SELECT MAX(id) FROM viec_giao_lan WHERE loai = 'sos' AND ref_id = ? AND truong = 'tu_xong_con')`).run(a.id);
      const dau = KHOA_XONG_SOS(a.id);
      db().prepare('DELETE FROM notifications WHERE dedup_key >= ? AND dedup_key < ?').run(dau, `${dau.slice(0, -1)};`);
    }
    writeAudit({ actorUserId: boi, action: a.tt === 'task' ? 'mgmt_task.hoan_tac_tu_xong' : 'sos_cha.hoan_tac_tu_xong', entityType: a.tt, entityId: a.id, entityLabel: a.ten });
  }
}
datXetHoanTac(() => hoanTacTuXong());
