# PR3 cham-han (#2692) · ô L / R lưới điểm FT — khớp / khác

Nguồn: ảnh chủ SP 06/12 ① (`00-de-bai-chu-sp.md`) — ô "✓ 5.0 · 17/40" tràn cột. Không đổi bố cục, không mockup mới.
Ảnh cặp (MB FT 101, GV id 7, `/test/lich?classId=3`; seed không có UB FT 27): scratchpad PTA `anh-pr3/truoc-*` · `sau-*` (1440 tối · 1280 tối · 375 sáng dạng bảng).

## Truy vết

| Yêu cầu | Thành phần web | Ảnh | Kết quả |
|---|---|---|---|
| Ô L / R không tràn (ngoài panel) | `rongKn` LuoiFT 96 → 132 | sau-375-sang-bang | KHỚP |
| Ô L / R không tràn ở Lịch Test 1280 / 1440 | `data-cot` ở `<col>` (Bang) + CSS `.lt-luoi` ≥ 1280 L / R 132 | sau-1280-toi · sau-1440-toi | KHỚP |
| Thẳng cột với bảng lớp phía trên | cột tên 256 / cột cuối 180 giữ nguyên | sau-1440-toi | GIỮ |
| Lưới trong panel việc (80 px) · 375 dạng thẻ | không đổi | truoc/sau-375 | GIỮ |

## [XM] để sau (không do PR)
- 1024–1279: Lịch Test vẫn chia đều cột điểm → ô L / R còn chật (không đủ chỗ cho 132).
- 375 dạng bảng ("Mở lưới đủ các cột"): cột tên dính 230 px chỉ chừa ~100 px → ô L 105 px phải cuộn ngang mới thấy trọn.

## Thao tác TRƯỚC → SAU
Không đổi thao tác (chỉ bề rộng cột); bấm ô mở nhập điểm như cũ.
