# T2 · Mô tả Case, Kết quả PA mỗi tháng, Kết quả cuối (mục 4) và các câu cũ về PA

> Ghi chép đọc mã và đếm, 25/12 tối. Trái `../luat-moi.md` thì `luat-moi.md` thắng. Đã bị thay: câu T2-1, T2-2, T2-3 đã trả lời (câu 1, 7, 8); tên PA là "Kèm 1-1 với GV"; không làm danh mục dạng bài ở Quản trị.

Chỉ đọc, 25/12/2026. Mã đọc ở main `844d79f58`. Số đếm trên bản chép 25/12 01:47 (tức trước khi Đợt 33 vào main). Không có phép kiểm nào được chạy.
"Web" = bản 4cf93f54b; "main" = đã gộp, chưa lên web.

## 1. Đang chạy thế nào

**Kết quả PA** · `web/src/modules/cases/CapNhatTuan.tsx`
- Thứ tự nay: Tiến triển 5 mức → Nhận xét → Số buổi / Người dạy, dòng Tutor → HV vắng, xếp bù → Quyết định → ô tick "Lưu xong thì hoàn thành Case" → Ghi ngày.
- Web CHƯA có mẫu điền sẵn. Ô Nhận xét chỉ có chữ mờ `GOI_Y_KET_QUA_PA` (`shared/domain/sosV4.ts:27`). "Mẫu như bây giờ" trong lời 4 là mẫu của mockup v74 (`thiet-ke/v74/khung.js:89` nhãn, `:98` cách ô chạy).
- Quyết định: trên là Giữ nguyên (chọn sẵn) · Điều chỉnh · Kết thúc PA; trong Điều chỉnh là Sửa PA này · Thay PA · Xin hỗ trợ Head (`sosV4.ts:80`, `:89`). PA quy chế không có Thay và Kết thúc (Head vượt được Thay, có hỏi lại: `cases.ts:4549–4557`).
- Lý do bắt buộc với Điều chỉnh, Thay (`shared/domain/cases.ts:1093`, máy chủ `cases.ts:4601`) và Xin hỗ trợ Head (`:4605`). Sửa PA này, Thay PA không chờ duyệt; Xin hỗ trợ Head tạo thẻ duyệt.

**Máy chủ** · `server/src/cases/cases.ts`
- `:4500` mức phải thuộc 5 mức. `:4512` nhận xét ≥ 8 ký tự. Mẫu chỉ còn nhãn dài hơn 8 ký tự nên hôm nay sẽ LỌT.
- Cột có sẵn ở `case_followups`: `note`, `remaining_issue`, `decision_note`, `next_step`. Chưa có cột / bảng nào cho "bài / dạng bài".

**Kết quả cuối**
- Lần cuối do máy tính từ mốc (`laLanGhiCuoi`, `sosV4.ts:65`), không có khối Quyết định (`:81`).
- Ô tick chỉ hiện khi đây là PA cuối còn chạy; bật sẵn chỉ khi "Tiến bộ rõ" (`shared/domain/quyCheCase.ts:61`). Tick thì hỏi thêm 4 mức Case và Kết luận. Lưu là HAI lời gọi (`CapNhatTuan.tsx:417–418`): lời thứ hai hỏng thì PA đã khép mà Case còn mở.
- `closeCaseOutcome` (`cases.ts:230`): cần mức Case (`:247`), kết luận ≥ 8 ký tự trừ "Tiến bộ rõ"; còn PA khác thì hỏi rồi khép; không cần duyệt; Head được báo. Mở lại được (`moLaiCase` `:387`).

**Mô tả Case**
- Một ô chữ + hàng chip nhóm nguyên nhân (`CasePanel.tsx:705–765`). Case từ MT: mô tả đi theo nhận xét MT của đúng kỹ năng cho tới khi có người sửa riêng (`server/src/cases/nguyenNhanO.ts`, N8).
- Nhóm nguyên nhân có danh mục theo kỹ năng, Quản trị sửa được (`shared/domain/cases.ts:352`). Không có danh mục DẠNG BÀI ở đâu trong mã (đã tìm "dạng bài", "dangBai", "Matching": chỉ có ở dữ liệu mẫu và chữ mờ).

**Kỳ ghi:** web 2 tuần. Main (33b, #3510): PA mới 4 tuần, kỳ cuối dưới nửa kỳ thì gộp vào Kết quả cuối; PA đang chạy giữ 2 tuần (`shared/domain/kyPa.ts`).
**Tutor:** main đã gỡ trang, vai, quyền (33a, #3511); còn loại PA Tutor, ô Người dạy, dòng buổi tutor trong form.

### Mọi chỗ đọc 5 mức tiến triển
- **Phân tích:** `server/src/cases/effectiveness.ts:34–45` (hai mức đầu là có cải thiện, hai mức sau là không, "Chưa đủ dữ liệu" bỏ ngoài), dùng lại ở `phanTich/hieuQuaPa.ts`, bảng vấn đề lớp / chi nhánh (`effectiveness.ts:421, 432`), cột PA hiệu quả của GV.
- **Hồ sơ HV:** `students/profile.ts:213, 351, 372`; `students/hanhTrinh.ts:160`; `shared/domain/hanhTrinh.ts:188`.
- **Hồ sơ Lớp:** `classes/canHoTro.ts:35`, `classes/chuDaGhi.ts:83`, `classes/hocVienSos.ts:84`; web `BangDiemLopThuong.tsx:585`, `BangHoSoLop.tsx:586`, `BangSos.tsx`, `MoRongSos.tsx`.
- **Case:** `CasePanel.tsx`, `ThaoTacCase.tsx:186`, `QuickReport.tsx:667`, `BangLuotPanel.tsx:543`; máy chủ `gvCuDongCase` / `mucCaseTuKetQuaPa` (`cases.ts:~5566`), `fasttrack/attempts.ts:1926`.
- **Duyệt:** thẻ của Head có dòng "Kết quả tuần: {mức}" (`duyet/loaiYeuCau.ts:397`).
- **Luật theo mức:** mức kém thì không khép suông (`shared/domain/cases.ts:965, 1007, 1085`).
- Các chữ `outcome` ở thi thật, điểm lớp thường là chuyện khác, đã loại.

## 2. Luật vướng

| Mã | Ý ngắn | Trái thế nào | Lời mới đủ thay chưa |
|---|---|---|---|
| N56 ⑤ | Hoàn thành Case phải ghi kết luận, trừ "Tiến bộ rõ" | 4b bỏ bước hoàn thành riêng; chữ của Kết quả cuối là kết luận | Đủ |
| GD-20d (`quyCheCase.ts:61`) | Hoàn thành Case bật sẵn chỉ khi Tiến bộ rõ | 4b: kết thúc Case luôn là mặc định | Đủ |
| RULE cũ `shared/domain/cases.ts:965` | Kết quả chưa tốt bắt buộc đi tiếp | 4b: mặc định kết thúc bất kể mức | Đủ cho Kết quả cuối; kỳ thường giữ |
| Mục 9.3 (`cases.ts:252`) | "Kéo dài theo dõi" đã bỏ, máy chủ từ chối | 4b mở lại bằng "Tiếp tục theo dõi" | Đủ |
| T63, K3-12 (`sosV4.ts:81`) | Lần cuối không có Quyết định | 4b có Quyết định ở lần cuối | Đủ |
| OV-12e, N273 c18 | Giữ nguyên chọn sẵn; ba nút trên | 4a "bắt buộc phải chọn" | Đủ: không chọn sẵn ở kỳ thường |
| N321 | Máy không điền sẵn NỘI DUNG PA | 4 điền sẵn nhãn ở Mô tả, Kết quả | Không trái: chỉ là nhãn; ô Nội dung PA vẫn trống |
| N364 | Có Mô tả mới chọn PA | Mô tả chỉ có nhãn không được coi là có | Giữ, siết thêm phép kiểm |
| N8 | Nhận xét MT thành Mô tả Case | Nhãn mẫu phải giống nhau ở hai nơi | Giữ |
| N54, N56 ⑥ ⑦, N339 | Dòng Tutor, số buổi, người dạy ở Kết quả | A7, 4a: bỏ | Đủ cho phần ô; chưa rõ cho LOẠI PA (câu T2-1) |
| N17, N107, N163 | Không đạt kỳ vọng sinh PA Tutor n buổi | Tuỳ T2-1 | Chưa |
| N131 ①, N151, N469 | Kỳ 2 tuần, nay 4 tuần cho PA mới | PA đang chạy chưa nói | Chưa (T2-2) |
| N140, N71 | HV chuyển lớp: GV cũ giữ Case tới kỳ cuối | Kỳ dài gấp đôi nên giữ lâu gấp đôi | Chưa (T2-3) **[ĐÃ THAY: câu 8]** |

Không trái: N138 (không trần chữ), N332 / N374 (mỗi HV, mỗi kỹ năng một lần ghi), N409, N90, K5, K8.

## 3. Phương án đủ để vẽ

### 3.1 Ô mẫu, dùng chung cho Mô tả Case, nhận xét MT dưới kỳ vọng, Kết quả PA
- Nhãn chữ đậm có sẵn, con trỏ đứng sau nhãn đầu, sau mỗi nhãn một ví dụ mờ biến mất khi gõ.
- **Mô tả Case:** `Phần cần cải thiện:` · `Nguyên nhân:` · `Ví dụ:`
- **Kết quả PA (kỳ thường và cuối):** `Tiến bộ:` · `Vấn đề tồn đọng:`
- Trạng thái: chỉ có nhãn (Lưu tắt, không báo đỏ) · đã viết một dòng (Lưu bật) · xoá hết nhãn viết tự do (Lưu bật khi đủ 8 ký tự) · xoá trắng (Lưu tắt, có nút chữ "Lấy lại mẫu") · chữ cũ trước đây (hiện nguyên, không chèn mẫu).
- Khi lưu, nhãn không có chữ theo sau tự bỏ.

### 3.2 Kết quả một tháng, từ trên xuống
1. **Đầu panel** như khung v74: HV, kỹ năng, PA, khoảng kỳ, hạn, điểm MT gần nhất.
2. **Tiến triển \*** một hàng 5 nút như nay.
3. **Nhận xét \*** ô mẫu 2 dòng.
4. **Bài đã làm**: bảng nhỏ, mở sẵn một dòng trống. Mỗi dòng: `Bài / dạng bài` (gõ là lọc danh mục của kỹ năng, không có thì giữ chữ vừa gõ) · `Kết quả` (gõ `7/10`, `6.0` hay chữ) · ✕. Gõ dòng cuối thì tự thêm dòng trống. Dòng trống tự bỏ khi lưu. Có "Bài trên lớp" cùng kỹ năng nhập trong kỳ thì hiện "Lấy từ bài trên lớp · 3", bấm mới thêm.
5. **Quyết định \***: hai nút `Giữ nguyên` · `Điều chỉnh`, CHƯA chọn sẵn, luôn hiện (v74 đang gập sau chữ "Đổi": bỏ).
   - Giữ nguyên → một ô `Hướng cải thiện`, không bắt buộc.
   - Điều chỉnh → như nay: Sửa PA này · Thay PA · Xin hỗ trợ Head, kèm Lý do \*. PA GV tự thêm có thêm "Kết thúc PA" ở đây. PA quy chế: như nay.
6. **Ghi ngày** một dòng "ghi 14/01/27 · Đổi". HV vắng, xếp bù giữ như nay.
7. **Chân:** Lưu nháp · Lưu. Thiếu gì thì ghi tên phần thiếu cạnh nút. Lưu xong: "✓ Đã lưu · Hoàn tác", mọi ô vẫn còn và sửa được.

### 3.3 Kết quả cuối
- Giống 3.2 mục 1–4, 6, 7. Quyết định khác:
  - `Kết thúc Case` **chọn sẵn** · `Tiếp tục theo dõi`. Bỏ ô tick, bỏ 4 mức Case, bỏ ô Kết luận. Mức Case lấy từ Tiến triển (Chưa đủ dữ liệu → Không tiến bộ), kết luận lấy từ Nhận xét.
  - `Tiếp tục theo dõi` → ngay dưới mở hai khối: **Mô tả Case** (chữ đang có, sửa tại chỗ; để nguyên cũng được) và **Chọn PA \*** (đúng khung chọn PA nay: loại, Nội dung \*, Bắt đầu \*). PA vừa xong điền sẵn loại, không điền nội dung. Nút đổi thành "Lưu và chạy PA mới".
  - Vẫn là Case đó, số lần ghi nối tiếp; bản Mô tả và PA cũ nằm ở Lịch sử.
- **Case còn PA khác đang chạy** (54 Case): không hỏi Quyết định, lưu là khép riêng PA này, dưới nút ghi "Còn PA Tự học đang chạy". PA khép sau cùng mới hỏi.
- **MT kế đã chốt mà kỹ năng này lại dưới kỳ vọng:** chọn sẵn đổi thành `Tiếp tục theo dõi` (khớp 5b, không để SOS mới mất Case).
- Người ghi không có quyền đóng Case: không hiện hai nút; PA khép, việc còn lại về GV phụ trách.
- **Màn đã lưu:** "✓ Case xong · Tiến bộ một phần · 14/01/27 · Hoàn tác"; sau thời hạn hoàn tác là "Mở lại Case".

### 3.4 Mô tả Case
- Hàng chip **Nguyên nhân \*** ngay trên ô chữ. Chọn chip thì máy điền tên nhóm vào dòng `Nguyên nhân:` nếu dòng đó đang trống hoặc còn đúng chữ máy điền; GV viết chi tiết vào sau. Đổi chip không đè chữ GV gõ.
- Case đã có Mô tả: hiện như chữ thường, bấm là sửa.

### 3.5 Lưu ở đâu
| Phần | Chỗ lưu |
|---|---|
| Tiến bộ, Vấn đề tồn đọng | `note`, một khối chữ (vì cho phép xoá nhãn viết tự do nên không tách cột) |
| Hướng cải thiện | `decision_note` khi Giữ nguyên. Cột này nay gần như luôn trống ở loại đó (2 / 943 dòng), màn Lịch sử đã hiện, đổi nhãn "Ghi chú" thành "Hướng cải thiện" (`CasePanel.tsx:~1585`, `cases.ts:5040`) |
| Bài đã làm | Bảng mới: lần ghi, thứ tự, mã dạng bài (trống nếu gõ tự do), tên, số đúng, tổng, chữ kết quả. `7/10` thì tách số để đếm; còn lại giữ chữ |
| Danh mục dạng bài | Thêm một mục trong cấu hình Case & SOS của Quản trị, cùng cách với nhóm nguyên nhân (ẩn được, đổi tên không mất lịch sử) **[ĐÃ THAY: không làm, gõ tự do có gợi ý]** |
| Tiếp tục theo dõi | MỘT lời gọi, một giao dịch: khép PA cũ + sửa Mô tả + mở PA mới. Kết thúc Case cũng gộp một lời gọi |

## 4. Từng vai

| Vai | Thấy và làm |
|---|---|
| GV L R W, GV Speaking | Một việc mỗi HV mỗi kỹ năng mỗi tháng; đủ form. Bớt ô tutor, ô tick, 4 mức, Kết luận; thêm Bài đã làm và phải chọn Quyết định. Đường nhanh nhất: 1 mức + 1 dòng chữ + 1 quyết định + Lưu |
| GVCN | Đọc được Case mọi kỹ năng của lớp; chỉ ghi khi mình là người phụ trách, hoặc PA Bổ trợ |
| TVV | Chỉ đọc: mức, Tiến bộ, Vấn đề tồn đọng, Bài đã làm, Hướng cải thiện để nói với PH |
| Head | Làm thay được; nhận thẻ khi Xin hỗ trợ; được báo khi GV kết thúc Case, tin nên kèm mức (63 / 192 Case từng đóng với kết quả gần nhất là không tiến bộ hoặc chưa rõ) |
| GĐCN | Chỉ đọc, xem tổng hợp ở Phân tích |
| Admin, BPXL, CX | Không đổi |
| QT | Sửa danh mục dạng bài, nhóm nguyên nhân **[ĐÃ THAY: không có]** |

## 5. Lỗ hổng và cách bịt

1. **Mẫu trống lọt máy chủ.** Một hàm chung ở `shared/`: bỏ định dạng, bỏ dòng chỉ có nhãn, đếm phần còn lại ≥ 8. Gọi ở mọi đường ghi: kết quả `:4512`, sửa kết quả `:5374`, nhập bù `:2247`, ghi nhanh `:2386`, tạo Case `:732`, sửa Case `:1603`, xác nhận Case, Speaking chấm chéo `:1713`, nhận xét MT. Nháp thì KHÔNG chặn.
2. **Nhận xét MT chỉ có nhãn tự thành Mô tả Case** rồi mở khoá chọn PA. Bịt ở `nguyenNhanO.ts` cùng hàm trên: coi như chưa nhận xét, ô vẫn viền vàng.
3. **"Tiếp tục theo dõi" mà chưa chọn PA thì Case treo.** Hiện có 71 Case mở mà mọi PA đã xong, việc "Hoàn thành Case" không có hạn (`sosV4.ts`, `viecTiepCuaCase`). Bịt: bắt chọn PA mới lưu được lựa chọn này (như Thay PA nay); chưa quyết thì Lưu nháp. 71 Case cũ: mở ra hiện đúng hai nút Kết thúc Case / Tiếp tục theo dõi, máy không tự đóng.
4. **Đóng Case nửa chừng** vì hai lời gọi. Gộp một giao dịch, một Hoàn tác trả lại cả ba (PA, Mô tả, Case).
5. **Mặc định Kết thúc Case đúng lúc SOS mới vừa tới.** Đổi mặc định như 3.3; máy chủ kiểm lại lúc lưu (MT chốt trong khi GV đang gõ thì hỏi lại, giữ chữ).
6. **Sửa mức sau khi Case đã đóng:** sửa Tiến triển ở lần cuối thì mức Case đi theo; nếu không hai nơi nói hai kiểu.
7. **Trang web cũ còn mở lúc lên bản:** chưa gửi Quyết định cho lần cuối, vẫn gửi như trước. Máy chủ coi thiếu là "chỉ khép PA", không tự đóng Case.
8. **Bài đã làm chỉ đúng khi viết cùng một kiểu:** "7/10", "7 / 10", "70%" đều tách được; "6.0" ở Writing, Speaking là band, không cộng chung với a / b.
9. **PA hiệu quả theo kỹ năng (8e, 9) hiện chỉ xếp theo vấn đề cho PA GV tự thêm** (`hieuQuaPa.ts:153–`), mà 1.149 / 1.335 lần ghi là PA quy chế. Bảng mới phải gồm cả hai loại, nếu không gần như trống.
10. **Nhóm "Khác"** là nhóm chính ở 206 / 1.051 Case mở: thống kê "vấn đề hay gặp nhất" sẽ có hàng Khác lớn. Dạng bài giúp tách tiếp.

## 6. Câu phải hỏi

**T2-1 (chặn vẽ).** Trung tâm còn cho HV học kèm riêng 1–1 không, hay thôi hẳn?
- A. Còn học kèm: chỉ bỏ phần quản lý và đánh giá tutor; phương án đổi tên thành "Học kèm 1–1". (khuyên) **[ĐÃ THAY: "Kèm 1-1 với GV"]**
- B. Thôi hẳn: không tạo mới; 738 phương án đang chạy chạy nốt; chỗ nào trước tự ra Học Tutor thì GV tự chọn.
- Vì sao A: 83 % phương án đang chạy là loại này, bỏ ngay thì SOS 3 và SOS từ MT3 trở đi không còn phương án sẵn.
- Ví dụ: HV bị SOS 3 Reading. A: máy vẫn đưa sẵn "Học kèm 1–1 đến MT kế". B: ô phương án trống, GV tự chọn.

**T2-2 (sau cũng được).** Phương án đang chạy (đang ghi 2 tuần một lần) có đổi sang một tháng luôn không?
- A. Đổi luôn: lần đang nợ vẫn phải ghi, các lần sau một tháng một lần. (khuyên)
- B. Để nguyên 2 tuần tới khi xong, chỉ phương án mới một tháng.
- Vì sao A: GV khỏi giữ hai nhịp cùng lúc; 509 phương án còn nhiều lần ghi, từ khoảng 1.530 lần xuống khoảng 910.

**T2-3 (sau cũng được).** HV chuyển lớp giữa tháng: GV cũ ghi kết quả bàn giao ngay, hay giữ tới hết tháng? **[ĐÃ THAY: câu 8]**
- A. Ghi ngay trong tuần chuyển, GV mới nhận luôn. (khuyên)
- B. GV cũ giữ tới lần ghi kế, có thể gần một tháng, rồi mới giao.
- Vì sao A: GV cũ không còn dạy HV, để lâu thì không có gì để ghi còn GV mới chưa được làm. Nay có 26 Case đang chờ giao kiểu này.
- Ví dụ: HV chuyển ngày 05/01, lần ghi kế 29/01. A: GV cũ ghi trong tuần đó. B: GV mới chờ tới cuối tháng.

## 7. PTA tự quyết (chủ SP đổi được)

1. **Giữ 5 mức Tiến triển.** 4a nói về phần chữ nhận xét; v74 đã duyệt có hàng này; 8e và 9 cần biết phương án có hiệu quả không, bỏ thì không đếm được. Nêu một dòng khi báo lại để chủ SP kịp nói khác.
2. **Lưu không** = bỏ nhãn rồi mà phần còn lại dưới 8 ký tự. Chỉ cần một dòng có chữ, không bắt đủ mọi dòng.
3. **Bài đã làm không bắt buộc**, có sẵn một dòng trống. Có tháng HV không làm bài nào; bắt buộc thì GV gõ bừa.
4. Dạng bài: chọn hoặc gõ. PTA soạn danh mục IELTS bốn kỹ năng và môn lớp thường, Head sửa ở Quản trị. **[ĐÃ THAY: gõ tự do, gợi ý chữ đã gõ]**
5. Kỳ thường không chọn sẵn Quyết định; kỳ cuối chọn sẵn Kết thúc Case.
6. "Kết thúc PA" của PA GV tự thêm chuyển vào trong Điều chỉnh. Nút "Kết thúc sớm…" ở thẻ PA giữ.
7. Điều chỉnh không thêm duyệt; Kết thúc Case, Tiếp tục theo dõi không cần duyệt.
8. Case còn PA khác chạy thì chưa hỏi Kết thúc Case.
9. Kỹ năng lại dưới kỳ vọng ở MT mới thì chọn sẵn Tiếp tục theo dõi.
10. Nguyên nhân: một lần chọn chip, dòng chữ tự điền; ô vẫn bắt buộc (E).
11. Ba cách làm của 33b giữ nguyên: kỳ Quản trị đặt 3 tuần cũng gộp kỳ cuối · PA GV tự thêm chỉ bị kéo hạn theo PA khác thì không gộp · HV nghỉ quay lại khi mốc đã qua thì hạn đủ một kỳ, mở ghi ngay. Không ai nhìn màn chọn khác được, đều là ca hiếm.
12. Hai Case 321, 1027: máy không tự sửa, Head đổi người phụ trách ở panel Case (đã nằm trong kế hoạch 32e). Bản chép: cả hai còn mở, còn một PA đang chạy. Bản web lúc này: chưa kiểm.

## 8. Số đếm và cách đếm

Công cụ: `scratchpad/chep/q.py` (chỉ đọc) và `scratchpad/soi2/dem-t2.py`.

| Gì | Số |
|---|---|
| PA còn sống của Case mở (đang chạy + chờ) | 989; Tutor 825 = 738 + 87 |
| Case mở chỉ có PA Tutor | 771 Case, 258 HV |
| Case mở có ≥ 2 PA sống | 54; 42 Case có mốc khác nhau |
| Case mở mà mọi PA đã xong | 71 |
| Lần ghi kết quả có mức | 1.335; trễ 579 (43 %); 1.149 thuộc PA quy chế |
| Phân bố mức | một phần 702 · không 272 · chưa đủ dữ liệu 326 · rõ 30 · kém hơn 5 |
| Quyết định | Giữ nguyên 943 · kết thúc 379 · điều chỉnh 12 · thay 1 |
| Case GV tự hoàn thành | 192: một phần 102, không tiến bộ 71, rõ 19 |
| `remaining_issue` có chữ | 0 |
| `decision_note` ở Giữ nguyên | 2 |
| Nhận xét có nhắc dạng bài / có số a/b | 139 / 59 trên 1.165 (dò theo từ khoá, ước lượng) |
| Bài trên lớp đã nhập | 148 dòng, 70 HV, 11 lớp |
| Case chờ bàn giao vì chuyển lớp | 15 chờ kỳ cuối, 11 chờ người nhận |
| PA có mốc sau hạn kỳ tới | 509; còn 1.532 lần ghi nếu 2 tuần, 913 nếu 4 tuần (đếm hạn cách đều tới mốc; bản thiết kế 25/12 đếm rộng hơn: 2.134 còn 897 trên 666 PA) |

**Đụng mảng khác:** SOS và Case (5b, 5c) · trang Test (nhãn mẫu ở nhận xét MT) · HS Lớp và Phân tích (8e, 9) · Hồ sơ HV (hiện bài đã làm) · Bàn giao (T2-3) · Quy chế, Không đạt kỳ vọng (T2-1).
