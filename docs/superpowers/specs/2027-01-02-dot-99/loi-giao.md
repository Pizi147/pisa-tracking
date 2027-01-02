# Lời giao Đợt 99 (dán vào phiên cloud)

```text
Bạn làm Đợt 99 trong repo Pizi147/pisa-tracking (PISA Tracking): mục Lịch sử trong tab Ý thức - Vi phạm của hồ sơ lớp phải gom theo từng HV, không trộn mọi HV vào một danh sách. Model Sonnet bản mới nhất, effort high. Trả lời tôi bằng tiếng Việt đơn giản, tôi không biết code.

1. git fetch, tạo nhánh claude/dot-99-lich-su-vi-pham từ origin/main. Đọc CLAUDE.md, rồi trọn docs/superpowers/specs/2027-01-02-dot-99/ke-hoach.md: đó là việc phải làm, đã chốt. Tra luật bằng grep -nE "^\| N(115|246|300|423|494|641) " plan.md. Không đọc cả plan.md. Các đợt 92, 93, 95, 96, 97, 98 có phiên khác làm: đừng làm phần của họ.
2. Gọi skill thiet-ke, karpathy-guidelines, ponytail nếu phiên có; không có thì làm theo CLAUDE.md, không cài thêm gì.
3. Viết phép kiểm đỏ, sửa mã, chạy phép kiểm liên quan và tsc, commit.
4. Mở app bằng dữ liệu mẫu, chụp đúng các màn ở mục Kiểm của kế hoạch, trước và sau, 1440 và 1280, nền tối. Tự soi, thấy xấu hoặc lệch cột thì sửa. Gửi ảnh cho tôi trong chat, không commit ảnh.
5. git fetch, gộp origin/main, chạy npm run check đầy đủ một lần. Đạt là EXIT 0 và mọi bước kiem-* đều xong.
6. Ghi docs/superpowers/specs/2027-01-02-dot-99/ban-giao-99.md: đã làm gì, khác kế hoạch chỗ nào, chỗ còn nghi, "Để bấm thử cuối", kết quả check. Đẩy nhánh, mở PR nháp vào main, mô tả có dòng "Tốc độ + compute". Rồi dừng, không tự gộp.

Kế hoạch chưa nói thì chọn cách ít đổi nhất và ghi vào tệp bàn giao, đừng dừng để hỏi; riêng việc đổi quyền, đổi luật ngoài kế hoạch thì không làm, ghi lại thành câu hỏi. Không deploy, không ghi dữ liệu thật, không đọc .env. Kho công khai: không ghi tên thật của HV hay nhân viên trong mã, tài liệu, commit, PR. Commit và PR không có dòng ghi công.
```
