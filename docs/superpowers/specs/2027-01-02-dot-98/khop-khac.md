# Đợt 98 · Khớp / khác với bản mẫu `thiet-ke/v83/viec-lap.html`

Ảnh gửi PTA và chủ SP trong chat, không commit. 1440 và 1280, nền tối.

## Khung mẫu → thành phần → ảnh

| Khung mẫu | Thành phần web | Ảnh | Kết quả |
|---|---|---|---|
| 1 Tạo: Lặp lại, Bắt đầu ngay dưới Hạn; Hạn `[số │ giờ/ngày │ giờ]`; "Ba lần đầu" | `PanelViecNhap`, `LapLai.tsx` | cặp 1 | KHỚP |
| 2 Chờ lần đầu: giao xong, chưa tới giờ thì mở form | `PanelViecNhap` → `PanelViecLap` | bấm thử | KHỚP |
| 3 Việc hiện ra: dòng Lặp lại, "Sửa lặp ›", Tạm dừng; Liên quan cùng hộp; Tuyến "Giao việc lặp" | `MgmtTasksPage` `.kl-dls`, `MucViecCon` | cặp 2 | KHỚP, thêm chữ "Dài hạn" ở đầu việc (KHÁC 1) |
| 4 Form Sửa việc lặp: dải Đang lặp, "sửa là áp dụng từ lần này", ô lưu ngay | `PanelViecLap` | cặp 4 | KHỚP |
| 5 Tạm dừng: dải, "Nếu tiếp tục", nút Tiếp tục | `PanelViecLap` | cặp 5 | KHỚP |
| 6 Một việc con trong form, "‹ Quay lại việc lặp" | `PanelViecLap` | cặp 6 | KHỚP, trừ tên ở Theo dõi (KHÁC 5) |
| 7, 8 Mục Việc lặp: năm cột, hai nhóm, tìm, Tạm dừng tất cả | `MucViecLap` | cặp 3 | KHỚP |
| 9 Mục trống | `MucViecLap` | bấm thử | KHỚP |
| 10, 11 GV, TVV chỉ xem | `PanelViecLap` `.kl-xem` | bấm thử | KHỚP |
| 12 Người đã nghỉ | `PanelViecLap`, `MucViecLap` | bấm thử | KHỚP |
| 13, 14, 15 Lỗi giao, lỗi lưu, hai người cùng sửa | `PanelViecNhap`, `PanelViecLap` | bấm thử | KHỚP |
| Chữ "(Cạnh Liên quan, như nay)" trên thanh đen của mẫu | | | BỎ (phương án không chọn) |

## Khác mẫu, có chủ ý

1. Đầu việc vẫn có chữ "Dài hạn": có từ trước ở mọi việc tay, không thuộc đợt này.
2. Số cạnh mục Việc lặp chỉ hiện sau khi mở mục: hiện sẵn thì mỗi lần mở Công việc thêm một câu đọc.
3. Giờ bắt đầu mặc định 07:00 (kế hoạch), mẫu vẽ 08:00.
4. Ô ngày trong tháng chưa nhận chữ "cuối"; gõ 31 thì tháng ngắn tự lấy ngày cuối.
5. Theo dõi của việc con ghi tên người xem, mẫu ghi "Bạn".
6. Tạo từ mục Việc lặp: dòng mới trong danh sách chưa tô đang chọn.
7. Người đã nghỉ ở cột hẹp: "đã nghỉ" đứng trước tên nên tên bị cắt, tên đủ ở chữ rê chuột.
8. "+ Việc con" trong form là dòng chỉ gõ tên, rời ô mới lưu; mở dòng đó ra để chọn người, hạn.

## Thao tác TRƯỚC → SAU

| Thao tác | Trước | Sau |
|---|---|---|
| Chọn lặp lúc giao | Ô Lặp lại cạnh Liên quan | Ngay dưới Hạn, thêm ngày giờ bắt đầu |
| Hạn của việc lặp | Ngày cụ thể, máy tự dời | N giờ hoặc N ngày sau khi bắt đầu, cả việc con |
| Sửa lịch, nội dung cho các lần sau | Phải mở việc đầu tiên của chuỗi | Bấm phần lặp trong việc, hoặc mục Việc lặp |
| Dừng lặp | Chữ "Dừng lặp" trong việc | Nút Tạm dừng / Tiếp tục, có Hoàn tác |
| Dừng nhiều việc lặp | Không có | Tạm dừng tất cả, tiếp tục đúng lượt đó |
| Xem mọi việc lặp mình tạo | Không có | Mục Việc lặp |
| Xoá việc lặp | Không có | Xoá, Hoàn tác, Lưu trữ › Đã xoá 30 ngày |
| Đổi lịch ngay trong một việc | Có, ở "Sửa nội dung" | Mở form Sửa việc lặp (việc đang mở không đổi) |
| Biến việc thường đang có thành việc lặp | Có | Nhân bản rồi chọn Lặp lại |
| Nhân bản, việc con tự lặp, đổi người, Theo dõi, Khẩn cấp, tệp, Liên quan | Có | GIỮ |
