# Khung v75 · ba vai soi (26/12)

Dựng: `node thiet-ke/v75/dung.mjs <tệp ra>`. 106 màn, 12 mục. Ba người soi (không phải người vẽ) mở và bấm thật ở 1440 và 1280: 99 lỗi, đã sửa 98; lỗi còn lại là tên hạng mục "Chấm bài" khác tên việc "Chấm Test", giữ theo luật. PTA xem lại từng màn trước khi gửi.

## Vai nào vướng gì

| Vai | Vướng | Đã sửa |
|---|---|---|
| GV | Mở "Chấm Test" không tới đúng lớp · đổi chi nhánh số không đổi · nút Vắng xa nút Lưu · Hoàn tác làm mất chữ vừa gõ | Mở đúng lớp, đúng tuần · số theo đúng chỗ đang lọc · Vắng cạnh Lưu · Hoàn tác trả đủ chữ và điểm |
| GVCN | Khối "Chưa chấm đủ" đẩy phần của mình xuống · khung Công việc ở Hồ sơ Lớp chỉ có số · Đổi bước SOS mất tuyến ngay | Khối gập sẵn · thấy ngay 3 việc gấp nhất, mở ra chia theo người · Đổi bước chỉ đổi khi xác nhận |
| TVV | Có vi phạm mới mà không có tin · Esc đóng cả khung, mất chữ · số việc nhảy giữa các màn | Có tin ở chuông · Esc chỉ đóng hộp nhỏ · một số cho mọi màn |
| Head | Bấm đúp duyệt hai thẻ · lý do bị cắt · Tổng quan bị khối chấm bài chiếm nửa màn · chưa thấy phương án nào hiệu quả | Khoá bấm đúp · lý do hiện đủ · chỉ 5 dòng gần hạn nhất · thêm cột "Phương án tốt nhất" |
| GĐCN, CX, BPXL, Admin | BPXL thấy Ý thức, Case · dòng họp mở nhầm HV · Admin có nút Duyệt | Ẩn theo quyền · mở đúng HV · Admin không còn khối Chờ duyệt |

## Chủ SP quyết

1. Danh sách Học Viên: ① hộp Lọc (khuyên) hay ② cột ô tích bên trái.
2. Hồ sơ Lớp: ① khung Công việc riêng (khuyên) hay ② cột phải.
3. Duyệt: ② hai cột (khuyên) hay ① mở tại dòng. Đọc kỹ 20 thẻ: ② 23 lần bấm, ① 43.
4. HV đổi lớp hoặc quay lại học: kỳ Kết quả PA kế có khi chỉ còn 1 tuần. Khuyên đếm đủ 4 tuần từ hạn vừa đặt.
5. Xác nhận N492: nút Khôi phục vi phạm máy tự rút; xoá kỹ năng rồi Hoàn tác thì rút Case chưa ai làm.

## PTA đã chọn, không ý kiến thì giữ

- "Chưa hiệu quả" ở Phân tích: dưới nửa số HV tăng điểm, hoặc trung bình không tăng.
- Yêu cầu "Sửa thông tin · Khác", PA thứ tư, WL thiếu thư cảnh cáo: hết hạn vẫn nằm chờ Head.
- Phân tích SOS mặc định 3 tháng gần nhất.

## Giới hạn của bản vẽ

- Số ở mục 9 và vấn đề từng HV ở Phân tích lớp là số mẫu.
- Biểu đồ Hồ sơ HV chưa đổi được kỹ năng, tháng. Vài nút ở khung vi phạm (đổi người, sửa hạn, tệp, liên kết) chỉ hiện "Mở như web đang dùng".
- GĐCN và CX chung một vai ở thanh chọn. Lên web thì CX chỉ duyệt thẻ Ý thức.
- Tên HV, GV đều bịa.
