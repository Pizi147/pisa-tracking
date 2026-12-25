/** N487 ③ (Đợt 36b): phân công GV ở ô TRỐNG thì chọn là lưu — góc Phân công GV và panel Phân công của lớp cùng hỏi hai hàm này. */
import type { OPhanCong } from './phanCong.ts';

/** Ô chưa có ai; ô gộp FOU chỉ trống khi MỌI môn trong ô đều trống. `dangCo`: bức tranh đang chạy theo từng môn. */
export const oTrongPc = (o: Pick<OPhanCong, 'khoa' | 'gop'>, dangCo: Readonly<Record<string, number | ''>>): boolean => (o.gop ?? [o.khoa]).every((k) => !dangCo[k]);

/**
 * Lưu ngay được không. `loi` = câu lỗi luật của CẢ dòng sau khi chọn (máy chủ kiểm nguyên bức tranh). `dongCoNhap` = dòng còn ô KHÁC đang đổi dở —
 * ô trống chọn thêm đi cùng lượt Lưu đó. Không được → đường cũ (nháp, nút Lưu, hộp hỏi ngày).
 */
export function luuNgayDuoc(x: { oTrong: boolean; coLichCho: boolean; nhieuNguoi: boolean; chon: number | null; loi: string | null; dongCoNhap: boolean }): boolean {
  return x.oTrong && !x.coLichCho && !x.nhieuNguoi && x.chon !== null && x.loi === null && !x.dongCoNhap;
}
