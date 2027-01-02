# Lời giao Đợt 98 (dán vào phiên cloud)

```text
Bạn làm Đợt 98 trong repo Pizi147/pisa-tracking (PISA Tracking): việc giao tay lặp lại có khung riêng, chọn được ngày giờ xuất hiện, hạn tính theo giờ hoặc ngày sau khi bắt đầu cho việc chính và từng việc con, sửa được khung, tạm dừng và tiếp tục được. Model Opus bản mới nhất, effort xhigh. Trả lời tôi bằng tiếng Việt đơn giản, tôi không biết code.

1. git fetch, tạo nhánh claude/dot-98-viec-lap từ origin/main. Đọc CLAUDE.md, rồi trọn docs/superpowers/specs/2027-01-02-dot-98/ke-hoach.md: đó là việc phải làm. Tra luật bằng grep -nE "^\| N(59|119|226|233|273|287|326|637|639|640) " plan.md. Không đọc cả plan.md. Các đợt 92, 93, 95, 96, 97 có phiên khác làm: đừng làm phần của họ.
2. CHẶNG 1, bản mẫu: gọi skill thiet-ke nếu phiên có, không có thì làm theo CLAUDE.md, không cài thêm gì. Vẽ thiet-ke/v83/viec-lap.html đủ các cảnh trong kế hoạch, bấm được. Cho một agent khác mở và bấm thật theo ba vai GV, TVV, Lead, sửa chỗ vướng. Gửi tôi tệp HTML trong chat kèm bảng vai nào vướng gì, đã sửa gì, còn gì cần tôi quyết. Rồi DỪNG. Tôi nhắn "duyệt" mới được viết mã; tôi góp ý thì sửa đúng ý rồi gửi lại.
3. CHẶNG 2 và 3, máy chủ và migrate, sau khi tôi duyệt: gọi karpathy-guidelines, ponytail nếu có. Từng việc: viết phép kiểm đỏ, sửa mã, chạy phép kiểm liên quan và tsc, commit riêng. Mã khung đặt ở tệp mới.
4. CHẶNG 4, web: cần Đợt 96 và Đợt 97 đã vào main. git fetch rồi xem origin/main có docs/superpowers/specs/2027-01-02-dot-96/ban-giao-96.md và docs/superpowers/specs/2027-01-02-dot-97/ban-giao-97.md chưa.
   - Đủ cả hai: gộp origin/main vào nhánh, đọc hai tệp đó, làm web đúng bản mẫu đã duyệt.
   - Chưa đủ: ghi tệp bàn giao, đẩy nhánh lên, báo tôi "Đã xong phần máy chủ, chờ Đợt 96 và 97 vào main" rồi dừng. Tôi nhắn "tiếp" thì làm lại bước 4.
5. Mở app bằng dữ liệu mẫu, chụp các màn ở 1440 và 1280, nền tối, đặt cạnh bản mẫu. Tự soi, thấy lệch hoặc xấu thì sửa. Gửi ảnh cho tôi trong chat, không commit ảnh.
6. git fetch, gộp origin/main lần nữa, chạy npm run check đầy đủ một lần. Đạt là EXIT 0 và mọi bước kiem-* đều xong.
7. Ghi docs/superpowers/specs/2027-01-02-dot-98/ban-giao-98.md: đã làm gì, khác kế hoạch chỗ nào, chỗ còn nghi, "Để bấm thử cuối", kết quả check, cách chạy migrate. Đẩy nhánh, mở PR nháp vào main; mô tả có bảng câu K19 và dòng "Tốc độ + compute" kèm số đo trước, sau. Rồi dừng, không tự gộp.

Kế hoạch chưa nói thì chọn cách ít đổi nhất và ghi vào tệp bàn giao; riêng việc đổi quyền, đổi luật ngoài kế hoạch thì không làm, ghi lại thành câu hỏi. Không deploy, không ghi dữ liệu thật, không đọc .env. Kho công khai: không ghi tên thật của HV hay nhân viên trong mã, bản mẫu, tài liệu, commit, PR. Commit và PR không có dòng ghi công.
```
