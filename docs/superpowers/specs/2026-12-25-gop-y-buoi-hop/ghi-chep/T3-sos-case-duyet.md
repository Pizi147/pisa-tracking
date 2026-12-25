# T3 · SOS và Case, SOS mới khi Case cũ còn, họp GĐCN, trang Duyệt

> Ghi chép đọc mã và đếm, 25/12 tối. Trái `../luat-moi.md` thì `luat-moi.md` thắng. Đã bị thay: TVV không đợi PA (câu 12); chuyển lớp, đổi GV theo ô tích "Tạo bàn giao" (câu 8).

Nguồn mã: main ngày 25/12 (đã có Đợt 33). Web người dùng: bản `4cf93f54b`, chưa có Đợt 33. Số đếm: bản chép 25/12 01:47. Chỉ đọc, không chạy phép kiểm nào.

## 1. Đang chạy thế nào

**SOS mới vào khi Case cũ còn (5b)** · `server/src/cases/sos.ts`
- Web đã KHÔNG tạo Case thứ hai: tìm Case đang mở cùng kỹ năng của HV, kể cả Case GV tự tạo (:328, :354, :479).
- Case cũ được chuyển sang lượt MT mới: đổi lượt, mức SOS, ngày theo dõi, thêm mốc "trượt lại" (:520–532).
- Nguyên nhân lấy theo nhận xét MT mới (:534). GV đã tự viết mô tả thì không bị đè (`nguyenNhanO.ts:26`, điều kiện `created_by IS NOT NULL`).
- LUÔN đẻ thêm một PA quy chế chờ, kể cả trùng loại PA đang chạy (:544–550). GV phải chọn một trong ba: Chạy thêm · Thay · Giữ (`web/src/modules/yThuc/KhoiChonPa.tsx:58–62`). Đây là phần chủ SP muốn bỏ.
- Case cũ đã đóng thì tạo Case mới, có dấu nối Case trước (:239–278, :499).
- Kỹ năng nay đạt: Case không đóng, PA sang chờ Kết quả cuối (:354–378).

**Tuyến SOS cũ khi có SOS mới**
- Việc chính cũ khép "Thay bởi MTn", bước chưa làm thành "Đã bỏ · Thay bởi MTn", bước đã làm giữ, họp đã xếp lịch giữ (`server/src/yThuc/phoiHop.ts:246, 262–279`; `sosCha.ts:639–649`). Mở xem lại và Khôi phục được.

**Việc chính SOS (5a)** · `server/src/yThuc/sosCha.ts`
- Tự xong khi hết bước của GVCN, TVV, họp. Không đếm Case (:85–150, :102).
- GVCN bấm Hoàn thành được bất cứ lúc nào (:482–535; `PanelViec.tsx:503, 519`).
- Đang theo dõi: GVCN, GVBM lớp đang học, TVV, Head, GĐCN; tuyến xong quá 7 ngày thì ẩn (`server/src/yThuc/tuyen.ts:1495–1510`, Đợt 33c, chưa lên web).
- Mở Case có SOS thì kéo xuống đã thấy Tuyến (`NganCase.tsx:103–105, 282`), nhưng chỉ tuyến của MT mới nhất, và không hiện khi mở Case từ cột HS HV.
- Trong panel SOS có khối "Case & phương án" gập sẵn (`KhoiCasePa.tsx:32–92`). Việc con của TVV và họp dùng cùng khối này (`KhungViecChung.tsx:137`). BPXL không thấy điểm.

**Chọn bước**
- Chốt điểm: GVCN có việc "Chọn bước phối hợp"; quá hạn thì đêm máy mở đủ bước (`chonBuocSos.ts:103, 159`). Case của GVBM sinh ngay, không đợi GVCN. Chưa có phần GVCN chọn kỹ năng của v74.

**Họp GĐCN (5c)**
- Chỉ SOS 3 từ MT2. Hai phần Xếp lịch (BPXL) và Kết quả họp (GĐCN/CX) sinh CÙNG LÚC khi mở tuyến.
- Hạn (`shared/domain/sos.ts:205–212`): Xếp lịch = Chủ nhật; Kết quả họp = 5 ngày tính cả ngày mở, trùng hạn các việc khác và có khi TRƯỚC hạn xếp lịch.
- Ví dụ: mở tuyến thứ Sáu 25/12 thì Xếp lịch hạn 28/12, Kết quả họp hạn 29/12. Hôm sau xếp xong là phải họp xong.
- BPXL không ghi ngày giờ họp (70/70 phần xếp lịch xong đều trống ngày), đúng lời chủ SP N312. Nên không thể buộc hạn theo ngày họp.

**Trang Duyệt (5d)**
- 24 loại khai báo (`shared/domain/yeuCauDuyet.ts:75–130`), 14 loại còn phải quyết.
- Dòng (`DsDuyet.tsx:47–139`): vai người gửi chỉ hiện khi rê chuột.
- Phần mở (`TheYeuCau.tsx:334–405`): một lưới Điểm · Đề xuất · Sau khi duyệt · Hạn. Câu chữ ghép sẵn ở `server/src/duyet/loaiYeuCau.ts`. Lý do, người gửi, ngày dồn vào một câu; cũ và mới nằm chung một chuỗi "A → B".
- Thiếu cho người duyệt: "Không cần theo dõi" không cho thấy thiếu bao nhiêu điểm, PA gì (:594–602); "Xoá Case / PA" không có lý do (:1040–1060); "PA khác quy chế" không đặt hai PA cạnh nhau (:1096–1112); đổi hạn, bỏ bước không thấy tuyến.

## 2. Luật vướng

| Mã | Ý ngắn | Trái thế nào | Lời mới đủ thay? |
|---|---|---|---|
| N331, N341 | MT mới còn SOS thì luôn hỏi ba ô, luôn đẻ PA chờ | 5b: PA quy chế không đổi thì GV chỉ xác nhận | Có, chỉ cho ca cùng loại. Đổi loại vẫn ba ô |
| N91, N284 ④, N86 | Việc chính SOS tự xong khi hết việc con; GVCN bấm Hoàn thành | 5a: không nút Hoàn thành, còn tới khi hết Case | Có |
| Đợt 33c (theo dõi) | Tuyến xong 7 ngày thì ẩn | 5a: luôn ở Đang theo dõi tới khi hết Case | Có |
| N273 | GVCN hoàn thành việc chính không đóng việc con | Mất nút thì câu này thừa | Có |
| PR-63 (hạn họp) | Kết quả họp 5 ngày | 5c: Chủ nhật tuần sau | Có, chỉ họp SOS |
| N434 | Case sinh ngay, GVBM không đợi GVCN | v74 đã duyệt: GVCN chọn kỹ năng rồi GVBM mới có việc | Có (N477) |
| N87 | Case không thành khối trong Tuyến | v74: mỗi kỹ năng một dòng trong tuyến | Có |
| N325 | Họp vi phạm hạn riêng | Không trái, giữ | Không đụng |
| N312 | Họp không nút Huỷ, chỉ ghi kết quả | Không trái, giữ; đừng thêm ô ngày họp | Không đụng |
| N140, N465, N219 | Chuyển lớp: GV cũ giữ tới kỳ cuối | Không trái, giữ | Không đụng **[ĐÃ THAY: câu 8]** |

## 3. Phương án đề xuất

### 3.1 Một luật cho 5b
**Một kỹ năng, một Case mở.** SOS mới thì Case đang mở dời sang tuyến mới, giữ mô tả, nguyên nhân, PA, lịch sử. Kỹ năng không có Case mở thì tạo Case. Kỹ năng đã đạt thì sang Kết quả cuối, mặc định kết thúc Case.

**Màn GVBM khi PA quy chế KHÔNG đổi loại** (một khung nhỏ trên đầu thân Case, thay ba ô):
1. Dòng đầu: "SOS mới · MT2 · Writing Task 1".
2. Điểm: MT1 5,0 → MT2 5,0 · kỳ vọng 5,5.
3. PA đang chạy: tên · người dạy · từ ngày · "chạy tiếp tới MT3".
4. Ô "Kết quả đợt này": chỉ hiện khi kỳ ghi kết quả đang tới hạn. Lưu một lần là xong cả hai.
5. Nút chính **Xác nhận**. Chữ phụ bên cạnh: **Đổi phương án** (mở ba ô như nay).
- Sau khi bấm: "✓ Đã xác nhận · Hoàn tác". Không thẻ Head, không PA mới, không đòi Kết quả cuối riêng.
- Chưa bấm: PA vẫn chạy, việc nằm ở Công việc với hạn xác nhận như nay.
- Mô tả Case và PA vẫn bấm vào sửa được như mọi lúc.

**Khi PA quy chế ĐỔI loại** (ví dụ Tự học → Tutor): ba ô như nay, cách máy chọn sẵn giữ nguyên.

### 3.2 Tám tình huống

| # | Tình huống | Web nay | Sau |
|---|---|---|---|
| 1 | SOS MT2, Case Writing từ MT1 còn, PA đang chạy, cùng loại | Case dời sang MT2, thêm một PA chờ, hỏi ba ô | Case dời, GV bấm Xác nhận |
| 2 | PA hẹn "đến MT kế", MT kế vừa thi, vẫn SOS, cùng loại | PA tới mốc, Thay thì còn nợ Kết quả cuối | Xác nhận = PA kéo tới MT3; không Kết quả cuối; điểm MT2 là mốc giữa đường |
| 3 | Case Listening cũ, nay Listening đạt | Case còn, chờ Kết quả cuối | Như nay; ô kết thúc Case tích sẵn, hoặc "Tiếp tục theo dõi" (4b). Dòng này KHÔNG dời sang tuyến mới |
| 4 | Quy chế đổi loại do MT hoặc mức SOS | Ba ô | Giữ ba ô, PA mới chọn sẵn theo luật nay |
| 5 | GV tự tạo Case Writing, sau đó SOS vào Writing | Case tay được nối vào SOS (35 Case đang mở như vậy hoặc đã qua) | Như nay: vào tuyến, GV xác nhận; PA GV tự thêm vẫn chạy |
| 6 | HV chưa từng SOS, hoặc SOS khác kỹ năng | Case rời, không tuyến | Giữ. Case hiện ở "Tình hình học tập", không vẽ khối Tuyến rỗng |
| 7 | Tuyến MT1 còn bước GVCN / TVV chưa làm | Bước thành "Đã bỏ · Thay bởi MT2", họp đã xếp lịch giữ | Giữ. Tuyến cũ xem ở HS HV · Tình hình học tập · SOS |
| 8 | HV chuyển lớp, đổi GV giữa chừng | GV cũ giữ tới kỳ cuối, người mới chọn Tiếp tục / Dừng hẳn (`nhanCase.ts`) | Giữ N140, N465. Người đang giữ Case là người bấm Xác nhận. Đổi chủ sau đó thì khung Xác nhận đi theo Case **[ĐÃ THAY: câu 8]** |

### 3.3 Việc chính SOS (5a)
- Panel: bỏ nút Hoàn thành. Dòng trạng thái: "Phối hợp 2/3 · Case 1/3 đã xong". Phối hợp xong: "✓ Phối hợp xong 29/12 · còn 2 Case".
- Thân: bước phối hợp, rồi mỗi kỹ năng một dòng (kỹ năng · trạng thái · người giữ · hạn), bấm mở Case tại chỗ, có "Quay lại việc chính".
- Hai mốc tách nhau: **phối hợp xong** (đúng / trễ hạn vẫn tính ở đây) và **tuyến đóng** = phối hợp xong VÀ không còn Case mở. Khi chỉ còn Case thì không đỏ, không quá hạn.
- Đang theo dõi: từ lúc mở tuyến tới khi tuyến đóng. Bước GVCN phải tự làm vẫn là dòng riêng ở Công việc.
- Hết Case, hết bước: máy tự đóng. Case mở lại: tuyến tự mở lại.

### 3.4 Case
- Cuối Case luôn có khối Tuyến SOS nếu Case thuộc một tuyến, kể cả khi mở từ HS HV.
- Tuyến mới có dòng "SOS trước · MT1 ›" trỏ sang tuyến cũ, không chép bước cũ sang.

### 3.5 Họp GĐCN
- Kết quả họp hạn = Chủ nhật của tuần kế tiếp ngày mở tuyến. Mở thứ Ba 22/12 thì hạn 03/01; mở thứ Sáu 25/12 cũng 03/01.
- Xếp lịch giữ hạn Chủ nhật như nay. Họp xử lý vi phạm giữ hạn riêng. Phần đã tạo giữ hạn cũ.

### 3.6 Trang Duyệt, một khung cho mọi loại
Dòng gập: ô chọn · HV · lớp · Loại · tóm tắt "cũ → mới" · người gửi (vai) · hạn · Từ chối · Duyệt.

Mở ra tại dòng, thứ tự cố định, trường trống thì bỏ:
1. **Hiện tại | Đề nghị**: hai cột bằng nhau.
2. **Lý do**: nguyên văn, một khối riêng.
3. **Căn cứ**: điểm và phần thiếu, mô tả Case, PA đang chạy; vi phạm thì danh sách + bằng chứng.
4. **Duyệt thì | Từ chối thì**: mỗi bên một câu.
5. **Quá hạn**: máy làm gì, ngày nào.
6. **Tuyến**: gập, chỉ loại thuộc SOS hoặc vi phạm.

| Loại | Hiện tại | Đề nghị | Căn cứ thêm |
|---|---|---|---|
| Đề xuất PA / Đổi PA | PA quy chế hoặc PA đang chạy | PA mới · người dạy · nội dung | Điểm, mô tả Case |
| PA khác quy chế | PA quy chế | PA đang chạy (giữ) | Điểm, từ ngày |
| Xin ý kiến | PA, kết quả đợt gần nhất | Câu hỏi của GV | Ô Trả lời thay hai nút |
| Dời lịch Test lần 2 | Tuần cũ, kỹ năng | Tuần mới (sửa được) | Lý do vắng |
| Sửa thông tin | Giá trị cũ | Giá trị mới | Báo rõ "máy tự đổi" hay "phải tự sửa" |
| Không cần theo dõi | Case · PA quy chế | Bỏ Case | Điểm, thiếu bao nhiêu, mô tả |
| Xử lý vi phạm / Đổi bậc | Bậc hiện tại | Bậc đề nghị | Vi phạm, bằng chứng, tuyến |
| Thu hồi xử lý | Lần xử lý, TVV đã báo PH chưa | Bậc về | Ô nhờ TVV báo lại giữ |
| Sửa cấp bậc | Bậc cũ | Bậc mới · tháng | |
| Chuyển lớp | Lớp đang học | Lớp mới · từ tuần | Nút mở panel chuyển lớp giữ |
| Xoá Case / PA / kết quả | Thứ sẽ xoá, kèm số PA, kết quả | Vào Thùng rác 30 ngày | Thêm lý do khi xin |
| Đổi hạn | Hạn cũ | Hạn mới | Tuyến |
| Bỏ bước / Bỏ bước SOS (và kỹ năng, v74) | Bước, kỹ năng máy đề nghị | Bước, kỹ năng bị bỏ, lý do từng cái | Phần còn lại vẫn làm, tuyến |

Giữ: duyệt hàng loạt, Hoàn tác, Rút, đếm hạn tự chốt, lọc phân loại / lớp / quá hạn, Đã xử lý 30 ngày.

## 4. Từng vai thấy gì
- **GV L R W, GV S:** Công việc có dòng "Xác nhận PA · Writing · 2 HV"; mở ra từng HV, mỗi HV một nút.
- **GVCN:** mở tuyến (bước + kỹ năng), làm bước của mình; tuyến còn ở Đang theo dõi, không nút Hoàn thành, không đỏ vì Case.
- **TVV:** Trao đổi với PH kèm khối Case & phương án. Trong tuyến SOS mới, PA cũ chạy tiếp thì có nội dung nói ngay, chữ "GV chưa xác nhận" nếu chưa bấm.
- **GĐCN, CX:** Kết quả họp hạn Chủ nhật tuần sau, cùng khối Case & phương án.
- **BPXL:** chỉ Xếp lịch, không thấy điểm (giữ).
- **Head:** trang Duyệt khung mới; không có thẻ khi GV chỉ xác nhận.
- **Admin CN, Quản trị:** không việc mới. Quản trị vẫn sửa được số ngày của việc khác; hạn họp SOS thành luật cố định.

## 5. Lỗ hổng logic và cách bịt
1. PA "đến MT kế" kéo dài qua nhiều MT thì không bao giờ có Kết quả cuối: kết quả định kỳ vẫn phải ghi, và Kết quả cuối vẫn đòi khi HV đạt, đổi PA, hoặc hết khoá.
2. Sửa điểm sau khi GV đã Xác nhận: cùng loại thì giữ xác nhận; chuyển sang nặng hơn thì hỏi lại (luật `quyCheNangHon` đang có).
3. Xoá hoặc rút điểm MT mới: Case phải về tuyến cũ, bỏ xác nhận. Đường rút điểm chưa kiểm cho ca này.
4. HV đạt hết ở MT mới: tuyến cũ còn Case chờ Kết quả cuối, vẫn ở Đang theo dõi tới khi xong.
5. GVCN bỏ hết bước, chỉ giữ kỹ năng: hai mốc tách nên tuyến không tự đóng ngay.
6. Tuyến đã xong mà Case còn mở (58 tuyến ở bản chép): hiện lại ở Đang theo dõi, không mở lại việc, không tính trễ.
7. Case dời sang tuyến mới thì tuyến cũ hết Case, tự đóng; khối Case của tuyến cũ phải ghi "Writing · chuyển sang MT2", không để trống.
8. GVCN bỏ tích kỹ năng đang có Case chạy: khoá ô, ghi "PA đang chạy" (v74 đã vẽ).
9. Một HV có hai Case mở cùng kỹ năng (5 HV): dời Case mới nhất, Case kia giữ rời, không tự gộp.
10. 64 phần Kết quả họp đang quá hạn: giữ nguyên hạn cũ, luật mới chỉ áp cho tuyến mở sau.
11. Duyệt hàng loạt mà không mở thẻ: dòng gập phải đủ "cũ → mới" và lý do rút gọn.

## 6. Câu phải hỏi
Không có. Mọi điều còn mở đều suy ra được từ lời mục 4b, 5, v74 đã duyệt và luật đang chạy; ghi ở mục 7 để chủ SP thấy khi duyệt mockup.

Câu cũ đã có đáp:
- Thiếu 0,5 tích sẵn hay để trống: **tích sẵn**, v74 vẽ mọi kỹ năng −0,5 đã tích (`thiet-ke/v74/y/3-sos.js:7`) và đã duyệt (N477).
- Bỏ kỹ năng máy tích: kèm lý do, Head duyệt, một thẻ mỗi HV; bỏ hết thì nút thành "Gửi Head duyệt" (`3-sos.js:49, 127–135`).
- GVBM đợi GVCN: có, tối đa khoảng hai ngày rồi máy mở (`chonBuocSos.ts:159`; `thiet-ke.md` mục ③).
- TVV gọi PH lúc nào: sau khi GV chọn PA (`3-sos.js:23, 102`). **[ĐÃ THAY: câu 12, không đợi]**
- Câu cũ số 13: không tìm thấy nội dung trong thư mục góp ý, chưa kiểm.

## 7. PTA tự quyết
1. PA cùng loại = kéo dài đúng PA đó, không tạo PA mới.
2. GV không bấm Xác nhận thì PA vẫn chạy, chỉ việc xác nhận quá hạn.
3. "Đổi phương án" luôn có cạnh nút Xác nhận.
4. Nhận xét MT mới hiện thành mốc trong Case; không thay mô tả đã có, kể cả mô tả máy lấy từ MT cũ.
5. Tuyến đóng = hết bước và hết Case; đúng / trễ hạn chỉ tính theo phối hợp.
6. "Chủ nhật tuần sau" = Chủ nhật của tuần kế tiếp ngày GVCN (hoặc máy) mở tuyến.
7. Không thêm ô ngày họp.
8. Hạn họp vi phạm giữ.
9. Case khác kỹ năng SOS để rời.
10. Xin xoá Case / PA thêm một ô lý do ngắn.
11. Trang Duyệt làm một khung chung, không vẽ riêng 14 màn.
12. Trong tuyến MT mới, TVV gọi PH được ngay khi PA cũ chạy tiếp; không đợi GV bấm Xác nhận.

## 8. Số đếm và cách đếm (bảng → điều kiện)
- Case đang mở 1.198 (`sos_cases` status khác done); 320 Case đã trượt lại ở MT sau (mốc `repeat`).
- PA quy chế liền nhau trong cùng Case: 155 / 195 cùng loại (79 %), 36 Tự học → Tutor, 4 ngược lại (`case_interventions`, có `moc_quy_che`). Tức khoảng bốn trên năm lần GV chỉ còn phải Xác nhận.
- PA chờ xác nhận 102, trong đó chỉ 6 có PA khác đang chạy.
- Case GV tự tạo: 71 mở, 48 xong; 35 đã được SOS nối vào.
- Kết quả họp: 92 mở, 64 đã quá hạn 5 ngày, chỉ 5 xong (`meeting_phan`).
- Xếp lịch: 70 xong, 0 có ngày giờ.
- Tuyến hết bước mà Case còn mở: 58 lượt.
- Thẻ đang chờ duyệt: 4. Loại hay gặp đã xử lý: Xoá 42, Không theo dõi 41, Vi phạm 40, Sửa cấp bậc 37, Dời lịch 33, Chuyển lớp 29.
