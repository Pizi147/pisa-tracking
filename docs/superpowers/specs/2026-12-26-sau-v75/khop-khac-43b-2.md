# Khớp, khác: 43b-2

Khung duyệt: `thiet-ke/v75` màn 11 (`y/a-6-chuyen.js`, `a-3-case.js`) và Chốt lộ trình (`y/c-4-viec.js`). Ảnh ở `docs/anh/43b-2/` của worktree, không commit: `cap-*` là khung cạnh web, 1440 và 1280, tối và sáng.

## 1. Khung → thành phần → ảnh

| Khung | Thành phần web | Ảnh | Kết quả |
|---|---|---|---|
| Chuyển lớp, khối "Case đổi GV" | `KhoiCaseDoi` trong `ChuyenLopPanel` | `cap-chuyen-1-*`, `web-chuyen-n-1440-toi` | KHỚP khối; phần trên panel giữ web |
| Nhận từ ai, kỳ dở, chờ phân công GV | `DongDoiGv`, `buildLichSu` trong `CasePanel` | `cap-case-*` | KHÁC: dòng trong Case, không phải việc "Nhận Case" riêng |
| Bàn giao, mỗi HV một hàng gập mở | `HangHvBanGiao` | `cap-bg-gvcn-*`, `cap-bg-gv-*` | KHỚP |
| "Còn thiếu …" cạnh tên | `chuThieuBg` | như trên | KHỚP; trong hạn chữ mờ, quá hạn mới đỏ |
| Dòng Quá hạn | `DongQuaHan` | `cap-bg-tre-*` | KHỚP chỗ; chữ nói rõ Case sang ai |
| Chọn tất cả và ba ô áp chung trong bảng | `hangCt` trong `CuoiKhoaLop` | `cap-chot-panel-*`, `web-chot-trang-*`, `web-chot-khoa-1440-toi`, `web-chot-gvcn-*` | KHỚP; lệch cột 0 px ở 1440 và 1280, trang và panel |
| "Không cần bàn giao" cả HV | không có | | BỎ (câu ④) |

## 2. Thao tác TRƯỚC → SAU

| Trước | Sau | |
|---|---|---|
| Danh sách HV bên trái panel Bàn giao, nút thu cột ‹ › | Hàng gập mở từng HV | ĐỔI |
| Nút "HV tiếp: …", bộ đếm "HV a/b", ↑ / ↓ | Bấm hàng HV kế ngay dưới; Xác nhận xong tự mở HV kế | ĐỔI |
| Viền vàng nháp ở HV đủ mà chưa xác nhận | Chữ "Đủ, chưa xác nhận" | ĐỔI |
| Ghi câu từng môn, bỏ / khôi phục môn, Dùng cho n HV, Cần làm lại, Mở lại, Xác nhận · việc tiếp | Như cũ, trong hàng HV | GIỮ |
| Bảng GVBM gõ thẳng mọi HV | Như cũ | GIỮ |
| Thanh "Áp cho n HV" riêng trên bảng | Hàng đầu bảng | ĐỔI |
| Bước tiếp, Lớp, Tuần, Ngay hôm nay, Mở lớp mới, Kỳ vọng FT, Bỏ chọn | Hàng đầu bảng; Kỳ vọng và cảnh báo chuyển ngay ở dòng dưới | GIỮ |
| Áp lớp khi các HV khác Bước tiếp | Lớp mới, Tuần khoá tới khi cùng Bước tiếp | ĐỔI (`lan-6.md` mục 4) |
| Nhận xét chung của GVCN | Hàng đầu bảng, cột Nhận xét | GIỮ |
| Lọc Chưa chốt, Còn bàn giao, Lỗi; tick theo nhóm; lớp, tuần cho cả nhóm | Như cũ | GIỮ |
| Màn hẹp: thẻ từng HV, thanh áp ở đáy | Như cũ | GIỮ |
| "GV cũ làm nốt kỳ cuối rồi bàn giao" ở Chuyển lớp, Hướng dẫn GV | Bỏ câu; Case kể ở khối "Case đổi GV" | BỎ (luật 43b) |
