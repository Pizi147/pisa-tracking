# Bàn giao phần 39d: người theo dõi hiện đủ ở mọi khung việc

Nhánh `claude/dot-39d-nguoi-theo-doi-e07373`, nền `8babf7abb` (39a-3, Đợt 54), sáu commit. Chưa gộp main, chưa push, chưa PR, chưa chạy `npm run check` đầy đủ. Luật: N494, N495 ⑮, N499, N478 câu 20 và 21. Đặc tả: `2026-12-26-gop-y-v75/theo-doi.md` mục 3 T1 và mục 4. Không migrate, không thêm quyền xem, Đang theo dõi không thêm dòng.

## Đã làm
| Việc | Kết quả |
|---|---|
| T1-1, T1-5 | Khung việc con (bước SOS, Chuyển lớp, Đổi GV, việc con tay, Case, PA) hiện cả người giữ và người theo dõi việc chính, nguồn `viec_chinh`: chỉ tên, không ✕, không nhãn. Trừ người đang làm. |
| T1-2 | Việc máy sinh chưa giao (bàn giao, bước tiếp, thi thật, bổ sung hồ sơ, chốt lộ trình) có người theo luật ở khung; danh sách và chuông giữ điều kiện cũ. |
| T1-3 | Giao cả tuyến (HV mới, Lộ trình mới, Quay lại): người giao vào Theo dõi của việc con, trừ khi tự nhận. |
| T1-4 | GVBM, TVV đang giữ một bước SOS vẫn có tên ở việc chính, tự bỏ được. |
| Chuông việc con | Có kết quả, Xong, Dừng, Bỏ tới người theo dõi việc chính. Mỗi người một tin, mở việc chính, không kèm nội dung. Việc con cuối làm việc chính tự xong thì chỉ còn tin của việc chính. |
| "Có kết quả" (câu 21) | Trao đổi với PH, Tình hình học tập, Nhận thông tin, phần Kết quả của Họp vi phạm: tới cả người theo dõi mặc định. |
| Tự bỏ (N499) | Việc Vận hành: ai cũng tự bỏ được, có Hoàn tác về đúng như cũ. Theo dõi là lý do duy nhất được xem thì panel đóng, dòng rời danh sách; Hoàn tác đưa dòng về. |
| Tự điền (câu 20) | Việc mới chọn HV ở Liên quan: ô Theo dõi điền sẵn Head, GĐCN, GVCN, GVBM, TVV. Đã sửa tay thì không điền đè. Tự giao cho mình thì không điền. |
| N495 ⑮ | Chấm, Báo cáo PH chưa ai theo dõi: ẩn hẳn ô. |

Đường mới: `POST` và `DELETE /mgmt-tasks/:id/tu-theo-doi` (chỉ chính mình; người ngoài việc nhận 403), `GET /mgmt-tasks/theo-doi-goi-y?hv=1,2` (chỉ HV người gọi xem được, tối đa 20 người).

Sửa kèm: mở panel Đang theo dõi từ link chuông (`theo-doi=`) thì nút Đóng không đóng được, vì địa chỉ còn tham số cũ. Lỗi có sẵn, chặn việc tự bỏ nên sửa luôn ở `dongTheo` (`HoTroHocVienTab.tsx`).

## Khác kế hoạch
- T1-3 có ghi dòng theo dõi thật cho việc con, câu đọc của tab Đang theo dõi lọc các dòng này để không thêm dòng.
- Việc con nháp không tự điền người theo dõi: khung của nó đã hiện người của việc chính.
- Người hiện nhờ việc chính muốn tự bỏ thì bỏ ở việc chính.
- Tin quá hạn không gửi thêm cho người theo dõi việc chính.

## Phép kiểm cũ đã đổi theo luật mới
`prSosChinh` (SOSC-6, PR47-1), `prDot33c` (33c-1, 33c-3), `prThongBao` TB-5 (2 → 3 câu), `prN167Quyen` N167-1, `prLpb1` LPB1-15, `prN251c` N251c-10 (ô trống của Chấm, Báo cáo PH).

## Kết quả phép
| Phép | Kết quả |
|---|---|
| `prDot39d` 39D-1 đến 39D-12 | đạt |
| 14 tệp phép liên quan | 663 đạt, trên mã cuối |
| 91 tệp phép có đọc mã web, hai lượt | 1096 đạt và 1015 đạt. Lượt đầu chạy trước lần sửa 403; lượt sau chạy trên mã cuối, sau khi sửa hai ca đỏ `prRa27Quyen` A8 2 và `prN251c` N251c-10. |
| `tocDo.run` | 98 đạt, sau khi nâng ba trần (dưới đây) |
| `tsc` web, chín `kiem-*` | đạt |
| `kiem.mjs` | 6 "phải sửa", bản nền 5: đều là chỗ có sẵn (⚠, focus, dòng bấm). Mục thêm là "tệp không có :focus-visible" ở `MgmtTasksPage`, đợt này không đổi kiểu nào. |

`prRa27Quyen` đỏ là lỗi thật của đợt này: người ngoài gọi tự bỏ được trả 200 (không ghi gì). Nay 403.

## Tốc độ + compute
| Đường | Trước | Nay |
|---|---|---|
| `/my-work` | 64 câu | 64 câu |
| Tạo việc con tay | trần 41 câu | đo 43, trần 45 |
| Mở việc con tay | trần 27 câu | đo 28, trần 30 |
| Khung Trao đổi với PH | trần 58 dòng (TVV 56) | đo 59, trần 64 |
| Việc mới chọn HV | 0 | thêm 1 request mỗi lần đổi danh sách HV, tới khi người dùng sửa ô |

Số chuông, tính trên bản chép dữ liệu thật (đã xoá), tin từ 25/11 tới 24/12, 73 người:

| | Trước | Nay (ước) |
|---|---|---|
| Tổng tin | 9225 | 9761 (thêm 536, khoảng 6 %) |
| Người ở giữa | 78 | 81 |
| Người nhiều nhất | 611 | 647 |

59 người nhận thêm, người ở giữa thêm 6 tin, nhiều nhất thêm 52. Đây là số ước: lấy các sự kiện đã có tin rồi cộng người theo dõi việc chính theo trạng thái hiện nay. Chưa tính sự kiện trước đây không ai nhận tin, và chưa tính phần câu 21 (tin tới người theo dõi mặc định).

## Bảng câu K19
| Mã | Trả lời | Phép kiểm |
|---|---|---|
| A2 | Người theo dõi chỉ biết, không thêm việc. Một sự kiện một người một tin. | 39D-7, 39D-8, 39D-9 |
| B3 | Người có tên nhờ việc chính không được thêm quyền ở việc con. | 39D-1 |
| C3 | Đang theo dõi và badge không đổi số. | 39D-1 đến 39D-6 |
| D1 | Tin việc con mở việc chính; đóng panel mở từ link chuông về đúng danh sách. | 39D-7, 39D-12, bấm thử |
| D2 | Khung đủ Phụ trách, Theo dõi; trừ Chấm, Báo cáo PH khi trống. | ảnh |
| E1, E5 | Tự bỏ có Hoàn tác, về đúng nguồn, người thêm, giờ như cũ. | 39D-2, 39D-5, 39D-10, bấm thử |
| F3 | Gọi thẳng API: người ngoài việc 403; gợi ý bỏ HV không xem được. | 39D-10, 39D-11, `prRa27Quyen` |

## [XM] cho PTA
1. (đã sửa sau khi PTA rà) Head không còn chỗ thêm người theo dõi đầu tiên cho việc Chấm và Báo cáo PH, vì ô trống đã ẩn.
2. Người biết việc con qua việc chính luôn nhận tin mở việc chính, kể cả khi họ xem được việc con. Làm vậy để không kiểm quyền từng người.
3. GVCN đã tự bỏ theo dõi thì không nhận tin Họp vi phạm.
4. Xếp lịch họp vẫn giữ N312 ②, không gửi thêm.

## Giới hạn đã biết (`ponytail:` trong mã)
- `tuyenChinh.ts`: người giữ một bước của tuyến mà không phải GV lớp, TVV, Head hay Admin có thể thiếu tên ở khung việc con.
- Gỡ tin trùng khi việc chính tự xong chỉ xét 500 tin mới nhất trong 5 giây.

## Để bấm thử cuối
- TVV: mở Trao đổi với PH của HV SOS, ô Theo dõi có GVCN, Head, GĐCN, Lead TVV, GV; bỏ rồi Hoàn tác.
- GV: mở Mô tả Case của HV SOS, các tên không có ✕; "+ Thêm người" vẫn thêm được.
- GV đang theo dõi một việc Vận hành: mở từ chuông, tự bỏ, panel đóng; Hoàn tác, dòng về.
- Head: + Task, chọn một HV rồi thêm HV thứ hai, xem ô Theo dõi; bỏ một người rồi thêm HV nữa, ô không đổi. Giao việc rồi mở lại xem đủ người.
- TVV: + Task tự giao cho mình, ô Theo dõi trống.
- GVCN xong một bước SOS: Head nhận một tin, bấm mở việc chính.
- Head: Chấm, Báo cáo PH chưa ai theo dõi vẫn có ô "Thêm người"; thêm một người, bỏ, Hoàn tác.

## Sau khi PTA rà (27/12, nhánh `phong/luot-4-ghep`)
- Chấm, Báo cáo PH chưa ai theo dõi: người thêm được người theo dõi vẫn thấy ô với "Thêm người"; người khác vẫn ẩn (K11). Phép 39D-12, N251c-10. Người chấm cũng có quyền này nên GV cũng thấy ô trống ở việc của mình.
- Số chuông tính lại trên bản chép (30 ngày, 8992 tin): thêm khoảng 790 tin, 9 %. Nhiều nhất là GĐCN thêm 54, Head thêm 40 tới 43, vì họ theo dõi mặc định mọi việc SOS của chi nhánh. Phần lớn là "Có kết quả" của Trao đổi với PH và họp. Không thấy hai tin trùng ý cho cùng việc chính trong một lần bấm, nên không gộp thêm.
- Phép đếm lượt mạng (`prDot21a`, `prDot28a`, `prDot28b1`, `prDot28b2`, `prDot28d`) đỏ ở 7 chỗ vì chưa phiên nào chạy. Sửa ở gốc: Việc mới, đổi hạn, đổi người, sửa việc đã xong không đọc người của việc chính nữa (các tin này không tới họ); hai câu đọc người nhận đi chung một lượt.
- Còn lại là đọc thêm có ích, nâng trần: Hoàn tác Bước tiếp 79 → 81, cập nhật việc tay 19 → 20, tạo việc con 27 → 31, duyệt hạn 25 → 26, Tình hình học tập 26 → 28, Nhắn tin 20 → 22, mở khung Trao đổi với PH 9 → 10. Riêng nhập một ô điểm sinh SOS 25 → 26 là của 41b.
