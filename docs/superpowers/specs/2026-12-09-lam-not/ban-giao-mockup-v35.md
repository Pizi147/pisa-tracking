# Bàn giao · session mockup-v35 (Opus 5.5 · high)

Nhánh `claude/mockup-v35-9cf9cc` · worktree `.claude/worktrees/mockup-v35-9cf9cc` · báo PTA Plan.

## Bộ B — Panel vi phạm (N158 · L60–L62) — XONG, chờ duyệt
- Tệp: `thiet-ke/v35/vi-pham.html` · `v35-vi-pham.js` · `v35.css` · ghi chú `thiet-ke/v35/vi-pham-ghi-chu.md` (luồng, bảng ý → chỗ vẽ, thao tác trước → sau, XM-B1..B3).
- 27 khung (1440 · 1280 · 375 · sáng; rỗng / lỗi / tải / đang lưu / đã lưu / lỗi lưu / chỉ đọc / Head duyệt / TVV trả lại).
- Ảnh cả màn (không commit): scratchpad `anh-b/*.png`; chụp bằng `chup-v35.mjs` (Playwright trong scratchpad).

## Bộ A — v35 Công việc (S4) — ĐANG rà
- Tệp: `thiet-ke/v35/cong-viec.html` · `v35-cong-viec.js` · `v35.css` (phần "Công việc (bộ A)") · ghi chú `thiet-ke/v35/cong-viec-ghi-chu.md` (luồng, bảng ý → chỗ vẽ, trước → sau, XM-A1..A3).
- 42 khung (lọc / đầu trang · hoàn thành tại chỗ · panel · mở lại 5 khung · tuyến S3 · Lưu trữ gộp · 375 · sáng). Ảnh: scratchpad `anh-a/*.png`.
- Nhánh A tách từ nhánh B lúc commit; PR A base = nhánh B, đổi base sang main sau khi #2752 merge.
- Kế tiếp: critique hai agent → sửa P0/P1 → chụp lại → commit + PR A → nhắn PTA.

### Critique bộ B (impeccable, hai agent)
- A (rà thiết kế): 28/40 lần đầu → đã sửa mọi P1/P2: dòng danh sách + phụ đề đổi ngay sau lưu (một nguồn) · "Không xử lý" thay "Chờ xử lý" cho dòng bỏ ra · Head có Lịch sử vi phạm + khối đề xuất gộp sát nút duyệt · "Lịch sử vi phạm" / "Ghi chú xử lý" (bỏ trùng tên) · bỏ "Mở việc chính" ở việc con, 375 nút ‹ = về việc chính · bậc một hàng (WL2 kế tiếp · WL3 · RP1 · RP2 · Không nâng) · mã tuần thay khoảng ngày · bỏ "+ Việc con" ở việc con · việc Head duyệt xong ở lại cuối nhóm (L20).
- B (bộ dò): chỉ side-tab `.vp-r.bi-tra` là mới → đổi thành nền nhạt + nhãn; còn lại là nền v23–v30 đã duyệt hoặc khung mockup.
- Còn: không P0/P1.
