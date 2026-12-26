# Bảng đổi luật sau buổi họp 25/12 (N479, N480)

Tra ở đây: lời nào của chủ SP thay luật cũ nào. Đọc trước khi vẽ khung v75, viết kế hoạch hay viết mã phần này.

- **Lời gốc:** "L1" = `loi-chu-sp.md` (N468 đến N476) · "4a, 8e" = `loi-chu-sp-2.md` (N477) · "câu 12" = `loi-chu-sp-3.md` (N478) · "L4" = `loi-chu-sp-4.md` (N480). Muộn hơn thì thắng: L4 > câu > 4a > L1.
- **Luật cũ vẫn chạy trên web** tới khi phần đó vào main. Phần nào vào main thì gắn "[N479 SỬA]" vào đúng dòng luật cũ ở `plan.md` 1.6 và ghi số PR vào cột cuối bảng dưới.
- Không còn câu nào chờ chủ SP (`cau-hoi-2.md` đã trả lời ở L4).
- Ghi chép đọc mã và số đếm: `ghi-chep/T1…T9`, `V1`, `V2`. Chỗ nào trái bảng này thì bảng này thắng.

## 1. Công việc, trang đầu, Test

| Luật mới | Lời gốc | Thay luật cũ | Vào main |
|---|---|---|---|
| GV mở app vào "Danh sách Học Viên" (cả Fast Track lẫn lớp thường). TVV và các vai khác giữ trang đầu cũ. GV chưa có lớp: vào Công việc | 1 | N44 (chỉ phần GV) · N473 (tên "Danh sách học sinh") | |
| Hạng mục "Case & Phương án" tên mới "Học thuật". Cây chung cho MỌI màn, một hàm: **Học thuật** = Nhận Case · Mô tả Case · Phương án · Kết quả PA · Phối hợp SOS · Tình hình học tập · Xét kỳ vọng sau lên FT · Khác; **Ý thức & PH** = Vi phạm · Trao đổi với PH · Khác. Vẫn năm hạng mục, hai tầng | 2, 6e | N427 · N108, N109 (Phối hợp SOS thuộc Ý thức) | |
| Chấm Test ở Công việc: một dòng gộp mỗi tuần. 1 lớp hoặc 2 lớp ghi mã lớp, từ 3 lớp ghi số lớp. Hạn là hạn sớm nhất. Bấm sang trang Test | 3b, L1 | N39 (phần dòng) · N42, N104 (Chấm Speaking riêng ở Công việc; hạng mục Chấm bài vẫn đứng riêng) | |
| Head, GĐCN, Admin thấy ngoài trang ai chưa chấm, còn thiếu mấy bài. Không nút Nhắc | 3a | lời 19/11 bỏ cột "Còn chờ" (chỉ cho ba vai này) | |
| GV L R W: mở trang Test vào tuần trước; tuần trước chấm hết thì mở tuần này | câu 4 | N471 (thêm) | |
| GV L R W dạy hai chi nhánh có ô đổi chi nhánh, chỉ thấy lớp có bài của mình; lưới vẫn hiện điểm kỹ năng khác, chỉ đọc | câu 5 | khung v74 ① (đã bỏ cột môn khác) | |
| Head cũng đang dạy: trang Test có lọc "Lớp tôi dạy", mặc định vẫn thấy tất cả | khung v74 ① đã duyệt | N65 (chỉ trang Test) | |
| Bài test quá 30 ngày kể từ tuần thi mà chưa có điểm (mọi kỹ năng, cả Speaking, MT0, lớp thường): tự ra khỏi danh sách việc, tìm lại được ở chỗ lưu trữ. Mọi chỗ hiện điểm ghi "GV chưa chấm" trong đúng khung một ô điểm, bấm vào chấm hoặc sửa được. Ô chưa có điểm khác giữ như cũ (ô nhập để trống, bảng chỉ đọc "–") | L4 mục 9 | N476 (quá 30 ngày vẫn là việc) · N410 (ô trống, chỉ cho bài quá 30 ngày) | |
| Lượt còn thiếu điểm, kể cả quá 30 ngày: không chốt, không SOS, không Case. Admin và GVCN thấy chỗ thiếu của lớp mình để hỏi (khối "Chưa chấm đủ" thêm GVCN, chỉ lớp chủ nhiệm). Chấm bù bài cũ khi HV đã thi MT sau: chỉ ghi điểm, không mở SOS | N484 | lời 3a (thêm GVCN); còn lại giữ N81, N134, OV-13a | |
| Ô chấm điểm: nút Vắng (và "Vắng → huỷ bài") đứng cạnh nút Lưu, màu vàng. Huỷ điểm màu đỏ ở ⋯ trên đầu hộp như nay. ⋯ giữ đủ lựa chọn | L4 | N410 (nút nổi dưới ô) | |
| Admin xoá được từng kỹ năng của một lượt MT, không chỉ cả lượt | L4 câu 3 | Đợt 34 XM-2 (đổi quyền) | #3526 |
| Danh sách Học Viên lọc bằng ô tích; bảng lớp chỉ thông tin cơ bản | câu 22 | U03 phần cột (chờ chủ SP xem khung) | |

## 2. SOS, Case, chuyển lớp, duyệt

| Luật mới | Lời gốc | Thay luật cũ | Vào main |
|---|---|---|---|
| GVCN chọn kỹ năng nào cần Case rồi GV bộ môn mới có việc. Thiếu 0.5 vẫn tích sẵn; bỏ thì ghi lý do và Head duyệt | L1, câu 9 | N434 (Case sinh ngay, không đợi GVCN) | |
| Bỏ hết kỹ năng: chỉ đóng Case, bước nào còn tích vẫn làm. Bỏ kỹ năng và bỏ bước chung MỘT thẻ duyệt, đi song song, không giữ việc còn lại. Còn bước nào tích thì nút vẫn là "Mở tuyến" | câu 10 | khung v74 ③ (nút "Gửi Head duyệt") | |
| GVCN chưa chọn thì khoảng 2 ngày máy tự mở theo ô tích sẵn | câu 11 | giữ cách đang chạy (hết ngày hôm sau) | |
| Tuyến SOS ở Đang theo dõi tới khi hết bước VÀ hết Case. Việc chính không có nút Hoàn thành. Chỉ còn Case thì không hạn, không đỏ. Mở Case kéo xuống luôn thấy tuyến | 5a, câu 13 | N91, N284 ④, N86, N273 (hoàn thành việc chính) · Đợt 33c (ẩn sau 7 ngày) · N325 (việc chính 7 ngày) · N87 (Case không là khối trong tuyến) | |
| MT mới còn SOS: không đẻ Case mới, nối Case đang mở, nội dung giữ nguyên. PA quy chế CÙNG loại thì GV chỉ bấm Xác nhận, cạnh đó "Đổi phương án". Đổi loại thì ba ô như nay | 5b | N331, N341 (chỉ ca cùng loại) | |
| TVV không đợi PA: việc Trao đổi với PH hiện ngay khi tuyến mở. GV chọn xong PA mọi kỹ năng thì TVV nhận MỘT tin, không sinh việc gọi lần hai | câu 12 | L1 "GVBM chọn PA rồi TVV gọi", khung v74 ③ | |
| Việc của TVV và của người họp vẫn thấy khung Case và phương án như cũ | 5c | không đổi | |
| Trang Duyệt: một khung chung cho mọi loại thẻ, gọn, tách rõ từng trường | 5d | khung thẻ cũ | |
| Loại PA "Học Tutor" tên mới "Kèm 1-1 với GV". Bỏ quản lý, đánh giá tutor | câu 1, N472 | N54, N56 ⑥ ⑦, N339 (dòng tutor, số buổi, người dạy ở Kết quả) | #3527 |
| Chuyển lớp, đổi GV: CÓ tích "Tạo bàn giao" mới sinh việc bàn giao. Không tích thì Case, PA sang GV mới đúng ngày vào lớp | câu 8 | N140 phần chuyển lớp; N219, N465 phần "ở lại GV cũ tới kỳ cuối" khi không tích | |

## 3. Mô tả Case, Kết quả PA

| Luật mới | Lời gốc | Thay luật cũ | Vào main |
|---|---|---|---|
| Nhãn mẫu điền sẵn, xoá hay viết lại đều được, nhưng chỉ có nhãn thì không lưu. "Lưu không" = bỏ nhãn đi còn dưới 8 ký tự | 4 | dòng mẫu cũ (`khung.js` v74) | |
| Mô tả Case: "Phần cần cải thiện", "Nguyên nhân", "Ví dụ" | 4c | mẫu cũ | |
| Kết quả từng kỳ: "Tiến bộ", "Vấn đề tồn đọng" · các dòng Bài / dạng bài + kết quả, thêm được nhiều dòng · Quyết định bắt buộc chọn, KHÔNG chọn sẵn: Giữ nguyên (thêm ô Hướng cải thiện, không bắt buộc) hoặc Điều chỉnh (lựa chọn thêm + lý do) | 4a | OV-12e (Giữ nguyên chọn sẵn) | |
| Kết quả cuối: cùng khung, chọn sẵn "Kết thúc Case". Lối kia là "Tiếp tục theo dõi": sửa Mô tả, chọn PA mới, vẫn Case đó. Không còn ô "Lưu xong thì hoàn thành Case" | 4b | N56 ⑤ · GD-20d · mục 9.3 ("Kéo dài theo dõi" đã bỏ) · T63, K3-12 (lần cuối không có quyết định) · `cases.ts:965` cho lần cuối | |
| PA đang chạy cũng ghi một tháng một lần. Lần đang nợ vẫn phải ghi, hạn cũ giữ; kỳ SAU đó mới tính 4 tuần | câu 7 | N469 phần "PA đang chạy giữ" | #3529 |

## 4. Vi phạm

| Luật mới | Lời gốc | Thay luật cũ | Vào main |
|---|---|---|---|
| Một loại vi phạm, bỏ "Chỉ nhắc nhở" | 7b, câu 14 | N301 (loại nhắc nhở), chữ "nhắc nhở" ở N384 | #3527 |
| Bấm vi phạm nào, kể cả trong lịch sử, cũng ra khung có nút chính "Xử lý". Trừ vi phạm đã xoá và lộ trình cũ. **[N494 SỬA:** nút nằm ngay ở dòng: đã ghi nhận có Xử lý; máy rút, đã thu hồi, đã xoá có Khôi phục; đã xử lý, Không xử lý, lộ trình cũ thì không nút, bấm dòng vẫn mở**]** | 7b | N450 (trừ nhắc nhở, chỉ khi đã ghi nhận) | |
| GV ghi vi phạm có ô ĐỀ XUẤT nâng bậc: chỉ là gợi ý, mặc định tắt, không sinh việc, không ép GVCN | 7c | không trái N230 | |
| TVV nhận tin khi HV có vi phạm mới; chỉ thành việc khi GVCN đã xử lý (nâng hay không nâng) | 7c, L4 mục 4 | thêm mới | |
| BỎ việc TVV nhắc nhở sau 3 ngày, cho mọi trường hợp. GV muốn PH biết thì nói GVCN xử lý bằng "Không nâng bậc VP" | L4 mục 4 | câu 16 · N301, N325 phần sinh việc nhắc nhở | #3527 |
| "Không nâng" đổi chữ thành "Không nâng bậc VP". Vẫn cần lý do và Head duyệt | 7d, câu 15 | chỉ đổi chữ; GIỮ N5, N125, N278 | #3527 |
| Vẽ lại phần Vi phạm ở Hồ sơ Lớp cho rõ trường, rõ tầng | 7a | bố cục cũ | |

## 5. Hồ sơ HV

| Luật mới | Lời gốc | Thay luật cũ | Vào main |
|---|---|---|---|
| Đầu hồ sơ theo Cách 1, thêm vạch mờ chia nhóm: Điểm · SOS và PA · Ý thức. Hàng người: TVV trước, tách tầng, rồi GV đủ kỹ năng | 6a, 6b, câu 17 | N379 | |
| Khối "Công việc": GV, TVV chỉ thấy việc mình. GVCN thấy hết, việc của mình đứng đầu, rồi GV bộ môn, rồi TVV. Lãnh đạo thấy hết | 6c, câu 18 | N354, N373 ⑤ · N473 (việc PH của TVV nay đọc ở Hành trình, tuyến, tab SOS) | |
| Nút quay lại ở Hồ sơ HV luôn về Hồ sơ Lớp. GV lớp cũ thì về lớp MÌNH dạy | 6d | K4, B9 (ngoại lệ riêng trang này) | |
| Hai tab "Ý thức - Vi phạm" và "Tình hình học tập - SOS" | 6e | N115, N116, N280, N289 (phần khung tab) | |
| Chuyển lớp cùng lộ trình hiện ở đầu hồ sơ; bấm ra đủ phiếu bàn giao, không bàn giao thì ra phiếu chuyển lớp | 6f | thêm mới | |
| Tab "Hành trình": một lộ trình một dòng thời gian. Một tuyến một mốc, tuyến đang chạy có mốc ngay. Bấm mốc ra khung việc hoặc phiếu MT | 6g, Ngoài lề | N454 | |
| Bỏ trang riêng Hồ sơ MT, bấm "MT 3" thì phiếu mở tại chỗ. Bấm số điểm môn mình thì sửa ngay | câu 2, câu 3 | trang Hồ sơ MT | |

## 6. Hồ sơ Lớp

| Luật mới | Lời gốc | Thay luật cũ | Vào main |
|---|---|---|---|
| Khối "Công việc" riêng, gập sẵn: mọi đầu việc của lớp, kể cả chuyển lớp, việc tay. Của bạn trước, rồi theo cây hạng mục mục 1, mỗi dòng ghi người làm, hạn sớm trước. GVCN và lãnh đạo thấy cả lớp; GV bộ môn chỉ thấy việc mình. **Bản xem nhanh ở đầu:** GVCN có tầng (việc của mình, GV bộ môn, TVV); lãnh đạo là một loạt việc, hạn gần nhất trước; "Xem thêm" xuống cả khung Công việc | 8d, 6c, câu 18, Ngoài lề, L4 mục 5 | P11 VIEC-DUNG-VAI (phần GVCN) | |
| Bấm việc nào khung việc mở ngay tại Hồ sơ Lớp | 8a | chỗ còn đưa sang trang Công việc | |
| Nút "Chấm Test" sang trang Test đúng lớp, đúng tuần. Hồ sơ Lớp chỉ sửa điểm đã có | 8d, câu 3 | hộp chấm tại Hồ sơ Lớp | |
| Mock Test xếp theo từng HV, mở HV ra thấy các MT cũ | 12 | PR-OV3a, PR-DL (tab theo đợt) · khung v74 ⑧ | |
| Bốn cách xem HV theo thứ tự: Tổng hợp · Tiến độ trên lớp · Test · Kết quả đầu ra LT Normal | 8b | U03 phần thứ tự | |
| Đầu Hồ sơ Lớp cùng họ với đầu Hồ sơ HV | 8c | khung cũ | |

## 7. Phân tích

| Luật mới | Lời gốc | Thay luật cũ | Vào main |
|---|---|---|---|
| Phân tích lớp: kỹ năng nào yếu, yếu thế nào, vấn đề gặp nhiều nhất, phương án có hiệu quả không | 8e | tab Phân tích lớp nay | |
| Bảng dưới phần SOS ở Phân tích: tổng hợp kỹ năng và hiệu quả phương án của chi nhánh, toàn hệ thống. BPXL không thấy phần Case, PA (N218 GIỮ) | 9 | thêm mới | |
| Hiệu quả PA đo bằng điểm MT sau ("x / y HV tăng điểm · z đạt kỳ vọng"), không bằng mức GV chấm | PTA quyết từ 8e | Hợp đồng số liệu, "Tỷ lệ có cải thiện" (chỉ cho hai bảng này) | |

## 8. Hạn

**Đã vào main 26/12: #3540 (Đợt 35c).** "Tối thiểu 4 ngày" = ngày sinh + 4: mở thứ Năm thì hạn thứ Hai tuần sau.

Chỉ việc sinh từ ngày lên bản theo hạn mới, việc đang mở giữ hạn cũ (N325). Kết quả họp, GVCN gặp HV, việc chính, Chọn bước, Thêm PA đang được tính lại mỗi lần đọc: mã phải ghi mốc ngày, nếu không việc cũ và số đúng hạn cũ đổi theo.

| Việc | Hạn mới | Lời gốc | Thay luật cũ |
|---|---|---|---|
| Trao đổi với PH về SOS | Chủ nhật tuần mở tuyến, tối thiểu 4 ngày | câu 12 | N91 phần TVV |
| Kết quả họp SOS (GĐCN, CX) | Chủ nhật tuần sau tuần mở tuyến | 5c | PR-63 |
| Việc chính SOS | theo bước muộn nhất | 5a, 5c | N325 phần 7 ngày |
| Bàn giao, TVV báo chuyển lớp | Chủ nhật tuần trước khi vào lớp mới, tối thiểu 3 ngày. Đổi GV ngay: Chủ nhật tuần đó, tối thiểu 3 ngày | câu 8 | N333 (thêm mức tối thiểu) |
| Mô tả Case, chọn hoặc xác nhận PA, GVCN gặp HV | Chủ nhật tuần mở tuyến, tối thiểu 4 ngày, mọi mức SOS | câu 12, L4 câu 1 | chủ SP 08/10, OV-12c, N91 |
| Trao đổi với PH về Test, sau họp, tình hình học tập; Case lớp thường, Case GV tự tạo | Chủ nhật tuần đó, tối thiểu 4 ngày, tính từ ngày sinh việc | câu 12, L4 câu 1 | |
| Giữ nguyên | Xếp lịch họp: Chủ nhật, tối thiểu 3 ngày (N430) · Chọn bước: hết ngày hôm sau · Xử lý vi phạm, TVV báo PH vi phạm, Head duyệt: 3 ngày (N325) · Họp vi phạm: hạn riêng như nay · Kết quả PA: thứ Năm tuần sau mốc 4 tuần (N469) | | |

## 9. Giữ nguyên, đừng sửa nhầm

N5, N125, N278 (Không nâng: lý do + Head) · N430 · N246 (đủ 3 vi phạm / 2 tuần thì phải xử lý) · N146 (Thư WL) · N302, N451 · N384 phần "ghi thêm khi lần xử lý chưa xong thì vào lần đó, tối đa 8 mục" · N304, N203 (lộ trình cũ chỉ xem) · N312 (họp chỉ ghi kết quả, không thêm nút, không thêm điều kiện) · N57, N63 ⑤, N218 (BPXL không thấy Case, PA, Ý thức) · N412 (ghi chú chỉ TVV thấy) · N226 ④ (việc tự giao không lộ, cả ở số đếm) · N364 (có Mô tả mới chọn PA) · N8 · N374, N409 (làm riêng từng HV, dòng gộp "n HV") · N46, N81 · N475 · N476 (bài lớp đã kết thúc vẫn là việc chấm, nay tới hết 30 ngày) · Tuần nghỉ Tết: không làm (lời chủ SP 06/11).
Chủ SP giữ ở L4: N367, N390, N401 ⑦ (hộp Giao việc chờ 5 giây) · N280 ②, N223 (chỉ gộp cùng một loại việc; việc gọi PH không gộp).

Chủ SP bỏ hẳn ở L4, đừng đề xuất lại: ô lọc "Lâu chưa trao đổi" và mọi kiểu nhắc gọi PH ("có việc thì mới gọi, không thì thôi") · gợi ý thi sớm · nút Nhắc · việc 7 ngày trước ngày thi · việc TVV nhắc nhở sau 3 ngày.

Chủ SP chọn thêm ở L4: phân công GV ở chỗ còn trống thì chọn là lưu, có Hoàn tác; đổi người đang dạy vẫn hỏi ngày và ô tích bàn giao (#3532) · Chốt cuối khoá chỉ chốt HV được tích (`CuoiKhoaLop.tsx`, chú thích "Nâng cấp (c)") (#3526).

## 10. PTA tự quyết khi vẽ và khi làm

**SOS, Case**
- MT kế: kỹ năng ĐẠT thì có Kết quả cuối ngay, chọn sẵn Kết thúc Case. Kỹ năng dưới kỳ vọng chờ tuyến mở rồi có đúng MỘT việc, một khung: điểm mới, nhận xét kỳ, nút "Xác nhận, chạy tiếp tới MT kế", chữ "Đổi PA" (136 Case của 83 HV đang ở chỗ này).
- Kỹ năng đang chạy PA không có ô tích ở hộp của GVCN; chỉ GV giữ Case kết thúc.
- Hai mốc khác nhau: "phối hợp xong" (hết bước) và "tuyến đóng" (hết cả Case).
- Đang theo dõi: "Đang phối hợp" mở sẵn, "Chỉ còn Case · n" gập (282 / 439 tuyến), số trên tab không đếm phần gập; Head, GĐCN gộp theo lớp. Việc chính SOS không nằm trong danh sách việc của GVCN.
- SOS 3 xếp trước trong cùng ngày hạn, có nhãn.
- "Tiếp tục theo dõi" bắt chọn PA mới, một lần lưu một giao dịch. Case còn PA khác đang chạy thì chưa hỏi kết thúc. PA cùng loại thì kéo dài đúng PA đó. Kỳ thường mức chưa tốt không chọn sẵn quyết định.
- Bỏ kỹ năng đang chờ Head: TVV thấy "chờ Head duyệt bỏ". Head từ chối thì việc sinh hôm đó, hạn tính từ hôm đó.
- Kèm 1-1: mặc định GV giữ Case, đổi được ở khung chọn PA (571 trùng, 47 khác, 120 trống).
- Xin xoá Case, PA có thêm ô lý do.
- HV Tạm dừng: ẩn cả tuyến, đồng hồ dừng; quay lại thì hiện lại, hạn đếm từ ngày quay lại. Nghỉ hẳn thì không sinh việc mới.
- GĐCN, CX thấy "Chưa có giờ họp" khi BPXL chưa ghi; không bắt ghi giờ (N312).

**Chuyển lớp**
- Không tích bàn giao: GV mới có một tin "Nhận Case · n HV" và dòng "Nhận từ [GV cũ]" trong Case. Kỳ dở ghi "Chuyển lớp", không tính thiếu cho ai. Lần đang nợ tính trễ cho GV cũ và thôi đòi. GV mới đếm kỳ mới từ tuần nhận.
- Có tích mà GV cũ quá hạn: Case vẫn sang đúng ngày, việc bàn giao ở lại GV cũ, đỏ, ghi bù được. Bỏ kiểu treo (26 Case).
- Lớp mới chưa có ai nhận môn đó: giữ N465 (chủ SP 25/12 "Ở lại GV cũ"), Case ở GV cũ tới khi lớp mới có GV môn đó; lớp có GVCN mà thiếu GV môn thì GVCN nhận, như đang chạy. GVCN lớp mới thấy "Chờ phân công GV".
- Chuyển lớp hiện ở cả hai lớp.

**Kết quả PA, Mô tả**
- "Bài / dạng bài" gõ tự do, gợi ý chữ đã gõ cùng kỹ năng, không bắt buộc. Không thêm danh mục ở Quản trị. Phân tích dùng năm nhóm nguyên nhân đang có.
- Nhãn mẫu ở ô nhận xét MT chỉ chèn khi bấm vào ô trống VÀ điểm dưới kỳ vọng. Chỉ có nhãn = chưa nhận xét.

**Vi phạm**
- Việc TVV nhắc nhở (loại cũ) đang mở thì chạy nốt, không sinh thêm. 53 nhắc nhở cũ giữ nguyên trong Lịch sử, không HV nào đổi bậc.
- "Chỉ ghi nhận" và "Không nâng bậc VP" giữ cả hai, mỗi nút một dòng hệ quả ngắn. Đủ 3 / 2 thì ẩn Chỉ ghi nhận.
- Vi phạm đã xử lý, bấm Xử lý thì mở lại lần cũ.

**Hồ sơ HV, Hồ sơ Lớp**
- Hành trình là tab đứng cuối. Giai đoạn mới ở trên; test đứng đầu giai đoạn, SOS và Case nằm dưới test sinh ra nó ("SOS 2 · MT3"). Việc tay gắn HV vào "Việc khác · n" ngay từ lúc tạo, chấm rỗng, chỉ người liên quan và quản lý thấy. BPXL chỉ thấy "SOS 2".
- Việc đã xong ở Hồ sơ Lớp giữ 4 tuần; ở Hồ sơ HV xem qua Hành trình.
- Thẻ duyệt của Head là dòng trong Của bạn, mở khung duyệt tại chỗ; vai khác chỉ thấy "Chờ Head duyệt".
- CX thấy việc mình, SOS, Ý thức, PH; không bốn mục Case. Lead TVV thấy việc mình và TVV trong nhóm. Admin giữ ô và tab Ý thức, chỉ xem.
- Khung việc có dòng "Việc khác với HV này · n" (chủ SP sửa tên ở L4); mỗi việc vẫn đóng riêng, không gộp.
- Đầu Hồ sơ Lớp không có lịch học (web chưa giữ thứ, giờ). "Kết quả đầu ra LT Normal" là khối đang có. "Test" ở 8b và "Mock test" ở mục 12 là một.

**Test**
- Khối "Chưa chấm đủ" ở đầu trang Test và Tổng quan cho Head, GĐCN, Admin: chỉ đếm bài đã qua tuần thi, không lặp ở "Người quá hạn". Head cũng đang dạy: đầu Test có số "Của bạn n". Số trên nút bằng số thấy khi bấm sang.
- Ô đổi chi nhánh mặc định cả hai, ghi số còn từng nơi (13 / 41 GV). Hai mã lớp xếp hai hàng.
- Danh sách Học Viên nhớ loại lớp chọn cuối; nút chọn ghi "Lớp thường · 2 quá hạn" (23 / 46 GV dạy cả hai loại).

## 11. Phải sửa ở khung v74 trước khi vẽ v75

`y/1-cham-test.js:26-34` (đã bỏ cột môn khác) · `y/3-sos.js:23, 29, 102, 123` (TVV chờ PA) · `y/3-sos.js:87` (việc chính nằm trong việc của GVCN) · `khung.js:89-96` (nhãn mẫu cũ) · `y/2-ket-qua.js` (ô "Lưu xong thì hoàn thành Case") · màn ⑧ (Mock Test theo đợt) · thêm màn Danh sách Học Viên ô tích và bảng lớp cơ bản · thêm bảng loại việc × nơi hiện (Ngoài lề).
