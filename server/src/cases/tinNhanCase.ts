/**
 * 43b (thay N140), N629: Case sang thẳng GV mới khi HV đổi lớp → mỗi lần chuyển, GV mới nhận MỘT tin "Nhận Case · n HV" (khoá `nhan_case:{lớp}:{GV}:{ngày đổi người}:{các HV}`;
 * tin trước Đợt 92 dừng ở ngày).
 * Đổi GV của lớp thì tin nhận lớp đã ghi số Case (`baoNhanLop`), không gửi tin này.
 * n luôn đếm lại từ dữ liệu: tin KHÔNG vào bản ghi Hoàn tác (`ghiDao.ts` bỏ qua khoá này), đảo xong thì đếm lại — hoàn tác HV nào trước cũng đúng.
 */
import { db } from '../db.ts';
import { notifyLo } from '../platform/audit.ts';

export type HvNhanCase = { lop: number; gv: number; ngay: string; sid: number };
const DAU = 'nhan_case:';
const khoaCua = (x: Pick<HvNhanCase, 'lop' | 'gv' | 'ngay'>) => `${DAU}${x.lop}:${x.gv}:${x.ngay}`;
type Tin = { id: number; k: string; title: string; body: string | null; hv: string };

/** HV còn đúng: đang ở lớp đó, có Case đổi người ngày đó và nay người đó giữ. Một câu đọc cho mọi tin. */
function demLai(tin: ReadonlyMap<string, ReadonlySet<number>>): Map<string, { lop: number; gv: number; hv: number[]; title: string; body: string }> {
  const ds = [...tin].flatMap(([k, sids]) => { const [, lop, gv, ngay] = k.split(':'); return [...sids].map((sid) => [k, Number(lop), Number(gv), ngay, sid]); });
  const kq = new Map<string, { lop: number; gv: number; hv: number[]; title: string; body: string }>(), cu = new Map<string, Set<string>>();
  for (const r of db().prepare(`SELECT v.k, v.lop, v.gv, v.sid, c.code, u.full_name AS cu
      FROM (SELECT key AS stt, json_extract(value, '$[0]') AS k, json_extract(value, '$[1]') AS lop, json_extract(value, '$[2]') AS gv, json_extract(value, '$[3]') AS ngay, json_extract(value, '$[4]') AS sid
        FROM json_each(?)) v
      CROSS JOIN classes c ON c.id = v.lop AND EXISTS (SELECT 1 FROM enrollments e WHERE e.student_id = v.sid AND e.class_id = v.lop AND e.status IN ('active', 'paused'))
      CROSS JOIN sos_cases sc ON (sc.student_id = v.sid OR sc.attempt_id IN (SELECT a.id FROM assessment_attempts a WHERE a.student_id = v.sid)) AND sc.owner_user_id = v.gv AND sc.tam = 0
      CROSS JOIN viec_han_lan h ON h.loai = 'chuyen_lop:moc' AND h.viec_id = sc.id AND h.ngay = v.ngay AND h.nguoi_cu != v.gv
      JOIN users u ON u.id = h.nguoi_cu ORDER BY v.stt, h.id`).all(JSON.stringify(ds)) as { k: string; lop: number; gv: number; sid: number; code: string; cu: string }[]) {
    const x = kq.get(r.k) ?? kq.set(r.k, { lop: r.lop, gv: r.gv, hv: [], title: '', body: '' }).get(r.k)!;
    if (!x.hv.includes(r.sid)) x.hv.push(r.sid);
    const ten = (cu.get(r.k) ?? cu.set(r.k, new Set()).get(r.k)!).add(r.cu);
    x.title = `Nhận Case · ${x.hv.length} HV`;
    x.body = `${r.code} · từ ${[...ten].join(', ')}`;
  }
  return kq;
}

/** Case vừa sang GV mới: một tin cho các HV chưa có trong tin nào của ngày; HV đã có thì đếm lại đúng tin đó, lặng. Người bấm nhận Case của chính mình: không báo. Số câu không theo số HV. */
export function baoNhanCaseLop(ds: readonly HvNhanCase[], boi: number | null): void {
  const them = ds.filter((x) => x.gv !== boi);
  if (!them.length) return;
  const cu = (db().prepare(`SELECT n.id, n.dedup_key AS k, n.title, n.body, n.hv FROM json_each(?) j CROSS JOIN notifications n WHERE n.dedup_key >= j.value AND n.dedup_key < j.value || ';'`)
    .all(JSON.stringify([...new Set(them.map(khoaCua))])) as Tin[]).map((t) => ({ t, hv: new Set(JSON.parse(t.hv) as number[]) }));
  const moi = new Map<string, Set<number>>(), daCo = new Set<Tin>();
  for (const x of them) {
    const k = khoaCua(x), co = cu.find(({ t, hv }) => hv.has(x.sid) && (t.k === k || t.k.startsWith(`${k}:`)));
    if (co) daCo.add(co.t); else (moi.get(k) ?? moi.set(k, new Set()).get(k)!).add(x.sid);
  }
  demLaiNhanCase([...daCo]);
  if (!moi.size) return;
  notifyLo([...demLai(new Map([...moi].map(([k, hv]) => [`${k}:${[...hv].join('.')}`, hv])))].map(([k, m]) => ({ nhom: 'viec' as const, userId: m.gv, kind: 'case_giao',
    title: m.title, body: m.body, entityType: 'class', entityId: m.lop, dedupKey: k, duong: `/hoc-vien/lop/${m.lop}`, hv: m.hv })));
}

/** Tin có HV của các Case này — đọc TRƯỚC khi đảo lần đổi người (đảo xong Case có thể đã vào Thùng rác). */
export const tinNhanCaseCua = (caseIds: readonly number[]): Tin[] => (caseIds.length ? db().prepare(`SELECT n.id, n.dedup_key AS k, n.title, n.body, n.hv FROM notifications n WHERE n.dedup_key >= '${DAU}' AND n.dedup_key < 'nhan_case;'
    AND EXISTS (SELECT 1 FROM json_each(n.hv) j WHERE j.value IN (SELECT COALESCE(sc.student_id, a.student_id) FROM sos_cases sc LEFT JOIN assessment_attempts a ON a.id = sc.attempt_id
      WHERE sc.id IN (SELECT value FROM json_each(?))))`).all(JSON.stringify(caseIds)) as Tin[] : []);
/** Đảo xong (`daoLai`): đếm lại tại chỗ, hết HV thì gỡ. */
export function demLaiNhanCase(tin: readonly Tin[]): void {
  if (!tin.length) return;
  const conn = db(), moi = demLai(new Map(tin.map((t) => [t.k, new Set(JSON.parse(t.hv) as number[])])));
  for (const t of tin) {
    const m = moi.get(t.k);
    if (!m) conn.prepare('DELETE FROM notifications WHERE id = ?').run(t.id);
    else if (m.title !== t.title || m.body !== t.body) conn.prepare('UPDATE notifications SET title = ?, body = ?, hv = ? WHERE id = ?').run(m.title, m.body, JSON.stringify(m.hv), t.id);
  }
}
