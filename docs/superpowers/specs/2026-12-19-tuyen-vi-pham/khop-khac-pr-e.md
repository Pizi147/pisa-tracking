# PR-E · Một panel cho lần xử lý vi phạm (N280 ④.4, N289, N295 ④, N298 ⑤, N300, N303, N305 ④): khớp / khác

Khung `thiet-ke/v44/` E1 E2 E3 E5. Kế hoạch: `ke-hoach-pr-e.md` (PTA duyệt 20/12). Theo N299: lúc code mở từng màn vừa sửa một lần trên bản chép; agent bấm một lượt cuối đợt 2. Không migrate, không đường API mới.

## 1. Khung → thành phần

| Khung | Phần | Tệp | Kết quả |
|---|---|---|---|
| E1 | Lần đã xong: khối đầu, Mô tả, Vi phạm, Đã xử lý (bậc, tệp, Thu hồi…), Tuyến, + Việc con, Bình luận, Nhật ký | `XuLyDaXong` | KHỚP |
| E2 | Chờ Head: khối đầu "Chờ Head duyệt", "Đề xuất" có hạn trả lời + Rút đề xuất | `XuLyDaXong` | KHỚP |
| E3 | Đã thu hồi: ai, ngày, lý do, nút Khôi phục | `XuLyDaXong`, `khoiPhucLan` | KHỚP |
| E5 | Người chỉ xem: đọc đủ, không nút sửa, không "+ Việc con" | `XuLyDaXong` | KHỚP |
| E1 | Khối "Đã thực hiện · Sửa · Ngày · Người" | – | BỎ (N289); ngày hoặc người khác lúc lưu thì có một dòng ở Nhật ký |
| – | E4 / C10 | – | Ngoài phạm vi PR-E |

## 2. Thao tác TRƯỚC → SAU

| Thao tác | Trước | Sau |
|---|---|---|
| Mở một lần xử lý (hồ sơ HV, hồ sơ lớp, Công việc, Tuyến, chuông, link cũ `mo=da-thuc-hien&xl=`) | Hai panel khác nhau, tuỳ chỗ bấm | Một panel `XuLyDaXong` |
| Sửa Mô tả | Nút Sửa, rồi Lưu | Bấm thẳng ô, lưu ngay, "✓ Đã lưu · Hoàn tác" |
| Sửa vi phạm của lần | Nút "Sửa vi phạm" mở danh sách tích | "Bỏ" ở từng dòng, "Thêm vi phạm" ở đầu khối; đều có Hoàn tác. Còn 1 vi phạm thật thì ẩn "Bỏ" |
| Thêm mục mới vào lần chưa hoàn tất (N303) | Chỉ lần chờ Head / đã duyệt, chỉ vi phạm chưa quyết | Mọi lần chưa hoàn tất; thêm được cả vi phạm đã ghi nhận và nhắc nhở. Tích sẵn vi phạm chưa quyết và nhắc nhở |
| Lần có đề xuất đổi bậc đang chờ Head | Bấm rồi mới báo lỗi | Ẩn Thêm / Bỏ ở lần cũ |
| Thu hồi… | Có ở panel cũ | Giữ: lý do ≥ 8 ký tự, "Nhờ TVV báo lại PH", Hoàn tác |
| Rút đề xuất | Có | Giữ, có hộp hỏi |
| Khôi phục | Chỉ trong panel | Panel và ngay dòng "Đã thu hồi" ở hồ sơ HV, hồ sơ lớp; có Hoàn tác |
| Câu hỏi khi đã có lần sau | "vẫn huỷ quyết định thu hồi? · Vẫn huỷ" | "vẫn khôi phục? · Vẫn khôi phục" (khớp tên nút) |
| Bậc đang chờ Head | Chữ "Đề xuất … · chờ Head" | Badge viền đứt "Dự kiến RP2" |
| Kết quả họp | Không có ở Lịch sử vi phạm | "Đã họp dd/mm/yy: …" ngay dòng của lần |
| Việc "Xếp lịch họp" ở Công việc | Gửi tên bậc cho cả BPXL | Không có tên bậc; "Ghi kết quả họp" giữ nhãn bậc |
| Sửa Ngày / Người thực hiện | Có | BỎ (N289: máy ghi) |
| Rút yêu cầu thu hồi | Có | BỎ (N125: thu hồi áp ngay, bản chép còn 0 yêu cầu chờ) |
| "Thôi" ở form Xử lý | Có | BỎ (N305 ④); Đóng vẫn giữ nháp |

## 3. Phép kiểm cũ đổi theo

| Tệp | Đổi |
|---|---|
| `panelUx3`, `prN273b`, `prN278y`, `prRa20b`, `prRa2511Sua`, `prRa49`, `prRa50`, `prS3Chu`, `suaLoiNong` | Đọc `XuLyDaXong` / `khoiPhucLan` thay `XemXuLyPanel` |
| `pr6cPanelAp`, `thanhPhanChung` | Danh sách panel bớt `XemXuLyPanel`; chữ "Đã thực hiện", "Thôi" đã bỏ |

Ngoài ghi chú ở `panelUx3` và phép kiểm PRE-9, không còn nơi nào nhắc `XemXuLyPanel`.

## 4. Bảng K19

PRE-1 … PRE-8 hỏng trên máy chủ cũ, đạt sau khi sửa. PRE-9 soát tệp web.

| Ý | Trả lời | Phép kiểm |
|---|---|---|
| Ai khôi phục được từ dòng Lịch sử | GVCN, Head, QT. GV bộ môn, TVV không có nút, gọi thẳng 403. Đường khôi phục và Hoàn tác là đường có sẵn (phép kiểm `prN273b`, `prN282`) | PRE-6 |
| Hai người cùng thêm | Còn đủ cả hai; luôn còn ít nhất 1 vi phạm thật | PRE-1 |
| Nhắc nhở đã rút, mục của HV khác, của lộ trình cũ | Bị chặn, không nằm trong danh sách thêm | PRE-2 |
| Hoàn tác "thêm vào lần" | Mục về đúng trạng thái trước, chỉ gỡ mục vừa thêm | PRE-3 |
| TVV đã báo PH nhưng chưa họp | Thêm được; TVV nhận một việc bổ sung, Hoàn tác thì việc đó đóng | PRE-4 |
| Lần chờ Head | Thêm được, bậc giữ, Head duyệt thì mục mới đi theo; lần cũ đang có đề xuất đổi bậc vẫn khoá | PRE-5 |
| BPXL có biết bậc không | Không, ở mọi trường của việc Xếp lịch họp; không đọc được kết quả họp ở Lịch sử | PRE-7 |
| Đường `…/vi-pham` | Nhận `them` / `bo` / `hoanTac`; `violationIds` vẫn như cũ | PRE-8 |
| Web còn hai panel không | Không; khối thêm ẩn khi khoá đổi bậc | PRE-9 |
