# Bản đề xuất: đi thử tám vai, so với A, B, C

**Kết luận** (người thử là AI đóng vai, không phải người dùng thật)
1. Bản đề xuất đã ghép khung của B và cách nhắc của C (`ghep-8`) nhưng vẫn thua ở cả hai chỗ đó: GVCN chọn B, Head và Lead TVV chọn C.
2. Học viên & Lớp: khuyên lấy C làm nền. TVV xếp C nhất; Head, Lead TVV chọn C hơn bản đề xuất ở việc nhắc người, hai lần liền. GVCN thích A và bản đề xuất hơn C một chút.
3. Hồ sơ Lớp: không bản nào thắng ở mọi vai. Đề xuất nhất với Head, TVV; A nhất với GV bộ môn, CX; B nhất với GVCN.
4. Khuyên lấy bản đề xuất làm nền cho Hồ sơ Lớp, với điều kiện: sửa lỗi mất chữ, và khung thêm Case / PA bớt ô, phương án là nút bấm thẳng như B. Bản đề xuất tốn khoảng 14 bấm, B tốn 8.
5. Chưa chắc: A đã sửa để thêm Case hai kỹ năng trong một khung sau khi GVCN chấm 5, chưa ai chấm lại. C mới được so lại ở việc nhắc người, chưa so lại cả trang sau khi sửa; CX, GV bộ môn chưa thử C ở Học viên & Lớp.

Mỗi vai mỗi lần là một người thử khác, nên lệch nửa điểm chưa nói lên gì. Bảng lỗi kiểm lại trên bản `ghep-8`.

## Xếp hạng Hồ sơ Lớp
Trong ngoặc: điểm chung / số lần bấm. Lần mới nhất, ba bản; GVCN trên `ghep-8`, Head trên `1d37a8cc1`, còn lại trên `ghep-4`:

| Vai (model) | Nhất | Nhì | Ba | Lần trước, bốn bản |
|---|---|---|---|---|
| GVCN (Opus) | B (8,5 / 8) | Đề xuất (6 / 14) | A (5, chưa xong bài) | `ghep-5`: B, A, Đề xuất |
| TVV (Fable) | **Đề xuất (8 / 3)** | B (7,5 / 3) | A (7 / 3) | A, B, Đề xuất, C |
| GV bộ môn (Sonnet) | A (8 / 7) | Đề xuất (7 / 9) | B (6 / 9) | A, B, Đề xuất, C |
| CX (Opus) | A (8 / 4) | Đề xuất (7,5 / 6) | B (5,5 / 4) | C, A, Đề xuất, B |
| Head (Sonnet) | **Đề xuất (8 / 3)** | A (7,5 / 3) | B (6,5 / 5) | `ghep-5`: **Đề xuất**, A, B |

## Xếp hạng Học viên & Lớp (`ghep-3`)
| Vai (model) | Nhất | Nhì | Ba | Tư |
|---|---|---|---|---|
| Head (Opus) | **Đề xuất (7,5 / 8)** | B (7 / 6) | A (6 / 7) | C (5,5 / 8) |
| TVV gọi 15 PH (Sonnet) | C (9 / 3) | Đề xuất (8 / 4) | A (7 / 7) | B (6,5 / 7) |
| GVCN (Fable) | A (8,5 / 3) | Đề xuất (8 / 3) | C (7,5 / 3) | B (7 / 3) |
| Lead TVV (Opus) | **Đề xuất (8 / 4)** | C (7 / 2) | A (5 / 15) | B (4 / 18) |

Chỉ so C với bản đề xuất, việc nhắc người (điểm / số bấm):

| Vai (model) | Bản | C | Đề xuất |
|---|---|---|---|
| Head (Fable) | `b3b885f83` | 8 / 2 | 6 / 4 |
| Lead TVV (Sonnet) | `b3b885f83` | 8 / 3 | 6,5 / 10 |
| Head (Sonnet) | `ghep-8` | 7 / 2 | 6 / 5 |
| Lead TVV (Fable) | `ghep-8` | 7 / 1 | 6 / 2 |

Ở `ghep-8`, số bấm chỉ tính phần việc gấp; Lead TVV chỉ nhắc được Khánh An, vì mặt Kinh doanh không có GVCN. C sửa thêm sau đó: "đã nhắc 11/23", giữ số ngày quá hạn.

Nên lấy thêm: nhắc hết việc của một người bằng một nút, "đã nhắc" cạnh tên, "Đã xong 1/21", cột "Bên kia" (C); nút "Sau" (A); tên người trên mọi nút Nhắc (B).

Điểm năm mục của từng vai: `so-diem.md`.

## Lỗi còn mở ở bản đề xuất, đã kiểm lại
| Vai | Bấm gì | Thấy gì | Sửa |
|---|---|---|---|
| GVCN | Tích Nguyên nhân, bấm sang Nội dung PA rồi gõ | **Mất chữ đầu**, lần nào cũng vậy | Đóng hộp chọn trước khi nhận chữ |
| Head, Lead TVV | Theo người, "Nhắc Khánh An, 10 HV" | Ghi "Đã nhắc", trong khi 12 HV chưa gấp chưa nhắc | Ghi "đã nhắc 10/22" |
| Lead TVV | Xem Khánh An ở mục Học viên và Theo người | Một bên "Gấp 12, 2 chờ người khác", một bên "Gấp 10" | Hai mục cùng một cách đếm |
| Head | Lọc Quá hạn, xem Quách Tường Vi | Không ghi trễ mấy ngày; A và B ghi "1 ngày" | Ghi "quá hạn 1 ngày" |

Đã sửa, tôi bấm lại đúng: ngày thi trống báo "Chọn ngày thi" · đổi lọc thì bỏ tích · hai lọc cộng nhau · quá hạn lâu nhất lên đầu · SOS 3 ghi "Đang làm", hạn · xoá được "Không nghe máy" ghi nhầm · hẹn gọi hiện ở danh sách · thẻ TVV chỉ đếm việc TVV đó giữ · TVV, GVCN ghi xong thì mở em gấp nhất · số Lệch nhịp mở đúng bảy em · việc trễ nhất màu đỏ · GV Speaking thấy "Speaking thiếu 1.5" · điểm MT nằm cạnh khung nhập · con trỏ vào sẵn ô ngày thi · Nguyên nhân, Phương án có dấu * · hạn PA không quá ngày thi.

**P2:** "Đã nhắc Hạ Vy" không ghi HV nào (Head) · số đạt "/14" trong lớp 20 HV không nói rõ 6 HV kia (Head) · "Lưu, HV kế" đưa từ 2/20 về 1/20, dễ tưởng đi xuống (GVCN) · bấm "11 dưới Target" ra 21 HV.
**Thừa:** hàng tên GV theo kỹ năng ở đầu lớp (GVCN, TVV). **Thiếu:** ai xếp lịch, phòng ở đầu lớp (CX); một câu lớp này ổn hay không (GĐCN).
**Giữ:** "Nhắc" tại chỗ, số nợ còn nguyên · Lịch thi theo tuần, "Lưu, HV kế" · tự sang HV kế, chữ gõ dở không mất.
