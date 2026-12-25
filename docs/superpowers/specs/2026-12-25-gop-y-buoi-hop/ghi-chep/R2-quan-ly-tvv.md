# R2: phản biện N467 từ người không đứng lớp (Head · GĐCN · TVV · Admin · BPXL · CX)

Đọc `thiet-ke.md` (TK), `loi-chu-sp.md`, `ghi-chep/A–F`, luật N, mã. Chưa mở web. Số đếm lấy từ `ghi-chep`, không đếm lại. Ghi "chưa kiểm" ở chỗ chưa chắc.

## PHẢI SỬA

**1. ③ × ⑨: dòng SOS mất trong khi PA còn chạy, không ai ngoài GVBM theo dõi PA nữa.**
- Tình huống: ngày 8, GVCN và TVV làm xong các bước, việc SOS tự xong (`yThuc/sosCha.ts`, `KHEP_SQL`). PA còn chạy khoảng 3 tuần (trung vị 32 ngày). Head hỏi "HV này PA tới đâu".
- Hỏng: TK 166 bảo xem Case, PA "qua dòng SOS". Dòng đã xong rời Đang theo dõi sau 7 ngày (`giaoViec.ts` `viecTheoDoi`, `tuyen.ts` `sosMacDinh`). Đang có 268 Case mở mà việc SOS đã xong; 284/857 Case MT không có việc SOS nào.
- Khối Công việc ở hồ sơ mà gom Case vào dòng SOS (F mục 4) thì cũng mất theo.
- Sửa: SOS xong mà Case còn mở thì dòng ở lại, chữ "Còn n PA", không đỏ, không đếm. Case không có việc SOS thì hồ sơ vẫn hiện dòng riêng.
- Hỏi chủ SP: không, đây là đủ nghĩa của lời "Case là việc con trong tuyến SOS".

**2. ⑤ × ⑨: "Chỉ ghi nhận" thì PH không được báo, và TVV không có danh sách nào để biết.**
- Tình huống: HV nói chuyện trong giờ ba lần, GVCN đều "Chỉ ghi nhận". PH gọi hỏi, TVV không biết là chưa ai báo.
- Hỏng: 250/776 lần (32 %) là "Chỉ ghi nhận"; 157 lần do chính GVCN ghi. TVV chỉ còn tin chuông, đọc xong là trôi. Theo dõi "Xử lý vi phạm" không giúp vì lần này không có việc xử lý. Ô cần chú ý ở HV của tôi có tên vi phạm (`hvCuaToi.ts:85`) nhưng không nói PH đã biết chưa.
- Đụng N301 (lỗi nhẹ sau 3 ngày thì TVV gọi), luật chủ SP mới nhắc lại.
- Sửa: vi phạm chưa báo PH có nhãn "Chưa báo PH" ở Hồ sơ HV và HV của tôi; TVV bấm vào đó tạo việc gọi. Không thêm việc tự sinh.
- Hỏi: gắn vào câu N301 đang có, hỏi rõ hệ quả: "bỏ N301 thì 1/3 số vi phạm PH không được báo, chỉ có nhãn. Được không?"

**3. ③ × ⑦ × TVV: TVV phải gọi PH khi chưa có phương án để nói.**
- Tình huống: GVCN Mở tuyến thứ Hai, việc Trao đổi với PH ra cùng lúc. PH hỏi "trung tâm làm gì cho con tôi".
- Hỏng: mô tả việc này máy điền từ Case và PA (`phoiHop.ts`, `moTaBaoPhLo`). Nay SOS 3 và MT3+ tự có PA tutor (`shared/domain/sos.ts:53`), nên TVV luôn có cái để nói. Bỏ loại đó (⑦) thì ô PA trống tới khi GVBM điền.
- Kỹ năng GVCN bỏ phải ghi "không cần PA" cho TVV: `ghi-chep/B` dòng 87 và 135 có, **TK không có**. Nếu còn chờ Head duyệt thì ghi "đang chờ duyệt".
- Sửa: chép hai chữ trên vào TK ③. Kỹ năng chưa có PA thì mô tả ghi "GV đang chọn phương án · tên · hạn"; hạn gọi PH tính sau hạn chọn PA.
- Hỏi: có, một câu (mục "Câu mới" số 1).

**4. ③ tự đụng nhau: "0.5 để trống sẵn" với "bỏ kỹ năng thì Head duyệt".**
- Tình huống: máy để trống Reading vì chỉ thiếu 0.5. GVCN không đụng, bấm Mở tuyến.
- Hỏng: nếu cả hai câu chủ SP đều trả lời "có" thì 498/1.645 kỹ năng (30 %) thành lý do phải gõ và thẻ Head, dù không ai bỏ gì. TK cũng nói GVCN quên thì "đêm máy mở đủ": người quên lại có nhiều PA hơn người làm đúng.
- Sửa: máy để trống sẵn thì không lý do, không thẻ. Chỉ kỹ năng máy đã tích mà GVCN bỏ mới cần. Đêm máy mở đúng các ô tích sẵn, không mở hết. Head duyệt một thẻ mỗi HV (gộp với thẻ bỏ bước), không một thẻ mỗi kỹ năng.
- Hỏi: gộp hai câu đang có thành một, vì trả lời câu này đổi câu kia.

**5. ⑧ × ⑨: Admin và CX mở Hồ sơ Lớp thấy khối Công việc trống hoặc thiếu.**
- Tình huống: Admin mở lớp vừa đổi GV để xem bàn giao xong chưa.
- Hỏng: quyền xem của Admin ở khối này chỉ là việc chấm điểm (`xemViec.ts:14–20`), mà web lại lọc bỏ việc chấm (`ThanhViecLop.tsx:53, 59`) → trống. CX chỉ thấy việc của mình (`viecTheoEm.ts:55–58`) → rỗng. Head không thấy "lớp này còn n bài chưa chấm".
- Vậy ⑨ thêm Admin theo dõi vận hành lớp, nhưng việc đó không nằm ở nơi Admin mở lớp ra xem.
- Sửa: khối lớp = việc của tôi + việc tôi đang theo dõi ở lớp đó + một dòng "Chấm Test · còn n bài ›" sang Test. Hồ sơ HV cũng vậy: Bàn giao, Chuyển lớp nay chỉ hiện với người giữ việc (`viecHocVien.ts`).
- Hỏi: không.

**6. ①: Head và Admin chưa có "xong đến đâu, còn bao nhiêu bài" như lời chủ SP.**
- Lời: "GV, **Admin và Head** track được công việc của họ hoàn thành đến đâu, còn bao nhiêu bài, thể hiện trong công việc".
- Hỏng: TK chỉ cho Head ô GV trễ, tức chỉ thấy khi đã muộn; Admin giữ bảng thiếu điểm. TK 30 nói dòng "Còn: …" ở đầu Test, TK 33 nói Head, GĐCN, Admin "như nay": không rõ họ có dòng đó không. Bài tuần trước chưa tới hạn vẫn không hiện với Head, đúng cái lỗ mà ① đang vá cho GV.
- "Hết bài thì dòng tự mất" nên cũng không ai thấy "đã xong 20/20".
- Ô GV trễ ở Tổng quan vẫn cho Nhập điểm tại chỗ (`PanelGvTre.tsx:83, 203`): chỗ chấm thứ hai, trái "chấm chỉ ở trang Test".
- Sửa: dòng "Còn: …" cho cả Head, GĐCN, Admin, đếm theo chi nhánh; bấm số ra danh sách theo GV · đã chấm / tổng. Nút Nhập điểm ở GV trễ đổi thành sang Test. Dòng ở Công việc xong thì ghi "Đủ 20/20" tới hết tuần.
- Hỏi: chỉ hỏi Nhập điểm hộ ở GV trễ có bỏ không (gắn câu N120 đang có).

**7. ⑤ ghi "Đã chốt: chỉ còn một loại". Chủ SP chưa chốt.**
- Lời: "Tôi **đang nghĩ** là chỉ giữ lại 1 loại thôi". `loi-chu-sp.md` C2.4 ghi rõ "nghiêng về, chưa chốt".
- Sửa: chuyển sang Chờ chủ SP, kèm hệ quả ở mục 2. Hỏi: có, một chữ duyệt.

## NÊN

**8. ⑨ việc tay gắn HV tự điền GVCN, GVBM: việc riêng của TVV về PH bị GV thấy.** TVV tạo "Gọi mẹ HV về học phí", hộp Theo dõi điền sẵn 5 người, quên bỏ ra là GV đọc được. Họp #9 nói "TVV tự tạo, GV không thấy"; N412 cũng giữ ghi chú TVV riêng; lời số 9 lại bảo gắn đủ. Sửa: việc do TVV tạo chỉ điền sẵn Lead TVV / Head, GV thì TVV tự thêm. Hỏi: có (câu mới 2).

**9. ② × ④: PH gọi giữa tháng, TVV không có tin mới.** Ghi 4 tuần một lần nên tin có thể cũ một tháng. Ô "PA · 3 đang chạy ›" chỉ là số. Ô "SOS · 2 W, S" đứng cạnh "PA · 1" (GVCN đã bỏ S) thì TVV không biết giải thích. Sửa: bấm ô PA ra ngay tại chỗ mỗi kỹ năng một dòng: PA · kết quả gần nhất · ngày; kỹ năng bị bỏ ghi "không cần PA". Không hỏi.

**10. ④: ô Liên hệ sẽ nói sai "đã trao đổi với PH lần cuối khi nào".** `NutLienHe.tsx:15–22` chỉ đọc hai nguồn: xử lý vi phạm và Tình hình học tập. TVV vừa gọi PH vì SOS MT4 thì ô vẫn "Chưa có" hoặc ngày cũ. Đây là lỗi sẵn có, nhưng ④ và ⑤ làm TVV dựa vào đầu hồ sơ nhiều hơn. Sửa: đọc mọi việc Trao đổi với PH đã xong của HV. Không hỏi.

**11. ② ghi sai hạn.** TK 52 "hạn thứ Ba sau mốc", TK 83 "SOS hạn 5 ngày". N325 đã đổi: kết quả PA **thứ Năm**, việc SOS **7 ngày** (`migrate/prDot10Han.ts:17`). Theo TK thì GV mất hai ngày. Sửa chữ. Không hỏi.

**12. ③ "chậm nhất một ngày" không đúng.** Hạn chọn bước là hôm sau (`sos.ts:123`), máy chỉ mở khi hôm nay **quá** hạn (`chonBuocSos.ts:159`). Chốt điểm thứ Hai thì sớm nhất thứ Tư GVBM mới có việc. `ghi-chep/B` định hỏi chủ SP việc này, TK đổi thành "PTA chọn". Sửa: ghi đúng số ngày và đưa vào câu hỏi mục 4.

**13. ⑥ MT 4.1 rơi giữa GVCN và BPXL.** HV quay lại học: BPXL có tin "Quay lại học" (`students.ts:594`) nhưng không có chữ nào nói cần xếp 4.1. Cách tạm "Bài trên lớp" không có trong Lịch Test và không sinh việc chấm (`ghi-chep/E` dòng 58), nên BPXL không xếp được, GV phải tự nhớ. Sửa: mô tả việc Quay lại học thêm một dòng "Nghỉ n tuần, xem có cần MT 4.1". Cũng để ý "không vào Báo cáo PH" là câu E định hỏi, TK tự chọn: hỏi gộp với câu 4.1 đang có.

**14. ⑦ "Bỏ được ngay, đúng với cả hai cách hiểu" là quá tay.** Trang Tutor bỏ được. Nhưng 713 dòng buổi (1.094 buổi, 324 dòng có đánh giá) đang có thật. Nếu còn học kèm 1–1, PH hỏi "con học mấy buổi, với ai" thì TVV hết chỗ xem. Sửa: chữ mờ của "Đã làm:" gợi ý "n buổi · với ai"; dòng buổi cũ gập ở Lịch sử, không ẩn hẳn (K5). Không hỏi thêm.

**15. ⑨ BPXL hai dòng cho một chuyện.** Đổi GV, chuyển lớp thì BPXL đã có việc "Nhận thông tin" riêng (`lienPhongBan.ts:38`). Thêm theo dõi Bàn giao, chuyển lớp nữa thì cùng một HV nằm ở Của tôi và Đang theo dõi. Sửa: người đã giữ một bước của tuyến thì không thêm dòng theo dõi tuyến đó; nói rõ BPXL nào (chi nhánh hay người nhận lớp). Không hỏi.

**16. ⑨ TVV theo dõi "Xử lý vi phạm": sửa bảng luật chưa đủ.** Chú thích trong `giaoViec.ts` ghi loại này không có ở tab, chỉ hiện qua tuyến Vi phạm. TK 170 kể ba chỗ phải sửa, thiếu chỗ này: `SQL_TUYEN_THEO_DOI` chỉ đọc người có dòng lưu. Không sửa thì panel ghi TVV đang theo dõi mà tab không có. Không hỏi.

**17. ⑧ câu "GV có thấy Trao đổi với PH không" thiếu một vế.** GVCN đã được theo dõi loại này (N279 ③) nhưng hồ sơ giấu (`CanChuY.tsx:15, 37`). Hệ quả: GVCN không biết TVV gọi chưa nên hay hỏi miệng. Đề xuất câu hỏi: GV thấy "TVV đã gọi · ngày", không thấy nội dung.

**18. ③ HV chuyển lớp trước khi GVCN chọn kỹ năng.** Ai chọn, lớp cũ hay lớp mới? N465 vừa chốt Case theo GV cũ khi lớp mới chưa có GV; bước chọn kỹ năng cần cùng luật đó. TK không nói. Chưa kiểm mã.

## NHỎ

**19.** ⑨ không nhắc CX. CX đang theo dõi việc sau Meeting (N279 ③): ghi "giữ nguyên" để khỏi rơi.
**20.** ⑤ gộp loại làm số vi phạm ở Phân tích và chip cần chú ý nhảy từ ngày đổi (nay lọc `chi_nhac = 0`). Head tưởng HV tệ đi. Ghi một câu trong hướng dẫn và tin cập nhật.
**21.** ⑨ TVV có thêm khoảng 8 dòng SOS cho đúng HV mà họ đang giữ việc Trao đổi với PH. Dùng cùng cách sửa ở mục 15.

## Một ngày theo vai, chỗ còn hở

| Vai · việc | Theo TK mở đâu, mấy bấm | Hở |
|---|---|---|
| Head · GV nào chậm chấm | Tổng quan → ô GV trễ, 1 | chỉ thấy khi đã trễ (6) |
| Head · thẻ duyệt | Cần duyệt | thêm thẻ bỏ kỹ năng, có thể thêm "Không nâng" (4) |
| Head · lớp nào có chuyện | Hồ sơ Lớp, khối Công việc | không có PA chậm, bài chưa chấm (1, 5) |
| TVV · PH gọi hỏi | Tìm HV → đầu hồ sơ, 2 | tin PA cũ, ngày gọi PH sai, "không cần PA" thiếu (3, 9, 10) |
| TVV · vi phạm chưa ai gọi | không có chỗ | (2) |
| Admin · đủ điểm | bảng Điểm chưa đủ, như nay | chưa có số tuần này (6) |
| Admin · đổi GV, bàn giao | Đang theo dõi | mở lớp ra thì trống (5) |
| BPXL · HV mới, chuyển lớp | việc Nhận thông tin | trùng dòng (15), 4.1 không ai báo (13) |
| CX · meeting | như nay | khối lớp rỗng (5) |

## Câu mới phải hỏi chủ SP

1. TVV gọi PH ngay khi GVCN mở tuyến, hay chờ GVBM điền PA? Khuyên: chờ, hạn gọi PH tính sau hạn điền PA.
2. Việc TVV tự tạo về một HV có tự gắn GVCN, GVBM theo dõi không? Khuyên: không, TVV tự thêm khi cần.

## Ba điều làm người không đứng lớp khổ hơn nay

1. TVV không còn việc tự sinh cho lỗi nhẹ, và không biết HV nào PH chưa được báo (2).
2. TVV gọi PH lúc phương án còn trống; sau đó tin PA có thể cũ một tháng (3, 9).
3. Head thêm thẻ duyệt bỏ kỹ năng, và mất dấu PA khi dòng SOS đã xong (1, 4).
