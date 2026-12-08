# khop-khac — PR 1 vi phạm (N158 · L61 máy chủ + gỡ "Đã xem")

PR 1 chỉ đổi luật máy chủ + gỡ nút "Đã xem"; bố cục mới (khối vi phạm, Khôi phục, nhóm "Đã vào lịch sử") để PR 2 theo mockup v35. Không có ảnh mockup | web: ảnh trước | sau (không commit, gửi PTA).

## Ảnh trước | sau (GVCN Trần Ngọc Hà, MB FT 101, 1440 tối)
- `cap-1-the-lop.png` — thẻ Ý thức lớp: nút "Đã xem · n" ở dòng em biến mất, còn "Xác nhận xử lý".
- `cap-2-ho-so-hv.png` — hồ sơ HV (Nguyễn Minh An) khối "Ý thức đang chờ": bỏ "Đã xem · 1".
- `cap-3-chon-nhieu.png` — Chọn nhiều 3 em chỉ có vi phạm Mới: "Xác nhận xử lý · 0" (tắt) → "· 3" (luật lô mới). Nút "Đã xem" ở thanh chọn đã không còn trên main; PR gỡ mã chết phía sau (ClassYThucCard `ghiNhanLo`, LoYThucPanel việc `ghi-nhan`).

## Thao tác TRƯỚC → SAU
| Thao tác | Trước | Sau | Lý do |
|---|---|---|---|
| Đã xem (dòng em ở thẻ lớp, hồ sơ HV) | có | BỎ | L61 (chủ SP): bỏ Đã xem; vi phạm bị một lần xử lý bỏ ra vào Lịch sử sau 14 ngày |
| Đã xem theo lô (API `lo/ghi-nhan`, panel lô `ghi-nhan`) | API + mã còn, không có nút | BỎ | cùng lý do |
| Bỏ xem / Hoàn tác Đã xem | có | BỎ | không còn Đã xem |
| Xác nhận xử lý (một em / lô) | chỉ em có vi phạm bắt buộc mới vào lô | em chỉ có vi phạm Mới cũng vào lô | luật xử lý cả cụm |
| Khôi phục vi phạm từ Lịch sử + Hoàn tác 60 s | — | API mới (nút ở PR 2) | PTA 09/12 điểm 4 |
| Xử lý, Sửa, Trả lại, Báo PH | có | giữ | — |

## [XM]
- Câu (b): việc chính vi phạm chỉ sinh khi đủ ngưỡng, dưới ngưỡng chỉ chuông — chủ SP 08/12 đã chốt (XM-B3), đúng hiện hành.
- Đã sửa ở N159: vi phạm ghi lúc panel Xử lý đang mở không còn bị tính "bỏ ra" (web gửi mốc mở panel `moLuc`).

## N174 (PR riêng, chồng N159) — rà PTA 09/12
- Mô tả lập sẵn không lặp: tên cắt từ mô tả (dữ liệu cũ, "…") → dòng chỉ hiện mô tả MỘT lần; mô tả = tên → không đuôi "— …"; vi phạm chỉ nhắc không ghi "lần thứ"; dữ liệu cũ ngắn nhiều dòng → mô tả rỗng; chữ cũ có `*` / `_` lẻ giữ nguyên.
- [XM] ⓘ trong panel (L15) ở ảnh N174 đều có TỪ TRƯỚC, N174 không vẽ: "Bậc xử lý ⓘ" (CV-6, panel Xử lý — PR 2 vi phạm `claude/vi-pham-ui-b` đã bỏ) · "Xong 2/3 ⓘ" (khối Tuyến `TuyenViec`, dùng chung mọi việc) → S4 dọn ở PR L15.
