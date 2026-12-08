# PTA Plan — trạng thái hiện tại (GHI ĐÈ, không nối; ≤ 80 dòng)

> Đọc ĐẦU TIÊN sau mỗi lần compact / session planning mới (plan.md 1.3c). Cập nhật ở mỗi mốc: giao việc · PR mở / merge · chủ SP quyết · đổi hàng check.
> Không chép lại luật (ở plan.md 1.6) — chỉ con trỏ + việc đang dở. Đọc tệp lớn theo bảng "Tra nhanh", không đọc cả tệp.

Cập nhật: 09/12 — PTA Plan mới đã mở 5 session đợt LÀM NỐT (`docs/superpowers/specs/2026-12-09-lam-not/00-ke-hoach.md`, S1–S8). Chờ: S5 sau S3 merge · S4 code sau chủ SP duyệt v35 · S7 khi máy rảnh · S8 cuối.

## Tra nhanh (grep / đoạn — đừng đọc cả tệp)
| Cần | Lệnh |
|---|---|
| Luật nghiệp vụ một mã N… | `grep -n "^| N140 " plan.md` (đổi số) |
| Mọi luật đợt này | `grep -n "^| N15[0-9] " plan.md` |
| Khối đợt đang chạy (mục 4) | `grep -n "ĐỢT LÀM NỐT 09/12" plan.md` + `docs/superpowers/specs/2026-12-09-lam-not/00-ke-hoach.md` |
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
| case-pa `local_90a680f3-c4b4-4dee-bbbb-3a89187df6bc` (S1) | — | N157 PA song song ≤ 3 + A3 + L55 / CV-CT-CAT; PR máy chủ trước |
| vi-pham `local_ca9abdc3-7243-4b6e-a15c-b1a14d353844` (S2) | — | N158 máy chủ trước; giao diện chờ mockup B duyệt |
| tuyen-viec `local_2a5ee447-0a55-4172-8cc4-22a5e248b6d0` (S3) | — | L01–L04a L07 L30–L34 máy chủ trước; merge → mở S5 |
| quyen-admin `local_6004995d-3f98-462c-97f4-07fb18f35e52` (S6) | #2694 | rebase + mucQuanLyHocVien + Huỷ chuyển lớp ⋯ |
| mockup-v35 `local_1def09b3-160c-4092-adb2-08e5a0fad9dc` (S4 + S2) | — | B panel vi phạm trước, rồi A v35 Công việc → chủ SP duyệt |
Lượt `npm run check`: session XIN PTA trước khi chạy; ban ngày cả máy 1, đêm ≤ 3. Đang chạy: (trống).

## Backlog mới (đã ghi plan.md Việc để sau)
XM tab Công việc 375 xuống 2 dòng · TC-HV / TC-LOP / TC-TEST (máy đo `scripts/do-thang-cot.mjs`, `scripts/mien-do.json`) · CV-CT-CAT PA cắt ở Chi tiết · 4 mục khop-khac-n156 · N153 ④ để sau: hàng Đầu vào tab Học thuật + dauVaoCua bỏ baseline_attempt_id.

## Hàng merge
#2742 ✓ → #2731 ✓ → #2719 ✓ → #2746 ✓ → #2745 ✓ → #2747 ✓ → #2699 ✓ (+#2738) → #2723 ✓ (f67e90d3f). Còn mở: #2694 (nháp N143, chưa check). Tối đa 3 check cùng lúc.

## Sáng 09/12
Artifact duyệt sáng: https://claude.ai/artifact/UZMgdQyjMVkxsSgfMwEXVt (slug df2b4a7c-…, bản 1796677218-6c37; đã cập nhật F09). Một artifact gom ảnh mọi PR giao diện đã merge / chờ duyệt (N153, #2742, #2719, ⑦, ⑬, ⑭) + việc cần chủ SP duyệt. Artifact T1: https://claude.ai/artifact/KHYQLYePHGpQFbsraR2u7c (chủ SP: ô chọn chi nhánh xuống dòng → ⑭).

## Chờ chủ SP
- Duyệt ảnh L08 của T4 khi có PR.
- (tuỳ) Nới phép kiểm YT4 để nhãn "Thư cảnh cáo" thay "Thư WL".

## Compact (chủ SP duyệt 07/12)
Cửa sổ tự compact `autoCompactWindow` 300000 (chủ SP 07/12 nâng từ 200000; .claude/settings.json) · PreCompact in `.claude/compact/giu-gi.md` · SessionStart "compact" in `.claude/compact/sau-compact.md`.

## Bài học phiên này (đã vào memory)
merge KHÔNG `--delete-branch` · mockup mới soát luật mới hơn nền · không nút Huỷ sửa / không đóng ô sau lưu.
