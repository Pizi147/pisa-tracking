# Bản đề xuất: đi thử tám vai, so với A, B, C

**Kết luận** (người thử là AI đóng vai, không phải người dùng thật)
1. Học viên & Lớp: nên chọn bản đề xuất. Bốn vai mở cả bốn bản cạnh nhau đều xếp nó nhất hoặc nhì; không bản nào khác được vậy.
2. Hồ sơ Lớp: bản A đều tay nhất, năm vai đều xếp nhất hoặc nhì. Bản đề xuất lúc thử đứng đầu với Head, thứ ba với ba vai, cuối với CX.
3. Bản đề xuất của Hồ sơ Lớp đã sửa đúng 10 trong 12 lỗi đầu, gồm khung xử lý một HV. Mới có CX xếp lại sau khi sửa: từ cuối lên thứ ba.
4. Còn một lỗi phải sửa trước khi dùng: CX bấm Lưu khi ô ngày trống, màn vẫn báo "Đã lưu ngày thi".
5. Khuyên cho Hồ sơ Lớp: chọn ngay thì lấy A. Bản đề xuất đáng chọn khi sửa xong bảng lỗi dưới đây, vì màn đầu dễ đọc nhất và cùng kiểu với trang kia.

Thử trên các mốc `ghep-1`, `ghep-2`, `ghep-3`; bảng lỗi kiểm lại trên `ghep-3` hoặc `10d50e393`. A, B, C lúc so chưa phải bản sửa cuối.

## Xếp hạng Hồ sơ Lớp
Cùng một người mở cả bốn bản, làm cùng một bài. Trong ngoặc: điểm chung / số lần bấm.

| Vai (model) | Nhất | Nhì | Ba | Tư |
|---|---|---|---|---|
| GVCN (Opus) | B (8 / 5) | A (7,5 / 4) | Đề xuất (7 / 7) | C (6,5 / 6) |
| TVV gọi 15 PH (Fable) | A (9 / 2) | B (8 / 2) | Đề xuất (7 / 4) | C (6 / 2) |
| Head (Sonnet) | **Đề xuất (8 / 1)** | A (7 / 1) | C (6,5 / 1) | B (6 / 2) |
| GV bộ môn (Sonnet) | A (7,5 / 7) | B (7 / 6) | Đề xuất (6 / 11) | C (5 / 10) |
| CX, `ghep-1` (Sonnet) | C (8 / 4) | A (7,5 / 4) | B (6 / 3) | Đề xuất (4,5 / 7) |
| CX, `ghep-2` (Opus) | C (8 / 4) | A (7,5 / 4) | Đề xuất (6 / 5) | B (5,5 / 3) |

## Xếp hạng Học viên & Lớp (`ghep-3`)
| Vai (model) | Nhất | Nhì | Ba | Tư |
|---|---|---|---|---|
| Head (Opus) | **Đề xuất (7,5 / 8)** | B (7 / 6) | A (6 / 7) | C (5,5 / 8) |
| TVV gọi 15 PH (Sonnet) | C (9 / 3) | Đề xuất (8 / 4) | A (7 / 7) | B (6,5 / 7) |
| GVCN (Fable) | A (8,5 / 3) | Đề xuất (8 / 3) | C (7,5 / 3) | B (7 / 3) |
| Lead TVV (Opus) | **Đề xuất (8 / 4)** | C (7 / 2) | A (5 / 15) | B (4 / 18) |

Nên lấy thêm: "Đã xong 1/21", nhắc một lần nhiều HV (C); nút "Sau" (A); tên người trên mọi nút Nhắc (B).

Điểm năm mục của từng vai: `so-diem.md`.

## Lỗi còn mở, đã kiểm lại
| Vai | Bấm gì | Thấy gì | Sửa |
|---|---|---|---|
| CX | Hồ sơ Lớp: ô ngày thi trống, bấm Lưu | "Đã lưu ngày thi", em vẫn chưa có ngày | Trống thì không báo; con trỏ vào sẵn ô ngày |
| CX | Mở lớp MB FT 901 | Doãn Quỳnh Anh mai thi nằm ở "Không có việc" | Đưa lên đầu như ở vai TVV |
| CX | Tích HV rồi đổi lọc | HV bị ẩn vẫn còn tích, dễ chuyển lớp nhầm | Đổi lọc thì bỏ tích |
| GĐCN, Head | Lớp CP ELE 47 | Hai em SOS 3 đang có PA mà ghi "Không có việc" | Ghi "Đang làm", tên việc, hạn |
| GĐCN, Lead TVV | Lọc Quá hạn, Lâu chưa trao đổi | Em trễ 28 ngày, em 46 ngày nằm giữa danh sách | Lâu nhất lên đầu |
| Lead TVV | "Thi trong 30 ngày" rồi "Dưới kỳ vọng" | Lọc trước mất, phải dò bằng mắt | Hai lọc cộng nhau |
| Lead TVV | Thẻ TVV "13 gấp" | Hai em trong đó đang chờ GĐCN, không phải TVV | Chỉ đếm việc TVV đó giữ |
| GVCN | Làm xong việc | Số "Công việc" trên menu vẫn 8 | Giảm như bản A |
| TVV mới | Ghi nhầm "Không nghe máy" | Câu báo tắt sau 8 giây là hết đường hoàn tác | Sửa, xoá ngay ở dòng lịch sử |
| TVV mới | Hẹn gọi lại 26/12 | Em vẫn đỏ "PH chưa được báo", không thấy hẹn | Ghi "Hẹn gọi 26/12" ở dòng việc |

Đã sửa, tôi bấm lại đúng: mở lớp ra nhầm bản A · Lịch thi báo lưu khi chưa đổi gì · Chờ KQ không nhắc được TVV.

**P2:** nút "Nhắc" không ghi tên người nhận · "Cần gọi" và "Gấp" không rõ khác gì · bấm "11 dưới Target" ra 21 HV · "Dưới kỳ vọng" và "Dưới Target" là một ý.
**Thừa:** hàng tên GV theo kỹ năng ở đầu lớp (GVCN, TVV). **Thiếu:** ai xếp lịch, phòng ở đầu lớp (CX); lọc "PH chưa được báo" (Lead TVV); một câu lớp này ổn hay không (GĐCN).
**Giữ:** "Nhắc" tại chỗ, số nợ còn nguyên · Lịch thi theo tuần, "Lưu, HV kế" · tự sang HV kế, chữ gõ dở không mất.
