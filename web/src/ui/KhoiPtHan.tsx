import { createContext, type ReactNode } from 'react';
import { ChipHan } from './Nhan.tsx';
import { NutKhanDong } from './NutKhanDong.tsx';
import { NguoiAnh } from './AnhNguoi.tsx';
import { O_TRONG, type DeadlineKind } from '@shared/domain/index.ts';
import { t } from '@shared/i18n/index.ts';

/**
 * PR Theo dõi việc (PTA 02/12): ô Theo dõi + thanh Nhật ký của việc đang mở (Công việc) cho panel TỰ VẼ khối đầu (Case — `CasePanel` khối `.kgv`) —
 * nơi mở việc cấp, panel đặt vào khối của mình (không khối thứ hai).
 */
export const TheoDoiDauViec = createContext<{ theoDoi: ReactNode; nhatKy: ReactNode } | null>(null);

/**
 * CV-4 / CV-6 (mockup v30 d1 · d14, N113): khối đầu panel của việc CÓ LUỒNG RIÊNG mà chưa có bản ghi giao việc (chấm điểm, Báo cáo PH) — cùng khung `.kgv`
 * của `KhoiGiaoViec` (CV-2): Phụ trách · Hạn (hàng 2). Không nút trạng thái (N105), Theo dõi khi nơi gọi truyền `theoDoi` (PR Theo dõi việc).
 */
export function KhoiPtHan({ pt, ptId, han, gio, loaiHan, theoDoi, oHan }: { /** N225: chữ, hoặc ô bấm (đổi người chấm — `ODoiCham`). */ pt: ReactNode;
  /** N369: tài khoản của `pt` khi `pt` là chữ — vẽ ảnh; bỏ trống = chỉ chữ. */ ptId?: number | null; han: string | null; /** N326: giờ của hạn. */ gio?: string | null; loaiHan: DeadlineKind;
  /** PR Theo dõi việc: ô Theo dõi (`useTheoDoiViec().o`) — hàng 1 bên phải Phụ trách như `KhoiGiaoViec`. */ theoDoi?: ReactNode;
  /** PR-89: ô Hạn panel tự vẽ (sửa được) thay chip. */ oHan?: ReactNode }) {
  return (
    <div role="group" aria-label={t('Phụ trách, hạn')} className="kgv">
      <span className="kgv-o kgv-pt"><span className="kgv-nhan">{t('Phụ trách')}</span><span className="kgv-gt">{typeof pt === 'string' || !pt ? <NguoiAnh id={pt ? ptId : null} ten={(pt as string) || O_TRONG} /> : pt}</span></span>
      {theoDoi && <span className="kgv-o kgv-theo">{theoDoi}</span>}
      <span className="kgv-o kgv-han"><span className="kgv-nhan">{t('Hạn')}</span>
        <span className="kgv-gt">{oHan || (han ? <ChipHan loai={loaiHan} han={han} gio={gio} /> : <span className="text-faint">{t('Chưa có hạn')}</span>)}<NutKhanDong /></span></span>
    </div>
  );
}
