# Bàn giao · session mockup-v35 (Opus 5.5 · high)

Nhánh `claude/mockup-v35-9cf9cc` · worktree `.claude/worktrees/mockup-v35-9cf9cc` · báo PTA Plan.

## Bộ B — Panel vi phạm (N158 · L60–L62) — chờ duyệt; N159 đã vẽ (x1–x10, w8b)
- Tệp: `thiet-ke/v35/vi-pham.html` · `v35-vi-pham.js` · `v35.css` · ghi chú `thiet-ke/v35/vi-pham-ghi-chu.md` (luồng, bảng ý → chỗ vẽ, thao tác trước → sau, XM-B1..B3).
- 09/12: sửa XM-B1 (mốc = ngày lưu + 14) · Khôi phục → Chờ xử lý không mốc (v9b) · "?" đầu trang chung `v35-dau-trang.js` (L15) · N158 ②③ (v3b bắt buộc, v3c nhóm Đã vào Lịch sử) · XM-B2 đóng. Commit 138bb3849, đã nhắn PTA.
- Đã vẽ N159 (w8 sửa tại chỗ + Giữ nguyên có lý do · GVCN bị trả lại cả lần xử lý · lần đã xử lý có Sửa · TVV Báo PH bổ sung · 1 vi phạm mới đang chờ · lỗi "vừa được sửa").
- 09/12 (chủ SP 08/12 qua PTA): "Lịch sử" thay "Đã vào Lịch sử" · nhãn dòng gọn (chữ nhỏ + chấm, bỏ hộp) · luồng GV sửa vi phạm lẻ trong dòng (w8a, w8, w8b, w8d, w8c) · bắt buộc chỉ nguồn (b) · x8 hết lặp chữ + tab không đè số. Ghi chú mục 5.
- 30 khung (1440 · 1280 · 375 · sáng; rỗng / lỗi / tải / đang lưu / đã lưu / lỗi lưu / chỉ đọc / Head duyệt / TVV trả lại).
- Ảnh cả màn (không commit): scratchpad `anh-b/*.png`; chụp bằng `chup-v35.mjs` (Playwright trong scratchpad).

## Bộ A — v35 Công việc (S4) + N160 — chờ duyệt, PR #2754 (nhánh `claude/mockup-v35-a`)
- Tệp: `thiet-ke/v35/cong-viec.html` · `v35-cong-viec.js` · `v35.css` (phần "Công việc (bộ A)" + N160) · ghi chú `thiet-ke/v35/cong-viec-ghi-chu.md` (luồng, bảng ý → chỗ vẽ, trước → sau, XM-A1..A3, N160, bảng rà → sửa).
- 48 khung (lọc / đầu trang · hoàn thành tại chỗ · panel · mở lại · tuyến S3 · Lưu trữ gộp · 375 · N160 i1–i6 · sáng). Ảnh: scratchpad `anh-a/*.png`.
- Rà (critique 28/40 + Intent): đã sửa P0 d1–d6, P1 b1 / a4 / e2, các P2 (bảng mục 6 ghi chú). N160: GVCN chọn phối hợp, Xác nhận mới tạo việc con, bỏ hết = xong.
- Xếp chồng trên nhánh B (rebase lại sau mỗi lần B đổi); đổi base sang main sau khi #2752 merge.

### Critique bộ B (impeccable, hai agent)
- A (rà thiết kế): 28/40 lần đầu → đã sửa mọi P1/P2: dòng danh sách + phụ đề đổi ngay sau lưu (một nguồn) · "Không xử lý" thay "Chờ xử lý" cho dòng bỏ ra · Head có Lịch sử vi phạm + khối đề xuất gộp sát nút duyệt · "Lịch sử vi phạm" / "Ghi chú xử lý" (bỏ trùng tên) · bỏ "Mở việc chính" ở việc con, 375 nút ‹ = về việc chính · bậc một hàng (WL2 kế tiếp · WL3 · RP1 · RP2 · Không nâng) · mã tuần thay khoảng ngày · bỏ "+ Việc con" ở việc con · việc Head duyệt xong ở lại cuối nhóm (L20).
- B (bộ dò): chỉ side-tab `.vp-r.bi-tra` là mới → đổi thành nền nhạt + nhãn; còn lại là nền v23–v30 đã duyệt hoặc khung mockup.
- Còn: không P0/P1.
