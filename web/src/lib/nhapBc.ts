import type { BanGhiBc, MucBc } from '../../../shared/domain/baoCaoPh.ts';
import type { TrangThaiO } from './luuChac.ts';

/** Đợt 42d-2: nháp Báo cáo PH của MỘT HV — hàm thuần, không React, để phép kiểm `prDot42d2` gọi thẳng. `useVietBc` là nơi dùng duy nhất. */
export type NhapBc = {
  form: BanGhiBc; /** Bản máy chủ đang có. */ daLuu: BanGhiBc; tt: TrangThaiO; loi: string;
  /** PR-11: `sua_luc` của bản đang thấy, gửi kèm mỗi lần lưu (so-và-đổi) · máy chủ báo người khác vừa lưu ô này (409). */ moc: string | null; xd: boolean;
  /** Form lúc mở HV, gồm mức đặt sẵn: Hoàn tác đổi chỗ với bản đang có. */ goc: BanGhiBc | null; /** Thao tác gần nhất là Hoàn tác. */ vuaLui: boolean; /** Vừa chọn bản khi hai người cùng viết: `goc` là bản kia, đổi HV vẫn giữ. */ daChon?: boolean;
  /** Bản người kia, về sau 409: chờ người viết chọn giữ bản nào. */ kia: { ban: BanGhiBc; sua: SuaBc } | null;
  o: { chuaLuu: () => boolean; go: (v: string) => void; nhanGoc: (v: string) => unknown };
};

type SuaBc = { ten: string | null; luc: string } | null;

export const rongBc = (): BanGhiBc => ({ muc: {}, datSan: [], chu: '', diemSua: null, boDiem: false });
/** Bản đầu của form một HV: bản đã lưu, không có thì mức đặt sẵn như đợt trước (ô chữ luôn trống — đặc tả §6). */
export const formDauBc = (e: { banGhi: BanGhiBc | null; mucTruoc: Record<string, MucBc> | null }): BanGhiBc => e.banGhi
  ? { ...e.banGhi }
  : e.mucTruoc ? { muc: { ...e.mucTruoc }, datSan: Object.keys(e.mucTruoc), chu: '', diemSua: null, boDiem: false } : rongBc();
export const jsonBc = (f: BanGhiBc) => JSON.stringify(f);

/** Sửa form. Lần sửa đầu, kể cả lần đầu sau một Hoàn tác, giữ bản đang có làm chỗ về. */
export function suaNhapBc(b: NhapBc, doi: (f: BanGhiBc) => BanGhiBc): void {
  if (!b.goc || b.vuaLui) b.goc = b.form;
  b.vuaLui = false;
  b.form = doi(b.form); b.o.go(jsonBc(b.form));
}
/** Hoàn tác: đổi chỗ với bản giữ ở `goc`, bấm lần nữa thì về lại. */
export function luiNhapBc(b: NhapBc): void {
  if (!b.goc) return;
  [b.form, b.goc] = [b.goc, b.form]; b.vuaLui = true; b.o.go(jsonBc(b.form));
}

const cungBc = (a: BanGhiBc, b: BanGhiBc) => a.chu.trim() === b.chu.trim() && a.diemSua === b.diemSua && !!a.boDiem === !!b.boDiem
  && [...new Set([...Object.keys(a.muc), ...Object.keys(b.muc)])].every((k) => a.muc[k] === b.muc[k]);
/** Lấy bản máy chủ làm mốc so lần lưu sau; form giữ nguyên. */
const datMoc = (b: NhapBc, ban: BanGhiBc, sua: SuaBc) => {
  b.moc = sua?.luc ?? null; b.daLuu = ban; b.xd = false; b.kia = null;
  b.o.nhanGoc(jsonBc(ban)); b.o.go(jsonBc(b.form));
};
/** K5-L02: sau 409, bản mới của máy chủ về. Form đang gõ không đổi; hai bản giống nhau thì nhận luôn, khác thì chờ chọn. */
export function nhanKiaBc(b: NhapBc, e: { banGhi: BanGhiBc | null; sua: SuaBc }): void {
  const ban = e.banGhi ?? rongBc();
  if (cungBc(ban, b.form)) { b.form = { ...ban }; datMoc(b, ban, e.sua); } else b.kia = { ban, sua: e.sua };
}
/** "Giữ của tôi": lần lưu kế tiếp ghi form này, so với bản mới; Hoàn tác về bản người kia. */
export function giuCuaToiBc(b: NhapBc): void {
  if (!b.kia) return;
  const { ban, sua } = b.kia;
  b.goc = { ...ban }; b.vuaLui = false; b.daChon = true; datMoc(b, ban, sua);
}
/** "Dùng bản mới": form theo bản người kia; chữ của mình còn ở `goc` cho Hoàn tác. */
export function dungBanMoiBc(b: NhapBc): void {
  if (!b.kia) return;
  const { ban, sua } = b.kia;
  b.goc = b.form; b.vuaLui = false; b.daChon = true; b.form = { ...ban }; datMoc(b, ban, sua);
}
/** Đổi sang HV khác: hết Hoàn tác của lần viết này, trừ HV vừa chọn giữa hai bản. */
export function roiHvBc(b: NhapBc): void { if (!b.daChon) b.goc = null; }

/** N535: bấm một mức của tiêu chí `k`. Đang chọn đúng mức đó thì bỏ chọn: về mức đặt sẵn của kỳ trước (viền đứt), không có thì trống. */
export function bamMuc(f: BanGhiBc, k: string, m: MucBc, mucTruoc: Record<string, MucBc> | null): BanGhiBc {
  const san = new Set(f.datSan), muc = { ...f.muc, [k]: m };
  if (f.muc[k] !== m || san.has(k)) san.delete(k);
  else if (mucTruoc?.[k]) { muc[k] = mucTruoc[k]; san.add(k); }
  else delete muc[k];
  return { ...f, muc, datSan: Object.keys(muc).filter((x) => san.has(x)) };   // giữ thứ tự: bấm rồi bỏ thì y bản cũ, không gửi lại
}
/** N535: hàng "Cả n tiêu chí". Mọi tiêu chí đã chọn đúng mức này (không còn viền đứt) thì bấm là bỏ hết, còn lại là đặt hết. */
export function bamCa(f: BanGhiBc, ds: readonly string[], m: MucBc, mucTruoc: Record<string, MucBc> | null): BanGhiBc {
  return ds.every((k) => f.muc[k] === m && !f.datSan.includes(k))
    ? ds.reduce((x, k) => bamMuc(x, k, m, mucTruoc), f)
    : { ...f, muc: Object.fromEntries(ds.map((k) => [k, m])), datSan: [] };
}
/** Phím trong dải nút chọn một: vị trí nút được bấm, null = không bấm. Mũi tên ở đầu, cuối dải trả null, kẻo thành bấm lại đúng mức đang chọn. */
export function phimDai(n: number, i: number, phim: string, so = false): number | null {
  if (so && Number(phim) >= 1 && Number(phim) <= n) return Number(phim) - 1;
  const j = phim === 'ArrowRight' || phim === 'ArrowDown' ? Math.min(n - 1, i + 1) : phim === 'ArrowLeft' || phim === 'ArrowUp' ? Math.max(0, i - 1) : null;
  return j === i ? null : j;
}
