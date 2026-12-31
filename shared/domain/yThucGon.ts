/**
 * PR-YT2 — LUẬT THUẦN: đếm lần sửa, nhãn lịch sử vi phạm, cảnh báo trùng, khoá nhóm×trạng thái (Q17). PR-YT4 gỡ phần PA / bốn chip /
 * khoảng ngày / chu kỳ (tab Ý thức v4 lọc bằng nhóm em và chuỗi thang của máy chủ).
 * Kế hoạch: docs/superpowers/plans/2026-09-23-pr-yt2-y-thuc-gon.md (Task 1, bảng Q1–Q19).
 *
 * File này chỉ có TỪ VỰNG và LUẬT THUẦN (không đụng database) để máy chủ và giao diện đọc cùng một nơi.
 */
import { ngay } from './hienThiNgay.ts';
import { TRANG_THAI_VP, type TrangThaiVp, VIOLATION_CATEGORIES, VIOLATION_CATEGORY_LABEL, VIOLATION_SKILL_LABEL, type ViolationCategory } from './yThuc.ts';
import { tenMon } from './normal.ts';
import { t } from '../i18n/index.ts';
import { O_TRONG } from './display.ts';

// ---------------------------------------------------------------- Q8: đếm lần sửa + nhãn lịch sử vi phạm

export type LichSuViPhamRow = {
  id: number; field: string; oldValue: string | null; newValue: string | null;
  actorUserId: number | null; actorName: string | null; createdAt: string;
};

/** Các trường người ghi sửa tính vào "Đã sửa {n} lần" (Q8) — KHÔNG gồm `measure` (gắn/bỏ khỏi lần xử lý không phải sửa vi phạm). */
const TRUONG_DEM_LAN_SUA = new Set(['ten', 'description', 'category', 'skill', 'occurred_on', 'de_xuat_nang_bac']);

/**
 * Q8 — số LẦN sửa, không phải số DÒNG lịch sử: một lần sửa có thể đổi nhiều trường cùng lúc (`editViolation` ghi mỗi
 * trường đổi một dòng, cùng `createdAt`), nên nhóm theo `createdAt` + người sửa rồi đếm số nhóm.
 */
export function demLanSua(history: readonly LichSuViPhamRow[]): number {
  const nhom = new Set<string>();
  for (const h of history) {
    if (!TRUONG_DEM_LAN_SUA.has(h.field)) continue;
    nhom.add(`${h.createdAt}·${h.actorUserId ?? ''}`);
  }
  return nhom.size;
}

const NHAN_TRA_LAI: Record<string, string> = {
  get tra_lai() { return t('Trả lại'); }, get tra_lai_da_sua() { return t('Sửa, gửi lại'); }, get tra_lai_khong_sua() { return t('Gửi lại, không sửa'); }, get tra_lai_giu_nguyen() { return t('Giữ nguyên, trả lời'); },
  get tra_lai_thu_hoi() { return t('GVCN thu hồi'); }, get tra_lai_tvv_da_bao() { return t('TVV đã báo PH'); }, get tra_lai_rut() { return t('Rút yêu cầu trả lại'); },
};
const TRUONG_NHAN: Record<string, string> = {
  ten: t('Vi phạm'), description: t('Mô tả'), category: t('Nhóm'), skill: t('Môn'), occurred_on: t('Ngày xảy ra'),
};

/**
 * Nhãn một dòng lịch sử để hiện trong "Đã sửa {n} lần · Xem": `{Trường}: {cũ} → {mới}`. Dòng `field = 'measure'` (gắn/bỏ
 * khỏi phương án) không theo khuôn đó — trả `truong: ''` để nơi gọi chỉ hiện câu ở `moi`. `homNay` (G-6, `ngay()`) cho
 * ngày dạng `dd/mm` khi cùng năm; không truyền thì `ngay()` tự trả `dd/mm/yyyy` đầy đủ.
 */
export function nhanLichSuViPham(h: LichSuViPhamRow, homNay?: string | null): { truong: string; cu: string; moi: string } {
  if (h.field === 'measure') {
    return { truong: '', cu: '', moi: h.newValue === null ? t('Bỏ khỏi lần xử lý') : t('Gắn vào lần xử lý') };
  }
  /* TL-2 (N61): dòng trả lại (`tra_lai*`, TL-1) — một câu, lý do / trả lời trong «». */
  const tl = NHAN_TRA_LAI[h.field];
  /* N158: Khôi phục từ Lịch sử / Hoàn tác — mốc giờ không hiện. */
  if (h.field === 'khoi_phuc') return { truong: '', cu: '', moi: h.newValue ? t('Khôi phục từ Lịch sử') : t('Hoàn tác Khôi phục') };
  if (h.field === 'rut') return { truong: '', cu: '', moi: t('Hệ thống rút · GV không phản hồi') };
  if (h.field === 'de_xuat_nang_bac') return { truong: '', cu: '', moi: h.newValue === '1' ? t('Đề xuất nâng bậc') : t('Bỏ đề xuất nâng bậc') };
  if (tl) return { truong: '', cu: '', moi: h.newValue ? `${tl} «${h.newValue}»` : tl };
  const dich = (v: string | null): string => {
    if (v === null) return O_TRONG;
    /* N82: nhiều nhóm / kỹ năng lưu "a,b" — dịch từng mã, nối " · ". */
    if (h.field === 'category') return v.split(',').map((x) => VIOLATION_CATEGORY_LABEL[x as ViolationCategory] ?? x).join(' · ');
    if (h.field === 'skill') return v.split(',').map((x) => VIOLATION_SKILL_LABEL[x] ?? tenMon(null, x)).join(' · ');
    if (h.field === 'occurred_on') return ngay(v, homNay);
    return v;
  };
  return { truong: TRUONG_NHAN[h.field] ?? h.field, cu: dich(h.oldValue), moi: dich(h.newValue) };
}

// ---------------------------------------------------------------- Q6: cảnh báo trùng một dòng

/**
 * Q6 — một dòng `Đã có {n} vi phạm {Nhóm} ngày {dd/mm}` (+ ` chưa xử lý` khi MỌI dòng chưa nằm trong lần xử lý nào — PR-YT4: trạng thái
 * v4 khác `Chờ QL duyệt` / `Đã xử lý`); `null` khi rỗng.
 */
export function cauCanhBaoTrung(
  rows: readonly { category: string; categories?: readonly string[]; occurredOn: string; trangThai: TrangThaiVp }[],
  homNay?: string | null,
  /** N82: nhóm đang chọn ở form — câu nêu ĐÚNG nhóm trùng (giao của nhóm đã chọn với nhóm các vi phạm đã có). */
  chon?: readonly string[],
): string | null {
  if (!rows.length) return null;
  const co = new Set(rows.flatMap((r) => r.categories ?? [r.category]));
  const trung = chon?.length ? chon.filter((c) => co.has(c)) : [];
  const nhom = (trung.length ? trung : [rows[0].category]).map((c) => VIOLATION_CATEGORY_LABEL[c as ViolationCategory] ?? c).join(' · ');
  const ngayStr = ngay(rows[0].occurredOn, homNay);
  const chuaXuLy = rows.every((r) => r.trangThai !== 'da_xu_ly' && r.trangThai !== 'cho_duyet');
  return t('Đã có {length} vi phạm {nhom} ngày {ngayStr}{x}', { length: rows.length, nhom, ngayStr, x: chuaXuLy ? t(' chưa xử lý') : '' });
}

// ---------------------------------------------------------------- Q17: khoá nhóm × trạng thái (P13)

export const NHOM_VI_PHAM_KHOA = [...VIOLATION_CATEGORIES, 'tat-ca'] as const;
export type NhomViPhamKhoa = (typeof NHOM_VI_PHAM_KHOA)[number];
/** PR-YT4: sáu trạng thái §5.4 (từ `trangThaiViPham`) + `tat-ca`. */
export const TRANG_THAI_VI_PHAM_KHOA = ['tat-ca', ...TRANG_THAI_VP] as const;
export type TrangThaiViPhamKhoa = (typeof TRANG_THAI_VI_PHAM_KHOA)[number];

/** Q17 — khoá `byKind` của chỉ số `vi-pham-theo-nhom`: `{nhom}:{trangThai}`. */
export function khoaNhomTrangThai(nhom: NhomViPhamKhoa, trangThai: TrangThaiViPhamKhoa): string {
  return `${nhom}:${trangThai}`;
}

/** Đủ 6 nhóm (5 nhóm + `tat-ca`) × 7 trạng thái (6 + `tat-ca`) = 42 khoá, dùng chung máy chủ và web (đọc `byKind`). */
export const NHOM_TRANG_THAI_KHOA: readonly string[] = NHOM_VI_PHAM_KHOA.flatMap((n) =>
  TRANG_THAI_VI_PHAM_KHOA.map((t) => khoaNhomTrangThai(n, t)),
);
