# Bản đề xuất: đi thử tám vai, so với A, B, C

**Kết luận** (người thử là AI đóng vai, không phải người dùng thật)
1. Học viên & Lớp: lấy bản đề xuất làm nền, vì bốn vai so bốn bản đều xếp nó nhất hoặc nhì. Phải ghép cách nhắc theo người của C: khi C sửa xong, Head và Lead TVV đều thích C hơn cho việc nhắc.
2. Hồ sơ Lớp: bản A dẫn đầu. Lần xếp mới nhất, A nhất với GVCN, GV bộ môn, CX; bản đề xuất nhất với TVV và, ở lần trước, với Head.
3. Bản đề xuất của Hồ sơ Lớp tốt lên sau khi sửa: TVV đưa từ thứ ba lên nhất, CX từ cuối lên nhì. GVCN vẫn xếp thứ ba.
4. Vì sao còn sau A: GVCN phải bấm 7 lần thay vì 4, và bấm Lưu rồi mới biết ô nào bắt buộc.
5. Khuyên cho Hồ sơ Lớp: lấy A làm gốc, ghép màn đầu của bản đề xuất cho TVV và Head. Ý này chưa ai thử.

Mỗi vai mỗi lần là một người thử khác, nên lệch nửa điểm chưa nói lên gì. Bảng lỗi kiểm lại trên bản `ghep-5`.

## Xếp hạng Hồ sơ Lớp
Trong ngoặc: điểm chung / số lần bấm. Lần mới nhất, `ghep-4`, ba bản:

| Vai (model) | Nhất | Nhì | Ba | Lần trước, bốn bản |
|---|---|---|---|---|
| GVCN (Opus) | A (8 / 4) | B (7,5 / 5) | Đề xuất (7 / 7) | B, A, Đề xuất, C |
| TVV (Fable) | **Đề xuất (8 / 3)** | B (7,5 / 3) | A (7 / 3) | A, B, Đề xuất, C |
| GV bộ môn (Sonnet) | A (8 / 7) | Đề xuất (7 / 9) | B (6 / 9) | A, B, Đề xuất, C |
| CX (Opus) | A (8 / 4) | Đề xuất (7,5 / 6) | B (5,5 / 4) | C, A, Đề xuất, B |
| Head (Sonnet) | chưa thử lại | | | **Đề xuất**, A, C, B |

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
| GV bộ môn | Thêm PA cho em mai thi | Hạn điền sẵn 04/01/27, sau ngày thi | Hạn không quá ngày thi |
| Head | Bấm số 7 ở cột Lệch nhịp của MB FT 901 | Trang lớp mở ra không lọc | Mở sẵn bảy em lệch nhịp |
| Lead TVV | Bấm thẻ TVV "8 gấp" | Bảng dưới ghi "Gấp 10" | Hai số cùng một cách đếm |
| GVCN | Làm xong việc | Số "Công việc" trên menu vẫn 8 | Giảm như bản A |

Đã sửa, tôi bấm lại đúng: ngày thi trống báo "Chọn ngày thi" · đổi lọc thì bỏ tích · hai lọc cộng nhau · quá hạn lâu nhất lên đầu · SOS 3 ghi "Đang làm", hạn · xoá được "Không nghe máy" ghi nhầm · hẹn gọi hiện ở danh sách · thẻ TVV chỉ đếm việc TVV đó giữ · ghi xong thì mở em gấp nhất · con trỏ vào sẵn ô ngày thi · Nguyên nhân, Phương án có dấu *.

**P2:** "Mở tuyến" khó hiểu hơn "Lưu" · bấm "11 dưới Target" ra 21 HV.
**Thừa:** hàng tên GV theo kỹ năng ở đầu lớp (GVCN, TVV). **Thiếu:** ai xếp lịch, phòng ở đầu lớp (CX); một câu lớp này ổn hay không (GĐCN).
**Giữ:** "Nhắc" tại chỗ, số nợ còn nguyên · Lịch thi theo tuần, "Lưu, HV kế" · tự sang HV kế, chữ gõ dở không mất.
