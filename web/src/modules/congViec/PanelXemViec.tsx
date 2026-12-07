import { useApi } from '../../lib/useApi.ts';
import { ErrorState, Skeleton } from '../../ui/ui.tsx';
import { KhungPanel } from '../../ui/KhungPanel.tsx';
import { DsLichSu, LichSuGap } from '../../ui/LichSuThayDoi.tsx';
import { dich, t } from '@shared/i18n/index.ts';
import type { WorkItem } from '../worklist/WorkList.tsx';
import { MoViecBuoc } from '../yThuc/KhoiTuyen.tsx';
import { KhoiGiaoViec, dongLichSuGiao, useHn, type KhoiGv } from './KhoiGiaoViec.tsx';
import { MucViecCon } from './MucViecCon.tsx';
import { dauTuViec } from './dauPanelViec.tsx';
import { lucVn } from './gioVn.ts';

/** N152: khoá dòng `xem_viec:{tuyến loai:khoa}|{việc loai:id}` (`moBuocChung`) → đường đọc chỉ xem qua tuyến. */
export const duongXemViec = (key: string): string => {
  const [tuyen, viec] = key.slice('xem_viec:'.length).split('|');
  return `/tuyen/${tuyen.replace(':', '/')}/viec/${viec.replace(':', '/')}`;
};

/**
 * N152 (chủ SP 07/12): bước của người khác trong tuyến — người xem được tuyến xem việc đó CHỈ ĐỌC: khối Phụ trách · Theo dõi · Hạn · Mô tả / Kết quả (theo quyền
 * nội dung của bước) · việc con · Nhật ký — cùng khối của khung việc chung (`KhungViecChung`), máy chủ tắt mọi cờ làm / sửa. Một GET khi mở.
 */
export function PanelXemViec({ it, onDong }: { it: WorkItem; onDong: () => void }) {
  const { data: g, error, reload } = useApi<KhoiGv>(duongXemViec(it.key), [it.key]);
  const hn = useHn();
  const lichSu = dongLichSuGiao(g, hn).sort((a, b) => b.luc.localeCompare(a.luc));
  const ai = g?.phuTrach.map((x) => x.ten).filter(Boolean).join(', ') || t('Head chi nhánh');
  return (
    <KhungPanel tieuDe={dich(it.tieuDe || g?.tieuDe || '')} dau={{ ...dauTuViec(it), han: null }} onDong={onDong}
      chan={{ huy: { nhan: t('Đóng'), onClick: onDong }, trai: g ? <span className="text-[13px] text-faint">{t('Chỉ xem · {ai} làm', { ai })}</span> : undefined }}>
      <div className="flex flex-col gap-4 pt-4">
        {error ? <ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} /> : !g ? <Skeleton rows={4} /> : <>
          <KhoiGiaoViec g={g} dat={() => {}} reload={reload} />
          {/* Việc con: chữ thường (không mở panel việc con — người xem không giữ việc này). */}
          <MoViecBuoc.Provider value={null}><MucViecCon g={g} onDoi={reload} /></MoViecBuoc.Provider>
          {lichSu.length > 0 && <LichSuGap so={lichSu.length} tieuDe={t('Nhật ký')} phu={t('Người giao · Theo dõi · Lịch sử')}>
            <DsLichSu dong={lichSu.map((l, i) => ({ key: i, gio: lucVn(l.luc), ai: l.nguoi, viec: l.tieu, phu: l.phu }))} />
          </LichSuGap>}
        </>}
      </div>
    </KhungPanel>
  );
}
