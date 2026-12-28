# Bàn giao phần 42d-2: Báo cáo tháng / tuần (Việc 7 đến 10)

Nhánh `phong/dot-42d-2-bao-cao`, trên main `07e78bffc`. Phiếu `42d-tien-do-bao-cao.md`, khung `thiet-ke/v75` màn 8. Khung → web và bảng thao tác: `khop-khac-42d-2.md`.

`npm run check` đầy đủ: **chưa** chạy trên nền này (PTA rà trước rồi mới chạy một lượt). Lượt trước trên nền cũ `493a2caa1` đỏ bốn phép: cách viết `@container` ở CSS, ngoại lệ cỡ chữ theo khung, `man-gv.json` cùng một chữ Việt cứng, và worktree chưa cài gói. Đã sửa cả bốn, chạy lại từng phép đều đạt. Trên main `07e78bffc`: 854 phép liên quan đạt, `tsc` web và các bước `kiem-*` sạch.

## Đã làm
- `GET /classes/:id/chu-da-ghi`: thêm bậc Ý thức, vi phạm xảy ra hoặc xử lý trong kỳ kèm cách xử lý, PA đang chạy của Case, điểm bài Test từng kỹ năng (`diemGocNhieu`). Một lần đọc cho cả lớp.
- Ruột form tách ra `VietBc.tsx`, nơi duy nhất gửi bài; tab, khung Công việc và Theo dõi dùng chung.
- Tab: thẻ phần, danh sách HV, bài một HV ngay tại chỗ, hộp Xuất, "Lưu, sang HV kế" (`keTiepBc`).
- Hướng dẫn "?" của GV, Head, Admin, TVV sửa theo tab mới.
- Không migrate. Không thêm chú thích `ponytail:`.

## Đã kiểm
- Phép `42d2-7a` đến `42d2-10a` đạt; các tệp phép cũ có liên quan đạt.
- Quyền: `/security-review` không có lỗ hổng. BPXL và người viết hộ ngoài lớp gọi thẳng API cũng không nhận bậc, vi phạm, xử lý (`42d2-7b`).
- `/code-review high`: 7 lỗi, đã sửa hết. Đáng nhớ: đóng khung Case khi bài lưu hỏng thì mất chữ; "Viết ›" lần hai dựng lại form; Hoàn tác ở HV mới xoá mức đặt sẵn.
- Bản chép thật (80 lớp, ba đợt gần nhất mỗi lớp): điểm gốc 867 / 867 và bài từng phần 867 / 867 giống trước. Tham khảo 146 / 147 giống; chỗ còn lại chỉ thêm Case chưa mô tả và đổi thứ tự kỹ năng.
- Bấm thử tự động trên dữ liệu mẫu: đổi HV 0 request; lưu một PUT; lưu hỏng, rời tab, Hoàn tác, Không báo cáo, Khôi phục, mở Case rồi quay lại đều giữ chữ.

## PTA rà #3637: sáu chỗ đã sửa
1. Đặt nhanh, Hoàn tác Đặt nhanh: xét từng HV lúc bản mới VỀ (`web/src/lib/nhapBc.ts`). Còn chữ chưa lưu thì giữ chữ, nhận mốc và mức mới; đang gửi thì đợi xong rồi tải lại; người khác đổi cùng chỗ thì vẫn 409. Sau "Tải lại" (409) mà gõ tiếp trước khi bản mới về thì chữ được giữ.
2. Hoàn tác, viết tiếp, Hoàn tác: về đúng bản trước khi viết tiếp. Bấm hai lần liền vẫn đổi qua lại.
3. Vi phạm Head đã duyệt mà chưa thực hiện: "Đã duyệt · chờ thực hiện", chữ vàng, không chip bậc.
4. Phần chỉ đọc ở tab có dòng lý do đầu form (N172).
5. Bấm ‹ › giữa hai lớp: tab dựng lại theo lớp, bài đang gõ được đẩy lưu trước.
6. "Vi phạm T9" lấy tháng từ đợt, không theo hạn đã dời; đợt thêm chỉ ghi "Vi phạm".

Phép `42d2-7a`, `42d2-10b` đến `42d2-10e` thấy đỏ rồi xanh; các phép liên quan đạt. Đã bấm trên trình duyệt chỗ 1, 2, 4, 5 (dữ liệu mẫu, làm chậm lượt tải 2,5 giây).

## Khác khung, [XM] (PTA đã duyệt giữ cả ba)
- [XM] "Không báo cáo" ở chân bài chỉ cho người quyết đợt; khung vẽ cả ở GV. Đề xuất: giữ, vì cho GV là đổi quyền.
- [XM] Mức đặt sẵn không có chấm vàng, chỉ viền đứt; chấm vàng dành cho ô trống. Đề xuất: giữ.
- [XM] Ngày sinh dưới tên HV (N460), khung không vẽ. Đề xuất: giữ.
- Bảng tổng bỏ (câu ③), ô tích nhiều HV giữ (câu ④), tham khảo có cả ở Công việc (câu ⑤): theo khuyến nghị PTA đã duyệt.

## Để bấm thử cuối
- GV bộ môn: viết phần của mình, phần khác chỉ đọc, "Lưu, sang HV kế" đi hết phần rồi sang phần kế.
- GVCN: phần Chung có bậc, vi phạm, xử lý, điểm; bấm vi phạm và Case rồi đóng, chữ còn; Hoàn tác hai lần; Hoàn tác rồi viết tiếp rồi Hoàn tác.
- Người viết hộ ngoài lớp: viết ở Công việc, không thấy bậc hay vi phạm.
- Head: đổi người viết ở thẻ phần và ở đầu bài; Không báo cáo một phần, cả HV, nhiều HV; Khôi phục; Đặt nhanh lúc đang gõ.
- Admin: Xuất cả lớp và HV này, Excel và PDF; ⋯ thêm, bỏ đợt.
- TVV: chỉ đọc, Xuất được.
- Lớp thường: đợt Progress, điểm dạng 18/20.
- Mất mạng: gõ, đổi phần, đổi đợt, rời tab, bấm "Viết ›" ở cột Công việc; chữ phải còn hoặc phải hỏi.
