# Đợt 61 · Lỗi tìm thấy khi bấm thử theo vai (29/12)

Bấm thử lượt cuối (K13), 12 mảng ở `../2026-12-29-bam-thu-cuoi/danh-sach.md`. Lỗi gom vào MỘT nhánh `claude/dot-61-loi-bam-thu`, một PR, một lượt check. Mỗi mảng bấm xong thì thêm một lô vào đây.

**Luật chung.** Tái hiện trước, phép kiểm đỏ trước, sửa ở gốc, mỗi ý một commit. Không migrate, không đổi luật, không đổi quyền, không đổi ai nhận tin, không đổi bố cục. Ý nào hoá ra là luật thì dừng, ghi [XM].

## Lô 1 · SOS (mảng 5)
1. **Nặng.** Bỏ bước "Trao đổi với PH" ở Chọn bước SOS, giữ Meeting, Head duyệt bỏ: TVV vẫn có việc "Trao đổi với PH · Kết quả họp". Trái N524 ③ (SOS chỉ có một việc với PH). Bỏ ở "Đổi bước" thì đúng. Gốc: việc sinh theo Meeting chỉ gộp khi bước Trao đổi với PH còn mở (`yThuc/baoPhTvv.ts`, đoạn `gopMeeting`). Hai đường phải ra một kết quả; Head từ chối bỏ thì TVV có đúng một việc. Kiểm cả hai chiều Hoàn tác.
2. Dòng "Máy báo SOS" ở Tuyến đổi thành ngày mở tuyến: phải là ngày SOS chốt (`yThuc/tuyen.ts` bước `len_sos` đọc `cha.sosLuc`). Không đổi `SOS_LUC`, vì hạn việc tính theo nó.
3. "Đã giao n việc" sau Mở tuyến: mọi kỹ năng ghi "Mô tả Case", kể cả kỹ năng đang có PA chạy (không có việc) và kỹ năng thật ra chờ "Xác nhận PA". Số và tên phải khớp việc thật.
4. Hồ sơ HV ghi "PA 5 đang chạy" khi cả năm còn chờ xác nhận. Chỉ đếm PA đang chạy; toàn chờ thì ghi "n chờ xác nhận".
5. "1 chờ xác nhận PA · 2 chờ xác nhận PA" ở việc Trao đổi với PH: gộp thành "3 chờ xác nhận PA".
6. Công việc › Tất cả: số quá hạn đầu trang lệch nhóm Quá hạn (280 và 281; 659 và 663). Tìm gốc, một nguồn đếm.
7. Thẻ kỹ năng ghi "Không có Case" khi Tuyến ghi "Chờ Head duyệt bỏ" · mô tả tuyến còn dòng TVV sau khi bước TVV đã bỏ · bản Anh còn "Tiến bộ", "Vấn đề tồn đọng".

## Lô 1 · Vi phạm (mảng 3)
8. **Nặng.** "Không nâng bậc VP" qua Head: chuông Head, thông báo và chuông GVCN, chuông TVV, thẻ TVV khi việc có nhiều nội dung, câu "Head từ chối …", chip "Dự kiến" ở đầu hồ sơ HV đều ghi tên bậc đang giữ. Phải ghi "Không nâng bậc VP" như thẻ Head (N524). Dùng `tenLanXuLy`, tìm mọi nơi còn gọi thẳng `nhanLoaiXuLy` với một lần xử lý (`duyet/yeuCau.ts`, `yThuc/baoPhTvv.ts`, `XacNhanXuLyPanel.tsx`, `TangViPham.tsx`).
9. GVCN Rút yêu cầu trả lại rồi Hoàn tác: chuông GV còn tin "đã rút yêu cầu", tin trả lại cũ mở ra bản đã rút. Hoàn tác phải gỡ tin rút chưa đọc và để tin cũ mở đúng yêu cầu đang sống.
10. HV chưa có bậc, đang chọn "không nâng" thì vi phạm thứ ba vào: câu báo bảo gửi Head để không nâng nhưng nút đó tắt. Chỉ sửa câu báo cho khớp ("HV chưa có bậc để giữ"), không đổi luật.
11. Tên ở ô Phụ trách của việc Trao đổi với PH nhiều nội dung xuống bốn dòng ở 1440 (K9).
12. Vi phạm đã xoá ở Lịch sử chỉ ghi nhóm: ghi thêm tên vi phạm.

## Chờ chủ SP (không làm)
- HV Tạm dừng rồi Quay lại: bước SOS của TVV, GVCN đóng luôn. Khuyên mở lại đúng bước đã đóng.
- Thẻ "Bỏ n phần" chỉ duyệt cả gói. Khuyên cho duyệt từng phần.
- Head thu hồi lần xử lý đã giao việc họp: BPXL, CX không có tin huỷ (TVV có). Khuyên báo cả hai.
