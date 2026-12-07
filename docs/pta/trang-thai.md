# PTA Plan — trạng thái hiện tại (GHI ĐÈ, không nối; ≤ 80 dòng)

> Đọc ĐẦU TIÊN sau mỗi lần compact / session planning mới (plan.md 1.3c). Cập nhật ở mỗi mốc: giao việc · PR mở / merge · chủ SP quyết · đổi hàng check.
> Không chép lại luật (ở plan.md 1.6) — chỉ con trỏ + việc đang dở. Đọc tệp lớn theo bảng "Tra nhanh", không đọc cả tệp.

Cập nhật: 07/12 sáng · main `688dc4f57`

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

## Đợt đang chạy
RÀ SOÁT 06/12 — đề bài `docs/superpowers/specs/2026-12-06-ra-soat/00-de-bai-chu-sp.md` · luật N140–N148 (plan.md 1.6) · khối mục 4 "RÀ SOÁT 06/12".

## Session con (Opus 5.5 high, worktree riêng, nhắn PTA Plan)
| Tên | id | Việc | Đang ở |
|---|---|---|---|
| ① cham-han | local_e359d5c7-bbf8-4672-a9f0-b6a9a8e90774 | N145 · N147 · ảnh ① lưới điểm | #2676 · #2678 merge (chủ SP duyệt 07/12) · PR3 cột L/R (ảnh) chờ lượt |
| ② wl-quyen | local_1728fcc9-f6bf-4340-8d51-1eff2db73cb6 | N146 · N143 | #2680 merge · PR2 Admin chuyển lớp chờ ③ menu-dong-hv merge |
| ③ chuong-menu | local_082a7ecf-719a-4fca-9368-f8e9ed9936f4 | N148 · F14 · ảnh ② Case | #2677 merge · PR2 menu-dong-hv + PR3 case-ho-so-hv chờ lượt (ảnh) |
| ④ trach-nhiem-case | local_eac4d106-7caa-4ceb-bc5b-f3c4a597d6a9 | N140 | A1 #2683 rà high 7 lỗi đã sửa, check đạt f2e4f886d, GIỮ tới A2 · A2 (nhánh claude/trach-nhiem-case-a2) đang check — cần `/security-review` · rồi A4 ảnh |
| ⑥ code-v34-cv | local_a0479cdb-29d4-43b6-ae7f-46a11c75d8c4 | N141 · N142 code v34 (XM-1/2/10) | thiết kế + code, xin lượt check |
| ⑦ diem-dau-vao | local_f4f70192-cfd6-4da7-8e00-3abc56156851 | F09 · N144 (migrate) | thiết kế → PTA rà → code |
| ⑧ viec-lo-trinh | local_525e20df-3da6-494a-84c0-ebe91d9f31dc | F15 · B2 | tái hiện → PTA rà → code |
| ⑨ ma-tran-quyen (Sonnet, chỉ đọc) | local_f64150fd-4049-4034-b82c-01afe1affa2e | G | ma-tran-quyen.md → PR tài liệu |

## Hàng check (cả máy MỘT check — CLAUDE.md "Bộ nhớ khi chạy kiểm")
đang: ④ A2 → ③ PR2 menu-dong-hv → ① PR3 → ③ PR3 → ② PR2

## Chờ chủ SP
- (tuỳ) Nới phép kiểm YT4 để nhãn "Thư cảnh cáo" thay "Thư WL".

## Đợt 2 (chưa giao)
Đã giao 07/12 (⑥–⑨). ⑤ mockup đã archive.

## Compact (chủ SP duyệt 07/12)
Cửa sổ tự compact `autoCompactWindow` 300000 (chủ SP 07/12 nâng từ 200000; .claude/settings.json) · PreCompact in `.claude/compact/giu-gi.md` · SessionStart "compact" in `.claude/compact/sau-compact.md`.

## Bài học phiên này (đã vào memory)
merge KHÔNG `--delete-branch` · mockup mới soát luật mới hơn nền · không nút Huỷ sửa / không đóng ô sau lưu.
