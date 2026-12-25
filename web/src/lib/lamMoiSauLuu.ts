/** ĐỢT 20b (N387): sửa thông tin một HV xong chỉ gọi lại đường vừa đổi. */
import { invalidate, invalidateDung, invalidateGop } from './api.ts';
import { duongDangGan, quenBanXem } from './useApi.ts';

const RONG = ['/students', '/cycles', '/attempts', '/classes', '/hoc-vien-lop', '/tong-quan'];
/** Ô đã so trên máy chủ (phép kiểm D20B-6): ngoài các đường gọi lại dưới đây, không đường nào đổi. Thêm ô vào đây thì thêm vào phép kiểm. */
const O_HEP = new Set<string>(['note', 'dob', 'email', 'phone', 'parentName', 'parentRelation', 'parentPhone']);

/**
 * Gọi sau khi lưu (hoặc Hoàn tác) Sửa thông tin. `khoaDoi` = ô thông tin đã đổi; `doiKhac` = cùng lần lưu có đổi lộ trình, Target, môn, điểm đầu vào…
 * Trả `true` = đã làm mới hẹp, nơi gọi khỏi tự tải lại trang; không chắc thì tải rộng như cũ.
 */
export function lamMoiSuaHoSo(em: { id: number }, khoaDoi: string[], doiKhac: boolean): boolean {
  const hep = !doiKhac && khoaDoi.length > 0 && khoaDoi.every((k) => O_HEP.has(k));
  if (!hep) {
    for (const k of RONG) invalidate(k);
    invalidateGop('/my-work');   // PTA 30/11: sửa email / Target / ngày sinh… gỡ việc "Bổ sung hồ sơ" ngay
    return false;
  }
  for (const k of RONG) quenBanXem(k, false);   // màn không mở: lần mở sau gọi máy chủ
  invalidateDung(`/students/${em.id}`);
  if (khoaDoi.every((k) => k === 'note')) return true;   // Ghi chú chỉ có ở hồ sơ
  invalidateDung('/students');
  invalidate('/hoc-vien-lop');
  invalidate('/tong-quan');
  /* Theo đường đang gắn, không theo lớp hiện tại của em: trang lớp cũ vẫn liệt kê em đã sang lớp khác. `viec-theo-em` do `DauTrangLop` tự gọi theo `/my-work`. */
  const bang = khoaDoi.includes('dob') ? /^\/classes\/\d+\/(roster|bao-cao-ph|cham|diem-theo-luot)(\?|$)/ : /^\/classes\/\d+\/roster(\?|$)/;   // N460: ngày sinh hiện dưới tên ở Báo cáo PH, lưới điểm
  for (const p of duongDangGan()) if (bang.test(p)) invalidateDung(p.split('?')[0]);
  invalidateGop('/my-work');
  return true;
}
