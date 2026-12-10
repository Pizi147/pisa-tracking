# N197 — Khớp / khác: gõ "@" trong Bình luận để nhắc người

Màn: Bình luận ở mọi panel việc (mockup v38 đã duyệt — không đổi bố cục; thêm danh sách gợi ý theo mẫu `oc-ds` sẵn có).

## Thao tác TRƯỚC → SAU

| Thao tác | Trước | Sau |
|---|---|---|
| Viết / trả lời / sửa bình luận | Có | Giữ, thêm gõ "@" để nhắc |
| Gõ "@" + chữ | Chữ thường | Danh sách người (tên · vai), ↑↓ Enter chọn, Esc đóng, bấm chọn |
| Chọn người | — | Chèn **@Tên** đậm vào ô |
| Gửi có nhắc | — | Người được nhắc chưa theo dõi → tự thêm theo dõi (vai "được nhắc"), dòng "Đã thêm … vào theo dõi · Hoàn tác" |
| Hoàn tác | — | Bỏ người vừa thêm khỏi theo dõi (toast xác nhận) |
| Chuông | Bình luận mới cho người theo dõi | + người được nhắc nhận chuông, mở đúng việc |

Không mất thao tác nào.

## Quyết định / giới hạn (ghi để PTA biết)
- Danh sách "@" của Case / SOS: người liên quan (phụ trách, người giữ việc, người đã bình luận) + TVV và GV đang dạy lớp của em, lọc còn người xem được việc → `/nguoi` tốn hơn 3 câu (trần 10 trong `tocDoDuong.ts`). Danh sách rỗng ghi "Chưa có người khác xem được việc này".
- security-review: người chưa xem được việc chỉ vào Theo dõi khi qua cùng luật chọn người theo dõi (`kiemNguoiNhanLo`: có vai nhận việc ở chi nhánh). Ai viết bình luận cũng tag được (đề bài mục 4).
- Nhật ký ghi "Thêm theo dõi · {tên}" do người viết; chưa có hậu tố "(nhắc trong bình luận)" vì `viec_giao_lan` không lưu nguồn.
- Chuông nhắc ở việc lẻ (van_hanh) luôn mở bằng `?theo-doi=`.
- Ô soạn chưa có `aria-activedescendant` (danh sách vẫn là listbox, phím ↑↓ chạy).
- Migration: cột `nhac TEXT` ở bảng bình luận (`migratePrN197`) — chưa áp DB thật.

## Ảnh (không commit)
- TVV: `n197-sau-1440-chen.jpg`, `n197-sau-1440-gui.jpg`, `n197-sau-375-ds.jpg`.
- GV theo dõi nhắc người chưa xem được: `n197-sau-1440-gv-nhac.jpg`; người được nhắc mở việc: `n197-sau-1440-duoc-nhac-xem.jpg`.
- Case: `n197-sau-1440-case.jpg`, `n197-sau-375-case.jpg`.
