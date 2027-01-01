/**
 * VIỆC CỦA MỘT HẸN CHƯA TỚI TUẦN (N543, chủ SP 29/12): Lộ trình mới, Học tiếp, Quay lại học hẹn tuần sinh việc và báo người NGAY lúc lưu; tới tuần hệ thống chỉ thi hành.
 *  · Trạng thái (`ViecHen`) nằm trong chính hẹn (`learning_cycles.buoc_tiep_json`, `students.hen_quay_lai`); hẹn không có nó (đặt trước Đợt 62i) thì sinh lúc thi hành như cũ.
 *  · Sửa hẹn: việc đổi theo tại chỗ (mô tả, hạn, người nhận khi đổi lớp). Người đã xong, đã đọc và người đặt hẹn nhận MỘT tin "Cập nhật", sửa tiếp thì gộp vào tin còn chưa đọc.
 *  · HV Tạm dừng rồi học lại, vai đổi người trong lúc chờ (`xetLaiHen`): việc sống lại, việc chưa xong và tin theo người đang phụ trách ngay lúc đó; tới tuần xét lại lần cuối.
 *  · Huỷ: việc còn mở Dừng hẳn, tin chưa đọc gỡ. Hoàn tác lần sửa / lần huỷ = đảo đúng bản chụp (`ghi_dao`); đã có người đổi việc sau đó thì đi như một lần sửa.
 * Hẹn đi đường quyết định chuyển lớp (`raLenh`) thì việc là của quyết định đó, ở đây chỉ gộp tin (`gopTinLenh`).
 * Mọi hàm chạy TRONG tx của nơi gọi.
 */
import { DS_JSON, chenNhieuDong, db, docTruocGhi, henTruocCommit, tx } from '../db.ts';
import { HttpError, nowIso } from '../util.ts';
import { ngayNgan, O_TRONG, duongHoSoHocVien, hanNhanTin, tuanLich } from '../../../shared/domain/index.ts';
import { demoToday } from '../demoConfig.ts';
import { notifyLo } from '../platform/audit.ts';
import { chupKhac, daoLai, luuGhiDao, type BanGhiDao, type DongChup } from '../platform/ghiDao.ts';
import type { Principal } from '../permissions.ts';
import { LY_DO_THE } from '../students/dongLuuTru.ts';
import { baoTheoDoi, duongTinViec } from './giaoViec.ts';
import { CO_VIEC_GVCN_SQL, docGvcnMoi, dongBoGvcnMoi } from '../classes/viecGvcnMoi.ts';
import { docViecChinh, dungViecChinh, goTin, moLaiVaoThem, tinLenhMoViecChinh, tinMoViecChinh, type DongChinh, type LoaiTuyenLe } from './tuyenChinh.ts';
import { DAU_ADMIN, TEN, baoGvLop, dungTuyenLe, nguoiBaoLop, noiChuyenLopTuyenLe, taoConLe, tuyenLe, tvvCua, viecConLe, type ConLe, type ConMoi } from './tuyenLe.ts';
import { LO_LENH_SQL } from './hieuLuc.ts';
import { adminO, headGdcnO, henDaBao, nguoiVaoLop, trongHenDaBao } from './nguoiNhan.ts';

type Boi = Pick<Principal, 'userId'>;
type LoaiHen = Extract<LoaiTuyenLe, 'lo_trinh_moi' | 'hoc_tiep' | 'quay_lai'>;
/** Hẹn viết thành việc. `o` = các dòng mô tả [nhãn, giá trị], cũng là các ô so lúc sửa hẹn. */
/** [nhãn, chữ, giá trị gốc]: tuần, ngày thi so theo giá trị gốc, chữ của chúng đổi theo năm đang đứng ("W2 JAN 2027" sang năm là "W2 JAN"). */
export type OHen = [nhan: string, chu: string, goc?: string];
export type HenVao = { loai: LoaiHen; khoa: number; lop: number; tuan: string; tao: boolean; o: OHen[];
  /** Lớp trước (dòng "Lớp: A → B"). */ tuLop?: string | null; /** Cũng là lần quay lại học (N539 ⑳). */ quayLai?: boolean; /** HV vào thẳng lớp của quyết định chuyển lớp: người lớp cũ cũng biết (Đợt 61). */ lopCu?: number; /** Dòng mô tả thêm, đổi hẹn không báo (nhắc MT sau khi nghỉ, kết quả thi). */ phu?: string[];
  /** N559: Lộ trình mới nói gọn cho tin của GV: "LT2 (trước: LT1), Target 7, KQ 6.0". */ gon?: string };
export type ViecHen = HenVao & {
  luc: string; /** Người đặt hẹn đầu tiên. */ dat: number; /** Trạng thái HV lúc hẹn: khác đi thì việc đã đóng theo. */ tt: string;
  /** Hạn hệ thống đặt cho từng việc: người dùng sửa rồi thì giữ. */ han: Record<string, string>;
  /** Người phụ trách từng vai lần xét gần nhất (N569: Admin luôn có ô, 0 = chi nhánh không có ai; thiếu ô = hẹn đặt trước Đợt 70): vai đổi người thì việc theo, giao tay cho người khác thì giữ. */ vai: Record<string, number>;
  /** Mọi người đã được báo hẹn này. */ nhan: number[];
  /** Bản đảo của lần sửa / huỷ gần nhất (ngày làm) + trạng thái trước đó. */ dao?: number; ngay?: string; truoc?: ViecHen; huy?: true;
  /** Đã bắt đầu sớm: khoá lộ trình việc đang mang. */ khoaThat?: number };

const J = (x: unknown) => JSON.stringify(x);
const LOP = 'Lớp';
export const tuanO = (tuan: string): string => tuanLich(tuan, demoToday()).replace(' ', '\u00a0');
const chuO = (h: HenVao, [n, v]: OHen) => (n === LOP && h.tuLop && h.tuLop !== v ? `${h.tuLop} → ${v}` : v);
const dongCua = (h: HenVao): string[] => [...h.o.map((x) => `- ${x[0]}: ${chuO(h, x)}`), ...(h.phu ?? [])];
const khoaTin = (h: HenVao) => `${h.loai}:${h.khoa}`;
const khoang = (dau: string): [string, string] => [`${dau}:`, `${dau};`];
/** N570 ③: mọi tin chưa đọc của hẹn mở việc chính của hẹn. */
const moTin = (h: HenVao): void => { const c = h.tao ? docViecChinh(h.loai, [h.khoa]).get(h.khoa) : undefined; if (c && c.progress !== 'stopped') tinMoViecChinh([[c.id, ...khoang(`tuyen-le:${khoaTin(h)}`)], [c.id, ...khoang(`hen-cap-nhat:${khoaTin(h)}`)]]); };
const hocVien = (sid: number) => db().prepare('SELECT id, full_name AS ten, status AS tt FROM students WHERE id = ?').get(sid) as { id: number; ten: string; tt: string };
const docLop = (id: number) => db().prepare('SELECT id, code, branch_id FROM classes WHERE id = ?').get(id) as { id: number; code: string; branch_id: number | null };
type Con = { id: number; title: string; u: number | null; han: string | null; tt: string; note: string | null; lop: number | null; cn: number | null; doc: number };
/** Việc con giao tay của việc chính; `doc` = người giữ đã đọc tin "Việc mới" của nó. */
const docCon = (cha: number) => db().prepare(`SELECT t.id, t.title, t.assignee_user_id AS u, t.due_date AS han, t.progress AS tt, t.note, t.class_id AS lop, t.branch_id AS cn, EXISTS (SELECT 1 FROM notifications n
      WHERE n.dedup_key >= 'gv:van_hanh:' || t.id || ':giao:' AND n.dedup_key < 'gv:van_hanh:' || t.id || ':giao;' AND n.user_id = t.assignee_user_id AND n.read_at IS NOT NULL) AS doc
    FROM tasks t WHERE t.parent_task_id = ? ORDER BY t.id`).all(cha) as Con[];
const dong = (tt: string) => tt === 'done' || tt === 'stopped';
/** Tin không kèm việc của hẹn (GV lớp, Head, TVV; Học tiếp: tin N257). */
const docTin = (h: ViecHen) => db().prepare(`SELECT id, user_id AS u, read_at IS NOT NULL AS doc, dedup_key AS k FROM notifications WHERE created_at >= ?1 AND ((dedup_key >= ?2 AND dedup_key < ?3) OR (dedup_key >= ?4 AND dedup_key < ?5))`)
  .all(h.luc, ...khoang(`tuyen-le:${khoaTin(h)}`), ...(h.loai === 'hoc_tiep' ? khoang(khoaTin(h)) : ['', ''])) as { id: number; u: number; doc: number; k: string }[];

const BPXL = 'BPXL nhận thông tin';
/** Người đang phụ trách của hẹn: việc con theo vai (trừ người đặt) và mọi người cần biết. `giu` = người đang giữ từng vai. Học tiếp: TVV, GVCN (N257), Admin, thêm BPXL khi có việc.
 *  `boi` = người đang bấm, không nhận việc Admin (trừ khi đang giữ). `admin` false: chưa kể Admin. */
function nguoiCua(dat: number, sid: number, h: HenVao, boi: number, giu: Record<string, number> = {}, admin = true): { con: ConLe[]; vai: Record<string, number>; nhan: number[]; bao?: number[] } {
  const lop = docLop(h.lop), con = viecConLe(dat, h.loai, [lop], null, { bpxl: giu[BPXL], admin: giu[DAU_ADMIN], tru: boi }).get(lop.id)!.filter((c) => admin || c.ten !== DAU_ADMIN);
  const bao = h.loai === 'hoc_tiep' ? undefined : nguoiBaoLop(h.loai, lop, [sid], h.quayLai, admin);
  const nhan = !bao ? [...tvvCua([sid]), ...con.filter((c) => h.tao || c.vai === 'GVCN').map((c) => c.u), ...(admin ? adminO(lop.branch_id) : [])] : [...con.map((c) => c.u), ...bao];
  return { con, vai: { ...(admin ? { [DAU_ADMIN]: 0 } : {}), ...Object.fromEntries(con.map((c) => [c.ten, c.u])) }, nhan: [...new Set(nhan)], bao };
}
/** Việc chính hẹn này đã sinh (việc của lần trước cùng khoá thì không phải). */
const viecCua = (h: ViecHen): DongChinh | undefined => {
  const c = Object.keys(h.han).length ? docViecChinh(h.loai, [h.khoa]).get(h.khoa) : undefined;
  return c && c.id in h.han ? c : undefined;
};
/** Người chưa có tin nào của hẹn → một tin. */
function baoMoi(p: Boi, sid: number, h: HenVao, us: readonly number[]): void {
  const lop = docLop(h.lop);
  notifyLo(us.filter((u) => u !== p.userId).map((userId) => ({ nhom: 'biet', userId, kind: h.loai === 'hoc_tiep' ? 'hoc_tiep' : 'hv_moi', title: `${TEN[h.loai]} · ${hocVien(sid).ten} · ${lop.code}`, body: `Bắt đầu ${tuanLich(h.tuan, demoToday())}${h.gon ? ` · ${h.gon}` : ''}`,
    entityType: 'student', entityId: sid, hv: [sid], dedupKey: `tuyen-le:${khoaTin(h)}:gv:${lop.id}:${nowIso()}`, duong: duongHoSoHocVien(sid) })));
}

/** Người của lớp cũ chưa có tin nào về hẹn này → một tin, ghi lớp HV sẽ vào. */
function baoLopCu(p: Boi, sid: number, h: HenVao, luc: string, tru: readonly number[]): void {
  if (!h.lopCu) return;
  const da = docTin({ ...h, luc } as ViecHen).map((x) => x.u);
  baoGvLop(p, h.loai, docLop(h.lopCu), { khoa: h.khoa, lop: h.lopCu, hv: [hocVien(sid)], dong: [], tao: false, tuan: h.tuan, hen: true, quayLai: h.quayLai, vaoLop: docLop(h.lop).code, gon: h.gon }, [...da, ...tru]);
}
function sinh(p: Principal, sid: number, h: HenVao, tru: readonly number[], dat = p.userId): ViecHen {
  const luc = nowIso(), hv = hocVien(sid), { con, vai, nhan, bao } = nguoiCua(dat, sid, h, p.userId);
  const giao = tuyenLe(p, h.loai, { khoa: h.khoa, lop: h.lop, hv: [hv], dong: dongCua(h), tao: h.tao, tuan: h.tuan, hen: true, quayLai: h.quayLai, tru, con, bao, gon: h.gon });
  baoLopCu(p, sid, h, luc, [...tru, ...giao]);
  moTin(h);
  return { ...h, luc, dat, tt: hv.tt, han: giao.length ? hanCua(h) : {}, vai, nhan };
}
const hanCua = (h: HenVao): Record<string, string> => {
  const c = docViecChinh(h.loai, [h.khoa]).get(h.khoa);
  return c ? Object.fromEntries((db().prepare('SELECT id, due_date AS han FROM tasks WHERE id = ?1 OR parent_task_id = ?1').all(c.id) as { id: number; han: string }[]).map((r) => [r.id, r.han])) : {};
};

/** Ai đã biết hẹn này (đã đọc, đã xong việc, người đặt), trừ người còn giữ việc: việc Dừng hẳn thì họ có tin của chính việc đó. */
export function aiBietHen(h: ViecHen): number[] {
  const c = viecCua(h), con = c ? docCon(c.id) : [];
  const giu = new Set(con.filter((x) => !dong(x.tt)).map((x) => x.u));
  return [...new Set([h.dat, ...docTin(h).filter((x) => x.doc).map((x) => x.u), ...con.filter((x) => x.tt === 'done').map((x) => x.u!)])].filter((u) => u && !giu.has(u));
}
/** Huỷ hẹn: việc còn mở Dừng hẳn, tin chưa đọc gỡ; ai đã biết thì có tin "Đã huỷ hẹn". `im` = hẹn chỉ đổi cách: nơi gọi báo Cập nhật, gộp vào tin Cập nhật còn chưa đọc. */
export function thoiHen(p: Boi, sid: number, h: ViecHen, chu: string, im = false, /** Đuôi khoá tin huỷ (`DUOI_HUY_KT`). */ duoi = ''): void {
  const bao = im ? [] : aiBietHen(h);
  dungTuyenLe(h.loai, h.khoa, chu, h.luc, p.userId);
  if (im) return;
  db().prepare('DELETE FROM notifications WHERE read_at IS NULL AND dedup_key >= ? AND dedup_key < ?').run(...khoang(`hen-cap-nhat:${khoaTin(h)}`));
  const luc = nowIso(), hv = hocVien(sid);
  notifyLo(bao.filter((u) => u !== p.userId).map((userId) => ({ nhom: 'biet', userId, kind: 'giao_viec', title: `Đã huỷ hẹn · ${TEN[h.loai]} · ${hv.ten}`, body: chuHen(h),
    entityType: 'student', entityId: sid, dedupKey: `hen-huy:${khoaTin(h)}:${luc}${duoi}`, duong: duongHoSoHocVien(sid) })));
}
/** Phần đầu vào của hẹn, để sinh lại. */
export const vaoCuaHen = ({ loai, khoa, lop, tuan, tao, o, tuLop, quayLai, lopCu, phu, gon }: ViecHen): HenVao => ({ loai, khoa, lop, tuan, tao, o, tuLop, quayLai, lopCu, phu, gon });
const chuHen = (h: HenVao) => h.o.filter(([n]) => n === LOP || n === 'Bắt đầu').map((x) => chuO(h, x)).join(' · ');

type Doi = [nhan: string, cu: string, moi: string];
const TRONG = O_TRONG;
/** Ô này trước Đợt 83c tên "Kỹ năng học": hẹn, tin đã lưu còn tên cũ, vẫn là một ô. */
const tenO = (n: string) => (n === 'Kỹ năng học' ? 'Môn học' : n);
/** Các ô khác nhau giữa hai bản của hẹn. */
export function doiCua(cu: Pick<HenVao, 'o'>, moi: Pick<HenVao, 'o'>): Doi[] {
  const a = new Map(cu.o.map((x) => [tenO(x[0]), x])), b = new Map(moi.o.map((x) => [tenO(x[0]), x])), goc = (x?: OHen) => x?.[2] ?? x?.[1];
  return [...new Set([...b.keys(), ...a.keys()])].filter((k) => goc(a.get(k)) !== goc(b.get(k))).map((k) => [k, a.get(k)?.[1] ?? TRONG, b.get(k)?.[1] ?? TRONG]);
}
/** Tin gộp qua năm mới: "W2 JAN 2027" và "W2 JAN" là một tuần. */
const cungChu = (n: string, a: string, b: string): boolean => a === b || (n === 'Bắt đầu' || n === 'Thi tiếp') && [[a, b], [b, a]].some(([x, y]) => x.startsWith(y) && /^[ /]\d{2,4}$/.test(x.slice(y.length)));
const sach = (s: string) => s.replace(/;/g, ',').replace(/→/g, '-');
/** MỘT tin "Cập nhật" mỗi người mỗi hẹn: tin trước còn chưa đọc thì gộp vào (giữ giá trị đầu, lấy giá trị cuối); đổi về như cũ thì gỡ. */
export function baoCapNhatHen(p: Boi, khoa: string, us: Iterable<number | null>, sid: number, tieuDe: string, doi: readonly Doi[], duong: ReadonlyMap<number, string> = new Map()): void {
  const ds = [...new Set(us)].filter((u): u is number => !!u && u !== p.userId);
  if (!ds.length || !doi.length) return;
  const cu = new Map((db().prepare(`DELETE FROM notifications WHERE read_at IS NULL AND dedup_key >= ? AND dedup_key < ? AND user_id IN (${DS_JSON}) RETURNING user_id AS u, body`)
    .all(...khoang(`hen-cap-nhat:${khoa}`), J(ds)) as { u: number; body: string | null }[]).map((r) => [r.u, r.body ?? '']));
  const luc = nowIso();
  notifyLo(ds.flatMap((userId) => {
    const gop = new Map((cu.get(userId) ?? '').split('; ').map((x) => /^(.+?): (.*) → (.*)$/.exec(x)).filter((x) => !!x).map((x) => [tenO(x![1]), [x![2] === '—' ? TRONG : x![2], x![3]]]));   // tin trước N589 ghi "—"
    for (const [n, a, b] of doi) gop.set(n, [gop.get(n)?.[0] ?? sach(a), sach(b)]);
    const con = [...gop].filter(([n, [a, b]]) => !cungChu(n, a, b));
    return con.length ? [{ nhom: 'biet' as const, userId, kind: 'giao_viec', title: `Cập nhật · ${tieuDe}`, body: con.map(([n, [a, b]]) => `${n}: ${a} → ${b}`).join('; '),
      entityType: 'student', entityId: sid, dedupKey: `hen-cap-nhat:${khoa}:${luc}`, duong: duong.get(userId) ?? duongHoSoHocVien(sid) }] : [];
  }));
}

/** Hẹn đổi cách (giữ lớp ↔ quyết định chuyển lớp, Học tiếp ↔ Lộ trình mới): tin Cập nhật còn chưa đọc theo khoá mới rồi gộp như mọi lần sửa. Trả người đang có tin đó. */
function doiKhoaCapNhat(tu: string, sang: string): number[] {
  const cu = `hen-cap-nhat:${tu}`;
  return tu === sang ? [] : (db().prepare('UPDATE notifications SET dedup_key = ? || substr(dedup_key, ?) WHERE read_at IS NULL AND dedup_key >= ? AND dedup_key < ? RETURNING user_id AS u')
    .all(`hen-cap-nhat:${sang}`, cu.length + 1, ...khoang(cu)) as { u: number }[]).map((r) => r.u);
}
const viecChinhCuaLenh = (lenhId: number): number | undefined => (db().prepare(`SELECT id FROM tasks WHERE tuyen_loai = 'chuyen_lop' AND tuyen_khoa IN ${LO_LENH_SQL('?')} ORDER BY id DESC LIMIT 1`).get(lenhId) as { id: number } | undefined)?.id;
/** Người có việc hoặc tin để biết của việc chính `chinh` từ lúc `luc`; `giao` = chỉ người có việc. */
const coTinTu = (chinh: number | undefined, luc: string, giao = false): Set<number> => new Set(!chinh ? [] : (db().prepare(`SELECT n.user_id AS u FROM tasks t CROSS JOIN notifications n ON n.dedup_key >= 'gv:van_hanh:' || t.id || ':giao:' AND n.dedup_key < 'gv:van_hanh:' || t.id || ':giao;'
    WHERE t.parent_task_id = ?1 AND n.created_at >= ?2${giao ? '' : ` UNION SELECT user_id FROM notifications WHERE dedup_key >= 'nt-ad:' || ?1 || ':' AND dedup_key < 'nt-ad:' || ?1 || ';' AND created_at >= ?2`}`).all(String(chinh), luc) as { u: number }[]).map((r) => r.u));
/** Người có tin khác của cùng lần lưu: tin "Dừng hẳn" việc con cũ (dưới `chinh`) thừa. Trả người vừa mất tin đó. */
const boTinDung = (chinh: number | undefined, luc: string, us: ReadonlySet<number | null>): number[] => (!chinh || !us.size ? [] : (db().prepare(`DELETE FROM notifications WHERE created_at >= ?2 AND user_id IN (SELECT value FROM json_each(?3)) AND id IN (SELECT n.id FROM tasks t CROSS JOIN notifications n ON n.dedup_key >= 'gv:van_hanh:' || t.id || ':dung:' AND n.dedup_key < 'gv:van_hanh:' || t.id || ':dung;' WHERE t.parent_task_id = ?1) RETURNING user_id AS u`)
    .all(chinh, luc, J([...us])) as { u: number }[]).map((r) => r.u));
/** Hẹn giữ lớp `h` vừa thành quyết định chuyển lớp: `biet` (đọc trước khi thôi việc) nhận một tin Cập nhật. */
export function baoSangLenh(p: Principal, sid: number, h: ViecHen, biet: readonly number[], lenhId: number, moi: Pick<HenVao, 'o'>, /** Lúc bắt đầu lần lưu. */ luc: string): void {
  /* N569: Admin đã có việc hoặc tin của lần chuyển trong chính lần này: không thêm tin Cập nhật, tin "Dừng hẳn" việc cũ. */
  const co = coTinTu(viecChinhCuaLenh(lenhId), luc);
  /* Đợt 83c: GV, BPXL vừa có "Việc mới" của lần chuyển (Bàn giao, Nhận thông tin) cũng vậy: một lần lưu một tin. */
  const viecMoi = (db().prepare(`SELECT DISTINCT user_id AS u FROM notifications WHERE user_id IN (${DS_JSON.replace('?', '?1')}) AND created_at >= ?2 AND title LIKE 'Việc mới · %'`).all(J(h.nhan), luc) as { u: number }[]).map((r) => r.u);
  boTinDung(docViecChinh(h.loai, [h.khoa]).get(h.khoa)?.id, luc, new Set([...co, ...viecMoi]));
  baoCapNhatHen(p, `lenh:${lenhId}`, [...biet, ...doiKhoaCapNhat(khoaTin(h), `lenh:${lenhId}`)].filter((u) => !co.has(u)), sid, `Chuyển lớp · ${hocVien(sid).ten}`, doiCua(h, moi));
  tinLenhMoViecChinh([lenhId]);
}
/** Ngược lại: quyết định chuyển lớp đang chờ vừa thành hẹn giữ lớp `h`. Tin "huỷ quyết định" của lần này (từ `luc`) gộp vào. */
export function baoRoiLenh(p: Principal, sid: number, lenhId: number, luc: string, cu: Pick<HenVao, 'o'>, h: ViecHen, /** Người khác đã đọc tin của hẹn. */ biet: readonly number[] = []): void {
  const thay = db().prepare('DELETE FROM notifications WHERE dedup_key >= ? AND dedup_key < ? AND created_at >= ? RETURNING user_id AS u').all(...khoang(`lenh_doi:${lenhId}`), luc) as { u: number }[];
  /* N569: Admin có tin "Đã huỷ" của lần chuyển vì chính lần này → một tin Cập nhật thay nó; Admin vừa nhận việc của hẹn thì chỉ có tin việc mới. */
  const cl = viecChinhCuaLenh(lenhId), chinh = docViecChinh(h.loai, [h.khoa]).get(h.khoa)?.id, giao = coTinTu(chinh, luc, true);
  const biet2 = new Set([...h.nhan, ...(chinh ? docCon(chinh).map((x) => x.u) : [])]);   // còn liên quan tới hẹn mới; người khác giữ tin "Đã huỷ", "Dừng hẳn"
  const huy = !cl ? [] : (db().prepare(`DELETE FROM notifications WHERE (dedup_key >= ? AND dedup_key < ? OR dedup_key = ?) AND created_at >= ? AND title LIKE 'Đã huỷ%' AND user_id IN (SELECT value FROM json_each(?)) RETURNING user_id AS u`).all(...khoang(`nt-ad:${cl}`), `lenh_huy:${lenhId}`, luc, J([...biet2])) as { u: number }[]).map((r) => r.u);
  huy.push(...boTinDung(cl, luc, biet2));
  const coTin = new Set(docTin({ ...h, luc }).map((x) => x.u));
  baoCapNhatHen(p, khoaTin(h), [h.dat, ...biet, ...thay.map((r) => r.u), ...doiKhoaCapNhat(`lenh:${lenhId}`, khoaTin(h)), ...huy.filter((u) => !coTin.has(u))].filter((u) => !giao.has(u)), sid, `${TEN[h.loai]} · ${hocVien(sid).ten}`, doiCua(cu, h));
  moTin(h);
}

/** Mô tả: các dòng của bản cũ → dòng bản mới, đứng đúng chỗ; chữ người dùng thêm giữ nguyên. */
function thayDong(note: string | null, cu: HenVao, moi: HenVao): string {
  const bo = new Set(dongCua(cu)), ds = (note ?? '').split('\n'), i = ds.findIndex((d) => bo.has(d)), con = ds.filter((d) => !bo.has(d));
  con.splice(i < 0 ? con.length : ds.slice(0, i).filter((d) => !bo.has(d)).length, 0, ...dongCua(moi));
  return con.join('\n');
}

/**
 * Việc giữ nguyên tuyến: mô tả, lớp, hạn đổi tại chỗ theo `moi`; vai đổi người (đổi lớp, đổi phân công) thì việc chưa xong sang người mới, việc đã xong giữ và người mới có tin.
 * `song` = việc vừa sống lại theo HV (người giữ nhận lại tin "Việc mới"), `hanLai` = tính lại hạn hệ thống đặt.
 */
function capNhat(p: Boi, sid: number, cu: ViecHen, moi: HenVao, vc: DongChinh | undefined, o: { hanLai?: boolean; song?: ReadonlySet<number> } = {}): ViecHen {
  const doi = doiCua(cu, moi), doiLop = cu.lop !== moi.lop, doiTuan = cu.tuan !== moi.tuan, sua = doi.length > 0 || doiLop || doiTuan, homNay = demoToday(), conn = db();
  /* N569: hẹn đặt trước Đợt 70 chưa kể Admin: chỉ thêm khi người dùng đổi hẹn, không sinh bù lúc xét lại hay tới tuần. */
  const nay = nguoiCua(cu.dat, sid, moi, p.userId, cu.vai, sua || DAU_ADMIN in cu.vai), khac = (ten: string) => nay.vai[ten] !== cu.vai[ten];
  const roi = new Set(cu.nhan.filter((u) => !nay.nhan.includes(u))), moiNhan = nay.nhan.filter((u) => !cu.nhan.includes(u));
  if (!sua && !o.hanLai && !o.song?.size && !roi.size && !moiNhan.length && !Object.keys({ ...cu.vai, ...nay.vai }).some(khac)) return { ...cu, ...moi, o: cu.o };
  const hv = hocVien(sid), lop = docLop(moi.lop), tieuDe = `${TEN[moi.loai]} · ${hv.ten}`;
  const bao = new Set<number | null>([cu.dat]), giuViec = new Set<number>(), duong = new Map<number, string>(), them: ConMoi[] = [];
  const han = { ...cu.han };
  if (vc) {
    const con = docCon(vc.id), tenVai = (t: string) => t.slice(0, t.indexOf(' · ')), luc = nowIso();
    const ghi = conn.prepare('UPDATE tasks SET note = ?, class_id = ?, branch_id = ?, assignee_user_id = ?, due_date = ?, updated_at = ? WHERE id = ?');
    const note = (n: string | null) => (sua ? thayDong(n, cu, moi) : n);
    const hanMoi = (x: Con, ten: string) => {
      if (!(doiTuan || o.hanLai) || !x.han || cu.han[x.id] !== x.han) return x.han;
      const bpxl = ten === BPXL, cn = hanNhanTin('GVCN', moi.tuan, homNay);
      if (o.hanLai) return bpxl ? hanNhanTin('BPXL', moi.tuan, homNay) : cn;
      return bpxl && x.han < cn ? x.han : cn;   // BPXL: dời tuần giữ hạn ngày giao (N430), không sau Chủ nhật trước tuần đó
    };
    const chuHan = (h: string) => `hạn ${ngayNgan(h)}`, hanCu = (h: string) => chuHan(h).slice(0, -3);   // `hanCu`: tin gửi trước N589, ngày không năm
    const baoGiao = (x: Con, h: string) => baoTheoDoi('van_hanh', x.id, p.userId, { suKien: 'giao', nhan: 'Việc mới', tieuDe: x.title.replace(' · ', ` · ${TEN[moi.loai]} · `), chiTiet: chuHan(h), khoa: `hen:${luc}` });
    for (const x of con) {
      /* HV đã sang lớp khác trong lúc chờ: việc theo lớp đó (`noiChuyenLopTuyenLe`), không theo lớp của hẹn. */
      const ten = tenVai(x.title), c = nay.con.find((k) => k.ten === ten);
      /* N569: Admin đã chuyển phụ trách cho người khác thì việc giữ người đó, kể cả khi Admin ấy hết vai; lớp sang chi nhánh khác mới chọn lại. */
      const daChuyen = ten === DAU_ADMIN && x.u != null && x.u !== cu.vai[ten] && x.cn === lop.branch_id;
      const doiNguoi = !dong(x.tt) && khac(ten) && !daChuyen && (doiLop || x.lop === cu.lop);
      const u = doiNguoi ? c?.u ?? null : x.u;
      if (u !== x.u) {
        goTin([x.id], 'giao', true);
        if (x.doc) bao.add(x.u);
        if (u == null) { dungViecChinh([{ id: x.id, title: x.title, progress: x.tt } as DongChinh], doiLop ? `HV chuyển sang ${lop.code}` : 'Đổi người phụ trách', null); continue; }
        const h = doiLop || !x.han || cu.han[x.id] === x.han ? (han[x.id] = hanNhanTin(c!.vai, moi.tuan, homNay)) : x.han;
        ghi.run(note(x.note), lop.id, lop.branch_id, u, h, luc, x.id);
        conn.prepare(`INSERT INTO task_history (task_id, field, old_value, new_value, reason, actor_user_id, created_at) VALUES (?, 'assignee_user_id', ?, ?, 'Theo người đang phụ trách', NULL, ?)`).run(x.id, x.u === null ? null : String(x.u), String(u), luc);
        baoGiao(x, h);
        giuViec.add(u);
        continue;
      }
      const h = dong(x.tt) ? x.han : hanMoi(x, ten);
      if (sua || h !== x.han) ghi.run(note(x.note), sua ? lop.id : x.lop, sua ? lop.branch_id : x.cn, x.u, h, luc, x.id);
      if (h && h !== x.han) {
        han[x.id] = h;
        /* Tin "Việc mới" chưa đọc ghi hạn của việc: hạn đổi thì chữ theo, không thêm tin. */
        conn.prepare(`UPDATE notifications SET body = ? WHERE dedup_key >= ? AND dedup_key < ? AND read_at IS NULL AND body IN (?, ?)`).run(chuHan(h), ...khoang(`gv:van_hanh:${x.id}:giao`), chuHan(x.han!), hanCu(x.han!));
      }
      if (o.song?.has(x.id)) { goTin([x.id], 'giao', true); baoGiao(x, h!); if (x.u) giuViec.add(x.u); continue; }
      if (x.u && x.tt !== 'stopped') { if (x.doc || x.tt === 'done') { bao.add(x.u); duong.set(x.u, duongTinViec('van_hanh', x.id, true, x.u)); } else giuViec.add(x.u); }
    }
    /* Vai chưa từng có việc (người đặt hẹn vốn giữ vai đó); đổi lớp: cả vai mà người của lớp cũ đã xong. */
    for (const c of nay.con) {
      const cua = con.filter((k) => tenVai(k.title) === c.ten), x = cua.find((k) => k.tt !== 'stopped');
      if (khac(c.ten) && (doiLop ? !x || (x.tt === 'done' && x.u !== c.u) : !cua.length)) { them.push([c.ten, c.u, hanNhanTin(c.vai, moi.tuan, homNay)]); giuViec.add(c.u); }
    }
    if (them.length) { taoConLe(p.userId ? p : { userId: cu.dat }, moi.loai, lop, vc.id, them, [hv], hv.ten, `**${hv.ten}**\n${dongCua(moi).join('\n')}`); moLaiVaoThem(vc); }
    const cha = conn.prepare('SELECT note, due_date AS han, class_id AS lop, branch_id AS cn FROM tasks WHERE id = ?').get(vc.id) as { note: string | null; han: string | null; lop: number | null; cn: number | null };
    const hanCha = cu.han[vc.id] === cha.han ? (conn.prepare(`SELECT MAX(due_date) AS h FROM tasks WHERE parent_task_id = ? AND progress != 'stopped'`).get(vc.id) as { h: string | null }).h ?? cha.han : cha.han;
    if (sua || hanCha !== cha.han) conn.prepare('UPDATE tasks SET note = ?, class_id = ?, branch_id = ?, updated_at = ?, due_date = ? WHERE id = ?').run(note(cha.note), sua ? lop.id : cha.lop, sua ? lop.branch_id : cha.cn, luc, hanCha, vc.id);
    if (sua || them.length || hanCha !== cha.han) for (const [id, h] of Object.entries(hanCua(moi))) if (!(id in cu.han) || Number(id) === vc.id) han[id] = h;
  }
  /* Tin không kèm việc: ai đã đọc nhận tin Cập nhật; chưa đọc thì viết lại theo lớp, tuần mới. Người thôi phụ trách mà chưa đọc: gỡ. */
  const tin = docTin(cu), vietLai = doiLop || doiTuan || (!!moi.gon && !!cu.gon && moi.gon !== cu.gon);
  for (const x of tin) if (x.doc) bao.add(x.u);
  for (const u of giuViec) bao.delete(u);
  /* Người lớp cũ thôi phụ trách nhưng vẫn giữ tin HV đi đâu. */
  const go = tin.filter((x) => !x.doc && (vietLai || (roi.has(x.u) && !(moi.lopCu && x.k.includes(`:gv:${moi.lopCu}:`)))));
  if (go.length) conn.prepare(`DELETE FROM notifications WHERE id IN (${DS_JSON})`).run(J(go.map((x) => x.id)));
  const tru = [...bao, ...giuViec, ...duong.keys()].filter((u): u is number => !!u);
  baoMoi(p, sid, moi, (vietLai ? nay.nhan : moiNhan).filter((u) => !tru.includes(u)));
  if (vietLai) baoLopCu(p, sid, moi, cu.luc, tru);
  baoCapNhatHen(p, khoaTin(moi), bao, sid, tieuDe, doi, duong);
  moTin(moi);
  const daGo = new Set(go.map((x) => x.u));
  return { ...cu, ...moi, ...(sua ? {} : { o: cu.o }), han, vai: nay.vai, nhan: vietLai ? nay.nhan : [...new Set([...cu.nhan.filter((u) => !daGo.has(u)), ...nay.nhan])] };
}

/** Việc của hẹn đã đóng theo HV (Tạm dừng, Kết thúc học) → mở lại như trước lúc đóng. Trả các việc vừa mở. */
function songLai(cha: number): Set<number> {
  const luc = nowIso(), ds = db().prepare(`UPDATE tasks SET stop_reason = NULL, updated_at = ?1, progress = COALESCE((SELECT h.old_value FROM task_history h WHERE h.task_id = tasks.id AND h.field = 'progress' ORDER BY h.id DESC LIMIT 1), 'not_started')
      WHERE (id = ?2 OR parent_task_id = ?2) AND progress = 'stopped' AND stop_reason = ?3 RETURNING id, progress`).all(luc, cha, LY_DO_THE) as { id: number; progress: string }[];
  if (ds.length) chenNhieuDong('INSERT INTO task_history (task_id, field, old_value, new_value, actor_user_id, created_at)', ds.map((v) => [v.id, 'progress', 'stopped', v.progress, null, luc]));
  return new Set(ds.map((v) => v.id));
}
/** Đưa việc, tin của hẹn về đúng hiện trạng: HV học lại thì việc sống lại, vai đổi người thì theo người mới. HV đang nghỉ giữa chừng: để tới lúc học lại. */
function theoHienTai(p: Boi, sid: number, h: ViecHen, hanLai = false): ViecHen {
  const { tt } = hocVien(sid);
  if (h.huy || (tt !== 'active' && tt !== h.tt)) return h;
  const vc = viecCua(h), song = vc?.progress === 'stopped' ? songLai(vc.id) : undefined;
  return capNhat(p, sid, h, h, vc, { hanLai: hanLai || !!song?.size, song });
}

const cho = { tatCa: false, lop: new Set<number>(), hv: new Set<number>(), boi: 0 };
/**
 * Lớp đổi phân công, đổi người xếp lịch · HV đổi TVV, học lại · tài khoản hết vai (không nêu gì) → xét lại các hẹn liên quan, một lô trước COMMIT. Không có hẹn: một câu.
 */
export function xetLaiHen(boi: number | null, o: { lop?: readonly number[]; hv?: readonly number[] } = {}): void {
  for (const x of o.lop ?? []) cho.lop.add(x);
  for (const x of o.hv ?? []) cho.hv.add(x);
  if (!o.lop && !o.hv) cho.tatCa = true;
  cho.boi = boi ?? 0;
  if (!henTruocCommit('hen-viec', xetCho)) xetCho();
}
/** Lần lưu Bước tiếp này đã tự xét hẹn của HV: khỏi đọc lại trước COMMIT. */
export const daXetHen = (sid: number): void => { cho.hv.delete(sid); };
function xetCho(): void {
  if (!cho.tatCa && !cho.lop.size && !cho.hv.size) return;
  const { tatCa, boi } = cho, lop = J([...cho.lop]), hv = J([...cho.hv]);
  cho.tatCa = false; cho.lop.clear(); cho.hv.clear();
  const ve = (bang: string, cot: string, sid: string, dk: string) => `SELECT '${bang}' AS bang, '${cot}' AS cot, id AS id, ${sid} AS sid, json_extract(${cot}, '$.viecHen') AS v FROM ${bang}
    WHERE ${dk} > '' AND (?1 OR ${sid} IN (SELECT value FROM json_each(?2)) OR json_extract(${cot}, '$.viecHen.lop') IN (SELECT value FROM json_each(?3)))`;
  const ds = db().prepare([ve('learning_cycles', 'buoc_tiep_json', 'student_id', `buoc_tiep = 'lo_trinh_moi' AND buoc_tiep_hen`), ve('learning_cycles', 'buoc_tiep_json', 'student_id', `buoc_tiep = 'hoc_tiep' AND buoc_tiep_hen`),
    ve('students', 'hen_quay_lai', 'id', 'hen_quay_lai_tuan'),
    `SELECT 'lenh_chuyen_lop', '', l.id, l.student_id, NULL FROM lenh_chuyen_lop l WHERE l.trang_thai = 'cho' AND (?1 OR l.lop_dich_id IN (SELECT value FROM json_each(?3))) AND ${CO_VIEC_GVCN_SQL('l')}`].join(' UNION ALL ')).all(tatCa ? 1 : 0, hv, lop) as { bang: string; cot: string; id: number; sid: number; v: string | null }[];
  /* N559: việc GVCN lớp mới của quyết định đang chờ theo GVCN vừa đổi. */
  dongBoGvcnMoi(docGvcnMoi(ds.filter((r) => r.bang === 'lenh_chuyen_lop').map((r) => r.id)), boi);
  for (const r of ds) {
    if (!r.v) continue;
    const v = J(theoHienTai({ userId: boi }, r.sid, JSON.parse(r.v)));
    if (v !== r.v) db().prepare(`UPDATE ${r.bang} SET ${r.cot} = json_set(${r.cot}, '$.viecHen', json(?)) WHERE id = ?`).run(v, r.id);
  }
}

const LOAI_DAO = 'hen.viec';
/** Dòng của việc, tin một hẹn (mọi khoá trong `hs`): chụp trước / sau để Hoàn tác. */
export function dongChupHen(hs: readonly HenVao[]): DongChup[] {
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
function coChup(p: Boi, sid: number, cu: ViecHen, hs: readonly HenVao[], fn: () => ViecHen): ViecHen {
  const { kq, g } = chupKhac(db(), dongChupHen(hs), fn), { truoc: _, ...truoc } = cu;
  return { ...kq, truoc, ngay: demoToday(), dao: g.rong ? undefined : luuGhiDao(db(), { loai: LOAI_DAO, bang: 'students', id: sid, nguoi: p.userId, ghi: g }) };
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
const nhuNhau = (a: HenVao, b: HenVao) => a.loai === b.loai && a.khoa === b.khoa && a.lop === b.lop && a.tuan === b.tuan && a.tao === b.tao && !doiCua(a, b).length;

/**
 * Việc của hẹn theo lần lưu này. `cu` = trạng thái đang giữ (`huy` = hẹn vừa huỷ, có thể khôi phục), `moi` = hẹn sau khi lưu (null = không còn hẹn).
 * `tru` = người đã có tin riêng của chính thao tác · `dat` = người đặt hẹn, khi hẹn có từ trước mà chưa có việc · `im` = chỉ đổi cách, nơi gọi tự báo. Trả trạng thái mới để nơi gọi cất cùng hẹn.
 */
export function dongBoViecHen(p: Principal, sid: number, cu: ViecHen | null | undefined, moi: HenVao | null, o: { chu: string; tru?: readonly number[]; dat?: number; im?: boolean; /** Người dùng vừa đổi (không phải Hoàn tác): lần này Hoàn tác được. */ chup?: boolean }): ViecHen | null {
  if (!cu && !moi) return null;
  /* Gửi trước các câu đọc chắc chắn cần, một hai lượt mạng thay vì từng câu. */
  const lop = [moi?.lop, moi?.lopCu].filter((x) => !!x) as number[];
  docTruocGhi([() => hocVien(sid), ...(cu ? [() => docTin(cu), () => { const c = viecCua(cu); if (c) docCon(c.id); }] : []),
    ...lop.flatMap((id) => [() => { const l = docLop(id); nguoiVaoLop(l.id, l.branch_id); headGdcnO(l.branch_id); }, ...(moi!.tao || !cu ? [() => viecConLe(p.userId, moi!.loai, [docLop(id)])] : [])])]);
  if (moi && cu?.truoc && nhuNhau(cu.truoc, moi)) {
    /* Đổi về đúng như trước = đảo lần đổi đó. Chụp cả lần đảo: Hoàn tác nó thì tin Cập nhật của lần đổi trước hiện lại đúng như cũ (Đợt 63a). */
    let duoc = false;
    const ve = () => { duoc = lui(p, sid, cu); return duoc ? theoHienTai(p, sid, { ...cu.truoc!, nhan: [...new Set([...cu.truoc!.nhan, ...cu.nhan])] }, cu.ngay !== demoToday()) : cu; };
    const h = o.chup && !cu.huy ? coChup(p, sid, cu, [cu, moi], ve) : ve();
    if (duoc) return h;
  }
  if (!cu || cu.huy) return moi ? sinh(p, sid, moi, [...o.tru ?? [], ...(o.dat ? [o.dat] : [])], o.dat) : cu ?? null;
  if (!moi) return coChup(p, sid, cu, [cu], () => { thoiHen(p, sid, cu, o.chu, o.im); return { ...cu, huy: true as const }; });
  const vc = viecCua(cu), coViec = Object.keys(cu.han).length > 0;
  if (cu.loai === moi.loai && cu.khoa === moi.khoa && cu.tao === moi.tao && cu.tt === hocVien(sid).tt && (!coViec || (vc && vc.progress !== 'stopped'))) {
    return coChup(p, sid, cu, [cu], () => capNhat(p, sid, cu, moi, vc));
  }
  /* Đổi cách (Học tiếp ↔ Lộ trình mới), bật / tắt Tạo việc, hoặc việc đã đóng theo HV: thôi việc cũ, sinh lại. */
  return coChup(p, sid, cu, [cu, moi], () => {
    const biet = aiBietHen(cu);
    thoiHen(p, sid, cu, o.chu, true);
    const m = sinh(p, sid, moi, [cu.dat], cu.dat), vc = viecCua(m);
    const co = new Set([...o.tru ?? [], ...docTin(m).map((x) => x.u), ...(vc ? docCon(vc.id).map((x) => x.u) : [])]);   // lần này đã có tin, việc riêng
    baoCapNhatHen(p, khoaTin(moi), [...biet, ...doiKhoaCapNhat(khoaTin(cu), khoaTin(moi))].filter((u) => u === cu.dat || !co.has(u)), sid, `${TEN[moi.loai]} · ${hocVien(sid).ten}`, doiCua(cu, moi));
    moTin(moi);
    return m;
  });
}

/** Hoàn tác một lần bắt đầu sớm (`fn`): việc của hẹn để nguyên cho `dongBoViecHen` đổi về, không dừng rồi giao lại. */
export const trongTraHen = <T>(h: ViecHen, fn: () => T): T => trongHenDaBao(h.lop, fn, { loai: h.loai, khoa: h.khoaThat ?? h.khoa });
const noiKhoa = (loai: LoaiHen, tu: number, sang: number, luc: string): void => {
  const cu = `tuyen-le:${loai}:${tu}`;
  db().prepare('UPDATE tasks SET tuyen_khoa = ? WHERE tuyen_loai = ? AND tuyen_khoa = ? AND created_at >= ?').run(sang, loai, tu, luc);
  db().prepare('UPDATE notifications SET dedup_key = ? || substr(dedup_key, ?) WHERE dedup_key >= ? AND dedup_key < ?').run(`tuyen-le:${loai}:${sang}`, cu.length + 1, ...khoang(cu));
};
/** Lần bắt đầu sớm đã gỡ: việc, tin mang lại khoá của hẹn. */
export function traKhoaHen({ khoaThat, ...h }: ViecHen): ViecHen {
  if (khoaThat) noiKhoa(h.loai, khoaThat, h.khoa, h.luc);
  return h;
}
/** Hẹn đã sinh việc và HV vẫn như lúc hẹn → lượt thi hành không sinh, không báo lại. */
export const daBaoLucHen = (h: ViecHen | null | undefined, tt: string): h is ViecHen => !!h && !h.huy && h.tt === tt;
/**
 * Tới tuần: hẹn theo hiện trạng lần cuối. null = chưa sinh việc → lúc thi hành sinh như làm ngay. HV đang học lúc hẹn, nay còn nghỉ (việc đã đóng theo): `veHoc`,
 * hẹn đưa HV về học thì `thiHanhHen` cho việc sống lại và báo HV quay lại học.
 */
export function henToiTuan(boi: number, sid: number, h: ViecHen | null | undefined, tt: string): (ViecHen & { veHoc?: true }) | null {
  if (h && !h.huy && h.tt === 'active' && tt !== 'active') return { ...h, veHoc: true };
  if (!h || h.huy || (h.tt !== tt && (viecCua(h)?.progress ?? 'stopped') === 'stopped')) return null;
  return theoHienTai({ userId: boi }, sid, h);
}
/** Người đang giữ việc con còn mở của một việc chính. */
export const nguoiGiuViecMo = (loai: LoaiHen, khoa: number): number[] => {
  const vc = docViecChinh(loai, [khoa]).get(khoa);
  return vc ? docCon(vc.id).filter((x) => x.u && !dong(x.tt)).map((x) => x.u!) : [];
};
/** Thi hành hẹn (`fn`) rồi nối việc sang khoá thật (`khoaMoi`: lộ trình vừa mở) để Hoàn tác, chuyển lớp sau này tìm đúng việc. */
export function thiHanhHen<T>(h: ViecHen & { veHoc?: true }, sid: number, boi: number, fn: () => T, khoaMoi?: () => number | null): T {
  const kq = trongHenDaBao(h.lop, fn), k = khoaMoi?.();
  if (h.veHoc) {
    theoHienTai({ userId: boi }, sid, h);
    tuyenLe({ userId: boi }, 'quay_lai', { khoa: sid, lop: h.lop, hv: [hocVien(sid)], dong: [], tao: false, tru: h.tao ? nguoiGiuViecMo(h.loai, h.khoa) : [] });
  }
  if (k) noiKhoa(h.loai, h.khoa, k, h.luc);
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
  const c = viecCua(h), chu = `Chưa bắt đầu được: ${loi}`;
  if (c) db().prepare(`UPDATE tasks SET note = COALESCE(note, '') || ?1 WHERE (id = ?2 OR parent_task_id = ?2) AND progress NOT IN ('done', 'stopped')`).run(`\n- ${chu}`, c.id);
  dungTuyenLe(h.loai, h.khoa, chu, h.luc);
}

/**
 * Hẹn đi đường quyết định chuyển lớp, vừa lưu đè quyết định đang chờ: tin "đổi quyết định" (người ra) và "Cập nhật" (BPXL đã xong) của lần này gộp vào MỘT tin Cập nhật của hẹn,
 * thêm người đặt hẹn, và GVCN lớp đến, BPXL, TVV đã đọc / đã xong. Lớp mới đã có tin "Sắp nhận", việc mới của chính quyết định.
 */
export function gopTinLenh(p: Principal, sid: number, lenhId: number, luc: string, /** Người đặt hẹn, người đã đọc tin của hẹn. */ dat: readonly number[], doi: readonly Doi[]): void {
  const conn = db();
  const viec = (conn.prepare(`SELECT DISTINCT v.id, COALESCE(v.phu_trach_id, v.nguoi_luat) AS u, v.trang_thai = 'xong' OR EXISTS (SELECT 1 FROM notifications n WHERE n.user_id = COALESCE(v.phu_trach_id, v.nguoi_luat) AND n.dedup_key = 'cl-nt:' || v.id || ':' || d.lenh_id AND n.read_at IS NOT NULL) AS biet
      FROM viec_nhan_tin_dong d JOIN viec_nhan_tin v ON v.id = d.viec_id WHERE d.lenh_id = ? AND v.trang_thai != 'bo'`).all(lenhId) as { id: number; u: number; biet: number }[]);
  const ds: [string, string][] = [khoang(`lenh_doi:${lenhId}`), ...viec.map((v) => khoang(`nt:${v.id}`))];
  const thay = ds.flatMap(([a, b]) => (conn.prepare('DELETE FROM notifications WHERE dedup_key >= ? AND dedup_key < ? AND created_at >= ? RETURNING user_id AS u').all(a, b, luc) as { u: number }[]).map((r) => r.u));
  const khac = conn.prepare(`SELECT n.user_id AS u FROM lenh_chuyen_lop l JOIN notifications n ON n.dedup_key >= 'sap_nhan:' || l.lop_dich_id || ':' || l.lop_nguon_id || ':' AND n.dedup_key < 'sap_nhan:' || l.lop_dich_id || ':' || l.lop_nguon_id || ';'
        AND n.read_at IS NOT NULL AND n.created_at >= l.tao_luc WHERE l.id = ?1
      UNION SELECT COALESCE(b.phu_trach_id, b.nguoi_luat, s.consultant_user_id) FROM viec_bao_ph b JOIN students s ON s.id = b.student_id WHERE b.lenh_chuyen_id = ?1 AND (b.trang_thai = 'xong'
        OR EXISTS (SELECT 1 FROM notifications n WHERE n.dedup_key >= 'bao-ph-moi:' || b.id || ':' AND n.dedup_key < 'bao-ph-moi:' || b.id || ';' AND n.read_at IS NOT NULL))`).all(lenhId) as { u: number }[];
  baoCapNhatHen(p, `lenh:${lenhId}`, [...dat, ...thay, ...viec.filter((v) => v.biet).map((v) => v.u), ...khac.map((r) => r.u)], sid, `Chuyển lớp · ${hocVien(sid).ten}`, doi);
  tinLenhMoViecChinh([lenhId]);
}
