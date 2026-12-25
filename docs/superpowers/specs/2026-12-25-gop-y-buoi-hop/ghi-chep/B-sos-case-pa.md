# N467 ý ② ③ ⑦ (mẫu chữ): SOS, Case, PA, Kết quả PA

25/12/2026. Chỉ đọc mã (main `edb78cc61`) và đếm trên bản chép `pisa-mig/mig.sqlite` (dữ liệu tới 24/12). Chưa mở web, chưa chạy phép kiểm. Bỏ tutor: xem `C-tutor.md` cùng thư mục; tệp này chỉ nêu chỗ dính tới Case và Kết quả PA (KQ PA).

## 0. Bốn điều phải biết trước

1. **Case và PA hiện sinh ngay lúc chốt điểm, không đợi GVCN chọn bước.** Việc Case nằm rời ở Công việc của GVBM, không có "Quay lại việc chính", không có khối Tuyến. Đó là chỗ "hơi khác biệt" chủ SP nói.
2. **Chỉ đổi số 2 tuần thành 4 tuần ở Quản trị là sai.** Hạn 4 tuần rơi vào thứ Ba tuần 5, mốc hết PA "1 tháng" rơi vào Chủ nhật tuần 5 hoặc 6. PA vẫn phải ghi 2 lần, lần cuối trễ 16–23 ngày sau khi PA đã hết. Phải thêm luật "gần mốc cuối thì ghi một lần ở mốc cuối".
3. **Không đưa Case vào số việc con chặn việc chính.** PA chạy trung vị 32 ngày, việc chính hạn 5 ngày: đưa vào thì việc chính nào cũng quá hạn cả tháng. Hiện 268 Case đang mở có việc chính đã xong.
4. **Kết quả PA hiện viết sơ sài thật:** 6 % có số đo, 14 % nêu phần bài, 14 % nêu hướng tiếp (đếm bằng từ khoá, sai số có).

## 1. Đang chạy thế nào

### 1a. Từ lúc có điểm MT đến khi xong

| Lúc | Máy làm | Ai có việc | Hạn |
|---|---|---|---|
| Nhập điểm, chưa chốt | SOS tạm, Case tạm (`server/src/cases/sos.ts` 395–520, N271) | không | |
| Chốt lượt | Tính SOS 1 / 2 / 3; việc "Chọn bước SOS"; **mỗi kỹ năng dưới kỳ vọng một Case + một PA quy chế chờ** | GVCN: chọn bước · GVBM: Case của kỹ năng mình | GVCN +1 ngày · Case 5 ngày, Gấp / SOS3 3 ngày |
| GVCN bấm Mở tuyến | Sinh bước phối hợp. Bỏ bước = lý do, một thẻ duyệt Head, im 3 ngày thì theo GVCN | GVCN, TVV (báo PH), BPXL + CX / GĐCN (Meeting) | 5 ngày; xếp lịch họp Chủ nhật tuần giao, ≥ 3 ngày |
| GVCN quá hạn | Đêm `moBuocQuaHan` mở đủ bước (`server/src/yThuc/chonBuocSos.ts:153`) | như trên | |
| Hết việc con | Việc chính tự xong (view `v_sos_cha_dem` + 6 trigger). **Không tính Case** (`server/src/yThuc/sosCha.ts:85`) | | |
| MT mới còn SOS | Việc chính cũ "Thay bởi MTn"; PA cũ chạy tiếp, GVBM có việc Chọn PA (Chạy thêm · Thay · Giữ, N331) | GVBM | 3 / 5 ngày |
| MT mới đạt | PA sang Kết quả cuối (`sosAuto.ts:742` `paSangKetQuaCuoi`), **hạn cũ giữ nguyên** | GVBM | |

Bước theo mức (`shared/domain/sos.ts`, Quản trị sửa được): SOS1 Trao đổi HV + Trao đổi PH · SOS2 PH (MT1), PH + GVCN meeting (MT2 trở đi) · SOS3 PH + GVCN meeting (MT1), thêm Meeting CX / GĐCN (MT2 trở đi).
PA quy chế: MT1–2 với SOS1–2 = Tự học 1 tháng · SOS3 = Tutor tới MT kế · MT3 trở lên / RF = Tutor tới lúc thi. Bỏ tutor thì hai ô sau trống.

### 1b. Từng vai

- **GVCN**: Công việc › "Chọn bước SOS" (cùng lớp một dòng "n HV"). Bấm mở việc chính, ô tích sẵn hết, bấm "Mở tuyến". 2 lần bấm nếu để nguyên. Khối "Case & phương án" đang ở cùng panel ngay dưới, nhưng gập và chỉ để xem (`web/src/modules/congViec/PanelViec.tsx` 469–527, `KhoiChonBuoc.tsx`, `KhoiCasePa.tsx`).
- **GVBM**: dòng rời theo loại việc · kỹ năng · lớp · MT (`shared/domain/gopViec.ts` 90–135): Mô tả Case, Thêm PA, Xác nhận PA, Chọn PA, Kết quả PA. Mở ra `NganCase` (`PanelViec.tsx` 264–286) hoặc `CaseLo.tsx`: **không biết HV này còn đang có bước SOS nào khác**.
- **Head**: thấy qua "Tất cả / Của GV", thẻ duyệt, quá hạn. Mở việc chính thấy cả tuyến.
- **TVV**: chỉ có việc báo PH; Mô tả việc đó đã liệt kê kỹ năng + PA + người giữ (N317). BPXL không xem được Case.
- **Case ngoài SOS**: GV thêm tay 119 (đang mở 71), chuyển cấp không đạt kỳ vọng 54. Không có Case "do vi phạm" trong dữ liệu. Không có việc chính, vẫn đứng rời.

### 1c. Kết quả PA

- Kỳ 2 tuần, hết thứ Ba (`shared/domain/hanMacDinh.ts:25`); PA 1 buổi 1 tuần. Kỳ lấy theo cấu hình **ngày PA bắt đầu** (`shared/domain/week.ts` 47–70), nên đổi cấu hình không đụng PA đang chạy.
- **Không hàm đêm nào sinh việc này**: Công việc đọc thẳng `case_interventions.action_due`, hiện từ 2 ngày trước hạn. Quá 30 ngày tự nhảy kỳ kế lúc đọc (N90).
- Chưa tới kỳ thì khoá Lưu, "mở từ {ngày}" (`cases.ts:4534`, N151); chỉ Lưu nháp.
- Form (`web/src/modules/cases/CapNhatTuan.tsx` 672–861): Tiến triển (5 mức)* · Nhận xét* · Số buổi · Người dạy · HV vắng · Quyết định* + lý do · Hoàn thành Case · Ngày ghi. PA Tutor thay Nhận xét bằng dòng buổi có đánh giá tutor; máy ghép các dòng đó thành nhận xét (705 / 713 dòng). Form PA: Loại PA* · Nội dung* · Ngày bắt đầu.

### 1d. Số đếm

| Việc | Số |
|---|---|
| Lớp × MT có SOS | 154; trung vị 3 HV, cao nhất 13; ≥ 5 HV: 47. Số kỹ năng mỗi HV: SOS1 1,1 · SOS2 1,8 · SOS3 3,4 |
| Lớp đúng 5 HV SOS (15 lớp) | 15 Case, 3 GV; mỗi GV trung vị 3 Case, cao nhất 10 |
| Case đang mở (982) | mỗi GV trung vị 19, cao nhất 58 |
| Kỹ năng chỉ thiếu 0,5 | 498 / 1.645 (30 %) |
| PA đang chạy | 887 (Tutor 738, Tự học 87, còn lại 62); chờ xác nhận 102 |
| Lần ghi KQ PA trễ hạn | 579 / 1.335 (43 %) |
| PA đã xong chỉ ghi 0–1 lần | 231 / 405 (57 %); PA đang chạy chưa ghi lần nào: 545 |
| MT cách nhau, theo ngày điểm | trung vị 24–28 ngày (nhiễu vì nhập bù); theo lịch lớp MT1→2 cách 6 tuần, sau đó 4 tuần |

→ Kỳ 2 tuần đang không được làm theo; 1 tháng khớp với cách GV đang làm thật.

### 1e. Chữ GV đang viết (không tên người; câu dài đã chép gọn)

- Mô tả Case, trung vị 84 ký tự (857 Case MT đang mở: rỗng 51, dưới 20 ký tự 49). Kiểu ngắn: "Vắng" · "Không viết hết bài" · "yếu sec 3 dạng gap fill". Kiểu tốt: "Chỉ viết được nửa bài, sai dạng của động từ".
- KQ PA, trung vị 73 ký tự; dưới 20 ký tự 101 lần, để trống 169 (đều là PA Tutor). Kiểu ngắn: "Không xếp được ca" · "He can speak well". Kiểu tốt: "Tự học 4/4 buổi, Matching heading 4/7, còn chậm hơn 30 phút một bài".
- Nhóm nguyên nhân: 1.587 Case có, "Khác" 298 (19 %). Ô nhóm lúc nhập điểm MT: 1.438 / 5.200 ô.

## 2. Luật liên quan

| Mã | Nội dung | Tình trạng |
|---|---|---|
| N434 | SOS chốt, GVCN chọn bước rồi tuyến mới mở; bỏ bước = lý do + thẻ Head | còn; đặc tả ghi "không đổi Case / PA" → **ý ③ sửa câu này** |
| N334, N179 | Bước bị bỏ tạm dừng 3 ngày, Head im thì theo người gửi | còn |
| N8, N364 | Mô tả Case lấy từ nhận xét MT; chưa có Mô tả thì chưa chọn PA | còn |
| N91, N139, N251 | Một HV một việc chính SOS; danh sách không lồng việc con; một khung panel | còn |
| N253, N258 | Case / PA không tự thêm người theo dõi; việc chính SOS tự có GVCN, Head, GĐCN | **ý ⑨ thêm GVBM, TVV → trái** |
| N374, N409 | Làm riêng từng HV; cùng lớp cùng loại việc vẫn một dòng "n HV" | còn |
| N131, N151 | KQ PA 2 tuần / lần, đủ kỳ mới ghi; PA 1 buổi 1 tuần | **ý ② sửa 2 tuần → 1 tháng** |
| N54, N339, N107, N163 | Dòng Tutor, đánh giá tutor; chuyển cấp không đạt sinh Case + PA Tutor | **ý ⑦ bỏ phần tutor** (xem C) |
| N325 | Đổi hạn chỉ áp cho PA bắt đầu từ ngày áp dụng | còn; nếu đổi cả PA đang chạy thì phải ghi luật mới |
| N331, N332 | MT mới còn SOS: Chọn PA; PA bị thay còn nợ Kết quả cuối | còn |
| N138 | Mô tả / Kết quả không trần chữ (mã: 10.000); nhận xét MT còn trần 500 | còn, hợp "càng chi tiết càng tốt" |

## 3. Ý mới đụng gì

**GVCN chọn kỹ năng**
- `chonBuocSos.ts`: `xemChon`, `moTuyen`, `hoanTacMoTuyen`, `duyetBoBuoc`, `chayBuocBiBo`, `moBuocQuaHan`; `KhoiChonBuoc.tsx`; thẻ `bo_buoc_sos`; `sosAuto.ts` 1029–1165.
- **Quyền**: nay chỉ người giữ Case hoặc Head gửi được "Không cần theo dõi". GVCN chọn cho kỹ năng của GV khác là quyền mới; phải kiểm GVCN đúng lớp, đúng lượt.
- **Đụng nhau**: GVBM có thể đã xác nhận PA trước khi GVCN chọn. Bỏ kỹ năng lúc đó thì PA dừng.
- Mô tả "Trao đổi với PH" liệt kê Case (N317): kỹ năng bị bỏ phải ghi "không cần PA", không thì TVV nói sai với PH. Hoàn tác "Mở tuyến" 60 giây phải trả lại cả Case đã bỏ.

**Case trong tuyến**
- `mywork.ts` 1542–1900, `tuyen.ts` 1203–1229, `KhoiCasePa.tsx`, `PanelViec.tsx`, `CaseLo.tsx`, `gopViec.ts`, chuông mở Case, link cũ `case-{id}` (giữ nguyên, chỉ thêm đường về việc chính).
- 397 / 1.673 Case nối từ 2 MT trở lên: Case thuộc tuyến của **MT mới nhất**, tuyến MT cũ chỉ còn để xem.
- 284 / 857 Case MT đang mở không có việc chính (dữ liệu cũ): phải hiện như nay, không có đường về, không báo lỗi.

**KQ PA 1 tháng**: chỗ viết cứng 2 tuần phải sửa
- `week.ts:34` (−14 ngày) · `display.ts` 389–404 `kyGhiKetQua`, `nhanTuanGhiKetQua` (chia 14, "ghi bù n kỳ") · `quyChe.ts:21` · `quyCheCase.ts:19` · `loaiYeuCau.ts:303` · `CapNhatTuan.tsx:306, 722` · hướng dẫn `gv.ts:153, 405, 650` · bản tiếng Anh.
- Khoá N151 dài gấp đôi: MT mới đạt sau 2 tuần thì GVBM phải chờ thêm 2 tuần mới ghi Kết quả cuối, Case treo.
- Đổi hạn PA đang chạy = một lần cập nhật `action_due`: thử trên bản chép, nhật ký cũ → mới để trả lại.
- Phép kiểm: `prKyKqPa`, `prQtv2Han`, `prDot10`, `prN434`, `prSos`, `prChamTrung`, `prHd`.

**Chỗ dễ mất chữ**: mẫu chèn sẵn mà tự lưu thì thành "đã có mô tả" giả; nháp KQ PA cũ (4 nháp Tutor, theo C) phải giữ.

## 4. Phương án

### 4a. GVCN chọn kỹ năng cần PA

| | Người dùng thấy | Bấm | Được | Mất | Cỡ |
|---|---|---|---|---|---|
| **A1 (chọn)** | Màn "Chọn bước SOS" có thêm phần "Kỹ năng cần PA" ngay dưới các bước, cùng nút Mở tuyến | +0 nếu để nguyên; bỏ 1 kỹ năng = bỏ tích + lý do | Một chỗ, một lần, một thẻ Head | GVBM chờ tối đa 1 ngày | vừa |
| A2 | GVCN chọn sau, ngay ở khối Case & phương án | +1 việc | Không đụng N434 | Hai lần quyết, hai thẻ; GVBM làm thừa | vừa |
| A3 | Như nay, GVBM tự gửi "Không cần theo dõi" | 0 | Không làm gì | Không đúng ý chủ SP | không |

A1 chi tiết:
- Mỗi kỹ năng một dòng ô tích: `Listening 4.5 · thiếu 1.0 · MT trước 4.5`. Xếp thiếu nhiều lên trước. **Tích sẵn hết** (như các bước). Dữ liệu đã có trong `CASE_LUOT_JSON`, 0 request thêm.
- Bỏ tích → ô Lý do ngay dưới (≥ 3 chữ cái, như bước). Đi **chung một thẻ** với bước bị bỏ, Head duyệt một lần. Head / GĐCN / QT chọn thì bỏ thẳng.
- Trong 3 ngày chờ: Case kỹ năng đó tạm dừng, không ra việc. Duyệt hoặc im → đóng Case + huỷ PA bằng `apDungKhongTheoDoi`. Từ chối → Case ra việc, hạn tính lại.
- Kỹ năng **đang có PA chạy** từ MT trước: dòng ghi "đang chạy · Tự học". Bỏ tích = không thêm PA mới, PA cũ chạy tiếp, Case không đóng.
- GVBM: việc Case của lượt này chỉ ra Công việc khi tuyến mở. Hạn tính từ lúc mở. GVCN quên thì đêm mở đủ kỹ năng.
- Case vẫn tạo lúc chốt như nay (hồ sơ HV, báo cáo không đổi); chỉ giấu việc. GVBM muốn mô tả sớm thì mở Case ở hồ sơ HV vẫn được.

### 4b. Case là việc con trong tuyến SOS

| | Cách làm | Được | Mất | Cỡ |
|---|---|---|---|---|
| **B1 (chọn)** | Case **hiện** như việc con: một HV một việc chính, trong đó mỗi kỹ năng một dòng việc con. Thân panel Case giữ nguyên, thêm "Quay lại việc chính" + khối Tuyến | Đúng ý "task con trong tuyến SOS", không migrate, việc chính vẫn tự xong | Việc chính xong mà Case còn chạy: phải ghi rõ "Case đang chạy" | vừa |
| B2 | Case là việc con thật trong bộ đếm (đổi view + 6 trigger) | Một luật cho mọi việc con | Việc chính treo và đỏ cả tháng; phải migrate view + trigger | lớn |
| B3 | GVBM cũng một dòng mỗi HV | Một HV một dòng ở mọi vai | GVBM **nhiều dòng hơn** (6 so với 5), trái N409 | vừa |

B1, từng vai thấy gì:

| Vai | Ở Công việc | Trong việc chính SOS |
|---|---|---|
| GVCN | Một dòng mỗi HV: `HV · SOS2 · MT2 · 1/3 việc con` | Bước phối hợp, rồi từng kỹ năng: `Listening · Chờ mô tả · người giữ · hạn`. Bấm vào mở Case tại chỗ, ‹ về việc chính |
| GVBM | Vẫn dòng của mình theo lớp · kỹ năng · loại việc, "n HV" bấm mở ra từng HV. Tên dòng thêm mã SOS | Từ Case bấm "Quay lại việc chính" thấy cả tuyến; chỉ làm được phần mình |
| Head | Một dòng việc chính trong Đang theo dõi (N258), không thêm dòng Case | Cả tuyến, kể cả ai đang giữ Case nào |
| TVV | Việc báo PH như nay | Kỹ năng, PA, người giữ; kỹ năng bị bỏ ghi "không cần PA" |
| BPXL | Không đổi | Không thấy phần Case (quyền như nay) |

- Đếm việc con ở dòng GVCN **không cộng Case** (giữ `con_mo`); Case có trạng thái riêng trên dòng của nó.
- Case ngoài SOS (125 đang mở) giữ nguyên, không có "Quay lại việc chính". KQ PA không thành việc con cấp ba: nó là bước hiện tại của Case (Mô tả → PA → Kết quả), đúng luật không lồng.
- Ý ⑨: chỉ thêm GVBM giữ Case + TVV vào người theo dõi của **việc chính SOS**, một dòng mỗi HV. Không thêm ở từng Case, không thì "Đang theo dõi" đầy lại như trước N253.

### 4c. Kết quả PA 1 tháng một lần

| | Cách | Số lần ghi của 666 PA quy chế đang chạy, tới hết PA | Nhận xét |
|---|---|---|---|
| Nay | 2 tuần | 2.134 | 43 % ghi trễ |
| K1 | 4 tuần, để nguyên công thức | 1.302 | 470 / 666 PA có lần cuối trễ hơn 14 ngày sau khi PA hết. Không dùng |
| **K2 (chọn)** | 4 tuần; mốc cuối còn dưới 2 tuần thì gộp vào Kết quả cuối, hạn thứ Ba sau mốc | 897 | PA 1 tháng ghi đúng 1 lần, PA tới MT kế 1–2 lần |
| K3 | Ghi theo từng MT, không theo tháng | chưa đếm | MT hoãn / huỷ thì không ai ghi; MT1→2 cách 6 tuần |

K2 chi tiết:
- PA "tới MT kế" có mốc = Chủ nhật tuần MT, nên Kết quả cuối tự rơi ngay sau MT. Không cần luật gắn MT riêng.
- **MT kế chốt sớm hơn hạn**: mở khoá ghi ngay (kỹ năng đạt → Kết quả cuối, hạn chốt + 3 ngày; còn SOS → việc Chọn PA như nay).
- PA kết thúc sớm: ghi lúc kết thúc, như nay. PA 1 buổi vẫn 1 tuần. PA đang chạy: kỳ đã tới hạn hoặc quá hạn (139) **giữ nguyên**, ghi xong thì kỳ kế theo 4 tuần. Kỳ chưa tới thì dời sang hạn mới. Không việc nào biến mất khi đang nợ.
- Form: **một ô Kết quả**, có mẫu (4d). Nhãn "Tiến triển (2 tuần)" thành "Tiến triển". Giữ 5 mức vì Phân tích hiệu quả PA dùng. Bỏ dòng tutor, đánh giá tutor, Người dạy. Bỏ hẳn Số buổi hay giữ tuỳ chọn: theo C.
- Cỡ: vừa. Làm chung đợt với bỏ dòng tutor (PR-T2 trong C) để `CapNhatTuan.tsx` sửa một lần.

### 4d. Mẫu chữ

- M1, chữ mờ trong ô (như ô nhận xét MT đang có, `web/src/modules/fasttrack/NhanXet.tsx:17`): cỡ nhỏ, không rủi ro, nhưng gõ chữ đầu là mất mẫu.
- **M2 (chọn)**: bấm vào ô trống thì các dòng mở đầu hiện sẵn, con trỏ ở dòng một. Không nút, không bước. Dòng để trống tự bỏ khi lưu. **Chỉ có dòng mở đầu = ô rỗng**: không tự lưu, không tính là có mô tả (kiểm cả ở máy chủ). Ô đã có chữ (chép từ nhận xét MT) thì không chèn. Cỡ nhỏ.
- M3, chia thành 3–4 ô bắt buộc: chữ đều nhất nhưng thêm ô, trái "một ô".

**Mô tả Case (và ô nhận xét MT, cùng mẫu vì chữ chép sang Case)**, chữ mờ sau mỗi nhãn là ví dụ:

| Dòng | Listening | Reading | Writing | Speaking |
|---|---|---|---|---|
| **Sai ở:** | Section 3, dạng điền bảng, đúng 3/10 | Passage 3, True/False/Not Given, đúng 2/6 | Task 2, thân bài 2 chưa có ví dụ | Part 2 nói được 50 giây |
| **Vì:** | nghe được từ khoá nhưng không kịp ghi | đọc chậm, đoán theo từ giống | chưa lập dàn ý, câu phức sai | thiếu ý, hay dừng để sửa |
| **Ví dụ:** | "accommodation" viết sai 2 lần | câu 31, 33 bỏ trống | "people is", lặp "important" 5 lần | "he go", bỏ đuôi -s |

**Kết quả PA**, một mẫu cho mọi kỹ năng, chỉ ví dụ khác:

| Dòng | Ví dụ Listening / Reading | Ví dụ Writing / Speaking |
|---|---|---|
| **Đã làm:** | 6 đề Section 3, 4/4 buổi tự học | 4 bài Task 2, chữa 3 bài |
| **Tiến bộ:** | từ 3/10 lên 6/10 | 5.0 lên 5.5, đủ mở bài và kết bài |
| **Còn vướng:** | dạng Matching, chính tả | câu phức, ví dụ chung chung |
| **Tháng tới:** | 2 đề Matching mỗi tuần, ghi lỗi chính tả | viết dàn ý trước, học 10 câu mẫu |

- Kết quả cuối: thay "Tháng tới" bằng "**Kết luận:** đạt / chưa đạt, cần gì tiếp". Bản tiếng Anh (có GV viết tiếng Anh): Mistakes / Why / Example · Done / Progress / Still weak / Next month. Không chặn thêm ngoài mức 8 ký tự đang có.
- **Nguyên nhân**: giữ. Đang dùng ở Phân tích hiệu quả PA (`server/src/phanTich/hieuQuaPa.ts:153`), xuất MT, HV & Lớp, hồ sơ HV. Bỏ thì bảng "vấn đề → PA nào hiệu quả" mất hàng. Đề xuất: hàng nút chọn nhanh đặt dưới ô Mô tả, không bắt buộc.

### 4e. Số việc trước và sau

Một lớp 5 HV SOS3, mỗi HV 3 kỹ năng, 3 GV (tính tay, PA 1 tháng; PA tới MT kế thì nay 2,6 lần ghi, sau 1,2):

| | Nay | Sau, GVCN để nguyên | Sau, mỗi HV bỏ 1 kỹ năng |
|---|---|---|---|
| Case | 15 | 15 | 10 |
| Xác nhận PA | 15 | 15 | 10 |
| Lần ghi kết quả tới hết PA | 45 | 15 | 10 |
| Tổng cả lớp (mỗi GV) | 60 (20) | 30 (10) | 20 (6–7) |

Toàn trung tâm (đếm thật, hạn tới 27/12, 45 GV):
- Việc Case lẻ mỗi GV: trung vị 8, cao nhất 28. Dòng sau gộp: trung vị 5, cao nhất 20. B1 giữ đúng số dòng này; B3 lên 6 và 23.
- Lần ghi KQ PA: 2.134 → 897, giảm 58 %.
- **Phần giảm chắc chắn đến từ kỳ 1 tháng.** Chọn kỹ năng chỉ giảm khi GVCN thật sự bỏ; tích sẵn hết thì có thể không giảm gì. Nếu GVCN bỏ hết kỹ năng chỉ thiếu 0,5: SOS3 còn 2,4 kỹ năng (từ 3,4), Case giảm khoảng 30 %.

### 4f. Thứ tự làm

1. KQ PA 1 tháng + một ô + mẫu + bỏ dòng tutor + đổi hạn PA đang chạy (một PR; giảm việc cho GV nhiều nhất). Không đổi bố cục màn.
2. GVCN chọn kỹ năng (một PR; quyền + hoàn tác, cần `/code-review high`). Cần mockup nhỏ cho màn chọn.
3. Case hiện trong tuyến + "Quay lại việc chính" + người theo dõi ý ⑨ (một PR; cần mockup vì đổi khối Case & phương án).

## 5. Câu phải hỏi chủ SP

1. **GVBM có đợi GVCN chọn kỹ năng rồi mới có việc Case không?** Khuyến nghị: có, tối đa 1 ngày, không thì GVBM làm xong rồi mới bị bỏ.
2. **Kỹ năng GVCN bỏ có qua Head duyệt như bước SOS không?** Khuyến nghị: có, chung một thẻ, Head im 3 ngày thì theo GVCN.
3. **Kỹ năng chỉ thiếu 0,5 có để sẵn ô trống (không tích) không?** Khuyến nghị: vẫn tích sẵn lúc đầu; nếu mục đích chính là giảm việc thì để trống nhóm này, giảm khoảng 30 % Case.
4. **PA đang chạy đổi sang 1 tháng luôn hay chỉ PA mới?** Khuyến nghị: đổi luôn, trừ kỳ đang nợ. Để riêng PA mới thì vài tháng nữa GV vẫn thấy hai nhịp lẫn nhau.
5. **Nhóm nguyên nhân giữ hay bỏ?** Khuyến nghị: giữ, không bắt buộc.
6. **Ý ⑨ thêm GVBM và TVV theo dõi việc SOS: một dòng mỗi HV, hay từng Case cũng vào?** Khuyến nghị: một dòng mỗi HV; từng Case vào thì trái N253 và danh sách rối lại.
7. Bỏ tutor thì SOS3 / MT3 trở lên bắt buộc PA gì: hỏi chung ở `C-tutor.md`.

## Chưa kiểm / đoán

- Đoán: chữ mờ một mình không đủ làm GV viết kỹ hơn (ô nhận xét MT đã có chữ mờ, chữ vẫn ngắn); chưa hỏi GV.
- Bảng 4e lớp mẫu là tính tay. 897 / 1.302 / 2.134 là mô phỏng theo công thức hạn, trên PA có mốc cuối; PA chưa có ngày thi (172) không tính vào.
- "6 % có số đo…" đếm bằng từ khoá, có thể sót cách viết khác. Chưa mở web xem khối Case khi việc chính đã xong.
