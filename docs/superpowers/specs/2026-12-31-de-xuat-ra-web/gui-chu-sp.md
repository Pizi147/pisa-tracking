# Gói đề xuất của lượt rà toàn web, gửi chủ SP sáng 31/12/2026

Mười trang mẫu ở `thiet-ke/v80/`. Thanh mỏng trên cùng: **Trước | Sau**, vai, tình huống. Mỗi trang đã có người không tham gia vẽ bấm thử theo vai rồi sửa.

| Trang | Xem gì | Người soi vướng gì, đã sửa gì |
|---|---|---|
| `cong-viec-tvv` | TVV biết gọi ai trước: số HV từng mức SOS, câu vừa ghi, ngày thi trên dòng | Danh sách không cho biết ai sắp thi: đã thêm ngày thi ngay trên dòng |
| `cong-viec-lead` | Lead TVV, Lead BPXL thấy cả nhóm, trễ nhiều đứng đầu | Bấm một người thì danh sách nhảy: đã sửa |
| `so-viec-menu` | Một số việc duy nhất ở menu và Nhắc việc; 12 lớp một dòng (đã duyệt, web đã sửa) | Các số không cộng ra 23: đã thêm "14 cần làm ngay" cộng "Chi nhánh khác: 9" |
| `ho-so-hv` | Target, ngày thi nổi hẳn, bấm vào là sửa | Hàng số gãy ở màn nhỏ: đã gọn một dòng, Target chỉ còn một chỗ |
| `bao-cao-ph` | Viết Báo cáo PH ít cuộn, Ctrl + Enter sang HV kế | Ô nhận xét bị thanh nút che (chặn việc, bản đang chạy cũng bị): đã sửa mẫu, web đã sửa |
| `khung-sos` | Dòng "Bạn cần làm" ngay dưới người phụ trách | Không vướng lớn |
| `ban-giao` | Một nút xác nhận mọi HV đã đủ (đã duyệt, web đã sửa) | Chữ "đủ" và "chờ" trái nhau: đã đổi một cách nói |
| `tong-quan` | Head thấy ai trễ lâu nhất; CX thấy HV đang thiếu gì, ai phải làm | Người trễ lâu nhất bị giấu; hai vai ra hai số: đã sửa |
| `nguoi-nghi` | Một hộp chuyển hết HV, lớp, việc khi có người nghỉ | Để trống người nhận thì không nói hậu quả, đóng hộp mất chọn: đã sửa |
| `luoi-hv` | Lưới thêm và sửa HV vừa một màn | Dán lệch cột vẫn báo "đã khớp" (chặn việc, bản đang chạy cũng bị): đã sửa mẫu, web đã sửa |

## Đêm qua đã sửa gì trên màn
**Đã ở main (lần 1, PR 3719)**
- Điểm, nhận xét, ghi vắng: hai người cùng sửa thì không ai đè ai.
- Người nghỉ hoặc bị gỡ vai: việc về đúng người nhận, đổi vai có hỏi kèm bảng việc.
- Kết quả đầu ra: hộp Chốt không ghi nhầm sang HV khác.
- Duyệt: Esc không mất chữ, lỗi báo tại ô, người khác quyết trước thì báo ai đã quyết.
- Thêm HV bằng dán bảng thiếu tiêu đề: không đọc nhầm cột điểm.
- Phân tích: ba chữ Chưa xong, Quá hạn, Làm muộn.

**Đã ở main (lần 2, PR 3720)**
- Tuyến: bấm ô tròn là hoàn thành việc con, có Hoàn tác (N574).
- Báo cáo PH cùng kỳ của nhiều lớp: một dòng "n lớp", bấm xổ ra từng lớp, ở cả Công việc và Nhắc việc (N578).
- Phiếu Bàn giao: "Xác nhận {n} HV" cho mọi HV đã có nhận xét, HV thiếu để lại, một Hoàn tác (N577).
- Hai người cùng sửa Mô tả, Kết quả, Báo cáo PH: hiện cả hai bản để chọn.
- TVV cũ còn việc báo PH thì xem được hồ sơ HV, chỉ xem (N579).
- GVCN khai bậc thấp hơn bậc đang có thì gửi Head duyệt, bậc cũ giữ; bậc bằng hoặc cao hơn thì lưu ngay (N580).
- Ô Nhận xét ở Báo cáo PH không còn bị thanh nút che.
- Trang Công việc: gõ tìm không nhảy mục; HV của tôi tìm không cần dấu, thấy ngày thi trong 21 ngày; số khớp danh sách.
- Bản tiếng Anh: Mô tả và Tuyến do hệ thống viết ra trọn câu, mỗi vai một tên, "PA" thành "action". Câu báo ô vi phạm trống là "Nhập vi phạm".
- Báo PH chuyển lớp: PH đang hiểu sai lớp thì luôn còn đúng một việc báo (PR 3721).
- Cột và chữ: Kết quả đầu ra không bị ép cột, Phân tích lớp vừa màn 1280, tên phương án dài không đè tên GV, "Tutor" thành "Kèm 1-1 với GV", "Mock Test 1" thành "MT1".

Chưa ai bấm thử theo vai: để một lượt chung khi xong mọi đợt (N399).

## Câu cần chủ SP chọn, kèm khuyến nghị
1. **Duyệt hình:** tám trang chưa duyệt ở trên (trừ hai phần đã duyệt). Khuyến nghị: duyệt cả tám, trang nào muốn đổi thì ghi.
2. **Lead TVV:** cột "TVV của nhóm" thay luôn nút "Chọn TVV". Khuyến nghị: có.
3. **"Sắp thi"** là còn 21 ngày. Khuyến nghị: 21.
4. **Đổi GV ở một lớp:** việc GV cũ đang giữ ở lại GV cũ (luật nay), Head tự chọn nếu muốn chuyển. Khuyến nghị: giữ vậy.
5. **GV nghỉ mà Head để trống người nhận:** việc về Head, hay chia cho GV của lớp như nay. Khuyến nghị: về Head, để có người biết.
6. **Chi nhánh hết TVV:** Lead TVV giữ tạm HV. Khuyến nghị: có.
7. **Xoá hoặc gỡ vai GV:** báo BPXL và Admin như khi đổi GV. Khuyến nghị: có, bỏ tích được.
8. **Bảng Người quá hạn:** xếp theo số việc, có ghi ai trễ lâu nhất ở đầu bảng. Khuyến nghị: giữ.
9. **Sửa cả lớp** mở sẵn nhóm Học tập vì Target sửa nhiều nhất. Khuyến nghị: có.
10. **Bộ quy ước chung** (câu 15 cũ): mỗi thứ một kiểu hiện trên cả web. Khuyến nghị: vẽ mẫu cho xem trước.
11. **Người chỉ theo dõi** việc tình hình học tập đọc được chữ mà không mở được tệp. Khuyến nghị: cho mở.
12. **Hạn Nhận Case** khi đổi người phụ trách: nay 5 ngày, SOS 3 là 3 ngày; Mô tả Case và Xác nhận PA đã theo Chủ nhật, tối thiểu 4 ngày. Khuyến nghị: cùng một kiểu hạn.
13. **Quản trị kiêm CX** mở "Tất cả" không thấy việc học thuật, mở từng người thì thấy. Khuyến nghị: cho thấy ở cả hai chỗ.

### Quyền xem, quyền sửa
14. **TVV cũ mở lại việc báo PH đã xong** của HV đã sang chi nhánh khác thì lại xem được hồ sơ HV đó. Khuyến nghị: chỉ Lead TVV hoặc Head mở lại việc này.
15. **Head giao tay lại việc báo PH cho TVV cũ** thì TVV đó làm được việc mà không mở được hồ sơ HV. Khuyến nghị: giữ vậy cho chặt.
16. **Phiếu đổi GV đang xác nhận dở:** GV mới có đọc trước nhận xét của HV đã xác nhận không, nay phải đợi cả phiếu xong. Khuyến nghị: cho đọc.
17. **Head giao việc Xếp lịch MT** của HV thiếu MT cho ai thì người đó sửa được lịch Test của đúng HV đó, như việc MT sau ngày thi. PTA đã làm theo luật 21/12. Khuyến nghị: giữ.

### Luật nhỏ còn trống
18. **Bảng Người quá hạn:** SOS trễ vì GĐCN chưa họp vẫn tính cho GVCN. Khuyến nghị: riêng bảng này tính cho người đang giữ bước bị trễ.
19. **Xét kỳ vọng sau lên FT:** kỹ năng không đạt mà HV đang có Case thì không thêm Tutor, cũng không nói gì. Khuyến nghị: không tự thêm, ghi rõ "W đang có Case" ở dòng HV để Head quyết.
20. **Head hạ bậc vi phạm khi TVV chưa gọi PH:** việc vẫn ghi bậc cũ. Khuyến nghị: thêm một dòng "Bậc đã sửa thành RP 1.2" và gửi TVV một tin; HV hết bậc thì việc tự dừng, Hoàn tác được.
21. **Chữ "gặp", "họp", "meeting"** lẫn nhau. Khuyến nghị: một chữ "họp", luôn ghi ai họp với ai.
22. **Lớp thường, bài "chỉ ghi điểm"** có tính vào mẫu số phần trăm trượt không. Khuyến nghị: không.
23. **Áp lịch MT** vẫn xếp được MT chưa có tuần vào sau ngày thi thật. Khuyến nghị: chặn, như HV đang vướng ngày thi.
24. **MT mới có điểm một phần mà nằm sau ngày thi thật** vẫn hiện việc Nhập điểm. Khuyến nghị: giữ, để không bỏ sót điểm.
25. **Nút tròn Nhắc việc** che nút ở góc phải khi vừa mở trang, ví dụ "Bỏ chốt" ở Kết quả đầu ra. Khuyến nghị: nép sẵn vào mép khi trang còn dòng bên dưới.

### Việc cần bạn kiểm hoặc làm
26. **Điểm đầu vào của HV từng thêm bằng dán bảng thiếu tiêu đề** có thể sai cột W. PTA không đụng dữ liệu thật. Khuyến nghị: cho PTA lập danh sách HV nghi sai để bạn hoặc Head xem.
27. **Còn chờ từ trước:** kết quả tra "Mất hẹn" · sửa HV ở lớp UB FT 16 · hai hồ sơ cùng tên ở MB FT RF 14 · nhật ký Netlify và ảnh Top Queries của Turso.

### Thêm sau
28. **HV tạm dừng rồi quay lại học mà PH đang hiểu sai lớp:** nay mọi việc báo PH đóng khi tạm dừng và không mở lại. Khuyến nghị: khi quay lại học thì mở lại đúng một việc báo cho TVV.

## PTA đã tự quyết trong đêm, chủ SP xem lại
- PH đang hiểu sai lớp mới của HV thì luôn còn đúng một việc báo lại, kể cả khi chuyển "Ngay hôm nay".
- GV lớp cũ nhập điểm trễ không bao giờ làm huỷ bài chưa thi của HV ở lớp mới.
- Dán bảng HV không có dòng tiêu đề thì phải bấm "Đúng thứ tự cột" một lần rồi mới thêm được.
- Số ở "Tất cả" của Head, GĐCN, Quản trị tăng (1 đến 23 việc con trước đây bị giấu).
- Hạn Mô tả Case và Xác nhận PA tới Chủ nhật, nên số "cần làm ngay" và Quá hạn giảm; không việc nào mất.
- Phân tích: phần trăm SOS chia cho lượt đã đủ điểm, lớp thường cũng đổi theo. Số trước và sau hôm nay không so được với nhau. Ba chữ dùng chung: Chưa xong, Quá hạn, Làm muộn.
- Việc đã xong giữ đúng tên người đang giữ ở ngày xong, kể cả khi HV đã chuyển lớp.
- Phiếu Bàn giao: HV thuộc phần GVCN cũ không được tick sẵn cho GVCN mới.
- HV đang thi: ở Công việc chỉ hiện ngày thi khi còn 0 đến 21 ngày, qua ngày thì mất. Khuyến nghị: giữ.

## PTA đã bỏ khỏi gói
- Bảng điểm còn thiếu ở Tổng quan Admin: chủ SP đã bảo bỏ khối này (N494).
- Duyệt nhiều Kết thúc PA một lần: chủ SP chọn từng cái (N577).
- 17 việc cần vẽ khác để đợt sau.
