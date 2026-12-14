# N236 · Ô tick chỉ khi gộp được — khớp / khác (chủ SP 16/12)

Luật N236: ô tick chỉ hiện khi bấm được VÀ dẫn tới thao tác gộp còn làm được (≥ 2 đối tượng đủ điều kiện, chưa lưu). Đã lưu / hết / chỉ còn 1 /
không đủ điều kiện → KHÔNG ô (không ô xám). Không đổi bố cục (không mockup mới): chỉ ẩn ô theo mẫu sẵn có.

Ảnh cặp (không commit): `gv-1-mo`, `gv-2-tick3`, `gv-3-loi-mot-phan`, `gv-6-con-1`, `ql-1440`, `ql-7-xoa-case`, `ql-8-hoan-tac`, `gv-375-mo`.

## Thao tác TRƯỚC → SAU
| Chỗ | Tình huống | TRƯỚC (main) | SAU |
|---|---|---|---|
| Kết quả PA lô (`CaseLo`) | ≥ 2 HV ghi nhanh được | ô từng HV; HV "ghi riêng" có ô xám | ô ở HV ghi nhanh được; HV "ghi riêng" không ô, giữ chỗ (tên thẳng hàng) |
| Kết quả PA lô | HV đã lưu (✓) | ô xám cạnh ✓ | không ô |
| Kết quả PA lô | chỉ còn 1 HV ghi nhanh được (hoặc 0) | ô (1 bấm được + các ô xám), nút "Ghi nhanh · n" | cả cột ô ẩn, chữ "ghi riêng" ẩn theo (không còn lô) |
| Kết quả PA lô | đã tick rồi lưu riêng HV đó ở thân Case | nút vẫn đếm tick cũ ("Ghi nhanh HV đã chọn · 2" khi chỉ còn 1) | chỉ đếm tick còn hợp lệ; dưới 2 thì không nút |
| Kết quả PA lô | Case bị xoá giữa chừng (ảnh chủ SP) | 4 ô xám cạnh 4 ✓ | không ô |
| Kết quả PA lô | ghi nhanh lỗi một phần | HV lỗi giữ tick + lý do + "Thử lại · n HV" | giữ nguyên (form lô vẫn giữ HV lỗi kể cả khi chỉ còn 1) |
| Chuyển lớp nhiều em (`ChuyenLopPanel`) | em đã quyết định | ô xám cạnh "Đã quyết định chuyển lớp" | không ô, giữ chỗ |
| Xếp lịch MT (`NganXepLichMt`) | em "Không xếp được" | ô xám (lý do ở title) | không ô; lý do vẫn ở dòng |
| Xếp lịch MT | không em nào tick được | ô "Tất cả" xám | không ô "Tất cả" |
| Xếp lịch MT | đang tải xem trước | ô tạm tắt | giữ (tạm, vài giây) |

Không mất thao tác nào: mọi ô bị ẩn trước đây đều không bấm được.

## Chưa làm, chờ PTA chốt
- [XM] `CuoiKhoaLop`: em đã chốt → ô mờ + title "Đã chốt · không chọn được" (S4-GD, đề xuất 14 đã duyệt) — trái N236. Đề xuất bỏ ô (🔒 đã nói lý do).
- ĐỀ XUẤT `GopViPham`: chỉ 1 vi phạm mới → bỏ ô, giữ nút "Gộp vào lần này · 1".
- Ghi nhận (có sẵn từ trước, ngoài phạm vi): `CaseLo` xoá Case rồi Hoàn tác → HV vẫn ✓ (danh sách chốt lúc mở).
