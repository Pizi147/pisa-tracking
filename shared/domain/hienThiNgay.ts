/**
 * HÀM CHUNG HIỂN THỊ NGÀY VÀ TUẦN — luật G-6 (spec 2026-09-22-ux-toan-web-truoc-deploy-design §1).
 *
 *   ngày          LUÔN dd/mm/yy (N268 ⑤, chủ SP 17/12). Không bao giờ ISO.
 *   mức hạn       `mucHan` — 'xa' chữ thường · 'sap' vàng (hôm nay → còn ≤ 2 ngày) · 'qua' đỏ (quá hạn).
 *   tuần lịch     W{n} {THÁNG} — "W3 SEP". Tuần thuộc tháng chứa ngày thứ Năm (week.ts). Chỉ thêm năm khi năm của tuần
 *                 khác năm hiện tại, để lịch vắt sang năm sau không bị đọc nhầm.
 *   tuần học      W{n}/{tổng} — "W8/8", tuần thứ n của một khoá lớp thường.
 *
 * Màn mới dùng ba hàm này; màn cũ chuyển dần ở các PR sau. Khoá dữ liệu (thứ Hai, mã tuần có năm) vẫn ở week.ts.
 * Chuỗi có giờ đổi sang giờ Việt Nam trước khi lấy ngày; ngày không tồn tại ra "–" (ngayTheoGioVN, display.ts).
 */
import { HAN_GAN_NGAY, O_TRONG, daysBetween, ngayTheoGioVN, shortDate } from './display.ts';
import { MONTH_CODE, mondayOfDate, owningMonthOf, weekNumberInMonthOf } from './week.ts';
import { t } from '../i18n/index.ts';

/** "21/11/26". `_homNay` giữ cho chỗ gọi cũ — năm luôn hiện. */
export function ngay(d: string | null | undefined, _homNay?: string | null): string { return shortDate(d); }

/** Giờ họp đã lưu (`YYYY-MM-DD[ HH:MM]`, ĐÃ là giờ Việt Nam — không đổi múi giờ) → "18/09/26" / "18/09/26 14:30". Không nhập giờ thì không bịa "07:00". */
export const ngayGioHop = (s: string): string => `${ngay(s.slice(0, 10))}${s.length > 10 ? ` ${s.slice(11, 16)}` : ''}`;

/** N326: đọc giờ gõ ở ô hạn — "14", "14:30", "1430", "9h30", "14.30" → `HH:MM`; trống → null; sai → undefined. */
export function docGio(chu: string): string | null | undefined {
  const x = chu.trim().toLowerCase();
  if (!x) return null;
  const m = /^(\d{1,2})(?:[:.](\d{2})|h(\d{2})?)?$/.exec(x) ?? /^(\d{1,2})(\d{2})$/.exec(x);
  const g = Number(m?.[1]), p = Number(m?.[2] ?? m?.[3] ?? 0);
  return m && g < 24 && p < 60 ? `${String(g).padStart(2, '0')}:${String(p).padStart(2, '0')}` : undefined;
}
/** N430: hạn không giờ = hết ngày, ô giờ và cột giờ hiện chữ này; dữ liệu vẫn lưu null. */
export const GIO_HET_NGAY = '23:59';
/** N430: chữ trong ô giờ — đã có ngày mà không giờ → "23:59"; chưa có ngày → trống. */
export const gioHienO = (ngay: string | null | undefined, gio: string | null | undefined): string => gio ?? (ngay ? GIO_HET_NGAY : '');
/** N430: chữ ô giờ → giờ lưu; 23:59 hoặc trống → null (hết ngày), sai → undefined. */
export const gioLuu = (chu: string): string | null | undefined => { const g = docGio(chu); return g === GIO_HET_NGAY ? null : g; };
/** N326: ngày (đã viết ra chữ) kèm giờ khi hạn có giờ — cho chữ trong câu; ô / cột hạn dùng `GioHan`. */
export const kemGio = (ngay: string, gio?: string | null) => (gio ? `${ngay} ${gio}` : ngay);
/** N326: hạn đã qua chưa — có giờ thì tới đúng phút hạn vẫn kịp, phút sau là quá; không giờ = hết ngày. `gioNay` = giờ VN `HH:MM` của `homNay`. */
export const daQuaHan = (han: string | null | undefined, gio: string | null | undefined, homNay: string, gioNay: string): boolean => {
  const h = han?.slice(0, 10);
  return !!h && (h < homNay || (h === homNay && !!gio && gioNay > gio));
};
/** N326: thứ tự hạn — ngày, rồi giờ; hết ngày sau mọi giờ, không hạn sau cùng. */
export const soHanGio = (a: string | null | undefined, gioA: string | null | undefined, b: string | null | undefined, gioB: string | null | undefined): number =>
  `${a?.slice(0, 10) ?? '9999'} ${gioA ?? '24:00'}`.localeCompare(`${b?.slice(0, 10) ?? '9999'} ${gioB ?? '24:00'}`);
/** N326: xong đúng hạn — `xong` là ngày (`YYYY-MM-DD`, so ngày như cũ) hoặc mốc giờ UTC (đổi giờ VN; cùng ngày hạn mà hạn có giờ thì so giờ). Không hạn = đúng. */
export const dungHan = (han: string | null | undefined, gio: string | null | undefined, xong: string): boolean => {
  if (!han) return true;
  const vn = xong.length > 10 ? new Date(Date.parse(xong) + 7 * 3_600_000).toISOString() : xong;
  return !daQuaHan(han, vn.length > 10 ? gio : null, vn.slice(0, 10), vn.slice(11, 16));
};
/** Mốc xong để so hạn khi việc lưu NGÀY làm riêng, lúc ghi riêng: ghi cùng ngày → lúc ghi (so được giờ); ghi bù hôm khác → chỉ biết ngày. */
export const mocXong = (ngay: string, luc: string | null | undefined): string => (luc && ngayTheoGioVN(luc) === ngay.slice(0, 10) ? luc : ngay);

export type MucHan = 'xa' | 'sap' | 'qua';
/** Mức của một hạn (`YYYY-MM-DD`, có giờ thì theo giờ VN) so với `homNay`. Hạn không hợp lệ → 'xa' (không tô màu). */
export function mucHan(han: string, homNay: string, gio?: string | null, gioNay = '00:00'): MucHan {
  const h = ngayTheoGioVN(han);
  const n = ngayTheoGioVN(homNay);
  if (!h || !n) return 'xa';
  if (daQuaHan(h, gio, n, gioNay)) return 'qua';
  return daysBetween(n, h) <= HAN_GAN_NGAY ? 'sap' : 'xa';
}

export function tuanLich(d: string | null | undefined, homNay?: string | null): string {
  const s = ngayTheoGioVN(d);
  if (!s) return O_TRONG;
  const start = mondayOfDate(s);
  const { year, month } = owningMonthOf(start);
  const ma = `W${weekNumberInMonthOf(start)} ${MONTH_CODE[month - 1]}`;
  const h = ngayTheoGioVN(homNay);
  if (!h) return ma;
  /* Không năm chỉ khi gõ lại đúng mã đó ra đúng tuần này (`docTuanLich` chọn tuần gần hôm nay nhất) — tuần xa hơn nửa năm có năm. */
  return owningMonthOf(mondayOfDate(h)).year === year && docTuanLich(ma, h) === start ? ma : `${ma} ${year}`;
}

/**
 * N204 ① (chủ SP 13/12): TUẦN GỐC của lượt (`tuan_goc_id`) — chỉ khác tuần đang xếp khi lịch dời vì vắng / nghỉ (tuần đang xếp = tuần làm bù).
 * `goc` null = trùng / chưa có gốc → chỉ hiện `hien` như cũ. Web: gốc chữ đậm, bù chữ thường màu phụ, không mũi tên.
 */
export function tuanGocBu(goc: string | null | undefined, hien: string | null | undefined, homNay?: string | null): { goc: string | null; hien: string } {
  const h = tuanLich(hien, homNay);
  const g = goc && hien ? tuanLich(goc, homNay) : null;
  return { goc: g && g !== h ? g : null, hien: h };
}
/** Chữ MỘT dòng không định dạng được (ô chọn đợt, câu đọc): `W4 AUG · bù W1 SEP`. */
export function tuanGocLich(goc: string | null | undefined, hien: string | null | undefined, homNay?: string | null): string {
  const r = tuanGocBu(goc, hien, homNay);
  return r.goc ? t('{goc} · bù {hien}', { goc: r.goc, hien: r.hien }) : r.hien;
}

/**
 * Bộ ĐỌC, đối ngẫu của `tuanLich` (không phải bộ định dạng thứ hai): "W4 SEP" / "w4 sep 2027" → Thứ Hai của tuần đó.
 * Không có năm = tuần mang mã đó GẦN `homNay` nhất, trong ±6 tháng (rà UXF-b P2: cuối 12/2026 gõ "W1 JAN" là tháng 1/2027, không lùi một năm).
 * Tuần không có thật (W5 SEP 2026) hoặc chữ lạ → null. `tuanLich` chỉ bỏ năm khi chính hàm này đọc ngược ra đúng tuần.
 */
export function docTuanLich(text: string, homNay: string): string | null {
  const m = /^W([1-6])\s+([A-Z]{3})(?:\s+(\d{4}))?$/i.exec(text.trim());
  const h = ngayTheoGioVN(homNay);
  const thang = m ? MONTH_CODE.indexOf(m[2].toUpperCase()) : -1;
  if (!m || !h || thang < 0) return null;
  const thu2 = (nam: number): string | null => {
    const dau = new Date(Date.UTC(nam, thang, 1));
    const thuNamDau = (4 - dau.getUTCDay() + 7) % 7;                    // tuần 1 = tuần chứa Thứ Năm đầu tiên của tháng
    const t2 = new Date(dau.getTime() + (thuNamDau - 3 + 7 * (+m[1] - 1)) * 86_400_000).toISOString().slice(0, 10);
    const { year, month } = owningMonthOf(t2);
    return year === nam && month === thang + 1 ? t2 : null;
  };
  if (m[3]) return thu2(+m[3]);
  const nam = owningMonthOf(mondayOfDate(h)).year;
  const cach = (t2: string) => Math.abs(Date.parse(t2) - Date.parse(h)) / 86_400_000;
  return [nam - 1, nam, nam + 1].map(thu2).filter((t2): t2 is string => t2 !== null && cach(t2) <= 183)
    .sort((a, b) => cach(a) - cach(b))[0] ?? null;
}

export function tuanKhoa(n: number, tong: number): string {
  if (!Number.isInteger(n) || !Number.isInteger(tong) || n < 1 || tong < 1) return O_TRONG;
  return t('tuần {n}/{tong}', { n, tong });   // G1-10: tuần học = "tuần 5/8"; chữ "W" chỉ cho mã tuần (W2 SEP)
}

/**
 * "tuần học 3/8" (lớp thường, có tổng) · "tuần học 9" (FT — không giới hạn tuần). Cùng thân với UXF-a Task 4.
 * PR-S6F-b (D17): em đang dừng → "tuần học 14 · đang dừng"; dừng ngay tuần đầu (`tuan` null) → "đang dừng".
 */
export const chuTuanHoc = (tuan: number | null, tong: number | null, dangDung = false): string => {
  const so = tuan === null ? null : tong ? t('tuần học {tuan}/{tong}', { tuan, tong }) : t('tuần học {tuan}', { tuan });
  return dangDung ? (so ? t('{so} · đang dừng', { so }) : t('đang dừng')) : so ?? '';
};

/**
 * PR-S6F-b (D17): MỘT hàm "tuần học n · đang dừng" cho đầu hồ sơ, chương Hành trình, panel Chuyển lớp / Lên lớp. `ngay` nằm trong một
 * khoảng dừng → tuần học cuối TRƯỚC tuần dừng + `dangDung`; dừng ngay tuần đầu → `{ tuan: null, dangDung: true }`; trước tuần bắt đầu → null.
 */
export function tuanHocTai(batDau: string, ngay: string, dung: readonly { tu: string; den: string | null }[]): { tuan: number | null; dangDung: boolean } | null {
  const t = mondayOfDate(ngay);
  if (t < mondayOfDate(batDau)) return null;
  const k = dung.find((x) => t >= mondayOfDate(x.tu) && (x.den === null || t < mondayOfDate(x.den)));
  if (!k) return { tuan: tuanHocFt(batDau, t, dung), dangDung: false };
  const truoc = new Date(Date.parse(`${mondayOfDate(k.tu)}T00:00:00Z`) - 7 * 86_400_000).toISOString().slice(0, 10);
  return { tuan: tuanHocFt(batDau, truoc, dung), dangDung: true };
}

/**
 * Q31-11: tuần học n của em FT tại tuần `tuan` — đếm từ tuần bắt đầu lộ trình, bỏ tuần Tạm dừng. Trước tuần bắt đầu hoặc tuần đang dừng → null.
 * Tuần Tạm dừng = tuần có ngày Tạm dừng tới TRƯỚC tuần Quay lại (Tạm dừng và Quay lại cùng tuần → không trừ tuần nào).
 */
export function tuanHocFt(batDau: string, tuan: string, dung: readonly { tu: string; den: string | null }[]): number | null {
  const a = mondayOfDate(batDau);
  const t = mondayOfDate(tuan);
  if (t < a) return null;
  const soTuan = (x: string, y: string) => Math.round((Date.parse(`${y}T00:00:00Z`) - Date.parse(`${x}T00:00:00Z`)) / (7 * 86_400_000));
  let n = soTuan(a, t) + 1;
  for (const k of dung) {
    const tu = mondayOfDate(k.tu);
    const den = k.den ? mondayOfDate(k.den) : null;
    if (t >= tu && (den === null || t < den)) return null;
    const lo = tu < a ? a : tu;
    const hi = den === null || den > t ? t : den;   // tuần `t` không nằm trong khoảng dừng → hi là cận trên mở
    if (hi > lo) n -= soTuan(lo, hi);
  }
  return n;
}
