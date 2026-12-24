# Bàn giao Đợt 21c · Việc 4 "Không có gì đổi thì không gửi lại"

**Kết quả: dừng trước khi viết mã.** Phần lợi còn lại quá nhỏ so với rủi ro hiện số cũ. Không có thay đổi mã, migrate hay giao diện nào. Đo trên main `738bba116`, ngày 24/12.

## Số đo

Turso giả, `scripts/do-turso-gia.mjs`, kết nối ấm, một lần chạy cho mỗi mức trễ, mỗi đường lấy trung vị 3 lượt. Dữ liệu mẫu nhân lên của Đợt 21b, KHÔNG phải bản chép thật. "Bớt được" là thời gian cả trang trừ thời gian một lượt chỉ có câu phiên, tức mức tốt nhất mà "không đổi" có thể đạt.

| Đường | Bớt được, trễ 4 ms | Bớt được, trễ 20 ms | Gói nén |
|---|---|---|---|
| GV `/my-work` | 131 ms | 121 ms | 6,6 KB |
| GV `ho-so` (phần đầu) | 175 ms | 167 ms | 14,0 KB |
| GV `/hoc-vien-lop` | 165 ms | 156 ms | 6,9 KB |
| GV `/students/:id` | 25 ms | 39 ms | 5,2 KB |
| GV `/cases/:id` | 14 ms | 34 ms | 1,9 KB |
| Head `/my-work` | 56 ms | 70 ms | 3,4 KB |
| Head `ho-so` (phần đầu) | 117 ms | 124 ms | 13,9 KB |
| Head `/hoc-vien-lop` | 251 ms | 271 ms | 28,4 KB |
| Head `/students/:id` | 20 ms | 36 ms | 5,2 KB |
| Head `/cases/:id` | 15 ms | 31 ms | 2,0 KB |
| Quản trị `/my-work?nguoi=tat-ca` | 553 ms | 524 ms | 71,6 KB |

Sau Đợt 20, mỗi trang còn 4 đến 5 lượt mạng. "Không đổi" vẫn cần một lượt.

## Lợi một ngày, mức trần

Kế hoạch tính 1.898 lượt, 771 s từ log trước Đợt 19. Tính lại theo hai cách:

| Cách tính | Giây | Credit compute |
|---|---|---|
| 1.898 lượt × 81 đến 90 ms (trung bình 13 đường, không trọng số, không tính "Tất cả") | 153 đến 171 | 0,4 đến 0,5 |
| 771 s × tỉ lệ còn lại sau Đợt 20 trên bản chép thật (5.672 → 2.780 ms) | không quá 378 | không quá 1,05 |

Cộng băng thông khoảng 0,3 credit. Tổng trần khoảng 0,7 đến 1,3 credit một ngày, so với 17 credit của ngày 22/12.

Lợi thật thấp hơn trần, chưa đo được thấp hơn bao nhiêu vì phiên này không có log:
- Log không ghi tên người, nên 1.898 lượt gồm cả lượt của hai người khác nhau mở cùng địa chỉ.
- Web phải còn giữ bản cũ. Tải lại trang, đổi tài khoản hoặc chính mình vừa lưu thì bản cũ đã bị xoá.
- Trang phụ thuộc giờ và lượt có quét tới hạn phải chạy đầy đủ.

## Rủi ro đã thấy khi đọc mã

1. **Cách tăng số trong kế hoạch có kẽ hở.** Kế hoạch tăng ở lần ghi đầu tiên của mỗi lời gọi. Lời gọi có nhiều giao dịch thì người khác đọc xen giữa sẽ giữ số mới nhưng thiếu lần ghi sau, và tiếp tục được trả "không đổi". Muốn đúng phải tăng ở mọi giao dịch và mọi câu ghi lẻ.
2. **`gioNay()` không bắt đủ trang phụ thuộc giờ.** Có 8 tệp tự so với `Date.now()`: `yThuc/tinhHinh.ts`, `yThuc/traLai.ts`, `loTrinh/buocTiep.ts`, `tutors/trang.ts`, `worklist/theoDoiViec.ts`, `worklist/giaoViec.ts`, `cases/cases.ts`, `fasttrack/absence.ts`. Hai tệp nữa dùng giờ trong câu SQL: `yThuc/access.ts`, `worklist/hieuLuc.ts`. Bỏ sót một chỗ thì nút Hoàn tác hoặc danh sách 7 ngày hiện sai. Chỗ viết sau này cũng phải nhớ.
3. **`nhoDoc` của `/hoc-vien-lop` giữ kết quả tới 60 giây theo tiến trình.** Gắn số mới vào kết quả cũ thì web giữ bản cũ tới lần lưu kế tiếp. Đây lại là một trong các trang có lợi nhiều nhất.
4. **Mọi lần lưu của mọi người phải ghi thêm cùng một dòng.**

## Quyết định

**Đã quyết 24/12: "Chờ log mới".** Khuyến nghị lúc hỏi: bỏ, hoặc chờ log Netlify 24 giờ sau khi Đợt 20 và 21 lên bản chính. Chỉ xem lại nếu log mới cho thấy lượt mở lại khi chưa ai lưu còn tốn trên 400 s một ngày (khoảng 1,1 credit).

## Chưa làm

- Không viết phép kiểm, không chạy `npm run check`, `/security-review`, `/code-review`: không có mã để rà.
- Chưa đo trên bản chép dữ liệu thật.
- Để bấm thử cuối: không có.
