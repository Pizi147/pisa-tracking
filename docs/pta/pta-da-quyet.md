# Việc PTA tự quyết, chủ SP xem một lượt trước deploy (N439)

Mỗi dòng: ngày · phần · đã chọn gì. Chủ SP không ưng chỗ nào thì sửa ở PR kế. Xem xong thì xoá dòng.

## 24/12

Chọn bước SOS (N434), chi tiết ở mục "Chờ PTA" của `docs/superpowers/specs/2026-12-24-chon-buoc-sos/ban-giao-chon-buoc-sos.md` (vào kho cùng PR N434):

- Nhận 13 chỗ phiên code đã chọn: 1 đến 8 và 10 đến 14.
- Mục 9: chữ tiếng Anh của nút "Mở tuyến" đổi thành "Open flow" nếu không màn nào khác dùng chung.
- GVCN hết việc riêng (chỉ còn chờ Head, TVV, CX) thì việc chính sang "Đang theo dõi", đúng luật cũ N206.

Đợt 29, check nhanh (N439), không đụng màn hình:

- Nhận kết quả dù chạy một máy không nhanh hơn; lợi thật là chia hai máy, chờ 6 phút thay vì 10. Không tách thêm tệp kiểm nào.

Ảnh đại diện (N438), chỗ khung v71 không vẽ:

- Panel hộp 720 có ô trạng thái: cột Hạn 220 px thay vì 256, để tên ba chữ đứng một dòng. Ở cửa sổ 1280, lề ô trạng thái 8 px thay vì 16, cùng lý do.
- Khẩn cấp đang bật vẫn giữ nền và viền đỏ.
- Vai dài ở hộp chọn người tự xuống dưới tên, không cắt chữ.
- Ô Phụ trách của Case, chip người ở ô chọn nhiều và dòng Theo dõi của Meeting để như cũ, ngoài kế hoạch.

## 25/12

Sửa SOS tự khép (#3452), không đổi hình:

- Đổi bước SOS theo mức hay số MT mà bước mới còn việc mở thì việc chính ở lại, không tự sang "xong". Trên bản chép có một lượt từng bị.

Đợt 28a, lưu gửi gộp (N437):

- Head dời MT2 vượt MT3 bị chặn, đúng luật N239. Web hiện nay có lúc cho qua vì đọc sai tên một cột khi chạy Turso.
- Nhận số lượt mạng đã đo dù vài thao tác chưa tới đích kế hoạch. Ghi vi phạm nhiều HV, sửa kết quả PA, tạo và sửa việc giao tay chưa gộp.

Đợt 28c, mở app (N437):

- Đến lượt quét yêu cầu thì số chờ duyệt vẫn hỏi riêng, để màn đầu không phải chờ.
- Không gom tiếp câu đọc lúc hàm vừa dậy: phần lợi còn lại nhỏ, phải sửa chỗ nhận phiên đăng nhập.

Đợt 35 (luật mới, phần không đổi bố cục): 12 chỗ luật chưa nói, PTA quyết ở mục "PTA quyết" của `docs/superpowers/specs/2026-12-25-dot-35/ke-hoach.md`. Đáng để ý:

- PA đang chạy: mọi kỳ hai tuần đã qua tới ngày lên bản vẫn là kỳ hai tuần; kỳ sau đó hạn thứ Năm, bốn tuần.
- Ra lệnh chuyển lớp sát ngày: đủ 3 ngày để bàn giao, dù hạn rơi sau ngày HV vào lớp mới.
- Ẩn ở Quản trị các ô số ngày đã thành hạn cố định (Chủ nhật). Chưa ai tự đổi các ô này.
- Bài test quá 30 ngày đếm từ Chủ nhật của tuần thi; Head đã dời hạn xa hơn thì chờ hết hạn đó.

Đợt 36 (việc còn sót): 10 chỗ luật chưa nói, PTA quyết ở mục "PTA quyết" của `docs/superpowers/specs/2026-12-25-dot-36/ke-hoach.md`. Đáng để ý:

- HV thiếu MT: Head thấy việc "Xếp lịch MT", không hạn, không có nút Bỏ qua. Hết khi xếp đủ hoặc khi Head giảm Số lượng MT. Đếm 25/12: chưa HV nào đang thiếu.
- Từ Fast Track về lớp thường thì Số lượng MT để trống, không mang số cũ theo.
- Hoàn tác đổi lớp ở "Học tiếp" vẫn chỉ trong 15 phút, nay mở lại trang vẫn còn nút.
- Head giao tay việc báo PH cho ai thì người đó báo PH; còn lại Head chỉ gán TVV.
