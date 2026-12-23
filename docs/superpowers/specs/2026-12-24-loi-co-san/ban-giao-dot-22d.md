# Bàn giao Đợt 22d · Theo dõi của người được giao, SĐT tài khoản, ba phép kiểm

Nhánh `cloud/dot-22d`, phiên cloud, đã gộp main `e3e1bfd` (có Đợt 21a). Chỉ máy chủ và phép kiểm. Không migrate, không đổi `schema.sql`, không sửa web.

## Kết quả check

`npm run check` đầy đủ trên `f0c30b5` (đã gộp main, sau `npm ci`): **EXIT 0**, 605 giây. Sau đó chỉ thêm tệp bàn giao này.

- Máy chủ: 8763 phép đạt. Tốc độ: 98 đạt. SQLD: 5 đạt, không đặt `SQLD_BIN`.
- Kiểu dữ liệu web, esbuild và các bước kiem-* đều đạt.

## Từng việc

1. **Ô Theo dõi của người được giao (Đợt 22 Việc 5, `05de644`).** Dựng lại được ở cả Báo cáo PH và Nhập điểm: người không dạy lớp mở việc được giao thì nhận 403.
   - Sửa một chỗ trong `viecCua` (`worklist/theoDoiViec.ts`), nơi hai loại cùng đi qua, thay vì trong `suaDuoc`: cần phân biệt "có quyền sẵn ở lớp" với "chỉ nhờ được giao". Người được giao đọc từ `ghiDeHieuLuc()`, không từ id trong khoá.
   - **Chặn thêm một chỗ:** người chỉ có quyền nhờ được giao không tự thêm mình vào Theo dõi (400; chọn kèm người khác thì chỉ thêm người khác). Không chặn thì sau khi hoàn tác giao, họ vẫn đọc được việc với tư cách người theo dõi, trái yêu cầu ⑤.
   - **"Người cũ 403":** thêm, bỏ người theo dõi thì 403. Đọc thì vẫn được, chỉ xem, theo luật Đợt 8 Việc 2 (người từng giữ việc đã giao đi). Không đổi luật này. Hoàn tác giao thì đọc cũng 403.
2. **SĐT khi Quản trị tạo tài khoản (`c048f03`).** Dùng `docSdt` như lúc đăng ký: có chữ hoặc sai số chữ số thì 400, trống vẫn được. Số cũ sai gửi lại nguyên khi sửa ô khác không bị chặn (đã có từ Đợt 22a, nay có phép kiểm).
3. **`PRC-16` (`2e0a5af`).** Cấm cả câu họp thay cho riêng giờ. Đồng hồ giả 22:09:00: bản cũ đỏ, bản mới xanh. Rà các phép khác: không còn phép nào cấm chuỗi giờ trong JSON có mốc thời gian (`prGiaoViec` cấm "15:00" nhưng chỉ trên dòng chữ phụ, không có mốc).
4. **`prDot22c` (`03ba7a5`).** Nhận CRLF. Đổi tệp nguồn sang CRLF: bản cũ đỏ, bản mới xanh; tệp LF vẫn xanh.
5. **`sqld.run.ts` (`c68a370`).** Tìm thêm ở thư mục đang chạy. Gói đã cài, không đặt `SQLD_BIN`: trước in "BỎ QUA", nay 5 đạt. Không có gói: vẫn in "SQLD: BỎ QUA" và thoát 0.

## Để bấm thử cuối

1. Head giao Báo cáo PH, rồi Nhập điểm, cho GV không dạy lớp. GV đó mở việc: ô Theo dõi hiện, thêm và bỏ được người.
2. Head giao lại cho người khác: GV cũ mở việc từ chuông, chỉ xem.
3. Quản trị tạo tài khoản với SĐT có chữ: báo lỗi, chữ đang gõ còn nguyên.

## Việc để sau

- Các dòng nhắc giao được (Khai bậc, Kỳ vọng, năm dòng MT) có sẵn cùng chỗ hở "tự thêm mình rồi hết giao vẫn đọc": người được giao ở đó đã sửa được Theo dõi từ trước. Chưa sửa vì ngoài gói này. Khuyến nghị: dùng lại cờ `nhoGiao` cho nhánh dòng nhắc trong `viecCua`.
- Người được giao đang là người theo dõi (Head thêm từ trước) tự bỏ mình rồi bấm Hoàn tác thì nhận 400 vì không tự thêm mình được. Trước đợt này là 403. Hiếm.

---

## Mô tả PR

**Người được giao Báo cáo PH / Nhập điểm ngoài lớp sửa được ô Theo dõi; kiểm SĐT khi tạo tài khoản; ba phép kiểm hết đỏ nhầm**

**Đổi gì**
- Người đang được giao đúng việc Báo cáo PH hoặc Nhập điểm mở và sửa được ô Theo dõi, kể cả không dạy lớp. Giao lại hoặc hoàn tác thì hết quyền sửa.
- Người chỉ có quyền nhờ được giao không tự thêm mình vào Theo dõi.
- Quản trị tạo tài khoản: SĐT kiểm như lúc đăng ký, trống vẫn được.
- Phép kiểm: `PRC-16` không còn đỏ theo phút chạy; `prDot22c` đọc được CRLF; `sqld.run` thấy gói cài trong repo.

**Luật:** N287 ③ (giao cho bất kì ai, người theo dõi xem đúng việc đó) · N57 (BPXL không xem điểm, Case, Báo cáo PH) · N234 ④ (Admin không sửa Theo dõi, giữ nguyên) · Đợt 8 Việc 2 (người từng giữ việc chỉ xem). Không thêm, không đổi luật ở `plan.md` 1.6.

**Bảng câu K19 (phần quyền)**

| Mã | Trả lời | Phép kiểm |
|---|---|---|
| F1 | Người được giao làm được phần của mình ở đúng việc, không thêm chặn cho người đã có quyền ở lớp | D22D-1a, TDV-1 |
| F3 | Web hiện nút theo cờ `coTheSua` máy chủ trả. Gọi API thẳng với khoá tự viết mang id mình: 403. Được giao một việc không mở việc khác của lớp. BPXL được giao không đọc thêm điểm, Case, Báo cáo PH ngoài việc đó | D22D-1c, 1d |
| E5, G3 | Hoàn tác giao: đọc, thêm, bỏ đều 403; các đường đọc của BPXL trả đúng như trước khi giao | D22D-1d, 1e |
| H1 | Người được giao lấy từ `ghiDeHieuLuc()`, cùng hàm Công việc đang dùng | D22D-1a, 1b |

**Tốc độ + compute:** không đụng `/my-work`, chuông, Tổng quan. Mở Theo dõi: người có quyền ở lớp không thêm câu nào; người khác thêm tối đa một câu (nhớ theo request). `TDV-3` giữ trần cũ. Không có đường API mới.

**`ponytail:`** không thêm chú thích nào.

**Check:** `npm run check` EXIT 0 (8763 phép máy chủ, tốc độ 98, sqld 5, web và các bước kiem-* đạt).
