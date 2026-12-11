import { useState, type ReactNode } from 'react';
import { lazyHop } from '../../ui/lazyHop.tsx';
import { DaThucHienPanel } from './DaThucHienPanel.tsx';
import { xoaViPham } from './DeleteViolationConfirm.tsx';
import { useToast } from '../../ui/Toast.tsx';
import type { ViolationDetail } from './ChiTietViPham.tsx';
const XemXuLyPanel = lazyHop(() => import('./XemXuLyPanel.tsx').then((x) => x.XemXuLyPanel), (p) => p.measureId == null);
const KhaiBacPanel = lazyHop(() => import('./KhaiBacPanel.tsx').then((x) => x.KhaiBacPanel));
/* TD-NGUOI-2: hộp mở bằng thao tác — mảnh riêng, tải khi mở (`ui/lazyHop.tsx`). */
const XacNhanXuLyPanel = lazyHop(() => import('./XacNhanXuLyPanel.tsx').then((x) => x.XacNhanXuLyPanel));
const RecordViolationPanel = lazyHop(() => import('./RecordViolationPanel.tsx').then((x) => x.RecordViolationPanel));

export type ViolationChoSua = Pick<ViolationDetail, 'id' | 'studentId' | 'category' | 'skill' | 'categories' | 'skills' | 'occurredOn' | 'ten' | 'moTa' | 'chiNhac' | 'createdAt' | 'updatedAt'>;

/** Một state duy nhất cho MỌI panel Ý thức — mở mới thay cũ, không bao giờ chồng hai panel cùng lúc (G-8, YT-13). */
export type PanelYThuc =
  | { loai: 'ghi'; studentId: number; studentName?: string }
  | { loai: 'sua'; v: ViolationChoSua; studentName?: string }
  /** `tick`: vi phạm chọn thêm (mở từ dòng Đã xem — rà 11/11 G3-6). */
  | { loai: 'xu-ly'; studentId: number; cheDo?: 'xu-ly' | 'de-xuat'; tick?: number[] }
  | { loai: 'khai'; studentId: number; sua?: boolean }
  | { loai: 'da-thuc-hien'; id: number }
  | { loai: 'xem'; id: number }
  | null;

/**
 * MỘT PANEL MỘT LÚC (PR-YT4) — `RecordViolationPanel` (+ Vi phạm / Nhắc nhở / Sửa) · `XacNhanXuLyPanel` (Xác nhận xử lý + Đề xuất QL duyệt) ·
 * `KhaiBacPanel` · `DaThucHienPanel` · `XemXuLyPanel` (chỉ đọc). Xoá vi phạm: xoá thẳng + Hoàn tác (`xoaViPham`, B1-10).
 */
export function usePanelYThuc({ onDone, roster, maLop, classId }: {
  onDone: (x?: { ids: number[]; chiNhac: boolean }) => void;
  /** S5: lớp đang mở — Ghi / Sửa vi phạm, Xác nhận xử lý chỉ làm mới phần Ý thức của lớp này. */
  classId?: number | null;
  /** Mã lớp hiện ở đầu các ngăn (`Ghi vi phạm · Tên HV · MB FOU 12`). */
  maLop?: string | null;
  /** Mở `+ Vi phạm / Nhắc nhở` từ trang lớp: cho chọn học viên ngay trong form (không chọn sẵn). */
  roster?: { id: number; name: string; code?: string | null }[];
}): { mo: (p: PanelYThuc) => void; panel: PanelYThuc; panels: ReactNode } {
  const [panel, setPanel] = useState<PanelYThuc>(null);
  const toast = useToast();
  const mo = (p: PanelYThuc) => setPanel(p);
  const dong = () => setPanel(null);
  const xong = (x?: { ids: number[]; chiNhac: boolean }) => { dong(); onDone(x); };

  const panels = (
    <>
      <RecordViolationPanel
        open={panel?.loai === 'ghi'} onClose={dong}
        studentId={panel?.loai === 'ghi' ? panel.studentId : 0}
        studentName={panel?.loai === 'ghi' ? panel.studentName : undefined}
        lop={maLop} classId={classId}
        students={panel?.loai === 'ghi' ? roster : undefined}
        onDone={xong}
      />
      <RecordViolationPanel
        open={panel?.loai === 'sua'} onClose={dong}
        studentId={panel?.loai === 'sua' ? panel.v.studentId : 0}
        violation={panel?.loai === 'sua' ? panel.v : null} lop={maLop} classId={classId}
        /* OV-11d (HV-22): tiêu đề "Sửa vi phạm · {tên em}" — tên từ nơi mở, không thì từ danh sách lớp. */
        studentName={panel?.loai === 'sua' ? panel.studentName ?? roster?.find((r) => r.id === panel.v.studentId)?.name : undefined}
        onDone={onDone}
        onDelete={(id) => { dong(); xoaViPham(toast, id).then(() => onDone(), (e: any) => toast.push('error', e.message)); }}
      />
      {panel?.loai === 'xu-ly' && (
        <XacNhanXuLyPanel key={panel.tick?.join(',')} studentId={panel.studentId} cheDo={panel.cheDo} tickThem={panel.tick} lop={maLop} classId={classId} onClose={dong} onDone={onDone}
          onKhai={(sid) => mo({ loai: 'khai', studentId: sid })} />
      )}
      {panel?.loai === 'khai' && <KhaiBacPanel studentId={panel.studentId} sua={panel.sua} onClose={dong} onDone={onDone} />}
      {panel?.loai === 'da-thuc-hien' && <DaThucHienPanel measureId={panel.id} onClose={dong} onDone={onDone} />}
      <XemXuLyPanel measureId={panel?.loai === 'xem' ? panel.id : null} onClose={dong} onDone={onDone} onDaThucHien={(id) => mo({ loai: 'da-thuc-hien', id })} />
    </>
  );

  return { mo, panel, panels };
}
