# Đợt 74 · Bấm ô tròn trong Tuyến để hoàn thành việc con (N574)

**Mục tiêu:** đang ở việc chính hoặc một bước, người có quyền bấm ô tròn của bước khác là xong bước đó, không phải mở khung. Model Opus · high (phương án B: Sonnet · high). Làm sau khi Đợt 67 đến 73 vào main (cùng tệp `tuyen.ts`, `KhoiTuyen.tsx`, `MucViecCon.tsx`).

## Luật
1. Bấm được khi và chỉ khi người xem bấm được Hoàn thành ở khung của chính việc đó. Máy chủ tính, gửi kèm từng bước; web không tự đoán. Đường ghi dùng lại nguyên đường Hoàn thành đang có, kiểm quyền lại ở đó.
2. Gồm: việc con giao tay, Trao đổi với PH, Phối hợp SOS, Xếp lịch họp, Kết quả họp, tình hình học tập, Nhận thông tin. Không gồm bước làm bằng thao tác riêng (N105), bước chưa sinh việc, bước đã bỏ, đang chờ duyệt bỏ, lần xử lý đã thu hồi.
3. Việc thiếu Kết quả bắt buộc: ô Kết quả mở ngay dưới dòng, có nút Hoàn thành. Dùng ô chữ `OChu` sẵn có, chữ tự lưu như ở khung việc. Không báo xong khi chưa lưu.
4. Bấm lại là bỏ hoàn thành. Toast "Hoàn thành · {việc} · Hoàn tác" như khung việc. Bấm đôi, hai người cùng bấm: không ghi hai lần.
5. Xong một bước: dòng đó, "Xong x/y", bước kế vừa mở và số ở menu đổi ngay, chỉ tải lại phần vừa đổi. Việc chính tự xong theo luật cũ thì hiện đúng, có Hoàn tác.
6. Bước của chính việc đang mở: bấm ô tròn làm y như nút Hoàn thành ở đầu khung, hai chỗ luôn khớp.
7. Hình: ô tròn bấm được có viền rõ hơn, rê vào hiện ✓ mờ và con trỏ tay, có viền focus, tên đọc màn "Hoàn thành {việc}". Ô chỉ để xem giữ như nay. Vùng bấm tối thiểu 32 px nhưng không đè tên việc (tên vẫn là mở việc).

## Nơi Tuyến hiện ra
Khung việc (mọi loại), hồ sơ HV (`DongTuyenHs`), Đang theo dõi (`TabTheoDoi`), thẻ Chờ duyệt (`TheYeuCau`), panel Case (`NganCase`), Bàn giao. Cho bấm ở khung việc, hồ sơ HV và Đang theo dõi; thẻ Chờ duyệt chỉ xem. `KhoiChonBuoc` (chọn bước SOS) không đổi.

## Các bước
- [ ] Bảng: loại bước · ai bấm được · cần Kết quả không · bỏ hoàn thành được không · điều kéo theo (việc chính tự xong, sinh việc kế, tin báo).
- [ ] Phép kiểm đỏ `server/src/tests/prDot74.tests.ts`: cờ quyền của từng bước khớp `coTheHoanThanh` cho mọi vai và mọi loại · người chỉ theo dõi không có cờ · thiếu Kết quả · Hoàn tác · bấm đôi · Xếp lịch họp tự xong.
- [ ] Máy chủ: cờ và "cần Kết quả" đi cùng lần đọc Tuyến, không thêm câu cho mỗi bước.
- [ ] Web: `KhoiTuyen.tsx` (`Dau`), dùng chung hàm Hoàn thành của `KhoiGiaoViec.tsx`, không viết đường thứ hai.
- [ ] Mẫu trước / sau (tối, 1440 và 1280): ô bấm được, ô chỉ xem, lúc rê, lúc mở ô Kết quả, sau khi xong. Gửi chủ SP xem kèm ảnh.

## Tốc độ + compute
Không thêm request khi mở khung. `GET /tuyen` và đọc khối giữ trần hiện có. Một lần bấm = một request ghi như nút Hoàn thành.

## Câu hỏi logic (K19)
Ai bấm hộ ai và nhật ký ghi tên ai · bước xong làm việc chính tự xong rồi Hoàn tác · bước đang chờ GV sửa · HV đã chuyển lớp hoặc nghỉ · việc đã xong trên 30 ngày.
