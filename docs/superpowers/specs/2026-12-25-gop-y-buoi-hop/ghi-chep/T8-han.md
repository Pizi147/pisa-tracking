# T8 · Hạn

> Ghi chép đọc mã và đếm, 25/12 tối. Trái `../luat-moi.md` thì `luat-moi.md` thắng. Đã bị thay: Hồ sơ Lớp gộp theo loại việc "n HV", bấm xổ ra từng HV, không nhóm theo HV. T8-1 nay là câu 1 ở `../cau-hoi-2.md`.

Đọc mã ở main `844d79f58`, số liệu từ bản chép 25/12 (dữ liệu tới hết 24/12). "+4" = ngày sinh việc cộng 4, tức "5 ngày tính cả ngày đầu".
"Hạn đang lưu" = bản Hạn mặc định Quản trị lưu, hiệu lực từ 26/12/26 (`han_mac_dinh` id 5) và bản Case & SOS (`moc_sos` id 4).

**Kết luận cho câu "còn Case / PA thì hạn đang như thế nào":** Mô tả Case và chọn PA đang chung MỘT hạn: SOS 1, 2 là 5 ngày, SOS 3 là 3 ngày, đều tính cả ngày CHỐT ĐIỂM. Khuyên đổi thành **Chủ nhật tuần mở tuyến, tối thiểu 4 ngày, chung cho mọi mức SOS**, đúng câu bạn vừa chốt cho TVV.

## 1. Đang chạy thế nào

| Việc trên màn | Ai | Mốc | Hạn nay | Ví dụ | Ở đâu | tệp:dòng |
|---|---|---|---|---|---|---|
| Chọn bước phối hợp | GVCN | chốt điểm | +1; quá hạn thì đêm máy mở | chốt T4 23/12 → T5 24/12, máy mở đêm T5 sang T6 | web | `shared/domain/sos.ts:240`, `server/src/yThuc/chonBuocSos.ts:149` |
| Phối hợp SOS (việc chính) | GVCN | mở tuyến | 7 ngày, +6 (trước 26/12: 5) | mở T5 24/12 → T4 30/12 | cấu hình | `sos.ts:216`, mốc `cases/sosState.ts:296` |
| GVCN gặp HV | GVCN | mở tuyến | +4 | T2 28/12 | web | `sos.ts:239` |
| Mô tả Case · Xác nhận PA, SOS 1, 2 | GVBM | chốt điểm | +4 | chốt T4 23/12 → CN 27/12 | web | `cases.ts:868`, `sosV4.ts:24` |
| như trên, SOS 3 hoặc Gấp | GVBM | chốt điểm | +2 | chốt T4 23/12 → T6 25/12 | web | `cases.ts:868` |
| Xác nhận Case lớp thường | GVBM | chốt Test | +4, mọi mức | T4 → CN | web | `cases.ts:870` |
| Thêm PA (Case GV tự tạo) | GVBM | ngày phát hiện, không phải ngày tạo | +4, Gấp +2 | phát hiện T2, tạo T6 → quá hạn ngay (Gấp) | web | `cases.ts:890` |
| PA khác quy chế | Head | gửi | +3 (KHÔNG tính ngày gửi) | gửi T4 → T7 | web | `cases.ts:791`, `yeuCauDuyet.ts:113` |
| Thẻ Head khác | Head | gửi | 3 ngày, +2 (trước 26/12: 5); quá hạn thì theo người gửi | gửi T4 → T6 | cấu hình | `yeuCauDuyet.ts:110–115` |
| Trao đổi với PH · SOS | TVV | mở tuyến | +4 | T5 24/12 → T2 28/12 | web | `baoPhTvv.ts:16, 56` |
| Trao đổi với PH · Test, sau họp, tình hình học tập | TVV | sinh việc | +4 | T4 → CN | web | `baoPhTvv.ts:56` |
| Trao đổi với PH · vi phạm, nhắc nhở | TVV | sinh việc | 3 ngày, +2 | T4 → T6 | cấu hình | `baoPhTvv.ts:17` |
| Trao đổi với PH · chuyển lớp | TVV | tuần vào lớp | CN trước tuần vào, không có tối thiểu | vào T2 28/12, lệnh T7 26/12 → CN 27/12 | web | `baoPhTvv.ts:58–61` |
| Xếp lịch họp | BPXL | mở tuyến | CN tuần đó, tối thiểu +3 | T5 24/12 → CN 27/12 | web (N430) | `display.ts:59`, `sos.ts:207` |
| Kết quả họp | GĐCN / CX | mở tuyến | +4, tính lại mỗi lần đọc | T2 28/12 | web | `sos.ts:205–213` |
| Kết quả PA | người giữ PA | tuần bắt đầu PA | 2 tuần, T3 (PA từ 26/12: T5) | | web | `week.ts:30–75` |
| Kết quả PA, bản 33b | như trên | như trên | 4 tuần, T5 tuần sau mốc; còn dưới 2 tuần thì gộp Kết quả cuối | | main, CHƯA lên web | `week.ts`, `kyPa.ts` |
| Bàn giao "Từ tuần" | GVCN, GVBM | tuần vào | CN trước tuần vào, không có tối thiểu | như TVV chuyển lớp | web | `chuyenLop.ts:104–112` |
| Bàn giao "Ngay hôm nay" | như trên | ra lệnh | CN tuần đó, tối thiểu +3 | lệnh T6 25/12 → T2 28/12 | web | `chuyenLop.ts:87` |
| Bàn giao đổi GV ngay | GV cũ | đổi GV | +4 | T4 → CN | web | `phanCongGv.ts:83–86` |
| Xử lý vi phạm | GVCN | ngày ghi | 3 ngày, +2 (trước 26/12: 5) | ghi T2 → T4 | cấu hình | `yThuc.ts:374–379` |

Hạn đang LƯU vào dòng (đổi luật không ảnh hưởng việc cũ): Case / PA, Trao đổi với PH, Bàn giao, Kết quả PA (kỳ đang mở).
Hạn TÍNH LẠI mỗi lần đọc: Kết quả họp, GVCN gặp HV, việc chính SOS, Chọn bước, Thêm PA. Đổi công thức mà không ghi mốc ngày thì việc cũ và số đúng hạn cũ bị tính lại.

## 2. Luật vướng

| Mã | Ý | Trái thế nào | Lời mới đủ thay? |
|---|---|---|---|
| chủ SP 08/10, OV-12c | Case, PA: 5 ngày, SOS 3 và Gấp 3 ngày | Đề xuất một hạn chung | Chưa, hỏi T8-1 |
| N91 | việc con SOS 5 ngày từ lúc lên SOS | TVV, Kết quả họp có hạn mới | TVV, họp: đủ. GVCN gặp HV: đi cùng T8-1 |
| N325 | việc chính SOS 7 ngày | Kết quả họp nay muộn tới +13, việc chính đỏ trước | Chưa, hỏi T8-2 |
| N325 | TVV · vi phạm, Head, vi phạm: 3 ngày | Không trái | Giữ |
| N333 | bàn giao, TVV chuyển lớp: CN trước tuần vào | Thêm tối thiểu 3 ngày | Bàn giao: đủ (câu 8) |
| N430 | BPXL: CN, tối thiểu 3 ngày | Không trái, giữ 3 (TVV là 4) | Giữ |
| N434 | việc con hiện khi mở tuyến | Không trái, là mốc mới của hạn Case | Đủ |
| N469 | Kết quả PA 4 tuần, chỉ PA mới | Câu 7: PA đang chạy cũng đổi | Đủ |
| N301, N384 | TVV · nhắc nhở | Câu 16 giữ việc sau 3 ngày | Đủ; T5 đang viết ngược, xem mục 5 |

## 3. Phương án (đủ để vẽ)

### 3.1 Năm kiểu hạn, bỏ mọi kiểu khác trong tuyến học thuật

| Kiểu | Việc | Mốc |
|---|---|---|
| **A. Chủ nhật tuần đó, tối thiểu 4 ngày** | Mô tả Case + chọn PA (mọi mức SOS) · GVCN gặp HV · Trao đổi với PH về SOS, Test, sau họp, tình hình học tập · Case lớp thường · Case GV tự tạo | mở tuyến; việc không thuộc tuyến thì ngày sinh việc |
| **B. Chủ nhật tuần sau** | Kết quả họp SOS; việc chính Phối hợp SOS khi có họp | mở tuyến |
| **C. Chủ nhật, tối thiểu 3 ngày** | Xếp lịch họp, Bàn giao ngay (tuần đó) · Bàn giao "Từ tuần", TVV báo chuyển lớp (tuần trước khi vào) | ngày giao |
| **D. 3 ngày, tính cả ngày đầu** | Xử lý vi phạm · TVV báo PH vi phạm, nhắc nhở · Head duyệt | sinh việc |
| **E. Thứ Năm tuần sau mốc 4 tuần** | Kết quả PA | tuần bắt đầu PA |

Chọn bước phối hợp giữ hạn hết ngày hôm sau, vì là cửa mở cả tuyến.

### 3.2 Kiểu A theo từng ngày

| Mở tuyến | T2 | T3 | T4 | T5 | T6 | T7 | CN |
|---|---|---|---|---|---|---|---|
| Hạn | CN | CN | CN | T2 sau | T3 sau | T4 sau | T5 sau |

Kiểu A luôn bằng hoặc dài hơn "5 ngày" đang chạy, nên không ai bị rút hạn.

### 3.3 Vì sao Mô tả Case và chọn PA chung hạn, SOS 3 không gấp hơn
1. Hai việc nằm trên cùng một khung, làm một lượt; nay đã chung hạn, tách ra chỉ thêm một dòng đỏ.
2. Hạn gắt không làm nhanh hơn: SOS 3 (hạn 3 ngày) mất trung vị 3 ngày để chọn PA, SOS 1, 2 (hạn 5 ngày) mất 2 ngày. SOS 3 đúng hạn 54 %, SOS 1, 2 đúng 58 %.
3. 84 % Case phải chọn PA là SOS 3 (549 / 654, từ 12/11). "Gấp" mà gần như ai cũng gấp thì hết nghĩa.
4. TVV gọi PH, GVCN gặp HV, GV chọn PA cùng một ngày hạn: cả lớp nhớ một ngày.
SOS 3 vẫn được ưu tiên: xếp trên cùng trong nhóm cùng hạn, có nhãn "SOS 3".

### 3.4 Lịch ví dụ (lấy tuần Noel, chốt thứ Tư, mở thứ Năm)

| | T4 23/12 | T5 24/12 | T6 25 | T7 26 | CN 27/12 | T2 28/12 | … | T4 30/12 | CN 03/01 |
|---|---|---|---|---|---|---|---|---|---|
| Nay | chốt, Case sinh | GVCN mở tuyến | **hạn Case SOS 3** | | **hạn Case SOS 1, 2 · Xếp lịch** | **GVCN · TVV · Kết quả họp** | | **việc chính** | |
| Đề xuất | chốt | GVCN mở tuyến, mọi việc hiện | | | **Xếp lịch** | **Mô tả + PA · GVCN · TVV** | | | **Kết quả họp · việc chính** |

Tối thứ Tư chốt, thứ Năm GVCN không mở thì máy mở rạng sáng thứ Sáu 25/12: mọi việc kiểu A thành thứ Ba 29/12, Xếp lịch thứ Hai 28/12, Kết quả họp vẫn 03/01.

### 3.5 Trên màn
- Hộp mở tuyến của GVCN: cuối hộp một dòng mỗi việc sẽ sinh, bên phải là hạn ("Trao đổi với PH · [TVV] · T2 28/12"). Đổi ngày mở thì hạn đổi theo.
- Hồ sơ lớp, khối Công việc: nhóm theo HV, mỗi dòng việc · người · hạn. Kiểu A trùng ngày nên gộp "SOS 3 · T2 28/12 · 1/4 xong". **[ĐÃ THAY: 8d, N409]**
- Hạn sửa tay vẫn thắng, như nay.

### 3.6 Trang TVV khi GV chưa chọn PA
- Việc hiện ngay. Khối Case & phương án mỗi kỹ năng một dòng: "Writing · GV đang chọn phương án · [GV 1] · hạn T2 28/12".
- Kỹ năng có PA cũ chạy tiếp: ghi tên PA cũ, chữ mờ "GV chưa xác nhận".
- TVV nói được với PH: điểm, kỹ năng thiếu, việc GVCN và GV đang làm, ngày sẽ có phương án. Hoàn thành được ngay, không khoá.
- GV chọn xong MỌI kỹ năng của HV: TVV nhận MỘT tin "Đã có phương án · [HV 1]". Không sinh việc gọi lần hai. TVV đã gọi rồi thì tin mở ra đúng việc đã xong để ghi thêm nếu muốn gọi lại.

## 4. Từng vai thấy gì
- **GVCN:** Chọn bước (hết ngày mai) → GVCN gặp HV (kiểu A). Tuyến ở Đang theo dõi, đỏ khi bước phối hợp trễ, không đỏ vì Case. GVCN kiêm GVBM (229 / 696 Case, 33 %): các việc cùng hạn, xếp cạnh nhau dưới một HV, không gộp thành một nút.
- **GVBM:** việc chỉ hiện sau khi mở tuyến; mỗi HV một dòng, một hạn cho Mô tả và PA.
- **TVV:** việc hiện ngay, thấy ai đang chọn PA và hạn; có tin khi đủ PA.
- **BPXL:** không đổi. **GĐCN, CX:** thêm gần một tuần cho Kết quả họp.
- **Head:** không đổi hạn; thẻ bỏ kỹ năng, bỏ bước 3 ngày.
- **Quản trị:** trang Hạn mặc định thêm một ô cho kiểu A: "Chủ nhật, tối thiểu [4] ngày". Admin CN không có việc mới.

## 5. Lỗ hổng và cách bịt
1. **Đổi luật làm đỏ hoặc xanh lại việc cũ** (việc tính lại lúc đọc): ghi mốc "tuyến mở từ ngày lên bản", tuyến mở trước giữ công thức cũ.
2. **Ngày sinh việc TVV đang được suy ngược từ hạn** (`baoPhTvv.ts:84–102`, dùng khi HV Tạm dừng rồi quay lại). Hạn Chủ nhật thì suy sai: lấy thẳng cột `viec_bao_ph.tao_luc`.
3. **Kỹ năng hoặc bước chờ Head duyệt bỏ:** Head từ chối bỏ thì việc sinh lúc đó, hạn tính từ ngày đó, không từ ngày mở tuyến. Phần còn lại không phải chờ.
4. **GVCN mở muộn làm lùi mọi hạn:** tối đa một đêm vì máy tự mở; sửa tay hạn Chọn bước thì lùi thêm. Không chặn; hộp mở tuyến hiện hạn từng việc nên GVCN thấy hậu quả.
5. **Việc chính hết hạn trước việc con:** 7 ngày (T4 30/12) sớm hơn Kết quả họp (03/01). Bịt bằng kiểu B, xem T8-2.
6. **Case GV tự tạo sinh ra đã quá hạn** vì tính từ ngày phát hiện (`cases.ts:890`): đổi mốc sang ngày tạo.
7. **HV chuyển lớp, đổi GV:** hạn Case đặt lại từ ngày chuyển (`cases/hanChuyenLop.ts:71`), dùng cùng hàm nên tự theo kiểu A. GV cũ quá hạn lúc chuyển vẫn tính cho GV cũ.
8. **HV Tạm dừng:** việc ẩn, quay lại thì hạn = kiểu A từ ngày quay lại. HV nghỉ hẳn: máy đóng như nay.
9. **Tuần nghỉ, Tết:** không tìm thấy lịch nghỉ trong `shared`, `server/src`. Không thêm luật; người có quyền sửa hạn tay. Tết 2027 (mùng 1 là 06/02/27) nhắc PTA xem lại trước đó.
10. **PA đang chạy đổi sang 4 tuần (câu 7):** kỳ đang nợ giữ hạn cũ; chỉ kỳ SAU đó tính 4 tuần. Phải lưu ngày đổi, nếu không số đúng hạn cũ bị tính lại.
11. **"Từ tuần" ra lệnh sát ngày vào:** `hanTruocTuanVao` chưa có tối thiểu 3 ngày, lệnh Chủ nhật có hạn ngay hôm đó. Dùng chung cho Bàn giao và TVV báo chuyển lớp.
12. **Báo cáo T5 (dòng 158) đọc câu 16 thành "không sinh việc"**: lời gốc là ghi nhận xong 3 ngày không xử lý thì TẠO việc báo PH kiểu nhắc nhở. Theo lời gốc: việc sinh ngày thứ tư, hạn 3 ngày.

## 6. Câu phải hỏi

**T8-1. Hạn viết mô tả Case và chọn phương án: đổi thành Chủ nhật tuần mở tuyến, tối thiểu 4 ngày, giống việc TVV gọi PH?**
Nay SOS 1, 2 có 5 ngày, SOS 3 chỉ 3 ngày, đều tính từ lúc chốt điểm.
- A. Chung một hạn cho mọi mức SOS, giống TVV; GVCN gặp HV cũng vậy (khuyên)
- B. SOS 3 gấp hơn: tối thiểu 3 ngày
- C. Giữ như nay, chỉ đổi mốc sang lúc mở tuyến
Ví dụ: chốt thứ Tư 23/12, mở tuyến thứ Năm 24/12. A: hạn thứ Hai 28/12. B: SOS 3 hạn Chủ nhật 27/12. C: SOS 3 hạn thứ Bảy 26/12, SOS 1, 2 hạn thứ Hai 28/12.
Khuyên A: SOS 3 đang có hạn ngắn hơn mà không xong sớm hơn, và gần như Case nào cũng là SOS 3.

**T8-2. Việc chính "Phối hợp SOS" hết hạn cùng ngày với bước muộn nhất?**
Nay là 7 ngày. Kết quả họp vừa dời sang Chủ nhật tuần sau, nên việc chính sẽ quá hạn trước khi họp tới hạn.
- A. Theo bước muộn nhất: có họp thì Chủ nhật tuần sau, không họp thì cùng ngày các bước khác (khuyên)
- B. Giữ 7 ngày
Ví dụ: mở thứ Năm 24/12. A: 03/01. B: thứ Tư 30/12, đỏ bốn ngày dù họp chưa tới hạn.

## 7. PTA tự quyết
1. Trao đổi với PH về Test, sau họp, tình hình học tập dùng luôn kiểu A: không bao giờ ngắn hơn 5 ngày đang chạy.
2. Case lớp thường và Case GV tự tạo dùng kiểu A theo câu trả lời T8-1; mốc là ngày sinh Case.
3. Bàn giao đổi GV ngay hôm nay: từ 5 ngày sang kiểu C, đúng câu "không thì tối thiểu 3 ngày".
4. TVV báo chuyển lớp cũng có tối thiểu 3 ngày như bàn giao.
5. "PA khác quy chế" đếm 3 ngày cả ngày gửi như mọi thẻ Head (nay dài hơn một ngày).
6. Xếp lịch họp giữ tối thiểu 3 ngày, không nâng lên 4.
7. Việc đang mở giữ hạn cũ; chỉ việc sinh từ ngày lên bản theo hạn mới (lời N325).
8. SOS 3 xếp trước trong cùng ngày hạn, không thêm nhãn "Gấp".
9. Một tin cho TVV khi đủ PA của HV, không phải mỗi kỹ năng một tin.
10. Không thêm lịch nghỉ lễ.

### Sửa ở đâu
| Thay đổi | Cấu hình hay mã | Việc cũ có bị tính lại? |
|---|---|---|
| Đổi số ngày của kiểu D, việc chính 7 ngày | Quản trị, không cần mã | Không: tra bản đang dùng vào ngày sinh việc (`hanTai`) |
| Kiểu A cho Case / PA, TVV | Mã: `hanChuNhat(ngày, tối thiểu)`, gọi từ `hanXacNhan`, `hanBaoPh`; một ô mới ở Hạn mặc định | Không: hạn đã lưu trong dòng |
| Kiểu A cho GVCN gặp HV; kiểu B; việc chính | Mã + khoá mốc ngày áp dụng, theo mẫu `mocHanBpxl()` (`sos.ts:207`) | Có nếu quên mốc |
| Thêm PA tính từ ngày tạo | Mã + mốc | Có nếu quên mốc |
| Tối thiểu 3 ngày cho bàn giao, TVV chuyển lớp | Mã: `hanTruocTuanVao`, một chỗ, mọi nơi gọi theo | Không: hạn đã lưu |
| PA đang chạy sang 4 tuần | Mã + lưu ngày đổi từng PA | Có nếu quên |

## 8. Số đếm và cách đếm
Bản chép chỉ đọc. Case sinh hoặc bật từ 12/11 tới 16/12 (đủ ít nhất 8 ngày để xong); bỏ Case từng bị đặt lại hạn (`viec_han_lan`) và Case đóng trước khi làm. Việc còn mở tính là trễ khi đã quá hạn; trung vị, p80, p90 tính cả việc còn mở như chưa xong.
Mốc = ngày Case thành Case thật (`sos_case_history` tam = 0, không có thì `created_at`). Xong PA = lần xác nhận cuối của PA quy chế, không tính bổ trợ.

| Việc | n | còn mở | trung vị | p80 | p90 | đúng hạn thực tế | giả sử tối thiểu 3 / 4 / 5 ngày |
|---|---|---|---|---|---|---|---|
| Chọn PA, SOS 1, 2 | 78 | 4 | 2 ngày | 10 | 15 | 58 % | 60 / 60 / 64 % |
| Chọn PA, SOS 3 | 394 | 32 | 3 | 14 | 30 | 54 % | 58 / 62 / 65 % |
| Mô tả Case phải viết tay, SOS 1, 2 | 60 | 8 | 6 | 14 | chưa xong | 43 % | 38 / 45 / 50 % |
| Mô tả Case phải viết tay, SOS 3 | 167 | 39 | 5 | chưa xong | chưa xong | 34 % | 44 / 49 / 53 % |
| Trao đổi với PH · SOS (từ 02/12) | 75 | 17 | 7 | chưa xong | chưa xong | 43 % | 36 / 37 / 41 % |
| GVCN gặp HV | 76 | 7 | 5 | 13 | 20 | 49 % | 47 / 50 / 58 % |
| Xếp lịch họp | 70 | 13 | 5 | 17 | chưa xong | 50 % (theo luật Chủ nhật nay) | 50 / 53 / 56 % |
| Kết quả họp | 28 | 26 | chưa xong | | | 0 % (theo luật nay) | Chủ nhật tuần sau: 4 % |

- Case có hạn tính từ lúc mở tuyến (chốt + 1 ngày) với kiểu A: SOS 1, 2 đúng 65 %, SOS 3 đúng 66 %. Mở sau 2 ngày: 68 % và 68 %. Giả định GV làm vào đúng ngày như trước.
- Riêng Case 05/12–16/12: chọn PA đúng hạn 73 % (SOS 1, 2, n = 22) và 60 % (SOS 3, n = 155); trung vị đều 2 ngày. Đang nhanh lên.
- Mô tả có sẵn lúc chốt hoặc viết cùng ngày: 344 / 571 Case, không tính vào bảng trên.
- Kết quả PA có hạn, ghi từ 12/11: 1.165 lần, đúng hạn 670 (58 %); trễ thì trung vị 3 ngày, p80 8 ngày. Thêm 3 ngày thì đúng 949 (81 %).
- Bàn giao môn đã xong (lệnh từ 12/11): 571, đúng hạn 326 (57 %), trung vị 7 ngày từ lúc ra lệnh. Chỉ đếm môn đã ghi, chưa đếm môn còn nợ nên số thật thấp hơn. Bàn giao GVCN chỉ 3 xong trên 33 dòng có hạn, chưa đủ để kết luận.
- Đổi GV: 11 dòng, 7 xong, 5 / 10 đúng hạn. Mẫu nhỏ.
- TVV báo PH xong khi GV CHƯA chọn đủ PA: 42 / 74 lượt (57 %). Tức "không đợi GV" vốn đã là cách làm thật.
- Lượt có từ hai Case đã chọn xong PA: 170; lệch nhau từ 3 ngày trở lên: 102. Vì vậy chỉ báo TVV một lần, khi đủ.
- Đang chờ chọn PA (Case có hạn, chưa đóng): 92, quá hạn 53, trong đó 12 quá hạn từ hai tuần.
- Người giữ Case cũng là GVCN lớp: 229 / 696 Case có hạn sinh từ 12/11 (`teacher_assignments` skill trống, đang hiệu lực).

**Đọc số cho đúng:** kiểu hạn mới tự nó chỉ thêm vài điểm phần trăm. Chỗ trễ nặng là nhóm bỏ quên hơn hai tuần (p90 từ 15 tới 30 ngày) và Kết quả họp gần như không ai ghi. Phần này nhờ khối Công việc của Hồ sơ lớp và dòng đỏ của người phụ trách, không nhờ nới hạn.
