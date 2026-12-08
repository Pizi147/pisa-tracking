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
| case-pa `local_90a680f3-c4b4-4dee-bbbb-3a89187df6bc` (S1) | — | N157 PA song song ≤ 3 + A3 (F05 F16 T10) + L55 / CV-CT-CAT; PR máy chủ trước → PR "dữ liệu A3" riêng (script n140 + khôi phục 9 Case nhóm 1 + 3 PA N157, hỏi chủ SP một lần) |
| vi-pham `local_ca9abdc3-7243-4b6e-a15c-b1a14d353844` (S2) | — | N158 máy chủ trước; giao diện chờ mockup B duyệt |
| tuyen-viec `local_2a5ee447-0a55-4172-8cc4-22a5e248b6d0` (S3) | — | L01–L04a L07 L30–L34 máy chủ trước; merge → mở S5 |
| quyen-admin `local_6004995d-3f98-462c-97f4-07fb18f35e52` (S6) | #2694 | rebase + mucQuanLyHocVien + Huỷ chuyển lớp ⋯ |
| mockup-v35 `local_1def09b3-160c-4092-adb2-08e5a0fad9dc` (S4 + S2) | #2752 (B) | B: PTA rà, chờ 3 sửa (mốc = ngày lưu + 14 · nút Khôi phục giữ → S2 thêm cột khoi_phuc_luc · ⓘ đầu trang → ?) rồi gửi chủ SP duyệt (ảnh scratchpad 666335568061\anh-b). Đang làm A |
| sos-chon-phoi-hop `local_41495255-26b0-4928-9577-8b0ffd3342ca` (S9) | — | N160 GVCN chọn phối hợp mở tuyến SOS; máy chủ trước, giao diện chờ khung N160 ở mockup A |
N159 (trả lại / sửa lần xử lý: Giữ nguyên + lý do · Sửa lại tại chỗ · Báo PH bổ sung = A) đã gửi S2 + mockup B; N160 đã gửi mockup A.
Lượt `npm run check`: session XIN PTA trước khi chạy; ban ngày cả máy 1, đêm ≤ 3. Đang chạy: S6 (#2694). Hàng chờ: S2 (PR 1 N158, nhánh claude/vi-pham-896467) → S1 (PR máy chủ N157 + A3, claude/case-pa-f3f92e) → S9 (N160 máy chủ, claude/sos-chon-phoi-hop-e980b8).
**CHẶN DEPLOY:** PR máy chủ N160 merge mà chưa có PR giao diện N160 → web cũ bấm Xác nhận ra 400; deploy chỉ khi cả hai đã vào main.
Việc cho S4 code (L15): ⓘ còn ở đầu KhungPanel (panel Chuyển lớp…) — S6 báo.

## Backlog mới (đã ghi plan.md Việc để sau)
XM tab Công việc 375 xuống 2 dòng · TC-HV / TC-LOP / TC-TEST (máy đo `scripts/do-thang-cot.mjs`, `scripts/mien-do.json`) · CV-CT-CAT PA cắt ở Chi tiết · 4 mục khop-khac-n156 · N153 ④ để sau: hàng Đầu vào tab Học thuật + dauVaoCua bỏ baseline_attempt_id.

## Hàng merge
#2742 ✓ → #2731 ✓ → #2719 ✓ → #2746 ✓ → #2745 ✓ → #2747 ✓ → #2699 ✓ (+#2738) → #2723 ✓ (f67e90d3f). Còn mở: #2694 (nháp N143, chưa check). Tối đa 3 check cùng lúc.

## Sáng 09/12
Artifact duyệt sáng: https://claude.ai/artifact/UZMgdQyjMVkxsSgfMwEXVt (slug df2b4a7c-…, bản 1796677218-6c37; đã cập nhật F09). Một artifact gom ảnh mọi PR giao diện đã merge / chờ duyệt (N153, #2742, #2719, ⑦, ⑬, ⑭) + việc cần chủ SP duyệt. Artifact T1: https://claude.ai/artifact/KHYQLYePHGpQFbsraR2u7c (chủ SP: ô chọn chi nhánh xuống dòng → ⑭).

## Chờ chủ SP
- (gom hỏi) N157: 3 PA GV bị khép "Được thay thế" trên bản chép 02/12 (PA 468 Case 420 · 490 Case 580 · 493 Case 585) — mở lại không? PTA đã cho S1 bỏ khép PA GV ở xacNhanPaQuyChe + tu_choi (N157 thắng SOS-TAM-PA), chặn trần 3 kèm bước tiếp.
- (gom hỏi) N158: vi phạm CÓ NGƯỜI YÊU CẦU xử lý bị bỏ ra ở lần xử lý có tự vào lịch sử sau 2 tuần không? PTA tạm: không (S2 ghi [XM]); bắt buộc theo luật 3 thì CÓ vào (lần xử lý đã đáp ứng luật). Đã chốt S2: vào lịch sử = bị bỏ ra ở lần xử lý, mốc = ngày lần xử lý + 14, tính lúc đọc; khôi phục = tích lại từ nhóm "Đã vào lịch sử"; PR 1 gỡ 3 nút Đã xem.
- (gom hỏi) N158 XM-B3: việc chính "Vi phạm · HV" chỉ sinh khi đủ ngưỡng (giữ như hiện hành), dưới ngưỡng chỉ chuông? PTA khuyến nghị: có.
- (gom hỏi) S3 mặc định ô sinh việc: chuyển lớp / đổi GV BẬT (N153 ②) · HV mới / lộ trình mới (L32) BẬT · L34 (quay lại, bảo lưu, mở lớp) TẮT → chỉ chuông. PTA đã chốt cho S3 (D1 việc chính = `tasks` máy tạo + tuyen_loai/khoa · D2 "Cần bàn giao" tắt = chỉ chuông · XM-1 Bàn giao lẻ theo L33 thay 7 ngày · XM-2 theo dõi mặc định SOS/Case tính khi đọc, không thêm câu mỗi dòng).
- Duyệt ảnh L08 của T4 khi có PR.
- (tuỳ) Nới phép kiểm YT4 để nhãn "Thư cảnh cáo" thay "Thư WL".

## Compact (chủ SP duyệt 07/12)
Cửa sổ tự compact `autoCompactWindow` 300000 (chủ SP 07/12 nâng từ 200000; .claude/settings.json) · PreCompact in `.claude/compact/giu-gi.md` · SessionStart "compact" in `.claude/compact/sau-compact.md`.

## Bài học phiên này (đã vào memory)
merge KHÔNG `--delete-branch` · mockup mới soát luật mới hơn nền · không nút Huỷ sửa / không đóng ô sau lưu.
