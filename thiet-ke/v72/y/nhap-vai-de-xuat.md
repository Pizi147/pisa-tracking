# Bản đề xuất: đi thử tám vai, so với A, B, C

**Kết luận** (người thử là AI đóng vai, không phải người dùng thật)
1. Bản đề xuất không thắng ở trang nào, kể cả sau khi ghép khung của B và cách nhắc của C.
2. Học viên & Lớp: khuyên lấy C. TVV xếp C nhất; Head, Lead TVV chọn C hơn bản đề xuất ở việc nhắc người, hai lần liền. GVCN thích A và bản đề xuất hơn C một chút.
3. Hồ sơ Lớp: khuyên lấy A. A nhất với GVCN, GV bộ môn, CX; B nhất với Head; bản đề xuất nhất với TVV. Bản đề xuất bắt GVCN điền 8 ô, tốn 14 bấm; A và B tốn 8, một phần vì A, B thiếu hai ô này (Nguyên nhân, Nội dung PA).
4. Nên lấy thêm vào A: việc trễ nhất lên đầu và thấy cả hai bên học thuật, phối hợp PH như B; chữ nói rõ lý do như bản đề xuất.
5. Chưa chắc: TVV, GV bộ môn, CX chấm Hồ sơ Lớp trước khi A và B sửa nhiều chỗ. CX, GV bộ môn chưa thử C ở Học viên & Lớp. A và C khác kiểu, chọn cả hai thì phải làm cho giống nhau.

Mỗi vai mỗi lần là một người thử khác, nên lệch nửa điểm chưa nói lên gì. Bảng lỗi kiểm lại trên bản `fa46add2f`.

## Xếp hạng Hồ sơ Lớp
Trong ngoặc: điểm chung / số lần bấm. Lần mới nhất, ba bản; GVCN và Head trên `fa46add2f`, còn lại trên `ghep-4`:

| Vai (model) | Nhất | Nhì | Ba | Lần trước, bốn bản |
|---|---|---|---|---|
| GVCN (Fable) | A (8,5 / 8) | B (8 / 8) | Đề xuất (6,5 / 14) | `ghep-8`: B, Đề xuất, A |
| TVV (Fable) | **Đề xuất (8 / 3)** | B (7,5 / 3) | A (7 / 3) | A, B, Đề xuất, C |
| GV bộ môn (Sonnet) | A (8 / 7) | Đề xuất (7 / 9) | B (6 / 9) | A, B, Đề xuất, C |
| CX (Opus) | A (8 / 4) | Đề xuất (7,5 / 6) | B (5,5 / 4) | C, A, Đề xuất, B |
| Head (Opus) | B (8 / 2) | Đề xuất (7 / 2) | A (6,5 / 2) | `1d37a8cc1`: **Đề xuất**, A, B |

Số bấm của GVCN chưa so ngang được: khung thêm Case của A và B thiếu ô Nguyên nhân và Nội dung PA, hai ô web đang bắt buộc (sosAuto.ts:435, FormPa.tsx:92). Dựng thật thì A và B cũng phải thêm, nên số 8 sẽ tăng.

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
| GVCN | Thêm Case, PA cho Khúc Nhật Minh | Mỗi kỹ năng bốn ô bắt buộc, tổng 8 ô; bấm Lưu mới biết | Điền sẵn mô tả và nguyên nhân từ nhận xét MT |

Đã sửa, tôi bấm lại đúng: ngày thi trống báo "Chọn ngày thi" · đổi lọc thì bỏ tích · hai lọc cộng nhau · quá hạn lâu nhất lên đầu (Học viên & Lớp) · SOS 3 ghi "Đang làm", hạn · xoá được "Không nghe máy" ghi nhầm · hẹn gọi hiện ở danh sách · thẻ TVV chỉ đếm việc TVV đó giữ · TVV, GVCN ghi xong thì mở em gấp nhất · số Lệch nhịp mở đúng bảy em · việc trễ nhất màu đỏ · GV Speaking thấy "Speaking thiếu 1.5" · điểm MT nằm cạnh khung nhập · gõ Nội dung PA không mất chữ · "Đã nhắc 10/22 HV" · Quách Tường Vi ghi "quá hạn 1 ngày" · Hồ sơ Lớp của Head: việc quá hạn lên đầu, chỉ sau HV thi ngày mai; lời báo ghi "Đã nhắc Hạ Vy về Mạc Gia Hân" (`f33eda91c`, sau khi Head chấm 7) · con trỏ vào sẵn ô ngày thi · hạn PA không quá ngày thi.

**P2:** số đạt "/14" trong lớp 20 HV không nói rõ 6 HV kia (Head) · "Lưu, HV kế" đưa từ 2/20 về 1/20, dễ tưởng đi xuống (GVCN) · bấm "11 dưới Target" ra 21 HV.
**Thừa:** hàng tên GV theo kỹ năng ở đầu lớp (GVCN, TVV). **Thiếu:** ai xếp lịch, phòng ở đầu lớp (CX); một câu lớp này ổn hay không (GĐCN).
**Giữ:** "Nhắc" tại chỗ, số nợ còn nguyên · Lịch thi theo tuần, "Lưu, HV kế" · tự sang HV kế, chữ gõ dở không mất.
