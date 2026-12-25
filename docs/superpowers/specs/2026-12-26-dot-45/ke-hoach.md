# Đợt 45 · Dựng lại các nghi vấn cũ, sai thật thì sửa

Nguồn: `../2026-12-26-dot-37/de-sau.md`. Làm trên máy, một nhánh `claude/dot-45-nghi-van`, một PR. Opus 5.6 · high (B: Sonnet 5.6 · xhigh). Không migrate, không đổi luật, không đổi bố cục, không thêm nút mới. Tốc độ + compute: không thêm câu ở `/my-work`, chuông; ý `followups/hoan-tac` phải giảm câu.

## A. Lỗi đã biết, sửa luôn

1. Tab Cuối khoá của TVV có ô tích mà không có nút: người không chốt được thì không vẽ ô tích.
2. Chuông Khẩn của Case đã xoá bấm ra "Không tìm thấy việc": theo cách chuông khác đang xử lý việc đã vào Thùng rác.
3. Quay lại học về lớp cũ mà quyết định Bảo lưu / Dừng học đã tới tuần: dựng ca trước. Sai thật (toast mời Hoàn tác, bấm bị từ chối) thì sửa cùng cách 37a (`students/trangThaiHv.ts`).

## B. Dựng ca trên bộ demo rồi mới kết luận

Mỗi ý: dựng bằng phép kiểm hoặc gọi đường API, ghi "đúng / sai / không dựng được". Sai so với luật đã có ở `plan.md` 1.6 thì có phép kiểm đỏ trước rồi sửa. Cần luật mới thì chỉ ghi lại.

4. Dán Excel năm hai số (ngày sinh, ngày thi "05/03/09") có ra đúng năm không.
5. Hoàn tác đổi người phụ trách ở Vận hành: tin đã đọc ở lại, tin chưa đọc gỡ (N405).
6. Link cũ ở chuông tới việc đã xong, đã đóng, đã đổi loại: có ra "Không tìm thấy việc" không.
7. "Quá hạn" của GV khi xem lại lớp cũ đã bàn giao.
8. Admin mở link việc chính của SOS, của vi phạm.
9. BPXL tìm tên HV ở dòng Chuyển lớp của Công việc.
10. Mô tả vi phạm máy tự ghi: có bị lặp hoặc sai số không.
11. Tự bỏ theo dõi một việc rồi Hoàn tác báo 400.
12. Hoàn tác "Bỏ vắng" ở môn đã huỷ.
13. Đường `followups/hoan-tac` khoảng 60 câu: đo, gộp được thì gộp.
14. Báo cáo họp đã nộp, sửa lại có về nháp không.

## Xong khi

Bảng 14 dòng `ý | đúng / sai | nguyên nhân | sửa ở đâu | phép kiểm` trong `ban-giao.md` cùng thư mục, mục "Để bấm thử cuối"; `tsc` sạch, phép kiểm liên quan đạt; đã gộp main; PR nháp. Check đầy đủ do PTA chạy.
