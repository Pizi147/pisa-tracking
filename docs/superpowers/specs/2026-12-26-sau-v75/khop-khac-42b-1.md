# Khớp, khác: 42b-1, Hồ sơ Lớp Fast Track

Khung duyệt: `thiet-ke/v75` màn 8 (`y/b-3-lop.js`, `b-3-lop.css`) và phiếu MT (`b-0-chung.js`). Ảnh ở scratchpad của phiên, không commit: `k-*` là khung, `t-*` là web trước, `fin-th-*` (Tổng hợp), `fin-mt-*` (Mock Test), `v5*` (phiếu) là web sau.

## 1. Theo vai

| Vai | Khung | Web sau | Kết quả |
|---|---|---|---|
| GVCN | `k-gvcn`, `k-test`, `k-test-phieu` | `fin-th-gvcn-*`, `fin-mt-gvcn-*`, `v5-gvcn-*` | KHỚP; thêm Chấm Test |
| GV bộ môn | `k-gv-test` | `fin-mt-gv-*`, `v5-gv` | KHỚP; môn mình đứng đầu |
| TVV | `k-tvv` | `fin-th-tvv-*`, `fin-mt-tvv-*` | KHỚP; thêm Thông tin lớp |
| Head | `k-head` | `fin-th-head-*`, `fin-mt-head-*`, `v5w-head-*` | KHỚP; thêm Chờ duyệt, Quá hạn, Xếp lịch |
| BPXL | `k-bpxl` | `fin-th-bpxl-*`, `fin-mt-bpxl-*`, `v5-bpxl` | KHỚP; "Việc tuỳ chỉnh" là nút có viền |
| Admin | `k-admin` | `fin-th-admin-*`, `fin-mt-admin-*` | KHỚP; ô chờ ghi "Chấm W1 ›" |

## 2. Khung → thành phần

| Khung | Thành phần web | Kết quả |
|---|---|---|
| Đầu lớp: người, bốn số, Thiếu điểm | `DauTrangLop` | KHỚP |
| Bốn cách xem, chip lọc cùng hàng | `TabHocVienLop`, `HangLocLop` | KHỚP; ở 1280 có vai xuống hàng hai khi thêm Chọn nhiều |
| Tổng hợp | `BangHoSoLop` | KHỚP; Kết quả theo kết luận máy chủ |
| Mock Test: cột, W1 · W2, ± kỳ vọng, "MT3 tuần này" | `BangMockTest` | KHỚP |
| MT cũ nền chìm, thẳng cột | `tr.mt-cu` | KHỚP |
| Ô chờ mờ, "Chấm ›" | `chuCho` | KHỚP |
| Chưa thi: "Chưa có MT", Đầu vào | `BangMockTest` | KHỚP |
| Mũi mở | `MuiTenMo` | KHÁC: nút có khung (`DESIGN.md` T6), khung vẽ mũi trần |
| Phiếu: tên · MT, lớp · Target, ‹ n/N ›, đợt, Overall, dòng kỹ năng | `PhieuMt`, `PanelPhieuMt` | KHỚP; W một dòng hai ô thay hai dòng; thêm mũi mở nhận xét và Case, ⋯, Chỉnh lịch, Lịch sử |

## 3. Thao tác TRƯỚC → SAU

| Trước | Sau | |
|---|---|---|
| Lưới "Điểm Mock Test của lớp" cuối trang | Nhập cả đợt ở Test; sửa từng số ở Mock Test | ĐỔI theo PTA câu ① |
| Nút Nhập điểm, ⋯ › Nhập điểm, link `?nhap-diem=` | Mở Test đúng lớp, đúng tuần | ĐỔI |
| Lớp thường: lưới điểm, Nhập điểm | Như cũ | GIỮ |
| L R W S, Overall ở Tổng hợp, xếp theo cột điểm | Ở Mock Test, xếp được | CHUYỂN |
| Rê điểm W, S xem tiêu chí | Như cũ, ở Mock Test | GIỮ |
| Bấm ô điểm mở tóm tắt kỹ năng | Bấm số là sửa hoặc xem; tóm tắt mở bằng mũi ở Tổng hợp | ĐỔI |
| "chưa chấm" bấm chấm bù | Như cũ | GIỮ |
| Bấm "MT3" sang Hồ sơ HV | Mở phiếu tại chỗ; tên HV sang Hồ sơ HV | ĐỔI |
| Trang `/mock-test/:id`, `?kn=` | Như cũ | GIỮ |
| Chỉnh lịch, Khôi phục, Xoá MT, Dịch, nhận xét GV phụ trách, Case, Lịch sử | Có ở cả trang và phiếu | GIỮ |
| Mở Case, + Case, Chọn nhiều, Chuyển lớp, ⋯ của HV | Như cũ ở Tổng hợp | GIỮ |
| HV cũ cuối bảng | Có ở cả hai bảng | GIỮ |
| Xuất Excel, Thông tin lớp, Đổi GV, Xếp lịch, Nhận lớp | Như cũ | GIỮ |

## 4. Máy đo
- `do-thang-cot.mjs` (HEP=1) ở 1280, 1440, 1920: Tổng hợp, Mock Test 0 ô đè, 0 tràn. Còn hai dòng theo khung: tiêu đề "Học viên" sát mép trong khi tên lùi sau mũi (34 px), "chờ GV Speaking" hai dòng. Tab Ý thức, Phân tích còn lỗi nhỏ có từ trước.
- `kiem.mjs --tu 1280 --bo 63,19` trên các tệp vừa sửa: các chỗ "phải sửa" đều báo nhầm hoặc có từ trước: viền focus đặt chung ở `index.css`; dòng bấm được đã có nút mở bên trong dùng bàn phím; "⚠" có từ trước.
