# Đợt 23 phần web (N397): khớp / khác mockup `thiet-ke/v64/chuong.html`

Ảnh cặp mockup | web ở scratchpad phiên 23b, thư mục `cap/` (không commit, K14). Tin mẫu mang tên trong mockup, ngày 24/12/26.

| Khung | Thành phần | Ảnh | Đánh giá |
|---|---|---|---|
| a · Sau | Đầu hộp: tên, Đã xem hết, ✕; ba tab, số cạnh Đang theo dõi | 1 | KHỚP |
| a · Sau | Tin của bạn: ảnh 40 px + dấu loại, ba hàng, hạn hôm nay vàng cam, giờ + chấm bên phải | 1 | KHỚP |
| a · Sau | Vòng ảnh người | 1 | KHÁC (GIỮ): dùng ảnh người chung của app (nền xám có viền, có ảnh đại diện thì hiện ảnh); mockup vẽ nền xanh nhạt không viền |
| a → e | Cỡ chữ | 1 → 6 | KHÁC (GIỮ): theo thang chung của app, 15 thành 16, 17 thành 16 đậm, 19 thành 20; mockup vẽ 15, 17, 19 |
| a · Sau | Tin để biết: biểu tượng nhỏ, câu có số, người làm · lớp | 1 | KHỚP |
| a · Sau | Chân: +n tin cũ, Xem tất cả | 1 | KHỚP |
| b | Dòng gộp đang trải: từng HV, việc, giờ | 1 | KHỚP |
| b | Rê một dòng: nền xám, ✓ và Đánh dấu thay giờ + chấm | 1 | KHỚP |
| b | Tin góc màn: một tin, nhiều tin, "+2 tin nữa" | 2 | KHỚP |
| c | Tư vấn viên, Head, Admin | 3 | KHỚP |
| d | Đã xem hết: chữ nhạt, nút Đã xem hết ẩn | 4 | KHỚP |
| d | Đang theo dõi, Đã đánh dấu (có tin, rỗng) | 4 | KHỚP |
| d | Chưa có thông báo | 4 | KHỚP; dòng mời bật thông báo chỉ hiện khi máy chưa bật nên ảnh web không có |
| d | Đang tải, Lỗi tải + Thử lại | 4 | KHỚP |
| e | Xem tất cả, nhiều nhóm ngày | 5 | KHỚP |
| e | Nền tối, hộp và góc màn | 2, 6 | KHỚP |
| | Bố cục cũ có đầu nhóm kèm "· dd/mm", chip loại tin, số tổng cạnh "Thông báo" | | BỎ theo mockup và thiết kế mục 4 |

17 dòng: 14 KHỚP, 2 KHÁC (giữ mẫu chung), 1 BỎ theo thiết kế.

Ảnh với máy chủ thật (dữ liệu mẫu, tên giả): thư mục `cap/that/`, 18 ảnh, 1440 và 1280, có dòng mời bật thông báo, số trên nút chuông và tin "Sắp tới giờ hạn" (góc màn, hộp chuông, mở việc).

## Thao tác TRƯỚC → SAU

| Thao tác | Trước | Sau |
|---|---|---|
| Bấm một tin | mở đúng việc, thành đã xem, hộp đóng | giữ |
| Nhiều tin để biết cùng loại, cùng ngày | mỗi tin một dòng (chỉ vi phạm được gộp) | một dòng, bấm thì trải từng HV tại chỗ, cả dòng thành đã xem |
| Bấm dòng "n vi phạm mới" | mở tab Ý thức của lớp; trải bằng nút ⌄ | trải tại chỗ; bấm một HV thì mở vi phạm của HV đó |
| Xem ai vắng Test, ai chuyển trong một lượt | bấm nút ⌄ | bấm dòng |
| ✓ một tin, ✓ cả dòng gộp | có | giữ |
| Đánh dấu / bỏ đánh dấu | có, trên từng tin | giữ; dòng gộp thì đánh dấu ở từng HV đã trải |
| Đã xem hết + Hoàn tác | có | giữ; số trong câu đếm theo dòng |
| Ba tab, Xem tất cả, quay lại | có | giữ |
| Chân "Xem tất cả" ở tab Đang theo dõi, Đã đánh dấu | có | ẩn theo mockup (hai tab này đã hiện đủ mọi tin) |
| Thứ tự trong một ngày | tin chưa đọc lên trước | đúng theo giờ (thiết kế mục 4) |
| Rê để xem ngày giờ đầy đủ | rê vào ô giờ | giữ, rê vào bất kì đâu trong dòng (kể cả từng HV đã trải), vì lúc rê ô giờ nhường chỗ cho ✓ và Đánh dấu |
| Đổi Góc nhìn: tin vai đó không mở được | ẩn khỏi hộp | giữ; dòng gộp chỉ đếm và trải các tin mở được |
| Esc, thứ tự Tab, focus về nút chuông | có | giữ; nút ✓ và Đánh dấu tới được bằng Tab |
| Mời bật thông báo trên máy này | có | giữ |
| Mở hộp chuông lúc tin góc màn đang hiện | tin góc màn nằm đè lên hộp | tin góc màn ẩn (hộp đã có tin đó) |
| Tin góc màn | mọi tin mới | chỉ tin của bạn, tối đa ba dòng; 6 giây, rê thì giữ, bấm thì mở như trước |
| Việc còn 1 giờ tới hạn | không báo | một tin "Sắp tới giờ hạn" ở góc màn và chuông; làm xong thì tin mất, Hoàn tác thì hiện lại (Việc 6) |
