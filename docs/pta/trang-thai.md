# PTA Plan — trạng thái hiện tại (GHI ĐÈ, không nối; ≤ 80 dòng)

> Đọc ĐẦU TIÊN sau mỗi lần compact / session planning mới (plan.md 1.3c). Cập nhật ở mỗi mốc: giao việc · PR mở / merge · chủ SP quyết · đổi hàng check.
> Không chép lại luật (ở plan.md 1.6) — chỉ con trỏ + việc đang dở. Đọc tệp lớn theo bảng "Tra nhanh", không đọc cả tệp.

Cập nhật: 08/12 khuya (chế độ qua đêm, plan.md "Chủ SP 08/12 khuya (đi ngủ)") · đã merge đêm 08/12: #2728 #2729 #2743 #2725 #2741 #2722 #2736 #2744 #2730 #2742 #2731 #2719 #2746 #2745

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

## Quyết định PTA đêm 08/12 (chưa vào plan.md → ghi khi mở PR pta kế)
- Tổng kết LỚP bỏ nhóm cột "MT cuối" (#2699/#2738) · giữ TB-9 (BPXL không đọc mô tả việc chính) · trần xemViec 30 (#2719).
- N153 ④ giao ⑦ (đã có #2723) · XM-2 tách: #2745 = 6 loại khung; Case / Bước tiếp / Bàn giao / Mini Test / KQ PA mở lại → [XM] Việc để sau.

## Session con (local_…; PTA mở)
| Session | PR | Đang ở / bước tiếp |
|---|---|---|
| ⑦ diem-dau-vao `f69efa0b` | #2699 + #2738 · #2723 | hướng A; sửa ô TVV cắt + hỏi khối Môn học FT; check n155 đang chạy → pr2 chờ lượt |
| ⑬ n156-mo-ta-dep `354dc3c8` | #2747 | ghép main 409dff23f (chung tệp #2745) → check → merge. Backlog 4 mục khop-khac-n156 |

## Backlog mới (ghi plan.md Việc để sau ở PR pta kế)
XM tab Công việc 375 xuống 2 dòng · TC-HV / TC-LOP / TC-TEST (máy đo `scripts/do-thang-cot.mjs`, `scripts/mien-do.json`) · CV-CT-CAT PA cắt ở Chi tiết · 4 mục khop-khac-n156.

## Hàng merge
#2742 ✓ → #2731 ✓ → #2719 ✓ → #2746 ✓ → #2745 ✓ (409dff23f) → #2747 → #2699/#2738. Tối đa 3 check cùng lúc.

## Sáng 09/12
Một artifact gom ảnh mọi PR giao diện đã merge / chờ duyệt (N153, #2742, #2719, ⑦, ⑬, ⑭) + việc cần chủ SP duyệt. Artifact T1: https://claude.ai/artifact/KHYQLYePHGpQFbsraR2u7c (chủ SP: ô chọn chi nhánh xuống dòng → ⑭).

## Chờ chủ SP
- Duyệt ảnh L08 của T4 khi có PR.
- (tuỳ) Nới phép kiểm YT4 để nhãn "Thư cảnh cáo" thay "Thư WL".

## Compact (chủ SP duyệt 07/12)
Cửa sổ tự compact `autoCompactWindow` 300000 (chủ SP 07/12 nâng từ 200000; .claude/settings.json) · PreCompact in `.claude/compact/giu-gi.md` · SessionStart "compact" in `.claude/compact/sau-compact.md`.

## Bài học phiên này (đã vào memory)
merge KHÔNG `--delete-branch` · mockup mới soát luật mới hơn nền · không nút Huỷ sửa / không đóng ô sau lưu.
