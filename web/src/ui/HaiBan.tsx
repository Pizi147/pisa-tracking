import type { ReactNode } from 'react';
import { t } from '@shared/i18n/index.ts';

/**
 * HAI NGƯỜI CÙNG SỬA MỘT Ô (N265): bản người kia vừa lưu và hai nút chọn. Chỉ vẽ: nơi gọi giữ chữ đang gõ trong ô, lo gửi lại và nhận bản mới.
 * `bao` = ai, lúc nào ("Hà vừa sửa lúc 10:05"); `kia` = bản của họ, trống khi họ vừa xoá; chữ dài nhiều đoạn giữ nguyên chỗ xuống dòng. Bấm nút không làm ô đang gõ mất con trỏ.
 */
export function HaiBan({ bao, kia, onGiu, onDung }: { bao: string; kia: ReactNode; onGiu: () => void; onDung: () => void }) {
  const nut = (nhan: string, lam: () => void) => <button type="button" className="link-nho" onMouseDown={(e) => e.preventDefault()} onClick={lam}>{nhan}</button>;
  return <div className="btd-can" role="alert"><span className="whitespace-pre-line break-words">{bao}: {kia || t('để trống')}</span>{nut(t('Giữ của tôi'), onGiu)}{nut(kia ? t('Dùng bản mới') : t('Để trống'), onDung)}</div>;
}
