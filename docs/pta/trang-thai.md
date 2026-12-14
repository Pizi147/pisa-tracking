# PTA Plan — trạng thái hiện tại (GHI ĐÈ, không nối; ≤ 80 dòng)

> Đọc ĐẦU TIÊN sau mỗi lần compact / session planning mới (plan.md 1.3c). Cập nhật ở mỗi mốc: giao việc · PR mở / merge · chủ SP quyết · đổi hàng check.
> Không chép lại luật (ở plan.md 1.6) — chỉ con trỏ + việc đang dở. Đọc tệp lớn theo bảng "Tra nhanh", không đọc cả tệp.

Cập nhật: 15/12 sáng — chủ SP duyệt ảnh #2903 #2909 #2914 ("ok thì merge"). #2914 ĐÃ MERGE (c04d5ea78); session n219-a2 đã archive. #2903 xung đột main → tb3 gộp main + check lại, rồi PTA merge B1 → đổi base #2909 → merge. KHÔNG deploy. Deploy gần nhất 11/12 DB `pisatracking-261211`. ĐÃ MERGE chưa deploy: #2878 #2879 #2881 #2883 #2885 #2886 #2896 #2897 #2902 #2904 #2907 #2910 #2911 #2912 #2914 (+ docs).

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
| tb3-nhac-viec `0b59bdfc` | **#2903** B1 · **#2909** B2 (base B1) | Chủ SP DUYỆT ảnh 15/12. Đang gộp origin/main (A2…A5) vào B1 → B2 + một check trên B2 | Nhận số check → merge #2903, đổi base #2909 sang main, merge (không --delete-branch, rồi push --delete) |

- ⚠ Trước deploy: QL MB gõ lại Tuần bắt đầu HV FT 572 / 550 / 542 (`scripts/n221-liet-ke.mjs`, #2904).
- Sau A5: PTA gom "Việc để sau" trong plan.md thành PR dọn (logic trước, giao diện cần ảnh chủ SP) — gồm 5 lỗi bấm thử N222-K (dòng 15/12 trong Việc để sau).
- Rà lỗi sau merge ĐÃ XONG: #2912 / #2907 → sửa trong A5 (đạt); #2904 (5) + #2902 (3) → `grep -n "rà code-review high sau merge" plan.md` → PR dọn logic.
- ⚠ Trước deploy #2914: migrate dọn Q6 đưa 142 Case + 63 PA vào Thùng rác (Khôi phục được) · Q1 đóng 17 thẻ · Q2 gỡ 22 phần Kết quả meeting · N217 đổi chủ 1 Case.
- Session con bị máy chặn force-push → gộp main bằng merge (không rebase) là được.
- Mỗi PR: session đưa lên origin/main trước check = check chung; PTA merge không `--delete-branch`, rồi `git push origin --delete`.

## Quyết định PTA / chủ SP đợt này (chưa có chỗ khác)
- (a) GV cũ mất vai → theo khuôn: Head làm thay kỳ cuối (đảo Rà #2683 (1), vì trái N140).
- (b) A4 [XM] 1 duyệt: giữ khoá `thi_that:{cycleId}`; mất Đổi / Hoàn tác Học tiếp sau ngày thi lần sau. [XM] 2 đã sửa trong A4. Ca PR-Z2 đỏ (migrate Turso, stderr trống) = máy bận, không chạy lại cả check.
- (c) A1: [XM] 1–2 xong; Case 1225 còn mở → A5 dọn; Case 1516 web 200. TD4-a chốt (a): mọi nguồn `bao_ph_tvv` có lượt hiện lớp CỦA BÀI; rút khi rời lớp chỉ Progress; 4 băm chụp lại (bao-ph:16 BE 03 → BE 04 · bao-ph:46 BE 05 → FOU 25); trường `huyChuaDiem` ở 3 API điểm.
- (d) N218 (#2902) + N220 (#2911, security-review đạt): người trong hệ việc chỉ được bình luận, không xem việc; "@" của người chỉ-bình-luận chỉ nhắc người đã bình luận được. N218: BPXL mọi CN thấy như nhau theo N77 (không điểm, cả CN mình); ngoài CN gán tên không mở hồ sơ. Chủ SP 14/12: "dễ là được, không phân quyền quá mức" → không thêm luật. Bình luận qua tuyến chỉ `ban_giao` / `bao_ph` có `docNd`; "Tất cả" lọc theo phạm vi. N220 gộp về một cổng, gỡ `?tuyen=`.
- (f) A3 #2912 [XM]: dải "Đã chuyển" giữ · bản chụp lộ trình lưu sai lớp không migrate (≤ 5 → Việc để sau) · SOS quá hạn em KHÔNG rời lớp vẫn GVCN hôm nay (N83).
- (h) A5 Q4: chủ SP 15/12 nhận phương án A (khối "Cùng báo" khi ≥ 2 nguồn, tích sẵn hết, một Lưu, Hoàn tác cả lô) — không làm B. [XM] VN3-2 ĐẢO nhận: Thêm PA về chủ Case khi lớp không có GV đúng kỹ năng. A2-3: ghi danh huỷ loại khỏi C02.
- (g) TB3 B2: số chuông = tin chưa đọc; migrate `prTb3TinCu` đánh dấu đã đọc tin chưa đọc > 7 ngày (PTA chọn mốc 7 ngày) — chỉ có tác dụng nếu TB2 lên trước; TB2 lên cùng đợt thì đã về 0.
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
