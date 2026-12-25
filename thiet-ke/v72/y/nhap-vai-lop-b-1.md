# Lớp B · bản 1: bốn vai đi thử

**Kết luận** (người thử là AI đóng vai, không phải người dùng thật)
1. Bản B được chấm cao nhất ở khâu sang HV kế: xử xong một HV là tự nhảy sang HV sau, ba trong bốn vai chấm 9.
2. GVCN, TVV và Head đều muốn đổi sang bản này. GV bộ môn cũng muốn, nhưng thấy thừa cột của kỹ năng khác.
3. Không có lỗi nặng làm mất dữ liệu. Có năm lỗi nên sửa trước khi chọn.
4. Lỗi dễ gây hoang mang nhất: GV gõ nhận xét cho một HV mà chưa bấm Lưu, quay ra bảng cả lớp thì thấy ô trống.
5. Điểm "tin số liệu" chỉ 6–7, vì vài con số trên cùng màn không khớp nhau.

Thử trên mốc `lop-b-1`. Vai và model: GVCN (Opus), TVV (Sonnet), Head (Fable), GV bộ môn Speaking (Haiku). Các P1 dưới đây tôi đã đối chiếu lại bằng máy bấm, ảnh hoặc mã.

## Điểm
| Vai | Việc nào trước | Ít bấm | Dễ đọc | Sang em kế | Tin số liệu |
|---|---|---|---|---|---|
| GVCN bận | 9 | 8 | 7 | 9 | 6 |
| TVV gọi 15 PH | 8 | 8 | 8 | 9 | 7 |
| Head sáng thứ Hai | 8 | 8 | 7 | 9 | 6 |
| GV bộ môn Speaking | 7 | 6 | 5 | 7 | 6 |

## P1
1. **Trên lớp: gõ cho một HV, chưa Lưu, về "Cả lớp" thì ô trống, không có chữ "nháp"** (GVCN: "tưởng mất chữ"). Mở lại HV thì chữ còn. Bảng cả lớp tự lưu, khung từng HV lại phải bấm Lưu ở dưới mép màn. Sửa: tự lưu cả hai nơi.
2. **Báo cáo PH: khối "Trên lớp" lấy nội dung tuần khác mà không ghi tuần** (GVCN). Vừa lưu Listening tuần này, sang báo cáo vẫn thấy câu cũ. Sửa: ghi mã tuần, hoặc lấy tuần mới nhất.
3. **Mô tả Case đang mở không sửa được** (tôi thấy khi soát). Khối Case chỉ có "+ PA" và "Đóng". Sửa: bấm vào mô tả là sửa, có Hoàn tác. Lớp A và bản ghép cũng dính.
4. **Lời nhắc cũ không gỡ được** (Head). Nhắc HV thứ hai xong thì HV đầu chỉ còn chữ "Đã nhắc Hạ Vy", không bấm được. Sửa: Hoàn tác ngay ở từng HV.
5. **Chốt cuối khoá 7 HV: Hoàn tác cả đợt biến mất trong vòng 8 giây** (Head). Sau đó phải "Sửa" từng HV. Sửa: giữ "Hoàn tác cả đợt" ở đầu bảng.

## P2
- Đầu nhóm vẫn ghi "Chưa chốt 11 · 7 xong" khi bên phải đã "10/14 đã chốt".
- "11/14 đạt" bỏ HV thiếu điểm khỏi phép đếm: Đức Duy, Ngọc Mai Reading 6.0 đỏ mà không nằm trong "Dưới kỳ vọng 3". Nên ghi rõ "14 HV đủ điểm" (đang chờ chủ SP).
- R, W, S cùng 11/14 thì màn không nói kỹ năng nào kéo lớp xuống. GVCN, Head và GV bộ môn đều vướng.
- Phân tích ghi "Chưa có Case" cho Gia Hân, trong khi HV có Case ở kỹ năng khác. Nên ghi "Chưa có Case Reading".
- Lớp thường đã kết thúc: dòng đầu cộng được 8/10, thiếu một HV Xem lại và một HV Kết thúc.
- Không nghe máy: "Lần trước" vẫn là 12/12, cuộc gọi hôm nay chỉ nằm ở Hành trình cuối trang.
- "Cần nói" tích sẵn hết. Bỏ tích thì việc còn nguyên (máy bấm lại đúng), nhưng quên bỏ là mất việc.
- Danh sách HV & Lớp ghi "PH gần nhất: Hôm nay" khi mới hẹn gọi lại (do nền chung).
- Lọc "Ô trống": nhập xong ô cuối thì ra "Không có HV nào", mất chỗ bỏ lọc.
- Thanh Hoàn tác che hàng cuối và nút "Không báo cáo".
- Gõ 6.3: ô chỉ hiện "0–9, bước 0.5", GV bộ môn không hiểu là lỗi.
- Hàng "Tất cả" ở Báo cáo PH không sáng sau khi đã chọn mức.

## Thừa
GV bộ môn: cột L, R, W ở màn đầu. TVV: ngày sinh, trường, SĐT HV cạnh khung gọi. Head: "Nhập điểm", "Ô trống".

## Thiếu
Kỹ năng yếu nhất của lượt; giờ PH nghe máy ngay ở danh sách; nhắc cả nhóm Lệch nhịp một lần; căn cứ ngoài điểm cho HV sát ngưỡng cuối khoá.

## Chưa thử
GVCN chưa tự chốt cuối khoá (Head đã thử, đúng). CX chưa thử bản B.

## Giữ và cho bản ghép mượn
1. Lưu xong tự sang HV kế, có ✓ và số 3/20; Hoàn tác trả lại nguyên chữ đã gõ.
2. "Lệch nhịp" có hai cột Học thuật và Phối hợp PH, nút nhắc ghi sẵn tên người.
3. Hộp tóm tắt trước khi chốt cuối khoá, tự để lại HV Xem lại và HV thiếu điểm.
