# Lời giao Đợt 50 (dán vào phiên cloud mới)

Thứ tự: 50a-1 → 50a-2 → 50b-1 → 50b-2, phiên sau mở khi PR trước đã vào main. Opus bản mới nhất · high (phương án B: Sonnet bản mới nhất · xhigh).
PTA khi nhận PR: đọc diff · 50a-1 và 50b-2 chạy `/code-review high`, thử migrate trên bản chép dữ liệu (K22) · 50a-2 so ảnh với bản vẽ `thiet-ke/v76/` · gộp theo K24.

## 50a-1

```text
Bạn làm phần 50a-1 của Đợt 50 trong repo PISA Tracking: chương trình không có Test, phần máy chủ. Trả lời tiếng Việt.

1. git fetch, tạo nhánh claude/dot-50a-1-may-chu từ origin/main. Kiểm có docs/superpowers/specs/2026-12-26-chuong-trinh-tu-do/50a.md; thiếu thì dừng và báo.
2. Đọc CLAUDE.md, rồi thiet-ke.md và 50a.md trong thư mục đó, luật N505 và N507 trong plan.md (tìm bằng grep). Mục 10 của 50a.md là phần đã chốt.
3. Làm Việc 0 đến Việc 7, đúng thứ tự. Việc 0 phải xong trước khi sửa mã. Mỗi việc: phép kiểm đỏ trước, sửa, chạy phép kiểm liên quan và tsc, commit riêng. Đọc kỹ mục 8 "Năm chỗ dễ sai". Số dòng có thể lệch, tìm theo tên hàm. Không làm Việc 8 đến 10.
4. Migrate chỉ thêm một cột trống như mục 9, chạy hai lần đều an toàn. Không có bản chép dữ liệu trên cloud thì thử trên dữ liệu mẫu và ghi rõ; PTA thử trên bản chép.
5. Xong: gộp origin/main, chạy npm run check đầy đủ. Đạt là EXIT 0 và mọi bước kiem-* chạy xong. So lại 50a-0, lớp cũ phải khác 0 byte.
6. Ghi docs/superpowers/specs/2026-12-26-chuong-trinh-tu-do/ban-giao-50a-1.md (đã làm gì, các điểm [XM], mục "Để bấm thử cuối", kết quả check). Đẩy nhánh, mở PR NHÁP vào main; mô tả có bảng câu K19, bảng mục 8 ý 1, dòng "Tốc độ + compute" kèm số đo, các chú thích ponytail. Rồi dừng.
7. Không tự gộp, không deploy, không ghi DB thật, không đọc .env, không commit ảnh. Kho công khai: không ghi tên thật của HV. Commit và mô tả PR không có dòng ghi công.
```

## 50a-2

```text
Bạn làm phần 50a-2 của Đợt 50 trong repo PISA Tracking: màn Quản trị, Tạo lớp, Hồ sơ Lớp, Hồ sơ HV cho chương trình không có Test. Trả lời tiếng Việt.

1. git fetch, tạo nhánh claude/dot-50a-2-man từ origin/main. Phải có server/src/migrate/prDot50a.ts trên main (PR 50a-1 đã gộp); thiếu thì dừng và báo.
2. Đọc CLAUDE.md, rồi thiet-ke.md, 50a.md, ban-giao-50a-1.md trong docs/superpowers/specs/2026-12-26-chuong-trinh-tu-do/. Dựng bản vẽ đã duyệt: node thiet-ke/v76/dung.mjs <tệp ra>. Gọi skill thiet-ke đầu tiên nếu phiên có.
3. Làm Việc 8, 9, 10. Mục 3 của 50a.md là danh sách nghiệm thu; mục 6 là thao tác cũ phải còn. Phép kiểm đỏ trước, mỗi việc một commit. Chụp từng màn ở 1440 và 1280, nền tối trước, đặt cạnh bản vẽ rồi tự soi. Có thêm bài "Test" rồi chụp lại.
4. Bước 5, 6, 7 như lời giao 50a-1; tệp bàn giao là ban-giao-50a-2.md, kèm khop-khac.md vì có đổi bố cục.
```
