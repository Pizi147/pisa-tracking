# PTA Plan — trạng thái hiện tại (GHI ĐÈ, không nối; ≤ 80 dòng)

> Đọc ĐẦU TIÊN sau mỗi lần compact / session planning mới (plan.md 1.3c). Cập nhật ở mỗi mốc: giao việc · PR mở / merge · chủ SP quyết · đổi hàng check.
> Không chép lại luật (ở plan.md 1.6) — chỉ con trỏ + việc đang dở. Đọc tệp lớn theo bảng "Tra nhanh", không đọc cả tệp.

Cập nhật: 14/12 tối — đợt N219 + N221 + N222. Prompt: `docs/superpowers/specs/2026-12-13-n219-ra-soat-cong-viec/02-prompt-n219.md` (A) + `00-ke-hoach.md` mục 6 (B, C). A3 sau A2 merge · A5 sau cùng. Deploy gần nhất 11/12 DB `pisatracking-261211`. ĐÃ MERGE chưa deploy: #2878 #2879 #2881 #2883 #2885 #2886 (+ docs #2894 #2895 #2898–#2901).

## Tra nhanh (grep / đoạn — đừng đọc cả tệp)
| Cần | Lệnh |
|---|---|
| Luật đợt này | `grep -n "^| N21[3-9] \|^| N220 \|^| N77 \|^| N140 " plan.md` |
| Bảng rà lõi Công việc | `docs/superpowers/specs/2026-12-13-n219-ra-soat-cong-viec/01-bang-ra-soat.md` |
| Nhật ký deploy lần này | `grep -n "ĐÃ DEPLOY 11/12" plan.md` (đọc 3 dòng) |
| Cách deploy | `DEPLOY_2026-10.md` 15 dòng đầu + memory `cach-deploy` |
| Việc để sau | `grep -n "Việc để sau (13/12" plan.md` |
| Khớp / khác Nhắc việc | `docs/superpowers/specs/2026-12-11-thong-bao-nhac-viec/khop-khac-tb3.md` |
| PR / CI | `gh pr list` |

## Session đang chạy (id `local_…` — nhắn bằng SendMessage)
| Session | Nhánh / PR | Trạng thái | Việc tiếp của PTA |
|---|---|---|---|
| n219-a1 `699c0b90` | **#2897** | Chủ SP duyệt merge (nếu rà sạch). Check chung lần 2 (nhánh `pta/check-2897-2896`): 7035 đạt, chỉ kiem-chu-em đỏ (`prN215.ts:17` "em") → đang sửa | Kiểm lại kiem-* → merge #2897 rồi #2896 |
| n219-a4 `74a73f86` | **#2896** | 9f4f8bca5 sửa khoá migrate ở DB mới (duLieuNen + kiemSauInit + banChinh) → đạt trong check chung | Merge sau #2897 |
| n219-a2 `d974a7a2` | `claude/n219-a2-92363b` (ad7d3f2b3 + c7253c674, chưa push) | Kiểm nhẹ 593 đạt; CVM2b: kỳ thuộc người ghi khi lúc ghi là chủ Case (cả Head làm thay) | Tới lượt check SAU khi A1/A4 merge (rebase) → PR → ĐÓNG #2882 |
| n221-mt-tuan `b5e71e5e` | **#2904** | Check đạt (7017) + kiem-* đạt sau sửa chữ "em". ⚠ Trước deploy: QL MB gõ lại tuần 9 HV FT 572 + danh sách `n221-liet-ke` | Chủ SP "Merge #2904" → check chung → merge |
| n218-sos-cn `d879dd43` | **#2902** (a674e58dc) | Rà bảo mật đạt; đã sửa G-10 + ca bình luận dương | Bấm thử theo vai (BPXL, Head, GVCN, QT) khi máy rảnh → hỏi chủ SP merge |
| tb3-nhac-viec `0b59bdfc` | **#2903** (B1) · B2 đang làm | Ảnh cặp đã gửi chủ SP. PTA nhắn: kiểm Nhắc việc mở việc không làm tại chỗ (N222 ①); B2 làm ① ④ ⑤ | Chủ SP duyệt ảnh → check chung → merge |
| N220 bình luận `49b3a5b0` | — | Chờ N218 merge | Nhắn khi N218 merge → `/security-review` |

- Hàng check (cả máy MỘT): A2 (sau A1/A4 merge) → B1 sửa ① → N218 bấm thử → N220.
- #2882 nháp: ĐÓNG khi PR A2 mở.
- N222 (chủ SP 14/12): rà panel `03-ra-panel-viec.md` (5 lệch: ① ④ ⑤ → TB3 · ② ③ + Quay lại tuyến vi phạm → A3). Bộ câu hỏi logic A–I: nháp đã gửi chủ SP, CHỜ DUYỆT → `docs/pta/cau-hoi-logic.md` + phép kiểm bất biến + kịch bản bấm thử.

## Quyết định PTA / chủ SP đợt này (chưa có chỗ khác)
- (a) GV cũ mất vai → theo khuôn: Head làm thay kỳ cuối (đảo Rà #2683 (1), vì trái N140).
- (b) A4 [XM] 1 duyệt: giữ khoá `thi_that:{cycleId}`; mất Đổi / Hoàn tác Học tiếp sau ngày thi lần sau. [XM] 2 đã sửa trong A4. Ca PR-Z2 đỏ (migrate Turso, stderr trống) = máy bận, không chạy lại cả check.
- (c) A1: [XM] 1–2 xong; Case 1225 còn mở → A5 dọn; Case 1516 web 200. TD4-a chốt (a): mọi nguồn `bao_ph_tvv` có lượt hiện lớp CỦA BÀI; rút khi rời lớp chỉ Progress; 4 băm chụp lại (bao-ph:16 BE 03 → BE 04 · bao-ph:46 BE 05 → FOU 25); trường `huyChuaDiem` ở 3 API điểm.
- (d) N218: BPXL mọi CN thấy như nhau theo N77 (không điểm, cả CN mình); ngoài CN gán tên không mở hồ sơ. Chủ SP 14/12: "dễ là được, không phân quyền quá mức" → không thêm luật. Bình luận qua tuyến chỉ `ban_giao` / `bao_ph` có `docNd`; "Tất cả" lọc theo phạm vi. N220 gộp về một cổng, gỡ `?tuyen=`.
- (e) B1 375: lớp phủ tối + khoá cuộn, tab xếp 2 + 2 + 1 (cả trang Lưu trữ dùng chung BangNhom); giữ chip số vàng / đỏ của `HangTab`.

## Việc khác
- Không đẩy sang cloud: check cần bản chép thật `D:\Github\pisa-mig\mig.sqlite` (CHỈ ĐỌC, chép ra scratchpad), Playwright + phông cục bộ.
- Thiết kế thông báo: `docs/superpowers/specs/2026-12-11-thong-bao-nhac-viec-design.md`. N206 Q6: dọn 128 Case thiếu mô tả > 14 ngày lúc deploy.
- ~18/12: xoá DB Turso `pisatracking-261210` — chủ SP tự làm. Đợt tốc độ tiếp: chờ log Netlify 24h sau deploy.
- pisa-lms (Phong: Task + TVV) — memory `chuyen-giao-lms`, `lms-*`; "Tracking - LMS Plan" là việc riêng, KHÔNG archive.

## Ghi chép PTA
- Sửa plan.md: script Python UTF-8 `newline=''`; TRƯỚC merge `git diff --cached --numstat` (đổi hàng nghìn dòng = hỏng CRLF → dừng).
- Merge PR session con: cần chủ SP nói "Merge #…" / duyệt ảnh. Merge không `--delete-branch`; xong `git push origin --delete <nhánh>`.
- Cả máy một `npm run check` một lúc khi chủ SP ở máy; thư mục chính thiếu gói → `npm ci`.
- Lỗi code-review → gửi session chủ tệp sửa, không hỏi chủ SP; sửa xong ReportFindings outcome.
