# Bàn giao Đợt 24d: bảy lỗi máy chủ có sẵn

Nhánh đã gộp `origin/main` `4d4d5c4cd` (Đợt 16b, 22d, 23). Đẩy ở `claude/gifted-mccarthy-m31m34`, không phải `cloud/dot-24d` (phiên cloud này chỉ được đẩy lên nhánh đó). Không giao diện, không migrate, không chạm DB thật, chưa mở PR. Phép kiểm mới: `server/src/tests/prDot24d.tests.ts`, GG-16 ở `prDot21a.tests.ts`, thêm dữ liệu và trần ở `prDot20c.tests.ts`. Lỗi 1 đến 5 và 7 có phép kiểm đỏ trước khi sửa; lỗi 6 đo trước, so JSON với code cũ.

## Từng lỗi

### 1 · Nhập điểm band vào lượt chỉ có Tổng hợp báo 500 (`b73a66e`)
- **Gốc:** `PUT /attempts/:id/scores/:skill` với kỹ năng L, R, W, S vào lượt Pre FOU. Lượt đó chỉ có môn Tổng hợp nên không có dòng lịch của kỹ năng, code đọc thẳng dòng không tồn tại.
- **Sửa:** `fasttrack/attempts.ts` kiểm có dòng lịch rồi mới đọc. Nay trả 400 với câu báo sẵn có. Nhập Tổng hợp đúng đường vẫn lưu được như trước.
- **Phép kiểm:** GG-16.

### 2 · Tin nhận lớp ghi sai số Case (`df30fc9`)
- **Gốc:** tin gửi trước khi ghi phân công, nên đếm cả Case giữ lại ở GV cũ và bỏ sót Case chưa có người vừa về GV mới.
- **Sửa:** ghi phân công xong mới đếm, theo đúng Case GV mới đứng tên (`cases/owner.ts`, `classes/classes.ts`, `classes/phanCongGv.ts`). Bỏ tuỳ chọn `sauHan` không còn nơi dùng.
- **Phép kiểm:** D24d-2a đến 2e; ca A3 ở `prPhanCongGv.tests.ts` sửa theo số đúng.
- **Chưa đổi:** hộp xem trước khi lưu phân công vẫn đếm theo cách cũ (thuộc giao diện, ngoài đợt).

### 3 · Tin Sắp nhận đếm cả HV đã chuyển đi tiếp (`81987a7`)
- **Gốc:** `demNhan` (`classes/lenhChuyen.ts`) đếm mọi quyết định đã chuyển, không xét HV còn ở lớp không.
- **Sửa:** chỉ đếm HV đang học ở lớp đến, mỗi HV một lần.
- **Phép kiểm:** D24d-3a (đỏ trước), 3b (huỷ rồi khôi phục quyết định vẫn đếm đúng).

### 4 · Hồ sơ HV báo quyền nhập thi thật theo sai lộ trình (`9ffd5c4`)
- **Gốc:** `viewer.coTheNhapThiThat` tính theo lộ trình đang học, kể cả khi đang xem lộ trình cũ (`?cycleId`).
- **Sửa:** `students/profile.ts` tính theo lộ trình đang xem. Luật quyền lúc ghi không đổi.
- **Phép kiểm:** D24d-4.

### 5 · Danh sách lộ trình thiếu tên GVCN (`087a612`)
- **Gốc:** `GET /students/:id/lo-trinh` không trả GVCN dù bản chụp đã có.
- **Sửa:** `loTrinh/tongKet.ts` thêm trường `gvcn`, không thêm câu đọc. Lộ trình đang học trả `null`.
- **Phép kiểm:** D24d-5. Web chưa dùng trường này.

### 6 · Học viên & Lớp tốn nhiều lượt mạng (`3726340`)
- **Gốc:** số Đang SOS và nhóm "Lớp khác" đọc sau khi trang đọc xong; lúc tìm kiếm, mọi phần chờ số đếm của lớp rồi mới biết lớp nào khớp.
- **Sửa:** các câu không chờ nhau đi chung lượt. Lúc tìm, lớp khớp có ngay từ một câu (`lopKhopTim`). Lượt thi của HV trong trang và của tập SOS đọc một câu.
- **Số lượt mạng một lần mở, trước → sau** (Turso giả, dữ liệu mẫu, tắt nhớ câu):

| Vai | Mặc định | Kèm số SOS (`kem=sos-dem`) | Đang tìm (`q=an`) |
|---|---|---|---|
| GVCN, GVBM | 12 → 10 | 16 → 10 | 23 → 10 |
| Head | 12 → 10 | 16 → 10 | 21 → 10 |
| QT | 13 → 11 | 17 → 11 | 20 → 11 |
| TVV | 13 → 11 | 18 → 11 | 21 → 11 |
| CX | 13 → 11 | 17 → 11 | 17 → 11 |
| Admin | 12 → 10 | 12 → 10 | 21 → 10 |
| BPXL | 12 → 10 | 12 → 10 | 18 → 10 |

- Tìm + Bộ lọc thêm + số SOS: 19–29 → 10–11. Góc Đang SOS (`goc=sos`) không đổi, tối đa 13. Số câu SQL giữ nguyên hoặc bớt 1.
- **Trần:** `TRAN_LUOT_HV_LOP` ở `tests/tocDoDuong.ts` (13 · 12 · 12; trước 15 · 18 · 24), `prDot20c` DC-3 dùng.
- **So nội dung:** 279 lần mở (9 người của các vai × 31 kiểu lọc, tìm, phạm vi), JSON trùng từng ký tự với code trước khi sửa.

### 7 · Hồ sơ lớp có HV cũ gửi thừa câu đọc (`4e66cdf`)
- **Gốc, rộng hơn mô tả:** hai phần của trang hỏi hai tập HV chồng nhau trong cùng một lượt, nên câu của phần sau thành thừa.
  - % Cuối khoá (lớp thường có HV cũ): bảng HV hỏi HV đang học, nhóm HV cũ hỏi cả HV đã rời.
  - Ý thức (cả lớp FT lẫn lớp thường, hầu hết các vai): việc của HV hỏi HV đang học theo thứ tự ghi danh, huy hiệu hỏi thêm HV tạm dừng theo thứ tự id. Chỉ cần lớp có HV chuyển vào hoặc HV tạm dừng là thừa.
  - Điểm (vai Admin): hai nơi hỏi cùng một tập lượt, khác thứ tự.
- **Sửa:** phần có tập rộng hơn đọc trước, phần kia dùng lại; `nhoTheoId` (`platform/nguCanhRequest.ts`) xếp id trước khi đọc, nên cùng tập là cùng một câu.
- **Số câu một lần mở, trước → sau:** GV lớp thường 120 → 111, GV lớp FT 119 → 113, Head lớp FT 118 → 112, Admin lớp thường 73 → 66, CX lớp thường 70 → 64; BPXL không đổi. Lượt mạng không tăng (cao nhất 30 ở bộ dữ liệu này). Lớp không có HV cũ, HV chuyển vào hay tạm dừng: không đổi.
- **Phép kiểm:** DC-4 dựng ở mỗi lớp mẫu 3 HV vừa chuyển lớp và 1 HV tạm dừng, đỏ trước khi sửa. Dữ liệu trả lại như cũ khi xong.

## Kiểm đã chạy
- `npm run check` đầy đủ trên bản đã gộp main (`430d236ca`): **EXIT 0**. 8.920 phép kiểm đạt, 98 phép tốc độ đạt, 5 phép sqld đạt (không có "SQLD: BỎ QUA"), mọi bước kiem-* đạt. Sau check chỉ sửa tệp bàn giao này.
- Gộp main chỉ vướng `tests/run.ts` (hai đợt cùng thêm dòng đăng ký phép kiểm): giữ cả hai.
- Chưa bấm thử trên màn. Chưa đo trên Turso thật: lượt mạng đo bằng Turso giả.

## Bảng K19

| Mã | Trả lời | Phép kiểm |
|---|---|---|
| F1 | Không thêm chặn. Lỗi 1 đổi 500 thành 400 cho thao tác vốn không ghi được | GG-16 |
| F2 | Câu báo sẵn có, không đổi chữ | GG-16 |
| F3 | Quyền ghi ở máy chủ không đổi. Lỗi 4: cờ cho web nay khớp quyền thật của lộ trình đang xem. Lỗi 6, 7: các vai ra đúng nội dung như trước | D24d-4, DC-3, DC-4 |
| F4 | Lỗi 2: Case giữ ở GV cũ vẫn của GV cũ, tin cho GV mới không tính | D24d-2a đến 2e |
| G1 | Không đổi luật giữ, đóng, bàn giao việc | – |
| G2 | Lỗi 4, 5 lấy đúng lộ trình đang xem và GVCN của chính lộ trình đó | D24d-4, 5 |
| G3 | Huỷ rồi khôi phục quyết định chuyển lớp: số HV trong tin vẫn đúng | D24d-3b |
| G4 | HV đã chuyển đi tiếp không còn trong tin Sắp nhận | D24d-3a |
| H1 | Số trong tin nhận lớp lấy từ đúng lần ghi chủ Case. Số Đang SOS vẫn một hàm `tapSos` | D24d-2a đến 2e, DC-3 |
| H2, H3 | Không đổi giao diện | để bấm thử cuối |

**Tốc độ + compute:** không thêm request. Học viên & Lớp: 12–13 → 10–11 lượt mạng, kèm số SOS 12–18 → 10–11, đang tìm 17–23 → 10–11, số câu không tăng. Hồ sơ lớp có HV cũ, chuyển vào hoặc tạm dừng: bớt 6 đến 9 câu mỗi lần mở. Lỗi 5 không thêm câu.

**Chú thích `ponytail:` / `shortcut:` mới:** không có.

## Để bấm thử cuối
1. Head đổi GV một kỹ năng ở lớp có Case đang giữ cho GV cũ: tin của GV mới ghi đúng số Case GV mới đứng tên trong Công việc.
2. Head chuyển HV vào lớp A rồi chuyển tiếp sang lớp B: tin Sắp nhận của lớp A không còn đếm HV đó.
3. Head hoặc TVV mở hồ sơ HV, chọn lộ trình cũ: nút nhập kết quả thi thật hiện đúng theo lộ trình đang xem.
4. Lớp Pre FOU: nhập điểm Tổng hợp, lưu được như trước.
5. GV, Head, TVV mở Học viên & Lớp, tìm tên một HV: danh sách và số Đang SOS như trước.
6. GVCN mở hồ sơ lớp thường có HV vừa rời: nhóm HV cũ đủ cột, đủ % Cuối khoá.

## Cần chủ SP quyết
1. Case tạm (chờ chốt SOS) có tính vào số Case trong tin nhận lớp không? **Khuyến nghị: không tính**, vì chưa phải là việc (N271). Đang làm như vậy.
2. Case giữ lại ở GV cũ có nhắc trong tin nhận lớp của GV mới không? **Khuyến nghị: không**, vì lúc Case về GV mới đã có tin "Nhận Case". Đang làm như vậy.
