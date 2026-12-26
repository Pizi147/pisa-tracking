# Đợt 48 · Giảm dòng đọc Turso và compute (N501)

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

- Check đầy đủ trên `13d244e` (đã gộp main `c869408`, có Đợt 39e): **EXIT 0**, 9.746 phép kiểm, tốc độ 97, sqld 5, đủ 9 bước `kiem-*`. Sau đó chỉ sửa một dòng chú thích ở `metrics.ts`.
- So main `c869408` với bản này: 3.323 lời gọi, 35 tài khoản, 0 chỗ lệch.
- Trần dòng "Đã hoàn thành" hạ theo số mới. Trần câu `/tuyen/phoi_hop` có Case 22 → 23: thêm một câu đọc bảng lớp, chỉ ở lần đọc đầu của tiến trình.
- **Chưa kiểm:** `mig.sqlite` (chỉ có trên máy chủ SP), số giây trên web (cần log của bản mới), bấm thử theo vai (gộp vào lượt cuối, K13).
