# PTA Plan — trạng thái hiện tại (GHI ĐÈ, không nối; ≤ 80 dòng)

> Đọc ĐẦU TIÊN sau mỗi lần compact / session planning mới (plan.md 1.3c). Cập nhật ở mỗi mốc: giao việc · PR mở / merge · chủ SP quyết · đổi hàng check.
> Không chép lại luật (ở plan.md 1.6) — chỉ con trỏ + việc đang dở. Đọc tệp lớn theo bảng "Tra nhanh", không đọc cả tệp.

Cập nhật: 10/12 chiều — đợt SAU DEPLOY (đề bài `docs/superpowers/specs/2026-12-10-sau-deploy/de-bai.md`, luật N184–N193).
Đã merge 10/12: #2853 N184 · #2854 N185+N186 · #2855 N188 · #2856 N189+N192 · #2857 N187+N190. Deploy lần trước: 10/12 01:47 DB `pisatracking-261210`.

## Tra nhanh (grep / đoạn — đừng đọc cả tệp)
| Cần | Lệnh |
|---|---|
| Nhật ký deploy lần này | `grep -n "ĐÃ DEPLOY 10/12" plan.md` (đọc 3 dòng) |
| Cách deploy | `DEPLOY_2026-10.md` 15 dòng đầu + memory `cach-deploy` |
| Luật một mã | `grep -n "^| N182 \|^| N183 \|^| N157 " plan.md` (đổi số) |
| Lời chủ SP gần nhất | `grep -n "Chủ SP 09/12" plan.md` |
| Việc để sau | `grep -n "Việc để sau (09/12" plan.md` — ngoài 375 (chủ SP bỏ) đã làm hết |
| Tiến độ trên lớp (mới) | `server/src/classes/tienDoLop.ts` · `web/src/modules/classes/TienDoLop.tsx` · mockup `thiet-ke/v37/` |
| Đợt vừa xong | `docs/superpowers/specs/2026-12-09-lam-not/` (khop-khac-*) |
| PR / CI | `gh pr list` |

## Việc đang dở
- #2858 N191 (bước tiếp đổi được sau thi thật): chủ SP duyệt, chỉ bắt cân chỉnh 3 nút Kết thúc · Học tiếp · Lộ trình mới → session "N188 ô soạn" (local_9f52622f…, worktree bold-maxwell-92be46) đang sửa; xong gửi ảnh mới, chờ "Merge #2858".
- N193 (TVV báo PH chuyển lớp gộp): hiện trạng đã chụp (đã gộp theo lớp cũ × người phụ trách); đề xuất gộp theo LỚP MỚI + tuần vào — chờ chủ SP quyết.
- Session "PR N184/N185/N186" (local_bdb4c7dd…) xong hết PR; auto mode chặn archive → chủ SP tự archive.
- pisa-lms (Phong: Task + TVV) — memory `chuyen-giao-lms`, `lms-*`; "Tracking - LMS Plan" là việc riêng, KHÔNG archive.

## Ghi chép PTA
- Sửa plan.md: script Python UTF-8; TRƯỚC merge `git diff --cached --numstat` (đổi hàng nghìn dòng = hỏng CRLF → dừng).
- Merge PR session con: cần chủ SP nói "Merge #…" / duyệt ảnh (auto mode chặn nếu không).
- Cả máy một `npm run check` một lúc khi chủ SP ở máy; thư mục chính thiếu gói → `npm ci`.
