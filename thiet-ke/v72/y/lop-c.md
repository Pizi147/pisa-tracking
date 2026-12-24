# Hồ sơ Lớp C "Hai mặt của một HV"

Một lưới cho mọi vai. Bên trái Học thuật, bên phải Phối hợp, giữa là **Đang chờ**: việc gì đang đứng, đứng ở ai, bao nhiêu ngày, và nút làm hoặc nút nhắc đúng người. Đổi vai thì cột nở co, tên HV và cột Đang chờ đứng yên chỗ cũ.

## Từng vai cần gì

| Vai | Mở để | Thấy trước | Cất đi |
|---|---|---|---|
| GVCN, GV bộ môn | biết HV nào, kỹ năng nào, làm gì hôm nay | L R W S so với Target, Case, việc chờ mình kèm nút | nội dung trao đổi PH (chỉ còn số ngày) |
| TVV | biết gọi ai, nói gì | HV của mình, lần trao đổi cuối, ngày thi, việc chờ mình | bốn cột điểm (còn Overall và SOS), nút Nhập điểm |
| Leader | thấy hai bên lệch nhau ở đâu, ai đang giữ | số Lệch nhịp, Chờ GV, Chờ TVV; nút "Nhắc Vy" | điểm từng kỹ năng (mở HV thì thấy) |
| CX | xếp lịch, chuyển lớp, ngày thi | ngày thi, HV chờ kết quả; lịch và phòng ở đầu trang | Overall, SOS, bảng điểm, tab học thuật |

## Ba phác thảo

1. **Sống giữa** (chọn): lưới hai mặt, cột giữa là chỗ lệch nhịp. 20 hàng vẫn đọc theo hàng, chịu được lớp ổn, lớp SOS hết, lớp chưa có điểm.
2. **Ba cột Chờ GV / Chờ TVV / Không ai chờ**: rõ ai nợ, nhưng HV nợ cả hai bên phải nằm hai chỗ, và mất bảng điểm. Fable đóng Head chọn 1, đóng TVV chọn 2. Mượn: bộ lọc theo "chờ ai", nút đặt cạnh lý do.
3. **Bản đồ** xa Target × lâu chưa trao đổi: nhìn lạ nhưng tên đè nhau, lớp mới dồn một góc. Bỏ.

## Yêu cầu → chỗ trong mockup

| Yêu cầu | Chỗ |
|---|---|
| Biết làm gì trước và vì sao | Lưới xếp "Cần trước": lý do, số ngày, nút trong cùng một ô |
| Ít thao tác hơn | Nút ở hàng; xong thì hàng đứng yên, hiện "✓ … · Hoàn tác"; TVV ghi xong mở HV kế; GVCN đang mở một HV mà hết việc của mình cũng vậy. Dòng vừa lưu luôn còn thấy, không vừa màn thì báo ở dưới kèm Hoàn tác |
| Cùng lớp, khác vai | Cột nở co theo vai, thông tin chung cùng vị trí |
| Leader xem cả hai góc | Lọc Lệch nhịp; công tắc Học thuật / Kinh doanh / Cả hai |
| Hai bên nói chuyện với nhau | Mở HV: "Hai bên theo tuần", GV bên trái, TVV bên phải, chỗ thiếu có khung gạch |
| Lớp tiến bộ ra sao | Hàng "Cả lớp" bấm ra bốn đường kỹ năng và HV chưa đạt |
| FT, lớp thường, đã kết thúc | Bốn lớp trong ô chọn; đủ Cuối khoá, hai kiểu Tổng kết |

## 14 luồng: số lần bấm nay → C

Bấm máy 25/12 bản 3 (`moc/lop-c-3`), đếm theo đầu `nhap-vai-hien-trang.md`. Gõ đếm riêng.

| Luồng | Nay | C | | Luồng | Nay | C |
|---|---|---|---|---|---|---|
| 1 Ba HV cần trước | 1, chỉ xếp SOS | 0 | | 8 TVV trao đổi, ba HV | 9 (gõ 3) | 4 (gõ 0) |
| 2 Kỹ năng kéo xuống | 2 | 1 | | 9a / 9b / 9c Hỏi, trả lời, đọc | 4 / 3 / 1–2 | 2 / 2 / 1 |
| 3 SOS 2, HV chưa có Case, sang HV kế | 15 (gõ 2) | 6 (gõ 2) | | 10 Nhắc ba chỗ | 12 (gõ 3) | 3; gộp theo người: 2 |
| 4 Bốn ô điểm | 6; bàn phím 1 | 1 | | 11 Chuyển ba HV, Hoàn tác | 10 | 7 |
| 5a Ghi / 5b Xử lý vi phạm | 5 / 3 | 5 / 2 | | 12 Cuối khoá: ba HV / cả nhóm | 8 / 5 | 4 / 3 |
| 6a Tiến độ lớp / 6b một HV | 2 / 4 | 2 / 4 | | 13 Lớp đã kết thúc | 2 | 2, đường vào như nay |
| 7a Báo cáo ba HV / 7b Đặt nhanh | 8 / 2 | 6 / 2 | | 14 Hồ sơ HV, quay lại | 2 | **3**, giữ hàng đang mở |

Không nhanh hơn: 5a, 6a, 6b, 7b, 13. Luồng 14 thêm một bấm vì bấm tên là mở HV tại chỗ, từ đó mới sang hồ sơ. 7b chỉ đặt mức như web, phần đó thành "Dở"; gõ nhận xét trong hộp thì mới xong. 8 không phải gõ vì máy ghi sẵn điều đã tích. Luồng 3 trước ghi 4 vì hộp thiếu Nguyên nhân và Nội dung PA mà web bắt buộc; nay đủ hai ô nên là 6.

## Đối chiếu mục 4

| Đang có | Ở C |
|---|---|
| Đầu trang, lớp trước / sau, Đã nhận / Sắp chuyển, + Task, ⋯ | có; GV từng kỹ năng ở dòng tab, bấm ra Thông tin lớp |
| Lượt mới nhất, Đạt gần nhất, SOS từng mức, quá hạn; tab Phân tích, Điểm Test | hàng "Cả lớp" và số lọc; Nhập điểm là nút |
| Việc cần làm theo loại | cột Đang chờ |
| Tiến độ, Ý thức, Tình hình, Báo cáo PH, Cuối khoá, Tổng kết | có, tab riêng khi cần viết nhiều |
| ⋯ dòng HV, chọn nhiều; Lộ trình FT, Đề xuất sửa, Xoá lớp | có; chọn nhiều cho Leader, TVV, CX; lớp còn HV thì chưa xoá được, như web |
| Báo cáo: Ghi điểm, Chỉ tiếng Anh, Excel, PDF | có, đúng chỗ như web; HV đủ phần thì có Xem, PDF, Excel riêng |
| Vi phạm theo HV | gộp: việc chưa xong ở Đang chờ, đủ danh sách khi mở HV và ở tab Ý thức |

## Đổi luật (gắn nhãn trên màn)

- **L1** Nay mỗi việc báo PH ghi kết quả riêng → một lần trao đổi đóng hết điều đã tích là đã nói. Vì TVV gọi một cuộc nói cả ba chuyện. Gồm cả báo kết quả bài kiểm lớp thường; điều bỏ tích thì việc còn; "Hẹn gọi lại", "Không nghe máy" không đóng việc nào.
- **L2** Nay muốn nhắc thì mở từng việc rồi gõ @ trong Bình luận → nút "Nhắc" ở hàng (Leader, TVV) gửi chuông, ghi lịch sử HV, có "Bỏ"; nhắc ở trang nào thì mọi trang thấy "Đã nhắc"; giống DL1 của Danh sách HV. Cột Đang chờ không phải đổi luật, chỉ là cách hiện: nay bảng lớp không cho biết bên kia đang chờ gì, phải mở Ý thức hoặc hồ sơ từng HV; quyền xem giữ nguyên (ghi chú TVV vẫn ẩn, N412).

## Để chủ SP quyết

1. L2: nút "Nhắc" gửi chuông. "Đã dặn", "Nhắn PH" trước ngày thi chỉ ghi dấu tại hàng, có cần báo ai không?
2. TVV mở trang ở "HV của tôi", GV ở "Cả lớp", Leader ở "Cả lớp". Leader có muốn mở thẳng ở "Lệch nhịp"?
3. Thao tác cả lớp nằm ở hàng "Cả lớp", không ở tiêu đề bảng như K4.
4. Lịch học và phòng của lớp: web chưa có hai thông tin này. CX cần khi chọn lớp đến, nên C hiện và cho CX, Leader sửa. Có thêm vào web không?

## Skill giúp gì

intent:philosopher lật ra câu "ai đang giữ" thay cho "HV yếu hay khoẻ" · frontend-design và hallmark: một điểm nhìn, bỏ thẻ · 21st: mẫu bảng có hàng mở rộng · dataviz: đường nhỏ một màu, chỉ đỏ kỹ năng thấp nhất · impeccable critique: chấm ở dưới · kiem.mjs: 1 phải sửa là báo nhầm (thanh lọc và tiêu đề bảng cùng dính nhưng khác độ cao).

## Tự chấm

Người chấm độc lập (Fable), năm lần: 28, 30, 32, 33 rồi **35/40**, không P0, không P1; chấm trước hai vòng đi thử, chưa chấm lại. Đã sửa: lọc Lệch nhịp chỉ còn việc lệch, nút nhắc một kiểu ở mọi dòng và nút gộp; nền đỏ chỉ cho Overall và chỗ thiếu rất xa; SOS và Case một cột; "chưa có Case" gom một dòng (N409); GVCN thấy 10 HV ở 1440 × 900 (trước 6 đến 7); chữ "Chú giải"; điểm gõ sai thì con trỏ ở lại, báo ngay dưới ô. Không theo: đưa Đang chờ lên cạnh tên (mất ý hai mặt); bỏ bốn đường kỹ năng; gộp hai nút nhắc; đổi tên W1, W2 (giữ như web).
**Bốn người đi thử, vòng 1**, năm P1 đã sửa: bấm sang ô khác hay Tab không mất con trỏ; "Chốt 7 HV" không gồm HV Xem lại, có tuần xem lại; "Chưa đạt" đếm theo điểm chung; SOS vừa có thì không ghi số ngày; GV bộ môn có lọc "Yếu S". Cũng sửa: báo xong cạnh nút vừa bấm, hoàn tác từng ô điểm, giờ thi và SĐT phụ huynh hiện ở hàng cần gọi và điền tại chỗ, bộ lọc còn thấy khi cuộn, lớp đã kết thúc bấm "3 Thiếu" để lọc. Chưa theo: thêm chuyên cần, Case, nhận xét vào bảng Cuối khoá (mở HV là thấy, thêm cột thì chật; chuyên cần thì mockup chưa có dữ liệu); bỏ hàng Cả lớp với TVV (một chỗ cho mọi vai); Hoàn tác của nút Nhắc nằm ở thanh dưới, để hàng không cao lên.
**Vòng 2, thêm CX**: năm P1 cũ bấm lại đều đúng; hai P1 mới đã sửa: lớp đến có lịch, giờ, phòng, lớp cùng lịch đứng trước; mọi hộp mở từ hàng đều ghi tên HV và hàng đó sáng lên. Ngày thi mở thành một dải ngay dưới hàng, đẩy HV khác xuống, không che ai. Tab Trên lớp ở lớp FT tách W1, W2 (N263), lớp thường một W. P2 đã sửa: lọc "Chờ KQ"; chốt ngày xong thì hàng mờ, vẫn Hoàn tác được; lịch, phòng ở đầu trang; CX và Leader sửa lịch, phòng ngay trong Thông tin lớp; chốt một ngày cho nhiều HV; Shift+Tab về ô trước; CX không còn Overall, SOS, bảng điểm. Chưa làm: hồ sơ HV cho CX chỉ có bảng Mock Test, vì đó là trang của nền. **So bốn bản**: một P1 đã sửa: báo cáo PH chỉ có mức, chưa có chữ thì là "Dở", không tính xong (đúng web). Dữ liệu mẫu còn ghi chung W ở lớp FT thì đọc là W2.
