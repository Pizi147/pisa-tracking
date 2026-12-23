# Bàn giao Đợt 22a · Lỗi có sẵn ở máy chủ

Nhánh `cloud/dot-22a`, phiên cloud, đã gộp main `9cd71f1`. Làm Việc 1, 2, 3, 4, 6 và Dọn kèm. Không làm Việc 5, 22b, 22c. Không PR, không migrate, không đổi `schema.sql`.

Cả năm lỗi đều dựng lại được bằng phép kiểm đỏ trước khi sửa. Phép kiểm mới: `server/src/tests/prDot22a.tests.ts` (D22A-…).

## Kết quả check

`npm run check` đầy đủ trên `9616adf` (đã gộp main): **EXIT 0**. Sau đó chỉ thêm tệp bàn giao này.

- Máy chủ: 8652 phép đạt. Tốc độ: 98 đạt. SQLD: 5 đạt.
- Kiểu dữ liệu web, esbuild và tám bước kiem-* đều đạt.
- Máy cloud không có sẵn `sqld` nên phần SQLD tự bỏ qua. Đã tải `@sqld/linux-x64` vào thư mục tạm và đặt `SQLD_BIN` để chạy đủ, không thêm vào repo.
- Lượt check đầu đỏ hai phép kiểm cũ do thay đổi của đợt này, đã sửa phép kiểm: `prRa50` R50-12 (dò nguyên văn câu SQL của dải, Việc 4) và `prQtTk` QTTK-6 (thử bằng SĐT 4 chữ số, Việc 6 nay không nhận).

## Từng việc

### Việc 1 · Hoàn tác Kết thúc học đóng nhầm việc SOS (`28d1364`)
- **Gốc lỗi:** `moLaiViecLuuTru` mở dòng phối hợp trước khi Meeting / Trao đổi với PH mở lại. Trigger đếm 0 việc con nên khép việc chính ngay.
- **Sửa** (`students/dongLuuTru.ts`): mở Meeting và Trao đổi với PH trước, dòng phối hợp sau. Không sửa trigger.
- **Gặp thêm một ca cùng lỗi:** một việc con đã xong từ trước, việc con còn lại bị máy đóng, thì việc chính "tự xong" ngay lúc HV kết thúc. Nay nhật ký ghi thêm `sosMo` (việc chính nào còn mở lúc đóng), Hoàn tác mở lại đúng các việc đó và gỡ tin "Xong · SOS" chưa đọc.
- **Giới hạn:** lần Kết thúc / Tạm dừng ghi trước bản này không có `sosMo`, nên riêng ca "gặp thêm" không tự mở lại.
- **Phép kiểm:** D22A-1 (bốn kiểu việc con × hai đường), 1b (việc chính đã Hoàn thành từ trước thì vẫn xong, giữ người bấm), 1c (ca gặp thêm), 1d.
- **Lệch kế hoạch:** kế hoạch ghi Quay lại học dùng chung hàm này. Thực tế không: theo luật 26/11, Quay lại học không mở lại việc cũ. 1d giữ đúng luật đó.
- **"TVV, BPXL còn 3 tin"** (bàn giao Đợt 13): có thật, chỉ khi Kết thúc học kèm "Tạo việc". Sau Hoàn tác, mỗi người còn: "Việc mới · (việc con)", "Dừng hẳn · (việc con)", "Dừng hẳn · Kết thúc học". Không kèm "Tạo việc" thì tin được thu hết. Chưa sửa: nằm ở `worklist/tuyenLe.ts`, ngoài phạm vi. Xem "Cần chủ SP quyết" 1.

### Việc 2 · Huỷ quyết định đổi lộ trình "Khác" (`3293959`)
- **Gốc lỗi:** đường "Vẫn huỷ quyết định" gọi hàm sửa lộ trình với mã Khác. Hàm đó từ chối Khác, và luôn xoá tên.
- **Sửa** (`duyet/loaiYeuCau.ts`): hàm mới `veLoTrinhKhac` trả cả mã và tên. Tên lấy từ bản chụp lúc duyệt, không có thì lấy `cuTen` của thẻ. `cuTen` là tên trần nên không phải lưu thêm; `deXuatSua.ts` không phải sửa. Thẻ không có tên ở cả hai chỗ thì báo câu nói rõ phải làm gì. Quyền kiểm như đổi lộ trình.
- **Phép kiểm:** D22A-2a đến 2d (Khác → LT2 → huỷ về đúng tên; LT1 → LT2 → huỷ như trước; thẻ thiếu tên; MT, Case đi theo).
- **Để sau:** gộp hàm này vào `apDoiLoTrinh` (`fasttrack/doiLoTrinh.ts`, ngoài phạm vi).

### Việc 3 · HV cũ bấm mở được hồ sơ (`840a81f`)
- **Gốc lỗi:** `hvCuCuaLop` hỏi quyền thường, trang Hồ sơ hỏi quyền xem cả chi nhánh.
- **Sửa** (`classes/classes.ts`): hỏi cùng quyền với trang Hồ sơ. Không thêm quyền ghi, không đụng `classRoster`.
- **Phép kiểm:** D22A-3a, 3b. Sửa phép kiểm cũ D14-3d ở `prDot14` theo N388 ③.

### Việc 4 · Dải "Chỉ xem", "Sắp nhận" (`6253e5f`)
- **Gốc lỗi:** dải "Chỉ xem" chỉ giữ một người nhận cho mọi môn; dải "Sắp nhận" chỉ đếm HV có phiếu bàn giao, chuông thì đếm đủ.
- **Sửa** (`classes/daiChuyenLop.ts`, `DaiChuyenLop.tsx`): "L giao A, S giao B từ …"; khác ngày thì ghi ngày từng người; một người thì chữ như cũ. "Sắp nhận" đếm đủ HV, phần "đã xác nhận" chỉ tính HV có phiếu; không ai có phiếu thì bỏ phần đó.
- **Phép kiểm:** D22A-4a, 4b, 4c. Sửa `prBanGiaoGv` theo dạng dữ liệu mới.

### Việc 6 · SĐT lúc đăng ký (`52d9ef1`)
- **Gốc lỗi:** đăng ký và Quản trị sửa tài khoản ghi SĐT không kiểm.
- **Sửa** (`platform/accounts.ts`, `WelcomePage.tsx`): dùng `docSoDienThoai` sẵn có. Form báo lỗi ngay dưới ô khi rời ô hoặc bấm Nhận mã; để trống vẫn được. Quản trị sửa ô khác thì số cũ sai không chặn.
- **Phép kiểm:** D22A-6a, 6b.

### Dọn kèm (`74f81ef`, `0dd2113`)
- Bỏ tên ở chú thích của `attempts.ts`, `ketQuaHuy.ts`, `XacNhanXuLyPanel.tsx`.
- `prSos.tests.ts`: tên trong đó là HV của bộ demo (`server/src/seed/`). Nay tra HV theo email demo thay cho tên, điều kiện kiểm giữ nguyên.
- Các tên đó còn ở tệp ngoài phạm vi, chưa đụng: `server/src/tests/` `prOv4a`, `prRa20b`, `prDl`, `yThuc`; `shared/domain/yThuc.ts`; `web/src/modules/dev/BangMauV5.tsx`; `server/src/seed/`. Không đối chiếu được tên nào trùng HV thật vì trên cloud không có dữ liệu thật. Chủ SP 14/11 đã bảo giữ nguyên tên trong `seed.ts`.

## Tệp đã sửa ngoài hàng 22a

- `shared/domain/chuyenLop.ts`: kiểu dữ liệu của hai dải (Việc 4 cần).
- `shared/i18n/en/dot22a.ts` (mới): bản tiếng Anh. `shared/i18n/en.ts` thêm một dòng import và một mục ở dòng `EN`; 22c dễ xung đột ở dòng `EN`, giữ cả hai mục.

## Câu hỏi logic (K19)

| Mã câu | Trả lời | Phép kiểm |
|---|---|---|
| E5, G3 (Việc 1) | Hoàn tác trả đủ việc con và việc chính SOS đúng như trước. Còn thừa tin khi có "Tạo việc" (xem trên) | D22A-1, 1c |
| E4 (Việc 1) | Việc chính đã Hoàn thành từ trước vẫn xong, giữ đúng người bấm | D22A-1b |
| H1 (Việc 1) | Việc chính còn mở thì không còn tin "Xong · SOS" chưa đọc, Nhật ký không có dòng "tự xong" ở ca mở đúng thứ tự | D22A-1, 1c |
| G1 (Việc 1) | Quay lại học không mở lại việc cũ (luật 26/11), giữ nguyên | D22A-1d |
| G4 (Việc 1) | Không: việc con về thì việc chính cũng mở | D22A-1, 1c |
| F1 (Việc 3) | Không thêm chặn; bỏ chỗ lệch giữa danh sách và trang Hồ sơ | D22A-3a |
| F3 (Việc 3) | Khớp: cùng chi nhánh bấm được, trang chỉ xem, không quyền ghi; chi nhánh khác chỉ thấy tên, gọi thẳng nhận 403 | D22A-3a |
| E5 (Việc 2) | Huỷ trả đúng mã và tên lộ trình, MT và Case đi theo | D22A-2a … 2d |
| H1 (Việc 4) | Dải và chuông "Sắp nhận" cùng số | D22A-4b |

## Tốc độ + compute (K18)

- Không thêm câu SQL vào `/my-work`, chuông, Tổng quan.
- Nhóm HV cũ của lớp: trước 29 câu với 2 HV, 47 câu với 8 HV; nay số câu không tăng theo HV (D22A-3b).
- Kết thúc học / Tạm dừng: thêm một câu đọc, chỉ khi HV có việc SOS đang mở. Hoàn tác: thêm một câu khi có `sosMo`.

## Giao diện (K15, loại A)

- Máy kiểm: Hallmark và 21st chạy qua `kiem.mjs`. "2 phải sửa" là "không có :focus-visible trong tệp": báo nhầm, viền bàn phím đặt chung ở CSS của app và hai tệp này đã vậy từ trước. "5 nên xem" cũng là chỗ có sẵn, không đụng.
- `kiem.mjs` báo KHÔNG KIỂM ĐƯỢC impeccable: tệp chạy của skill trên cloud có ký tự xuống dòng kiểu Windows. Đã chạy thẳng `impeccable detect` cho hai tệp: 0 lỗi.
- Đã mở một lần ở 1440 trên dữ liệu mẫu, không lỗi mã: hồ sơ lớp có cả hai dải; form đăng ký với SĐT sai.

## Để bấm thử cuối

1. TVV: HV có SOS còn Trao đổi với PH → Head Kết thúc học → Hoàn tác. Việc còn ở Công việc, việc chính SOS còn mở. Làm lại với Tạm dừng.
2. Head: duyệt đề xuất Khác → LT2, sửa tiếp lộ trình, bấm "Vẫn huỷ quyết định". HV về đúng tên lộ trình cũ.
3. GV mới vào lớp: nhóm HV cũ, bấm tên HV còn cùng chi nhánh. Trang mở, chỉ xem.
4. GV thôi hai môn giao hai người: đọc dải "Chỉ xem" ở 1280.
5. GVCN lớp đến: số ở dải "Sắp nhận" bằng số ở chuông.
6. Đăng ký với SĐT có chữ; Quản trị sửa tài khoản có số cũ sai.

## Cần thử thêm trên bản chép `mig.sqlite` (K22)

- **Việc 1:** Kết thúc học, Tạm dừng rồi Hoàn tác với HV thật có SOS. Thử cả một lần Tạm dừng ghi trước bản này.
- **Việc 2:** huỷ một thẻ cũ Khác → LT, xem thẻ đó có tên không.

## Cần chủ SP quyết

1. **Hoàn tác Kết thúc học kèm "Tạo việc" để lại 3 tin cho TVV, BPXL.** Khuyến nghị: thu tin "Việc mới" chưa đọc và không gửi "Dừng hẳn". Ai đã đọc "Việc mới" thì chỉ nhận một tin "Dừng hẳn" của việc mình giữ.
2. **SĐT có hai luật:** đăng ký và Quản trị sửa nhận 8–15 chữ số; tự sửa hồ sơ của mình nhận 9–11. Khuyến nghị: dùng chung luật 8–15.

## Việc để sau

- `createAccount` (Quản trị tạo tài khoản) ghi SĐT không kiểm.
- Chuông "Sắp nhận" vẫn tính quyết định đã bị quyết định khác thay, dải thì bỏ. Ca hiếm này hai số còn lệch.
