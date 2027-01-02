import { useApi } from '../../lib/useApi.ts';
import { ErrorState, Skeleton } from '../../ui/ui.tsx';
import { KhungPanel } from '../../ui/KhungPanel.tsx';
import { dich, t } from '@shared/i18n/index.ts';
import type { WorkItem } from '../worklist/WorkList.tsx';
import type { KhoiGv } from './KhoiGiaoViec.tsx';
import { ThanViec, chanViec } from './KhungViecChung.tsx';
import { chipNguon, dauTuViec } from './dauPanelViec.tsx';
/** N152: khoá dòng `xem_viec:{tuyến loai:khoa}|{việc loai:id}` (`moBuocChung`) → đường đọc chỉ xem qua tuyến. */
export const duongXemViec = (key: string): string => {
  const [tuyen, viec] = key.slice('xem_viec:'.length).split('|');
  return `/tuyen/${tuyen.replace(':', '/')}/viec/${viec.replace(':', '/')}`;
};

/**
 * N152 (chủ SP 07/12): bước của người khác trong tuyến — người xem được tuyến xem việc đó CHỈ ĐỌC: khối Phụ trách · Theo dõi · Hạn · Mô tả / Kết quả (theo quyền
 * nội dung của bước) · việc con · Nhật ký — cùng khối của khung việc chung (`KhungViecChung`), máy chủ tắt mọi cờ làm / sửa. Một GET khi mở.
 */
export function PanelXemViec({ it, onDong, onTiep }: { it: WorkItem; onDong: () => void; onTiep?: (() => void) | null }) {
  const { data: g, error, reload } = useApi<KhoiGv>(duongXemViec(it.key), [it.key]);
  const ai = g?.phuTrach.map((x) => x.ten).filter(Boolean).join(', ') || t('Head chi nhánh');
  return (
    <KhungPanel tieuDe={dich(it.tieuDe || g?.tieuDe || '')} dau={{ ...dauTuViec(it, chipNguon(g)), han: null }} onDong={onDong}
      chan={chanViec({ onDong, onTiep, xem: g ? t('Chỉ xem · {ai} làm', { ai }) : null })}>
      <div className="pt-4">
        {error ? <ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} /> : !g ? <Skeleton rows={4} />
          : <ThanViec gv={{ g: { ...g, xemQua: /^xem_viec:([^|]+)\|/.exec(it.key)?.[1] }, reload, dat: () => {} }} tuyen={g.tuyen} tenHv={it.studentName || undefined} />}
      </div>
    </KhungPanel>
  );
}
