# Bàn giao Đợt 75d · Phân tích: phần trăm SOS (G30) và ba chữ tình trạng việc (G29)

Nhánh `claude/dot-75d-phan-tich`, **xếp chồng trên 71m** (tách từ `598733f59`): gộp 71d, 71m trước. Mỗi việc một commit để gỡ riêng. Chưa mở PR, chưa `npm run check` đầy đủ.
Chủ SP cho làm theo khuyến nghị, **sáng xem lại**.

## 75d-A · % SOS chỉ chia cho lượt đã đủ điểm
- Một phép dùng chung `tyLeDuDiem` (`shared/domain/phanTich.ts`): lượt − Thiếu điểm. Chưa lượt nào đủ điểm thì không ghi %.
- Chỗ duy nhất hiện tỉ lệ SOS là dải ô của Phân tích › SOS. Bảng, Excel của tab này và các tab khác chỉ ghi số lượt; không có biểu đồ tỉ lệ SOS.
- Dòng nhỏ: "trên lượt MT" (nay sai) → "trên n lượt đủ điểm".
- **Lớp thường cũng đổi** (cùng dải ô, cùng phép chia): "1 môn trượt", "≥ 2 môn trượt" chia cho bài đủ điểm, thêm dòng "trên n bài đủ điểm". Mẫu số vẫn gồm cả Final như trước.
- Số trước và sau ngày đổi không so được với nhau.

## 75d-B · "Chưa xong" · "Quá hạn" · "Làm muộn"
| Chỗ | Trước | Sau |
|---|---|---|
| Bảng vận hành: cột, thẻ, nhóm cột, tab panel, Excel (còn mở) | Chưa làm | Chưa xong |
| Panel một người: tab thứ ba và cột ngày | Trễ (gồm cả việc còn mở quá hạn) | Làm muộn (chỉ việc đã xong sau hạn) |
| Excel Bảng vận hành, cột làm muộn + còn quá hạn | Trễ | Làm muộn + quá hạn |
| Dòng phụ cột % quá hạn | trễ / tới hạn | muộn + quá hạn / tới hạn |
| Panel Quá hạn cả phạm vi, tên | Quá hạn · trong khung | Quá hạn · gồm việc cũ (đúng với số) |
| Giáo viên: cột, thẻ, Excel, panel (đã qua hạn) | Chưa làm | Quá hạn |
| Panel số của Giáo viên, hồ sơ GV; trạng thái ở Excel | Chưa làm | Quá hạn |
| Hồ sơ giáo viên: hai nhãn và dòng trợ giúp | Chưa làm | Quá hạn |

- Cách đếm ở máy chủ không đổi. Chỉ tab "Làm muộn" đổi số (bớt việc còn mở; những việc đó nằm ở tab "Quá hạn").
- **Hồ sơ giáo viên ngoài dòng "Phân tích và Bảng vận hành"**: nó mở chung panel số với tab Giáo viên, để nguyên thì thẻ ghi "Chưa làm" mà panel ghi "Quá hạn".

## Câu cần PTA / chủ SP xem
- **"% quá hạn"** gồm cả việc làm muộn (cách tính N234 ③), lệch chữ "Quá hạn" mới. Giữ tên và cách tính. Đề xuất nếu muốn đổi: "% trễ hạn".
- Còn chữ "Chưa làm" ở ngoài phạm vi: Tổng quan (`TongQuanV5`, "n chưa làm"), công tắc ở cột Công việc hồ sơ lớp (`CotViecLop`), `DanhSachHvLop`, Case (`CasePanel`, nghĩa khác). Nhắc việc và Công việc: phiên dot-74.
- Có cần một dòng ở "Có gì mới" cho việc đổi cách chia % không: chưa thêm.

## Câu K19
| Mã | Trả lời | Phép kiểm |
|---|---|---|
| H1 [M] | Số ở tab panel = số dòng trong tab; tên panel Quá hạn khớp số gồm việc cũ | 75d-4, 75d-5 |
| F3 | Không đổi ai được xem gì; không đổi đường API | — |

Không migrate, không ghi dữ liệu, không thêm request.
**Tốc độ + compute:** chỉ đổi chữ và phép tính ở trình duyệt.
**Chú thích `ponytail:`:** không có mới.

## Để bấm thử cuối
1. **Head, Phân tích › SOS:** phần trăm ba ô SOS cộng với phần Đạt trên "n lượt đủ điểm"; n = Lượt MT − Thiếu điểm.
2. **Head, Bảng vận hành:** bấm số Quá hạn của một người, đủ bốn tab "Chưa xong · Quá hạn · Làm muộn · Đã xong".
3. **Head, Phân tích › Giáo viên:** số "Quá hạn" mở đúng danh sách; hồ sơ GV cùng chữ.

## Kết quả chạy
- Ca `prDot75d` 75d-1…6 đỏ trước khi sửa, xanh sau.
- Phép kiểm cũ đổi theo chữ mới: `prDot24a` (D24a-1g).
