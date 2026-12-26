/**
 * BỘ CHỌN THỜI GIAN CHUNG CỦA PHÂN TÍCH (OV-15e, C29, mockup 3 mục 3) — `2 tuần vừa qua · Theo tuần (Từ – Đến) · Theo tháng · Tùy chọn`.
 * URL mang ngày đầu – cuối (`kieu`, `tu`, `den`; vắng = 2 tuần vừa qua), giữ khi đổi tab. Máy chủ và web cùng đọc bằng `khoangTuUrl`.
 * Tuần nghiệp vụ T2 → CN; tuần thuộc tháng chứa thứ Năm (`owningMonthOf`).
 */
import { addDaysIso } from './sos.ts';
import { MONTH_CODE, mondayOfDate, owningMonthOf, weekNumberInMonthOf } from './week.ts';
import { t } from '../i18n/index.ts';

export const KIEU_KHOANG = ['2-tuan', 'tuan', 'thang', 'tuy-chon', 'toan-bo'] as const;
export type KieuKhoang = (typeof KIEU_KHOANG)[number];
/** `tu`, `den` là NGÀY (gồm cả hai đầu). Theo tuần / tháng / 2 tuần: `tu` Thứ Hai, `den` Chủ nhật. */
export type KhoangNgay = { kieu: KieuKhoang; tu: string; den: string };
/** P9 (UI-PHAN-TICH, chủ SP 22/10): "Toàn bộ" = từ tuần đầu dữ liệu có thể có tới hết tuần này; khoảng tự do không khoá trần. */
export const TU_TOAN_BO = '2020-01-06';

const NGAY = /^\d{4}-\d{2}-\d{2}$/;
export const laNgay = (s: string | null | undefined): s is string =>
  !!s && NGAY.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`)) && new Date(`${s}T00:00:00Z`).toISOString().slice(0, 10) === s;
const soNgay = (tu: string, den: string) => Math.round((Date.parse(`${den}T00:00:00Z`) - Date.parse(`${tu}T00:00:00Z`)) / 86_400_000) + 1;

/** C24: hai tuần HOÀN CHỈNH trước tuần chứa `homNay` (đang W3 OCT → W1 + W2 OCT; đang W1 JAN/2027 → hai tuần cuối 12/2026). */
export function khoangMacDinh(homNay: string): KhoangNgay {
  const t2 = mondayOfDate(homNay);
  return { kieu: '2-tuan', tu: addDaysIso(t2, -14), den: addDaysIso(t2, -1) };
}

/**
 * 06/11 (chủ SP): khoảng MẶC ĐỊNH CỦA PHÂN TÍCH = 2 tuần gần nhất — Thứ Hai tuần trước → hết tuần này (dữ liệu tới hôm nay). Nơi khác (Tổng quan,
 * HV & Lớp, Tutor) giữ `khoangMacDinh`. Truyền làm `md` cho `khoangTuUrl` / `khoangVeTuan` / `thamSoKhoang` để URL trống = khoảng này.
 */
export function khoangPhanTichMacDinh(homNay: string): KhoangNgay {
  const t2 = mondayOfDate(homNay);
  return { kieu: '2-tuan', tu: addDaysIso(t2, -7), den: addDaysIso(t2, 6) };
}

/**
 * Phân tích V2 (chủ SP 12/11, đặc tả 9.5): báo cáo CHI NHÁNH mặc định một tháng — mọi tuần mang mã tháng chứa hôm nay (`W1 NOV` → tuần cuối NOV, kể cả
 * tuần chưa tới). Kiểu '2-tuan' = "mặc định của tab": URL trống vẫn là khoảng này (`thamSoKhoang`), đổi tab khác về 2 tuần của tab đó.
 */
export function khoangChiNhanhMacDinh(homNay: string): KhoangNgay {
  const { year, month } = owningMonthOf(mondayOfDate(homNay));
  return { kieu: '2-tuan', ...khoangThang(`${year}-${String(month).padStart(2, '0')}`)! };
}

/** 39c (câu 7.5): góc SOS mở 3 tháng gần nhất (12 tuần trước + tuần này) — 2 tuần thì gần như không HV nào kịp có MT sau phương án. Kiểu '2-tuan' = mặc định của góc, như trên. */
export function khoangSosMacDinh(homNay: string): KhoangNgay {
  const t2 = mondayOfDate(homNay);
  return { kieu: '2-tuan', tu: addDaysIso(t2, -84), den: addDaysIso(t2, 6) };
}

/** Các tuần thuộc tháng `YYYY-MM` (Thứ Hai đầu → Chủ nhật cuối). Tháng sai → null. */
export function khoangThang(thang: string): { tu: string; den: string } | null {
  const m = /^(\d{4})-(\d{2})$/.exec(thang);
  if (!m || Number(m[2]) < 1 || Number(m[2]) > 12) return null;
  const cua = (x: string) => { const o = owningMonthOf(x); return o.year === Number(m[1]) && o.month === Number(m[2]); };
  let tu = mondayOfDate(`${thang}-01`);
  if (!cua(tu)) tu = addDaysIso(tu, 7);
  let cuoi = tu;
  while (cua(addDaysIso(cuoi, 7))) cuoi = addDaysIso(cuoi, 7);
  return { tu, den: addDaysIso(cuoi, 6) };
}

/** Lỗi của một khoảng (máy chủ trả 400 bằng chữ này) — null = hợp lệ. */
export function loiKhoang(k: { tu: string; den: string }): string | null {
  if (!laNgay(k.tu) || !laNgay(k.den)) return t('Ngày không hợp lệ (YYYY-MM-DD).');
  if (k.tu > k.den) return t('Ngày đầu phải trước ngày cuối.');
  return null;
}

/**
 * ĐỌC KHOẢNG TỪ URL. `kieu` + `tu` + `den` (mới); không có → link CŨ: `thang=YYYY-MM` (Phân tích GV), `tu`/`den` Thứ Hai (Hiệu quả PA, GV — `den` là
 * Thứ Hai tuần cuối), `tg=n` (n tuần tới tuần này); không gì cả → 2 tuần vừa qua. Theo tuần / tháng / 2 tuần luôn chuẩn về Thứ Hai → Chủ nhật.
 */
export function khoangTuUrl(q: { get(k: string): string | null }, homNay: string, md: KhoangNgay = khoangMacDinh(homNay)): KhoangNgay {
  const kieu = q.get('kieu') as KieuKhoang | null;
  const tu = q.get('tu'), den = q.get('den');
  const thang = q.get('thang');
  if (kieu === 'toan-bo') return { kieu, tu: TU_TOAN_BO, den: addDaysIso(mondayOfDate(homNay), 6) };
  if (kieu === 'thang' || (!kieu && thang)) {
    /* SL1 (A5-01): `tu` của kiểu tháng là Thứ Hai tuần đầu — thường rơi vào tháng trước; tháng = tháng chứa thứ Năm của tuần đó. */
    const thangTu = laNgay(tu) ? (({ year, month }) => `${year}-${String(month).padStart(2, '0')}`)(owningMonthOf(mondayOfDate(tu))) : '';
    const k = khoangThang(thang ?? thangTu);
    if (k) return { kieu: 'thang', ...k };
  }
  if (laNgay(tu) && laNgay(den) && (kieu === 'tuy-chon' || kieu === 'tuan' || kieu === '2-tuan' || !kieu)) {
    const [a, b] = tu <= den ? [tu, den] : [den, tu];   // K7-15: link gõ tay / cũ có `tu` > `den` → đảo, không báo lỗi kèm "Thử lại" vô ích
    if (kieu === 'tuy-chon') return { kieu, tu: a, den: b };
    return { kieu: kieu === '2-tuan' ? '2-tuan' : 'tuan', tu: mondayOfDate(a), den: addDaysIso(mondayOfDate(b), 6) };
  }
  const tg = Number(q.get('tg'));
  if (Number.isInteger(tg) && tg > 0 && tg <= 53) {
    const t2 = mondayOfDate(homNay);
    return { kieu: 'tuan', tu: addDaysIso(t2, -7 * (tg - 1)), den: addDaysIso(t2, 6) };
  }
  return md;
}

/** SL1 (A5-01): hộp chỉ còn Từ tuần – Đến tuần — mọi khoảng về Thứ Hai đầu → Chủ nhật cuối; trùng mặc định thì là "2 tuần vừa qua" (URL trống). */
export function khoangVeTuan(k: { tu: string; den: string }, homNay: string, md: KhoangNgay = khoangMacDinh(homNay)): KhoangNgay {
  const tu = mondayOfDate(k.tu), den = addDaysIso(mondayOfDate(k.den), 6);
  return md.tu === tu && md.den === den ? md : { kieu: 'tuan', tu, den };
}

/** Tham số URL của một khoảng — 2 tuần vừa qua (mặc định) không ghi gì. */
export function thamSoKhoang(k: KhoangNgay, homNay: string, md: KhoangNgay = khoangMacDinh(homNay)): Record<string, string> {
  if (k.kieu === 'toan-bo') return { kieu: 'toan-bo' };
  if (k.kieu === '2-tuan' && k.tu === md.tu && k.den === md.den) return {};
  return { kieu: k.kieu, tu: k.tu, den: k.den };
}

/** Khoảng liền trước, cùng độ dài — cột "So 2 tuần trước". */
export function khoangTruoc(k: { tu: string; den: string }): { tu: string; den: string } {
  const n = soNgay(k.tu, k.den);
  return { tu: addDaysIso(k.tu, -n), den: addDaysIso(k.tu, -1) };
}

/** Mã tuần của một ngày ("W2 SEP") + tháng / năm sở hữu tuần. */
export const maTuan = (d: string) => {
  const t2 = mondayOfDate(d);
  return { ma: `W${weekNumberInMonthOf(t2)} ${MONTH_CODE[owningMonthOf(t2).month - 1]}`, nam: owningMonthOf(t2).year, thang: owningMonthOf(t2).month };
};
const ngayThang = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;

/**
 * NHÃN KHOẢNG — luôn có năm (mockup 3): `W1 + W2 OCT/2026` · `W4 AUG – W3 OCT/2026` · `W5 DEC/2026 – W1 JAN/2027` · tháng `10/2026`;
 * dòng phụ `28/09 – 11/10/26 · 2 tuần` (Tùy chọn: `· 41 ngày`).
 */
export function nhanKhoang(k: KhoangNgay): { chinh: string; phu: string } {
  if (k.kieu === 'toan-bo') return { chinh: t('Toàn bộ'), phu: t('đến {ngay}', { ngay: `${ngayThang(k.den)}/${k.den.slice(2, 4)}` }) };
  const a = maTuan(k.tu), b = maTuan(k.den);
  const soTuan = Math.round((Date.parse(`${mondayOfDate(k.den)}T00:00:00Z`) - Date.parse(`${mondayOfDate(k.tu)}T00:00:00Z`)) / (7 * 86_400_000)) + 1;
  let chinh: string;
  if (k.kieu === 'thang') chinh = `${String(a.thang).padStart(2, '0')}/${a.nam}`;
  else if (a.ma === b.ma && a.nam === b.nam) chinh = `${a.ma}/${a.nam}`;
  else if (a.nam !== b.nam) chinh = `${a.ma}/${a.nam} – ${b.ma}/${b.nam}`;
  else if (soTuan === 2 && a.thang === b.thang) chinh = `${a.ma.split(' ')[0]} + ${b.ma}/${b.nam}`;
  else chinh = `${a.ma} ${soTuan === 2 ? '+' : '–'} ${b.ma}/${b.nam}`;
  const dai = k.kieu === 'tuy-chon' ? t('{n} ngày', { n: soNgay(k.tu, k.den) }) : t('{n} tuần', { n: soTuan });
  const tuChu = k.tu.slice(0, 4) === k.den.slice(0, 4) ? ngayThang(k.tu) : `${ngayThang(k.tu)}/${k.tu.slice(2, 4)}`;
  return { chinh, phu: `${tuChu} – ${ngayThang(k.den)}/${k.den.slice(2, 4)} · ${dai}` };
}
