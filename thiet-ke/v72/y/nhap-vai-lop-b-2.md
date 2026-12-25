# Hồ sơ Lớp B · bản 2: bấm lại lỗi cũ

**Kết luận** (người thử là AI đóng vai, không phải người dùng thật)
1. Năm lỗi nặng của bản 1 đã sửa đúng, tôi bấm lại từng cái.
2. Một lỗi mới: báo cáo PH chỉ chấm mức, chưa viết nhận xét, đã tính xong. A, B và bản đề xuất đã sửa, C đang sửa.
3. GVCN thử cả bốn bản trên cùng một HV và xếp B đứng đầu, TVV xếp B thứ hai.

Bấm trên mốc `lop-b-2`. Chưa có vai mới nào làm đủ bài trên riêng bản này.

| Lỗi của bản 1 | Bấm lại |
|---|---|
| Chữ ghi riêng HV ở Trên lớp không hiện ở bảng cả lớp | **Đúng.** Rời ô là lưu, bảng hiện ngay |
| Báo cáo PH lấy chữ tuần khác mà không ghi tuần | **Đúng.** Ghi "W3 DEC", "W4 DEC" cạnh từng kỹ năng |
| Mô tả Case không sửa được | **Đúng.** Sửa tại chữ, Hoàn tác về chữ cũ |
| Lời nhắc cũ không gỡ được | **Đúng.** Nhắc hai HV, gỡ HV đầu, HV sau vẫn còn |
| Chốt cả nhóm hết giờ Hoàn tác | **Đúng.** Sau 9 giây vẫn còn "Hoàn tác 7 HV vừa chốt", bấm thì về 3/14 |

## P1
**Đã sửa ở mốc `lop-b-3`. Báo cáo PH: chấm mức rồi bấm Lưu, chưa viết chữ, đã tính xong** (`lop-b.js:456`). Web hiện nay chỉ tính đủ khi có nhận xét bằng chữ, mức không bắt buộc (`shared/domain/baoCaoPh.ts:132`). Đặt nhanh ở B vốn đã đúng, chỉ đặt nháp. Bản 3 tôi mới đọc mã, chưa bấm lại.

## Giữ cho bản đề xuất
Case và PA gộp một khung cạnh điểm, một nút "Lưu, HV tiếp" · khung gọi có số máy, điều cần nói, ghi chú riêng về PH · Hoàn tác cả đợt không hết giờ.
