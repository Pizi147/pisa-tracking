# Bàn giao phần 43a-1: đầu Hồ sơ HV

Nhánh `claude/dot-43a-1-dau-ho-so`, nền `b8485aa6c`. Phiếu `43a-ho-so-hv.md` Việc 1 đến 4; Việc 5 đến 8 là 43a-2, chưa làm. Khung `thiet-ke/v75` màn 6. Khung → web và bảng thao tác: `khop-khac-43a-1.md`.

## Đã làm
- **Dữ liệu (Việc 1):** hồ sơ HV trả thêm GVCN và GV từng môn (`thongTin.gv`), các lớp trước cùng lộ trình (`lopTruoc`), nhãn Mới vào (`moiVao`), lớp để Quay lại (`viewer.lopVe`).
- **Quay lại (Việc 2):** nút đầu trang luôn về lớp; ‹ n/N › đứng ngay sau tên; bỏ menu "Các bước" ở Hồ sơ HV.
- **Thẻ đầu (Việc 3):** hàng người Lớp · TVV | GVCN và GV từng môn, người thiếu ghi "Chưa có"; ba nhóm Điểm | SOS và PA | Ý thức. Bấm "MT1 · W2 SEP" mở phiếu MT, bấm SOS mở tuyến, bấm PA mở hộp nhỏ rồi mở Case, bấm Ý thức sang tab.
- **Hai tab (Việc 4):** chờ 42e vào main.

## Khác phiếu
| Phiếu | Làm | Lý do |
|---|---|---|
| Hàm Quay lại ở `web/lib` | `dichVe` ở `shared/domain/quayLai.ts` | máy chủ kiểm được hàm thuần |
| Lớp trước tính theo ngày thi hành | Theo `tuan_bat_dau` nằm giữa đầu và cuối lộ trình | cùng mốc với dải chuyển lớp |
| `doc` chỉ tắt với BPXL | Theo đúng cửa đọc phiếu bàn giao | không có nút mở ra 403 |
| "Chưa có bậc" luôn hiện khi HV chưa có bậc | Có vi phạm chờ thì chỉ ghi "3 chờ xử lý" | đủ chỗ một hàng ở 1440 và 1280 |

## [XM] cho PTA
1. Overall nhỏ lại, 52 px còn 21 px, đúng số đo khung v75 màn 6; nhờ vậy ba nhóm đứng một hàng.
2. "PA · n đang chạy" đếm cả PA chờ xác nhận (trạng thái `planned`), theo `dangChay` như phiếu ghi. HV vừa SOS sẽ thấy "5 đang chạy" khi cả năm còn chờ xác nhận.
3. MT mới nhất chưa đủ điểm để kết luận thì không vẽ ô SOS, không ghi "Không SOS".
4. Các môn chưa có GV gộp một dòng "Chưa có"; lớp chưa có GVCN có dòng GVCN "Chưa có".
5. HV không còn lớp nào người xem mở được: Quay lại về Danh sách học sinh, giữ bộ lọc.
6. Chip trạng thái (Thiếu thông tin, Lộ trình cũ…) dời ra sau ‹ n/N ›.
7. Ở 1280, HV có cả PA, bậc và vi phạm chờ thì nhóm Ý thức xuống hàng hai (khung cũng xuống như vậy).
8. Mã lớp trước ghi đủ "MB FT 104"; phiếu ví dụ "FT 21".
9. "Đọc bàn giao" và mã lớp trước mới nhất mở cùng một phiếu trong tháng đầu.

## Để bấm thử cuối
- Quay lại: vào hồ sơ từ Công việc, từ link mở thẳng, GV lớp cũ. Nút lùi của trình duyệt vẫn về Công việc.
- Phiếu MT ở hồ sơ: sửa một điểm, đóng, số Overall và SOS đổi theo.
- Hộp PA: bấm một dòng khi đang ở tab Học thuật và khi ở tab khác.
- GV bộ môn, TVV, BPXL bấm từng ô của ba nhóm.
