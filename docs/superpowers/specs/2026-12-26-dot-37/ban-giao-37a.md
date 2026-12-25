# Bàn giao 37a · Quay lại học sang lớp khác có Hoàn tác

Nhánh `claude/dot-37a-hoan-tac-quay-lai-hoc`. Kế hoạch: `ke-hoach.md` cùng thư mục, mục 37a (Việc 1). Không migrate, không bảng / cột / đường API mới, không đổi ai được làm gì.

## Đã làm
- **Người dùng thấy:** Lưu trữ › Quay lại học › Học tiếp, chọn lớp khác, "Ngay hôm nay": lưu xong toast có **Hoàn tác** như lượt về lớp cũ. Hộp bỏ câu "Không có Hoàn tác tự động…".
- **Hoàn tác trả lại:** HV về Tạm dừng / Kết thúc học đúng ngày cũ, lớp cũ, lộ trình, lịch thi, môn học, hẹn quay lại cũ; Case về lại Thùng rác; việc và chuông vừa sinh thì mất. Lớp cũ đã kết thúc không bị mở lại.
- **Không hoàn tác được thì nói lý do, HV đứng yên:** có thay đổi sau đó (vd Chuyển lớp tiếp), đã hoàn tác rồi, quá 15 phút, hoặc không thuộc nhóm xử lý Lưu trữ (GVCN).
- Về lớp cũ, Lộ trình mới, hẹn tuần sau, máy chạy hẹn: như trước, không có bản ghi đảo mới.
- Phép kiểm: `prDot37a.tests.ts`, 37a-1 … 37a-13 (so mọi bảng trước / sau, 24 ca trạng thái × cặp lớp × có / không tạo việc; 37a-13 so ghi gộp với `GHI_GOP=0`).

## Rà ở máy (sau lượt cloud)
- HV về Tạm dừng: Case, Tình hình học tập, việc tay mới sinh giữa hai lượt đóng như đường về lớp cũ (N203); Case mới vào Thùng rác, quay lại lần nữa thì về (37a-14). HV về Kết thúc học: việc mới vẫn mở, như đường cũ `hoanTacHocLai`.
- Có người ghi bình luận / tệp / kết quả vào việc hay Case lượt này thêm → 409, chữ còn nguyên (37a-15; trước đó bị xoá theo việc).
- Lượt này mở lộ trình mới (lên FT) mà đã có Case / vi phạm trong đó → 409 "đã có thay đổi sau thao tác này" (trước: "Dữ liệu bị trùng…").
- Chuyển tiếp sang chi nhánh khác rồi Hoàn tác lần chuyển đó: quyền và nhật ký theo đúng lớp cũ (37a-16; trước: Head chi nhánh cũ bị 403).
- Bản chép dữ liệu thật: 40 / 40 HV (22 Tạm dừng, 18 Kết thúc) Quay lại rồi Hoàn tác, mọi bảng như trước.

## Khác kế hoạch
- **Chụp bằng `chupKhac`, không phải `chayCoChup`.** Đọc mã thấy `chayCoChup` chỉ chèn lại dòng bị xoá ở ba bảng (Mini Test bị đóng lúc lên FT sẽ làm Hoàn tác luôn 409), và nhận dòng mới theo điều kiện của HV nên có thể xoá oan dòng cũ của Case vừa về. Chưa chạy thử bản `chayCoChup`.
- **Quyền hỏi theo lớp cũ trước, đảo xong hỏi lại đúng `nhomXuLy`:** HV có thể vừa sang chi nhánh khác, hỏi theo lớp mới thì người vừa làm không tự Hoàn tác được.
- **Lưu và Hoàn tác đi `ghiGop`** để câu chụp không cộng thêm lượt mạng trên Turso.

## Tốc độ
Turso giả, một lần gọi API, cùng HV. "Trước" = không chụp, không gộp.

| | lượt mạng trước → sau | câu SQL trước → sau |
|---|---|---|
| HV Tạm dừng có Case, sang lớp khác | 347 → 134 | 246 → 634 |
| HV Kết thúc học sang lớp khác | 144 → 83 | 128 → 277 |
| Hoàn tác (Tạm dừng · Kết thúc học) | mới: 67 · 36 | mới: 168 · 81 |

Tệp cục bộ, N224-31: 223 → 369 câu, nên trần `TRAN_QUAY_LAI.ngay` 226 → 372 (chỉ sửa đúng con số đó). Câu thêm cố định theo số bảng chụp, chỉ ở lượt đổi lớp này.

## Biết mà không sửa
- Sau khi toast tắt (10 giây) không còn nút Hoàn tác nào cho lượt này, dù máy chủ nhận trong 15 phút: nút cố định ở hồ sơ không tính lượt đổi lớp (`loaiHoanTac`, N224 ⑦), như các lượt đổi lớp khác.
- Hoàn tác xong, HV Tạm dừng không còn nút **Hoàn tác** (của lần Tạm dừng) ở dòng Lưu trữ. Đường cũ về lớp cũ cũng vậy. HV Kết thúc học thì nút có lại.
- HV Tạm dừng chọn về lớp cũ nhưng quyết định chuyển lớp đã tới tuần: máy đưa thẳng vào lớp đích, toast vẫn mời Hoàn tác, bấm thì bị từ chối. Có từ trước; đọc mã, chưa bấm thử.
- Chú thích ở `routes/index.ts` cạnh đường Quay lại học còn ghi "Hoàn tác (lớp cũ)": tệp đợt khác giữ.
- Trợ giúp (`shared/huongDan`): không câu nào thành sai.

## [XM]
- [XM-1] Có cho nút Hoàn tác cố định ở hồ sơ trong 15 phút với lượt đổi lớp không? Khuyến nghị: chưa cần, toast là đủ như Chuyển lớp ngay.

## Để bấm thử cuối
- Head: HV Tạm dừng có Case › Quay lại học sang lớp khác, "Lưu và giao việc" › Hoàn tác. Xem Thùng rác có lại đủ Case, Công việc không còn việc Quay lại học.
- Head: HV Kết thúc học sang lớp chi nhánh khác › Hoàn tác; hồ sơ HV có lại nút Hoàn tác Kết thúc học.
- Head: quay lại sang lớp khác, mở tab khác Chuyển lớp tiếp, rồi bấm Hoàn tác ở toast cũ: báo lý do, HV đứng yên.
- Đã bấm một lần trên dữ liệu mẫu (Head, 1440, tối): HV Tạm dừng 5 Case, MB FT 101 → MB FT 102 → Hoàn tác, về đúng Tạm dừng 07/09/26, 5 Case lại vào Thùng rác.

- Head: quay lại sang lớp khác, ghi một bình luận vào việc Quay lại học, rồi bấm Hoàn tác: báo lý do, bình luận còn.
- Head: HV Tạm dừng quay lại sang lớp khác, báo một Case mới, rồi Hoàn tác: Công việc không còn Case đó, Case nằm trong Thùng rác.

## Check
Sau lượt rà ở máy: `tsc` và 14 tệp kiểm liên quan đạt; `npm run check` đầy đủ CHƯA chạy lại (PTA chạy chung). Lượt dưới đây là của mã trước khi rà.

`npm run check` sau khi gộp `origin/main` (có 35b, 37b, 37c, 37d): `TẤT CẢ 9543 KIỂM TRA ĐỀU ĐẠT` · `CHECK ĐẠT` · EXIT 0, mọi bước `kiem-*` xong. Bước sqld bỏ qua vì máy này không có `sqld`: các ca Hrana thật chưa chạy. Lượt check đầu đỏ một phép (`EN-LOI-GV`: câu "Đã quá 15 phút…" thiếu bản Anh), đã sửa rồi chạy lại cả lượt.
