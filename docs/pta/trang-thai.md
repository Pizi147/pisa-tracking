# PTA Plan — trạng thái hiện tại (GHI ĐÈ, không nối; ≤ 80 dòng)

> Đọc ĐẦU TIÊN sau mỗi lần compact / session planning mới (plan.md 1.3c). Cập nhật ở mỗi mốc: giao việc · PR mở / merge · chủ SP quyết · đổi hàng check.
> Không chép lại luật (ở plan.md 1.6) — chỉ con trỏ + việc đang dở. Đọc tệp lớn theo bảng "Tra nhanh", không đọc cả tệp.

Cập nhật: 13/12 — DỪNG ĐỂ CHỦ SP ĐỔI TÀI KHOẢN (mọi session con hết hạn mức tuần, hồi 7pm 13/12). Deploy gần nhất 11/12 DB `pisatracking-261211`. ĐÃ MERGE chưa deploy: #2878 #2879 (+ docs #2880 #2884 #2887). Thư mục chính ở main.

## Tra nhanh (grep / đoạn — đừng đọc cả tệp)
| Cần | Lệnh |
|---|---|
| Nhật ký deploy lần này | `grep -n "ĐÃ DEPLOY 11/12" plan.md` (đọc 3 dòng) |
| Cách deploy | `DEPLOY_2026-10.md` 15 dòng đầu + memory `cach-deploy` |
| Luật một mã | `grep -n "^| N182 \|^| N183 \|^| N157 " plan.md` (đổi số) |
| Lời chủ SP gần nhất | `grep -n "^| N19[0-9] " plan.md` |
| Việc để sau | `grep -n "Việc để sau (09/12" plan.md` — ngoài 375 (chủ SP bỏ) đã làm hết |
| Tiến độ trên lớp (mới) | `server/src/classes/tienDoLop.ts` · `web/src/modules/classes/TienDoLop.tsx` · mockup `thiet-ke/v37/` |
| Đợt vừa xong | `docs/superpowers/specs/2026-12-09-lam-not/` (khop-khac-*) |
| PR / CI | `gh pr list` |

## Việc đang dở — tiếp tục ở tài khoản mới (mở session LOCAL mới trong ĐÚNG worktree, đọc khop-khac / ban-giao của nó trước)
| PR | Worktree (.claude/worktrees/) · nhánh | Trạng thái | Việc tiếp |
|---|---|---|---|
| #2881 mockup Nhắc việc (N209/N211) | tb-mockup-5068ef · claude/tb-mockup-5068ef | Đã sửa theo 4 ý chủ SP 12/12 (commit 0ce01d0fb, sạch). Ảnh: scratchpad s/521486210052/anh/ k-a,k-b,k-c,k-e,k-f (1440), s-k9 (375), toan-trang | CHỜ CHỦ SP DUYỆT → merge (docs) → giao PR-TB3 code nút + hộp + chuông |
| #2885 N204 A2 tuần MT gốc | n204-sua-nhanh-f42104 · claude/n204-a2-tuan-goc | ĐANG SỬA theo thiết kế chủ SP duyệt 13/12 (plan N204 dòng "Chủ SP 13/12"): 15 tệp CHƯA COMMIT trong worktree | Làm nốt: DOI_TUAN_GOC chỉ vắng / tạm nghỉ / lớp lùi giữ gốc; ô MT form cũ (gốc đậm, bù thường, chip vắng nét đứt); điền ngược + đo bản chép; prN204TuanGoc; ảnh 1440+375 ca 5–8 → check → chủ SP duyệt |
| #2886 TB2 phân loại tin (N209) | n205-loi-ngoai-1d0cfa · claude/tb2-phan-loai-tin | Check 13/12: 11 đỏ (6 phép kiểm cũ đòi tin đã bỏ: PR-LT Q21, MTa T11/T04, GV1-2, N159-2; 5 deploy DEPLOY-1c/2a/2g, SO-4b: migrate "ngày chuyển" chạy trên DB vừa init → init phải coi như đã chuyển). 6 tệp CHƯA COMMIT | Sửa xong → chạy riêng tệp đỏ → check đầy đủ → ready. PTA đã chốt: duyet_moi / ban_giao / bao_len / Bổ sung / Đổi hạn = bỏ; case_dong_gv + tin "đã xong" = biết; "Có kết quả" = biết |
| #2882 N207/N208 người làm việc Case | n207-nguoi-lam-viec-a70c21 · claude/n207-nguoi-lam-viec-a70c21 (7a6004824, sạch) | Check 7001/7002, đỏ duy nhất banChinh PR-Z2 đã sửa (commit 7a6004824), chưa chạy lại riêng banChinh + prN207. Còn nháp | **CHẶN bởi N217** (Case lớp cũ giữ GV cũ): soát "chủ tạm" theo N217 trước; rồi chạy banChinh + prN207 → ready → chủ SP duyệt |
| #2883 N204 C tuyến chuyển lớp + N212 | awesome-euclid-ff3ff8 · claude/awesome-euclid-ff3ff8 | Đang làm N212 (Quay lại + khối Tuyến ở mọi việc con): 14 tệp CHƯA COMMIT. Chưa check | Làm nốt → ảnh cặp → check → chủ SP duyệt. PR D (N206 Q1–Q7) giao SAU khi C merge (đụng lienPhongBan.ts) |

- MỚI chủ SP 13/12, CHƯA GIAO: N213 Case cũ kẹt khi lên lớp · N214 hồ sơ lệch lớp FT 12/13 · N215 việc Gọi PH Progress sinh sai · N216 việc thi thật đọc kết quả lần cũ · N217 LUẬT Case lớp cũ giữ GV cũ → huỷ / bàn giao · N218 phân tích SOS theo CN · N219 rà TOÀN BỘ logic Công việc + tuyến (gộp N213–N217, một session lớn Fable / Opus high, bảng nguồn việc × sự kiện HV, đếm trên bản chép). Ưu tiên N219 TRƯỚC mọi PR Công việc mới.
- Hàng check (cả máy một lượt): TB2 → A2 → C → n207 (sau soát N217). Session cũ (id local_…): A 74415bbc · C ad99d2a5 · tb-may-chu ee87837c · tb-mockup b40b8b4d · n207 19fa966a — ở tài khoản mới không nhắn được, mở session mới trong worktree.
- Không đẩy sang cloud: check cần bản chép thật `D:\Github\pisa-mig\mig.sqlite`, Playwright + phông cục bộ; WIP chưa commit nằm trên đĩa.
- Thiết kế thông báo: `docs/superpowers/specs/2026-12-11-thong-bao-nhac-viec-design.md`. N206 Q6: dọn 128 Case thiếu mô tả > 14 ngày lúc deploy.
- ~18/12: xoá DB Turso `pisatracking-261210` — chủ SP tự làm. Đợt tốc độ tiếp: chờ log Netlify 24h sau deploy.
- pisa-lms (Phong: Task + TVV) — memory `chuyen-giao-lms`, `lms-*`; "Tracking - LMS Plan" là việc riêng, KHÔNG archive.

## Ghi chép PTA
- Sửa plan.md: script Python UTF-8; TRƯỚC merge `git diff --cached --numstat` (đổi hàng nghìn dòng = hỏng CRLF → dừng).
- Merge PR session con: cần chủ SP nói "Merge #…" / duyệt ảnh (auto mode chặn nếu không).
- Cả máy một `npm run check` một lúc khi chủ SP ở máy; thư mục chính thiếu gói → `npm ci`.
