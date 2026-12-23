# Bàn giao Đợt 23b · hộp chuông và tin góc màn (N397)

Nhánh `claude/dot-23b-chuong-man-hinh-ecd2b1`, gồm cả 23a, đã gộp main tới Đợt 18 và 22a, 24a, 16a (`b4f172c1f`). Phần máy chủ: `ban-giao-dot-23a.md`. Khớp mockup và bảng trước → sau: `khop-khac.md`.

## Đã bấm trên dữ liệu mẫu

- Mở chuông thì số về 0; số trên nút bằng số dòng chưa đọc.
- Trải dòng gộp, ✓ cả dòng, tải lại vẫn đã xem; bấm một HV thì mở đúng việc.
- Đã xem hết rồi Hoàn tác: đủ 12 chấm.
- Việc còn 45 phút, hai tab cùng mở: một tin. Làm xong thì tin mất, Hoàn tác thì hiện lại.

## Cỡ chữ theo thang chung

Mockup dùng 15, 17, 19 px; web dùng thang chung (`prNenTypoMau` K-CHU-1): 15 thành 16, 17 thành 16 đậm, 19 (chữ "Thông báo") thành 20. Giờ ở cột phải vẫn 14. Không chỗ nào phải lùi xuống 14.

Chữ to hơn làm vài dòng ngắt xấu, đã sửa cùng lúc:
- Tên việc chỉ xuống dòng ở dấu "·", không ngắt giữa cụm.
- Mũi tên của dòng gộp không rơi xuống dòng một mình.
- Cột tên HV khi trải hẹp lại 10 px; lề phải tin góc màn hẹp lại 8 px.

## Gộp với Đợt 18

- Tin mới của Đợt 18 "Nhắc nhở mới · … · đã vào Lần 2" có câu riêng: "[HV] có nhắc nhở mới", nhiều thì "2 nhắc nhở mới". Lẫn vi phạm thì đếm chung là vi phạm.
- `prDot23a`, phép "gộp nhiều nội dung": ghi hai vi phạm trước rồi mới xử lý, vì N384 cho vi phạm ghi sau tự vào lần còn dở. Điều kiểm không đổi.
- Bỏ khoá "Yêu cầu bị từ chối" trong `ov15d.ts`: không màn nào còn dùng, lại khác bản Anh của chuông.

## Gộp với Đợt 22a, 24a, 16a

- Gộp `b4f172c1f` của nhánh `claude/dot-16a-khoa-gop-11883a`. Vướng ở `intake.ts`, `run.ts`, `en.ts`; giữ cả hai bên. HV mới tinh không sinh việc "Xác nhận cấp bậc" (N401 ③) và tin "HV mới về TVV" cùng còn.
- Khoá gộp Chuyển lớp mới không phải sửa gì ở chuông: link khoá cũ, khoá mới và khoá từng HV đều mở đúng việc (`prDot16a`). Tin sắp tới giờ dùng khoá từng việc.
- Dòng "đã trao đổi với PH" khi trải: từng HV chỉ còn nội dung ("Vi phạm · RP 1.1", "Tình hình học tập"), một dòng, cả bản tiếng Anh.

## Biết trước, chưa sửa

- Quá 200 tin chưa đọc thì số ở nút chuông lớn hơn số dòng trong hộp. Trên bản chép, đặt tin từ 10/12 (8 ngày) về chưa đọc thì 60 người nhiều tin nhất đều khớp; đặt cũ hơn nữa thì 3 người lệch, ví dụ 129 so với 75.
- Bấm Hoàn tác của "Đã xem hết" thì hộp chuông đóng, vì ô Hoàn tác nằm ngoài hộp. Có từ trước Đợt 23.
- Trình duyệt mở PISA lần đầu không bật tin góc màn, chỉ ghi mốc. Có từ trước; chuông vẫn có tin.
- `prDot22c.tests.ts` đỏ trên Windows khi `ChuyenLopPanel.tsx` xuống dòng kiểu CRLF. Tệp đúng như trong kho thì xanh.

## Để bấm thử cuối

1. Mỗi vai mở chuông: câu đọc hiểu ngay, bấm tin nào mở đúng chỗ đó.
2. Dòng gộp nhiều HV: trải, bấm một HV, quay lại.
3. Đánh dấu một tin trong dòng đang trải, xem ở tab Đã đánh dấu, bỏ đánh dấu.
4. Để trang mở, nhờ người khác giao việc: tin góc màn hiện 6 giây, rê vào thì giữ, bấm thì mở việc.
5. Sáu mục của `ban-giao-dot-23a.md`.
