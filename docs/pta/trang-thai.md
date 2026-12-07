# PTA Plan — trạng thái hiện tại (GHI ĐÈ, không nối; ≤ 80 dòng)

> Đọc ĐẦU TIÊN sau mỗi lần compact / session planning mới (plan.md 1.3c). Cập nhật ở mỗi mốc: giao việc · PR mở / merge · chủ SP quyết · đổi hàng check.
> Không chép lại luật (ở plan.md 1.6) — chỉ con trỏ + việc đang dở. Đọc tệp lớn theo bảng "Tra nhanh", không đọc cả tệp.

Cập nhật: 07/12 21:30 · main `8dcdf8619` · đã merge 07/12: #2683 #2689 #2690 #2691 #2692 #2696 #2704 #2705 (đổi tên PISA Tracking)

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
Chủ SP đã trả lời L33 (CN), L34, L01a (+GVBM), L04a (người có việc con theo dõi việc chính). Không còn câu hỏi LMS treo. L34 đã trả lời 07/12 (mọi thao tác có ô chọn; không sinh việc → thông báo).

## Đợt đang chạy
RÀ SOÁT 06/12 — đề bài `docs/superpowers/specs/2026-12-06-ra-soat/00-de-bai-chu-sp.md` · luật N140–N148 (plan.md 1.6) · khối mục 4 "RÀ SOÁT 06/12".

## Session con (PTA mở; xin lượt máy qua "parent")
| Session | PR / nhánh | Đang ở | Bước tiếp |
|---|---|---|---|
| bam-thu-tuyen T4 | `claude/bam-thu-tuyen-ef6640` | GIỮ LƯỢT MÁY: seed demo + Playwright bấm thử mọi tuyến theo vai | báo lỗi; lỗi ở danh sách / panel Công việc / `cases/*` → PTA chuyển ⑥ / ④ |
| ⑦ diem-dau-vao | #2698 PR1 máy chủ · #2699 PR2 giao diện | chờ lượt | ảnh PR2 → check PR1 → merge PR1 → PR2 chủ SP duyệt ảnh |
| ⑥ code-v34 | #2701 PR-B (base main) · PR-C `claude/v34-cong-viec-web` | merge origin/main | check PR-B → merge · PR-C ảnh → chủ SP duyệt · rồi PR-D = T3 |
| ③ chuong-menu | #2700 MERGE · PR3 `case-ho-so-hv` | chờ lượt | PR3 merge main → check + ảnh |
| ② (không session) | #2694 nháp N143 | #2700 đã merge | PTA: merge main → check → merge |
| ④ trach-nhiem-case | #2703 vá #2689 (bỏ ⓘ theo L15) | chờ lượt | check + ảnh → chủ SP duyệt · rồi T2 (Case L50–L54) |
| ① cham-han | #2692 MERGE | làm T1 | check + ảnh khi xong |

## Hàng máy (cả máy MỘT việc nặng)
T4 → ⑦ ảnh PR2 → ⑥ PR-B check + PR-C ảnh → ③ PR3 → ⑦ PR1 check → ② #2694 → ④ #2703 → T1 → T2 / T3.

## Chờ chủ SP
- Trả lời L33 (tệp LMS). #2700 đã duyệt + merge 07/12.
- (tuỳ) Nới phép kiểm YT4 để nhãn "Thư cảnh cáo" thay "Thư WL".

## Compact (chủ SP duyệt 07/12)
Cửa sổ tự compact `autoCompactWindow` 300000 (chủ SP 07/12 nâng từ 200000; .claude/settings.json) · PreCompact in `.claude/compact/giu-gi.md` · SessionStart "compact" in `.claude/compact/sau-compact.md`.

## Bài học phiên này (đã vào memory)
merge KHÔNG `--delete-branch` · mockup mới soát luật mới hơn nền · không nút Huỷ sửa / không đóng ô sau lưu.
