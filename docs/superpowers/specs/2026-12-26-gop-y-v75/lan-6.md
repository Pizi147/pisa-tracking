# Góp ý khung v75, lượt 6 (N498, 26/12)

Lời chủ SP và mô tả ảnh: `plan.md` N498. Khung đã sửa xong; phần dưới là điều phiên code phải mang theo.

## 1 · SOS ở Hồ sơ Lớp
- **Hai chỗ bấm trên một dòng:** mũi tên đầu dòng mở lịch sử ngay dưới HV; phần còn lại của dòng vẫn mở tuyến SOS như cũ. HV chưa có đợt trước thì không có mũi tên.
- **Mỗi MT từng SOS một thanh**, mới nhất trên cùng, cùng cột với dòng HV: MT và tuần · mức · kỹ năng · Overall · Kỳ vọng · so với đợt trước · ngày xong. Bấm thanh ra chi tiết đợt đó. Web mở trang thì gập hết; khung mở sẵn một HV để xem.
- **Cột "So với đợt trước":**

| Đợt này so với đợt ngay trước | Chữ | Màu |
|---|---|---|
| không còn SOS | ✓ Không SOS (N506 ④) | xanh |
| mức nhẹ hơn, hoặc cùng mức mà ít kỹ năng hơn | Tiến bộ | xanh |
| cùng mức, số kỹ năng bằng hoặc nhiều hơn | Không tiến bộ | vàng |
| mức nặng hơn | Nặng hơn | đỏ |
| chưa có đợt trước | Đợt đầu | nhạt |

  W1 và W2 tính là một kỹ năng Writing. Dòng nhỏ dưới chữ ghi số thật: "SOS 2 → SOS 1", "2 → 1 kỹ năng".
- **Không SOS** (N506 ④, tên cũ "Đã hết SOS"): nhóm riêng cuối bảng, cho HV từng SOS mà MT gần nhất không còn. Thêm theo ý "có cải thiện hay không"; chủ SP chưa nhắc riêng nhóm này.
- Hồ sơ HV giữ thanh gập "SOS các đợt trước" như nay.

## 2 · Phân tích lớp
Bề ngang cột: 17,3 · 11,3 · 24,2 · 21,7 · 12,5 · 13 %. Không cột nào co giãn một mình. Màn 1280 không cắt chữ, nguyên nhân dài thì xuống dòng.

## 3 · Báo cáo tháng / tuần
- **Vùng bấm:** cả ô kỹ năng là nút đổi phần; tên người viết là nút riêng nằm trên, bấm tên không đổi phần. Cùng dáng với thanh kỹ năng ở Tiến độ: tên kỹ năng trên, người viết và số đếm dưới.
- **Trỏ chuột, cả app:** chữ bấm được thì nổi khung nền nhạt bám quanh, KHÔNG gạch chân. Khung vẽ bằng bóng nên chữ không xê dịch. Luật ở cuối `thiet-ke/v75/khung.css`, lúc code đặt vào CSS chung một lần, bỏ các `hover:underline` cũ. Viền khi dùng bàn phím giữ như nay.
- **Phần Chung:** tham khảo là Ý thức (bậc nay), Vi phạm trong tháng (ngày, nội dung, cách xử lý), Xử lý (ngày và lời ghi). Không còn dòng Case; điểm MT giữ như nay. Bấm một vi phạm mở khung Vi phạm của HV. Lấy vi phạm xảy ra HOẶC được xử lý trong kỳ báo cáo. Phần kỹ năng vẫn hiện Case của đúng kỹ năng đó.
- **Quyền:** dữ liệu ý thức chỉ hiện cho người đang được xem tab Ý thức - Vi phạm của HV; không mở thêm quyền. Đọc một lần cho cả lớp, không gọi theo từng HV.
- **Đổi người viết:** đúng `NguoiVietBc.tsx` đang chạy (N459, N463, 32b): Đang dạy lớp · Từng dạy lớp · Người khác… · Về mặc định; bấm tên ở thẻ kỹ năng đổi cả lớp, bấm tên trong khung HV đổi riêng HV đó. Không viết lại hộp này.

## 4 · Chốt lộ trình
Hàng đầu bảng luôn có "Chọn tất cả". Tích từ 1 HV thì cùng hàng hiện "n đã chọn" và ba ô Bước tiếp, Lớp mới, Tuần, thẳng cột của bảng. Chọn ô nào ghi ngay cho các HV đã tích, có Hoàn tác; HV không tích giữ nguyên. Chưa chọn Bước tiếp, hoặc các HV khác Bước tiếp thì Lớp mới và Tuần khoá. Web đang có thanh này (`CuoiKhoaLop.tsx`, `apBar`); giữ luật của nó (kỳ vọng FT, mở lớp mới, Ngay hôm nay), chỉ đổi chỗ đứng.

## 5 · Tiến độ trên lớp
Chia theo tỉ lệ: Học viên 20 · mỗi bài 14 · Bài riêng 24 (cả bảng chưa có bài riêng: 18) · Nhận xét 36; ô tích 4 %. Thay số px ở `lan-5.md` mục 3. "Đã lưu · Hoàn tác" và "Ghi đè" xuống dòng dưới ô nhận xét chung.
