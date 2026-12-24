# Hạng mục công việc hai tầng · khớp / khác

Mockup: `thiet-ke/v69/hang-muc.html` (N427). Ảnh cặp khung | web gửi thẳng cho chủ SP trong phiên, không commit.

## Truy vết khung → thành phần → ảnh

| Khung | Thành phần | Ảnh | Kết quả |
|---|---|---|---|
| Hộp chọn, sau: 5 hạng mục lớn, "›" ở mục đang chọn | `PanelViecNhap.tsx` `ChipHangMuc` | 01 | KHỚP |
| Hộp chọn, cột phải mang tên hạng mục lớn, "Khác" cuối | `ChipHangMuc` | 01 | KHỚP |
| Quản trị › Hạng mục: ba phần, cột 192 / 108 / 186, số canh phải | `HangMucAdmin.tsx` | 02 | KHỚP |
| Dòng "+ Thêm hạng mục" đang gõ | `HangMucAdmin.tsx` | 02 | KHỚP |
| Mục đã ẩn ở dưới Khác, chữ mờ, nút "Hiện" | `HangMucAdmin.tsx` | 02 | KHỚP |
| Nhật ký bên phải | `NhatKyMuc` (dùng chung mọi tab) | 02 | KHÁC dáng (dưới) |
| Công việc › Vận hành: mỗi mục nhỏ một nhóm | `DanhSachViec.tsx`, `shared/domain/tongQuan.ts` | 04 | KHỚP |
| Không vẽ: nút và hộp "Hạng mục…" | `NhomViec.tsx`, `HoTroHocVienTab.tsx` | 05 | GIỮ, đổi chữ |
| Không vẽ: Ý thức, Lưu trữ, Tổng quan | `DanhSachViec.tsx`, `tongQuanVai.ts` | 05, 06 | GIỮ bố cục, xếp theo mục nhỏ |
| Mục "Việc được giao" | – | 04 | BỎ (khung đã duyệt) |

## Khác khung

| Chỗ | Khung | Web | Vì sao |
|---|---|---|---|
| Nhật ký | câu trên, người và giờ dưới | giờ trên, tên người đậm, có số và "Xem tất cả" | dáng chung của mọi tab Quản trị |
| Nút trong bảng | cao 30 | cao 28 | cỡ nút trong bảng của luật đồng bộ v60 |
| Đổi tên tại chỗ | không vẽ | có Huỷ và Lưu như dòng thêm; Enter lưu, Esc bỏ | người dùng chuột cũng xong được |
| Cột "Dùng ở" ở 1280 | không vẽ | 160 thay 192 | để "Học viên / Phụ huynh" nằm một dòng |
| Quản lý | không vẽ | không có nút; dòng ẩn ghi "Đã ẩn" | chỉ Quản trị sửa mục dùng chung |

Số ở bảng Quản trị canh phải theo khung, khác luật "số căn giữa" của bảng chung: khung đã duyệt thắng.

## Thao tác TRƯỚC → SAU

| Thao tác | Trước | Sau |
|---|---|---|
| Chọn nơi của việc khi giao | hộp hai cột, cột trái lẫn cả mục lớn và mục nhỏ | cột trái 5 mục lớn, cột phải mục nhỏ |
| Chọn nơi khi Sửa công việc | ô chọn riêng, hai nhóm "Tự đặt", "Chính thống" | cùng hộp với Giao việc |
| Giao vào Khác của Ý thức, Hồ sơ, Chấm bài, Case | không có | có |
| Xem việc được giao | một mục "Việc được giao" ở Vận hành | nằm ở đúng mục nhỏ |
| Việc thuộc mục tự thêm của Ý thức | rơi về Vận hành | ở tab Ý thức & phối hợp |
| Thêm, đổi tên, ▲▼, ẩn, hiện mục của Vận hành | nút "Nhóm…" ở Công việc | nút "Hạng mục…", cùng chỗ, cùng quyền; thêm tab ở Quản trị |
| Thêm mục cho 4 hạng mục lớn còn lại | trên màn không có chỗ thêm | Quản trị › Hạng mục |
| Số "n việc" trong hộp | luôn 0 (lỗi cũ) | số việc giao tay đang mở |
| Lịch sử khi đổi nơi | có thể hai dòng | một dòng "Đổi hạng mục: A → B" |
| Hoàn tác sau đổi tên, xếp, ẩn | có | có |
| Hoàn tác sau thêm | không | có ở Quản trị (đưa mục vừa thêm về ẩn); hộp "Hạng mục…" vẫn không |
| Lọc, tìm, chia theo hạn, mở việc | có | không đổi |
