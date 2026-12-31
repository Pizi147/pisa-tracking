/**
 * BÀN GIAO ĐỔI GV (PR-B, đặc tả 2026-10-30-phan-cong-gv-design.md mục 2.7, 2b): luật thuần + kiểu phiếu. Máy chủ và web dùng chung.
 * Một việc = (lớp, GV cũ, hiệu lực); mỗi cột = một kỹ năng hoặc vai GVCN; mỗi em một góp ý mỗi cột (bắt buộc = không để trống).
 */
import type { TuDien } from './chuyenLop.ts';
import { tenMonNgan } from './normal.ts';

/** Nhãn ngắn của cột: 'gvcn' → "GVCN", kỹ năng → tên ngắn theo chương trình (L, W1, G+V…). */
export const nhanCotBg = (ct: string | null, mon: string) => (mon === 'gvcn' ? 'GVCN' : tenMonNgan(ct, mon));

export type GopYGv = { noiDung: string; nguoiGhi: string; ghiLuc: string; dienThay: boolean };
export type PhieuBanGiaoGvDto = {
  id: number; lop: { id: number; code: string; ct: string | null }; nguoiCu: { id: number; ten: string }; /** Đợt 77c: người viết và xác nhận (nhóm "Chờ {tên} xác nhận" của người chỉ đọc). */ nguoiLam: string | null;
  cot: { mon: string; nhan: string; ten: string; nguoiMoi: { id: number; ten: string } }[];
  han: string; hieuLuc: string; trangThai: 'mo' | 'xong' | 'huy'; homNay: string;
  nhanXetChung: string | null; xacNhan: { boi: string; luc: string; thay: boolean } | null;
  /** N577: `xacNhan` = lúc HV này được xác nhận (phiếu còn mở vẫn có thể đã xác nhận một phần). */
  em: { studentId: number; ten: string; ngaySinh: string | null; tuDien: TuDien | null; xacNhan: string | null; /** Đợt 77c: ai xác nhận HV này. */ xacNhanBoi: string | null; gopY: Record<string, GopYGv | null> }[];
  /** Đợt 77c: số HV của cả phiếu (GV mới chỉ đọc được `em` đã xác nhận). */
  tongHv: number;
  /** `viet`: ghi góp ý / nhận xét chung · `xacNhan`: bấm Xác nhận · `thay`: QL điền thay (góp ý ghi `dien_thay`). */
  /** N64: `lamThay` = Head làm thay người được giao (panel hiện dải, không hỏi). */
  /** PR-38c: `moLai` = đã xác nhận, người xem Mở lại được (người viết / Head). */
  nguoiXem: { viet: boolean; xacNhan: boolean; thay: boolean; lamThay: { ten: string | null } | null; moLai?: boolean; /** Đợt 77c: GV nhận môn, đọc phần đã xác nhận của phiếu còn dở. */ nhan?: boolean };
  /** S8 L4 (L16): việc chính "Đổi GV · {lớp}" (task tuyến `doi_gv`) — panel có "‹ Quay lại việc chính". */
  viecChinh?: { id: number; ten: string } | null;
};

