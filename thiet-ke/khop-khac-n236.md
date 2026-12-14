# N236 · Ô tick chỉ khi gộp được — khớp / khác (chủ SP 16/12)

Luật N236: ô tick chỉ hiện khi bấm được VÀ dẫn tới thao tác gộp còn làm được (≥ 2 đối tượng đủ điều kiện, chưa lưu). Đã lưu / hết / chỉ còn 1 /
không đủ điều kiện → KHÔNG ô (không ô xám). Không đổi bố cục (không mockup mới): chỉ ẩn ô theo mẫu sẵn có.

Ảnh cặp (không commit): `gv-1-mo`, `gv-2-tick3`, `gv-3-loi-mot-phan`, `gv-6-con-1`, `ql-1440`, `ql-7-xoa-case`, `ql-8-hoan-tac`, `gv-375-mo`.

Bấm thử 5 panel (bản chép mig 11/12 đã migrate, ảnh cặp TRƯỚC main | SAU, 1440 + 375, không commit): `gop2`, `gop1`, `ck`, `kb-tat`, `kb-rong`, `mt-lan`, `mt-het`, `cl`.
Đếm ô (Playwright, cả 2 cỡ): Gộp 1 vi phạm 1 → 0 ô (≥ 2 vẫn 2) · Khai bậc lọc rỗng "Chọn tất cả" 1 → 0 · Xếp MT ca lẫn (6 không xếp được + 1) ô dòng 7 → 1;
lọc chip "Không xếp được" ô dòng 6 → 0, ô "Tất cả" 1 → 0 · Chuyển lớp 3 em (2 đã quyết, 1 lỗi) ô 3 → 1 · tên thẳng hàng ở mọi panel.
Cuối khoá: TRƯỚC = SAU trên dữ liệu thật (chỗ gọi đã ẩn ô em đã chốt từ trước; N236 chỉ bỏ nhánh ô mờ không còn đường tới).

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
| Kết quả PA lô | xoá Case một HV rồi Hoàn tác | HV vẫn ✓ (danh sách chốt lúc mở), thân Case mất | Hoàn tác → bỏ ✓, mở lại thân Case, làm tiếp được (dải "Đã xoá… Hoàn tác" chuyển lên `CaseLo`) |
| Gộp vi phạm (`GopViPham`) | chỉ 1 vi phạm mới | ô tick (bỏ tick thì nút tắt) | không ô; nút "Gộp vào lần này · 1" |
| Cuối khoá lớp (`CuoiKhoaLop`) | em QL không chọn được (đã chốt) | ô mờ + title "Đã chốt · không chọn được" (S4-GD đề xuất 14) | không ô, cột giữ chỗ; 🔒 đã chốt nói lý do (PTA chốt 16/12: N236 thắng) |
| Khai bậc lô (`KhaiBacLoPanel`) | lọc rỗng / mọi em khoá | ô "Chọn tất cả" xám | không ô; nút lọc giữ nguyên |

Không mất thao tác nào: mọi ô bị ẩn trước đây đều không bấm được.

## [XM]
- Sau Hoàn tác xoá Case, dòng gộp bên trái Công việc vẫn ghi "1 xong" ✓ (WorkList giữ việc vừa xong trong dòng gộp) — ngoài `CaseLo`, để Việc để sau.
