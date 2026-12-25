# Bàn giao Đợt 34

Nhánh `claude/dot-34-nut-hoi`. Kế hoạch: `ke-hoach.md` cùng thư mục.

## Phần 1 · Nút "?" (xong)
Sửa chữ mọi vai (`shared/huongDan/*.ts`) và bản Anh theo tên nút có trong mã web. Phép kiểm `HD-D34` (`prHd.tests.ts`): 13 tên nút cũ không còn ở vai nào, 14 tên nút mới có bản Anh đúng tên trên web; `HD-NHAN` nay soát cả Quản trị và BPXL.

Dòng kế hoạch bỏ vì đã hết đúng hoặc sai một phần:
- Ý thức HV "trong 30 ngày": `gv.ts` đã ghi 15 ngày từ trước.
- "⋯ dòng HV › Xác nhận xử lý": nhãn thật (`shared/domain/hocVienLop.ts`), chỉ bỏ trong các bước của form Xử lý.
- "Chấm bài": chỉ Admin có mục **Điểm** và **Báo cáo PH** ở cột trái; GV, Head vẫn là **Chấm bài**, giữ.
- "Mở lại": còn thật ở Case, bàn giao, Lưu trữ; chỉ việc có dấu tròn mới đổi chữ.
- Bảng Phối hợp SOS trong hồ sơ lớp vẫn có nút Ghi kết quả / Hoàn thành / Xác nhận / Lưu, giữ chữ của bảng đó.
- Báo cáo họp đơn vị: thẻ và màn đã tự ẩn theo cờ `HOP_DON_VI_BAT`, không còn chữ nào hiện ra.
- Câu "nút chép chữ nhắc GV" ở Tổng quan của Head: nút không còn trên web, bỏ câu.

## Phần 2 · Lỗi trên web (xong)

| Lỗi | Dựng lại | Đã sửa |
|---|---|---|
| Hạn Kết quả họp sớm hơn Xếp lịch họp | giao 14/09: họp 20/09, kết quả 18/09 | `hanPhanMeeting` lấy ngày muộn hơn giữa 5 ngày và Chủ nhật tuần giao; phép `HB-6b` |
| Quản trị › Chương trình, ô chữ tràn cột | 1440 và 1280 | chia lại cột, Nhật ký đứng cạnh từ 1400 px; máy đo 0 chỗ tràn ở cả hai cỡ |
| "Khớp: 0" khi còn dòng Speaking | GV chấm chéo, tìm "Chấm Speaking" | không vẽ số 0 khi mục Speaking còn dòng khớp |
| Xử lý mức WL thiếu tệp | Vượt bậc › WL1 › Lưu | chân nói thêm "Thiếu tệp thư WL" |
| Hoàn thành Case, chân che ô chữ | hồ sơ HV, màn 900 | bấm nút thì cả form vào tầm nhìn |
| "Người khác…" ở Báo cáo PH, hộp sang trái tên | màn cao 640: mép trái 418 thành 112 | hộp luôn trên / dưới tên (`HopNeo` thêm `ngayDuoi`), ô tìm và danh sách hiện ngay |
| Tiếng Anh: tab và cột "Chung" | có | dịch ở chỗ vẽ: "Monthly/weekly report", "General" |

**Không sửa, chờ quyết:**
- [XM-1] **Nút tròn Nhắc việc che Nhận lớp.** Cuộn hết trang thì hàng cuối không bị che (đo 5 cỡ màn, FT và lớp thường: 0 nút bị che; trang đã chừa 88 px). Chỉ che hàng đang nằm dưới nút khi cuộn dở. Muốn hết hẳn phải lùi cột nút vào trong, trái luật cột cuối sát mép phải (K9). Khuyến nghị: giữ nguyên.
- [XM-2] **Admin ở hộp MT.** Xoá cả lượt đi theo quyền sửa lịch Test (Admin có), Xoá từng kỹ năng đi theo `attempt.skip_skill` (Admin không có, phép `OV10a-3` chốt). Bảng 1.6 không có luật nào nói Admin xoá từng kỹ năng. Đụng quyền nên không tự đổi. Khuyến nghị: cho Admin xoá từng kỹ năng, vì Admin đã xoá được cả lượt.

**Thấy thêm, ngoài kế hoạch:** form Hoàn thành Case có hai nút "Đóng" cùng hàng (một của panel, một của form) · bản tiếng Anh còn "33 HV", "12/20 HV" ở đầu hồ sơ lớp · `BangPhoiHop.tsx:295` còn chữ "Chưa có TVV — GVCN báo", trái N72 ⑤ / N76b.
