# khop-khac — PR N168 ②③ (lý do = hộp nổi, chủ SP 08/12 tối)

Không mockup: dùng hộp có sẵn `ConfirmDialog` (ui/Drawer.tsx). ① PanelMeeting không đụng (S9). Không đổi máy chủ.
Ảnh trước | sau cả màn 1440 + 375 (không commit, gửi PTA) chụp khi máy rảnh.

## Thao tác TRƯỚC → SAU
| Thao tác | Trước | Sau | Lý do |
|---|---|---|---|
| Panel Trao đổi với PH · ⋯ › Bỏ việc… | khối chọn lý do hiện giữa thân panel (dưới Bối cảnh), phải cuộn tìm; form Kết quả ẩn đi | hộp nổi giữa màn "Bỏ việc · chọn lý do": chip lý do, "Khác" → ô Ghi rõ; nút "Bỏ việc này" mờ khi chưa đủ (rê chuột nói lý do); form Kết quả giữ nguyên phía sau | N168 |
| Bỏ việc: Enter / Esc | không | Enter ở ô Ghi rõ = lưu; Esc / nền / ✕ / Ở lại đóng — đã gõ Ghi rõ thì hỏi "Bỏ chữ đang gõ?" | N168 |
| Bỏ việc: sau lưu | toast Hoàn tác | giữ | — |
| Panel Công việc (vận hành) · ⋯ › Dừng việc… | khối "Cập nhật tiến độ" mở ở CUỐI thân panel (sau Kết quả, tệp), trạng thái chọn sẵn = hiện tại | hộp nổi giữa màn "Dừng việc": trạng thái chọn sẵn **Dừng hẳn** (việc đang Tạm ngưng giữ Tạm ngưng), ô Lý do · Cần ai hỗ trợ · Ngày xem lại · Cập nhật như cũ; nút Lưu đỏ khi Dừng hẳn | N168 |
| Dừng việc: Enter / Esc | không | Enter ở ô Lý do = lưu (ô chọn người / ngày / Cập nhật không bắt Enter); Esc đóng — có chữ thì hỏi | N168 |
| Dừng việc: các trạng thái khác (Chưa bắt đầu / Đang xử lý / Hoàn thành) | có | giữ trong hộp | không bớt thao tác (đường đưa việc Tạm ngưng cũ về Đang xử lý) |
| Dừng hẳn việc chính còn việc con mở | máy chủ hỏi một câu (`canXacNhan`) | giữ (hộp chung z cao hơn) | — |

## [XM] cho PTA
- PTA ghi "Dừng hẳn / Tạm ngưng chọn trong hộp": Tạm ngưng vẫn CHỈ hiện khi việc đang Tạm ngưng (CV-M2, N100 bỏ Tạm ngưng cho việc mới) — em không mở lại. Các chip trạng thái khác giữ để không mất đường về Đang xử lý.
