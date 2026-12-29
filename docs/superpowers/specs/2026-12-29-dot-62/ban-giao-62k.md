# Bàn giao 62k · Số buổi và Đánh giá band điểm (N547)

Nhánh `claude/dot-62k-band-diem`, cắt từ `01c041696`. Không migrate, không đổi quyền, không mở PR.

| Ý | Trạng thái |
|---|---|
| ① Phương án không có Số buổi | Code xong |
| ② Kết quả PA: một ô "Số buổi" | Code xong |
| ③ Đánh giá band điểm | Chủ SP duyệt 29/12, code xong |
| Mô tả PA hệ thống tạo bỏ "n buổi" | Code xong |

## Đã làm: ① và ②
- **Form phương án** (thêm, sửa, thay, điều chỉnh): không còn ô Số buổi. Đổi loại PA thì số cũ đang ẩn không đi theo.
- **Thẻ PA, cột Case ở hồ sơ, bảng điểm lớp thường, danh sách PA đang chạy, nháp:** không còn "n buổi", không còn "x / tổng". Số cũ vẫn nằm trong dữ liệu.
- **Kết quả PA:** một ô "Số buổi", để trống được. Bỏ "dự kiến" và dòng đếm.
- Lần ghi cũ có "dự kiến" vẫn đọc được ở Lịch sử. Sửa lần đó thì máy chủ giữ nguyên số cũ (`suaKetQua`).
- **Luật kết thúc PA không đổi.** PA một buổi và Bổ trợ miễn phí vẫn đọc số trong dữ liệu để biết lần cuối, bỏ ô không làm luật nào mất số.

## Kiểm (① ②)
- `prDot62k` 7 phép; D62k-1, 3, 4 đỏ trước khi sửa. 27 tệp liên quan: 981 đạt, 2 đỏ (`prDot28a` GB-8: 35 lượt trên trần 34; GB-13: 17 trên trần 16). Hai phép này đỏ y hệt ở `01c041696`, thuộc phần 62b.
- `tsc` web và `build:server` sạch. Chưa chạy `npm run check` đầy đủ.

## Còn chữ "buổi" ở đâu
- Mô tả PA hệ thống tạo mới không còn "n buổi". Mô tả cũ đã lưu vẫn đọc ra số buổi / tuần. Câu báo phụ huynh và thẻ duyệt vẫn nói "n buổi/tuần".
- Giữ nguyên: cột "buổi n/m" của lớp Bổ trợ ở hồ sơ GV, nhật ký cũ của PA, chữ "đếm số buổi" ở Quản trị.
- Dọn sau: `coTongBuoi`, `quyCheSos` máy chủ còn trả về mà web không dùng.

## Mockup ③
`thiet-ke/v78/danh-gia-band-diem.html`: Chốt Case Listening, Writing 2, lớp thường, form Kết quả PA, thẻ chờ Head, Case đã chốt; mỗi form có Trống, Đúng, Sai và nút so với web đang có.

Ba vai soi bằng một agent không phải người vẽ, bấm thật ở 1440: không có lỗi chặn việc, 33/40 theo mười tiêu chí Nielsen (chấm trước khi sửa, không soi lại).

| Vai | Vướng gì | Đã sửa |
|---|---|---|
| TVV | Dòng đọc lại "Điểm" dễ nhầm thành điểm MT1 | Đổi thành "Điểm lúc chốt" |
| Lead | Thẻ chờ không có điểm cũ, phải tự tìm | Chưa sửa, cần quyết |
| GV | Gõ dở tiêu chí, sang Band để trống rồi chốt: số đã gõ mất mà không báo | Mở lại Từng tiêu chí, báo "Còn thiếu LR" |
| GV | Sai điểm và thiếu ô bắt buộc phải bấm Chốt hai lần mới thấy hết | Báo cùng một lần |
| GV | "/40" lặp hai lần; "72 %" khác "62%" ở bảng điểm | Nút còn "Số câu"; "72%" |
| GV | Chốt hoặc Hoàn tác xong mất vị trí con trỏ; "Lưu nháp" còn sau khi chốt | Đã sửa |

**Chủ SP đã quyết (29/12):** thẻ chờ Head ghi điểm cũ và mới · lớp thường không có khối điểm, chỉ nhận xét · dòng đọc lại tên "Đánh giá sau Case" · mô tả PA hệ thống tạo bỏ "n buổi".

## ③ Đã code
- **Khối điểm** (`DanhGiaDiem.tsx`, luật ở `shared/domain/diemChot.ts`) dùng chung cho Chốt Case và form Kết quả cuối khi chọn Chốt Case. Listening, Reading: Band hoặc Số câu / 40. Writing, Speaking: Band hoặc bốn tiêu chí. Để trống được; máy chủ kiểm lại và tự tính band.
- **Đọc lại:** "Đánh giá sau Case" ở Case đã chốt; thẻ chờ Head ghi "MT1 5.5 → 6.0", dòng dưới là cách ra band.
- **Giữ điểm:** nháp, Hoàn tác, sửa chữ của kết quả cuối đều giữ điểm. Chỉ đổi từ Chốt Case sang lựa chọn khác mới bỏ. Hoàn tác Chốt Case thì form mở lại đủ chữ và điểm.
- **Dữ liệu cũ:** điểm Section, Passage và điểm lớp thường vẫn đọc ở Lịch sử. Không migrate.
- **Lớp thường:** máy chủ trả 400 nếu nhận điểm (trừ nhập bù). Form nhập bù của FT giữ phần ghi chi tiết cũ.
- **Tốc độ + compute:** mở form không gọi thêm lượt mạng; `/ref/bang-quy-doi` chỉ gọi khi chọn Số câu. Trang Case không thêm câu đọc bảng.
- PA bổ trợ mới không còn chụp số buổi / tuần trong mô tả, nên `buoiMoiTuan` lấy theo cấu hình hiện hành; chưa màn nào dùng số này.

## Sửa sau rà của PTA
- **Case nhập bù mở lại rồi chốt:** kiểm điểm và tính band như Case thường; lớp thường không nhận điểm (D62k-24).
- **Thẻ Chốt Case bị từ chối hoặc rút:** điểm của lần đó chỉ còn ở Lịch sử, không thành "Đánh giá sau Case" (D62k-23).
- **Bảng quy đổi chưa tải được:** gõ số câu rồi sang Band trống vẫn gửi số câu. Chỉ Band do người dùng tự xoá mới bỏ điểm (D62k-22).

## Để bấm thử cuối
- Thêm, sửa, thay, điều chỉnh PA: không thấy ô Số buổi. PA cũ có 10 buổi: sửa nội dung, luật lần cuối vẫn đúng.
- Kết quả PA Tutor: để trống, 0, 3, 61. Sửa một lần ghi cũ có "dự kiến".
- Bổ trợ miễn phí: đủ tổng buổi thì vẫn ra lần cuối có Mini Test.
- Chốt Case Reading, Writing 1, Speaking (chưa bấm trên web; Listening, Writing 2, lớp thường đã bấm).
- GV chốt Case còn PA khác: Head đọc thẻ, duyệt, từ chối; điểm vẫn còn sau khi duyệt.
- Mở lại Case đã chốt có điểm, sửa chữ của kết quả cũ: điểm ở Lịch sử còn nguyên.
