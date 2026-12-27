import type { ReactNode } from 'react';
import { t } from '@shared/i18n/index.ts';

/**
 * N292 ③ (chủ SP 20/12, mockup `docs/anh/unslop-20-12` khung 5): MỘT cặp nhãn trạng thái cho mọi panel việc —
 * xong = ✓ trong vòng xanh đặc + "Hoàn thành"; chưa = vòng rỗng + "Chưa hoàn thành", chữ và viền trung tính.
 * Có `onClick` là nút bật / tắt (`aria-pressed`, tên đọc màn cố định "Hoàn thành"); không có là nhãn tĩnh.
 */
export function TrangThaiViec({ xong, onClick, dang, title, chu, moLai }: {
  xong: boolean; onClick?: () => void; /** đang lưu */ dang?: boolean; title?: string;
  /** Đợt 42a: tuyến SOS chỉ còn Case — vòng rỗng + `chu`, bấm = Mở lại (không phải Hoàn thành). */ moLai?: boolean;
  /** Chữ thay cho "Chưa hoàn thành" khi cần thêm số ("Chưa hoàn thành · 2 nội dung"). */ chu?: ReactNode;
}) {
  const dau = xong ? <svg aria-hidden viewBox="0 0 16 16" className="vong vong-xong"><path d="M3.5 8.5 6.5 11.5 12.5 4.5" /></svg> : <i aria-hidden className="vong" />;
  const nhan = xong ? t('Hoàn thành') : chu ?? t('Chưa hoàn thành');
  if (!onClick) return <span className="nut-ht tinh">{dau}{nhan}</span>;
  return (
    <button type="button" className="nut-ht" aria-pressed={moLai ? undefined : xong} aria-label={moLai ? `${nhan} · ${t('Mở lại')}` : t('Hoàn thành')} aria-disabled={dang || undefined} onClick={onClick}
      title={title ?? (xong || moLai ? t('Bấm để mở lại') : t('Bấm khi xong việc'))}>{dau}{nhan}</button>
  );
}
