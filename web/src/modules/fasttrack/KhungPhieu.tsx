import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { KhungPanel, boChuRoi } from '../../ui/KhungPanel.tsx';
import { t } from '@shared/i18n/index.ts';

/** Phiếu mở tại chỗ: chuyển HV theo danh sách nơi bấm, đóng, báo trang nền. */
export type PanelPhieu = { viTri: number; tong: number; truoc: (() => void) | null; sau: (() => void) | null; onDong: () => void;
  /** Mở từ trong một panel: "‹ {tên panel}" (đóng phiếu là về đó). */ quayLai?: { nhan: string; onClick: () => void };
  /** Thao tác ngoài ô điểm (lịch, Case, khôi phục) xong. */ onDoi: () => void };

/** Khung phiếu của MỌI loại Test (N603, khung v75 màn 8): tên HV · tên bài, dòng phụ, "‹ n/N ›". `con` = hộp con đang thay ruột phiếu. */
export function KhungPhieu({ panel, con = false, hv, bai, dong2 = [], children }: { panel: PanelPhieu; con?: boolean; hv?: { id: number; ten: string }; bai?: string; dong2?: ReactNode[]; children: ReactNode }) {
  return (
    <KhungPanel longTrong an={con} tieuDe={hv ? `${hv.ten} · ${bai}` : t('Phiếu Test')} onDong={panel.onDong} chan={{}} quayLai={panel.quayLai}
      dau={{ ...(hv ? { tieu: <span><Link to={`/hoc-vien/${hv.id}`} className="di-trang ten-hv text-inherit no-underline" title={t('Hồ sơ học viên')}>{hv.ten}</Link> · {bai}</span> } : {}),
        dong2,
        ghim: panel.tong > 1 && (
          <span role="group" aria-label={t('Chuyển trong danh sách {ds}', { ds: t('Học viên') })} className="mr-1 flex items-center gap-1 text-[13px] font-semibold text-dim">
            <button type="button" className="nut-mui" disabled={!panel.truoc} onClick={() => boChuRoi(panel.truoc!)} aria-label={t('Trước')}>‹</button>
            <span className="px-1 tabular-nums">{panel.viTri}/{panel.tong}</span>
            <button type="button" className="nut-mui" disabled={!panel.sau} onClick={() => boChuRoi(panel.sau!)} aria-label={t('Sau')}>›</button>
          </span>
        ) }}>{children}</KhungPanel>
  );
}
