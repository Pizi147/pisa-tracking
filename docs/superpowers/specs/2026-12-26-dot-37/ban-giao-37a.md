# Bàn giao 37a · Quay lại học sang lớp khác có Hoàn tác

Nhánh `claude/dot-37a-hoan-tac-quay-lai-hoc`. Kế hoạch: `ke-hoach.md` cùng thư mục, mục 37a (Việc 1). Không migrate, không bảng / cột / đường API mới, không đổi ai được làm gì.

## Đã làm
- **Người dùng thấy:** Lưu trữ › Quay lại học › Học tiếp, chọn lớp khác, "Ngay hôm nay": lưu xong toast có **Hoàn tác** như lượt về lớp cũ. Hộp bỏ câu "Không có Hoàn tác tự động…".
- **Hoàn tác trả lại:** HV về Tạm dừng / Kết thúc học đúng ngày cũ, lớp cũ, lộ trình, lịch thi, môn học, hẹn quay lại cũ; Case về lại Thùng rác; việc và chuông vừa sinh thì mất. Lớp cũ đã kết thúc không bị mở lại.
- **Không hoàn tác được thì nói lý do, HV đứng yên:** có thay đổi sau đó (vd Chuyển lớp tiếp), đã hoàn tác rồi, quá 15 phút, hoặc không thuộc nhóm xử lý Lưu trữ (GVCN).
- Về lớp cũ, Lộ trình mới, hẹn tuần sau, máy chạy hẹn: như trước, không có bản ghi đảo mới (trừ khi quyết định chuyển lớp đưa HV vào lớp đích, xem "Làm tiếp" ý 2).
- Phép kiểm: `prDot37a.tests.ts`, 37a-1 … 37a-20 (so mọi bảng trước / sau, 24 ca trạng thái × cặp lớp × có / không tạo việc; 37a-13 so ghi gộp với `GHI_GOP=0`).

## Rà ở máy (sau lượt cloud)
- HV về Tạm dừng: Case, Tình hình học tập, việc tay mới sinh giữa hai lượt đóng như đường về lớp cũ (N203); Case mới vào Thùng rác, quay lại lần nữa thì về (37a-14). HV về Kết thúc học: việc mới vẫn mở, như đường cũ `hoanTacHocLai`.
- Có người ghi bình luận / tệp / kết quả vào việc hay Case lượt này thêm → 409, chữ còn nguyên (37a-15; trước đó bị xoá theo việc).
- Lượt này mở lộ trình mới (lên FT) mà đã có Case / vi phạm trong đó → 409 "đã có thay đổi sau thao tác này" (trước: "Dữ liệu bị trùng…").
- Chuyển tiếp sang chi nhánh khác rồi Hoàn tác lần chuyển đó: quyền và nhật ký theo đúng lớp cũ (37a-16; trước: Head chi nhánh cũ bị 403).
- Bản chép dữ liệu thật: 40 / 40 HV (22 Tạm dừng, 18 Kết thúc) Quay lại rồi Hoàn tác, mọi bảng như trước.

## Làm tiếp (PTA giao 26/12)
- **PTA quyết (a):** HV về Kết thúc học thì Case ghi xen giữa vẫn mở, như đường cũ. Không thêm luật.
- **Ý 1, lỗi có thật:** Hoàn tác "Chuyển lớp ngay" / chốt Cuối khoá xoá luôn bình luận, tệp, kết quả, mô tả mà người khác vừa ghi vào việc, Case lượt đó thêm (37a-17). Chốt chung nằm ở `daoLai` (`coNguoiGhi`, `ghiDao.ts`): 409 "đã có thay đổi sau thao tác này", chữ còn nguyên; `daoDuoc` / `daoDuocLuot` không mời nút khi sẽ bị chặn. Mọi Hoàn tác đi qua `daoLai` được sửa cùng lúc: Kỳ vọng, Bước tiếp đổi lớp, Quay lại học, xếp lịch Test, Mini Test, Huỷ quyết định, Nhận Case, đổi GV BPXL, Phân công GV, trả lại / sửa lần xử lý, Mở lại Case, sửa ca lớp.
- **Ý 2, lỗi có thật:** HV Tạm dừng về lớp cũ mà quyết định chuyển lớp đã tới tuần thì HV vào lớp đích ngay, nhưng lượt đó không lưu bản ghi đảo nên Hoàn tác bị từ chối. Nay chụp như sang lớp khác: Hoàn tác đưa HV về Tạm dừng, quyết định lại "chờ" (37a-18: ba loại quyết định × Học tiếp / Lộ trình mới). GVCN tự làm lượt này thì tự Hoàn tác được, không gỡ được lần Head làm: đúng N224 ⑦ như về lớp cũ (37a-19).
- **Ý 3:** bốn đường xoá thẳng cũng mất chữ, đã sửa bằng cùng hàm (37a-20). Hoàn tác Xử lý vi phạm và Trả lại: 409. Hoàn tác Gửi tình hình: chuyển thành Rút. Hoàn tác Thu hồi: việc "Báo lại PH" về "Đã bỏ" thay vì xoá.
- Bản chép dữ liệu thật, Chuyển lớp ngay rồi Hoàn tác, không ai ghi xen giữa: 24 / 24 HV (23 lớp nguồn), mọi bảng như trước.
- Trần `hoanTacPhanCong8Lop` 74 → 75: một câu cố định cho cả lô.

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
- Quyết định Bảo lưu / Dừng học (không có lớp đích) đã tới tuần mà HV quay lại lớp cũ: vẫn như trước, không có bản ghi đảo. Đọc mã, chưa dựng ca.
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
- Head: Chuyển lớp ngay một HV, tab khác bình luận vào việc Báo PH vừa sinh, rồi bấm Hoàn tác ở toast: báo lý do, bình luận còn.
- Head: HV Tạm dừng có quyết định chuyển lớp đã tới tuần › Quay lại học về lớp cũ › Hoàn tác: HV về Tạm dừng, quyết định lại chờ.

## Check
Sau phần Làm tiếp, đã gộp main 26/12: `tsc` và 227 tệp kiểm liên quan (mọi tệp có Hoàn tác, mọi tệp Ý thức) đạt, 5.022 phép, EXIT 0. `npm run check` đầy đủ CHƯA chạy lại (PTA chạy chung). Lượt dưới đây là của mã trước khi rà.

`npm run check` sau khi gộp `origin/main` (có 35b, 37b, 37c, 37d): `TẤT CẢ 9543 KIỂM TRA ĐỀU ĐẠT` · `CHECK ĐẠT` · EXIT 0, mọi bước `kiem-*` xong. Bước sqld bỏ qua vì máy này không có `sqld`: các ca Hrana thật chưa chạy. Lượt check đầu đỏ một phép (`EN-LOI-GV`: câu "Đã quá 15 phút…" thiếu bản Anh), đã sửa rồi chạy lại cả lượt.
