/**
 * PR-88 (N295 ㉕): chuyển nhiều HV trong một lượt (panel nhiều HV gửi từng HV kèm mã `luot`) → mỗi người nhận MỘT tin `cl_luot` cho cả lượt, mỗi HV một dòng.
 * Các chỗ gửi giữ nguyên: cuối `raLenh` (cùng giao dịch) gom những tin VỪA sinh của HV ("chuyển vào lớp", "đổi quyết định", "không cần bàn giao") vào tin của lượt
 * N305 ① ②: + tin việc của lượt — Trao đổi với PH (tin RIÊNG của TVV, khoá `…:ph`), Bàn giao (GVCN lớp cũ), Nhận thông tin (BPXL): hai loại sau vào chung tin của lượt, mỗi người một tin.
 * rồi gỡ tin lẻ — tin lẻ đã gỡ thì bản đẩy của nó cũng không gửi (`guiDay` chỉ gửi tin còn trong bảng). "Sắp nhận n HV" là tin riêng (PTA chốt).
 * Thân tin = JSON `{ ds: DongLuot[] }` (như tin vắng). Hoàn tác / Huỷ một HV = bỏ dòng, đếm lại, hết dòng thì gỡ tin; không bật lại "chưa đọc".
 */
import { TEN_VIEC_NHAN_TIN, duongHoSoHocVien } from '../../../shared/domain/index.ts';
import { db } from '../db.ts';
import { nowIso } from '../util.ts';
import { COT_LOAI, cotLoai, DAT_LOAI, notifyLo, tinDayViec } from '../platform/audit.ts';
import { choDay } from '../platform/dayTin.ts';

const DAU = 'cl-luot:';
/** `tin`: khoá tin lẻ → chữ của nó (một người có thể nhận hai tin về cùng HV). */
type DongLuot = { sid: number; hv: string; luc: string; tin: Record<string, string>; /** người nhận là GVCN lớp HV này chuyển đến (N329: "chuyển vào lớp" là việc cho mình) */ gvcn?: true };
type Tin = { id: number; body: string };

export const maLuot = (v: unknown): string | null => (typeof v === 'string' && /^[\w-]{6,40}$/.test(v) ? v : null);

/** Tin việc của lượt theo đầu khoá tin lẻ: `cl-bg:{lớp nguồn}:{lệnh}` · `cl-nt:{việc}:{lệnh}` · `bao-ph-moi:{việc}:{lúc}`. */
const VIEC: Record<string, { ten: string; /** tên các đợt trước, còn trong thân tin cũ (N401 ⑧, N493) */ tenCu?: string[]; duong: string }> = {
  'cl-bg': { ten: 'Bàn giao · Chuyển lớp', tenCu: ['Bàn giao'], duong: 'ban_giao:' }, 'cl-nt': { ten: TEN_VIEC_NHAN_TIN.chuyen_lop, tenCu: ['Nhận thông tin', 'Chuyển lớp'], duong: 'nhan_tin:' }, 'bao-ph-moi': { ten: 'Trao đổi với PH', duong: 'bao-ph:' } };
/** N563, N569: tin chuyển ngay của BPXL và Admin, chỉ để biết (không ở `VIEC`): `cl-ngay:{lớp đến}:{lệnh}`, chữ "A → B · Ngay hôm nay"; bỏ "Cần bàn giao" thì Admin có `cl-ngay:0:{lệnh}`. */
const NGAY = 'cl-ngay:';
/** Đuôi khoá `bao-ph-moi:{việc}:doi`: tin "Cập nhật" cho người đã đọc tin đầu rồi quyết định đổi lớp, tuần (N543 ③). */
export const DOI = 'doi';
const dauKhoa = (k: string) => k.slice(0, k.indexOf(':'));
/** Cả tin chỉ một loại việc → loại đó (nhãn + đường mở việc của tin); trộn / tin báo chuyển lớp → null. */
const motLoai = (ds: readonly DongLuot[]) => { const l = new Set(ds.flatMap((d) => Object.keys(d.tin).map(dauKhoa))); return l.size === 1 ? VIEC[[...l][0]] ?? null : null; };
const tieuDe = (ds: readonly DongLuot[]) => `${motLoai(ds)?.ten ?? 'Chuyển lớp'} · ${ds.length === 1 ? ds[0].hv : `${ds.length} HV`}`;
/** Mọi dòng cùng một việc → mở thẳng việc đó; nhiều việc → Công việc; tin trộn → null (giữ đường cũ). */
const duongViec = (ds: readonly DongLuot[]) => {
  /* Đợt 71h: tin "Ngay hôm nay" chỉ để biết, đi cùng một loại việc thì vẫn mở việc đó. */
  const viec = ds.flatMap((d) => Object.keys(d.tin)).filter((k) => !k.startsWith(NGAY)), loai = new Set(viec.map(dauKhoa));
  const l = loai.size === 1 ? VIEC[[...loai][0]] : null;
  if (!l) return null;
  const id = new Set(viec.map((k) => k.split(':')[1]));
  return id.size === 1 ? `/cong-viec?viec=${l.duong}${[...id][0]}` : '/cong-viec';
};
/** Tên việc ở đầu chữ chỉ khi tin trộn nhiều loại (một loại thì đã là nhãn của tin). */
const than = (ds: readonly DongLuot[]) => {
  const chung = motLoai(ds);
  return JSON.stringify({ ds: ds.map((d) => ({ ...d, tin: Object.fromEntries(Object.entries(d.tin).map(([k, c]) => {
    const v = VIEC[dauKhoa(k)], dau = v && [v.ten, ...(v.tenCu ?? [])].find((x) => c.startsWith(`${x} · `)), tran = dau ? c.slice(dau.length + 3) : c;
    return [k, v && !chung ? `${v.ten} · ${tran}` : tran];
  })) })) });
};
const doc = (body: string): DongLuot[] => JSON.parse(body).ds;
/** Có việc cho mình: "chuyển vào lớp" của GVCN lớp đến (GV bộ môn, Head chỉ để biết, N329) hoặc việc của lượt. */
const coViec = (ds: readonly DongLuot[]) => ds.some((d) => Object.keys(d.tin).some((k) => (d.gvcn && k.startsWith('transfer:')) || dauKhoa(k) in VIEC));
/** Năm cột loại tin của cả lượt (`cotLoai`) — sửa tin thì tính lại. */
const loaiLuot = (ds: readonly DongLuot[], khoa: string) => cotLoai({ nhom: coViec(ds) ? 'viec' : 'biet', kind: 'cl_luot', dedupKey: khoa, title: tieuDe(ds), hv: ds.map((d) => d.sid) });

/** TRONG tx. `sid` = HV của lần lưu; `tu` = lúc bắt đầu lưu (tin có từ trước chỉ được sửa tại chỗ thì để yên); `lop` = lớp nguồn / lớp đến (đường mở tin). */
export function gomTinLuot(boi: number, luot: string, sid: number, tu: string, lop: { nguon: number; dich: number | null }): void {
  const conn = db();
  const le = conn.prepare(`SELECT n.id AS id, n.user_id AS u, n.kind AS kind, n.title AS title, n.body AS body, n.dedup_key AS k,
        EXISTS (SELECT 1 FROM teacher_assignments ta WHERE ta.class_id = ?3 AND ta.user_id = n.user_id AND ta.is_core = 1 AND ta.status = 'active') AS gvcn FROM notifications n
      WHERE n.created_at >= ?1 AND n.dedup_key IN (SELECT 'cl-khong-bg:' || id FROM lenh_chuyen_lop WHERE student_id = ?2 UNION ALL SELECT 'cl-bg:' || lop_nguon_id || ':' || id FROM lenh_chuyen_lop WHERE student_id = ?2
        UNION ALL SELECT '${NGAY}' || lop_dich_id || ':' || id FROM lenh_chuyen_lop WHERE student_id = ?2 UNION ALL SELECT '${NGAY}0:' || id FROM lenh_chuyen_lop WHERE student_id = ?2
        UNION ALL SELECT 'cl-nt:' || d.viec_id || ':' || l.id FROM lenh_chuyen_lop l JOIN viec_nhan_tin_dong d ON d.lenh_id = l.id WHERE l.student_id = ?2
        UNION ALL SELECT 'bao-ph-moi:' || id || ':' || tao_luc FROM viec_bao_ph WHERE student_id = ?2 AND lenh_chuyen_id IS NOT NULL UNION ALL SELECT 'bao-ph-moi:' || id || ':${DOI}' FROM viec_bao_ph WHERE student_id = ?2 AND lenh_chuyen_id IS NOT NULL
        UNION ALL SELECT 'transfer:' || id FROM enrollments WHERE student_id = ?2)
    UNION ALL SELECT n.id, n.user_id, n.kind, n.title, n.body, n.dedup_key, 0 FROM lenh_chuyen_lop l
      JOIN notifications n ON n.dedup_key >= 'lenh_doi:' || l.id || ':' AND n.dedup_key < 'lenh_doi:' || l.id || ';' WHERE l.student_id = ?2 AND n.created_at >= ?1`)
    .all(tu, sid, lop.dich) as { id: number; u: number; kind: string; title: string; body: string | null; k: string; gvcn: number }[];
  if (!le.length) return;
  const hv = (conn.prepare('SELECT full_name FROM students WHERE id = ?').get(sid) as { full_name: string }).full_name;
  const goc = `${DAU}${boi}:${luot}`, luc = nowIso(), laPh = (k: string) => dauKhoa(k) === 'bao-ph-moi', khoaCua = (k: string) => (laPh(k) ? `${goc}:ph` : goc);
  const cu = new Map((conn.prepare('SELECT id, user_id AS u, body, dedup_key AS k FROM notifications WHERE dedup_key IN (?, ?)').all(goc, `${goc}:ph`) as (Tin & { u: number; k: string })[]).map((r) => [`${r.u}|${r.k}`, doc(r.body)]));
  conn.prepare('DELETE FROM notifications WHERE id IN (SELECT value FROM json_each(?))').run(JSON.stringify(le.map((x) => x.id)));
  for (const nhom of new Set(le.map((x) => `${x.u}|${khoaCua(x.k)}`))) {
    const cua = le.filter((x) => `${x.u}|${khoaCua(x.k)}` === nhom), { u } = cua[0], ds = cu.get(nhom) ?? [];
    /* Bỏ tên HV khỏi chữ (đã đứng đầu dòng) và nhãn "Chuyển lớp" (đã là loại tin). */
    const chu = (x: (typeof le)[number]) => x.k.startsWith(NGAY) ? x.body! : [x.title.replace(`${hv} chuyển vào lớp`, 'Chuyển vào lớp').replace(/^Việc mới · /, '').replace(` · ${hv}`, '').replace(/^Chuyển lớp · /, ''), x.body].filter(Boolean).join(' · ');
    const tin = Object.fromEntries(cua.map((x) => [x.k, chu(x)]));
    const truoc = ds.find((d) => d.sid === sid);
    const moi: DongLuot[] = [...ds.filter((d) => d.sid !== sid), { sid, hv, luc, tin: { ...truoc?.tin, ...tin }, ...(truoc?.gvcn || cua.some((x) => x.gvcn) ? { gvcn: true as const } : {}) }];
    ghiLuot(u, khoaCua(cua[0].k), ds, moi, luc, `/hoc-vien/lop/${(cua.some((x) => x.kind === 'lenh_doi') ? null : lop.dich) ?? lop.nguon}`);
  }
}
function ghiLuot(u: number, khoa: string, cu: readonly DongLuot[], moi: readonly DongLuot[], luc: string, duongLop: string, /** tin lẻ đổi thành tin lượt tại chỗ, một câu */ thay?: number): void {
  const title = tieuDe(moi), duong = duongViec(moi) ?? duongLop;
  if (thay) db().prepare(`UPDATE OR REPLACE notifications SET kind = 'cl_luot', title = ?, body = ?, dedup_key = ?, created_at = ?, duong = ?, entity_type = NULL, entity_id = NULL, han = NULL, ${COT_LOAI.split(',').map((c) => `${c.trim()} = ?`).join(', ')} WHERE id = ?`)
    .run(title, than(moi), khoa, luc, duong, ...loaiLuot(moi, khoa), thay);
  else db().prepare(`INSERT INTO notifications (user_id, kind, title, body, dedup_key, created_at, duong, ${COT_LOAI}) VALUES (?, 'cl_luot', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(user_id, dedup_key) DO UPDATE SET title = excluded.title, body = excluded.body, duong = excluded.duong, created_at = excluded.created_at, read_at = NULL, ${DAT_LOAI}`).run(u, title, than(moi), khoa, luc, duong, ...loaiLuot(moi, khoa));
  /* Việc cho mình mới đẩy điện thoại — một lần cho cả lượt. */
  if (!coViec(cu) && coViec(moi)) choDay(tinDayViec([{ nhom: 'viec', userId: u, kind: 'cl_luot', title, dedupKey: khoa, duong }]));
}

/**
 * N305 ②: việc Bàn giao / Nhận thông tin vừa sinh (`khoa` như `VIEC`) → người giữ. Một HV → tin "Việc mới" thường (panel nhiều HV: `gomTinLuot` gom sau); một lần lưu nhiều HV (cả lớp) → tin một lượt.
 * Đợt 25b (Q8, N408 ③): bấm từng HV mà người nhận còn tin CHƯA ĐỌC về đúng việc đó → thêm dòng vào tin cũ ("Bàn giao · 3 HV"), không thêm tin.
 */
export type ViecLuot = { u: number; sid: number; hv: string; khoa: string; chu: string; lop: number; /** tin chưa đọc về cùng việc, đã đọc sẵn (`tinCuSql`) → không đọc lại */ cu?: readonly (TinCu & { u: number })[] };
export function baoViecLuot(boi: number | null, ds: readonly ViecLuot[], /** có thể còn tin cũ của HV khác về cùng việc; false = không đọc tin cũ */ coTinCu: boolean, /** đuôi khoá tin gộp, khi một lần lưu gửi hai loại tin gộp */ duoi = ''): void {
  const theo = new Map<number, ViecLuot[]>(), luc = nowIso();
  for (const v of ds) if (v.u !== boi) (theo.get(v.u) ?? theo.set(v.u, []).get(v.u)!).push(v);
  const le: Parameters<typeof notifyLo>[0][number][] = [];
  const tungHv = [...theo].filter(([, vs]) => new Set(vs.map((v) => v.sid)).size === 1);
  const cho = tinChuaDoc(coTinCu ? tungHv.flatMap(([, vs]) => vs.filter((v) => !v.cu)) : []);
  for (const v of ds) for (const t of v.cu ?? []) if (t.u === v.u && t.k !== v.khoa) cho.set(`${v.u}|${v.khoa}`, t);
  for (const [u, vs] of theo) {
    if (tungHv.some(([x]) => x === u)) {
      for (const v of vs) if (!themVaoTinCu(cho.get(`${u}|${v.khoa}`), v, luc)) le.push(tinLe(v, luc));
      continue;
    }
    const dong = new Map<number, DongLuot>();
    for (const v of vs) (dong.get(v.sid) ?? dong.set(v.sid, { sid: v.sid, hv: v.hv, luc, tin: {} }).get(v.sid)!).tin[v.khoa] = v.chu;
    ghiLuot(u, `${DAU}${boi ?? 0}:${luc}${duoi}`, [], [...dong.values()], luc, `/hoc-vien/lop/${vs[0].lop}`);
  }
  notifyLo(le);
}

/** Một HV, một tin: việc thì "Việc mới", chuyển ngay (N563) thì chỉ báo. */
const tinLe = (v: ViecLuot, luc: string): Parameters<typeof notifyLo>[0][number] => {
  const chung = { userId: v.u, kind: 'giao_viec', body: v.chu, entityType: 'student', entityId: v.sid, dedupKey: v.khoa };
  const [, viec, duoi] = v.khoa.split(':');
  if (duoi === DOI) return { ...chung, nhom: 'viec', entityType: 'viec_bao_ph', entityId: Number(viec), title: `Cập nhật · ${VIEC['bao-ph-moi'].ten} · ${v.hv}`, duong: duongViec([{ sid: v.sid, hv: v.hv, luc, tin: { [v.khoa]: v.chu } }]) };
  return v.khoa.startsWith(NGAY) ? { ...chung, nhom: 'biet', title: `Chuyển lớp · ${v.hv} · ${v.chu.split(' · ')[0]}`, duong: duongHoSoHocVien(v.sid) }
    : { ...chung, nhom: 'viec', title: `Việc mới · ${VIEC[dauKhoa(v.khoa)].ten} · ${v.hv}`, duong: duongViec([{ sid: v.sid, hv: v.hv, luc, tin: { [v.khoa]: v.chu } }]) };
};

/** `cl-bg:12:345` → `cl-bg:12:` (mọi HV của cùng một việc). */
const dauViec = (khoa: string) => khoa.slice(0, khoa.lastIndexOf(':') + 1);
type TinCu = { id: number; k: string; body: string; sid: number | null; hv: string | null; luc: string };
/** Tin chưa đọc mới nhất của người nhận về cùng việc (`{người}|{khoá}` → tin): tin lẻ của HV khác hoặc tin gộp. Một câu cho cả lượt, đi chỉ mục (người, khoá). */
function tinChuaDoc(vs: readonly ViecLuot[]): Map<string, TinCu> {
  if (!vs.length) return new Map();
  const rows = db().prepare(`SELECT j.key AS i, n.id AS id, n.dedup_key AS k, n.body AS body, n.entity_id AS sid, s.full_name AS hv, n.created_at AS luc FROM json_each(?) j CROSS JOIN notifications n LEFT JOIN students s ON s.id = n.entity_id AND n.entity_type = 'student'
      WHERE n.user_id = json_extract(j.value, '$[0]') AND n.dedup_key >= json_extract(j.value, '$[1]') AND n.dedup_key < json_extract(j.value, '$[1]') || ':' AND n.dedup_key != json_extract(j.value, '$[2]') AND n.read_at IS NULL
    UNION ALL SELECT j.key, n.id, n.dedup_key, n.body, NULL, NULL, n.created_at FROM json_each(?) j CROSS JOIN notifications n
      WHERE n.user_id = json_extract(j.value, '$[0]') AND n.dedup_key >= '${DAU}' AND n.dedup_key < 'cl-luot;' AND n.read_at IS NULL AND instr(n.body, '"' || json_extract(j.value, '$[1]')) ORDER BY 2`)
    .all(...Array(2).fill(JSON.stringify(vs.map((v) => [v.u, dauViec(v.khoa), v.khoa])))) as (TinCu & { i: number })[];
  return new Map(rows.map((r) => [`${vs[r.i].u}|${vs[r.i].khoa}`, r]));
}
/** Biểu thức SQL cho câu đọc của nơi gọi: tin chưa đọc (của mọi người) về việc có đầu khoá `dau` (biểu thức SQL, kết bằng ':'), như `tinChuaDoc`, mới nhất ở cuối. */
export const tinCuSql = (dau: string) => `(SELECT json_group_array(json_object('u', q.u, 'id', q.id, 'k', q.k, 'body', q.body, 'sid', q.sid, 'hv', q.hv, 'luc', q.luc)) FROM (
  SELECT n.user_id AS u, n.id, n.dedup_key AS k, n.body, n.entity_id AS sid, (SELECT s.full_name FROM students s WHERE s.id = n.entity_id) AS hv, n.created_at AS luc FROM notifications n WHERE n.dedup_key >= ${dau} AND n.dedup_key < ${dau} || ':' AND n.read_at IS NULL
  UNION ALL SELECT n.user_id, n.id, n.dedup_key, n.body, NULL, NULL, n.created_at FROM notifications n WHERE n.dedup_key >= '${DAU}' AND n.dedup_key < 'cl-luot;' AND n.read_at IS NULL AND instr(n.body, '"' || ${dau}) ORDER BY 2) q)`;
/** Thêm dòng của `v` vào tin `t`; false = không gộp được (không có tin, hoặc tin lượt trộn việc khác). */
function themVaoTinCu(t: TinCu | undefined, v: ViecLuot, luc: string): boolean {
  if (!t) return false;
  const gop = t.k.startsWith(DAU), cu: DongLuot[] = gop ? doc(t.body) : [{ sid: t.sid!, hv: t.hv!, luc: t.luc, tin: { [t.k]: t.body } }];
  if (cu.some((d) => Object.keys(d.tin).some((k) => !k.startsWith(dauViec(v.khoa))))) return false;
  ghiLuot(v.u, gop ? t.k : `${DAU}${t.k}`, cu, [...cu.filter((d) => d.sid !== v.sid), { sid: v.sid, hv: v.hv, luc, tin: { [v.khoa]: v.chu } }], luc, `/hoc-vien/lop/${v.lop}`, gop ? undefined : t.id);
  return true;
}

/** TRONG tx: đổi chữ của tin việc CHƯA ĐỌC theo khoá tin lẻ (`chu`: khoá → chữ mới, hoặc hàm sửa từ chữ cũ), cả dòng trong tin gộp. Không bật lại, không đẩy lại. Một câu đọc, ghi chỉ khi đổi. */
export function suaChuLuot(chu: ReadonlyMap<string, string | ((cu: string) => string)>): void {
  const conn = db(), khoa = [...chu.keys()];
  const doi = (k: string, cu: string) => { const x = chu.get(k)!; return typeof x === 'string' ? x : x(cu); };
  for (const t of conn.prepare(`SELECT id AS id, body AS body, dedup_key AS k FROM notifications WHERE read_at IS NULL AND dedup_key IN (SELECT value FROM json_each(?1))
      UNION ALL SELECT id, body, dedup_key FROM notifications WHERE read_at IS NULL AND dedup_key >= '${DAU}' AND dedup_key < 'cl-luot;' AND EXISTS (SELECT 1 FROM json_each(?1) j WHERE instr(body, '"' || j.value || '"'))`)
    .all(JSON.stringify(khoa)) as (Tin & { k: string })[]) {
    const moi = chu.has(t.k) ? doi(t.k, t.body ?? '') || null : than(doc(t.body).map((d) => ({ ...d, tin: Object.fromEntries(Object.entries(d.tin).map(([k, c]) => [k, chu.has(k) ? doi(k, c) : c])) })));
    if (moi !== t.body) conn.prepare('UPDATE notifications SET body = ? WHERE id = ?').run(moi, t.id);
  }
}

/** TRONG tx: Hoàn tác (`tu` = lúc lưu bị hoàn tác: mọi dòng của HV từ lúc đó, `''` = mọi dòng; `hv` = cả lô, mỗi tin ghi một lần) hoặc gỡ một tin lẻ theo khoá. Hoàn tác chừa tin "Cập nhật" của việc Trao đổi với PH:
 *  `baoDoiLich` cần biết người giữ đã đọc nó chưa rồi tự gỡ hoặc báo lại; việc đóng thì `dongBoBaoPh` gỡ. */
export function boDongLuot(bo: { sid: number; tu: string } | { hv: readonly { sid: number; tu: string }[] } | { khoa: readonly string[]; /** chỉ bỏ dòng trong tin lượt, tin lẻ để yên */ chiLuot?: boolean; /** thêm các khoá này, chỉ gỡ ở tin chưa đọc */ chuaDoc?: readonly string[] }): void {
  const conn = db();
  const tuCua = new Map(('khoa' in bo ? [] : 'hv' in bo ? bo.hv : [bo]).map((x) => [x.sid, x.tu]));
  const tim = 'khoa' in bo ? [...bo.khoa, ...(bo.chuaDoc ?? [])].map((k) => `"${k}"`) : [...tuCua.keys()].map((sid) => `"sid":${sid},`);
  if (!tim.length) return;
  const chuaDoc = 'khoa' in bo ? bo.chuaDoc ?? [] : [];
  /* `khoa`: tin lẻ (chuyển một HV) mang đúng khoá đó cũng gỡ — một câu đọc cho cả hai, không có gì thì không ghi. */
  const tins = conn.prepare(`SELECT id AS id, body AS body, 0 AS le, dedup_key AS k, read_at IS NOT NULL AS doc FROM notifications WHERE dedup_key >= '${DAU}' AND dedup_key < 'cl-luot;' AND EXISTS (SELECT 1 FROM json_each(?1) j WHERE instr(body, j.value))
    UNION ALL SELECT id, NULL, 1, dedup_key, read_at IS NOT NULL FROM notifications WHERE dedup_key IN (SELECT value FROM json_each(?2))${chuaDoc.length ? ' OR (dedup_key IN (SELECT value FROM json_each(?3)) AND read_at IS NULL)' : ''}`).all(JSON.stringify(tim), JSON.stringify('khoa' in bo && !bo.chiLuot ? bo.khoa : []), ...(chuaDoc.length ? [JSON.stringify(chuaDoc)] : [])) as (Tin & { le: number; k: string; doc: number })[];
  const het: number[] = [];
  for (const t of tins) {
    const cu = t.le ? [] : doc(t.body);
    const bot = (d: DongLuot, giu: (k: string) => boolean) => ({ ...d, tin: Object.fromEntries(Object.entries(d.tin).filter(([k]) => giu(k))) });
    const ds = cu.map((d) => ('khoa' in bo ? bot(d, (k) => !bo.khoa.includes(k) && (!!t.doc || !chuaDoc.includes(k))) : !tuCua.has(d.sid) || d.luc < tuCua.get(d.sid)! ? d : bot(d, (k) => !!tuCua.get(d.sid) && k.endsWith(`:${DOI}`)))).filter((d) => Object.keys(d.tin).length);
    if (!ds.length) het.push(t.id);
    else if (JSON.stringify(ds) !== JSON.stringify(cu)) {
      const [, loai, cuaBan, gop, hv] = loaiLuot(ds, t.k);   // người làm giữ như lúc gửi
      conn.prepare('UPDATE notifications SET title = ?, body = ?, duong = COALESCE(?, duong), loai = ?, cua_ban = ?, gop = ?, hv = ? WHERE id = ?').run(tieuDe(ds), than(ds), duongViec(ds), loai, cuaBan, gop, hv, t.id);
    }
  }
  if (het.length) conn.prepare('DELETE FROM notifications WHERE id IN (SELECT value FROM json_each(?))').run(JSON.stringify(het));   // một câu cho mọi người nhận
}
