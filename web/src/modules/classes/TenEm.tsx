import type { MouseEvent } from 'react';
import { Link } from 'react-router-dom';
import { duongHoSoHocVien, ngay, type NguCanhDs } from '@shared/domain/index.ts';
import { t } from '@shared/i18n/index.ts';

/* PR-30: tách khỏi `BangHoSoLop.tsx` (vẫn re-export) — Đang SOS dùng tên + bấm hàng mà không kéo cả bảng hồ sơ lớp vào mảnh trang Học viên & Lớp. */

/**
 * TEN-HV-LINK (chủ SP 07/11): tên em = link mở hồ sơ HV (mang `state.ds` — Trước / Sau, Quay lại về lớp); nút ▾ cạnh tên (Tab + Enter) hoặc
 * bấm phần còn lại của hàng / thẻ (`bamHang`) = mở / đóng vùng mở rộng ngay dưới hàng.
 */
export function TenEm({ s, mo, onMo, ds, trung }: { s: { id: number; fullName: string; xemHoSo?: boolean }; mo: boolean; onMo: () => void; ds: NguCanhDs; /** K4-18: em trùng tên trong lớp — ngày sinh dưới tên (`ChuTrungTen`). */ trung?: { dob?: string | null } | null }) {
  const hang = (
    <span className="inline-flex min-w-0 max-w-full items-center gap-0.5">
      {/* GV-CU-BO-TRO [XM-2]: người dạy bổ trợ chỉ xem lớp mới — em khác chữ thường, không link (máy chủ `xemHoSo: false`). */}
      {s.xemHoSo === false
        ? <span className="ten-hv min-w-0 font-semibold" style={{ color: 'var(--text)' }}>{s.fullName}</span>
        : <Link className="ten-hv ten-ho-so min-w-0"   /* N55 (thay AU-GON A1-12): 1440 lẫn 375 tên em xuống dòng, không "…" */ to={duongHoSoHocVien(s.id)} state={{ ds }}>{s.fullName}</Link>}
      <button type="button" className="lt-mo-ct ten-mo" aria-expanded={mo} aria-controls={`mo-${s.id}`} aria-label={t('Chi tiết {ten}', { ten: s.fullName })} onClick={onMo}>
        <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 8l5 5 5-5" /></svg>
      </button>
    </span>
  );
  return trung ? <span className="inline-flex min-w-0 max-w-full flex-col items-start">{hang}<ChuTrungTen dob={trung.dob} /></span> : hang;
}

/** K4-18: hai em cùng họ tên trong lớp — chữ phụ ngày sinh (không in mã HV: luật OV-13f / C24); thiếu ngày sinh thì nói rõ để bổ sung. */
export function ChuTrungTen({ dob }: { dob?: string | null }) {
  return <span className="whitespace-nowrap text-xs tabular-nums text-faint">{dob ? t('Sinh {ngay}', { ngay: ngay(dob) }) : t('Chưa có ngày sinh')}</span>;
}

const VUNG_BAM = 'a,button,input,select,textarea,label,summary,[role="button"],[role="menuitem"],[role="checkbox"],[tabindex]';
/** Bấm vào hàng / thẻ mà không trúng link, nút, ô nhập (và không trong popover cổng, không đang bôi chữ) = `onMo`. */
export const bamHang = (onMo: () => void) => (e: MouseEvent<HTMLElement>) => {
  const el = e.target as Element;
  const vung = el.closest(VUNG_BAM);
  if (!e.currentTarget.contains(el) || (vung && e.currentTarget.contains(vung)) || window.getSelection()?.toString()) return;
  onMo();
};
