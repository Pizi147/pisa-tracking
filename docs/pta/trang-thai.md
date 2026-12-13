# PTA Plan — trạng thái hiện tại (GHI ĐÈ, không nối; ≤ 80 dòng)

> Đọc ĐẦU TIÊN sau mỗi lần compact / session planning mới (plan.md 1.3c). Cập nhật ở mỗi mốc: giao việc · PR mở / merge · chủ SP quyết · đổi hàng check.
> Không chép lại luật (ở plan.md 1.6) — chỉ con trỏ + việc đang dở. Đọc tệp lớn theo bảng "Tra nhanh", không đọc cả tệp.

Cập nhật: 14/12 — chủ SP DUYỆT khuôn N219 (việc chưa tới hạn ở lại GV cũ hết) + "cái nào song song cứ giao". Đã giao 5 session song song: `n219-a1` (N213a + N215 + dọn) · `n219-a2` (Case/PA theo khuôn + thay #2882) · `n219-a4` (thi thật theo lần thi N216 + hạn Học tiếp) · `tb3-nhac-viec` (luồng B) · `n218-sos-cn` (luồng C). Prompt: `docs/superpowers/specs/2026-12-13-n219-ra-soat-cong-viec/02-prompt-n219.md` (A) + `00-ke-hoach.md` mục 6 (B, C). A3 sau A2 merge · A5 sau cùng. Deploy gần nhất 11/12 DB `pisatracking-261211`. ĐÃ MERGE chưa deploy: #2878 #2879 #2881 #2883 #2885 #2886.

## Tra nhanh (grep / đoạn — đừng đọc cả tệp)
| Cần | Lệnh |
|---|---|
| Nhật ký deploy lần này | `grep -n "ĐÃ DEPLOY 11/12" plan.md` (đọc 3 dòng) |
| Cách deploy | `DEPLOY_2026-10.md` 15 dòng đầu + memory `cach-deploy` |
| Luật một mã | `grep -n "^| N182 \|^| N183 \|^| N157 " plan.md` (đổi số) |
| Lời chủ SP gần nhất | `grep -n "^| N19[0-9] " plan.md` |
| Việc để sau | `grep -n "Việc để sau (13/12" plan.md` (đã xếp vào đợt 13/12) |
| Tiến độ trên lớp (mới) | `server/src/classes/tienDoLop.ts` · `web/src/modules/classes/TienDoLop.tsx` · mockup `thiet-ke/v37/` |
| Đợt vừa xong | `docs/superpowers/specs/2026-12-09-lam-not/` (khop-khac-*) |
| PR / CI | `gh pr list` |

## Việc đang dở — tiếp tục ở tài khoản mới (mở session LOCAL mới trong ĐÚNG worktree, đọc khop-khac / ban-giao của nó trước)
| PR | Worktree (.claude/worktrees/) · nhánh | Trạng thái | Việc tiếp |
|---|---|---|---|
| #2881 mockup Nhắc việc (N209/N211) | — | ĐÃ MERGE 13/12 (chủ SP duyệt), session archive | Giao PR-TB3 code nút + hộp + pop-up + chuông theo `thiet-ke/2026-12-12-nhac-viec/` SAU khi TB2 #2886 merge |
| #2885 N204 A2 tuần MT gốc | — | ĐÃ MERGE 13/12 (check 7002), session archive | — |
| #2886 TB2 phân loại tin (N209) | — | ĐÃ MERGE 13/12 (check đạt 6998); luật cũ L43/L44/L44a/LG-11/K5-16 đã ghi "Thay bởi N209" | Giao PR-TB3 code Nhắc việc theo mockup #2881 |
| #2882 N207/N208 người làm việc Case | n207-nguoi-lam-viec-a70c21 (không ghi vào) | Nháp, sẽ ĐÓNG khi PR A2 mở | `n219-a2` lấy nhánh, bỏ ① + `prN207`, giữ ② + N208 |
| #2883 N204 C + N212 | — | ĐÃ MERGE 13/12 (check 7004 + kiểm sau rebase 506) | Giao PR D (N206 Q1–Q7) — nay mở được; 3 [XM] ở Việc để sau 13/12 |

- ĐỢT 13/12: 5 session song song (trên). Hàng check: xếp lượt theo thứ tự session nhắn "sẵn sàng check", cả máy MỘT check. Merge A theo thứ tự A1 → A2 → A4 (cùng sửa `luatLoTrinh.ts` khác đoạn). A2 mở PR mới "thay #2882" → PTA đóng #2882. PTA chạy `/code-review high` cho A2, A4; `/security-review` cho C.
- Hàng check: trống lúc giao (14/12). Session cũ ở tài khoản cũ (không nhắn được): A 74415bbc · C ad99d2a5 · tb-may-chu ee87837c · tb-mockup b40b8b4d · n207 19fa966a.
- Không đẩy sang cloud: check cần bản chép thật `D:\Github\pisa-mig\mig.sqlite`, Playwright + phông cục bộ; WIP chưa commit nằm trên đĩa.
- Thiết kế thông báo: `docs/superpowers/specs/2026-12-11-thong-bao-nhac-viec-design.md`. N206 Q6: dọn 128 Case thiếu mô tả > 14 ngày lúc deploy.
- ~18/12: xoá DB Turso `pisatracking-261210` — chủ SP tự làm. Đợt tốc độ tiếp: chờ log Netlify 24h sau deploy.
- pisa-lms (Phong: Task + TVV) — memory `chuyen-giao-lms`, `lms-*`; "Tracking - LMS Plan" là việc riêng, KHÔNG archive.

## Ghi chép PTA
- Sửa plan.md: script Python UTF-8; TRƯỚC merge `git diff --cached --numstat` (đổi hàng nghìn dòng = hỏng CRLF → dừng).
- Merge PR session con: cần chủ SP nói "Merge #…" / duyệt ảnh (auto mode chặn nếu không).
- Cả máy một `npm run check` một lúc khi chủ SP ở máy; thư mục chính thiếu gói → `npm ci`.
