# Khớp / khác — S9 PR 3 (`claude/s9-n157-pa`) · N157 "n / 3 PA đang chạy"

Ảnh (scratchpad, không commit): `truoc-n157-*` / `sau-n157-*` × 1440 / 1280 — panel Case có 2 và 3 PA đang chạy.

## Thao tác trước → sau
| Chỗ | Trước | Sau |
|---|---|---|
| Đầu khối Phương án (panel Case) | "Phương án · {số PA}" | + "{n} / 3 PA đang chạy" (khi 0 < n < 3; đủ 3 thì lý do tại nút đã ghi "Đủ 3 PA đang chạy" — không lặp) — cùng số máy chủ dùng để tắt nút |
| Nút "+ Thêm PA" khi đủ 3 | đã tắt + lý do tại nút (có sẵn trên main) | giữ nguyên |
| Máy chủ chặn PA thứ 4 | đã chặn (`recordIntervention`, `sosAuto`) + test prN157 | giữ; `caseDetail` thêm `paChay { n, toiDa }` (0 câu thêm — đếm trên danh sách PA đã nạp) |

Không mất thao tác nào.

## Ghi chú
- Ý 2 (hộp Lọc focus / Esc) và ý 3 (nút "Đang làm" dáng nút) của đề bài PR 3 đã nằm trong PR 2 (`claude/s9-gon-panel`) — không làm lại.
- Tốc độ + compute: 0 câu thêm.
