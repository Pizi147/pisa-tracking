# PTA Plan — trạng thái hiện tại (GHI ĐÈ, không nối; ≤ 80 dòng)

> Đọc ĐẦU TIÊN sau mỗi lần compact / session planning mới (plan.md 1.3c). Cập nhật ở mỗi mốc: giao việc · PR mở / merge · chủ SP quyết · đổi hàng check.
> Không chép lại luật (ở plan.md 1.6) — chỉ con trỏ + việc đang dở. Đọc tệp lớn theo bảng "Tra nhanh", không đọc cả tệp.

Cập nhật: 10/12 ~02:00 — **ĐÃ DEPLOY 10/12 01:47**, DB `pisatracking-261210` (main 05da954f2, tới #2849). Chủ SP: "chạy khá ổn định, mọi thứ khá ok".
Đợt LÀM NỐT xong hết: 0 PR mở, 0 session con. DB cũ `pisatracking-261202` giữ tới ~17/12 rồi chủ SP xoá.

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

## Việc tiếp (chờ chủ SP giao)
- Theo dõi lỗi sau deploy (chủ SP gửi ảnh).
- pisa-lms (Phong: Task + TVV) — memory `chuyen-giao-lms`, `lms-*`; không push / deploy / migrate, gói gửi PO.
- Đã dọn 10/12 (session PTA Plan mới): 0 worktree phụ, xoá nhánh đã merge, pisa-mig chỉ còn `mig.sqlite`, npm cache + scratchpad cũ + Temp > 3 ngày. C trống 54 → 56 GB, D 95 → 99 GB. Session "PTA Plan" cũ (local_2f2b0098) app giữ → chủ SP tự archive. "Tracking - LMS Plan" là việc riêng, KHÔNG archive (đã unarchive).

## Ghi chép PTA
- Sửa plan.md: script Python UTF-8; TRƯỚC merge `git diff --cached --numstat` (đổi hàng nghìn dòng = hỏng CRLF → dừng).
- Merge PR session con: cần chủ SP nói "Merge #…" / duyệt ảnh (auto mode chặn nếu không).
- Cả máy một `npm run check` một lúc khi chủ SP ở máy; thư mục chính thiếu gói → `npm ci`.
