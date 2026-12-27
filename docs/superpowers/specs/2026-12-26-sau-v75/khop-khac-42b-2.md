# Khớp, khác: 42b-2, Hồ sơ Lớp

Khung duyệt: `thiet-ke/v75` màn 8 (`y/b-3-lop.js`, `b-3-dau-ra.js`, `b-3-lop.css`, `b-0-chung.js`). Ảnh ở scratchpad của phiên, không commit: `k-*` là khung, `t-*` là web trước, còn lại là web sau.

## 1. Theo vai

| Vai | Khung | Web sau | Kết quả |
|---|---|---|---|
| GVCN | `k-gvcn`, `k-sos` | `fin-th-gvcn-*`, `v9m-gvcn-*`, `b9-tuyen-gvcn`, `fin-kq-gvcn-*`, `fin-dr-gvcn-*` | KHỚP |
| GV bộ môn | `k-gvcn` | `fin-th-gv-*` | KHỚP; "Đọc bàn giao" chỉ có khi phiếu đủ |
| TVV | `k-sos` | `fin-th-tvv-*`, `v9m-tvv-1280-dark`, `b9-tuyen-tvv`, `fin-dr-tvv-*` | KHỚP; chỉ xem |
| Head | `k-head`, `k-menu`, `k-head-dr`, `k-dr-head` | `fin-th-head-*`, `b10-menu-head`, `fin-kq-head-*`, `fin-dr-head-*` | KHỚP trừ lớp thường (mục 2) |
| BPXL | `k-cl` | `fin-th-bpxl-*` | KHỚP; không có hai tab Ý thức, SOS |
| Admin | `k-menu` | `fin-th-admin-*`, `b10-menu-admin` | KHỚP |

## 2. Khung → thành phần

| Khung | Thành phần web | Kết quả |
|---|---|---|
| Dải Sắp chuyển, Đến, Đi, mở từng HV | `DaiSapChuyen` | KHỚP; bỏ viền trái 5 px |
| Nhãn Mới vào, Chuyển đi, nút Đọc bàn giao | `nhanChuyenCua` | KHỚP |
| Hai tab, số cạnh tab | `HangTab`, `laViecTinhHinhLop` | KHỚP; Head không giữ việc thì không số |
| Bảng SOS so hai đợt, khối Không SOS | `BangSosLop`, `chiaSos` | KHỚP; "Hết SOS" ghi "Không SOS" (N506 ④) |
| Khung Tuyến 720 | `MoTuyen` trong `ClassYThucCard` | KHỚP |
| Kết quả đầu ra Fast Track | `BangKqdrLopFt` | KHỚP cột; KHÁC: gom theo chương trình, kết quả là nhãn bấm được |
| Kết quả đầu ra lớp thường: đầu thẻ, "a/n đã chốt" | `CuoiKhoaLop` trong `TabHocVienLop` | KHỚP đầu thẻ; KHÁC thân: chốt ở thanh cuối, không nút từng dòng (phiếu giữ thân cũ) |
| Menu ⋯ chia tầng | `tangMenuHv`, `menuHvTheoTang` | KHỚP; thêm Xoá (Head, QT), Mở hồ sơ (TVV, CX, Admin) |

## 3. Thao tác TRƯỚC → SAU

| Trước | Sau | |
|---|---|---|
| Dải Sắp nhận, Đã nhận, Bàn giao, Bàn giao môn ở đầu lớp | Dải Sắp chuyển và nhãn Mới vào ở bảng; còn nợ phiếu thì dải cũ còn | CHUYỂN |
| Viết phiếu, xác nhận, đọc phiếu, nhận lớp, Đổi GV | Như cũ, từ nút ở dải hoặc ở dòng | GIỮ |
| Tab Ý thức có hai tab con | Hai tab lớn; link cũ đúng tab | ĐỔI |
| + Vi phạm, Xử lý, Khôi phục, Cấp bậc, lịch sử | Ở tab Ý thức - Vi phạm | GIỮ |
| Báo tình hình, Rút, Trả lời, Ghi kết quả | Ở tab Tình hình học tập - SOS | GIỮ |
| Dòng SOS mở tuyến tại dòng | Bấm dòng mở khung 720; bước mở panel việc | ĐỔI |
| "Chờ bạn / Các lượt khác" | Lọc "Việc của tôi", tìm HV | ĐỔI |
| Tuyến SOS lớp thường | Như cũ | GIỮ |
| Trang Cuối khoá riêng, nút "‹ lớp" | Cách xem Kết quả đầu ra; Back về chỗ vừa đứng | ĐỔI |
| Hướng, lớp mới, tuần, áp cả nhóm, nháp, chốt, Hoàn tác, nhận xét, bàn giao, mở lớp mới | Như cũ | GIỮ |
| Panel Chốt lộ trình ở Công việc, "Mở ở trang riêng" | Như cũ; mục đổi tên "Mở ở Hồ sơ Lớp" | GIỮ |
| Chốt, sửa Kết quả đầu ra Fast Track, mở Case, Xem bàn giao | Như cũ | GIỮ |
| ⋯ của HV: một danh sách dài | Cùng các mục, chia tầng | GIỮ |

## 4. Máy đo
- `do-thang-cot.mjs` (HEP=1, qua puppeteer vì máy không có playwright) ở 1280, 1440, 1920, tám màn hồ sơ lớp: 0 ô đè, 0 ô co. Kết quả đầu ra Fast Track: 0 lỗi. Còn hai dòng theo khung: tiêu đề "Học viên" sát mép trong khi tên lùi sau mũi (34 px); tiêu đề "Bước tiếp" thẳng chữ trong ô chọn (9 px). Tab Ý thức (1,5 px ở ngày), Phân tích, Mock Test còn lỗi nhỏ có từ trước.
- Kết quả đầu ra lớp thường ở 1280 cạnh cột Công việc: cột tên giảm mức hẹp nhất 260 → 200 px, bảng vừa khung (trước khi sửa tràn 50 px).
- `kiem.mjs --tu 1280 --bo 63,19` trên các tệp vừa sửa: các chỗ "phải sửa" đều báo nhầm hoặc có từ trước: viền focus đặt chung ở `index.css`; dòng bấm được đã có nút bên trong dùng bàn phím; "⚠" và vạch trái ở `CuoiKhoaLop` có từ trước.
