# Bàn giao phần 43a-1: đầu Hồ sơ HV

Nhánh `claude/dot-43a-1-dau-ho-so`, nền `b8485aa6c`. Phiếu `43a-ho-so-hv.md` Việc 1 đến 4; Việc 5 đến 8 là 43a-2, chưa làm. Khung `thiet-ke/v75` màn 6. Khung → web và bảng thao tác: `khop-khac-43a-1.md`.

## Đã làm
- **Dữ liệu (Việc 1):** hồ sơ HV trả thêm GVCN và GV từng môn (`thongTin.gv`), các lớp trước cùng lộ trình (`lopTruoc`), nhãn Mới vào (`moiVao`), lớp để Quay lại (`viewer.lopVe`).
- **Quay lại (Việc 2):** nút đầu trang luôn về lớp; ‹ n/N › đứng ngay sau tên; bỏ menu "Các bước" ở Hồ sơ HV.
- **Thẻ đầu (Việc 3):** hàng người Lớp · TVV | GVCN và GV từng môn, người thiếu ghi "Chưa có"; ba nhóm Điểm | SOS và PA | Ý thức. Bấm "MT1 · W2 SEP" mở phiếu MT, bấm SOS mở tuyến, bấm PA mở hộp nhỏ rồi mở Case, bấm Ý thức sang tab.
- **Hai tab (Việc 4):** "Ý thức & Phối hợp" tách thành "Ý thức - Vi phạm" và "Tình hình học tập - SOS" (`?tab=tinh-hinh`); link cũ `tab=y-thuc&sub=phoi-hop | tinh-hinh` mở đúng tab, nơi tạo link không sửa. Số chờ lên thẳng tab, đọc từ `/y-thuc` trang đã nạp (`soTabYThuc`). Thẻ Phối hợp SOS lên đầu tab, cuối thẻ có thanh gập "SOS các đợt trước · n" (`sosTruocCua`, `BangSosCu`), bấm dòng mở tuyến của đợt đó, chưa có tuyến thì mở phiếu MT. BPXL: Học thuật · Phối hợp SOS. `hanh-trinh` vẫn về Học thuật.
- Máy chủ gửi thêm `truot` ở từng MT của hồ sơ HV (kỹ năng dưới kỳ vọng, cùng công thức Hồ sơ Lớp), 0 câu SQL.

## Khác phiếu
| Phiếu | Làm | Lý do |
|---|---|---|
| Hàm Quay lại ở `web/lib` | `dichVe` ở `shared/domain/quayLai.ts` | máy chủ kiểm được hàm thuần |
| Lớp trước tính theo ngày thi hành | Theo `tuan_bat_dau` nằm giữa đầu và cuối lộ trình | cùng mốc với dải chuyển lớp |
| `doc` chỉ tắt với BPXL | Theo đúng cửa đọc phiếu bàn giao | không có nút mở ra 403 |
| "Chưa có bậc" luôn hiện khi HV chưa có bậc | Có vi phạm chờ thì chỉ ghi "3 chờ xử lý" | đủ chỗ một hàng ở 1440 và 1280 |
| Phần tình hình "tính khi mở tab" | Tính ngay từ tuyến có sẵn trong `/y-thuc` | số không nhảy khi mở tab; so trên 105 HV mẫu, bằng đúng cách đếm cũ |
| Nội dung hai phần giữ nguyên | Đổi thứ tự: Phối hợp SOS trước, Tình hình học tập sau | theo khung |
| Không nhắc khung "Ý thức · HV" ở Báo cáo PH | Hai phần thành tab ngay trong khung đó | tab con cũ đã bỏ, giữ thao tác |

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
10. Lượt SOS cũ đã xong chỉ còn ở thanh "SOS các đợt trước"; danh sách phía trên giữ lượt mới nhất và lượt cũ chưa xong. Dòng cũ từng ghi "Kết quả: …" của TVV, nay bấm vào tuyến mới thấy.
11. Thanh lấy MT của lộ trình đang xem. Lượt SOS của lộ trình khác vẫn nằm ở danh sách phía trên như trước.
12. Khung ghi "SOS cũ", cột Kết quả "Còn SOS 1"; web ghi "SOS các đợt trước" theo phiếu và dùng đúng các cột của Hồ sơ Lớp (Overall, Kỳ vọng, So với đợt trước).
13. Bảng Tình hình học tập và nút Hỏi / Báo tình hình giữ như nay; khung vẽ dạng bảng có cột và một nút "+ Tình hình".

## Để bấm thử cuối
- Quay lại: vào hồ sơ từ Công việc, từ link mở thẳng, GV lớp cũ. Nút lùi của trình duyệt vẫn về Công việc.
- Phiếu MT ở hồ sơ: sửa một điểm, đóng, số Overall và SOS đổi theo.
- Hộp PA: bấm một dòng khi đang ở tab Học thuật và khi ở tab khác.
- GV bộ môn, TVV, BPXL bấm từng ô của ba nhóm.
- Hai tab: bấm chuông Phối hợp, việc Trao đổi với PH, link lớp → HV: mở đúng tab. Đổi HV bằng ‹ › giữ tab đang xem.
- "SOS các đợt trước": HV có từ hai đợt cũ trở lên; đợt có tuyến và đợt chưa có tuyến.
- Báo cáo PH, khung "Ý thức · HV" mở từ dòng tham khảo: hai tab trong khung (mới kiểm kiểu, chưa bấm).

## Đã kiểm
- `prDot43a1.tests.ts`: 43a1-1 đến 43a1-4d, viết đỏ trước rồi sửa.
- Chạy lẻ `sosV3`, `prYt4` có 14 phép đỏ; main sạch `e29cd1948` chạy cùng bộ cũng đỏ đúng 14 phép đó (cần dữ liệu của các tệp chạy trước).
- Bấm app dữ liệu mẫu (Head, GVCN, GV, TVV, BPXL): link cũ, đổi tab, tải lại trang, mở tuyến đợt cũ bằng chuột và bàn phím, `mo=xu-ly`. Không lỗi mạng, không tràn ngang ở 1440 và 1280, tối và sáng.
- Máy kiểm: 26a báo nhầm (viền focus chung ở `index.css`); còn lại là mức nên xem, có từ trước.
- CHƯA: `npm run check` đầy đủ, đang chờ lượt.
