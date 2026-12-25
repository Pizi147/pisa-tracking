# Ý ⑤ (N467): chỉ còn một loại vi phạm

Chỉ đọc mã, `plan.md`, bản chép `mig.sqlite` (dữ liệu 06/10–24/12). Không sửa kho, không chạy phép kiểm.
[M] = đọc trong mã · [S] = đếm trên bản chép · [Đ] = suy luận.

## 1. Đang chạy thế nào

### 1.1 Hai loại khác nhau ở đâu [M]

| Bước | Vi phạm | Nhắc nhở |
|---|---|---|
| Ai ghi | GV của lớp, GVCN, Head | như vi phạm |
| Ghi gì | cùng một form, công tắc "Vi phạm · Chỉ nhắc nhở" (`RecordViolationPanel.tsx:342`, mặc định Vi phạm `:90`) | như vi phạm |
| GVCN nhận | việc "Xử lý vi phạm", hạn 3 ngày (N325); đủ 3 / 2 tuần thì bắt buộc | chỉ tin chuông |
| GVCN tự ghi | tự thành "Đã ghi nhận", không có việc (N246, `violations.ts:283`) | không có việc |
| Bậc | chỉ đổi khi GVCN lưu lần xử lý | không bao giờ tự làm; đi kèm được, nhưng lần xử lý phải có ≥ 1 vi phạm (`xuLy.ts:94`) |
| Luật 3 / 2 tuần | đếm, kể cả mục "Đã ghi nhận" | không đếm (`trangThai.ts:161`) |
| TVV có tin để biết | ngay lúc ghi (`nhacNho.ts:130`) | ngay lúc ghi |
| TVV có việc gọi PH | khi GVCN lưu xử lý, hoặc khi Head chốt | tự sinh sau 3 ngày bởi hàm đêm (`nhacNho.ts:20, 101`), hạn 3 ngày |
| GVCN bấm "Chỉ ghi nhận" | không có việc TVV: **PH không được báo** | không áp dụng |
| "Quá cũ" (N451) | đã ghi nhận + quá 15 ngày → Lịch sử, không tích sẵn; chưa ghi nhận thì chờ mãi | ở lại tới khi TVV trao đổi xong |
| HV thấy | không gì: HV không có tài khoản | không gì |

- **"Hết 8 tuần": nay KHÔNG còn luật này.** Mã ghi đã bỏ từ v3. Bậc không tự hết theo thời gian, chỉ đặt lại khi chuỗi lộ trình gãy (`shared/domain/yThuc.ts:432`).
- Bậc = bậc cao nhất của các lần xử lý đã xong + bậc khai. Bậc **không** tính từ số vi phạm.

### 1.2 Vì sao người dùng loạn

1. Form không nói khi nào chọn loại nào. Dòng quy chế nói nhắc nhở "không tạo việc" (`shared/domain/quyChe.ts:35`): **sai** từ khi có N301.
2. **Ngược đời:** lỗi nhẹ (nhắc nhở) thì TVV luôn có việc gọi PH; lỗi nặng hơn mà GVCN "Chỉ ghi nhận" thì PH không bao giờ biết.
3. TVV thấy lệch chỗ: chuông có cả hai loại, nhưng "HV của tôi" bỏ nhắc nhở (`worklist/hvCuaToi.ts:85`), chip báo PH ở danh sách HV bỏ việc nhắc nhở (`classes/hocVienLop.ts:474`).
4. Tin + việc nhắc nhở cho TVV mới lên web 25/12 02:22. Lời than "lúc thấy lúc không" trong họp là về bản cũ: khi đó nhắc nhở chỉ GVCN nhận tin [Đ].

### 1.3 Form ghi và form Xử lý [M]

**Ghi:** HV, Nhóm*, ô chữ* (có chip), Môn tự điền, Ngày = hôm nay, Mô tả + Bằng chứng tuỳ chọn. Ít nhất 3 bấm: Nhóm · chip · Lưu. "Lưu và xử lý" chỉ hiện khi GVCN ghi **vi phạm** cho **một** HV (`:304`).

**GVCN mở việc:**
- **Chỉ ghi nhận:** 1 bấm, Hoàn tác 60 giây. Ẩn khi đang bắt buộc xử lý.
- **Xử lý vi phạm · n:** tích sẵn các mục đang chờ (tối đa 8), Bậc xử lý có bốn cách (`XacNhanXuLyPanel.tsx:595`): bậc kế (mặc định) · **Không nâng** · Vượt bậc · Ngoài thang. Bậc kế: 2 bấm là xong.

**"Không nâng" đã có, nhưng GVCN không tự quyết được:**
- Bắt buộc Lý do ≥ 8 ký tự, nút đổi thành "Gửi Head duyệt" (`xuLy.ts:1213`). Head 3 ngày, quá hạn thì giữ quyết định của GVCN.
- Trong lúc chờ Head, TVV chưa có việc.
- **HV chưa có bậc: nút mờ** (`:587, :603`). Nhóm này là 445/734 HV đang học (61%) [S], tức đa số HV không dùng được "Không nâng".

### 1.4 Số đếm [S]

| Tháng | Vi phạm | Nhắc nhở |
|---|---|---|
| T10 | 73 | 0 |
| T11 | 451 | 1 |
| T12 (tới 24/12) | 252 | 52 |
| **Tổng** | **776** | **53** |

- Nhắc nhở chủ yếu là BTVN (36/53), giống vi phạm (626/776): hai loại đang ghi **cùng thứ lỗi**.
- Vi phạm vào lần xử lý: 491/776 (63%). **"Chỉ ghi nhận", PH không được báo: 250 (32%)**, trong đó 157 do GVCN tự ghi, 93 do GV khác ghi. Không xử lý 20. Còn chờ 15.
- Nhắc nhở từng đi kèm một lần xử lý: **0/53**.
- 293 lần xử lý đã xong: lên đúng một bậc 237 (81%) · giữ bậc 42 · thấp hơn 10 · vượt 4 (tính gần đúng theo thứ tự lần).
- Thẻ "Không nâng" gửi Head: 23. **Duyệt 21, tự chốt 2, từ chối 0.** Trung bình 0,7 ngày, lâu nhất 3,1; hai thẻ tự chốt 4,6 ngày.
- Chờ xử lý (HV đang học): 0–3 ngày 10 · 4–15 ngày 3 · 16–30 ngày 2 · trên 30 ngày 0. Từ ghi tới xử lý trung bình 4,6 ngày, lâu nhất 74.
- HV có vi phạm 319 · có nhắc nhở 49 · **có cả hai 31**. 135 HV có vi phạm mà chưa lần xử lý nào.
- Việc TVV sinh từ nhắc nhở: **0** (N301 mới lên 25/12). Đủ điều kiện sinh ở các đêm tới: 24 mục, 23 HV.
- Luật 3 / 2 tuần: từng chạm 50 HV; nếu nhắc nhở cũng đếm thì thêm 1. Tuần này 8 HV, thêm 0.

## 2. Luật liên quan

| Mã | Một câu | Nay |
|---|---|---|
| N1, N278 | Bậc mặc định → việc TVV ngay; khác mặc định → Head duyệt | còn |
| N5 | Xử lý không tăng bậc → duyệt, lý do bắt buộc | còn, **sẽ sửa** |
| N125 | Thu hồi không cần duyệt; không tăng bậc GIỮ duyệt | còn, **sẽ sửa** nửa sau |
| N126 ④ | Vẫn có "Không nâng bậc" và Head phải duyệt | còn, **sẽ sửa** |
| N146 | Nâng lên WL phải có tệp | còn, giữ |
| N187 | TVV thấy nhãn "(Không nâng bậc)" | còn, giữ |
| N246 | GVCN: Chỉ ghi nhận hoặc Xử lý; tự ghi thì tự "Đã ghi nhận" | còn, giữ |
| N282 | RP 2.1 + M sinh Meeting | còn; xem bẫy ở mục 3 |
| N295 ④⑪ | Tin TVV khi ghi; GV ghi nhận tin "Có kết quả" | còn, giữ |
| **N301** | Nhắc nhở chờ 3 ngày, gộp, rồi sinh việc TVV trao đổi với PH (việc hạn 3 ngày theo N325, tối đa 8 mục theo N384) | còn; gộp xong **chỉ chạy cho dòng cũ** |
| N325 | GVCN 3 ngày | còn, giữ |
| N346 | Tên các bậc | còn, giữ |
| N374, N409 | Thao tác riêng từng HV, cùng lớp cùng loại thì một dòng | còn, giữ |
| N384, N386 | Lần xử lý còn dở thì vi phạm mới tự vào, tối đa 8 | còn, giữ |
| N450 | Vi phạm đã ghi nhận ở Lịch sử vẫn có nút Xử lý; nút này không có cho nhắc nhở | còn, giữ; mục mới đều có nút |
| N451 | "Quá cũ" 15 ngày | còn, giữ |

**Chú ý:** chủ SP đã HAI lần giữ "Không nâng phải qua Head" (N125, N126 ④). Lời 25/12 "không muốn nâng thì GVBM tự bàn với GVCN" mới hơn nhưng không nhắc Head, nên phải hỏi (câu 1).

**Chú ý 2:** chủ SP từng nói rất gắt "nhắc nhở thì sẽ có việc cho TVV" (N301, 20/12) và nhắc lại sáng 25/12 (N450). Gộp loại thì đường tự sinh việc này mất: lỗi nhẹ mà GVCN chỉ ghi nhận sẽ không tới PH. Đây là thay đổi lớn nhất của ý ⑤, nên phải hỏi (câu 2).

Luật và mã lệch nhau: chỉ dòng quy chế ở mục 1.2 (1). Tin mã.

## 3. Ý mới đụng vào gì

**Màn:** form ghi, form Xử lý, mục Vi phạm ở Hồ sơ HV (bộ lọc Tất cả / Vi phạm / Nhắc nhở, `StudentYThucSection.tsx:382`), tên nút "Vi phạm / Nhắc nhở" ở trang lớp, panel việc TVV. Khoảng 21 tệp web, 22 tệp phép kiểm máy chủ nhắc tới.
**Máy chủ:** `violations.ts`, `xuLy.ts`, `trangThai.ts`, `nhacNho.ts`, `baoPhTvv.ts`; hàm đêm gọi ở `ops/doiChieuSo.ts:77`.

**Chỗ đang đếm theo loại:**

| Chỗ | Nay | Sau khi gộp |
|---|---|---|
| Phân tích, thống kê (`yThucPhanTich.ts:57`, `thongKe.ts:111–192`), kèm bảng xuất | chỉ đếm vi phạm | giữ câu đếm. Số từ ngày đổi cao hơn (T12: 52 trên 252, khoảng +21%) vì gộp, không phải HV tệ đi |
| Việc đã xong (`viecDaXong.ts:179–187`) | tách loại | giữ, dòng cũ vẫn đúng |
| Báo cáo PH, phần chữ đã ghi (`chuDaGhi.ts:97`) | đã gồm cả hai | không đổi |
| Chuông | tên tin theo loại (`nhacNho.ts:149`) | tin mới chỉ còn "Vi phạm mới" |
| HV của tôi, chip danh sách HV | bỏ nhắc nhở | tự hết lệch vì mục mới đều là vi phạm |

**Hướng dẫn phải sửa:** `shared/huongDan/gv.ts:190, 520, 573, 603, 605`, `ql.ts:186–188, 510, 752`, bản tiếng Anh, `quyChe.ts:35`, tệp MANUAL đang làm (N466).

**Bẫy dữ liệu:**
1. **Không được lật nhắc nhở cũ thành vi phạm hàng loạt.** Bậc không đổi, nhưng chúng sẽ rơi vào hàng chờ GVCN và luật 3 / 2 tuần. Cờ này còn được máy dùng để tự rút vi phạm (`tuyenQuaHan.ts:44`), lật là sống lại mục đã rút.
2. **"Không nâng" nay lưu bằng chính bậc cũ.** HV đang ở RP 2.1 + M mà không nâng thì máy **sinh lại Meeting** (`baoPhTvv.ts:233`; đã có 4 lần như vậy [S]) và Phân tích đếm thêm một lần RP 2.1. Bỏ bước Head thì gặp nhiều hơn, nên phải sửa cùng đợt.
3. Xoá cột loại hay xoá đường `nhac_nho_id` sẽ mất việc TVV đang mở. Không xoá.
4. Trang mở từ trước khi lên bản vẫn gửi "nhắc nhở": máy chủ phải nhận, không báo lỗi mất chữ đang gõ.

## 4. Phương án

### ① Một loại, GVCN quyết lúc xử lý (KHUYẾN NGHỊ, sát lời chủ SP)

**Người dùng thấy:**
- **GV ghi:** form bỏ hẳn công tắc, còn "Ghi vi phạm". Vẫn 3 bấm. Thấy nhẹ thì viết ở Mô tả hoặc nói với GVCN, không thêm ô.
- **GVCN:** vẫn hai nút. **Chỉ ghi nhận** (để đó, đi kèm lần sau, 1 bấm) và **Xử lý**. Trong Xử lý: bậc kế (mặc định) hoặc **Không nâng**, cả hai lưu ngay, không qua Head, không bắt lý do. HV chưa có bậc cũng chọn được. Vượt bậc và Ngoài thang vẫn qua Head.
- **TVV:** một tin ngay lúc ghi, mọi vi phạm. Việc gọi PH có ngay khi GVCN lưu Xử lý, **dù nâng hay không**, nhãn "Không nâng" như nay.
- **Head:** bớt thẻ "Không nâng" (23 thẻ trong 11 tuần).

"Nhắc nhở" cũ nay chính là **Xử lý › Không nâng**: PH được báo, bậc đứng yên.

**Kỹ thuật:** thêm một kiểu xử lý "không nâng" riêng, không mang bậc → hết sinh lại Meeting, Phân tích đếm đúng. Đổi ý sau 60 giây: Thu hồi rồi xử lý lại, đường có sẵn. Chọn bậc *thấp hơn* bậc hiện tại (10/293 lần) nên bỏ khỏi form vì không đổi bậc.

**Dữ liệu cũ, không migrate dòng nào:**
- 53 nhắc nhở giữ nguyên, nhãn mờ "Nhắc nhở" trong Lịch sử, ngoài luật 3 / 2 tuần. **Bậc của mọi HV không đổi.**
- Việc TVV từ nhắc nhở đang mở và các mục chờ đủ 3 ngày chạy nốt theo đường cũ, rồi tự hết.
- Các lần "Không nâng" cũ giữ nguyên cách lưu.

**Được:** hết phải chọn loại; TVV có một quy luật duy nhất; bớt một bước Head; không thêm bấm.
**Mất:** lỗi nhẹ không còn tự thành việc gọi PH sau 3 ngày (N301); PH chỉ biết khi GVCN bấm Xử lý. GVCN tự ghi cho nhiều HV một lượt mà muốn báo PH thì phải mở Xử lý từng HV (nhắc nhở cũ thì máy tự sinh việc; GVCN từng ghi kiểu này cho 9 HV). GVCN chậm thì TVV mới có tin, chưa có việc (nay 5 mục chờ quá 3 ngày).
**Cỡ việc: vừa.** Bỏ công tắc là đổi nhỏ; form Xử lý đổi luật duyệt, cần bộ kiểm quyền / hoàn tác / Meeting.

### ② Một loại + ô "Báo cho ai" lúc ghi (ý người góp ý)

**Người dùng thấy:** form ghi thêm hàng TVV · GVCN · HV để tích. TVV được tích thì có việc gọi PH ngay.
**Được:** gian lận báo PH ngay, không chờ GVCN.
**Mất:** thêm ≥ 1 lựa chọn mỗi lần ghi (829 lần trong 11 tuần). GVCN và TVV vốn đã tự nhận tin; HV không có tài khoản nên tích cũng không ai nhận. Người ghi quên tích thì TVV lại "lúc thấy lúc không", **đúng lời than đang có**. PH có thể nghe TVV trước khi GVCN kịp quyết.
**Cỡ việc: vừa đến lớn.** Thêm cột, thêm một đường sinh việc TVV song song với đường xử lý.

### ③ Một loại, máy tự báo PH sau 3 ngày nếu GVCN chưa xử lý

**Người dùng thấy:** mọi vi phạm đều thành việc TVV: qua Xử lý, hoặc tự sinh sau 3 ngày kể cả "Chỉ ghi nhận" (mở rộng máy của N301).
**Được:** không sót PH nào.
**Mất:** thêm khoảng 223 việc TVV trong 11 tuần, bên cạnh khoảng 290 việc nay (gần gấp đôi) [S]. "Chỉ ghi nhận" hết nghĩa. PH bị gọi cả lỗi rất nhẹ.
**Cỡ việc: vừa.**

### So sánh trên tình huống thật

| Tình huống | Nay | ① | ② | ③ |
|---|---|---|---|---|
| Đi muộn 5 phút lần đầu | GV phải chọn loại; chọn nhắc nhở thì PH vẫn bị gọi | Ghi. GVCN: Chỉ ghi nhận, 1 bấm, PH không bị gọi | GV phải nghĩ báo ai | PH bị gọi sau 3 ngày |
| Không làm bài ba lần / 2 tuần | Bắt buộc xử lý; ghi nhắc nhở thì không đếm, dễ lọt | Bắt buộc xử lý, cả ba đều đếm; GVCN chọn nâng hoặc Không nâng | như ①, có thể đã gọi PH ba lần | như ①, có thể đã gọi trước |
| Gian lận | Chờ GVCN xử lý, TVV có tin ngay | như nay; GVCN tự ghi thì Lưu và xử lý, TVV có việc ngay | TVV có việc ngay, GVCN chưa kịp quyết | như nay |
| GVBM thấy nhẹ, GVCN muốn nâng | Ghi nhắc nhở thì GVCN phải đổi loại mới nâng được | GVCN nâng thẳng | GVCN nâng thẳng, PH có thể nghe hai lần | GVCN nâng thẳng |
| GVBM thấy nhẹ, GVCN đồng ý | Không nâng phải chờ Head; HV chưa có bậc thì không chọn được | Không nâng, 3 bấm, xong ngay | như ① nếu sửa cả form Xử lý | như ① nếu sửa cả form Xử lý |
| Nhiều lỗi trong một lần | Tích sẵn tới 8, một quyết định | giữ nguyên, một việc TVV | mỗi lỗi một kiểu báo, khó gộp | giữ nguyên |
| TVV cần biết ngay hay khi nâng | Tin ngay; việc thì tuỳ loại | **Tin ngay; việc khi GVCN xử lý, không phụ thuộc nâng** | tuỳ người ghi tích | Tin ngay; việc chậm nhất 3 ngày |

**Chọn ①.** Đúng lời chủ SP, bớt một lựa chọn và một bước duyệt, không thêm gì, không đụng dữ liệu cũ. ② dời chỗ phải nghĩ từ "loại nào" sang "báo ai". ③ giải đúng chuyện sót PH nhưng gần gấp đôi việc TVV; nếu sau này thấy PH bị sót thì bật thêm được trên nền ①.

### Luật mới đề xuất cho bảng 1.6 (8 câu)

1. Ý thức chỉ còn một loại là "Vi phạm"; form ghi không có "Chỉ nhắc nhở".
2. Mọi vi phạm vừa ghi: GVCN và TVV của HV cùng có tin ngay.
3. GVCN quyết trong 3 ngày: "Chỉ ghi nhận" (không báo PH, còn đi kèm lần sau) hoặc "Xử lý".
4. Khi Xử lý, GVCN tự chọn nâng lên bậc kế hoặc "Không nâng": lưu ngay, không qua Head, không bắt lý do, HV chưa có bậc cũng chọn được.
5. Lưu Xử lý thì TVV có ngay việc Trao đổi với PH, dù nâng hay không; việc ghi rõ "Không nâng".
6. "Không nâng" không đổi bậc, không sinh lại Meeting, đếm riêng ở Phân tích.
7. Đủ 3 vi phạm trong 2 tuần thì phải Xử lý (nâng hay không do GVCN); Vượt bậc và Ngoài thang vẫn qua Head.
8. Nhắc nhở ghi trước ngày đổi giữ nguyên nhãn, không đếm vào luật 3 / 2 tuần, việc TVV đang có chạy nốt; không HV nào đổi bậc.

Sửa: N5, N125 (nửa sau), N126 ④, N301. Giữ: N146, N246, N325, N384, N451.

**TVV biết tin lúc nào (nói với người dùng một câu):** "Có vi phạm là có tin. GVCN xử lý xong là có việc gọi PH."

## 5. Câu phải hỏi chủ SP

1. **"Không nâng" có còn phải qua Head và ghi lý do không?** Khuyến nghị: **không**. Head chưa từ chối thẻ nào trong 23 thẻ. Bạn từng giữ bước này hai lần (N125, N126 ④), nên cần bạn nói rõ là bỏ.
2. **Gộp rồi thì lỗi nhẹ có còn tự thành việc gọi PH sau 3 ngày không?** Nay nhắc nhở có (N301, bạn đã nhấn mạnh), còn vi phạm GVCN "Chỉ ghi nhận" thì không. Một loại chỉ theo được một cách. Khuyến nghị: **không tự sinh**; TVV có tin ngay, muốn báo PH thì GVCN bấm Xử lý › Không nâng. Nếu muốn PH luôn biết thì chọn ③, TVV thêm khoảng 20 việc mỗi tuần.

Không cần hỏi (PTA tự quyết): bỏ lựa chọn bậc thấp hơn bậc hiện tại; nhãn dòng cũ; chữ nút.
