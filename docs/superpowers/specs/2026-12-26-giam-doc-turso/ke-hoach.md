# Đợt 48 · Giảm dòng đọc Turso và compute (N502)

Nối tiếp `../2026-12-24-giam-compute-triet-de/` (Đợt 28). Đợt 28 giảm **số lượt đi về** tới Turso; đợt này giảm **số dòng mỗi câu phải đọc**.

**Trạng thái:** lượt 1 xong trên nhánh `claude/dazzling-dirac-9d4bhk`. **Lượt 2 bắt buộc làm lại trên code mới nhất, trước khi đưa lên web: mục 6.**

## 1. Log 24 giờ (25/12 14:14 đến 26/12) nói gì

Bản trên web lúc ghi log là bản deploy 25/12 02:22: có Đợt 19–21, 28a, 28c; **chưa có 28b, 28d** và mọi đợt sau.

8.458 lượt gọi, 2.809 giây, khoảng 7,8 credit một ngày, cộng 126 lần khởi động lạnh (101 giây).

| Đường | Lượt | Giây | Một lượt (giữa / chậm nhất 5 %) |
|---|---|---|---|
| Công việc `/my-work` | 716 | 780 | 0,76 s / 3,3 s |
| Đã hoàn thành `/my-work/da-xong` | 275 | 311 | 0,64 s / 3,9 s |
| Học viên & Lớp `/hoc-vien-lop` | 112 | 205 | 1,5 s / 4,1 s |
| Lưu Báo cáo PH (`PUT bao-cao-ph`) | 569 | 141 | 0,24 s / 0,4 s |
| Hồ sơ Lớp `ho-so` | 355 | 123 | |
| Chấm Speaking | 82 | 101 | |

- 498 / 716 lượt `/my-work` là do mở app hoặc đổi trang, không phải tải lại thừa sau khi lưu. Web đã dùng lại bản cũ 5 phút.
- **Số ước của Đợt 28 thấp hơn thật.** Đợt 28 ước main lúc đó ≈ 1.850 giây; log thật 2.809 giây. Lý do: ước cũ chỉ tính lượt mạng, còn mỗi dòng Turso đọc cũng tốn thời gian chờ (Turso chậm hơn máy tại chỗ khoảng 10 lần mỗi dòng). Vì vậy giảm dòng đọc cũng là giảm compute.
- Phần tính của máy chủ (JS) không có điểm nóng thừa rõ: `/my-work` GVCN 106–120 ms CPU, trong đó chờ database ≈ 65 ms, tính ≈ 35 ms.

## 2. Đã làm ở lượt 1

Đo trên máy chủ Turso thật chạy tại chỗ (sqld), bộ demo nhân 4 kèm lịch sử 6 bậc. 25 đường: **1.652.714 → 1.178.778 dòng (−29 %)**, nội dung trả về giống hệt.

| Đường | Trước | Sau | |
|---|---|---|---|
| Đã hoàn thành · GVCN | 53.011 | 19.534 | −63 % |
| Đã hoàn thành · Head / TVV | 49.146 / 49.089 | 15.624 / 15.567 | −68 % |
| Đã hoàn thành "Tất cả" · Head / QT | 88.644 / 102.390 | 57.340 / 65.415 | −35 / −36 % |
| Công việc · Head / GV Speaking / GVCN | 66.231 / 32.474 / 33.046 | 47.862 / 24.254 / 28.331 | −28 / −25 / −14 % |
| Công việc "Tất cả" · Head / QT | 131.521 / 139.953 | 100.440 / 108.861 | −24 / −22 % |
| Chấm Speaking | 46.159 | 29.527 | −36 % |
| Học viên & Lớp · TVV / Head / QT | 71.478 / 150.027 / 144.849 | 36.745 / 115.294 / 114.222 | −49 / −23 / −21 % |
| Học viên & Lớp · GVCN / GV Speaking | 45.002 / 13.508 | 37.269 / 11.671 | −17 / −14 % |
| Tổng quan · Head / QT | 121.195 / 137.680 | 86.438 / 98.613 | −29 / −28 % |
| Kế hoạch Test · Head / GVCN | 50.361 / 13.608 | 42.276 / 11.721 | −16 / −14 % |
| Đang theo dõi · Head | 55.601 | 54.033 | −3 % |
| Lịch Test, TVV theo vai, Công việc TVV | 57.741 | 57.741 | không đổi |

| Chỗ sửa | Đổi gì |
|---|---|
| `phanTich/viecDaXong.ts` | Chỉ đọc việc có thể xong trong khoảng ngày đang xem (trước: đọc mọi ngày rồi lọc) |
| `cases/cases.ts`, `sosState.ts`, `owner.ts` | Danh sách Case đọc phương án một lần, bỏ câu con lặp |
| `classes/hocVienLop.ts`, `worklist/metrics.ts`, `giaoVien/hoSo.ts` | Học viên & Lớp, Tổng quan, hồ sơ GV chỉ đọc **Case đang mở** (`chiMo`). Trước đọc cả Case đã đóng rồi bỏ, nên càng dùng lâu càng nặng |
| `fasttrack/attempts.ts` | Chấm Speaking loại bài ngoài tuần / đã chấm trước khi nối bảng khác |
| `permissions.ts`, `cases/lucHan.ts` | Câu con ghi danh đi theo HV (1–2 dòng), không quét cả lớp |
| `worklist/mywork.ts`, `keHoach/keHoachTest.ts`, `yThuc/sosCha.ts` | MT trùng tuần, em cần xếp lại, việc chính SOS: tìm phần hiếm trước |
| `platform/mocHeThong.ts` | Sửa lỗi trong log `[moc-quet] không nhận được lượt quét`: lượt quét bị tính là xong dù chưa chạy, kèm xoá bộ nhớ của lời gọi |
| `platform/docTurso.ts`, `nguCanhRequest.ts`, `app.ts` | Mỗi dòng log có thêm `· Turso <lượt> lượt <ms> ms <dòng> đọc` → lần sau biết đúng đường nào chờ, đường nào đọc nhiều |

**Tốc độ + compute:** không thêm câu, không thêm request, không đổi database (không migrate). Bớt được bao nhiêu giây trên web thì **chưa đo được**: phải có log của bản mới. Chắc nhất là Đã hoàn thành (311 giây một ngày).

**Kiểm:** `prGiamDocTurso.tests.ts` (5 phép; bản cố ý sai bị bắt) · 3.323 lời gọi, 35 tài khoản, bản cũ so bản mới: chỉ lệch đồng hồ ở `/demo/session` · check đầy đủ: xem cuối tệp.

## 3. Đã thử và bỏ

| Ý | Vì sao bỏ |
|---|---|
| `ANALYZE` (cho database tự chọn đường đọc) | Tổng dòng đọc tăng 110 %, có đường gấp 3 |
| Ba chỉ mục mới | Chỉ bớt 2 %, phải migrate, mỗi lần ghi tốn thêm |
| Đọc cả bảng sổ nghĩa vụ một lần | Nhiều dòng hơn |
| Gộp câu đếm lượt ở Học viên & Lớp | Bớt 2.600 dòng một lượt, câu khó đọc hơn hẳn |
| Hàm biên Netlify, chép database vào hàm, hạ bộ nhớ hàm, nhớ kết quả theo thời gian | Đã xét ở Đợt 21 và 28, vẫn đúng |

## 4. Còn nặng: việc của lượt 2

Không cần hỏi, không đổi gì trên màn hình. Xếp theo số dòng còn đọc (25 đường ở trên).

| Câu | Dòng | Hướng |
|---|---|---|
| Lượt mới nhất của từng HV (`danhGia.ts` `attemptsNewestFirstGoc`) | 82.000 / 8 lượt | Lấy lớp và tuần từ bảng đã nhớ, bỏ hai phép nối; chỉ đọc lượt của lộ trình đang học nếu nơi gọi không cần lộ trình cũ |
| Chấm của Đã hoàn thành "Tất cả" | 57.000 / 5 lượt | Đọc theo tuần của khoảng xem |
| Lịch kỹ năng theo lượt | 56.000 / 25 lượt | Gộp vào câu lượt |
| Danh sách Case (`cases.ts`) | 51.000 / 4 lượt | Tách câu đếm khỏi câu đủ cột |
| Đang theo dõi (`/my-work/theo-doi`) | 17.000 mỗi lượt | Đi từ dòng theo dõi của người xem |
| `/ke-hoach-test/lop`, `/cham/lich-test` | 24.000 · 22.000 | Lọc tuần trước khi nối |
| Nơi còn đọc cả Case đã đóng: `hocVienSos.ts`, `canHoTro.ts`, `lichThi.ts`, `xuatDanhSach.ts`, `classes.ts` | chưa đo | Thêm `chiMo` ở nơi chỉ dùng Case đang mở |
| Gói dữ liệu Chấm Speaking 2 MB, "Tất cả" 0,8–0,9 MB | | Bỏ cột màn không dùng: bớt băng thông và phần tính |

## 5. Đợt 39 đến 44 sẽ làm tốn thêm ở đâu

| Phiếu | Nguy cơ | Phải làm trong phiếu đó |
|---|---|---|
| **40c** Trang đầu GV = Danh sách HV | Nặng nhất. Mỗi lần GV mở app gọi thêm `/hoc-vien-lop` (nay 1,8 giây một lượt, 112 lượt một ngày; app mở 265 lần một ngày) → **có thể thêm tới khoảng 480 giây một ngày** | Trang đầu chỉ tải lớp của chính GV; số và chip việc lấy từ `/my-work` đã tải; đo trước / sau |
| **41c** Khối Công việc ở hai hồ sơ | Mỗi lần mở hồ sơ dựng lại danh sách việc | Dùng lại `viecTheoEmCuaLop` (chỉ đọc việc của lớp / HV đó), không gọi `/my-work` lần nữa |
| **39a** Cây hạng mục, đếm "Chấm Test n" | Đếm riêng từng hạng mục | Đếm từ danh sách đã đọc, 0 câu thêm |
| **40a** "Chưa chấm đủ" | Quét mọi lượt để tìm bài thiếu | Tìm ô thiếu theo tuần đang xem trước, rồi mới nối HV |
| **39c** Phân tích SOS | Đọc cả lịch sử Case | Chỉ gọi khi mở trang, có trần dòng ở `tocDoDuong.ts` |
| **42e, 43c** Khung việc vừa sinh | Sau mỗi lần lưu gọi thêm một lượt | Trả việc vừa sinh ngay trong lời lưu |
| **39f** Chuông | Hỏi chuông nhiều hơn | Giữ nhịp hiện nay |

Phiếu nào thêm hoặc đổi đường API: ghi dòng đọc trước / sau bằng `scripts/do-doc/`, vượt trần thì sửa trong phiếu.

## 6. LƯỢT 2: làm lại trên code mới nhất, trước khi đưa lên web (bắt buộc)

Code còn đổi nhiều (Đợt 39 đến 44), nên số ở mục 2 chỉ đúng cho main `c869408`. **Khi nào:** mọi đợt sẽ lên web cùng lần đó đã vào main. Chưa xong lượt 2 thì chưa coi là sẵn sàng.

1. **Lấy số thật mới:** log hàm Netlify 24 giờ và ảnh Turso Top Queries. `python3 scripts/do-doc/log.py <log>` xếp đường theo giây. Bản trên web đã có đợt này thì log có thêm ba cột Turso.
2. **Xem có gì mới:** `git diff c869408..origin/main -- server/src/tests/tocDoDuong.ts server/src/routes`. Đường mới, hoặc đường trong top 10 của log mà chưa có trong `scripts/do-doc/duong.json`, thì thêm vào.
3. **Đo:** cách chạy ghi ở đầu `scripts/do-doc/chay.mjs`. Hai bộ dữ liệu:
   - bộ demo nhân 4 (cloud làm được);
   - **bản chép dữ liệu thật** `mig.sqlite` (chép ra scratchpad, chạy migrate; chỉ có trên máy chủ SP, nên bước này chạy local).
4. **So với mục 2.** Đường nào đọc nhiều hơn cột "Sau" quá 10 % thì tìm câu gây ra (`so.py ra.json`) và sửa, hoặc ghi rõ tính năng nào cần.
5. **Sửa tiếp mục 4**, nặng nhất trước. Dừng khi một chỗ sửa bớt chưa tới 1 % tổng.
6. **Kiểm:** `so.py` không dòng "KHÁC" · `rong.mjs` 0 lệch · thử trên `mig.sqlite` không lệch · check đầy đủ EXIT 0.
7. **Ghi kết quả vào cuối tệp này** và báo chủ SP: trước, sau, còn gì.

| Ngưỡng đạt | |
|---|---|
| Tổng 25 đường cũ | ≤ 1.180.000 dòng |
| Từng đường cũ | ≤ cột "Sau" + 10 % |
| Đường mới của Đợt 39–44 | có số đo và trần ở `tocDoDuong.ts` |
| Nội dung trả về | 0 chỗ khác |

## 7. Đề xuất, chủ SP quyết

1. **(Khuyến nghị) Đi tiếp đường hiện nay:** 28b, 28d đã có trong main, thêm đợt này và lượt 2. Không mất tính năng, số luôn mới. Xem log của bản mới rồi mới tính bước lớn hơn.
2. **Nếu sau đó vẫn tốn nhiều: chuyển máy chủ sang một máy nhỏ chạy liên tục ngoài Netlify,** database nằm ngay cạnh. Compute function và dòng đọc Turso về gần 0, trang nhanh hơn rõ. Đổi lại: phải tự lo sao lưu, cập nhật, máy hỏng; tiền thuê cố định mỗi tháng (chưa tra giá). Web tĩnh vẫn ở Netlify. Cần một phiên thử riêng.
3. **Bớt nhờ xem số cũ hơn một chút (không khuyến nghị lúc này):** Công việc dùng lại bản cũ 15 phút thay vì 5 phút; Đã hoàn thành mặc định 7 ngày thay vì 30 ngày.

## 8. Kết quả check

- Check đầy đủ trên `d86c9f2` (đã gộp main `9b1c1ec`, có Đợt 39e và 47b): **EXIT 0**, 9.750 phép kiểm, tốc độ 97, sqld 5, đủ 9 bước `kiem-*`.
- So main `c869408` với bản này: 3.323 lời gọi, 35 tài khoản, 0 chỗ lệch.
- Trần dòng "Đã hoàn thành" hạ theo số mới. Trần câu `/tuyen/phoi_hop` có Case 22 → 23: thêm một câu đọc bảng lớp, chỉ ở lần đọc đầu của tiến trình.
- **Chưa kiểm:** `mig.sqlite` (chỉ có trên máy chủ SP), số giây trên web (cần log của bản mới), bấm thử theo vai (gộp vào lượt cuối, K13).

## 9. Lượt 2 (29/12): đo lại trên main mới và sửa tiếp

Đo trên bản chép dữ liệu thật, cùng dữ liệu cho ba bản mã: sau lượt 1 (`207b422`), main 29/12 (`28fa30f`), và nhánh `claude/dot-48-luot-2`. Số chuẩn là **bước máy** của database (càng ít càng nhẹ); mili giây chỉ để tham khảo.

### Màn nào nhẹ hơn, màn nào nặng hơn

| Màn (vai) | Sau lượt 1 | Main 29/12 | Sau lượt 2 | So với main |
|---|---|---|---|---|
| Hồ sơ lớp, "Đã xong" (Head) | chưa có | 1.672.000 | 241.000 | **−86 %** |
| Đã hoàn thành của tôi (Head) | 826.000 | 836.000 | 574.000 | **−31 %** |
| Đã hoàn thành của tôi (GVCN) | 485.000 | 489.000 | 328.000 | **−33 %** |
| Hồ sơ lớp, cột Công việc (Head) | 821.000 | 985.000 | 717.000 | **−27 %** |
| Hồ sơ lớp, cột Công việc (GVCN) | 159.000 | 819.000 | 637.000 | −22 %, vẫn gấp 4 lượt 1 |
| Phân tích, Kỹ năng và phương án (QT) | chưa có | 1.039.000 | 764.000 | **−26 %** |
| Lịch Test (Head) | 378.000 | 734.000 | 614.000 | −16 %, vẫn +63 % so với lượt 1 |
| Công việc "Tất cả" (QT) | 2.582.000 | 2.804.000 | 2.561.000 | −9 % |
| Công việc của tôi (GVCN) | 249.000 | 343.000 | 315.000 | −8 %, vẫn +26 % so với lượt 1 |
| Công việc, Đang theo dõi (Head) | 537.000 | 700.000 | 700.000 | 0 %, +30 % so với lượt 1 |
| Tổng quan (Head) | 1.241.000 | 1.247.000 | 1.171.000 | −6 % |
| Học viên & Lớp (CX) | 2.271.000 | 2.343.000 | 2.280.000 | −3 % |

| Cộng lại | Trước | Sau |
|---|---|---|
| 69 lời gọi có ở cả lượt 1 và lượt 2 | lượt 1: 29,4 triệu · main: 32,3 triệu (+9,6 %) | 29,1 triệu (−1,2 % so với lượt 1) |
| 78 lời gọi nặng, 9 vai | main: 40,9 triệu | 32,9 triệu (**−20 %**) |
| 1.435 lời gọi: mọi đường của `tocDoDuong.ts` × 12 vai | main: 286,6 triệu | 256,2 triệu (**−10,6 %**) |

Số câu mỗi lời gọi không tăng ở đường nào của 78 đường. Cột "quét cả bảng" ở Công việc nhích 286 dòng: đó là bảng tạm trong bộ nhớ của câu báo cáo PH, không phải đọc database thêm.

### Vì sao main nặng hơn lượt 1

| Nặng thêm | Tính năng cần | Còn lại sau lượt 2 |
|---|---|---|
| Hồ sơ lớp, cột Công việc của GVCN | Đợt 41c: GVCN thấy việc của cả lớp | Phải dựng việc của mọi người trong lớp; 72 câu |
| Lịch Test | Cột "đã chấm n / tổng" ở Quá hạn chấm phải đếm mọi ô phải thi | Câu đếm 246.000 bước (Head) |
| Đang theo dõi | Đợt 42a: Case trong tuyến SOS, tuyến vi phạm | Không câu nào quá 1 % tổng |
| Công việc của GV | Đợt 56 (N529): quãng học của HV đổi lớp | Đọc một lần thay vì ba |
| Phân tích lớp | Đợt 39c: bảng kỹ năng | Số nhỏ (24.000) |

### Đã sửa

1. **"Đã xong" của một lớp** chỉ đọc HV của lớp đó, trước đọc cả chi nhánh rồi lọc. **Đã hoàn thành**: lọc ngày xong và người làm ngay trong câu ở 6 loại việc (`viecDaXong.ts`).
2. **Lịch Test:** gộp ô theo lượt thi trước, rồi mới tra ngày HV quay lại (`canCham.ts`).
3. **Báo cáo PH:** quãng học đổi lớp đọc một lần thay vì ba (`baoCaoPh.ts`); HV của báo cáo nhớ theo từng lớp nên câu thứ hai chỉ đọc lớp còn thiếu (`xuatBaoCaoPh.ts`).
4. **Lịch kỹ năng theo lô**, câu nặng nhất của cả app: bỏ phép nối hai nhánh, còn gần nửa số bước (`skillSchedule.ts`).
5. **Kỹ năng và phương án** đọc điểm bản gọn (`routes/index.ts`).
6. **Hồ sơ lớp, cột Công việc:** hai việc xếp lịch MT chỉ đọc lớp đang mở (`mywork.ts`).

Không đổi nội dung trả về, giao diện, bảng, chỉ mục; không nhớ kết quả theo thời gian.

### Đã thử và bỏ

- Kết quả PA gộp trước khi nối; MT trùng tuần bỏ `DISTINCT`; quãng học đi từ HV; thi thật lọc ngày xong trong câu: nặng hơn.
- "Chưa chấm đủ" lọc tuần trước hoặc tách ngày quay lại: phần lớn nặng hơn, chỗ còn lại dưới 1 %.
- Tách JSON trước ở người lúc hạn, `so_luot` của Học viên & Lớp tính một lần: chỉ bớt 4 % của chính câu đó.
- Bàn giao bỏ lọc hạn: dưới 1 %.

Dừng ở đây: hai vòng sửa cuối chỉ bớt 1,0 % và 0,7 % tổng. Ba đường nặng nhất còn lại: Công việc "Tất cả" QT 2,56 triệu · Học viên & Lớp CX 2,28 triệu · Đã hoàn thành "Tất cả" QT 1,98 triệu.

### Kiểm

- Nội dung trả về, main so với nhánh này: 1.435 lời gọi (12 vai × mọi đường) và 1.230 lời gọi hồ sơ lớp (123 lớp × 5 vai): **0 chỗ khác** sau khi bỏ giờ tạo.
- `prDot48b.tests.ts`: 7 phép, mỗi chỗ sửa một phép so với cách tính cũ.
- 62 tệp phép kiểm chạm tới các hàm đã đổi: 1.920 phép đạt, sau khi viết lại `D19-3b` cho hình câu mới (lịch kỹ năng về hai ô thay vì một, vẫn một dòng). `tocDo.run`: 99 đạt; bộ đếm đọc lặp dạy mở gói mới, phá thử vẫn bắt được. `typecheck` đạt.

### Chưa làm

- Bước 1 mục 6: log hàm Netlify 24 giờ và ảnh Turso Top Queries. Không có số mới, nên chưa biết số giây và số dòng Turso tính tiền thật.
- Phần đo bằng `sqld` (`scripts/do-doc/`): máy này không có, nên ngưỡng "≤ 1.180.000 dòng" ở mục 6 **chưa kiểm được**.
- Check đầy đủ: để PTA xếp lượt trước khi gộp.

## 10. Lượt 3 (01/01/2027)

Đo trên một bản chép dữ liệu thật cho ba bản mã: main 29/12 (`28fa30f`), main 01/01 (`3accfa0`, trước khi sửa), và nhánh `claude/dot-85b-toc-do` (sau khi sửa). Số là **bước máy** của database, càng ít càng nhẹ.

### Màn nào nặng thêm, sửa xong còn bao nhiêu

| Màn (vai) | 29/12 | Trước khi sửa | Sau khi sửa | So với 29/12 |
|---|---|---|---|---|
| Đã xong "Tất cả" (QT, CX) | 1.902.000 | 2.449.000 (+29 %) | 2.085.000 | +9,6 % |
| Đã xong "GV" (QT) | 1.895.000 | 2.439.000 (+29 %) | 2.079.000 | +9,7 % |
| Đã xong "Tất cả" (Head) | 1.605.000 | 1.986.000 (+24 %) | 1.709.000 | +6,5 % |
| Học viên & Lớp kèm bảng SOS (CX) | 3.576.000 | 4.031.000 (+13 %) | 3.840.000 | +7,4 % |
| Học viên & Lớp kèm bảng SOS (Head) | 1.132.000 | 1.263.000 (+12 %) | 1.204.000 | +6,4 % |
| Đang SOS (CX) | 1.856.000 | 2.054.000 (+11 %) | 1.992.000 | +7,3 % |
| Học viên & Lớp kèm số SOS (Admin) | 791.000 | 907.000 (+15 %) | 865.000 | +9,4 % |
| Phân tích, Ý thức (QT) | 333.000 | 423.000 (+27 %) | 352.000 | +5,8 % |
| Phân tích, vi phạm theo nhóm (QT) | 190.000 | 243.000 (+28 %) | 207.000 | +8,9 % |
| Case quá hạn xác định nguyên nhân (QT) | 531.000 | 594.000 (+12 %) | 555.000 | +4,7 % |
| HV cần chú ý (CX), màn mới | chưa có | 2.195.000 | 1.929.000 | sửa bớt 12 % |

| Cộng lại | 29/12 | Trước khi sửa | Sau khi sửa |
|---|---|---|---|
| 1.168 lời gọi (mọi đường × 11 vai) | 239,2 triệu | 232,3 triệu | 225,3 triệu (**−3,0 %** so với trước khi sửa, −5,8 % so với 29/12) |
| 1.043 lời gọi mở được ở cả ba bản | 238,9 triệu | 227,6 triệu | 221,2 triệu (−2,8 %, −7,4 %) |

Số câu mỗi lời gọi không tăng ở đường nào so với trước khi sửa. Không đường lớn nào còn trên +10 %.

### Vì sao nặng thêm

| Nặng thêm | Tính năng cần | Còn lại |
|---|---|---|
| Đã xong | Đợt 63d ② (N251, N278 ①): việc Báo cáo PH đã xong; Đợt 61, 62 (N539 ③): lần Thêm PA, mốc Case | Khoảng 370.000 bước của Báo cáo PH |
| Học viên & Lớp, Đang SOS | N539 ㉓: điểm Đầu vào lấy từ MT0; N539 ③: ngày Case hết PA | Câu Case từng chi nhánh |
| Ý thức, vi phạm | N539 ①: lần quay lại thật; N504, N517: giờ GV gửi lại | Dưới 20.000 |
| Mọi đường, khoảng 900 bước | N71, N550: còn việc của lớp cũ thì vẫn xem được, hỏi ở câu phiên | 148 đường nhỏ vẫn trên +10 %, cộng lại 0,2 triệu |
| Bước tiếp, chọn lớp khác, Đang theo dõi (4.000 đến 78.000 bước) | Người giữ vai (4.687 bước, đọc cả bảng vai một lần); Đợt 62: HV nghỉ rồi quay lại ở tuyến Chuyển lớp | Dưới 12.000 mỗi lời gọi |

### Đã sửa

1. **Đã xong** (`viecDaXong.ts`, `lanThemPa.ts`): PA của Case đọc một lần thay bốn câu con; không tính lần Thêm PA cho Case không có PA người thêm; câu chấm chỉ lấy tuần có ô xong trong khoảng; việc Bàn giao không có khung thì không hỏi lần sau.
2. **Báo cáo PH** (`xuatBaoCaoPh.ts`): đi chỉ mục theo đợt và HV, không dò từng phần.
3. **Học viên & Lớp** (`hocVienLop.ts`): lượt MT0 đầu vào tìm một lần thay hai.
4. **Ý thức** (`trangThai.ts`, `chuyenLop.ts`): ngày và giờ quay lại đọc một lần; giờ gửi lại chỉ hỏi khi vi phạm từng bị trả lại.
5. **Ngày Case hết PA** (`sosState.ts`): hỏi "còn PA đang chạy" trước. **Hạn đặt tay việc Bàn giao** (`khungViec.ts`): chưa đặt thì không tra lịch sử hạn.
6. **HV cần chú ý** (`hvCanChuY.ts`, `hocVienSos.ts`): không đọc bước phối hợp của từng lượt vì bảng không dùng.

Không đổi nội dung trả về, giao diện, bảng, chỉ mục; không nhớ kết quả theo thời gian.

### Đã thử và bỏ

- Chấm: nhóm chỉ ô đã xong nhẹ hơn 22 % nhưng sai khi ô chưa xong có hạn ngoài khoảng; hàm cửa sổ nặng hơn 126 %.
- Câu bàn giao tách bảng tạm: nhẹ khi xem nhiều người, nặng hơn 75 % khi xem một người.
- Quãng học đổi lớp gộp một câu, việc còn mở lọc bằng `IN`, mốc Case theo tuần có gác, tách JSON trước ở người lúc hạn: nặng hơn hoặc dưới 1 %.

### Hai thao tác ghi

| Thao tác | 29/12 | Sau khi sửa |
|---|---|---|
| Gỡ vai một TVV đang có 121 HV | 26 câu, 14 câu ghi, 119 dòng, 266.000 bước | 61 câu, 13 câu ghi, 88 dòng, 618.000 bước |
| Rút thẻ "Giữ PA của tôi" | 13 câu, 6 câu ghi | 28 câu, 7 câu ghi, 3.400 bước |
| Hoàn tác vừa rút (mới, Đợt 83b) | chưa có | 12 câu, 5 câu ghi, 1.700 bước |
| Head huỷ quyết định thẻ đó | 208 câu, 10 câu ghi, 1.434.000 bước | 209 câu, 10 câu ghi, 1.435.000 bước |

Huỷ quyết định nặng từ trước 29/12: nó tìm thông báo của HV bốn lần (trước và sau khi đảo), mỗi lần đọc hết bảng thông báo vì bảng không có chỉ mục theo đối tượng. Xem "Chưa làm".

### Kiểm

- Nội dung trả về, trước so với sau khi sửa: 1.168 lời gọi (11 vai) và 4.158 lời gọi (mọi lớp × QT, Head, GV của lớp; mọi HV có vi phạm hoặc Case; mọi người dùng ở Công việc, Đã xong, Học viên & Lớp, HV cần chú ý): **0 chỗ khác** sau khi bỏ giờ tạo lúc chạy.
- `prDot85b.tests.ts`: 11 phép, so với câu cũ hoặc ca biên.
- 140 tệp phép kiểm chạm tới các hàm đã đổi: đạt hết. 24 tệp nữa (`prDot21a` đến `prDot49a`, `prDot50a`) bị cắt vì quá 290 giây, lúc cắt chưa có phép nào đỏ: **chưa xác nhận đủ, cần chạy lại**. `tocDo.run`: 99 đạt. `typecheck` đạt.

### Chưa làm

- Chỉ mục thông báo theo `(entity_type, entity_id)`: thử trên bản chép riêng, các câu tìm thông báo của Huỷ quyết định từ 1,16 triệu còn 0,11 triệu bước (cả thao tác từ 1,43 triệu còn khoảng 0,38 triệu), đổi lại mỗi lần gửi thông báo ghi thêm một dòng chỉ mục. Cần PTA quyết vì là thêm chỉ mục.
- Check đầy đủ: để PTA xếp lượt trước khi gộp.
