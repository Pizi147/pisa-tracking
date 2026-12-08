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
| case-pa `local_90a680f3-c4b4-4dee-bbbb-3a89187df6bc` (S1) | #2757 ✓ (275e171a7) máy chủ N157 + A3 · tiếp: PR giao diện + PR dữ liệu A3 (mở lại PA 468/490/493) | N157 PA song song ≤ 3 + A3 (F05 F16 T10) + L55 / CV-CT-CAT; PR máy chủ trước → PR "dữ liệu A3" riêng (script n140 + khôi phục 9 Case nhóm 1 + 3 PA N157, hỏi chủ SP một lần) |
| vi-pham `local_ca9abdc3-7243-4b6e-a15c-b1a14d353844` (S2) | #2756 ✓ (6470d7dfd) | N158 PR 1 xong · đang N159 máy chủ (x4 đổi bậc = "đề xuất thay thế" cột `thay_cho`, PTA 08/12 theo mockup đã duyệt) → giao diện bộ B |
| tuyen-viec `local_2a5ee447-0a55-4172-8cc4-22a5e248b6d0` (S3) | — | L01–L04a L07 L30–L34 máy chủ trước; merge → mở S5 |
| quyen-admin `local_6004995d-3f98-462c-97f4-07fb18f35e52` (S6) | #2694 ✓ | XONG, archive |
| mockup-v35 `local_1def09b3-160c-4092-adb2-08e5a0fad9dc` | #2752 ✓ #2754 ✓ | XONG (chủ SP duyệt 08/12), archive |
| cong-viec-ui `local_fe0873ac-678a-47d1-97c7-cd620f1b4f57` (S4 code) | — | code Công việc theo v35 bộ A, một nhóm khung một PR; e1–e5 sau S3; không đụng panel vi phạm / i1–i6 |
| don-nho `local_b2e3374f-d9f7-4dd6-8068-b1cd7247e7d4` (S7) | — | PR 1 N161 ghi vắng MT mọi vai trừ TVV / CX (BPXL thêm) · PR 2 việc nhỏ S7; check sau S3 |
| sos-chon-phoi-hop `local_41495255-26b0-4928-9577-8b0ffd3342ca` (S9) | — | N160 GVCN chọn phối hợp mở tuyến SOS; máy chủ trước, giao diện chờ khung N160 ở mockup A |
N159 (trả lại / sửa lần xử lý: Giữ nguyên + lý do · Sửa lại tại chỗ · Báo PH bổ sung = A) đã gửi S2 + mockup B; N160 đã gửi mockup A.
Lượt `npm run check`: session XIN PTA trước khi chạy; ban ngày cả máy 1, đêm ≤ 3. Đang chạy: S3 (L30–L34). Hàng chờ: S7 (N161 · N153④ · N163 · N168②③ · N169) → S1 (A3 rồi giao diện) → S4 (bộ A chạy lại) → S9 (claude/sos-tuyen-n164: N164①③ N165 N166) → S2 (N159). #2758 ✓ · #2759 chờ chủ SP duyệt ảnh. Sau: S3 N167 → S4 N167 → S5 → S8.
**DEPLOY (chủ SP 08/12 tối): xong HẾT rồi mới deploy** — mọi PR trên + S8 bấm thử đạt; một lần, kèm migrate N163 + N166. N160 máy chủ merge được (không deploy giữa chừng).
Việc cho S4 code (L15): ⓘ còn ở đầu KhungPanel (panel Chuyển lớp…) — S6 báo.

## Backlog mới (đã ghi plan.md Việc để sau)
XM tab Công việc 375 xuống 2 dòng · TC-HV / TC-LOP / TC-TEST (máy đo `scripts/do-thang-cot.mjs`, `scripts/mien-do.json`) · CV-CT-CAT PA cắt ở Chi tiết · 4 mục khop-khac-n156 · N153 ④ để sau: hàng Đầu vào tab Học thuật + dauVaoCua bỏ baseline_attempt_id.

## Hàng merge
#2742 ✓ → #2731 ✓ → #2719 ✓ → #2746 ✓ → #2745 ✓ → #2747 ✓ → #2699 ✓ (+#2738) → #2723 ✓ (f67e90d3f). #2694 ✓ (546161ec6). Tối đa 3 check cùng lúc.

## Sáng 09/12
Artifact duyệt sáng: https://claude.ai/artifact/UZMgdQyjMVkxsSgfMwEXVt (slug df2b4a7c-…, bản 1796677218-6c37; đã cập nhật F09). Một artifact gom ảnh mọi PR giao diện đã merge / chờ duyệt (N153, #2742, #2719, ⑦, ⑬, ⑭) + việc cần chủ SP duyệt. Artifact T1: https://claude.ai/artifact/KHYQLYePHGpQFbsraR2u7c (chủ SP: ô chọn chi nhánh xuống dòng → ⑭).

## Chờ chủ SP
- 08/12 17:00 chủ SP DUYỆT bộ A + B (#2752 #2754 đã merge) + 5 câu theo đề xuất PTA → plan.md dòng "Chủ SP 08/12 chiều". Đã báo S1 (mở lại 3 PA → PR dữ liệu A3) · S2 (giao diện bộ B sau máy chủ) · S3 · S9 (giao diện N160 sau máy chủ, GIỮ khối Case ở panel SOS). Mở S4 cong-viec-ui `local_fe0873ac-678a-47d1-97c7-cd620f1b4f57`.
- 08/12 #2694 ĐÃ MERGE 546161ec6 (rà quyền: sửa Hoàn tác chuyển ngay của Admin + test chi nhánh khác / CX). CX tạm dừng một em ở hồ sơ giữ luật cũ.
- Duyệt ảnh L08 của T4 khi có PR.
- (tuỳ) Nới phép kiểm YT4 để nhãn "Thư cảnh cáo" thay "Thư WL".

## Compact (chủ SP duyệt 07/12)
Cửa sổ tự compact `autoCompactWindow` 300000 (chủ SP 07/12 nâng từ 200000; .claude/settings.json) · PreCompact in `.claude/compact/giu-gi.md` · SessionStart "compact" in `.claude/compact/sau-compact.md`.

## Bài học phiên này (đã vào memory)
merge KHÔNG `--delete-branch` · mockup mới soát luật mới hơn nền · không nút Huỷ sửa / không đóng ô sau lưu.
