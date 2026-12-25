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
