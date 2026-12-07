# PTA Plan — trạng thái hiện tại (GHI ĐÈ, không nối; ≤ 80 dòng)

> Đọc ĐẦU TIÊN sau mỗi lần compact / session planning mới (plan.md 1.3c). Cập nhật ở mỗi mốc: giao việc · PR mở / merge · chủ SP quyết · đổi hàng check.
> Không chép lại luật (ở plan.md 1.6) — chỉ con trỏ + việc đang dở. Đọc tệp lớn theo bảng "Tra nhanh", không đọc cả tệp.

Cập nhật: 07/12 khuya · main `62cff5ab7` · #2683 #2689 #2691 #2692 đã merge · ④ đang làm PR vá (không thêm ⓘ mới — L15)

## Tra nhanh (grep / đoạn — đừng đọc cả tệp)
| Cần | Lệnh |
|---|---|
| Luật nghiệp vụ một mã N… | `grep -n "^| N140 " plan.md` (đổi số) |
| Mọi luật đợt này | `grep -n "^| N14[0-9] " plan.md` |
| Khối đợt đang chạy (mục 4) | `grep -n "RÀ SOÁT 06/12" plan.md` rồi đọc ~40 dòng |
| Việc để sau / backlog | `grep -n "Việc để sau\|\[XM\]" plan.md` |
| Đề bài + spec đợt | `ls docs/superpowers/specs/2026-12-06-ra-soat/` |
| Bàn giao session code | `docs/superpowers/specs/2026-12-06-ra-soat/ban-giao-<tên>.md` |
| Khối cũ 27/10 → 08/11 | `grep -n "<từ khoá>" docs/pta/luu-tru-plan-muc4-den-0811.md` |
| PR mở / CI | `gh pr list` · `gh pr checks <số>` |
| Session con | `list_sessions {"linked": true}` |

## YÊU CẦU 07/12 + CHUYỂN GIAO LMS (N149, N150), ưu tiên
Tracking chỉ sửa lỗi + điều cần cho chạy tốt. Còn lại là luật LMS: `docs/chuyen-giao-lms/luat-cong-viec.md`. Khối plan.md: `grep -n "YÊU CẦU 07/12" plan.md`.
Gói: T1 ① cham-han (Uông Bí, xếp tên hồ sơ lớp, ẩn PH, tương phản hạn, kiểm N134) · T2 ④ sau PR vá (Case L50–L54) · T3 ⑥ PR-D sau PR-C (hoàn thành tại chỗ, Quay lại việc chính, dòng con, dòng tuyến) · T4 session mới `bam-thu-tuyen`.
Hỏi chủ SP: L34 thao tác khác sinh việc · L33 "cuối tuần" = CN · L01a bảng người giao / theo dõi.

## Đợt đang chạy
RÀ SOÁT 06/12 — đề bài `docs/superpowers/specs/2026-12-06-ra-soat/00-de-bai-chu-sp.md` · luật N140–N148 (plan.md 1.6) · khối mục 4 "RÀ SOÁT 06/12".

## ĐỔI TÀI KHOẢN 07/12 tối — session con CŨ dừng; PTA mới tiếp
Mọi session con được nhắn commit + push + mở PR NHÁP + cập nhật `ban-giao-<tên>.md`. PTA mới: `gh pr list` (kể cả draft) + đọc bàn giao; session cũ không còn thì mở session code MỚI (Opus 5.5 high) cho từng nhánh, đọc bàn giao rồi làm tiếp.

| Việc | Nhánh / PR | Đang ở | Bước tiếp |
|---|---|---|---|
| ① PR3 cột L/R (ảnh ①) | #2692 | MERGE 07/12 khuya | → gói T1 |
| ② PR2 Admin chuyển lớp (N143) | nhánh wl-quyen PR2 (PR nháp) | code xong | chờ ③ PR2 merge → rebase → check |
| ③ PR2 menu dòng HV (F14) · PR3 Case hồ sơ HV (ảnh ②) | `claude/chuong-menu-fad24a` | PR2 check chạy 17:13 | PR2: đọc kết quả, rà, chủ SP duyệt ảnh · PR3: check → ảnh |
| ④ N140 A1 #2683 + A2 #2689 (base = A1) | `claude/trach-nhiem-case-*` | A1 rà đạt, giữ tới A2 · A2 check đạt 35ce9a2de; PTA rà high 07/12 ra 8 lỗi (4 important: PA Bổ trợ người nghỉ mồ côi · veLaiNguoiCu chạy mọi lần lưu vai · quyền chọn thay theo lớp cũ · hộp Dừng hẳn nêu PA — đã sửa) | 8 lỗi ĐÃ SỬA 4f06a69dc (test nhóm đạt) → check đủ → rà lại → ảnh A4 → chủ SP duyệt → merge A1 rồi A2 (đổi base sang main trước) |
| ⑥ v34 Công việc (N141/N142) | `claude/code-v34-cv-ee916c` | PR-A máy chủ xong (test lẻ đạt) · PR-B Đã hoàn thành đang làm | check PR-A → merge · PR-B → PR-C giao diện + ảnh |
| ⑦ F09 điểm đầu vào (N144) | `claude/diem-dau-vao-c26b72` | PR1 máy chủ + migrate xong (thử bản chép đạt) | check PR1 → merge · PR2 giao diện + ảnh. PTA đã chốt: lớp thường L·R·Grammar·S; form W1·W2; Excel giữ W + thêm W1/W2/Grammar |
| ⑧ F15 headCua (N74) | `claude/viec-lo-trinh-74591a` 29325396e | code xong, VM-17 đỏ→xanh | check → merge (máy chủ, tự merge). Báo chủ SP: MB về Ánh, CP về "Văn Phòng CP" (dữ liệu gán vai) |
| ⑨ sửa quyền L1–L6 | `claude/sua-quyen-l1-l6` | code + phép kiểm xong | check → `/security-review` → merge |
| ⑤ mockup v34 | #2675 merge | xong, archived | — |

- [XM] Việc để sau (④ báo): HV tạm dừng ở lớp CN khác → caseDetail (LOP_CUA_CASE chỉ lớp active + students.branch_id) 403 cho Head CN mới dù nút Nhận Case đúng quyền — PR riêng sau A2, ghi vào plan.md Việc để sau.

## PTA mới tiếp quản (07/12 tối)
- Đã push mọi nhánh chưa push: `menu-dong-hv`, `case-ho-so-hv`, `claude/v34-nguoi-may-chu` (PR-A), `claude/v34-da-xong-may-chu` (PR-B), `claude/diem-dau-vao-c26b72` (PR1), `claude/diem-dau-vao-pr2`.
- ③ PR2 check 17:13 ĐẠT ở `acad04c06` (EXIT 0, 6717 + tốc độ 93, kiem-*); sau đó thêm `60b8c7aea` → session mới merge main, mở PR, gửi ảnh.
- Session code MỚI (session con của PTA, xin lượt check qua "parent"): `diem-dau-vao` ⑦ · `chuong-menu` ③ · `code-v34` ⑥ · `trach-nhiem-case` ④ · `cham-han` ①. ⑧ ⑨ PTA tự chạy check + merge. ② chờ ③ PR2 merge.
- Force-push bị chặn (auto mode) → cập nhật nhánh bằng merge `origin/main`, không rebase.

## Hàng check (cả máy MỘT check)
③ PR2 (đạt, #2700 chờ chủ SP duyệt ảnh) → ⑧ (#2690 MERGE) → ⑨ (/security-review sạch, chờ check sau lượt ảnh ①) → ④ ngắn → ⑥ PR-A → ⑦ PR1 → ① PR3 → ③ PR3 → ② PR2

## Chờ chủ SP
- (tuỳ) Nới phép kiểm YT4 để nhãn "Thư cảnh cáo" thay "Thư WL".

## Đợt 2 (chưa giao)
Đã giao 07/12 (⑥–⑨). ⑤ mockup đã archive.

## Compact (chủ SP duyệt 07/12)
Cửa sổ tự compact `autoCompactWindow` 300000 (chủ SP 07/12 nâng từ 200000; .claude/settings.json) · PreCompact in `.claude/compact/giu-gi.md` · SessionStart "compact" in `.claude/compact/sau-compact.md`.

## Bài học phiên này (đã vào memory)
merge KHÔNG `--delete-branch` · mockup mới soát luật mới hơn nền · không nút Huỷ sửa / không đóng ô sau lưu.
