# Bản đề xuất: đi thử theo vai, so với A, B, C

**Kết luận** (người thử là AI đóng vai, không phải người dùng thật)
1. Hồ sơ Lớp: bản đề xuất chưa thắng. Head xếp đầu; GVCN, TVV, GV bộ môn xếp thứ ba, sau A và B.
2. Học viên & Lớp: bốn vai đều dùng được ngay, TVV nói "đổi ngay" vì gom PH cần gọi của mọi lớp vào một danh sách.
3. Đề xuất thua ở chỗ xử lý một HV: phải lưu hai lần, bắt gõ chữ, chọn sẵn kỹ năng của người khác. A và B gọn hơn ở đúng chỗ này.
4. Đề xuất hơn ở màn đầu: thoáng, dễ đọc nhất, một bảng thấy cả học thuật và phối hợp.
5. Khuyên: giữ màn đầu của bản đề xuất, lấy khung xử lý HV của B và cách gọi PH của A.

Thử trên mốc `ghep-1`; chỗ nào ghi "đã sửa" là tôi bấm lại trên bản `15546e356`. Mỗi vai một model, thứ tự mở bốn bản khác nhau. Vai CX đang thử lại, sẽ thêm vào.

## Xếp hạng Hồ sơ Lớp
Mỗi vai làm cùng một bài ở cả bốn bản: chỉ ba HV cần trước, xử lý một HV, sang HV kế. Số trong ngoặc: điểm chung / số lần bấm.

| Vai (model) | Nhất | Nhì | Ba | Tư |
|---|---|---|---|---|
| GVCN (Opus) | B (8 / 5) | A (7,5 / 4) | Đề xuất (7 / 7) | C (6,5 / 6) |
| TVV gọi 15 PH (Fable) | A (9 / 2) | B (8 / 2) | Đề xuất (7 / 4) | C (6 / 2) |
| Head (Sonnet) | **Đề xuất (8 / 1)** | A (7 / 1) | C (6,5 / 1) | B (6 / 2) |
| GV bộ môn Speaking (Sonnet) | A (7,5 / 7) | B (7 / 6) | Đề xuất (6 / 11) | C (5 / 10) |

A được hai vai xếp nhất và không vai nào xếp dưới nhì. B kém nhất với Head vì phải mở từng HV.

## Điểm bản đề xuất
Thứ tự: việc nào trước · ít bấm · dễ đọc · sang em kế · tin số liệu.

| Vai | Hồ sơ Lớp | Học viên & Lớp |
|---|---|---|
| GVCN | 8·7·8·7·6 | 8·8·8·7·7 |
| TVV | 7·6·8·7·5 | 8·7·8·8·7 |
| Head | 8·9·8·8·6 | 7·9·7·8·6 |
| GV bộ môn | 6·8·7·8·5 | 7·8·8·6·6 |

## Lỗi còn mở, không có P0
| Vai | Bấm gì | Thấy gì | Sửa |
|---|---|---|---|
| TVV | "PH đồng ý" khi chưa gõ | Bị chặn "Chưa ghi PH nói gì"; A, B, C đều cho lưu | Cho lưu, hoặc điền sẵn như A |
| TVV | Mở Lục Bảo Long | Ghi chú "Bố khó tính…" không hiện, nằm sau nút Ghi chú TVV | Hiện sẵn trong khung gọi |
| TVV | Thẻ "Thi trong 30 ngày" | Ghi 4 mà ra 8 HV, có HV của TVV khác | Giữ phạm vi "Của tôi" |
| TVV | Màn đầu | Doãn Quỳnh Anh mai thi nằm ở "Không có việc" | Đưa lên đầu, ghi đã nhắc PH ngày nào |
| GV bộ môn | "+ Case" của HV | Chọn sẵn Reading, người làm Thanh Hải; thầy dạy Speaking | Chọn sẵn kỹ năng và tên người đang mở |
| GVCN | Xử lý SOS 2 | "Mở tuyến" rồi "Thêm" là hai lần lưu, không sang HV kế* | Một khung, nút "Lưu, HV tiếp" như B |
| GVCN | Cuối khoá | Báo 11 HV chờ, không nói ai chốt* | Ghi "Leader chốt", đánh dấu dòng nháp |
| GV bộ môn | HV SOS 2, SOS 3 chưa có Case | "Không còn việc với…"* | Nhắc "chưa có Case Speaking" |

\* Người thử thấy trên `ghep-1`, tôi chưa bấm lại trên bản mới. Các dòng còn lại tôi đã bấm lại, vẫn còn.

Đã sửa đúng: báo cáo PH chưa có nhận xét không còn tính xong · số Lệch nhịp hai trang khớp · nhắc một người, HV vẫn ở Lệch nhịp nếu người kia còn việc.

## P2
Tab Điểm mở sẵn Reading cho GV Speaking · Phân nhóm "Có việc gấp" có lớp mà cột Gấp là "–" (CP FT 924, vì thiếu GV) · danh sách HV của "+ Vi phạm" không có ô tìm · "✓ Đã nhắc" bấm được để gỡ nhưng không giống nút · đang lọc SOS thì nút ghi "Cả lớp 8" dù lớp 20 HV · "Đóng Case" nằm sát "Lưu".

## Thừa, thiếu
Thừa: hàng tên GV theo kỹ năng ở đầu mọi tab (GVCN, TVV); % của kỹ năng khác với GV bộ môn.
Thiếu: "thi trong 14 ngày" (GVCN, TVV); chờ bao nhiêu ngày và đã nhắc lúc nào (Head); lần vi phạm trước ngay lúc chọn mức (GVCN).

## Giữ
Cột "Việc kế tiếp" kèm một nút · nhập điểm bằng Enter, tự nhảy ô · Lệch nhịp gom theo người, "Nhắc …, n HV" · Hoàn tác trả đủ chữ đã gõ · Lịch thi theo tuần có số dưới Target.
