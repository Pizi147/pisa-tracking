# N197 — Tag người trong Bình luận (chủ SP 10/12, duyệt "ok nhé làm đi")

Luật: `plan.md` N197. Nền: N194 / N196 (#2860 đã merge) — `server/src/worklist/binhLuan.ts`, `web/src/modules/congViec/BinhLuanViec.tsx`, bảng `viec_binh_luan`.

## Thiết kế đã duyệt
1. Gõ "@" trong ô bình luận (cả ô trả lời, ô sửa) → danh sách người có tài khoản ĐANG HOẠT ĐỘNG ở chi nhánh của việc; gõ tiếp để lọc (không dấu); ↑↓ Enter chọn, Esc đóng; chọn xong tên hiện đậm trong bình luận (khi đọc). 375 dùng được.
2. Người được tag nhận chuông "{tên} nhắc bạn trong bình luận · {tên việc}", bấm mở thẳng bình luận đó (dùng `duong` + `bl=` như N194). Không chuông trùng nếu họ đã nhận chuông bình luận thường cùng dòng (gộp một).
3. Người được tag CHƯA xem được việc → tự vào **Theo dõi** (`viec_theo_doi`, nguồn mới "tag" — nhãn "được nhắc"), xem được việc + bình luận, không sửa. Dưới ô bình luận: "Đã thêm {tên} vào theo dõi · Hoàn tác" (Hoàn tác = bỏ đúng dòng theo dõi vừa thêm, giữ bình luận). Ai sửa được Theo dõi bỏ họ ra được như người khác. Nhật ký việc ghi "{người viết} thêm {tên} vào theo dõi (nhắc trong bình luận)".
4. Ai tag được: mọi người viết được bình luận.
5. Case / SOS: không có danh sách Theo dõi → danh sách "@" chỉ có người đã xem được việc (theo `kiemXemCase` / cổng tuyến); máy chủ từ chối tag người không xem được (400, nói lý do), không mở quyền mới.
6. Máy chủ là nơi quyết: web gửi `nhac: number[]` cùng bình luận; máy chủ kiểm (cùng chi nhánh, tài khoản hoạt động, Case/SOS phải xem được), thêm theo dõi + chuông trong CÙNG giao dịch lưu bình luận. Lưu id người được nhắc (bảng nhỏ `viec_binh_luan_nhac` hoặc cột JSON — chọn cách đơn giản, migrate chỉ THÊM). Sửa bình luận thêm tag mới → áp như viết mới cho người MỚI được nhắc.

## Tốc độ + compute
- Danh sách "@": tải MỘT lần khi gõ "@" lần đầu trong panel (một đường, ≤ 3 câu), lọc ở web; không gọi theo từng phím. Đường đọc bình luận không thêm câu. Trần câu ở `tocDoDuong.ts`.

## Kiểm
- Phép kiểm máy chủ: tag người xem được (chỉ chuông) · tag người chưa xem được (vào theo dõi + xem được việc) · Hoàn tác · tag khác chi nhánh / tài khoản khoá → 400 · Case/SOS tag người không xem được → 400 · người theo dõi tag được.
- Bấm thử Playwright: việc lẻ, Trao đổi PH, Case — 1440 + 375; ảnh trước / sau (không commit); `khop-khac-n197.md` bảng thao tác TRƯỚC → SAU.
- Skill: `karpathy-guidelines`, `/ponytail lite`, impeccable `polish` + `critique` + `audit`, `/ponytail-review`, `/security-review` (đổi quyền xem). Thêm ô theo mẫu sẵn có → không cần mockup.
