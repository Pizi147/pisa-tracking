# Thiết kế N467: chín ý sau buổi họp 25/12 (PTA Plan, 25/12 chiều)

Nguồn lời: `loi-chu-sp.md` (mục A và E là lời chủ SP). Mỗi ý chia ba phần: **đã chốt** (chủ SP nói rõ, viết kế hoạch và làm), **PTA chọn** (chi tiết PTA tự quyết, chủ SP đổi được), **chờ chủ SP** (không làm trước khi có câu trả lời).
Số đếm lấy trên bản chép dữ liệu 24/12, chỉ đọc. Số bấm đếm theo mã, chưa bấm trên web. Đã qua ba lượt phản biện (`ghi-chep/R1`, `R2`, `R3`) và hai lượt soát mockup theo vai (`S1`, `S2`).
Mockup: `thiet-ke/v74/` (dựng: `node thiet-ke/v74/dung.mjs <tệp ra>`). Chủ SP DUYỆT 25/12 tối kèm sửa (N477, N478); khung sửa là v75.
**Đọc `luat-moi.md` trước.** Chỗ nào ở đây trái `luat-moi.md` thì `luat-moi.md` thắng. Các dòng "Chờ chủ SP" cũ đã thay bằng câu trả lời.

## Hướng chung

Chín ý cùng nói một điều: **mỗi việc có đúng một chỗ làm; chỗ khác chỉ báo còn bao nhiêu và dẫn tới đó.**

| Việc | Một chỗ làm | Chỗ khác |
|---|---|---|
| Chấm Test | trang Test, lưới tuần | Công việc: một dòng "Chấm Test · còn n bài". Hồ sơ: xem điểm |
| SOS, Case, PA | tuyến SOS của HV | hồ sơ: số ở đầu trang và khối Công việc, bấm vào mở đúng tuyến |
| Vi phạm | một loại, GVCN quyết lúc Xử lý | TVV nhận tin khi có vi phạm; có việc khi GVCN đã xử lý, hoặc ghi nhận xong 3 ngày chưa xử lý (câu 16) |
| Việc của một HV, một lớp | cùng một việc, mở ở Công việc hay hồ sơ đều là nó | |

Nguyên tắc hình: bám màn đang chạy, sửa trên khung có sẵn, bớt chữ, chữ to hơn ở con số chính. Mục 11 (25/12 tối): được đổi mạnh khi cần, ý hay của v72 dùng lại được.

Tên menu "Học viên & Lớp" đổi thành **"Danh sách Học Viên"**, là trang đầu của GV (mục 1). Bộ lọc ô tích và bảng lớp chỉ thông tin nền: vẽ vào v75 cho chủ SP xem (câu 22).

## ① Chấm Test về một chỗ · màn `①`

**Vì sao người dùng sợ sót (đã kiểm mã):** bài thi tuần trước còn hạn tới thứ Tư tuần sau. Mở Test ở tuần này thì bài đó không hiện, vì chưa quá hạn và không thuộc tuần này. Máy chủ đã tính sẵn (`chamTuanNay`, `canCham.ts:618, 967–976`), web không vẽ.

**Đã chốt**
1. Chấm chỉ ở trang Test. Công việc và panel việc cho GV, Admin, Head biết còn bao nhiêu bài, bấm thì sang Test.
2. GV chỉ dạy L R W: chỉ thấy bài của mình, mở ra là **tuần trước**. GV có dạy S: thấy đủ, mở ra là **tuần này**.
3. FT và lớp thường chung một danh sách, mặc định mọi lớp.

**PTA chọn**
- Chỗ chấm là lưới Lịch Test đang có. Không thêm tab "Cần chấm": hai danh sách cùng một việc là lỗi cũ (CV12, 08/11).
- Đầu trang Test có một dòng đứng yên ở mọi tuần: **Còn: tuần trước 6 · tuần này 14 · quá hạn 2**, bấm số nào mở đúng chỗ đó. Có cho GV, Head, GĐCN, Admin. Mỗi bài nằm đúng một số, quá hạn thắng. Hết thì ghi "Đủ 20/20". Đếm bài đã tới ngày thi mà ô còn trống; bài vắng, đã huỷ, đang chờ duyệt dời thì không đếm.
- GV chỉ dạy L R W: không có ô lọc lớp thường / FT, lưới vẫn hiện điểm kỹ năng khác, chỉ đọc, và có ô đổi chi nhánh (câu 5); lớp đã chấm hết gập xuống cuối tuần. Môn S của lớp thường do chính GV đó chấm thì vẫn hiện, chỉ S lớp FT mới là việc chung.
- GV có dạy S: mở sẵn "Mọi lớp", bấm "Lớp tôi dạy" để thu lại.
- Head, GĐCN bấm một số thì ra danh sách GV còn nợ, bấm GV thì lọc các lớp đó. Đổi người chấm nằm ở dòng "Còn chờ" của lớp.
- Phân loại theo GV có dạy S hay không. 8 GV L R W dạy hai chi nhánh vẫn chỉ thấy bài của mình ở cả hai nơi. Lớp cũ còn nợ bài vẫn hiện (`canCham.ts:493`).
- GV S có thêm màn "Speaking" (danh sách phẳng chỉ cột S, gồm mục chi nhánh khác; giữ API cũ), dòng Còn có thêm "Speaking chung n".
- Head kiêm GV có lọc "Lớp tôi dạy" ở Test (thay N65). TVV, CX, BPXL: trang Test như nay.
- Công việc: một dòng "Chấm Test · còn n bài", bấm mở panel mỗi tuần một dòng (đã chấm / tổng, hạn), bấm dòng sang Test đúng tuần. Hết bài thì dòng tự mất. Admin giữ bảng "Điểm chưa đủ"; ô GV trễ của Head ở Tổng quan đổi đường sang Test (`PanelGvTre.tsx:83, 203`).
- Dời về Test trước khi bỏ ở Công việc: Đổi người chấm, giao Nhập điểm cho bất kì ai (N287 ③), Theo dõi, Nhật ký, "còn n / m bài", "Việc tiếp", Speaking dạng phẳng, chi nhánh khác, tìm HV. Việc tay trong nhóm Chấm bài (N427) vẫn ở Công việc.
- Người được giao chấm ở chi nhánh khác phải thấy lớp ở Lịch Test (`permissions.ts:541–552` nay không cộng phần được giao).
- Máy chủ vẫn sinh dòng `score:…`; chỉ gộp lúc hiển thị, vì số ở menu, Nhắc việc, Tổng quan, GV trễ đều đọc nó.

**Hồ sơ MT:** nội dung thì cần, trang riêng thì không. Thay bằng hai thứ:
- **Phiếu MT** mở tại chỗ từ mọi chữ "MT n": Overall; bốn dòng kỹ năng (điểm, tuần thi N383, nhận xét kèm Dịch N264, Case); Chỉnh lịch, Khôi phục, "Đã huỷ" N314; Lịch sử gập. Có ‹ HV › để đi hết danh sách. Đây cũng là N468 ②.
- **Bảng Mock Test theo từng HV, mở HV ra thấy các MT cũ** (mục 12, thay cách chia theo đợt): thêm ô "Mock Test" vào nhóm Cách xem của tab Học viên ở Hồ sơ Lớp. Không đặt giá trị "đợt MT" mới (N39): đợt là số MT.
- Đường dẫn cũ vẫn mở được (chuông, link đã gửi): hiện chính phiếu đó.

**Chủ SP trả lời:** bỏ trang riêng Hồ sơ MT (câu 2) · hồ sơ vẫn bấm sửa một điểm (câu 3) · tuần trước chấm hết thì mở tuần này (câu 4) · Công việc ghi mã lớp khi có 1–2 lớp, số lớp khi từ 3 (3b).

## ② Kết quả PA: một tháng một lần, một ô có mẫu · màn `②`

**Đã chốt:** ghi mỗi tháng một lần; một ô kết quả, có mẫu; bỏ các ô về tutor. Ô Nguyên nhân của Case **giữ**, vẫn bắt buộc (mục E).

Kỳ 2 tuần đang không ai theo kịp: 43 % lần ghi trễ, 57 % PA đã xong chỉ có 0–1 lần ghi.

**PTA chọn**
- Kỳ 4 tuần, hạn **thứ Năm** (N325). Kỳ cuối còn dưới 2 tuần tới mốc thì gộp vào Kết quả cuối. PA một tháng ghi đúng 1 lần, PA tới MT kế ghi 1–2 lần. Trên 666 PA đang chạy: 2.134 lần ghi còn 897.
- PA tới MT kế: hạn Kết quả cuối là thứ Năm sau mốc, hoặc 2 ngày sau khi MT chốt, lấy muộn hơn. MT kế chốt thì mở ghi Kết quả cuối ngay, không chờ đủ kỳ (sửa N151 ở chỗ này).
- Luôn viết nháp được; chỉ nút Lưu chờ đủ kỳ.
- **Không làm bằng cách đổi số 2 thành 4 ở Quản trị:** nhiều chỗ viết cứng 14 ngày, lần cuối sẽ trễ hơn nửa tháng.
- PA một buổi vẫn 1 tuần (N131). Quá hạn 30 ngày thì sang kỳ kế: giữ (N90).
- PA đang chạy: kỳ đang nợ giữ nguyên, kỳ chưa tới dời theo nhịp mới. Phải lưu ngày đổi, nếu không tỉ lệ đúng hạn đã qua bị tính lại (`soNghiaVu.ts:505–513`).
- Giữ 5 mức tiến triển (Phân tích đang dùng). Bỏ dòng Tutor, số buổi tutor, đánh giá, nhận xét tutor. Lần cuối bỏ ô Kết luận riêng, chữ kết luận nằm trong mẫu. Quyết định luôn hiện, bắt buộc chọn (4a); lần cuối chọn sẵn Kết thúc Case (4b).

**Mẫu chữ** (chủ SP chốt 4, 4a, 4b, 4c). Nhãn điền sẵn trong ô, xoá hay viết lại đều được; chỉ có nhãn thì không lưu, máy chủ cũng kiểm. Ô đã có chữ thì không chèn.

| Ô | Nội dung |
|---|---|
| Kết quả từng kỳ | Tiến bộ: · Vấn đề tồn đọng: · rồi các dòng Bài / dạng bài + kết quả (thêm được nhiều dòng) · Quyết định bắt buộc chọn: Giữ nguyên (thêm ô Hướng cải thiện, không bắt buộc) hoặc Điều chỉnh (lựa chọn + lý do) |
| Kết quả cuối | như trên; chọn sẵn Kết thúc Case, lối kia là Tiếp tục theo dõi (sửa Mô tả, chọn PA mới) |
| Mô tả Case; nhận xét MT của kỹ năng dưới kỳ vọng | Phần cần cải thiện: · Nguyên nhân: · Ví dụ: |

Ví dụ chữ mờ đủ bốn kỹ năng: `ghi-chep/B-sos-case-pa.md` mục 4d.

**Chủ SP trả lời:** chữ mẫu như bảng trên · PA đang chạy đổi sang một tháng luôn, lần đang nợ vẫn ghi (câu 7) · chuyển lớp, đổi GV: có tích "Tạo bàn giao" mới có việc bàn giao, không tích thì Case sang GV mới đúng ngày vào lớp (câu 8).

## ③ SOS: GVCN chọn kỹ năng cần PA, Case nằm trong tuyến SOS · màn `③`

**Đã chốt:** GVCN chọn kỹ năng nào cần PA; tuyến Case là việc con trong tuyến SOS. Meeting với HV vẫn phải ghi kết quả như nay, không thêm bước (mục E).

**Đang chạy:** Case và PA sinh ngay lúc chốt điểm, song song với việc "Chọn bước SOS" của GVCN. Ở Công việc của GVBM, Case là dòng rời, không có đường về việc SOS.

**PTA chọn: GVCN chọn kỹ năng**
- Ngay ở màn "Chọn bước SOS" đang có, thêm phần "Kỹ năng cần PA", cùng một nút Mở tuyến ở chân panel. Mỗi kỹ năng một dòng ô tích: điểm, thiếu bao nhiêu; thiếu nhiều đứng trước.
- Kỹ năng đang có PA chạy là dòng chỉ đọc "PA đang chạy"; GVBM quyết chạy song song, thay hay giữ như N331. Đã có Mô tả hoặc PA xác nhận thì không bỏ tích được. Chưa ai làm thì GVCN bỏ được cả sau khi mở.
- Case vẫn tạo lúc chốt (hồ sơ, báo cáo không đổi). Việc của GVBM ra khi GVCN mở tuyến; quên thì khoảng hai ngày sau đêm máy mở **đúng những ô tích sẵn**. Hạn Case tính từ lúc mở tuyến.
- Head duyệt một thẻ mỗi HV, gộp cả bước bỏ lẫn kỹ năng bỏ. Hoàn tác Mở tuyến và thẻ duyệt gồm luôn phần kỹ năng (`chonBuocSos.ts:153`).
- GVCN bỏ hết bước, chỉ giữ kỹ năng: việc SOS không được tự xong ngay lúc mở; tuyến đóng khi hết cả Case (5a).
- TVV: việc Trao đổi với PH ghi rõ kỹ năng nào "không cần PA"; chưa có PA thì "GV đang chọn phương án · tên · hạn".
- HV chuyển lớp trước khi chọn: theo N465 (Case ở GV cũ tới khi lớp mới có GV môn đó).

**PTA chọn: Case trong tuyến SOS**
- Một HV một việc SOS; trong đó mỗi kỹ năng một dòng: `Listening · Chờ mô tả · người giữ · hạn`. Bấm mở Case tại chỗ, có "Quay lại việc chính" và khối Tuyến.
- Thân panel Case (Mô tả → PA → Kết quả) giữ nguyên, vì khuôn đó đã duyệt và đang dùng tốt.
- GVBM vẫn thấy dòng của mình theo lớp · kỹ năng · "n HV". Gộp theo HV thì GVBM nhiều dòng hơn.
- Tuyến đóng khi hết bước VÀ hết Case, việc chính không có nút Hoàn thành (5a); hạn theo bước muộn nhất. Case **không** cộng vào bộ đếm "2/4 việc con". PA kéo dài cả tháng, cộng vào thì dòng SOS đỏ cả tháng. Đây là ngoại lệ của N91, N284 ④.
- Tuyến còn hiện ở Đang theo dõi chừng nào còn Case mở, chữ "Đang chạy PA, còn n", không đỏ, không hạn, không cộng quá hạn. Nay tuyến đã xong bị giấu sau 7 ngày (`yThuc/tuyen.ts:1478–1503`), phải sửa chỗ này.
- Sau khi mở tuyến, việc chính SOS mang hạn của tuyến, không còn mang hạn của bước Chọn.
- Case không có việc SOS: giữ như nay, hồ sơ hiện dòng riêng. **Phải nói trước với chủ SP:** 1.198 Case đang mở, chỉ 277 có việc SOS còn mở, nên lúc đầu khoảng một phần tư thấy "Case trong tuyến"; các đợt MT sau thì gần như đủ.

**Số thao tác một lớp 5 HV SOS mức 3, mỗi HV 3 kỹ năng** (tính tay, cộng cả Mô tả Case): nay 75, sau ② còn 45, GVCN bỏ một kỹ năng mỗi HV thì còn 30.

**Chủ SP trả lời:** thiếu 0.5 vẫn tích sẵn, bỏ thì ghi lý do và Head duyệt (câu 9) · bỏ hết kỹ năng chỉ đóng Case, bước còn tích vẫn làm, chung một thẻ (câu 10) · khoảng 2 ngày thì máy tự mở (câu 11) · TVV KHÔNG đợi PA, việc hiện ngay khi mở tuyến (câu 12) · SOS ở Đang theo dõi tới khi hết Case (câu 13) · MT mới còn SOS mà PA quy chế cùng loại thì GV chỉ xác nhận (5b) · Kết quả họp về Chủ nhật tuần sau (5c). Hạn Case, PA: chờ câu 1 ở `cau-hoi-2.md`.

## ④ Đầu Hồ sơ HV · màn `④`

Người góp ý muốn nhìn nhanh năm thứ. Đã có ba: điểm tổng các lượt, còn cách mục tiêu, bậc Report. **Thiếu hai: SOS mức mấy, mấy PA đang chạy.**

**PTA chọn:** giữ khung chủ SP duyệt 23/12, thêm hai ô vào hàng số đang có: "SOS · 2 W, S" và "PA · 3 đang chạy"; "còn 1.0" chữ to hơn; bỏ "W1 SEP – nay" (tab lộ trình đã có tuần). Không SOS, không PA thì không có ô. PA là một con số, vì có HV tới 7 PA; bấm ra danh sách tại chỗ. Số này đếm từ Case đang mở, có Case mà chưa có PA thì ghi "n chờ". Khối việc của HV hiện 4 dòng rồi "n việc nữa"; bỏ chữ Tutor ở bảng Case. Ô Liên hệ đọc mọi lần Trao đổi với PH đã xong.
Bẫy: `profile.ts:1134 activeInterventions` cộng cả PA đã xong, phải đếm PA `started` của Case đang mở.

**N468 ①** cùng chỗ này, đã chốt: bỏ dòng ngày · điểm · "so với Target" lặp lại dưới bảng điểm, chỉ còn nhận xét khi có.

**Chủ SP trả lời:** Cách 1 (hàng số thêm hai ô), thêm vạch mờ chia nhóm Điểm · SOS và PA · Ý thức; hàng người TVV trước, tách tầng, rồi GV đủ kỹ năng (6a, 6b).

**N468 ②:** bấm chữ "MT n" ở mọi bảng thì mở Phiếu MT tại chỗ (xem ①), thay cho trang riêng.

## ⑤ Vi phạm: một loại · màn `⑤` · chủ SP đã chốt (mục 7, câu 14, 15, 16)

Chốt một loại (7b, câu 14). GV ghi có thêm ô tích đề xuất nâng bậc, chỉ là gợi ý (7c).

- GV ghi: bỏ công tắc "Chỉ nhắc nhở", vẫn 3 bấm.
- GVCN: "Chỉ ghi nhận" hoặc "Xử lý", bấm ngay trên dòng; trong Xử lý chọn một trong bốn: bậc kế · **Không nâng** · Vượt bậc · Ngoài thang. HV chưa có bậc cũng chọn được. Form mở ngay trên trang lớp, không nhảy sang Công việc.
- Không nâng bậc VP: vẫn ghi lý do và Head duyệt (câu 15); HV giữ bậc cũ, TVV vẫn có việc Trao đổi với PH. Vượt bậc, Ngoài thang: lý do bắt buộc, Head duyệt trong 3 ngày như nay. Bậc WL vẫn phải có Thư WL (N146).
- "Chỉ ghi nhận": HV chuyển xuống bảng "Vi phạm đang chờ", có Hoàn tác.
- TVV: có vi phạm là có tin; GVCN xử lý xong là có việc gọi PH, dù nâng hay không. "Chỉ ghi nhận" (32 % số lần) xong 3 ngày mà chưa xử lý thì TVV có việc gọi PH kiểu nhắc nhở (câu 16): dòng có nhãn "TVV báo PH từ dd/mm".
- "Không nâng" lưu thành một kiểu riêng, không mang bậc: nay lưu bằng bậc cũ nên HV ở RP 2.1 bị sinh lại Meeting.
- 53 nhắc nhở cũ giữ nhãn trong Lịch sử, việc TVV đang có chạy nốt, không HV nào đổi bậc, không sửa dữ liệu cũ. Máy chủ bỏ qua cờ `chiNhac` từ trang web cũ chưa tải lại.
- Bỏ hướng "ô báo cho ai" (thêm một lựa chọn mỗi lần ghi, quên tích thì TVV lại lúc thấy lúc không) . Hướng "máy sinh việc nhắc nhở sau 3 ngày" chủ SP chọn lại ở câu 16.
- **Hệ quả phải nói với chủ SP:** lỗi nhẹ nay cũng tính là vi phạm nên HV chạm mốc 3 lần / 2 tuần (N246) sớm hơn; lần chỉ ghi nhận quá 15 ngày thì không tự đi kèm lần sau (N451).

**Chủ SP trả lời:** một loại (câu 14) · "Không nâng bậc VP" vẫn lý do và Head duyệt (câu 15, giữ N5, N125, N278) · không phân lỗi nặng nhẹ, ghi nhận xong 3 ngày chưa xử lý thì có việc TVV nhắc nhở (câu 16).

## ⑥ MT 4.1

**Đã chốt:** có một lượt "MT 4.1", hiện vừa phải trong tiến độ, không ảnh hưởng hành trình, không tính vào điểm MT chính.

**PTA chọn**
- 4.1 là bài thêm sau khi đã thi MT4, đứng giữa MT4 và MT5; test lại lần nữa là 4.2; chưa thi MT nào thì 0.1. MT5 đang chờ giữ nguyên.
- Tạo ở một chỗ: mục "MT 4.1" trong nút "+ MT" cuối hàng HV ở Kế hoạch Test; ai tạo được MT thì tạo được 4.1 (N10), không cùng tuần với MT khác (N130). Chấm, hạn, vắng, dời như MT thường.
- Không kỳ vọng, không SOS, không Case. Không vào Overall gần nhất, bộ đếm MT, Phân tích, Báo cáo PH, bản xuất.
- Hồ sơ HV: một chấm mờ trên biểu đồ, không nối đường, như S Ex đang có.
- Việc "Quay lại học" của HV thêm dòng "Nghỉ n tuần, xem có cần MT 4.1".
- Kỹ thuật: loại lượt mới `mtp`, số lưu âm (4.1 → -41), không đổi cấu trúc dữ liệu. Không dùng lại MT0 (sai ngầm: đè điểm đầu vào, lọt vào Phân tích).
- **Xếp cuối hàng:** mới có 3 lần nghỉ dài trên 4 tuần. Tới lúc đó ghi bằng "Bài trên lớp" đặt tên "MT 4.1". Không tự đổi tên MT5, MT6 cũ vì máy không phân biệt được.

**Chủ SP trả lời (câu 19):** không mở SOS, không vào Báo cáo PH.

## ⑦ Bỏ tutor

**Đã chốt:** bỏ phần đánh giá tutor, bỏ mọi thứ về tutor.

Có hai lớp khác nhau, và một chỗ không tự đoán được:
- **Quản lý tutor** (trang Tutor, vai Head tutor, dòng buổi và đánh giá trong Ghi kết quả): không ai giữ vai Head tutor, chưa có nhận xét nào. Bỏ được ngay, đúng với cả hai cách hiểu.
- **Loại PA "Học Tutor":** đang là 825 trên 989 PA còn sống (83 %), ở 771 Case của 258 HV. Quy chế SOS mức 3 và MT3 trở lên tự gán loại này; Không đạt kỳ vọng cũng sinh PA này (N17, N107, N163, N178).

**PTA chọn:** gỡ lớp quản lý trước, không xoá dữ liệu cũ (chỉ thôi hiện). Chữ GV đã tự gõ có "tutor" để nguyên. Buổi tutor cũ gập ở Lịch sử. Dòng "Đã làm:" của mẫu gợi ý "n buổi · với ai".

**Chủ SP trả lời (câu 1):** còn học kèm; loại PA ghi đúng chữ "Kèm 1-1 với GV". Chỉ bỏ quản lý, đánh giá tutor.

## ⑧ Việc chung ở hồ sơ · màn `⑧`

**Đã chốt:** tạo việc được ở cả Công việc lẫn hồ sơ; hồ sơ có phần việc của riêng lớp / HV đó, đồng bộ với Công việc. GV **thấy** việc Trao đổi với PH của TVV ở khối này, cả việc chính lẫn việc con (mục E, sửa N354, N373 ⑤) **[6c thay: khối này GV, TVV chỉ thấy việc mình; GVCN, lãnh đạo thấy hết, của mình đứng đầu. GV đọc việc PH của TVV ở Hành trình, tuyến, tab SOS]**; ghi chú riêng của TVV (N412) vẫn giấu.

Tạo ở hai nơi đã chạy (N458). Hai hồ sơ cũng đã có khối việc dùng chung nguồn với Công việc, tên khác nhau ("Cần chú ý", "Việc cần làm") và thiếu vài loại.

**PTA chọn**
- Bỏ số tổng ở tên khối; còn "n quá hạn" và ba chip Case · Ý thức · Việc SOS. Mở ra chia hai nhóm: Của bạn / Đang theo dõi. Chấm Test là một đường dẫn riêng ở cuối hàng: "của bạn n · cả lớp m", sang Test đúng lớp.
- Bảng Mock Test ở Hồ sơ Lớp không chấm mới: ô trống có chữ "Chấm" dẫn sang Test (hoặc tên GV giữ bài đó); bấm một điểm của môn mình thì sửa ngay (câu 3), bấm "MT n" mở Phiếu MT. MT cũ giữ trang nhập riêng, vào từ "MT cũ". Nút Nhập điểm ở đầu trang lớp bỏ.
- Nâng hai khối đang có, một kiểu dòng: loại việc · người làm · hạn. Bấm mở đúng panel như ở Công việc; xong ở đâu cũng xong cả hai.
- Hồ sơ HV: thêm việc tay gắn HV của người khác, theo đúng quyền đang có (việc tự giao cho mình vẫn không lộ, N226 ④). Hiện 4 dòng rồi "n việc nữa". Case do chính người xem giữ vẫn là dòng riêng.
- Hồ sơ Lớp: giữ dải chip; bấm tên khối mở danh sách, gộp "loại việc · n HV" (N409). Khối gồm việc của tôi, việc tôi theo dõi ở lớp, dòng "Chấm Test · còn n bài". Nhãn "Quá hạn của lớp" nhập vào khối.
- Khung riêng, gập sẵn, bấm việc nào mở ngay tại lớp (8a, 8d). Không thêm nút tạo riêng.

**Chủ SP trả lời (câu 18):** cả hai khối tên "Công việc".

## ⑨ Người theo dõi

**Đã chốt:** việc của HV có GVBM, GVCN, TVV, Head, GĐCN; việc vận hành lớp có Admin; việc về lịch có BPXL.

| Loại việc | Thêm so với nay |
|---|---|
| SOS (dòng chính) | GVBM, TVV (sửa N258) |
| Vi phạm: xử lý | TVV |
| Trao đổi với PH khác, Tình hình học tập, Bước tiếp sau thi, Bổ sung hồ sơ, thi thật | TVV |
| Bàn giao, chuyển lớp, HV mới, đổi GV | TVV khi gắn HV. **Không** thêm BPXL: họ không đọc phiếu bàn giao (N57); HV mới, chuyển lớp giữ như N279 ③ |
| Xếp lịch MT | BPXL |
| Case, PA, Kết quả PA | không thêm: xem cả tuyến qua dòng SOS (N253) |
| Chấm Test, Báo cáo PH | không đổi |

**PTA chọn**
- Người đang giữ một bước của tuyến thì không có thêm dòng theo dõi tuyến đó.
- Người mới thêm vẫn nhận tin "Có kết quả" như mọi người theo dõi (N295 ⑪, N209): khoảng 7 tin mỗi người mỗi tháng. Muốn tắt thì hỏi chủ SP.
- CX giữ nguyên.
- Phải sửa cùng lúc bảng luật (`theoDoiMacDinh.ts`), câu lọc tab Đang theo dõi (`giaoViec.ts` ~3034), `yThuc/tuyen.ts:1478–1503` và hai lời gọi ở `sosCha.ts:237, 253`, không thì panel ghi có mà tab không hiện.

**Chủ SP trả lời (câu 20, 21):** việc tay gắn HV tự điền GVCN, GVBM, TVV, Head, GĐCN, bỏ ra được; việc TVV tự tạo cho mình thì không · người theo dõi mới nhận tin "Có kết quả".

**Để ý:** nếu thêm cả Case, PA thì mỗi người có thêm khoảng 94 dòng, đúng điều chủ SP bảo bỏ ngày 16/12. Thêm riêng dòng SOS thì khoảng 8 dòng.
