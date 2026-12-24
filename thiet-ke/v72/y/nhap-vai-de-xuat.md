# Bản đề xuất: đi thử tám vai, so với A, B, C

**Kết luận** (người thử là AI đóng vai, không phải người dùng thật)
1. Học viên & Lớp: lấy bản đề xuất làm nền, vì bốn vai so bốn bản đều xếp nó nhất hoặc nhì. Phải ghép cách nhắc theo người của C: khi C sửa xong, Head và Lead TVV đều thích C hơn cho việc nhắc.
2. Hồ sơ Lớp: A và bản đề xuất ngang nhau. Đề xuất nhất với Head, TVV; A nhất với GV bộ môn, CX; B nhất với GVCN.
3. Khuyên lấy bản đề xuất làm nền cho cả hai trang, vì cùng một kiểu và các lỗi CX, TVV nêu đã sửa.
4. Điều kiện: khung xử lý một HV của GVCN làm theo B. Ở B, bước, Case, PA và điểm MT nằm một khung, lưu một lần. GVCN luôn xếp bản đề xuất thấp nhất trong ba bản.
5. Nếu không muốn ghép thêm thì lấy A cho Hồ sơ Lớp. Bản đã ghép như ý 1 và 4 chưa ai thử.

Mỗi vai mỗi lần là một người thử khác, nên lệch nửa điểm chưa nói lên gì. Bảng lỗi kiểm lại trên bản `c649ccdad`.

## Xếp hạng Hồ sơ Lớp
Trong ngoặc: điểm chung / số lần bấm. Lần mới nhất, ba bản; GVCN và Head trên `ghep-5`, còn lại trên `ghep-4`:

| Vai (model) | Nhất | Nhì | Ba | Lần trước, bốn bản |
|---|---|---|---|---|
| GVCN (Fable) | B (9 / 4) | A (7 / 6) | Đề xuất (7 / 6) | `ghep-4`: A, B, Đề xuất |
| TVV (Fable) | **Đề xuất (8 / 3)** | B (7,5 / 3) | A (7 / 3) | A, B, Đề xuất, C |
| GV bộ môn (Sonnet) | A (8 / 7) | Đề xuất (7 / 9) | B (6 / 9) | A, B, Đề xuất, C |
| CX (Opus) | A (8 / 4) | Đề xuất (7,5 / 6) | B (5,5 / 4) | C, A, Đề xuất, B |
| Head (Opus) | **Đề xuất (8 / 5)** | A (7,5 / 5) | B (5 / 13) | **Đề xuất**, A, C, B |

## Xếp hạng Học viên & Lớp (`ghep-3`)
| Vai (model) | Nhất | Nhì | Ba | Tư |
|---|---|---|---|---|
| Head (Opus) | **Đề xuất (7,5 / 8)** | B (7 / 6) | A (6 / 7) | C (5,5 / 8) |
| TVV gọi 15 PH (Sonnet) | C (9 / 3) | Đề xuất (8 / 4) | A (7 / 7) | B (6,5 / 7) |
| GVCN (Fable) | A (8,5 / 3) | Đề xuất (8 / 3) | C (7,5 / 3) | B (7 / 3) |
| Lead TVV (Opus) | **Đề xuất (8 / 4)** | C (7 / 2) | A (5 / 15) | B (4 / 18) |

C sửa xong, chỉ so C với bản đề xuất (bản `b3b885f83`), việc nhắc người: Head (Fable) C 8 / 2, Đề xuất 6 / 4 · Lead TVV (Sonnet) C 8 / 3, Đề xuất 6,5 / 10.

Nên lấy thêm: nhắc hết việc của một người bằng một nút, "đã nhắc" cạnh tên, "Đã xong 1/21" (C); nút "Sau" (A); tên người trên mọi nút Nhắc (B).

Điểm năm mục của từng vai: `so-diem.md`.

## Lỗi còn mở ở bản đề xuất, đã kiểm lại
| Vai | Bấm gì | Thấy gì | Sửa |
|---|---|---|---|
| GV bộ môn | Xem dòng Doãn Quỳnh Anh | "Còn thiếu 0.5" là Overall; Speaking thiếu 1.5 | Ghi theo kỹ năng người xem dạy |
| Head | Bấm số 7 ở cột Lệch nhịp của MB FT 901 | Trang lớp mở ra không lọc | Mở sẵn bảy em lệch nhịp |
| Lead TVV | Bấm thẻ TVV "8 gấp" | Bảng dưới ghi "Gấp 10" | Hai số cùng một cách đếm |
| GVCN | Lưu xong Khúc Nhật Minh | Mở Mạc Gia Hân, trong khi Doãn Quỳnh Anh mai thi vẫn đứng đầu | Mở em đứng đầu như ở vai TVV |
| Head | Mở lớp, tìm việc trễ nhất | "Quá hạn 1 ngày" màu đỏ, "quá hạn 3 ngày" chữ thường | Đỏ cho mọi việc quá hạn |

Đã sửa, tôi bấm lại đúng: ngày thi trống báo "Chọn ngày thi" · đổi lọc thì bỏ tích · hai lọc cộng nhau · quá hạn lâu nhất lên đầu · SOS 3 ghi "Đang làm", hạn · xoá được "Không nghe máy" ghi nhầm · hẹn gọi hiện ở danh sách · thẻ TVV chỉ đếm việc TVV đó giữ · ghi xong thì mở em gấp nhất · con trỏ vào sẵn ô ngày thi · Nguyên nhân, Phương án có dấu * · hạn PA không quá ngày thi.

**P2:** bảng điểm MT nằm dưới khung nhập, lúc gõ không thấy điểm (GVCN) · bấm "11 dưới Target" ra 21 HV.
**Thừa:** hàng tên GV theo kỹ năng ở đầu lớp (GVCN, TVV). **Thiếu:** ai xếp lịch, phòng ở đầu lớp (CX); một câu lớp này ổn hay không (GĐCN).
**Giữ:** "Nhắc" tại chỗ, số nợ còn nguyên · Lịch thi theo tuần, "Lưu, HV kế" · tự sang HV kế, chữ gõ dở không mất.
