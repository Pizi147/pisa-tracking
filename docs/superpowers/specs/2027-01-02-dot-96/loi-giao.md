# Lời giao Đợt 96 (chạy trên cloud, tài khoản khác)

```text
Bạn làm Đợt 96 trong repo Pizi147/pisa-tracking (PISA Tracking): ở mọi loại việc, người giao, lãnh đạo và người khởi đầu luôn sửa được; bấm thẳng vào tên, mô tả là sửa; người theo dõi được báo đã đổi gì. Model Opus bản mới nhất, effort high (phương án B: Sonnet bản mới nhất, high). Trả lời tôi bằng tiếng Việt đơn giản, tôi không biết code.

1. git fetch, tạo nhánh claude/dot-96-sua-viec từ origin/main. Đọc CLAUDE.md, rồi trọn docs/superpowers/specs/2027-01-02-dot-96/ke-hoach.md: đó là việc phải làm, đã chốt. Tra luật bằng grep -nE "^\| N(73|119|164|167|203|206|226|283|629|630|631|637) " plan.md. Không đọc cả plan.md. Các đợt 92, 93, 95 đang có phiên khác làm: đừng làm phần của họ.
2. Gọi skill thiet-ke, karpathy-guidelines, ponytail nếu phiên có; không có thì làm theo CLAUDE.md, không cài thêm gì.
3. Làm mục 1, 2, 3 của kế hoạch trước. Từng việc: viết phép kiểm đỏ, sửa mã, chạy phép kiểm liên quan và tsc, commit riêng. Số dòng trong kế hoạch có thể lệch, tìm theo tên hàm.
4. Mục 4 (tin báo) cần Đợt 92 có trong main. git fetch rồi xem origin/main có tệp server/src/tests/prDot92.tests.ts chưa.
   - Có rồi: gộp origin/main vào nhánh, đọc docs/superpowers/specs/2027-01-02-dot-92/ban-giao-92.md, làm mục 4.
   - Chưa có: ghi tệp bàn giao, đẩy nhánh lên, báo tôi "Đã xong phần sửa, chờ Đợt 92 vào main" rồi dừng. Tôi nhắn "tiếp" thì làm lại bước 4.
5. Mở app bằng dữ liệu mẫu, chụp đúng các màn ở mục Kiểm của kế hoạch, 1440 và 1280, nền tối, trước và sau. Tự soi, thấy xấu thì sửa. Gửi ảnh cho tôi trong chat, không commit ảnh.
6. Xong cả bốn mục: git fetch, gộp origin/main lần nữa, chạy npm run check đầy đủ một lần. Đạt là EXIT 0 và mọi bước kiem-* đều xong.
7. Ghi docs/superpowers/specs/2027-01-02-dot-96/ban-giao-96.md: đã làm gì, khác kế hoạch chỗ nào, chỗ còn nghi, "Để bấm thử cuối", kết quả check. Đẩy nhánh, mở PR nháp vào main; mô tả có bảng câu K19 và dòng "Tốc độ + compute" kèm số đo trước, sau. Rồi dừng, không tự gộp.

Kế hoạch chưa nói thì chọn cách ít đổi nhất và ghi vào tệp bàn giao, đừng dừng để hỏi; riêng việc đổi quyền, đổi luật ngoài kế hoạch thì không làm, ghi lại thành câu hỏi. Không deploy, không ghi dữ liệu thật, không đọc .env. Kho công khai: không ghi tên thật của HV hay nhân viên trong mã, tài liệu, commit, PR. Commit và PR không có dòng ghi công.
```
