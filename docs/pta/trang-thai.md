# PTA Plan — trạng thái hiện tại (GHI ĐÈ, không nối; ≤ 80 dòng)

> Đọc ĐẦU TIÊN sau mỗi lần compact / session planning mới (plan.md 1.3c). Cập nhật ở mỗi mốc: giao việc · PR mở / merge · chủ SP quyết · đổi hàng check.
> Không chép lại luật (ở plan.md 1.6) — chỉ con trỏ + việc đang dở. Đọc tệp lớn theo bảng "Tra nhanh", không đọc cả tệp.

Cập nhật: 12/12 sáng — ĐÃ DEPLOY 11/12 02:46 DB `pisatracking-261211`. ĐÃ MERGE (chưa deploy): #2875 #2876 #2877 #2878 (N204 A ②③⑤). Thư mục chính ở main. Session con hết hạn mức lần 2, hồi 11:10 12/12 → đã nhắn làm tiếp.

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

## Việc đang dở
- Session (nhắn SendMessage id): A `local_74415bbc…` N204 A2 (① tuần MT gốc, nhánh cắt từ #2878 — rebase lên main) · C `local_ad99d2a5…` tuyến chuyển lớp — đo tốc độ, bấm thử, chờ lượt check · tb-may-chu `local_ee87837c…` PR-TB1 #2879 (N210) chờ check + TB2 phân loại tin · tb-mockup `local_b40b8b4d…` mockup Nhắc việc + chuông · n207-n208 `local_19fa966a…` chủ Case sai kỹ năng + việc GV cũ bị khoá + rà luật. Hàng check: tb-may-chu (#2879) → C → n207-n208 → A2.
- Thiết kế thông báo (chủ SP duyệt 11/12, cách A): `docs/superpowers/specs/2026-12-11-thong-bao-nhac-viec-design.md`. PR D (N206 Q1–Q7) chưa giao: chờ C mở PR (đụng `lienPhongBan.ts`). N206 Q6: dọn 128 Case thiếu mô tả > 14 ngày lúc deploy.
- Chờ chủ SP: duyệt #2879 khi check xanh · duyệt mockup Nhắc việc khi có.
- N204: A ②③⑤ xong #2878; A2 ① đang làm; PR C ④⑥ (+H1–H3) ở session C. [XM] #2878 đã chép vào Việc để sau 12/12.
- Log Netlify trong máy là bản 10/12 22:20 (TRƯỚC deploy) — chờ bản sau 12/12 03:00.
- Chờ chủ SP: gửi Head danh sách N199 (4 lượt / 3 HV nghi gõ nhầm điểm sang lộ trình mới, sửa tay trên web) · kiểm web sau khi đăng nhập lại.
- ~18/12: xoá DB Turso `pisatracking-261210` (đường lùi) — chủ SP tự làm.
- Đợt tốc độ tiếp (N201 xong, ước −10 % compute, mục tiêu −30 %): chờ log Netlify 24h SAU deploy → đo lại → chọn: /my-work 52 câu · số dòng /hoc-vien-lop (Case, Ý thức, PA, lịch kỹ năng) + /tong-quan/v5. Không làm: Turso rớt kết nối, minify gói máy chủ.
- Việc để sau từ N203 (khop-khac-n203): Head tutor chỉ một vai bị 403 /my-work (web `useDuongViecCuaToi`) · coTheGhi Trao đổi PH của Lead TVV chưa siết · [XM] 7 Case 822 bảng Case lệch Công việc · [XM] 9 PhoiHopSosSection kiểu cũ không tới được.
- pisa-lms (Phong: Task + TVV) — memory `chuyen-giao-lms`, `lms-*`; "Tracking - LMS Plan" là việc riêng, KHÔNG archive.

## Ghi chép PTA
- Sửa plan.md: script Python UTF-8; TRƯỚC merge `git diff --cached --numstat` (đổi hàng nghìn dòng = hỏng CRLF → dừng).
- Merge PR session con: cần chủ SP nói "Merge #…" / duyệt ảnh (auto mode chặn nếu không).
- Cả máy một `npm run check` một lúc khi chủ SP ở máy; thư mục chính thiếu gói → `npm ci`.
