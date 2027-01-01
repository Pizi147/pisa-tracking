/**
 * Ý THỨC — VI PHẠM VÀ BIỆN PHÁP XỬ LÝ (module thứ chín, chốt 21/09/2026).
 *
 * Đặc tả: `thiet-ke/Y_THUC_VI_PHAM_VA_BIEN_PHAP.md`. Luật: rule book mục 18. Nguồn của chủ sản phẩm:
 * `thiet-ke/NGUON-Rule-Y-thuc-2026-09-21.md`.
 *
 * HAI HỆ HOÀN TOÀN KHÁC NHAU. Học thuật theo dõi một VẤN ĐỀ qua nhiều tuần bằng Case; Ý thức ghi từng SỰ VIỆC bằng một
 * Vi phạm độc lập rồi GVCN Ghi nhận hoặc Xác nhận xử lý theo thang (v4). Không ép hai hệ dùng chung một vòng đời — không có đợt,
 * không đo cải thiện; hạn Ý thức là 5 ngày (bắt buộc xử lý / vi phạm Mới).
 *
 * File này chỉ có TỪ VỰNG và LUẬT THUẦN (không đụng database) để máy chủ và giao diện đọc cùng một nơi.
 */

import { hanTai } from './hanMacDinh.ts';
import { ENTRY_SKILLS } from './skills.ts';
import { boMonLich, khongChiaMon, programmeOf } from './normal.ts';
import { hanTheoNgay } from './cases.ts';
import { NGAY_HOAN_VIEC_CON, cauBaoPh } from './baoPhTvv.ts';
import { addDaysIso } from './sos.ts';
import { mondayOfDate } from './week.ts';
import { ngayNgan, ngayTheoGioVN } from './display.ts';
import { tachKhac } from './khac.ts';
import { chuMotDong } from './chuDinhDang.ts';
import type { LoiTruong } from './loiForm.ts';
import { t } from '../i18n/index.ts';

/**
 * Y03 — ba khu vực Ý thức của GVCN nằm ở tab `Ý thức` của hồ sơ LỚP, cộng tab `Ý thức` ở hồ sơ học viên (không thêm khu vực cấp chính).
 * Y04 — năm nhóm vi phạm (`VIOLATION_CATEGORIES`), bỏ `Tham gia trên lớp`.
 * Y01, Y02, chuỗi Thư cảnh cáo 1→2→3, chín loại biện pháp, "Đang chuẩn bị" và cảnh báo mềm 5 ngày (W01–W06) của v3 đã THAY bằng luật v4
 * ở cuối file (PR-YT4, đặc tả 27/09 §5.4).
 */

// ---------------------------------------------------------------- vi phạm

/** NĂM NHÓM (Y04), xếp theo thứ tự bày ra. Không chỗ nào dựa vào vị trí trong mảng. */
export const VIOLATION_CATEGORIES = ['attendance', 'homework', 'conduct', 'classroom', 'other'] as const;
export type ViolationCategory = (typeof VIOLATION_CATEGORIES)[number];
export const VIOLATION_CATEGORY_LABEL: Record<ViolationCategory, string> = {
  attendance: t('Chuyên cần'),
  homework: t('BTVN'),
  conduct: t('Thái độ / hành vi'),
  classroom: t('Kỷ luật lớp học'),
  other: t('Khác'),
};
/** AUDIT-1611 B3-07: 2–3 câu hay dùng theo Nhóm — chip bấm là điền ô "Vi phạm" (sửa được). "Khác" không gợi ý. Web dịch lúc vẽ (`dich`). */
export const GOI_Y_VI_PHAM: Record<ViolationCategory, readonly string[]> = {
  attendance: [t('Đi muộn'), t('Nghỉ không phép'), t('Về sớm')],
  homework: [t('Không nộp BTVN'), t('Nộp thiếu BTVN'), t('Nộp BTVN muộn')],
  conduct: [t('Dùng điện thoại trong giờ'), t('Nói chuyện riêng'), t('Thái độ chưa đúng mực')],
  classroom: [t('Không mang tài liệu'), t('Làm việc riêng'), t('Không tham gia hoạt động')],
  other: [],
};
/** Đợt 40b: ô "Vi phạm" tách theo " · " (dấu thừa bị bỏ) · bấm một câu hay dùng: chưa có thì nối thêm, có rồi thì gỡ. */
const doanTen = (ten: string): string[] => ten.split(/(?:^|\s)·(?=\s|$)/).map((x) => x.trim()).filter(Boolean);
const cungCau = (cau: string) => (x: string) => x.toLocaleLowerCase('vi') === cau.trim().toLocaleLowerCase('vi');
export const coCau = (ten: string, cau: string): boolean => doanTen(ten).some(cungCau(cau));
export function batTatCau(ten: string, cau: string): string {
  const ds = doanTen(ten);
  return (coCau(ten, cau) ? ds.filter((x) => !cungCau(cau)(x)) : [...ds, cau]).join(' · ');
}

/** Đổi nhóm của dữ liệu cũ: `Tham gia trên lớp` (participation) đã bỏ, đổi sang `Thái độ / hành vi` (Y04). */
export function legacyTopicToViolationCategory(topic: string | null | undefined): ViolationCategory {
  switch (topic) {
    case 'attendance': return 'attendance';
    case 'homework': return 'homework';
    case 'participation': return 'conduct';
    default: return 'other';
  }
}

/** PR-LUI-a (chủ sản phẩm 06/10): ô "Vi phạm" ngắn, bắt buộc — dòng chính ở mọi danh sách. "Mô tả" không bắt buộc (≤ 2000, máy chủ `chuTuDo`). */
export const VI_PHAM_TEN_TOI_THIEU = 3;
export const VI_PHAM_TEN_TOI_DA = 60;
/** Một học viên, một lần Lưu: tối đa số dòng vi phạm này. */
export const VI_PHAM_TOI_DA_DONG = 10;
/** Một request ghi tối đa số học viên này (10 s của Netlify; cùng mẫu `LO_HANG_LOAT_EM`). Web chia lô bằng `chiaLo`. */
export const LO_GHI_VI_PHAM = 8;
/** Một lần Lưu tối đa số học viên này (một lớp). */
export const TOI_DA_EM_GHI_VI_PHAM = 60;

export function kiemTenViPham(text: unknown): string | null {
  const n = String(text ?? '').trim().length;
  if (n === 0) return t('Nhập vi phạm');   // Đợt 71i3: câu báo, không trùng tên nút "Ghi vi phạm"
  if (n < VI_PHAM_TEN_TOI_THIEU) return t('Cần ít nhất {VI_PHAM_TEN_TOI_THIEU} ký tự (đang có {n})', { VI_PHAM_TEN_TOI_THIEU, n });
  if (n > VI_PHAM_TEN_TOI_DA) return t('Tối đa {VI_PHAM_TEN_TOI_DA} ký tự (đang có {n})', { VI_PHAM_TEN_TOI_DA, n });
  return null;
}

/**
 * VI-PHAM-NHIEU (N82, chủ SP 30/11): một lần ghi chọn nhiều nhóm / nhiều hoặc không kỹ năng = MỘT vi phạm. DB: `category` / `skill` = giá trị đầu,
 * `nhom_ds` / `ky_nang_ds` = mọi giá trị (dấu phẩy) khi > 1. Mọi nơi đọc đi qua hai hàm này.
 */
export const nhomViPham = (r: { category: string; nhom_ds?: string | null }): string[] => (r.nhom_ds ? r.nhom_ds.split(',') : [r.category]);
export const kyNangViPham = (r: { skill?: string | null; ky_nang_ds?: string | null }): string[] => (r.ky_nang_ds ? r.ky_nang_ds.split(',') : r.skill ? [r.skill] : []);
/** Giá trị ghi DB của một danh sách: [cột đơn = giá trị đầu, cột `_ds` = cả danh sách khi > 1]. */
export const cotViPham = (xs: readonly string[]): [string | null, string | null] => [xs[0] ?? null, xs.length > 1 ? xs.join(',') : null];
/** Nhãn nhiều nhóm: "BTVN · Chuyên cần". */
export const nhanNhomViPham = (ds: readonly string[]): string => ds.map((c) => VIOLATION_CATEGORY_LABEL[c as ViolationCategory] ?? c).join(' · ');
/**
 * N82: số LẦN một vi phạm tính vào luật 3 vi phạm / 2 tuần (và bậc theo đó) — MỘT lần ghi = 1, dù chọn nhiều nhóm (chủ SP 30/11 "Một lần").
 * Đổi luật ("mỗi nhóm một lần") thì đổi ĐÚNG hàm này.
 */
export const soLanCuaViPham = (_v: unknown): number => 1;

/** Lỗi ô của panel Ghi vi phạm (web dùng cho `useLoiForm`): khoá `hoc-vien`, `nhom-1`, `ten-1`, `nhom-2`… (số dòng bắt đầu từ 1). */
export function dsLoiGhiViPham(i: { hocVien: readonly number[]; dong: readonly { nhom: string | readonly string[]; ten: string }[] }): LoiTruong[] {
  const out: LoiTruong[] = [];
  if (!i.hocVien.length) out.push({ khoa: 'hoc-vien', nhan: t('Học viên'), lyDo: t('Chọn ít nhất một học viên') });
  /* Nhiều học viên = MỘT vi phạm chung (Q1). Báo ngay tại ô, không gửi để máy chủ từ chối cả lô. */
  else if (i.hocVien.length > 1 && i.dong.length > 1) out.push({ khoa: 'hoc-vien', nhan: t('Học viên'), lyDo: t('Chọn nhiều học viên thì ghi một vi phạm.') });
  i.dong.forEach((d, k) => {
    const so = i.dong.length > 1 ? ` ${k + 1}` : '';
    if (!d.nhom.length) out.push({ khoa: `nhom-${k + 1}`, nhan: t('Nhóm{so}', { so }), lyDo: t('Chọn Nhóm') });
    const loi = kiemTenViPham(d.ten);
    if (loi) out.push({ khoa: `ten-${k + 1}`, nhan: t('Vi phạm{so}', { so }), lyDo: loi });
    /* G3-19 (bắt buộc Môn khi dạy từ 2 môn) bỏ theo chủ SP 29/11: kỹ năng chọn nhiều hoặc để trống. */
  });
  return out;
}

const catNgan = (s: string) => {
  if (s.length <= VI_PHAM_TEN_TOI_DA) return s;
  const cach = s.lastIndexOf(' ', VI_PHAM_TEN_TOI_DA - 1);
  return `${s.slice(0, cach > 30 ? cach : VI_PHAM_TEN_TOI_DA - 1).trimEnd()}…`;
};
/**
 * DỮ LIỆU CŨ chỉ có `description` (cột `ten` NULL): tách KHI ĐỌC, không đổi DB. Ngắn → thành Vi phạm, mô tả rỗng;
 * dài → Vi phạm = cắt ở chữ gần 60 + "…", mô tả giữ nguyên; "Khác" dạng `A — B` (T13) → A / B.
 */
export function tachTenMoTa(ten: string | null | undefined, moTa: string | null | undefined, category: string): { ten: string; moTa: string } {
  const m = (moTa ?? '').trim();
  if (ten && ten.trim()) return { ten: ten.trim(), moTa: m };
  if (category === 'other') {
    const k = tachKhac(m);
    if (k.ghiRo) return k.ghiRo.length <= VI_PHAM_TEN_TOI_DA ? { ten: k.ghiRo, moTa: k.moTa } : { ten: catNgan(k.ghiRo), moTa: m };
  }
  /* N174: mô tả có định dạng (ô soạn) → tên cắt từ chữ trơn một dòng, không mang ký hiệu. Chữ cũ chỉ có `*` / `_` lẻ (không ký hiệu ô soạn) giữ nguyên
     (PTA rà #2784: `chuTron` nuốt `*` / `_`). Ngắn → tên đủ chữ, mô tả rỗng (không lặp tên, kể cả nhiều dòng). */
  const tron = /\*\*|__|\]\(|\n/.test(m) ? chuMotDong(m) || m : m;
  return tron.length <= VI_PHAM_TEN_TOI_DA ? { ten: tron, moTa: '' } : { ten: catNgan(tron), moTa: m };
}

/**
 * Môn của một vi phạm — TÙY CHỌN (V02/V04). Lớp Fast Track phân công Writing thành hai task, lớp thường có một môn Writing
 * và Pronunciation, nên danh sách này là hợp của hai bộ.
 */
/* N126 ⑳ (GV báo 02/12): + môn gộp KET / PET (`listening_speaking`, `reading_writing` — OV-6b2) — trước đây web cho chọn nhưng máy chủ từ chối. */
export const VIOLATION_SKILLS = ['listening', 'reading', 'writing1', 'writing2', 'writing', 'speaking', 'pronunciation', 'listening_speaking', 'reading_writing'] as const;
export const VIOLATION_SKILL_LABEL: Record<string, string> = {
  listening: 'Listening', reading: 'Reading', writing1: 'Writing Task 1', writing2: 'Writing Task 2',
  writing: 'Writing', speaking: 'Speaking', pronunciation: 'Pronunciation',
  listening_speaking: 'Listening + Speaking', reading_writing: 'Reading + Writing',
};

/** K5-47: DANH SÁCH CHỌN môn vi phạm theo chương trình của lớp. FT/không rõ: 5 ô nhập · lớp thường: bộ môn · Pre FOU: không chọn môn.
 *  `VIOLATION_SKILLS` giữ nguyên để máy chủ vẫn nhận dữ liệu cũ. */
export function monViPham(ct: string | null | undefined, /** Bộ môn chương trình (máy chủ gửi) — chương trình có môn tự đặt. */ skills?: readonly string[] | null): readonly string[] {
  const c = programmeOf(ct);
  if (!c || c === 'FT') return ENTRY_SKILLS;
  return khongChiaMon(c, skills) ? [] : boMonLich(c, skills);
}

// ================================================================ LUẬT v4 (PR-YT4, đặc tả 27/09 §5.4) — MỘT HÀM TRẠNG THÁI

/**
 * THANG BẮT BUỘC (V4-8, Q27-1; chủ sản phẩm sửa 02/10). Bậc = vị trí + 1 (Q3: không lưu cột bậc — bậc đọc từ `kind`). WL = thư cảnh cáo.
 * Mạch chính: RP 1.1 › RP 1.2 › WL1 › RP 2.1 + M › RP 2.2 › WL2 (tên N346). Bậc 4 là MỘT lần xử lý (Report 4 kèm
 * Meeting CX/GĐCN). Không bậc nào trong thang cần QL.
 * SAU WL 2: Report 7, 8, 9… tăng số mãi (`report_N`, N ≥ 7, số = bậc) — KHÔNG liệt kê ở đây vì không có giới hạn trên.
 * WL 3 và mọi phương án khác chỉ đi bằng đề xuất QL duyệt (`NGOAI_THANG`).
 */
export const THANG = ['report_1', 'report_2', 'wl_1', 'report_4_meeting', 'report_5', 'wl_2'] as const;
/**
 * N568 (chủ SP 30/12): lộ trình RF có thang riêng RP1 › WL1 › RP2 + M › WL2 › RP 3.1 › RP 3.2…: bỏ bậc 2 và 5, bậc 1 và 4 mang mã riêng để tên đi theo lần xử lý.
 * SỐ BẬC giữ như thang thường nên mọi phép so bậc, thống kê không đổi. `rf` = lộ trình đang tính của HV là RF (`EmYThuc.rf`), không theo lớp.
 * Có từ trước (lời chủ SP sau đó): RP 1.1 / RP 1.2 → RP1, RP 2.1 + M / RP 2.2 → RP2 + M, chỉ đổi tên. Bậc quy ở `bacTheoThang`; mã lần xử lý: migrate `prDot69` + trigger khi đổi lộ trình.
 */
const RIENG_RF: Readonly<Record<number, KindRf>> = { 1: 'rp_1', 4: 'rp_2_meeting' };
type KindRf = 'rp_1' | 'rp_2_meeting';
const BO_O_RF: readonly number[] = [2, 5];
/** Bậc theo thang của HV: RF không có bậc 2, 5 nên về bậc 1, 4 (cùng RP1, cùng RP2 + M). */
export const bacTheoThang = (bac: number, rf: boolean): number => (rf && BO_O_RF.includes(bac) ? bac - 1 : bac);
/** Mọi mã nằm trên thang tới WL2 (hai thang) — dùng cho câu SQL liệt kê mã. */
export const KIND_THANG: readonly string[] = [...THANG, ...Object.values(RIENG_RF)];
/** OV-13d (Q5): tên bậc 0 khi Xác nhận cấp bậc — em chưa từng bị xử lý trước khi dùng web. */
export const BAC_0_NHAN = t('Chưa có xử lý vi phạm');
/** Bậc đầu tiên sau `THANG` (Report 7). */
export const BAC_REPORT_TIEP = THANG.length + 1;
/** Ngoài thang (V4-9): luôn cần QL, KHÔNG đẩy bậc (T28, M-11). WL 3 nằm ở đây từ 02/10. */
export const NGOAI_THANG = ['wl_3', 'meeting_cx', 'suspension', 'other'] as const;
/** N282 (chủ SP 19/12): bậc xử lý có Meeting CX/GĐCN — lần xử lý có hiệu lực sinh Xếp lịch họp + Kết quả meeting. */
export const BAC_CO_MEETING: readonly string[] = ['report_4_meeting', 'rp_2_meeting', 'meeting_cx'];
export const MEASURE_KINDS = [...THANG, ...NGOAI_THANG] as const;
/** N524 ⑤ (chủ SP 27/12): "Báo PH, không nâng bậc" của HV chưa đủ 3 vi phạm / 2 tuần, lưu là lần xử lý loại `other` mang tên này: ngoài thang nên bậc giữ nguyên, không họp,
 *  không đòi thư WL. Đủ 3 thì vẫn là đề xuất gửi Head (bậc thang ≤ bậc hiện tại). */
export const TEN_KHONG_NANG = t('Không nâng bậc VP');
/** Tên một LẦN xử lý ở Tuyến, Lịch sử, khung lần đó: quyết định không nâng bậc (`KHONG_NANG_SQL`) thì nói thế, không ghi tên bậc HV đang giữ. */
export const tenLanXuLy = (kind: string, customName: string | null | undefined, khongNang: unknown): string => (khongNang ? TEN_KHONG_NANG : nhanLoaiXuLy(kind, customName));
export const laKhongNang = (kind: string | null | undefined, customName: string | null | undefined): boolean => kind === 'other' && customName?.trim() === TEN_KHONG_NANG;
export const CHU_DU_BA = t('HV vừa đủ 3 vi phạm / 2 tuần: không nâng bậc thì ghi lý do và gửi Head duyệt.');
/** Đợt 61: HV chưa có bậc thì không có gì để giữ, nút "Không nâng bậc VP" tắt: câu báo không chỉ sang Head. */
export const chuDuBa = (bac: number): string => (bac > 0 ? CHU_DU_BA : t('HV vừa đủ 3 vi phạm / 2 tuần và chưa có bậc để giữ: xử lý bằng cách nâng bậc.'));
/** N146 (chủ SP 06/12, sửa N117 riêng cho WL): lần xử lý WL 1 / 2 / 3 chỉ CHỐT khi có ≥ 1 tệp / liên kết hợp lệ — máy chủ kiểm, web báo tại chỗ Tệp. */
export const laWl = (kind: string): boolean => kind === 'wl_1' || kind === 'wl_2' || kind === 'wl_3';
export const CHU_WL_CAN_BANG_CHUNG = t('WL cần ít nhất 1 tệp hoặc liên kết riêng (thư WL) — tệp từ vi phạm không tính.');
/** N146: Head Duyệt đề xuất WL đã mất bằng chứng — thẻ chỉ có Duyệt / Từ chối: chỉ đường Từ chối để người gửi gửi lại kèm tệp. */
export const CHU_WL_DUYET_THIEU = t('Đề xuất WL chưa có tệp hoặc liên kết làm bằng chứng — Từ chối để người gửi đề xuất lại kèm tệp.');
export type MeasureKind = (typeof MEASURE_KINDS)[number];
/** N346 (chủ SP 22/12): MỘT tên cho mỗi bậc ở mọi màn, văn bản PH, Excel, bản Anh. Chỉ là chữ hiện: `kind` lưu trong DB không đổi. */
export const MEASURE_KIND_LABEL: Record<MeasureKind | KindRf, string> = {
  report_1: 'RP 1.1', report_2: 'RP 1.2', wl_1: 'WL1', report_4_meeting: 'RP 2.1 + M', report_5: 'RP 2.2', wl_2: 'WL2',
  rp_1: 'RP1', rp_2_meeting: 'RP2 + M',   // N568: lộ trình RF
  wl_3: 'WL3', meeting_cx: t('Meeting CX/GĐCN'), suspension: t('Đình chỉ học tạm thời'), other: t('Khác'),
};

/** `report_7`, `report_8`… (sau WL 2) → số; loại khác → 0. Số < 7 không hợp lệ (đã có trong `THANG`). */
const soReportTiep = (kind: string): number => {
  const m = /^report_(\d+)$/.exec(kind);
  return m && Number(m[1]) >= BAC_REPORT_TIEP ? Number(m[1]) : 0;
};

/** `kind` của một bậc (≥ 1): trong thang → tên cố định; sau WL 2 → `report_{bậc}`. RF (N568): bậc 1, 4 (và 2, 5 cũ) mã riêng. */
export function kindCuaBac(bac: number, rf: boolean): string {
  return (rf && RIENG_RF[bacTheoThang(bac, rf)]) || (bac <= THANG.length ? THANG[bac - 1] : `report_${bac}`);
}
/** Các bậc tới WL2 của thang HV, thấp đến cao. */
export const thangCua = (rf: boolean): { bac: number; kind: string }[] =>
  THANG.map((_, i) => i + 1).filter((b) => !rf || !BO_O_RF.includes(b)).map((bac) => ({ bac, kind: kindCuaBac(bac, rf) }));

/** Tên một lần xử lý. Có tên riêng (loại `Khác`, hoặc câu đọc dùng `TEN_LAN_SQL`) thì dùng tên riêng. Loại lạ (dòng cũ còn sót trong DB thử — Q2) → `Xử lý (loại cũ)`. */
export function nhanLoaiXuLy(kind: string, customName?: string | null): string {
  if (customName?.trim()) return customName.trim();
  if (kind === 'report_tiep') return t('RP 3.1 trở lên');
  const n = soReportTiep(kind);
  if (n) return `RP 3.${n - THANG.length}`;
  return (MEASURE_KIND_LABEL as Record<string, string>)[kind] ?? t('Xử lý (loại cũ)');
}

/**
 * Khoá thống kê "theo loại" (Excel, `bien-phap-theo-loai`): mười loại + `report_tiep` (gộp Report 7 trở lên) + `loai-cu` cho dòng lạ
 * của dữ liệu cũ (Q2) — để tổng các loại luôn bằng tổng chỉ số.
 */
export const KHOA_LOAI_XU_LY = [...MEASURE_KINDS, 'report_tiep', 'loai-cu'] as const;
export type KhoaLoaiXuLy = (typeof KHOA_LOAI_XU_LY)[number];
export function khoaLoaiXuLy(kind: string): KhoaLoaiXuLy {
  if (soReportTiep(kind)) return 'report_tiep';
  if (laLoaiThang(kind)) return THANG[bacCuaLoai(kind) - 1];   // N568: RP1 cùng dòng RP 1.1, RP2 + M cùng dòng RP 2.1 + M
  return (MEASURE_KINDS as readonly string[]).includes(kind) ? (kind as MeasureKind) : 'loai-cu';
}

/** Bậc (≥ 1) của một loại trong thang, kể cả Report 7+; 0 khi ngoài thang hoặc loại lạ. */
export function bacCuaLoai(kind: string): number {
  const i = (THANG as readonly string[]).indexOf(kind);
  return i >= 0 ? i + 1 : Number(Object.keys(RIENG_RF).find((b) => RIENG_RF[Number(b)] === kind) ?? 0) || soReportTiep(kind);
}
/** Mã trên thang tới WL2 (mọi lộ trình). */
export const laLoaiThang = (kind: string): boolean => KIND_THANG.includes(kind);
/** LUAT-5: loại thang ở bậc hiện tại hoặc thấp hơn = "xử lý không tăng bậc" (em chưa có bậc thì không có). */
export const khongTangBac = (kind: string, bac: number): boolean => laLoaiThang(kind) && bacCuaLoai(kind) <= bac;

/**
 * Trạng thái một lần xử lý. `done` = đã xong (tự làm, hoặc QL duyệt rồi GVCN bấm Đã thực hiện) · `nhap` = đề xuất đang soạn để tải
 * bằng chứng (NỘI BỘ, không bao giờ hiện, không vào trạng thái — Q10) · `cho_duyet` · `da_duyet` (chờ Đã thực hiện) · `tu_choi` ·
 * `thu_hoi` (LUAT-5: QL duyệt thu hồi — giữ dòng + lịch sử, KHÔNG vào trạng thái: `trangThaiYThuc` tách sang `em.thuHoi`).
 */
/** `huy` (N125 ②, chủ SP 02/12): máy rút HẾT vi phạm của lần → huỷ, KHÔNG tính bậc; 3 ngày sau vào Thùng rác loại `xu_ly`.
 *  `thay_the` (N159 x4): lần cũ đã được thay bằng đề xuất đổi bậc Head duyệt (`thay_cho`) — không tính bậc, giữ dòng để xem. */
export const MEASURE_STATUSES = ['done', 'nhap', 'cho_duyet', 'da_duyet', 'tu_choi', 'thu_hoi', 'huy', 'thay_the', 'rut'] as const;
export type MeasureStatus = (typeof MEASURE_STATUSES)[number];
export const XU_LY_STATUS_LABEL: Record<MeasureStatus, string> = {
  done: t('Đã xử lý'), nhap: t('Đang soạn'), cho_duyet: t('Chờ Head duyệt'), da_duyet: t('Đã duyệt · chờ thực hiện'), tu_choi: t('Head từ chối'),
  thu_hoi: t('Đã thu hồi'), huy: t('Đã huỷ (hết vi phạm)'), thay_the: t('Đã thay (Head duyệt đổi bậc)'), rut: t('Đã rút (đề xuất đổi bậc)'),
};

/** Hạn Ý thức: 5 ngày, tính cả ngày bắt đầu (T26, M-16). */
export const HAN_Y_THUC_NGAY = 5;

export const TRANG_THAI_VP = ['moi', 'da_ghi_nhan', 'can_xu_ly', 'qua_han', 'cho_duyet', 'da_xu_ly'] as const;
export type TrangThaiVp = (typeof TRANG_THAI_VP)[number];
export const TRANG_THAI_VP_LABEL: Record<TrangThaiVp, string> = {
  moi: t('Chờ xử lý'), da_ghi_nhan: t('Đã ghi nhận'), can_xu_ly: t('Cần xử lý'), qua_han: t('Quá hạn'), cho_duyet: t('Chờ Head duyệt'), da_xu_ly: t('Đã xử lý'),
};

export type ViPhamVao = {
  id: number; occurredOn: string; reportedOn: string;
  /** N158: ngày (giờ VN) của lần xử lý ĐẦU TIÊN ghi sau vi phạm (và sau lần Khôi phục) mà KHÔNG gồm vi phạm này — null = chưa bị bỏ ra. */
  boRaTu?: string | null;
  /** N246: ngày (giờ VN) GVCN "Chỉ ghi nhận" (`ghi_nhan_luc`, kể cả dấu "Đã xem" cũ / máy lúc deploy) còn hiệu lực — Khôi phục sau đó thì null. */
  ghiNhan?: string | null;
  /** N246: ngày (giờ VN) Khôi phục gần nhất — hạn chờ quyết đặt lại từ đây. */
  khoiPhuc?: string | null;
  /** N504: ngày (giờ VN) GV gửi lại vi phạm bị trả gần nhất — hạn xử lý không sớm hơn `NGAY_HOAN_VIEC_CON` ngày từ đây (như Trao đổi với PH). */
  guiLai?: string | null;
  /** LG-12: người ghi yêu cầu GVCN xử lý (`yeu_cau_xu_ly`) · ngày GVCN "Không xử lý" (null = chưa / đã Hoàn tác). */
  yeuCau?: boolean; khongXuLy?: string | null;
  /** N50 (5) (rà PTA ④): Quản lý "Không xử lý" VƯỢT luật — vi phạm ra khỏi luật 3 / 2 tuần như đã đóng (việc xử lý hết). */ vuotLuat?: boolean;
  /** Lưu trữ (chủ SP 26/11): vi phạm chưa xử lý ghi TRƯỚC lần Quay lại học thật gần nhất — dừng hẳn, không mở lại (ra khỏi luật, không việc, không hạn). */ dungLuuTru?: boolean;
  /** N203: vi phạm của lộ trình đã kết thúc (ngoài chuỗi lộ trình đang tính, như bậc) — chỉ xem: ra khỏi luật, không việc, không hạn, không chặn. */ loTrinhCu?: boolean;
  xuLy: { id: number; kind: string; status: MeasureStatus; performedOn: string | null; quyetLuc: string | null; customName?: string | null }[];
};
/** `mocLop` = max(ngày vào lớp đang học, ngày Quay lại học) — hạn đặt lại từ đây (M-08). `tamDung`: em đang Tạm dừng (T65).
 *  N246: `dangDi` — em có lần xử lý đang đi (N184): vi phạm chờ quyết gộp vào lần đó, không hạn · `xongGanNhat` — ngày lần xử lý xong gần nhất (hạn chờ quyết không trước ngày này). */
/** N273 c14 (chủ SP 18/12, thay N269 ⑩): em chuyển lớp (mọi kiểu, cả cuối khoá) → hạn tính lại từ ngày vào lớp mới, việc về GVCN mới. */
export type NguCanhHan = { homNay: string; mocLop: string | null; tamDung: boolean; dangDi?: boolean; xongGanNhat?: string | null };

const DONG_VP: ReadonlySet<string> = new Set(['done', 'cho_duyet', 'da_duyet']);
/** Vi phạm "đã đóng bằng xử lý": nằm trong một lần xử lý xong, đang chờ QL, hoặc đã duyệt. Từ chối / nháp không tính. */
export const daDong = (v: Pick<ViPhamVao, 'xuLy' | 'vuotLuat' | 'dungLuuTru' | 'loTrinhCu'>) => !!v.vuotLuat || !!v.dungLuuTru || !!v.loTrinhCu || v.xuLy.some((x) => DONG_VP.has(x.status));
const maxNgay = (...ds: (string | null | undefined)[]) => ds.filter((d): d is string => !!d).map((d) => d.slice(0, 10)).sort().pop() ?? null;
/** Hạn "Đã thực hiện" của lần Head đã duyệt: từ ngày duyệt; N273 c14 — em vào lớp đang học SAU ngày duyệt (chuyển lớp) → tính lại từ ngày vào lớp. */
export const hanThucHienTuMoc = (quyetLuc: string, mocLop: string | null): string => {
  const moc = maxNgay(ngayTheoGioVN(quyetLuc) ?? quyetLuc, mocLop)!;   // Đợt 12 mục 33: giờ quốc tế → ngày Việt Nam
  return hanTheoNgay(moc, hanTai('xu_ly_vi_pham', moc).ngay);
};
const ngayCach = (tu: string, den: string) => Math.round((Date.parse(`${den.slice(0, 10)}T00:00:00Z`) - Date.parse(`${tu.slice(0, 10)}T00:00:00Z`)) / 86_400_000);

/**
 * BẮT BUỘC XỬ LÝ TỪ NGÀY NÀO (T25, V4-2, K5-23, M-10) — Map id vi phạm → ngày; vi phạm không bắt buộc thì không có trong Map.
 *
 *   · Chỉ xét vi phạm CHƯA XỬ LÝ (không nằm trong lần xử lý done | cho_duyet | da_duyet). "Đã ghi nhận" VẪN đếm (V4-6).
 *   · Xét từng v theo `reportedOn` tăng dần: đếm vi phạm chưa xử lý có `occurredOn ∈ [Thứ Hai tuần của v.reportedOn − 7, v.reportedOn]`
 *     và `reportedOn ≤ v.reportedOn`. Đủ ≥ 3 thì mọi vi phạm đó nhận `min(hiện có, v.reportedOn)` — hạn tính từ NGÀY GHI (Q4).
 *   · Vi phạm nằm trong lần xử lý bị QL từ chối → `min(…, quyetLuc)` (V4-10: từ chối → về Cần xử lý).
 *   · LG-12: vi phạm được YÊU CẦU xử lý, GVCN chưa "Không xử lý" → bắt buộc từ `reportedOn` (hạn như luật 3). Đã "Không xử lý" thì chỉ còn đếm luật 3.
 *   · Tính từ `reportedOn`, không đọc hôm nay, nên "dính" tự nhiên: tuần sau vẫn bắt buộc. Sửa/xoá vi phạm thì tự tính lại (Q1).
 */
/** CỬA SỔ LUẬT 3 VI PHẠM / 2 TUẦN: vi phạm ghi ngày `ngay` đếm cùng các vi phạm xảy ra từ Thứ Hai tuần trước (MỘT hàm cho luật, tick mặc định, khối chờ). */
export const dauCuaSoLuat3 = (ngay: string): string => addDaysIso(mondayOfDate(ngay), -7);
/** N126 ㉖a (chủ SP 02/12): vi phạm "Đã xem" còn cộng được thành 3 vi phạm / 2 tuần với vi phạm ghi HÔM NAY → vẫn ở khối "Ý thức đang chờ" (dấu ✓). */
export const conTrongCuaSoLuat3 = (occurredOn: string, homNay: string): boolean => occurredOn.slice(0, 10) >= dauCuaSoLuat3(homNay);

export function batBuocTu(ds: readonly ViPhamVao[]): Map<number, string> {
  const out = new Map<number, string>();
  const dat = (id: number, ngay: string) => { const cu = out.get(id); if (!cu || ngay < cu) out.set(id, ngay); };
  const chua = ds.filter((v) => !daDong(v)).sort((a, b) => a.reportedOn.localeCompare(b.reportedOn) || a.id - b.id);
  for (const v of chua) {
    const tu = dauCuaSoLuat3(v.reportedOn);
    const cung = chua.filter((u) => u.reportedOn <= v.reportedOn && u.occurredOn >= tu && u.occurredOn <= v.reportedOn);
    if (cung.reduce((s, u) => s + soLanCuaViPham(u), 0) >= 3) for (const u of cung) dat(u.id, v.reportedOn);   // N82: một lần ghi = 1 lần
  }
  for (const v of chua) {
    for (const x of v.xuLy) if (x.status === 'tu_choi' && x.quyetLuc) dat(v.id, ngayTheoGioVN(x.quyetLuc) ?? v.reportedOn);
    if (v.yeuCau && !v.khongXuLy) dat(v.id, v.reportedOn);
  }
  return out;
}

export type TrangThaiViPhamKq = {
  t: TrangThaiVp; nhan: string; han: string | null; quaHanNgay: number | null; lyDoQuaHan: 'xu-ly' | 'xem' | null;
  /** Lưu trữ (chủ SP 26/11): vi phạm Dừng — không vào số "đang mở / chờ xử lý" nào. */ dung?: true;
};
/** K6-01: vi phạm thuộc cụm "Chờ xử lý" (chưa vào lần nào, chưa ghi nhận, không Dừng / Không xử lý) — MỘT hàm cho tuyến, khối việc, panel Xử lý. */
export const laChoXuLy = (k: { t: string; dung?: boolean }): boolean => !k.dung && (k.t === 'moi' || k.t === 'can_xu_ly' || k.t === 'qua_han');

/**
 * PR-20b (N242, ca Lê Quang Huy): đợt "Xử lý vi phạm" của em ĐÃ XONG? — không vi phạm chờ, không yêu cầu xử lý còn mở, không lần đang đi / đề xuất chờ.
 * Có → lần cần xem: lần xử lý mới nhất, hoặc đợt "Không xử lý" nếu mới hơn (`lan` null + vi phạm của đợt); không có gì → `dong` (việc tự đóng: vi phạm trả lại / xoá / dừng).
 * N246 (PTA rà #3047): đợt "Chỉ ghi nhận" mới nhất (cùng `ghiNhanLuc`; GVCN tự ghi có dấu = lúc tạo — không tính) mới hơn lần / "Không xử lý" → `ghiNhan` = lúc + vi phạm của đợt.
 * Panel việc mở bằng khoá việc mở (dòng ✓ vừa xong) dùng để vẽ khung việc đã xong thay cho form rỗng "Chờ xử lý 0".
 */
export function dotDaXong(d: {
  viPham: readonly { id: number; trangThai: string; dung?: boolean; yeuCauXuLy?: boolean; khongXuLy?: { luc: string } | null; ghiNhanLuc?: string | null; createdAt?: string }[];
  lanDangDi?: unknown; deXuat?: { status: string } | null; dongThoiGian: readonly { loai: string; id: number; ngay: string }[];
}): { lan: number | null; vpIds: number[]; dong?: true; ghiNhan?: string } | null {
  if (d.lanDangDi || d.deXuat?.status === 'cho_duyet' || d.viPham.some((v) => laChoXuLy({ t: v.trangThai, dung: v.dung }))) return null;
  if (d.viPham.some((v) => v.yeuCauXuLy && !v.khongXuLy && v.trangThai === 'can_xu_ly')) return null;
  const lan = d.dongThoiGian.filter((x) => x.loai === 'xu-ly').sort((a, b) => b.ngay.localeCompare(a.ngay) || b.id - a.id)[0];
  const kx = d.viPham.filter((v) => v.khongXuLy).sort((a, b) => b.khongXuLy!.luc.localeCompare(a.khongXuLy!.luc));
  const ngayKx = ngayTheoGioVN(kx[0]?.khongXuLy!.luc);
  const gn = d.viPham.filter((v) => v.trangThai === 'da_ghi_nhan' && !v.dung && v.ghiNhanLuc && v.ghiNhanLuc !== v.createdAt);
  const lucGn = gn.map((v) => v.ghiNhanLuc!).sort().pop();
  if (lucGn && (!lan || (ngayTheoGioVN(lucGn) ?? '') >= lan.ngay) && (!kx.length || lucGn > kx[0].khongXuLy!.luc)) {
    return { lan: null, vpIds: gn.filter((v) => v.ghiNhanLuc === lucGn).map((v) => v.id), ghiNhan: lucGn };
  }
  if (ngayKx && (!lan || ngayKx > lan.ngay)) return { lan: null, vpIds: kx.filter((v) => ngayTheoGioVN(v.khongXuLy!.luc) === ngayKx).map((v) => v.id) };
  return lan ? { lan: lan.id, vpIds: [] } : { lan: null, vpIds: [], dong: true };
}

/**
 * TRẠNG THÁI MỘT VI PHẠM — ĐÚNG MỘT NHÃN (bảng §5.4). Thứ tự (M-10):
 *   da_xu_ly (trong lần xử lý done) › Dừng / Lộ trình cũ › cho_duyet (cho_duyet: "Chờ Head duyệt"; da_duyet: "Đã duyệt · chờ thực hiện", hạn = ngày quyết + 4)
 *   › N246 ĐÃ GHI NHẬN: GVCN "Chỉ ghi nhận" (`ghiNhan`) hoặc bị bỏ ra khỏi một lần xử lý (`boRaTu`, N158 — ngay, bỏ độ trễ 14 ngày) → da_ghi_nhan "Đã ghi nhận",
 *     TRỪ khi luật 3 / 2 tuần chạm ngưỡng TỪ ngày ghi nhận trở đi (vi phạm mới làm em chạm ngưỡng — kể cả GVCN tự ghi, luật 4) hoặc còn người YÊU CẦU xử lý
 *     (chủ SP chốt N158): khi đó bắt buộc thắng. "Đã ghi nhận" vẫn đếm vào cửa sổ 3 (`batBuocTu`).
 *   › bắt buộc: hạn = hanTheoNgay(max(batBuoc, mocLop), 5) — vi phạm còn chờ quyết lấy hạn SỚM hơn của hai (không bao giờ lùi) → qua_han ('xu-ly') / can_xu_ly
 *   › "Không xử lý" (LG-12) › moi "Chờ GVCN quyết": hạn 5 ngày từ max(ngày ghi, Khôi phục, mốc lớp, lần xử lý xong gần nhất) → qua_han ('xem').
 * Em Tạm dừng (T65): không bao giờ qua_han, không hạn. Em có lần xử lý đang đi (N184): vi phạm chờ quyết không hạn (gộp vào lần đó).
 */
export function trangThaiViPham(v: ViPhamVao, batBuoc: string | null, n: NguCanhHan): TrangThaiViPhamKq {
  const xong = v.xuLy.filter((x) => x.status === 'done')
    .sort((a, b) => (a.performedOn ?? '').localeCompare(b.performedOn ?? '') || a.id - b.id).pop();
  if (xong) return { t: 'da_xu_ly', nhan: t('Đã xử lý · {nhanLoaiXuLy}', { nhanLoaiXuLy: nhanLoaiXuLy(xong.kind, xong.customName) }), han: null, quaHanNgay: null, lyDoQuaHan: null };
  /* Lưu trữ (chủ SP 26/11): chưa xử lý xong trước lần em vào Lưu trữ rồi quay lại — trung tính như "Không xử lý", không hạn, không việc. */
  if (v.dungLuuTru) return { t: 'da_ghi_nhan', nhan: t('Dừng — HV vào Lưu trữ'), han: null, quaHanNgay: null, lyDoQuaHan: null, dung: true };
  if (v.loTrinhCu) return { t: 'da_ghi_nhan', nhan: t('Lộ trình cũ — không tính'), han: null, quaHanNgay: null, lyDoQuaHan: null, dung: true };   // N203
  if (v.xuLy.some((x) => x.status === 'cho_duyet')) return { t: 'cho_duyet', nhan: t('Chờ Head duyệt'), han: null, quaHanNgay: null, lyDoQuaHan: null };
  const duyet = v.xuLy.find((x) => x.status === 'da_duyet');
  if (duyet) {
    const han = duyet.quyetLuc && !n.tamDung ? hanThucHienTuMoc(duyet.quyetLuc, n.mocLop) : null;
    return {
      t: 'cho_duyet', nhan: t('Đã duyệt · chờ thực hiện'), han,
      quaHanNgay: han && n.homNay > han ? ngayCach(han, n.homNay) : null, lyDoQuaHan: null,
    };
  }
  /* N246: ghi nhận (trực tiếp hoặc bị bỏ ra) — "Không xử lý" giữ nhãn riêng. Bắt buộc thắng khi ngưỡng chạm từ ngày ghi nhận trở đi hoặc còn yêu cầu xử lý. */
  const ghiNhanTu = v.khongXuLy ? null : [v.ghiNhan, v.boRaTu].filter((x): x is string => !!x).map((x) => x.slice(0, 10)).sort()[0] ?? null;
  const bb = batBuoc && (!ghiNhanTu || batBuoc >= ghiNhanTu || (v.yeuCau && !v.khongXuLy)) ? batBuoc : null;
  if (ghiNhanTu && !bb) return { t: 'da_ghi_nhan', nhan: t('Đã ghi nhận'), han: null, quaHanNgay: null, lyDoQuaHan: null };
  /* Vi phạm đã vào một lần xử lý bị Head từ chối: GVCN đã quyết (xử lý) — chỉ còn hạn bắt buộc tính từ ngày từ chối, không hạn chờ quyết. */
  return trangThaiChua(v, bb, !ghiNhanTu && !v.xuLy.some((x) => x.status === 'tu_choi'), n);
}
/** N246: hạn chờ GVCN quyết (null = không hạn: Tạm dừng / có lần đang đi). */
function hanChoQuyet(v: ViPhamVao, n: NguCanhHan): string | null {
  if (n.tamDung || n.dangDi) return null;
  const moc = maxNgay(v.reportedOn, v.khoiPhuc, n.mocLop, n.xongGanNhat)!;
  return hoanGuiLai(v, hanTheoNgay(moc, hanTai('xu_ly_vi_pham', moc).ngay));
}
/** N504: GV vừa gửi lại → hạn = muộn hơn (hạn cũ, 3 ngày tính cả ngày gửi), không rút ngắn. */
const hoanGuiLai = (v: ViPhamVao, han: string): string => (v.guiLai ? maxNgay(han, hanTheoNgay(v.guiLai, NGAY_HOAN_VIEC_CON))! : han);
/** Vi phạm chưa đóng: bắt buộc (hạn / quá hạn) · Không xử lý · Chờ GVCN quyết. `cho`: chưa ghi nhận (hạn chờ quyết còn tính). */
function trangThaiChua(v: ViPhamVao, batBuoc: string | null, cho: boolean, n: NguCanhHan): TrangThaiViPhamKq {
  if (batBuoc) {
    const k = 'can_xu_ly';
    if (n.tamDung) return { t: k, nhan: TRANG_THAI_VP_LABEL[k], han: null, quaHanNgay: null, lyDoQuaHan: null };
    const mocBb = maxNgay(batBuoc, n.mocLop, v.khoiPhuc)!;   // N499 ④: vi phạm khôi phục đếm hạn từ ngày khôi phục
    const hanBb = hoanGuiLai(v, hanTheoNgay(mocBb, hanTai('xu_ly_vi_pham', mocBb).ngay));   // QTV2-HAN
    const hanCho = cho && !v.khongXuLy ? hanChoQuyet(v, n) : null;
    const han = hanCho && hanCho < hanBb ? hanCho : hanBb;   // N246 luật 3: hạn = min(hạn chờ quyết, hạn bắt buộc) — không lùi
    if (n.homNay > han) {
      const q = ngayCach(han, n.homNay);
      return { t: 'qua_han', nhan: t('Quá hạn {q} ngày', { q }), han, quaHanNgay: q, lyDoQuaHan: 'xu-ly' };
    }
    return { t: k, nhan: TRANG_THAI_VP_LABEL[k], han, quaHanNgay: null, lyDoQuaHan: null };
  }
  /* LG-12: "Không xử lý" = việc xong (không hạn, không nhóm chờ); trạng thái trung tính như Đã ghi nhận, nhãn riêng. */
  if (v.khongXuLy) return { t: 'da_ghi_nhan', nhan: t('Không xử lý'), han: null, quaHanNgay: null, lyDoQuaHan: null };
  const han = hanChoQuyet(v, n);
  if (han && n.homNay > han) {
    const q = ngayCach(han, n.homNay);
    return { t: 'qua_han', nhan: t('Quá hạn {q} ngày', { q }), han, quaHanNgay: q, lyDoQuaHan: 'xem' };
  }
  return { t: 'moi', nhan: TRANG_THAI_VP_LABEL.moi, han, quaHanNgay: null, lyDoQuaHan: null };
}

/**
 * CHUỖI ĐẾM THANG (T27, Q-C, M-07; N36 chủ SP 05/11) — id các lộ trình cùng chuỗi với `hienTai`, theo `seq`.
 * Lớp thường (`route` null) đếm LIÊN TỤC qua các lộ trình lớp thường liền nhau, và lớp thường → FT cũng nối tiếp (N36: mặc định GIỮ bậc).
 * Chuỗi gãy (lộ trình này mở chuỗi mới) khi: lộ trình này có cờ Reset bậc (`resetBac`, GVCN chọn khi đề xuất hoặc Quản lý khi ra lệnh / duyệt) · lộ trình trước là FT
 * (FT → FT, FT → lớp thường) · lộ trình trước `abandoned` (nghỉ học rồi quay lại).
 */
export function chuoiThang(cycles: readonly { id: number; seq: number; route: string | null; status: string; resetBac?: boolean }[], hienTai: number): number[] {
  const ds = [...cycles].sort((a, b) => a.seq - b.seq || a.id - b.id);
  let nhom: number[] = [];
  for (let i = 0; i < ds.length; i++) {
    const c = ds[i];
    const truoc = ds[i - 1];
    if (!truoc || c.resetBac || truoc.route || truoc.status === 'abandoned') {
      if (nhom.includes(hienTai)) return nhom;
      nhom = [];
    }
    nhom.push(c.id);
  }
  return nhom.includes(hienTai) ? nhom : [hienTai];
}

/**
 * Bậc hiện tại; 0 = chưa bậc nào. Ngoài thang không đẩy. Không khai → max bậc các lần xử lý xong trong chuỗi.
 * N66 (chủ SP 24/11): có khai → khai là "bậc đã tới" lúc lưu (nâng hoặc hạ) — chỉ lần xử lý xong SAU mốc khai (`moc` > `khaiMoc`) đẩy tiếp (max).
 * `moc` / `khaiMoc` null (dữ liệu cũ, gọi không mốc) → lần đó vẫn tính (như trước N66: max).
 * Dòng khai cũ chỉ có NGÀY ('2026-09-14') so chuỗi với ISO = đầu ngày: lần xử lý cùng ngày vẫn đẩy (trước N66 khai luôn đứng trước lần xử lý — giữ max như cũ).
 */
export function bacHienTai(xuLyDone: readonly { kind: string; moc?: string | null }[], khaiBac: number | null, khaiMoc: string | null = null): number {
  const sau = khaiBac === null || !khaiMoc ? xuLyDone : xuLyDone.filter((x) => !x.moc || x.moc > khaiMoc);
  return Math.max(0, khaiBac ?? 0, ...sau.map((x) => bacCuaLoai(x.kind)));
}

/**
 * PR-S3 (G-030): chữ "bậc" của em ở Phân tích Ý thức và ô Ý thức. Có bậc trên thang (kể cả bậc khai trước khi dùng web) → tên bậc; chưa có bậc nhưng đã bị
 * xử lý NGOÀI thang (Đình chỉ, Meeting CX/GĐCN, Khác) → lần xử lý đó; không có gì → `null` (màn ghi "Chưa xử lý lần nào").
 */
export function bacHoacNgoaiThang(bac: number, xuLy: readonly { kind: string; status: string; performedOn: string | null; customName?: string | null }[], rf: boolean): string | null {
  if (bac > 0) return nhanLoaiXuLy(kindCuaBac(bac, rf));
  const ngoai = xuLy.filter((m) => m.status === 'done' && (NGOAI_THANG as readonly string[]).includes(m.kind))
    .sort((a, c) => (c.performedOn ?? '').localeCompare(a.performedOn ?? ''))[0];
  return ngoai ? nhanLoaiXuLy(ngoai.kind, ngoai.customName) : null;
}

/** Bậc kế tiếp — không bao giờ hết thang: sau WL 2 là Report 7, 8… (02/10). WL 3 và phương án khác chỉ qua đề xuất QL. */
export function bacKeTiep(bac: number, rf: boolean): { kind: string; bac: number } {
  const b = Math.max(0, bac) + 1, ke = rf && BO_O_RF.includes(b) ? b + 1 : b;
  return { kind: kindCuaBac(ke, rf), bac: ke };
}

export type NhomEm = 'qua_han' | 'bat_buoc' | 'cho_duyet' | 'moi' | 'da_xu_ly';
/** Nhãn Ý thức ở dòng em (danh sách lớp, Tổng quan — K1-17): chỉ hai nhóm cần hành động. */
export type NhanYThucEm = { nhom: 'qua_han' | 'bat_buoc'; so: number; han: string | null; quaHanNgay: number | null };
export const NHOM_EM: readonly NhomEm[] = ['qua_han', 'bat_buoc', 'cho_duyet', 'moi', 'da_xu_ly'];
export const NHOM_EM_LABEL: Record<NhomEm, string> = {
  qua_han: t('Quá hạn'), bat_buoc: t('Bắt buộc xử lý'), cho_duyet: t('Chờ Head duyệt'), moi: t('Chờ xử lý'), da_xu_ly: t('Đã xử lý (7 ngày)'),
};

/**
 * MỖI EM ĐÚNG MỘT NHÓM (K2-38(4)): qua_han › bat_buoc › cho_duyet › moi › da_xu_ly (lần xử lý xong trong 7 ngày gần nhất, tính cả
 * hôm nay). Không thuộc nhóm nào → null.
 */
export function nhomEm(e: { ds: readonly TrangThaiVp[]; coDeXuatCho: boolean; xuLyGanNhat: string | null }, homNay: string): NhomEm | null {
  if (e.ds.includes('qua_han')) return 'qua_han';
  if (e.ds.includes('can_xu_ly')) return 'bat_buoc';
  if (e.coDeXuatCho || e.ds.includes('cho_duyet')) return 'cho_duyet';
  if (e.ds.includes('moi')) return 'moi';
  if (e.xuLyGanNhat && ngayCach(e.xuLyGanNhat, homNay) <= 6) return 'da_xu_ly';
  return null;
}

/**
 * P1 G3-1 (rà 11/11): em ở nhóm "Quá hạn" CHỈ vì vi phạm mới chưa xem quá hạn (`lyDoQuaHan 'xem'`): không vi phạm bắt buộc, không đề xuất. Việc của GVCN là
 * "Xem vi phạm mới" (Công việc `yt_xem`; máy chủ `ghiNhan` không chặn) — tab Ý thức (lớp · hồ sơ HV) xếp em vào nhóm Mới, giữ nút "Đã xem", badge vẫn
 * "Quá hạn n ngày". `nhomEm` không đổi (dòng em ở danh sách lớp / Tổng quan vẫn ghi Quá hạn).
 */
export const quaHanChiXem = (nhom: NhomEm | null, x: { soBatBuoc: number; deXuat: unknown }): boolean => nhom === 'qua_han' && x.soBatBuoc === 0 && !x.deXuat;

/** N384: một lần xử lý tối đa 8 mục, đếm cả vi phạm lẫn nhắc nhở (khác `LO_GHI_VI_PHAM` = số HV một lượt gửi, `VI_PHAM_TOI_DA_DONG` = số dòng một lần ghi). */
export const VI_PHAM_TOI_DA_LAN = 8;

/**
 * TICK MẶC ĐỊNH của panel Xác nhận xử lý (K3-36, M5): vi phạm chưa xử lý xảy ra từ Thứ Hai tuần trước trở đi + mọi vi phạm Mới +
 * mọi vi phạm bắt buộc (Cần xử lý / Quá hạn — phải xử lý dù cũ). "Đã ghi nhận" cũ hơn vào `cuHon` (không tick, nhóm gập).
 * N384 luật 13: tick quá `VI_PHAM_TOI_DA_LAN` → giữ những mục xảy ra sớm nhất, phần dư vào `cuHon`.
 */
export function macDinhTick(ds: readonly { id: number; t: TrangThaiVp; occurredOn: string }[], homNay: string): { tick: number[]; cuHon: number[] } {
  const tu = dauCuaSoLuat3(homNay);
  const cho = ds.filter((v) => v.t !== 'da_xu_ly' && v.t !== 'cho_duyet');
  const giu = new Set(cho.filter((v) => v.t !== 'da_ghi_nhan' || v.occurredOn >= tu)
    .sort((a, b) => a.occurredOn.localeCompare(b.occurredOn) || a.id - b.id).slice(0, VI_PHAM_TOI_DA_LAN).map((v) => v.id));
  return { tick: cho.filter((v) => giu.has(v.id)).map((v) => v.id), cuHon: cho.filter((v) => !giu.has(v.id)).map((v) => v.id) };
}

/**
 * MỐC VI PHẠM dưới tên em (chủ SP 12/11): bỏ "Đã tới", ghi tên bậc (N346);
 * chưa có bậc → "Chưa có vi phạm". MỘT hàm cho mọi nơi (hồ sơ lớp, hồ sơ HV, panel) — cùng `bac` của `trangThaiYThuc` như thang.
 * Bản Anh: web dịch `nhanLoaiXuLy` rồi viết hoa (chữ "Chưa có vi phạm" qua `t`).
 */
export function nhanMocViPham(bac: number, rf: boolean, dichChu: (s: string) => string = (s) => s): string | null {
  return bac > 0 ? mocTuNhan(dichChu(nhanLoaiXuLy(kindCuaBac(bac, rf)))) : null;
}
/** Số bậc của tên cũ ("Report 5" → 5) → tên mới; số không có trong thang cũ (Report 3, 6) → null. */
const tenTuSoCu = (n: number): string | null => (n === 4 ? 'RP 2.1' : n === 1 || n === 2 || n === 5 || n >= BAC_REPORT_TIEP ? nhanLoaiXuLy(`report_${n}`) : null);
/**
 * N346: tên bậc CŨ đã lưu (tin chuông, `viec_bao_ph.nhan`, thẻ duyệt, nhật ký: "Report 4 + Meeting CX/GĐCN", "RP4+M", "WL 1") → tên mới. Chỉ phần tên bậc trong chuỗi đổi;
 * gọi lại trên tên mới không đổi. KHÔNG gọi trên chữ người gõ (Mô tả, Kết quả, lý do, tên vi phạm).
 * N568: "RP1", "RP2" trần nay là tên bậc của lộ trình RF nên để nguyên (máy chưa từng lưu dạng này cho thang thường: tên cũ luôn là "Report 1", "Report 2").
 */
export const bacNgan = (s: string | null | undefined): string => (s ?? '')   // việc đã xong (`useDaXong`) có thể không có `reason` — không sập trang
  .replace(/\b(?:Report 4 \+ Meeting(?: CX\/\S+)?|RP4\+M)(?![\p{L}\d])/giu, MEASURE_KIND_LABEL.report_4_meeting)
  .replace(/\b(?:Report |RP(?![12]\b))(\d+)\b/gi, (cu, n) => tenTuSoCu(Number(n)) ?? cu)
  .replace(/\bWL (\d+)/g, 'WL$1');
const GOP_RF: Readonly<Record<string, string>> = { 'RP 1.1': 'RP1', 'RP 1.2': 'RP1', 'RP 2.1 + M': 'RP2 + M', 'RP 2.2': 'RP2 + M' };
/** N568: hai tên bậc chỉ một lần xử lý (`kind` đổi theo lộ trình RF, chữ máy ghi lúc trước giữ tên cũ): "RP 1.2" và "RP1". */
export const cungTenBac = (a: string, b: string): boolean => a === b || GOP_RF[a] === b || GOP_RF[b] === a;
/** Câu máy ghi "**bậc** · vi phạm" ở `note` của lần xử lý → bậc đọc theo tên bây giờ của lần. Chữ người gõ giữ nguyên. */
export const noteTheoTen = (note: string | null, ten: string): string | null =>
  note?.replace(/^\*\*([^*]+)\*\*(?= · |$)/, (cu, bac) => (cungTenBac(bacNgan(bac), ten) ? `**${ten}**` : cu)) ?? null;
/** Chỗ HIỂN THỊ: như `bacNgan` + dấu cách không ngắt để "RP" và "1.1" không rời dòng. Dữ liệu, tệp xuất, phép so dùng `bacNgan`. */
export const bacDu = (s: string | null | undefined): string => bacNgan(s).replace(/\bRP( ?)(\d+\.\d+|2(?= \+ M\b))( \+ M\b)?/g, (_, cach, so, m) => `RP${cach && '\u00A0'}${so}${m ? '\u00A0+\u00A0M' : ''}`);
/** N589: màu bậc vi phạm, một luật cả web — RP vàng (`rp`), WL và Đình chỉ đỏ (`wl`); họp, tự đặt không màu. Nhận tên máy chủ hay tên gọn. */
export const mauBac = (ten: string): 'rp' | 'wl' | '' => (/^(RP|REPORT|REPARATION)/i.test(ten) ? 'rp' : /^(WL|WARNING|Đình chỉ|SUSPEN)/i.test(ten) ? 'wl' : '');
/** Nhãn cạnh tên HV: "RP 1.1", "WL2", "Đình chỉ"; cách xử lý ngoài thang (họp, tự đặt) không thành nhãn. */
export const nhanBacGon = (ten: string): string | null => (/^(RP|WL)/.test(ten) ? bacDu(ten) : /^Đình chỉ/.test(ten) ? t('Đình chỉ') : null);
/** Nhãn bậc đã có (đã dịch) → mốc dưới tên HV, viết hoa. */
export const mocTuNhan = (nhan: string): string => bacNgan(nhan).toUpperCase();

/**
 * MỘT DÒNG THANG: sáu bậc của mạch chính + Report 7 (luôn hiện, để thấy thang còn đi tiếp) và thêm một ô cho mỗi bậc em đã vượt
 * qua WL 2 (N568: thang RF không có ô bậc 2, 5). Mỗi bậc một trạng thái — `qua` (đã xử lý trên web) · `khai` (khai trước khi dùng web, H5) · `lan-nay` (bậc kế tiếp) · `sau`.
 */
export function dongThang(bac: number, khai: { bac: number } | null, rf: boolean): {
  kind: string; nhan: string; trangThai: 'qua' | 'khai' | 'lan-nay' | 'sau';
}[] {
  const tong = Math.max(BAC_REPORT_TIEP, bac + 1), ke = bacKeTiep(bac, rf).bac;
  return [...thangCua(rf).map((x) => x.bac), ...Array.from({ length: tong - THANG.length }, (_, i) => BAC_REPORT_TIEP + i)].map((b) => {
    const kind = kindCuaBac(b, rf);
    const trangThai = b <= bac ? (khai && b <= khai.bac ? 'khai' : 'qua') : b === ke ? 'lan-nay' : 'sau';
    return { kind, nhan: nhanLoaiXuLy(kind), trangThai };
  });
}

/** NHẸ HƠN PR-6 (v23 ⑧): ô của thanh bước. `dang` = bậc đã xử lý GẦN NHẤT (XM-9) · `ke` = bậc kế (viền đứt "kế tiếp") · `gop` = "…" thay các bậc xa nhất. */
export type OThang = { kind: string; ngan: string; nhan: string; tt: 'qua' | 'khai' | 'dang' | 'ke' | 'sau' | 'gop'; khai?: boolean; soGop?: number };
/** 7 ô (mạch chính 6 + Report 7; RF ít ô hơn). Đã qua WL 2: "…" + 5 bậc cuối (đến bậc kế) + một bậc sau — vẫn 7 ô, vẫn một hàng (luật gộp cũ). */
export function oThang(dong: readonly { kind: string; nhan: string; trangThai: 'qua' | 'khai' | 'lan-nay' | 'sau' }[]): OThang[] {
  const cuoi = dong.reduce((m, b, i) => (b.trangThai === 'qua' || b.trangThai === 'khai' ? i : m), -1);
  const o: OThang[] = dong.map((b, i) => ({
    kind: b.kind, ngan: b.nhan, nhan: b.nhan, khai: b.trangThai === 'khai',
    tt: i === cuoi ? 'dang' : b.trangThai === 'lan-nay' ? 'ke' : b.trangThai,
  }));
  if (o.length <= BAC_REPORT_TIEP) return o;
  const k = `report_${bacCuaLoai(dong[dong.length - 1].kind) + 1}`;   // dài hơn 7 ô thì ô cuối luôn sau WL2
  return [{ kind: 'gop', ngan: '…', nhan: '…', tt: 'gop', soGop: o.length - 5 }, ...o.slice(-5), { kind: k, ngan: nhanLoaiXuLy(k), nhan: nhanLoaiXuLy(k), tt: 'sau' }];
}

/**
 * Rà 11/11 G3-14 — tab Ý thức lớp › Cần làm: MỘT em MỘT dòng + số = em có việc của CHÍNH người xem (cùng tập Công việc của người đó).
 * `nhom`: các nhóm việc theo thứ tự hiện (mỗi dòng: em · là việc của người xem không) · `xong`: dòng "Xong · 7 ngày".
 * Dòng KHÔNG phải việc của người xem bị bỏ khi em đã có dòng là việc của người xem; dòng Xong bị bỏ khi em còn dòng ở nhóm khác.
 */
/** YT-a — dòng thuộc Lịch sử Ý thức: vi phạm đã xem · lần xử lý xong / đã thu hồi (máy chủ đếm `soLs`, web vẽ — một cửa). */
/* GD-19 (mockup ⑪ K7, PTA quyết XM-2): vi phạm KHÔNG việc (Mới — bỏ "Đã xem", LG-11 · "Không xử lý" — LG-12 · Đã xem cũ) nằm ở Lịch sử, nút Xác nhận xử lý tại dòng. */
/* PR-D (N280 ④.1): dòng còn cờ `dangCho` nằm ở "Vi phạm đang chờ", không ở Lịch sử. N304: lần chờ Head / đã duyệt luôn mang cờ, trừ khi xem lộ trình cũ → Lịch sử. */
export const laDongLs = (x: { loai: string; status?: string; trangThai?: string; dangCho?: boolean }) => !x.dangCho
  && (x.loai === 'xu-ly' ? ['done', 'thu_hoi', 'cho_duyet', 'da_duyet'].includes(x.status ?? '') : x.trangThai === 'da_ghi_nhan' || x.trangThai === 'moi');

/** Đợt 40b (N494) — bốn tầng của Hồ sơ Lớp, Hồ sơ HV: Cần xử lý · Đang chờ · Lịch sử. null = vi phạm đã vào một lần xử lý, chỉ hiện ở dòng của lần. */
export const tangCuaDong = (x: { loai: string; dangCho?: boolean; trangThai?: string; status?: string; traLai?: unknown }): 'can' | 'cho' | 'ls' | null =>
  x.dangCho ? (x.loai === 'xu-ly' || x.traLai || x.trangThai === 'da_ghi_nhan' ? 'cho' : 'can') : laDongLs(x) ? 'ls' : null;
type DongVpLs = { loai: string; id: number; trangThai?: string; chiNhac?: boolean; rutLuc?: string; dung?: boolean; trongChuoi?: boolean };
/** N450: vi phạm đã ghi nhận, chưa vào lần nào → còn xử lý được, kể cả khi đã nằm ở Lịch sử. Không gồm nhắc nhở, đã rút, Dừng, lộ trình cũ. */
export const conXuLyDuoc = (ds: readonly DongVpLs[], id: number): boolean => ds.some((x) => x.loai === 'vi-pham' && x.id === id
  && x.trangThai === 'da_ghi_nhan' && !x.chiNhac && !x.rutLuc && !x.dung && x.trongChuoi !== false);
/** Đợt 40b: nút ở dòng Lịch sử. Đã xử lý, Không xử lý, Dừng, lộ trình cũ: không nút, bấm dòng mở như thường. */
export const nutLichSu = (x: { coTheKhoiPhuc?: true; khongXuLy?: unknown }, conXuLy: boolean, canManage: boolean): 'khoi-phuc' | 'xu-ly' | null =>
  x.coTheKhoiPhuc ? 'khoi-phuc' : conXuLy && !x.khongXuLy && canManage ? 'xu-ly' : null;

/** N301: việc nhắc nhở cũ và tin vi phạm cho TVV chỉ áp cho mục GHI từ ngày này. */
export const CHO_MAI_TU_NGAY_GHI = '2026-12-20';
/** N451 (chủ SP 25/12): đã ghi nhận + ghi quá 15 ngày → Lịch sử, nhãn "Quá cũ". Chưa ghi nhận thì chờ mãi. */
export const NGAY_CHO_GHI_NHAN = 15;
/** N451: vi phạm ghi ngày `ngayGhi` là "Quá cũ" tính tới `den` (hôm nay khi chưa xử lý · ngày đưa vào lần xử lý khi đã xử lý). */
export const laQuaCu = (ngayGhi: string, den: string): boolean => ngayCach(ngayGhi, den) > NGAY_CHO_GHI_NHAN;
/**
 * PR-D (N280 ④.1) — MỘT luật "Vi phạm đang chờ" cho hồ sơ HV và hồ sơ lớp; máy chủ gắn cờ `dangCho` từng dòng, web chỉ đọc cờ.
 *   Vi phạm: chờ GVCN quyết → tới khi quyết · ghi nhận → tới khi vào lần xử lý, tối đa `NGAY_CHO_GHI_NHAN` ngày từ ngày ghi (N451) · nhắc nhở (N479, chỉ còn dòng cũ): còn trong việc Trao đổi với PH đang mở thì chờ, không thì Lịch sử · đã rút / Dừng / Không xử lý → Lịch sử · đã vào một lần xử lý → chỉ hiện ở dòng của lần.
 *   Lần xử lý: chờ Head, Head đã duyệt → chờ · đã chốt → tới khi TVV báo PH xong VÀ mọi phần Meeting xong (không việc / việc bị bỏ → Lịch sử ngay) · thu hồi → tới khi báo lại PH xong.
 */
export function viPhamDangCho(x: {
  loai: string; ngay: string; /** Vi phạm: ngày GHI (`reported_on`), khác ngày xảy ra. */ ngayGhi?: string; trangThai?: string; chiNhac?: boolean; rutLuc?: string; dung?: boolean; khongXuLy?: unknown; nhacPh?: { trangThai: string } | null;
  status?: string; baoPh?: { trangThai: string } | null; baoLai?: { trangThai: string } | null; hopMo?: boolean;
}, homNay: string): boolean {
  if (x.loai === 'xu-ly') {
    if (x.status === 'cho_duyet' || x.status === 'da_duyet') return true;
    if (x.status === 'thu_hoi') return x.baoLai?.trangThai === 'mo';
    return x.status === 'done' && (x.baoPh?.trangThai === 'mo' || !!x.hopMo);
  }
  if (x.trangThai === 'da_ghi_nhan') return !x.rutLuc && !x.dung && !x.khongXuLy
    && (x.chiNhac ? x.nhacPh?.trangThai === 'mo' : !laQuaCu(x.ngayGhi ?? x.ngay, homNay));
  return x.trangThai === 'moi' || x.trangThai === 'can_xu_ly' || x.trangThai === 'qua_han';
}

export function locCanLam<T extends { sid: number; cuaToi: boolean }, X extends { sid: number }>(nhom: T[][], xong: X[]): { nhom: T[][]; xong: X[]; soEm: number } {
  const cuaToi = new Set(nhom.flat().filter((x) => x.cuaToi).map((x) => x.sid));
  const giu = nhom.map((ds) => ds.filter((x) => x.cuaToi || !cuaToi.has(x.sid)));
  const con = new Set(giu.flat().map((x) => x.sid));
  return { nhom: giu, xong: xong.filter((x) => !con.has(x.sid)), soEm: cuaToi.size };
}

/**
 * N313 ① (thay khung N174 / N190): MÔ TẢ LẬP SẴN của việc vi phạm một dòng "**bậc** · n vi phạm · ngày" — danh sách vi phạm ngay dưới Mô tả đã kể tên, mô tả GV, người ghi.
 * Bậc kèm ngoặc ("(bậc kế)", "(Nâng bậc)") chỉ đậm tên bậc. `ghiChu` = chữ GVCN người gõ (câu máy tự ghi lọc trước bằng `ghiChuNguoiGo`). `vp` ngày tăng dần.
 * N509: `kind` (việc chính — bậc của lần, bậc kế; null = chưa có bậc) → thêm mỗi vai một dòng làm gì với ai (dòng TVV: `cauBaoPh`, `khongNang` = lần không nâng bậc). Chỉ để hiện, không ghi vào `note`.
 */
export function moTaViPham(vp: readonly { ngay: string }[], bac: string | null, ghiChu?: string | null, kind?: string | null, khongNang?: unknown): string | null {
  if (!vp.length) return ghiChu?.trim() || null;
  const ngay = (d: string) => ngayNgan(d);
  const tu = ngay(vp[0].ngay), den = ngay(vp[vp.length - 1].ngay);
  const dau = [bac?.replace(/^(.+?)( \([^)]*\))?$/, '**$1**$2'), `${vp.length} vi phạm`, tu === den ? tu : `${tu} – ${den}`].filter(Boolean).join(' · ');
  const chu = ghiChu ? ghiChu.split(/\r?\n/).map((l) => l.replace(/^\s*[-•]\s+/, '').trim()).filter(Boolean).join(' · ') : '';
  return [dau, chu && `- **Ghi chú GVCN:** ${chu}`, ...(kind === undefined ? [] : ['- **GVCN:** xử lý vi phạm với HV, chọn bậc.', cauBaoPh({ loai: 'vi_pham', kind, ten: kind === 'other' ? bac : null, khongNang }, '', '- **TVV:**'),
    ...(BAC_CO_MEETING.includes(kind ?? '') && !khongNang ? ['- **CVXL:** xếp lịch để CX/GĐCN meeting với PH.', '- **CX/GĐCN:** meeting với PH, ghi kết quả meeting.'] : [])])].filter(Boolean).join('\n');
}

/** Cùng câu của {@link moTaViPham}, đếm theo các vi phạm ĐANG TÍCH ở panel Xử lý (`ngay` bất kì thứ tự). */
/** `cach`: cách khác mặc định đang chọn ở form (null = Nâng 1 bậc, `bac` là bậc kế). */
export const moTaDangTich = (ngay: readonly string[], bac: string | null, kind?: string | null, cach?: string | null): string | null =>
  moTaViPham([...ngay].sort().map((d) => ({ ngay: d })), bac && (cach ? bac : `${bac} (bậc kế)`), null, kind, cach === 'giu');
