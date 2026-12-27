import { MuiTenMo } from '../../ui/HangNhom.tsx';
import type { MouseEvent, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { duongHoSoHocVien, ngay, type NguCanhDs } from '@shared/domain/index.ts';
import { t } from '@shared/i18n/index.ts';

/* PR-30: tách khỏi `BangHoSoLop.tsx` (vẫn re-export) — Đang SOS dùng tên + bấm hàng mà không kéo cả bảng hồ sơ lớp vào mảnh trang Học viên & Lớp. */

/**
 * TEN-HV-LINK (chủ SP 07/11): tên em = link mở hồ sơ HV (mang `state.ds` — Trước / Sau, Quay lại về lớp); nút mũi ĐẦU dòng (khung v75) hoặc
 * bấm phần còn lại của hàng / thẻ (`bamHang`) = mở / đóng vùng mở rộng ngay dưới hàng. Không có gì để mở (`onMo` trống) thì ô mũi để trống, mọi tên vẫn thẳng một mép.
 * `duoi` = dòng nhỏ dưới tên, thẳng mép tên.
 */
export function TenEm({ s, mo, onMo, ds, duoi }: { s: { id: number; fullName: string; xemHoSo?: boolean }; mo: boolean; onMo?: () => void; ds: NguCanhDs; duoi?: ReactNode }) {
  return (
    <span className="ten-em">
      {onMo ? <MuiTenMo mo={mo} onMo={onMo} nhan={s.fullName} doc={t('Chi tiết {ten}', { ten: s.fullName })} aria-controls={`mo-${s.id}`} /> : <span />}
      {/* GV-CU-BO-TRO [XM-2]: người dạy bổ trợ chỉ xem lớp mới — em khác chữ thường, không link (máy chủ `xemHoSo: false`). */}
      {s.xemHoSo === false
        ? <span className="ten-hv min-w-0 font-semibold" style={{ color: 'var(--text)' }}>{s.fullName}</span>
        : <Link className="ten-hv ten-ho-so min-w-0"   /* N55 (thay AU-GON A1-12): 1440 lẫn 375 tên em xuống dòng, không "…" */ to={duongHoSoHocVien(s.id)} state={{ ds }}>{s.fullName}</Link>}
      {duoi && <span className="col-start-2 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">{duoi}</span>}
    </span>
  );
}

/** N460: ngày sinh mờ dưới tên HV ở chỗ phải nhận đúng HV để viết / nhập / chọn (thay chữ "Sinh …" chỉ khi trùng tên, K4-18); chưa có thì không có dòng. */
export function NgaySinh({ dob }: { dob?: string | null }) {
  return dob ? <span className="block whitespace-nowrap text-xs font-normal leading-4 tabular-nums text-faint" title={t('Ngày sinh')}>{ngay(dob)}</span> : null;
}

/** N460: dòng phụ của ô chọn HV — "{lớp / tình trạng} · {ngày sinh}". */
export const phuHv = (chu: string | null | undefined, dob?: string | null) => [chu, dob && ngay(dob)].filter(Boolean).join(' · ') || undefined;

const VUNG_BAM = 'a,button,input,select,textarea,label,summary,[role="button"],[role="menuitem"],[role="checkbox"],[tabindex]';
/** Bấm vào hàng / thẻ mà không trúng link, nút, ô nhập (và không trong popover cổng, không đang bôi chữ) = `onMo`. */
export const bamHang = (onMo: () => void) => (e: MouseEvent<HTMLElement>) => {
  const el = e.target as Element;
  const vung = el.closest(VUNG_BAM);
  if (!e.currentTarget.contains(el) || (vung && e.currentTarget.contains(vung)) || window.getSelection()?.toString()) return;
  onMo();
};
