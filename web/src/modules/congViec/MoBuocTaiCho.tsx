import { useState, type ReactNode } from 'react';
import { QuayLaiPanel, boChuRoi } from '../../ui/KhungPanel.tsx';
import { useToast } from '../../ui/Toast.tsx';
import type { WorkItem } from '../worklist/WorkList.tsx';
import { moBuocChung, type EmTuyen } from '../yThuc/moBuocChung.ts';
import { MoViecBuoc } from '../yThuc/moViecBuoc.ts';
import { PanelViec } from './PanelViecLuoi.tsx';

/**
 * Khung một việc ở nơi không tự lo việc mở bước (Nhắc việc, lớp, hồ sơ, Tổng quan, Đang theo dõi): bấm bước, việc chính, "Bạn cần làm" = mở việc đó TẠI CHỖ (`moBuocChung`,
 * 0 request khi vẽ), "‹ {việc}" về lại. Nơi có danh sách riêng (Công việc, hồ sơ HV, `KhungVuaSinh`) tự cấp `MoViecBuoc`; panel có bộ mở riêng ghi đè bên trong.
 */
export function MoBuocTaiCho({ nhan, khoa, onDong, children }: { nhan: string; /** Khoá dòng của việc đang mở. */ khoa?: string; onDong: () => void; children: ReactNode }) {
  const [w, setW] = useState<WorkItem | null>(null);
  const toast = useToast();
  const mo = (v: Parameters<typeof moBuocChung>[0], e?: EmTuyen | null) => moBuocChung(v, e ?? null, (x) => boChuRoi(() => setW(x.key === khoa ? null : x)), (chu) => toast.push('error', chu));
  return <MoViecBuoc.Provider value={mo}>{!w ? children : <QuayLaiPanel.Provider value={{ nhan, khoa, onClick: () => setW(null) }}>
    <PanelViec key={w.key} it={w} onDong={onDong} onDaLam={() => {}} onTiep={null} /></QuayLaiPanel.Provider>}</MoViecBuoc.Provider>;
}
