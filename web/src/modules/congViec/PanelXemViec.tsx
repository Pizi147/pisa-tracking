import { useApi } from '../../lib/useApi.ts';
import { ErrorState, Skeleton } from '../../ui/ui.tsx';
import { KhungPanel } from '../../ui/KhungPanel.tsx';
import { dich, t } from '@shared/i18n/index.ts';
import type { WorkItem } from '../worklist/WorkList.tsx';
import { KhoiGiaoViec, type KhoiGv } from './KhoiGiaoViec.tsx';
import { BlNhatKy } from './KhungViecChung.tsx';
import { MucViecCon, TuyenViec, laBuocCua } from './MucViecCon.tsx';
import { dauTuViec } from './dauPanelViec.tsx';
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
  const ai = g?.phuTrach.map((x) => x.ten).filter(Boolean).join(', ') || t('Head chi nhánh');
  return (
    <KhungPanel tieuDe={dich(it.tieuDe || g?.tieuDe || '')} dau={{ ...dauTuViec(it), han: null }} onDong={onDong}
      chan={{ huy: { nhan: t('Đóng'), onClick: onDong }, trai: g ? <span className="text-[13px] text-faint">{t('Chỉ xem · {ai} làm', { ai })}</span> : undefined }}>
      <div className="flex flex-col gap-4 pt-4">
        {error ? <ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} /> : !g ? <Skeleton rows={4} /> : <>
          {/* PTA soi #2719: CÙNG nội dung panel thường (như `PanelPhoiHop` việc con SOS: Mô tả việc chính gập · Mô tả việc con điền sẵn tên phần việc · Tuyến của
              việc, máy chủ gửi kèm) — chỉ khác: máy chủ tắt mọi cờ làm / sửa. */}
          <KhoiGiaoViec g={g} dat={() => {}} reload={reload} tenHv={it.studentName || undefined} moTaMacDinh={g.loai === 'phoi_hop' ? `${g.tieuDe}.` : undefined} />
          {g.tuyen && <TuyenViec g={g} tuyen={g.tuyen} anCha dang={laBuocCua(g)} />}
          {/* N289 (c): người giữ VIỆC CHÍNH thêm việc con ngay ở bước của người khác (`quanViecCon` máy chủ). */}
          <MucViecCon g={g} onDoi={reload} coTuyen={!!g.tuyen} />
          {/* PR-68 (N251): cùng tầng cuối khung chung — Bình luận + Nhật ký (`BlNhatKy`), không bản chép riêng. */}
          <BlNhatKy g={g} />
        </>}
      </div>
    </KhungPanel>
  );
}
