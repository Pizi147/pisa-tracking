import { tuanLich } from './hienThiNgay.ts';
import { nhanLichThi, type LichThi } from './lichThiOv15f.ts';
import { t } from '../i18n/index.ts';
import { fmtBand } from './display.ts';
import type { PaKy } from './week.ts';

/** Ô "Sắp tới" của bảng Học viên & Lớp (chủ sản phẩm 03/10, mục 5): ngắn, chỉ thêm con số kỳ vọng. */
export function chuSapToi(o: {
  nhanLuot: string | null; tuanBatDau: string | null; kyVong: number | null; conLuotChuaXep: string | null;
  /** LT-SV: trạng thái lịch thi thật (`trangThaiLichThi`) — chữ bằng MỘT hàm nhãn. */
  lichThi: LichThi | null; homNay: string; khung: 'ft' | 'thuong';
}): string | null {
  if (o.nhanLuot) {
    const tuan = o.tuanBatDau ? ` · ${tuanLich(o.tuanBatDau, o.homNay)}` : '';
    const so = o.kyVong !== null && o.khung === 'ft' ? ` · ${fmtBand(o.kyVong)}` : '';
    return `${o.nhanLuot}${tuan}${so}`;
  }
  if (o.conLuotChuaXep) return t('{conLuotChuaXep} · chưa xếp', { conLuotChuaXep: o.conLuotChuaXep });
  if (o.khung !== 'ft') return null;
  return o.lichThi ? nhanLichThi(o.lichThi, o.homNay) : null;
}

/**
 * TU2-2 (TU8, TU9): `/my-work` vai GV, khoá `paDangChay` — PA người xem giữ việc Kết quả PA, đang chạy, CHƯA tới hạn (`action_due` > hôm nay + 2).
 * Không phải việc: không vào số việc / badge / chuông. `nhap`: nháp kỳ này (a / b chỉ PA Tutor có). Không có PA → máy chủ không trả khoá.
 */
export type PaDangChay = {
  paId: number; caseId: number; studentId: number; studentName: string; classId: number | null; classCode: string | null;
  topic: string | null; kind: string; tenPa: string; han: string;
  /** N469: kỳ của PA 4 tuần — chữ kỳ. */ ky?: PaKy;
  /** Lượt MT của Case ("MT2"); không có → null. TU2-4: thẻ "kỹ năng · MT" ở khối PA đang chạy — cùng hàng đã đọc, 0 câu. */
  dot: string | null; /** Đợt 50b: tên riêng của bài. */ tenBai?: string;
  nhap: { soBuoi: number | null; buoiDuKien: number | null; luc: string } | null;
};
