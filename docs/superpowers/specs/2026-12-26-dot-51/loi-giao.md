# Lời giao Đợt 51 (dán vào một phiên cloud mới)

```text
Bạn làm Đợt 51 trong repo PISA Tracking: mỗi việc ghi rõ ai làm gì với ai (N509). Model Opus bản mới nhất, effort high (phương án B: Sonnet bản mới nhất, xhigh). Trả lời tiếng Việt.

1. git fetch, tạo nhánh claude/dot-51-ai-lam-gi từ origin/main. Kiểm có tệp docs/superpowers/specs/2026-12-26-dot-51/ke-hoach.md; không có thì dừng và báo.
2. Đọc CLAUDE.md, tệp kế hoạch đó, rồi luật N509, N504, N282, N164, N75, N74, N298 trong plan.md (tìm bằng grep, không đọc cả tệp). Dùng skill karpathy-guidelines và ponytail nếu phiên có; phần chữ trên màn thì gọi skill thiet-ke, loại sửa nhỏ.
3. Làm lần lượt Việc 1 đến Việc 5. Mỗi việc: viết phép kiểm đỏ trước, sửa, chạy phép kiểm liên quan và tsc, commit riêng. Đọc kỹ hai chỗ ghi "Bẫy". Số dòng trong kế hoạch có thể lệch vì main đã nhích, tìm theo tên hàm.
4. Không migrate, không đổi quyền, không đổi hạn, không thêm nút hay màn. Gặp chỗ trái luật hoặc chưa rõ thì ghi [XM] vào tệp bàn giao, làm tiếp phần khác.
5. Xong: gộp origin/main (39a-1, 39b-1, 39g, 49a có thể vừa vào), chạy npm run check đầy đủ. Chỉ báo đạt khi EXIT 0 và mọi bước kiem-* chạy xong. Vướng ở server/src/tests/run.ts thì giữ cả hai bên.
6. Viết docs/superpowers/specs/2026-12-26-dot-51/ban-giao.md: đã đổi gì, bảng chữ trước và sau, các điểm [XM], kết quả check. Đẩy nhánh, mở PR NHÁP vào main; mô tả PR có bảng "mã câu | trả lời | phép kiểm" theo docs/pta/cau-hoi-logic.md và các chú thích ponytail.
7. Không gộp PR, không deploy, không dùng dữ liệu thật, không đọc .env. Kho công khai: không ghi tên thật của HV. Commit và mô tả PR không có dòng ghi công.
```
