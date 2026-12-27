# Bàn giao phần 42d-1: Tiến độ trên lớp (Việc 1 đến 6)

Nhánh `phong/dot-42d-1-tien-do`, đã gộp main `10387c9f0`. Phiếu `42d-tien-do-bao-cao.md`, khung `thiet-ke/v75` màn 8.

## Còn phải làm (phiên dừng giữa chừng vì hết hạn mức)
1. `npm run check` đầy đủ một lần: **CHƯA chạy**.
2. Viết `khop-khac-42d-1.md` (bảng khung → web, bảng thao tác trước → sau) từ mục "Khác khung" dưới đây.
3. Chụp lại ảnh cặp khung | web tối 1440 sau các sửa cuối. Push, mở PR nháp (bảng K19, tốc độ, đo cột, máy kiểm, dòng cuối của check). Không tự gộp.

## Đã làm
- Bảng `bai_chung`, cột `bai_chung_id`, `khong_lam`; gom bài cũ trùng tên một lần.
- `POST /classes/:id/tien-do/ghi` và `/hoan-tac`: một HV hay cả lớp đều một request; đọc và so mốc trong giao dịch.
- Lưới gõ thẳng (`LuoiTienDo.tsx`), thẻ kỹ năng, "Mọi kỹ năng" để xem, thanh tuần dùng chung với Lịch Test.
- Hồ sơ HV đọc "–", "✓", bài chưa chấm.

## Đã kiểm
- Phép kiểm liên quan: 765 đạt; prEn, prDot50b, prDot42d1: 441 đạt. `tsc` cả hai cấu hình sạch.
- Bấm thử tự động trên dữ liệu mẫu: 27 + 5 + 7 đạt.
- Bản chép thật: migrate lần hai không đổi gì; 148 dòng, gom 28 bài chung từ 118 dòng, 0 lệch. Ghi rồi Hoàn tác 36 lượt ở 6 lớp × kỹ năng: mã băm trước = sau, 0 lỗi khoá ngoại.
- Tốc độ: ghi 1, 34, 36 HV đều 13 câu, Hoàn tác 13 (trần 16); mở tuần 8 câu. Trước đây mỗi HV một request.
- Đo cột 1280, 1440, 1920, sáng = tối: 0 cột lệch, 0 tràn. Còn vài chữ dài xuống dòng ở "Mọi kỹ năng".
- Máy kiểm: "PHẢI SỬA" chỉ là báo nhầm (viền focus nằm ở `index.css`; ⚠ có từ trước).
- Không thêm chú thích `ponytail:` nào.

## Khác khung, [XM]
- Tên bài bắt buộc (web cũ tuỳ chọn): theo khung. Thang giữ trần 1000 (khung 100).
- "Mọi kỹ năng" chỉ xem, hiện cả bài riêng chưa chấm và "–" (khung ẩn); giữ Dịch và tên người ghi.
- Đổi cách chấm thì bỏ điểm cũ, có toast và Hoàn tác. Hộp bài: Esc bỏ, bấm ngoài lưu, sai thì ở lại.
- Hoàn tác tại dòng ở lại tới lần ghi kế (web cũ 10 giây).
- Lưới phải kéo ngang (4 bài ở 1280) thì đầu cột không dính khi cuộn dọc.
- Nút Nhắc việc nổi có thể che "Hoàn tác" ở dòng sát đáy; cuộn thêm là thấy.
- [XM] Bài band chưa chấm lưu `thang = 0`, không thêm cột. Đề xuất: giữ.

## Để bấm thử cuối
- GVCN, GV bộ môn: gõ điểm liền tay, Cả lớp, Ghi đè, Hoàn tác, tích vài HV, thêm / sửa / xoá bài.
- Hai người cùng sửa một ô; mất mạng rồi Thử lại; rời màn lúc chưa lưu.
- Người chỉ xem: không có ô nhập. Hồ sơ HV: sửa dòng "–", "✓".
