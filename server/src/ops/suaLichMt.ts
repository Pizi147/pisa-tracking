/**
 * N348: sửa lịch MT theo DSHS (tuần gốc = DSHS) và điền điểm Listening / Reading còn trống từ pisa_students. Luật 0–15: `docs/superpowers/specs/2026-12-22-lich-mt-monbay/thiet-ke.md`.
 * `tinhSuaLichMt` chỉ đọc. Mọi tuần là thứ Hai ISO.
 */
import { createHash } from 'node:crypto';
import { DS_JSON, db } from '../db.ts';
import { demoToday } from '../demoConfig.ts';
import { mondayOf, weekInfo } from '../platform/week.ts';
import { badRequest } from '../util.ts';
import { docTuan, khoaTen, tuanVaoFt, type DongDshs, type LuotThi } from './suaLichMtDoc.ts';

export const LY_DO = 'Sửa theo DSHS';

export type DoiMt = { attemptId: number; soCu: number; soMoi: number; gocCu: string | null; gocMoi: string | null; thiCu: string | null; thiMoi: string | null; kyNang: string[] | null; xep: boolean /* ghi lại tuần thi của mọi kỹ năng còn phải thi */; viSao: string };
export type ThemMt = { so: number; goc: string; thi: string; kyNang: string[] | null };
export type DienDiem = { attemptId: number | null /* null = MT vừa thêm, tìm theo `so` */; so: number; kyNang: 'listening' | 'reading'; band: number; tuan: string };
export type SuaHv = {
  dong: number; studentId: number; cycleId: number; dau: string /* dấu vân tay lịch lúc tính, không có điểm */;
  doi: DoiMt[]; them: ThemMt[]; huy: { attemptId: number; viSao: string }[]; dien: DienDiem[]; batDau: { cu: string; moi: string } | null;
};
export type KeHoachSua = {
  homNay: string; hv: SuaHv[];
  deYen: { dong: number; attemptId: number; goc: string | null; dshs: string | null }[];
  canXem: { dong: number; cho: string; noiDung: string }[];
  khongDien: { dong: number; so: number; kyNang: string; band: number; viSao: string }[];
  daXoa: { dong: number; attemptId: number; dshs: string | null }[];
  chuaCoLich: number[];
};

export type DongLichSu = { action: string; kyNang: string; moi: string | null; lyDo: string | null; nguoi: number | null };
type KyNangWeb = { tuan: string | null; required: boolean; huy: boolean; band: number | null; tho: number | null; vang: string | null };
export type LuotWeb = { id: number; so: number; huy: boolean; goc: string | null; kn: Record<string, KyNangWeb>; lichSu: DongLichSu[] };
export type HoSoHv = { studentId: number; ten: string; sinh: string | null; nghi: boolean; lop: string[]; dangHoc: string[]; cycleId: number | null; route: string | null; batDau: string | null; luot: LuotWeb[] };

// ---------------------------------------------------------------- hàm nhỏ

const soTuan = (a: string, b: string) => Math.round((Date.parse(a) - Date.parse(b)) / 604_800_000);
const lonNhat = (ds: (string | null)[]) => ds.reduce<string | null>((m, x) => (x && (!m || x > m) ? x : m), null);
/** Loại + số lớp: "MB FT 563" = "FT563", khác "MB REFIRE 563" / "MB FT RF 563". */
const khoaLop = (s: string) => (/RF|REFIRE/i.test(s) ? 'rf' : 'ft') + s.replace(/\D/g, '');
const coDiem = (a: LuotWeb) => Object.values(a.kn).some((k) => k.band !== null);
/** Kỹ năng còn phải thi (bỏ hai nửa Writing: theo kỹ năng `writing`). */
const conThi = (a: LuotWeb) => Object.entries(a.kn).filter(([k, v]) => k !== 'writing1' && k !== 'writing2' && v.required && !v.huy);
const tuanThi = (a: LuotWeb) => lonNhat(conThi(a).map(([, v]) => v.tuan));

/** Luật 0: lý do máy tự ghi (kể cả khi có tên người bấm việc khác). */
const LY_DO_MAY = /^(dời theo|lùi theo|hoàn tác|quay lại học|nhập điểm|theo tuần final|sửa theo dshs)/i;
const BON = ['listening', 'reading', 'writing', 'speaking'];
const nguoiXep = (h: DongLichSu) => h.nguoi !== null && (((h.action === 'skill_week_set' || h.action === 'week_set') && !LY_DO_MAY.test(h.lyDo ?? ''))
  || ((h.action === 'created' || h.action === 'recreated') && h.lyDo !== 'Lịch MT mặc định'));
/** Tuần NGƯỜI chọn, lần cuối của từng kỹ năng (người có thể xếp mỗi kỹ năng một tuần); rỗng = máy xếp hoặc người đã bỏ lịch. */
export function tuanNguoiChon(lichSu: DongLichSu[]): Set<string> {
  const chon = new Map<string, string | null>();
  for (const h of lichSu) {
    const bo = h.nguoi !== null && h.action === 'skill_unscheduled';
    if (!bo && !nguoiXep(h)) continue;
    for (const k of BON.includes(h.kyNang) ? [h.kyNang] : BON) chon.set(k, bo ? null : docTuan(h.moi ?? ''));
  }
  return new Set([...chon.values()].filter((x): x is string => x !== null));
}

export type LoaiDoi = 'tay' | 'may' | 'chi-goc';
const coVang = (lichSu: DongLichSu[]) => lichSu.some((x) => x.action.includes('absence'));
/** Tuần đang ghi phải ĐÚNG là tuần người chọn. Gốc đúng mà tuần thi khác thì chỉ vắng mới giữ; máy kéo (đổi tuần bắt đầu, N221) thì là máy. */
export function loaiDoi(lichSu: DongLichSu[], goc: string | null, thi: string | null): LoaiDoi {
  const chon = tuanNguoiChon(lichSu), thiDung = thi === null || chon.has(thi);
  if (!chon.size) return 'may';
  /* Lệnh này đã sửa sau lần người chọn: tuần gốc không còn bằng tuần đó nữa, chạy lại vẫn phải coi là dời tay. */
  if (lichSu.map((x) => x.lyDo === LY_DO).lastIndexOf(true) > lichSu.map(nguoiXep).lastIndexOf(true)) return 'tay';
  if (goc === null || chon.has(goc)) return thiDung || coVang(lichSu) ? 'tay' : 'may';
  return thi !== null && thiDung ? 'chi-goc' : 'may';
}

/** Luật 14: người đã bấm "Xoá MT" (lượt vẫn `planned`, mọi kỹ năng tắt). */
export function daXoa(luot: LuotWeb): boolean {
  const kn = Object.values(luot.kn);
  return kn.length > 0 && kn.every((k) => !k.required) && luot.lichSu.some((h) => h.lyDo === 'Xoá MT');
}

/** Khoá ghép: tên không dấu + ngày sinh, trong các hồ sơ có lộ trình FT đang chạy; ngày sinh lệch thì nhận khi cùng tên, cùng lớp chỉ có một. */
export function ghepHv(d: DongDshs, hoSo: HoSoHv[]): HoSoHv | 'khong-thay' | 'nhieu' {
  const cungTen = hoSo.filter((h) => h.cycleId !== null && khoaTen(h.ten) === khoaTen(d.ten));
  const cungSinh = cungTen.filter((h) => h.sinh && d.sinh.includes(h.sinh));
  if (cungSinh.length) return cungSinh.length === 1 ? cungSinh[0] : 'nhieu';
  const cungLop = cungTen.filter((h) => h.lop.some((l) => khoaLop(l) === khoaLop(d.lop)));
  return cungLop.length === 1 ? cungLop[0] : cungLop.length ? 'nhieu' : 'khong-thay';
}

/** Lượt thi đúng của HV này: đuôi dd/mm phải khớp ngày sinh; tên có từ hai HV trên toàn web thì lớp phải khớp. */
export function luotCua(hv: HoSoHv, thi: Map<string, LuotThi[]>, trungTen: ReadonlySet<string>): LuotThi[] {
  const khoa = khoaTen(hv.ten), lop = new Set(hv.lop.map(khoaLop));
  return (thi.get(khoa) ?? []).filter((x) => (x.duoiNgay ? !!hv.sinh && x.duoiNgay === `${hv.sinh.slice(8, 10)}/${hv.sinh.slice(5, 7)}` : !trungTen.has(khoa) || lop.has(khoaLop(x.lop))));
}

const LR = ['listening', 'reading'] as const;
/** Tuần có lượt thi thật mang đúng điểm L / R đang có của MT: ít nhất một điểm bằng, mọi điểm lệch ≤ 0,5, cách tuần thi trên web ≤ 6 tuần. */
function tuanCoDiem(a: LuotWeb, thi: LuotThi[]): string | null {
  const co = LR.filter((k) => a.kn[k]?.band != null);
  if (!co.length) return null;
  const web = lonNhat(co.map((k) => a.kn[k].tuan));
  const hop = thi.map((x) => ({ tuan: x.tuan, xa: web ? Math.abs(soTuan(x.tuan, web)) : 0, dung: co.filter((k) => x[k] === a.kn[k].band).length, gan: co.every((k) => x[k] !== null && Math.abs(x[k]! - a.kn[k].band!) <= 0.5) }))
    .filter((x) => x.dung && x.gan && x.xa <= 6)
    .sort((x, y) => y.dung - x.dung || x.xa - y.xa || x.tuan.localeCompare(y.tuan));
  return hop[0]?.tuan ?? null;
}

type Cap = { tuan: string | null; luot: LuotWeb | null };
/** Ghép tuần DSHS với MT web, giữ thứ tự, tổng giá nhỏ nhất (quy hoạch động); sau cặp có điểm cuối cùng thì ghép lần lượt. */
export function ghepMt(tuanDshs: string[], luotWeb: LuotWeb[], thi: LuotThi[]): Cap[] {
  const n = tuanDshs.length, m = luotWeb.length;
  const that = new Map(luotWeb.map((a) => [a, tuanCoDiem(a, thi)]));
  const gia = (t: string, a: LuotWeb) => {
    const e = that.get(a);
    if (e) { const d = soTuan(e, t); return d >= 0 ? 0.25 * d : -0.5 * d; }
    if (coDiem(a)) return 0.3 * Math.abs(soTuan(lonNhat(Object.values(a.kn).map((k) => k.tuan)) ?? t, t));
    const w = a.goc ?? tuanThi(a);
    return w ? Math.min(0.12 * Math.abs(soTuan(w, t)), 1.2) : 0.3;
  };
  const c = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(Infinity));
  const lui = Array.from({ length: n + 1 }, () => new Array<[number, number] | null>(m + 1).fill(null));
  c[0][0] = 0;
  const dat = (i: number, j: number, g: number, tu: [number, number]) => { if (g < c[i][j]) { c[i][j] = g; lui[i][j] = tu; } };
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
    if (i < n) dat(i + 1, j, c[i][j] + 1.3, [i, j]);
    if (j < m) dat(i, j + 1, c[i][j] + (coDiem(luotWeb[j]) ? 4 : 1.3), [i, j]);
    if (i < n && j < m) dat(i + 1, j + 1, c[i][j] + gia(tuanDshs[i], luotWeb[j]), [i, j]);
  }
  const cap: Cap[] = [];
  for (let i = n, j = m; i || j;) {
    const [a, b] = lui[i][j]!;
    cap.unshift({ tuan: a < i ? tuanDshs[a] : null, luot: b < j ? luotWeb[b] : null });
    [i, j] = [a, b];
  }
  const cuoi = cap.reduce((k, x, i) => (x.luot && coDiem(x.luot) ? i + 1 : k), 0);
  const t = cap.slice(cuoi).flatMap((x) => (x.tuan ? [x.tuan] : [])), w = cap.slice(cuoi).flatMap((x) => (x.luot ? [x.luot] : []));
  return [...cap.slice(0, cuoi), ...Array.from({ length: Math.max(t.length, w.length) }, (_, i) => ({ tuan: t[i] ?? null, luot: w[i] ?? null }))];
}

// ---------------------------------------------------------------- đọc web (theo lô, một lần)

function docHoSo(cn: number): HoSoHv[] {
  const conn = db();
  const hang = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const ds = new Map<number, HoSoHv>(hang('SELECT id, full_name, dob, status, archived_at FROM students WHERE branch_id = ? ORDER BY id', cn)
    .map((s) => [s.id, { studentId: s.id, ten: s.full_name, sinh: s.dob ? String(s.dob).slice(0, 10) : null, nghi: s.status === 'inactive' || !!s.archived_at, lop: [], dangHoc: [], cycleId: null, route: null, batDau: null, luot: [] }]));
  const hv = JSON.stringify([...ds.keys()]);
  for (const e of hang(`SELECT e.student_id sid, e.status, c.code FROM enrollments e JOIN classes c ON c.id = e.class_id WHERE e.student_id IN (${DS_JSON}) ORDER BY e.id`, hv)) {
    if (/FT|RF|REFIRE/i.test(e.code)) ds.get(e.sid)!.lop.push(e.code);
    if (e.status === 'active') ds.get(e.sid)!.dangHoc.push(e.code);
  }
  /* Lộ trình đang chạy mới nhất (cũ → mới, dòng sau đè dòng trước). */
  for (const c of hang(`SELECT c.id, c.student_id sid, c.route, p.week_start w FROM learning_cycles c LEFT JOIN report_periods p ON p.id = c.start_period_id
      WHERE c.student_id IN (${DS_JSON}) AND c.status = 'active' AND c.route IS NOT NULL ORDER BY c.seq, c.id`, hv)) Object.assign(ds.get(c.sid)!, { cycleId: c.id, route: c.route, batDau: c.w ?? null });
  const cuaCy = new Map([...ds.values()].filter((h) => h.cycleId !== null).map((h) => [h.cycleId!, h]));
  const luot = new Map<number, LuotWeb>();
  for (const a of hang(`SELECT a.id, a.cycle_id cy, a.attempt_no so, a.status, g.week_start goc FROM assessment_attempts a LEFT JOIN report_periods g ON g.id = a.tuan_goc_id
      WHERE a.cycle_id IN (${DS_JSON}) AND a.kind = 'mock' ORDER BY a.attempt_no`, JSON.stringify([...cuaCy.keys()]))) {
    const x: LuotWeb = { id: a.id, so: a.so, huy: a.status === 'cancelled', goc: a.goc ?? null, kn: {}, lichSu: [] };
    luot.set(a.id, x); cuaCy.get(a.cy)!.luot.push(x);
  }
  const ids = JSON.stringify([...luot.keys()]);
  const TRONG = { tuan: null, required: false, huy: false, band: null, tho: null, vang: null };
  for (const k of hang(`SELECT k.attempt_id a, k.skill, k.required, k.sit_status, p.week_start w FROM attempt_skills k LEFT JOIN report_periods p ON p.id = k.planned_period_id WHERE k.attempt_id IN (${DS_JSON})`, ids)) {
    luot.get(k.a)!.kn[k.skill] = { ...TRONG, tuan: k.w ?? null, required: !!k.required, huy: k.sit_status === 'cancelled' };
  }
  for (const s of hang(`SELECT s.attempt_id a, s.skill, s.band, s.raw_score, p.week_start w FROM assessment_scores s LEFT JOIN report_periods p ON p.id = s.no_show_period_id WHERE s.attempt_id IN (${DS_JSON})`, ids)) {
    const a = luot.get(s.a)!;
    a.kn[s.skill] = { ...(a.kn[s.skill] ?? TRONG), band: s.band, tho: s.raw_score, vang: s.w ?? null };
  }
  for (const h of hang(`SELECT attempt_id a, action AS action, field, new_value, reason, actor_user_id FROM attempt_schedule_history WHERE attempt_id IN (${DS_JSON}) ORDER BY id`, ids)) {
    luot.get(h.a)!.lichSu.push({ action: h.action, kyNang: h.field, moi: h.new_value, lyDo: h.reason, nguoi: h.actor_user_id });
  }
  return [...ds.values()];
}

/** Lớp đang học, lộ trình, tuần bắt đầu, từng MT (id, số, huỷ, tuần gốc, kỹ năng phải thi + tuần). KHÔNG có điểm: có thêm điểm sau bản duyệt thì vẫn sửa. */
export function vanTay(h: HoSoHv): string {
  return createHash('sha1').update(JSON.stringify([h.dangHoc, h.cycleId, h.route, h.batDau, h.luot.map((a) => [a.id, a.so, a.huy, a.goc, Object.keys(a.kn).filter((k) => a.kn[k].required).sort().map((k) => [k, a.kn[k].tuan, a.kn[k].huy])])])).digest('hex');
}

// ---------------------------------------------------------------- tính kế hoạch

const tenTuan = (t: string | null) => (t ? weekInfo(t).code : 'chưa có tuần');

export function tinhSuaLichMt(maCn: string, dshs: DongDshs[], thi: Map<string, LuotThi[]>): KeHoachSua {
  const conn = db();
  const cn = conn.prepare('SELECT id FROM branches WHERE code = ?').get(maCn) as any;
  if (!cn) throw badRequest(`Không có chi nhánh mã ${maCn}.`);
  const hoSo = docHoSo(cn.id);
  const thay = new Set<string>(), trungTen = new Set<string>();
  for (const s of conn.prepare('SELECT full_name FROM students').all() as any[]) { const k = khoaTen(s.full_name); (thay.has(k) ? trungTen : thay).add(k); }
  const kh: KeHoachSua = { homNay: mondayOf(demoToday()), hv: [], deYen: [], canXem: [], khongDien: [], daXoa: [], chuaCoLich: [] };
  const daDung = new Map<number, number>();
  for (const d of dshs) {
    if (!/FT|REFIRE/i.test(d.lop)) continue;
    const xem = (cho: string, noiDung: string) => { kh.canXem.push({ dong: d.dong, cho, noiDung }); };
    const h = ghepHv(d, hoSo);
    if (typeof h === 'string') { xem('Hồ sơ', h === 'nhieu' ? 'Nhiều hồ sơ cùng tên, cùng ngày sinh' : 'Không thấy HV có lộ trình FT đang chạy'); continue; }
    if (daDung.has(h.studentId)) { xem('Hồ sơ', `Cùng một HV với dòng ${daDung.get(h.studentId)}`); continue; }
    daDung.set(h.studentId, d.dong);
    if (h.nghi) { xem('Đã nghỉ', 'HV đã dừng / lưu trữ trên web: giữ nguyên'); continue; }
    if (!h.batDau) { xem('Tuần bắt đầu', 'Lộ trình chưa có tuần bắt đầu trên web: giữ nguyên'); continue; }
    const s = tinhMotHv(d, h, luotCua(h, thi, trungTen), kh, xem);
    if (s.batDau || s.doi.length || s.them.length || s.huy.length || s.dien.length) kh.hv.push(s);
  }
  return kh;
}

function tinhMotHv(d: DongDshs, h: HoSoHv, luotThi: LuotThi[], kh: KeHoachSua, xem: (cho: string, noiDung: string) => void): SuaHv {
  const { homNay } = kh, batDau = h.batDau!;
  const ra: SuaHv = { dong: d.dong, studentId: h.studentId, cycleId: h.cycleId!, dau: vanTay(h), doi: [], them: [], huy: [], dien: [], batDau: null };
  /* Một tuần nhiều lượt: gộp, điểm của lượt sau thắng. */
  const buoi = new Map<string, LuotThi>();
  for (const x of luotThi) { const c = buoi.get(x.tuan); buoi.set(x.tuan, { ...x, listening: x.listening ?? c?.listening ?? null, reading: x.reading ?? c?.reading ?? null }); }
  const thi = [...buoi.values()];

  // Luật 11
  const vaoFt = tuanVaoFt(d.loTrinh, batDau);
  if (vaoFt && vaoFt !== batDau) {
    const truoc = d.mt.filter((x) => x.tuan >= batDau && x.tuan < vaoFt);
    if (truoc.length) xem('Tuần bắt đầu', `DSHS ghi FT từ ${tenTuan(vaoFt)} nhưng có MT ${truoc.map((x) => tenTuan(x.tuan)).join(', ')} trước đó: giữ ${tenTuan(batDau)}`);
    else ra.batDau = { cu: batDau, moi: vaoFt };
  }

  /* Lộ trình cũ: MT web và tuần DSHS trước tuần bắt đầu đang ghi trên web. (Mốc FT mới chỉ dời khi DSHS không có MT nào ở giữa, nên hai mốc cho cùng tập tuần DSHS; MT web máy xếp theo mốc Normal vẫn là của lộ trình này.) */
  const song = h.luot.filter((a) => !a.huy);
  const muon = (a: LuotWeb) => lonNhat([a.goc, ...Object.values(a.kn).map((k) => k.tuan)]);
  const cu = song.filter((a) => muon(a) !== null && muon(a)! < batDau), luot = song.filter((a) => !cu.includes(a));
  const that = new Map(song.map((a) => [a, tuanCoDiem(a, thi)]));
  const coThat = luot.flatMap((a) => that.get(a) ?? []);
  const oMt = d.mt.filter((x) => x.tuan >= batDau);
  const som = d.mt.filter((x) => { const k = soTuan(x.tuan, batDau); return k < 0 && k >= -2; }).filter((x) => coThat.some((e) => soTuan(e, x.tuan) >= 0 && soTuan(e, x.tuan) <= 2)
    && coThat.every((e) => oMt.every((y) => Math.abs(soTuan(e, y.tuan)) > 2)));
  if (som.length) { xem('Tuần bắt đầu', `MT ${som.map((x) => tenTuan(x.tuan)).join(', ')} trong DSHS sớm hơn tuần bắt đầu ${tenTuan(batDau)}, vẫn tính vì có điểm khớp`); oMt.unshift(...som); }
  if (!oMt.length) { kh.chuaCoLich.push(d.dong); return ra; }
  const oCua = new Map(oMt.map((x) => [x.tuan, x]));
  for (const x of oMt) if (/W\s*5/i.test(x.chu) && weekInfo(x.tuan).weekNo !== 5) xem(`MT${x.cot}`, `DSHS ghi ${x.chu.replace(/\s+/g, ' ')} nhưng tháng đó chỉ có 4 tuần: đọc là ${tenTuan(x.tuan)}`);

  const cap = ghepMt([...oCua.keys()].sort(), luot, thi);
  const loai = new Map(luot.map((a) => [a, tuanThi(a) ? loaiDoi(a.lichSu, a.goc, tuanThi(a)) : 'may' as LoaiDoi]));
  const xoa = new Set(luot.filter(daXoa));
  /* Luật 0c: MT dời tay chưa điểm bị thừa → nhận tuần DSHS gần nhất, sớm hơn nó 0–4 tuần, đang ghép với MT đã xoá hoặc MT máy xếp chưa điểm. */
  for (const x of cap) {
    if (x.tuan || !x.luot || xoa.has(x.luot) || coDiem(x.luot) || loai.get(x.luot) === 'may') continue;
    const w = tuanThi(x.luot)!, xa = (y: Cap) => soTuan(w, y.tuan!);
    const cua = cap.filter((y) => y.tuan && y.luot && xa(y) >= 0 && xa(y) <= 4 && (xoa.has(y.luot) || (!coDiem(y.luot) && loai.get(y.luot) === 'may'))).sort((y, z) => xa(y) - xa(z))[0];
    if (cua) [x.tuan, cua.tuan] = [cua.tuan, null];
  }
  /** Luật 0a, 0b: MT dời tay chỉ được giữ khi DSHS (không ghi thì tuần trên web) là tuần này hoặc đã qua; từ tuần sau thì theo DSHS như MT máy xếp. */
  const giuTay = (a: LuotWeb, t: string | null) => loai.get(a) !== 'may' && (t ?? tuanThi(a)!) <= homNay;
  /** Tuần đã có MT đứng yên (dời tay / có điểm): không xếp MT khác vào (N130). */
  const ban = new Set(cap.flatMap(({ tuan, luot: a }) => (a && !xoa.has(a) && (giuTay(a, tuan) || coDiem(a)) ? [tuanThi(a)] : [])));
  /* Lượt thi thật chưa thuộc MT nào có điểm → MT chưa điểm có tuần DSHS gần nhất trước nó (≤ 3 tuần). */
  const daNhan = new Set(cap.flatMap((x) => (x.tuan && x.luot && !xoa.has(x.luot) ? that.get(x.luot) ?? [] : [])));
  const cho = cap.filter((x) => x.tuan && x.tuan < homNay && !(x.luot && (xoa.has(x.luot) || coDiem(x.luot)))).map((x) => x.tuan!);
  const thiCuaO = new Map<string, string>();
  for (const m of [...buoi.keys()].sort()) {
    if (daNhan.has(m)) continue;
    const t = lonNhat(cho.filter((x) => { const k = soTuan(m, x); return k >= 0 && k <= 3 && !thiCuaO.has(x); }));
    if (t) thiCuaO.set(t, m);
  }

  /* Số MT: giữ số đang có, chỉ dồn khi có MT thêm ở trước; nhảy qua số của lượt đã huỷ / lộ trình cũ. MT thêm dùng lại được số của lượt huỷ không điểm. */
  const huyCu = h.luot.filter((a) => a.huy);
  const giuCho = new Set([...huyCu, ...cu].map((a) => a.so)), dungLai = new Set(huyCu.filter((a) => !coDiem(a)).map((a) => a.so));
  const dauTien = Math.min(...luot.map((a) => a.so));
  let soTruoc = Math.max(0, ...cu.map((a) => a.so).filter((x) => x < dauTien));
  const datSo = (a: LuotWeb | null) => {
    let k = Math.max(soTruoc + 1, a?.so ?? 0);
    while (giuCho.has(k) && !(a === null && dungLai.has(k))) k++;
    return (soTruoc = k);
  };
  /** Kết quả từng MT theo thứ tự: tuần thi sau khi sửa, để soi thứ tự và điền điểm. */
  const sau: { luot: LuotWeb | null; so: number; dshs: string | null; goc: string | null; thi: string | null; kyNang: string[] | null; lay: string | null }[] = [];
  const doi = (a: LuotWeb, so: number, o: { goc?: string | null; thi?: string | null; kyNang?: string[] | null; viSao?: string }) => {
    const x: DoiMt = { attemptId: a.id, soCu: a.so, soMoi: so, gocCu: a.goc, gocMoi: o.goc === undefined ? a.goc : o.goc, thiCu: tuanThi(a), thiMoi: o.thi === undefined ? tuanThi(a) : o.thi, kyNang: o.kyNang ?? null, xep: false, viSao: o.viSao ?? 'dồn số' };
    x.xep = o.thi !== undefined && (x.thiCu !== x.thiMoi || (x.thiMoi! >= homNay && conThi(a).some(([, v]) => v.tuan !== x.thiMoi)));
    if (x.soCu !== so || x.gocCu !== x.gocMoi || x.kyNang || x.xep) ra.doi.push(x);
  };

  for (const { tuan: t, luot: a } of cap) {
    if (a && xoa.has(a)) { kh.daXoa.push({ dong: d.dong, attemptId: a.id, dshs: t }); doi(a, datSo(a), {}); continue; }   // luật 14
    const o = t ? oCua.get(t)! : null, e = t ? thiCuaO.get(t) ?? null : null;
    if (!a) {   // luật 7, 9
      if (o!.hetLuot) continue;
      let thiMoi = e ?? t!;
      if (ban.has(thiMoi)) {
        if (ban.has(t!)) { xem('Thiếu MT', `DSHS có MT ${tenTuan(t)} mà web thiếu, nhưng tuần đó đã có MT khác: chưa thêm`); continue; }
        thiMoi = t!;
      }
      const so = datSo(null);
      ra.them.push({ so, goc: t!, thi: thiMoi, kyNang: o!.kyNang });
      sau.push({ luot: null, so, dshs: t, goc: t, thi: thiMoi, kyNang: o!.kyNang, lay: thiMoi === t ? e : thiMoi });
      continue;
    }
    const ten = `MT${a.so}`, dangThi = tuanThi(a), diem = coDiem(a), lay = that.get(a) ?? e;
    const luu = (so: number, goc: string | null, thiMoi: string | null, kyNang: string[] | null = null) => { sau.push({ luot: a, so, dshs: t, goc, thi: thiMoi, kyNang, lay }); };
    const nhamMt = () => { const luc = that.get(a) ?? dangThi; if (t && diem && luc && (soTuan(t, luc) > 4 || soTuan(t, homNay) >= 2)) xem(ten, `Đã có điểm (thi ${tenTuan(luc)}) nhưng DSHS xếp MT này ${tenTuan(t)}: có thể điểm nhập nhầm MT`); };
    if (giuTay(a, t)) {   // luật 0b
      const so = datSo(a), chiGoc = t !== null && a.goc !== t && (loai.get(a) === 'chi-goc' || (a.goc !== null && soTuan(a.goc, t) === 1));
      if (chiGoc) doi(a, so, { goc: t, viSao: loai.get(a) === 'tay' ? 'dời tay muộn hơn DSHS 1 tuần: chỉ sửa tuần gốc' : 'tuần gốc do máy xếp, tuần thi do người chọn: chỉ sửa tuần gốc' });
      else { kh.deYen.push({ dong: d.dong, attemptId: a.id, goc: a.goc, dshs: t }); doi(a, so, {}); }
      nhamMt();
      if (t && a.goc && soTuan(a.goc, t) > 30) xem(ten, `Dời tay sang ${tenTuan(a.goc)}, DSHS ghi ${tenTuan(t)}: có vẻ gõ nhầm năm`);
      luu(so, chiGoc ? t : a.goc, dangThi);
      continue;
    }
    if (!t || (o!.hetLuot && !diem)) {   // luật 8, 9
      const so = datSo(a);
      if (diem) xem(ten, `Web có thêm ${ten} ${tenTuan(a.goc)} đã có điểm, DSHS không ghi: giữ`);
      else if (t) ra.huy.push({ attemptId: a.id, viSao: `DSHS: ${o!.chu.replace(/\s+/g, ' ')}` });
      else if (dangThi && d.oLa.length) xem(ten, `DSHS không ghi ${ten} nhưng có ô không đọc được (${d.oLa.join(' · ')}): chưa huỷ`);
      else if (dangThi) ra.huy.push({ attemptId: a.id, viSao: 'DSHS không ghi' });
      doi(a, so, {});
      if (diem) luu(so, a.goc, dangThi);
      continue;
    }
    const so = datSo(a);
    // luật 10
    let kyNang = o!.kyNang;
    if (kyNang?.some((k) => !a.kn[k]?.required || a.kn[k].huy)) { xem(ten, `DSHS chỉ ghi ${kyNang.join(' + ')} nhưng web không xếp kỹ năng đó cho HV: giữ các kỹ năng đang có`); kyNang = null; }
    if (kyNang && conThi(a).every(([k, v]) => kyNang!.includes(k) || v.band !== null)) kyNang = null;
    const vang = !!dangThi && dangThi >= homNay && soTuan(dangThi, t) <= 8 && coVang(a.lichSu);
    let [thiMoi, viSao] = diem ? [dangThi, 'đã có điểm: giữ tuần thi'] : t >= homNay ? [t, 'chưa thi: theo DSHS'] : vang ? [dangThi, 'vắng, đang xếp bù: giữ tuần thi']
      : e ? [e, 'theo lượt thi thật (pisa_students)'] : [t, 'đã qua: theo DSHS'];
    if (!diem && thiMoi !== dangThi && ban.has(thiMoi)) {   // N130
      if (ban.has(t)) { xem(ten, `DSHS ghi ${tenTuan(t)} nhưng tuần đó đã có MT khác: giữ nguyên ${ten} ở ${tenTuan(dangThi)}`); doi(a, so, {}); luu(so, a.goc, dangThi); continue; }
      [thiMoi, viSao] = [t, 'đã qua: theo DSHS'];
    }
    doi(a, so, { goc: t, ...(diem || (vang && t < homNay) ? {} : { thi: thiMoi }), kyNang, viSao });   // có điểm / đang bù: tuần từng kỹ năng đứng yên
    nhamMt();
    luu(so, t, thiMoi, kyNang);
  }
  for (let i = 1; i < sau.length; i++) {
    const [p, q] = [sau[i - 1], sau[i]];
    if (p.thi && q.thi && q.thi <= p.thi) xem('Thứ tự MT', `MT${p.so} thi ${tenTuan(p.thi)}, MT${q.so} thi ${tenTuan(q.thi)}`);
  }

  // Luật 15
  const nhan = new Map<string, number>();
  for (const x of sau) if (x.lay) nhan.set(x.lay, (nhan.get(x.lay) ?? 0) + 1);
  for (const x of sau) for (const k of x.lay ? LR : []) {
    const band = buoi.get(x.lay!)![k], o = x.luot?.kn[k];
    if (band === null || (o && (o.band !== null || o.tho !== null))) continue;
    const viSao = (x.kyNang && !x.kyNang.includes(k)) || (x.luot && !o?.required) ? 'kỹ năng HV không học'
      : o?.huy ? 'phần thi đã huỷ trên web'
      : o?.vang && x.lay! <= o.vang ? 'GV ghi vắng đúng tuần đó hoặc sau đó'
      : band === 0 ? 'điểm 0, HV mở bài nhưng không làm'
      : ![x.goc, x.thi].some((y) => y && Math.abs(soTuan(x.lay!, y)) <= 3) ? 'tuần thi thật cách tuần MT hơn 3 tuần'
      : nhan.get(x.lay!)! > 1 ? 'một lượt thi, hai MT cùng nhận' : null;
    if (viSao) kh.khongDien.push({ dong: d.dong, so: x.so, kyNang: k, band, viSao });
    else ra.dien.push({ attemptId: x.luot?.id ?? null, so: x.so, kyNang: k, band, tuan: x.lay! });
  }
  return ra;
}
