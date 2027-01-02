/**
 * SOS TỰ TẠO CASE · PHỐI HỢP SOS (rulebook v3, chốt tối 21/09/2026).
 *
 * Đặc tả: `thiet-ke/SOS_VA_PHOI_HOP_V3.md` mục 3–5. Luật: rule book mục 19.
 *
 * File này chỉ có BẢNG TRA và LUẬT THUẦN (không đụng database) để máy chủ và giao diện đọc cùng một nơi. Hai bảng tra là hai
 * MẢNG DỮ LIỆU — không phải chuỗi `if` rải rác — nên đổi luật là đổi một dòng ở đây, và phép kiểm đọc đúng bảng đó.
 *
 * SOS Event KHÔNG có bảng riêng: nó là chính lượt Mock Test Fast Track (`assessment_attempts`) có `sos_level ≥ 1` (đặc tả §2).
 * Lớp thường không có gì trong file này (Q-V3-1): Normal giữ mô hình tín hiệu cũ.
 */
import { HAN_HANG, cacBanHan, hanTai } from './hanMacDinh.ts';
import { CHU_TOI_THIEU } from './khac.ts';
import type { InterventionKind } from './cases.ts';
import { daysBetween, hanChuNhat, hanChuNhatSau, ngayTheoGioVN } from './display.ts';
import { dich, t } from '../i18n/index.ts';
import { cauHinhPb, tenHien, type MocSos, type Viec } from './cauHinhCaseSos.ts';
import { tenLoaiPa } from './cases.ts';

export function addDaysIso(date: string, n: number): string {
  const d = new Date(`${date.slice(0, 10)}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/**
 * Chủ nhật của tuần (T2→CN) chứa ngày này — chính ngày đó nếu là Chủ nhật. PR-N1: trước đây mượn `weeklyUpdateDue`, nhưng hạn
 * ghi kết quả tuần đã sang Thứ Hai (R-PA1) còn "dự kiến kết thúc 1 tháng" vẫn là Chủ nhật — nên tách riêng, kết quả không đổi.
 */
function chuNhatCuaTuan(date: string): string {
  const dow = new Date(`${date.slice(0, 10)}T00:00:00Z`).getUTCDay();   // 0 = Chủ nhật
  return addDaysIso(date, dow === 0 ? 0 : 7 - dow);
}

// ---------------------------------------------------------------- phương án học thuật điền sẵn (đặc tả §4)

/**
 * ĐẾN KHI NÀO của một phương án điền sẵn — quyết định cách tính ngày dự kiến kết thúc (`followup_due`).
 *   one_month     "1 tháng"          → Chủ nhật đầu tiên SAU (ngày tạo + 30 ngày)
 *   until_next_mt "đến MT{n+1}"      → Chủ nhật của tuần kỹ năng muộn nhất của lượt MT kế tiếp, nếu đã có lịch
 *   until_exam    "đến lúc thi"      → dự kiến thi, nếu có
 * PR-SOS: bỏ `expert` (MT5+ "Khác") — chủ sản phẩm chốt 29/09 Câu 1 = A.
 */
export const ACADEMIC_SUPPORT_SPANS = ['one_month', 'until_next_mt', 'until_exam'] as const;
export type AcademicSupportSpan = (typeof ACADEMIC_SUPPORT_SPANS)[number];

export type AcademicSupportRule = { kind: InterventionKind; span: AcademicSupportSpan };

/** Ba mức SOS trong bảng tra. */
export type SosLevelKey = 1 | 2 | 3;

const SELF_1M: AcademicSupportRule = { kind: 'self_study', span: 'one_month' };
const TUTOR_NEXT: AcademicSupportRule = { kind: 'tutor', span: 'until_next_mt' };
const TUTOR_EXAM: AcademicSupportRule = { kind: 'tutor', span: 'until_exam' };

/**
 * BẢNG §4 — theo SỐ MT của lượt (hàng, MT5 trở đi dùng chung hàng 5) và MỨC SOS CỦA CẢ LƯỢT (cột).
 * SOS1 và SOS2 cùng một cột trong đặc tả; tách ra ba cột để bảng đọc thẳng được và đổi được riêng từng ô.
 */
export const DEFAULT_ACADEMIC_SUPPORT: Record<1 | 2 | 3 | 4 | 5, Record<SosLevelKey, AcademicSupportRule>> = {
  1: { 1: SELF_1M, 2: SELF_1M, 3: TUTOR_NEXT },
  2: { 1: SELF_1M, 2: SELF_1M, 3: TUTOR_NEXT },
  3: { 1: TUTOR_EXAM, 2: TUTOR_EXAM, 3: TUTOR_EXAM },
  4: { 1: TUTOR_EXAM, 2: TUTOR_EXAM, 3: TUTOR_EXAM },
  5: { 1: TUTOR_EXAM, 2: TUTOR_EXAM, 3: TUTOR_EXAM },   // PR-SOS Câu 1 = A (29/09): MT5+ như MT3/MT4
};

export type AcademicSupportPreset = AcademicSupportRule & { description: string };

/** CAU-HINH-CASE-SOS: ô mốc FT của một lượt — hàng `rf` cho lộ trình RF (mã cũ: PA hàng MT3+, việc hàng MT4 — bản gốc chép đúng), còn lại MT1…MT5+. */
export function oMocFt(attemptNo: number, sosLevel: 1 | 2 | 3, route?: string | null, pb?: number | null) {
  const hang = route === 'RF' ? 'rf' : (`mt${Math.min(attemptNo, 5)}` as 'mt1');
  return cauHinhPb('moc_sos', pb).du_lieu.ft[hang][String(sosLevel) as '1'];
}

/** Ô của bảng §4 cho một lượt. `null` khi mức SOS không phải 1–3 (không có gì để điền) hoặc ô không có PA quy chế. MT < 1 là lỗi gọi hàm.
 *  RF (T4): hàng RF — `route` là lộ trình CỦA LƯỢT (K5-49). CAU-HINH-CASE-SOS: đọc ô của bản `pb` (bản của lượt; null → đang dùng). */
export function academicSupportFor(attemptNo: number, sosLevel: number | null | undefined, route?: string | null, pb?: number | null): AcademicSupportPreset | null {
  if (!Number.isInteger(attemptNo) || attemptNo < 1) throw new Error(t('Số MT không hợp lệ: {attemptNo}', { attemptNo }));
  if (sosLevel !== 1 && sosLevel !== 2 && sosLevel !== 3) return null;
  const pa = oMocFt(attemptNo, sosLevel, route, pb).pa;
  if (!pa) return null;
  const rule = { kind: pa.loai as InterventionKind, span: pa.den };
  const description =
    rule.kind === 'self_study' && rule.span === 'one_month' ? t('Tự học · 1 tháng')
    : rule.kind === 'tutor' && rule.span === 'until_next_mt' ? t('Kèm 1-1 · đến MT{x}', { x: attemptNo + 1 })
    : rule.kind === 'tutor' && rule.span === 'until_exam' ? t('Kèm 1-1 · đến lúc thi')
    : `${tenLoaiPa(rule.kind)} · ${rule.span === 'one_month' ? dich('1 tháng') : rule.span === 'until_next_mt' ? dich('đến MT{x}', { x: attemptNo + 1 }) : dich('đến lúc thi')}`;
  return { ...rule, description };
}

/**
 * NGÀY DỰ KIẾN KẾT THÚC của phương án điền sẵn (đặc tả §4). Chưa có lịch / ngày thi thì để TRỐNG — bịa một ngày là tạo ra một
 * hạn quá hạn giả cho việc chưa tới lúc làm.
 *
 * "1 tháng" đọc theo nghĩa đen: lấy ngày tạo + 30 ngày, rồi Chủ nhật đầu tiên SAU ngày đó. Rơi đúng Chủ nhật thì sang Chủ nhật kế
 * tiếp (không phải chính ngày ấy).
 */
export function sosPlanEndDate(
  span: AcademicSupportSpan,
  ctx: { createdOn: string; nextMtSunday?: string | null; examDate?: string | null },
): string | null {
  switch (span) {
    case 'one_month': return chuNhatCuaTuan(addDaysIso(ctx.createdOn, hanTai('ket_thuc_pa', ctx.createdOn).ngay));   // QTV2-HAN (gốc 31)
    case 'until_next_mt': return ctx.nextMtSunday ?? null;
    case 'until_exam': return ctx.examDate ?? null;
  }
}

// ---------------------------------------------------------------- phối hợp SOS (đặc tả §5)

/** SÁU LOẠI việc phối hợp (§5.2). `Report cho gia đình` KHÔNG ở đây — đó là biện pháp xử lý vi phạm. */
export const COORDINATION_KINDS = [
  'talk_student', 'talk_family', 'gvcn_meeting', 'cx_meeting_student', 'cx_meeting_family', 'other',
  /* PR-LT2a (N3, T45): chỉ MÁY tạo (Giữa khoá lớp thường) — danh sách chọn "+ Thêm việc" lọc bỏ. */
  'bao_ph_tvv',
] as const;
export type CoordinationKind = (typeof COORDINATION_KINDS)[number];
/** N509 (chủ SP 26/12): mọi buổi họp SOS gặp HV. Mã cũ `cx_meeting_family` chỉ còn trong dữ liệu: so, đọc cấu hình và hiện như `cx_meeting_student`. */
export const maViecHop = (kind: string): string => (kind === 'cx_meeting_family' ? 'cx_meeting_student' : kind);
/** N509: tên hai phần của buổi họp, một nguồn cho mọi nơi ghi tên việc / tên bước — họp SOS gặp HV, họp vi phạm gặp PH. Tên nhóm và bộ lọc giữ "Xếp lịch họp", "Kết quả họp". */
const TEN_HOP = { xep_lich: [t('Xếp lịch meeting với HV'), t('Xếp lịch meeting với PH')], ket_qua: [t('Kết quả meeting với HV'), t('Kết quả meeting với PH')] } as const;
export const tenHop = (phan: 'xep_lich' | 'ket_qua', viPham: boolean): string => TEN_HOP[phan][viPham ? 1 : 0];
export const gopMaHop = (ds: readonly string[]): string[] => [...new Set(ds.map(maViecHop))];
/** N434: việc GVCN "Chọn bước SOS" lúc SOS chốt — KHÔNG thuộc `COORDINATION_KINDS` (không phải bước, không chọn được ở "+ Thêm việc"). */
export const KIND_CHON_BUOC = 'chon_buoc_sos';
export const laChonBuoc = (kind: string): boolean => kind === KIND_CHON_BUOC;
/** Hạn việc chọn = ngày SOS chốt + `HAN_HANG.chon_buoc_sos` (N625; việc sinh trước mốc `KHOA_HAN_DOT90`: + 1); quá hạn mà chưa chọn thì đêm đó máy mở đủ bước. */
export const HAN_CHON_BUOC_NGAY_CU = 1;
/** N434: bước GVCN bỏ lúc mở tuyến, đang chờ Head / GĐCN duyệt. */
export const LY_DO_CHO_DUYET_BO = 'cho_duyet_bo';
/** N541: lượt hết chốt, SOS về tạm — bước chưa ai ghi rút, chốt lại thì tự hồi. */
export const LY_DO_VE_TAM = 'system_ve_tam';
/** Nhãn GỐC — bản gốc của danh mục việc (cấu hình); nơi hiển thị đọc `COORDINATION_KIND_LABEL` / `tenViec`. */
export const NHAN_VIEC_GOC: Record<CoordinationKind, string> = {
  talk_student: t('Trao đổi ngắn với HV'),
  talk_family: t('Trao đổi với PH'),   // N126 ⑰: một tên; nguồn "Phối hợp SOS · MTn" ở `veGiBaoPh`
  gvcn_meeting: t('GVCN meeting với HV'),
  /* EN-e: cùng tên ở Công việc (K3-38: "sau Mock" tách khỏi Meeting CX/GĐCN của Ý thức). */
  cx_meeting_student: t('Meeting CX/GĐCN với HV (sau Mock)'),
  cx_meeting_family: t('Meeting CX/GĐCN với HV (sau Mock)'),   // N509
  other: t('Khác'),
  bao_ph_tvv: t('Trao đổi với PH về kết quả Test'),
};

/** N165 (chủ SP 08/12) + N170: ngày thi thật của HV cách ngày SOS chốt ≤ số ngày này (mốc trên của "2-3 tuần") → Meeting CX/GĐCN KHÔNG sinh việc: dòng sinh sẵn
 *  "Đã bỏ" lý do `LY_DO_THI_GAN` — GVCN bấm Khôi phục = thêm tay (hai phần Meeting sinh như thường); đồng bộ theo điểm không tự hồi lý do này. */
export const THI_GAN_BO_MEETING_NGAY = 21;
export const LY_DO_THI_GAN = 'system_thi_gan';
/** N165: thi thật gần (0 … 21 ngày sau ngày SOS chốt) → không sinh Meeting CX/GĐCN. Chưa có ngày thi / thi đã qua / còn xa → sinh. `ngayThi` = ngày cụ thể, không có thì đầu tuần thi. */
export const thiGanBoMeeting = (ngaySos: string, ngayThi: string | null | undefined): boolean => {
  if (!ngayThi) return false;
  const d = daysBetween(ngaySos, ngayThi);
  return d >= 0 && d <= THI_GAN_BO_MEETING_NGAY;
};

/** CAU-HINH-CASE-SOS: việc trong danh mục của bản `pb` (dòng việc chụp lúc sinh; null → đang dùng). */
export const viecCua = (kind: string, pb?: number | null): Viec | null => cauHinhPb('moc_sos', pb).du_lieu.viec.find((v) => v.ma === maViecHop(kind)) ?? null;
export function tenViec(kind: string, pb?: number | null): string {
  if (laChonBuoc(kind)) return t('Chọn bước SOS');
  const v = viecCua(kind, pb);
  /* N126 ⑰: bản cấu hình chụp trước 02/12 còn tên mặc định cũ "Trao đổi với gia đình" → một tên (tên QT tự đặt khác giữ nguyên). */
  return v ? (/^Trao đổi với gia đình$/.test(v.ten) ? t('Trao đổi với PH') : tenHien(v)) : NHAN_VIEC_GOC[kind as CoordinationKind] ?? kind;
}
/** ponytail: Proxy để ~10 chỗ đọc `COORDINATION_KIND_LABEL[kind]` giữ nguyên mà ra tên cấu hình đang dùng; tên theo bản dòng → `tenViec(kind, pb)`. */
export const COORDINATION_KIND_LABEL: Record<CoordinationKind, string> = new Proxy(NHAN_VIEC_GOC, {
  get: (goc, k) => (typeof k === 'string' ? tenViec(k) : Reflect.get(goc, k)),
});
/**
 * BƯỚC TVV của một dòng việc phối hợp (CAU-HINH-CASE-SOS + PHOI-HOP-SOS-V2) — theo bản chụp của dòng (`pb_moc`). Việc luôn của GVCN, QL làm thẳng (chủ SP 14/11 bỏ "Ai làm").
 * ≠ null: GVCN xác nhận xong thì sinh việc TVV (báo gia đình, sắp xếp họp, ghi kết quả).
 */
export function buocTvvViec(dong: { kind: string; pb_moc?: number | null }): NonNullable<Viec['buocTvv']> | null {
  return viecCua(dong.kind, dong.pb_moc)?.buocTvv ?? null;
}
/** Mã việc CÓ HẠN ở bản gốc hoặc bản đang dùng — lọc SQL trước (`kind IN (…)`), `hanPhoiHop(…, pb)` của từng dòng quyết sau.
 *  ponytail: bản giữa (có hạn rồi bỏ) không vào lọc — thêm hợp mọi phiên bản nếu Quản trị hay đổi qua lại. */
export function maViecCoHan(): string[] {
  /* N91 (chủ SP 30/11): mọi việc phối hợp SOS có hạn (5 ngày từ lúc lên SOS) — trừ nguồn Trao đổi với PH về kết quả Test lớp thường (việc TVV, hạn N2 riêng). */
  return [...COORDINATION_KINDS.filter((k) => k !== 'bao_ph_tvv'), KIND_CHON_BUOC];
}
/** Hạn dài nhất (ngày) trong danh mục việc đang dùng — cửa sổ đọc của số liệu "việc đúng hạn". */
export const hanViecLonNhat = (): number => Math.max(HAN_MEETING_CX_NGAY, HAN_SOS_CON_NGAY, ...cacBanHan().map((b) => b.v.sos_chinh.ngay), ...cauHinhPb('moc_sos', undefined).du_lieu.viec.map((v) => v.hanNgay ?? 0));
/** Ghi chú tối thiểu khi xác nhận việc (0 = không bắt buộc) — theo bản chụp của dòng. */
export const toiThieuGhiChu = (kind: string, pb?: number | null): number => {
  const v = viecCua(kind, pb);
  return v ? (v.ghiChu === 'bat_buoc' ? v.toiThieu ?? 1 : 0) : laMeetingCx(kind) ? GHI_CHU_MEETING_TOI_THIEU : 0;
};

/**
 * OV-12h (chủ SP 14/10): "CX / GĐCN meeting với HV" và "… với HV / PH" phải XÁC NHẬN trong 5 ngày kể từ lúc tạo việc — hạn = ngày tạo (giờ VN) + 5,
 * quá hạn khi hôm nay > hạn. Xác nhận cần Ghi chú ≥ 10 ký tự. Việc phối hợp khác giữ không hạn (P10).
 */
export const HAN_MEETING_CX_NGAY = 5;
/** Dòng Case & SOS mà `hanNgay` quyết định hạn Kết quả họp VI PHẠM (`hanPhanMeeting`) — ô số ngày duy nhất còn hiện ở danh mục Việc phối hợp. */
export const VIEC_HAN_HOP_VI_PHAM = 'cx_meeting_student';
/** PR-63 (PTA 18/12): khoá `demo_config` — GIÁ TRỊ = ngày lên bản; phần Meeting tạo TRƯỚC mốc giữ hạn cũ (Hạn mặc định), '' = không mốc (DB mới). */
export const KHOA_HAN_MEETING = 'pr_han_meeting_case_sos_da_chay';
let mocHanMeeting: () => string = () => '';
/** Máy chủ đặt nguồn mốc (`KHOA_HAN_MEETING`); phép kiểm / web: không mốc. */
export function datMocHanMeeting(f: (() => string) | null): void { mocHanMeeting = f ?? (() => ''); }
/** N430 (chủ SP 24/12): khoá `demo_config` — GIÁ TRỊ = ngày lên bản; Xếp lịch họp tạo TRƯỚC mốc giữ hạn cũ, '' = không mốc (DB mới). */
export const KHOA_HAN_BPXL = 'n430_han_bpxl_da_chay';
let mocHanBpxl: () => string = () => '';
/** Như `datMocHanMeeting`, cho `KHOA_HAN_BPXL`. */
export function datMocHanBpxl(f: (() => string) | null): void { mocHanBpxl = f ?? (() => ''); }
/** N479 (chủ SP 25/12): khoá `demo_config` — GIÁ TRỊ = ngày lên bản hạn mới (Đợt 35c); việc sinh TRƯỚC mốc giữ hạn cũ, '' = không mốc (DB mới). */
export const KHOA_HAN_DOT35 = 'dot35_han_moi_da_chay';
let mocHanDot35: () => string = () => '';
/** Như `datMocHanMeeting`, cho `KHOA_HAN_DOT35`. */
export function datMocHanDot35(f: (() => string) | null): void { mocHanDot35 = f ?? (() => ''); }
/** N625 (chủ SP 02/01/2027): khoá `demo_config` — GIÁ TRỊ = ngày lên bản hạn Chọn bước SOS 2 ngày (Đợt 90); việc sinh TRƯỚC mốc giữ hạn cũ, '' = không mốc (DB mới). */
export const KHOA_HAN_DOT90 = 'dot90_han_chon_buoc_da_chay';
let mocHanDot90: () => string = () => '';
/** Như `datMocHanMeeting`, cho `KHOA_HAN_DOT90`. */
export function datMocHanDot90(f: (() => string) | null): void { mocHanDot90 = f ?? (() => ''); }
/** Đợt 62b (N539 ③): khoá `demo_config` của bản Đợt 62 (`migrate/dot62g.ts` ghi) — GIÁ TRỊ = ngày lên bản; Case hết PA từ trước mốc tính hạn Thêm PA từ mốc, '' = không mốc (DB mới). */
export const KHOA_HAN_HET_PA = 'dot62g_sos_ve_tam_da_chay';
let mocHanHetPa: () => string = () => '';
/** Như `datMocHanMeeting`, cho `KHOA_HAN_HET_PA`. */
export function datMocHanHetPa(f: (() => string) | null): void { mocHanHetPa = f ?? (() => ''); }
/** Ngày bắt đầu đếm hạn Thêm PA của Case hết PA ngày `ngay`. */
export const mocHetPa = (ngay: string): string => { const m = mocHanHetPa(); return m > ngay ? m : ngay; };
/** Việc sinh ngày `ngay` (YYYY-MM-DD, giờ VN) theo hạn mới của Đợt 35c. */
export const theoHanDot35 = (ngay: string): boolean => ngay >= mocHanDot35();
/**
 * Hạn MẶC ĐỊNH của một phần Meeting CX / GĐCN (Xếp lịch họp · Kết quả họp): ngày tạo phần (`ngay`, YYYY-MM-DD — lúc lên SOS, N91) + (n − 1), tính cả ngày đó.
 * N430: Xếp lịch họp (việc của BPXL, SOS và vi phạm) = `hanChuNhat` ngày tạo; phần tạo trước mốc N430 theo các dòng dưới.
 * N479: Kết quả họp SOS = Chủ nhật tuần sau; phần tạo trước mốc Đợt 35c và Kết quả họp vi phạm theo các dòng dưới.
 * PR-63 (PTA 18/12, N91): n = hạn dòng Meeting CX ở Case & SOS (bản đang dùng); cấu hình "không hạn" → 5. Phần tạo TRƯỚC mốc lên bản giữ Hạn mặc định cũ (5 / 14).
 * Không ghi vào `han_chon` (cột đó chỉ giữ hạn người dùng sửa); `/my-work`, tab Đang theo dõi, panel, tuyến cùng gọi hàm này.
 * ponytail: MỘT hạn cho mọi nơi — dòng "Meeting CX · HV" (`cx_meeting_student`) của bản đang dùng, không theo `kind` / bản chụp `pb_moc` của từng dòng (vài câu không có hai cột đó):
 *   Quản trị đặt hạn khác nhau cho HV / HV-PH, hay đổi hạn khi phần còn mở → truyền `kind`, `pb_moc` qua các câu.
 */
export function hanPhanMeeting(phan: string, ngay: string, viPham: boolean): string {
  const d0 = ngay.slice(0, 10);
  if (phan === 'xep_lich' && d0 >= mocHanBpxl()) return hanChuNhat(d0);
  if (phan !== 'xep_lich' && !viPham && theoHanDot35(d0)) return hanChuNhatSau(d0);
  /* N325: Xếp lịch họp của lần xử lý vi phạm có hạn riêng; phần tạo trước mốc PR-63 giữ hạn cũ ở dưới. */
  if (viPham && phan === 'xep_lich' && d0 >= mocHanMeeting()) return addDaysIso(d0, hanTai('xep_lich_vi_pham', d0).ngay - 1);
  const n = d0 < mocHanMeeting() ? hanTai(phan === 'xep_lich' ? 'meeting_xep_lich' : 'meeting_ket_qua', d0).ngay : viecCua(VIEC_HAN_HOP_VI_PHAM)?.hanNgay ?? HAN_MEETING_CX_NGAY;
  const han = addDaysIso(d0, n - 1);
  /* Đợt 34: họp rồi mới có kết quả — Kết quả họp không đến hạn trước Xếp lịch họp (việc tạo T2, T3: 5 ngày rơi trước Chủ nhật tuần đó). */
  const xep = phan === 'ket_qua' && d0 >= mocHanBpxl() ? hanChuNhat(d0) : han;
  return xep > han ? xep : han;
}
/** N91 (chủ SP 30/11): việc con của một lần lên SOS — hạn 5 ngày tính từ lúc lên SOS (`created_at` của dòng); cấu hình riêng của Quản trị (CAU-HINH-CASE-SOS `hanNgay`) thắng. */
export const HAN_SOS_CON_NGAY = 5;
/** N479: hạn việc chính SOS = bước muộn nhất trong các bước không bị bỏ (bước đã xong vẫn tính). Tuyến mở trước mốc Đợt 35c, hoặc không bước nào có hạn → `hanSos`. */
export const hanViecChinh = (sosLuc: string | null, buoc: readonly { han: string | null; daBo: boolean }[]): string | null => {
  const d = ngayTheoGioVN(sosLuc);
  return (d && theoHanDot35(d) && buoc.flatMap((b) => (b.daBo || !b.han ? [] : [b.han])).sort().at(-1)) || hanSos(sosLuc);
};
/** Hạn việc chính Phối hợp SOS (GVCN): `sos_chinh` ngày tính cả ngày lên SOS, theo bản tại ngày đó (`cu`: xong trước mốc PR-B → + 5 như cũ). */
export const hanSos = (sosLuc: string | null, cu = false): string | null => {
  if (!sosLuc) return null;
  const d = ngayTheoGioVN(sosLuc) ?? sosLuc.slice(0, 10);
  return addDaysIso(d, cu ? HAN_SOS_CON_NGAY : hanTai('sos_chinh', d).ngay - 1);
};
/** Khoá `demo_config` của migrate N91 — GIÁ TRỊ = ngày lên bản (mốc): việc phối hợp XONG trước mốc tính hạn theo luật cũ (lịch sử sổ nghĩa vụ không đổi). */
export const KHOA_N91 = 'pr_n91_han_da_chay';
/** YT-3 (N91 một mô hình): GIÁ TRỊ = ngày lên bản — việc Phối hợp XONG từ mốc mang khoá sổ `phoi_hop_viec:{id}` (CÙNG khoá dòng mở); xong trước mốc giữ khoá lớp × việc × hạn. DB mới: ''. */
export const KHOA_YT3 = 'pr_yt3_mot_mo_hinh_da_chay';
export const GHI_CHU_MEETING_TOI_THIEU = CHU_TOI_THIEU;   // N50 (6)
export const laMeetingCx = (kind: string): boolean => kind === 'cx_meeting_student' || kind === 'cx_meeting_family';
/**
 * BAOPH-0 (N72 ⑤, chủ SP 26/11): việc phối hợp mà người làm là TVV báo PH — dòng `sos_coordination_actions` chỉ là NGUỒN; việc thật là `viec_bao_ph.phoi_hop_id`
 * (TVV của em, không TVV → Head, hạn 5 ngày N2). GVCN / Head thôi bước này: không xác nhận / bỏ ở Phối hợp SOS, trạng thái dòng theo việc TVV.
 */
export const VIEC_TVV_BAO_PH = ['talk_family', 'bao_ph_tvv'] as const;
export const laViecTvvBaoPh = (kind: string): boolean => (VIEC_TVV_BAO_PH as readonly string[]).includes(kind);
/**
 * Tuyến quá hạn PR-B (spec 02/12 5.2): dòng phối hợp KHÔNG là việc của GVCN — nguồn TVV + Meeting CX/GĐCN (hai phần Meeting là việc của BPXL / CX·GĐCN; dòng chỉ là
 * khung, tự xong khi Kết quả meeting xong). Bỏ dòng "Xác nhận" trùng của GVCN.
 */
export const KHONG_VIEC_GVCN_SOS = [...VIEC_TVV_BAO_PH, 'cx_meeting_student', 'cx_meeting_family'] as const;
/** HAN-BAO-PH (chủ SP 03/11, 17.2): `hanChon` (cột `han_chon`) thắng hạn mặc định — chỉ việc meeting CX (việc khác không hạn, P10). */
export const hanPhoiHop = (kind: string, taoLuc: string | null | undefined, hanChon?: string | null, pb?: number | null, truocN91 = false, truocQuaHan = false): string | null => {
  if (laChonBuoc(kind)) { const d = ngayTheoGioVN(taoLuc); return hanChon || (d ? addDaysIso(d, d >= mocHanDot90() ? HAN_HANG.chon_buoc_sos : HAN_CHON_BUOC_NGAY_CU) : null); }
  /* CAU-HINH-CASE-SOS: hạn n ngày của việc theo bản chụp của dòng; mã không có trong cấu hình → luật cũ (chỉ Meeting CX, 5 ngày). */
  const v = viecCua(kind, pb);
  /* N91: việc SOS không hạn trong cấu hình → 5 ngày từ lúc lên SOS; nguồn Trao đổi với PH về kết quả Test lớp thường giữ luật cũ (việc TVV có hạn N2 riêng). */
  const so = kind === 'bao_ph_tvv' || truocN91 ? (v ? v.hanNgay : laMeetingCx(kind) ? HAN_MEETING_CX_NGAY : null)   // `truocN91`: luật cũ (chỉ Meeting CX / cấu hình)
    : v?.hanNgay ?? (laMeetingCx(kind) ? HAN_MEETING_CX_NGAY : HAN_SOS_CON_NGAY);
  if (so == null) return hanChon || null;   // GV-1 (N58, sửa N34 ②): việc không hạn đặt hạn được
  if (hanChon) return hanChon;
  const ngay = ngayTheoGioVN(taoLuc);
  /* N479: mọi bước của GVCN = Chủ nhật, tối thiểu 4 ngày (số ngày ở Case & SOS chỉ còn cho dòng cũ); dòng Meeting là khung của Kết quả họp → cùng hạn. */
  if (ngay && !truocN91 && !truocQuaHan && theoHanDot35(ngay)) return laMeetingCx(kind) ? hanChuNhatSau(ngay) : hanChuNhat(ngay, 4);
  /* Tuyến quá hạn PR-B (spec 5.2): n ngày tính cả ngày lên SOS (`hanTheoNgay` = ngày + n − 1). Việc XONG trước N91 / trước mốc PR-B (`truocQuaHan` — ngày lên bản,
     khoá `KHOA_QUA_HAN_CHUNG`) giữ luật cũ (+n): việc đã xong không nơi nào đổi đúng hạn / trễ. */
  return ngay ? addDaysIso(ngay, truocN91 || truocQuaHan ? so : so - 1) : null;
};

export const COORDINATION_STATUSES = ['pending', 'done', 'removed'] as const;
export type CoordinationStatus = (typeof COORDINATION_STATUSES)[number];
export const COORDINATION_STATUS_LABEL: Record<CoordinationStatus, string> = {
  pending: t('Cần xử lý'), done: t('Xong'), removed: t('Đã bỏ'),
};

/** BỐN lý do người dùng chọn nhanh khi bỏ một việc (P06) — chỉ `Khác` hiện ô chữ. */
export const COORDINATION_USER_REMOVE_REASONS = ['not_needed', 'handled_otherwise', 'duplicate_measure', 'other'] as const;
/** Mã chỉ HỆ THỐNG ghi: sửa điểm làm mức SOS đổi (P03) · lượt bị "Huỷ cả lượt" (PR-MT, T67) · kết quả MT huỷ do dời vượt (PR-MTa T2) · bảng §5.3 đổi (migrate OV-13n). */
export const COORDINATION_REMOVE_REASONS = [...COORDINATION_USER_REMOVE_REASONS, 'system_sos_changed', 'system_thay_mt', 'system_luot_huy', 'system_ket_qua_huy', 'system_bang_doi', 'system_ket_thuc_lo_trinh', 'system_luu_tru', 'system_huy_hop', 'system_thi_gan', 'system_qua_han_30', 'system_don_qua_han', 'system_roi_lop', 'system_theo_cha', LY_DO_VE_TAM, LY_DO_CHO_DUYET_BO] as const;
/** Lý do hệ thống mà `syncSosCoordination` được HỒI LẠI khi bảng lại cần việc đó (mức SOS đổi). */
export const COORDINATION_SYNC_REVIVE_REASONS: readonly string[] = ['system_sos_changed', 'system_bang_doi', LY_DO_VE_TAM];
/** N434: bước GVCN bỏ (còn lý do họ gõ) mà thẻ duyệt tự đóng vì HV Lưu trữ / lượt huỷ / hết lộ trình / MT mới thay — chưa ai quyết, nên khi HV đang học thì Khôi phục tay được.
 *  Bước ĐANG CHẠY bị MT mới thay mang chữ máy "Thay bởi MTn" → không phải ca này. */
export const boTheoThe = (code: string | null | undefined, text: string | null | undefined): boolean => !!text
  && (['system_luu_tru', 'system_luot_huy', 'system_ket_thuc_lo_trinh'].includes(code ?? '') || (code === 'system_thay_mt' && !/^Thay bởi MT\d+$/.test(text)));
export type CoordinationRemoveReason = (typeof COORDINATION_REMOVE_REASONS)[number];
export const COORDINATION_REMOVE_REASON_LABEL: Record<CoordinationRemoveReason, string> = {
  not_needed: t('Không cần trong trường hợp này'),
  handled_otherwise: t('Đã xử lý theo cách khác'),
  duplicate_measure: t('Trùng với lần xử lý khác'),
  other: t('Khác'),
  system_sos_changed: t('Điểm được sửa — mức SOS không còn cần việc này'),
  system_thay_mt: t('Thay bởi MT mới'),   // N331
  system_ve_tam: t('SOS về tạm, chờ đủ điểm'),   // N541
  system_luot_huy: t('Lượt Test đã huỷ'),
  system_ket_qua_huy: t('Kết quả MT đã huỷ'),
  system_bang_doi: t('Luật mới: SOS 2–3 không còn việc này'),
  system_ket_thuc_lo_trinh: t('Kết thúc lộ trình'),   // Q-RL3
  system_luu_tru: t('Học viên vào Lưu trữ'),   // chủ SP 26/11
  system_huy_hop: t('Huỷ meeting'),   // PR-B: Meeting CX/GĐCN — khung theo hai phần Meeting
  system_thi_gan: t('Thi thật trong 21 ngày'),   // N165 + N170: GVCN Khôi phục = thêm tay
  system_qua_han_30: t('Quá hạn > 30 ngày — tự đóng'),   // N203
  system_don_qua_han: t('Dọn quá hạn > 30 ngày (10/12)'),   // N203
  system_roi_lop: t('Học viên đã rời lớp của bài'),   // N215
  cho_duyet_bo: t('Chờ duyệt bỏ'),   // N434
  system_theo_cha: t('Theo việc chính'),   // N269 ①: người giữ việc chính bấm Hoàn thành — việc con của chính người đó khép; Hoàn tác mở lại
};

/** BA lý do chọn nhanh khi GVBM bấm `Không cần theo dõi` (S05). */
export const CASE_DISMISS_REASONS = ['special_circumstance', 'single_incident', 'other'] as const;
export type CaseDismissReason = (typeof CASE_DISMISS_REASONS)[number];
export const CASE_DISMISS_REASON_LABEL: Record<CaseDismissReason, string> = {
  special_circumstance: t('Học viên có lý do đặc biệt'),
  single_incident: t('Tình huống đơn lẻ'),
  other: t('Khác'),
};

/** Lý do nào cần ô chữ đi kèm: chỉ `Khác` (P06, S05). Dùng chung cho cả hai nơi — một luật, một hàm. */
export function reasonNeedsText(code: string): boolean {
  return code === 'other';
}

const HS_GD: readonly CoordinationKind[] = ['talk_student', 'talk_family'];
const GD: readonly CoordinationKind[] = ['talk_family'];
const GD_GVCN: readonly CoordinationKind[] = [...GD, 'gvcn_meeting'];

/**
 * BẢNG §5.3 — hàng là SỐ MT (MT4 và MT5 trở đi dùng chung hàng 4), cột là mức SOS. Dấu `+` của đặc tả là CỘNG THÊM vào cột bên trái.
 * Chủ SP 16/10 (OV-13n): SOS2 / SOS3 KHÔNG điền sẵn "Trao đổi ngắn với HV" (GVCN vẫn tự thêm được); SOS1 giữ HV + gia đình.
 * N509: buổi họp của mọi ô là với HV (trước đó MT3 SOS3 có phụ huynh).
 */
export const DEFAULT_SOS_COORDINATION: Record<1 | 2 | 3 | 4, Record<SosLevelKey, readonly CoordinationKind[]>> = {
  1: { 1: HS_GD, 2: GD, 3: GD_GVCN },
  2: { 1: HS_GD, 2: GD_GVCN, 3: [...GD_GVCN, 'cx_meeting_student'] },
  3: { 1: HS_GD, 2: GD_GVCN, 3: [...GD_GVCN, 'cx_meeting_student'] },
  4: { 1: HS_GD, 2: GD_GVCN, 3: [...GD_GVCN, 'cx_meeting_student'] },
};

/**
 * PHOI-HOP-V2 (rà PTA 1–2): toast Hoàn tác sau "Lưu" ở ô ② chỉ khi lần lưu đó chuyển việc Cần xử lý → Xong (Hoàn tác = Đưa lại Cần xử lý).
 * "Sửa" việc đã xong và lần TVV ghi kết quả không có Hoàn tác kiểu này — đưa lại sẽ xoá ngày / người làm hoặc trả Meeting về Cần xử lý.
 */
export const hoanTacXacNhanDuoc = (truoc: string, laGhiTvv: boolean): boolean => !laGhiTvv && truoc === 'pending';

/** Các việc điền sẵn cho một lượt Mock có SOS. Mức 0 (hoặc không xác định) thì không có việc nào. RF (T4): hàng RF.
 *  CAU-HINH-CASE-SOS: ô của bản `pb` (bản của lượt). */
export function sosCoordinationFor(attemptNo: number, sosLevel: number | null | undefined, route?: string | null, pb?: number | null): readonly CoordinationKind[] {
  if (!Number.isInteger(attemptNo) || attemptNo < 1) throw new Error(t('Số MT không hợp lệ: {attemptNo}', { attemptNo }));
  if (sosLevel !== 1 && sosLevel !== 2 && sosLevel !== 3) return [];
  return gopMaHop(oMocFt(attemptNo, sosLevel, route, pb).viec) as CoordinationKind[];   // N509: bản cấu hình đã lưu còn mã cũ
}
/** Mốc lớp thường của bản `pb` (số buổi Bổ trợ, Tutor, việc phối hợp). */
export const mocThuong = (pb?: number | null): MocSos['thuong'] => cauHinhPb('moc_sos', pb).du_lieu.thuong;
/** N163 (chủ SP 08/12): Không đạt kỳ vọng · Học viên — số buổi Tutor / kỹ năng mặc định 5, không quá mốc Trung tâm (`khongDatKyVong.tutor`). */
export const TUTOR_HV_MAC_DINH = 5;
export const tutorHvMacDinh = (pb?: number | null) => Math.min(TUTOR_HV_MAC_DINH, mocThuong(pb).khongDatKyVong.tutor);

/**
 * TÓM TẮT MỘT LƯỢT PHỐI HỢP — SUY RA, không lưu (§5.1). Hiện `{số done}/{số việc chưa bị bỏ}`.
 * "Hoàn thành" = có ít nhất một việc và mọi việc đều `done` hoặc `removed` (chỉ số `phoi-hop-hoan-thanh`).
 */
export function coordinationSummary(statuses: readonly string[]): {
  done: number; active: number; pending: number; total: number; complete: boolean; label: string;
} {
  const done = statuses.filter((s) => s === 'done').length;
  const pending = statuses.filter((s) => s === 'pending').length;
  const active = statuses.filter((s) => s !== 'removed').length;
  return { done, active, pending, total: statuses.length, complete: statuses.length > 0 && pending === 0, label: `${done}/${active}` };
}

/** Đợt 61: việc GV phải làm của Case ở trạng thái đó, cùng tên với dòng Công việc; null = Case không có việc mới (PA đang chạy, chờ kết quả cuối, xong). `cungLoai`: PA chờ cùng loại PA đang chạy. */
export const tenViecCase = (trangThai: string, cungLoai: boolean): string | null =>
  (trangThai === 'cho_mo_ta' ? t('Mô tả Case') : trangThai === 'cho_pa' ? t('Thêm PA')
    : trangThai === 'cho_xac_nhan' || (trangThai === 'cho_chon' && cungLoai) ? t('Xác nhận PA') : trangThai === 'cho_chon' ? t('Chọn PA') : null);
/** PA chờ xác nhận cùng loại với PA đang có: chỉ cần xác nhận, không phải chọn. */
export const cungLoaiPa = (cacPa: readonly { loai: string; cho: boolean }[] = []): boolean => cacPa.some((x) => x.cho && cacPa.some((y) => !y.cho && y.loai === x.loai));
/** Đợt 81b: việc còn chờ ở một lượt SOS (bước Tuyến đang chạy + Case): của người xem; không có thì của người khác. Thanh "Bạn cần làm" và số "+n" ở hồ sơ HV cùng đếm ở đây. */
export function viecChoSos<B extends { trangThai: string; laToi?: boolean; nguoi: string | null; viec?: { loai: string; id: number } | null }, C extends { id: number; trangThai: string; tiepMt?: number | null; nguoiGiu?: string | null; nguoiGiuId?: number | null }>(
  buoc: readonly B[], cases: readonly C[], toi: number | null | undefined): { cuaToi: boolean; buoc: B[]; cases: C[] } {
  const b = buoc.filter((x) => x.trangThai === 'dang' && !(x.viec?.loai === 'case' && cases.some((c) => c.id === x.viec!.id))), cs = cases.filter((c) => c.tiepMt == null && tenViecCase(c.trangThai, false));
  const toiB = b.filter((x) => x.laToi), toiC = cs.filter((c) => c.nguoiGiuId != null && c.nguoiGiuId === toi);
  return toiB.length + toiC.length ? { cuaToi: true, buoc: toiB, cases: toiC } : { cuaToi: false, buoc: b.filter((x) => x.nguoi), cases: cs.filter((c) => c.nguoiGiu) };
}
