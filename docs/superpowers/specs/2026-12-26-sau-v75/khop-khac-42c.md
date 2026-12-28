# Khớp, khác: 42c, trang Duyệt

Khung duyệt: `thiet-ke/v75` màn 5 (`y/a-5-duyet.js`, `y/c-4-phu.js`, `y/a-9.css`). Ảnh cặp khung | web ở scratchpad của phiên (`anh/cap/`), không commit: `dexuatpa`, `doipa`, `hoi`, `khongnang`, `lop`, `bobuoc`, `daxl` tối và sáng ở 1440; `dexuatpa` tối và sáng ở 1280; `yeucaucuatoi` tối. Ảnh chỗ khác: `anh/cho-khac/`.

## 1. Theo vai

| Vai | Web | Kết quả |
|---|---|---|
| Head, GĐCN, QT | danh sách trái, thẻ phải; Đã xử lý là bảng | KHỚP |
| CX | không có trang; duyệt thẻ Ý thức ở tab của lớp, cùng khung thẻ | GIỮ quyền |
| Admin, TVV, GV | không mở trang | GIỮ quyền |
| Người gửi | Yêu cầu của tôi, bấm dòng ra khung chỉ đọc, có "Không trả lời" | KHỚP phần mở; danh sách giữ như cũ |

## 2. Khung → thành phần

| Khung | Thành phần web | Kết quả |
|---|---|---|
| Ô tìm, Mọi loại, Mọi lớp, Chờ duyệt \| Đã xử lý | `HopChoDuyet` hàng lọc | KHỚP; ô lớp là ô có tìm sẵn có nên rộng hơn khung |
| Danh sách trái: tên, lớp, hạn, việc, "cũ → mới" | `DsDuyet` `DongCot` | KHỚP |
| Dòng đang chọn | `.dyc2-yc[data-mo]` | KHÁC: viền bốn cạnh theo luật chung của web, khung vẽ vạch trái |
| Ô tích mọi loại | `OChon` | KHÁC (câu ②): chỉ loại đang duyệt nhiều được |
| Đầu thẻ: nút, Người gửi, Hạn | `TheYeuCau` dạng `cot` | KHỚP; dưới 1360 bỏ ảnh đại diện để vừa một dòng |
| Hiện tại, Đề nghị, Lý do, Căn cứ, Duyệt thì, Từ chối thì, Không trả lời | `KhungYeuCau` | KHỚP; Đề xuất PA không có Lý do vì web không có ô này |
| Điểm ở Căn cứ | `DongDiem` | KHÁC: giữ dòng điểm bốn kỹ năng, khung ghi một câu |
| Lý do từ chối ngay dưới nút | `.dyc2-o` | KHỚP |
| Tuyến gập | `MucTuyen` | KHỚP (câu ⑥) |
| Bảng Đã xử lý sáu cột | `BangDaXuLy` | KHỚP; Huỷ quyết định sát mép phải (K9) |
| Yêu cầu của tôi: tiêu đề trang, dấu ›, không cột Lớp của tôi | `YeuCauCuaToi` | KHÁC: phiếu chỉ đổi phần mở; danh sách giữ |
| Thanh chọn nhiều trên hai cột | `.dyc-thanh` | KHỚP; dính trên đầu khi cuộn |

## 3. Thao tác TRƯỚC → SAU

| Trước | Sau | |
|---|---|---|
| Duyệt, Từ chối ngay ở dòng | Ở đầu thẻ bên phải; panel Tổng quan và màn dưới 1100 vẫn ở dòng | CHUYỂN |
| Mở nhiều dòng một lúc | Một thẻ một lúc; quyết xong thì thẻ kế tự mở | ĐỔI |
| Hoàn tác, Huỷ quyết định | Như cũ; thẻ về danh sách thì mở lại đúng thẻ | GIỮ |
| Dãy nút tròn lọc loại, nút Đã xử lý · 30 ngày, ô Lớp | Mọi loại, Mọi lớp, đoạn Chờ duyệt \| Đã xử lý | GỘP |
| Không có ô tìm | Tìm HV, lớp, yêu cầu, người gửi, không dấu | THÊM |
| Trả lời, Sửa trả lời, + Thêm PA, Xem phiếu, "Đã làm gì" | Như cũ | GIỮ |
| Duyệt nhiều, Từ chối nhiều, lỗi từng dòng, đối soát sau lỗi mạng | Như cũ; dòng bị tìm khuất thì bỏ chọn | GIỮ |
| Vi phạm, bằng chứng thẻ Ý thức | Ở Căn cứ | GIỮ |
| Tuyến mở sẵn trong thẻ Ý thức | Gập, bấm mới tải | ĐỔI |
| Lịch sử · n, Mở ›, chip SOS, dòng điểm | Như cũ | GIỮ |
| Link chuông, `?the=`, `?phan=`, `?lop=`, `?qua-han=1`, `?xem=` | Như cũ | GIỮ |
| Sửa…, Rút của người gửi | Như cũ | GIỮ |
| Vạch đếm ngày của thẻ Ý thức | Ô "Không trả lời" nói rõ ngày và việc web làm | THAY |

## 4. Máy đo
- Đo chữ đè, chữ tràn ô, chữ ngắn gãy dòng, cuộn ngang: năm màn × 1280, 1440, 1920, cả lúc mở thẳng lẫn mở 900 rồi kéo rộng: 0 lỗi. Đo bằng script riêng, vì `do-thang-cot.mjs` cần playwright mà máy này không có.
- `kiem.mjs --tu 1280 --bo 63,19`: 3 "phải sửa" đều báo nhầm. Hai chỗ viền focus nằm ở `index.css`; dấu ⚠ ở dòng lỗi có từ trước và ẩn với trình đọc màn hình.
