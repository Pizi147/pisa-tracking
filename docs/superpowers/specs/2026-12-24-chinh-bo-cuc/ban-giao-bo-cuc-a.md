# Bàn giao · Chỉnh bố cục, phần A (N431)

Viết 24/12/2026. Nhánh `claude/bo-cuc-a`, bốn commit A1 đến A4 cộng tệp này. Kế hoạch: `ke-hoach.md` cùng thư mục. Số PR, sha và kết quả check nằm ở mô tả PR. Ảnh cặp gửi thẳng cho chủ SP trong phiên, không commit. **Chủ SP duyệt ảnh 24/12. Chưa gộp (PR 3425).**

`npm run check` đầy đủ chưa chạy hết trên commit cuối, vì chủ SP bảo PR giao diện này không cần. Hai phép kiểm từng đỏ (`prTu` LG-7, `prEn` EN-VIEC) đã sửa, chưa chạy lại.

Phần B chưa làm (đợi Hạng mục vào main).

## Đã làm

| Mục | Kết quả |
|---|---|
| A1 | Ghim xanh ở mọi ô chi nhánh. Tài khoản, Đã xoá (cả Lưu trữ), Họp đơn vị, Speaking CN khác đổi sang ô chung; Học viên & Lớp có viền xanh khi đang chọn một chi nhánh |
| A2 | "Tình hình" nằm ngay dưới "Chờ duyệt"; đầu trang chỉ còn mã tuần; số trong bảng cùng 14 / 600; 1280 mỗi hàng một dòng phụ, "+n" thấy đủ |
| A3 | Giáo viên: tên thẳng một cột, số % cùng cỡ. Ý thức: GVCN thẳng tiêu đề, "/sĩ số" treo bên phải số. Thi thật: "Sắp thi" dưới "Từng kỹ năng", ngày thi dd/mm/yy |
| A4 | Tài khoản gộp vai, cột "Chấm S" riêng. Đã xoá đúng bề rộng kế hoạch. Tutor bỏ hai nút lặp. Lịch Test bốn môn bằng nhau, chưa có điểm ghi "—" |

## Chỗ tự quyết, cần PTA hoặc chủ SP nhìn

- **Cột "Chấm S" ghi ✓**, không lặp lại chip "Chấm S" ở từng dòng. Rê chuột vẫn ra lời giải thích cũ.
- **Head một chi nhánh** không còn thấy tên chi nhánh ở đầu trang Tổng quan: kế hoạch bỏ chữ đó, mà ô chọn tự ẩn khi chỉ có một chi nhánh.
- **Đã xoá, dòng đã khôi phục** (Quản trị): cột nút 120 px không đủ chỗ, nên "Đã khôi phục · ai · ngày" xuống dòng phụ dưới tên mục.
- **Bảng vận hành** (ngoài kế hoạch): thêm lề tiêu đề cột "Người" để thẳng tên. Tiêu đề sắp xếp được ở bảng chung (`Bang.tsx`) lùi 4 px, nên cột này phải chỉnh theo.

## "12 / 7" ở Ý thức: công thức đúng, không sửa

Số trước = mọi HV có vi phạm ghi ở lớp đó trong kỳ, gồm cả HV đã rời lớp (`yThucPhanTich.ts`). Số sau = HV đang học ở lớp lúc này. HV rời lớp thì số trước lớn hơn số sau.

## Còn lại, không thuộc phần này

- **Lịch Test lớp PET (năm môn)**: vẫn 164 / 203 px như cũ, kế hoạch chỉ nói bốn cột.
- **Lưới Lịch Test** dùng chung `web/src/modules/cham/LuoiThuong.tsx` của Đợt 26. Phiên này không sửa tệp đó, chỉ thêm hai dòng ở `index.css`. Đợt 26 đổi số cột của lưới thì xem lại hai dòng ấy.
- **Bảng vận hành ở 1280** cuộn ngang 66 px, tiêu đề "Case & phương án" và "Ý thức & phối hợp" chật. Có từ trước, không đổi.
- **`HOP_DON_VI_BAT` đang tắt**: trang Họp đơn vị chưa hiện cho người dùng. Ảnh chụp bằng cách bật cờ trong trình duyệt, mã không đổi.

## Để bấm thử cuối

| Vai | Bấm | Phải thấy |
|---|---|---|
| Quản trị | Tài khoản: ô chi nhánh chọn một chi nhánh, "Toàn hệ thống", rồi Tất cả | Danh sách lọc đúng, địa chỉ trang giữ giá trị như trước |
| Quản trị | Đã xoá: lọc chi nhánh, Khôi phục một mục | Mục hiện "Đã khôi phục · tên · ngày" dưới tên |
| Quản trị, Head | Tổng quan 1280: bấm "+n" ở cột Loại, bấm số quá hạn, bấm "+ người" | "+n" mở đủ các loại, số mở panel như cũ |
| Quản trị | Phân tích › Giáo viên: mở "›" một GV nhiều chi nhánh | Dòng con thụt vào, tên các dòng khác không nhảy |
| Quản trị | Phân tích › Thi thật: đổi kỳ sang kỳ chưa có kết quả | "Sắp thi" nằm dưới câu "Chưa có kết quả" |
| GV Speaking | Công việc › Speaking CN khác: đổi chi nhánh | Danh sách lọc đúng, số cạnh từng chi nhánh đúng |
| Head tutor | Tutor khi danh bạ trống | Một dòng chữ; Tải danh sách, Thêm tutor vẫn ở đầu trang |
| Head | Test › Lịch: mở lớp thường, nhập điểm một ô | Ô nhập đủ chỗ, "—" đổi thành số môn đạt |
