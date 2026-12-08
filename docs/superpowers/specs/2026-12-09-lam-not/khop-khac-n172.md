# khop-khac — N172 Báo cáo PH: xem cũng theo form + lịch sử

Chủ SP 08/12: "việc mà xem báo cáo PH ấy thì vẫn theo form như là làm nhé… chỉ là những người không hợp lý thì không được sửa, và vẫn cần phải có phần lịch sử". Không đổi bố cục: dùng lại panel viết (`PanelVietBc`) và khuôn Lịch sử (`LichSuGap` · `CacTruong`) → không mockup (plan.md 1.3b, PTA chốt).

Ảnh trước (main) | sau (PR), không commit, gửi PTA (lớp MB FT 101, em Nguyễn Minh An; 1440 = phần Chung, 375 = phần Reading vì 375 chỉ mở được phần còn thiếu / nháp):
- `cap-bc-gv-viet-{1440,375}.png` — GV viết (GVCN Trần Ngọc Hà): form như cũ + mục Lịch sử dưới form.
- `cap-bc-gv-khac-{1440,375}.png` — GV khác (GVBM Phạm Thu Trang): panel đọc (bảng chữ, "Lần sửa cuối") → cùng form khoá + Lịch sử. `bc-gv-khac-dau-{1440,375}.png`: đầu panel, dòng lý do khoá.
- `cap-bc-tvv-{1440,375}.png` — TVV (Phan Mai): như GV khác.

## Thao tác TRƯỚC → SAU
| Thao tác | Trước | Sau | Lý do |
|---|---|---|---|
| Người không viết được bấm ô Báo cáo PH | panel đọc riêng (`PanelDocBc`: Tiêu chí "n chưa chọn", chữ, Lần sửa cuối) | cùng form như người viết, mọi ô khoá (`fieldset disabled`, ô chữ chỉ đọc) + một dòng "Chỉ GV phụ trách hoặc Head viết được báo cáo này." | N172 |
| Xem mức từng tiêu chí | chỉ đếm "n tiêu chí chưa chọn" | thấy đúng mức đã chọn trên thang | N172 (form như làm) |
| Đi em trước / sau, chọn em trong danh sách | không có (đọc từng ô) | có (như người viết) | cùng form |
| Lần sửa cuối | một dòng "người · ngày · đủ/nháp" | mục **Lịch sử** gập (mọi lần sửa: lúc · người · trước → sau), nạp khi mở | N172 "vẫn cần lịch sử" |
| Người viết: Lịch sử | không có | mục Lịch sử dưới form (cùng cột), đọc lại khi vừa lưu | N172 |
| Việc Báo cáo PH của người khác (KC-2 #2551) | câu chặn | form khoá + lý do | giữ KC-2, đồng bộ |
| Lưu, Cả n tiêu chí, Bạn đã ghi / Chèn, Sửa điểm, quy chế (người không viết) | — (panel đọc không có) | ẩn; chân panel chỉ Đóng | không sửa được |
| Mọi thao tác của người viết (Lưu · HV tiếp, Đặt nhanh, Hoàn tác, Xuất…) | có | giữ nguyên | — |

## Máy chủ
- Bảng mới `bao_cao_ph_ls` (migrate `prN172`, chỉ THÊM bảng + chỉ mục, chạy lặp không làm gì). Ghi khi Lưu (gộp lần lưu liên tiếp của cùng người < 10 phút; lưu y hệt không ghi), Đặt nhanh / Hoàn tác (một câu nhiều dòng trong giao dịch).
- `GET /classes/:id/bao-cao-ph/lich-su?dot=&phan=&em=` — quyền như mở panel phần; em phải có ghi danh ở lớp.
- Nối bảng mới vào xoá HV, xoá tài khoản (người sửa → NULL), xoá lớp trống, dời mã đợt khi đổi mốc lớp.

## Tốc độ + compute
- Danh sách / mở panel: 0 request, 0 câu thêm. Lịch sử chỉ gọi khi bấm mở (11 câu, trần 16).
- PUT một ô: 12 → 14 câu (+1 đọc bài cũ + dòng lịch sử cuối, +1 ghi lịch sử). Đặt nhanh: 14 → 17 câu.

## [XM] / để sau
- Panel người viết: bỏ nút ⓘ quy chế ở đầu (có từ trước, trái L15 — PTA giao sửa trong PR này). Câu quy chế vào "?" Hướng dẫn (`ghiQuyCheMo`: "?" nổi cạnh panel ≥ 640 px, "?" thanh trên ở 375). Ảnh `cap-bc-gv-viet-{1440,375}.png` chụp lại.
- Rà code (high): đã sửa — lưu một hàng đọc + ghi lịch sử + ghi bài trong MỘT giao dịch (`tx`). Chưa sửa: cửa sổ gộp 10 phút trượt theo lần lưu cuối; dời mốc lớp chuyển cả lịch sử khi bài cũ ở lại mã cũ (UPDATE OR IGNORE); LIMIT 100 dòng/ô — đều hiếm, chưa sửa.
