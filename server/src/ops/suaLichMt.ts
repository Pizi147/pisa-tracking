/**
 * N348: sửa lịch MT theo DSHS (tuần gốc = DSHS) và điền điểm Listening / Reading còn trống từ pisa_students. Luật 0–15: `docs/superpowers/specs/2026-12-22-lich-mt-monbay/thiet-ke.md`.
 * `tinhSuaLichMt` chỉ đọc; `ghiSuaLichMt` ghi đúng các HV đã duyệt, tự kiểm rồi mới giữ. Mọi tuần là thứ Hai ISO.
 */
import { createHash } from 'node:crypto';
import { DS_JSON, db, tx } from '../db.ts';
import { demoToday } from '../demoConfig.ts';
import { HE_THONG, rutDeNghiDoi } from '../fasttrack/absence.ts';
import { heQuaHuyLuot, hoiSinhLuot, refreshOutcome, resultOf, thanHuyLuot } from '../fasttrack/attempts.ts';
import { capNhatConOCho } from '../fasttrack/conOCho.ts';
import { dongBanCat } from '../fasttrack/ketQuaHuy.ts';
import { entrySkillsOf } from '../fasttrack/scoring.ts';
import { doiVeTuanNayNeuChua, ensureSkillRows, logSchedule, tinhLaiMtCu } from '../fasttrack/skillSchedule.ts';
import { lamMoiDiemBanChup } from '../loTrinh/banChup.ts';
import { addJourney, writeAudit } from '../platform/audit.ts';
/* Như `doiChieuSo`: nạp nguồn cấu hình Case & SOS (`datNguonCauHinh` khi nạp module), thiếu thì lệnh này đọc bản gốc. */
import '../platform/cauHinhCaseSos.ts';
import { ensurePeriod, mondayOf, weekInfo } from '../platform/week.ts';
import { addDays, badRequest, nowIso } from '../util.ts';
import { laMtCu, trongCuaSoCase } from '../../../shared/domain/lichMt.ts';
import { ASSESSED_SKILLS } from '../../../shared/domain/skills.ts';
import { docTuan, khoaTen, tuanVaoFt, type DongDshs, type LuotThi } from './suaLichMtDoc.ts';

export const LY_DO = 'Sửa theo DSHS';

export type DoiMt = { attemptId: number; soCu: number; soMoi: number; gocCu: string | null; gocMoi: string | null; thiCu: string | null; thiMoi: string | null; thiKn: string | null /* tuần ghi cho các kỹ năng; khác `thiMoi` khi có phần đang bù */; bu: string[] /* kỹ năng đang bù vì vắng đúng tuần DSHS: không đụng tới */; kyNang: string[] | null; hoi: string[] /* kỹ năng xếp lại từ đầu vì cả MT sang tuần này trở đi: huỷ / vắng / "đã thi" không điểm ở lịch cũ → chờ thi */; xep: boolean /* ghi lại tuần thi của mọi kỹ năng còn phải thi */; viSao: string };
export type ThemMt = { so: number; goc: string; thi: string; kyNang: string[] | null };
export type DienDiem = { attemptId: number | null /* null = MT vừa thêm, tìm theo `so` */; so: number; kyNang: 'listening' | 'reading'; band: number; tuan: string; tuCu: string | null /* kỹ năng đang xếp ở tuần sau → về tuần này */ };
export type SuaHv = {
  dong: number; studentId: number; cycleId: number; dau: string /* dấu vân tay lịch lúc tính, không có điểm */;
  doi: DoiMt[]; them: ThemMt[]; huy: { attemptId: number; viSao: string }[]; dien: DienDiem[]; batDau: { cu: string; moi: string } | null;
};
export type KeHoachSua = {
  homNay: string; hv: SuaHv[];
  deYen: { dong: number; attemptId: number; goc: string | null; dshs: string | null }[];
  canXem: { dong: number; cho: string; noiDung: string }[];
  khongDien: { dong: number; so: number | null /* lượt thi không vào MT nào */; kyNang: string; band: number; viSao: string }[];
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
/** Tuần muộn nhất đã thi có điểm (không tính kỹ năng còn hẹn bù); chưa có điểm = ''. */
const tuanDaThi = (a: LuotWeb | null | undefined) => lonNhat(Object.values(a?.kn ?? {}).filter((k) => k.band !== null).map((k) => k.tuan)) ?? '';
/** Kỹ năng còn phải thi (bỏ hai nửa Writing: theo kỹ năng `writing`). */
const conThi = (a: LuotWeb) => Object.entries(a.kn).filter(([k, v]) => k !== 'writing1' && k !== 'writing2' && v.required && !v.huy);
/** Kỹ năng bắt buộc chưa có điểm nào, kể cả phần đã huỷ; kèm tuần ghi vắng muộn nhất (Writing: của hai nửa). */
const chuaDiem = (a: LuotWeb) => Object.entries(a.kn).filter(([k, v]) => k !== 'writing1' && k !== 'writing2' && v.required).flatMap(([k]) => {
  const o = [k, ...entrySkillsOf(k as any)].flatMap((x) => a.kn[x] ?? []);
  return o.some((x) => x.band !== null || x.tho !== null) ? [] : [{ k, vang: lonNhat(o.map((x) => x.vang)) }];
});
export const tuanThi = (a: LuotWeb) => lonNhat(conThi(a).map(([, v]) => v.tuan));

/** Luật 0: lý do máy tự ghi (kể cả khi có tên người bấm việc khác). */
const LY_DO_MAY = /^(dời theo|lùi theo|hoàn tác|quay lại học|nhập điểm|theo tuần final|sửa theo dshs)/i;
export const nguoiXep = (h: DongLichSu) => h.nguoi !== null && (((h.action === 'skill_week_set' || h.action === 'week_set') && !LY_DO_MAY.test(h.lyDo ?? ''))
  || ((h.action === 'created' || h.action === 'recreated') && h.lyDo !== 'Lịch MT mặc định'));
/** Tuần NGƯỜI chọn, lần cuối của từng kỹ năng (người có thể xếp mỗi kỹ năng một tuần); rỗng = máy xếp hoặc người đã bỏ lịch. */
export function tuanNguoiChon(lichSu: DongLichSu[]): Set<string> {
  const chon = new Map<string, string | null>();
  for (const h of lichSu) {
    const bo = h.nguoi !== null && h.action === 'skill_unscheduled';
    if (!bo && !nguoiXep(h)) continue;
    for (const k of (ASSESSED_SKILLS as readonly string[]).includes(h.kyNang) ? [h.kyNang] : ASSESSED_SKILLS) chon.set(k, bo ? null : docTuan(h.moi ?? ''));
  }
  return new Set([...chon.values()].filter((x): x is string => x !== null));
}

export type LoaiDoi = 'tay' | 'may' | 'chi-goc';
const coVang = (lichSu: DongLichSu[]) => lichSu.some((x) => x.action.includes('absence'));
/** Tuần đang ghi phải ĐÚNG là tuần người chọn. Gốc đúng mà tuần thi khác thì chỉ vắng mới giữ; máy kéo (đổi tuần bắt đầu, N221) thì là máy. */
export function loaiDoi(lichSu: DongLichSu[], goc: string | null, thi: string | null): LoaiDoi {
  const chon = tuanNguoiChon(lichSu), thiDung = thi === null || chon.has(thi);
  if (!chon.size) return 'may';
  /* Lệnh này đã sửa sau lần người chọn: tuần gốc hết là dấu hiệu. Tuần thi vẫn là tuần người chọn (hoặc bù vắng) → dời tay; lệnh đã đổi tuần thi → máy. */
  if (lichSu.map((x) => x.lyDo === LY_DO).lastIndexOf(true) > lichSu.map(nguoiXep).lastIndexOf(true)) return thiDung || coVang(lichSu) ? 'tay' : 'may';
  if (goc === null || chon.has(goc)) return thiDung || coVang(lichSu) ? 'tay' : 'may';
  return thi !== null && thiDung ? 'chi-goc' : 'may';
}

/** Luật 14: người đã bấm "Xoá MT" (lượt vẫn `planned`, mọi kỹ năng tắt). */
export function daXoa(luot: LuotWeb): boolean {
  const kn = Object.values(luot.kn);
  return kn.length > 0 && kn.every((k) => !k.required) && luot.lichSu.some((h) => h.lyDo === 'Xoá MT');
}

const laFt = (d: DongDshs) => /FT|REFIRE/i.test(d.lop);
/** Khoá ghép: tên không dấu + ngày sinh, trong các hồ sơ có lộ trình FT đang chạy; ngày sinh lệch thì nhận khi cùng tên, cùng lớp chỉ có một; web thiếu ngày sinh thì nhận khi web và DSHS đều chỉ có một HV tên đó. */
export function ghepHv(d: DongDshs, hoSo: HoSoHv[], dshs: DongDshs[]): HoSoHv | 'khong-thay' | 'nhieu' {
  const cungTen = hoSo.filter((h) => h.cycleId !== null && khoaTen(h.ten) === khoaTen(d.ten));
  const cungSinh = cungTen.filter((h) => h.sinh && d.sinh.includes(h.sinh));
  if (cungSinh.length) return cungSinh.length === 1 ? cungSinh[0] : 'nhieu';
  const cungLop = cungTen.filter((h) => h.lop.some((l) => khoaLop(l) === khoaLop(d.lop)));
  if (!cungLop.length && cungTen.length === 1 && !cungTen[0].sinh && dshs.filter((x) => laFt(x) && khoaTen(x.ten) === khoaTen(d.ten)).length === 1) return cungTen[0];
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
    if (coDiem(a)) {
      /* Các kỹ năng có thể thi rải nhiều tuần: lấy tuần gần DSHS nhất. HV không có lượt thi nào trong tệp mà MT đã thi xong trước tuần DSHS hơn 2 tuần: thêm giá bỏ một MT có điểm. */
      const ds = Object.values(a.kn).filter((k) => k.required && k.tuan).map((k) => soTuan(k.tuan!, t));
      return 0.3 * Math.min(...ds.map(Math.abs), 99) + (!thi.length && ds.every((d) => d < -2) ? 4 : 0);
    }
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

export function docHoSo(cn: number): HoSoHv[] {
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
  const cacCn = conn.prepare('SELECT id, code FROM branches').all() as any[], cn = cacCn.find((b) => b.code === maCn);
  if (!cn) throw badRequest(`Không có chi nhánh mã ${maCn}.`);
  /* Lượt thi ghi mã chi nhánh khác là của HV trùng tên bên đó; không ghi mã ("FT 32") thì vẫn dùng. */
  const khacCn = new Set<string>(cacCn.filter((b) => b !== cn).map((b) => b.code));
  const hoSo = docHoSo(cn.id);
  const thay = new Set<string>(), trungTen = new Set<string>();
  for (const s of conn.prepare('SELECT full_name FROM students').all() as any[]) { const k = khoaTen(s.full_name); (thay.has(k) ? trungTen : thay).add(k); }
  const kh: KeHoachSua = { homNay: mondayOf(demoToday()), hv: [], deYen: [], canXem: [], khongDien: [], daXoa: [], chuaCoLich: [] };
  const daDung = new Map<number, number>();
  for (const d of dshs) {
    if (!laFt(d)) continue;
    const xem = (cho: string, noiDung: string) => { kh.canXem.push({ dong: d.dong, cho, noiDung }); };
    const h = ghepHv(d, hoSo, dshs);
    if (typeof h === 'string') { xem('Hồ sơ', h === 'nhieu' ? 'Nhiều hồ sơ cùng tên, cùng ngày sinh' : 'Không thấy HV có lộ trình FT đang chạy'); continue; }
    if (daDung.has(h.studentId)) { xem('Hồ sơ', `Cùng một HV với dòng ${daDung.get(h.studentId)}`); continue; }
    daDung.set(h.studentId, d.dong);
    if (h.nghi) { xem('Đã nghỉ', 'HV đã dừng / lưu trữ trên web: giữ nguyên'); continue; }
    if (!h.batDau) { xem('Tuần bắt đầu', 'Lộ trình chưa có tuần bắt đầu trên web: giữ nguyên'); continue; }
    const s = tinhMotHv(d, h, luotCua(h, thi, trungTen).filter((x) => !khacCn.has(x.lop.split(/\s/)[0].toUpperCase())), kh, xem);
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
  /** Lượt thi có L / R từ tuần bắt đầu trở đi mà không vào MT nào (`nhan`: các lượt đã vào): không để mất im lặng. */
  const baoSot = (nhan: ReadonlySet<string | null>, vi: (m: string) => string) => {
    const daCo = new Set(h.luot.map((a) => tuanCoDiem(a, thi)));
    for (const [m, b] of buoi) if (m >= batDau && !nhan.has(m) && !daCo.has(m)) for (const k of LR) if (b[k] !== null) kh.khongDien.push({ dong: d.dong, so: null, kyNang: k, band: b[k]!, viSao: `thi ${tenTuan(m)}: ${vi(m)}` });
  };
  if (!oMt.length) { kh.chuaCoLich.push(d.dong); baoSot(new Set(), () => 'DSHS chưa ghi lịch MT'); return ra; }
  const oCua = new Map(oMt.map((x) => [x.tuan, x]));
  /** Tuần có hai ô DSHS nói khác nhau (kỹ năng, hết lượt): không tự chọn ô nào. */
  const noi = (x: (typeof oMt)[number]) => `${x.hetLuot}:${[...(x.kyNang ?? [])].sort()}`;
  const oLech = new Set(oMt.filter((x) => noi(x) !== noi(oCua.get(x.tuan)!)).map((x) => x.tuan));
  for (const x of oMt) if (/W\s*5/i.test(x.chu) && weekInfo(x.tuan).weekNo !== 5) xem(`MT${x.cot}`, `DSHS ghi ${x.chu.replace(/\s+/g, ' ')} nhưng tháng đó chỉ có 4 tuần: đọc là ${tenTuan(x.tuan)}`);

  const loai = new Map(luot.map((a) => [a, tuanThi(a) ? loaiDoi(a.lichSu, a.goc, tuanThi(a)) : 'may' as LoaiDoi]));
  /* MT máy xếp, chưa điểm, sắp tới mà DSHS không ghi, lại nhận tuần đã qua của một MT có điểm: MT thừa → ghép lại không có nó, để luật 8 huỷ. */
  const thua: LuotWeb[] = [], ghep = () => ghepMt([...oCua.keys()].sort(), luot.filter((a) => !thua.includes(a)), thi);
  const laThua = ({ tuan: t, luot: a }: Cap) => { const x = a && tuanThi(a); return !!t && !!x && t < homNay && x > homNay && !oCua.has(x) && !d.oLa.length && !coDiem(a) && loai.get(a) === 'may' && luot.some((b) => coDiem(b) && tuanThi(b) === t); };
  let cap = ghep();
  for (let x = cap.find(laThua); x; x = cap.find(laThua)) { thua.push(x.luot!); cap = ghep(); }
  for (const a of thua) { const i = cap.findIndex((x) => x.luot && x.luot.so > a.so); cap.splice(i < 0 ? cap.length : i, 0, { tuan: null, luot: a }); }
  const xoa = new Set(luot.filter(daXoa));
  /* Luật 0c: MT dời tay chưa điểm bị thừa → nhận tuần DSHS gần nhất, sớm hơn nó 0–4 tuần, đang ghép với MT đã xoá hoặc MT máy xếp chưa điểm. */
  for (const x of cap) {
    if (x.tuan || !x.luot || xoa.has(x.luot) || coDiem(x.luot) || loai.get(x.luot) === 'may') continue;
    const w = tuanThi(x.luot)!, xa = (y: Cap) => soTuan(w, y.tuan!);
    const cua = cap.filter((y) => y.tuan && y.luot && xa(y) >= 0 && xa(y) <= 4 && (xoa.has(y.luot) || (!coDiem(y.luot) && loai.get(y.luot) === 'may'))).sort((y, z) => xa(y) - xa(z))[0];
    if (cua) [x.tuan, cua.tuan] = [cua.tuan, null];
  }
  /* Lượt thi thật chưa thuộc MT nào có điểm → MT còn trống L / R có tuần DSHS gần nhất trước nó (≤ 3 tuần). Lượt có L / R chọn trước; lượt chỉ có Writing không lấn sang MT sớm hơn. */
  const daNhan = new Set(cap.flatMap((x) => (x.tuan && x.luot && !xoa.has(x.luot) ? that.get(x.luot) ?? [] : [])));
  const ganTruoc = (m: string, ds: Cap[]) => ds.filter((x) => x.tuan && x.tuan <= homNay && soTuan(m, x.tuan) >= 0 && soTuan(m, x.tuan) <= 3).sort((x, y) => y.tuan!.localeCompare(x.tuan!))[0];
  const thiCuaO = new Map<string, string>(), coLr = (m: string) => LR.some((k) => buoi.get(m)![k] !== null);
  /** Còn ô L / R trống, hoặc đã có đúng một điểm của lượt `m` (vừa điền từ lượt đó ở lần chạy trước). */
  const nhanDuoc = (a: LuotWeb, m: string) => LR.some((k) => { const o = a.kn[k]; return o?.band == null && o?.tho == null || o.band !== null && o.band === buoi.get(m)![k]; });
  for (const m of [...buoi.keys()].sort((x, y) => Number(coLr(y)) - Number(coLr(x)) || x.localeCompare(y))) {
    if (daNhan.has(m)) continue;
    const x = ganTruoc(m, cap.filter(({ tuan: t, luot: a }) => t && !thiCuaO.has(t) && !(a && (xoa.has(a) || that.get(a) || !nhanDuoc(a, m)))));
    if (!x || (!coLr(m) && ganTruoc(m, cap)!.tuan! > x.tuan!)) continue;
    thiCuaO.set(x.tuan!, m);
  }

  /** MT dời tay về tuần DSHS để nhường tuần cho MT thiếu (luật 7). */
  const ve = new Set<LuotWeb>();
  /** Tuần đã có MT đứng yên (dời tay, có điểm, đang bù vắng, chưa huỷ được, hoặc trong `ketTuan`): không xếp MT khác vào (N130). */
  const ban = new Set<string | null>();
  /** MT phải giữ nguyên trên web: tuần DSHS của nó đã có MT khác, hoặc có hai ô nói khác nhau. */
  const ketTuan = new Set(cap.flatMap(({ tuan, luot: a }) => (a && !xoa.has(a) && oLech.has(tuan!) ? [a] : [])));
  /** Chưa điểm, tuần gốc muộn hơn DSHS khoảng một năm: gõ nhầm năm, không phải dời tay. */
  const nhamNam = (a: LuotWeb, t: string | null) => !!t && !!a.goc && !coDiem(a) && Math.abs(soTuan(a.goc, t) - 52) <= 1;
  /** Luật 0a, 0b: MT dời tay chỉ được giữ khi DSHS (không ghi thì tuần trên web) là tuần này hoặc đã qua; từ tuần sau thì theo DSHS như MT máy xếp. */
  const giuTay = (a: LuotWeb, t: string | null) => !ve.has(a) && !nhamNam(a, t) && loai.get(a) !== 'may' && (t ?? tuanThi(a)!) <= homNay;
  /** Tuần thi mới khi chỉ giữ các kỹ năng `kn` (null = tất cả). `giu`: kỹ năng còn phải thi; `hoi`: kỹ năng xếp lại từ đầu (dấu vắng ghi đúng tuần mới thì để nguyên). */
  const xepThi = (a: LuotWeb, t: string, kn: string[] | null) => {
    const diem = coDiem(a), e = thiCuaO.get(t) ?? null;
    const con = conThi(a).filter(([k, v]) => !kn || kn.includes(k) || v.band !== null);
    // luật 3, "Giữ tuần bù": báo vắng đúng tuần DSHS, đang bù tuần muộn hơn → đứng ngoài mọi phép so dưới đây
    const bu = diem || t < homNay ? [] : con.filter(([k, v]) => v.tuan && v.tuan > t && chuaDiem(a).some((x) => x.k === k && x.vang === t)).map(([k]) => k);
    const giu = con.filter(([k]) => !bu.includes(k)).map(([, v]) => v.tuan), dang = lonNhat(giu);
    const vang = !!dang && dang >= homNay && soTuan(dang, t) <= 8 && coVang(a.lichSu), yen = diem || (vang && t < homNay && !ve.has(a));
    let [thiMoi, viSao] = diem ? [dang, 'đã có điểm: giữ tuần thi'] : t >= homNay ? [t, 'chưa thi: theo DSHS'] : vang ? ve.has(a) ? [t, 'nhường tuần cho MT thiếu: theo DSHS'] : [dang, 'vắng, đang xếp bù: giữ tuần thi']
      : e ? [e, 'theo lượt thi thật (pisa_students)'] : [t, 'đã qua: theo DSHS'];
    if (!yen && thiMoi !== dang && ban.has(thiMoi!)) [thiMoi, viSao] = [t, 'đã qua: theo DSHS'];   // N130
    const hoi = !yen && thiMoi! >= homNay && thiMoi !== dang ? chuaDiem(a).filter((x) => !bu.includes(x.k) && (!kn || kn.includes(x.k)) && (!x.vang || x.vang < thiMoi!)).map((x) => x.k) : [];
    if (!giu.length && !hoi.length) thiMoi = dang;   // mọi phần thi đã huỷ, tuần đã qua: chỉ sửa tuần gốc
    if (bu.length) viSao += ', phần đang bù vì vắng giữ tuần bù';
    /** Tuần của các kỹ năng đứng yên vì đang bù vắng (luật 3, 4). */
    const tuanBu = yen ? giu : bu.map((k) => a.kn[k].tuan);
    return { dang, tuanBu, thiMoi, thi: lonNhat([thiMoi, ...bu.map((k) => a.kn[k].tuan)]), bu, viSao, hoi, yen, xep: !yen && (thiMoi !== dang || ((!!kn || thiMoi! >= homNay) && giu.some((x) => x !== thiMoi))) };
  };
  /** Luật 10: DSHS ghi kỹ năng thì chỉ xếp kỹ năng ấy; web không xếp kỹ năng đó cho HV (`saiKn`) thì giữ các kỹ năng đang có. */
  const xepMt = (a: LuotWeb, t: string) => {
    const kn = oCua.get(t)!.kyNang, x = xepThi(a, t, kn);
    if (kn?.some((k) => !a.kn[k]?.required || (a.kn[k].huy && !x.hoi.includes(k)))) return { ...xepThi(a, t, null), kyNang: null, saiKn: kn };
    return { ...x, kyNang: kn && conThi(a).every(([k, v]) => kn.includes(k) || v.band !== null) ? null : kn, saiKn: null };
  };
  /** Các tuần MT đang chiếm trên web: tuần thi, và từ tuần này thì mọi tuần còn kỹ năng (như bộ lọc tuần bận của web). */
  const chiem = (a: LuotWeb) => [tuanThi(a), ...conThi(a).map(([, v]) => v.tuan).filter((w) => w && w >= homNay)];
  /** Luật 7: các MT dời tay phải về tuần DSHS của mình thì tuần `t` mới trống, kể cả MT đang chiếm tuần nó về; null = có MT không dời được (đã có điểm, đang bù vắng, DSHS không ghi hay ghi hết lượt). */
  const traVe = (t: string, ds = new Set<LuotWeb>()): Set<LuotWeb> | null => {
    if (ban.has(t)) return null;
    for (const { tuan, luot: a } of cap) {
      if (!a || xoa.has(a) || ds.has(a) || !giuTay(a, tuan) || !chiem(a).includes(t)) continue;
      ds.add(a);
      if (!tuan || oCua.get(tuan)!.hetLuot || !traVe(tuan, ds)) return null;
    }
    return ds;
  };
  /* Một MT bị giữ lại thì chiếm luôn tuần nó đang đứng, có thể chặn MT khác: lặp tới khi không còn MT nào bị giữ thêm. */
  for (let truoc = -1; truoc !== ketTuan.size;) {
    truoc = ketTuan.size; ve.clear(); ban.clear();
    const conXep = cap.flatMap(({ tuan: t, luot: a }) => (a && !xoa.has(a) && !coDiem(a) && !ketTuan.has(a) && t && !oCua.get(t)!.hetLuot ? [{ a, t }] : []));
    for (const { tuan, luot: a } of cap) if (a && !xoa.has(a) && (coDiem(a) || ketTuan.has(a) || (!tuan && d.oLa.length))) for (const w of chiem(a)) ban.add(w);
    for (const { a, t } of conXep) if (t >= homNay || !giuTay(a, t)) for (const w of xepMt(a, t).tuanBu) ban.add(w);
    for (const [i, x] of cap.entries()) {
      if (x.luot || (!oLech.has(x.tuan!) && oCua.get(x.tuan!)!.hetLuot)) continue;
      const ds = oLech.has(x.tuan!) || tuanDaThi(cap.slice(0, i).filter((y) => !y.luot || !xoa.has(y.luot)).at(-1)?.luot) >= x.tuan! ? null : traVe(x.tuan!);   // MT trước đã thi muộn hơn thì cũng không thêm
      if (!ds) break;   // MT này chưa thêm được thì các MT thiếu sau cũng chờ: không dời thêm MT nào
      for (const a of ds) ve.add(a);
    }
    for (const { tuan, luot: a } of cap) if (a && !xoa.has(a) && giuTay(a, tuan)) for (const w of chiem(a)) ban.add(w);
    for (const { a, t } of conXep) {
      const x = giuTay(a, t) ? null : xepMt(a, t);
      if (x && !x.yen && x.thiMoi !== x.dang && ban.has(x.thiMoi)) ketTuan.add(a);
    }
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
  const sau: { luot: LuotWeb | null; so: number; dshs: string | null; goc: string | null; thi: string | null; kyNang: string[] | null; hoi: string[]; lay: string | null }[] = [];
  const doi = (a: LuotWeb, so: number, o: { goc?: string | null; thi?: string | null; thiKn?: string | null; bu?: string[]; kyNang?: string[] | null; hoi?: string[]; xep?: boolean; viSao?: string }) => {
    const x: DoiMt = { attemptId: a.id, soCu: a.so, soMoi: so, gocCu: a.goc, gocMoi: o.goc === undefined ? a.goc : o.goc, thiCu: tuanThi(a), thiMoi: o.thi === undefined ? tuanThi(a) : o.thi, thiKn: o.thiKn ?? null, bu: o.bu ?? [], kyNang: o.kyNang ?? null, hoi: o.hoi ?? [], xep: !!o.xep, viSao: o.viSao ?? 'dồn số' };
    if (x.soCu !== so || x.gocCu !== x.gocMoi || x.kyNang || x.xep) ra.doi.push(x);
  };

  let thieu = false;   // một MT chưa thêm được thì các MT thiếu sau nó cũng chưa thêm: thêm vào là lệch thứ tự với DSHS
  for (const { tuan: t, luot: a } of cap) {
    if (a && xoa.has(a)) { kh.daXoa.push({ dong: d.dong, attemptId: a.id, dshs: t }); doi(a, datSo(a), {}); continue; }   // luật 14
    const o = t ? oCua.get(t)! : null, e = t ? thiCuaO.get(t) ?? null : null;
    const lech = t !== null && oLech.has(t) ? `DSHS có hai ô cùng ${tenTuan(t)} ghi khác nhau (${oMt.filter((x) => x.tuan === t).map((x) => x.chu.replace(/\s+/g, ' ')).join(' · ')})` : null;
    if (!a) {   // luật 7, 9
      if (lech && !thieu) { xem('Thiếu MT', `${lech}: chưa thêm`); thieu = true; continue; }
      if (!lech && o!.hetLuot) continue;
      if (thieu) { xem('Thiếu MT', `DSHS có MT ${tenTuan(t)} mà web thiếu, nhưng một MT trước đó chưa thêm được: chưa thêm`); continue; }
      let thiMoi = e ?? t!;
      if (ban.has(thiMoi)) {
        if (ban.has(t!)) { xem('Thiếu MT', `DSHS có MT ${tenTuan(t)} mà web thiếu, nhưng tuần đó đã có MT khác: chưa thêm`); thieu = true; continue; }
        thiMoi = t!;
      }
      const tr = sau.at(-1), daThi = tuanDaThi(tr?.luot);
      if (daThi >= thiMoi) { xem('Thiếu MT', `DSHS có MT ${tenTuan(t)} mà web thiếu, nhưng MT${tr!.so} đã thi ${tenTuan(daThi)}: chưa thêm`); thieu = true; continue; }
      const so = datSo(null);
      ra.them.push({ so, goc: t!, thi: thiMoi, kyNang: o!.kyNang });
      sau.push({ luot: null, so, dshs: t, goc: t, thi: thiMoi, kyNang: o!.kyNang, hoi: [], lay: thiMoi === t ? e : thiMoi });
      continue;
    }
    const ten = `MT${a.so}`, dangThi = tuanThi(a), diem = coDiem(a), lay = that.get(a) ?? e;
    const luu = (so: number, goc: string | null, thiMoi: string | null, kyNang: string[] | null = null, hoi: string[] = []) => { sau.push({ luot: a, so, dshs: t, goc, thi: thiMoi, kyNang, hoi, lay }); };
    const nhamMt = () => { const luc = that.get(a) ?? dangThi; if (t && diem && luc && (soTuan(t, luc) > 4 || soTuan(t, homNay) >= 2)) xem(ten, `Đã có điểm (thi ${tenTuan(luc)}) nhưng DSHS xếp MT này ${tenTuan(t)}: có thể điểm nhập nhầm MT`); };
    if (lech) { const so = datSo(a); xem(ten, `${lech}: giữ nguyên ${ten}`); doi(a, so, {}); luu(so, a.goc, dangThi); continue; }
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
      if (diem || (!t && dangThi && d.oLa.length)) luu(so, a.goc, dangThi);
      continue;
    }
    const so = datSo(a);
    const x = xepMt(a, t), kyNang = x.kyNang;
    if (x.saiKn) xem(ten, `DSHS chỉ ghi ${x.saiKn.join(' + ')} nhưng web không xếp kỹ năng đó cho HV: giữ các kỹ năng đang có`);
    if (ketTuan.has(a)) { xem(ten, `DSHS ghi ${tenTuan(t)} nhưng tuần đó đã có MT khác: giữ nguyên ${ten} ở ${tenTuan(dangThi)}`); doi(a, so, {}); luu(so, a.goc, dangThi); continue; }
    doi(a, so, { goc: t, thi: x.thi, thiKn: x.thiMoi, bu: x.bu, kyNang, hoi: x.hoi, xep: x.xep, viSao: x.viSao });   // có điểm / đang bù: tuần từng kỹ năng đứng yên
    nhamMt();
    luu(so, t, x.thi, kyNang, x.hoi);
  }
  for (let i = 1; i < sau.length; i++) {
    const [p, q] = [sau[i - 1], sau[i]];
    if (p.thi && q.thi && q.thi <= p.thi) xem('Thứ tự MT', `MT${p.so} thi ${tenTuan(p.thi)}, MT${q.so} thi ${tenTuan(q.thi)}`);
  }

  // Luật 15
  const nhan = new Map<string, number>();
  for (const x of sau) if (x.lay) nhan.set(x.lay, (nhan.get(x.lay) ?? 0) + 1);
  /** Tuần các kỹ năng của một MT sau khi sửa. */
  const tuanKn = (x: (typeof sau)[number]) => {
    const s = x.luot && ra.doi.find((y) => y.attemptId === x.luot!.id && y.xep);
    return new Map<string, string | null>((x.luot ? conThi(x.luot).map(([k]) => k) : [...LR]).concat(x.hoi)
      .map((k) => [k, !x.luot ? x.thi : s && !s.bu.includes(k) ? s.thiKn : x.luot.kn[k].tuan]));
  };
  const homNayBan = new Set(sau.filter((x) => [...tuanKn(x).values()].includes(homNay)));
  for (const x of sau) for (const k of x.lay ? LR : []) {
    const band = buoi.get(x.lay!)![k], o = x.luot?.kn[k];
    if (band === null || (o && (o.band !== null || o.tho !== null))) continue;
    const viSao = (x.kyNang && !x.kyNang.includes(k)) || (x.luot && !o?.required) ? 'kỹ năng HV không học'
      : o?.huy && !x.hoi.includes(k) ? 'phần thi đã huỷ trên web'
      : o?.vang && x.lay! <= o.vang ? 'GV ghi vắng đúng tuần đó hoặc sau đó'
      : band === 0 ? 'điểm 0, HV mở bài nhưng không làm'
      : ![x.goc, x.thi].some((y) => y && Math.abs(soTuan(x.lay!, y)) <= 3) ? 'tuần thi thật cách tuần MT hơn 3 tuần'
      : nhan.get(x.lay!)! > 1 ? 'một lượt thi, hai MT cùng nhận' : null;
    if (viSao) kh.khongDien.push({ dong: d.dong, so: x.so, kyNang: k, band, viSao });
    else {
      const dang = tuanKn(x).get(k) ?? null;   // NHAP-DIEM-a: như GV nhập điểm sớm; tuần này đã có MT khác thì giữ (N130)
      const ve = !!dang && dang > homNay && [...homNayBan].every((y) => y === x);
      if (ve) homNayBan.add(x);
      ra.dien.push({ attemptId: x.luot?.id ?? null, so: x.so, kyNang: k, band, tuan: x.lay!, tuCu: ve ? dang : null });
    }
  }
  baoSot(new Set(sau.map((x) => x.lay)), (m) => {
    const x = ganTruoc(m, cap);
    return !x ? 'không có MT nào trong 3 tuần trước đó' : !x.luot ? `MT ${tenTuan(x.tuan)} chưa có trên web` : xoa.has(x.luot) ? `MT${x.luot.so} gần nhất đã xoá trên web` : 'MT gần nhất đã có điểm hoặc lượt thi khác';
  });
  return ra;
}

// ---------------------------------------------------------------- ghi

const GHI_CHU_DIEN = 'Điền từ pisa_students';
const CO_DIEM = '(band IS NOT NULL OR raw_score IS NOT NULL)';
/** Cột được đổi ở MT để yên: số MT, giờ sửa, cờ ô chờ điểm (tính ra). */
const COT_TU_DO = ['attempt_no', 'updated_at', 'o_cho_tu'];

/**
 * Ghi các HV có trong cả bản duyệt lẫn bản tính lại NGAY TRONG giao dịch, với dấu vân tay lịch bằng nhau; ghi theo bản tính lại (GV vừa nhập điểm thì giữ điểm GV).
 * Kiểm cuối sai → ném lỗi, trả lại hết.
 */
export function ghiSuaLichMt(tinh: () => KeHoachSua, duyet: KeHoachSua): { daSua: number; boQua: { dong: number; viSao: string }[] } {
  const conn = db();
  const hang = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const diemCo = () => new Map(hang(`SELECT * FROM assessment_scores WHERE ${CO_DIEM}`).map((r) => [r.id as number, JSON.stringify(r)]));
  return tx(() => {
    const moi = tinh();
    const boQua: { dong: number; viSao: string }[] = [];
    const daDuyet = new Map(duyet.hv.map((h) => [h.studentId, h.dau])), conLai = new Set(moi.hv.map((h) => h.studentId));
    const lam = moi.hv.filter((h) => {
      const dau = daDuyet.get(h.studentId);
      if (dau !== h.dau) boQua.push({ dong: h.dong, viSao: dau === undefined ? 'Chưa có trong bản duyệt' : 'Lịch MT, lớp hoặc tuần bắt đầu đã đổi sau bản duyệt' });
      return dau === h.dau;
    });
    for (const h of duyet.hv) if (!conLai.has(h.studentId)) boQua.push({ dong: h.dong, viSao: 'Không còn gì để sửa' });

    const yen = JSON.stringify([...moi.deYen, ...moi.daXoa].map((x) => x.attemptId));
    /** MT để yên: `lượt[:kỹ năng]` → nguyên dòng. */
    const chupYen = () => new Map<string, any>([
      ...hang(`SELECT * FROM assessment_attempts WHERE id IN (${DS_JSON})`, yen).map((r): [string, any] => [`${r.id}`, r]),
      ...hang(`SELECT * FROM attempt_skills WHERE attempt_id IN (${DS_JSON})`, yen).map((r): [string, any] => [`${r.attempt_id}:lich:${r.skill}`, r]),
      ...hang(`SELECT * FROM assessment_scores WHERE attempt_id IN (${DS_JSON})`, yen).map((r): [string, any] => [`${r.attempt_id}:diem:${r.skill}`, r])]);
    const diemCu = diemCo(), yenCu = chupYen();
    const chuyen = new Set(lam.flatMap((h) => h.dien.filter((x) => x.tuCu).map((x) => `${x.attemptId}`)));
    const daDien = new Set<string>(), donSo = new Set(lam.flatMap((h) => h.doi.filter((x) => x.soMoi !== x.soCu).map((x) => `${x.attemptId}`)));
    for (const h of lam) ghiMotHv(h, daDien);

    // Kiểm cuối
    const diemMoi = diemCo();
    for (const [id, r] of diemCu) if (diemMoi.get(id) !== r) throw new Error(`Kiểm cuối: điểm đã có bị đổi (ô ${id}).`);
    if (diemMoi.size !== diemCu.size + daDien.size) throw new Error(`Kiểm cuối: thêm ${diemMoi.size - diemCu.size} ô điểm, đáng ra ${daDien.size}.`);
    const yenMoi = chupYen();
    for (const k of new Set([...yenCu.keys(), ...yenMoi.keys()])) {
      const [a, , kn] = k.split(':');
      if (kn && daDien.has(`${a}:${kn}`)) continue;
      const bo = new Set(!kn && (donSo.has(a) || LR.some((x) => daDien.has(`${a}:${x}`))) ? [...COT_TU_DO, 'status', 'kck_at_attempt', ...(chuyen.has(a) ? ['planned_period_id', 'lich_su'] : [])] : COT_TU_DO);
      const gon = (r: any) => JSON.stringify(r, (c, v) => (bo.has(c) ? undefined : v));
      if (gon(yenCu.get(k)) !== gon(yenMoi.get(k))) throw new Error(`Kiểm cuối: MT để yên bị đổi (${k}).`);
    }
    const daLam = new Set(lam.map((h) => h.studentId));
    const sot = lam.length ? tinh().hv.filter((h) => daLam.has(h.studentId)) : [];
    if (sot.length) throw new Error(`Kiểm cuối: ghi xong vẫn chưa hết chỗ cần sửa ở dòng ${sot.map((h) => h.dong).join(', ')}.`);
    return { daSua: lam.length, boQua };
  });
}

function ghiMotHv(h: SuaHv, daDien: Set<string>): void {
  const conn = db(), homNay = demoToday();
  const hang = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const mot = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const chay = (sql: string, ...a: unknown[]) => conn.prepare(sql).run(...a);
  const ma = (t: string | null) => (t ? weekInfo(t).code : null);
  const chup = () => ({ start_period_id: mot('SELECT start_period_id x FROM learning_cycles WHERE id = ?', h.cycleId).x, mt: hang(`SELECT a.id, a.attempt_no so, a.status, g.code goc, p.code thi FROM assessment_attempts a
      LEFT JOIN report_periods g ON g.id = a.tuan_goc_id LEFT JOIN report_periods p ON p.id = a.planned_period_id WHERE a.cycle_id = ? AND a.kind = 'mock' ORDER BY a.attempt_no`, h.cycleId) });
  const truoc = chup();
  const daXep: number[] = [], xepLai: number[] = [];

  if (h.batDau) {
    chay('UPDATE learning_cycles SET start_period_id = ? WHERE id = ?', ensurePeriod(h.batDau.moi).id, h.cycleId);
    addJourney({ studentId: h.studentId, cycleId: h.cycleId, eventType: 'cycle_start', eventDate: homNay, title: 'Đổi tuần bắt đầu học',
      detail: `${LY_DO}: ${ma(h.batDau.cu)} → ${ma(h.batDau.moi)}`, refTable: 'learning_cycles', refId: h.cycleId });
  }
  for (const x of h.huy) thanHuyLuot(HE_THONG, mot('SELECT * FROM assessment_attempts WHERE id = ?', x.attemptId), LY_DO, heQuaHuyLuot(x.attemptId));
  /* Số chỉ tăng: từ lớn về nhỏ thì không đụng UNIQUE (cycle_id, attempt_no). */
  for (const x of [...h.doi].sort((a, b) => b.soMoi - a.soMoi)) if (x.soMoi !== x.soCu) {
    chay('UPDATE assessment_attempts SET attempt_no = ?, updated_at = ? WHERE id = ?', x.soMoi, nowIso(), x.attemptId);
    chay('UPDATE case_milestones SET attempt_no = ? WHERE attempt_id = ?', x.soMoi, x.attemptId);   // bản chép: tên Case, "đến MT{n}"
  }

  /** Luật 10: tắt kỹ năng DSHS không ghi, trừ kỹ năng đã có điểm. */
  const chiThi = (id: number, kyNang: string[]) => {
    for (const k of hang(`UPDATE attempt_skills SET required = 0, scope_reason = ?, scope_by = NULL, scope_at = ?, updated_at = ? WHERE attempt_id = ? AND required = 1 AND skill NOT IN (${DS_JSON})
        AND NOT EXISTS (SELECT 1 FROM assessment_scores s WHERE s.attempt_id = attempt_skills.attempt_id AND s.skill LIKE attempt_skills.skill || '%' AND ${CO_DIEM}) RETURNING skill`, LY_DO, nowIso(), nowIso(), id, JSON.stringify(kyNang))) {
      logSchedule(id, { action: 'skill_skipped', field: k.skill, oldValue: 'required', newValue: 'skipped', reason: LY_DO, actor: null });
    }
  };
  for (const x of h.doi) {
    if (x.gocMoi !== x.gocCu) chay('UPDATE assessment_attempts SET tuan_goc_id = ?, updated_at = ? WHERE id = ?', ensurePeriod(x.gocMoi!).id, nowIso(), x.attemptId);
    if (x.kyNang) chiThi(x.attemptId, x.kyNang);
    if (x.xep) {
      const ky = ensurePeriod(x.thiKn!).id;
      for (const k of hang(`SELECT id, skill, sit_status, planned_period_id ky, EXISTS (SELECT 1 FROM assessment_scores s WHERE s.attempt_id = attempt_skills.attempt_id AND s.skill LIKE attempt_skills.skill || '%' AND ${CO_DIEM}) diem
          FROM attempt_skills WHERE attempt_id = ? AND required = 1`, x.attemptId)) {
        if (x.bu.includes(k.skill)) continue;
        const hoi = x.hoi.includes(k.skill);
        if (!hoi && k.sit_status === 'cancelled') continue;
        const tt = hoi || (k.sit_status === 'sat' && !k.diem && k.ky !== ky && x.thiKn! >= mondayOf(homNay)) ? 'scheduled' : k.sit_status;
        chay(`UPDATE attempt_skills SET planned_period_id = ?, plan_source = 'manual', sit_status = ?${hoi ? ', huy_vang = 0, absent_from_no_show = 0, absence_move_count = 0' : ''}, updated_at = ? WHERE id = ?`, ky, tt, nowIso(), k.id);
        if (hoi) {   // như `setSkillWeek`: xếp lại từ đầu thì dấu vắng, thẻ dời của lịch cũ hết nghĩa
          chay(`UPDATE assessment_scores SET no_show_period_id = NULL, no_show_by = NULL, no_show_at = NULL, no_show_late = 0, no_show_settled_at = NULL, no_show_cu = 0
              WHERE attempt_id = ? AND skill IN (${DS_JSON}) AND (no_show_period_id IS NOT NULL OR no_show_at IS NOT NULL)`, x.attemptId, JSON.stringify(entrySkillsOf(k.skill)));
          rutDeNghiDoi(x.attemptId, k.skill);
        }
        if (tt !== k.sit_status) { logSchedule(x.attemptId, { action: 'skill_sit_status', field: k.skill, oldValue: k.sit_status, newValue: tt, reason: LY_DO, actor: null }); xepLai.push(x.attemptId); }
      }
      chay(`UPDATE assessment_attempts SET plan_source = 'manual' WHERE id = ?`, x.attemptId);
    }
    if (x.xep || x.kyNang) {   // tuần của lượt = tuần muộn nhất của kỹ năng còn thi
      if (x.thiMoi) chay('UPDATE assessment_attempts SET planned_period_id = ?, updated_at = ? WHERE id = ?', ensurePeriod(x.thiMoi).id, nowIso(), x.attemptId);
      daXep.push(x.attemptId);
    }
    const [cu, sau] = x.xep && x.thiCu !== x.thiMoi ? [x.thiCu, x.thiMoi] : x.gocCu !== x.gocMoi ? [x.gocCu, x.gocMoi] : [null, null];
    logSchedule(x.attemptId, { action: 'week_set', field: 'planned_period', oldValue: ma(cu), newValue: ma(sau), reason: LY_DO, actor: null });
  }

  const idCuaSo = new Map<number, number>();
  if (h.them.length) {
    const em = mot(`SELECT s.student_code ma, c.target_score target, (SELECT e.class_id FROM enrollments e WHERE e.student_id = s.id AND e.status = 'active' ORDER BY e.id DESC LIMIT 1) lop
        FROM students s JOIN learning_cycles c ON c.student_id = s.id WHERE c.id = ?`, h.cycleId);
    for (const x of h.them) {
      const ky = mot('SELECT * FROM report_periods WHERE id = ?', ensurePeriod(x.thi).id);
      const cu = mot('SELECT * FROM assessment_attempts WHERE cycle_id = ? AND attempt_no = ?', h.cycleId, x.so);
      if (cu && cu.status !== 'cancelled') throw new Error(`Dòng ${h.dong}: MT${x.so} đã có.`);
      let id: number = cu?.id;
      if (cu) hoiSinhLuot(HE_THONG, cu, { classId: em.lop, period: ky, targetScore: em.target, note: null, studentCode: em.ma });
      else {
        id = Number(chay(`INSERT INTO assessment_attempts (cycle_id, student_id, attempt_no, kind, class_id, planned_period_id, plan_source, status, target_at_attempt, created_by, created_at, lich_su)
            VALUES (?, ?, ?, 'mock', ?, ?, 'manual', 'planned', ?, NULL, ?, ?)`, h.cycleId, h.studentId, x.so, em.lop, ky.id, em.target, nowIso(), laMtCu(ky.week_end, homNay) ? 1 : 0).lastInsertRowid);
        ensureSkillRows(id);
        logSchedule(id, { action: 'created', field: 'planned_period', newValue: ky.code, reason: LY_DO, actor: null });
        addJourney({ studentId: h.studentId, eventType: 'mock_scheduled', eventDate: ky.week_start, title: `Lên kế hoạch MT${x.so} · ${ky.code}`, refTable: 'assessment_attempts', refId: id });
      }
      chay('UPDATE assessment_attempts SET tuan_goc_id = ? WHERE id = ?', ensurePeriod(x.goc).id, id);
      /* HV không đăng ký kỹ năng DSHS ghi thì giữ các kỹ năng HV có: không để MT rỗng. */
      if (x.kyNang && hang(`SELECT 1 FROM attempt_skills WHERE attempt_id = ? AND required = 1 AND skill IN (${DS_JSON})`, id, JSON.stringify(x.kyNang)).length === x.kyNang.length) chiThi(id, x.kyNang);
      idCuaSo.set(x.so, id); daXep.push(id);
    }
  }
  for (const id of daXep) tinhLaiMtCu(id, homNay);
  capNhatConOCho(daXep);
  for (const id of new Set(xepLai)) refreshOutcome(HE_THONG, id);   // như `setSkillWeek`: đợt chờ điểm lại

  const dienCua = new Map<number, DienDiem[]>();
  for (const x of h.dien) { const id = x.attemptId ?? idCuaSo.get(x.so)!; dienCua.set(id, [...(dienCua.get(id) ?? []), x]); }
  /** Tuần thi của MT cần xét lại kết quả: vừa điền điểm, hoặc đã có điểm mà đổi số (kỳ vọng theo số MT). */
  const xet = new Map<number, string>();
  for (const x of h.doi) if (x.soMoi !== x.soCu && x.thiMoi && mot(`SELECT 1 FROM assessment_scores WHERE attempt_id = ? AND ${CO_DIEM}`, x.attemptId)) xet.set(x.attemptId, x.thiMoi);
  for (const [id, ds] of dienCua) {
    const xong = ds.filter((x) => dienMotO(id, x));
    if (!xong.length) continue;
    for (const x of xong) daDien.add(`${id}:${x.kyNang}`);
    capNhatConOCho([id]);
    xet.set(id, ds[0].tuan);
  }
  for (const [id, tuan] of xet) {
    /* Luật 15: thi trong 4 tuần gần đây thì như GV nhập (Case, việc, chuông); cũ hơn chỉ có điểm và trạng thái lượt. */
    if (trongCuaSoCase(addDays(tuan, 6), homNay)) { refreshOutcome(HE_THONG, id); continue; }
    chay('UPDATE assessment_attempts SET status = ?, updated_at = ? WHERE id = ?', resultOf(mot('SELECT * FROM assessment_attempts WHERE id = ?', id)).complete ? 'done' : 'planned', nowIso(), id);
    lamMoiDiemBanChup(conn, [id]);
  }
  writeAudit({ actorUserId: null, action: 'cycle.update', entityType: 'learning_cycle', entityId: h.cycleId, before: truoc, after: { ...chup(), _nguon: LY_DO } });
}

/** Điền một ô còn trống; ô vừa có điểm hoặc HV không thi kỹ năng đó → không ghi, trả false. */
function dienMotO(id: number, x: DienDiem): boolean {
  const conn = db();
  const lich = conn.prepare(`SELECT k.id, k.skill, k.sit_status, p.week_start FROM attempt_skills k LEFT JOIN report_periods p ON p.id = k.planned_period_id
      WHERE k.attempt_id = ? AND k.skill = ? AND k.required = 1 AND k.sit_status != 'cancelled'`).get(id, x.kyNang) as any;
  if (!lich) return false;
  const before = (conn.prepare('SELECT * FROM assessment_scores WHERE attempt_id = ? AND skill = ?').get(id, x.kyNang) as any) ?? null;
  const after = conn.prepare(`INSERT INTO assessment_scores (attempt_id, skill, band, entered_by, entered_at, nhap_dau_ngay, note) VALUES (?, ?, ?, NULL, ?, ?, ?)
      ON CONFLICT (attempt_id, skill) DO UPDATE SET band = excluded.band, entered_by = NULL, entered_at = excluded.entered_at, nhap_dau_ngay = excluded.nhap_dau_ngay, note = excluded.note,
        no_show_period_id = NULL, no_show_by = NULL, no_show_at = NULL, no_show_late = 0, no_show_settled_at = NULL, no_show_cu = 0
      WHERE band IS NULL AND raw_score IS NULL RETURNING *`).all(id, x.kyNang, x.band, nowIso(), demoToday(), GHI_CHU_DIEN)[0] as any;
  if (!after) return false;
  if (lich.week_start > mondayOf(demoToday())) {
    const a = conn.prepare('SELECT id, class_id, student_id, tuan_goc_id FROM assessment_attempts WHERE id = ?').get(id) as any;
    const kq = doiVeTuanNayNeuChua(HE_THONG, a, lich, demoToday())?.();
    if (!kq?.tuan !== !x.tuCu) throw new Error(`Kiểm cuối: ${x.kyNang} của MT${x.so} (lượt ${id}) chuyển tuần khác bản xem trước.`);
    conn.prepare('UPDATE assessment_attempts SET tuan_goc_id = ? WHERE id = ?').run(a.tuan_goc_id, id);   // cả lượt về tuần này thì hàm trên kéo cả tuần gốc; tuần gốc = DSHS
  }
  dongBanCat(conn, id, x.kyNang, 'Đã nhập điểm mới');
  writeAudit({ actorUserId: null, action: 'score.edit', entityType: 'assessment_attempt', entityId: id, entityLabel: x.kyNang, before, after });
  if (lich.sit_status === 'scheduled') {
    conn.prepare(`UPDATE attempt_skills SET sit_status = 'sat', updated_at = ? WHERE id = ?`).run(nowIso(), lich.id);
    logSchedule(id, { action: 'skill_sit_status', field: x.kyNang, oldValue: 'scheduled', newValue: 'sat', reason: 'Suy từ việc đã có điểm', actor: null });
  }
  return true;
}
