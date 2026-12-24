# Bàn giao Đợt 25c: Công việc, chuông, tài khoản

Nhánh `claude/dot-25c-cong-viec-chuong`, tách từ main `9fb25e9fe`, đã gộp main `f45f7148` (chỉ tài liệu). Không migrate, không đổi bố cục, không chạm tệp của 25a và 25b. Phép kiểm mới: `server/src/tests/prDot25c.tests.ts`.

| Việc | Kết quả | Commit | Phép kiểm |
|---|---|---|---|
| c1, c2, c3 | Đã sửa | `71caf61`, `80e812c` | D25c-1a, 1b, 2, 3 |
| c4 | Đã sửa | `dca78ad` | D25c-4 |
| c5 | Đã sửa | `9092ae4` | D25c-5a, 5b, 5c |
| c6 | Đã sửa | `3ead960` | D25c-6 |
| c7 | Đã sửa | `b634f7b` | D25c-7 |
| c8 | Đã sửa | `ad20ddf` | D25c-8a, 8b |
| c9 | Chỉ đọc: đúng luật trên demo | không có | không có |
| c10 | Đã sửa | `1378415` | D25c-10 và ảnh |
| c11 | Đã sửa | `7988014` | D25c-11a, 11b |
| c12 | Đã sửa | `9afe72a` | D25c-12, 12b |
| c13 | Không tái hiện: Đợt 22d đã sửa | không có | `prDot22c` |

Phép cũ phải sửa theo:

- Câu mới: D24c-11f (`prDot24c`), phép tin tình hình học tập (`prTinhHinh`).
- Soi mã nguồn: Dot10-7o (`prDot10`), Dọn-a 3d (`prDonA`, SĐT nay đi qua `docSdt`).
- Ảnh chụp `/my-work` TD4-a (`tocDo.run.ts`): chụp lại 8 băm, vì dòng Nhập điểm có thêm `luotNhan` ("MT1") cho c5. Bỏ trường đó ra thì cả 11 băm trùng bản cũ.

## Từng việc

### c1, c2, c3 · Tin khi việc bị rút lại

- **Gốc:** ba nơi tự viết câu riêng. `ghiDe.ts` coi Hoàn tác là một lần đổi người nữa. `mgmttasks.ts` xoá luôn cả tin đã đọc. Tin xoá việc rơi vào mẫu chung nên ghép sai nghĩa, và vẫn là nút dù không có trang.
- **Sửa:** một chỗ giữ câu, `tinRutViec` (`shared/domain/tinChuong.ts`), cùng chữ với `giaoViec.ts` (tệp của 25b, không sửa).
  - Đã đọc: người bị rút việc nhận "Đã hoàn tác giao việc · (việc)", người trước nhận "Việc về lại bạn · (việc)".
  - Chưa đọc: gỡ tin, không báo thêm.
  - Xoá việc: "(người) đã xoá việc · (tên việc)", là dòng đọc, không bấm được. Nhiều việc thì gộp thành số.
- **Giữ nguyên:** Về mặc định bằng tay vẫn ra "Việc chuyển sang…". Tin cũ trong sổ và chuỗi `kind` không đổi.
- **Bỏ** câu "Tin này không có trang để mở." (cả bản tiếng Anh), vì không còn chỗ dùng.

### c4 · Giờ hạn

- **Gốc:** cột hạn của tin chỉ có ngày. Giờ nằm trong chữ nhưng câu chuông không đọc.
- **Sửa:** `cauTin.ts` lấy giờ trong chữ khi chữ nói đúng ngày đó: "hạn 23:30 hôm nay", "hạn 14:00 26/12/26". Tin cũ cũng hiện đúng.

### c5 · Tin giao bài chấm và Báo cáo PH

- **Sửa:** `ghiDe.ts` lấy tên từ chính dòng Công việc: việc, kỹ năng, MT, tuần hoặc đợt, lớp, hạn. Câu mở đầu là "Việc mới", chuông đọc thành "(người) giao bạn".
- **Tin cũ** "Việc được giao cho bạn: X" chỉ hiện X.
- **Chỉ áp cho** bài chấm, Báo cáo PH và Báo cáo PH quá hạn. Loại khác giữ tên như cũ.

### c6 · "Việc tiếp ›"

- **Gốc:** chỉ tìm trong các dòng đang hiện, hết thì vòng lên đầu.
- **Sửa:** `keTiepSau` tìm dòng đang hiện phía sau, rồi dòng còn ẩn sau "Xem thêm", hết nhóm mới vòng lên.
- **Dòng ở mục "Đã hoàn thành"** không thuộc chuỗi việc còn, nên bấm từ đó vẫn về đầu.

### c7 · Admin, dòng theo dõi Báo cáo PH

- **Gốc:** dòng theo dõi luôn được xếp vào "Hôm nay", không xét hạn.
- **Sửa:** qua hạn thì vào "Quá hạn". Trên demo, Admin Monbay có năm dòng chuyển mục.

### c8 · Nhắc việc và Công việc đếm khác nhau

- **Gốc:** Nhắc việc đếm số dòng, Công việc đếm từng việc trong dòng gộp.
- **Sửa:** Nhắc việc dùng cách đếm của Công việc (`demNhacViec`, dựa trên `donViDem`). Dòng "Duyệt hạn" vẫn hiện nhưng không đếm, như ở Công việc.
- **Còn lại:** dòng gộp có HV quá hạn lẫn HV hạn hôm nay nằm cả ở Muộn, nên riêng số Muộn có thể nhiều hơn vài HV. Tổng vẫn khớp.

### c9 · Tổng quan và Công việc (chỉ đọc)

- Tổng quan (`quaHanCuaGv`) bỏ việc của chính Head, GĐCN, QT và bài chấm chéo. Công việc (`demDongViec`) chỉ bỏ chấm chéo và dòng "Duyệt hạn".
- Trên demo, số quá hạn ở Công việc / Tổng quan: QT 94 / 71, Head Monbay 66 / 50, Bãi Cháy 8 / 7, Cẩm Phả 3 / 2, Hải Dương 9 / 7, Uông Bí 8 / 5. Toàn bộ phần lệch là việc của quản lý, không có loại lạ. Đúng luật 17/12, giữ nguyên.
- Dòng "Duyệt hạn" quá hạn thì Tổng quan đếm còn Công việc không. Demo không có ca này.

### c10 · Dòng Công việc

- Chuyển lớp hai tuần ghi đủ: "vào W3 SEP, W4 SEP".
- Dòng Báo cáo PH quá hạn hiện "n HV" hoặc "Cả lớp", không còn trống.
- Việc tay không gắn HV hiện đủ tên.

### c11 · Hoàn tác Kết thúc học

- **Sửa:** `dungTuyenLe` thu tin "Việc mới" chưa đọc. Ai đang giữ việc và đã đọc thì nhận đúng một tin "Dừng hẳn" của việc đó. Người khác không nhận gì. Việc vẫn Dừng hẳn như trước.
- **Chỉ áp cho Kết thúc học.** Tuyến khác giữ cách cũ.

### c12 · SĐT tài khoản

- **Sửa:** một luật 8–15 chữ số ở đăng ký, Quản trị tạo, Quản trị sửa, tự sửa hồ sơ, đều kiểm ở máy chủ. Sai thì lỗi đỏ ngay dưới ô.
- Số đang lưu gửi lại nguyên thì cho qua. SĐT của HV và phụ huynh không đổi.

### c13 · `prDot22c` trên Windows

- Commit `24dd73c` (Đợt 22d) đã nhận cả hai kiểu xuống dòng. Đã đổi cả cây mã sang CRLF rồi chạy lại trên Linux: 378 phép đạt. Chưa chạy trên Windows thật.

## Tốc độ

Số câu SQL trên DB demo, máy chủ mới khởi động, trước → sau:

| Đường | Trước | Sau |
|---|---|---|
| `/my-work` Head · GV · TVV · Admin | 69 · 57 · 14 · 13 | không đổi |
| `/my-work` Head, mọi người | 59 | 59 |
| `/notifications` Head · GV · TVV · Admin | 2 · 3 · 2 · 2 | không đổi |
| Giao bài chấm (POST `/ghi-de/cham`) | 38 | 49 |
| Hoàn tác giao bài chấm | 35 | 48 |
| Hoàn tác Kết thúc học (hai HV đo) | 80 và 53 | 78 và 51 |

Giao bài chấm thêm 11 đến 13 câu vì phải đọc dòng việc để lấy MT, tuần, hạn. Chỉ chạy khi bấm giao, không theo số HV.

## Máy kiểm giao diện

`kiem.mjs --tu 1280 --bo 63,19` trên 6 tệp web, đủ ba bộ: trước và sau giống hệt, "4 phải sửa · 12 nên xem". Bốn lỗi có sẵn, không sửa trong đợt này: `DanhSachViec.tsx` (hai chỗ bấm trên phần tử thường), `NhacViec.tsx` (một chỗ bấm như vậy, và thiếu viền khi dùng bàn phím).

Báo PTA: tệp khởi chạy impeccable trong plugin có xuống dòng kiểu Windows nên không chạy trên Linux. Lần này chạy bằng bản chép đã đổi xuống dòng.

## Để bấm thử cuối

- Tin góc màn khi việc bị xoá: chưa chụp được, lượt tự động không hiện. Cần hai người cùng mở web, một người xoá việc của người kia.
- Giao bài chấm, người nhận mở chuông đọc, rồi bấm Hoàn tác: xem câu ở chuông của cả hai người.
- "Việc tiếp ›" ở dòng cuối đang hiện khi nhóm có "Xem thêm".

## Cần chủ SP quyết

- **c7:** số ở đầu mục Quá hạn của Admin nay có thể lớn hơn "n quá hạn" ở đầu trang, vì N234 không cộng dòng theo dõi vào số việc. Đề xuất: giữ như vậy, vì dòng theo dõi không phải việc Admin phải làm.

## Cần PTA thử trên bản chép

- **c8:** TVV từng thấy 32 ở Nhắc việc và 39 ở Công việc: hai số nay phải bằng nhau. Demo không có người lệch thật.
- **c9:** Head từng thấy 291 và 304. Mở 13 việc lệch, xem có đúng là việc của quản lý hoặc chấm chéo không. Có loại khác thì báo lại.
