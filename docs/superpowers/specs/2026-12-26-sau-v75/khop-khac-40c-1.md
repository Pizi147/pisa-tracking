# Khớp, khác: 40c-1, Danh sách Học Viên

Khung duyệt: `thiet-ke/v75` màn 1 (`y/c-1-ds.js`, `c-1-ds.css`, `c-1-sos.js`). Ảnh ở scratchpad của phiên, không commit: `cap-*` là cặp khung | web nền sáng; `m-*`, `f-*` là web 1440 và 1280, tối và sáng.

## 1. Theo vai

| Vai | Ảnh cặp | Kết quả |
|---|---|---|
| GV, GV Speaking | `cap-gv`, `cap-gvs` | KHỚP |
| GVCN | `cap-gvcn`, `cap-gvcn-sos` | KHỚP |
| TVV | `cap-tvv`, `f-tvv-cn-*` | KHỚP; "Mọi HV" có thêm ô TVV |
| Head | `cap-head`, `cap-head-sos` | KHỚP |
| GĐCN | `cap-gdcn` | KHỚP; ô chi nhánh chỉ hiện khi có từ hai chi nhánh, như web cũ |
| CX | `m-cx-*` | KHỚP với khung GĐCN / CX; không có cột Việc của bạn vì CX không có Công việc |
| BPXL | `cap-bpxl` | KHÁC: Đang SOS vẫn 403; nút có viền; còn kỹ năng trong chip SOS |
| Admin | `cap-admin` | KHÁC: không có Đang SOS, Việc của bạn vì không có quyền |
| GV chưa có lớp | `f-gvmoi-*` | KHỚP nội dung; Công việc đứng đầu thanh theo phiếu, khung để Danh sách đứng đầu |

## 2. Khung → thành phần

| Khung | Thành phần web | Kết quả |
|---|---|---|
| Tên trang, ô phạm vi, Lưu trữ, Xuất Excel, + Lớp, + Thêm học viên | `StudentsPage` | KHỚP; chữ tên trang giữ "Danh sách học sinh" |
| Hàng lọc: tìm, Fast Track / Lớp thường, Mọi lớp, TVV, Mở tất cả | `StudentsPage` | KHỚP thứ tự; hai ô chọn rộng hơn vì gõ tìm được |
| Cột Lọc 184 px, thu thành dải đứng | `CotLoc`, `locDanhSach.ts` | KHỚP |
| Đầu lớp: mã, số HV, GVCN, SOS, Chờ duyệt, ⋯ | `DauLop`, `.hl-lop` | KHỚP; giữ thêm chip Final Test tuần này, Chưa chốt lộ trình, Cần xếp lớp tiếp |
| Bảng Tất cả, chín cột | `COT_HV` | KHỚP; thêm nút mở trước tên |
| Đang SOS, tám cột | `COT_SOS` | KHỚP |
| Dòng mở SOS: Kỹ năng yếu, Tuyến SOS | `MoRongSos` | KHỚP |
| Chân trang 20 / 50 | `PhanTrang` | KHỚP ở Đang SOS; Tất cả cũng có |
| Lịch thi, Phân công GV | `GocLichThi`, `GocPhanCongGv` | chỉ đổi cột lọc và đầu trang; bảng là 40c-2 |

## 3. Thao tác TRƯỚC → SAU

| Trước | Sau | |
|---|---|---|
| Chip lọc và "Bộ lọc thêm" ở hàng lọc | Ô tích ở cột trái, chọn được nhiều ô | ĐỔI |
| Tìm, Mọi lớp, TVV, chi nhánh | Như cũ; TVV chọn phạm vi ở một ô cạnh tên trang | GIỮ |
| Bấm lớp mở bảng HV; Mở tất cả / Thu gọn tất cả | Như cũ | GIỮ |
| Mở lớp nhớ ở link | Như cũ; Đang SOS mở sẵn, nhớ lớp gập | GIỮ |
| Mũi trước tên HV mở dải chi tiết | Như cũ | GIỮ |
| ⋯ của HV, ⋯ của lớp, + Thêm học viên, Nhập điểm, Dán Excel thêm HV | Như cũ | GIỮ |
| Cột việc hiện việc của cả nhóm | Chỉ việc của người xem, "+n" mở danh sách | ĐỔI theo N493 |
| Bấm bậc Ý thức xem Cần làm, Xác nhận xử lý | Như cũ | GIỮ |
| Đang SOS một bảng phẳng | Chia theo lớp | ĐỔI |
| Mở HV ở Đang SOS: thẻ kỹ năng, + Case chọn sẵn kỹ năng | Bảng kỹ năng + Tuyến SOS; + Case tự chọn kỹ năng | ĐỔI, [XM] 7 |
| Xuất Excel theo danh sách đang lọc | Như cũ | GIỮ |
| GV mở app vào Công việc | GV có lớp vào Danh sách | ĐỔI theo N506 ③ |

## 4. Máy đo
- `do-thang-cot.mjs` (HEP=1) ở 1280, 1440, 1617, 1920, tối và sáng: Tất cả, Đang SOS 0 lỗi, 0 ô đè. Còn "Lịch thi cột 2 lệch 9 px" ở mọi cỡ, có từ trước, 40c-2 làm lại bảng này.
- `kiem.mjs --tu 1280 --bo 63,19`: 51 phải sửa, 19 nên xem, phần lớn ở `index.css`, `App.tsx` có từ trước. Ở phần mới còn ba chỗ bấm bằng chuột: đầu lớp (nút mở bên trong dùng được bàn phím) và hai thẻ bọc chặn sự kiện: giữ. "↔" là chữ trong chú thích mã.
- `kiem-tran-chu` (Danh sách của Head, GVCN, TVV, BPXL, Đang SOS, Công việc): không chỗ nào tràn. Chưa chạy `kiem-o-soan`, `kiem-t8-cong-viec` (cần gói `playwright`, soi màn khác).
