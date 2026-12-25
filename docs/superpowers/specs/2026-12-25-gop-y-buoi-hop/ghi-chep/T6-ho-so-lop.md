# T6 · Hồ sơ Lớp (8a–8d, mục 12, 6c phần lớp, câu cũ 22)

> Ghi chép đọc mã và đếm, 25/12 tối. Trái `../luat-moi.md` thì `luat-moi.md` thắng. Đã bị thay: không chấm mới trong Hồ sơ Lớp, chỉ sửa điểm đã có (câu 3), nên không có hộp chấm và nút Nhập điểm; GVCN thấy Của bạn, rồi GV bộ môn, rồi TVV (6c).

Đọc mã trên main 25/12, không mở màn thật. Web đang chạy là bản #3460. Số lấy từ bản chép 25/12 01:47.
Đường tệp rút gọn: `cl/` = `web/src/modules/classes/`, `cv/` = `web/src/modules/congViec/`, `hv/` = `web/src/modules/students/`, `sv/` = `server/src/`.

## 1. Đang chạy thế nào

**Đầu trang** (`cl/DauTrangLop.tsx`), xếp chồng bốn, năm dải:
- Tên lớp, chip chương trình, sĩ số, tuần n/N (:212-218). GV gộp theo người (:226-233), không có TVV. Nút Nhập điểm (:273), + Task (:276), dòng GV có Xếp lịch (:290-292).
- Dải Lượt mới nhất, Đạt, SOS theo mức (:299-322), dải chuyển lớp (:324), rồi hàng việc cần làm (:326).
- Không có lịch học. Bảng lớp chỉ giữ ngày khai giảng, số tuần, tuần giữa và cuối khoá, lịch MT. Không có thứ và giờ học ở đâu.

**Bốn tab lớn:** Học viên, Ý thức, Phân tích, Báo cáo PH (và Tổng kết khi có), `cl/ClassOverviewPage.tsx:236-262`.

**Cách xem trong tab Học viên** (`cl/TabHocVienLop.tsx:35-62`), thứ tự nay: Tổng hợp · Kết quả đầu ra · Tiến độ trên lớp · Thông tin lớp.
| Cách xem | Ai có | Nội dung |
|---|---|---|
| Tổng hợp, FT | mọi vai | Học viên · Target · MT gần nhất · L R W S · Overall · Kết quả · Ngày thi (TVV, CX thêm Phụ huynh) `cl/BangHoSoLop.tsx:84-95`. Xổ ra: Điểm theo lượt, 5 ô kỹ năng, Case (từ ~:380) |
| Tổng hợp, lớp thường | mọi vai | Giữa khoá, Cuối khoá × môn, % tổng; lớp liên tục là 4 Checkpoint `cl/BangDiemLopThuong.tsx` ~:70-130 |
| Kết quả đầu ra | trừ Admin | chỉ khi có đợt chuyển lớp trong 4 tuần (`sv/classes/daiChuyenLop.ts:145`). Final · L R W S Overall MT0 · Kết quả đầu ra · Hỗ trợ · Bàn giao, một bảng mỗi chương trình nguồn |
| Tiến độ trên lớp | trừ Admin | một tuần một màn, hàng Cả lớp rồi HV × kỹ năng `cl/TienDoLop.tsx` ~:40-100 |
| Thông tin lớp | TVV, CX, Admin | thông tin nền, chỉ đọc hoặc sửa theo quyền |

**Khối Mock Test**: ở CUỐI trang, gập sẵn, tab theo đợt MT1, MT2, MT3, là lưới nhập điểm (`ClassOverviewPage.tsx:259`, `:312-345`). Bấm "MT3 ›" ở vùng xổ của Tổng hợp thì ĐI TRANG đợt (`BangHoSoLop.tsx:443`).

**Khối việc** (`cl/ThanhViecLop.tsx`): hàng chip của chính người xem, bấm mở panel ngay tại lớp, có "i / n" và "Việc tiếp" (:46-85).

### 8a. Bấm việc thì đi đâu
- **Mở tại chỗ rồi:** toàn bộ chip việc của mình, việc ở tab Ý thức, việc ở Báo cáo PH.
- **Còn nhảy sang trang Công việc, đúng hai chỗ:** badge "Quá hạn" và badge "Chờ duyệt" ở đầu lớp (`DauTrangLop.tsx:172`, `:174`). GV bấm "Quá hạn" thì sang trang Danh sách HV.
- **Panel tại lớp nhưng đi trang khác bên trong** (`cv/lamTaiCho.ts:33-67`): Báo cáo PH quá hạn, Trao đổi PH kết quả Test loại cũ, Thiếu dữ liệu đánh giá không phải lịch MT, Nhập điểm MT cũ, Chưa có người phụ trách khi HV không có lớp.
- **`?viec=` không vướng.** Panel việc là thành phần dùng chung, hồ sơ HV cũng mở được (`hv/StudentDetailPage.tsx:652-655`). Chỉ phải đặt tên tham số khác, vì `?viec=` ở lớp đang nghĩa là "mở panel phân công / chuyển tiếp" (`ClassOverviewPage.tsx:112-130`).

### Ai đọc được việc nào ở lớp (`sv/classes/viecTheoEm.ts:49-72`)
- Máy chủ đọc đủ việc cả lớp cho Head, Quản trị; GV kể cả GVCN chỉ có việc của mình (:60). CX rỗng (:57).
- Đầu lớp lại gọi bản `chiToi` nên **Head cũng chỉ thấy việc của chính mình** và một con số quá hạn (:69).
- Chỉ lấy HV đang học ở lớp. Việc của HV vừa rời hoặc sắp đến không ra.

## 2. Luật vướng

| Mã | Ý | Trái thế nào | Lời mới đủ thay? |
|---|---|---|---|
| P11 VIEC-DUNG-VAI | GV, kể cả GVCN, chỉ thấy việc mình ở lớp | 6c: GVCN thấy cả việc GVBM | Có |
| N115, N116 | giữ khung cũ, không thiên về công việc | 8d: khung Công việc riêng | Có, với điều kiện gập sẵn |
| PR-OV3a, PR-DL | điểm Test ở cuối trang, tab theo đợt | mục 12: theo từng HV, thành cách xem | Có |
| 29/11 | bỏ chip Nhập điểm ở hàng việc | 8d giữ nút chấm test, rõ hơn | Có |
| U03 (03/11) | cột và thứ tự bảng Tổng hợp | 8b thứ tự mới; câu cũ 22 | Thứ tự: có. Cột: chưa |
| N39 | đợt MT không có giá trị riêng, gom theo tuần và lớp | khớp mục 12 | Không trái |
| N314 | ô ghi Đã huỷ, Vắng, "–" | giữ trong bảng Test | Không trái |
| N374, N409 | làm riêng từng HV, dòng gộp "n HV" | giữ trong khối Công việc | Không trái |
| N226 ④ | việc tay tự giao không lộ cho người khác | "tổng hợp tất cả đầu việc" sẽ lộ nếu quên | Không thay, phải chừa |
| N412 | ghi chú HV chỉ TVV thấy | không đưa vào đầu lớp | Không trái |
| N475, N476 | bài chấm khi HV đổi lớp phải tìm ra | bảng Test ghi rõ bài thuộc lớp cũ | Không trái |
| K4, K16 | một danh sách một kiểu mở; màn đổi bố cục vẽ hai phương án | áp cho cả ba khối | Không trái |

## 3. Phương án, đủ để vẽ

Thứ tự trang: ‹ nguồn → **thẻ Thông tin chung** → **khung Công việc (gập)** → bốn tab lớn → cách xem → bảng. Khối Mock Test cuối trang bỏ.

### 3a. Thẻ Thông tin chung (8c), cùng họ đầu Hồ sơ HV
1. Hàng tên: mã lớp chữ to · chip chương trình · "12 HV" · "Tuần 7 / 12". Phải: + Task · ⋯.
2. Hàng người: **TVV** trước (mỗi TVV một tên, kèm số HV khi có từ 2 TVV) · vạch mờ · **GVCN** · L · R · W · S. Một GV nhiều kỹ năng thì gộp "L, R [GV 1]". Thiếu người thì "Thiếu GV Speaking" màu cảnh báo, bấm mở phân công (đang có).
3. Bốn ô, ngăn bằng vạch mờ:
   - **Mock Test**: "MT3 · W4 DEC", dưới "9 / 12 HV đủ điểm". Bấm sang Test. Lớp thường: Progress hoặc Final gần nhất.
   - **SOS**: "4 HV", dưới "Mức 1: 2 · Mức 2: 1 · Mức 3: 1". Bấm sang Tổng hợp đã lọc SOS. Lớp thường không có ô này.
   - **Test kế**: "MT4 · W3 JAN". Bấm mở lịch MT của lớp.
   - **Ý thức**: số HV đang có bậc. Bấm sang tab Ý thức.
4. Không có ô lịch học vì phần mềm chưa giữ thứ và giờ học.
5. Bàn giao và chuyển lớp đang diễn ra không còn là dải riêng: thành việc trong khung Công việc. Quá hạn, Chờ duyệt cũng chuyển sang khung đó.

### 3b. Khung Công việc (8d)
**Gập (mặc định, nhớ theo từng người):** một hàng cao 52 px.
`› Công việc · 14 | 3 quá hạn (đỏ) | Học thuật 6 · Ý thức 3 · SOS 2 · Hồ sơ & lộ trình 2 · Vận hành 1 | [Chấm Test · 5]`
- Số đếm là số DÒNG, cùng cách đếm với trang Công việc. Nhóm 0 việc thì không vẽ chip. Bấm chip = mở khung và lọc nhóm đó.
- "Chấm Test · 5" là nút nền đậm sát phải, tách khỏi chip, 5 = số bài đã tới tuần thi mà chưa có điểm của người xem. Bấm sang cách xem Test, bật sẵn "Chưa chấm". 0 bài thì không có nút. Head, Admin: số của cả lớp.

**Mở:** hàng lọc `Chưa xong | Đã xong` (mặc định Chưa xong), rồi hai phần:
1. **Của bạn · n**.
2. **GV khác · n** (GVCN), hoặc theo từng người (Head). Mỗi người một dòng tên kèm số.

Trong mỗi phần: quá hạn trước, rồi hạn sớm; cùng hạn thì theo thứ tự nhóm Học thuật, SOS, Ý thức, Hồ sơ & lộ trình, Vận hành.
Dòng: `loại việc (chip) · HV hoặc "3 HV" › · việc cụ thể · người làm · hạn`. Bấm mở panel tại lớp, có "i / n" và Việc tiếp. "3 HV" bấm xổ ra từng HV.

**Đủ loại việc theo nhóm** (`shared/domain/tongQuan.ts:212-244`):
| Nhóm | Có |
|---|---|
| Học thuật | Nhận Case, Mô tả Case, Phương án, Kết quả PA |
| SOS | Phối hợp SOS, Trao đổi với PH |
| Ý thức | Vi phạm |
| Hồ sơ & lộ trình | Chuyển lớp, bàn giao, Lộ trình, Xét kỳ vọng, Thi thật, Lịch MT, Bổ sung hồ sơ, Phân công |
| Vận hành | Báo cáo PH, việc tay khác của lớp |

**Đã xong:** 4 tuần gần nhất, mới nhất trước, bấm vẫn mở panel đủ và sửa được.
**Không có việc:** hàng gập chỉ còn "Công việc · Không còn việc", không mở được khi cũng không có việc đã xong.
**Đang tải, lỗi:** hàng gập vẽ ngay với số từ gói đang có; danh sách chỉ đọc khi mở, lỗi thì "Thử lại" trong khung.

### 3c. Hàng cách xem (8b)
`Tổng hợp | Tiến độ trên lớp | Test | Kết quả đầu ra LT Normal · 2 đợt`, dạng thanh đoạn, mục đang chọn nền đậm. TVV, CX, Admin có thêm "Thông tin lớp" ở cuối. "Test" ở 8b chính là mục 12.
- Lớp FT: LT Normal chỉ hiện khi có đợt. Lớp thường: không có mục này, vì trang Cuối khoá đã lo.
- Admin: Tổng hợp, Test, Thông tin lớp.

### 3d. Test, mỗi HV một dòng (mục 12)
Thanh trên: ô tìm · `Tất cả | Chưa chấm n | SOS` · phải: **Nhập điểm** (mở lưới nhập cả lớp đang có trong panel, giữ gõ phím và lọc môn). **[ĐÃ THAY: 8d, câu 3: nút Chấm Test sang trang Test]**

Cột: `› · Học viên (ngày sinh mờ dưới tên) · Test (MT3, dưới W4 DEC) · L · R · W1 · W2 · W · S · Overall · Kỳ vọng · Kết quả · Test cũ (3)`.

| Tình huống ở dòng HV | Vẽ |
|---|---|
| Dòng chính lấy Test nào | Test MỚI NHẤT đã tới tuần thi, dù chưa có điểm |
| Đủ điểm | số, đỏ khi dưới kỳ vọng; Kết quả: Đạt hoặc SOS n |
| Chưa chấm, là của mình | "Chấm ›", mở hộp chấm ngay dưới ô **[ĐÃ THAY: câu 3: sang trang Test]** |
| Chưa chấm, của người khác | tên GV chữ mờ, quá hạn thì đỏ |
| Vắng, huỷ | "Vắng" hoặc "Đã huỷ", kèm tuần dời nếu có |
| Kỹ năng HV không học | "–" |
| Chưa thi MT nào | "MT1 · W2 JAN" chữ mờ, các ô "–", không mũi xổ (có MT0 thì vẫn xổ) |
| Vừa từ lớp FT khác | dòng chính là MT gần nhất ở lớp cũ, có chip mã lớp cũ, chỉ xem |
| Vừa lên từ lớp thường | MT0 làm dòng chính, ghi "Đầu vào" |
| Đã nghỉ, đã chuyển đi | không có dòng; xem ở hồ sơ HV |

**Xổ:** các Test cũ hơn, mới nhất trước, thẳng đúng cột với dòng chính; bài ở lớp cũ có mã lớp; MT0 "Đầu vào" cuối cùng. Bài cũ chưa chấm vẫn hiện "Chấm ›". Nhiều HV xổ cùng lúc được. **[ĐÃ THAY: câu 3]**
**Bấm số hoặc tên Test:** panel phiếu MT tại chỗ (điểm, nhận xét, Case từng kỹ năng, đổi MT1, MT2… và ‹ n / N › sang HV kế). Panel này thuộc mảng Chấm test, đã có khung ở v74.
**Lớp thường:** cùng khung. Dòng chính là bài gần nhất trong Progress, Final, Checkpoint; cột theo môn của chương trình, điểm là %; xổ ra bài trước và MT0.

### 3e. Tổng hợp sau khi có Test
Nếu theo khuyến nghị T6-1: `Học viên · Đầu vào · Target · Kết quả (Đạt / SOS n, dưới MT3) · Case đang mở (L, W) · Ngày thi · TVV · Phụ huynh (TVV, CX) · ⋯`. Xổ ra: 5 ô kỹ năng, Case và PA; bảng "Điểm theo lượt" chuyển hẳn sang Test.

### 3f. Phương án ② vượt khung (để so)
Đầu lớp và khung Công việc thành cột phải 320 px dính theo trang, bảng ở bên trái. Được: luôn thấy việc khi cuộn. Mất: bảng Test 12 cột bị hẹp ở 1280. Khuyến nghị ①.

## 4. Từng vai thấy gì

| Vai | Đầu trang | Khung Công việc | Test |
|---|---|---|---|
| GVBM | đủ | chỉ việc mình, không có phần thứ hai | "Chấm ›" ở kỹ năng mình, tên GV ở kỹ năng khác |
| GVCN | đủ | Của bạn, rồi GV khác | như GVBM **[ĐÃ THAY: 6c: có cả TVV]** |
| Head, GĐCN, Quản trị | đủ | Của bạn, rồi theo từng người, đủ cả TVV | số chưa chấm cả lớp, tên GV |
| TVV | đủ | việc của mình với HV mình | chỉ xem |
| Admin | đủ, không có ô Ý thức | việc của mình, việc vận hành lớp | xem ai chưa chấm |
| CX | đủ | không có khung khi không có việc | chỉ xem |

Admin đã có quyền xem điểm (bản chép: quyền `attempt.view` có ở mọi vai đang dùng), nên thấy được phần Test.
Lead TVV: xếp vào lãnh đạo của mảng TVV, thấy việc của mọi TVV ở lớp, không thấy việc GV.

## 5. Lỗ hổng logic và cách bịt

1. **Việc của HV vừa rời lớp biến mất.** Bàn giao, bài chờ chấm ở lớp cũ có `class_id` lớp này mà HV không còn trong lớp. Khung lấy việc theo "HV của lớp HOẶC gắn lớp này", dòng ghi "đã chuyển sang [lớp]".
2. **HV sắp đến:** việc nhận bàn giao hiện ở cả hai lớp. Đếm ở lớp của người phải làm.
3. **Việc riêng tự giao** lộ cho GVCN, Head: loại bằng điều kiện sẵn có `TU_GIAO_SQL` (`sv/worklist/giaoViec.ts:2654`).
4. **GVCN đọc việc GVBM** cần mở quyền đọc, chỉ trong lớp mình chủ nhiệm. GVCN chỉ xem, không làm thay, trừ việc luật đã cho.
5. **Đếm đôi SOS:** dòng chính và việc con cùng đếm. Dùng lại cách đếm `demDongViec(longViecConSos(...))`.
6. **Số quá hạn ở đầu trang khác số trong khung:** chỉ để một chỗ, trong khung.
7. **Case mở không phải việc.** Có lớp 64 Case mở. Khung chỉ đếm Case đang cần ai làm gì; Case đang chạy nằm ở Tổng hợp.
8. **MT mới chưa chấm che MT cũ:** 65 HV rơi vào cảnh này. Dòng chính trống mà Tổng hợp vẫn báo SOS theo MT trước: Tổng hợp phải ghi rõ "MT2" dưới chữ SOS.
9. **Bài chấm dở ở lớp cũ:** GV cũ vẫn chấm được; GV mới thấy tên GV cũ và mã lớp cũ, không thấy "Chấm ›".
10. **Đổi bố cục làm mất lưới nhập điểm cả lớp:** giữ trong nút Nhập điểm (`web/src/modules/cham/PanelNhapDiemLop.tsx` có sẵn). **[ĐÃ THAY: 8d]**
11. **Link cũ** `?che-do=ket-qua`, link vào khối điểm, `?em=`: phải dẫn tới cách xem mới. Lớp kết thúc: khung vẫn còn việc chưa xong (N71), bảng Test vẫn xem được.
12. **Đang gõ điểm mà đổi cách xem hoặc gập:** hỏi hoặc giữ chữ, như khối cũ đang giữ bảng gắn.

## 6. Câu phải hỏi

**T6-1 (câu cũ 22).** Bảng Tổng hợp của lớp có còn hiện điểm L R W S và Overall của MT gần nhất không, khi đã có riêng phần Test?
- A. Bỏ điểm từng kỹ năng. Tổng hợp chỉ có thông tin nền: đầu vào, Target, ngày thi, kết quả SOS hay Đạt, Case đang mở. (khuyến nghị)
- B. Giữ như nay.
- Ví dụ: MT3 vừa chấm xong W, theo A thì bảng Tổng hợp không nhảy số, GV muốn xem điểm thì bấm Test.
- Vì sao A: hai cách xem đứng cạnh nhau có sáu cột y hệt, và góp ý ở buổi họp muốn bảng lớp ít đổi. Góp ý này chủ SP chưa trả lời.

## 7. PTA tự quyết
- "Test" ở 8b và "Mock test" ở mục 12 là một; nhãn "Test" vì lớp thường có Progress và Final.
- Dòng chính là Test mới nhất đã tới tuần thi, không phải Test đủ điểm.
- GVBM, TVV chỉ thấy việc mình ở lớp, theo 6c.
- "Kết quả đầu ra LT Normal" chính là khối Kết quả đầu ra đang có, đổi tên, chỉ lớp FT.
- "Style bắt chước thằng HS lớp" ở 8c hiểu là HS HV (câu đang nói về chính HS lớp).
- Không có lịch học ở đầu lớp.
- "Quá hạn", "Chờ duyệt" mở khung Công việc tại chỗ.
- Nút chỉ ghi "Chấm Test · 5".
- Đã xong giữ 4 tuần.
- Bộ lọc ô tích (nửa còn lại của câu 22) là chuyện trang Danh sách Học Viên. Trang đó nay đã giấu lọc trong "Bộ lọc thêm" chọn nhiều mục (`hv/StudentsPage.tsx:595-630`); giữ, mảng mục 1 vẽ thành ô tích.

## 8. Số đếm và cách đếm
Script `scratchpad/soi2/dem-t6.py`, chỉ lớp đang có HV học. TB / trung vị / nhiều nhất mỗi lớp.
- 80 lớp (65 FT, 15 thường), 734 HV (633 FT, 101 thường), sĩ số TB 9,2, nhiều nhất 20.
- Case mở 14,9 / 11,5 / 64 (1.192). Case chưa có PA chạy 3,2 / 1 / 38 (259).
- Bước SOS chờ 2,6 / 1 / 15 (208, 44 lớp). Việc báo PH mở 1,9 / 1 / 15 (151).
- Vi phạm chưa quyết 4,5 / 1 / 36 (359). Đếm thô theo cột, có thể nhiều hơn việc thật.
- Chuyển lớp chờ: 32 ở lớp nguồn (9 lớp), 9 ở lớp đích (8 lớp). Bàn giao GV 3. Vận hành 33 (20 lớp).
- Tổng không tính chấm: 23,9 / 18 / 96, 70 trên 80 lớp có việc. Vì vậy khung phải gập và phải gộp.
- Ô bài quá tuần thi chưa điểm: 2.138 ở 73 lớp. Đếm thô. Chỉ tính bài gắn đúng lớp HV đang học thì 1.624, trong đó 901 là MT nhập lịch sử. KHÔNG dùng làm số nút Chấm Test.
- Số MT có điểm mỗi HV FT: 0: 149 · 1: 161 · 2: 163 · 3: 105 · 4: 40 · 5: 13 · 7: 2. Vậy 323 HV (51 %) có từ hai MT để xổ.
- MT mới nhất có điểm còn thiếu kỹ năng: 92 HV. MT mới hơn đã tới tuần mà chưa điểm nào: 65 HV.
- 56 HV có MT ở lớp khác. 143 HV từng vắng hoặc huỷ vắng. 8 lớp FT có HV vừa lên từ lớp thường trong 28 ngày.
- TVV mỗi lớp: 1: 13 lớp · 2: 37 · 3: 22 · 4: 8. Vậy 67 lớp có từ hai TVV.
