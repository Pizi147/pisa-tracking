# Lời giao Đợt 97 (dán vào phiên cloud)

```text
Bạn làm Đợt 97 trong repo Pizi147/pisa-tracking (PISA Tracking): thêm Nhân bản cho việc giao tay, giữ nguyên người đang theo dõi, người phụ trách việc chính, người phụ trách từng việc con và hạn. Model Opus bản mới nhất, effort high (phương án B: Sonnet bản mới nhất, high). Trả lời tôi bằng tiếng Việt đơn giản, tôi không biết code.

1. git fetch, tạo nhánh claude/dot-97-nhan-ban từ origin/main. Đọc CLAUDE.md, rồi trọn docs/superpowers/specs/2027-01-02-dot-97/ke-hoach.md: đó là việc phải làm, đã chốt. Đọc thêm mục 6.5 của docs/superpowers/specs/2026-12-15-overhaul-viec-tay/01-thiet-ke.md. Tra luật bằng grep -nE "^\| N(62|226|273|287|326|478|639) " plan.md. Không đọc cả plan.md. Các đợt 92, 93, 95, 96 có phiên khác làm: đừng làm phần của họ. Đợt 96 sửa cùng hai tệp MgmtTasksPage.tsx và mgmttasks.ts, nên chỉ thêm đúng chỗ của mình.
2. Gọi skill thiet-ke, karpathy-guidelines, ponytail nếu phiên có; không có thì làm theo CLAUDE.md, không cài thêm gì.
3. Làm mục 1, 2, 3 của kế hoạch. Từng việc: viết phép kiểm đỏ, sửa mã, chạy phép kiểm liên quan và tsc, commit riêng.
4. Mở app bằng dữ liệu mẫu, chụp đúng các màn ở mục Kiểm của kế hoạch, 1440 và 1280, nền tối. Tự soi, thấy xấu thì sửa. Gửi ảnh cho tôi trong chat, không commit ảnh.
5. git fetch, gộp origin/main, chạy npm run check đầy đủ một lần. Đạt là EXIT 0 và mọi bước kiem-* đều xong.
6. Ghi docs/superpowers/specs/2027-01-02-dot-97/ban-giao-97.md: đã làm gì, khác kế hoạch chỗ nào, chỗ còn nghi, "Để bấm thử cuối", kết quả check. Đẩy nhánh, mở PR nháp vào main; mô tả có bảng câu K19 và dòng "Tốc độ + compute" kèm số đo. Rồi dừng, không tự gộp.

Kế hoạch chưa nói thì chọn cách ít đổi nhất và ghi vào tệp bàn giao, đừng dừng để hỏi; riêng việc đổi quyền, đổi luật ngoài kế hoạch thì không làm, ghi lại thành câu hỏi. Không deploy, không ghi dữ liệu thật, không đọc .env. Kho công khai: không ghi tên thật của HV hay nhân viên trong mã, tài liệu, commit, PR. Commit và PR không có dòng ghi công.
```
