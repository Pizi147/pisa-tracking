# Giao diện mới · khớp / khác

Mockup: `thiet-ke/v57/ho-so-hv.html` (Hồ sơ HV), `thiet-ke/v60/dong-bo.html` (toàn web, thêm khi làm Bước 4). Ảnh ở `docs/anh/` hoặc thư mục tạm, không commit.

## A. Hồ sơ HV

### Truy vết khung → thành phần

| Khung mockup | Thành phần | Kết quả |
|---|---|---|
| Đầu trang, ‹ n/N ›, + Ghi tiến độ, + Task, ⋯ | `StudentDetailPage.tsx` | KHỚP |
| Hàng lộ trình | `hoSo/HangLoTrinh.tsx` | KHỚP |
| Thông tin chung | `DauHoSo.tsx` `DongThongTin` | KHỚP, trừ GVCN của lớp cũ (dưới) |
| Overall, Kỳ vọng, Thiếu nhiều nhất | `hoSo/DuongToiTarget.tsx` | KHỚP |
| Đường tới Target / mức đạt | `hoSo/DuongToiTarget.tsx` | KHỚP |
| Cần chú ý | `hoSo/CanChuY.tsx` | KHÁC biểu tượng (chủ SP chọn) |
| Nhận xét cuối (lộ trình cũ, HV đã kết thúc) | `hoSo/NhanXetCuoi.tsx` | KHỚP ở lớp thường; Fast Track không có |
| Điểm từng kỹ năng: Biểu đồ, Bảng, dòng đang đọc | `hoSo/DiemKyNang.tsx`, `BieuDoHaiDuong.tsx`, `oDiem.tsx` | KHỚP |
| Case | `CotCaseHv.tsx` | KHỚP |
| Tiến độ trên lớp | `TienDoTrenLop.tsx` | KHỚP |
| Hành trình | `hoSo/BangHanhTrinh.tsx` | KHỚP |
| Khung thi thật | `hoSo/KhungThiThat.tsx` | KHỚP, giữ thêm phần cũ (dưới) |
| Liên hệ | `hoSo/NutLienHe.tsx` | KHÁC nhãn (dưới) |
| Không vẽ trong mockup | Kết quả Final Test (`KetLuanKhoa.tsx`), bảng Kết quả Test của lớp thường, dải Sắp chuyển / Đã chuyển | GIỮ, đưa về cùng khung thẻ |

### Khác mockup

| Chỗ | Mockup | Web | Vì sao |
|---|---|---|---|
| Biểu tượng Cần chú ý | phao, tam giác, cờ | bộ của Công việc | chủ SP 23/12 |
| Liên hệ | có dòng Phụ huynh, "Báo PH gần nhất" | không có dòng Phụ huynh; "Trao đổi với PH" | chủ SP: chỉ thông tin HV; tên việc đang dùng trong app |
| Lớp đã học | không có | phần gập ở cuối Hành trình | giữ thao tác cũ |
| "Chưa liên hệ được" | có | bỏ | N100 |
| Nhận xét cuối ở Fast Track | có ô | không có | chưa có chỗ lưu riêng cho lộ trình Fast Track |
| GVCN ở lộ trình cũ | có | không có | máy chủ chưa gửi GVCN của lớp cũ (chuyển PTA) |
| Case của lộ trình khác | – | lộ trình cũ chỉ hiện Case của chính nó; lộ trình hiện tại vẫn hiện Case còn mở mang từ lộ trình trước | đúng mockup `viecCua`; không để sót Case đang mở |
| Cỡ số trong khung thi thật | 24 / 28 / 36 | 26 | một cỡ cho mọi ô |
| Chọn môn học tiếp | bốn nút | năm nút (Writing 1, Writing 2 riêng) | đúng năm kỹ năng của app |

### Thao tác TRƯỚC → SAU

| Thao tác | TRƯỚC | SAU |
|---|---|---|
| Xem lộ trình cũ | khối "Các lộ trình", bấm dòng | hàng lộ trình ở đầu trang; "Về lộ trình hiện tại" ở hàng thông tin |
| Xem điểm Mock Test | bảng Mock Test riêng | Bảng trong Điểm từng kỹ năng và tab Hành trình; bấm số vẫn mở hộp chấm |
| Lượt cũ chỉ có một điểm Writing | W ở cả hai ô | giữ |
| Nhập / sửa điểm thi thật, Bước tiếp | ngăn bên phải | khung ngay trong trang. KET / PET và lớp thường vẫn dùng ngăn cũ |
| Lịch sử, Tuần dạy, Ghi chú, Ghi nhận theo tuần, Tạo việc, gia hạn, Huỷ hẹn, Quay lại học | có | giữ, trong khung thi thật |
| Hoàn tác Học tiếp có đổi lớp | có | giữ (chỉ khi chưa tải lại trang, như ghi ở "Chuyển PTA" 8) |
| Viết / sửa nhận xét cuối | cuối trang | cạnh Overall |
| Đổi ngày chuyển lớp | phải huỷ rồi quyết lại | nút Đổi ngày ở dải Sắp chuyển (N391) |
| Đạt / Không đạt kỳ vọng Final Test | có | giữ, đúng lộ trình có bài đó |
| Case | mở sẵn | gập, bấm để mở |
| Ý thức trong Hành trình | từng lần vi phạm | gom theo lần xử lý |
| Chọn giai đoạn, trục tuần, xem gọn | có | bỏ (hàng lộ trình thay) |
| Gọi SĐT | bấm để gọi | bấm để chép |
| Hàng TVV trong Liên hệ | có | bỏ (đã có ở thông tin chung) |
| Tuần gốc của Mock Test bị dời | có | bỏ (N383) |
| Tab Ý thức & Phối hợp: lọc nhóm, "n lần", bung Tuyến, Khôi phục, thu hồi, Sửa / Rút tình hình, mức SOS, Hỏi tình hình | có | giữ; tình hình đang mở và lịch sử gộp một thẻ |

Chữ đổi: "Lộ trình & lớp" → "Hành trình"; "Thôi" → "Huỷ thay đổi"; "Người làm" → "Người thực hiện".

### Máy kiểm

`kiem.mjs --tu 1280 --bo 63,19` trên sáu tệp phần 8: 4 "phải sửa", đều báo nhầm: viền bàn phím (26a × 3) khai chung ở `index.css`; `CanChuY.tsx:74` là lớp bọc chặn bấm lan, nút thật ở trong.
