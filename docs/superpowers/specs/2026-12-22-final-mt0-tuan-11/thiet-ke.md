# Từ 1/2027: Final xong, tuần sau mới MT0 và bổ trợ (N335)

Trạng thái: **CHỦ SP DUYỆT 22/12 khuya** ("Duyệt cả bốn"). Kế hoạch code: `ke-hoach.md`. Còn 2 câu cần hỏi chị Vi (mục cuối). Chưa code. Rà bằng đọc code + đếm trên bản chép, chưa bấm thử.
Placement test = MT0 (chủ SP 22/12).

## Chị Vi muốn gì
HV lớp thường lên FT: thi xong Final, tuần kế thi MT0 và học bổ trợ các kỹ năng trượt Final. Vào FT thì không còn nợ bổ trợ lớp thường, chỉ học FT và bổ trợ kỹ năng yếu theo MT0.

"Tuần 11" đúng với BE, ELE (Final tuần 10). FOU Final tuần 8 thì là tuần 9. Web viết luật là **tuần sau Final**.

## Lớp BE, ELE, Final tuần 10

| Tuần | Hôm nay | Từ 1/2027 |
|---|---|---|
| 9 | Head chốt lộ trình, hạn T5; web tạo MT0 ở tuần 10 | như cũ; web tạo MT0 ở tuần 11 |
| 10 | HV thi Final + MT0 | HV chỉ thi Final |
| 11 | HV sang FT; không bổ trợ Final | HV thi MT0; GV cũ dạy bổ trợ, Mini Test cuối tuần |
| 12 | FT tuần 2 | HV sang FT; chấm MT0 đến T4; Head xét Kỳ vọng; TVV báo PH; Tutor theo kỹ năng yếu |

## Web phải đổi gì

| Chỗ | Hôm nay | Đổi thành |
|---|---|---|
| Tuần MT0 | cùng tuần Final | tuần sau Final; Final kéo nhiều tuần thì tính từ tuần cuối |
| Bổ trợ Final khi lên FT | BE, ELE không có; FOU có, chạy sau khi đã vào FT | BE, ELE, FOU đều có, xếp trong tuần sau Final |
| Số buổi 60–69 % | 1 buổi mỗi kỹ năng, 1 tuần | giữ (tối đa 4) |
| Số buổi 50–59 % | 2 buổi mỗi kỹ năng, 2 tuần (tối đa 8) | dồn trong 1 tuần; tối đa 6 theo chị Vi, xem câu 2 |
| Tuần bắt đầu FT điền sẵn | tuần sau Final | Final + 2 tuần, xem câu 1; vẫn sửa được |
| Hạn chấm Final của lớp có HV lên FT | T4 tuần sau | **T2 tuần sau**, để còn ngày dạy bổ trợ |
| Hạn bàn giao GV của HV lên FT | CN tuần Final | CN tuần sau |
| Kết quả bổ trợ, Mini Test khi HV sang FT | bị xoá nếu chưa ghi | giữ đến hết T4 tuần đầu FT; buổi chưa dạy thì khép, mở lại được |
| Chữ "MT0 tuần Final" ở panel Chuyển lớp, bản xem trước, luật | | sửa theo |

Giữ nguyên: HV không lên FT (học lại, BE lên ELE, FOU lên BE), Pre FOU, hạn chốt lộ trình T5 tuần trước Final, hạn chấm MT0 T4 tuần sau, Báo cáo PH, Kỳ vọng và 10 buổi Tutor theo MT0.

## Trường hợp khó

| Trường hợp | Đề xuất |
|---|---|
| Vắng một kỹ năng Final, thi bù ở tuần 11 | MT0 của HV đó sang tuần 12, đúng ý "Final xong xuôi rồi mới MT0"; hôm nay web kéo MT0 về tuần 10 |
| Vắng MT0 | thi bù tuần 12, như luật vắng hiện có |
| Final dưới 50 % mà Head vẫn cho lên FT | như nay: không bổ trợ Final, có việc báo PH |
| HV trượt 4 kỹ năng 50–59 % | 6–8 buổi + MT0 + Mini Test trong một tuần; web hiện tổng số buổi trong tuần của HV để GV thấy, không chặn |
| Head kết thúc lớp ngay tuần 11 | việc chấm MT0 phải còn; hôm nay sẽ biến mất nếu ngày kết thúc trùng thứ Hai tuần MT0 |
| HV vào FT sớm, ngay tuần 10 | MT0 theo HV, GV cũ chấm, vẫn trước MT1 |
| Lớp dời tuần Final | MT0 chưa thi và chưa ai dời tay thì dời theo |
| Đã dời MT0 bằng tay | giữ |

## Áp từ khi nào
Theo **tuần Final**: Final từ tuần 04/01/2027. Lớp Final trước đó giữ cách cũ.
Bản chép: 5 lớp BE, ELE và 1 lớp FOU đang học có Final từ mốc này, chưa lớp nào có MT0. Lớp BE sớm nhất Final tuần 11/01, Head chốt lộ trình tuần 04/01. MT0 nào lỡ tạo ở tuần Final trước khi web có luật mới thì dời một lần, trừ MT0 đã dời tay.

## Cần chị Vi trả lời
1. HV vào FT từ **tuần 12**, đúng không? Tin nhắn không nói thẳng. Đề xuất tuần 12: vào FT ngay tuần 11 thì HV vẫn vừa học FT vừa bổ trợ lớp thường.
2. 50–59 % mà trượt cả 4 kỹ năng: **6 hay 8 buổi**? Quy chế là 2 buổi mỗi kỹ năng nên ra 8. Nếu tối đa 6 thì hai kỹ năng thấp điểm hơn học 2 buổi, hai kỹ năng còn lại 1 buổi.

## Chỗ code
Tuần MT0: `server/src/fasttrack/mt0.ts:85`, `skillSchedule.ts:735` (`mt0TheoFinal`), `server/src/classes/schedule.ts:768`; chữ ở `server/src/classes/luatLoTrinh.ts:639`, `web/src/modules/students/ChuyenLopPanel.tsx:384`. Bổ trợ: `shared/domain/cuoiKhoa.ts:84, 120` (PR-CT2), `server/src/normal/cuoiKhoa.ts:333, 376–470, 530–594`, `server/src/cases/systemClose.ts:280`. FT bắt đầu: `web/src/modules/classes/CuoiKhoaLop.tsx:192`. Hạn: `shared/domain/hanMacDinh.ts:15`. Lớp kết thúc: `server/src/students/tamDung.ts:91`. Head tự đánh Kỳ vọng: `server/src/normal/kyVong.ts:401`.
Luật phải sửa khi duyệt: N20, N25, T5, T5b, PR-CT2.

## Bước kế
Đợt riêng sau Đợt 10, trước Đợt 11: lớp đầu tiên chốt lộ trình tuần 04/01.

## MT0 ở Kế hoạch Test (N340)
Trạng thái: mockup `thiet-ke/v55/ke-hoach-test-mt0.html`, **CHỦ SP DUYỆT 22/12**. Chỉ một phương án, đúng hệ: lưới này so tuần theo cột nên cách vượt khung không giúp nhanh hơn.

- MT0 có cột riêng và mở cùng hộp với mọi MT. Lớp FT: trước MT1, chỉ hiện khi lớp có HV có MT0 (bản chép: 157 trên 664 HV FT đang học có MT0, nên luôn hiện thì phần lớn ô trống). Lớp BE, ELE, FOU: sau Final, luôn có.
- Ai xếp được MT thì xếp được MT0, cho cả HV chưa chọn Lên FT và HV vào thẳng FT. Xếp MT0 không đổi hướng của HV.
- MT0 xếp tay do người quyết: máy không tự huỷ, không tự dời.
- MT0 vẫn là điểm đầu vào: chip SOS chỉ để nhìn, không Case, không tính vào số MT phải thi.
