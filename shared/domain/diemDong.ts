/**
 * DÒNG ĐIỂM CỦA MỘT HỌC VIÊN (PANEL-V10, luật N30) — một kiểu dữ liệu cho mọi panel có HV, bảng em và Học viên & Lớp.
 * Điểm kỹ năng là ĐẠT / KHÔNG ĐẠT của CHÍNH lượt (chủ SP 30/10): ký hiệu ✓ / ✗ trước số, không ▲ / ▼ (▲ ▼ chỉ cho tiến độ).
 * Máy chủ dựng từ dữ liệu hàm tính con số đã nạp (`server/src/worklist/diemDong.ts`); web chỉ vẽ.
 */
import { t } from '../i18n/index.ts';
import { O_TRONG, chuPhanTram, fmtBand } from './display.ts';
import { lyDoHuyTuMa } from './vang.ts';

/** `dat`: true đạt · false dưới kỳ vọng / ngưỡng · null chưa đủ căn cứ (chưa điểm, môn bỏ, không kỳ vọng). `cua`: kỹ năng GV đang xem phụ trách (hồ sơ GV). */
export type KnDiem = { k: string; v: number | null; dat: boolean | null; cua?: boolean };

export type DiemHv = {
  /** "MT3" · "Progress Test" · "Final" · "Thi thật". */
  luot: string;
  /** N604: lượt của dòng điểm → tên là link mở phiếu; thi thật không có. */
  bai?: { id: number; kind: string | null };
  /** ISO thứ Hai tuần của lượt (web: `tuanLich`); thi thật: ISO ngày thi. */
  tuan: string | null;
  /** Lượt chưa chốt — kết luận còn đổi được. */
  tam: boolean;
  /** FT: L R W S; lớp thường: môn theo chương trình (`tenMonNgan`). */
  kn: KnDiem[];
  /** FT: band Overall (đủ bốn kỹ năng); lớp thường: % tổng (đủ môn). */
  overall: number | null;
  soVoi: { nhan: 'KV' | 'Target' | 'ngưỡng'; v: number } | null;
  /** `%`: lớp thường (điểm là tỉ lệ). Vắng = band. */
  donVi?: '%';
  /** TL-GV (v20): dòng thi thật — ô L R W S bấm mở hộp Tuần dạy của lộ trình này. */
  thiThat?: { cycleId: number; ten: string };
};

/**
 * MỨC KẾT QUẢ một điểm (chủ SP 04/11, mockup audit 03/11 `.da / .dd / .bg`): đạt + cao hơn mốc = vượt (xanh lá) · đạt đúng mốc = bằng (xanh dương) · không đạt = dưới (đỏ);
 * `dat` null (chưa đủ căn cứ) = null. Một khái niệm một kiểu với `ODiem` — tô qua `lopKq` (web).
 */
export function mucDiem(dat: boolean | null, v: number | null, moc: number | null | undefined): 'vuot' | 'bang' | 'duoi' | null {
  if (dat === null) return null;
  if (!dat) return 'duoi';
  return v != null && moc != null && v > moc ? 'vuot' : 'bang';
}

export function dauDiem(dat: boolean | null): '✓' | '✗' | null {
  return dat === null ? null : dat ? '✓' : '✗';
}

/** Một chữ số: "61 %" · band "6.5" · thang Cambridge (nguyên, ≥ 100 — band tối đa 9) "140". */
export const chuDiem = (v: number, pt = false): string =>
  (pt ? chuPhanTram(v) : v > 9 && Number.isInteger(v) ? String(v) : fmtBand(v));

/** Chữ cho trình đọc màn hình / rê chuột: "R ✗ 5.0, dưới kỳ vọng 6.0" · "L ✓ 6.5" · "W chưa có điểm". */
export function nhanDocDiem(kn: KnDiem, soVoi: DiemHv['soVoi']): string {
  if (kn.v === null) return t('{k} chưa có điểm', { k: kn.k });
  const pt = soVoi?.nhan === 'ngưỡng';
  const goc = [kn.k, dauDiem(kn.dat), chuDiem(kn.v, pt)].filter(Boolean).join(' ');
  if (kn.dat !== false || !soVoi) return goc;
  const moc = chuDiem(soVoi.v, pt);
  return soVoi.nhan === 'Target' ? t('{goc}, dưới Target {moc}', { goc, moc })
    : soVoi.nhan === 'ngưỡng' ? t('{goc}, dưới ngưỡng {moc}', { goc, moc })
    : t('{goc}, dưới kỳ vọng {moc}', { goc, moc });
}

/** Đạt / không đạt của một điểm band so kỳ vọng (Học viên & Lớp `MiniKn`): null khi chưa có điểm, không kỳ vọng, hoặc KCK dưới kỳ vọng (trung tính như `ODiem kck`). */
export function datKv(v: number | null, kv: number | null, kck?: boolean): boolean | null {
  if (v === null || kv === null) return null;
  return v >= kv ? true : kck ? null : false;
}

/** Chữ ô điểm mini: "✗ 5.0" · "✓ 6.5" · "6.0" (không căn cứ) · "–" (chưa có). */
export function chuMiniKn(v: number | null, kv: number | null, kck?: boolean): string {
  if (v === null) return O_TRONG;
  return [dauDiem(datKv(v, kv, kck)), fmtBand(v)].filter(Boolean).join(' ');
}

/**
 * THẺ KẾT QUẢ SOS (chủ SP 06/11, Phối hợp SOS): một thẻ nhỏ cạnh tên việc — lượt · Overall so kỳ vọng · kỹ năng trượt ("MT2 · ✗ 5.5 / 6.0 · trượt L, W").
 * MỘT kiểu dữ liệu + MỘT hàm chữ cho Công việc, hồ sơ lớp, hồ sơ HV. Máy chủ dựng từ kết quả lượt đã nạp (`theSosTuKetQua`, 0 câu SQL thêm);
 * ✓ / ✗ và ba màu dùng lại `dauDiem` / `mucDiem` / `ODiem` — không kiểu mới.
 */
export type TheSosLuot = {
  /** "MT2" · "Giữa khoá" · "Cuối khoá" — cùng nhãn lượt của thẻ Phối hợp. */
  luot: string;
  /** FT: band Overall (đủ bốn kỹ năng, null nếu chưa đủ) · lớp thường: % tổng (đủ môn). */
  ovr: number | null;
  /** FT: kỳ vọng của lượt · lớp thường: ngưỡng đạt (%). */
  moc: number | null;
  pt?: true;
  /** Kỹ năng dưới kỳ vọng / ngưỡng của CHÍNH lượt — chữ ngắn ("L", "W"). */
  truot: string[];
  /** Lượt chưa chốt — kết luận còn đổi được. */
  tam: boolean;
  /** N314: kỹ năng phải học, bị huỷ, không có điểm ("L" + mã `huy_vang`). Không có thì bỏ trường. */
  huy?: { kn: string; ma: number }[];
};

/** Thẻ + em của một lượt — payload của dòng việc Phối hợp SOS (`WorkItem.theSos`). */
export type TheSosEm = { attemptId: number; studentId: number; studentName: string; the: TheSosLuot };

/** ✓ khi Overall ≥ kỳ vọng · ✗ khi dưới · null khi chưa đủ căn cứ (như `ovDat` của `DongDiem`). */
export const datTheSos = (th: TheSosLuot): boolean | null => (th.ovr == null || th.moc == null ? null : th.ovr >= th.moc);

/** "trượt L, W" — null khi không kỹ năng nào trượt. */
export const chuTruotSos = (th: TheSosLuot): string | null => (th.truot.length ? t('trượt {kn}', { kn: th.truot.join(', ') }) : null);

/** Chữ cho trình đọc màn hình / rê chuột — cùng ý với `nhanDocDiem`: "MT2, Overall ✗ 5.5, dưới kỳ vọng 6.0, trượt L, W". */
export function nhanDocTheSos(th: TheSosLuot): string {
  const pt = !!th.pt;
  const dat = datTheSos(th);
  const goc = th.ovr == null ? th.luot : `${th.luot}, ${[pt ? t('Tổng') : 'Overall', dauDiem(dat), chuDiem(th.ovr, pt)].filter(Boolean).join(' ')}`;
  const so = th.moc == null ? '' : chuDiem(th.moc, pt);
  const dich = dat !== false || th.moc == null ? goc : pt ? t('{goc}, dưới ngưỡng {moc}', { goc, moc: so }) : t('{goc}, dưới kỳ vọng {moc}', { goc, moc: so });
  return [dich, chuTruotSos(th), huyThat(th.huy).length ? t('bị huỷ {ds}', { ds: chuBiHuy(th.huy!) }) : null].filter(Boolean).join(', ');
}

/** N484: mã 3 (quá 30 ngày chưa chấm) là còn thiếu điểm, không phải bị huỷ. */
const huyThat = (huy: TheSosLuot['huy']) => (huy ?? []).filter((x) => x.ma !== 3);

/** N314: "L (huỷ tay) · R, W (vắng 2 lần)" — gộp theo lý do, giữ thứ tự kỹ năng. */
export function chuBiHuy(huy: NonNullable<TheSosLuot['huy']>): string {
  const nhom = new Map<string, string[]>();
  for (const x of huyThat(huy)) { const ly = lyDoHuyTuMa(x.ma); nhom.set(ly, [...(nhom.get(ly) ?? []), x.kn]); }
  return [...nhom].map(([ly, kn]) => `${kn.join(', ')} (${ly})`).join(' · ');
}

/** N314: dòng "Bị huỷ n kỹ năng: …" cho mô tả SOS / nội dung báo PH — "Điểm đã chốt, không có Overall" khi lượt chốt mà Overall trống. */
export function dongBiHuy(th: Pick<TheSosLuot, 'ovr' | 'tam' | 'huy'>): { nhan: string; chu: string } | null {
  const huy = huyThat(th.huy);
  if (!huy.length) return null;
  return { nhan: t('Bị huỷ {n} kỹ năng', { n: huy.length }), chu: chuBiHuy(huy) + (th.ovr == null && !th.tam ? t('. Điểm đã chốt, không có Overall') : '') };
}
