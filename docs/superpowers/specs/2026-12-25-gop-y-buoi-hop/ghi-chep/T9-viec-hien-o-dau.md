# T9: việc gắn lớp hoặc HV hiện ở đâu

> Ghi chép đọc mã và đếm, 25/12 tối. Trái `../luat-moi.md` thì `luat-moi.md` thắng. Đã bị thay: cây hạng mục lấy theo T1 và `../luat-moi.md` mục 1.

Đọc mã ở main 844d79f58, đếm trên bản chép 25/12 (01:47). Web đang chạy bản #3460. Không chạy phép kiểm nào, không mở web.
Viết tắt: **LỚP** = khối Công việc Hồ sơ Lớp · **HV** = khối Công việc Hồ sơ HV · **HT** = timeline Hành trình của HV.

**Luật chung đề nghị (một câu):** việc còn phải làm thì ở khối Công việc; việc đã thành chuyện của HV thì ở Hành trình; một tuyến là một mốc, bấm mốc ra tuyến; ai không mở được việc thì không thấy cả dòng lẫn số đếm.

## 1. Đang chạy thế nào

### 1a. Kiểm kê loại việc, và số thật
"Mở" / "xong 90 ngày" = sổ nghĩa vụ hoặc bảng gốc, từ 26/09. Mục trên màn: `shared/domain/tongQuan.ts:212-246`. Theo dõi mặc định: `server/src/worklist/theoDoiMacDinh.ts` LUAT.

| Việc trên màn | Gắn | Ai giữ | Theo dõi mặc định | Mở | Xong 90 ngày |
|---|---|---|---|---:|---:|
| Chấm bài (từng bài, gồm bài chưa tới tuần thi) | HV + lớp | GV kỹ năng | không | 5.947 | 7.609 |
| Mô tả Case (cả xác nhận mô tả S) | HV + lớp | GV kỹ năng | không | 57 | 1.064 |
| Phương án (thêm + xác nhận) | HV + lớp | GV kỹ năng | không | 71 | 1.208 |
| Kết quả PA | HV + lớp | người giữ PA | không | 224 | 1.333 |
| Phối hợp SOS (bước GVCN) | HV + lớp | GVCN | Head, GĐCN, GVBM, GVCN, TVV | 44 | 310 |
| Xếp lịch họp / Kết quả họp | HV + lớp | BPXL / CX | theo việc chính SOS | 32 / 91 | 119 / 9 |
| Trao đổi với PH | HV | TVV | Head, GĐCN, GVBM, TVV | 151 (nguồn: SOS 77, chuyển lớp 29, vi phạm 28, tình hình 17) | 484 |
| Vi phạm: xử lý, đã thực hiện, trả lại, khai bậc | HV + lớp | GVCN | Head, GĐCN, GVBM, GVCN, TVV | 15 | 390 |
| Tình hình học tập (GV và TVV hỏi, báo) | HV + lớp | người được hỏi | Head, GĐCN, GVBM, TVV | 17 | 4 trả lời |
| Bàn giao, chuyển lớp | HV + hai lớp | GVBM, GVCN lớp cũ | Head, GĐCN, GVBM, Admin, TVV | 36 | 385 |
| Đổi GV | lớp | GV cũ | như trên | 3 | 9 |
| Nhận thông tin lớp | lớp | GVCN, GV mới, BPXL | như trên | 7 | 31 |
| Thi thật / Bước tiếp | HV | GVCN hoặc TVV | bước tiếp: Head, GĐCN, GVBM, TVV | 7 / 17 | 157 / 133 |
| Báo cáo PH | lớp (nội dung từng HV) | mỗi GV một phần | không | 219 | 63 |
| Việc tay (không tính 22 khung tuyến) | tuỳ: không, lớp, HV | người nhận | không ai (câu 20 đổi) | 71, trong đó 13 gắn HV, 12 gắn lớp | 47 việc gốc, 41 việc con |
| Thẻ chờ duyệt về HV | HV | Head | người xin | 4 | 230 duyệt |
| Xếp lịch MT, Bổ sung hồ sơ, Phân công, Xét kỳ vọng, Chốt lộ trình | HV hoặc lớp | BPXL, Admin, Head | xếp lịch: Head, GĐCN, GVBM, Admin, BPXL | dựng lúc đọc, chưa đếm | chưa đếm |

Case không phải việc: 1.198 Case đang mở (1.192 của HV đang học).

### 1b. Nay hiện ở đâu
- **LỚP** (`server/src/classes/viecTheoEm.ts:49-83`): chỉ HV đang học lớp; việc cấp lớp chỉ khi là của người xem (`capLop`); GV, cả GVCN, chỉ việc mình; TVV chỉ nhóm việc TVV; CX rỗng; không có việc đã xong.
- **HV** (`server/src/students/viecHocVien.ts:94-147`): Case, PA, SOS, Trao đổi PH, Mini Test, vi phạm, thi thật, bước tiếp của mọi người; bàn giao, nhập điểm, tình hình, việc tay chỉ khi của người xem; HV không còn học thì chỉ còn bước tiếp (`:147`).
- **HT**: tab đã bỏ ở main (chưa lên web). Đường máy chủ còn sống (`server/src/students/hanhTrinh.ts`, `routes/index.ts:3658`): lộ trình, lượt test, Case, PA, lớp, lệnh chuyển, tạm dừng. Không có vi phạm, Trao đổi PH, việc tay, thẻ duyệt.
- Lên web: việc Trao đổi PH của TVV cho GV đọc, PA 4 tuần, người theo dõi mới đều ở main, chưa lên web.

### 1c. Chỗ thiếu
| Việc | LỚP | HV | HT |
|---|---|---|---|
| Việc tay gắn HV do người khác giữ | thiếu | thiếu | thiếu |
| Việc tay gắn HV mà không ghi lớp (4 dòng HV-việc đang mở) | thiếu cả với người giữ | có nếu của mình | thiếu |
| Việc cấp lớp của người khác (Báo cáo PH, Đổi GV, Nhận thông tin) | thiếu | không hiện | thiếu |
| Việc của HV vừa rời lớp (28 / 705 việc mở) | mất | còn | thiếu |
| Trao đổi PH, vi phạm, bàn giao từng HV | của mình | có | thiếu |
| Khai bậc, Nhận Case, Xét kỳ vọng, Lịch MT | của mình | thiếu | thiếu |
| Việc đã xong | thiếu | thiếu | chỉ Case, PA |

## 2. Luật vướng
| Mã | Ý ngắn | Trái thế nào | Lời mới đủ thay? |
|---|---|---|---|
| N454 | bỏ Hành trình | 6g và Ngoài lề dựng lại | Có |
| N354 | hành trình đầy đủ nhưng gọn, theo lộ trình | khớp | Không trái |
| N373 ⑤, N473 | GV đọc việc PH của TVV ở khối việc HV | 6c: GVBM chỉ thấy việc mình | Có; vẫn đọc được trên Hành trình |
| P11 | GV chỉ thấy việc mình ở lớp | 6c, 8d mở cho GVCN; GVBM thì hai lời kéo hai phía | GVCN có, GVBM chưa (T9-1) |
| N226 ④ | việc tự giao: người khác không thấy | "tổng hợp tất cả đầu việc" | Không, phải chừa |
| N412 | ghi chú HV chỉ TVV thấy | không được thành mốc | Không trái |
| N57, N63 ⑤ | BPXL không xem Case, PA, Ý thức | mốc SOS gộp có tên Case | Không, phải cắt chữ |
| N374, N409, N81, N46 | dòng "n HV" làm riêng; quá hạn 30 ngày thôi hiện; thi thật xong hết việc | giữ ở LỚP, HV | Không trái |
| T4 3.7 (đề xuất mảng khác) | "không đưa việc đang mở vào timeline" | Ngoài lề đòi việc liên quan HV phải có ở hành trình | Sửa: tuyến đang chạy có mốc, việc một bước thì chờ xong |

## 3. Phương án

### 3a. Bảng dứt khoát: loại việc × ba chỗ
"Mốc" = một chấm luôn thấy. "Gập" = nằm trong dòng "Việc khác · n" của giai đoạn. Đã xong ở LỚP giữ 4 tuần, ở HV không giữ (đã sang HT).

| Loại việc | LỚP (nhóm · cách gộp) | HV | HT: chữ trên dòng · ngày · hiện từ lúc nào · bấm ra |
|---|---|---|---|
| Chấm bài | không thành dòng; nút "Chấm Test · n" | người chấm: một dòng "Chấm MT3" | **Mốc** "MT3 · 5.5 · còn 1.0" · tuần thi · có điểm đầu tiên · Phiếu MT |
| Tuyến SOS: bước GVCN, họp, Trao đổi PH | SOS · "Phối hợp SOS · 4 HV" | từng bước của người xem | **Một mốc cho cả tuyến, gồm Case và PA của lượt đó** "SOS 2 · Case L, W1 · 1 / 2 xong" · ngày mở · ngay khi mở · tuyến SOS |
| Mô tả, Phương án, Kết quả PA | Học thuật · "Kết quả PA · 3 HV" | mỗi Case một dòng | Không mốc riêng: nằm trong mốc SOS. Case mở tay, không có SOS: **Mốc** "Case W1 · đang theo dõi" → Case |
| Vi phạm → xử lý → báo PH | Ý thức · "Xử lý vi phạm · 2 HV" | một dòng | **Mốc** "REPORT 2 · 3 vi phạm · đã báo PH" · ngày Head duyệt · khi có xử lý · panel xử lý |
| Vi phạm không xử lý, nhắc nhở, khai bậc | việc "Nhắc nhở" ở Ý thức | như trái | **Gập** "2 vi phạm, đã nhắc nhở" · tuần · lúc ghi nhận xong · tab Ý thức – Vi phạm |
| Trao đổi PH đứng riêng (hỏi tình hình, TVV chủ động) | Ý thức · từng HV | một dòng | **Gập** "Trao đổi với PH · học tập" · ngày báo · lúc xong · panel việc |
| Chuyển lớp + bàn giao + báo PH | Hồ sơ & lộ trình · một dòng "Chuyển FT24 · 3 HV" ở cả lớp cũ lẫn lớp mới | một dòng | **Một mốc** "FT21 › FT24" · tuần vào lớp mới · ngay khi có lệnh, chữ "sắp chuyển" · phiếu bàn giao |
| Đổi GV, Nhận thông tin lớp | Hồ sơ & lộ trình · một dòng cả lớp | không | **Gập** "Đổi GV Writing: [GV 1] › [GV 2]" · ngày hiệu lực · lúc hiệu lực · panel đổi GV |
| Báo cáo PH | Vận hành · một dòng cả lớp, "2 / 4 GV xong" | không | Không dòng riêng: chữ nhỏ trên mốc Test "Báo cáo PH" khi phần của HV đã xong · bấm ra báo cáo của HV |
| Xếp lịch MT, Bổ sung hồ sơ, Phân công | Hồ sơ & lộ trình · "Lịch MT · 3 HV" | một dòng cho người giữ | Không. Test kế chỉ ở dòng "Sắp tới" |
| Cuối khoá, chốt lộ trình | Hồ sơ & lộ trình · một dòng cả lớp | không | **Mốc** của từng HV theo quyết định của chính HV: "Lên FT24" / "Học lại" |
| Thi thật + bước tiếp | Hồ sơ & lộ trình · từng HV | một dòng | **Một mốc** "Thi thật 6.0 · Đạt · thi lại" · ngày thi · khi có kết quả · khung sau thi |
| Việc tay gắn HV | theo hạng mục đã chọn, không chọn thì Vận hành · từng dòng, nhiều HV thì "n HV" | người giữ, người giao, người theo dõi | **Gập** tên việc · ngày xong · lúc xong · panel việc |
| Việc tay gắn lớp, không HV | Vận hành · từng dòng | không | Không |
| Việc tự giao cho mình | chỉ người giữ và người theo dõi | như trái | như trái, chữ nhạt "Chỉ bạn thấy" khi không ai theo dõi |
| Thẻ chờ duyệt | không thành việc của lớp; dòng nguồn ghi "Chờ Head duyệt" | như trái | Không. Kết quả duyệt nằm trong mốc của nó |
| Tạm dừng, quay lại, đổi Target | không | không | **Mốc** · ngày hiệu lực |

### 3b. Tuyến nhiều bước là một mốc
- Đứng ở ngày mở, không nhảy chỗ khi có bước mới. Đang chạy: chấm rỗng, chữ "đang theo dõi". Hết việc và hết Case: chấm đặc, thêm "xong W1 DEC".
- Bấm chữ của mốc = mở panel tuyến tại chỗ. Mũi tên bên phải = xổ các bước ngay dưới, mỗi bước một dòng: "Trao đổi với PH · [TVV 1] · 12/12/26".
- SOS mới tiếp Case cũ (5b): mốc SOS mới ghi "giữ tiếp Case W1", mốc cũ ghi "sang MT3". Nay 55 HV có Case mở từ hai lượt trở lên.

### 3c. Một giai đoạn trên timeline
```
W4 DEC  ● MT3 · 5.5 · còn 1.0            Báo cáo PH
W3 DEC  ○ SOS 2 · Case L, W1 · 1/2 xong   đang theo dõi   ▸
W2 DEC  ● REPORT 1 · 2 vi phạm · đã báo PH
        ▸ Việc khác · 3
W1 DEC  ● FT21 › FT24
W1 NOV  ● MT2 · 5.0 · còn 1.5
```
"Việc khác · 3" bấm mở tại chỗ. 0 việc khác thì không có dòng. Trên cùng là "Sắp tới", dưới cùng là "Bắt đầu lộ trình" như T4.

### 3d. Đo số mốc mỗi lộ trình (1.220 lộ trình)
| | Trung vị | 90 % dưới | Nhiều nhất | Trên 12 dòng |
|---|---:|---:|---:|---:|
| Đưa hết từng việc | 6 | 23 | 67 | 332 lộ trình |
| Gộp theo tuyến | 3 | 6 | 12 | 0 |

Riêng 734 HV đang học cũng 3 / 6 / 12. Gộp theo tuyến thì không cần bộ lọc, không cần phân trang. Báo cáo PH nếu thành dòng riêng sẽ thêm khoảng 3 dòng mỗi HV, gấp đôi timeline, nên chỉ là chữ nhỏ trên mốc Test.

### 3e. Thứ tự trong khối Công việc của lớp
1. **Của bạn**: một danh sách, quá hạn trước, rồi hạn sớm. Đây là việc phải làm hôm nay.
2. **Cả lớp**: theo năm phần, thứ tự cố định theo dòng đời lớp: SOS → Học thuật → Ý thức → Hồ sơ & lộ trình → Vận hành. Đầu mỗi phần: "SOS · còn 7 · 12 xong". Trong phần: quá hạn trước, rồi hạn sớm; mỗi dòng ghi người làm. **[ĐÃ THAY: cây ở luat-moi.md mục 1]**
3. Việc của tuyến nào đứng ở phần của tuyến đó: Trao đổi PH do SOS ở SOS, do vi phạm ở Ý thức, do chuyển lớp ở Hồ sơ & lộ trình.
4. Công tắc "Đã xong": 4 tuần, một dòng mỗi loại việc và người làm, mở ra từng HV.

**Lớp FT thật** (13 HV, 48 Case mở), GVCN kiêm Writing mở. Loại việc, số HV, người giữ, hạn đều là thật:
```
v Công việc · 11 | 2 quá hạn | SOS 4 · Học thuật 4 · Ý thức 1 · Vận hành 2      [Chấm Test · 8]
Của bạn · 2
  Phối hợp SOS          4 HV ›                       bạn        25/12
  Báo cáo PH            phần Writing                 bạn        30/12
Cả lớp · 9
  SOS · còn 3 · 9 xong
    Kết quả họp         2 HV ›                       CX [1]     25/12
    Trao đổi với PH     4 HV ›                       2 TVV      25/12
    Xếp lịch họp        [HV 8]                       BPXL [1]   27/12
  Học thuật · còn 4 · 70 xong
    Kết quả PA          [HV 2]                       [GV R]     22/12 đỏ
    Phương án           [HV 9]                       [GV R]     23/12 đỏ
    Mô tả Case          [HV 8] · 2 Case              [GV L, S]  25/12
    Phương án           [HV 9]                       [GV L, S]  25/12
  Ý thức · còn 1 · 4 xong
    Trao đổi với PH     2 HV ›                       [TVV 1]    27/12
  Vận hành · còn 1 · 1 xong
    Báo cáo PH          phần Listening, Speaking     [GV L, S]  30/12
```
**Lớp thường thật** (11 HV, tuần 10 / 10, cả lớp sắp sang FT), GVCN kiêm Writing mở:
```
v Công việc · 6 | 2 quá hạn | SOS 1 · Hồ sơ & lộ trình 3 · Vận hành 2            [Chấm Test]
Của bạn · 2
  Bàn giao              Cả lớp 11 HV › lên FT        bạn        27/12
  Báo cáo PH            phần Writing                 bạn        29/12
Cả lớp · 4
  SOS             Trao đổi với PH   [HV 9]           [TVV 1]    08/12 đỏ
  Hồ sơ & lộ trình
    Bàn giao            Cả lớp 11 HV › lên FT        [GV L, S]  27/12
    Trao đổi với PH     5 HV › chuyển lớp            TVV        20/12 đỏ
  Vận hành        Báo cáo PH        phần Listening, Reading, Speaking           29/12
```

### 3f. Việc cả lớp trên hành trình từng HV
Chỉ hiện phần có nghĩa riêng với HV đó: Cuối khoá → quyết định của HV; chuyển cả lớp → mốc đổi lớp của HV; Báo cáo PH → chữ nhỏ trên mốc Test; đổi GV → gập, chỉ khi HV đang học lớp đó lúc đổi. Xếp lịch MT, nhận thông tin lớp: không hiện.

### 3g. Trạng thái
Rỗng: "Chưa có mốc nào" kèm dòng Sắp tới · đang tải: khung xương ba dòng · lỗi: "Thử lại" tại chỗ · mốc không mở được: chữ thường, không con trỏ tay · HV đã rời lớp: dòng ở LỚP thêm chữ "đã sang FT24".

## 4. Từng vai thấy gì
| Vai | LỚP | HV | HT |
|---|---|---|---|
| GV L R W, GV Speaking | việc mình (T9-1) | việc mình | mọi mốc; việc tay chỉ khi đang giữ, giao, theo dõi |
| GVCN | Của bạn + Cả lớp | Của bạn, GVBM, TVV | như trên |
| TVV | việc TVV về HV mình | việc mình | như trên, thêm việc riêng của mình |
| Lead TVV | việc TVV của nhóm | HV của nhóm | như TVV, không thấy việc TVV tự giao |
| Head, GĐCN, CX, Quản trị | Cả lớp | tất cả | tất cả, trừ việc tự giao mà họ không theo dõi |
| Admin | việc mình + số bài chưa chấm | việc mình | mọi mốc |
| BPXL | việc mình (lịch, họp) | việc mình | Test, đổi lớp, tạm dừng, thi thật; SOS chỉ ghi "SOS 2"; không Case, PA, vi phạm, PH |

## 5. Lỗ hổng và cách bịt
1. **Lộ việc tự giao** qua dòng hoặc qua số đếm. Luật có sẵn `hieuLuc.ts:25-26`, đang chặn ở `mgmttasks.ts:119`, `giaoViec.ts:2654`, `quaHan.ts:127,134`. Nguồn mới (LỚP, HT, đã xong) phải lọc cùng câu đó ở máy chủ, và đếm sau khi lọc.
2. **TVV tự tạo việc về HV, máy tự điền GV theo dõi** thì GV đọc được. Bịt: việc TVV giao cho mình không tự điền ai (câu 20).
3. **Tên việc tay do người gõ** có thể chứa chuyện học phí. Bịt: chỉ người giữ, giao, theo dõi, quản lý thấy dòng; người khác không thấy cả "Việc khác · n".
4. **BPXL thấy tên Case, vi phạm** qua mốc gộp. Bịt: máy chủ dựng chữ mốc sau khi bỏ quyền BPXL (`hanhTrinh.ts` đã có `boVaiBpxl`).
5. **Ghi chú HV của TVV** không bao giờ là mốc; nội dung trao đổi PH chỉ mở trong panel theo quyền sẵn có.
6. **Thẻ chờ duyệt** lộ đề xuất chưa duyệt (ví dụ "Không nâng bậc"). Hộp duyệt chỉ cho người duyệt (`duyet/yeuCau.ts:478-487`). Bịt: HT không ghi thẻ đang chờ; khối việc chỉ ghi "Chờ Head duyệt".
7. **Việc HV vừa rời lớp mất** (28 việc). Bịt: LỚP lấy "HV đang học HOẶC việc gắn đúng lớp này".
8. **Đếm đôi SOS**: việc chính và bước con. Bịt: dùng cách đếm chung `demDongViec(longViecConSos(...))` như `viecTheoEm.ts:60`.
9. **Hoàn tác** việc xong thì mốc phải rút. Bịt: đọc bảng gốc, không đọc nhật ký (nhật ký có 2.280 dòng xếp lịch và nhiều dòng không ghi lộ trình).
10. **Trao đổi PH, lệnh chuyển, việc tay không ghi thuộc lộ trình nào.** Bịt: xếp theo ngày xong so với ngày bắt đầu lộ trình.
11. **Nặng máy**: HT chỉ tải khi mở tab, một gói mỗi lộ trình, số câu cố định; bước con tải khi xổ.

## 6. Câu phải hỏi (1 câu)
**T9-1.** GV dạy một kỹ năng mở khối Công việc của lớp thì thấy gì?
- A. Chỉ việc của mình. (khuyến nghị)
- B. Việc của mình trên cùng, dưới là việc cả lớp, chỉ xem.
- Ví dụ: GV Speaking mở lớp FT ở trên. Theo A thấy phần mình (Mô tả Case, Phương án, Báo cáo PH). Theo B thấy thêm khoảng 8 dòng của GVCN, TVV, CX.
- Phải hỏi vì bạn nói hai câu kéo hai phía: ở hồ sơ HV thì "chỉ hiện việc người đó phụ trách", ở hồ sơ lớp thì "tổng hợp tất cả đầu việc của cả lớp".
- Vì sao A: giống hệt hồ sơ HV nên khỏi nhớ hai luật, và GV vẫn xem được chuyện của HV ở Hành trình.

## 7. PTA tự quyết
Gộp theo tuyến, một tuyến một mốc · tuyến hiện ngay khi mở, việc một bước chờ xong · không lặp việc cả lớp · "Việc khác · n" gập trong từng giai đoạn · Đã xong ở lớp 4 tuần (trung vị 20 việc mỗi lớp, gộp còn 8 dòng; 90 % dưới 27) · ở HS HV không giữ việc đã xong, xem ở Hành trình · việc tay hiện theo người giữ, giao, theo dõi · chuyển lớp hiện ở cả hai lớp · nhóm việc theo tuyến · đổi GV là mốc gập.

## 8. Số đếm và cách đếm
- Việc mở, xong 90 ngày: bảng `nghia_vu` theo loại, `xong_luc` trống / từ 26/09, bỏ dòng không tính; bài chấm mở gồm cả bài chưa tới hạn. Trao đổi PH, đổi GV, nhận tin, tình hình, thẻ duyệt, việc tay: bảng gốc.
- Số mốc: script `soi2/dem-t9.py`. "Đưa hết" cộng test có điểm, Case mở, Case xong, PA, kỳ kết quả, bước SOS, vi phạm, xử lý, Trao đổi PH, họp, chuyển lớp, phiếu bàn giao môn, thi thật, bước tiếp, thẻ duyệt, tạm dừng, quay lại, đổi Target. "Gộp" theo bảng 3a, chưa tính mốc gập là vi phạm lẻ và đổi GV.
- Khác T4 (trung vị 2, 90 % dưới 7, nhiều nhất 20) vì T4 tính Case xong là dòng riêng và chưa tính thi thật.
- Lớp mẫu: `soi2/lop-t9.py`, tên HV và GV đã thay. Việc xong 4 tuần mỗi lớp: 101 lớp, trung vị 20, 90 % dưới 94, nhiều nhất 178.
