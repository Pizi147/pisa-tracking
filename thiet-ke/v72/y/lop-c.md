# Hồ sơ Lớp C "Hai mặt của một HV"

Một lưới cho mọi vai. Bên trái Học thuật, bên phải Phối hợp, giữa là **Đang chờ**: việc gì đang đứng, đứng ở ai, bao nhiêu ngày, và nút làm hoặc nút nhắc đúng người. Đổi vai thì cột nở co, tên HV và cột Đang chờ đứng yên chỗ cũ.

## Từng vai cần gì

| Vai | Mở để | Thấy trước | Cất đi |
|---|---|---|---|
| GVCN, GV bộ môn | biết HV nào, kỹ năng nào, làm gì hôm nay | L R W S so với Target, Case, việc chờ mình kèm nút | nội dung trao đổi PH (chỉ còn số ngày) |
| TVV | biết gọi ai, nói gì | HV của mình, lần trao đổi cuối, ngày thi, việc chờ mình | bốn cột điểm (còn Overall và SOS), nút Nhập điểm |
| Leader | thấy hai bên lệch nhau ở đâu, ai đang giữ | số Lệch nhịp, Chờ GV, Chờ TVV; nút "Nhắc Vy" | điểm từng kỹ năng (mở HV thì thấy) |
| CX | xếp lịch, chuyển lớp, ngày thi | ngày thi, HV chờ kết quả | Case, SOS chi tiết, tab học thuật |

## Ba phác thảo

1. **Sống giữa** (chọn): lưới hai mặt, cột giữa là chỗ lệch nhịp. 20 hàng vẫn đọc theo hàng, chịu được lớp ổn, lớp SOS hết, lớp chưa có điểm.
2. **Ba cột Chờ GV / Chờ TVV / Không ai chờ**: rõ ai nợ, nhưng HV nợ cả hai bên phải nằm hai chỗ, và mất bảng điểm. Mượn: bộ lọc theo "chờ ai", nút đặt cạnh lý do.
3. **Bản đồ** xa Target × lâu chưa trao đổi: nhìn lạ nhưng tên đè nhau, lớp mới dồn một góc. Bỏ.

Fable 5.2 đóng Head xếp 1 > 2 > 3, đóng TVV xếp 2 > 1 > 3. Nhận từ TVV: ẩn cột điểm, việc chờ mình lên đầu, ghi số ngày và tên người.

## Yêu cầu → chỗ trong mockup

| Yêu cầu | Chỗ |
|---|---|
| Biết làm gì trước và vì sao | Lưới xếp "Cần trước": lý do, số ngày, nút trong cùng một ô |
| Ít thao tác hơn | Nút ở hàng; xong thì hàng đứng yên, hiện "✓ … · Hoàn tác"; TVV ghi xong mở HV kế |
| Cùng lớp, khác vai | Cột nở co theo vai, thông tin chung cùng vị trí |
| Leader xem cả hai góc | Lọc Lệch nhịp; công tắc Học thuật / Kinh doanh / Cả hai |
| Hai bên nói chuyện với nhau | Mở HV: "Hai bên theo tuần", GV bên trái, TVV bên phải, chỗ thiếu có khung gạch |
| Lớp tiến bộ ra sao | Hàng "Cả lớp" bấm ra bốn đường kỹ năng và HV chưa đạt |
| FT, lớp thường, đã kết thúc | Bốn lớp trong ô chọn; đủ Cuối khoá, hai kiểu Tổng kết |

## 14 luồng (bấm máy, 25/12): nay → C

| Luồng | Nay | C | | Luồng | Nay | C |
|---|---|---|---|---|---|---|
| 1 Ba HV cần trước | không có | 0 | | 8 TVV ghi trao đổi, HV kế | ~5 | 2 |
| 2 Kỹ năng kéo xuống | 3 | 1 | | 9a Hỏi / 9b Trả lời | 3 / 3 | 1 / 2 |
| 3 SOS: bước, Case, PA | ~9 | 2 | | 10 Lệch nhịp, nhắc | không có | 2 |
| 4 Ô điểm trống | 3 | 1 | | 11 Chuyển ba HV, Hoàn tác | 10 | 7 |
| 5a Ghi / 5b Xử lý vi phạm | 4 / 4 | 3 / 2 | | 12 Cuối khoá ba HV | 11 | 4 |
| 6a Tiến độ lớp / 6b một HV | 2 / 3 | 1 / 4 | | 13 Lớp đã kết thúc | 3 | 0 (đã ở trang) |
| 7a Báo cáo ba HV / 7b Đặt nhanh | 5 / 2–4 | 5 / 2 | | 14 Hồ sơ HV, quay lại | 3 | 3, giữ hàng đang mở |

6b nhiều hơn một bấm: đổi lưới 20 × 4 ô lấy một dòng nhập, vì ghi riêng từng HV là việc hiếm.

## Đối chiếu mục 4

| Đang có | Ở C |
|---|---|
| Đầu trang, lớp trước / sau, Đã nhận / Sắp chuyển, + Task, ⋯ | có; GV từng kỹ năng ở dòng tab, bấm ra Thông tin lớp |
| Lượt mới nhất, Đạt gần nhất, SOS từng mức, quá hạn | hàng "Cả lớp" và số lọc |
| Việc cần làm theo loại | cột Đang chờ |
| Tab Phân tích, Điểm Test | tan vào hàng "Cả lớp"; Nhập điểm là nút |
| Tiến độ, Ý thức, Tình hình, Báo cáo PH, Cuối khoá, Tổng kết | có, tab riêng khi cần viết nhiều |
| ⋯ dòng HV, chọn nhiều | có; chọn nhiều cho Leader, TVV, CX |
| Báo cáo: Ghi điểm, Chỉ tiếng Anh, Excel, PDF | có, đúng chỗ như web; HV đủ phần thì có Xem, PDF, Excel riêng |
| Vi phạm theo HV | gộp: việc chưa xong ở Đang chờ, đủ danh sách khi mở HV và ở tab Ý thức |
| Lộ trình FT, Đề xuất sửa, Xoá lớp | có, cuối ⋯; lớp còn HV thì chưa xoá được, như web |

## Đổi luật (gắn nhãn trên màn)

- **L1** Nay mỗi việc báo PH ghi kết quả riêng → một lần trao đổi đóng hết điều đã tích là đã nói. Vì TVV gọi một cuộc nói cả ba chuyện.
- **L2** Nay muốn nhắc thì mở từng việc rồi gõ @ trong Bình luận → nút "Nhắc" ở hàng (Leader, TVV) gửi chuông, ghi lịch sử HV; giống DL1 của Danh sách HV. Cột Đang chờ không phải đổi luật, chỉ là cách hiện: nay bảng lớp không cho biết bên kia đang chờ gì, phải mở Ý thức hoặc hồ sơ từng HV; quyền xem giữ nguyên (ghi chú TVV vẫn ẩn, N412).

## Để chủ SP quyết

1. L2: nút "Nhắc" gửi chuông. "Đã dặn", "Nhắn PH" trước ngày thi chỉ ghi dấu tại hàng, có cần báo ai không?
2. TVV mở trang ở "HV của tôi", GV ở "Cả lớp", Leader ở "Cả lớp". Leader có muốn mở thẳng ở "Lệch nhịp"?
3. Thao tác cả lớp nằm ở hàng "Cả lớp", không ở tiêu đề bảng như K4.

## Skill giúp gì

intent:philosopher lật ra câu "ai đang giữ" thay cho "HV yếu hay khoẻ" · frontend-design và hallmark: một điểm nhìn, bỏ thẻ · 21st: mẫu bảng có hàng mở rộng · dataviz: đường nhỏ một màu, chỉ đỏ kỹ năng thấp nhất · impeccable critique: chấm ở dưới · kiem.mjs: 0 phải sửa.

## Tự chấm

Người chấm độc lập (Fable), năm lần: 28, 30, 32, 33 rồi **35/40**, không P0, không P1. Đã sửa: lọc Lệch nhịp chỉ còn việc lệch, nút nhắc một kiểu ở mọi dòng và nút gộp; nền đỏ chỉ cho Overall và chỗ thiếu rất xa; SOS và Case một cột; "chưa có Case" gom một dòng (N409); GVCN thấy 10 HV ở 1440 × 900 (trước 6 đến 7); chữ "Chú giải"; điểm gõ sai thì con trỏ ở lại, báo ngay dưới ô. Không theo: đưa Đang chờ lên cạnh tên (mất ý hai mặt); bỏ bốn đường kỹ năng; gộp hai nút nhắc; đổi tên W1, W2 (giữ như web).
**Bốn người đi thử, vòng 1**, năm P1 đã sửa: bấm sang ô khác hay Tab không mất con trỏ; "Chốt 7 HV" không gồm HV Xem lại, có tuần xem lại; "Chưa đạt" đếm theo điểm chung; SOS vừa có thì không ghi số ngày; GV bộ môn có lọc "Yếu S". Cũng sửa: báo xong cạnh nút vừa bấm, hoàn tác từng ô điểm, giờ thi và SĐT phụ huynh hiện ở hàng cần gọi và điền tại chỗ, bộ lọc còn thấy khi cuộn, lớp đã kết thúc bấm "3 Thiếu" để lọc. Chưa theo: thêm chuyên cần, Case, nhận xét vào bảng Cuối khoá (mở HV là thấy, thêm cột thì chật; chuyên cần thì mockup chưa có dữ liệu); bỏ hàng Cả lớp với TVV (một chỗ cho mọi vai); Hoàn tác của nút Nhắc nằm ở thanh dưới, để hàng không cao lên.
