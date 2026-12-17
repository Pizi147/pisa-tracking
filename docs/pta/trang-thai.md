# PTA Plan — trạng thái hiện tại (GHI ĐÈ, không nối; ≤ 80 dòng)

> Đọc ĐẦU TIÊN sau mỗi lần compact / session planning mới (plan.md 1.3c). Cập nhật ở mỗi mốc: giao việc · PR mở / merge · chủ SP quyết · đổi hàng check.
> Không chép lại luật (ở plan.md 1.6) — chỉ con trỏ + việc đang dở. Đọc tệp lớn theo bảng "Tra nhanh", không đọc cả tệp.

Cập nhật: 17/12 đêm → sáng 18/12 — đêm uỷ quyền 17/12 (#3137) ĐÃ XONG, không còn session con nào chạy. Merge đêm: #3140 PR-35b · #3141 PR-21b · #3143 PR-24 · #3131 PR-45 · #3145 PR-46 · #3147 PR-47 · #3148 PR-48 · #3152 PR-36 · #3156 PR-36b · #3158 PR-49 (+ tài liệu #3142–#3159). Chưa deploy. Migrate lần tới: PR-29, PR-32, N227, N244, N225, PR-28, PR-41 `idx_cycle_hen_hoc_tiep`, PR-25 `migratePrB504` + `migratePrN258`, PR-51 `prN271` (người phụ trách Case tạm; bản chép đổi 3 Case). 18/12 merge thêm #3164 PR-50 · #3166 PR-50b · #3165 PR-51.

## Tra nhanh (grep / đoạn — đừng đọc cả tệp)
| Cần | Lệnh |
|---|---|
| Rà toàn web 16/12 | `docs/superpowers/specs/2026-12-16-ra-toan-web/` (00 tóm tắt · 01 lỗi 210 dòng · 02 kế hoạch 26 PR · 03 nâng cấp) · báo cáo từng khu + ảnh: scratchpad `ra-web/ket-qua/` (máy PTA) |
| Luật đợt này | `grep -n -E "^\| N2[2-5][0-9] " plan.md` (cắt `cut -c1-400`; N251 / N250 ~dòng 387) |
| N234 / N235 | `docs/superpowers/specs/2026-12-16-n234-bao-cao-ph-chuong/` (01 thiết kế · 02 kế hoạch PR) · mockup `thiet-ke/v40/` + `v40-ghi-chu.md` mục 3 (PTA chốt XM) |
| Rà Lưu trữ N224 | `docs/superpowers/specs/2026-12-15-n224-luu-tru/01-ra-soat.md` |
| Mockup + truy vết N223 | `thiet-ke/mockup-n223-truy-vet.md` (mục 5 dữ liệu, 6 PTA chốt, 7 câu hỏi logic) |
| Bảng rà lõi Công việc | `docs/superpowers/specs/2026-12-13-n219-ra-soat-cong-viec/01-bang-ra-soat.md` |
| Nhật ký deploy lần này | `grep -n "ĐÃ DEPLOY 11/12" plan.md` (đọc 3 dòng) |
| Cách deploy | `DEPLOY_2026-10.md` 15 dòng đầu + memory `cach-deploy` |
| Việc để sau | `grep -n "Việc để sau (13/12" plan.md` |
| Khớp / khác Nhắc việc | `docs/superpowers/specs/2026-12-11-thong-bao-nhac-viec/khop-khac-tb3.md` |
| Rà UX Công việc 17/12 | `docs/superpowers/specs/2026-12-17-ra-cong-viec-ux/` (01 lỗi RC01–21 · 02 kế hoạch) · thiết kế N246 `2026-12-17-vi-pham-ghi-nhan-design.md` · N239 `2026-12-17-n239-so-mt-design.md` |
| N251 panel một khung | `docs/superpowers/specs/2026-12-16-n251-panel-mot-khung/01-ra-va-ke-hoach.md` (11 nhóm lỗi, PR-38a/b) |
| PR / CI | `gh pr list` |

## Session (`list_sessions {"linked": true}` là nguồn đúng)
| Việc | Nhánh / PR | Trạng thái | Việc tiếp của PTA |
|---|---|---|---|
| Sáng 18/12 | — | không session con | Báo chủ SP: 10 PR merge đêm 17/12 + ảnh (scratchpad session con, đường dẫn trong tin nhắn đêm) + câu hỏi gộp: `grep -n "Hỏi chủ SP sáng 18/12" plan.md` (PR-24 câu chặn 9 vai · PR-47 việc con SOS trống người / hạn · PR-48 (a)–(d) · PR-36 đếm Phương án S11 / CV-M1 + (h) Tuyến "Xong 0/4" · PR-49 ①–④) |
| Hàng chờ | sau khi chủ SP chốt | | PR-50 (Cần thiết PR-49 + (h) PR-36 + PR-48 Khôi phục / chuông) · PR nhỏ ngày (PR-24 ② ③ + PR-46 ⑦) · bàn giao Nâng cấp PR-46 · số Nhắc việc ≠ Công việc (PR-46 ⑤) · PR-48 lỗi có từ trước ③–⑧ · TDL-6 chập chờn · `grep -n "Việc để sau (17/12 đêm" plan.md` |

- Worktree cũ trong `.claude/worktrees/` (awesome-euclid, n218-sos-cn, n222-bat-bien, n229-lop-tu-luu-tru, tb3-nhac-viec) sạch, đã đẩy hết — xoá được khi dọn.
- Session "Lập kế hoạch sau soát 4 gói" (pisa-lms, nhóm PISA LMS - Phong) là việc LMS riêng: KHÔNG archive.
- N234 xong (C #2972 khớp 13/16: 3 KHÁC do `KhungPanel` chung → [XM] trong plan.md). Trang ảnh v40: artifact slug `2d25b301-441b-4d86-a97a-e36f5d563226`.
- #2947 C1: người giao hết hiệu lực → việc về Head (đã merge, chưa deploy).
- ⚠ Trước deploy: QL MB gõ lại Tuần bắt đầu HV FT 572 / 550 / 542 (`scripts/n221-liet-ke.mjs`, #2904).
- Sau A5: PTA gom "Việc để sau" trong plan.md thành PR dọn (logic trước, giao diện cần ảnh chủ SP) — gồm 5 lỗi bấm thử N222-K (dòng 15/12 trong Việc để sau).
- Rà lỗi sau merge ĐÃ XONG: #2912 / #2907 → sửa trong A5 (đạt); #2904 (5) + #2902 (3) → `grep -n "rà code-review high sau merge" plan.md` → PR dọn logic.
- ⚠ Deploy N223 (#2924): migrate `prN223` (gộp người giữ + 3 trigger) chạy trong lượt migrate chung.
- ⚠ Trước deploy #2914: migrate dọn Q6 đưa 142 Case + 63 PA vào Thùng rác (Khôi phục được) · Q1 đóng 17 thẻ · Q2 gỡ 22 phần Kết quả meeting · N217 đổi chủ 1 Case.
- Session con bị máy chặn force-push → gộp main bằng merge (không rebase) là được.
- Mỗi PR: session đưa lên origin/main trước check = check chung; PTA merge không `--delete-branch`, rồi `git push origin --delete`.

## Quyết định PTA / chủ SP đợt này (chưa có chỗ khác)
- (a) GV cũ mất vai → theo khuôn: Head làm thay kỳ cuối (đảo Rà #2683 (1), vì trái N140).
- (b) A4 [XM] 1 duyệt: giữ khoá `thi_that:{cycleId}`; mất Đổi / Hoàn tác Học tiếp sau ngày thi lần sau. [XM] 2 đã sửa trong A4. Ca PR-Z2 đỏ (migrate Turso, stderr trống) = máy bận, không chạy lại cả check.
- (c) A1: [XM] 1–2 xong; Case 1225 còn mở → A5 dọn; Case 1516 web 200. TD4-a chốt (a): mọi nguồn `bao_ph_tvv` có lượt hiện lớp CỦA BÀI; rút khi rời lớp chỉ Progress; 4 băm chụp lại (bao-ph:16 BE 03 → BE 04 · bao-ph:46 BE 05 → FOU 25); trường `huyChuaDiem` ở 3 API điểm.
- (d) N218 (#2902) + N220 (#2911, security-review đạt): người trong hệ việc chỉ được bình luận, không xem việc; "@" của người chỉ-bình-luận chỉ nhắc người đã bình luận được. N218: BPXL mọi CN thấy như nhau theo N77 (không điểm, cả CN mình); ngoài CN gán tên không mở hồ sơ. Chủ SP 14/12: "dễ là được, không phân quyền quá mức" → không thêm luật. Bình luận qua tuyến chỉ `ban_giao` / `bao_ph` có `docNd`; "Tất cả" lọc theo phạm vi. N220 gộp về một cổng, gỡ `?tuyen=`.
- (f) A3 #2912 [XM]: dải "Đã chuyển" giữ · bản chụp lộ trình lưu sai lớp không migrate (≤ 5 → Việc để sau) · SOS quá hạn em KHÔNG rời lớp vẫn GVCN hôm nay (N83).
- (h) A5 Q4: chủ SP 15/12 sáng nhận A (#2914), chiều ĐỔI sang B = N223 (mockup #2920; PTA chốt 4 [XM] ở truy-vet mục 6). [XM] VN3-2 ĐẢO nhận: Thêm PA về chủ Case khi lớp không có GV đúng kỹ năng. A2-3: ghi danh huỷ loại khỏi C02.
- (g) TB3 B2: số chuông = tin chưa đọc; migrate `prTb3TinCu` đánh dấu đã đọc tin chưa đọc > 7 ngày (PTA chọn mốc 7 ngày) — chỉ có tác dụng nếu TB2 lên trước; TB2 lên cùng đợt thì đã về 0.
- (e) B1 375: lớp phủ tối + khoá cuộn, tab xếp 2 + 2 + 1 (cả trang Lưu trữ dùng chung BangNhom); giữ chip số vàng / đỏ của `HangTab`.
- (i) N227 XM(3): em chuyển lớp mà việc con "GVCN nhận thông tin" còn mở → Phụ trách sang GVCN lớp mới + chuông, Hoàn tác được; đã xong giữ nguyên (luật cứng "làm điều hiển nhiên"). Mẫu mô tả: "Lộ trình mới: X (trước: Y) · Lớp: A → B · bắt đầu Wx · Lý do: … · Chuyển sang C từ Wy" (đầu mô tả không ghi lớp).
- (j) Panel lẻ Trao đổi PH giữ nút "Chưa báo / Đã báo PH" (N243 chỉ cho dòng trong lô) · K2-08 cách A · PR-29 nhập điểm không chặn vì thứ tự MT.

## Việc khác
- Không đẩy sang cloud: check cần bản chép thật `D:\Github\pisa-mig\mig.sqlite` (CHỈ ĐỌC, chép ra scratchpad), Playwright + phông cục bộ.
- Thiết kế thông báo: `docs/superpowers/specs/2026-12-11-thong-bao-nhac-viec-design.md`. N206 Q6: dọn 128 Case thiếu mô tả > 14 ngày lúc deploy.
- ~18/12: xoá DB Turso `pisatracking-261210` — chủ SP tự làm. Đợt tốc độ tiếp: chờ log Netlify 24h sau deploy.
- pisa-lms (Phong: Task + TVV) — memory `chuyen-giao-lms`, `lms-*`; "Tracking - LMS Plan" là việc riêng, KHÔNG archive.

## Chủ SP 16/12 đã chốt
- 6 câu (plan.md 1.1 "Chủ SP 16/12 chốt 6 câu"): PR chỉ tài liệu PTA tự merge cả ban ngày; sau loạt merge 1 check trên main; bỏ `pisa-slot`.

## Ghi chép PTA
- Sửa plan.md: script Python UTF-8 `newline=''`; TRƯỚC merge `git diff --cached --numstat` (đổi hàng nghìn dòng = hỏng CRLF → dừng).
- Merge PR session con: cần chủ SP nói "Merge #…" / duyệt ảnh (đêm 16/12: chủ SP cho PTA tự merge khi rà đạt). Merge không `--delete-branch`; xong `git push origin --delete <nhánh>`.
- Cả máy một `npm run check` một lúc khi chủ SP ở máy; thư mục chính thiếu gói → `npm ci`.
- Lỗi code-review → gửi session chủ tệp sửa, không hỏi chủ SP; sửa xong ReportFindings outcome.
