# N201 — Tăng tốc web + giảm compute Netlify theo log bản chính 10/12

Luật: `plan.md` N201. Cơ sở số cũ: `docs/superpowers/specs/2026-11-30-overhaul-cong-viec/do-compute.md` (mục 6 = 10 đề xuất, phần lớn CHƯA làm).
Log: `D:\Github\netlify-api-24h.txt` (chủ SP gửi 10/12, 01:45 → 22:20, chỉ đọc).

## Số đo (PTA gộp log 10/12)
- 9 208 lần gọi · **1 744 s hàm** · 189 ms/lần (30/11: 227) · 97 khởi động lạnh (~720 ms) · **227 lần Turso rớt kết nối** (thử lại cả request) · 217 request > 1 s = 309 s.
- Mỗi câu SQL ≈ 10 ms → bớt câu = bớt compute.

| Đường | lần | tổng s | TB ms | TB câu | TB dòng | > 1 s | % |
|---|---:|---:|---:|---:|---:|---:|---:|
| GET /my-work | 617 | 319 | 517 | 52 (30/11: 46) | 2 151 | 43 | 19,5 |
| GET /hoc-vien-lop | 275 | 242 | 880 | 57 | 7 389 | 105 | 14,7 |
| GET /classes/:id/ho-so | 364 | 115 | 315 | 42 | 1 105 | 5 | 7,0 |
| GET /students/:id | 339 | 101 | 298 | 50 | 145 | 1 | 6,2 |
| GET /ke-hoach-test/ft/:id | 1 007 | 72 | 71 | 11 | — | — | 4,4 |
| GET /tong-quan/v5 | 49 | 57 | 1 165 | 66 | 8 305 | 29 | 3,5 |
| GET /cases/:id | 219 | 44 | 202 | 37 | | | 2,7 |
| GET /students/:id/y-thuc | 341 | 37 | 108 | 17 | | | 2,3 |
| GET /hoc-vien-lop/theo-vai | 43 | 27 | 623 | 25 | 5 909 | | 1,6 |
| POST /ke-hoach-test/dot | 56 | 25 | 452 | 83 | | | 1,5 |
| GET /classes/:id/viec-theo-em | 27 | 18 | 679 | 80 | 3 006 | | 1,1 |

Câu chậm hay gặp (`[cham]` top): `SELECT s.*, u.full_name AS entered_by_name, g.full_name AS examiner…` + `WITH ids(id) AS (SELECT value FROM json_each(?)) SELECT ask.id…` (105 lần ở /hoc-vien-lop, 29 ở /tong-quan/v5) · `SELECT sc.id, sc.owner_user_id, COALESCE(sc.student_id, a.student_id)…` + `SELECT ta.id, ta.class_id, ta.user_id…` (/my-work).

## Làm (theo thứ tự tổng compute; mỗi mục một PR nhỏ, xếp nối tiếp)
1. **/hoc-vien-lop + /hoc-vien-lop/theo-vai + /tong-quan/v5**: không nạp điểm mọi lượt của mọi HV (7–8 nghìn dòng) — chỉ cột danh sách cần; chi tiết khi mở. Cân nhắc cache trong tiến trình ngắn theo (người xem, phạm vi) + xoá khi ghi liên quan (đề xuất #2 cũ).
2. **/my-work**: 52 câu → gộp câu cùng bảng, bỏ câu trùng; web không tải lại thừa sau lưu / đổi tab (đề xuất #1, #1c, #7 cũ).
3. **N+1 phía web `/ke-hoach-test/ft/:id`**: `web/src/modules/test/keHoach/NganXepLichMt.tsx:96`, `XepTheoHocVien.tsx:70` gọi 1 request mỗi lớp (12 cùng giây) → một đường lô nhiều lớp (`?lop=…`), dùng chung hàm sẵn có.
4. **/classes/:id/ho-so · /students/:id · /cases/:id**: nạp đầu trang trước, phần tab khi mở tab; bớt câu (đề xuất #5, #6 cũ).
5. **Turso rớt 227 lần/ngày**: mở kết nối mới trước câu đầu khi kết nối im > N giây (đo N theo log), thay vì lỗi rồi chạy lại cả request (đề xuất #8; `server/src/app.ts:102`, `server/src/db.ts:209`). Giữ đường thử lại cũ làm lưới an toàn.
6. (nếu còn sức) khởi động lạnh: nạp lười gói nặng (`xlsx`, `pdf-lib`, `fontkit`) chỉ ở đường dùng (#9 cũ).

## Cổng
- KHÔNG đổi giao diện / dữ liệu trả về (so băm JSON trước / sau ở các đường bị sửa, như kiểm TD4); không đổi luật.
- Đo trước → sau bằng `scripts/do-ban-chep.mjs` trên bản chép `D:\Github\pisa-mig\mig.sqlite` (chép ra scratchpad, migrate bằng mã main) — ghi bảng câu · dòng · ms vào mô tả PR; siết trần `server/src/tests/tocDoDuong.ts` theo số mới.
- Mục tiêu cả đợt: ms/lần gọi **189 → ≤ 140**, tổng giây hàm cùng khối lượng **−30 %** trở lên; không đường nào > 30 câu mới.
- Không deploy, không đụng DB Turso / biến Netlify.
