# Bàn giao 75a · N578: Báo cáo PH nhiều lớp chung một dòng

Nhánh `claude/dot-71f-cong-viec`. Phép kiểm `server/src/tests/prDot75a.tests.ts` (trước khi sửa đỏ cả năm). Chưa chạy check đầy đủ, chưa mở PR, chưa deploy.

## Đã sửa
- **Dòng "n lớp"**: từ hai lớp trở lên, cùng kỳ báo cáo, cùng khoảng hạn, cùng người giữ (và cùng Khẩn hay không) → một dòng "2 lớp · Báo cáo PH · Tháng 12". Sửa ở hàm gộp chung `gopDeHien` (`shared/domain/gopViec.ts`), không có đường gộp thứ hai.
- **Bấm mở ra từng lớp**: mã lớp và "3/10 HV" (HV đã viết đủ phần của người giữ / tổng). Bấm một lớp mở đúng panel viết của lớp đó. Mỗi lớp vẫn là một việc: số ở menu, đầu mục, badge không đổi.
- **Lớp vừa viết xong** nằm cuối nhóm, không tính vào "n lớp"; xong hết thì ra từng dòng (như dòng "n HV", N409).
- **Hai kỳ khác nhau của cùng một lớp** không gộp thành "2 lớp".
- Dòng một lớp đứng riêng cũng ghi "3/10 HV" thay "Cả lớp", như mẫu. Người chỉ còn giữ một HV thì vẫn ghi tên HV đó.
- Máy chủ thêm `hvBc` (đã đủ / tổng) cho dòng Báo cáo PH, lấy từ số đã đếm sẵn, 0 câu SQL thêm.

## Khung Nhắc việc
Phần gom và chữ của dòng đã xong ở `shared/domain/chuong.ts` (`gomNhacViec` nhận thêm ngày hôm nay, `dongNhac`), có phép kiểm D75a-5. Từng lớp ở khung đã ghi "3/10 HV". Phần vẽ dòng "n lớp" xổ được nằm ở `web/src/modules/platform/NhacViec.tsx`, thuộc thư mục cấm sửa: đã hỏi PTA, **chưa làm**.

## Bảng K19
| Mã câu | Trả lời | Phép kiểm |
|---|---|---|
| Có việc nào mất khỏi danh sách không | Không: mọi người của dữ liệu mẫu, mỗi việc có mặt đúng một lần | D75a-3, D25d-1g |
| Số có đổi không | Không: `donViDem` đếm từng lớp | D75a-2, D75a-5 |
| Việc nào không được chung dòng | Khác kỳ, khoảng hạn, người giữ, Khẩn | D75a-1 |
| Mở, lưu riêng từng lớp | Có: dòng con là chính việc của lớp | D75a-4, ảnh `sau-mo-lop-1440` |

## Tốc độ + compute
Không thêm request, không thêm câu SQL. `tocDo.run` 99 mục đạt; băm TD4-a bỏ trường mới `hvBc`, 11 băm cũ trùng (không chụp lại).

## Kiểm
- Phép kiểm liên quan: 77 tệp. Đỏ còn lại là bốn ca có sẵn khi chạy lẻ nhóm (`sosV3` ×3, `keHoachTest`), đỏ cả ở mã trước đợt này.
- Phiên giả của `prDot25d` thiếu ngày hôm nay (app thật luôn có), nên dòng Kết quả PA vẽ lỗi ngay khi phép kiểm chạm tới. Đã thêm ngày vào phiên giả; không phải lỗi trên app.
- Máy kiểm: 3 chỗ "phải sửa" có từ trước (dòng bấm được bằng chuột, bên trong có nút thật cho bàn phím).

## `ponytail:`
Không có chú thích mới.

## Để bấm thử cuối
- GV nhiều lớp, cuối tháng: xổ dòng "n lớp", viết xong một lớp → lớp đó xuống cuối nhóm, số giảm một; Hoàn tác thì về lại.
- Head xem "Của GV": hai GV cùng lớp là hai dòng riêng.
- Khung Nhắc việc sau khi có phần vẽ.
