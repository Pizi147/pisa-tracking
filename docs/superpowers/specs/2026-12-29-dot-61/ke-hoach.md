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

## Lô 2 · Case và PA (mảng 4)
13. Sửa kết quả cuối từ "Tiếp tục theo dõi" sang Chốt Case: nút ghi "Lưu, xin chốt Case" nhưng Case chốt luôn. Chữ nút phải đúng điều sẽ xảy ra. Gốc `shared/domain/paDongBo.ts` (khoảng dòng 442): đếm cả PA mới mà lần lưu này bỏ đi.
14. Xếp bù tuần sau: Tuyến giữ hạn cũ tới khi tải lại trang (`CasePanel.tsx` khoảng 1187); chữ "đến MTn · W…" lệch một tuần so với tuần MT thật.
15. Head từ chối PA thêm: PA ghi "Xong", phải ghi "Bị từ chối" (`CasePanel.tsx` khoảng 1143).
16. Thẻ Đề xuất PA (thêm PA, không đổi) của Head vẽ "PA cũ → PA mới": phải thấy PA cũ vẫn chạy.
17. PA chờ duyệt vẫn đếm "đang chạy"; PA đã được thay vẫn ghi "Đang chạy". Cùng gốc ý 4 thì sửa một chỗ.
18. Panel nhiều HV Xác nhận Case: chữ mẫu đè nhãn ở ô Mô tả ngắn, lộ mã "progress1", tên ở danh sách và panel khác nhau.
19. Ghi kết quả cuối dẫn điểm MT cũ dù kỹ năng đó đã có điểm ở MT mới hơn chưa đủ bốn kỹ năng (`CaseSosControls.tsx` khoảng 104). Tra luật trước: đúng luật thì để.
20. Xoá kết quả của Case đã chốt: nút ghi "Mở lại và lưu", phải là "Mở lại và xoá".
21. Nhật ký Case ghi "Chưa có thay đổi nào" dù vừa đổi · GVCN thấy dải "Chỉ GV, Head… làm được" cạnh nút mình bấm được · "Rút lại" không có Hoàn tác (K5; cần nút mới thì ghi [XM]).

## Chờ chủ SP (không làm)
- HV Tạm dừng rồi Quay lại: bước SOS của TVV, GVCN đóng luôn. Khuyên mở lại đúng bước đã đóng.
- Thẻ "Bỏ n phần" chỉ duyệt cả gói. Khuyên cho duyệt từng phần.
- Head thu hồi lần xử lý đã giao việc họp: BPXL, CX không có tin huỷ (TVV có). Khuyên báo cả hai.
- Case mở mà hết PA (Head duyệt kết thúc PA, Case chốt rồi mở lại) không ai được nhắc: bản chép có 71 Case như vậy (PTA đếm: HV đang học, bỏ Case tạm và Case đã có hướng xử lý, từng có PA; agent đếm rộng hơn ra 195). Khuyên sinh việc Thêm PA cho GV.
- Head xoá PA: việc Thêm PA quá hạn ngay (hạn tính từ lúc mở Case). Khuyên tính từ ngày xoá.
- HV vắng MT: form Kết quả cuối chọn sẵn "Chốt Case" dù điểm dưới kỳ vọng. Khuyên không chọn sẵn.
- GV tự xoá kết quả, quá 10 giây: không có chỗ khôi phục (Head có ở Quản trị › Đã xoá). Khuyên cho GV khôi phục ngay ở Case.
