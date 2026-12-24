# Bàn giao Đợt 25b: lớp, chuyển lớp, phân công, Cuối khoá

Nhánh `claude/dot-25b-lop-chuyen-lop-d8950c`. Phép kiểm mới ở `server/src/tests/prDot25b.tests.ts` (21 phép) và D25b-15 ở `prN254.tests.ts`. Không migrate, không chạm DB thật. Mỗi việc một commit (b2, b3, Q3 chung một; b4, b11, b13 chung một; b7, b8 chung một).

Phép kiểm đã thấy đỏ trên mã cũ rồi xanh, trừ D25b-14a (Q1): viết sau mã, không có lần chạy đỏ.

## Từng việc

| Việc | Gốc lỗi | Cách sửa | Phép kiểm |
|---|---|---|---|
| b1 · Bài MT đã có điểm đi theo HV sang lớp mới | Bài còn trạng thái "chưa xong" thì được chuyển theo, dù mọi kỹ năng đã chấm hoặc đã huỷ | Bài hết ô chờ và đã có điểm thì ở lại lớp cũ. Bài còn kỹ năng chưa thi từ tuần chuyển trở đi vẫn theo HV (N71) | D25b-1 |
| b2 · Đổi GV lưu nhiều lần sinh nhiều việc | Lưu lần sau mở lại cả việc đã tự đóng, và mỗi lần lưu tạo việc mới | Việc Đổi GV của lớp còn mở thì thêm dòng vào chính việc đó, giữ người đang giữ, hạn lấy sớm hơn. Việc đã xác nhận thì tạo việc mới. Hoàn tác bỏ đúng dòng của lần đó | D25b-2a…2d |
| b3 · Đổi nhầm rồi đổi về, người bị đổi nhầm vẫn có tin | Tin "Bạn nhận lớp" không được gỡ | Tin chưa đọc của người không còn giữ ô nào thì gỡ; còn một phần thì sửa tên ô. Tin đã đọc giữ nguyên. Hoàn tác trả lại tin | D25b-3a, 3b |
| b4 · Số HV ở dòng Đổi GV | Đếm số ô phân công | Đếm số HV | D25b-4 |
| b5 · Dải Sắp nhận | HV vào khác tuần bị gộp dưới tuần sớm nhất | Mỗi tuần một dòng, đúng lớp nguồn, từ 3 HV trở xuống có tên. Nhiều tuần thì số bàn giao đứng dòng riêng | D25b-5 |
| b6 · Lớp đã chuyển hết HV | Việc Chốt lộ trình xong rồi không có đường mở lại; trang trống | Mở lại được từ Công việc đã xong. Trang và panel hiện "Đã chuyển · n HV": tên, hướng, lớp, tuần | D25b-6 |
| b7 · Thanh nút Cuối khoá lơ lửng | Trang không cao hết màn | Thanh nút sát chân màn | ảnh |
| b8 · Thông báo che nút Chốt | Thông báo nổi đứng cùng chỗ | Ở trang có thanh Chốt, thông báo đứng trên thanh. Phần "Bước tiếp cắt chữ" không tái hiện, xem dưới | ảnh |
| b9 · Huỷ lịch đổi GV, sáu người nhận tin | Đúng luật, không sửa, xem dưới | | |
| b10 · Hộp Lưu phân công kể thiếu, kể sai Case | Case GV cũ thả ra bị ghi "Nhận ngay" (thật ra chờ GV mới bấm nhận); bỏ sót Case chưa có người và PA theo GVCN mới | Hộp kể đúng số ở tin nhận lớp; Case thả ra ghi "Chờ nhận"; kể cả ô chưa có người | D25b-10a, 10b |
| b11 · Gõ tên HV không ra dòng Chuyển lớp của BPXL | Dòng không mang tên HV | Mang tên các HV đang chờ | D25b-11 |
| b12 · Việc hai hạn; đóng Phân công chưa lưu | Hai hạn gộp một dòng; hộp hỏi "Bỏ chữ đang gõ?" dù không gõ chữ nào | Mỗi hạn một dòng kèm đúng người; hộp hỏi "Bỏ thay đổi?". Chưa đổi gì thì không hỏi | D25b-12, ảnh |
| b13 · Máy tự huỷ chuyển lớp | Không đếm lại tin "Sắp nhận" (N405 ③) | GV lớp đến nhận y như khi có người bấm huỷ: chưa đọc thì số giảm, đã đọc thì có tin "không chuyển tới nữa" | D25b-13 |
| b14 Q1 · Hạn đặt tay của Bàn giao (N407 ①) | Hạn đặt một lần áp cho cả HV chuyển sau | Chỉ áp cho HV đã có quyết định lúc đặt; HV chuyển sau giữ hạn theo tuần của mình | D25b-14a |
| b14 Q2 · GV mới xem lớp trước (N407 ②) | Chưa có | Quyền đọc riêng ở máy chủ: chỉ xem, đúng lớp sắp nhận và HV đang học lớp đó, đọc thẳng lịch chờ nên huỷ lịch là hết. Có tin "Sắp nhận" và dải "Chỉ xem" | D25b-14b, 14c |
| b14 Q3 · Đổi nhầm trong ngày (N407 ③) | Mặc định vẫn tích giao việc | Chỉ bỏ tích khi người rời ô mới nhận lớp lần đầu trong hôm nay | D25b-2a |
| b14 Q4 · Mở lại Cuối khoá (N407 ④) | Dòng kết quả chỉ sống tới lúc rời trang | Lượt chốt gần nhất còn hoàn tác được thì vẫn có dòng và nút Hoàn tác, chỉ người đã chốt thấy | D25b-14d |
| b14 Q8 · Chuyển từng HV (N408 ③) | Mỗi HV một tin | Tin trước chưa đọc thì HV sau vào cùng tin đó | D25b-14h, 14i |
| b15 · Lưu lại Học tiếp làm đổi tuần Bắt đầu | Không gửi tuần thì máy chủ lấy tuần mới | Giữ tuần cũ. Lỗi tái hiện ở máy chủ; trên web hiện không có đường bấm tới | D25b-15 |

### b9: vì sao nhiều người có tin
Huỷ lịch đổi GV thì việc chính Đổi GV "Dừng hẳn", và tin này gửi người phụ trách cùng người theo dõi mặc định của việc lớp: Head, GĐCN, Admin chi nhánh, mọi GV của lớp, người giữ việc con. Đây là luật người theo dõi sẵn có, kế hoạch ghi "Người theo dõi thì giữ". Trên bản chép, 15 lớp thử: mỗi lần huỷ có 8 đến 10 người nhận.

### b8, ô "Bước tiếp" cắt chữ: không tái hiện
Ô đang chọn "Tạm dừng" rộng 106 px, chữ 64 px, không cắt ở 1440 và 1280. Con số 157 px lúc báo lỗi là chữ của mục trong danh sách thả xuống. Không sửa.

## Kết quả trên bản chép (18/12, migrate xong mới thử)

- **b1, số bài đã bị ghi nhầm sang lớp mới:** 4 bài MT của 4 HV, đều đã có điểm trước ngày chuyển. Thêm 18 bài lịch sử nhập bù của 15 HV cùng cơ chế. Còn 3 bài đã xong cũng khớp cách đếm này (2 thường, 1 nhập bù), chưa rõ vì sao. **Chưa sửa dữ liệu, không viết lệnh sửa.** Chuyển thử 6 HV: 5 bài đã có band ở lại lớp cũ; bài thứ sáu chỉ có dòng điểm trống nên đi theo HV là đúng. Hoàn tác trả đúng cả 6.
- **b2, b3:** lớp 19 HV, đổi A → B → A → B rồi hoàn tác hai lần: luôn chỉ một việc mở, tin của B có / gỡ / có, A không có tin thừa.
- **b6:** lớp đã chuyển hết 9 HV hiện đủ 9 dòng ở trang và panel.
- **b10:** 19 lớp Fast Track một chi nhánh: số Case và PA ở hộp bằng số ở tin nhận lớp, lệch 0.
- **b13:** 3 HV chờ, một HV rời lớp trước tuần chuyển: máy huỷ 1, số còn 2, người đã đọc có thêm tin "không chuyển tới nữa".
- **b15:** 12 lộ trình đang Học tiếp: lưu lại giữ đúng tuần cả 12.
- **Q1:** hạn đặt tay hiện có rất ít (1 trên 37 việc bàn giao môn, 0 bàn giao lớp).
- **Q2:** đặt lịch thì có tin và dải; huỷ lịch thì tin chưa đọc mất, quyền xem hết.
- **Q8:** chuyển từng HV, bốn HV: mỗi GV và BPXL một tin.

## Cần chủ SP quyết
1. **Chuyển từng HV: người Báo PH vẫn nhận mỗi HV một tin.** N408 ③ chỉ nói GVCN và BPXL. Khuyến nghị: giữ, vì mỗi PH là một cuộc trao đổi riêng.
2. **Dòng Bàn giao ở Công việc vẫn là một dòng mỗi lớp, ghi hạn sớm nhất.** Hạn riêng của từng HV thấy khi mở việc. Khuyến nghị: giữ, đúng N409 (chung dòng, làm riêng).
3. **Lớp sắp nhận chỉ mở từ tin, chưa có trong danh sách Học viên & Lớp của GV mới.** Khuyến nghị: giữ tới khi có GV kêu khó tìm.
4. **GV mới đã đọc tin "Sắp nhận" rồi lịch bị huỷ:** không có tin báo huỷ riêng cho GV đó, chỉ có tin "Dừng hẳn · Đổi GV". Khuyến nghị: giữ.
5. **4 bài MT ghi nhầm lớp (b1):** có cần trả về lớp cũ không. Khuyến nghị: trả, thành một việc riêng có Hoàn tác.

## Để bấm thử cuối
1. Quản lý đổi GV một ô, lưu, đổi về, lưu, rồi đổi lại: chỉ một việc Đổi GV mở, người đổi nhầm không còn tin.
2. Quản lý đặt đổi GV từ tuần sau. GV mới bấm tin: vào hồ sơ lớp có dải "Chỉ xem", không có nút nhập điểm hay tạo việc. Quản lý huỷ lịch: GV mới mở lại link thì bị chặn.
3. Quản lý chuyển ba HV cùng lớp, bấm từng HV: GVCN và BPXL mỗi người một tin; Hoàn tác HV giữa thì tin còn hai HV.
4. Chuyển HV vào một lớp ở hai tuần khác nhau: dải Sắp nhận hai dòng.
5. Head chốt Cuối khoá, sang trang khác rồi quay lại: còn dòng kết quả và Hoàn tác. Thông báo nổi không che nút Chốt.
6. Lớp đã chuyển hết HV: mở việc Chốt lộ trình ở Công việc đã xong.
7. Chuyển lớp khi GVCN và GV bộ môn khác hạn bàn giao: panel hiện hai dòng (có phép kiểm, chưa gặp trên màn thật vì bản chép không có lớp như vậy).
8. Đổi một ô Phân công rồi đóng panel: hỏi "Bỏ thay đổi?". Bấm ✕ của ô rồi đóng mà chưa chọn ai: không hỏi.
9. BPXL gõ tên HV ở ô tìm của Công việc: ra dòng Chuyển lớp.
10. Đặt tay hạn Bàn giao của lớp, sau đó chuyển thêm một HV: HV sau giữ hạn của mình.

## Còn biết trước
- Đầu panel Bàn giao vẫn hiện hạn đặt tay của lớp, không phải hạn riêng từng HV (Q1).
- Dòng HV gỡ khỏi tin gộp rồi Hoàn tác trả lại thì đứng cuối tin, mang giờ mới (Q8).
- Hai lần bấm Chốt cách nhau dưới 30 giây tính là một lượt; nút ghi rõ số HV (Q4, chú thích `ponytail:`).
- Lượt chốt có đổi Kỳ vọng chỉ hoàn tác được trong 15 phút như trước, sau đó dòng kết quả mất (Q4).

## Phép cũ đã đổi vì luật mới
`prDot24a` D24a-5a, 5b · `prBanGiaoGv` hai phép "PR 3317" · `prDot13` hai phép N367 (Q1) và N382 (b10) · `prDot23a` "Bàn giao lớp: hết HV" · `prN295` N295-25b, N305-b, N305-c · `prCuoiKhoa` CK-6 (chỉ đổi tên biến).

## Bảng K19

| Mã | Trả lời | Phép kiểm |
|---|---|---|
| A4 | Lưu phân công nhiều lần không sinh việc Đổi GV thứ hai; tin gộp không nhân đôi | D25b-2a, 2c, 14h |
| D1, D6 | Việc Chốt lộ trình đã xong mở lại được, thấy ai sang lớp nào | D25b-6 |
| E1, E5, G3 | Hoàn tác phân công trả việc, dòng và tin; hoàn tác chuyển lớp trả bài MT, tin gộp | D25b-1, 2b…2d, 3b, 14d, 14i |
| F1 | Không thêm chặn nào | |
| F3 | Quyền xem lớp sắp nhận kiểm ở máy chủ: chỉ đọc, đúng lớp, hết khi huỷ | D25b-14b, 14c |
| G1, G4 | Máy tự huỷ chuyển lớp thì tin ở lớp đến được đếm lại, không còn tin mồ côi | D25b-13 |
| G2 | Bài đã có điểm ở lại lớp cũ, lớp mới không lấy nhầm điểm | D25b-1 |
| H1 | Hộp Lưu phân công, tin nhận lớp dùng cùng một cách đếm Case / PA | D25b-10a, 10b |
| D3, D4, F2, H2 | Ảnh cả màn 1440: Cuối khoá, dải Sắp nhận, dải Chỉ xem, hộp Lưu phân công, hộp Bỏ thay đổi | ảnh ở scratchpad phiên |
