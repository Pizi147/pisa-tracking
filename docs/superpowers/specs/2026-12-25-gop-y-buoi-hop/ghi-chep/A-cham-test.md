# A. Chấm Test về một chỗ, tiến độ chấm, hồ sơ MT (N467 ①, N468 ②)

Cách kiểm: đọc mã trên main 25/12; đếm số trên `mig.sqlite` (chỉ đọc, dữ liệu tới 24/12). Chưa mở web, chưa chạy phép kiểm nào. Chỗ đoán ghi "(đoán)".

## 1. Đang chạy thế nào

### 1.1 Trang Test
- Hai tab: **Lịch Test** (mặc định của `/test`) và **Kế hoạch Test**. Quyền tab: `shared/domain/dieuHuong.ts:148-155`.
- Lịch Test **đã nhập điểm được tại chỗ**: mở hàng lớp là ra lưới, tự lưu, ô hỏng được giữ, có "Lớp tiếp ›" (`web/src/modules/test/lichTest/{HangLop,LuoiNhung}.tsx` → `cham/LuoiChamLop.tsx`).
- Tuần mặc định = tuần hôm nay, cho mọi người, máy chủ quyết (`server/src/routes/index.ts:1436-1444`).
- Bộ lọc đang bày: tuần ‹ › · FT / Lớp thường / Tất cả · Còn trống · Lớp tôi dạy / Mọi lớp · Chi nhánh · TVV · Mở tất cả lớp · Lịch thi thật (`LichTestTab.tsx:300-385`). Người đi dạy phải nhìn qua 5–7 điều khiển trước khi tới bài.
- Khối trên trang: dải số ("Của bạn:" hoặc "Cả chi nhánh:"), Quá hạn chấm, tuần đang xem, "MT cũ chưa nhập".

**Lỗ hổng, đúng nỗi sợ "chấm sót":** bài thi tuần trước còn hạn (hạn = thứ Tư tuần sau, `server/src/platform/week.ts:97`) KHÔNG hiện khi mở Test ở tuần này: chưa quá hạn nên không vào khối Quá hạn, không thuộc tuần này nên không vào khối tuần. Phải tự nhớ bấm ‹. Máy chủ đã tính sẵn phần này (`chamTuanNay`, `server/src/cham/canCham.ts:618,967-976`), web bỏ không vẽ.

### 1.2 Mọi chỗ nhập điểm

| Chỗ | Tệp | Ai, nhập gì |
|---|---|---|
| Lịch Test | `lichTest/LuoiNhung.tsx` | mọi vai có quyền; điểm, nhận xét, vắng, dời, đổi hạn, GV chấm S |
| Công việc › Nhập điểm | `congViec/PanelNhapDiemTuan.tsx` | GV; **chính lưới của Lịch Test** + Đổi người chấm, Theo dõi, Nhật ký |
| Công việc › Chấm Speaking | `PanelChamSpeaking.tsx`, `ChamSpeakingMuc.tsx` | GV S; một danh sách phẳng chỉ cột S, tìm HV, "Đã có điểm", chi nhánh khác |
| MT cũ, `/test/diem-lop`, trang Học viên & Lớp | `cham/PanelNhapDiemLop.tsx` | nhập theo lượt MT1…MTn |
| Hồ sơ lớp: khối cuối trang, gập sẵn | `ClassOverviewPage.tsx:309-335` | cả lớp theo tab MT1…MTn |
| Trang một lượt | `/mock-test/:id`, `/luot-test/:id` | một HV |
| Bấm vào số điểm ở hồ sơ HV, hồ sơ lớp, Phân tích | `fasttrack/NutDiemMt.tsx` (N120) | một ô |
| Lộ trình HV | `students/HangLichMt.tsx` | một ô |

FT dùng MỘT hộp `HopNhapDiem` ở mọi nơi (câu, tiêu chí hoặc Band, nhận xét, nhóm nguyên nhân, vắng, khôi phục, lý do sửa, "Lưu · bài tiếp ›"). Kế hoạch Test chỉ dời / vắng / huỷ, không nhập điểm.
→ **Khung hợp nhất làm chỗ duy nhất: lưới Lịch Test tuần.** Công việc vốn mượn chính lưới này, nên dời về không mất tính năng nhập nào.

### 1.3 Việc chấm trong Công việc
- Tính ra lúc mở trang, không lưu thành dòng. Một dòng = lớp × tuần thi × người, khoá `score:{lớp}|{loại}|p{tuần}|u{người}` (`server/src/worklist/mywork.ts:801-918`).
- S chéo gộp một dòng "Chấm Speaking · n bài", không của riêng ai, không tính vào số đếm (`:1305-1342`).
- Lớp chưa phân công → một Head của chi nhánh (`:1344-1376`).
- Chuông "Nhắc việc", số ở menu, Tổng quan đều đếm từ các dòng này (`shared/domain/chuong.ts:106`, `tongQuan.ts` `donViDem`).
- Phân tích "Chấm Test đúng hạn" đếm từ sổ `nghia_vu`, **không dựa vào Công việc**. Hàm đêm huỷ bài quá hạn 30 ngày (`fasttrack/absence.ts:257`) cũng vậy.
- KHÔNG có chuông đêm "quá hạn chấm" riêng.

### 1.4 Theo vai, nay
| Vai | Để chấm | Để biết còn bao nhiêu |
|---|---|---|
| GV L R W | Công việc › Chấm bài › mục › dòng lớp (3–4 bấm); hoặc Test › ‹ › mở lớp | đếm dòng từng lớp, không có tổng theo tuần |
| GV S | Công việc › Chấm Speaking (2 bấm) | "n bài" của cả chi nhánh |
| Head | Công việc của mình; Tổng quan ô GV trễ → `PanelGvTre` nhập hộ | `tongQuanQl.ts:34`, `gvTre.ts` |
| Admin | tab "Điểm" ở Công việc | Tổng quan "Điểm chưa đủ" → `PanelDiemAdmin` (`TongQuanVai.tsx:453-530`): Lớp, Bài, Thiếu, Người phụ trách, Hạn |
| TVV, CX, BPXL | chỉ xem (BPXL ghi vắng được, N161) | Lịch Test |

### 1.5 Hồ sơ MT
- FT: `fasttrack/MockDetailPage.tsx` (1181 dòng). Lớp thường: `LuotThuongPage.tsx` (480 dòng). Là trang của **một HV, một lượt**, không phải của cả đợt.
- Có: 4 kỹ năng (lịch, điểm, trạng thái, nhận xét, Case & PA), Overall, SOS, S Ex, lịch sử, menu Chỉnh lịch / Khôi phục.
- ~25 chỗ trong web và máy chủ + 2 loại chuông trỏ tới, đều qua `duongDotTest` (`shared/domain/duongHoSo.ts:99`).
- Chỉ xem được ở đó: đủ 4 kỹ năng + lịch + nhận xét + Case của một lượt cùng lúc; đổi hạn CẢ lượt một lần (chỗ khác đổi từng kỹ năng, `HopThaoTacMt.tsx:111`); lịch sử cả lượt. Khôi phục kết quả / MT cũ đã có ở lộ trình HV và Kế hoạch Test (`HangLichMt.tsx:107`, `LuoiKeHoach.tsx:11`).
- **Vì sao vào từ Hồ sơ lớp lằng nhằng:** hai lối. (a) mở dòng HV → "MT2 ›": 2 bấm **cho mỗi HV**, xem HV kế phải quay lại. (b) cuộn cuối trang → mở khối đang gập → chọn tab MTn → "MTn ›": 3 bấm. Người dùng muốn "cả lớp đợt MT2", web lại đưa sang trang một HV.
- Danh sách "từng đợt của cả lớp" **đã có sẵn**: khối `DiemTheoLop`, nhưng bị gập và nằm cuối trang.
- Lịch Test: chữ "MT3 · 5 HV" trên hàng lớp mở lượt của **HV đầu tiên**, không phải 5 HV (`HangLop.tsx:79-95`). Dễ hiểu nhầm.

### 1.6 Số (bản chép)
- GV có lớp: 46 người. **25 chỉ L R W** (17 một chi nhánh, 8 hai). **19 vừa S vừa L R W**. 2 chỉ S. Thêm 3 người có S nhưng chưa có lớp.
- Mỗi tuần một GV có 2–3 lớp (nhiều nhất 6), 7–20 bài của mình. S chéo: 26–41 lớp, 60–164 bài một tuần cho cả hệ thống.
- GV L R W nhập lúc nào (từ 16/11): **thứ Hai–Tư: 66% là bài tuần trước**, 18% bài tuần này. **Thứ Năm–Chủ nhật: 45% bài tuần này, 40% bài tuần trước.** Mở tuần trước đúng đầu tuần, cuối tuần thì một nửa.
- S chéo: 53% nhập ngay trong tuần thi. Đúng với "GV S mở tuần này".
- 41 GV còn bài chưa chấm; **24 người còn bài cũ hơn tuần trước**. Không tính S chéo, bài chưa chấm thi tuần 23/11–14/12: 103.
- S chéo đã nhập: khoảng 10% do người không có lớp ở chi nhánh đó → mục "chi nhánh khác" có người dùng (gồm cả Head / Admin nhập hộ, chưa tách).

## 2. Luật liên quan

| Mã | Ý | Trạng thái |
|---|---|---|
| CV12 / B6 A (08/11) | Chấm ở Công việc, Test chỉ là lịch. Lý do: hai danh sách cùng việc, **hai cách đếm** ("11 việc · 39 bài" và "27 việc") | N467 ① đảo lại |
| N65 | Head / Quản trị luôn thấy tất cả; muốn chỉ lớp mình thì vào Công việc; GV thuần "Lớp tôi dạy" | còn; vế "vào Công việc" mất chỗ khi Công việc còn một dòng, xem 3 |
| N39 | Chấm, theo dõi theo **tuần + lớp**, không theo đợt | còn, cho việc CHẤM. Xem "từng đợt của lớp" là để XEM, không trái |
| N7, N42, N104 | S chéo theo kỹ năng hồ sơ GV; GV chấm mặc định là mình; chi nhánh khác | còn |
| N71, N79, N83 | GV cũ vẫn chấm phần của mình | còn; phải thấy ở Test dù đã thôi lớp |
| N81 | Quá hạn > 30 ngày: huỷ, Phân tích vẫn đếm | còn |
| N120, N145 | Bấm số điểm ở đâu cũng mở hộp; Lưu · bài tiếp theo HV | còn |
| N135 | Hạn trước, lớp sau | còn, áp cho Lịch Test luôn |
| N225, N287 | Đổi người chấm; giao, thêm người theo dõi | còn, phải có chỗ mới |
| N324 | Admin nhập hộ, không sinh việc | còn |
| N161, N410 | Ghi vắng: mọi vai trừ TVV / CX | còn |
| N383 | Ghi tuần thi thật | còn |
| N427 | Hạng mục hai tầng, việc tay gắn được vào "Chấm bài" | còn, xem 3 |
| K11 | Giữ "Nhập điểm" cũ | N467 ① mới hơn; hỏi câu 2 |
| N468 ② | Tên lượt bấm được, mở phiếu | mới, làm chung ở đây |

**Lỗi cũ có quay lại không?** Không, nếu giữ ba điều: Công việc không có danh sách lớp để chấm; số ở Công việc và số ở Test do CÙNG một hàm đếm; đơn vị luôn là "bài".

## 3. Ý mới đụng vào gì

**Giữ nguyên ở máy chủ:** việc tính các dòng `score:…`. Bỏ là chết số đếm, chuông Nhắc việc, Tổng quan, Theo dõi, `PanelGvTre`. Chỉ gộp lúc trả ra / hiển thị.

**Phải có chỗ mới trước khi bỏ Chấm bài:**
| Nay ở Công việc | Chỗ mới |
|---|---|
| Đổi người chấm, giao | bấm tên GV trong "Còn chờ: GV (môn)" ở hàng lớp Lịch Test |
| Theo dõi, Nhật ký | cuối lưới của hàng lớp |
| Chấm Speaking dạng phẳng | Lịch Test cần cách xem "chỉ Speaking"; không thì GV S phải mở tới 37 hàng lớp (số lớp có S chéo tuần này) |
| Chi nhánh khác (S) | mục trong ô Chi nhánh của GV S |
| Tìm HV | Lịch Test chưa có ô tìm HV |
| Việc tay trong nhóm "Chấm bài" (N427) | giữ nhóm: một dòng tự động + các việc tay |
| MT cũ chưa nhập | đã có ở Lịch Test, giữ |
| Head có dạy: xem riêng bài mình | dòng "Của bạn" ở Công việc mở Test đã lọc bài của mình |

**Quyền (rủi ro cao nhất):** GV S không có quyền xem lớp chi nhánh khác; `lopSChiNhanhKhac` (`server/src/permissions.ts:498`) chỉ mở hàng chờ S và quyền sửa ô S. Đưa vào Test thì vẫn gọi API `/my-work/cham-speaking?cn=khac`, KHÔNG nới phạm vi xem lớp. Đổi quyền thì phải `/security-review`.

**Tuần mặc định:** `mywork.ts:847` dẫn sang Test **không kèm tuần**. GV L R W mở mặc định tuần trước thì link này rơi sai tuần. Mọi link có lớp phải kèm `periodId`; mặc định mới chỉ áp khi vào `/test` trần.

**Link và chuông cũ (phải sống):**
- `?viec=score:{lớp}|…|p{tuần}|u{người}`: khoá đã có lớp và tuần → chuyển sang `/test/lich?classId=&periodId=`.
- `?nhom=cham-diem|diem|cham-cheo`, `/test/cham`, `/nhap-diem/:lop`, `/bang-diem-thuong/:lop`: `dieuHuong.ts:129-163`, `tongQuan.ts:202` (`TAB_CU`). Nay `/test/cham` đang dẫn sang Công việc, phải đảo lại, tránh vòng lặp.
- Chuông đổi người chấm: `worklist/doiNguoiCham.ts:76-82`. Tổng quan: `tongQuan.ts:139`, `TongQuanVai.tsx:512,515`.

**Bảng dữ liệu, hàm đêm:** không thêm bảng, không migrate, không đổi hàm đêm.

**Mất dữ liệu:** ô chưa lưu khi đổi tuần / rời trang đã được chặn hỏi ở Lịch Test (`useChanRoiNhap`); cách xem "chỉ Speaking" mới phải nối cùng cơ chế.

**Tốc độ:** Lịch Test nay ~18–20 câu cho GV. Vẽ `chamTuanNay` không thêm câu. Khi đang xem tuần trước, cần thêm số còn lại của tuần này: ước 3–6 câu (đoán). Công việc nhẹ đi vì bớt lưới.

**Phép kiểm phải sửa:** `khung:134-145,217-221` · `prDl:627` · `hangMuc2:14-18` · `donHinh:21-24` · `prCvM1:20-24,64-68` · `prCvTab:31-32,112` · `prChuongV2:171-177` · `prCvM2b:208` · `prGv:24,33` · `prHangMuc:68,130` · `prOv11c:42` · `prBangVanHanh:132-142` · `prCvChung:130-135` · `chamDiem.tests:705-718` · `tocDoDuong.ts`.
**Hướng dẫn:** ~93 chỗ trong `shared/huongDan/` (GV 24, Admin 24, QL 22, TVV 9, BPXL 7…) + ~45 tệp bản tiếng Anh.

## 4. Phương án

### 4.1 Chỗ chấm
**P1. Dùng Lịch Test, sửa cách mở (CHỌN).** Cỡ vừa.
- Vào Test, đầu trang một dòng: **"Còn: tuần trước 6 · tuần này 14 · quá hạn 2"**. Bấm số nào mở đúng chỗ đó. Dòng này đứng yên ở mọi tuần đang xem → hết sợ sót. Nó thay dải số hiện có, không thêm khối.
- **GV không có S:** mở tuần trước, chỉ bài của mình, FT và lớp thường chung một danh sách. Ẩn: FT / Lớp thường, Lớp tôi dạy / Mọi lớp, TVV, Chi nhánh. Còn: ‹ tuần ›, Còn trống.
- **GV có S (gồm 19 người dạy cả hai):** mở tuần này, thấy mọi lớp của chi nhánh, thêm nút "Speaking" để xem phẳng chỉ cột S (dùng lại `ChamSpeakingMuc`). Bài L R W tuần trước của họ không sót nhờ dòng "Còn".
- **Head, Admin, CX, TVV, BPXL:** như nay (tuần này, tất cả).
- Phân loại theo **có kỹ năng S hay không**, không theo số chi nhánh: 8 người L R W dạy hai chi nhánh vẫn chỉ cần bài của mình. Mã đã có cờ `gvS` xuống web (`routes/index.ts:373`, `session.tsx:45`).
- Bấm: Test → mở lớp → gõ = 2 bấm (nay 3–4).
- Mất: tuần mặc định khác nhau theo người, hai GV ngồi cạnh nhau thấy khác nhau. Mã tuần phải in rõ.

**P2. Tab thứ ba "Cần chấm":** danh sách phẳng mọi bài mọi tuần, giống Excel. Được: không cần nghĩ tuần. Mất: lại hai danh sách cùng một việc, đúng lỗi CV12; thêm một tab. Cỡ lớn. Loại.

**P3. Giữ lưới ở Công việc, chỉ đổi mặc định ở Test:** cỡ nhỏ. Trái lời chủ SP. Loại.

### 4.2 Tiến độ ở Công việc
**Q1. Một dòng + panel nhỏ (CHỌN).** Cỡ vừa. Dòng: **"Chấm Test · còn 20 bài"**, hạn sớm nhất. Bấm mở panel, mỗi tuần một dòng: tuần · số lớp · đã chấm / tổng · hạn; bấm dòng sang Test đúng tuần. Hết bài thì dòng tự mất.
- GV S: panel thêm một dòng "Speaking cả chi nhánh · n bài", không tính vào số đếm như luật nay.
- Head: dòng của mình như GV; theo dõi GV khác giữ ở Tổng quan (`PanelGvTre`).
- Admin: "Điểm chưa đủ · n bài · m lớp", panel = `PanelDiemAdmin` sẵn có, link chân đổi sang Test.
- Số ở menu và chuông: dòng này đếm 1. Số bài nằm trong chữ.

**Q2. Bấm dòng là sang Test luôn, không panel:** ít hơn 1 bấm, nhưng không trả lời "tuần nào, đến đâu" và trái ý "hiện lên panel công việc cũng được". Dự phòng nếu chủ SP muốn gọn hơn.

**Q3. Mỗi lớp một dòng, bấm sang Test:** quen mắt, dễ làm nhất (`href` đã trỏ Test). Nhưng vẫn là danh sách chấm thứ hai. Loại.

### 4.3 Hồ sơ MT
**R1. Giữ trang riêng, làm gọn.** Cỡ vừa. Vẫn rời trang, vẫn mỗi HV một lần đi rồi về. Không chữa chỗ chủ SP kêu.
**R2. Gộp vào Lịch Test tuần.** Cỡ vừa. Bấm "MT2" sang Lịch Test tuần đó. Hỏng: 4 kỹ năng một lượt có thể thi khác tuần (`attempt_skills.planned_period_id`), nên không tuần nào có đủ một MT; mất nhận xét + Case + lịch sử của lượt; đang ở hồ sơ HV lại bị đẩy đi.
**R3. Phiếu MT mở tại chỗ + bảng "cả lớp theo đợt" ở Hồ sơ lớp (CHỌN).** Cỡ lớn, chia hai PR.
- **Phiếu MT** (panel phải): Overall; 4 dòng kỹ năng: điểm · tuần thi · nhận xét · Case; bấm điểm mở hộp như N120; Chỉnh lịch, Khôi phục trong ⋯; Lịch sử gập. Mở từ danh sách lớp thì có ‹ HV › để đi hết đợt không phải quay lại. Mở từ mọi chữ "MT n" (25 chỗ đã qua một hàm `duongDotTest`). Một lời gọi `GET /attempts/:id`, như `NutDiemMt` đang làm.
- **Hồ sơ lớp:** đưa khối `DiemTheoLop` đang gập ở cuối lên chỗ dễ thấy, tab MT1 … MTn. Bấm MT3 ra cả lớp đợt đó: HV × L R W S, Overall. **1 bấm** (nay 3); bấm HV ra phiếu, thêm 1 bấm.
- **Lịch Test:** "MT3 · 5 HV" thôi là link sang HV đầu tiên; bấm hàng là mở lưới, đã có đủ 5 HV.
- **Hồ sơ HV (N468 ②):** tên lượt mở phiếu, bỏ nút "Mở phiếu Test" (`DiemKyNang.tsx:125`, `oDiem.tsx:96`).
- Đường `/mock-test/:id`, `/luot-test/:id` vẫn sống cho chuông và link cũ: hiện chính phiếu đó, toàn trang. Không giữ hai bản mã.
- Chỗ khó: ba nơi chữ "MT n" nằm sẵn TRONG panel (`BangLuotPanel`, `PanelNhapDiemLop`, `IntakePanel`): thay ruột panel + "Quay lại", không chồng panel (K4). Trang cũ 1181 dòng, dễ sót nút: cần bảng TRƯỚC → SAU (K11). Lớp thường gộp sau FT.

**Trả lời "còn cần Hồ sơ MT không?":** nội dung thì cần (không chỗ nào khác xem đủ một lượt), **trang riêng thì không**. "Track hết danh sách MT từng đợt" là việc của Hồ sơ lớp, không phải của phiếu.

### 4.4 Thứ tự làm
1. Test: dòng "Còn", tuần mặc định, chỉ bài của mình, xem Speaking, Đổi người chấm / Theo dõi / Nhật ký về Test. Link kèm tuần.
2. Công việc: còn một dòng + panel; đổi link, chuông cũ. **Không ra bản có 2 mà thiếu 1**, GV S sẽ mất chỗ chấm chi nhánh khác.
3. Phiếu MT + tab đợt ở Hồ sơ lớp + N468 ②.
4. Hướng dẫn hai thứ tiếng, sau khi màn đã chốt.
1, 2, 3 đều đổi bố cục → cần mockup duyệt (K10). Phần ruột 1 và 2 bám khung đang có.

## 5. Câu phải hỏi chủ SP

1. **GV L R W cuối tuần có vẫn mở tuần trước không?** Lời chủ SP là "luôn"; nhưng từ thứ Năm, 45% bài họ nhập là của tuần này. Khuyến nghị: mở tuần trước; **tuần trước chấm xong hết thì tự mở tuần này**. Dòng "Còn" luôn hiện cả hai.
2. **Ở Hồ sơ lớp, Hồ sơ HV còn sửa điểm được không?** Khuyến nghị: bỏ nút Nhập điểm và lưới nhập cả lớp ở Hồ sơ lớp, thành bảng xem; **bấm vào số điểm vẫn sửa được một ô** như N120, vì sửa một con số mà phải sang Test tìm lại tuần thì phiền.
3. **Hồ sơ MT: bỏ trang riêng, thay bằng phiếu mở tại chỗ + bảng cả lớp theo đợt?** Khuyến nghị: đồng ý (R3).
4. **Dòng Chấm Test ở Công việc: bấm mở panel nhỏ rồi sang Test, hay sang thẳng?** Khuyến nghị: có panel (Q1), để thấy từng tuần đã xong đến đâu.

PTA tự chốt được, không cần hỏi: phân loại theo có S hay không; GV dạy cả S và L R W tính là GV S; giữ chấm S chi nhánh khác (N7, N104); số ở menu đếm 1; Head có dạy vẫn thấy tất cả (N65).

## Chưa kiểm
- Chưa mở web: số bấm đếm theo mã.
- Chưa đối chiếu từng nút của `MockDetailPage` với nơi khác; làm khi viết bảng TRƯỚC → SAU.
- `doi_nguoi_cham`, `viec_khoa` rỗng trong bản chép: không biết Đổi người chấm được dùng nhiều hay ít.
