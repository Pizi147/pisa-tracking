# PTA Plan — trạng thái hiện tại (GHI ĐÈ, không nối; ≤ 80 dòng)

> Đọc ĐẦU TIÊN sau mỗi lần compact / session planning mới (plan.md 1.3c). Cập nhật ở mỗi mốc: giao việc · PR mở / merge · chủ SP quyết · đổi hàng check.
> Không chép lại luật (ở plan.md 1.6) — chỉ con trỏ + việc đang dở. Đọc tệp lớn theo bảng "Tra nhanh", không đọc cả tệp.

Cập nhật: 14/12 khuya — CHỦ SP NGỦ, giao PTA tự rà / merge PR ổn (trừ PR giao diện #2903 + B2: sáng chủ SP duyệt ảnh cặp), xong hết rà lỗi thêm 1 lần, tự mở session con. KHÔNG deploy. Prompt: `docs/superpowers/specs/2026-12-13-n219-ra-soat-cong-viec/02-prompt-n219.md`. Deploy gần nhất 11/12 DB `pisatracking-261211`. ĐÃ MERGE chưa deploy: #2878 #2879 #2881 #2883 #2885 #2886 #2896 #2897 (+ docs #2894 #2895 #2898–#2901 #2905 #2906).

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
| n219-a2 `d974a7a2` | **#2907** (thay #2882 — đã đóng) | PTA `/code-review high`: 5 lỗi (G4 chi nhánh không Head → thả ngay; json_each(?); tong_hop is_core; giuViec giữ khongQuyenTam; chuGhi so giờ) → đang sửa + rebase main | Tới lượt check → merge → ReportFindings fixed → mở A3 |
| tb3-nhac-viec `0b59bdfc` | **#2903** B1 248ea656a · B2 cc7874823 (chưa PR) | ĐANG check một lần cho B1+B2 | Đạt → mở PR B2 (base B1) · SÁNG: gửi chủ SP ảnh cặp + nút duyệt, KHÔNG merge đêm |
| n218-sos-cn `d879dd43` | **#2902** 9e1fb4cb0 | Bấm thử theo vai đạt (sửa kiêm vai BPXL chọn CN). BPXL đọc bình luận bước người khác → N220 | ĐANG rebase + check → merge → nhắn N220 bắt đầu |
| n221-mt-tuan `b5e71e5e` | **#2904** | Rebase main, chờ lượt check. ⚠ Trước deploy: QL MB gõ lại tuần HV FT 572 / 550 / 542 (`scripts/n221-liet-ke.mjs`) | Check → merge |
| n222-bat-bien `d337a340` | — | Sonnet: `prN222BatBien.tests.ts` + `scripts/bam-thu-cong-viec.mjs` | PR → check → merge |
| N220 bình luận `49b3a5b0` | — | Chờ N218 merge; thêm: BPXL đọc bình luận ở bước người khác | Nhắn khi #2902 merge → `/security-review` |

- Hàng check (đêm: tối đa 2 cùng lúc, RAM ~4 GB): TB3 B1+B2 ‖ N218 → A2 → #2904 → N222-K → N220.
- Prompt SẴN trong `02-prompt-n219.md`: **A3** (giao khi #2907 merge, Opus high) · **A5** (giao khi A3 merge). Sau A5 + N220: PTA gom "Việc để sau" trong plan.md thành PR dọn (logic trước, giao diện cần ảnh chủ SP).
- Sau khi merge hết: PTA rà lỗi thêm 1 lần (code-review high trên diff các PR đã merge đêm nay) → giao session sửa.
- Mỗi PR: session rebase origin/main trước check = check chung; PTA merge không `--delete-branch`, rồi `git push origin --delete`.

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
