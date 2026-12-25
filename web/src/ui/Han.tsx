import { deadlineView, mucHan, ngayNgan, ngayTheoGioVN, type DeadlineKind, type PaKy } from '@shared/domain/index.ts';
import { DauHan, LOP_MUC_HAN } from './Nhan.tsx';
import { useNgayNghiepVu } from './ngayNghiepVu.ts';
import { kemGio } from '@shared/domain/hienThiNgay.ts';

/**
 * MỌI HẠN ĐỀU CÓ LOẠI (HE_GIAO_DIEN §4, đóng lỗi F11).
 *
 *   <Han loai="xac-minh-sos" han="2026-09-17" />
 *   <Han loai="nhap-diem" han="2026-09-23" hen="2026-09-30" />
 *
 * `loai` BẮT BUỘC và không có giá trị mặc định: thiếu nó thì `tsc` báo lỗi lúc dựng, không
 * phải một cảnh báo lúc chạy. Mỗi loại (`DEADLINE_KINDS`, PR-NEN thêm Duyệt · Xử lý vi phạm ·
 * Mini Test) là một đồng hồ riêng trong rule book; ngày trần ("30/08") không nói được người đọc đang trễ việc gì.
 *
 * LUẬT HẠN (chủ SP 24/11): CHỈ ngày dd/mm/yyyy tô theo `mucHan` — chữ phụ (còn xa) · vàng (hôm nay → còn ≤ 2 ngày) · đỏ (quá hạn, đếm từ hạn GỐC).
 * Không chữ "hạn" / "quá hạn n ngày", không nền; `soNgay` giữ cho chỗ gọi cũ (không còn tác dụng).
 * Bản đầy đủ nằm ở tooltip. `du-kien-ket-thuc` KHÔNG PHẢI HẠN: luôn trung tính.
 *
 * Toàn bộ câu chữ nằm ở `deadlineView` (`shared/domain/display.ts`), mức ở `mucHan` — kiểm được bằng bộ kiểm thử máy chủ. Component này chỉ vẽ.
 */
export function Han({ loai, han, gio, ky, hanGoc, hen, tienTo, ghiChu, coViec, soNgay, mo, trongBang }: {
  loai: DeadlineKind;
  /** Hạn đang hiệu lực, dạng `2026-09-23`. `null` = chưa đặt. */
  han: string | null; /** N326: giờ của hạn. */ gio?: string | null; /** N469: kỳ của PA 4 tuần (chữ kỳ). */ ky?: PaKy | null;
  /** Hạn GỐC nếu `han` là hạn đã dời có quyền — quá hạn luôn đếm từ đây. */
  hanGoc?: string | null;
  /** Hẹn xử lý mới, hiện CẠNH hạn, không thay hạn. */
  hen?: string | null;
  /** Chữ đứng trước, ví dụ tuần thi: `Thi 14/09 – 20/09`. */
  tienTo?: string;
  /** Chữ đứng sau, ví dụ nguồn hạn: `riêng môn này`. */
  ghiChu?: string;
  /** Hiện tên việc ("Nhập điểm · hạn 23/09") — chỉ cho chỗ không có tiêu đề nói việc. */
  coViec?: boolean;
  /** Dòng việc / đầu panel việc: thêm "· quá hạn n ngày" sau ngày. */
  soNgay?: boolean;
  /** Việc của người khác: không tô màu, không nền (trình đọc màn hình vẫn nghe "quá hạn"). */
  mo?: boolean;
  /** NHẸ HƠN (NH4, v23 Lịch Test `.han`): ô bảng có đầu cột "Hạn chấm" — CHỈ ngày dd/mm/yy tô màu (B27), không chữ "hạn", không ⚠;
   *  quá hạn thêm nền đỏ nhạt (dấu không chỉ bằng màu chữ). Chữ đầy đủ ở tooltip. */
  trongBang?: boolean;
}) {
  const { homNay, gioNay } = useNgayNghiepVu();
  const v = deadlineView({ kind: loai, due: han, originalDue: hanGoc, reschedule: hen, today: homNay, ky });
  const goc = hanGoc && ngayTheoGioVN(hanGoc) ? hanGoc : han;
  const muc = loai === 'du-kien-ket-thuc' || !goc ? 'xa' : mucHan(goc, homNay, goc === han ? gio : null, gioNay);
  const title = v.text + (v.title ? ` · ${v.title}` : '');
  if (trongBang) {
    return (
      <span title={title} className={`whitespace-nowrap text-[13px] tabular-nums ${mo ? LOP_MUC_HAN.xa : LOP_MUC_HAN[muc]}`}>
        <DauHan muc={muc} />{han ? ngayNgan(han) : v.han}
      </span>
    );
  }
  return (
    <span title={title} className="text-[13px] tabular-nums text-dim">
      {[tienTo, coViec && loai !== 'du-kien-ket-thuc' ? v.viec : null].filter(Boolean).map((x) => `${x} · `).join('')}
      <span className={`whitespace-nowrap ${mo ? LOP_MUC_HAN.xa : LOP_MUC_HAN[muc]}`}>
        <DauHan muc={muc} />{han ? kemGio(ngayNgan(han), gio) : v.han}
      </span>
      {v.hen && <> · {v.hen}</>}
      {ghiChu && <> · {ghiChu}</>}
    </span>
  );
}
