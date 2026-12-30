# Bàn giao Đợt 69: thang bậc vi phạm của lộ trình RF (N568)

Nhánh `claude/dot-69-bac-rf-1547e3`. Không migrate, không sửa lần xử lý đã ghi. Chưa chạy `npm run check` (PTA chạy khi gộp).

## Đã làm
- HV lộ trình RF đi thang RP1 › WL1 › RP2 + M › WL2 › RP 3.1 › RP 3.2…; lộ trình khác giữ nguyên từng chữ.
- Hai mã mới: `rp_1` (bậc 1), `rp_2_meeting` (bậc 4). Số bậc giữ như cũ nên so bậc, thống kê không đổi.
- Lộ trình lấy từ `learning_cycles.route` của lộ trình đang tính (`EmYThuc.rf`), không theo lớp, không thêm câu SQL nào.
- `kindCuaBac`, `bacKeTiep`, `dongThang`, `bacHoacNgoaiThang` nhận `rf` **bắt buộc**: nơi gọi mới quên lộ trình thì `tsc` đỏ.
- Danh sách bậc của một HV lấy ở một hàm `thangCua(rf, giu)`. `giu` = bậc HV đang ở hoặc đã khai: HV RF còn ở RP 1.2, RP 2.2 thì bậc đó vẫn hiện.
- Máy chủ chặn khai RF ở bậc 2, 5 (400) và chặn đề xuất mã không thuộc thang của HV.
- Thẻ duyệt của HV RF mang `rf: true` trong `du_lieu` để thẻ đọc đúng tên bậc; HV khác không thêm gì.
- "Khai cấp bậc" cả lớp: mỗi HV hàng chip theo thang của mình. Chọn lẫn hai thang thì "Đặt bậc" chỉ có các bậc chung, ghi cả hai tên ("RP 1.1 / RP1").
- Thống kê, Excel: RP1 cộng vào dòng RP 1.1, RP2 + M cộng vào dòng RP 2.1 + M. Nút "?" ở Phân tích và Hướng dẫn (GV, Head, CX) có thang RF.

## Cách hiểu đã chọn (PTA, chủ SP xem lại nếu khác ý)
1. HV RF đã xử lý RP 1.1 từ trước: **bậc hiện tại ghi "RP1"**, dòng Lịch sử vẫn ghi "RP 1.1" (tên lúc ghi). Bậc 4 cũng vậy: hiện "RP2 + M", Lịch sử "RP 2.1 + M".
2. HV RF đang ở RP 1.2 (bản chép có HV như vậy ở hai lớp): dòng thang có thêm ô RP 1.2, bậc kế là WL1.
3. Chữ "RP1", "RP2" trước đây tự đổi thành "RP 1.1", "RP 1.2" khi hiện. Nay để nguyên, vì là tên bậc của RF. Trên bản chép, máy chỉ từng lưu "Report 1", "Report 2" (vẫn đổi như cũ); "RP1", "RP2" đều do người gõ.
4. Lớp đã kết thúc: bậc ghi đúng tên lần xử lý đã ghi ở lớp đó, kể cả khi HV nay đã sang RF.
5. Thẻ duyệt của HV RF gửi trước khi lên bản chưa có cờ `rf` nên còn hiện tên bậc cũ tới khi được duyệt.
6. Hai câu gợi ý ở ô ghi chú khai bậc đổi ví dụ "RP 1.1", "RP 1.2" thành "WL1" để đúng cho cả hai thang.

## Phép kiểm
- Mới: `prDot69.tests.ts`, 13 ca, đỏ trước rồi xanh.
- Cũ phải đổi:
  - `prDot10b` (2 chỗ đầu): "RP1" trần không còn đổi thành "RP 1.1" (mục 3 ở trên).
  - `prYt4`: thêm tham số `false` khi gọi hàm, giá trị mong đợi giữ nguyên; ca "Khai bậc" đọc mã nguồn, trỏ sang danh sách bậc theo thang HV.
  - `prDot10b` thêm một chỗ: ca soát tên bậc cũ trong mã nguồn cho phép "RP1", "RP2".
- Đã chạy lại 262 tệp phép kiểm có đụng vi phạm, họp, báo PH, duyệt, phân tích, bản Anh, deploy: đạt hết sau khi sửa. `tocDo.run.js` 99/99, `tsc` web sạch, `kiem-css` sạch.
- `kiem.mjs` còn 3 mục "phải sửa" đều có từ trước, không nằm ở dòng đợt này sửa.

## Tốc độ + compute
Không thêm request, không thêm câu SQL: cột `route` đã có sẵn trong câu đọc lộ trình.

## Để bấm thử cuối
Lớp có cả HV RF và HV lộ trình khác, vai GVCN, Head, TVV:
1. HV RF chưa có bậc: xử lý lần lượt tới RP 3.1. WL1, WL2 thiếu thư thì bị chặn. RP2 + M sinh Xếp lịch họp và Kết quả họp với PH.
2. TVV mở Trao đổi với PH: tên bậc là RP1, RP2 + M.
3. HV RF gửi "Không nâng bậc VP" và "Vượt bậc": thẻ của Head ghi đúng tên bậc và bậc kế.
4. Thu hồi lần WL1 của HV RF: câu hỏi ghi bậc về RP1.
5. Khai cấp bậc cả lớp, chọn một HV RF và một HV khác, "Đặt bậc": mỗi HV nhận đúng tên bậc; Hoàn tác được.
6. Phân tích › Ý thức, Excel: tổng số lần xử lý không lệch sau khi có RP1, RP2 + M.
