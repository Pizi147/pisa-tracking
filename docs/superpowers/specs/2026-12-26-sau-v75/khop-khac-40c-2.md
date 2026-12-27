# Khớp, khác: 40c-2, Lịch thi và khung Nhập KQ

Khung duyệt: `thiet-ke/v75` màn 1, Lịch thi và khung Thi thật (`y/c-1-ds.css`). Ảnh ở scratchpad của phiên, không commit: `cap-*` là cặp khung | web nền sáng; `lich-*`, `w11-*` là web 1440 và 1280, sáng và tối.

## 1. Theo vai
| Vai | Ảnh | Kết quả |
|---|---|---|
| GVCN | `cap-lich-gvcn`, `cap-lotrinh`, `cap-ketthuc`, `w11-*` | KHỚP; khác ở các dòng dưới |
| TVV | `lich-tvv`, `cv-26-thi_that`, `cv-23-buoc_tiep` | KHỚP; mở từ Công việc có thêm Phụ trách, Mô tả, Tuyến của khung việc |
| Head | `lich-ql`, `luu-*` | KHỚP |
| GV bộ môn | `lich-gvbm` | KHỚP: chỉ xem, không Nhập KQ |
| BPXL | `lich-bpxl` | KHỚP: chỉ lịch, không điểm |
| GĐCN, CX, Admin | chưa chụp riêng | cùng thành phần; quyền kiểm bằng API |

## 2. Khung → thành phần
| Khung | Thành phần web | Kết quả |
|---|---|---|
| Bảng theo tháng, đầu tháng có số chờ KQ, chưa chốt ngày | `GocLichThi` | KHỚP; nút mở 26 px có khung như 40c-1 |
| Tám cột, ô bấm để sửa | `HangLichThi`, `.lt-o` | KHỚP |
| Dòng mở: MT gần nhất, Case, Lịch sử thi, GVCN, TVV | `HangLichThi` | KHỚP; cột "Bước" của Case là "Phương án" |
| Hàng lọc | `GocLichThi` | KHÁC: giữ Fast Track / Lớp thường, khoảng hai tháng |
| Đầu khung Thi thật | `PanelSauThi` | KHÁC: tên HV ở dòng hai như mọi panel, không có nơi thi |
| Ngày thi, bốn điểm, Overall, Không thi | `PanelSauThi`, `.tt-bon` | KHỚP; Overall đỏ khi chưa đạt |
| Bảng điểm + Tệp | – | BỎ: chưa có chỗ lưu |
| Ba nút hướng, gợi ý | `.tt-huong` | KHỚP |
| Lộ trình mới, Học tiếp, Kết thúc | `PanelSauThi`, `oThiThat.tsx` | KHỚP; thêm Ghi chú ở Học tiếp, Kết thúc |
| Giao việc | `OGiaoViec` | KHÁC: việc chỉ hiện khi tích |
| Nút "Lưu, giao n việc" | chân `PanelSauThi` | KHỚP; bấm mở hộp xác nhận 5 giây |

## 3. Thao tác TRƯỚC → SAU
| Trước | Sau | |
|---|---|---|
| Lịch thi một bảng | Mỗi tháng một bảng, thu mở được | ĐỔI |
| Bấm lịch thi mở hộp dưới dòng, gõ ngày / tháng và nơi thi | Sửa ngay tại từng ô | ĐỔI |
| + Ghi chú ở dòng mở | Bấm ô Ghi chú | ĐỔI |
| Tìm, Mọi lớp, TVV, Tháng thi, Xuất Excel, cột Lọc | Như cũ | GIỮ |
| Không thi ở dòng Lịch thi | Như cũ | GIỮ |
| Lịch sử thi | Hiện sẵn ở dòng mở; một lần chốt là một dòng | ĐỔI |
| Hoàn tác từng lần sửa lịch thi | Như cũ, thêm trả lại tuần dự kiến | GIỮ |
| Nhập điểm rồi mới chọn được bước tiếp | Chọn cùng lúc, một nút Lưu | ĐỔI |
| Lộ trình mới mở khung riêng | Form ngay trong khung | ĐỔI |
| Môn học, Số MT, Thi tiếp | Luôn hiện | ĐỔI |
| "Khi lưu, web sẽ" và dải căn cứ | Bỏ; việc và người nhận ở ô Giao việc | ĐỔI |
| Tuần dạy, Lịch sử, Ghi chú, Huỷ sửa, Đổi, Hoàn tác | Như cũ | GIỮ |
| Lưu xong khung tự đóng | Khung ở lại, "✓ Đã lưu · Hoàn tác" | ĐỔI |
| Học tiếp, Kết thúc không giao việc từ khung | Có ô Giao việc | THÊM |
| GVCN chỉ xem bước tiếp | GVCN chọn được | ĐỔI theo N499 ② |

## 4. Máy đo
- `do-thang-cot.mjs` HEP=1 ở 1280, 1440, 1920, mọi màn Danh sách: 0 lỗi, 0 ô đè, sau khi miễn Lịch thi (bàn giao, [XM] 18). Đo riêng chữ: Nơi thi, Lịch thi, Ghi chú thẳng một mép ở cả ba cỡ.
- `kiem.mjs --tu 1280 --bo 63,19` trên bốn tệp khung Nhập KQ: ba chỗ "phải sửa" đều là "không thấy :focus-visible", báo nhầm vì viền nằm ở `index.css`. Lịch thi: ba chỗ, báo nhầm hoặc có từ trước.
