# Khớp, khác: 41c, khối Công việc ở Hồ sơ HV và Hồ sơ Lớp

Khung duyệt: `thiet-ke/v75` màn 6 (`y/b-1-ho-so.js`, `khoiCl`), màn 8 (`y/b-3-lop.js`, `veCv`), màn 12 và `viecKhac` (`y/b-0-chung.js`). Ảnh ở scratchpad của phiên, không commit. Phần đầu hồ sơ, tên tab, cột bảng HV của khung thuộc 42b, 43a.

## 1. Khung → thành phần → ảnh
| Khung | Thành phần web | Ảnh web | Kết quả |
|---|---|---|---|
| Màn 8 · cột trái 304, đầu "Công việc n · n quá hạn", nút thu | `CotViecLop` | `cuoi-lop-gvcn-{1440,1280,1920}`, `-sang` | KHỚP |
| Màn 8 · hai ô lọc, công tắc Chưa làm | `CotViecLop` | `cuoi-lop-*` | KHỚP; vai chỉ thấy việc mình không có ô Người phụ trách |
| Màn 8 · nhóm Của bạn, Người khác, Đã xong; Xem thêm | `khoiCongViec.ts` | `cuoi-lop-gvcn-1440`, `lop-gvcn-xong` | KHỚP |
| Màn 8 · dòng việc hai hàng | `veDong` | `cuoi-lop-*` | KHỚP; Chấm Test ghi thêm lượt "MT1 · W1 JUL" |
| Màn 8 · thu còn dải hẹp | `.lcv-dai` | `lop-gvcn-thu`, `lop-gvcn-thu-pt` | KHỚP |
| Màn 6 · khối Công việc, chia tầng, dòng phụ là nhóm và người | `CanChuY` | `cuoi-hv-gvcn-*` | KHỚP |
| Màn 6 · vai khác một loạt theo hạn | `CanChuY` | `cuoi-hv-{head,cx,tvv,gvbm,bpxl}-1280` | KHỚP |
| Màn 6 · thẻ chuyển lớp | `TheChuyenLop` | `cuoi-hv-head-chuyen-1280`, `hv-head-daBG-1440` | KHÁC: ô chờ chưa ghi tên người, kỹ năng cùng GV ghi "✓" thay "cùng GV" |
| Màn 12 · "Việc khác với HV này · n", gập sẵn | `ViecKhacHv` | `vk-{hv,lop,cv}-1440` | KHỚP |
| Không có trong khung | dải Sắp chuyển, Đã chuyển đầu Hồ sơ HV | `cuoi-hv-head-chuyen-1280` | GIỮ: hướng chuyển, Đổi ngày, Huỷ, Hoàn tác, câu lỗi |

## 2. Thao tác TRƯỚC → SAU
| Màn | Trước | Sau |
|---|---|---|
| Lớp | chip Học thuật, Ý thức, Hồ sơ, Vận hành mở việc đầu | ô lọc Hạng mục, bấm thẳng việc muốn làm |
| Lớp | "i / n", Việc tiếp › | giữ, đi trong nhóm của việc vừa bấm |
| Lớp | số trên tab, tô ô kỹ năng quá hạn | giữ |
| HV | bấm dòng hoặc nút mở khung việc | bấm cả dòng |
| HV | nút Xem ở việc người khác | bấm dòng, với vai còn thấy việc đó |
| HV | GV bộ môn xem việc PH của TVV ở khối này | xem ở tuyến và tab Ý thức & Phối hợp |
| HV | Mở Case ở dòng Case còn mở | cột Case của bảng kỹ năng |
| HV | Bàn giao, Bàn giao môn, Đọc bàn giao ở dải | bấm thẻ đầu khối |
| HV | Đổi ngày, Huỷ quyết định, Hoàn tác, Không thi, Chọn bước tiếp, Kết quả đã đổi, Nhận xét cuối | giữ |
| HV | số cạnh tab Vi phạm đếm cả đã xử lý chờ | chỉ đếm Cần xử lý |
| Khung việc | không có | "Việc khác với HV này", bấm đổi việc tại chỗ, có Quay lại |
