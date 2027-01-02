# Đợt 99 · Lịch sử vi phạm của lớp gom theo từng HV (N641)

Model: Sonnet bản mới nhất · high (phương án B: Opus bản mới nhất · medium). Loại: nhỏ, theo mẫu sẵn có, không cần bản mẫu (K10). Không migrate, không đổi quyền, không đổi máy chủ.
Luật: N641, N115, N246, N300, N423, N494; CLAUDE.md K4, K5, K6, K9, K11.

## Hiện trạng (đọc mã 02/01)
- Hồ sơ lớp › tab Ý thức - Vi phạm › tầng **Lịch sử** (`LichSuVp`, `DsLichSu` trong `web/src/modules/yThuc/TangViPham.tsx`, gọi ở `ClassYThucCard.tsx`): mọi HV trộn chung một danh sách theo ngày, tên HV là cột thứ hai, 10 dòng rồi "Xem thêm". Muốn biết một HV đã vi phạm gì phải dò cả danh sách.
- N115 (02/12) đã chốt "lịch sử vi phạm từng HV rõ"; Đợt 40b đổi sang danh sách chung.
- `DsLichSu` không có `tenHv` thì đã bỏ cột HV (đang dùng ở Hồ sơ HV và ở tầng Bậc của HV).
- Bảng lớp cắt ở 150 dòng (`catLs`); HV thiếu dòng thì đọc `/students/:id/y-thuc` khi bấm (`LsTai`). Bản chép: lớp nhiều nhất 66 vi phạm trên 13 HV, thường 2 vi phạm mỗi HV.

## Làm
1. **Mỗi HV một nhóm.** Dòng đầu nhóm: tên HV (bấm sang hồ sơ HV như nay, HV không mở được hồ sơ thì là chữ thường), chip bậc nay của HV, số mục. Dưới là các mục của HV đó, mới nhất trước: Ngày · Vi phạm · Người ghi · Kết quả. Bỏ cột Học viên.
2. **Mở sẵn**, không phải bấm mới thấy. HV có mục gần nhất đứng trước. Mỗi HV hiện 3 mục, còn thì "Xem thêm n" ngay trong nhóm; bấm lại thì thu gọn. Mọi HV có lịch sử đều hiện, không giấu HV sau một nút nữa.
3. Hàng tên cột chỉ một lần ở trên cùng. **Cột thẳng nhau giữa mọi nhóm**, kể cả khi chỉ một nhóm có nút (Khôi phục, Xử lý).
4. Nhóm phân biệt bằng khoảng cách và dòng đầu đậm, một nét mảnh giữa hai HV. Không thẻ lồng thẻ, không tô nền từng nhóm.
5. Giữ đủ: lọc Mọi nhóm, Tìm HV, Tất cả / Việc của tôi / Tôi ghi (HV không còn mục nào khớp thì nhóm ẩn, số đếm theo phần đang hiện) · bấm vi phạm ra hộp chi tiết · bấm lần xử lý, bậc ra khung Xử lý vi phạm (N423) · Khôi phục (N300) · dòng lớp cũ mờ, ghi mã lớp · Đã rút, Không xử lý, Nhắc nhở.
6. **Lớp bị cắt 150 dòng:** HV thiếu dòng thì bấm "Xem thêm" là đọc đủ cho riêng HV đó; HV bị cắt hết dòng vẫn có nhóm với số đúng (`soLsEm`). Bỏ nút "Xem đủ theo từng HV" ở cuối vì không còn cần.
7. Link từ việc, từ chuông vào `?hv=` : nếu HV chỉ có lịch sử thì cuộn tới nhóm của HV đó.
8. Lớp thường dùng chung, đổi theo. Hồ sơ HV, tầng Bậc của HV, tab Tình hình học tập - SOS: không đổi.

Dùng lại `DsLichSu` (chế độ không cột HV) cho từng nhóm, không viết bộ dòng thứ hai.

## Kiểm
- Lớp 1 HV có lịch sử; lớp 13 HV, 66 mục; HV có 1, 3, 4, 20 mục; HV hai lớp cũ; lớp đã kết thúc; lớp trên 150 dòng.
- Lọc nhóm, tìm HV, Tôi ghi: số ở đầu tầng, số ở từng HV khớp số dòng.
- Tên HV dài, nhiều nhóm vi phạm trên một dòng, mô tả dài ở 1280: không cắt tên, không lệch cột.
- Vai GVCN, GV bộ môn (chỉ "Tôi ghi"), TVV, Head; GV dạy bổ trợ (tên là chữ thường).
- Bàn phím: Tab qua tên HV, vi phạm, bậc, Xem thêm đều thấy viền.
- Sửa phép kiểm cũ đang đòi danh sách chung (`prDot40b.tests.ts`, `thanhPhanChung.tests.ts`) kèm ghi chú N641.
- Ảnh 1440 và 1280, nền tối, trước và sau, cả tab; thêm một ảnh sau khi bấm "Xem thêm".
- Tốc độ + compute: không thêm request lúc mở tab; chỉ HV thiếu dòng mới đọc thêm khi bấm.

## PTA tự quyết, báo chủ SP
- Mỗi HV hiện sẵn 3 mục mới nhất; HV có vi phạm gần nhất đứng trước.
