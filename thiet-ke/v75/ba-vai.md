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

## Lượt 2 · sau góp ý N493 (26/12 trưa): Danh sách Học Viên, Công việc, Đang theo dõi, Duyệt

Một người không phải người vẽ bấm 34 màn: 33 lỗi, đã sửa. Còn báo "Mở như web đang dùng" ở vài nút không đổi so với web.

| Vai | Vướng | Đã sửa |
|---|---|---|
| GV, GVCN | ⋯ cạnh HV thiếu mục · mở việc cuối danh sách thì mất dòng đang mở · Việc tiếp bỏ sót HV | Đủ mục như web · dòng đang mở luôn thấy và được tô · đi đúng thứ tự |
| TVV | Bổ sung ngày thi không có ô nhập · hai việc cùng tên khó phân biệt | Có ô nhập · tên việc ghi rõ lý do |
| BPXL | Thấy bậc, nội dung vi phạm khi quay lại việc chính · thừa bộ lọc của quản lý | Ẩn hết theo quyền · bỏ bộ lọc |
| Head | Chốt lộ trình, Phân công GV mở ra không có bảng · việc mình giao chỉ đọc | Đủ bảng và ô chọn · sửa được người, hạn, mô tả, đóng việc |
| GĐCN | "Kết quả họp" không rõ họp vì gì | "Kết quả họp Vi phạm", "Kết quả họp SOS" |

## Chủ SP quyết

Đã quyết (N493): Danh sách = cột ô tích bên trái · Duyệt = hai cột.

Còn chờ:
1. Hồ sơ Lớp: ① khung Công việc riêng (khuyên) hay ② cột phải.
2. HV đổi lớp hoặc quay lại học: kỳ Kết quả PA kế có khi chỉ còn 1 tuần. Khuyên đếm đủ 4 tuần từ hạn vừa đặt.
3. Xác nhận N492: nút Khôi phục vi phạm máy tự rút; xoá kỹ năng rồi Hoàn tác thì rút Case chưa ai làm.
4. Đang theo dõi thêm một mẩu sau tên việc (bậc, MT, lớp mới), khác N358 "chỉ tên việc chính". Khuyên thêm.

## PTA đã chọn, không ý kiến thì giữ

- "Chưa hiệu quả" ở Phân tích: dưới nửa số HV tăng điểm, hoặc trung bình không tăng.
- Yêu cầu "Sửa thông tin · Khác", PA thứ tư, WL thiếu thư cảnh cáo: hết hạn vẫn nằm chờ Head.
- Phân tích SOS mặc định 3 tháng gần nhất.

## Giới hạn của bản vẽ

- Số ở mục 9 và vấn đề từng HV ở Phân tích lớp là số mẫu.
- Biểu đồ Hồ sơ HV chưa đổi được kỹ năng, tháng. Vài nút ở khung vi phạm (đổi người, sửa hạn, tệp, liên kết) chỉ hiện "Mở như web đang dùng".
- GĐCN và CX chung một vai ở thanh chọn. Lên web thì CX chỉ duyệt thẻ Ý thức.
- Tên HV, GV đều bịa.
