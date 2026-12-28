# Khớp, khác: 43a-2, tab Hành trình

Khung duyệt: `thiet-ke/v75` màn 6 (`y/b-1-ho-so.js` `veHanh`, `phieuChuyen`). Ảnh ở scratchpad của phiên, không commit.

## 1. Khung → thành phần

| Khung | Thành phần web | Kết quả |
|---|---|---|
| Tab thứ tư "Hành trình" | `HangTab`, mọi vai | KHỚP |
| Sắp tới, vạch đứt: thi thật, MT chưa thi | `HanhTrinhHv` `.hs-gd.sap` | KHỚP; tên dòng thi theo chữ web ("Dự kiến thi", "Final Test") |
| Mỗi MT: tuần, chấm, tên, điểm, ✓ Đạt kỳ vọng, n sự kiện | `.hs-gd > header` | KHỚP; thêm "3/4 kỹ năng", "Chưa có điểm"; tên MT cách số như web ("MT 3") |
| Nhãn "SOS tạm" cạnh MT chưa đủ điểm | Điểm từng kỹ năng đã có, "Chưa có điểm" | KHÁC: theo Đường tới Target của web |
| Mốc: ngày, chấm, tên, chữ phụ | `DongMoc` `.hs-mh` | KHỚP; việc còn chạy thêm chữ "Đang theo dõi" |
| "Đã hết SOS" | không vẽ | KHÁC theo N506 ④ |
| Mũi xổ các bước của SOS | `MuiTenMo`, dòng bước như Tuyến | KHỚP |
| "Chuyển lớp sang A, từ B" | "Chuyển lớp · B → A" | KHÁC: một cách viết với phiếu bàn giao |
| Ô "Bàn giao ✓ Đã đủ", "Còn chờ …" | `.hs-mh-bg` | KHỚP; không mở được phiếu thì là chữ thường |
| "Sự kiện khác · n" gập | `CacMoc` | KHỚP |
| Bắt đầu lộ trình, Đầu vào 5.0 | `.hs-gd.cuoi` | KHỚP |
| Phiếu chuyển lớp | `PhieuChuyenLop` | KHỚP |
| Nút "+ MT" | không vẽ | KHÁC theo phiếu; thêm MT ở chỗ cũ |

## 2. Thao tác TRƯỚC → SAU

| Thao tác | Trước | Sau | |
|---|---|---|---|
| Xem các việc theo từng MT | Không có | Tab Hành trình | THÊM |
| "Lớp đã học" (Hồ sơ lớp ›, Đọc bàn giao, Lặp lại qua các lớp) | Cuối tab Học thuật | Cuối tab Hành trình | ĐỔI CHỖ |
| Link cũ `?tab=hanh-trinh` | Ra Học thuật | Ra Hành trình | ĐỔI |
| Đọc bàn giao | Khung chỉ xem | Thêm nút Sửa cho người ghi được | THÊM |
| "từ FT 21" không có phiếu bàn giao | Chữ thường | Bấm mở Phiếu chuyển lớp | THÊM |
| Mở phiếu MT, Case, tuyến SOS, xử lý vi phạm | Ở các tab khác | Như cũ, mở thêm được từ mốc | GIỮ |
| BPXL | Học thuật · Phối hợp SOS | Thêm Hành trình (MT và SOS) | THÊM |
