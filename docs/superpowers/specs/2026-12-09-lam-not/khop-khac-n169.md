# khop-khac — PR N169 (band tiêu chí + band Writing làm tròn xuống, chủ SP 08/12 tối)

Không đổi giao diện (chỉ số band xem trước / lưu) → không ảnh cặp.

## Thao tác TRƯỚC → SAU
| Chỗ | Trước | Sau |
|---|---|---|
| Hộp nhập điểm W1 / W2 / S: band xem trước | trung bình 4 tiêu chí làm tròn gần nhất (6 6 6 7 → 6.5) | làm tròn xuống (6 6 6 7 → 6) — `bandTieuChi` |
| `saveScore` / nhập lô: band lưu | như trên | như trên, cùng hàm |
| Ô lưu trước N169: sửa ghi chú / ngày / dán lại y nguyên | band tính lại mỗi lần lưu | band đã lưu giữ nguyên; chỉ đổi tiêu chí mới tính theo luật mới |
| Tiêu chí 0–9 số nguyên | có (P1 24/10) | giữ |
| Band Writing (W1 + W2 × 2) / 3 — lưới, hồ sơ, hộp nhập điểm, W đầu vào | làm tròn gần nhất (6 · 6.5 → 6.5) | làm tròn xuống (→ 6) — `bandWriting`; tính KHI ĐỌC nên W / Overall / mức SOS của điểm đã lưu hiện theo luật mới (chủ SP "Có, đổi cả cũ") |
| Overall 4 kỹ năng, kyThi | làm tròn gần nhất | giữ |

## Ghi chú / [XM]
- Band Writing: chủ SP chốt "Có, đổi cả cũ"; PTA gộp nhánh -w vào PR này. Bản chép mig (02/12, chỉ đọc): 844 lượt đủ W1 + W2 → 239 đổi W, 33 đổi Overall, 36 đổi mức SOS (Mock FT, đều tăng; 22 đã chốt).
- Case đã tạo giữ `sos_level` cũ (không tự đổi). Lượt Mock có W đổi khi tròn xuống: migrate CHỤP W1 / W2 lúc deploy (`KHOA_N169`); lượt còn đúng giá trị đã chụp → Phối hợp + Case SOS xét theo W tròn cũ (`ketQuaWCu`, PTA chốt, chủ SP "Đúng, không sinh"; rà #2772: mốc theo giá trị, không theo `entered_at`); 22 lượt đã chốt 10/10 → 01/12 trên bản chép; hồ sơ vẫn mức mới; nhập W khác → luật mới.
- W đầu vào lưu lúc nhập: bản thật chưa có W1 / W2 đầu vào (F09 chưa deploy) → không có dữ liệu cũ phải đổi.
- Ô cũ có tổng tiêu chí lẻ (vd 6 6 6 7, band lưu 6.5): mở hộp nhập điểm thì band xem trước hiện 6 (luật mới), band đã lưu vẫn 6.5 tới khi đổi tiêu chí. Để vậy: ít ô, sửa tiêu chí là khớp.
