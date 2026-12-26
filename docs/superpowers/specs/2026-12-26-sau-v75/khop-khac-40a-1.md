# Khớp, khác: 40a-1, trang Test

Khung duyệt: `thiet-ke/v75` màn 3 (`y/c-3-test.*`, `c-3-thieu.js`), màn 8 (`b-0-chung.css` `.b-thieu`), màn 10 (`c-10-tq.js`). Ảnh ở scratchpad của phiên, không commit.

## 1. Khung → thành phần → ảnh
| Khung | Thành phần web | Ảnh khung · web | Kết quả |
|---|---|---|---|
| Thanh Thiếu điểm, thu | `KhoiThieuDiem` | `k-3-head` · `w-head` | KHỚP |
| Mở, góc Theo lớp | `KhoiThieuDiem` | `k-3-admin` · `w-mo`, `w-qt` | KHỚP |
| Mở, góc Theo GV | `KhoiThieuDiem` | `k-3-gdcn` · `w-mogv` | KHỚP |
| Hết bài thiếu: "✓ Đã chấm đủ" | `KhoiThieuDiem` | `k-3-head-xong` · `w-gvs` | KHỚP |
| Thanh tuần, bộ lọc | `LichTestTab` | `k-3-gv` · `w-gv` | KHỚP |
| Nhóm Quá hạn chấm | `KhoiNo` | `k-gvcn-1440` · `w-gvcn-1440` | KHỚP (PTA rà: thêm Tiến độ) |
| Hàng lớp năm cột, vạch trái khi mở | `HangLop` | `k-3-head` · `w-head` | KHỚP |
| Lưới điểm Fast Track, tên GV đầu cột | `LuoiFT` | `k-3-o-lrw` · `w-den` | KHỚP phần hàng và đầu cột; ô nhập theo khung là 40a-2 |
| Lưới điểm lớp thường | `LuoiThuong` | `k-o-thuong-1440` · `w-o-thuong-1440` | KHỚP tên GV đầu cột (PTA rà); ô nhập theo khung là 40a-2 |
| Màn 8: dòng Thiếu điểm | `DongThieuDiem` | `k-lop-1440` · `w-lop-1440` | KHỚP: trong thẻ số của lớp, dưới một vạch, link màu nhấn; chữ 14 (khung 15, giữ thang chữ) |
| Màn 10: tên ở Người quá hạn, cột Họp | `TongQuanVai` | `k-10-head` · `w-tq` | KHỚP hai chỗ này; phần còn lại của màn 10 không thuộc 40a-1 |

## 2. Thao tác TRƯỚC → SAU
| Trước | Sau | |
|---|---|---|
| Dải "n/m bài đã chấm", "n quá hạn" | Số từng lớp ở Tiến độ, Còn lại | BỎ (N494) |
| Bấm "n quá hạn" mở danh sách | Khối Thiếu điểm (quản lý, GVCN); nhóm Quá hạn chấm (mọi vai) | THAY |
| Nút "Nhập điểm / Xem" ở hàng Quá hạn | Bấm cả hàng | THAY |
| "Lịch thi thật ›" | Danh sách học sinh › Lịch thi | BỎ (N494) |
| Vào bằng lớp: chỉ một lớp, có ✕ | Đủ lớp, lớp đó mở sẵn và sáng một nhịp | ĐỔI (N475) |
| Viên Chờ bạn chấm, Đang chấm, Đã chấm | Chữ ở cột Còn lại | ĐỔI |
| Tuần, khung, Còn trống, phạm vi, chi nhánh, TVV, Mở tất cả lớp, Xuất Excel | Như cũ | GIỮ |
| MT cũ chưa nhập, Lớp tiếp ›, cột S Ex, "Còn chờ", GV chấm S, dời chờ duyệt | Như cũ | GIỮ |
| Gõ "-", Vắng, nhận xét, tổng riêng, Lịch sử, Huỷ điểm, Khôi phục | Như cũ | GIỮ |
| (không có) | Khối Thiếu điểm; dòng Thiếu điểm ở hồ sơ Lớp; tên GV đầu cột; "nay ở …" cho HV đã chuyển lớp | THÊM |
| Tổng quan: tên ở Người quá hạn là chữ | Bấm mở hồ sơ GV, hoặc việc của người đó | THÊM |
