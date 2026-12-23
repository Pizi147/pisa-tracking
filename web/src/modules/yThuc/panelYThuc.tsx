import { useState, type ReactNode } from 'react';
import { lazyHop } from '../../ui/lazyHop.tsx';
import { xoaViPham } from './DeleteViolationConfirm.tsx';
import { useToast } from '../../ui/Toast.tsx';
import type { ViolationDetail } from './ChiTietViPham.tsx';
import type { VaoLan } from './kieu.ts';
const XuLyDaXong = lazyHop(() => import('./XuLyDaXong.tsx').then((x) => x.XuLyDaXong));
const KhaiBacPanel = lazyHop(() => import('./KhaiBacPanel.tsx').then((x) => x.KhaiBacPanel));
/* TD-NGUOI-2: hộp mở bằng thao tác — mảnh riêng, tải khi mở (`ui/lazyHop.tsx`). */
const XacNhanXuLyPanel = lazyHop(() => import('./XacNhanXuLyPanel.tsx').then((x) => x.XacNhanXuLyPanel));
const RecordViolationPanel = lazyHop(() => import('./RecordViolationPanel.tsx').then((x) => x.RecordViolationPanel));

export type ViolationChoSua = Pick<ViolationDetail, 'id' | 'studentId' | 'category' | 'skill' | 'categories' | 'skills' | 'occurredOn' | 'ten' | 'moTa' | 'chiNhac' | 'createdAt' | 'updatedAt'>;

/** Một state duy nhất cho MỌI panel Ý thức — mở mới thay cũ, không bao giờ chồng hai panel cùng lúc (G-8, YT-13). */
export type PanelYThuc =
  | { loai: 'ghi'; studentId: number; studentName?: string; /** N363: ghi vào lộ trình cũ. */ cycleId?: number | null }
  | { loai: 'sua'; v: ViolationChoSua; studentName?: string }
  /** `tick`: vi phạm chọn thêm (mở từ dòng Đã xem — rà 11/11 G3-6). */
  | { loai: 'xu-ly'; studentId: number; cheDo?: 'xu-ly' | 'de-xuat'; tick?: number[]; /** PR-F: `tick` vừa lưu bằng "Lưu và xử lý". */ vuaGhi?: boolean; /** N384: `tick` đã tự vào lần này. */ vaoLan?: VaoLan }
  | { loai: 'khai'; studentId: number; sua?: boolean }
  | { loai: 'xem'; id: number }
  | null;

/**
 * MỘT PANEL MỘT LÚC (PR-YT4) — `RecordViolationPanel` (+ Vi phạm / Nhắc nhở / Sửa) · `XacNhanXuLyPanel` (Xác nhận xử lý + Đề xuất QL duyệt) ·
 * `KhaiBacPanel` · `XuLyDaXong` (một lần xử lý, N298). Xoá vi phạm: xoá thẳng + Hoàn tác (`xoaViPham`, B1-10).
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

  const panels = (
    <>
      <RecordViolationPanel
        open={panel?.loai === 'ghi'} onClose={dong}
        studentId={panel?.loai === 'ghi' ? panel.studentId : 0}
        studentName={panel?.loai === 'ghi' ? panel.studentName : undefined}
        lop={maLop} classId={classId} cycleId={panel?.loai === 'ghi' ? panel.cycleId : null}
        students={panel?.loai === 'ghi' ? roster : undefined}
        /* PR-F: form tự đóng (`onClose`) trước `onDone` — Hoàn tác lần ghi gọi `onDone` khi form Xử lý đang mở, không được đóng nó. */
        onDone={onDone} onXuLy={({ studentId, ids, vaoLan }) => mo({ loai: 'xu-ly', studentId, tick: ids, vuaGhi: true, vaoLan })}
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
        <XacNhanXuLyPanel key={panel.tick?.join(',')} studentId={panel.studentId} cheDo={panel.cheDo} tickThem={panel.tick} vuaGhi={panel.vuaGhi} vaoLan={panel.vaoLan} lop={maLop} classId={classId} onClose={dong} onDone={onDone}
          onKhai={(sid) => mo({ loai: 'khai', studentId: sid })} />
      )}
      {panel?.loai === 'khai' && <KhaiBacPanel studentId={panel.studentId} sua={panel.sua} onClose={dong} onDone={onDone} />}
      {panel?.loai === 'xem' && <XuLyDaXong key={panel.id} lan={panel.id} lop={maLop ?? null} onClose={dong} onDone={onDone} />}
    </>
  );

  return { mo, panel, panels };
}
