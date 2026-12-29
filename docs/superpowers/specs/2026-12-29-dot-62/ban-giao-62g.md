# Bàn giao 62g · SOS về tạm thì rút việc (N541)

Nhánh `claude/dot-62g-sos-tam`, từ main `5e08ba4af`. Chưa mở PR, chưa chạy check đầy đủ (PTA gộp vào `claude/dot-62`).

## Sáu ý
| Ý | Gốc | Sửa ở | Phép kiểm |
|---|---|---|---|
| 1 | `raiseSignalsForResult` thoát ngay khi lượt chưa chốt, không gỡ gì đã sinh | `yThuc/sosVeTam.ts` `veTamSos` (hàm N134 cũ dời ra, thêm dòng Chọn bước, kỹ năng chờ chọn, thẻ xin bỏ bước, tin); gọi từ `cases/sos.ts` `henVeTam` | 62g-1, 1b |
| 2 | Hàm cũ chưa coi bình luận, tệp, việc con tay là "đã ghi" | `DA_GHI` ở `sosVeTam.ts` | 62g-2, D35-18 |
| 3 | `SOS_LUC` lấy ngày tạo nhỏ nhất, dòng cũ hồi lại giữ hạn cũ | `chotLaiSos`, `phoiHop.ts` `hoiDong`, `sosCha.ts` `SOS_LUC` | 62g-3, 3b, 3c |
| 4 | Hoàn tác xếp lịch không chụp phần SOS; phần SOS phải giữ một phần thì lượt không được xét lại | `keHoach/hoanTacLich.ts`, `hoanTacSos.ts`, `keHoachTest.ts` | 62g-4, 4b, 4c |
| 5 | Các đường lưu của panel báo lỗi chung "đã bỏ" | `loiVeTam` ở mở tuyến, xác nhận, đưa lại, Hoàn thành, họp, Trao đổi với PH; web `PanelViec`, `KhoiViecChinh`, `KhoiGiaoViec`, `KhoiChonBuoc` | 62g-5 |
| 6 | Lượt kẹt sẵn từ bản trước | `migrate/dot62g.ts` (khoá `dot62g_sos_ve_tam_da_chay`, DB mới đặt sẵn) | 62g-6 |

Việc rút chạy ở **cuối** lần lưu và hỏi lại lượt có còn chưa chốt không: xoá một kỹ năng đã có điểm đi qua lúc "hết chốt" rồi chốt lại ngay, rút giữa chừng thì việc sinh lại với hạn mới, tin mới (62g-3c, D35-20).

## Migrate trên bản chép 25/12 (không ghi tên HV)
Bảy lượt chưa chốt mà còn Case thật hoặc việc SOS. Đã soi tay cả bảy. **Hai lượt đổi**, năm lượt giữ nguyên. Lần hai: 0 thay đổi; gỡ khoá chạy lại: 0 lượt.

| Lượt | MT | Kết quả |
|---|---|---|
| 1953 | MT2 | Rút Trao đổi với PH (chưa ai ghi), Case Reading (PA máy gán chưa xác nhận) về tạm, xoá 4 tin chưa đọc. Ba Case đã có PA chạy: giữ |
| 1124 | MT3 | Case Listening (chưa ai đụng) về tạm |
| 1771 | MT2 | Giữ: họp CX đã xếp lịch xong, Case có PA đang chạy |
| 621, 1109, 1254 | MT3, MT3, MT2 | Giữ: chỉ còn Case có PA đang chạy, không có việc SOS |
| 3201 | MT4 | Giữ: việc SOS đã bỏ từ trước, Case có PA đang chạy |

Ca thật (MT4 của một HV lớp CP FT 137, Speaking dưới kỳ vọng), chạy trên bản chép, đếm Công việc của mọi vai: huỷ L R W → +2 dòng, 1 tin; xếp lại → về đúng số cũ, 0 tin; Hoàn tác → +2 dòng, 1 tin; xếp lại, rồi huỷ lại → sinh lại một lần, không Case trùng.

## Tốc độ + compute
Đếm câu SQL trên bản chép, mã `5e08ba4af` và nhánh này:

| Thao tác | Trước | Sau |
|---|---|---|
| Xếp lại L R W, lượt không có việc SOS (2 HV) | 362 · 384 | 362 · 384 |
| Hoàn tác lần đó | 22 · 29 | 22 · 29 |
| Lưu điểm, lượt không có việc SOS (3 kiểu × 2 HV) | 223 · 152 · 220, 220 · 152 · 220 | như trước |
| Xếp lại L R W, lượt đang có việc SOS | 511 | 667 (rút việc, tin, chụp để Hoàn tác) |
| Xếp hàng loạt, thêm mỗi HV | 91 | 91 |
| Thi lại hàng loạt, thêm mỗi HV đang SOS | 181 | 231, nâng trần 185 → 235 ở D53b-4 |

## Câu hỏi logic (K19)
| Mã | Trả lời | Phép kiểm |
|---|---|---|
| A4 | Chốt lại dùng dòng cũ, không sinh trùng việc, Case | 62g-3, 4b |
| C3 | Số ở Công việc, badge, dòng gộp giảm cùng nhau | 62g-1 · ảnh 1, 5 |
| C4 | Xếp hàng loạt: HV không có SOS trong cùng lô không bị đụng | 62g-4c |
| D1, D5 | Việc vừa rút mở lại vẫn đủ nội dung, không ghi "Hoàn thành" | 62g-5 · ảnh 4 |
| E5, G3 | Hoàn tác xếp lịch trả đủ, so từng dòng cả DB | 62g-4, 4c, D35-20 |
| F3 | Không đổi ai được xem, sửa gì | không đụng quyền |
| G2 | Chốt lại lấy hạn, ngày của lần chốt mới | 62g-3 |
| G4 | Việc có việc con do người giao thì giữ, không mồ côi | D35-18 |
| H1 | Đang theo dõi không còn tuyến đã rút | 62g-5 |
| I1 | Migrate chạy hai lần không đổi thêm; DB mới không ghi | 62g-6 · bản chép |

## PTA cần biết
1. "Đã có người ghi" = kết quả, mô tả, bình luận, tệp, lần gọi PH, họp đã xếp lịch, việc con do người giao. Đổi người, đổi hạn, bật Khẩn thì **không** tính, việc vẫn rút. Vì vậy D35-18 (Đợt 35d) đổi kỳ vọng.
2. Việc của MT trước đã "Thay bởi MT4" không tự mở lại khi MT4 về tạm; chỉ Hoàn tác trả lại.
3. Bước đang chờ Head duyệt bỏ mà lượt về tạm: thẻ tự đóng, người xin nhận tin "Tự đóng"; chốt lại thì bước chạy như thường. Head đã duyệt bỏ thì vẫn bỏ.
4. Case mở từ MT trước giữ là Case thật, chỉ rút PA chờ của lượt này.
5. Hoàn tác xoá điểm (tệp của 62c) làm lượt chốt lại thì việc về với hạn mới, không phải hạn cũ.
6. Họp mở lại thì chọn lại người xếp lịch theo luật sẵn có.
7. Đưa kỹ năng đã bỏ về "chưa thi" rồi HV đạt: Case nay vào Thùng rác (khôi phục được), trước đây xoá hẳn. OV12c-5 đổi kỳ vọng.
8. Lượt có ô chấm bù không xét rút.
9. Máy kiểm giao diện: 7 "phải sửa" ở `KhoiGiaoViec`, `KhoiChonBuoc` đều nằm ở dòng có từ trước, không phải dòng của phần này.
10. Không thêm chú thích `ponytail:` nào.

## Để bấm thử cuối
- GVCN: đang mở panel Chọn bước, Head dời L R W; bấm "Mở tuyến" → câu "SOS về tạm, chờ đủ điểm", panel còn đủ nội dung; đóng panel → dòng biến mất.
- Head: Lịch Test, xếp lại ba kỹ năng của HV đang có SOS, bấm Hoàn tác → GVCN thấy lại việc.
- TVV, CX, BPXL: tuyến đã mở, chưa ghi gì, dời lịch → việc và số ở chuông mất.
- Head: đang có thẻ "xin bỏ bước", dời lịch → thẻ hết ở Chờ duyệt.
