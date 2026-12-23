import { t } from '@shared/i18n/index.ts';
/**
 * BIỂU TƯỢNG SVG 12 px dùng chung (PR-VAI-b) — ký tự nhỏ của Inter (▾ ▸ ✓ ⚠) ở cỡ 11–12 px chỉ còn như một dấu chấm, nên vẽ SVG.
 * Nét theo `currentColor`: màu đi theo chữ bao quanh.
 */
type P = { className?: string; size?: number };
const khung = ({ className = '', size = 12 }: P) => ({
  'aria-hidden': true, viewBox: '0 0 12 12', width: size, height: size, className: `inline-block shrink-0 align-[-2px] ${className}`,
});

/** Tam giác cảnh báo — chỉ cho lỗi / chặn (V22 chủ SP 14/11: hạn chỉ bằng màu, không biểu tượng). */
export function IconCanhBao(p: P) {
  return (
    <svg {...khung(p)}>
      <path d="M6 1.7 10.9 10.2H1.1z" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
      <path d="M6 5v2.4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      <circle cx="6" cy="8.7" r=".75" fill="currentColor" />
    </svg>
  );
}

/** KHAN (N84): tia chớp — việc Khẩn cấp. */
export function IconKhan(p: P) {
  return (
    <svg {...khung(p)}>
      <path d="M6.9 1 2.7 6.8h3l-.7 4.2 4.4-6H6.4z" fill="currentColor" />
    </svg>
  );
}
/** KHAN (N84): MỘT dấu Khẩn cấp ở dòng / đầu panel — biểu tượng có tên truy cập (không chỉ màu); `chu` = kèm chữ "Khẩn cấp". */
export function DauKhan({ chu }: { chu?: boolean }) {
  return (
    <span role="img" aria-label={t('Khẩn cấp')} title={t('Khẩn cấp')} className="inline-flex shrink-0 items-center gap-1 align-middle text-[13px] font-semibold text-bad">
      <IconKhan size={14} />{chu && <span aria-hidden>{t('Khẩn cấp')}</span>}
    </span>
  );
}

/** Khoá — dòng chỉ QL sửa (MOCKUP-1111 Khai cấp bậc). */
export function IconKhoa(p: P) {
  return (
    <svg {...khung(p)}>
      <rect x="2.5" y="5.5" width="7" height="5" rx="1" fill="none" stroke="currentColor" strokeWidth="1.2" />
      <path d="M4.2 5.5V4a1.8 1.8 0 0 1 3.6 0v1.5" fill="none" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  );
}

/** Mũi tên gập/mở xuống (mở thì lật lên). */
export function IconGap({ mo, ...p }: P & { mo: boolean }) {
  return (
    <svg {...khung(p)} className={`${khung(p).className} transition-transform ${mo ? 'rotate-180' : ''}`}>
      <path d="M3 4.6 6 7.6 9 4.6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** ✓ đạt. */
export function IconDat(p: P) {
  return (
    <svg {...khung(p)}>
      <path d="M2.4 6.3 5 8.7 9.7 3.6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** ‖ tạm dừng. */
export function IconTamDung(p: P) {
  return (
    <svg {...khung(p)}>
      <rect x="3" y="2.5" width="2" height="7" rx=".6" fill="currentColor" />
      <rect x="7" y="2.5" width="2" height="7" rx=".6" fill="currentColor" />
    </svg>
  );
}

/** ◐ tiến bộ một phần. */
export function IconMotPhan(p: P) {
  return (
    <svg {...khung(p)}>
      <circle cx="6" cy="6" r="4.1" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <path d="M6 1.9a4.1 4.1 0 0 1 0 8.2z" fill="currentColor" />
    </svg>
  );
}

/** ✗ không tiến bộ. */
export function IconKhong(p: P) {
  return <svg {...khung(p)}><path d="M3.4 3.4 8.6 8.6M8.6 3.4 3.4 8.6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>;
}

/** ▶ đang làm. */
export function IconDangLam(p: P) {
  return <svg {...khung(p)}><path d="M4.2 2.9v6.2L9.1 6z" fill="currentColor" /></svg>;
}

/** Người phụ trách (B12 — trường "người" = chữ mờ + biểu tượng). */
export function IconNguoi(p: P) {
  return (
    <svg {...khung(p)}>
      <circle cx="6" cy="4" r="2.1" fill="none" stroke="currentColor" strokeWidth="1.3" />
      <path d="M1.9 10.6c.5-2.1 2.1-3.3 4.1-3.3s3.6 1.2 4.1 3.3" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}

/** ⤢ mở rộng (N233: dòng việc con → đủ ô trong cùng panel). */
export function IconMoRong(p: P) {
  return (
    <svg {...khung(p)}>
      <path d="M7 1.8h3.2V5M5 10.2H1.8V7M10.2 1.8 6.8 5.2M1.8 10.2l3.4-3.4" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Cờ: đích (Target). */
export function IconCo(p: P) {
  return (
    <svg {...khung(p)}>
      <path d="M3 10.2V2.2h6L7.5 4.3 9 6.4H3" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** ↑ lên lớp. */
export function IconLen(p: P) {
  return (
    <svg {...khung(p)}>
      <path d="M6 10V2.6M2.8 5.6 6 2.4l3.2 3.2" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** ⇄ chuyển lớp. */
export function IconChuyenLop(p: P) {
  return (
    <svg {...khung(p)}>
      <path d="M2 4h7.2M7.4 2.2 9.2 4 7.4 5.8M10 8H2.8M4.6 6.2 2.8 8l1.8 1.8" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** › mũi tên sang phải (giữa hai thẻ chương). */
export function IconSang(p: P) {
  return (
    <svg {...khung(p)}>
      <path d="M4.5 3 7.5 6 4.5 9" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * MÀU KẾT QUẢ ĐIỂM — MỘT CHỖ (NEN-TYPO-MAU, 04 mục 5.1): tô chính con số + ký hiệu bằng 3 token `--kq-*`; `null` (chưa đủ điểm, không kỳ
 * vọng, KCK dưới kỳ vọng…) = trung tính (chỗ gọi giữ màu chữ thường). Phép kiểm `prNenTypoMau` K-MAU-3.
 * MAU-THONG-NHAT (chủ SP 05/11): đỏ = không đạt · xanh dương = vừa đạt · xanh lá = vượt. `dat` = chỉ biết Đạt (không biết vượt — lớp thường
 * pass / fail, "✓ Đạt" không SOS, Đạt Target) → xanh dương như `bang`. Phép kiểm `prMauKq`.
 */
export type KqDiem = 'vuot' | 'bang' | 'dat' | 'duoi';
export function lopKq(kq: KqDiem | null): string {
  return kq === 'duoi' ? 'text-kq-duoi' : kq === 'bang' || kq === 'dat' ? 'text-kq-bang' : kq === 'vuot' ? 'text-kq-vuot' : '';
}

/**
 * KÝ HIỆU KẾT QUẢ ĐIỂM (mockup audit 03/11 `.da / .dd::before`, chủ SP 04/11): CHỮ "✓" / "✗" đậm 700, cùng cỡ chữ nơi đặt, màu `lopKq` —
 * vượt ✓ xanh lá · bằng ✓ xanh dương · dưới ✗ đỏ. Không icon SVG (nổi cao, mảnh, lệch màu số). "Chưa đủ điểm" chỉ ghi chữ — chỗ gọi tự xử lý `null`.
 */
export function DauKetQua({ kq }: { kq: 'vuot' | 'bang' | 'duoi' }) {
  const ten = kq === 'duoi' ? t('Dưới kỳ vọng') : kq === 'bang' ? t('Bằng kỳ vọng') : t('Vượt kỳ vọng');
  return <span className={`font-bold ${lopKq(kq)}`} title={ten}><span aria-hidden>{kq === 'duoi' ? '✗' : '✓'}</span><span className="sr-only">{ten}</span></span>;
}

/** ▲ trên / ▼ dưới kỳ vọng cạnh band — chỉ ở chỗ KHÔNG có cột kỳ vọng (hộp nhập điểm lẻ); bằng kỳ vọng: không mũi tên. */
export function MuiTenKyVong({ kq }: { kq: 'vuot' | 'bang' | 'duoi' | null }) {
  if (kq !== 'vuot' && kq !== 'duoi') return null;
  const ten = kq === 'duoi' ? t('Dưới kỳ vọng') : t('Vượt kỳ vọng');
  return (
    <span className={`inline-flex ${lopKq(kq)}`} title={ten}>
      <svg {...khung({ size: 10 })}><path d={kq === 'duoi' ? 'M6 10 1.2 2.4h9.6z' : 'M6 2 10.8 9.6H1.2z'} fill="currentColor" /></svg>
      <span className="sr-only">{ten}</span>
    </span>
  );
}

/** Khung thoại: dòng này có lời nhận xét. */
export function IconLoi(p: P) {
  return <svg {...khung(p)}><path d="M10.5 6a4 4 0 0 1-5.9 3.5L2 10l.55-2.3A4 4 0 1 1 10.5 6z" fill="none" stroke="currentColor" strokeWidth=".9" strokeLinejoin="round" /></svg>;
}
