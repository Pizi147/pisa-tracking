# khop-khac — PR N169 (band tiêu chí làm tròn xuống, chủ SP 08/12 tối)

Không đổi giao diện (chỉ số band xem trước / lưu) → không ảnh cặp.

## Thao tác TRƯỚC → SAU
| Chỗ | Trước | Sau |
|---|---|---|
| Hộp nhập điểm W1 / W2 / S: band xem trước | trung bình 4 tiêu chí làm tròn gần nhất (6 6 6 7 → 6.5) | làm tròn xuống (6 6 6 7 → 6) — `bandTieuChi` |
| `saveScore` / nhập lô: band lưu | như trên | như trên, cùng hàm |
| Ô lưu trước N169: sửa ghi chú / ngày / dán lại y nguyên | band tính lại mỗi lần lưu | band đã lưu giữ nguyên; chỉ đổi tiêu chí mới tính theo luật mới |
| Tiêu chí 0–9 số nguyên | có (P1 24/10) | giữ |
| Overall 4 kỹ năng, kyThi | làm tròn gần nhất | giữ |

## Ghi chú / [XM]
- Band Writing gộp (W1 + W2 × 2) / 3: chờ chủ SP (PTA hỏi). Commit sẵn trên nhánh `claude/don-nho-lam-tron-w` (bandWriting + xem trước web + chụp lại ảnh DL-2). Hàm tính KHI ĐỌC → nhận thì W / Overall / SOS của điểm cũ hiện theo luật mới.
- Ô cũ có tổng tiêu chí lẻ (vd 6 6 6 7, band lưu 6.5): mở hộp nhập điểm thì band xem trước hiện 6 (luật mới), band đã lưu vẫn 6.5 tới khi đổi tiêu chí. Để vậy: ít ô, sửa tiêu chí là khớp.
