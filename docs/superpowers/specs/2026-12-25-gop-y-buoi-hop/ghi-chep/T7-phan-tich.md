# T7 · Phân tích lớp và bảng kỹ năng × phương án (mục 8e và 9)

> Ghi chép đọc mã và đếm, 25/12 tối. Trái `../luat-moi.md` thì `luat-moi.md` thắng. Đã bị thay: 4a KHÔNG bỏ mức tiến triển, GV vẫn chọn năm mức; bảng hiệu quả đo bằng điểm MT vì khớp thực tế hơn.

Đọc mã ở main (844d79f58). Số đếm trên bản chép 25/12 01:47. Chưa mở web, chưa chạy phép kiểm nào.
"Case thật" = bỏ 287 Case tạm (lượt MT chưa chốt), còn 1.587.

**Ba điều cần biết trước**
1. Trang Phân tích lớp nay chỉ trả lời "bao nhiêu HV đạt". Bảng tên "Vấn đề ở Reading" không nói vấn đề là gì, dù máy chủ đã tính sẵn.
2. "PA có hiệu quả" nay là GV tự chấm: 75 % thành công. Đo bằng điểm MT sau đó thì chỉ 47–48 % tăng điểm, khoảng 1 trên 10 đạt kỳ vọng.
3. Chưa có căn cứ nói loại PA nào hơn loại nào: Tutor 48 % tăng điểm, tự học 46 %, Case không có PA 51 %.

## 1. Đang chạy thế nào

**Phân tích lớp** (đang trên web)
- Một bảng "Đạt theo kỹ năng": hàng Overall, L, R, W1, W2, S; cột MT1…MT5; ô "8/18", đỏ khi dưới một nửa. `web/src/modules/classes/PhanTichLopTab.tsx:63–72`; máy chủ `server/src/classes/phanTichLop.ts`.
- Overall đạt kỳ vọng thì mọi kỹ năng tính đạt (`danhGiaMon`, `phanTichLop.ts:176–198`).
- Bấm một dòng kỹ năng mở "Vấn đề ở {kỹ năng}" (chỉ đếm HV, Case, đã có PA) và "Hiệu quả PA" (loại PA, thành công, tỷ lệ). `web/src/modules/classes/ClassIssueBoard.tsx`.
- Máy chủ trả sẵn từng nguyên nhân (`rows` trong `issueBoard`, `server/src/cases/effectiveness.ts`), web không vẽ: kiểu dữ liệu ở `ClassIssueBoard.tsx:14–23` không có `rows`.
- Lớp thường: môn × Progress / Final, đạt từ 70 %, dòng "Cả bài".

**Khó hiểu ở đâu**
- Không có câu trả lời, người xem phải tự so 30 ô.
- Không thấy thiếu bao nhiêu điểm: dưới 0,5 và dưới 2,0 trông như nhau.
- Phải bấm từng kỹ năng mới tới phần vấn đề, mà phần đó không nêu vấn đề.
- HV trong lớp đang ở các MT khác nhau, nên cột MT mới nhất thường chỉ có vài HV.

**Phân tích › SOS** (đang trên web)
- Bảng dưới cùng là khối "PA nào hiệu quả" (`web/src/modules/phanTich/HieuQuaPa.tsx`, gắn ở `TongHopTestSos.tsx:498`): trái "PA do GV thêm" theo Kỹ năng · Nguyên nhân, phải "PA theo quy chế" theo SOS 1/2/3.
- Không có dòng nào gộp theo kỹ năng. PA quy chế (363 trên 387 PA đã xong và đã xác nhận) không gắn với kỹ năng hay nguyên nhân.

**Hiệu quả đo bằng gì**
- Mức tiến triển cuối do GV chọn: "Tiến bộ rõ" và "Tiến bộ một phần" là thành công (`planOutcomes`, `effectiveness.ts:296`). Không dùng điểm MT.
- "Nên dùng" cần ít nhất 5 PA và 70 % (`shared/domain/phanTich.ts:407`, `:415`).
- Form kết quả PA ở main vẫn còn 5 mức (`web/src/modules/cases/CapNhatTuan.tsx:309`). Kỳ 4 tuần (33b) ở main, chưa lên web.

## 2. Luật vướng

| Luật | Ý | Trái thế nào | Lời mới đủ thay |
|---|---|---|---|
| Hợp đồng số liệu, "Tỷ lệ có cải thiện" | Tính từ mức GV chấm | 4a bỏ mức chấm, số này hết nguồn | Có, theo 4a **[ĐÃ THAY: mức vẫn giữ]** |
| `thiet-ke.md` ② | Giữ 5 mức tiến triển vì Phân tích đang dùng | Trái 4a; Phân tích đổi sang điểm MT thì không còn lý do giữ | Có |
| N218 | BPXL xem SOS mọi chi nhánh, không xem Case / PA | Bảng mới có Case và PA | Không, giữ luật: ẩn với BPXL |
| Hợp đồng số liệu F03 | Kết quả cũ thuộc nơi HV học lúc đó | Không trái, phải giữ khi tính cặp điểm | Không |
| Hợp đồng số liệu, luật 1 | Một chỉ số một hàm | "Dưới kỳ vọng" phải dùng luật Overall như SOS | Không |
| Danh sách nguyên nhân (Quản trị sửa được) | 5 nhóm mỗi kỹ năng | Quá rộng để nói "dạng bài nào" | Chờ câu T7-1 |
| K4, K10 | Báo cáo thuần; đổi bố cục phải có mockup duyệt | Cả hai màn phải vẽ trước | Không |

## 3. Phương án đề xuất

### 3a. Phân tích lớp FT (số dưới đây là ví dụ để vẽ)

**Tầng 1 · ba câu trả lời, chữ to, một hàng**
- Yếu nhất: **Listening** · 11/14 HV dưới kỳ vọng · thiếu trung bình 1,5
- Hay gặp: **Từ vựng / ngữ pháp** · 6/9 Case
- Sau PA: **3/7 HV tăng điểm** · 1 đạt kỳ vọng

**Tầng 2 · một bảng, yếu nhất lên đầu**

| Kỹ năng | Dưới kỳ vọng | Thiếu TB | Vấn đề hay gặp | Tăng điểm sau PA |
|---|---|---|---|---|
| Listening | 11/14 | 1,5 | Từ vựng / ngữ pháp · 6 | 3/7 |
| Reading | 8/12 | 0,8 | Từ vựng / ngữ pháp · 5 | 2/4 |
| Speaking | 7/13 | 0,8 | Trôi chảy / mạch lạc · 3 | 1/2 |
| Writing 2 | 5/14 | 1,1 | Đáp ứng yêu cầu đề · 4 | – |
| Writing 1 | 4/14 | 2,0 | Đáp ứng yêu cầu đề · 2 | 1/1 |
| Overall | (đạt / có điểm như nay) | | | |

- "Dưới kỳ vọng" lấy MT mới nhất có điểm của từng HV. Xếp theo tỉ lệ, bằng nhau thì theo mức thiếu.
- Bấm số ra danh sách HV tại chỗ. Bấm dòng mở tầng 3.

**Tầng 3 · mở tại chỗ dưới dòng**
- Trái: từng HV dưới kỳ vọng: tên, điểm / kỳ vọng, vấn đề, PA, điểm trước → sau. Bấm tên mở hồ sơ HV.
- Phải: các vấn đề của kỹ năng, thanh ngang kèm số Case. Dưới đó là dòng MT1…MT5 "đạt / có điểm" (bảng cũ chuyển vào đây, không mất số nào).

**Ít số liệu:** lớp chỉ hiện "3/7", không hiện %. Không có cặp điểm nào thì hiện "–". Không chia loại PA ở mức lớp.
**Chưa có MT:** một dòng "Chưa có điểm MT", không vẽ bảng rỗng.

### 3b. Phân tích lớp thường
- Cùng khung. "Dưới kỳ vọng" thành "Dưới 70 %", lấy từ bài mới nhất (Progress hoặc Final); "Thiếu TB" tính bằng điểm %.
- "Sau PA" so Progress với Final cùng kỹ năng: 120 trên 226 Case đã có điểm Final.
- Pre FOU chỉ có bài cuối khoá nên bỏ cột "Sau PA".

### 3c. Phân tích › SOS: bảng "Kỹ năng và phương án"
Đứng ở chỗ khối "PA nào hiệu quả" nay. Số hệ thống đếm thật, dưới kỳ vọng chưa trừ luật Overall:

| Kỹ năng | Dưới kỳ vọng | Vấn đề hay gặp | Có điểm sau | Tăng điểm | Đạt kỳ vọng |
|---|---|---|---|---|---|
| Listening | 312/406 | Từ vựng / ngữ pháp · 170/350 | 153 | 65 · 42 % | 12 |
| Reading | 237/394 | Từ vựng / ngữ pháp · 183/308 | 110 | 53 · 48 % | 12 |
| Writing 1 | 217/384 | Đáp ứng yêu cầu đề | 89 | 40 · 44 % | 7 |
| Writing 2 | 249/385 | Đáp ứng yêu cầu đề | 113 | 60 · 53 % | 14 |
| Speaking | 195/349 | Trôi chảy / mạch lạc · 88/223 | 83 | 41 · 49 % | 13 |

- Mở dòng: trái là các vấn đề (số Case, tăng điểm); phải là các loại PA (số PA, tăng điểm), có dòng "Không có PA" để so.
- Bấm số ra danh sách HV. Mẫu dưới 5: chỉ hiện "2/3", chữ nhạt, không hiện %.
- Bỏ nhãn "Nên dùng". Bảng SOS 1/2/3 theo quy chế gộp vào phần loại PA.
- Lọc chi nhánh, chương trình, lớp, thời gian dùng hàng lọc đang có. Khoảng chọn ngắn hơn 3 tháng thì riêng bảng này lấy 3 tháng và ghi "3 tháng gần nhất" ở đầu bảng.
- Chọn lớp thường: không có SOS nên hàng là môn, so Progress với Final; bổ trợ sau Final vẫn dùng Mini Test.

### 3d. Ba cách đo hiệu quả

| Cách | Độ phủ | Kết quả | Dùng |
|---|---|---|---|
| 1. GV tự chấm | 285/387 PA đã xong (74 %) | 213/285 thành công (75 %) | Không, 4a bỏ mức; số cũ chỉ để ở lịch sử PA **[ĐÃ THAY: mức vẫn giữ]** |
| 2. Điểm MT sau tăng | 548/1.228 Case FT (45 %) | 259 tăng (47 %), 164 bằng, 125 giảm | **Số chính** |
| 3. Đạt kỳ vọng ở MT sau | như cách 2 | 58/548 (11 %) | Số phụ |

- GV chấm không khớp điểm: nhóm GV ghi tiến bộ có 96/204 tăng điểm (47 %) và 45 giảm; nhóm GV ghi không tiến bộ hoặc kém hơn vẫn có 26/69 tăng (38 %).
- Cách 3 thấp vì kỳ vọng cũng lên theo từng MT: 201 Case tăng điểm nhưng vẫn chưa đạt. Dùng một mình thì mọi PA trông như thất bại.
- Khuyến nghị: "x/y HV tăng điểm · z đạt kỳ vọng". GV không phải nhập thêm gì.

## 4. Từng vai thấy gì

| Vai | Mở để làm gì | Thấy |
|---|---|---|
| GV L R W, GV S | Biết lớp mình yếu gì ở kỹ năng mình dạy | Phân tích lớp đủ mọi kỹ năng; không có trang Phân tích |
| GVCN | Nhìn cả lớp, biết HV nào cần kéo | Phân tích lớp, tầng 3 có đủ HV |
| TVV | Trả lời PH lớp yếu gì | Phân tích lớp, chỉ xem |
| Head, GĐCN | So kỹ năng, xem PA có tác dụng không | Cả hai màn, theo chi nhánh của mình |
| Lead TVV, Admin CN, CX | Theo dõi chung | Cả hai màn, chỉ xem |
| BPXL | Xem SOS để xếp lịch | Phân tích lớp chỉ có cột Dưới kỳ vọng, Thiếu TB; không thấy bảng mục 9 (như nay) |
| QT | Xem hết, sửa danh sách vấn đề | Cả hai màn |

Căn cứ: bảng quyền trên bản chép (`analysis.view`, `attempt.view`, `case.view`); `server/src/routes/index.ts:1548–1555`.

## 5. Lỗ hổng logic

1. PA bắt đầu trễ, MT sau thi trước khi PA kịp chạy: chỉ tính MT thi sau ngày bắt đầu PA ít nhất một tuần.
2. SOS mới nối vào Case cũ (5b): "điểm lúc mở Case" xa dần. Mỗi PA một cặp: điểm ngay trước và điểm đầu tiên sau PA.
3. HV vắng kỹ năng đó ở MT kế: lấy MT sau nữa; chưa có thì vào "chưa có điểm sau", không tính là thất bại.
4. HV chuyển lớp: cặp điểm thuộc lớp học lúc làm PA.
5. HV yếu nhất hay được xếp Tutor nên so thẳng hai loại PA dễ sai. Không gắn nhãn khuyên dùng.
6. Điểm rất thấp tự nhích lên ở lần sau. Cần dòng "Không có PA" để so.
7. MT 4.1 (thi thử thêm) không được làm điểm trước hay điểm sau.
8. "Khác" 18 % (Speaking 30 %): hiện như một dòng thường, không cho đứng làm "Hay gặp" ở tầng 1 nếu có nhóm khác.
9. HV đạt nhờ Overall nhưng một kỹ năng vẫn thấp: 108/1.210 lượt kỹ năng. Mở kỹ năng ra có dòng nhạt "Đạt nhờ Overall · n HV".
10. Một HV có hai Case Writing 1 và 2: đếm HV ở mức lớp, không cộng hai dòng thành tổng HV.

## 6. Câu phải hỏi

**T7-1 · "Vấn đề gặp nhiều nhất" cần chi tiết tới đâu?**
Nay mỗi kỹ năng có 5 nhóm để chọn. Reading ra "Từ vựng / ngữ pháp" 183/308, tức gần 6 trên 10 Case, khá chung chung.
- A. Dùng 5 nhóm đang có. Phần "Bài / dạng bài" GV gõ tự do, để đọc chứ không đếm.
- B. "Bài / dạng bài" thành danh sách chọn, ví dụ Reading: Matching headings, True / False / Not given. Đếm được dạng nào sai nhiều.
- **Khuyến nghị A trước.** Màn có số ngay từ 1.371 Case cũ; B phải soạn danh sách và chờ vài tháng mới có số.
- Chọn B thì form kết quả PA đổi, cần thêm danh sách ở Quản trị, và bảng vấn đề có thêm một tầng.

## 7. PTA tự quyết

- Đo bằng điểm MT, không bằng GV chấm.
- Giữ luật "Overall đạt thì mọi kỹ năng đạt" để số khớp SOS và Case.
- Writing 1 và Writing 2 hai dòng, vì Case và GV tách như vậy.
- Lớp: "3/7". Hệ thống: thêm % khi mẫu từ 5.
- Loại PA chỉ so ở chi nhánh / hệ thống.
- Bảng mục 9 tối thiểu 3 tháng: 2 tuần chỉ có 64 cặp điểm, 5 trên 16 ô chi nhánh × kỹ năng có số đủ 5 cặp.
- Mức GV đã chấm giữ trong lịch sử PA, không xoá.
- Không thêm bộ lọc, không thêm việc cho GV.

## 8. Số đếm và cách đếm

- Case thật 1.587; có Nguyên nhân 1.371 (86 %); đang mở 896/982 (91 %). "Khác" 253/1.371 (18 %). Ghi chép cũ 298 là tính cả Case tạm.
- Có Nguyên nhân theo kỹ năng: L 350/396 · R 308/348 · W1 204/219 · W2 239/280 · S 223/286 · W lớp thường 47/58. "Khác": L 48, R 34, W1 50, W2 50, S 66, W 5.
- Writing chung (W1, W2, W): Đáp ứng yêu cầu đề 228, Khác 105, Tổ chức bài 66, Ngữ pháp 50, Từ vựng 31.
- Cặp điểm theo Case: Case FT mở từ MT, điểm cùng kỹ năng ở MT mở Case và ở MT kế đầu tiên có điểm, cùng lộ trình. 548/1.228. Trung bình +0,30.
- Theo MT mở Case: MT1 54 % tăng (132/243), MT2 51 % (85/165), MT3 28 % (32/113).
- Cặp điểm theo PA (điểm gần nhất trước ngày bắt đầu, điểm đầu tiên ở tuần thi cách ngày đó ít nhất 7 ngày): 344/1.239 PA; 735 chưa có MT sau. Tăng 165 (48 %), bằng 101, giảm 78. Tutor 137/285 (48 %), tự học 23/50 (46 %), tăng bài tập 4/7.
- Case không có PA thật nào: 68/132 tăng (51 %). Chưa kiểm vì sao các Case này không có PA.
- PA đã xong và có kết quả xác định: Tutor 208/293, tự học 49/62, bổ trợ 25/28, tăng bài tập 1/2, điều chỉnh dạy 1/1, khác 1/1.
- PA đang chạy (887): Tutor 738 (83 %), tự học 87, bổ trợ 34, tăng bài tập 20, điều chỉnh dạy 4, khác 2, hỗ trợ học thuật 2. Chưa chấm lần nào 545.
- Lần ghi kết quả 1.335: tiến bộ rõ 30, một phần 702, không 272, kém hơn 5, chưa đủ dữ liệu 326.
- Cỡ mẫu lớp FT: 68 lớp đang chạy, 53 lớp có điểm MT; trung vị 8 HV có điểm, 10 Case, 1 cặp điểm. Ô lớp × kỹ năng có từ 5 cặp: 50/340.
- 38/53 lớp có đúng một kỹ năng yếu nhất, 15 lớp đồng hạng (vì vậy cần mức thiếu để phân).
- 220 ô lớp × kỹ năng có Case mở; 150 ô có một vấn đề đứng đầu rõ ràng.
- Cặp điểm theo thời gian: 2 tuần 64, 1 tháng 218, 3 tháng 530.
- Kỳ vọng dùng công thức gốc trong mã: MT1 = Target − 1; MT2 = Target − 0,5; MT3 trở đi và RF = Target. Overall ở số 108 tính gần đúng bằng câu đếm riêng, chưa chạy hàm của app.
- Lúc đếm tôi có tạo một tệp kịch bản tạm trong scratchpad (ngoài kho), đã xoá.
