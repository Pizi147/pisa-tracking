import { useState, type ContextType } from 'react';
import { t } from '@shared/i18n/index.ts';
import { DauViecCongViec, QuayLaiPanel, boChuRoi } from '../../ui/KhungPanel.tsx';
import { useToast } from '../../ui/Toast.tsx';
import type { WorkItem } from '../worklist/WorkList.tsx';
import { MoViecBuoc } from '../yThuc/moViecBuoc.ts';
import { moBuocChung } from '../yThuc/moBuocChung.ts';
import { tenBoEm } from './DanhSachViec.tsx';
import { cuaMuc } from './HangVuaSinh.tsx';
import { PanelViec } from './PanelViec.tsx';
import { datVuaSinh, mucVuaSinh, useMucVuaSinh } from './khoVuaSinh.ts';

/**
 * Chỗ mở chung (App): khung của việc vừa sinh ngay trên màn đang đứng. Bấm ô khác = đổi việc trong cùng khung; bấm bước Tuyến = mở tại chỗ, có "‹" về việc trước. Đóng khung thì mục hết.
 */
export default function KhungVuaSinh() {
  const m = useMucVuaSinh(), toast = useToast();
  const [truoc, setTruoc] = useState<WorkItem | null>(null);
  const w = m?.w;
  if (!m || !w) return null;
  const dong = () => { setTruoc(null); datVuaSinh(null); };
  const ve = () => { setTruoc(null); datVuaSinh({ ...m, w: truoc }); };
  const mo: ContextType<typeof MoViecBuoc> = (v, e) => moBuocChung(v, e ?? null, (x) => boChuRoi(() => {
    const k = mucVuaSinh();
    if (!k?.w || x.key === k.w.key) return;   // khung vừa đóng trong lúc chờ tải
    if (!cuaMuc(k, x.key) || !cuaMuc(k, k.w.key)) setTruoc(k.w);
    datVuaSinh({ ...k, w: x });
  }), (chu) => toast.push('error', chu));
  return (
    <DauViecCongViec.Provider value={{ loai: t('Việc') }}><MoViecBuoc.Provider value={mo}>
      <QuayLaiPanel.Provider value={truoc ? { nhan: tenBoEm(truoc), khoa: truoc.key, onClick: ve } : null}>
        <PanelViec key={w.key} it={w} onDong={dong} onDaLam={() => {}} onTiep={null} />
      </QuayLaiPanel.Provider>
    </MoViecBuoc.Provider></DauViecCongViec.Provider>
  );
}
