# Bàn giao Đợt 38: sót của Đợt 34

Nhánh `claude/dot-38-sot-34`. Loại việc: lỗi. Không đổi luật, không đổi bố cục, không migrate.

| Mục | Dựng lại | Đã sửa | Phép kiểm (`prDot34`) |
|---|---|---|---|
| 1a. Người đang được mời nhận Case nghỉ, HV chuyển tiếp sang lớp khác, người đó được trả lại: lời mời nhảy về người không dạy HV | có, cả mất vai và xoá tài khoản | dòng chờ nhớ thêm lớp HV lúc nghỉ; khác lớp thì không trả | d38-1a, 1c |
| 1b. Lượt quét đã bỏ dòng chờ (GV cũ là GVCN lớp mới): được trả lại mà không mời lại | có | ghi lại dòng chờ rồi trả như cũ, đúng GV cũ, mốc, hạn | d38-1b, 1c |
| 1c. Thấy thêm khi rà: Head đã xếp GV khác dạy lớp đó sau lúc nghỉ, trả lại thì lời mời vẫn bị giật khỏi GV mới xếp | có | GV mới xếp giữ lời mời | d38-1d |
| 2a. Báo cáo PH: xoá hết chữ của HV đang mở, bấm Lưu · HV tiếp thì ghi "Xong phần của bạn" | có, 6/7 HV đủ | thẻ cuối ghi "Còn n HV"; đủ hết mới ghi Xong | d38-2a |
| 2b. Báo cáo PH quá hạn, mở từ Hồ sơ lớp: hạn không đỏ | có; mở từ Công việc thì đã đỏ sẵn | hạn dùng nhãn hạn chung ở đầu panel: đỏ khi quá, xám khi đủ | d38-2b |
| 3. Form Hoàn thành Case trong panel việc có hai "Đóng" | có | chân đã có "Đóng" của panel thì form chưa sửa không vẽ "Đóng" thứ hai; gõ chữ rồi thì có "Huỷ thay đổi" như cũ. Hồ sơ HV không đổi | d38-3 |
| 4. Nút "?" | có | tin Báo cáo PH đủ: một tin khi mọi lớp của chi nhánh đủ, thêm tin quá hạn mỗi đêm · người xuất có CX · thẻ Phân công về tab Hồ sơ & lộ trình; cả bản tiếng Anh | d38-4 |

**Bản chép dữ liệu thật** (mục 1): 25 Case, mỗi Case thử có và không có lượt quét đêm: 50 / 50 trả lại đúng, số dòng chờ không đổi. Bản chép đã xoá.

**Biết mà không sửa**
- GV cũ nghỉ rồi được khôi phục: nhánh giữ Case xoá luôn lời mời của người nhận (Đợt 34 đã ghi).
- Nhật ký nghỉ ghi trước bản này không có lớp HV nên không trả lời mời; chỉ ảnh hưởng 15 phút Hoàn tác quanh lúc deploy.

## Để bấm thử cuối
- Head xoá tài khoản GV đang được mời nhận Case, Hoàn tác trong 15 phút: GV đó thấy lại Nhận Case, đúng hạn cũ.
- GV mở Báo cáo PH từ Hồ sơ lớp, đợt quá hạn: hạn đỏ; viết đủ thì xám; xoá chữ HV cuối rồi Lưu: "Còn 1 HV".
- GV mở Case ở Công việc, bấm Hoàn thành Case: chân chỉ còn một "Đóng".
