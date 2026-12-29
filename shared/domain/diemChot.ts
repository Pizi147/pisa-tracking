/**
 * ĐÁNH GIÁ BAND ĐIỂM lúc Chốt Case (N547 ③, mockup `thiet-ke/v78/danh-gia-band-diem.html`): tuỳ chọn, hai cách ghi. Web (form, đọc lại) và máy chủ (thẻ, Case) dùng chung.
 * Lưu ở cột `metrics` sẵn có: band = một dòng không `component`; số câu L / R = dòng đạt / 40 kèm `band` máy chủ tính; tiêu chí = bốn dòng + dòng band tính từ chúng.
 * Lớp thường không có khối này, chỉ có nhận xét (chủ SP 29/12). Điểm giáo viên tự chấm, không đổi điểm Test, SOS.
 */
import { t } from '../i18n/index.ts';
import { bandTuSoCau, kiemBand, kiemTieuChi, type BangQuyDoi } from './chamDiem.ts';
import { fmtBand } from './display.ts';
import { tieuChiCua, tieuChiNganCua, type EntrySkill } from './skills.ts';
import { bandTieuChi } from './tongKetLoTrinh.ts';

export type DongDiem = { skill: string; component?: string | null; score: number; total: number | null; /** Band máy chủ tính lúc lưu (dòng đạt / 40 của L, R). */ band?: number };
/** `cau` L, R: số câu / 40 · `tc` W1, W2, S: bốn tiêu chí. */
export type KieuDiem = 'cau' | 'tc';
/** Ô của khối: `band` và `phu` (số câu hoặc bốn tiêu chí) giữ riêng nên đổi cách ghi không mất chữ; `tay` = người dùng đã sửa ô Band (kể cả xoá trống), không phải band mang từ `phu`. */
export type ODiem = { cach: 'band' | 'phu'; band: string; tay: boolean; phu: string[] };

/** Case lớp thường hoặc không gắn kỹ năng → null (không có khối). */
export function kieuDiemCua(skill: string | null | undefined, tiLe: boolean): KieuDiem | null {
  if (!skill || tiLe) return null;
  return skill === 'listening' || skill === 'reading' ? 'cau' : tieuChiCua(skill as EntrySkill) ? 'tc' : null;
}
export const oDiemTrong = (kieu: KieuDiem): ODiem => ({ cach: 'band', band: '', tay: false, phu: Array(kieu === 'cau' ? 1 : 4).fill('') });

/** Ô đang giữ còn đúng kỹ năng của Case không (Case vừa đổi kỹ năng, nháp cũ) — khác số ô thì bắt đầu lại. */
export const oDiemKhop = (kieu: KieuDiem, o: ODiem | null | undefined): ODiem => { const trong = oDiemTrong(kieu); return o && o.phu.length === trong.phu.length ? o : trong; };

/** '' → null · không phải số → NaN. Nhận "6,5" như 6.5. */
const so = (s: string): number | null => {
  const x = s.trim().replace(',', '.');
  return x === '' ? null : /^\d{1,4}(\.\d+)?$/.test(x) ? Number(x) : NaN;
};
const LOI_BAND = t('Band từ 0 đến 9, bậc 0.5');

/** Lỗi của cách đang chọn: ô sai (`band` hoặc số thứ tự ô `phu`) + câu dưới hàng. Để trống cả hàng = hợp lệ. */
export function loiDiem(kieu: KieuDiem, skill: string, o: ODiem): { o: 'band' | number; chu: string } | null {
  if (o.cach === 'band') { const b = so(o.band); return b === null || !kiemBand(b) ? null : { o: 'band', chu: LOI_BAND }; }
  const v = o.phu.map(so);
  if (v.every((x) => x === null)) return null;
  if (kieu === 'cau') return Number.isInteger(v[0]) && v[0]! <= 40 ? null : { o: 0, chu: t('Số câu đúng từ 0 đến 40') };
  const ten = tieuChiNganCua(skill as EntrySkill)!;
  const sai = v.findIndex((x) => x !== null && !!kiemTieuChi(x));
  if (sai >= 0) return { o: sai, chu: t('{ten}: số nguyên từ 0 đến 9', { ten: ten[sai] }) };
  const thieu = v.flatMap((x, i) => (x === null ? [i] : []));
  return thieu.length ? { o: thieu[0], chu: t('Còn thiếu {ds}', { ds: thieu.map((i) => ten[i]).join(', ') }) } : null;
}
/** Band tự tính từ ô `phu` ("6.0"); chưa đủ hoặc sai → null. */
export function raDiem(kieu: KieuDiem, skill: string, phu: string[], bang?: BangQuyDoi | null): string | null {
  if (phu.some((x) => so(x) === null) || loiDiem(kieu, skill, { cach: 'phu', band: '', tay: false, phu })) return null;
  const v = phu.map((x) => so(x)!);
  if (kieu === 'tc') return fmtBand(bandTieuChi(v));
  return bang ? fmtBand(bandTuSoCau(bang, skill as 'listening' | 'reading', v[0])) : null;
}
/** Đổi cách ghi. Sang Band mà ô Band chưa có chữ gõ tay: mang band vừa tính (trống nếu bên kia chưa đủ, hoặc bảng quy đổi chưa tải được). */
export const doiCach = (kieu: KieuDiem, skill: string, o: ODiem, cach: ODiem['cach'], bang?: BangQuyDoi | null): ODiem =>
  ({ ...o, cach, ...(cach === 'band' && !(o.tay && o.band.trim()) ? { band: raDiem(kieu, skill, o.phu, bang) ?? '', tay: false } : {}) });
/**
 * Trước khi lưu: không bỏ âm thầm số đã gõ ở cách kia. Band trống mà bên kia gõ dở / sai → mở lại bên đó (form báo lỗi); bên kia đủ mà chưa đổi ra band được → gửi bên đó, máy chủ tự ra band. Số câu / tiêu chí trống mà Band gõ tay → dùng Band.
 * Chỉ Band do người dùng tự xoá trống (`tay`) mới là bỏ điểm.
 */
export function truocKhiLuu(kieu: KieuDiem, skill: string, o: ODiem): ODiem {
  const coPhu = o.phu.some((x) => x.trim());
  if (o.cach === 'band') return !o.band.trim() && coPhu && (!o.tay || loiDiem(kieu, skill, { ...o, cach: 'phu' })) ? { ...o, cach: 'phu' } : o;
  return !coPhu && o.tay && o.band.trim() ? { ...o, cach: 'band' } : o;
}
/** Dòng `metrics` gửi máy chủ theo cách đang chọn; để trống → []. Gọi khi `loiDiem` là null. */
export function dongDiemGui(kieu: KieuDiem, skill: string, o: ODiem): DongDiem[] {
  if (o.cach === 'band') { const b = so(o.band); return b === null ? [] : [{ skill, component: null, score: b, total: null }]; }
  const v = o.phu.map(so);
  if (v.some((x) => x === null)) return [];
  if (kieu === 'tc') return tieuChiCua(skill as EntrySkill)!.map((component, i) => ({ skill, component, score: v[i]!, total: null }));
  return [{ skill, component: null, score: v[0]!, total: 40 }];
}
/**
 * Điểm gửi cùng lần Lưu; `undefined` = không gửi, máy chủ giữ điểm đang có (kể cả điểm Section, Passage cũ).
 * `chot`: đang chọn Chốt Case (khối hiện) · `cuChot`: lần ghi đang sửa là Chốt Case. Chỉ đổi từ Chốt Case sang lựa chọn khác mới bỏ điểm (`[]`); Case đã mở lại thì form không có Chốt Case, điểm cũ giữ.
 */
export function diemGuiKhiLuu(x: { kieu: KieuDiem; skill: string; o: ODiem; dau: ODiem; sua: boolean; chot: boolean; cuChot: boolean }): DongDiem[] | undefined {
  if (x.chot) return !x.sua || JSON.stringify(x.o) !== JSON.stringify(x.dau) ? dongDiemGui(x.kieu, x.skill, x.o) : undefined;
  return x.sua && x.cuChot && docODiem(x.dau) ? [] : undefined;
}
/** Điểm đã lưu → ô của khối (Sửa kết quả cuối). Chỉ có điểm Section, Passage cũ → ô trống. */
export function oDiemTu(kieu: KieuDiem, skill: string, ds: readonly DongDiem[] | null | undefined): ODiem {
  const o = oDiemTrong(kieu), chung = ds?.find((x) => !x.component);
  if (!chung) return o;
  const tc = kieu === 'tc' ? tieuChiCua(skill as EntrySkill)!.map((c) => ds!.find((x) => x.component === c)) : [];
  if (tc.length && tc.every(Boolean)) return { ...o, cach: 'phu', phu: tc.map((x) => String(x!.score)) };
  if (kieu === 'cau' && chung.total === 40) return { ...o, cach: 'phu', phu: [String(chung.score)] };
  return chung.total == null ? { ...o, band: fmtBand(chung.score), tay: true } : o;
}

/** Khối điểm trong nháp: chữ người gõ, chưa kiểm; không có gì → undefined. */
export function docODiem(v: any): ODiem | undefined {
  if (!v || typeof v !== 'object' || !Array.isArray(v.phu)) return undefined;
  const chu = (x: unknown) => (typeof x === 'string' ? x.slice(0, 12) : '');
  const o: ODiem = { cach: v.cach === 'phu' ? 'phu' : 'band', band: chu(v.band), tay: v.tay === true, phu: v.phu.slice(0, 4).map(chu) };
  return [o.band, ...o.phu].some((x) => x.trim()) ? o : undefined;
}

/** Đọc lại ở dòng "Đánh giá sau Case": `band` "6.5", `goc` "26/40 câu" · "TR 6 · CC 7 · LR 6 · GRA 7" · ''. Điểm cũ không có band chung (Section, Passage, đạt / tổng của lớp thường) → null, đọc ở Lịch sử. */
export type DiemChot = { band: string; goc: string };
export function docDiemChot(ds: readonly DongDiem[] | null | undefined): DiemChot | null {
  const x = ds?.find((m) => !m.component);
  if (!x) return null;
  if (x.total != null) return x.band == null ? null : { band: fmtBand(x.band), goc: `${x.score}/${x.total} ${t('câu')}` };
  const ten = tieuChiNganCua(x.skill as EntrySkill), day = tieuChiCua(x.skill as EntrySkill);
  const tc = ten && day ? day.flatMap((c, i) => { const m = ds!.find((y) => y.component === c); return m ? [`${ten[i]} ${m.score}`] : []; }) : [];
  return { band: fmtBand(x.score), goc: tc.join(' · ') };
}
