# Bảy chỗ đổi luật trong bản đề xuất

Mã giống nhãn trên màn và trong `so-sanh.html`. Chỉ chủ SP duyệt mới thành luật; dòng nào không duyệt thì làm theo cột cuối.

| Mã | Hiện nay | Đề xuất | Vì sao | Nếu không đồng ý |
|---|---|---|---|---|
| **L1** Trao đổi với PH | Ghi ở từng việc Trao đổi với PH; chỉ gộp việc cùng loại của một HV (N223, N280 ②). Chưa có việc thì phải tạo Task trước | Ghi lúc nào cũng được. Một lần ghi xong mọi việc báo PH đang chờ của HV đó; điều chưa nói thì bỏ tích để ở lại. PH đồng ý hoặc cần suy nghĩ thì vẫn phải ghi PH nói gì. Riêng "Không nghe máy" và "Hẹn gọi lại" thì không phải ghi, trong khi luật nay lần nào cũng bắt ghi. Bản A, B, C điền sẵn nội dung nên không gõ vẫn lưu được | Một cuộc gọi thường nói hết mọi chuyện của HV | Vẫn thấy hết điều cần nói ở một chỗ, nhưng mỗi loại việc một ô Kết quả và một lần lưu |
| **L2** Chuyển lớp, Chốt cuối khoá | Hộp Giao việc, nút chính chờ 5 giây (N367, N390) | Việc sẽ giao hiện sẵn cạnh nút, bấm Xem để bỏ bớt; bấm Chuyển hoặc Chốt là xong, có Hoàn tác | Vẫn biết giao gì cho ai trước khi bấm, bớt một hộp và 5 giây. Nối cách đã duyệt cho Duyệt chuyển lớp (N401 ④) | Bấm Chuyển hoặc Chốt thì mở hộp Giao việc như nay, thêm một lần bấm |
| **L3** Lâu chưa trao đổi | Không ai được nhắc khi lâu không liên hệ PH | Quá 30 ngày thì HV vào nhóm Chưa gấp của TVV | HV không SOS vẫn cần được chăm sóc | Bỏ dòng lý do này khỏi việc của TVV; giữ ô lọc "Lâu chưa trao đổi" để tự xem |
| **L4** Đạt Target sớm | Không có dấu gì | Hiện gợi ý thi sớm ở nhóm Theo dõi, không tự tạo việc | HV sẵn sàng thì không phải chờ | Bỏ dòng gợi ý, HV xuống nhóm Không có việc |
| **L5** Nhắc người giữ việc | Mở từng việc, gõ @ trong Bình luận (N197) | Leader bấm Nhắc ngay tại dòng; TVV nhắc được GVCN chưa trả lời câu PH hỏi; chuông của người đó hiện tin kèm lý do | Nhắc đúng người, đúng HV trong một lần bấm | Nút Nhắc đổi thành tên người đang giữ; bấm vào thì mở việc đó |
| **L6** Phân công GV | Chọn GV rồi bấm Lưu; đổi người đang dạy thì thêm hộp chọn ngày và giao việc (`HopLuuPhanCong.tsx`, `TeacherAssignPanel.tsx`) | Chọn GV là lưu ngay, có Hoàn tác; tuần đổi và Bàn giao chọn trong hộp đang mở | Lấp một chỗ thiếu còn một lần bấm | Thêm nút Lưu ở cuối trang, sửa nhiều ô rồi lưu một lần |
| **L7** Trước ngày thi | Trước ngày thi thật không có việc nào | Trong 7 ngày trước ngày thi: TVV có việc nhắn PH giờ thi; HV còn dưới Target thì GVCN có thêm việc dặn HV. Máy không tự gửi tin | HV sắp thi không bị quên, HV còn thiếu điểm được dặn đúng kỹ năng | Bỏ hai việc này; HV sắp thi vẫn thấy bằng ô lọc "Thi trong 30 ngày" |

## Không đổi luật, chỉ đổi cách hiện

- Nhóm Gấp, Chưa gấp, Theo dõi, Không có việc: máy xếp từ việc và hạn đang có.
- Tỷ lệ đạt giữ cách đếm nay (C09, C10): chỉ đếm HV đủ điểm.
- Bước tiếp ở Cuối khoá đã điền sẵn theo Final như nay; phần mới chỉ là điền sẵn lớp mới.
- Tạo Case vẫn bắt chọn Nguyên nhân, ghi Mô tả Case (N8) và Nội dung PA.
- GV trùng giờ chỉ được báo màu vàng, không chặn.
