# Bản đề xuất: đi thử tám vai, so với A, B, C

**Kết luận** (người thử là AI đóng vai, không phải người dùng thật)
1. Học viên & Lớp: tám vai đều làm được việc trên bản đề xuất; TVV và CX nói đổi ngay, GĐCN chờ sửa thứ tự xếp. Đang cho người thử so cạnh nhau với A, B, C.
2. Hồ sơ Lớp: bản A đều tay nhất, năm vai đều xếp nhất hoặc nhì. Bản đề xuất lúc thử đứng đầu với Head, thứ ba với bốn vai còn lại.
3. Từ đó bản đề xuất đã sửa đúng 10 trong 12 lỗi, gồm khung xử lý một HV. Mới có CX xếp lại sau khi sửa: từ cuối lên thứ ba.
4. Còn một lỗi phải sửa trước khi dùng: CX bấm Lưu khi ô ngày trống, màn vẫn báo "Đã lưu ngày thi".
5. Khuyên: chọn theo kết quả thử thì Hồ sơ Lớp là A. Bản đề xuất đáng chọn khi sửa xong bảng lỗi dưới đây, vì màn đầu dễ đọc nhất.

Thử trên các mốc `ghep-1`, `ghep-2`, `ghep-3`; bảng lỗi là hiện trạng ở `ghep-3`. A, B, C lúc so chưa phải bản sửa cuối.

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

## Điểm bản đề xuất
Thứ tự: việc nào trước · ít bấm · dễ đọc · sang em kế · tin số liệu.

| Vai | Hồ sơ Lớp | Học viên & Lớp |
|---|---|---|
| GVCN | 8·7·8·7·6 | 8·8·8·7·7 |
| GV bộ môn | 6·8·7·8·5 | 7·8·8·6·6 |
| TVV gọi 15 PH | 7·6·8·7·5 | 8·7·8·8·7 |
| TVV mới (`ghep-3`) | 8·9·7·8·6 | 8·9·7·8·6 |
| Lead TVV (`ghep-2`) | 8·8·7·7·8 | 8·6·7·8·8 |
| Head | 8·9·8·8·6 | 7·9·7·8·6 |
| GĐCN (`ghep-3`) | 7·8·7·7·7 | 5·7·5·6·8 |
| CX (`ghep-2`) | 5·6·8·6·5 | 8·9·6·9·9 |

## Lỗi còn mở, đã kiểm lại
| Vai | Bấm gì | Thấy gì | Sửa |
|---|---|---|---|
| Mọi vai | Mở một lớp từ Học viên & Lớp | Ra Hồ sơ Lớp bản A | Mở đúng bản đề xuất |
| CX | Ô ngày thi trống, bấm Lưu | "Đã lưu ngày thi", em vẫn chưa có ngày; Lịch thi cũng vậy | Trống thì không báo; con trỏ vào sẵn ô ngày |
| CX | Mở lớp MB FT 901 | Doãn Quỳnh Anh mai thi nằm ở "Không có việc" | Đưa lên đầu như ở vai TVV |
| CX | Tích HV rồi đổi lọc | HV bị ẩn vẫn còn tích, dễ chuyển lớp nhầm | Đổi lọc thì bỏ tích |
| GĐCN, Head | Lớp CP ELE 47 | Hai em SOS 3 đang có PA mà ghi "Không có việc" | Ghi "Đang làm", tên việc, hạn |
| GĐCN | Lọc Quá hạn; Lead TVV: Lâu chưa trao đổi | Em trễ 28 ngày, em 46 ngày nằm giữa danh sách | Lâu nhất lên đầu |
| Lead TVV | "Thi trong 30 ngày" rồi "Dưới kỳ vọng" | Lọc trước mất, phải dò bằng mắt | Hai lọc cộng nhau |
| Lead TVV | Lịch thi, Chờ KQ | Không nhắc được TVV phụ trách | Thêm Nhắc |
| TVV mới | Ghi nhầm "Không nghe máy" | Câu báo tắt sau 8 giây là hết đường hoàn tác | Sửa, xoá ngay ở dòng lịch sử |
| TVV mới | Hẹn gọi lại 26/12 | Em vẫn đỏ "PH chưa được báo", không thấy hẹn | Ghi "Hẹn gọi 26/12" ở dòng việc |

**P2:** nút "Nhắc" không ghi tên người nhận · "Cần gọi" và "Gấp" không rõ khác gì · bấm "11 dưới Target" ra 21 HV · "Dưới kỳ vọng" và "Dưới Target" là một ý.
**Thừa:** hàng tên GV theo kỹ năng ở đầu lớp (GVCN, TVV); điểm số ở Lịch thi với CX. **Thiếu:** ai xếp lịch, phòng ở đầu lớp (CX); lọc "PH chưa được báo" (Lead TVV); một câu lớp này ổn hay không (GĐCN).
**Giữ:** "Nhắc" tại chỗ, số nợ còn nguyên · Lịch thi theo tuần, "Lưu, HV kế" · tự sang HV kế, chữ gõ dở không mất.
