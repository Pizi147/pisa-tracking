# Đợt 69: thang bậc vi phạm của lộ trình RF (N568)

Opus bản mới nhất, high · phương án B Sonnet, high. Một phiên, một nhánh; PTA kiểm đầy đủ và gộp.

| Bậc (số trong mã) | Thang thường | Thang RF |
|---|---|---|
| 1 | RP 1.1 | RP1 |
| 2 | RP 1.2 | bỏ |
| 3 | WL1 | WL1 |
| 4 | RP 2.1 + M | RP2 + M |
| 5 | RP 2.2 | bỏ |
| 6 | WL2 | WL2 |
| 7, 8… | RP 3.1, RP 3.2… | RP 3.1, RP 3.2… |

## Cách làm đề xuất
Bậc hiện suy từ `kind` (`THANG`, `bacCuaLoai`, `kindCuaBac` ở `shared/domain/yThuc.ts`), tên suy từ `kind` ở khoảng 40 chỗ không biết lộ trình. Vì vậy:
1. Hai `kind` mới cho lần xử lý của lộ trình RF: `rp_1` (tên "RP1", bậc 1) và `rp_2_meeting` ("RP2 + M", bậc 4). WL1, WL2, RP 3.x dùng `kind` đang có. Số bậc trong mã giữ nguyên nên so sánh, thống kê, "không tăng bậc" vẫn đúng.
2. "Bậc kế" và dòng thang nhận thêm lộ trình: RF nhảy qua bậc 2 và 5. `kindCuaBac(bac, rf)` trả đúng `kind` của thang RF; HV RF đang ở bậc 1 hoặc 2 hiện RP1, bậc kế là WL1; đang ở bậc 4 hoặc 5 hiện RP2 + M, bậc kế là WL2 (chủ SP 30/12). Chỉ đổi tên, không nâng ai, không sinh việc, không gửi tin.
3. Mọi nơi liệt kê `kind` cứng (SQL và TypeScript): họp ở bậc có M (`BAC_CO_MEETING`), điều kiện không nâng bậc, thống kê theo loại (gộp RP1 với RP 1.1, RP2 + M với RP 2.1 + M theo bậc), Excel, chuông, lời báo PH, khai bậc HV cũ, đổi bậc, vượt bậc, thu hồi, thẻ duyệt.
4. Lộ trình lấy từ `learning_cycles.route` của lộ trình đang tính, không theo lớp. HV từ lộ trình khác sang RF: bậc giữ hay đặt lại theo N36 như nay, rồi đi tiếp theo thang RF.
5. Lần xử lý cũ của lộ trình RF hiện tên mới; ưu tiên đổi lúc hiện, không sửa dữ liệu. Nếu phải migrate thì lưu `kind` cũ để trả lại được.

Có cách gọn hơn mà đủ các ý trên thì chọn, ghi lý do vào bàn giao.

## Màn phải đúng
Hồ sơ HV tab Ý thức (dòng thang, bậc, bậc kế) · panel Xử lý vi phạm (một HV, nhiều HV cùng lớp có cả RF và lộ trình khác: mỗi HV theo thang của mình) · khai bậc một HV, cả lớp · Công việc (chip bậc, bậc dự kiến) · Duyệt · Trao đổi với PH, Xếp lịch họp, Kết quả họp · Danh sách HV, trang lớp tab Ý thức · Phân tích, Excel · chuông · Hướng dẫn, nút "?".

## Phép kiểm
`prDot69.tests.ts`, đỏ trước: đi hết thang RF từ RP1 tới RP 3.2; HV RF cũ ở RP 1.2, RP 2.2; lớp thường giữ bậc sang RF; LT sang RF; lô HV trộn hai thang; RP2 + M sinh họp với PH như RP 2.1 + M; WL đòi bằng chứng; vượt bậc và không nâng bậc qua Head; thu hồi về bậc trước; thống kê, Excel cộng đủ; bản tiếng Anh. Lộ trình khác không đổi một chữ nào.

**Đầu ra:** HV RF bị xử lý đúng thang mới, PH nhận đúng tên bậc. **Tốc độ + compute:** lộ trình lấy cùng câu đang có, không thêm câu theo số HV.
