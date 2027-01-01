/**
 * N569 (chủ SP 30/12 "Một Admin"): Chuyển lớp, Đổi GV. Dưới mỗi việc chính, mỗi chi nhánh của lớp đến có đúng MỘT việc "Admin nhận thông tin"; các Admin khác của chi nhánh lớp đến và
 * lớp cũ mỗi người một tin (khoá `nt-ad:{việc chính}:{chi nhánh}`). Mỗi lần quyết định đổi (ra, sửa, huỷ, khôi phục, làm ngay), `dongBoAdmin` đưa việc và tin về đúng quyết định hiện tại, đổi tại chỗ:
 *  · việc: người đã nhận hoặc đã được chuyển thì giữ, hạn sửa tay thì giữ, chữ người dùng thêm vào mô tả thì giữ; đã xong thì không mở lại, HV thêm sau đó có việc mới.
 *  · tin: chưa đọc thì sửa chữ, đã đọc thì một tin "Cập nhật" (huỷ: "Đã huỷ"); chưa đọc mà huỷ thì gỡ.
 * Chạy TRONG tx của nơi gọi. Số câu không theo số HV.
 */
import { DS_JSON, chenNhieuDong, db, docTruocGhi } from '../db.ts';
import { nowIso } from '../util.ts';
import { demoToday } from '../demoConfig.ts';
import { ngayNgan, O_TRONG, hanNhanTin, tenMon, tuanLich } from '../../../shared/domain/index.ts';
import { notifyLo } from '../platform/audit.ts';
import { CHUA_GV_MOI, GV_CHINH_SQL, gvCacLop } from '../classes/lienPhongBan.ts';
import { LY_DO_THE } from '../students/dongLuuTru.ts';
import { baoTheoDoi, duongTinViec } from './giaoViec.ts';
import { GIAO_BG_SQL } from './khungViec.ts';
import { adminNhan, adminO, headCua } from './nguoiNhan.ts';
import { docViecChinh, dongBoViecChinh, goTin, moLaiVaoThem, tinMoViecChinh, type DongChinh } from './tuyenChinh.ts';
import { DAU_ADMIN, DAU_GVCN, TEN, TUYEN_LE, adminCungLuot, dungConLe, taoConLeLo, type LoConLe } from './tuyenLe.ts';

const J = (x: unknown) => JSON.stringify(x);
/** Khoảng khoá tin để biết của việc chính `c` (biểu thức SQL). */
export const TIN_ADMIN_SQL = (n: string, c: string) => `${n}.dedup_key >= 'nt-ad:' || ${c} || ':' AND ${n}.dedup_key < 'nt-ad:' || ${c} || ';'`;

export type PhanAdmin = { cn: number; /** Người ra mọi quyết định của phần này: không giao việc cho chính họ. */ ra?: number | null; /** Người đang giữ việc của HV ở việc chính trước (hẹn vừa thành làm ngay). */ giu?: number | null; /** HV của phần này (Đổi GV: rỗng). */ hv: readonly number[]; /** Người đã có việc cùng tuyến (GVCN, BPXL). */ tru: readonly (number | null | undefined)[];
  /** Nội dung việc của những HV này: tên sau "Admin nhận thông tin", dòng mô tả (dòng đầu in đậm), lớp, tuần sớm nhất còn chờ. */
  dung: (hv: readonly number[]) => { ai: string; dong: string[]; lop: number; tuan: string | null } };
export type LuotAdmin = { chinh: number; /** Việc chính vừa sinh ở lần này: chưa có việc con, tin nào để đọc. */ moi?: boolean; loai: 'chuyen_lop' | 'doi_gv' | 'lo_trinh_moi'; /** Việc chính lúc vừa đọc: đã tự xong thì mở lại khi có thêm việc. */ kh?: DongChinh;
  phan: readonly PhanAdmin[]; /** Chi nhánh có tin, chữ của tin; Admin thuộc hai chi nhánh nhận theo dòng đầu. */ tin: readonly { cn: number | null; ten: string; than: string; hv: readonly number[] }[];
  /** Mọi HV này vừa bị huỷ quyết định: việc Admin đã xong của họ có tin "Dừng hẳn". */ daHuy?: (hv: readonly number[]) => boolean;
  /** Dòng mô tả do hệ thống viết. */ la: RegExp; /** Lý do ghi ở việc khi dừng. */ chu: string;
  /** Làm ngay: mọi Admin có tin riêng của lần làm ngay, việc và tin cũ dừng không báo. */ ngay?: boolean;
  /** Đổi GV: mã lớp, để một lần lưu nhiều lớp gộp một tin. */ ma?: string; /** Không có việc chính (`chinh` âm): tin mở đây. */ duong?: string;
  /** Quyết định vừa ra mà không ai bấm (đề xuất tự duyệt): người đứng tên quyết định là người giao, giao việc như người bấm. */ ra?: number | null };

type Viec = { id: number; title: string; progress: string; u: number | null; cn: number | null; lop: number | null; cha: number; note: string | null; han: string | null; may_dung: number; han_tay: number; giao_tay: number; doc: number; hv: string };
type Tin = { id: number; u: number; cha: number; title: string; body: string | null; doc: number; giao: number; /** Tin gộp nhiều lớp (Đổi GV): khoá có danh sách việc chính, `body` mỗi lớp một đoạn. */ gop?: boolean };
type TinMoi = { u: number; d: LuotAdmin; t: LuotAdmin['tin'][number]; duong: string };
type CachLam = { homNay: string; im: ReadonlySet<number>; coTin: ReadonlySet<number>; hoanTac: boolean; coLuot: boolean; /** Tin lần đầu, việc mới, việc dừng (theo lý do): làm một lượt khi xong mọi việc chính, số câu không theo số lớp. */ dau: TinMoi[]; tao: (LoConLe & { giao: number })[]; dung: Map<string, Viec[]>; /** Tin gộp phải sửa (`suaGop`). */ gop: Map<number, Map<number, string | null>>; /** Chi nhánh → Admin vừa nhận việc trong lần này. */ lan: Map<number, number> };
const GOP = 'nt-ad:gop:';
const DONG_HUY = '- Quyết định: Đã huỷ', CHU_HUY = 'Quyết định chuyển lớp đã huỷ';
const mo = (v: Viec) => v.progress !== 'done' && v.progress !== 'stopped';
const chuHan = (h: string) => `hạn ${ngayNgan(h)}`;
/** Mô tả, tin lưu trước N589 ghi "—" ở ô chưa có GV cũ: đổi trước khi so, không thì thành "vừa đổi". */
const doiGach = (s: string) => s.replaceAll(': — → ', `: ${O_TRONG} → `);
/** Chữ hạn của tin gửi trước N589 (không năm). */
const hanCu = (h: string) => chuHan(h).slice(0, -3);
/** Mô tả: dòng đầu và dòng của hệ thống thay tại chỗ, chữ người dùng thêm giữ nguyên. */
function thayMoTa(note: string | null, moi: readonly string[], la: RegExp): string {
  const [dau, ...ds] = (note ?? '').split('\n'), i = ds.findIndex((d) => la.test(d)), con = ds.filter((d) => !la.test(d));
  con.splice(i < 0 ? con.length : i, 0, ...moi.slice(1));
  return [/^\*\*.*\*\*$/.test(dau) || !dau ? moi[0] : dau, ...con].join('\n');
}

/** Admin đã có việc hoặc tin về các việc chính này: khi việc chính dừng, tin của họ do `dongBoAdmin` lo, không thêm "Dừng hẳn" của việc chính. */
export const adminDaBiet = (chinh: readonly number[]): number[] => (!chinh.length ? [] : (db().prepare(`SELECT n.user_id AS u FROM json_each(?1) j CROSS JOIN notifications n WHERE ${TIN_ADMIN_SQL('n', 'j.value')}
    UNION SELECT assignee_user_id FROM tasks WHERE parent_task_id IN (${DS_JSON.replace('?', '?1')}) AND title LIKE '${DAU_ADMIN}%' AND assignee_user_id IS NOT NULL`).all(J(chinh)) as { u: number }[]).map((r) => r.u));

/**
 * `boi` = người thao tác; hệ thống (0, null) chỉ sửa và dừng việc đã có, không giao mới (trừ `LuotAdmin.ra`). `im` = người đã có tin khác của chính lần này. `coTin` = người đã có tin về việc chính này theo vai khác
 * (GVCN, BPXL, TVV, GV lớp đến): không thêm tin thứ hai.
 */
export function dongBoAdmin(ds: readonly LuotAdmin[], boi: number | null, o: { hoanTac?: boolean; im?: ReadonlySet<number>; coTin?: () => { c: number; u: number }[]; coLuot?: boolean } = {}): void {
  if (!ds.length || !TUYEN_LE.bat) return;
  const conn = db(), homNay = demoToday(), im = o.im ?? new Set<number>(), ids = J(ds.map((d) => d.chinh));
  const docViec = () => conn.prepare(`SELECT t.id, t.title, t.progress, t.assignee_user_id AS u, t.branch_id AS cn, t.class_id AS lop, t.parent_task_id AS cha, t.note, t.due_date AS han,
      t.progress = 'stopped' AND (t.stop_reason = '${LY_DO_THE}' OR (SELECT h.reason FROM task_history h WHERE h.task_id = t.id AND h.field = 'progress' ORDER BY h.id DESC LIMIT 1) = 'he_thong') AS may_dung,
      EXISTS (SELECT 1 FROM task_history h WHERE h.task_id = t.id AND h.field = 'due_date' AND h.actor_user_id IS NOT NULL) AS han_tay,
      EXISTS (SELECT 1 FROM task_history h WHERE h.task_id = t.id AND h.field = 'assignee_user_id' AND h.actor_user_id IS NOT NULL) AS giao_tay,
      EXISTS (SELECT 1 FROM notifications n WHERE n.dedup_key >= 'gv:van_hanh:' || t.id || ':giao:' AND n.dedup_key < 'gv:van_hanh:' || t.id || ':giao;' AND n.user_id = t.assignee_user_id AND n.read_at IS NOT NULL) AS doc,
      (SELECT json_group_array(student_id) FROM task_students WHERE task_id = t.id) AS hv
    FROM tasks t WHERE t.parent_task_id IN (${DS_JSON}) AND t.title LIKE '${DAU_ADMIN}%' ORDER BY t.id`).all(ids) as Viec[];
  const docTin = () => conn.prepare(`SELECT n.id AS id, n.user_id AS u, j.value AS cha, n.title AS title, n.body AS body, n.read_at IS NOT NULL AS doc, 0 AS giao FROM json_each(?1) j CROSS JOIN notifications n WHERE ${TIN_ADMIN_SQL('n', 'j.value')}
    UNION ALL SELECT n.id, n.user_id, t.parent_task_id, n.title, n.body, n.read_at IS NOT NULL, 1 FROM tasks t
      JOIN notifications n ON n.dedup_key >= 'gv:van_hanh:' || t.id || ':giao:' AND n.dedup_key < 'gv:van_hanh:' || t.id || ':giao;' WHERE t.parent_task_id IN (SELECT value FROM json_each(?1)) AND t.title LIKE '${DAU_ADMIN}%' ORDER BY 1`).all(ids) as Tin[];
  const doc = ds.some((d) => !d.moi), coGop = ds.some((d) => d.loai === 'doi_gv');
  docTruocGhi([...(doc ? [docViec, docTin] : []), ...(coGop ? [() => tinGop(ds)] : []), ...(o.coTin ? [o.coTin] : []), () => adminO(-1)]);   // một lượt mạng; -1: đọc sẵn người giữ vai, không của chi nhánh nào
  const viec = doc ? docViec() : [], tins = doc ? docTin() : [], coTin = o.coTin?.() ?? [];
  if (coGop) tins.push(...tinGop(ds));
  const dau: TinMoi[] = [], tao: CachLam['tao'] = [], dung = new Map<string, Viec[]>(), gop: CachLam['gop'] = new Map(), lan = new Map<number, number>();
  for (const d of ds) motViecChinh(d, viec.filter((v) => v.cha === d.chinh), tins.filter((t) => t.cha === d.chinh), boi, { homNay, im, coTin: new Set(coTin.filter((x) => x.c === d.chinh).map((x) => x.u)), hoanTac: !!o.hoanTac, coLuot: !!o.coLuot, dau, tao, dung, gop, lan });
  suaGop(gop);
  /* Làm ngay: Admin chi nhánh đã có tin "Ngay hôm nay" hoặc tin vào lớp; người được chuyển tay (TVV…) thì chưa, có tin dừng. */
  for (const [k, v] of dung) dungConLe(v, k.slice(1), boi ?? 0, undefined, k[0] === '1' ? new Set([...im, ...v.flatMap((x) => adminO(x.cn))]) : im);
  for (const u of new Set(tao.map((x) => x.giao))) taoConLeLo({ userId: u }, tao.filter((x) => x.giao === u));
  if (dung.size) dongBoViecChinh({ task: [...dung.values()].flat().map((v) => v.id), boi, hoanTac: !!o.hoanTac, dungLai: true });
  /* Một lần lưu đổi GV nhiều lớp: mỗi Admin một tin cho cả lần. */
  notifyLo([...new Set(dau.map((x) => x.u))].flatMap((u) => {
    const cua = dau.filter((x) => x.u === u), gop = cua.length > 1 && cua.every((x) => x.d.ma);
    return gop ? [{ nhom: 'biet' as const, userId: u, kind: 'giao_viec', title: `${TEN.doi_gv} · ${cua.length} lớp`, body: cua.map((x) => `${x.d.ma}: ${x.t.than}`).join(NGAN), dedupKey: `${GOP}:,${cua.map((x) => x.d.chinh).join(',')},`, duong: duongGop(cua.map((x) => [x.d.chinh, x.d.ma!])) }]
      : cua.map(({ d, t, duong }) => ({ nhom: 'biet' as const, userId: u, kind: 'giao_viec', title: t.ten, body: t.than, dedupKey: `nt-ad:${d.chinh}:${t.cn ?? 0}`, duong, hv: t.hv }));
  }));
}
const NGAN = '; ';
/** Tin gộp mở đâu (PTA 30/12): mọi việc cùng một lớp → việc chính đầu tiên của lớp đó; khác lớp → Đang theo dõi. `chinh` âm = lần đổi không có việc chính. */
export function duongGop(ds: readonly (readonly [chinh: number, ma: string])[]): string {
  const dau = ds.find(([c]) => c > 0)?.[0];
  return !dau ? '/hoc-vien' : ds.every(([, ma]) => ma === ds[0][1]) ? duongTinViec('van_hanh', dau, false) : '/cong-viec?nhom=theo-doi';
}
/** Đoạn của từng việc chính trong các tin gộp nhiều lớp. ponytail: dò mọi tin gộp (chỉ lần lưu nhiều lớp mới có, ba dòng một lần); nhiều hàng nghìn thì tách bảng nối. */
function tinGop(ds: readonly LuotAdmin[]): Tin[] {
  return (db().prepare(`SELECT id, user_id AS u, body, dedup_key AS k, read_at IS NOT NULL AS doc FROM notifications WHERE dedup_key >= '${GOP}' AND dedup_key < 'nt-ad:gop;'`).all() as { id: number; u: number; body: string; k: string; doc: number }[]).flatMap((r) => {
    const doan = r.body.split(NGAN);
    return r.k.split(',').slice(1, -1).flatMap((c, i): Tin[] => {
      const d = ds.find((x) => x.chinh === Number(c)), [ma, than] = [doan[i].slice(0, doan[i].indexOf(': ')), doan[i].slice(doan[i].indexOf(': ') + 2)];
      return d ? [{ id: r.id, u: r.u, cha: d.chinh, title: `${TEN.doi_gv} · ${ma}`, body: than, doc: r.doc, giao: 0, gop: true }] : [];
    });
  });
}
/** Sửa đoạn của từng lớp trong các tin gộp chưa đọc, một lượt cho cả lần lưu (tin → việc chính → chữ mới; null = lớp đó thôi). Còn một lớp thì thành tin thường. */
function suaGop(sua: ReadonlyMap<number, ReadonlyMap<number, string | null>>): void {
  if (!sua.size) return;
  const conn = db(), het: number[] = [];
  for (const r of conn.prepare(`SELECT id, body, dedup_key AS k FROM notifications WHERE id IN (${DS_JSON})`).all(J([...sua.keys()])) as { id: number; body: string; k: string }[]) {
    const doi = sua.get(r.id)!, doan = r.body.split(NGAN);
    const con = r.k.split(',').slice(1, -1).flatMap((x, i): [number, string][] => {
      const c = Number(x), than = doi.get(c);
      return than === undefined ? [[c, doan[i]]] : than === null ? [] : [[c, `${doan[i].slice(0, doan[i].indexOf(': '))}: ${than}`]];
    });
    if (!con.length) { het.push(r.id); continue; }
    const [c, s] = con[0], mot = con.length === 1, i = s.indexOf(': ');
    const lop = mot && c < 0 ? (conn.prepare('SELECT class_id AS l FROM doi_phan_cong WHERE id = ?').get(-c) as { l: number } | undefined)?.l : undefined;
    const duong = !mot ? duongGop(con.map(([c, s]) => [c, s.slice(0, s.indexOf(': '))])) : c > 0 ? duongTinViec('van_hanh', c, false) : lop ? `/hoc-vien/lop/${lop}` : '/hoc-vien';
    conn.prepare('UPDATE notifications SET title = ?, body = ?, dedup_key = ?, duong = ? WHERE id = ?').run(`${TEN.doi_gv} · ${mot ? s.slice(0, i) : `${con.length} lớp`}`, mot ? s.slice(i + 2) : con.map((x) => x[1]).join(NGAN),
      mot ? `nt-ad:${c}:0` : `${GOP}:,${con.map((x) => x[0]).join(',')},`, duong, r.id);
  }
  if (het.length) conn.prepare(`DELETE FROM notifications WHERE id IN (${DS_JSON})`).run(J(het));
}

function motViecChinh(d: LuotAdmin, viec: readonly Viec[], tins: readonly Tin[], boi: number | null, o: CachLam): void {
  const conn = db(), luc = nowIso(), giu = new Set<number>(), daDung = new Set<number>(), moi: Parameters<typeof notifyLo>[0][number][] = [], xoa: Tin[] = [];
  /** Người giữ việc mà nội dung vừa đổi → việc của họ. */
  const doi = new Map<number, number>();
  /** Vừa có tin "Dừng hẳn" của việc mình giữ. */
  const daBao = new Set<number>();
  let coDoi = false;
  /** Vừa nhận việc: tin để biết còn chưa đọc của lần chuyển này thừa. */
  const nhan = new Set<number>(), giuXong = new Set(viec.filter((v) => !mo(v) && !v.may_dung).map((v) => v.u));
  const dung = (ds: readonly Viec[]) => {
    for (const v of ds) { daDung.add(v.id); if (v.u) { if (!giuXong.has(v.u)) giu.delete(v.u); if (v.doc) daBao.add(v.u); } }
    const k = `${d.ngay ? 1 : 0}${d.chu}`;
    if (ds.length) (o.dung.get(k) ?? o.dung.set(k, []).get(k)!).push(...ds);
  };
  const ghiSu = conn.prepare(`INSERT INTO task_history (task_id, field, old_value, new_value, reason, actor_user_id, created_at) VALUES (?, ?, ?, ?, ?, NULL, ?)`);
  /* Quyết định của mọi HV trong việc đã xong vừa huỷ: việc vẫn xong, mô tả ghi đã huỷ, người giữ có một tin như khi việc còn mở. Hoàn tác thì nơi gọi báo người đã đọc. */
  for (const v of viec) {
    const ds = v.note?.split('\n') ?? [];
    if (v.progress !== 'done' || ds.includes(DONG_HUY) || !d.daHuy?.(JSON.parse(v.hv))) continue;
    conn.prepare('UPDATE tasks SET note = ?, updated_at = ? WHERE id = ?').run([...ds, DONG_HUY].join('\n'), luc, v.id);
    if (!v.u || v.u === boi || o.im.has(v.u) || o.hoanTac) continue;
    daBao.add(v.u);
    if (!d.phan.length) xoa.push(...tins.filter((t) => t.u === v.u && !t.giao && !t.doc));
    moi.push({ nhom: 'biet', userId: v.u, kind: 'giao_viec', title: `Dừng hẳn · ${v.title}`, body: CHU_HUY, dedupKey: `gv:van_hanh:${v.id}:dung:${luc}`, duong: duongTinViec('van_hanh', v.id, true, v.u) });
  }
  const tenTinCua = (ai: string) => `Nhận thông tin · ${TEN[d.loai]} · ${ai}`;
  for (const p of d.phan) {
    const cua = viec.filter((v) => v.cn === p.cn), xong = cua.filter((v) => !mo(v) && !v.may_dung), daXong = new Set(xong.flatMap((v) => JSON.parse(v.hv) as number[]));
    const con = p.hv.filter((h) => !daXong.has(h)), het = xong.length > 0 && !con.length, dangMo = cua.filter(mo);
    /* Đã xong (hoặc người dùng đã dừng tay): việc giữ, mô tả theo quyết định mới. */
    for (const v of xong) {
      const cu = JSON.parse(v.hv) as number[], cuaNo = p.hv.filter((h) => cu.includes(h));
      if (v.u) giu.add(v.u);
      if (p.hv.length && !cuaNo.length) continue;
      const noteCu = v.note && doiGach(v.note), note = thayMoTa(noteCu, p.dung(cuaNo).dong, d.la);
      if (note === noteCu) continue;
      conn.prepare('UPDATE tasks SET note = ?, updated_at = ? WHERE id = ?').run(note, luc, v.id);
      /* Quyết định có lại: tin "Dừng hẳn" gỡ; Hoàn tác, hoặc người giữ chưa đọc tin đó, mà nội dung y như trước thì không báo gì. */
      if (noteCu?.split('\n').includes(DONG_HUY)) {
        const daDoc = !!conn.prepare(`SELECT 1 FROM notifications WHERE dedup_key >= ? AND dedup_key < ? AND read_at IS NOT NULL LIMIT 1`).get(`gv:van_hanh:${v.id}:dung:`, `gv:van_hanh:${v.id}:dung;`);
        goTin([v.id], 'dung', !o.hoanTac);
        if ((o.hoanTac || !daDoc) && noteCu.split('\n').filter((x) => x !== DONG_HUY).join('\n') === note) continue;
      }
      coDoi = true;
      if (v.u) doi.set(v.u, v.id);
    }
    if (het) { dung(dangMo); continue; }
    const v = dangMo.at(-1) ?? cua.filter((x) => x.may_dung).at(-1), x = p.dung(con);
    const u = v?.giao_tay && v.u ? v.u : adminNhan(p.cn, { tru: [v && v.u === boi ? null : boi, v && v.u === p.ra ? null : p.ra, ...p.tru], giu: [v ? v.u : p.giu, v ? null : o.lan.get(p.cn), !v && boi && o.coLuot ? adminCungLuot(boi, p.cn, true) : null] });
    dung(dangMo.filter((k) => k !== v || !u));
    if (!u) continue;
    const han = hanNhanTin('Admin', x.tuan, o.homNay);
    if (!v) {
      const giao = boi || d.ra;
      if (!giao) continue;
      if (d.kh) moLaiVaoThem(d.kh);
      o.tao.push({ giao, loai: d.loai, lop: { id: x.lop, branch_id: p.cn }, cha: d.chinh, con: [[DAU_ADMIN, u, han]], hv: con.map((id) => ({ id })), ai: x.ai, moTa: x.dong.join('\n'), im: (k) => o.im.has(k) || o.coTin.has(k) });
      giu.add(u); nhan.add(u); o.lan.set(p.cn, u);
      continue;
    }
    const song = !mo(v), doiNguoi = u !== v.u, noteCu = v.note && doiGach(v.note), note = thayMoTa(noteCu, x.dong, d.la), hanMoi = v.han_tay || !x.tuan ? v.han : han, title = `${DAU_ADMIN} · ${x.ai}`, hvCu = JSON.parse(v.hv) as number[];
    giu.add(u); if (doiNguoi) nhan.add(u);
    if (song && d.kh) moLaiVaoThem(d.kh);
    if (song || doiNguoi || note !== noteCu || hanMoi !== v.han || title !== v.title || x.lop !== v.lop) {
      coDoi = true;
      conn.prepare(`UPDATE tasks SET title = ?, note = ?, class_id = ?, assignee_user_id = ?, due_date = ?, updated_at = ?${song ? `, progress = 'not_started', stop_reason = NULL` : ''} WHERE id = ?`).run(title, note, x.lop, u, hanMoi, luc, v.id);
      if (song) ghiSu.run(v.id, 'progress', 'stopped', 'not_started', 'he_thong', luc);
      if (doiNguoi) ghiSu.run(v.id, 'assignee_user_id', v.u === null ? null : String(v.u), String(u), 'Theo Admin đang phụ trách', luc);
    }
    if (con.length !== hvCu.length || con.some((h) => !hvCu.includes(h))) {
      conn.prepare(`DELETE FROM task_students WHERE task_id = ? AND case_id IS NULL AND student_id NOT IN (${DS_JSON})`).run(v.id, J(con));
      chenNhieuDong('INSERT OR IGNORE INTO task_students (task_id, student_id, created_at)', con.map((h) => [v.id, h, luc]));
    }
    if (song || doiNguoi) {
      goTin([v.id], 'giao', true);
      if (song) goTin([v.id], 'dung', !o.hoanTac);
      if (u !== boi && !(song && !doiNguoi && o.hoanTac && v.doc) && !o.im.has(u) && !o.coTin.has(u))
        baoTheoDoi('van_hanh', v.id, boi || 0, { suKien: 'giao', nhan: 'Việc mới', tieuDe: tenTinCua(x.ai), chiTiet: hanMoi ? chuHan(hanMoi) : null, khoa: `ad:${luc}` });
    } else if (note !== noteCu || hanMoi !== v.han) {
      /* Tin giao việc chưa đọc: chữ theo việc, không thêm tin. */
      const cu = v.title.slice(DAU_ADMIN.length + 3);
      if (!v.doc) conn.prepare(`UPDATE notifications SET title = replace(title, ?, ?), body = CASE WHEN body IN (?, ?) THEN ? ELSE body END WHERE id IN (${DS_JSON})`)
        .run(cu, x.ai, v.han ? chuHan(v.han) : '', v.han ? hanCu(v.han) : '', hanMoi ? chuHan(hanMoi) : null, J(tins.filter((t) => t.giao && !t.doc && t.u === u).map((t) => t.id)));
      else doi.set(u, v.id);
    }
  }
  dung(viec.filter((v) => mo(v) && !daDung.has(v.id) && !d.phan.some((p) => p.cn === v.cn)));

  /* Tin: người giữ việc chỉ khi việc đổi; Admin còn lại theo chữ của chi nhánh mình. */
  const cuoi = new Map<number, Tin[]>(), dungCua = new Set(viec.filter((v) => daDung.has(v.id)).map((v) => v.u));
  for (const t of tins) if (!t.giao || !dungCua.has(t.u)) (cuoi.get(t.u) ?? cuoi.set(t.u, []).get(t.u)!).push(t);
  const gui = (u: number, t: Omit<LuotAdmin['tin'][number], 'hv'> & { hv?: readonly number[] }, duong: string, nhan: string) => {
    if (u === boi || o.im.has(u) || o.hoanTac) return;
    moi.push({ nhom: 'biet', userId: u, kind: 'giao_viec', title: `${nhan}${t.ten}`, body: t.than, dedupKey: `nt-ad:${d.chinh}:${t.cn ?? 0}:${luc}`, duong, hv: t.hv });
  };
  const gop = (c: Tin, than: string | null) => (o.gop.get(c.id) ?? o.gop.set(c.id, new Map()).get(c.id)!).set(d.chinh, than);
  const dat = (c: Tin, nhan: string, t: LuotAdmin['tin'][number]) => (c.gop ? gop(c, t.than) : conn.prepare('UPDATE notifications SET title = ?, body = ?, hv = ? WHERE id = ?').run(`${nhan}${t.ten}`, t.than, t.hv.length ? J(t.hv) : null, c.id));
  const duongChinh = d.duong ?? duongTinViec('van_hanh', d.chinh, false), dau = d.tin[0];
  /* ponytail: Hoàn tác lần sửa thứ hai thì tin "Cập nhật" chưa đọc của người giữ việc mất cả phần của lần sửa đầu; việc vẫn ghi đúng. */
  for (const [u, id] of doi) {
    const c = (cuoi.get(u) ?? []).filter((t) => !t.giao).at(-1), chu = d.tin.find((t) => adminO(t.cn).includes(u)) ?? dau;
    if (!chu) continue;
    if (c && !c.doc) { if (o.hoanTac) xoa.push(c); else dat(c, NHAN_DOI, chu); } else gui(u, chu, duongTinViec('van_hanh', id, true, u), NHAN_DOI);
  }
  const da = new Set<number>([...giu, ...doi.keys(), ...daBao]);
  for (const t of d.tin) for (const u of adminO(t.cn)) {
    if (da.has(u)) continue;
    da.add(u);
    const cua = cuoi.get(u) ?? [], c = cua.at(-1), khac = (x: Tin) => boNhan(x.title) !== t.ten || doiGach(x.body ?? '') !== t.than || x.title.startsWith(NHAN_HUY);
    if (u === boi || !c && d.phan.some((p) => p.cn === t.cn && p.ra === u)) { if (c && !c.giao && !c.doc && khac(c)) dat(c, '', t); continue; }   // việc mình làm: không thêm tin, tin cũ chưa đọc theo chữ mới
    if (!c) { if ((boi || d.ra) && !o.im.has(u) && !o.coTin.has(u)) o.dau.push({ u, d, t, duong: duongChinh }); continue; }
    if (c.giao ? !c.doc || !coDoi : !khac(c)) continue;   // từng giữ việc này: có tin khi nội dung việc đổi
    if (c.doc) { gui(u, t, duongChinh, NHAN_DOI); continue; }
    const truoc = cua.at(-2);
    if (truoc && !truoc.giao && truoc.doc && !khac(truoc)) xoa.push(c); else dat(c, truoc ? NHAN_DOI : '', t);
  }
  /* Không còn liên quan (huỷ, HV sang chi nhánh khác, làm ngay): chưa đọc thì gỡ, đã đọc thì biết là đã huỷ. */
  for (const [u, cua] of cuoi) {
    const c = cua.filter((x) => !x.giao).at(-1);
    if (da.has(u) || !c || c.title.startsWith(NHAN_HUY)) continue;
    const daDoc = cua.some((x) => x.doc);
    if (!c.doc) xoa.push(c);
    if (daDoc && !d.ngay) gui(u, { cn: null, ten: boNhan(c.title), than: c.body ?? '' }, duongChinh, NHAN_HUY);
  }
  for (const u of nhan) xoa.push(...(cuoi.get(u) ?? []).filter((c) => !c.giao && !c.doc && !xoa.includes(c)));
  for (const c of xoa) if (c.gop) gop(c, null);
  if (xoa.some((c) => !c.gop)) conn.prepare(`DELETE FROM notifications WHERE id IN (${DS_JSON})`).run(J(xoa.filter((c) => !c.gop).map((c) => c.id)));
  notifyLo(moi);
}
const NHAN_DOI = 'Cập nhật · ', NHAN_HUY = 'Đã huỷ · ';
const boNhan = (t: string) => t.replace(/^(Cập nhật|Đã huỷ) · /, '');

// ---------------------------------------------------------------- Chuyển lớp

export type LenhAdmin = { id: number; student_id: number; hv: string; lop_nguon_id: number; nguon: string; cnn: number | null; lop_dich_id: number | null; dich: string | null; cnd: number | null; tuan_bat_dau: string; trang_thai: string; ngay_ra_lenh?: string; nguoi_ra_lenh?: number | null };
/** Một lần chuyển: `ds` = quyết định của các HV còn trong đó, rỗng = lần chuyển đã dừng. */
export type LanChuyen = { chinh: number; moi?: boolean; kh?: DongChinh; loai?: 'lo_trinh_moi'; ds: readonly LenhAdmin[]; cnn: number | null; chu: string; ngay?: boolean; daHuy?: LuotAdmin['daHuy']; /** Người đang giữ việc Admin của HV ở lần hẹn trước. */ giu?: number | null };
const LA_DONG_CHUYEN = /^- (Lớp cũ|Vào lớp|GV lớp [^:]+|Quyết định): /;
/** Lớp đến của các quyết định, theo thứ tự gặp. */
const lopDen = (ds: readonly LenhAdmin[]) => [...new Map(ds.map((l) => [l.lop_dich_id!, l.dich!])).entries()];
export function noiDungChuyen(ds: readonly LenhAdmin[], homNay: string): ReturnType<PhanAdmin['dung']> {
  const dich = lopDen(ds), mot = ds.length === 1 ? ds[0] : null, cho = ds.filter((l) => l.trang_thai === 'cho').map((l) => l.tuan_bat_dau).sort();
  const nhom = new Map<string, LenhAdmin[]>();
  for (const l of ds) { const k = `${l.dich} · ${tuanLich(l.tuan_bat_dau, homNay)}`; (nhom.get(k) ?? nhom.set(k, []).get(k)!).push(l); }
  /* N249: GV lớp mới như bảng BPXL thấy. */
  const gv = gvCacLop(ds.map((l) => ({ lopMoi: { id: l.lop_dich_id!, code: l.dich! }, tuan: l.tuan_bat_dau })), homNay);
  return { ai: mot ? mot.hv : dich.length === 1 ? `${dich[0][1]} · ${ds.length} HV` : `${ds.length} HV`, lop: dich[0][0], tuan: cho[0] ?? null,
    dong: [`**${mot ? mot.hv : `${ds.length} HV`}**`, `- Lớp cũ: ${ds[0].nguon}`, ...[...nhom].map(([k, m]) => `- Vào lớp: ${k}${mot ? '' : ` · ${m.map((l) => l.hv).join(', ')}`}`),
      ...gv.filter((x) => x.gv.length).map((x) => `- GV lớp ${x.lop.code}: ${x.gv.map((g) => `${g.mon} ${g.ten}`).join(' · ')}`)] };
}
const chuTinChuyen = (ds: readonly LenhAdmin[], loai: LuotAdmin['loai'], homNay: string): { ten: string; than: string } => {
  const dich = lopDen(ds).map(([, ma]) => ma), sang = `${ds[0].nguon} → ${dich.length > 2 ? `${dich.length} lớp` : dich.join(', ')}`;
  return { ten: ds.length === 1 ? `${TEN[loai]} · ${ds[0].hv} · ${sang}` : `${TEN[loai]} · ${sang} · ${ds.length} HV`, than: [...new Set(ds.map((l) => l.tuan_bat_dau).sort().map((w) => tuanLich(w, homNay)))].join(', ') };
};
/** Người giữ việc cùng tuyến (`viec` = 1), người giữ phiếu Bàn giao của lớp cũ (`viec` = -1; null = lớp chưa có GVCN, là Head) và người đã có tin về các quyết định theo vai khác. Một câu cho cả lô. */
function docCungTuyen(cap: readonly [lenh: number, chinh: number][]): { chinh: number; u: number | null; viec: number }[] {
  return db().prepare(`WITH l AS MATERIALIZED (SELECT c.*, j.value ->> 1 AS chinh FROM json_each(?1) j JOIN lenh_chuyen_lop c ON c.id = j.value ->> 0),
      k AS MATERIALIZED (SELECT chinh AS chinh, 'cl-bg:' || lop_nguon_id || ':' || id AS k FROM l UNION ALL SELECT chinh, 'cl-khong-bg:' || id FROM l UNION ALL SELECT chinh, 'cl-ltm:' || id FROM l
        UNION ALL SELECT l.chinh, 'cl-nt:' || d.viec_id || ':' || l.id FROM l CROSS JOIN viec_nhan_tin_dong d ON d.lenh_id = l.id UNION ALL SELECT l.chinh, 'bao-ph-moi:' || b.id || ':' || b.tao_luc FROM l CROSS JOIN viec_bao_ph b ON b.lenh_chuyen_id = l.id
        UNION ALL SELECT l.chinh, 'transfer:' || e.id FROM l CROSS JOIN enrollments e ON e.student_id = l.student_id AND e.class_id = l.lop_dich_id)
    SELECT DISTINCT l.chinh AS chinh, COALESCE(v.phu_trach_id, v.nguoi_luat) AS u, 1 AS viec FROM l JOIN viec_nhan_tin_dong d ON d.lenh_id = l.id AND COALESCE(d.mau, '') NOT IN ('x', 'huy', 'ngay', 'tat') JOIN viec_nhan_tin v ON v.id = d.viec_id AND v.trang_thai != 'bo'
    UNION SELECT l.chinh, COALESCE(${GIAO_BG_SQL('l.lop_nguon_id')}, ${GV_CHINH_SQL('l.lop_nguon_id')} ->> 0), -1 FROM l
    UNION SELECT DISTINCT l.chinh, t.assignee_user_id, 1 FROM l JOIN tasks t ON t.parent_task_id = l.chinh AND t.title LIKE '${DAU_GVCN}%' AND t.progress != 'stopped'
    UNION SELECT k.chinh, n.user_id, 0 FROM k CROSS JOIN notifications n ON n.dedup_key = k.k
    UNION SELECT l.chinh, n.user_id, 0 FROM l CROSS JOIN notifications n ON n.dedup_key >= 'sap_nhan:' || l.lop_dich_id || ':' || l.lop_nguon_id || ':' AND n.dedup_key < 'sap_nhan:' || l.lop_dich_id || ':' || l.lop_nguon_id || ';' AND n.created_at >= l.tao_luc
    UNION SELECT l.chinh, n.user_id, 0 FROM notifications n JOIN l ON instr(n.body, ':' || l.id || '"') WHERE n.dedup_key >= 'cl-luot:' AND n.dedup_key < 'cl-luot;' AND n.created_at >= (SELECT MIN(tao_luc) FROM l)`)
    .all(J(cap), demoToday()) as { chinh: number; u: number | null; viec: number }[];
}
/** Việc và tin của Admin theo từng lần chuyển (`viecChinhLenh`). `banGiao` = người giữ phiếu Bàn giao của lớp cũ. */
/** Hộp báo: Admin sẽ nhận việc của lần chuyển này ở từng chi nhánh lớp đến; `co` = việc Admin đang có của lần chuyển (cùng lớp cũ, cùng ngày ra quyết định), HV sau vào chính việc đó. */
export type AdminSeGiao = { u: number | null; hv: readonly number[]; /** Hạn của việc đang mở; `tay` = người dùng đã sửa hạn. */ han: string | null; tay: boolean };
/** `gvcn` = GVCN (không có: Head) của lớp cũ, giữ phiếu Bàn giao khi phiếu chưa giao cho ai. */
export function adminSeGiaoChuyen(lopNguon: number, cns: readonly (number | null)[], tru: readonly (number | null | undefined)[], boi?: number, gvcn?: number | null): Map<number, AdminSeGiao> {
  const doc = db().prepare(`SELECT g.pt, g.cnn, x.* FROM (SELECT ${GIAO_BG_SQL('?1')} AS pt, (SELECT branch_id FROM classes WHERE id = ?1) AS cnn) g LEFT JOIN (SELECT t.id AS thu, t.branch_id AS cn, t.assignee_user_id AS u, t.due_date AS han, t.${MO_VIEC} AS mo, (SELECT json_group_array(student_id) FROM task_students WHERE task_id = t.id) AS hv,
      EXISTS (SELECT 1 FROM task_history h WHERE h.task_id = t.id AND h.field = 'due_date' AND h.actor_user_id IS NOT NULL) AS tay
    FROM lenh_chuyen_lop l JOIN tasks v ON v.tuyen_loai = 'chuyen_lop' AND v.tuyen_khoa = l.id JOIN tasks t ON t.parent_task_id = v.id WHERE l.lop_nguon_id = ?1 AND l.ngay_ra_lenh = ?2 AND t.title LIKE '${DAU_ADMIN}%' AND t.progress != 'stopped') x ON 1 ORDER BY x.thu`)
    .all(lopNguon, demoToday()) as { pt: number | null; cnn: number | null; thu: number | null; cn: number; u: number | null; han: string | null; mo: number; hv: string; tay: number }[];
  const co = doc.filter((x) => x.thu != null), bg = doc[0].pt ?? gvcn ?? headCua(doc[0].cnn);
  return new Map([...new Set(cns)].flatMap((cn): [number, AdminSeGiao][] => {
    if (cn == null) return [];
    const cua = co.filter((x) => x.cn === cn), m = cua.filter((x) => x.mo).at(-1);
    return [[cn, { u: m ? m.u : adminNhan(cn, { tru: [boi, bg, ...tru] }), hv: cua.flatMap((x) => JSON.parse(x.hv) as number[]), han: m?.han ?? null, tay: !!m?.tay }]];
  }));
}
const raBoi = (ds: readonly LenhAdmin[]): number | null => (ds.every((l) => l.nguoi_ra_lenh === ds[0].nguoi_ra_lenh) ? ds[0].nguoi_ra_lenh ?? null : null);
const MO_VIEC = `progress NOT IN ('done', 'stopped')`;
export function dongBoAdminChuyen(lan: readonly LanChuyen[], boi: number | null, o: { hoanTac?: boolean; im?: ReadonlySet<number>; coLuot?: boolean; /** Quyết định vừa được bấm làm ngay. */ vuaNgay?: readonly number[] } = {}): void {
  if (!lan.length) return;
  /* "Ngay hôm nay" không có việc Admin (N569), chỉ tin riêng, kể cả hẹn hôm trước mà nay đổi sang làm ngay; HV hẹn đã tới tuần thì vẫn trong việc đang có. */
  const sang = lan.flatMap((x) => (!x.loai && x.ds.some((l) => l.trang_thai === 'da_chuyen') ? [x.chinh] : []));
  const co = new Set(!sang.length ? [] : (db().prepare(`SELECT c.parent_task_id || ':' || s.student_id AS k FROM tasks c JOIN task_students s ON s.task_id = c.id WHERE c.parent_task_id IN (${DS_JSON}) AND c.title LIKE '${DAU_ADMIN}%' AND c.progress != 'stopped'`).all(J(sang)) as { k: string }[]).map((r) => r.k));
  lan = lan.map((x) => (x.loai ? x : { ...x, ds: x.ds.filter((l) => l.trang_thai !== 'da_chuyen' || l.tuan_bat_dau > (l.ngay_ra_lenh ?? '') && co.has(`${x.chinh}:${l.student_id}`) && !o.vuaNgay?.includes(l.id)) }));
  const homNay = demoToday(), cung = lan.some((x) => x.ds.length) ? docCungTuyen(lan.flatMap((x) => x.ds.map((l): [number, number] => [l.id, x.chinh]))) : [];
  dongBoAdmin(lan.map((x): LuotAdmin => {
    const loai = x.loai ?? 'chuyen_lop', ds = x.ds.filter((l) => l.lop_dich_id != null), cn = [...new Set(ds.map((l) => l.cnd))];
    const tin = (c: number | null, m: readonly LenhAdmin[]) => ({ cn: c, ...chuTinChuyen(m, loai, homNay), hv: m.map((l) => l.student_id) });
    const tru = ds.length ? cung.filter((c) => c.chinh === x.chinh && c.viec).map((c) => (c.viec === -1 ? c.u ?? headCua(ds[0].cnn) : c.u)) : [];
    return { chinh: x.chinh, moi: x.moi, loai, kh: x.kh, ra: boi || o.hoanTac ? null : ds.find((l) => l.ngay_ra_lenh === homNay && l.nguoi_ra_lenh)?.nguoi_ra_lenh, la: LA_DONG_CHUYEN, chu: x.chu, ngay: x.ngay, daHuy: x.daHuy,
      phan: cn.flatMap((c) => (c == null ? [] : [{ cn: c, tru, giu: x.giu, ra: raBoi(ds.filter((l) => l.cnd === c)), hv: ds.filter((l) => l.cnd === c).map((l) => l.student_id), dung: (hv) => noiDungChuyen(ds.filter((l) => hv.includes(l.student_id)), homNay) }])),
      tin: !ds.length ? [] : [tin(x.cnn, ds), ...cn.filter((c) => c !== x.cnn).map((c) => tin(c, ds.filter((l) => l.cnd === c)))] };
  }), boi, { ...o, coTin: () => cung.flatMap((c) => (c.viec >= 0 && c.u != null ? [{ c: c.chinh, u: c.u }] : [])) });
}

/**
 * TRONG tx: người giữ việc Admin của mọi tuyến thôi làm Admin chi nhánh đó (hết vai, xoá tài khoản) → Admin khác nhận, như việc của BPXL (`nhanTinHetHieuLuc`); không còn ai thì việc dừng.
 * Việc đã được người dùng chuyển tay thì theo luật việc giao tay (`vanHanhHetHieuLuc`). Việc của hẹn tuần (khoá âm): `xetLaiHen`.
 */
export function adminHetVai(userId: number, boi: number | null): void {
  const conn = db(), luc = nowIso();
  const ds = (conn.prepare(`SELECT t.id, t.title, t.progress, t.branch_id AS cn, t.due_date AS han, v.tuyen_loai AS loai, (SELECT json_group_array(x.assignee_user_id) FROM tasks x WHERE x.parent_task_id = v.id AND x.id != t.id AND x.progress != 'stopped') AS cung
    FROM tasks t JOIN tasks v ON v.id = t.parent_task_id AND v.tuyen_loai IS NOT NULL AND v.tuyen_khoa > 0 WHERE t.assignee_user_id = ? AND t.title LIKE '${DAU_ADMIN}%' AND t.${MO_VIEC}
      AND NOT EXISTS (SELECT 1 FROM task_history h WHERE h.task_id = t.id AND h.field = 'assignee_user_id' AND h.actor_user_id IS NOT NULL)`).all(userId) as { id: number; title: string; progress: string; cn: number; han: string | null; loai: keyof typeof TEN; cung: string }[])
    .filter((v) => !adminO(v.cn).includes(userId));
  for (const v of ds) {
    const u = adminNhan(v.cn, { tru: [boi, ...JSON.parse(v.cung) as (number | null)[]] });
    goTin([v.id], 'giao', true);
    if (!u) { dungConLe([v], 'Chi nhánh không còn Admin', boi ?? 0, undefined, new Set([userId])); dongBoViecChinh({ task: [v.id], boi, dungLai: true }); continue; }
    conn.prepare('UPDATE tasks SET assignee_user_id = ?, updated_at = ? WHERE id = ?').run(u, luc, v.id);
    conn.prepare(`INSERT INTO task_history (task_id, field, old_value, new_value, reason, actor_user_id, created_at) VALUES (?, 'assignee_user_id', ?, ?, 'Theo Admin đang phụ trách', NULL, ?)`).run(v.id, String(userId), String(u), luc);
    baoTheoDoi('van_hanh', v.id, boi ?? 0, { suKien: 'giao', nhan: 'Việc mới', tieuDe: `Nhận thông tin · ${TEN[v.loai]} · ${v.title.slice(DAU_ADMIN.length + 3)}`, chiTiet: v.han ? chuHan(v.han) : null, khoa: `ad:${luc}` });
  }
}

// ---------------------------------------------------------------- Đổi GV

const LA_DONG_DOI = /^- [^:]+: .+ → .+ · từ /;
type CapDoi = { /** Việc Nhận thông tin của BPXL; null = cặp không tích "Giao việc". */ v: number | null; lo: number | null; id: number; lop: number; code: string; cn: number | null; ct: string | null; khoa: string; cu: string | null; moi: string | null; tu: string; con: number; cho: number; giu: number | null; viet: number | null };
/**
 * TRONG tx, SAU mọi tin khác của lần đổi phân công: việc và tin của Admin về đúng các cặp đổi GV `doiIds` (kể cả cặp vừa Hoàn tác, không còn dòng). Cặp có giao việc → theo việc Nhận thông tin của lớp;
 * cặp không giao việc → mỗi Admin một tin, khoá theo lần lưu và lớp. Bốn câu đọc cho cả lần lưu.
 */
export function dongBoAdminDoi(doiIds: readonly number[], boi: number | null, hoanTac = false): void {
  if (!doiIds.length || !TUYEN_LE.bat) return;
  const conn = db(), homNay = demoToday(), J1 = J([...new Set(doiIds)]);
  const COT = `p.id, p.lo, p.khoa, uc.full_name AS cu, p.hieu_luc AS tu, p.trang_thai = 'cho' AS cho, c.id AS lop, c.code, c.branch_id AS cn, c.programme_code AS ct`;
  const docCo = () => conn.prepare(`SELECT v.id AS v, ${COT}, COALESCE(ug.full_name, um.full_name) AS moi, COALESCE(p.trang_thai IN ('cho', 'da_ap') AND COALESCE(d.mau, '') != 'huy' AND v.trang_thai != 'bo', 0) AS con, COALESCE(v.phu_trach_id, v.nguoi_luat) AS giu,
      (SELECT b.nguoi_lam FROM ban_giao_gv_mon m JOIN ban_giao_gv b ON b.id = m.ban_giao_id WHERE m.doi_id = p.id AND m.trang_thai = 'mo' LIMIT 1) AS viet
    FROM viec_nhan_tin v JOIN classes c ON c.id = v.class_id JOIN viec_nhan_tin_dong d ON d.viec_id = v.id LEFT JOIN doi_phan_cong p ON p.id = d.doi_id LEFT JOIN users uc ON uc.id = p.nguoi_cu LEFT JOIN users um ON um.id = p.nguoi_moi
      LEFT JOIN users ug ON d.mau LIKE 'gv:%' AND ug.id = CAST(substr(d.mau, 4) AS INTEGER)
    WHERE v.id IN (SELECT viec_id FROM viec_nhan_tin_dong WHERE doi_id IN (${DS_JSON})) ORDER BY d.id`).all(J1) as CapDoi[];
  const docRoi = () => conn.prepare(`SELECT NULL AS v, ${COT}, um.full_name AS moi, p.trang_thai IN ('cho', 'da_ap') AS con, NULL AS giu, NULL AS viet
    FROM doi_phan_cong p JOIN classes c ON c.id = p.class_id JOIN users uc ON uc.id = p.nguoi_cu JOIN users um ON um.id = p.nguoi_moi
    WHERE (p.lo, p.class_id) IN (SELECT lo, class_id FROM doi_phan_cong WHERE id IN (${DS_JSON})) AND NOT EXISTS (SELECT 1 FROM doi_phan_cong t WHERE t.lo = p.lo AND t.class_id = p.class_id AND t.tao_ban_giao = 1) ORDER BY p.id`).all(J1) as CapDoi[];
  docTruocGhi([docCo, docRoi]);
  const co = docCo(), roi = docRoi().filter((p) => !co.some((x) => x.lop === p.lop && x.khoa === p.khoa));   // ô đó đã có việc Nhận thông tin theo dõi
  const chinh = docViecChinh('doi_gv', co.map((x) => x.v!)), nhom = new Map<number, CapDoi[]>();
  for (const x of co) { const k = chinh.get(x.v!)?.id; if (k) (nhom.get(k) ?? nhom.set(k, []).get(k)!).push(x); }
  const theoLan = new Map<string, number>();
  for (const x of roi) { const l = `${x.lo}:${x.lop}`; if (!theoLan.has(l)) theoLan.set(l, -x.id); (nhom.get(theoLan.get(l)!) ?? nhom.set(theoLan.get(l)!, []).get(theoLan.get(l)!)!).push(x); }
  const conDong = new Set([...co, ...roi].map((x) => x.id)), ds: LuotAdmin[] = doiIds.filter((id) => !conDong.has(id)).map((id) => ({ chinh: -id, loai: 'doi_gv', phan: [], tin: [], la: LA_DONG_DOI, chu: '' }));
  for (const [k, cap] of nhom) {
    const { lop, code, cn, ct, v } = cap[0], con = cap.filter((x) => x.con), mon = (x: CapDoi) => (x.khoa === 'gvcn' ? 'GVCN' : tenMon(ct, x.khoa));
    const tuan = [...new Set(con.map((x) => x.tu))].sort(), cho = con.filter((x) => x.cho).map((x) => x.tu).sort()[0] ?? null;
    ds.push({ chinh: k, loai: 'doi_gv', kh: v ? chinh.get(v) : undefined, la: LA_DONG_DOI, chu: 'Lịch đổi GV đã huỷ', ma: code, duong: v ? undefined : `/hoc-vien/lop/${lop}`,
      phan: !v || !con.length || cn == null ? [] : [{ cn, hv: [], tru: con.flatMap((x) => [x.giu, x.viet]), dung: () => ({ ai: code, lop, tuan: cho, dong: [`**${code}**`, ...con.map((x) => `- ${mon(x)}: ${x.cu ?? O_TRONG} → ${x.moi ?? CHUA_GV_MOI} · từ ${tuanLich(x.tu, homNay)}`)] }) }],
      tin: !con.length ? [] : [{ cn, ten: `${TEN.doi_gv} · ${code}`, hv: [], than: tuan.map((t) => `${con.filter((x) => x.tu === t).map((x) => `${mon(x)}: ${x.cu ?? O_TRONG} → ${x.moi ?? CHUA_GV_MOI}`).join(', ')} · từ ${tuanLich(t, homNay)}`).join(' · ') }] });
  }
  /* Người đã có tin về lần đổi này theo vai GV, BPXL. */
  const khoa = [...nhom].flatMap(([k, cap]) => cap.flatMap((x) => [...[`doi-gv:${x.lo}`, `phan_cong_moi:${x.id}`].map((d) => [k, d, `${d}!`] as const), ...['sap_day', 'thoi_day'].map((d) => [k, `${d}:${x.lop}:${x.tu}:`, `${d}:${x.lop}:${x.tu};`] as const)]));
  const docCoTin = () => conn.prepare(`SELECT DISTINCT j.value ->> 0 AS c, n.user_id AS u FROM json_each(?) j JOIN notifications n ON n.dedup_key >= j.value ->> 1 AND n.dedup_key < j.value ->> 2`)
    .all(J(khoa)) as { c: number; u: number }[];
  dongBoAdmin(ds, boi, { hoanTac, coTin: boi ? docCoTin : undefined });
  tinMoViecChinh(khoa.filter(([k]) => k > 0));   // N570 ③
}
