# Ảnh đại diện và khối đầu việc (N438): khớp / khác khung `thiet-ke/v71/avatar.html`

Ảnh cặp trước | sau ở `docs/anh/avatar-24-12/cap/`, không commit (K14). Web chụp bằng dữ liệu mẫu.

| Khung | Thành phần trên web | Đánh giá |
|---|---|---|
| Ảnh đại diện | Không viền, nền nhấn nhạt, chữ màu nhấn; cỡ 24, 28, 40, 72 | KHỚP. Bỏ viền xám cũ |
| Khối đầu, có và không có ô trạng thái | Phụ trách, Theo dõi, Hạn, Khẩn cấp không viền, không nền; rê hoặc đang mở mới có nền | KHỚP |
| Khối đầu | Cột Hạn 256 px, ngày cách mép phải 213 px ở mọi việc | KHỚP ở trang Công việc 1440 và 1280 |
| Khối đầu, panel hộp 720 có ô trạng thái | Cột Hạn 220 px, lề ô 8 px | KHÁC: để 256 px thì tên ba chữ xuống hai dòng |
| Khối đầu, cửa sổ 1280 | Lề ô trạng thái 8 px thay 16 | KHÁC: cùng lý do. 1440 giữ 16 như khung |
| Khối đầu | Khẩn cấp đang bật: nền đỏ nhạt, viền đỏ | GIỮ: khung không vẽ trạng thái bật, đây là dấu cần thấy ngay |
| Việc nháp | Các ô vẫn có khung | GIỮ: đang điền thì có khung |
| Hộp Theo dõi | Mỗi người một hàng 40: ảnh 28, tên, vai, ✕ 32 thẳng cột | KHỚP |
| Hộp Theo dõi | "+ Thêm người" trái, "Đóng" phải, vạch trên | KHỚP |
| Hộp Theo dõi | Không có quyền bỏ người đó | THÊM: trống cột ✕, vai vẫn thẳng cột |
| Hộp chọn người | Ảnh 28 đầu dòng, vai cùng hàng sát phải, dòng cao 40 | KHỚP |
| Hộp chọn người | Vai dài hoặc hộp hẹp | THÊM: vai tự xuống dưới tên, không cắt chữ; dòng cao 44 |
| Hộp chọn người | "Chưa chọn", tên ngoài hệ thống | THÊM: không có ảnh, chữ thẳng cột với tên |
| Hộp chọn HV, lớp, danh mục, gộp tutor | Như cũ | GIỮ: không phải tài khoản nên không có ảnh |
| Thanh đầu | Nút tài khoản không khung, không nền; ảnh nền trắng chữ xanh | KHỚP |
| Nền tối | Mọi mục trên | KHỚP |

## Thao tác TRƯỚC → SAU

| Thao tác | Trước | Sau |
|---|---|---|
| Đổi người phụ trách | bấm ô có viền | bấm tên, hộp mở cùng chỗ |
| Sửa hạn | bấm ô có viền | bấm ngày, lịch mở cùng chỗ |
| Bật, tắt Khẩn cấp | nút có viền | giữ, chỉ bỏ viền lúc tắt |
| Xem, thêm người theo dõi | bấm ô Theo dõi | giữ |
| Bỏ người theo dõi, Hoàn tác | ✕ trong chip | ✕ cuối hàng, vẫn có Hoàn tác |
| Tự bỏ mình khi không có quyền sửa | ✕ ở chip của mình | giữ, ✕ chỉ hiện ở hàng của mình |
| Esc trong hộp Theo dõi | đóng, focus về nút | giữ |
| Chọn người bằng ↑ ↓ Enter, gõ để tìm | có | giữ, không sửa phần này |
| Menu tài khoản | bấm nút có khung | bấm ảnh hoặc tên |
