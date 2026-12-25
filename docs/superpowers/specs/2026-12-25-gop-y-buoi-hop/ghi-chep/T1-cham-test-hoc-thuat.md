# T1 · Trang đầu GV, hạng mục Học thuật, Chấm Test

> Ghi chép đọc mã và đếm, 25/12 tối. Trái `../luat-moi.md` thì `luat-moi.md` thắng. Đã bị thay: GV L R W dạy hai chi nhánh có thêm ô đổi chi nhánh, lưới vẫn hiện điểm kỹ năng khác (câu 5). Cây hạng mục ở tệp này dùng chung cho mọi màn.

Mã đọc ở main 844d79f58. Web đang chạy 4cf93f54b (#3460). Số đếm trên bản chép 25/12 01:47. Chỉ đọc, chưa chạy gì.
Nguồn lời chủ SP: `loi-chu-sp-2.md` (N477, 12 mục), `loi-chu-sp.md` (N467). v74 đã được duyệt.

## 1. Đang chạy thế nào

**Trang đầu**
- Ai đăng nhập cũng vào `/` (`server/src/routes/index.ts:405`), rồi `web/src/modules/worklist/OverviewPage.tsx:41` đẩy GV **và TVV** sang Công việc. Logo và "Về trang đầu" cũng trỏ `/` (`web/src/App.tsx:426, 266`), nên đổi một chỗ là đủ.
- Vai lấy ở `web/src/modules/worklist/duongTongQuan.ts:9-14`: TVV thắng trước, rồi người có quyền xem số liệu (Head, GĐCN, Admin, CX), còn lại là GV. GV kiêm Head / GĐCN / Admin / Quản trị vào Tổng quan như cũ, không bị đổi.
- Thứ tự menu: `shared/domain/dieuHuong.ts:79-83`, Công việc đứng đầu cho cả GV lẫn TVV.
- Tên "Danh sách học sinh" (N473) vào main ở #3511, **chưa lên web**; web còn ghi "Học viên & Lớp". Chữ này ở: `dieuHuong.ts:58`, `StudentsPage.tsx:357, 534`, `quayLai.ts:82`, `LuuTruPage.tsx:308`, `DanhSachHvLop.tsx:379`, `nhomQuyen.ts:16`, `metrics.ts:273`, `shared/huongDan/` (6 tệp vai), `docs/cam-nang`, bản tiếng Anh.
- GV có cả hai loại lớp mở trang này chỉ thấy **Fast Track** (`StudentsPage.tsx:288-289`). Cột việc của từng HV lấy từ `/my-work`, bấm chip mở panel ngay tại trang.
- Số việc quá hạn cạnh "Công việc" ở thanh trên hiện ở mọi trang (`App.tsx`, `NavItem`).

**Hạng mục "Case & phương án"** (`shared/domain/tongQuan.ts:33-37, 211-226`)

| Hạng mục lớn | Mục nhỏ đang có |
|---|---|
| Chấm bài | Mock Test · Progress / Final · Checkpoint · Speaking · MT cũ · Khác |
| Case & phương án | Nhận Case · Mô tả Case · Phương án · Kết quả PA (gồm Mini Test) · Khác |
| Ý thức & phối hợp | Vi phạm · Phối hợp SOS (gồm xếp lịch họp, kết quả họp) · Trao đổi với PH (gồm Tình hình học) · Khác |
| Hồ sơ & lộ trình | Chuyển lớp · Lộ trình · Xét kỳ vọng sau lên FT · Thi thật · Lịch MT · MT sau ngày thi · Bổ sung hồ sơ · Phân công · Khác |
| Vận hành | Báo cáo PH · Khác |

- Khoá lưu là `case-hoc-thuat`: đổi tên không gãy link cũ, không migrate. Việc tay và mục tự thêm đi theo mục nhỏ (`lonCuaHangMuc`, `tongQuan.ts:259`).
- Cụm "Case & phương án" còn là tên khối kỹ năng trong hồ sơ HV (`KhoiCasePa.tsx`, `NganCase.tsx`, `KhoiTuyen.tsx`…). Khối đó nói đúng về Case, không đổi.

**Head, Admin xem ai chưa chấm**
- Head, GĐCN: Tổng quan có ô "Người quá hạn" và khối theo từng người (`TongQuanVai.tsx:412-420, 182-200`), gộp mọi loại việc, chỉ tính quá hạn.
- Admin: ô "Điểm chưa đủ" → bảng Lớp · Bài · Thiếu · Người phụ trách · Hạn (`TongQuanVai.tsx:453-530`). Gồm cả bài chưa quá hạn.
- Trang Test: chỉ khi mở một lớp mới thấy "Còn chờ: GV (môn)" (`lichTest/HangLop.tsx:37, 164`; cột này chủ SP bỏ 19/11).
- Panel theo từng GV có nút Nhập hộ (`PanelGvTre.tsx`, `server/src/worklist/gvTre.ts`): chỉ tìm thấy khai báo ở `ui/OSo.tsx:69`, không thấy trang nào truyền vào. Có vẻ là mã bỏ không, PTA kiểm lại trước khi dùng.
- **Không chỗ nào tách "chưa chấm" với "chấm thiếu"** (đã nhập vài HV rồi dừng).

**Dòng Chấm Test**
- v74 (`thiet-ke/v74/y/1-cham-test.js:131`, `khung.js:62-70`): một dòng, cột Lớp "2 lớp" / "3 lớp", "Còn 12 bài", hạn sớm nhất, bấm ra panel.
- Web: cột Lớp ở Công việc 99 px, tự nở theo chữ dài nhất (`web/src/index.css:3058-3064`), đủ mã 11 ký tự. Hai mã một hàng dài tới 24 ký tự, khoảng 170 px (tính theo cỡ chữ, chưa đo): cột HV và cột Việc của **mọi dòng** mất khoảng 70 px.

**Trang Test**: tuần mặc định theo vai (N471, `server/src/cham/canCham.ts:558-566`) ở main, **chưa lên web**.

## 2. Luật vướng

| Mã | Ý ngắn | Trái thế nào | Lời mới đủ thay |
|---|---|---|---|
| N44 | Trang đầu GV, TVV = Công việc | GV đổi, TVV giữ | Có (mục 1), chỉ cho GV |
| N473 | Tên "Danh sách học sinh" | Đổi "Danh sách Học Viên" | Có |
| N427 | 5 hạng mục lớn, đúng tên cũ | Đổi một tên, chuyển mục nhỏ | Có (mục 2); vẫn 5, vẫn hai tầng |
| N108, N109 | Phối hợp SOS thuộc Ý thức & phối hợp | Chuyển sang Học thuật | Có (mục 2 cho tự xếp, 6e tách SOS khỏi vi phạm) |
| N39 | Chấm theo lớp + tuần, nhiều dòng | Còn một dòng | Có (v74) |
| N42, N104 | Chấm Speaking là mục riêng ở Công việc | Vào Test | Có (v74, N467 ①) |
| N135 | Hạn trước, rồi lớp | Dòng gộp lấy hạn sớm nhất: không trái | Không cần |
| N120 | Bấm sửa một điểm ở hồ sơ | v74 giữ | Không cần |
| N471 | L R W mở tuần trước | Chấm hết rồi thì mở trang trống | Chưa, xem câu T1-1 |
| N71 | MT0 Speaking rời sau 30 ngày lớp kết thúc | Trái tinh thần N476 | Chưa, xem câu T1-2 |
| N81 | Quá hạn hơn 30 ngày rời Công việc | Giữ | Không cần |
| 19/11 | Bỏ cột "Còn chờ" ở Lịch Test | 3a đòi thấy tên GV ở ngoài | Có, chỉ cho Head, GĐCN, Admin |

## 3. Phương án, đủ để vẽ

**A. Danh sách Học Viên là trang đầu của GV**
- Menu GV: Danh sách Học Viên · Công việc (số) · Test. Logo về Danh sách Học Viên. TVV giữ Công việc.
- Mở ở "Tất cả", **cả FT lẫn lớp thường** (23 trong 46 GV có cả hai). Xếp theo lớp, lớp của mình trên.
- Mỗi đầu lớp: mã lớp, số HV, chip "Chấm Test 6 ›" chỉ khi mình còn bài ở lớp đó, bấm sang đúng lớp ở Test.
- Mỗi HV: chip việc của mình như nay, bấm mở panel tại chỗ. Chip lọc "Có việc quá hạn" giữ chỗ cũ.
- Không thêm khung "việc hôm nay": số ở "Công việc" đã báo, thêm nữa là lặp.
- GV chưa có lớp thì vào Công việc, không vào danh sách trống.

**B. Cây hạng mục mới**

| Hạng mục lớn | Mục nhỏ |
|---|---|
| Chấm bài | Chấm Test (một dòng) · MT cũ · Khác |
| **Học thuật** | Nhận Case · Mô tả Case · Phương án · Kết quả PA · **Phối hợp SOS** · **Tình hình học tập** · **Xét kỳ vọng sau lên FT** · Khác |
| **Ý thức & PH** | Vi phạm · Trao đổi với PH · Khác |
| Hồ sơ & lộ trình | như nay, bớt Xét kỳ vọng |
| Vận hành | như nay |

- Mục rỗng ẩn như nay. GV thấy tới bảy mục nhỏ ở Học thuật. TVV gần như chỉ thấy Ý thức & PH, Hồ sơ. Head thấy cả năm.
- Số cạnh tên là số dòng việc, như nay.
- Trùng tên với tab Học thuật ở HS HV là tốt: cùng nghĩa. Panel ghi đủ "Học thuật · Kết quả PA".

**C. Head, GĐCN, Admin soi ai chưa chấm: một khối, đặt hai nơi**
- Nơi 1: ngay dưới dải số ở đầu trang Test. Nơi 2: Tổng quan, thay ô "Điểm chưa đủ" của Admin, thêm cho Head và GĐCN. Cùng một danh sách, cùng một số.
- Dải (đã có ở v74): Cả chi nhánh · Đã chấm 49 / 93 · Còn · Tuần trước · Tuần này · Quá hạn.
- Khối "Chưa chấm đủ", tên GV hiện sẵn, không phải bấm mới thấy. Mỗi GV một dòng: **Tên · Lớp (1–2 ghi mã, 3 trở lên "n lớp") · Còn · Chưa chấm · Chấm thiếu · Hạn sớm nhất** (đỏ khi qua hạn). Trễ lâu nhất đứng trên. Hiện 6 dòng rồi "Còn 9 GV".
- Bấm dòng: mở ngay dưới, mỗi bài một hàng "MB FT 101 · MT2 W2 DEC · W2 · Chấm thiếu 11/14 HV · 16/12/26 · Mở ›"; Mở sang đúng lớp ở Test, nhập hộ được ngay.
- "Chưa chấm" = kỹ năng của lớp trong tuần đó chưa có điểm nào. "Chấm thiếu" = đã có điểm vài HV. Vắng, đã huỷ, chờ duyệt dời không tính.
- Chỉ đếm bài đã qua tuần thi và bài quá hạn. Tuần đang chạy nằm ở số "Tuần này" của dải, không vào khối (tuần này còn 507 bài, 39 GV: liệt kê hết thì thành nhiễu).
- Hai dòng không phải GV ở cuối: "Speaking chung · chưa ai nhận" và "Chưa có GV".
- Không nút nhắc, không gửi tin. Hết thì "Đã chấm đủ".

**D. Dòng Chấm Test ở Công việc**
- Cột Lớp: 1 lớp ghi mã; 2 lớp ghi hai mã **xếp hai hàng** trong ô (cột giữ 99 px, dòng cao 43–50 px vừa đủ hai hàng chữ 13 px); 3 lớp trở lên "3 lớp".
- Cột HV: "Chấm Test". Cột Việc: "Còn 12 bài" và "W2 DEC" (nhiều tuần thì tuần cũ nhất). Cột Hạn: hạn sớm nhất.
- Lớp và số bài đếm quá hạn cộng tuần trước, như v74; người dạy Speaking cộng thêm tuần này. Đếm kiểu này 14 trong 17 GV thấy đủ mã lớp; cộng cả tuần này thì 35 trong 41 GV chỉ thấy "n lớp". Panel giữ như v74: Tuần thi · Lớp · Còn · Hạn · Chấm ›.
- GV Speaking: phần chấm chung là dòng riêng "Speaking chung · n bài", không cộng vào "của bạn".

**E. Mock Test ở HS Lớp (mục 12), phần chạm mảng này**
- Mỗi HV một hàng: MT gần nhất, L R W1 W2 S Overall, kết quả. Mở hàng ra các MT cũ, mới trên cũ dưới. Bỏ hàng nút chọn đợt MT1, MT2… của v74 ⑧. Ô trống ghi tên GV còn nợ hoặc "Chấm ›". Bấm "MT2" mở phiếu MT tại chỗ.
- Mất theo: nhìn cả lớp trong một đợt. Bù bằng trang Test (chọn tuần, mở lớp).

## 4. Từng vai thấy gì

| Vai | Vào app | Công việc | Test |
|---|---|---|---|
| GV L R W | Danh sách Học Viên | Một dòng Chấm Test, Học thuật | Tuần trước, bài của mình |
| GV Speaking | Danh sách Học Viên | Chấm Test, Speaking chung | Tuần này, đủ lớp |
| GVCN | Danh sách Học Viên | Thêm Ý thức & PH, Hồ sơ | Theo môn dạy; không dạy môn: tuần này |
| GV chỉ chấm chéo, chưa có lớp | Công việc | Speaking chung | Tuần này |
| TVV | Công việc (giữ) | Ý thức & PH, Hồ sơ | Không đổi |
| Head, GĐCN | Tổng quan có khối Chưa chấm đủ | Cả năm hạng mục | Dải và khối ở đầu trang |
| Admin | Tổng quan có khối Chưa chấm đủ | Chỉ Chấm bài | Như Head, nhập hộ |
| BPXL | Kế hoạch Test (giữ) | Xếp lịch họp nay ở Học thuật | Không đổi |
| CX | Tổng quan (giữ) | Phải còn thấy Phối hợp SOS (lỗ 1) | Xem |
| Quản trị | Tổng quan toàn hệ thống | Cả năm | Khối theo chi nhánh |

## 5. Lỗ hổng và cách bịt

1. CX mất việc SOS: máy chủ giấu cả nhóm Case với CX (`server/src/worklist/mywork.ts:2547-2549`). Chuyển Phối hợp SOS vào nhóm đó là mất theo. Giấu theo mục nhỏ (bốn mục Case), không theo hạng mục lớn.
2. Chín tài khoản GV chưa có lớp (ba dạy Speaking) mở app gặp trang trống. Đưa vào Công việc.
3. GV thấy mỗi Fast Track, tưởng mất lớp thường. Mặc định cả hai.
4. Đổi trang đầu kéo theo TVV vì chung nhánh lệnh và chung thứ tự menu. Tách hai vai ở cả hai chỗ.
5. Hồ sơ GV quay lại Công việc vì từng là trang đầu (`quayLai.ts:91-92`). Đổi sang trang đầu mới.
6. Link chuông và link lưu cũ `?nhom=xep-lich`, `kq-meeting` trỏ về Ý thức (`tongQuan.ts:202-204`). Trỏ sang Học thuật.
7. Chip BPXL "Xếp lịch họp" dựa vào nhóm Ý thức (`LopCuaToi.tsx:19`), và chip ở lớp ghi "Case". Sửa cùng lúc, chip ghi "Học thuật".
8. Số "Còn" ba nơi (Test, Tổng quan, Công việc) lệch nhau thì GV cãi. Một hàm đếm, một phép kiểm so ba nơi.
9. Bài Speaking chung không của ai: 141 bài ở 36 lớp. Không có dòng riêng thì Head tưởng đã đủ.
10. GV bấm Chấm Test tới bài lớp HV đã rời: giữ "MT0", tên HV, "nay ở {lớp}" của N475 cả trong khối C và panel.
11. Dải "Của bạn · Quá hạn" của GV Speaking đang đếm mọi lớp (33a, [XM] 2). Chỉ đếm phần mình, phần chung ở số riêng.
12. Hướng dẫn "?" và cẩm nang còn nói Công việc là trang đầu, ghi tên trang cũ. Sửa cùng đợt.

## 6. Câu phải hỏi

**T1-1 (câu cũ 4, trả lời sau cũng được).** GV Listening, Reading, Writing mở trang Test ra tuần trước. Khi tuần trước đã chấm hết thì mở tuần nào?
- A. Tự mở tuần này. B. Vẫn tuần trước, ghi "Đã chấm đủ", GV tự bấm sang.
- Khuyến nghị A: sáng 25/12 có 11 trong 21 GV L R W đã chấm hết tuần trước, mở ra không còn gì để làm mà tuần này còn 199 bài.
- Phải hỏi vì lời cũ là "mặc định sẽ luôn là tuần trước đó".

**T1-2 (câu cũ, Đợt 34 phần 4, trả lời sau cũng được).** Bài Speaking MT0 của lớp cũ được Head dời sang ngày xa, quá 30 ngày kể từ hôm lớp cũ kết thúc. Bài đó còn nằm trong danh sách chấm không?
- A. Còn, tới khi chấm xong (hoặc quá hạn 30 ngày như mọi bài). B. Hết 30 ngày thì tự mất như nay.
- Khuyến nghị A: Head còn dời lịch nghĩa là còn muốn chấm, tự mất thì lặp lại lỗi vừa sửa hôm 25/12.
- Phải hỏi vì mốc 30 ngày do chính chủ SP chọn 25/11 (N71, `server/src/permissions.ts:255-262`), N476 ghi rõ không đụng. Đang có 6 HV của BC BE 30, BC BE 31 (kết thúc 14/12) sẽ chạm mốc giữa tháng 1.

## 7. PTA tự quyết

- Chữ đúng như chủ SP viết: "Danh sách Học Viên"; nhãn ngắn trên máy hẹp "Học Viên".
- TVV giữ Công việc làm trang đầu (lời chỉ nói GV). Vai kiêm như nay.
- Chấm bài giữ riêng, không nhập vào Học thuật: việc của Admin chỉ có mục này, số bài cần thấy ngay.
- Phối hợp SOS, Tình hình học tập, Xét kỳ vọng vào Học thuật. Trao đổi với PH ở lại, vì TVV cần mọi cuộc gọi một chỗ dù gốc là SOS hay vi phạm.
- "Ở ngoài ấy" hiểu là thấy ngay không phải bấm: đầu trang Test và Tổng quan.
- GV L R W hai chi nhánh vẫn chỉ thấy bài mình (8 người). **[ĐÃ THAY: câu 5, có ô đổi chi nhánh]**
- MT 4.1: không SOS, không Báo cáo PH, xếp cuối hàng MT.
- 11 HV lớp MB ELE 79 thiếu Speaking MT0 (tuần 02/11) để yên: quá 30 ngày, 10 em đã có Speaking MT1.
- Tám bài khoá thường cũ: theo câu "Giữ như N476", bài chưa từng có tuần trước ngày khoá mới thì khoá mới thay. Không là việc, không mở lại. Báo chủ SP một dòng kèm tên lớp (CP BE 70, MB BE 115, UB FOU 09), Head muốn chấm thì nhập thẳng ở Test. Chưa kiểm từng bài.
- Cột Lớp hai mã xếp hai hàng.

**Đã trả lời rồi, không hỏi lại:** trang riêng Hồ sơ MT bỏ (6g, 12, v74) · sửa một điểm ở hồ sơ giữ (phiếu MT v74 cho sửa) · 2 lớp ghi mã, 3 lớp ghi số (3b) · không nút nhắc (3a) · bảng Mock Test theo HV (12).

**Đụng mảng khác:** HS Lớp (khung Mock Test theo HV, nút chấm test) · HS HV (timeline mở phiếu MT, tên tab) · SOS (Phối hợp SOS đổi hạng mục, hạn họp) · Vi phạm (tên Ý thức & PH) · Công việc ở HS Lớp dùng chung cây này.

## 8. Số đếm và cách đếm

Nguồn `nghia_vu`, `loai='bai'`, `khong_tinh IS NULL`, `xong_luc IS NULL`, `s_cheo=0`, trừ khi ghi khác. "Tuần đã qua" = `tuan <= 2026-12-14`.

| Gì | Số |
|---|---|
| Bài tuần đã qua chưa có điểm | 285 bài; 272 đã quá hạn, 28 GV, 36 lớp (tính cả chưa quá hạn: 29 GV) |
| Kỹ năng × lớp × tuần × GV | 50 chưa chấm gì (166 bài) · 60 chấm thiếu (119 bài) |
| Tuần 14/12 | còn 69 / 514 bài, 13 GV |
| Tuần 21/12 | còn 507 / 549 bài, 39 GV |
| GV L R W ở tuần 14/12 | 21 người: 11 hết, 8 còn, 2 không có bài |
| GV còn bài, tính tới hết tuần này | 1 lớp: 2 · 2 lớp: 4 · 3 lớp trở lên: 35 |
| GV còn bài 23/11–20/12 (thứ dòng Chấm Test của L R W hiện) | 1 lớp: 8 · 2 lớp: 6 · 3 lớp trở lên: 3 (nhiều nhất 5) |
| Mã lớp đang chạy | dài nhất 11 ký tự (4 lớp), 55 lớp 9 ký tự, 31 lớp 8 |
| GV có lớp | cả hai loại 23 · chỉ FT 21 · chỉ thường 2 |
| Tài khoản chỉ vai GV | 47, 9 chưa có lớp (3 có Speaking) |
| Việc mở nhóm Case hôm nay / chuyển thêm vào Học thuật | 352 / 167 (SOS và họp) |
| Speaking chung tuần đã qua chưa chấm | 141 bài, 36 lớp |

Dòng "50 / 60" lấy cả bài khoá cũ còn trong sổ. Số việc đọc từ sổ, có thể lệch nhẹ so với màn Công việc; chưa so tay với web.
