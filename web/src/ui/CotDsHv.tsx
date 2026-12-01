import { useState, type CSSProperties, type ReactNode } from 'react';
import { t } from '@shared/i18n/index.ts';

const KHOA = 'pisa:thu-ds-hv';
const docThu = () => { try { return localStorage.getItem(KHOA) === '1'; } catch { return false; } };

/**
 * N126 ㉒ (chủ SP 02/12): panel lô có danh sách HV bên trái (Bàn giao, Bổ sung hồ sơ, Mô tả Case n HV…) — danh sách THU GỌN được sang trái để phần việc rộng ra.
 * Nút "‹" góc trên cột (thu) / "›" (mở); nhớ theo người xem trên máy này (localStorage — tiện ích cá nhân, không phải dữ liệu). Chỉ ≥ md: màn hẹp danh sách
 * xếp trên phần việc như cũ. Lưới cha dùng `md:grid-cols-[auto_minmax(0,1fr)]` — cột này tự đặt bề rộng (`rong` khi mở, 36 px khi thu).
 */
export function CotDsHv({ children, rong = 236 }: { children: ReactNode; rong?: number }) {
  const [thu, setThu] = useState(docThu);
  const doi = () => setThu((x) => { const y = !x; try { localStorage.setItem(KHOA, y ? '1' : '0'); } catch { /* chế độ riêng tư: chỉ nhớ trong phiên */ } return y; });
  return (
    <div className={`cot-ds-hv ${thu ? 'thu' : ''}`} style={{ '--rong': `${rong}px` } as CSSProperties}>
      <button type="button" className="nut-thu-ds" aria-expanded={!thu} onClick={doi}
        aria-label={thu ? t('Mở danh sách học viên') : t('Thu gọn danh sách học viên')} title={thu ? t('Mở danh sách học viên') : t('Thu gọn danh sách học viên')}>
        <span aria-hidden>{thu ? '›' : '‹'}</span>
      </button>
      <div className="cot-ds-than">{children}</div>
    </div>
  );
}
