# R1 · Phản biện thiết kế N467, vai người dạy

Vai: GV chỉ L R W · GV có dạy Speaking · GVCN kiêm GV bộ môn (GVBM). Chỉ đọc kho, không chạy web. "Đã kiểm" = đọc mã hoặc luật. "Chưa kiểm" = suy từ tài liệu.

## PHẢI SỬA

**1. ② × chuyển lớp: GV cũ ôm Case của HV không còn dạy tới 4–6 tuần.** Đã kiểm.
- Tình huống: HV chuyển lớp ngày 10, PA vừa vào kỳ mới. Luật N140: Case ở lại GV cũ tới khi ghi xong "kỳ cuối" (kỳ chứa ngày trước ngày chuyển), GV mới không có thao tác nào (`plan.md:298`, `hanChuyenLop.ts:290` `kyCuoiXong`). N151 lại khoá, chưa đủ kỳ thì không ghi được.
- Hỏng: kỳ 2 tuần thì chờ tối đa 2 tuần. Kỳ 4 tuần, cộng luật gộp mốc cuối, thì 4–6 tuần. GV cũ phải viết kết quả cho HV đã lâu không gặp, GV mới ngồi chờ. Thiết kế không nhắc.
- Sửa: có chuyển lớp hoặc đổi GV thì mở ghi kết quả bàn giao ngay cho GV cũ, hạn trong tuần kế. Đúng tinh thần N79 (`plan.md:237`).
- Hỏi chủ SP: có, vì sửa N140 / N151.

**2. ③ × ⑨: việc SOS "xong" rồi biến mất trong khi PA còn chạy cả tháng.** Đã kiểm.
- Tình huống: GVCN làm xong các bước phối hợp trong tuần đầu. Case không cộng vào bộ đếm nên việc chính xong, rời danh sách của GVCN (N206 Q3) và rời tab Đang theo dõi sau 7 ngày (`giaoViec.ts:3022–3025, 3212`). PA chạy trung vị 32 ngày; 268 Case đang mở có việc chính đã xong (ghi chép B).
- Hỏng: thiết kế nói Case / PA không cần người theo dõi vì "xem cả tuyến qua dòng SOS", nhưng dòng đó không còn. GVCN, GVBM, TVV mất dấu PA khoảng ba tuần, trái lời chủ SP ở ý 9, và "Case là việc con" thành chữ suông ở ý 3.
- Sửa: hết bước phối hợp mà còn Case mở thì dòng SOS đổi sang "Đang chạy PA": không đỏ, không hạn, không cộng số quá hạn, ở lại Đang theo dõi tới khi Case cuối xong.
- Hỏi chủ SP: có. Thiết kế tự chốt chỗ chủ SP bảo "cần phải xem lại xem là làm như thế nào cho phù hợp".

**3. ③ × ⑦: con số 60 → 30 → 20 sai, và còn dựa vào PA máy gán.** Số: đã kiểm ở ghi chép B mục 4e.
- Cộng lại bảng đó: 15 Case + 15 xác nhận + 45 lần ghi = **75**, không phải 60. Sau ② là **45**, bỏ một kỹ năng là **30**. Bảng cũ bỏ quên bước Mô tả Case (bắt buộc, N8). Cũng chưa tính phần của GVCN: 5 lần mở, 5 lý do nếu bỏ kỹ năng.
- "Xác nhận PA" nhanh vì máy gán sẵn. SOS 3 và MT3 trở lên máy gán đúng loại Tutor. Bỏ hẳn loại đó thì GV phải tự chọn và tự viết PA cho nhóm HV nặng nhất: ít lần bấm hơn nhưng mỗi lần lâu hơn.
- Sửa: sửa số trước khi đưa chủ SP. Chốt câu "còn học kèm 1–1 không" trước khi làm ③. Nếu thôi hẳn thì quy chế phải có loại PA máy gán thay, không để GV tự nghĩ.
- Hỏi chủ SP: gộp vào câu ⑦ đang chờ, thêm "SOS 3 máy gán PA gì thay".

**4. ③: GVBM mất ngày và có thể mất chữ trong lúc chờ GVCN.** Đã kiểm.
- Tình huống: GVCN đi vắng hai ngày. Máy chỉ mở hộ ở đêm sau ngày hết hạn (`chonBuocSos.ts:153–165`, điều kiện hạn < hôm nay), nên GVBM chờ tới khoảng 2 ngày, không phải "chậm nhất một ngày".
- Hạn Case đặt lúc Case được tạo, tức lúc chốt điểm (`sos.ts:732`, `hanXacNhan`); SOS 3 chỉ có 3 ngày. Việc ra muộn 2 ngày thì còn khoảng 1 ngày. Ghi chép B có câu "hạn tính từ lúc mở", `thiet-ke.md` làm rơi.
- Case vẫn mở được ở Hồ sơ HV trong lúc chờ. GVBM chăm viết xong Mô tả, xác nhận PA, rồi GVCN bỏ kỹ năng đó: công viết mất, PA dừng.
- GVCN về, thấy máy mở đủ ba kỹ năng: thiết kế không nói còn bỏ được không. Hoàn tác mở tuyến chỉ 60 giây.
- Sửa: (a) hạn Case tính từ lúc mở tuyến; (b) kỹ năng đã có Mô tả hoặc PA đã xác nhận thì không bỏ tích được, ghi "đã có Case"; (c) kỹ năng chưa ai làm thì GVCN vẫn bỏ được sau khi tuyến mở; (d) sửa chữ "một ngày" thành "hai ngày".
- Hỏi chủ SP: không.

**5. ② × ①: GV phải kết luận PA trước khi có điểm MT; hạn ghi trong thiết kế là số cũ.** Đã kiểm.
- PA "tới MT kế" có mốc là Chủ nhật tuần MT (`shared/domain/sos.ts:40, 105`). Thiết kế: Kết quả cuối hạn **thứ Ba** sau mốc. Hạn chấm MT đó: **thứ Tư**. GV phải viết "Kết luận: đạt / chưa đạt" khi bài chưa chấm xong.
- N325 (`plan.md:454`, duyệt 22/12) đã đổi hạn Kết quả PA sang **thứ Năm**, việc chính SOS sang **7 ngày**. Thiết kế vẫn ghi thứ Ba và 5 ngày. Làm theo là kéo lùi luật vừa duyệt.
- Sửa: dùng thứ Năm và 7 ngày. PA tới MT kế thì hạn Kết quả cuối là thứ Năm hoặc 2 ngày sau khi MT chốt, lấy ngày muộn hơn; GV khác chấm trễ thì GV này không bị quá hạn oan.
- Hỏi chủ SP: không.

**6. ③ × N331: MT mới trượt lại, hai người cùng quyết một kỹ năng.** Luật đã kiểm, thứ tự hiện việc chưa kiểm.
- Tình huống: MT3, Listening trượt lại, PA cũ đang chạy. GVBM đã có việc "Chọn PA" (Chạy thêm / Thay / Giữ, N331). Giờ GVCN cũng tích hay bỏ kỹ năng đó.
- Hỏng: GVCN bỏ tích nghĩa là "không thêm PA mới", đúng bằng nút Giữ của GVBM. Không rõ GVBM còn được hỏi không, và bỏ tích thì PA cũ hết mốc có kéo dài không. Thiết kế không nhắc N331.
- Sửa: kỹ năng đang có PA chạy thì ở màn GVCN chỉ là dòng đọc "đang chạy", không ô tích; GVBM quyết như nay. GVCN chỉ chọn cho kỹ năng chưa có PA.
- Hỏi chủ SP: không, chỉ báo trong phần giải thích.

## NÊN

**7. ① GVCN dạy L R W mất chỗ biết lớp mình còn thiếu điểm ai.** Đã kiểm.
- Nay lưới có phần nhạt "GV khác còn n bài" kèm môn (`canCham.ts:853–862`, `phan.khac`). "Chỉ thấy bài của mình" bỏ nốt chỗ này, trong khi SOS chỉ chốt khi đủ điểm. GVCN thấy SOS chưa ra mà không biết chờ môn nào.
- Sửa: bảng MT1 … MTn ở Hồ sơ Lớp, ô trống ghi môn và tên GV đang nợ. Trang Test giữ tối thiểu đúng lời chủ SP. Không cần hỏi.

**8. ① thứ Năm, GV L R W mở ra tuần đã chấm xong.** Số từ ghi chép A.
- Khoảng 45 % bài họ nhập từ thứ Năm trở đi là của tuần này. Họ mở Test, thấy tuần trước xong hết, phải bấm thêm. Ghi chép A có câu hỏi này, thiết kế làm rơi.
- Sửa: tuần trước còn bài thì mở tuần trước, hết thì mở tuần này. Chủ SP nói "luôn là tuần trước đó" nên **phải hỏi**.

**9. ① GV L R W dạy nhiều chi nhánh: thiết kế khác lời chủ SP.** Chủ SP chỉ áp dụng "tối thiểu" cho GV L R W "không dạy nhiều chi nhánh". PTA áp dụng cho cả 8 người dạy hai chi nhánh. Lý do hợp lý nhưng phải để ở mục chờ. **Phải hỏi**, gộp với 8.

**10. ① dòng "Còn: tuần trước · tuần này · quá hạn" đếm chồng hoặc đếm thiếu.** Chưa kiểm.
- Sau thứ Tư, bài tuần trước cũng là quá hạn: nằm ở hai số hay một? GV chấm S cho chi nhánh khác: bài S chung có vào số không? Không vào thì thấy "Còn 0" khi hàng chờ đầy.
- Sửa: mỗi bài đúng một số, quá hạn thắng. GV S có thêm số riêng "Speaking chung n", không cộng vào phần của mình.

**11. ① × ⑧: khối Công việc ở Hồ sơ Lớp dễ thành danh sách chấm thứ hai.** Nay việc cấp lớp như "Chấm MTn" vẫn vào khối đó (`viecTheoEm.ts:27`, đã kiểm). Thiết kế không nói giữ hay bỏ.
- Sửa: một dòng "Chấm Test · còn 3 bài", bấm sang Test đúng lớp, đúng tuần. Không cho nhập ở đây.

**12. ③ × ⑧: ở Hồ sơ HV, GVBM phải mở qua dòng SOS mới tới Case của mình.** Chưa kiểm. Nếu gom Case vào dòng SOS thì 1 bấm thành 2, dòng lại mang tên GVCN.
- Sửa: Case do chính người xem giữ vẫn là dòng riêng ở khối đó; Case của người khác nằm trong SOS.

**13. ② "một ô" nhưng form vẫn nhiều ô, và "Kết luận" bị hỏi hai lần.** Đã kiểm `CapNhatTuan.tsx:710–850`.
- Bỏ phần tutor xong vẫn còn Tiến triển *, Quyết định, Nhận xét *, Ngày ghi. Lần cuối thêm "Hoàn thành Case" có ô **Kết luận *** riêng, trong khi mẫu mới lại chèn dòng "Kết luận:" vào Nhận xét.
- Sửa: lần cuối bỏ ô Kết luận riêng, lấy từ Nhận xét. Nói rõ với chủ SP là còn Tiến triển và Quyết định dạng nút.

**14. ② khoá đủ kỳ mới ghi, nay dài gấp đôi.** GV dạy tuần 1 thấy điều đáng ghi thì không có chỗ, cuối tháng phải nhớ lại bốn tuần. Kết quả dễ sơ sài hơn, ngược ý "càng chi tiết càng tốt".
- Sửa: ô luôn mở để viết nháp; chỉ nút Lưu kết quả chờ đủ kỳ. Không cần hỏi.

**15. Mẫu "Sai ở · Vì · Ví dụ" chèn vào mọi ô nhận xét MT.** Ô này điền cho cả bài đạt. GV chấm 20 bài phải xoá hoặc né mẫu 20 lần, "Sai ở" vô nghĩa với bài tốt, trần 500 ký tự (N35).
- Sửa: chỉ chèn ở Mô tả Case và ở kỹ năng dưới kỳ vọng. Bài đạt giữ chữ mờ như nay.

**16. ⑤ bỏ nhắc nhở thì GVCN thêm việc.** Chưa kiểm. Mỗi lần đi muộn thành một vi phạm GVCN phải mở và chọn. GV cũng không có chỗ ghi "đã bàn, không nâng", GVCN mở ra không biết.
- Sửa: "Chỉ ghi nhận" bấm ngay trên dòng, không mở panel. Ý của GV ghi ở ô Mô tả đang có, không thêm ô.

## NHỎ

- ① Bộ lọc "bài của mình" phải gồm lớp cũ còn nợ bài. Nay đúng (`canCham.ts:493` `lopToiDay` có `phanCongCu`), kế hoạch cần ghi để không làm mất bài chấm dở của GV cũ.
- ① Panel "mỗi tuần một dòng" nên có tên lớp. Menu đếm 1 trong khi còn 20 bài: ghi số bài trên dòng.
- ③ Bỏ một kỹ năng cho 5 HV là 5 lần mở, 5 lý do. Nên gom một thẻ Head theo lớp, vẫn duyệt từng HV.
- ⑤ × ⑨ TVV thấy một vi phạm ở ba chỗ: tin, Đang theo dõi, việc gọi PH. Khi việc gọi PH ra thì bỏ dòng theo dõi.
- ⑥ Chủ SP nói muốn có, thiết kế xếp cuối hàng: phải nói thẳng là hoãn. Cách tạm "Bài trên lớp" có thể không vào "Còn n bài", GV dễ quên chấm (chưa kiểm).

## Ba điều làm người dạy khổ hơn nay

1. HV chuyển lớp: GV cũ giữ Case tới 4–6 tuần, GV mới đứng nhìn (mục 1).
2. GVBM phải chờ GVCN mới có việc Case mà hạn vẫn chạy (mục 4).
3. Ghi kết quả ít lần hơn nhưng phải nhớ lại bốn tuần, và mẫu chữ chen vào cả bài đạt (mục 14, 15).
