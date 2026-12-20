/**
 * PR-88 (N295 ㉕): chuyển nhiều HV trong một lượt (panel nhiều HV gửi từng HV kèm mã `luot`) → mỗi người nhận MỘT tin `cl_luot` cho cả lượt, mỗi HV một dòng.
 * Các chỗ gửi giữ nguyên: cuối `raLenh` (cùng giao dịch) gom những tin VỪA sinh của HV ("chuyển vào lớp", "đổi quyết định", "không cần bàn giao") vào tin của lượt
 * rồi gỡ tin lẻ — tin lẻ đã gỡ thì bản đẩy của nó cũng không gửi (`guiDay` chỉ gửi tin còn trong bảng). "Sắp nhận n HV" là tin riêng (PTA chốt).
 * Thân tin = JSON `{ ds: DongLuot[] }` (như tin vắng). Hoàn tác / Huỷ một HV = bỏ dòng, đếm lại, hết dòng thì gỡ tin; không bật lại "chưa đọc".
 */
import { db } from '../db.ts';
import { nowIso } from '../util.ts';
import { tinDayViec } from '../platform/audit.ts';
import { choDay } from '../platform/dayTin.ts';

const DAU = 'cl-luot:';
/** `tin`: khoá tin lẻ → chữ của nó (một người có thể nhận hai tin về cùng HV). */
type DongLuot = { sid: number; hv: string; luc: string; tin: Record<string, string> };
type Tin = { id: number; body: string };

export const maLuot = (v: unknown): string | null => (typeof v === 'string' && /^[\w-]{6,40}$/.test(v) ? v : null);

const tieuDe = (ds: readonly DongLuot[]) => `Chuyển lớp · ${ds.length === 1 ? ds[0].hv : `${ds.length} HV`}`;
const doc = (body: string): DongLuot[] => JSON.parse(body).ds;

/** TRONG tx. `sid` = HV của lần lưu; `tu` = lúc bắt đầu lưu (tin có từ trước chỉ được sửa tại chỗ thì để yên); `lop` = lớp nguồn / lớp đến (đường mở tin). */
export function gomTinLuot(boi: number, luot: string, sid: number, tu: string, lop: { nguon: number; dich: number | null }): void {
  const conn = db();
  const le = conn.prepare(`SELECT n.id AS id, n.user_id AS u, n.kind AS kind, n.title AS title, n.body AS body, n.dedup_key AS k FROM notifications n
      WHERE n.created_at >= ?1 AND n.dedup_key IN (SELECT 'cl-khong-bg:' || id FROM lenh_chuyen_lop WHERE student_id = ?2 UNION ALL SELECT 'transfer:' || id FROM enrollments WHERE student_id = ?2)
    UNION ALL SELECT n.id, n.user_id, n.kind, n.title, n.body, n.dedup_key FROM lenh_chuyen_lop l
      JOIN notifications n ON n.dedup_key >= 'lenh_doi:' || l.id || ':' AND n.dedup_key < 'lenh_doi:' || l.id || ';' WHERE l.student_id = ?2 AND n.created_at >= ?1`)
    .all(tu, sid) as { id: number; u: number; kind: string; title: string; body: string | null; k: string }[];
  if (!le.length) return;
  const hv = (conn.prepare('SELECT full_name FROM students WHERE id = ?').get(sid) as { full_name: string }).full_name;
  const khoa = `${DAU}${boi}:${luot}`, luc = nowIso();
  const cu = new Map((conn.prepare('SELECT id, user_id AS u, body FROM notifications WHERE dedup_key = ?').all(khoa) as (Tin & { u: number })[]).map((r) => [r.u, doc(r.body)]));
  conn.prepare('DELETE FROM notifications WHERE id IN (SELECT value FROM json_each(?))').run(JSON.stringify(le.map((x) => x.id)));
  const ghi = conn.prepare(`INSERT INTO notifications (user_id, kind, title, body, dedup_key, created_at, duong) VALUES (?, 'cl_luot', ?, ?, ?, ?, ?)
    ON CONFLICT(user_id, dedup_key) DO UPDATE SET title = excluded.title, body = excluded.body, duong = excluded.duong, created_at = excluded.created_at, read_at = NULL`);
  for (const u of new Set(le.map((x) => x.u))) {
    const cua = le.filter((x) => x.u === u), ds = cu.get(u) ?? [], vao = (x: string) => x.startsWith('transfer:');
    const daDay = ds.some((d) => Object.keys(d.tin).some(vao));
    /* Bỏ tên HV khỏi chữ (đã đứng đầu dòng) và nhãn "Chuyển lớp" (đã là loại tin). */
    const chu = (x: (typeof le)[number]) => [x.title.replace(`${hv} chuyển vào lớp`, 'Chuyển vào lớp').replace(` · ${hv}`, '').replace(/^Chuyển lớp · /, ''), x.body].filter(Boolean).join(' · ');
    const tin = Object.fromEntries(cua.map((x) => [x.k, chu(x)]));
    const moi = [...ds.filter((d) => d.sid !== sid), { sid, hv, luc, tin: { ...ds.find((d) => d.sid === sid)?.tin, ...tin } }];
    const title = tieuDe(moi), duong = `/hoc-vien/lop/${(cua.some((x) => x.kind === 'lenh_doi') ? null : lop.dich) ?? lop.nguon}`;
    ghi.run(u, title, JSON.stringify({ ds: moi }), khoa, luc, duong);
    /* Việc cho mình ("chuyển vào lớp") mới đẩy điện thoại — một lần cho cả lượt. */
    if (!daDay && cua.some((x) => vao(x.k))) choDay(tinDayViec([{ nhom: 'viec', userId: u, kind: 'cl_luot', title, dedupKey: khoa, duong }]));
  }
}

/** TRONG tx: Hoàn tác (`tu` = lúc lưu bị hoàn tác: mọi dòng của HV từ lúc đó) hoặc gỡ một tin lẻ theo khoá. */
export function boDongLuot(bo: { sid: number; tu: string } | { khoa: readonly string[] }): void {
  const conn = db();
  const tim = 'sid' in bo ? [`"sid":${bo.sid},`] : bo.khoa.map((k) => `"${k}"`);
  if (!tim.length) return;
  /* `khoa`: tin lẻ (chuyển một HV) mang đúng khoá đó cũng gỡ — một câu đọc cho cả hai, không có gì thì không ghi. */
  const tins = conn.prepare(`SELECT id AS id, body AS body, 0 AS le FROM notifications WHERE dedup_key >= '${DAU}' AND dedup_key < 'cl-luot;' AND EXISTS (SELECT 1 FROM json_each(?1) j WHERE instr(body, j.value))
    UNION ALL SELECT id, NULL, 1 FROM notifications WHERE dedup_key IN (SELECT value FROM json_each(?2))`).all(JSON.stringify(tim), JSON.stringify('khoa' in bo ? bo.khoa : [])) as (Tin & { le: number })[];
  for (const t of tins) {
    const cu = t.le ? [] : doc(t.body);
    const ds = 'sid' in bo ? cu.filter((d) => d.sid !== bo.sid || d.luc < bo.tu)
      : cu.map((d) => ({ ...d, tin: Object.fromEntries(Object.entries(d.tin).filter(([k]) => !bo.khoa.includes(k))) })).filter((d) => Object.keys(d.tin).length);
    if (!ds.length) conn.prepare('DELETE FROM notifications WHERE id = ?').run(t.id);
    else if (JSON.stringify(ds) !== JSON.stringify(cu)) conn.prepare('UPDATE notifications SET title = ?, body = ? WHERE id = ?').run(tieuDe(ds), JSON.stringify({ ds }), t.id);
  }
}
