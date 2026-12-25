# Khung v75: bố cục từng màn (PTA, 25/12/2026)

Bản nháp của PTA để vẽ `thiet-ke/v75/`. Chủ SP CHƯA duyệt bố cục nào ở đây; chưa code phần đổi bố cục khi mockup chưa duyệt (K10). Luật nghiệp vụ nằm ở `luat-moi.md`; chỗ nào trái nhau thì `luat-moi.md` thắng.

PTA chỉ cần đọc tệp này và `luat-moi.md`. Ghi chép T1–T9, V1–V2 để người vẽ đọc phần của mình (mục 7).

## 1. Các cách đã cân nhắc

| Cách | Được | Mất |
|---|---|---|
| ① Mở rộng khuôn v74 trên màn chụp từ web thật | sát web, bấm được, sửa nhanh | phải chụp nền (đã chụp đủ 123 màn) |
| ② Vẽ HTML mới từ đầu | tự do | dễ lệch web |
| ③ Dựng bằng mã web trên dữ liệu giả | giống nhất | nặng, làm trước khi duyệt là trái K10 |

Chọn ①. Mỗi màn đổi bố cục vẽ hai phương án: ① đúng hệ, ② vượt khung, kèm khuyến nghị; ② không hơn thì nói thẳng và chỉ vẽ ①.

## 2. Khung ngoài của tệp mockup

- Một thanh 44 px, nhìn rõ là không thuộc web: đổi vai (GV · GVCN · TVV · Head · GĐCN / CX · BPXL · Admin), mục lục theo số góp ý của chủ SP, ‹ ›, nút "Chỗ mới".
- Màn nối nhau như app thật, cùng một bộ lớp, HV, người, việc, hạn.
- Gửi MỘT tệp HTML bấm được. Chữ từ 15 px, thoáng, một điểm nhìn chính mỗi màn.

Mục lục: 1 Danh sách Học Viên (góp ý 1, câu 22) · 2 Công việc (2, 3b) · 3 Test và ô chấm (3, câu 4, 5) · 4 Mô tả Case, Kết quả PA · 5 SOS, Đang theo dõi, Duyệt · 6 Hồ sơ HV, Hành trình · 7 Vi phạm · 8 Hồ sơ Lớp, Phân tích lớp, Mock Test theo HV (8, 12) · 9 Phân tích SOS · 10 Tổng quan: ai chưa chấm (3a) · 11 Chuyển lớp, bàn giao (câu 8) · 12 Việc nào hiện ở đâu (Ngoài lề).

## 3. Dữ liệu chung

Hôm nay = thứ Hai 14/09/26 (W3 SEP). Tên đều là tên giả có sẵn trong nền.

- **Lớp:** MB FT 101 (33 HV; GVCN dạy L R Trần Ngọc Hà · W1 Lê Minh Khoa · W2 Cao Khánh Linh · S Phạm Thu Trang) · MB FT 102 · MB FT RF 12 (GVCN Lê Minh Khoa) · MB FOU 12, MB FOU 15 (lớp thường).
- **Người:** TVV Phan Mai, Lê Thu · Head Nguyễn Khánh Vy · GĐCN Hoàng Quốc Bình · BPXL Lương Thu Trang.
- **HV:** Trịnh Bảo Ngọc (MT1 5.0, kỳ vọng 5.5, SOS 2 · R, W, Target 6.5) · Lê Quang Huy (MT1–MT3, MT4 W2 OCT, Overall 6.5, ba vi phạm chờ xử lý) · Kiều Thảo Nhi, Ngô Bảo Châu (SOS 3 · L, R, W, S) · Vũ Hải Đăng (vi phạm quá hạn 08/09/26) · Kiều Minh Đức (2 vi phạm, 16/09/26) · Đinh Gia Huy (đã sang MB FT RF 12, "HV cũ" ở FT 101).
- **Hạn của tuyến mở hôm nay:** Chọn bước 15/09/26 · Mô tả Case, PA, GVCN gặp HV, Trao đổi với PH, Xếp lịch họp 20/09/26 · Kết quả họp 27/09/26 · Xử lý vi phạm, Head duyệt 17/09/26 · vào lớp mới 21/09/26 thì bàn giao 20/09/26.

## 4. Từng màn

### 1 · Danh sách Học Viên
- **Ai, để làm gì:** GV mở app là vào đây: lớp nào còn bài, HV nào có việc của mình. Trang đầu đứng đầu thanh trên: Danh sách Học Viên · Công việc · Test. Vai khác giữ thứ tự cũ. GV chưa có lớp vào Công việc.
- Lần đầu mở "Tất cả" (Fast Track lẫn lớp thường), sau đó nhớ lựa chọn. Nút loại lớp ghi số quá hạn.
- Mỗi lớp một nhóm; đầu lớp có "Chấm Test n ›" khi mình còn bài. Chip việc của mình mở khung tại chỗ.
- Cột: Học viên (ngày sinh nhỏ) · Đầu vào · Target · Dự kiến thi · TVV · Cần chú ý (chip SOS, bậc ý thức; trống thì để trống) · Việc của bạn · ⋯. Dòng một hàng, khoảng 44 px thay 60 px. Điểm test chi tiết xem khi bấm HV.
- Giữ tab Tất cả · Đang SOS · Lịch thi, Lưu trữ, Xuất Excel, + Thêm học viên, Thu gọn.
- **Lọc ô tích, hai cách:** ① hộp Lọc ở hàng trên, mỗi ô có số, dưới có dòng "42 HV · Bỏ lọc"; ② cột ô tích bên trái luôn thấy. Khuyên ①, bảng rộng hơn.
- Trạng thái: GV dạy cả hai loại lớp, lớp 33 HV, lọc không ra ai, GV chưa có lớp.

### 2 · Công việc
- Cây hạng mục mới (mục 1 `luat-moi.md`). Chấm Test một dòng mỗi tuần: 1–2 lớp ghi mã lớp, từ 3 lớp ghi số lớp; bấm sang Test. Speaking chung là dòng riêng. Bài ở nhiều tuần thì mở tuần cũ nhất còn bài.
- Một hàm đếm "Chấm Test n" cho Danh sách, Hồ sơ Lớp, Công việc, Test (quá hạn + tuần trước; Speaking thêm tuần này).
- Cột "Lớp của tôi" đổi chip: Chấm Test · Học thuật · Ý thức & PH · Hồ sơ · Vận hành.
- Hồ sơ HV và Hồ sơ Lớp dùng cùng cây, cùng kiểu dòng.

### 3 · Test và ô chấm điểm
- GV L R W mở tuần trước, chấm hết thì mở tuần này. Dạy hai chi nhánh có ô đổi chi nhánh ghi số còn từng nơi. Lưới giữ đủ kỹ năng khác, chỉ đọc.
- **Khối "Chưa chấm đủ"** (Head, GĐCN, Admin; đầu Test và Tổng quan. N484: thêm GVCN, chỉ lớp mình chủ nhiệm, ở đầu Test và một dòng ở Hồ sơ Lớp): Tên · Lớp · Còn · Chưa chấm · Chấm thiếu · Hạn sớm nhất. 6 dòng rồi "Còn n GV". Bấm dòng mở từng bài ngay dưới, "Mở ›" sang đúng lớp. Cuối có "Speaking chung · chưa ai nhận", "Chưa có GV". Hết thì "Đã chấm đủ". Không nút Nhắc.
- Dải "Của bạn · Quá hạn" của GV Speaking chỉ đếm phần mình.
- **Hộp chấm Fast Track:** chân hộp Vắng (vàng) cạnh Lưu · đóng, Lưu · bài tiếp ›. ⋯ đầu hộp giữ đủ, Huỷ điểm màu đỏ; Admin thêm xoá từng kỹ năng khỏi lượt, có hỏi lại.
- **Lưới lớp thường:** không có nút Lưu, nên thêm dải chân lưới cho ô đang chọn: tên HV · môn · Lưu · Vắng → huỷ bài (vàng) · ⋯. Vẫn gõ thẳng, rời ô tự lưu. Hết nút nổi đè ô khác.
- **Bài quá 30 ngày:** ra khỏi danh sách việc và khối trên; cuối khối có "Quá 30 ngày · n bài ›" sang Lưu trữ. Ô ghi "GV chưa chấm"; GV môn đó, Head, Admin bấm mở hộp chấm tại chỗ (kể cả ở Hồ sơ), người khác chỉ đọc. Không tính là dưới kỳ vọng.

### 4 · Mô tả Case, Kết quả PA
- Theo mục 3 `luat-moi.md`. Quyết định không chọn sẵn ở kết quả từng kỳ; kết quả cuối chọn sẵn "Kết thúc Case", lối kia "Tiếp tục theo dõi".
- Dòng "Bài / dạng bài + kết quả" thêm được nhiều dòng, gõ tự do.
- Trạng thái: chỉ có nhãn (không lưu được), chưa chọn quyết định, Giữ nguyên (ô Hướng cải thiện), Điều chỉnh, kết quả cuối hai lối.

### 5 · SOS, Đang theo dõi, Duyệt
- GVCN chọn kỹ năng và bước. GVCN kiêm GV bộ môn: sau "Mở tuyến" có nút "Tiếp" sang Case của mình trong cùng khung.
- TVV thấy "GV đang chọn · hạn", "chờ Head duyệt bỏ". Tuyến mới có dòng "SOS trước · MT1 ›". TVV không đợi PA.
- Đang theo dõi: "Đang phối hợp" mở sẵn, "Chỉ còn Case · n" gập; Head, GĐCN gộp theo lớp.
- **Duyệt ①** dòng gập: ô chọn · HV, lớp · Loại · cũ → mới · người gửi · hạn · Từ chối · Duyệt. Mở tại dòng ra khối cố định: Hiện tại | Đề nghị · Lý do · Căn cứ · Duyệt thì | Từ chối thì · Quá hạn · Tuyến (gập). **②** danh sách trái, chi tiết phải.
- Bỏ kỹ năng và bỏ bước là MỘT thẻ, duyệt cả thẻ. Giữ lọc nhóm, Đã xử lý · 30 ngày, chọn nhiều, Trả lời (xin ý kiến).

### 6 · Hồ sơ HV, Hành trình
- Khung đầu: hàng người TVV | GVCN và GV từng kỹ năng. Ba nhóm cách nhau vạch mờ: Điểm (Overall, Kỳ vọng, Thiếu nhiều nhất) · SOS và PA · Ý thức. Dưới là Đường tới Target. Cột phải Công việc theo vai.
- Chuyển lớp cùng lộ trình là một dòng cạnh tên lớp, bấm ra phiếu. Quay lại luôn về Hồ sơ Lớp.
- **Hành trình:** tab cuối, dọc, mới ở trên, chia giai đoạn bằng test. Đầu nhóm trái là tên giai đoạn, phải là số việc. Một tuyến một mốc; bấm mốc ra khung việc hoặc phiếu MT.
- Bấm "MT 3" mở phiếu tại chỗ; bấm điểm môn mình thì sửa ngay.

### 7 · Vi phạm
- Bốn tầng dọc, chữ nhỏ dần: Cần xử lý · Đang chờ · Bậc của HV · Lịch sử. Bấm vi phạm nào cũng ra khung có nút chính "Xử lý" (trừ đã xoá, lộ trình cũ).
- Một loại vi phạm. GV có ô đề xuất nâng bậc, mặc định tắt. Nút "Không nâng bậc VP" cần lý do.

### 8 · Hồ sơ Lớp, Phân tích lớp, Mock Test theo HV
- Thẻ đầu hai cột, cùng họ với Hồ sơ HV. Trái: tên lớp, hàng người (TVV | GVCN và GV đủ kỹ năng), bốn ô Mock Test · SOS · Test kế · Ý thức. Phải: xem nhanh Công việc (GVCN có tầng, lãnh đạo một loạt hạn gần nhất trước), "Xem thêm ›" cuộn xuống và mở khung.
- Khung Công việc riêng gập sẵn, một hàng: số, quá hạn, chip theo cây, nút "Chấm Test · n" nền đậm. ② cột phải dính 320 px; khuyên ①.
- Bảng Tổng hợp: Học viên · Đầu vào · Target · Kết quả (Đạt / SOS n, dưới ghi MT) · Case đang mở · Ngày thi · TVV · ⋯. Điểm từng kỹ năng ở cách xem Test: mỗi HV một dòng, xổ MT cũ.
- Phân tích lớp: ba câu trả lời chữ to (kỹ năng yếu, vấn đề gặp nhiều, phương án hiệu quả không), một bảng yếu nhất lên đầu, mở dòng ra HV và vấn đề.

### 9 · Phân tích SOS
- Bảng kỹ năng × phương án thay "PA nào hiệu quả". Hiệu quả đo bằng điểm MT sau. Mẫu dưới 5 không hiện %. BPXL không thấy.

### 10 · Tổng quan
- Thêm khối "Chưa chấm đủ" như màn 3; không lặp ở "Người quá hạn".

### 11 · Chuyển lớp, bàn giao
- Ô tích "Tạo bàn giao". Không tích: tin "Nhận Case · n HV", dòng "Nhận từ [GV cũ]" trong Case. Chuyển lớp hiện ở cả hai lớp. Lớp mới chưa có GV môn: "Chờ phân công GV".

### 12 · Việc nào hiện ở đâu
- Bảng loại việc × nơi hiện theo T9 mục 3a, sửa: bỏ việc nhắc nhở; Trao đổi với PH do SOS nằm ở Ý thức & PH; việc tay gắn HV vào "Việc khác · n" từ lúc tạo.

## 5. Chỗ xấu của web nay phải hết

Thẻ Duyệt dài, chữ xuống ba dòng · Phân tích lớp chỉ có bảng Đạt theo kỹ năng · khối "Cần chú ý" ở Hồ sơ HV hiện cả việc người khác · Hồ sơ Lớp không có TVV ở hàng người, còn nút "Nhập điểm" · Danh sách nhiều cột, nhiều dấu "–" · Tổng quan không biết ai chưa chấm bao nhiêu bài · "Vắng → huỷ bài" đè ô khác.

## 6. Luật hình và cách dựng

- `DESIGN.md` "Luật đồng bộ (v60)", "NHẸ HƠN", "V6": bo 4 · 8 · 12 · tròn; nút cao 36 / 32 / 28; đang chọn = nền `--accent-soft` + viền 1 px đủ bốn cạnh; hạn chỉ tô màu chữ, dd/mm/yy; mỗi dòng tối đa 2 chip; cột cân hết bề ngang, số căn giữa; khung việc 800 px ở 1440; không thẻ lồng thẻ, không điều khiển trong đầu bảng.
- Chép `dung.mjs`, `khung.js`, `khung.css` từ `thiet-ke/v74/`. Phải sửa:
  - Thanh ngoài còn 44 px: ba chỗ `top:148px` thành 100 px (`[data-pn]{--pn-top}`, `#root [role=dialog].fixed`, `--k-dau` trong `moPanel`).
  - `chung()`: "Danh sách học sinh" thành "Danh sách Học Viên", bỏ mục Tutor, "Case & phương án" thành "Học thuật", "Ý thức & phối hợp" thành "Ý thức & PH". `MAU` theo nhãn mới.
  - `1-cham-test.js`: `choLrw()` đang xoá cột môn khác, phải giữ chỉ đọc; `hop()` đưa `data-vang` xuống chân, thêm ⋯; `congViec()`, `gopCham()` ghi rõ hai mã lớp.
  - `2-ket-qua.js`: `ketQua(g, cuoi)` bắt chọn quyết định, bỏ ô "Lưu xong thì hoàn thành Case".
  - `3-sos.js`: `dsTuyen` bỏ dòng "Sau khi GV chọn PA"; `duyet()` thay bằng khung thẻ chung. Dùng lại `panel`, `moCase`, `sua`, `manHa`, `xem`, `tvvPh`, `dsTheoDoi`.
  - `4-ho-so.js`: dùng lại `PHIEU`, `moPhieu`, `congViec`; đầu trang vẽ lại. `8-ho-so-lop.js`: `VIEC`, `khoi()` thành khung riêng; `bang()` xếp theo HV.
- Kiểm: `node C:\Users\Admin\.claude\skills\thiet-ke\scripts\kiem.mjs <tệp> --render --tu 1280 --bo 63,19`, rồi nhìn ảnh 1440 và 1280.

## 7. Chia người vẽ

Ba người, mỗi người chỉ ghi `y/*.js|css` của mình; cần sửa `khung.*` thì báo PTA.

| Nhóm | Màn | Đọc (chỗ "ĐÃ THAY" thì bỏ) |
|---|---|---|
| A | 3 (ô chấm), 4, 5, 11 | T1 3C · T2 3.1–3.4 · T3 3.1–3.6 · `y/1`, `y/2`, `y/3` của v74 |
| B | 6, 7, 8 | T4 3.1–3.7, 4 · T5 3a–3f · T6 3a–3f · T7 3a · T9 3b–3e · `y/4`, `y/5`, `y/8` · `v72/pa/lop-*.js` |
| C | 1, 2, 3 (trang Test), 9, 10, 12 | T1 3A, 3B, 3D · T7 3b–3c · T9 3a · `v72/pa/ds-*.js` · `StudentsPage.tsx:595-630` |

Soát theo vai sau khi vẽ: V1 mục 4, 7 (người dạy) và V2 mục 4, 7 (phối hợp, quản lý).

Tên nền hay dùng: Danh sách `a-ds-*`, `b-ds-thuong*` · Tổng quan `a-tq-*` · Phân tích `b-pt-*`, `a-pt-*` · Công việc `cv-*`, `z-gv10-cv`, `z-tvv-cv`, `z-tvv-theodoi`, `z-head-duyet` · Hồ sơ HV `hv-gvcn-*`, `hv-head-*`, `z-hv70-*` · Lớp `lop-*`, `z-lop3-mt1/3/4` · Test `v-*`, `test-*-kehoach` · khung việc `panel-*`, `z-lrw-hop`, `z-s-hop`, `u-*` · phiếu `phieu-mt*`. Nền hỏng: `hv-tvv-hocthuat-*`, dùng `z-hv70-tvv`.

## 8. Tham chiếu đã xem (21st, astryx)

| Mẫu | Mượn một điều |
|---|---|
| https://21st.dev/@kuratlielia/components/timeline | nhóm có tiêu đề trái, số bên phải; dòng nào mở được mới có mũi tên → Hành trình |
| https://21st.dev/@my/components/approval-queue | dòng gọn có ô chọn, hai nút cuối dòng, tab có số → Duyệt |
| https://21st.dev/@cnippet-dev/components/v-toggle-10 | số cạnh mỗi lựa chọn, "n kết quả · Bỏ lọc" → Lọc |
| astryx `detail-page` | đầu trang tóm tắt bên trái, cột phụ bên phải → Hồ sơ HV, Hồ sơ Lớp |

## 9. Chưa kiểm mã, xem khi viết kế hoạch

- Đã trả lời ở N484: còn ô "GV chưa chấm" thì lượt không chốt, không SOS; chấm bù khi HV đã thi MT sau thì chỉ ghi điểm.
