# Bàn giao Đợt 23b · hộp chuông và tin góc màn (N397)

Nhánh `claude/dot-23b-chuong-man-hinh-ecd2b1`, gồm cả 23a, đã gộp main tới Đợt 20c. Phần máy chủ: `ban-giao-dot-23a.md`. Khớp mockup và bảng trước → sau: `khop-khac.md`.

## Đã bấm trên dữ liệu mẫu

- Mở chuông thì số về 0; số trên nút bằng số dòng chưa đọc.
- Trải dòng gộp, ✓ cả dòng, tải lại vẫn đã xem; bấm một HV thì mở đúng việc.
- Đã xem hết rồi Hoàn tác: đủ 12 chấm.
- Việc còn 45 phút, hai tab cùng mở: một tin. Làm xong thì tin mất, Hoàn tác thì hiện lại.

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
