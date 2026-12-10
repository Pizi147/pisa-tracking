# PTA Plan — trạng thái hiện tại (GHI ĐÈ, không nối; ≤ 80 dòng)

> Đọc ĐẦU TIÊN sau mỗi lần compact / session planning mới (plan.md 1.3c). Cập nhật ở mỗi mốc: giao việc · PR mở / merge · chủ SP quyết · đổi hàng check.
> Không chép lại luật (ở plan.md 1.6) — chỉ con trỏ + việc đang dở. Đọc tệp lớn theo bảng "Tra nhanh", không đọc cả tệp.

Cập nhật: 10/12 chiều — đợt SAU DEPLOY (đề bài `docs/superpowers/specs/2026-12-10-sau-deploy/de-bai.md`, luật N184–N193).
Đã merge 10/12: #2853 N184 · #2854 N185+N186 · #2855 N188 · #2856 N189+N192 · #2857 N187+N190. Deploy lần trước: 10/12 01:47 DB `pisatracking-261210`.

## Tra nhanh (grep / đoạn — đừng đọc cả tệp)
| Cần | Lệnh |
|---|---|
| Nhật ký deploy lần này | `grep -n "ĐÃ DEPLOY 10/12" plan.md` (đọc 3 dòng) |
| Cách deploy | `DEPLOY_2026-10.md` 15 dòng đầu + memory `cach-deploy` |
| Luật một mã | `grep -n "^| N182 \|^| N183 \|^| N157 " plan.md` (đổi số) |
| Lời chủ SP gần nhất | `grep -n "^| N19[0-9] " plan.md` |
| Việc để sau | `grep -n "Việc để sau (09/12" plan.md` — ngoài 375 (chủ SP bỏ) đã làm hết |
| Tiến độ trên lớp (mới) | `server/src/classes/tienDoLop.ts` · `web/src/modules/classes/TienDoLop.tsx` · mockup `thiet-ke/v37/` |
| Đợt vừa xong | `docs/superpowers/specs/2026-12-09-lam-not/` (khop-khac-*) |
| PR / CI | `gh pr list` |

## Việc đang dở
- Đã merge 10/12 tối: #2865 N193+N200 · #2864 N198+N199. Chờ deploy. Lúc deploy: migrate `prBinhLuan` (bảng `viec_binh_luan`) + cột `nhac` (N197) + `migratePrN199` (ghi mốc `demo_config.pr_n199_moc_cho_diem`; lộ trình FT kết thúc trước mốc không "chờ điểm"); sau deploy chạy `scripts/n199-liet-ke.mjs` (CHỈ ĐỌC) gửi Head 4 lượt / 3 HV nghi gõ nhầm.
 · 11/12: #2867 #2868 #2871 (N201 tốc độ) · #2866 (báo cáo N202) · #2870 (N203). Lúc deploy thêm: chạy `scripts/n203-don.mjs` (chạy thử trước, `--ghi` sau khi chủ SP xem danh sách: 6 Case quá hạn + 3 Case HV Tạm dừng + 5 Trao đổi PH). · #2869 #2872 (N201 xong, ước −10 % compute; việc 5 Turso + 6 khởi động lạnh không đáng làm). Đợt tốc độ tiếp: chờ log 24h SAU deploy (còn lại: /my-work 52 câu, số dòng /hoc-vien-lop + /tong-quan/v5).
- pisa-lms (Phong: Task + TVV) — memory `chuyen-giao-lms`, `lms-*`; "Tracking - LMS Plan" là việc riêng, KHÔNG archive.

## Ghi chép PTA
- Sửa plan.md: script Python UTF-8; TRƯỚC merge `git diff --cached --numstat` (đổi hàng nghìn dòng = hỏng CRLF → dừng).
- Merge PR session con: cần chủ SP nói "Merge #…" / duyệt ảnh (auto mode chặn nếu không).
- Cả máy một `npm run check` một lúc khi chủ SP ở máy; thư mục chính thiếu gói → `npm ci`.
