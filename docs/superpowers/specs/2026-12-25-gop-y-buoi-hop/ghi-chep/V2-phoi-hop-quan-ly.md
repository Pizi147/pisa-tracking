# V2. Phản biện vai phối hợp và quản lý (TVV, Lead TVV, Head, GĐCN, Admin, BPXL, CX, Quản trị)

> Ghi chép đọc mã và đếm, 25/12 tối. Trái `../luat-moi.md` thì `luat-moi.md` thắng. Đã bị thay: việc TVV nhắc nhở sau 3 ngày (câu 16) chủ SP bỏ hẳn ở N480; lớp mới chưa có GV môn đó thì Case ở lại GV cũ (N465); V2-1, V2-2 không hỏi (N312; chủ SP 06/11).

Chỉ đọc. Số đếm lấy ở bản chép dữ liệu thật ngày 25/12 (`chep/q.py`). Lời mới nhất là 22 câu trả lời của chủ SP (`loi-chu-sp-3.md`).

## 1. Kết luận
- Chín báo cáo vẽ được, nhưng ghép lại thì lệch ở 14 chỗ. Không chỗ nào phải hỏi, trừ hạn Case / PA (T8-1).
- Bốn báo cáo viết trước khi chủ SP trả lời nên trái lời mới: T3 (TVV chờ PA), T5 (Không nâng bậc VP, việc sau 3 ngày), T6 (chấm trong HS Lớp), T2 (GV cũ giữ Case).
- Lỗ nặng nhất ở nhóm này là họp với PH: 60 việc Kết quả họp đang mở mà BPXL đã bấm xong Xếp lịch, không việc nào có giờ họp.
- 12 câu hỏi còn 3: T8-1 (gộp T8-2), T1-2, T6-1 (đưa vào mockup). Thêm 2 câu mới: V2-1 giờ họp, V2-2 tuần nghỉ Tết.

## 2. Một kỳ MT, ví dụ chung
Chốt điểm T4 23/12 · GVCN mở tuyến T5 24/12 · Xếp lịch họp CN 27/12 · Mô tả + PA, GVCN gặp HV, TVV gọi PH đều T2 28/12 · Kết quả họp và việc chính CN 03/01.

| Bước | Ai đi qua | Vấp ở đâu (số ở mục 3, 4) |
|---|---|---|
| Thi, chấm | GV; Admin, Head nhập hộ | M6 chấm ở đâu · M7 ba số "còn bài" · L2 Head kiêm dạy |
| Chốt SOS, chọn bước, chọn kỹ năng | GVCN; quá 2 ngày máy tự mở | nút "Mở tuyến" còn hiện khi bỏ hết kỹ năng (M14) |
| Bỏ kỹ năng chờ duyệt | Head | M8 thẻ duyệt không thấy ở lớp · L5 TVV đã gọi PH |
| TVV gọi PH khi chưa có PA | TVV | M1 · L6 nhiều cuộc gọi một HV |
| Họp | BPXL, rồi GĐCN / CX | L1 không có giờ họp |
| Kết quả tháng, kết quả cuối | GVBM; quản lý xem | M12, M13 |
| MT kế, SOS mới | Head, GĐCN xem | M5 thứ tự timeline · L7 Đang theo dõi phình |
| Chuyển lớp có / không bàn giao | Admin, CX, TVV | M4, L8, L9 |
| Nghỉ | TVV, Admin | L11 |
| Vi phạm ghi nhận, quá 3 ngày | GVCN, TVV, Head | M2, L3, L4 |

## 3. Mâu thuẫn và cách chốt
- **M1. T3 với T8, câu 12.** T3 và khung v74 vẽ TVV chờ GV chọn PA. Chốt: việc hiện ngay, khối ghi "Writing · GV đang chọn phương án · hạn T2 28/12", bấm Hoàn thành được. Đủ PA thì một tin, không sinh việc gọi lần hai.
- **M2. T5 với câu 15, 16.** T5 bỏ lý do, bỏ Head duyệt, và nói không sinh việc sau 3 ngày. Chốt theo câu 15, 16: có ô lý do, có thẻ Head, tầng Đang chờ có dòng "Không nâng bậc VP · chờ Head"; nhãn "Chưa báo PH" đổi thành "TVV báo PH từ 25/12".
- **M3. Ba cây hạng mục (T1, T6, T9).** Phối hợp SOS nằm ở Học thuật (T1) hay SOS (T6, T9); Trao đổi với PH ở Ý thức & PH (T1), SOS (T6) hay theo tuyến (T9). Chốt cây T1 cho cả Công việc lẫn HS Lớp, một hàm. Dòng Trao đổi với PH ghi gốc: "· SOS 2", "· vi phạm", "· chuyển lớp".
- **M4. T2-3, T3 dòng 8 với câu 8.** Hai báo cáo giữ luật cũ "GV cũ giữ Case tới kỳ cuối". Câu 8 thắng: không tích bàn giao thì Case, PA sang GV mới đúng ngày HV vào lớp.
- **M5. T4 với T9, hành trình.** T4 không có việc đang mở, Case xong là dòng riêng; T9 cho tuyến hiện ngay và gộp một mốc. Lấy T9 (đúng lời Ngoài lề). Thứ tự: giai đoạn mới ở trên, dòng test đứng đầu giai đoạn, SOS và Case của test đó nằm ngay dưới. Hình 3c của T9 vẽ SOS 2 dưới MT3 mà không ghi MT nào: ghi "SOS 2 · MT3".
- **M6. T6 với câu 3.** T6 giữ hộp "Chấm ›" và lưới Nhập điểm ở HS Lớp. Chốt: hai chỗ đó sang trang Test đúng lớp, đúng tuần; HS Lớp chỉ bấm sửa một điểm đã có. Lưới cả lớp chuyển chỗ sang Test, không bỏ. Admin, Head nhập hộ cũng đi đường này.
- **M7. Số "còn bài".** T1 đếm tuần đã qua và quá hạn, T6 đếm mọi bài đã tới tuần thi, T9 lấy số khác. Chốt một hàm: số trên nút = số thấy khi bấm sang Test. Head, Admin: tuần đã qua; "Tuần này" là số riêng.
- **M8. T6 với T9, thẻ duyệt.** T6: bấm "Chờ duyệt" mở khung Công việc; T9: thẻ duyệt không thành dòng. Head bấm vào không thấy gì. Chốt: với Head, thẻ của lớp là dòng trong Của bạn, mở khung duyệt tại chỗ; hàng gập ghi "2 chờ duyệt". Vai khác chỉ thấy chữ "Chờ Head duyệt" ở dòng nguồn.
- **M9. Khung Công việc của lớp.** T6 xếp theo người, T8 theo HV, T9 theo hạng mục. Lấy T9: Của bạn, rồi Cả lớp theo hạng mục, mỗi dòng ghi người làm.
- **M10. CX, Lead TVV.** T6 không có khung cho CX, T9 cho cả lớp, T4 cho tất cả; máy chủ đang giấu Case với CX (`mywork.ts:2547`). Lead TVV: T4 thấy hết, T6 và T9 chỉ việc TVV. Chốt: CX thấy việc mình, SOS, Ý thức, PH, không bốn mục Case. Lead: việc mình và việc TVV trong nhóm; việc GV xem ở Hành trình.
- **M11. Admin và Ý thức.** T4 cho đủ, T6 bỏ ô Ý thức. Máy chủ cho Admin xem (cổng xem chỉ trừ BPXL, `access.ts:74`). Chốt: giữ ô và tab, chỉ xem, không việc, không tin.
- **M12. T2 với T7, mức tiến triển.** T2 giữ 5 mức, T7 đọc là bỏ mức. Chốt: giữ 5 mức (khung v74 đã duyệt), Phân tích lấy điểm MT làm số chính.
- **M13. T2 với T7-1, dạng bài.** T2 thêm danh mục ở Quản trị, T7 khuyên gõ tự do. Chốt: gõ tự do, gợi ý chữ đã gõ; Quản trị không có trang mới.
- **M14. Bỏ hết kỹ năng (T3, v74) với câu 10.** v74 đổi nút thành "Gửi Head duyệt". Câu 10: chỉ đóng Case, bước còn tích vẫn làm. Chốt: còn bước nào tích thì nút vẫn "Mở tuyến"; phần bỏ đi qua thẻ Head song song.

Nhỏ hơn, tự chốt: hồ sơ lớp và hồ sơ HV cùng tách "Ý thức – Vi phạm" và "Tình hình học tập – SOS" · người theo dõi tự điền chỉ trừ việc TVV tạo cho mình (câu 20), tên hiện ngay trong form và bỏ ra được.

## 4. Lỗ hổng mới
- **L1. Họp không có giờ (BPXL, GĐCN, CX, TVV).** 92 việc Kết quả họp đang mở: 32 chờ Xếp lịch, 60 đã xếp xong mà 0 có ngày giờ. Cả bảng kết quả chỉ 3 việc họp có chữ. Người họp không biết họp lúc nào, quá hạn oan. Bịt: ô ngày giờ đứng đầu panel Xếp lịch; dòng của GĐCN / CX ghi "Họp 29/12 19:00" hoặc "Chờ xếp lịch"; giờ họp muộn hơn hạn thì hạn theo ngày họp; chưa xếp xong thì trễ tính cho BPXL. Bắt buộc hay không: câu V2-1.
- **L2. Head nào cũng đang dạy (3 / 3 người, 18 lớp, 145 bài tuần thi 2026 chưa có điểm).** Head mở Test là cả chi nhánh; luật cũ bảo "muốn xem lớp mình thì vào Công việc", nay chấm đã rời Công việc. Bịt: dải đầu Test có số "Của bạn 12", bấm lọc lớp mình; đi từ dòng Chấm Test ở Công việc thì lọc sẵn.
- **L3. Vi phạm bị bỏ quên (câu 16).** Chỉ tính từ lúc GVCN bấm "Chỉ ghi nhận" thì người chăm bấm TVV có việc, người bỏ quên thì PH không hay. Bịt: một đồng hồ cho cả hai, 3 ngày từ ngày ghi, như cơ chế nhắc nhở đang chạy (`nhacNho.ts:27–30`). Gộp một việc mỗi HV, tối đa 8 mục. Thẻ đang chờ Head thì đồng hồ dừng. Lượng: 23 đến 34 HV mỗi tuần, chia 16 TVV. **[ĐÃ THAY: đếm từ lúc bấm Chỉ ghi nhận]**
- **L4. GVCN xử lý khi TVV đang giữ việc nhắc nhở.** Hai cuộc gọi cho một chuyện. Bịt: việc đang mở đổi nội dung thành báo xử lý, giữ người, hạn tính lại 3 ngày; đã gọi xong rồi thì mới sinh việc mới. Nhắc nhở không đóng vi phạm, vẫn đếm 3 lần / 2 tuần.
- **L5. TVV gọi PH khi kỹ năng đang chờ Head duyệt bỏ.** Bịt: khối ghi "Reading · chờ Head duyệt bỏ", không ghi "không cần phương án". Head từ chối: một tin cho TVV, trỏ về việc đã xong.
- **L6. Nhiều cuộc gọi một HV.** 151 việc gọi PH mở trên 133 HV, 16 HV có từ hai việc. Câu 12 và 16 làm tăng. Bịt: panel có dòng "Việc khác với PH này · 2", bấm chuyển sang; mỗi việc vẫn đóng riêng, không gộp loại.
- **L7. Đang theo dõi phình với Head, GĐCN.** SOS ở lại tới hết Case; lượt SOS còn Case mở của HV đang học: BC 58, CP 86, UB 130, MB 161. Bịt: gộp theo lớp; tuyến đã xong phối hợp gập vào một dòng "Chỉ còn Case · n"; số trên tab không đếm phần gập.
- **L8. Chuyển lớp không bàn giao mà PA còn nợ lần ghi.** GV mới nhận việc đỏ của người khác. Bịt: lần nợ tính trễ cho GV cũ và thôi đòi; GV mới có kỳ mới từ tuần nhận. Bước GVCN chưa làm sang GVCN mới. Lớp mới chưa có GV môn đó thì Case đứng ở Head, chữ "Chưa có GV". **[ĐÃ THAY: N465, ở lại GV cũ]**
- **L9. "từ FT 21" bấm không ra gì khi không có bàn giao.** T4 để chữ thường, trái lời 6f. Bịt: mở phiếu chuyển lớp (ngày, người ra lệnh, Case / PA đã sang ai). BPXL thấy cùng phiếu, không có dòng Case.
- **L10. Việc tay gắn HV đang mở không có ở hành trình (T9 chờ xong mới hiện).** Trái lời Ngoài lề. Bịt: vào "Việc khác · n" từ lúc tạo, chấm rỗng, chỉ người giữ, giao, theo dõi, quản lý thấy.
- **L11. HV Tạm dừng, nghỉ giữa lúc chờ.** Việc nhắc nhở sinh ra rồi TVV gọi PH của HV đã nghỉ. Bịt: Tạm dừng thì đồng hồ dừng, quay lại đếm tiếp; nghỉ hẳn thì không sinh. Đường này chưa kiểm trong mã.
- **L12. Ghi nhận nhẹ hơn xử lý mà kết quả gần như nhau.** "Không nâng bậc VP" phải lý do + Head, "Chỉ ghi nhận" thì không, cuối cùng TVV đều gọi PH: GVCN sẽ luôn chọn nút dễ. Bịt: một dòng hệ quả dưới mỗi nút ("PH được nhắc, vẫn tính 3 / 2" và "PH được báo xử lý, đóng vi phạm"); đủ 3 / 2 thì ẩn Chỉ ghi nhận, như nay.
- **L13. Head thấy một GV trễ chấm ở hai danh sách Tổng quan** ("Người quá hạn" và "Chưa chấm đủ"). Bịt: bài chấm chỉ ở "Chưa chấm đủ".
- **L14. GV kèm 1-1 không rõ là ai (TVV, Head).** 738 PA kèm đang chạy: 571 người kèm chính là GV giữ Case, 47 người khác, 120 trống. Bịt: mặc định GV giữ Case, đổi được ở khung chọn PA; 120 chỗ trống hiện GV giữ Case. TVV đọc được tên để nói với PH. Không cần hỏi.

## 5. Soi 12 câu hỏi
| Câu | Kết luận | Lý do, quyết định thay |
|---|---|---|
| T1-1 | Thừa | Câu 4: chấm hết tuần trước thì tự mở tuần này |
| T1-2 | Giữ, mức 3 | Đụng mốc 30 ngày chủ SP tự chọn. Khuyên giữ bài tới khi chấm |
| T2-1 | Thừa | Câu 1: còn, tên "Kèm 1-1 với GV" |
| T2-2 | Thừa | Câu 7: đổi sang một tháng, lần nợ vẫn ghi |
| T2-3 | Thừa | Câu 8 |
| T4-1 | Thừa | Tab riêng "Hành trình", đứng cuối; chủ SP gọi nó là một phần của HS HV |
| T5-1 | Thừa | Câu 15: cần lý do + duyệt |
| T6-1 | Vào mockup | Câu 22 đòi xem hình: vẽ hai bản có điểm / không điểm |
| T7-1 | Thừa | 5 nhóm nguyên nhân + dạng bài gõ tự do; thêm danh mục sau được |
| T8-1 | Giữ, mức 1 | Câu 12 bảo "đề xuất luôn" |
| T8-2 | Gộp vào T8-1 | Việc chính theo bước muộn nhất |
| T9-1 | Thừa | Chỉ việc mình; ngoại lệ chủ SP đã nêu là lãnh đạo và GVCN |

**Khuyến nghị sai:** T5-1 (trái câu 15) · T5 đọc câu 16 thành "không sinh việc" · T3 TVV gọi sau khi có PA · T6 giữ chấm trong HS Lớp · T2-1 tên "Học kèm 1–1" · T2-3 GV cũ ghi ngay trong tuần chuyển, dù không tích bàn giao.

## 6. Câu còn thiếu
**V2-1 (mức 2). BPXL bấm xong "Xếp lịch họp" thì có phải ghi giờ họp không?** **[ĐÃ THAY: không hỏi, N312]**
- A. Phải ghi một trong hai: ngày giờ họp, hoặc "chưa xếp được" kèm vì sao (khuyên). B. Không bắt buộc như nay, dòng của người họp ghi "chưa có giờ họp".
- Ví dụ: họp với PH của [HV 1]. A: GĐCN thấy "Họp 29/12 19:00". B: GĐCN chỉ thấy "Kết quả họp, hạn 03/01", phải nhắn hỏi BPXL.
- Phải hỏi vì 21/12 chủ SP bảo họp "chỉ là ghi kết quả xem đã xếp được không", và đây là thêm một điều kiện mới bấm xong được.

**V2-2 (mức 3). Tuần nghỉ Tết, hạn các việc có dời không?** **[ĐÃ THAY: không hỏi]**
- A. Quản trị khai tuần nghỉ; hạn rơi vào tuần đó chuyển sang Chủ nhật tuần học lại, trang Test bỏ qua tuần đó (khuyên). B. Giữ, ai cần thì tự sửa hạn.
- Ví dụ: mở tuyến T5 trước Tết. A: hạn là Chủ nhật tuần học lại. B: cả lớp đỏ hạn khi quay lại.
- Phải hỏi vì phần mềm chưa có lịch nghỉ (T8 mục 5 số 9) và các hạn "Chủ nhật", kết quả bốn tuần, "tuần trước" ở Test đều đếm theo lịch. Trả lời trước giữa tháng 1 là kịp.

## 7. Một ngày của từng vai
- **TVV, T5 24/12:** mở Công việc, thấy việc gọi PH của [HV 1] · SOS 2 ngay khi GVCN mở tuyến. Panel có điểm, kỹ năng thiếu, "Writing · GV đang chọn". Gọi luôn, ghi kết quả, xong. T2 có một tin "Đã có phương án". Cùng ngày có việc "Nhắc nhở · 2 mục" của [HV 2]. Vấp: L5, L6.
- **Lead TVV:** mở Công việc của nhóm, lọc quá hạn theo TVV. Vào HS Lớp thấy việc các TVV của mình. Muốn biết GV làm gì thì mở Hành trình. Vấp: M10.
- **Head kiêm dạy:** Tổng quan, khối "Chưa chấm đủ" xem GV nào trễ; Duyệt có thẻ bỏ kỹ năng, Không nâng bậc VP, mỗi thẻ 3 ngày, để quá thì theo người gửi. Rồi sang việc của chính mình: Test, "Của bạn 12". Vấp: L2, M8, L13.
- **GĐCN:** Kết quả họp hạn 03/01. Nay không biết giờ nên phải nhắn BPXL. Đang theo dõi có hơn trăm SOS ở MB, UB. Vấp: L1, L7.
- **Admin:** Tổng quan, "Chưa chấm đủ", mở đúng lớp ở Test để nhập hộ; chuyển lớp, thấy ô "Tạo bàn giao" và danh sách việc sẽ sinh. Vấp: M6, L8.
- **BPXL:** Kế hoạch Test; Xếp lịch họp hạn CN 27/12; ghi giờ là GĐCN thấy ngay. Hành trình chỉ thấy test, đổi lớp, "SOS 2". Vấp: L1, L9.
- **CX:** Tổng quan; Kết quả họp; xem SOS, vi phạm của lớp, không thấy bốn mục Case. Vấp: M10, L1.
- **Quản trị:** xem Chưa chấm đủ theo chi nhánh; trang Hạn thêm kiểu "Chủ nhật, tối thiểu 4 ngày"; không có trang dạng bài. Vấp: V2-2.

## 8. Cách đếm và chỗ chưa kiểm
- Họp: `meeting_phan`, ghép Xếp lịch với Kết quả cùng tuyến hoặc cùng lần xử lý. Chữ kết quả: `viec_ket_qua` loại meeting có 3 dòng.
- Gọi PH: `viec_bao_ph` đang mở. SOS còn Case: `sos_cases` open + in_progress, HV active, đếm theo lượt thi.
- Vi phạm: `violations` đã ghi nhận, chưa vào lần xử lý nào, theo tuần ghi nhận (bốn trong năm tuần gần nhất, bỏ một tuần chỉ có 5).
- Kèm: `case_interventions` loại tutor, đang chạy, so người dạy với người giữ Case.
- Chưa kiểm: đồng hồ nhắc nhở khi HV Tạm dừng · Head là GVCN chọn Không nâng bậc VP có áp thẳng không (bỏ bước SOS thì áp thẳng, `chonBuocSos.ts:2–3`) · chuyển lớp không tích bàn giao thì mã nay chuyển Case thế nào.
