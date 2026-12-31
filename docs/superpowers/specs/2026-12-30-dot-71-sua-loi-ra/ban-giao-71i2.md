# Bàn giao 71i2 · nhóm 17: cột, chữ cụt, nút tròn che nút

Nhánh `claude/dot-71i2-cot`, tách từ `origin/claude/dot-71-lan-2` (`c1eaa3243`). Chỉ sửa hình. Không migrate, không đổi máy chủ. Chưa chạy `npm run check`, chưa mở PR.

| Mã | Kết quả | Trước → sau (đo trên máy thử) |
|---|---|---|
| K5-L01 | Đã sửa | Cuối khoá đã chốt hết, vai Head: cột Học viên 18 px → 150 (1440), 132 (1280); tiêu đề thẳng cột |
| K4-L11 | Đã sửa | BPXL: nhãn "Thiếu GVCN, GV L, R, W1, W2, S" và "Chưa chốt lộ trình" không còn nằm dưới nút Hồ sơ lớp |
| K5-L08 | Đã sửa | Phân tích lớp ở 1280: bảng 1.000 trong khung 908 → vừa 908 |
| K1-L14 | **Chưa hết** | Xem dưới |
| K1-L15 | Đã sửa | Hộp Nhắc việc dài: đỉnh 80, đè thanh đầu (đáy 101) → 125. Chỉ xảy ra khi có dải báo cạnh thanh đầu: bản demo, mất kết nối, góc nhìn |
| K4-L14 | Đã sửa | "SOS 3 tạm · L, R, W" hiện đủ ở 1440 và 1280 |
| K4-L15 | Đã sửa | Phương án dài: tối đa hai dòng, trạng thái ở dòng dưới, cách cột GV; hết thanh cuộn ngang ở 1280 |
| K6-L08 | Đã sửa | Chú giải cách mép dưới thẻ 1 px → 21 px khi không có phần đọc điểm |

## K1-L14: còn che khi trang chưa cuộn
Lề đáy trang đã có sẵn 88 px, đủ cỡ nút tròn, nên cuối trang không bị che. Cuộn quá 8 px thì nút tự nép vào mép. Còn lại đúng một lúc: vừa mở trang, chưa cuộn, nút đè lên thứ nằm ở góc phải dưới (ví dụ "Bỏ chốt" ở Cuối khoá, "Hồ sơ lớp" ở Danh sách của BPXL). Muốn hết phải cho nút nép sẵn khi trang còn nội dung bên dưới, tức là đổi N560 ⑯. Chưa làm, cần chủ SP quyết.

## Tệp
- `web/src/index.css`: `.hs-diem`, `.hl-lop`, `.bang-hv colgroup`, `.hvl-mo-pa`, `.nv-hop`, `.kqt-b`.
- `web/src/modules/students/MoRongSos.tsx`: bọc tên phương án trong `.hvl-mo-chu`; cột Phương án 330 → 316.
- `web/src/modules/classes/PhanTichLopTab.tsx`: sáu bề rộng cột, tổng 1.000 → 902.
- Bề rộng cột ở Danh sách học sinh đặt bằng CSS vì `DanhSachHvLop.tsx` đang do phiên 71d sửa. Khi 71d xong có thể chuyển vào `COT_HV` cho gọn.

## Kiểm
- Đo cột ở Danh sách học sinh bằng bốn vai (Head, GV, BPXL, TVV), 1440 và 1280: không ô nào tràn, nhãn việc không cụt, hàng không cao thêm quá 1 px.
- `typecheck`, `kiem-css`, `kiem-hook`, `khuon-panel`, `hop-neo` đạt; 56 tệp phép kiểm có nhắc tới các tệp hoặc lớp vừa sửa đều EXIT 0. Không viết phép kiểm mới: kế hoạch nhóm 17 kiểm bằng ảnh.
- `kiem.mjs --tu 1280 --bo 63,19`: 50 "phải sửa" trước và sau như nhau, đều có sẵn trong `index.css`.

## Còn thấy, chưa sửa
- Danh sách học sinh ở 1280, vai có cột Ý thức và TVV: bảng rộng hơn khung 6 px nên cuộn ngang được. Có từ trước, ngoài tám mã.
- BPXL: HV SOS tạm đủ bốn kỹ năng (L, R, W, S) vẫn thiếu khoảng 11 đến 14 px. Dữ liệu mẫu chưa có HV nào như vậy, đo bằng cách thêm chữ.

## Ảnh (giao diện tối, trước / sau, 1440 và 1280)
Thư mục `C:\Users\Admin\AppData\Local\Temp\claude\s\925601054723\scratchpad\anh71i2`, tên `<màn>-<rộng>-truoc.png` và `-sau.png`:
`cuoi-khoa` (K5-L01) · `ds-bpxl` (K4-L11) · `phan-tich` (K5-L08) · `nv-dai` (K1-L15) · `ds-head` (K4-L14) · `sos-mo` (K4-L15) · `ho-so-diem` (K6-L08) · `tq-head`, `tq-cx` (K1-L14, không đổi).
Dữ liệu là dữ liệu mẫu; ba tình huống (lớp chốt hết, phương án dài, HV chỉ có điểm Đầu vào) dựng thêm trong bản thử.
