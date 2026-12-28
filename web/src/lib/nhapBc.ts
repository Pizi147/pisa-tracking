import type { BanGhiBc, MucBc } from '../../../shared/domain/baoCaoPh.ts';
import type { TrangThaiO } from './luuChac.ts';

/** Đợt 42d-2: nháp Báo cáo PH của MỘT HV — hàm thuần, không React, để phép kiểm `prDot42d2` gọi thẳng. `useVietBc` là nơi dùng duy nhất. */
export type NhapBc = {
  form: BanGhiBc; /** Bản máy chủ đang có. */ daLuu: BanGhiBc; tt: TrangThaiO; loi: string;
  /** PR-11: `sua_luc` của bản đang thấy, gửi kèm mỗi lần lưu (so-và-đổi) · máy chủ báo người khác vừa lưu ô này (409). */ moc: string | null; xd: boolean;
  /** Form lúc mở HV, gồm mức đặt sẵn: Hoàn tác đổi chỗ với bản đang có. */ goc: BanGhiBc | null; /** Thao tác gần nhất là Hoàn tác. */ vuaLui: boolean;
  o: { chuaLuu: () => boolean; go: (v: string) => void; nhanGoc: (v: string) => string | null };
};
type EmBan = { banGhi: BanGhiBc | null; mucTruoc: Record<string, MucBc> | null; sua: { luc: string } | null };

export const rongBc = (): BanGhiBc => ({ muc: {}, datSan: [], chu: '', diemSua: null, boDiem: false });
/** Bản đầu của form một HV: bản đã lưu, không có thì mức đặt sẵn như đợt trước (ô chữ luôn trống — đặc tả §6). */
export const formDauBc = (e: Pick<EmBan, 'banGhi' | 'mucTruoc'>): BanGhiBc => e.banGhi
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

/** Ghép ba bên: máy chủ đổi gì so với `goc` thì nhận, chỗ người dùng đang sửa thì giữ. Hai bên cùng đổi một chỗ đã có nội dung → null. */
function ghepBc(form: BanGhiBc, goc: BanGhiBc, moi: BanGhiBc): BanGhiBc | null {
  const ra: BanGhiBc = { ...form, muc: { ...form.muc } }, san = new Set(form.datSan);
  for (const k of new Set([...Object.keys(goc.muc), ...Object.keys(moi.muc)])) {
    const g = goc.muc[k], m = moi.muc[k], f = form.muc[k];
    if (m === g || f === m) continue;
    if (f !== g) { if (g && m) return null; continue; }   // ô trống vừa được đặt mà người dùng đã tự chọn: giữ mức tự chọn
    if (m) ra.muc[k] = m; else delete ra.muc[k];
    if (m && moi.datSan.includes(k)) san.add(k); else san.delete(k);
  }
  ra.datSan = [...san];
  if (moi.chu !== goc.chu && form.chu !== moi.chu) { if (form.chu !== goc.chu) return null; ra.chu = moi.chu; }
  if (moi.diemSua !== goc.diemSua && form.diemSua !== moi.diemSua) { if (form.diemSua !== goc.diemSua) return null; ra.diemSua = moi.diemSua; }
  if (!!moi.boDiem !== !!goc.boDiem) ra.boDiem = moi.boDiem;
  return ra;
}

/**
 * Bản máy chủ vừa về sau khi người khác đổi cả phần: `cu` HV này không đổi · `cho` đang gửi, đợi gửi xong rồi tải lại ·
 * `bo` HV sạch, nơi gọi dựng lại · `giu` còn chữ chưa lưu: đã nhận mốc và mức mới, chữ nguyên, nơi gọi hẹn lưu · `trung` người khác đổi cùng chỗ:
 * không đụng gì, lần lưu sau vẫn 409.
 */
export function nhanBanMoiBc(b: NhapBc, e: EmBan): 'cu' | 'cho' | 'bo' | 'giu' | 'trung' {
  const moc = e.sua?.luc ?? null;
  if (moc === b.moc) return 'cu';
  if (b.tt === 'dang') return 'cho';
  if (b.tt !== 'loi' && !b.o.chuaLuu()) return 'bo';
  const goc = b.moc ? b.daLuu : formDauBc({ banGhi: null, mucTruoc: e.mucTruoc }), moi = formDauBc(e);
  const form = ghepBc(b.form, goc, moi);
  if (!form) return 'trung';
  if (b.goc) b.goc = ghepBc(b.goc, goc, moi) ?? moi;
  b.form = form; b.daLuu = e.banGhi ?? rongBc(); b.moc = moc; b.xd = false;
  b.o.nhanGoc(jsonBc(moi)); b.o.go(jsonBc(form));
  return 'giu';
}
