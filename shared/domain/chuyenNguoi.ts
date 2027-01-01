/** Đợt 77e (N585 ý 10): hộp chuyển HV, lớp, việc của một người. Lựa chọn trên hộp → ai nhận gì; máy chủ kiểm lại hết (`chiaNghi.ts`). */
import { gopViecSeGiao, type ViecSeGiao } from './viecSeGiao.ts';

/** `hv`: [HV, TVV nhận] · `phan`: [lớp, 'gvcn' hoặc môn, GV nhận] · `viec`: người nhận việc không theo HV, lớp nào. */
export type Chia = { hv: [number, number][]; phan: [number, string, number][]; viec: number | null; /** HV, phần (`lớp|ô`) đang hiện trên hộp lúc lưu: người nghỉ vừa nhận thêm thì máy chủ chưa lưu. */ xem?: { hv: number[]; phan: string[] } };
export type HvChuyen = { id: number; ten: string; cn: number | null };
export type LopHvChuyen = { id: number | null; code: string | null; em: HvChuyen[] };
/** `kn`: kỹ năng khai ở hồ sơ dạy được phần này; GVCN thì trống. */
export type PhanChuyen = { khoa: string; nhan: string; kn: string[] };
export type LopGvChuyen = { id: number; code: string; cn: number | null; o: PhanChuyen[]; /** Ai đang dạy môn nào đó ở lớp (trừ người này); null = lớp không chia môn. */ dangDay: number[] | null };
export type DongViecChuyen = { nhan: string; so: number; /** Đang quá hạn. */ tre?: number; /** Việc không theo HV, lớp nào: chọn được người nhận. */ rieng?: boolean; den: { ai: string; so: number }[] };
/** `casePa` (Đợt 66b): Case, PA đang giữ, có thể không nằm ở Công việc nên không tính vào `tong`. `theoHv`: [HV, số việc đang giữ của HV]. */
export type ViecChuyen = { tong: number; loai: DongViecChuyen[]; casePa: DongViecChuyen[]; theoHv: [number, number][] };
/** Một nhóm việc đang giữ, đọc một lần lúc mở hộp. `cho`: chỗ quyết người nhận: `h:HV`, `p:lớp|ô`, `v:chi nhánh` (việc riêng); `san`: ai nhận khi chỗ đó để trống ('' = ở lại người cũ). */
export type ViecGiu = { nhan: string; so: number; tre: number; cho: string[]; san: string; /** Đã chọn người ở chỗ đó thì vẫn chỉ biết chung, không ghi tên. */ chung?: string; /** Đợt 79c: chỗ `cho` để trống thì người chọn ở chỗ này nhận, rồi mới tới `san`. */ du?: string };
/** `doi`: việc BPXL, Admin khi lớp có phần đổi GV; `banGiao`: khi có GV mới. */
export type LopSeGiao = { lop: number; /** Chi nhánh có một Admin nên biết chắc ai. */ motAdmin: boolean; doi: ViecSeGiao[]; banGiao: ViecSeGiao[] };
export type XemChuyen = {
  id: number; ten: string; vai: string[]; chiNhanh: string[]; /** Xoá: vì sao chưa xoá được. */ chan: string | null;
  lopHv: LopHvChuyen[]; tvv: { id: number; ten: string; cn: (number | null)[]; hv: number }[];
  lopGv: LopGvChuyen[]; gv: { id: number; ten: string; cn: number; lop: number; kn: string[] }[];
  /** Ai nhận được việc không theo HV, lớp nào; `cn`: chi nhánh người đó có vai (null = mọi chi nhánh). */ nguoi: { id: number; ten: string; cn: (number | null)[] }[];
  viec: { ds: ViecGiu[]; casePa: ViecGiu[]; theoHv: [number, number][] }; seGiao: LopSeGiao[];
};

/** `tat`: người thay cho tất cả. `lop` (khoá lớp HV), `phan` (`lớp|ô`), `viec`: chọn riêng, null = để trống. `em`: HV chọn riêng, thắng lựa chọn của lớp. */
export type ChonChuyen = { tat: number | null; lop: Record<string, number | null>; phan: Record<string, number | null>; em: Record<number, number>; viec?: number | null };
export const CHUA_CHON: ChonChuyen = { tat: null, lop: {}, phan: {}, em: {} };
export const khoaLopHv = (l: LopHvChuyen) => String(l.id ?? '-');
export const khoaPhan = (l: LopGvChuyen, o: PhanChuyen) => `${l.id}|${o.khoa}`;

/** TVV nhận được HV này: đúng chi nhánh. */
export const nhanDuocHv = (n: XemChuyen['tvv'][number], e: HvChuyen) => e.cn === null || n.cn.includes(e.cn);
/** GV dạy được phần này; chưa khai kỹ năng nào thì vẫn chọn được. */
export const dayDuoc = (n: XemChuyen['gv'][number], o: PhanChuyen) => !o.kn.length || !n.kn.length || o.kn.some((k) => n.kn.includes(k));

const rieng = <T extends Record<string, number | null>>(r: T, k: string, tat: number | null) => (k in r ? r[k] : tat);
/** Ai nhận HV `e` của lớp `l`; null = chưa có người, hoặc ở lại người cũ khi chỉ đổi TVV. */
export function nguoiHv(x: XemChuyen, c: ChonChuyen, l: LopHvChuyen, e: HvChuyen): number | null {
  const u = c.em[e.id] ?? rieng(c.lop, khoaLopHv(l), c.tat), n = x.tvv.find((t) => t.id === u);
  return n && nhanDuocHv(n, e) ? n.id : null;
}
export function nguoiPhan(x: XemChuyen, c: ChonChuyen, l: LopGvChuyen, o: PhanChuyen): number | null {
  const k = khoaPhan(l, o), u = rieng(c.phan, k, c.tat), n = x.gv.find((g) => g.id === u && g.cn === l.cn);
  if (!n || k in c.phan) return n?.id ?? null;
  /* Người chung chỉ làm GVCN lớp họ có dạy (luật cũ: GVCN dạy ít nhất một kỹ năng). */
  return dayDuoc(n, o) && (o.khoa !== 'gvcn' || !l.dangDay || l.dangDay.includes(n.id) || l.o.some((q) => q.khoa !== 'gvcn' && nguoiPhan(x, c, l, q) === n.id)) ? n.id : null;
}
export function nguoiViec(x: XemChuyen, c: ChonChuyen): number | null {
  const u = c.viec === undefined ? c.tat : c.viec;
  return x.nguoi.some((n) => n.id === u) ? u : null;
}
/** Ba tên đầu, còn lại ghi số. */
export const keTen = (ds: readonly string[], n = 3): string => ds.slice(0, n).join(', ') + (ds.length > n ? ` +${ds.length - n}` : '');
const coRieng = (x: XemChuyen) => x.viec.ds.some((v) => v.cho[0]?.startsWith('v:'));
/** Phần gửi máy chủ: chỉ những chỗ đã có người nhận. */
export function chiaCua(x: XemChuyen, c: ChonChuyen): Chia {
  const co = <T extends readonly unknown[]>(v: T | null): T[] => (v ? [v] : []);
  return {
    hv: x.lopHv.flatMap((l) => l.em.flatMap((e) => { const u = nguoiHv(x, c, l, e); return co<[number, number]>(u ? [e.id, u] : null); })),
    phan: x.lopGv.flatMap((l) => l.o.flatMap((o) => { const u = nguoiPhan(x, c, l, o); return co<[number, string, number]>(u ? [l.id, o.khoa, u] : null); })),
    viec: coRieng(x) ? nguoiViec(x, c) : null,
  };
}
export const dangXem = (x: XemChuyen): NonNullable<Chia['xem']> => ({ hv: x.lopHv.flatMap((l) => l.em.map((e) => e.id)), phan: x.lopGv.flatMap((l) => l.o.map((o) => khoaPhan(l, o))) });
/** Số máy chủ đã ghi, cho câu báo xong. `nguoi`: số người nhận HV, phần lớp; `ten`: tên khi chỉ một người; `hvTrong`, `phanTrong`: người cũ nghỉ mà chưa giao ai. */
export type DaLuu = { hv: number; phan: number; nguoi: number; ten: string | null; hvTrong: number; phanTrong: number };
export const coChia = (g: Chia) => g.hv.length + g.phan.length > 0 || g.viec !== null;
/** Đếm theo người nhận, nhiều trước, chưa có người cuối. */
export function demNguoi(ds: readonly (number | null)[]): [number | null, number][] {
  const m = new Map<number | null, number>();
  for (const u of ds) m.set(u, (m.get(u) ?? 0) + 1);
  return [...m].sort((a, b) => Number(a[0] === null) - Number(b[0] === null) || b[1] - a[1]);
}
/** Chỗ chưa có người khi lưu. */
export function conThieu(x: XemChuyen, g: Chia): { hv: number; lopHv: number; phan: number; lopGv: number } {
  const hv = new Set(g.hv.map(([s]) => s)), phan = new Set(g.phan.map(([l, k]) => `${l}|${k}`));
  const a = x.lopHv.map((l) => l.em.filter((e) => !hv.has(e.id)).length).filter(Boolean), b = x.lopGv.map((l) => l.o.filter((o) => !phan.has(khoaPhan(l, o))).length).filter(Boolean);
  const tong = (ds: number[]) => ds.reduce((s, n) => s + n, 0);
  return { hv: tong(a), lopHv: a.length, phan: tong(b), lopGv: b.length };
}
/** Bảng "việc này sang ai" với lựa chọn đang có, không hỏi máy chủ. Việc nhiều chỗ (nhiều HV, hai kỹ năng) kể cho người nhận nhiều chỗ nhất, như danh sách Công việc giữ dòng sau khi đổi người. */
export function tinhViec(x: XemChuyen, g: Chia): ViecChuyen {
  const ten = new Map([...x.nguoi, ...x.gv, ...x.tvv, { id: x.id, ten: 'Như cũ' }].map((n) => [n.id, n.ten])), hv = new Map(g.hv.map(([s, u]) => [`h:${s}`, u])), phan = new Map(g.phan.map(([l, k, u]) => [`p:${l}|${k}`, u]));
  const rieng = x.nguoi.find((n) => n.id === g.viec), nhan = (k: string): number | null => hv.get(k) ?? phan.get(k) ?? (k.startsWith('v:') && rieng && (k === 'v:' || rieng.cn.includes(null) || rieng.cn.includes(Number(k.slice(2)))) ? rieng.id : null);
  const cong = (ds: readonly ViecGiu[]): DongViecChuyen[] => {
    const m = new Map<string, DongViecChuyen>();
    for (const v of ds) {
      const u = demNguoi(v.cho.map(nhan)).sort((a, b) => b[1] - a[1])[0]?.[0] ?? (v.du ? nhan(v.du) : null), ai = (u === null ? v.san : u !== x.id && v.chung ? v.chung : ten.get(u)) || 'Như cũ';
      const d = m.get(v.nhan) ?? m.set(v.nhan, { nhan: v.nhan, so: 0, tre: 0, den: [] }).get(v.nhan)!, den = d.den.find((q) => q.ai === ai);
      d.so += v.so; d.tre! += v.tre; if (v.cho[0]?.startsWith('v:')) d.rieng = true;
      if (den) den.so += v.so; else d.den.push({ ai, so: v.so });
    }
    for (const d of m.values()) d.den.sort((a, b) => b.so - a.so);
    return [...m.values()].sort((a, b) => b.so - a.so);
  };
  const loai = cong(x.viec.ds);
  return { tong: loai.reduce((n, d) => n + d.so, 0), loai, casePa: cong(x.viec.casePa), theoHv: x.viec.theoHv };
}
/** Việc giao cho BPXL, Admin, người viết bàn giao. `nghi`: người cũ nghỉ nên lớp để trống cũng phải báo; không thì chỉ lớp có GV mới. */
export function tinhSeGiao(x: XemChuyen, g: Chia, nghi: boolean): ViecSeGiao[] {
  const co = new Set(g.phan.map(([l]) => l));
  /* Lớp có người thay và lớp để trống được giao thành hai lượt; lượt sau chọn lại Admin ít việc nhất nên không chắc là ai. */
  const chia = co.size > 0 && x.seGiao.some((l) => !co.has(l.lop));
  return gopViecSeGiao(x.seGiao.flatMap((l) => (co.has(l.lop) ? [...l.doi, ...l.banGiao] : !nghi ? [] : chia && !l.motAdmin ? l.doi.map((v) => (v.vai === 'Admin' ? { ...v, nguoi: ['của chi nhánh'] } : v)) : l.doi)));
}
/** Số việc theo tên người nhận, từ bảng `tinhViec`. */
export function viecTheoTen(v: ViecChuyen): Map<string, number> {
  const m = new Map<string, number>();
  for (const d of v.loai.flatMap((l) => l.den)) m.set(d.ai, (m.get(d.ai) ?? 0) + d.so);
  return m;
}
