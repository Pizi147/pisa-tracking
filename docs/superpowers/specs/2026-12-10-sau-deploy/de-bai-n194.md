# N194 — Bình luận trong việc + trả lời (chủ SP 10/12)

Lời chủ SP: "Tôi cần có phần bình luận trong task nhé, cho tất cả mọi người luôn, và có cả phần reply cho bình luận nữa nhé".
Luật: `plan.md` N194. Hiện trạng: việc chỉ có Mô tả · Kết quả / ghi chú · Tuyến · Nhật ký (`KhungViecChung.tsx` dòng ~74 `LichSuGap`), chưa có bình luận.

## Đầu ra
Ai mở được một việc (phụ trách, người giao, người theo dõi, QL / Head / QT trong phạm vi) thì trao đổi ngay trong việc đó, không phải nhắn ngoài.

## Bước 1 — mockup (BẮT BUỘC trước code, CLAUDE.md: khối mới)
- `thiet-ke/v38/binh-luan.html`, tối, 1440 + 375. Vẽ trên panel việc thật (chép khung panel Task / Trao đổi với PH từ mockup gần nhất v35–v37, theo DESIGN.md Luật V5).
- Trạng thái: rỗng (một ô "Viết bình luận…") · có 3 bình luận, một bình luận có 2 trả lời · đang viết trả lời · bình luận đã sửa ("đã sửa") · đã xoá (dòng mờ "Đã xoá bình luận" + Hoàn tác ở toast) · gửi lỗi (chữ giữ nguyên, nút Gửi lại) · panel lô (PanelBaoPhNhieu).
- Vị trí đề xuất: khối riêng "Bình luận n" ngay TRÊN Nhật ký (Nhật ký vẫn gập cuối thân). Mỗi bình luận: tên · vai ngắn · mã tuần / giờ · nội dung · "Trả lời" · ⋯ (Sửa / Xoá — chỉ của mình). Trả lời thụt một tầng, một tầng duy nhất.
- Ô viết: `OSoan` sẵn có (N188), Ctrl+Enter gửi. Không thêm bộ lọc, không đếm "chưa đọc" trong panel.
- Skill: Intent (`journey`) trước khi vẽ, impeccable `critique` trước khi gửi. Gửi PTA Plan đường dẫn + ảnh 1440 / 375 → chủ SP duyệt → mới sang bước 2.

## Bước 2 — code (sau khi mockup duyệt)
- Máy chủ: bảng `viec_binh_luan(id, viec_key TEXT, cha_id NULL, nguoi_id, noi_dung, tao_luc, sua_luc, xoa_luc)` + chỉ mục `(viec_key, id)`; migrate chỉ THÊM, khớp `schema.sql`. `viec_key` = khoá việc web đang dùng (khoá của việc lẻ; panel lô hiện bình luận theo việc chung của lô — session chọn khoá ổn định, ghi rõ trong khop-khac).
- API: GET danh sách theo việc (một câu), POST viết / trả lời, PATCH sửa, DELETE xoá mềm + khôi phục. Quyền = quyền đọc việc (dùng lại hàm kiểm quyền đọc của panel), sửa / xoá chỉ người viết (QT xoá được). Kiểm độ dài, rỗng.
- Chuông: báo phụ trách · người giao · người theo dõi (trừ người viết); trả lời báo thêm người viết bình luận gốc. Dùng đường thông báo sẵn có.
- Web: khối `BinhLuanViec` dùng chung cho mọi panel việc; nạp khi mở panel, gửi xong chỉ thêm dòng vừa gửi; không mất chữ đang gõ (`useNhap`); nút Dịch `ChuDich`.
- Tốc độ + compute: GET panel +1 câu; `/my-work`, badge, chuông KHÔNG thêm câu. Trần câu mới vào `tocDoDuong.ts`, số đo trước / sau trong PR.
- Phép kiểm: quyền (người ngoài việc 403), trả lời một tầng, xoá mềm + khôi phục, chuông đúng người.
- khop-khac-n194.md: bảng khung → thành phần → ảnh + thao tác TRƯỚC → SAU. Ảnh cặp mockup | web 1440 / 375 (không commit).
- Bấm thử theo vai: GV phụ trách, người giao, người theo dõi, TVV, QT; người không liên quan không thấy.
- Skill: `karpathy-guidelines`, `/ponytail lite`, impeccable `polish` + `critique` + `audit` trước khi mở PR, `/ponytail-review`.
