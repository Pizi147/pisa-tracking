# Bàn giao 71j · Trang Công việc (mục 14) và số bước SOS (K9-L10)

Nhánh `claude/dot-71j-trang-cong-viec`, mở từ `claude/dot-71-lan-2` (`7ccdfd946`). Không mở PR. Chưa chạy `npm run check` đầy đủ.

## Đã sửa, theo cái thấy trên màn
| Lỗi | Trước | Sau |
|---|---|---|
| K2-L04 · gõ tìm rồi bấm mục ngay | 0,3 giây sau nhảy về mục cũ | ở đúng mục vừa bấm, chữ tìm còn |
| K2-L05 · đổi Của tôi → Của GV, Tất cả | "Không còn việc đang mở" trong lúc tải | khung chờ, hết tải mới ra danh sách |
| K2-L06 · ngày thi ở HV của tôi | chỉ hiện khi thi cùng tháng | hiện khi còn 0 đến 21 ngày, qua tháng, qua năm |
| K2-L07 · ô tìm ở HV của tôi | "nguyen" ra 0 HV, mã lớp ra 0 HV | không cần dấu; tìm được theo mã lớp |
| K2-L10 · Đang theo dõi khi lọc lớp, tìm | đầu trang 2, cột trái 4 | cùng 2 |
| K2-L11 · người khác vừa đổi Phụ trách | hộp vẫn mở, dòng vẫn ghi người cũ | hộp đóng, báo "Vừa đổi sang [tên]", dòng về đúng người hoặc rời danh sách |
| K2-L11 · bấm việc đã giao người khác | đóng khung, dòng vẫn còn | danh sách đọc lại khi đóng khung |
| K2-L13 · Chấm Test | một kỹ năng "n bài", nhiều kỹ năng "n HV" | luôn "n bài"; một HV thì ghi tên |
| K2-L14 · dòng gộp ở Đang theo dõi | mũi tên trần, "1 HV" | ô mũi tên như danh sách việc; một HV thì ghi tên |
| K9-L10 · dòng Chọn bước SOS | Head từ chối bỏ bước mà vẫn "3/4" | "4/4", luôn bằng "Chọn a/b" ở Đổi bước |

Không mã nào đã hết nhờ 71f: 71f làm L01, L02, L03, L09, L12.

## Bác một phần
- **K2-L13:** người rà đề xuất "n HV". Khung v75 đã duyệt ghi "n bài" (`thiet-ke/v75/y/c-0-chung.js:164`), nên theo khung.
- **K2-L14, chữ đậm nhạt:** "Phối hợp SOS" đậm, MT nhạt là đúng khung v75 (`a-4-sos.js`). Giữ.

## PTA cần biết
1. **`tocDo.run` đang đỏ một mục ở `7ccdfd946`, có từ trước nhánh này.** TD4-a (ảnh chụp danh sách Công việc) lệch tám mã. Chạy ba bản trong cùng ngày: `38c82d2b1` đạt; `7ccdfd946` đỏ; nhánh này đỏ với đúng tám mã như `7ccdfd946`. Vậy lệch sinh ra khi ghép các nhánh, chưa tìm trường nào đổi. Cần xem rồi chụp lại mã ở nhánh gộp, nếu không `npm run check` sẽ đỏ.
2. **K2-L06:** ngày thi đã qua mà chưa ghi Đã thi thì không còn chip (trước còn hiện tới hết tháng). HV đang SOS vẫn chỉ có chip SOS, phần này chờ chủ SP.
3. **K9-L10:** bước thêm tay sau khi mở tuyến cũng được tính, như ở Đổi bước. HV vào Lưu trữ hoặc MT mới thay thì giữ số đã chọn.

## Câu hỏi logic (K19)
| Câu | Trả lời | Phép kiểm |
|---|---|---|
| Hai chỗ đếm cùng một thứ có bằng nhau không | bằng: Chọn bước = Đổi bước; cột trái = đầu trang | D71j-8, D71j-10, 41b-8a |
| Hai người cùng sửa có ghi đè im lặng không | không: máy chủ vẫn chặn như cũ, web đọc lại người mới | D71j-9; thử thật hai người |
| Quyền, dữ liệu lưu có đổi không | không: máy chủ chỉ đổi cách đếm để hiện, không đổi đường ghi, không migrate | – |
| BPXL có thấy thêm tên kỹ năng, lý do không | không | 42a1-1d, 41b-8a |

## Tốc độ + compute
- Gõ tìm và đổi mục: đo trên màn, `/my-work` không gọi thêm lần nào.
- Không thêm câu SQL; câu đọc lần chọn bước bớt hai cột.
- Đổi người bị trùng: đọc lại hộp một lần và danh sách một lần. Mở việc đã giao đi: danh sách đọc lại một lần, chỉ khi nó còn ghi là của mình.
- `tocDo.run`: 98 mục đạt, một mục đỏ có sẵn (mục 1 ở trên), không nâng trần nào.

## Đã kiểm
- `prDot71j` 9 ca và D71j-10 trong `prDot42a1`: đỏ trước khi sửa, nay đạt.
- 140 tệp phép kiểm có đọc các tệp vừa sửa: đạt hết, sau khi sửa ba ca cũ:
  - `prDot42a2` 9c so nguyên chuỗi mã cũ của số Đang theo dõi.
  - `prDot41b` 8a: số bước nay tính cả bước họp thêm tay, 3/4 thành 4/5.
  - `prDot61f` D61-78 đếm cứng số chỗ đọc lại danh sách, 2 thành 3.
- `typecheck` đạt. Máy kiểm giao diện trên bảy tệp vừa sửa: 14 "phải sửa", 9 "nên xem", bằng đúng bản trước.
- Mở màn tối: 1440 cặp trước / sau trên cùng dữ liệu thử, 1280 không tràn ngang. Ảnh ở scratchpad, thư mục `anh/71j`.
- **Chưa xem trên màn:** dòng Chọn bước SOS (K9-L10), khung việc đã giao người khác (nửa sau K2-L11), và Chấm Test nhiều kỹ năng so trước với sau (K2-L13; trên bản mới có thấy một dòng L R W ghi "24 bài"). Ba chỗ này chỉ kiểm bằng máy. Chưa thử trên bản chép thật.

## `ponytail:`
Không có chú thích mới.

## Để bấm thử cuối
- GV hoặc Head: gõ tìm rồi bấm ngay mục khác, màn không nhảy về.
- Head: Của tôi → Của GV lúc mạng chậm, thấy khung chờ.
- TVV cuối tháng: HV thi đầu tháng sau có ngày thi; tìm HV không dấu, tìm theo lớp.
- Head và Quản trị cùng đổi Phụ trách một dòng: người sau thấy tên người mới.
- GVCN xin bỏ bước SOS, Head từ chối: dòng Chọn bước ghi đủ số bước.
