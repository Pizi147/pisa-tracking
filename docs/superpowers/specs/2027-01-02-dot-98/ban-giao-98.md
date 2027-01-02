# Bàn giao Đợt 98 · Việc lặp có khung riêng (N640)

Nhánh `claude/dot-98-viec-lap`. Cập nhật 02/01/27.

## Đang ở đâu
- **Chặng 1 (bản mẫu): xong, đã gửi chủ SP, CHỜ chữ "duyệt".** Chưa viết dòng mã nào của web hay máy chủ.
- Chặng 2, 3 (máy chủ, migrate): chưa bắt đầu. Chặng 4 (web): chờ Đợt 96 và 97 vào main.

## Bản mẫu
`thiet-ke/v83/viec-lap.html`, một tệp, 15 cảnh, mở thẳng một cảnh bằng `#tên`: tao, tao-sau, viec, khung, dung, con, ds, ds-nhieu, ds-trong, xem, tvv, nghi, loi-giao, loi-luu, loi-hai.
Tệp gộp từ CSS thật của web + phần mới (lớp `kl-*`, sau dòng "phần mới của Đợt 98") + một đoạn script. Sửa tiếp thì sửa ngay trong tệp.

### Đã chốt khi vẽ (kế hoạch chưa nói, chọn cách ít đổi nhất)
- Lặp lại và Bắt đầu nằm trong khối đầu, ngay dưới Hạn (khuyên dùng). Cách kia giữ chỗ cũ cạnh Liên quan, bật bằng nút trên thanh đen.
- Trên màn chỉ dùng một tên: "việc lặp". Chữ "khung" chỉ dùng trong mã và tài liệu.
- Ô Hạn `[số │ giờ/ngày │ giờ trong ngày]`. Dưới ô: "sau khi bắt đầu · hạn lần đầu / lần tới / nếu tiếp tục dd/mm/yy giờ".
- Hạn bị cắt: "phải xong trước lần kế". Xét đủ một vòng lịch: lần gần nhất không bị cắt mà lần khác bị thì ghi "lần T2 phải xong trước T5 08:00". Bảng việc con cũng ghi.
- Hạn phải sau giờ bắt đầu: 0 giờ, hoặc 0 ngày với giờ sớm hơn giờ bắt đầu thì báo và chưa lưu. Đổi giờ bắt đầu làm hạn thành sớm hơn cũng vậy. Máy chủ kiểm lại.
- Hằng tháng nhận 1 đến 31; gõ "cuối" thành 31; tháng ngắn lấy ngày cuối tháng.
- Một ngày chỉ hiện một lần: đổi giờ trong ngày đã hiện thì không hiện lại hôm đó (máy chủ: khoá khung × ngày).
- Sửa một ô chưa hợp lệ hoặc chưa lưu được: dải "Lần tới", "Ba lần tới" và danh sách vẫn theo bản đã lưu; ô giữ chữ vừa gõ; Đóng thì hỏi "Bỏ chữ đang gõ?" (HopBoChu). Lưu ô khác không làm mất lỗi của ô này.
- Hai người cùng sửa: ghi thẳng giá trị, "Dùng 07:30 · Giữ 09:00".
- Đổi người phụ trách mà còn việc con của người cũ: "2 việc con còn của … · Đổi luôn sang …".
- Người đã nghỉ: báo ngay dưới ô Phụ trách và dưới tên ở việc con.
- Đầu màn việc lặp, khi mở từ danh sách: "Lần gần nhất T2 04/01/27 · chưa xong ›", mở việc đó, có "‹ Quay lại việc lặp".
- Xoá: Hoàn tác trên thông báo, sau đó nằm ở "Đã xoá" 30 ngày như việc giao tay khác (N28).
- Khối Tuyến của việc hiện ra: bước đầu "Giao việc lặp" ghi tên người giao (không ghi "Hệ thống"); bước có giờ hạn thì ghi giờ (mẫu `GioHan` sẵn có).
- Sửa việc lặp không gửi tin cho ai; người nhận chỉ có tin lúc việc hiện ra (đúng kế hoạch: mỗi lần, mỗi người một tin).
- "Việc lặp" là một mục ở cột trái Công việc, sau Chờ duyệt, trước Lưu trữ. Cột: Lớp · Việc · Lịch · Phụ trách · Lần tới. Hai nhóm Đang lặp, Tạm dừng. Tìm không dấu.
- "Tạo việc lặp" ở màn trống chọn sẵn Hằng tuần, con trỏ ở ô tên.

### Soi
- Ba vai (Lead, GV, TVV), một agent không phải người vẽ: 25 điểm. Mọi điểm CHẶN VIỆC và VƯỚNG đã sửa, trừ hai điểm đưa chủ SP quyết (dưới).
- Chấm thiết kế: 26/40, sửa, 30/40, không còn P0, P1. Bảy điểm của vòng hai (A đến G) đã sửa và bấm thử lại, không chấm vòng ba. Mốc 35 của dự án chưa đạt theo lần chấm gần nhất.
- Máy kiểm: chỗ báo đều nằm trong CSS sẵn có của web và thẻ link giả của thanh trên, không có ở phần `kl-*`.
- Bấm thử bằng máy: 73 phép đạt, không lỗi chạy; 1440 và 1280, tối và sáng, không tràn.

## Chờ chủ SP
1. Duyệt bản mẫu; chỗ đặt lịch: cạnh Hạn (khuyên) hay cạnh Liên quan.
2. Người nhận bấm dòng Lặp lại: xem cả nội dung việc lặp (bản mẫu đang vẽ, khuyên) hay chỉ lịch và lần tới. Kế hoạch ghi "xem được lịch và lần tới".
3. Nghỉ Tết: nay phải dừng từng việc. Có thêm "Tạm dừng tất cả" không. Ngoài kế hoạch nên chưa vẽ, chưa làm.

## Nhớ khi viết mã
- Việc đã hiện ra là bản chép riêng: sửa khung không đổi một chữ ở việc đang mở, xoá khung không mất việc.
- Ô ngày, giờ, số: bấm vào là bôi đen, gõ là thay; gõ sai thì báo tại ô và giữ chữ, không tự về giá trị cũ.
- Ô chọn người: Enter chọn dòng đầu; tìm không dấu (kiểm `ChonNguoi` hiện có).
- Bấm thử của chặng web: dùng lại 73 phép theo các cảnh ở trên.

## Để bấm thử cuối
(ghi khi làm web)
