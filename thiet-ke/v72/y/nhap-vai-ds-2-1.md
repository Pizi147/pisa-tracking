# HV & Lớp C (Hôm nay của tôi), Lịch thi, Phân công GV · bản 1

Thử trên mốc `ds-2-1` (dữ liệu nền trước khi đổi "quá hạn là gấp"). Ba người thử; mỗi P0, P1 tôi cho máy bấm lại hoặc soi ảnh.

| Vai (model) | Việc nào trước | Ít bấm | Dễ đọc | Sang em kế | Tin số liệu | Muốn đổi? |
|---|---|---|---|---|---|---|
| TVV gọi 15 PH (Fable) | 8 | 9 | 7 | 9 | 5 | Có, sau khi sửa lỗi 2 và 4 |
| Head sáng thứ Hai (Opus) | 8 | 8 | 8 | 7 | 5 | Có, sau khi sửa lỗi 1 |
| GVCN bận (Sonnet) | 7 | 8 | 8 | 7 | 6 | Có, sau khi sửa lỗi 2 và 6 |
| Head, Phân công cách 1 (lưới lớp) | 9 | 8 | 9 | 7 | 8 | **Chọn cách 1** |
| Head, Phân công cách 2 (theo GV) | 7 | 7 | 7 | 9 | 6 | |

5 giây: cả ba biết ngay việc đầu tiên. GVCN chỉ thấy một HV, ba HV gấp nằm sau hai ô số.

## Lỗi
**P0**
1. **Nhắc một người, người khác cũng thành "Đã nhắc"** (Head, luồng 10). Nhắc Khánh An thì dòng Viên Thuỳ Ân của Thanh Hải cũng "Đã nhắc", số Lệch nhịp 33 → 24. Gốc: `daNhac` (`pa/lich-thi.js:52`) chỉ xét HV và ngày. Sửa: xét cả người được nhắc và việc.
2. **Hoàn tác làm mất chữ đã gõ** (TVV gọi PH, GVCN trả lời PH; bốn lần thử đều mất). Sửa: Hoàn tác trả lại cả chữ trong ô.

**P1**
3. **Hẹn gọi lại sau ngày thi vẫn nhận** (TVV). Quỳnh Anh thi 26/12, hẹn 28/12 lưu được và em rời danh sách hôm nay. Sửa: báo ngay tại ô ngày, không chặn; em thi mai vẫn ở lại danh sách.
4. **HV thi mai không nghe máy thì tụt xuống giữa danh sách**, và dòng dưới số to mất chữ "1 mai thi" (TVV, Ninh Thuỳ Ý). Sửa: gọi hụt vẫn đếm đủ, HV thi mai đứng trước vi phạm và điểm.
5. **Chốt bước xong, "Hôm nay" không nhắc meeting với HV** (GVCN, Khúc Nhật Minh). Dữ liệu còn hai việc gấp "chưa meeting với HV", "PH chưa được báo", màn chỉ ghi "R 5.5, cần 6.5". Tương tự, thêm Case cho Quỳnh Anh thì em rời "Hôm nay" dù còn việc dặn HV trước ngày thi. Sửa: lấy lý do từ việc gấp nhất còn lại.
6. **Case vừa thêm không sửa được mô tả** (GVCN). "Gần đây" bấm không mở gì. Sửa: bấm vào Case là sửa tại chỗ (K4).
7. **Phân công cách 2: lọc "903" rồi đổi GV thì danh sách người thay vẫn bị lọc**, chỉ còn hai người, người hợp nhất bị ẩn (Head). Sửa: chọn chỗ cần đổi thì hiện đủ GV.
8. **Đổi GV thì ô "Từ tuần" chỉ hiện sau khi bấm Lưu**, còn gán chỗ trống thì có sẵn (Head, cả hai cách). Sửa: để cùng một chỗ, ghi "W5 DEC, tuần sau".

**P2**
- Hai ô lọc cộng dồn ra màn trống mà số trên ô không đổi (TVV, D2).
- "Sắp thi, dưới Target 3" không ghi trong bao lâu; Lịch thi có thêm 5 HV ở "2 tuần nữa" (Head).
- "Cần suy nghĩ" tính xong mà không hỏi ngày gọi lại (TVV).
- Bảng Lớp của TVV: cột HV là cả lớp, không phải HV của mình.
- Từ "Quá 30 ngày chưa gọi" bấm một HV ra Hồ sơ HV chỉ có bảng điểm; nên mở khung gọi (hồ sơ là trang của nền).
- Lịch thi: dòng sáng lên khi rê mà bấm không mở gì (GVCN); cột "Đang làm" bị cắt chữ.
- Nhắc xong danh sách trái xếp lại ngay, dễ bấm nhầm người kế (Head).
- Cách 2: lưu đổi từ W5 DEC mà số lớp của GV mới tăng ngay; hai cách xếp chỗ thiếu khác nhau.

## Thừa
"cần 6.5" lặp dưới bốn kỹ năng (TVV) · bốn điểm đã đạt chiếm nửa khung (GVCN) · "Chưa có Case" với TVV.

## Thiếu
"Đã xong hôm nay" để mở lại sửa (TVV, GVCN) · nhắc lúc nào, đã trả lời chưa (Head) · nghĩa của RP 1.1, "PA" để nói với PH (TVV).

## Số lần bấm
Gọi 5 PH 10 · D1 2 · D2 1–2 · D3 2 · D4 2 · D6 2–3 · nhắc ba chỗ lệch 5 · gán hai chỗ trống: cách 1 là 5, cách 2 là 3 · đổi GV từ tuần sau: cách 1 là 6, cách 2 là 9.

## Giữ và cho bản ghép mượn
1. Khung "Nói với PH" cạnh số điện thoại và bốn nút kết quả: một bấm là ghi và sang HV kế.
2. Leader xem theo người đang giữ, cột "Bên kia" đặt cạnh "đang giữ".
3. Phân công cách 1, mượn của cách 2: thanh số lớp của từng GV, gán xong tự nhảy chỗ thiếu kế.
