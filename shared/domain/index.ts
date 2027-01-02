/**
 * TỪ VỰNG NGHIỆP VỤ DÙNG CHUNG cho API và giao diện.
 *
 * Trước đây tất cả nằm trong MỘT file 1200 dòng, nên câu hỏi "luật này ở đâu" không có câu
 * trả lời ngắn nào. Nay chia đúng theo chín module nghiệp vụ của hệ thống; file này chỉ gom
 * lại để mọi chỗ vẫn `import { X } from '@shared/domain/index.ts'` như cũ.
 *
 *   skills     năm ô nhập của Fast Track, bốn môn của Normal
 *   students   trạng thái học viên, lộ trình học, mốc hành trình
 *   fasttrack  lịch Mock Test, kỳ vọng theo lượt, mức SOS
 *   normal     chương trình FOU/BE/ELE, mốc kiểm tra, chấm theo tỷ lệ
 *   cases      hạng mục Case, nhóm nguyên nhân, phương án, phê duyệt, kết quả
 *   worklist   báo cáo đơn vị, loại việc, nhãn thời hạn
 *   people     vai trò, quyền, bộ lọc học viên theo vai
 *   display    luật hiển thị dùng chung: hạn, tiến độ đợt Test, phần trăm, ngày nghiệp vụ
 */
export * from './skills.ts';
export * from './students.ts';
export * from './fasttrack.ts';
export * from './normal.ts';
export * from './cases.ts';
export * from './week.ts';
export * from './kyPa.ts';
export * from './worklist.ts';
export * from './people.ts';
export * from './tenViet.ts';
export * from './vanHanh.ts';
export * from './display.ts';
export * from './metrics.ts';
export * from './diemChot.ts';
export * from './policy.ts';
export * from './attachments.ts';
export * from './yThuc.ts';
export * from './yThucGon.ts';
export * from './sos.ts';
export * from './baoPhTvv.ts';
export * from './viecSinh.ts';
export * from './quaHan.ts';
export * from './sosV4.ts';
export * from './hoSoHocVien.ts';
export * from './hienThiNgay.ts';
export * from './sapToi.ts';
export * from './deMucCase.ts';
export * from './dieuHuongHoSo.ts';
export * from './dieuHuong.ts';
export * from './hopDonVi.ts';
export * from './quayLai.ts';
export * from './hocVienLop.ts';
export * from './trucTuan.ts';
export * from './tongQuan.ts';
export * from './nguoiThucHien.ts';
export * from './bangChung.ts';
export * from './chamDiem.ts';
export * from './phanTich.ts';
export * from './duongHoSo.ts';
export * from './hanhTrinh.ts';
export * from './keHoachTest.ts';
export * from './keHoachOv15c.ts';
export * from './lichThiOv15f.ts';
export * from './oMt.ts';
export * from './vang.ts';
export * from './congViec.ts';
export * from './khoaGui.ts';
export * from './lenLop.ts';
export * from './chuong.ts';
export * from './tinChuong.ts';
export * from './cauTin.ts';
export * from './mauNghia.ts';
export * from './bang.ts';
export * from './khoPanel.ts';
export * from './roiNhap.ts';
export * from './phieuTest.ts';
export * from './chonNgay.ts';
export * from './oNgay.ts';
export * from './khac.ts';
export * from './lyDoBo.ts';
export * from './chuHeThong.ts';
export * from './cauHinhCaseSos.ts';
export * from './trangThai.ts';
export * from './banPhim.ts';
export * from './quanLyHocVien.ts';
export * from './hangLoatEm.ts';
export * from './loiForm.ts';
export * from './hoanTac.ts';
export * from './nhatKy.ts';
export * from './tenLop.ts';
export * from './phanCong.ts';
export * from './phanCongGv.ts';
export * from './banGiaoGv.ts';
export * from './yeuCauDuyet.ts';
export * from './lopThuong.ts';
export * from './lichMt.ts';
export * from './nhapHocVien.ts';
export * from './thaoTacMt.ts';
export * from './nhanXet.ts';
export * from './xuatMt.ts';
export * from './chuyenLop.ts';
export * from './viecSeGiao.ts';
export * from './chuyenNguoi.ts';
export * from './cuoiKhoa.ts';
export * from './hoSoGiaoVien.ts';
export * from './phanTichGv.ts';
export * from './nhomQuyen.ts';
export * from './baoCaoDonVi.ts';
export * from './taiKhoan.ts';
export * from './diemTheoLuot.ts';
export * from './chiNhanhMacDinh.ts';
export * from './mt0.ts';
export * from './tongKetLoTrinh.ts';
export * from './paDongBo.ts';
export * from './gopViec.ts';
export * from './tenViecDu.ts';
export * from './mucTheoDoi.ts';
export * from './khoiCongViec.ts';
export * from './lienHe.ts';
export * from './gopYTuan.ts';
export * from './baiTrenLop.ts';
export * from './catLoTrinh.ts';
export * from './chipSos.ts';
export * from './khungLichTest.ts';
export * from './thieuDiem.ts';
export * from './hoSoLopMt.ts';
export * from './soSos.ts';
export * from './khoangThoiGian.ts';
export * from './phanTrang.ts';
export * from './locDanhSach.ts';
export * from './ketQuaThi.ts';
export * from './thiThatThongKe.ts';
export * from './tuanDay.ts';
export * from './baoCaoPhanTich.ts';
export * from './locThem.ts';
export * from './doanNgonNgu.ts';
export * from './monDangKy.ts';
export * from './kyThi.ts';
export * from './baiKeTiep.ts';
export * from './diemDong.ts';
export * from './bangLuot.ts';
export * from './baoCaoPh.ts';
export * from './hanMacDinh.ts';
export * from './phienBan.ts';
export * from './bandNguong.ts';
export * from './quyChe.ts';
export * from './quyCheCase.ts';
export * from './quyCheYThuc.ts';
export * from './quyCheVanHanh.ts';
export * from './ganDay.ts';
export * from './chuDaGhi.ts';
export * from './chuDinhDang.ts';
export * from './mauNhan.ts';
export * from './baiLam.ts';
export * from './suKien.ts';
export * from './congViecNhe.ts';
export * from './tongQuanVai.ts';
export * from './luuTru.ts';
export * from './tenBuoc.ts';
export * from './chonPa.ts';
export * from './camXuc.ts';
export * from './phanCongNgay.ts';
export * from './suKienHv.ts';
export * from './khungLap.ts';
