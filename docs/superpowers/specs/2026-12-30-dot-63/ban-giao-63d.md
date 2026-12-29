# Bàn giao 63d · Chuyển lớp, Báo cáo PH, tài khoản, bảng lớp

Nhánh `claude/dot-63d`, gốc `6671bbbc4`. Không có PR (PTA gộp các nhánh 63). Mã luật: N167, N251, N278 ①, N69 ②, N539, N540, N204; K3, K5, K6, K8, K9, K18, K19. Không migrate, không thêm cột.

## Sáu ý: trước, sau
| Ý | Trước | Sau | Sửa ở | Phép kiểm |
|---|---|---|---|---|
| 1 Dừng việc chính Chuyển lớp, Đổi GV | chỉ việc chính "Đã bỏ", việc con vẫn mở | câu hỏi nêu số việc con; mọi việc con chưa xong dừng theo, mỗi người một tin; Hoàn tác, Mở lại trả đủ; quyết định chuyển lớp, lịch đổi GV vẫn chạy | `classes/dungTuyen.ts` (mới), `lienPhongBan.ts`, `tuyenChinh.ts`, `mgmttasks.ts`, `baoPhTvv.ts`, `tuyen.ts` | 63d-1a đến 1d |
| 2 Viết xong Báo cáo PH | việc biến mất | có dòng ở Đã xong của người viết, của lớp, của Head; mở ra đủ nội dung; sửa làm thiếu thì việc về Đang làm | `xuatBaoCaoPh.ts` `viecBcPhXong`, `phanTich/viecDaXong.ts` | 63d-2 |
| 3 Lưu HV cuối của phần cuối | quay về HV đầu, mời "Phần tiếp" đã đủ, dòng chờ tải lại | "Xong phần của bạn", dòng thành ✓ ngay; Đóng là đóng khung | `TabBaoCaoPh.tsx` | bấm thật |
| 4 Xoá tài khoản rồi Khôi phục | việc giao tay không trả | trả đúng người, người giao, lúc giao trong 15 phút; ai đã nhận hoặc sửa tiếp thì giữ; Hoàn tác gỡ hết vai cũng vậy | `giaoViec.ts` `traLaiViecGiao`, `cases/owner.ts`, `xoaTaiKhoan.ts`, `accounts.ts` | 63d-4 |
| 5 Bảng Học viên | lớp thường: điểm Progress tràn ô, ⋯ ra ngoài khung; FT 1280: "6.5 · KCK" chạm cột Kết quả | không ô nào tràn, không cuộn ngang ở 1440 và 1280 | `BangDiemLopThuong.tsx`, `BangHoSoLop.tsx` | đo bốn lớp × hai cỡ màn: 0 ô tràn |
| 6 Chữ, hình nhỏ | bảng dưới | | | 63d-6a, 6b, bấm thật |

| Ý 6 | Sau |
|---|---|
| Hoàn tác số lớp khi người khác vừa sửa | "[Người] vừa đổi thành 927, không hoàn tác được", panel và tên lớp hiện số mới (`api.ts` `cauHoanTacTrung`; 409 của `oVuaDoi.ts` thêm `ai`, `chu`) |
| Xoá đợt không đặt tên | "Đã xoá đợt W5 DEC"; câu khôi phục, bỏ, sửa đợt cũng vậy |
| Kết thúc lớp | bấm ở panel là làm, không hộp thứ hai; panel nêu thêm "n quyết định chuyển đến lớp này sẽ huỷ." khi có. Lớp vừa đổi từ lúc mở panel thì chưa làm, panel hiện số mới |
| Hộp xoá tài khoản | "Khôi phục được ở Tài khoản › Đã xoá." |
| Email ở Quản trị › Tài khoản | cột rộng thêm 20 px; hai email dài nhất xuống dòng trước chữ @ |
| "Xếp lịch" ở Hồ sơ lớp | luôn ở hàng đầu, bỏ vạch; thiếu chỗ thì tên GV xuống dòng |
| Đổi người cả việc Báo cáo PH | nhóm "Đang dạy lớp" lên đầu kèm cột đang viết, rồi "Liên quan" |

## Bảng mã câu (K19)
| Mã | Trả lời | Phép kiểm |
|---|---|---|
| A4 | chuyển thêm HV cùng ngày sau khi dừng tay thì mở lại khung cũ (N204: một khung mỗi lô), không sinh khung thứ hai | 63d-1c |
| D1, D5 | việc Báo cáo PH đã xong mở được từ danh sách, link cũ, hồ sơ lớp, và sửa được | 63d-2 |
| E1, E3, E5 | dừng cả tuyến có Hoàn tác, Mở lại; trả đủ việc con | 63d-1a, 1b, 1d |
| E4 | xong thì sang Đã xong của người viết; GV khác không có | 63d-2 |
| F1 | không thêm chặn | rà diff |
| F3 | không đổi ai được xem, được làm gì | phép kiểm quyền sẵn có |
| F4 | xoá tài khoản: việc giao tay chưa có người; Khôi phục trả lại | 63d-4 |
| G4 | việc của HV đã nghỉ, quyết định đã huỷ thì Mở lại không trả | 63d-1b |
| H1 | còn thiếu thì ở Đang làm, đủ thì ở Đã xong, không ở cả hai | 63d-2 |

## Tốc độ
Trần ở `tocDoDuong.ts` không đổi. Đã xong thêm một câu đọc: người không có báo cáo nào thì dừng ở câu đó. Kết thúc lớp còn HV: thêm một lượt đọc lại tình trạng lớp trước khi làm.

## Để PTA biết khi gộp
- `cases/owner.ts` thuộc vùng 63c: tôi thêm loại mục `v` và một dòng gọi `traLaiViecGiao` trong `traLaiViecNguoiNghi`.
- Người giữ việc chính (không chỉ Head) cũng dừng được cả tuyến, như quyền dừng việc chính nay.
- Tin "Việc mới" cũ của việc vừa dừng không gỡ; khung bàn giao tạo tay (`viec_ban_giao`) không dừng theo.
- `ponytail:` `viecBcPhXong`: HV đổi lớp sau khi đã đủ mà lớp mới không lưu gì thêm thì đợt ở lớp mới không có dòng Đã xong. `mgmttasks.ts`: việc con đã đổi tiếp sau khi dừng thì không mở lại.

## Chỗ còn lại, chưa sửa
- Hoàn tác hồ sơ cá nhân, thông tin tài khoản, thông tin HV, Lịch Test của lớp khi người khác vừa sửa vẫn báo câu cũ "chữ của bạn chưa lưu. Lưu lần nữa để thay." Đổi sang `cauHoanTacTrung(e)` là xong, mỗi chỗ một dòng.
- Quản trị › Tài khoản › Đã xoá: nút Khôi phục sát mép phải khung.

## Để bấm thử cuối
- Head dừng việc chính Chuyển lớp, chuyển thêm HV cùng ngày, rồi Hoàn tác.
- Kết thúc lớp khi vừa có người thêm HV vào lớp: panel hiện số mới, bấm lần nữa mới kết thúc.
- Kết thúc lớp đang có quyết định chuyển đến: dòng "sẽ huỷ" (chưa chụp trên dữ liệu chép vì không có lớp như vậy).

## Kiểm đã chạy
- 235 tệp phép kiểm (chưa kể prDot62f, prDot28a, prCvM2b cũng chạy) nhắc tới chỗ vừa sửa, chia 9 lô: hai lỗi do ý 5 (PR-HK2 C43, D61-28), đã sửa và chạy lại đạt. D61-28 đổi cách đọc bề rộng cột trong phép kiểm vì mã chuyển sang bảng `RONG_COT`; trần 918 giữ nguyên, nay kiểm cả bốn bộ cột.
- `tocDo.run`: 99 kiểm tra đạt, trần không đổi. `tsc` web đạt. Chín `kiem-*` của check đạt.
- Chưa chạy `npm run check` đầy đủ.
