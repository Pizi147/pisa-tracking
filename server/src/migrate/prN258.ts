/**
 * N258 (chủ SP 16/12: "Dọn một lần") — MỘT lần (khoá `demo_config` `pr_n258_don_theo_doi_da_chay`): xoá dòng `viec_theo_doi` cũ do MÁY tự thêm ở bước con
 * tuyến SOS mà code mới đã thôi thêm (PR-25): Trao đổi với PH sinh từ SOS (`viec_bao_ph.phoi_hop_id` → dòng Phối hợp SOS, trừ `bao_ph_tvv` = kết quả
 * Progress / Final) và phần Meeting CX/GĐCN. Việc chính SOS / Case / PA không có dòng máy thêm (PR-40 soi bản chép thật).
 * Dòng máy thêm = `them_boi IS NULL` (nguồn gvcn / tvv / head / cx / gv_ghi) · hoặc dòng "người tạo" lúc GVCN thêm tay bước Trao đổi gia đình (nguồn `tay`, them_boi = chính người đó, `luc` = lúc
 * sinh việc, không có lịch sử "theo_doi" — người tự bấm theo dõi luôn có). Giữ: dòng tự thêm / được tag (N197) · bao_ph nguồn khác (Vi phạm, Tình hình…).
 * Dòng xoá chép NGUYÊN vào MỘT dòng `audit_logs` (`viec_theo_doi.don_n258`; không bị dọn như ghi_dao 30 ngày) — `khoiPhucDonN258` trả lại.
 * DB dựng mới ghi sẵn khoá (`napDuLieuNen`).
 */
import { nowIso } from '../util.ts';

export const KHOA_PR_N258 = 'pr_n258_don_theo_doi_da_chay';
const VIEC = 'viec_theo_doi.don_n258';

const MAY_THEM = `((t.them_boi IS NULL AND t.nguon NOT IN ('tay', 'tag')) OR (t.loai = 'bao_ph' AND t.nguon = 'tay' AND t.them_boi = t.user_id
    AND t.luc = (SELECT v.tao_luc FROM viec_bao_ph v WHERE v.id = t.ref_id)
    AND NOT EXISTS (SELECT 1 FROM viec_giao_lan l WHERE l.loai = 'bao_ph' AND l.ref_id = t.ref_id AND l.truong = 'theo_doi' AND l.moi = CAST(t.user_id AS TEXT))))`;
const TUYEN_SOS = `(t.loai = 'meeting' OR (t.loai = 'bao_ph' AND t.ref_id IN (SELECT v.id FROM viec_bao_ph v JOIN sos_coordination_actions x ON x.id = v.phoi_hop_id
    WHERE x.kind != 'bao_ph_tvv')))`;

export function migratePrN258(conn: any, applied: string[]): void {
  for (const b of ['demo_config', 'viec_theo_doi', 'viec_bao_ph', 'sos_coordination_actions', 'audit_logs', 'viec_giao_lan'])
    if (!conn.prepare(`SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?`).get(b)) return;
  if (conn.prepare('SELECT 1 FROM demo_config WHERE key = ?').get(KHOA_PR_N258)) return;
  const luc = nowIso();
  const xoa = conn.prepare(`SELECT t.* FROM viec_theo_doi t WHERE ${TUYEN_SOS} AND ${MAY_THEM} ORDER BY t.id`).all() as any[];
  if (xoa.length) {
    conn.prepare(`INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, entity_label, before_json, after_json, created_at)
      VALUES (NULL, '${VIEC}', 'viec_theo_doi', NULL, 'migrate N258', ?, NULL, ?)`).run(JSON.stringify(xoa), luc);
    conn.prepare(`DELETE FROM viec_theo_doi WHERE id IN (SELECT value FROM json_each(?))`).run(JSON.stringify(xoa.map((r) => r.id)));
    const dem = new Map<string, number>();
    for (const r of xoa) dem.set(`${r.loai}/${r.nguon}`, (dem.get(`${r.loai}/${r.nguon}`) ?? 0) + 1);
    applied.push(`N258: xoá ${xoa.length} dòng theo dõi máy tự thêm ở tuyến SOS (${[...dem].map(([k, n]) => `${k} ${n}`).join(', ')}) — lưu ở audit_logs '${VIEC}'.`);
  }
  conn.prepare('INSERT INTO demo_config (key, value, updated_at) VALUES (?,?,?)').run(KHOA_PR_N258, luc, luc);
}

/** Trả lại các dòng đã dọn (giữ id cũ; dòng cùng việc + người đã có lại thì bỏ qua). Trả số dòng trả lại. Gọi tay khi cần (ops / phép kiểm). */
export function khoiPhucDonN258(conn: any): number {
  const g = conn.prepare(`SELECT id, before_json AS du_lieu FROM audit_logs WHERE action = '${VIEC}' ORDER BY id DESC LIMIT 1`).get() as { id: number; du_lieu: string } | undefined;
  if (!g) return 0;
  const n = conn.prepare(`INSERT OR IGNORE INTO viec_theo_doi (id, loai, ref_id, user_id, nguon, them_boi, luc)
      SELECT json_extract(j.value, '$.id'), json_extract(j.value, '$.loai'), json_extract(j.value, '$.ref_id'), json_extract(j.value, '$.user_id'),
             json_extract(j.value, '$.nguon'), json_extract(j.value, '$.them_boi'), json_extract(j.value, '$.luc') FROM json_each(?) j`).run(g.du_lieu).changes;
  conn.prepare(`UPDATE audit_logs SET action = '${VIEC}_khoi_phuc' WHERE id = ?`).run(g.id);
  return n;
}
