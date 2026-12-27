# Khớp, khác: 42d-1, Tiến độ trên lớp

Khung duyệt: `thiet-ke/v75` màn 8, "Tiến độ trên lớp · GVCN" và "Tiến độ, ghi môn mình · GV" (`y/b-3-tien-do.js`, `.css`). Ảnh cặp khung | web ở scratchpad của phiên, không commit: `cap-gvcn-1440-toi`, `cap-gvbm-1440-toi`, `cap-gvcn-1440-sang`, `cap-gvcn-1280-toi`.

## 1. Theo vai

| Vai | Web | Kết quả |
|---|---|---|
| GVCN | mở sẵn kỹ năng mình dạy, ghi được mọi kỹ năng | KHỚP |
| GV bộ môn | mở sẵn kỹ năng của mình; kỹ năng khác chỉ xem, không ô nhập | KHỚP |
| Người chỉ xem (không dạy lớp) | mở "Mọi kỹ năng", mọi thẻ chỉ xem | KHỚP |

## 2. Khung → thành phần

| Khung | Thành phần web | Kết quả |
|---|---|---|
| Thanh tuần | `ThanhTuan` (dùng chung với Lịch Test) | KHỚP; tuần sau tuần này thì khoá nút › (không ghi trước được) |
| Thẻ kỹ năng, "n/33" | `TienDoLop` `.btd-the` | KHỚP; 1280 thì tên GV cỡ 12 để đứng một dòng |
| Học đến đâu, + Bài | `OHoc`, `LuoiTienDo` | KHỚP; người ghi ở chú thích khi rê chuột |
| Cột bài chung, hàng Cả lớp | `OChung`, `ODiem`, `OLam` | KHỚP |
| Bài riêng, nhận xét, tuần trước | `HopBai`, `ONhanXet`, `TomTat` | KHỚP |
| Tích vài HV | hàng "n HV · Bỏ chọn" | KHỚP |
| Ghi đè, Hoàn tác | `BaoChung` | KHỚP |
| Hộp Thêm bài, Sửa bài | `HopBai` | KHÁC: thiếu tên hoặc sai thang thì hộp ở lại báo lỗi (khung đóng im lặng); thang tới 1000 (khung 100) |
| Mọi kỹ năng | bảng chỉ xem | KHÁC: hiện cả bài riêng chưa chấm và "–" (khung ẩn); giữ Dịch và tên người ghi |
| Lỗi mạng, hai người cùng sửa, rời lúc chưa lưu | `useO`, `useChanRoiNhap` | THÊM: khung không vẽ |
| Nhiều bài hơn khung | kéo ngang, ô tích và cột tên đứng yên | THÊM: năm bài ở 1440, ba bài ở 1280 thì đầu cột không dính khi cuộn dọc |

## 3. Thao tác TRƯỚC → SAU

| Trước | Sau | |
|---|---|---|
| Đổi tuần, Tuần này, "Xem W…" tuần gần nhất có ghi | Như cũ | GIỮ |
| Ô "Cả lớp" từng kỹ năng, rời ô là lưu, Hoàn tác, báo hai người cùng sửa | Hàng "Học đến đâu" của kỹ năng đang mở | CHUYỂN |
| "+ Ghi bài cả lớp": hộp chọn bài, "Bắt đầu ghi", gõ từng ô | "+ Bài" thành một cột, gõ thẳng; điền cả lớp một lần | ĐỔI |
| "Tiếp bài đã có" | Cột bài còn đó, gõ tiếp | ĐỔI |
| Bấm ô HV mở hộp ghi, sửa, xoá | Gõ thẳng ở ô; bài riêng có hộp nhỏ | ĐỔI |
| Tên bài tuỳ chọn | Bắt buộc ở lưới (khung); ở Hồ sơ HV vẫn tuỳ chọn | ĐỔI |
| Mỗi bài một nhận xét | Mỗi HV một nhận xét mỗi kỹ năng, tuần; chữ cũ giữ nguyên, ô có nhiều nhận xét thì nối lại | ĐỔI |
| Hoàn tác hiện 10 giây | Ở lại tới lần ghi kế | ĐỔI |
| Xem mọi kỹ năng một bảng | Thẻ "Mọi kỹ năng", chỉ xem | GIỮ |
| Dịch nhận xét | Ở "Mọi kỹ năng" và khi chỉ xem; ô đang gõ thì không có nút Dịch | GIỮ một phần |
| Mở Hồ sơ HV từ tên | Như cũ | GIỮ |
| Ghi, sửa, xoá, Hoàn tác ở Hồ sơ HV | Như cũ; đọc thêm "–", "✓" | GIỮ |

## 4. Máy đo
- `do-thang-cot.mjs` (HEP=1) ở 1280, 1440, 1920, sáng và tối như nhau, ba màn: 0 cột lệch, 0 tràn, 0 ô đè. Còn vài tên bài và nhận xét dài xuống dòng ở "Mọi kỹ năng".
- `kiem.mjs --tu 1280 --bo 63,19`: 5 "phải sửa" đều báo nhầm: viền focus đặt ở `index.css`; dấu ⚠ ở `TienDoTrenLop.tsx` có từ trước.

## 5. Danh sách miễn đã thêm (theo khung duyệt)
- Cỡ chữ 15 px, chỉ các lớp `btd-` (`prNenTypoMau` K-CHU-1). Khung dùng 15; dấu + của khung 18 đổi thành 16.
- `<table>` tự viết ở `LuoiTienDo`, `TienDoLop`; nút trong đầu cột ở `LuoiTienDo` (`prBang0` BANG-2, BANG-3): khung cho bấm tên bài ở đầu cột để sửa bài.
