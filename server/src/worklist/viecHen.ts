/**
 * VIỆC CỦA MỘT HẸN CHƯA TỚI TUẦN (N543, chủ SP 29/12): Lộ trình mới, Học tiếp, Quay lại học hẹn tuần sinh việc và báo người NGAY lúc lưu; tới tuần hệ thống chỉ thi hành.
 *  · Trạng thái (`ViecHen`) nằm trong chính hẹn (`learning_cycles.buoc_tiep_json`, `students.hen_quay_lai`); hẹn không có nó (đặt trước Đợt 62i) thì sinh lúc thi hành như cũ.
 *  · Sửa hẹn: việc đổi theo tại chỗ (mô tả, hạn, người nhận khi đổi lớp). Người đã xong, đã đọc và người đặt hẹn nhận MỘT tin "Cập nhật", sửa tiếp thì gộp vào tin còn chưa đọc.
 *  · Huỷ: việc còn mở Dừng hẳn, tin chưa đọc gỡ. Hoàn tác lần sửa / lần huỷ = đảo đúng bản chụp (`ghi_dao`); đã có người đổi việc sau đó thì đi như một lần sửa.
 * Hẹn đi đường quyết định chuyển lớp (`raLenh`) thì việc là của quyết định đó, ở đây chỉ gộp tin (`gopTinLenh`).
 * Mọi hàm chạy TRONG tx của nơi gọi.
 */
import { DS_JSON, db, docTruocGhi, tx } from '../db.ts';
import { HttpError, nowIso } from '../util.ts';
import { duongHoSoHocVien, hanNhanTin, tuanLich } from '../../../shared/domain/index.ts';
import { demoToday } from '../demoConfig.ts';
import { notifyLo } from '../platform/audit.ts';
import { chupKhac, daoLai, luuGhiDao, type BanGhiDao, type DongChup } from '../platform/ghiDao.ts';
import type { Principal } from '../permissions.ts';
import { cvxlCacLop } from '../classes/lienPhongBan.ts';
import { baoTheoDoi, duongTinViec } from './giaoViec.ts';
import { docViecChinh, dungViecChinh, goTin, moLaiVaoThem, type DongChinh, type LoaiTuyenLe } from './tuyenChinh.ts';
import { TEN, baoGvLop, coBaoLop, dungTuyenLe, noiChuyenLopTuyenLe, taoConLe, tuyenLe, viecConLe, type ConMoi } from './tuyenLe.ts';
import { headGdcnO, henDaBao, nguoiVaoLop, trongHenDaBao } from './nguoiNhan.ts';

type LoaiHen = Extract<LoaiTuyenLe, 'lo_trinh_moi' | 'hoc_tiep' | 'quay_lai'>;
/** Hẹn viết thành việc. `o` = các dòng mô tả [nhãn, giá trị], cũng là các ô so lúc sửa hẹn. */
export type HenVao = { loai: LoaiHen; khoa: number; lop: number; tuan: string; tao: boolean; o: [string, string][];
  /** Lớp trước (dòng "Lớp: A → B"). */ tuLop?: string | null; /** Cũng là lần quay lại học (N539 ⑳). */ quayLai?: boolean; /** HV vào thẳng lớp của quyết định chuyển lớp: người lớp cũ cũng biết (Đợt 61). */ lopCu?: number; /** Dòng mô tả thêm, đổi hẹn không báo (nhắc MT sau khi nghỉ). */ phu?: string[] };
export type ViecHen = HenVao & {
  luc: string; /** Người đặt hẹn đầu tiên. */ dat: number; /** Trạng thái HV lúc hẹn: khác đi thì việc đã đóng theo. */ tt: string;
  /** Hạn hệ thống đặt cho từng việc: người dùng sửa rồi thì giữ. */ han: Record<string, string>;
  /** Bản đảo của lần sửa / huỷ gần nhất + trạng thái trước đó. */ dao?: number; truoc?: ViecHen; huy?: true };

const J = (x: unknown) => JSON.stringify(x);
const LOP = 'Lớp';
export const tuanO = (tuan: string): string => tuanLich(tuan, demoToday()).replace(' ', '\u00a0');
const chuO = (h: HenVao, [n, v]: [string, string]) => (n === LOP && h.tuLop && h.tuLop !== v ? `${h.tuLop} → ${v}` : v);
const dongCua = (h: HenVao): string[] => [...h.o.map((x) => `- ${x[0]}: ${chuO(h, x)}`), ...(h.phu ?? [])];
const khoaTin = (h: HenVao) => `${h.loai}:${h.khoa}`;
const khoang = (dau: string): [string, string] => [`${dau}:`, `${dau};`];
const hocVien = (sid: number) => db().prepare('SELECT id, full_name AS ten, status AS tt FROM students WHERE id = ?').get(sid) as { id: number; ten: string; tt: string };
const docLop = (id: number) => db().prepare('SELECT id, code, branch_id FROM classes WHERE id = ?').get(id) as { id: number; code: string; branch_id: number | null };
type Con = { id: number; title: string; u: number | null; han: string | null; tt: string; note: string | null; doc: number };
/** Việc con giao tay của việc chính; `doc` = người giữ đã đọc tin "Việc mới" của nó. */
const docCon = (cha: number) => db().prepare(`SELECT t.id, t.title, t.assignee_user_id AS u, t.due_date AS han, t.progress AS tt, t.note, EXISTS (SELECT 1 FROM notifications n
      WHERE n.dedup_key >= 'gv:van_hanh:' || t.id || ':giao:' AND n.dedup_key < 'gv:van_hanh:' || t.id || ':giao;' AND n.user_id = t.assignee_user_id AND n.read_at IS NOT NULL) AS doc
    FROM tasks t WHERE t.parent_task_id = ? ORDER BY t.id`).all(cha) as Con[];
const dong = (tt: string) => tt === 'done' || tt === 'stopped';
/** Tin không kèm việc của hẹn (GV lớp, Head, TVV; Học tiếp: tin N257). */
const docTin = (h: ViecHen) => db().prepare(`SELECT id, user_id AS u, read_at IS NOT NULL AS doc FROM notifications WHERE created_at >= ?1 AND ((dedup_key >= ?2 AND dedup_key < ?3) OR (dedup_key >= ?4 AND dedup_key < ?5))`)
  .all(h.luc, ...khoang(`tuyen-le:${khoaTin(h)}`), ...(h.loai === 'hoc_tiep' ? khoang(khoaTin(h)) : ['', ''])) as { id: number; u: number; doc: number }[];

/** Người của lớp cũ chưa có tin nào về hẹn này → một tin, ghi lớp HV sẽ vào. */
function baoLopCu(p: Principal, sid: number, h: HenVao, luc: string, tru: readonly number[]): void {
  if (!h.lopCu) return;
  const da = docTin({ ...h, luc } as ViecHen).map((x) => x.u);
  baoGvLop(p, h.loai, docLop(h.lopCu), { khoa: h.khoa, lop: h.lopCu, hv: [hocVien(sid)], dong: [], tao: false, tuan: h.tuan, hen: true, quayLai: h.quayLai, vaoLop: docLop(h.lop).code }, [...da, ...tru]);
}
function sinh(p: Principal, sid: number, h: HenVao, tru: readonly number[], dat = p.userId): ViecHen {
  const luc = nowIso(), hv = hocVien(sid);
  const giao = tuyenLe(p, h.loai, { khoa: h.khoa, lop: h.lop, hv: [hv], dong: dongCua(h), tao: h.tao, tuan: h.tuan, hen: true, quayLai: h.quayLai, tru });
  baoLopCu(p, sid, h, luc, [...tru, ...giao]);
  return { ...h, luc, dat, tt: hv.tt, han: h.tao ? hanCua(h) : {} };
}
const hanCua = (h: HenVao): Record<string, string> => {
  const c = docViecChinh(h.loai, [h.khoa]).get(h.khoa);
  return c ? Object.fromEntries((db().prepare('SELECT id, due_date AS han FROM tasks WHERE id = ?1 OR parent_task_id = ?1').all(c.id) as { id: number; han: string }[]).map((r) => [r.id, r.han])) : {};
};

/** Huỷ hẹn: việc còn mở Dừng hẳn, tin chưa đọc gỡ; ai đã đọc / đã xong và người đặt hẹn biết hẹn đã huỷ (người giữ việc còn mở nhận tin "Dừng hẳn" của chính việc đó). */
function thoi(p: Principal, sid: number, h: ViecHen, chu: string, im = false): void {
  const c = docViecChinh(h.loai, [h.khoa]).get(h.khoa), con = c ? docCon(c.id) : [];
  const giu = new Set(con.filter((x) => !dong(x.tt)).map((x) => x.u));
  const bao = new Set([h.dat, ...docTin(h).filter((x) => x.doc).map((x) => x.u), ...con.filter((x) => x.tt === 'done').map((x) => x.u!)]);
  dungTuyenLe(h.loai, h.khoa, chu, h.luc, p.userId);
  db().prepare('DELETE FROM notifications WHERE read_at IS NULL AND dedup_key >= ? AND dedup_key < ?').run(...khoang(`hen-cap-nhat:${khoaTin(h)}`));
  if (im) return;
  const luc = nowIso(), hv = hocVien(sid);
  notifyLo([...bao].filter((u) => u && u !== p.userId && !giu.has(u)).map((userId) => ({ nhom: 'biet', userId, kind: 'giao_viec', title: `Đã huỷ hẹn · ${TEN[h.loai]} · ${hv.ten}`, body: chuHen(h),
    entityType: 'student', entityId: sid, dedupKey: `hen-huy:${khoaTin(h)}:${luc}`, duong: duongHoSoHocVien(sid) })));
}
const chuHen = (h: HenVao) => h.o.filter(([n]) => n === LOP || n === 'Bắt đầu').map((x) => chuO(h, x)).join(' · ');

type Doi = [nhan: string, cu: string, moi: string];
const TRONG = '—';
/** Các ô khác nhau giữa hai bản của hẹn. */
export function doiCua(cu: Pick<HenVao, 'o'>, moi: Pick<HenVao, 'o'>): Doi[] {
  const a = new Map(cu.o), b = new Map(moi.o);
  return [...new Set([...b.keys(), ...a.keys()])].filter((k) => a.get(k) !== b.get(k)).map((k) => [k, a.get(k) ?? TRONG, b.get(k) ?? TRONG]);
}
const sach = (s: string) => s.replace(/;/g, ',').replace(/→/g, '-');
/** MỘT tin "Cập nhật" mỗi người mỗi hẹn: tin trước còn chưa đọc thì gộp vào (giữ giá trị đầu, lấy giá trị cuối); đổi về như cũ thì gỡ. */
export function baoCapNhatHen(p: Principal, khoa: string, us: Iterable<number | null>, sid: number, tieuDe: string, doi: readonly Doi[], duong: ReadonlyMap<number, string> = new Map()): void {
  const ds = [...new Set(us)].filter((u): u is number => !!u && u !== p.userId);
  if (!ds.length || !doi.length) return;
  const cu = new Map((db().prepare(`DELETE FROM notifications WHERE read_at IS NULL AND dedup_key >= ? AND dedup_key < ? AND user_id IN (${DS_JSON}) RETURNING user_id AS u, body`)
    .all(...khoang(`hen-cap-nhat:${khoa}`), J(ds)) as { u: number; body: string | null }[]).map((r) => [r.u, r.body ?? '']));
  const luc = nowIso();
  notifyLo(ds.flatMap((userId) => {
    const gop = new Map((cu.get(userId) ?? '').split('; ').map((x) => /^(.+?): (.*) → (.*)$/.exec(x)).filter((x) => !!x).map((x) => [x![1], [x![2], x![3]]]));
    for (const [n, a, b] of doi) gop.set(n, [gop.get(n)?.[0] ?? sach(a), sach(b)]);
    const con = [...gop].filter(([, [a, b]]) => a !== b);
    return con.length ? [{ nhom: 'biet' as const, userId, kind: 'giao_viec', title: `Cập nhật · ${tieuDe}`, body: con.map(([n, [a, b]]) => `${n}: ${a} → ${b}`).join('; '),
      entityType: 'student', entityId: sid, dedupKey: `hen-cap-nhat:${khoa}:${luc}`, duong: duong.get(userId) ?? duongHoSoHocVien(sid) }] : [];
  }));
}

/** Mô tả: các dòng của bản cũ → dòng bản mới, đứng đúng chỗ; chữ người dùng thêm giữ nguyên. */
function thayDong(note: string | null, cu: HenVao, moi: HenVao): string {
  const bo = new Set(dongCua(cu)), ds = (note ?? '').split('\n'), i = ds.findIndex((d) => bo.has(d)), con = ds.filter((d) => !bo.has(d));
  con.splice(i < 0 ? con.length : ds.slice(0, i).filter((d) => !bo.has(d)).length, 0, ...dongCua(moi));
  return con.join('\n');
}

/** Sửa hẹn mà việc giữ nguyên tuyến: mô tả, lớp, hạn đổi tại chỗ; đổi lớp thì người nhận của lớp cũ thôi, người của lớp mới nhận. */
function capNhat(p: Principal, sid: number, cu: ViecHen, moi: HenVao, vc: DongChinh | undefined): ViecHen {
  const doi = doiCua(cu, moi), doiLop = cu.lop !== moi.lop, doiTuan = cu.tuan !== moi.tuan, homNay = demoToday(), conn = db();
  if (!doi.length && !doiLop && !doiTuan) return { ...cu, ...moi };
  const hv = hocVien(sid), lop = docLop(moi.lop), tieuDe = `${TEN[moi.loai]} · ${hv.ten}`;
  const bao = new Set<number | null>([cu.dat]), giuViec = new Set<number>(), duong = new Map<number, string>(), them: ConMoi[] = [];
  const han = { ...cu.han };
  if (vc) {
    const con = docCon(vc.id), tenVai = (t: string) => t.slice(0, t.indexOf(' · '));
    const can = doiLop ? viecConLe(cu.dat, moi.loai, [lop]).get(lop.id)!.filter((c) => c.u !== p.userId || con.some((x) => x.u === c.u)) : [];
    /* Hai lớp cùng chi nhánh, lớp mới chưa ai nhận xếp lịch: BPXL đang giữ việc giữ tiếp, không chọn lại người. */
    const giuBpxl = doiLop && !cvxlCacLop([moi.lop]).has(moi.lop) && docLop(cu.lop).branch_id === lop.branch_id;
    const ghi = conn.prepare('UPDATE tasks SET note = ?, class_id = ?, branch_id = ?, assignee_user_id = ?, due_date = ?, updated_at = ? WHERE id = ?');
    const luc = nowIso();
    const hanMoi = (x: Con, ten: string) => {
      if (!doiTuan || !x.han || cu.han[x.id] !== x.han) return x.han;
      const cn = hanNhanTin('GVCN', moi.tuan, homNay);   // BPXL: dời tuần giữ hạn ngày giao (N430), không sau Chủ nhật trước tuần đó
      return ten.startsWith('BPXL') && x.han < cn ? x.han : cn;
    };
    for (const x of con) {
      const ten = tenVai(x.title), c = can.find((k) => k.ten === ten);
      const u = !doiLop || dong(x.tt) || (ten.startsWith('BPXL') && giuBpxl) ? x.u : c?.u ?? null;
      if (u !== x.u) {
        goTin([x.id], 'giao', true);
        if (x.doc) bao.add(x.u);
        if (u == null) { dungViecChinh([{ id: x.id, title: x.title, progress: x.tt } as DongChinh], `HV chuyển sang ${lop.code}`, null); continue; }
        ghi.run(thayDong(x.note, cu, moi), lop.id, lop.branch_id, u, (han[x.id] = hanNhanTin(c!.vai, moi.tuan, homNay)), luc, x.id);
        baoTheoDoi('van_hanh', x.id, p.userId, { suKien: 'giao', nhan: 'Việc mới', tieuDe: x.title.replace(' · ', ` · ${TEN[moi.loai]} · `), chiTiet: `hạn ${han[x.id].slice(8, 10)}/${han[x.id].slice(5, 7)}`, khoa: `hen:${luc}` });
        giuViec.add(u);
        continue;
      }
      const h = dong(x.tt) ? x.han : hanMoi(x, ten);
      ghi.run(thayDong(x.note, cu, moi), lop.id, lop.branch_id, x.u, h, luc, x.id);
      if (h && h !== x.han) han[x.id] = h;
      if (x.u && x.tt !== 'stopped') { if (x.doc || x.tt === 'done') { bao.add(x.u); duong.set(x.u, duongTinViec('van_hanh', x.id, true, x.u)); } else giuViec.add(x.u); }
    }
    /* Vai của lớp mới chưa có việc mở: chưa từng có, hoặc người của lớp cũ đã xong. */
    if (doiLop) for (const c of can) {
      const x = con.find((k) => tenVai(k.title) === c.ten && k.tt !== 'stopped');
      if (!x || (x.tt === 'done' && x.u !== c.u && !(c.ten.startsWith('BPXL') && giuBpxl))) { them.push([c.ten, c.u, hanNhanTin(c.vai, moi.tuan, homNay)]); giuViec.add(c.u); }
    }
    if (them.length) { taoConLe(p, moi.loai, lop, vc.id, them, [hv], hv.ten, `**${hv.ten}**\n${dongCua(moi).join('\n')}`); moLaiVaoThem(vc); }
    const cha = conn.prepare('SELECT note, due_date AS han FROM tasks WHERE id = ?').get(vc.id) as { note: string | null; han: string | null };
    conn.prepare(`UPDATE tasks SET note = ?1, class_id = ?2, branch_id = ?3, updated_at = ?4,
        due_date = CASE WHEN ?5 THEN COALESCE((SELECT MAX(c.due_date) FROM tasks c WHERE c.parent_task_id = ?6 AND c.progress != 'stopped'), due_date) ELSE due_date END WHERE id = ?6`)
      .run(thayDong(cha.note, cu, moi), lop.id, lop.branch_id, luc, cu.han[vc.id] === cha.han ? 1 : 0, vc.id);
    for (const [id, h] of Object.entries(hanCua(moi))) if (!(id in cu.han) || Number(id) === vc.id) han[id] = h;
  }
  /* Tin không kèm việc: ai đã đọc nhận tin Cập nhật; chưa đọc thì viết lại theo lớp, tuần mới. */
  const tin = docTin(cu);
  for (const x of tin) if (x.doc) bao.add(x.u);
  for (const u of giuViec) bao.delete(u);
  if (doiLop || doiTuan) {
    conn.prepare(`DELETE FROM notifications WHERE id IN (${DS_JSON})`).run(J(tin.filter((x) => !x.doc).map((x) => x.id)));
    const tru = [...bao, ...giuViec, ...duong.keys()].filter((u): u is number => !!u);
    const e = { khoa: moi.khoa, lop: moi.lop, hv: [hv], dong: dongCua(moi), tao: false, tuan: moi.tuan, hen: true, quayLai: moi.quayLai, tru };
    if (!vc) tuyenLe(p, moi.loai, e); else if (coBaoLop(moi.loai, moi.quayLai)) baoGvLop(p, moi.loai, lop, e, tru);
    baoLopCu(p, sid, moi, cu.luc, tru);
  }
  baoCapNhatHen(p, khoaTin(moi), bao, sid, tieuDe, doi, duong);
  return { ...cu, ...moi, han };
}

const LOAI_DAO = 'hen.viec';
/** Dòng của việc, tin một hẹn (mọi khoá trong `hs`): chụp trước / sau để Hoàn tác. */
function dongChup(hs: readonly HenVao[]): DongChup[] {
  const cap = J([...new Map(hs.map((h) => [khoaTin(h), [h.loai, h.khoa, khoaTin(h)]])).values()]);
  const CHA = `SELECT v_.id FROM json_each(?) k_ JOIN tasks v_ ON v_.tuyen_loai = json_extract(k_.value, '$[0]') AND v_.tuyen_khoa = json_extract(k_.value, '$[1]')`;
  const VIEC = `SELECT id AS id FROM tasks WHERE id IN (${CHA}) UNION SELECT id FROM tasks WHERE parent_task_id IN (${CHA})`;
  const TIN = `SELECT n_.id AS id FROM json_each(?) k_ JOIN json_each('["tuyen-le:","hen-cap-nhat:","hen-huy:",""]') d_ JOIN notifications n_ ON n_.dedup_key >= d_.value || json_extract(k_.value, '$[2]') || ':' AND n_.dedup_key < d_.value || json_extract(k_.value, '$[2]') || ';'
    UNION SELECT n_.id FROM (${VIEC}) t_ JOIN notifications n_ ON n_.dedup_key >= 'gv:van_hanh:' || t_.id || ':' AND n_.dedup_key < 'gv:van_hanh:' || t_.id || ';'`;
  return [
    { bang: 'tasks', dk: `id IN (${VIEC})`, args: [cap, cap], k: 'ca' }, { bang: 'task_students', dk: `task_id IN (${VIEC})`, args: [cap, cap], k: 'ca' },
    { bang: 'task_history', dk: `task_id IN (${VIEC})`, args: [cap, cap], k: 'ca' }, { bang: 'viec_theo_doi', dk: `loai = 'van_hanh' AND ref_id IN (${VIEC})`, args: [cap, cap], k: 'ca' },
    { bang: 'notifications', dk: `id IN (${TIN})`, args: [cap, cap, cap], k: 'ca' }];
}
function coChup(p: Principal, sid: number, cu: ViecHen, hs: readonly HenVao[], fn: () => ViecHen): ViecHen {
  const { kq, g } = chupKhac(db(), dongChup(hs), fn), { truoc: _, ...truoc } = cu;
  return { ...kq, truoc, dao: g.rong ? undefined : luuGhiDao(db(), { loai: LOAI_DAO, bang: 'students', id: sid, nguoi: p.userId, ghi: g }) };
}
/** Đảo lần sửa / huỷ `h.dao`. Người đã đọc tin của lần đó nhận một tin Cập nhật (tin đó đã gỡ theo). false = đã có người đổi việc sau đó. */
function lui(p: Principal, sid: number, h: ViecHen): boolean {
  const g = h.dao ? db().prepare('SELECT * FROM ghi_dao WHERE id = ? AND loai = ? AND dao_luc IS NULL').get(h.dao, LOAI_DAO) as BanGhiDao | undefined : undefined;
  if (!g || !h.truoc) return false;
  const id = (JSON.parse(g.du_lieu) as { k: string; bang: string; truoc: { __r: number }[] }[]).filter((m) => m.bang === 'notifications' && m.k !== 'xoa').flatMap((m) => m.truoc.map((d) => d.__r));
  const daDoc = (db().prepare(`SELECT DISTINCT user_id AS u FROM notifications WHERE id IN (${DS_JSON}) AND read_at >= ?`).all(J(id), g.luc) as { u: number }[]).map((r) => r.u);
  try { tx(() => daoLai(db(), g, p.userId)); } catch (e) { if (e instanceof HttpError && e.status === 409) return false; throw e; }
  baoCapNhatHen(p, khoaTin(h.truoc), daDoc, sid, `${TEN[h.truoc.loai]} · ${hocVien(sid).ten}`, h.huy ? [['Hẹn', 'đã huỷ', chuHen(h.truoc)]] : doiCua(h, h.truoc));
  return true;
}
const nhuNhau = (a: HenVao, b: HenVao) => a.loai === b.loai && a.khoa === b.khoa && a.lop === b.lop && a.tuan === b.tuan && a.tao === b.tao && J(a.o) === J(b.o);

/**
 * Việc của hẹn theo lần lưu này. `cu` = trạng thái đang giữ (`huy` = hẹn vừa huỷ, có thể khôi phục), `moi` = hẹn sau khi lưu (null = không còn hẹn).
 * `tru` = người đã có tin riêng của chính thao tác. Trả trạng thái mới để nơi gọi cất cùng hẹn.
 */
export function dongBoViecHen(p: Principal, sid: number, cu: ViecHen | null | undefined, moi: HenVao | null, o: { chu: string; tru?: readonly number[] }): ViecHen | null {
  if (!cu && !moi) return null;
  /* Gửi trước các câu đọc chắc chắn cần, một hai lượt mạng thay vì từng câu. */
  const lop = [moi?.lop, moi?.lopCu].filter((x) => !!x) as number[];
  docTruocGhi([() => hocVien(sid), ...(cu ? [() => docTin(cu), () => { const c = docViecChinh(cu.loai, [cu.khoa]).get(cu.khoa); if (c) docCon(c.id); }] : []),
    ...lop.flatMap((id) => [() => { const l = docLop(id); nguoiVaoLop(l.id, l.branch_id); headGdcnO(l.branch_id); }, ...(moi!.tao || !cu ? [() => viecConLe(p.userId, moi!.loai, [docLop(id)])] : [])])]);
  if (moi && cu?.truoc && nhuNhau(cu.truoc, moi) && lui(p, sid, cu)) return cu.truoc;
  if (!cu || cu.huy) return moi ? sinh(p, sid, moi, o.tru ?? []) : cu ?? null;
  if (!moi) return coChup(p, sid, cu, [cu], () => { thoi(p, sid, cu, o.chu); return { ...cu, huy: true as const }; });
  const vc = cu.tao ? docViecChinh(cu.loai, [cu.khoa]).get(cu.khoa) : undefined;
  if (cu.loai === moi.loai && cu.khoa === moi.khoa && cu.tao === moi.tao && cu.tt === hocVien(sid).tt && (!cu.tao || (vc && vc.progress !== 'stopped'))) {
    return coChup(p, sid, cu, [cu], () => capNhat(p, sid, cu, moi, vc));
  }
  /* Đổi cách (Học tiếp ↔ Lộ trình mới), bật / tắt Tạo việc, hoặc việc đã đóng theo HV: thôi việc cũ, sinh lại. */
  return coChup(p, sid, cu, [cu, moi], () => {
    thoi(p, sid, cu, o.chu, true);
    const m = sinh(p, sid, moi, [cu.dat], cu.dat);
    baoCapNhatHen(p, khoaTin(moi), [cu.dat], sid, `${TEN[moi.loai]} · ${hocVien(sid).ten}`, doiCua(cu, moi));
    return m;
  });
}

/** Hẹn đã sinh việc và HV vẫn như lúc hẹn → lượt thi hành không sinh, không báo lại. */
export const daBaoLucHen = (h: ViecHen | null | undefined, tt: string): h is ViecHen => !!h && !h.huy && h.tt === tt;
/** Thi hành hẹn (`fn`) rồi nối việc sang khoá thật (`khoaMoi`: lộ trình vừa mở) để Hoàn tác, chuyển lớp sau này tìm đúng việc. */
export function thiHanhHen<T>(h: ViecHen, sid: number, boi: number, fn: () => T, khoaMoi?: () => number | null): T {
  const kq = trongHenDaBao(h.lop, fn), k = khoaMoi?.();
  if (k) {
    db().prepare('UPDATE tasks SET tuyen_khoa = ? WHERE tuyen_loai = ? AND tuyen_khoa = ? AND created_at >= ?').run(k, h.loai, h.khoa, h.luc);
    const cu = `tuyen-le:${khoaTin(h)}`;
    db().prepare('UPDATE notifications SET dedup_key = ? || substr(dedup_key, ?) WHERE dedup_key >= ? AND dedup_key < ?').run(`tuyen-le:${h.loai}:${k}`, cu.length + 1, ...khoang(cu));
  }
  noiChuyenLopTuyenLe([sid], boi);
  return kq;
}
/** HV học lại bằng đường khác trong lúc chờ hẹn Quay lại học (trigger bỏ hẹn): việc của hẹn thôi. Gọi TRƯỚC khi đổi trạng thái HV. */
export function thoiHenQuayLai(p: Principal, sid: number, /** `students.hen_quay_lai` */ h: string | null): void {
  if (!henDaBao() && h && (JSON.parse(h) as { viecHen?: ViecHen }).viecHen) dungTuyenLe('quay_lai', sid, 'HV đã học lại', nowIso(), p.userId);
}
/** Tới tuần mà không thi hành được: việc đã sinh Dừng hẳn, mô tả ghi rõ lý do. */
export function henKhongThanh(h: ViecHen | null | undefined, loi: string): void {
  if (!h || h.huy) return;
  const c = docViecChinh(h.loai, [h.khoa]).get(h.khoa), chu = `Chưa bắt đầu được: ${loi}`;
  if (c) db().prepare(`UPDATE tasks SET note = COALESCE(note, '') || ?1 WHERE (id = ?2 OR parent_task_id = ?2) AND progress NOT IN ('done', 'stopped')`).run(`\n- ${chu}`, c.id);
  dungTuyenLe(h.loai, h.khoa, chu, h.luc);
}

/**
 * Hẹn đi đường quyết định chuyển lớp, vừa lưu đè quyết định đang chờ: tin "đổi quyết định" (người ra) và "Cập nhật" (BPXL đã xong) của lần này gộp vào MỘT tin Cập nhật của hẹn,
 * thêm người đặt hẹn, và GVCN lớp đến, BPXL, TVV đã đọc / đã xong. Lớp mới đã có tin "Sắp nhận", việc mới của chính quyết định.
 */
export function gopTinLenh(p: Principal, sid: number, lenhId: number, luc: string, dat: number, doi: readonly Doi[]): void {
  const conn = db();
  const viec = (conn.prepare(`SELECT DISTINCT v.id, COALESCE(v.phu_trach_id, v.nguoi_luat) AS u, v.trang_thai = 'xong' OR EXISTS (SELECT 1 FROM notifications n WHERE n.user_id = COALESCE(v.phu_trach_id, v.nguoi_luat) AND n.dedup_key = 'cl-nt:' || v.id || ':' || d.lenh_id AND n.read_at IS NOT NULL) AS biet
      FROM viec_nhan_tin_dong d JOIN viec_nhan_tin v ON v.id = d.viec_id WHERE d.lenh_id = ? AND v.trang_thai != 'bo'`).all(lenhId) as { id: number; u: number; biet: number }[]);
  const ds: [string, string][] = [khoang(`lenh_doi:${lenhId}`), ...viec.map((v) => khoang(`nt:${v.id}`))];
  const thay = ds.flatMap(([a, b]) => (conn.prepare('DELETE FROM notifications WHERE dedup_key >= ? AND dedup_key < ? AND created_at >= ? RETURNING user_id AS u').all(a, b, luc) as { u: number }[]).map((r) => r.u));
  const khac = conn.prepare(`SELECT n.user_id AS u FROM lenh_chuyen_lop l JOIN notifications n ON n.dedup_key >= 'sap_nhan:' || l.lop_dich_id || ':' || l.lop_nguon_id || ':' AND n.dedup_key < 'sap_nhan:' || l.lop_dich_id || ':' || l.lop_nguon_id || ';'
        AND n.read_at IS NOT NULL AND n.created_at >= l.tao_luc WHERE l.id = ?1
      UNION SELECT COALESCE(b.phu_trach_id, b.nguoi_luat, s.consultant_user_id) FROM viec_bao_ph b JOIN students s ON s.id = b.student_id WHERE b.lenh_chuyen_id = ?1 AND (b.trang_thai = 'xong'
        OR EXISTS (SELECT 1 FROM notifications n WHERE n.dedup_key >= 'bao-ph-moi:' || b.id || ':' AND n.dedup_key < 'bao-ph-moi:' || b.id || ';' AND n.read_at IS NOT NULL))`).all(lenhId) as { u: number }[];
  baoCapNhatHen(p, `lenh:${lenhId}`, [dat, ...thay, ...viec.filter((v) => v.biet).map((v) => v.u), ...khac.map((r) => r.u)], sid, `Chuyển lớp · ${hocVien(sid).ten}`, doi);
}
