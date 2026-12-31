/**
 * TỔNG KẾT LỘ TRÌNH (PR-TK) — luật thuần: lý do đóng, hướng tiếp, kết quả thi thật (Đích → Kết quả → Hướng tiếp), việc nhắc GVCN.
 * Bản chụp ghi ở `server/src/loTrinh/banChup.ts`; file này không đọc DB.
 */
import { hanTai } from './hanMacDinh.ts';
import { addDaysIso } from './sos.ts';
import { tuanLich } from './hienThiNgay.ts';
import { t } from '../i18n/index.ts';
import { O_TRONG, fmtBand } from './display.ts';

export const LY_DO_DONG = ['lo_trinh_moi', 'chuyen_lop', 'len_lop', 'hoc_lai', 'sang_ft', 'ket_thuc', 'tam_dung', 've_lo_trinh_cu', 'sua_tay', 'khong_ro'] as const;
export type LyDoDong = (typeof LY_DO_DONG)[number];
export const LY_DO_DONG_NHAN: Record<LyDoDong, string> = {
  lo_trinh_moi: 'Lộ trình mới', chuyen_lop: 'Chuyển lớp', len_lop: 'Lên lớp', hoc_lai: 'Học lại', sang_ft: 'Lên FT',
  ket_thuc: 'Kết thúc học', tam_dung: 'Tạm dừng', ve_lo_trinh_cu: 'Đã về lộ trình cũ', sua_tay: 'Sửa tay', khong_ro: O_TRONG,
};
/** Tên có hậu tố TK: `HUONG_TIEP` đã là danh sách hướng của K26 (`lenLop.ts`). */
export const HUONG_TIEP_TK = ['hoc_lai', 'len_lt2', 'len_lt3', 'ket_thuc', 'len_ft', 'len_lop', 'chuyen_lop', 'lo_trinh_moi', 'tam_dung', 've_lo_trinh_cu', 'khong_ro'] as const;
export type HuongTiepTk = (typeof HUONG_TIEP_TK)[number];
export const HUONG_TIEP_TK_NHAN: Record<HuongTiepTk, string> = {
  hoc_lai: 'Học lại', len_lt2: 'Lên LT2', len_lt3: 'Lên LT3', ket_thuc: 'Kết thúc', len_ft: 'Lên FT', len_lop: 'Lên lớp',
  chuyen_lop: 'Chuyển lớp', lo_trinh_moi: 'Lộ trình mới', tam_dung: 'Tạm dừng', ve_lo_trinh_cu: 'Đã về lộ trình cũ', khong_ro: O_TRONG,
};

export function huongTiep(lyDo: LyDoDong, routeMoi: string | null): HuongTiepTk {
  switch (lyDo) {
    case 'lo_trinh_moi': return routeMoi === 'LT2' ? 'len_lt2' : routeMoi === 'LT3' ? 'len_lt3' : 'lo_trinh_moi';
    case 'sang_ft': return 'len_ft';
    case 'ket_thuc': case 'hoc_lai': case 'len_lop': case 'chuyen_lop': case 'tam_dung': case 've_lo_trinh_cu': return lyDo;
    default: return 'khong_ro';
  }
}

/**
 * BƯỚC TIẾP SAU THI — OV-13m; P7 SV-LO-TRINH (N12) + HOC-TIEP (N51, chủ SP 18/11): web BA hướng (`HUONG_SAU_THI`): "Tạm dừng / Kết thúc học" (hộp N11 ngay trong
 * panel, ô "Có thể quay lại học" tắt sẵn → máy chủ ghi `tam_dung` hoặc `ket_thuc` theo ô) · "Học tiếp" (`hoc_tiep` — CÙNG lộ trình chạy tiếp, giữ mọi thứ; tuỳ chọn
 * Target / lớp) · "Lộ trình mới". `LUA_CHON_SAU_THI` = lựa chọn KẾT THÚC lộ trình đã thi (MT chưa làm không còn, việc Case / PA ẩn — `DA_THI_THAT_SQL`);
 * `hoc_tiep` không thuộc nhóm đó (lộ trình chạy tiếp). `hoc_lai` (OV-8a) chỉ còn trong dữ liệu / API cũ — đọc, hoàn tác được, web không bày.
 */
export const LUA_CHON_SAU_THI = ['lo_trinh_moi', 'tam_dung', 'ket_thuc'] as const;
export const LUA_CHON_SAU_THI_CU = ['hoc_tiep', 'hoc_lai'] as const;
export type LuaChonSauThi = (typeof LUA_CHON_SAU_THI)[number] | (typeof LUA_CHON_SAU_THI_CU)[number];
export const NHAN_SAU_THI: Record<LuaChonSauThi, string> = {
  lo_trinh_moi: t('Lộ trình mới'), tam_dung: t('Tạm dừng'), ket_thuc: t('Kết thúc học'), hoc_tiep: t('Học tiếp'), hoc_lai: t('Học lại'),
};
export const HUONG_SAU_THI = ['dung', 'hoc_tiep', 'lo_trinh_moi'] as const;
export type HuongSauThi = (typeof HUONG_SAU_THI)[number];
export const NHAN_HUONG_SAU_THI: Record<HuongSauThi, string> = { dung: t('Tạm dừng / Kết thúc học'), hoc_tiep: t('Học tiếp'), lo_trinh_moi: t('Lộ trình mới') };
/** "Đã xong · OVR 6.5 · Đạt Target" — MỘT hàm nhãn cho Các lộ trình, đầu hồ sơ, panel Bước tiếp và dòng Công việc (OV-13m). */
/* Mockup bước tiếp chủ SP duyệt 15/10 dùng đúng chữ "Đã xong" cho lộ trình có kết quả thi (khác trạng thái việc "Xong" của S3) — chỉ ở file này. */
export const CHU_DA_XONG = t('Đã xong');
/** `ngan`: bỏ "Đã xong · " (dòng Công việc đã có tên việc "Chọn bước tiếp"). */
export function nhanDaXong(k: { khongThi: boolean; ovr: number | null; ketLuan: string | null }, ngan = false): string {
  const kl = k.ketLuan === 'reached' ? t('Đạt Target') : k.ketLuan === 'not_reached' ? t('Chưa đạt Target') : null;
  const ds = k.khongThi ? [t('Không thi')] : [k.ovr !== null ? `OVR ${fmtBand(k.ovr)}` : null, kl].filter((x): x is string => !!x);
  return (ngan ? ds : [CHU_DA_XONG, ...ds]).join(' · ');
}
/** Target gợi ý của Lộ trình mới sau thi: đạt thì +1.0 (trần 9.0, N50), chưa đạt thì giữ. Máy chủ và khung Nhập KQ cùng gọi. */
export const targetGoiYSauThi = (target: number | null, dat: boolean): number | null => (target === null ? null : dat ? Math.min(9, target + 1) : target);
/** Gợi ý (chỉ chữ, QL vẫn chọn): Đạt Target → Tạm dừng / Kết thúc học; chưa đạt / Không thi → Lộ trình mới (P7, sửa E9 — không trả `hoc_lai`); không có Target → không gợi ý. */
export function goiYSauThi(o: { khongThi: boolean; ketLuan: string | null }): HuongSauThi | null {
  if (o.khongThi || o.ketLuan === 'not_reached') return 'lo_trinh_moi';
  return o.ketLuan === 'reached' ? 'dung' : null;
}

/** Làm tròn về 0.5 gần nhất, .25 / .75 lên (như Excel). `server/src/fasttrack/scoring.ts` re-export hàm này. */
export function roundToHalf(value: number): number {
  return Math.round(value * 2 + 1e-9) / 2;
}

/** N169 (chủ SP 08/12): band từ tiêu chí làm tròn XUỐNG về bậc 0.5 — 6 6 6 7 → 6 · 6 6 7 7 → 6.5 · 6 7 7 7 → 6.5. Overall 4 kỹ năng vẫn `roundToHalf`. */
export function lamTronXuongNua(value: number): number {
  return Math.floor(value * 2 + 1e-9) / 2;
}

/** N169: band W1 / W2 / S = trung bình 4 tiêu chí làm tròn xuống (`lamTronXuongNua`). Một hàm cho máy chủ (`bandFromCriteria`) và xem trước web. */
export const bandTieuChi = (c: readonly number[]): number => lamTronXuongNua(c.reduce((a, b) => a + b, 0) / 4);

/** N169 (W): band Writing = (W1 + W2 × 2) / 3 làm tròn XUỐNG về 0.5. Một hàm cho máy chủ (`writingBand`) và xem trước web. */
export const bandWriting = (w1: number, w2: number): number => lamTronXuongNua((w1 + w2 * 2) / 3);

/**
 * N539 ㉔ (chủ SP 29/12): MT thiếu kỹ năng → mọi chỗ HIỆN Overall ghi trung bình các kỹ năng đã có kèm "3/4 kỹ năng". CHỈ để hiện: kết luận, SOS, báo cáo vẫn đọc Overall
 * đủ bốn kỹ năng. Đủ bốn hoặc chưa có kỹ năng nào → null. Writing chỉ tính khi có W (hoặc đủ W1, W2).
 */
export function overallTam(b: { [k in 'listening' | 'reading' | 'writing' | 'writing1' | 'writing2' | 'speaking']?: number | null } | null | undefined): { v: number; du: string } | null {
  if (!b) return null;
  const co = [b.listening, b.reading, b.writing ?? (b.writing1 != null && b.writing2 != null ? bandWriting(b.writing1, b.writing2) : null), b.speaking].filter((x): x is number => x != null);
  return co.length && co.length < 4 ? { v: roundToHalf(co.reduce((s, x) => s + x, 0) / co.length), du: `${co.length}/4` } : null;
}

/**
 * N593 (chủ SP 31/12): Overall ĐẦU VÀO để xem ở Danh sách, Hồ sơ lớp, Hồ sơ HV (Fast Track): có Overall (nhập tay, MT0 đủ) thì lấy số đó; chỉ có vài kỹ năng thì số tạm kèm "2/4",
 * như MT thiếu kỹ năng. CHỈ để xem: không ghi vào `baseline_score`, không dùng cho kỳ vọng, SOS, Phân tích, không so tăng giảm với Thi thật.
 */
export function dauVaoXem(dv: (Parameters<typeof overallTam>[0] & { overall?: number | null }) | null | undefined): { v: number | null; du?: string } {
  const tam = dv?.overall == null ? overallTam(dv) : null;
  return { v: dv?.overall ?? tam?.v ?? null, ...(tam ? { du: tam.du } : {}) };
}

export type KetQuaThiThat = {
  ovr: number | null; ketLuan: 'reached' | 'not_reached' | 'unknown';
  nhan: 'Đạt Target' | 'Chưa đạt Target' | 'Chờ kết quả thi thật' | 'Không thi' | 'Chờ đủ 4 kỹ năng' | 'Không có Target';
};
type DiemThi = { l: number | null; r: number | null; w: number | null; s: number | null; khongThi: boolean };

/** Điểm thi thật: 0–9, bước 0.5. Sai → ném lỗi (nơi gọi đổi sang 400). */
export function diemThiHopLe(v: number | null): boolean {
  return v === null || (Number.isFinite(v) && v >= 0 && v <= 9 && Number.isInteger(v * 2));
}

export function ketQuaThiThat(o: DiemThi, target: number | null): KetQuaThiThat {
  const diem = [o.l, o.r, o.w, o.s];
  if (!diem.every(diemThiHopLe)) throw new Error('Điểm thi thật phải từ 0 đến 9, bước 0.5.');
  if (o.khongThi) return { ovr: null, ketLuan: 'unknown', nhan: 'Không thi' };
  if (diem.every((d) => d === null)) return { ovr: null, ketLuan: 'unknown', nhan: 'Chờ kết quả thi thật' };
  if (diem.some((d) => d === null)) return { ovr: null, ketLuan: 'unknown', nhan: 'Chờ đủ 4 kỹ năng' };
  const ovr = roundToHalf((diem as number[]).reduce((a, b) => a + b, 0) / 4);
  if (target === null) return { ovr, ketLuan: 'unknown', nhan: 'Không có Target' };
  return ovr >= target ? { ovr, ketLuan: 'reached', nhan: 'Đạt Target' } : { ovr, ketLuan: 'not_reached', nhan: 'Chưa đạt Target' };
}

/** THI-LAI-1-KN: `learning_cycles.thi_that_lay_lai` = { kn: kỹ năng lấy điểm KQ thi thật lần trước, ngay: ngày thi lần đó }; NULL / hỏng = thi đủ. */
export type LayLaiThi = { kn: ('l' | 'r' | 'w' | 's')[]; ngay: string | null };
export function docLayLai(v: unknown): LayLaiThi | null {
  if (!v) return null;
  try {
    const o = typeof v === 'string' ? JSON.parse(v) : v;
    return Array.isArray(o?.kn) && o.kn.length ? { kn: o.kn, ngay: o.ngay ?? null } : null;
  } catch { return null; }
}
/** Kỹ năng em thi lại lần này (không lấy từ lần trước) — "thi lại W". */
export const kyNangThiLai = (ll: LayLaiThi): ('l' | 'r' | 'w' | 's')[] => (['l', 'r', 'w', 's'] as const).filter((k) => !ll.kn.includes(k));

/** TK-L: lộ trình FT còn chờ kết quả thi thật (chưa đủ 4 kỹ năng, không "Không thi") → "Kết thúc học" chưa lưu trữ. */
export function canChoThiThat(c: { laFt: boolean; cu?: boolean } & DiemThi): boolean {
  return c.laFt && !c.cu && !c.khongThi && [c.l, c.r, c.w, c.s].some((d) => d === null);
}
/** Kết quả CŨ (trước PR-TK, ngăn "Kết luận lộ trình"): có Overall hoặc kết luận chọn tay ≠ chưa rõ → đã có kết quả, không còn "chờ". */
export const coKetQuaCu = (c: { outcome?: string | null; outcome_score?: number | null }): boolean =>
  (c.outcome_score ?? null) !== null || (!!c.outcome && c.outcome !== 'unknown');

/**
 * OV-13q (chủ SP 16/10) — "ĐÃ THI XONG · HẠN 1 TUẦN": MỘT hàm trạng thái sau thi cho Công việc, Tổng quan, Học viên & Lớp, hồ sơ.
 * Ngày thi = ngày thi thật đã nhập, không thì ngày dự kiến; LT-SV (Q-C3 ① 21/10): chỉ tuần / chỉ tháng = "chưa chốt ngày" → KHÔNG có ngày thi (không
 * bịa ngày, không thành "đã thi"); không có dự kiến nào → ngày đóng lộ trình (giữ luật nhắc cũ). Từ HÔM SAU ngày thi: "Đã thi · chờ kết quả". Hạn gốc = ngày thi + 7, dùng chung cho Cập nhật kết quả và Chọn bước tiếp;
 * gia hạn (`han_sau_thi`) chỉ có hiệu lực khi muộn hơn hạn gốc (sửa ngày thi → hạn tính lại, gia hạn muộn hơn thì giữ). Bước tiếp: hạn = muộn hơn của
 * hạn đó và ngày có kết quả + 7 (SV-TVV-VIEC, 21/10-TVV: hạn 1 tuần từ khi có KQ; sửa kết quả không dời). Không chặn gì — chỉ là hạn.
 * SV-TVV-VIEC: "Đã thi · chờ kết quả" (việc Cập nhật KQ thi thật của TVV) KHÔNG hạn — `han` null, không quá hạn.
 * Vào: dòng `learning_cycles` (+ `exam_week` = thứ Hai tuần thi dự kiến, `ngay_kq` = ngày có kết quả lần đầu).
 */
export const NGAY_HAN_SAU_THI = 7;
export type GiaiDoanSauThi = 'chua_thi' | 'da_thi_cho_kq' | 'cho_buoc_tiep' | 'xong';
export type DongSauThi = {
  thi_that_ngay?: string | null; exam_date?: string | null; exam_week?: string | null; exam_month?: string | null; ended_at?: string | null;
  thi_that_khong_thi?: number | boolean | null; thi_that_l?: number | null; thi_that_r?: number | null; thi_that_w?: number | null; thi_that_s?: number | null;
  outcome?: string | null; outcome_score?: number | null; buoc_tiep?: string | null; ngay_kq?: string | null;
  han_sau_thi?: string | null; han_sau_thi_so_lan?: number | null;
};
export type TrangThaiSauThi = {
  giaiDoan: GiaiDoanSauThi; ngayThi: string | null; hanGoc: string | null; han: string | null;
  daGiaHan: boolean; soLanGiaHan: number; quaHan: boolean;
};
export function ngayThiSauThi(c: DongSauThi): string | null {
  const ngay = (v: string | null | undefined) => (v && /^\d{4}-\d{2}-\d{2}/.test(v) ? v.slice(0, 10) : null);
  if (ngay(c.thi_that_ngay)) return ngay(c.thi_that_ngay);
  if (ngay(c.exam_date)) return ngay(c.exam_date);
  if (ngay(c.exam_week) || (c.exam_month && /^\d{4}-\d{2}$/.test(c.exam_month))) return null;
  return ngay(c.ended_at);
}
export function trangThaiSauThi(c: DongSauThi, homNay: string): TrangThaiSauThi {
  const coKq = !!c.thi_that_khong_thi || [c.thi_that_l, c.thi_that_r, c.thi_that_w, c.thi_that_s].every((x) => x !== null && x !== undefined) || coKetQuaCu(c);
  const ngayThi = ngayThiSauThi(c);
  const hanGoc = ngayThi ? addDaysIso(ngayThi, hanTai('buoc_tiep_sau_thi', ngayThi).ngay) : null;   // QTV2-HAN
  const gh = c.han_sau_thi ? c.han_sau_thi.slice(0, 10) : null;
  const daGiaHan = !!gh && (!hanGoc || gh > hanGoc);
  let han = daGiaHan ? gh : hanGoc;
  const giaiDoan: GiaiDoanSauThi = coKq ? (c.buoc_tiep ? 'xong' : 'cho_buoc_tiep') : ngayThi && ngayThi < homNay ? 'da_thi_cho_kq' : 'chua_thi';
  const nkq = c.ngay_kq ? c.ngay_kq.slice(0, 10) : null;
  /* 21/10-TVV: hạn Chọn bước tiếp = muộn hơn của hạn gốc (ngày thi + 7 / gia hạn) và ngày có kết quả + 7 — không có ngày thi thì chỉ ngày có KQ + 7. */
  const mocKq = nkq ? addDaysIso(nkq, hanTai('buoc_tiep_sau_thi', nkq).ngay) : null;
  if (giaiDoan === 'cho_buoc_tiep' && mocKq && (!han || mocKq > han)) han = mocKq;
  if (giaiDoan === 'da_thi_cho_kq') han = null;
  return {
    /* rà #436: hạn đang dùng đến từ ngày có kết quả (muộn hơn gia hạn) → không ghi "đã gia hạn". */
    giaiDoan, ngayThi, hanGoc, han, daGiaHan: daGiaHan && han === gh, soLanGiaHan: c.han_sau_thi_so_lan ?? 0,
    quaHan: (giaiDoan === 'da_thi_cho_kq' || giaiDoan === 'cho_buoc_tiep') && !!han && homNay > han,
  };
}
/**
 * OV-15a (mockup 1 §1d): hàng ĐÃ THI — nền cả hàng + chip; ngoài hai giai đoạn đó → null (hàng thường).
 * N153 (chủ SP 08/12): MỘT nhãn mọi nơi — "Thi thật xong · chờ KQ" / "Thi thật xong · chờ bước tiếp" (bằng `chuSauThi`).
 * Cùng `trangThaiSauThi` với chữ dài (`chuSauThi`) và lọc "Đã thi · chờ kết quả".
 */
export function chipSauThi(s: Pick<TrangThaiSauThi, 'giaiDoan'> | null | undefined): string | null {
  if (!s) return null;
  return chuSauThi(s);
}
/** Chữ trạng thái sau thi thật — đầu hồ sơ, panel một em, cột Lịch thi, HV của tôi (N153, chủ SP 08/12: "Thi thật xong · chờ KQ / chờ bước tiếp"; không ghép hạn). */
export function chuSauThi(s: Pick<TrangThaiSauThi, 'giaiDoan'>): string | null {
  if (s.giaiDoan !== 'da_thi_cho_kq' && s.giaiDoan !== 'cho_buoc_tiep') return null;
  return s.giaiDoan === 'da_thi_cho_kq' ? t('Thi thật xong · chờ KQ') : t('Thi thật xong · chờ bước tiếp');
}

/** Q2: lượt đại diện cho bảng cả lớp FT — MT cuối có OVR (không huỷ); không có → MT cuối bất kỳ. */
export function luotDaiDien<T extends { attemptNo: number; huy: boolean; overall: number | null }>(luot: T[]): T | null {
  const theoSo = [...luot].sort((a, b) => b.attemptNo - a.attemptNo);
  return theoSo.find((l) => !l.huy && l.overall !== null) ?? theoSo[0] ?? null;
}

/**
 * Bảng MT tách W1 · W2 (chủ SP 12/11 — Tổng kết lộ trình, Tổng kết lớp). Lượt CŨ chỉ có điểm W gộp (chưa tách task) → W ở cả hai ô, không mất điểm.
 * `diemCua(k)`: điểm của kỹ năng `writing1` · `writing2` · `writing` (null = không có).
 */
export function diemW12(diemCua: (k: string) => number | null | undefined): { w1: number | null; w2: number | null } {
  const w1 = diemCua('writing1') ?? null; const w2 = diemCua('writing2') ?? null;
  if (w1 === null && w2 === null) { const w = diemCua('writing') ?? null; return { w1: w, w2: w }; }
  return { w1, w2 };
}

/** 'W2 MAY – W3 SEP' · 'W1 JUN – nay'. */
/** K6-L02: đầu khoảng tuần ghi trên màn: Tuần bắt đầu LT (thứ Hai) của lộ trình Fast Track (có `route`; lớp thường luôn từ ngày mở, HV vào giữa chừng không tính từ đầu khoá); chưa có, hoặc sau ngày đóng, thì ngày mở lộ trình. Chỉ để hiện, không dùng để cắt dữ liệu theo lộ trình. */
export const tuanDauLt = (route: string | null | undefined, tuanLt: string | null | undefined, mo: string | null, dong: string | null): string | null => (route && tuanLt && (!dong || tuanLt <= dong.slice(0, 10)) ? tuanLt : mo);

export function khoangTuan(batDau: string | null, ketThuc: string | null, homNay: string): string {
  if (!batDau) return O_TRONG;
  return `${tuanLich(batDau, homNay)} – ${ketThuc ? tuanLich(ketThuc, homNay) : 'nay'}`;
}
