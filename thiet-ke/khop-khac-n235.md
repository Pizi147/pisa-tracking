# N235 · Chuông (PR-D) — khớp / khác

Luật: `plan.md` dòng `| N235 `. Mockup: `thiet-ke/v40/v40.html?k=c1…c7, mc1…mc3` (chủ SP duyệt 16/12). Kế hoạch: `docs/superpowers/specs/2026-12-16-n234-bao-cao-ph-chuong/02-ke-hoach-pr.md` PR-D.
Ảnh cặp (không commit): `cap-c1-1440 … cap-c7-1440`, `cap-mc1-375 … cap-mc3-375` (trái mockup, phải web, tối). Web chụp bằng dữ liệu demo (Admin = user 1, GV = user 7).

## Truy vết khung → thành phần → ảnh
| Khung | Thành phần | Web | Ảnh | Kết quả |
|---|---|---|---|---|
| c1, mc1 | "(n)" tab trình duyệt + số chuông = tin mới từ lần mở trước | `Header.tsx` `soMoi` ← `/my-work` `tinMoi.moi`; `datSoTab` | cap-c1, cap-mc1 | KHỚP (tab trình duyệt không có trong ảnh web — kiểm bằng `document.title`, bấm thử) |
| c2, mc2 | Mở chuông → số về 0, ghi giờ mở (một câu) | `Header.tsx` effect mở hộp → POST `/notifications/xem-chuong` | cap-c2, cap-mc2 | KHỚP |
| c2 | Tin chưa đọc nền sáng + chấm, chữ việc đậm 700 | `.tbc-dong.chua` | cap-c2 | KHỚP |
| c2 | Hộp 480 (Xem tất cả 520) · toàn màn 375 | `.tbc-hop` | cap-c2, cap-c6, cap-mc2 | KHỚP |
| c2–c6 | 3 tab Tất cả · Đang theo dõi (số chưa đọc) · Đã đánh dấu | `HangTab` (`.tbc-tabs`) | cap-c2…c6 | KHỚP |
| c2–c4 | Nút đánh dấu mỗi tin, bấm lại bỏ, tin đã đánh dấu biểu tượng đặc | `.tbc-dd[aria-pressed]` | cap-c2, cap-c4 | KHÁC nhỏ: gợi ý khi rê = `title` của trình duyệt, không bóng chữ vẽ riêng |
| c3 | Tab Đang theo dõi: không cắt 6 tin | `hien` | cap-c3 | KHỚP |
| c4 | Tab Đã đánh dấu; bỏ đánh dấu → tin rời tab | `ddDoi` | cap-c4 | KHỚP |
| c5, mc3 | Rỗng: biểu tượng + "Chưa đánh dấu tin nào" + một câu | `.tbc-rong-dd` | cap-c5, cap-mc3 | KHỚP |
| c6 | Xem tất cả cùng 3 tab, ‹ về hộp gọn | `xemTatCa` | cap-c6 | KHỚP |
| c7 | Đã xem hết → nền thường, ✓ ẩn, đánh dấu còn | `docHet` | cap-c7 | KHỚP |
| mc2 | 375: 3 tab chia đều cao 44; ✓ + đánh dấu xếp dọc, mỗi nút 44 | CSS `@media (max-width: 639px)` | cap-mc2 | KHỚP |

GIỮ: ✓ từng tin, "Đã xem hết" + Hoàn tác, gom vi phạm / tin vắng "⌄", bấm tin mở việc, gợi ý bật đẩy, Nhắc việc góc trái (số riêng).
BỎ: không.

Tỷ lệ: 11 / 12 KHỚP, 1 KHÁC nhỏ (≥ 90 %).

## Thao tác TRƯỚC → SAU
| Vai | Thao tác | TRƯỚC (main) | SAU |
|---|---|---|---|
| Mọi vai | Số chuông + "(n)" tab trình duyệt | số tin chưa đọc | số tin mới từ lần mở chuông trước; mở chuông → 0 (mọi tab trình duyệt ở lần `/my-work` kế) |
| Mọi vai | Lọc tin | không | 3 tab; Đang theo dõi = tin việc mình đã giao / đang theo dõi (bảng chốt C1) |
| Mọi vai | Giữ tin để xem sau | không | nút đánh dấu mỗi tin (cả tin vắng và tin trong nhóm vi phạm mở ra); tab Đã đánh dấu ≤ 200 tin |
| Mọi vai | ✓ · Đã xem hết · Hoàn tác · Xem tất cả · bấm tin | có | giữ nguyên |

## Ghi chú
- Số đầu hộp vẫn là số chưa đọc (như nay). Số tab Đang theo dõi đếm từ bản Tất cả đã tải (cờ `theo_doi`) — 0 request thêm.
- Nhóm "n vi phạm mới" không có nút đánh dấu chung; mở "⌄" thì từng tin có nút.
- [XM] (chép vào `plan.md` Việc để sau 16/12): bình luận việc tay gửi người phụ trách vào Đang theo dõi; tin đánh dấu vẫn bị xoá khi đối tượng bị xoá.
