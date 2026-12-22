# Đợt 11 · Tuyến Case khi MT mới còn SOS, và gộp việc Case (N331, N332)

Trạng thái: **ĐỀ XUẤT, chờ chủ SP duyệt**. Chưa có mockup, chưa code. Hiện trạng và số đếm: `hien-trang.md`.

## Vì sao
GV phải biết mỗi lần HV trượt lại và tự quyết PA đi tiếp thế nào. Hiện 104 / 197 lần (từ 11/11) MT mới còn SOS mà GV không được hỏi, và không chỗ nào có "Thay".

## Một việc "Chọn PA" cho mọi MT có SOS mà Case còn PA đang chạy
PA từ đâu cũng vậy: quy chế MT cũ, GV tự thêm, Case tự tạo.

| Lựa chọn | PA đang chạy | PA quy chế mới | Head |
|---|---|---|---|
| Chạy thêm PA quy chế | chạy tiếp | thêm | không |
| Thay bằng PA quy chế | khép "Được thay"; kết quả đã ghi giữ, không bắt ghi thêm | thêm | không |
| Giữ PA đang chạy | chạy tiếp; đã hết mốc thì kéo tới MT kế | không thêm | duyệt như nay chỉ khi PA giữ khác loại quy chế; cùng loại thì không |

Chưa chọn: PA đang chạy vẫn chạy, việc vẫn mở. Chọn rồi vẫn Hoàn tác được (N151).

## Các trường hợp
| # | Trường hợp | Đề xuất |
|---|---|---|
| 1 | PA cũ cùng loại PA quy chế mới | vẫn hỏi, chọn sẵn Giữ |
| 2 | PA cũ hết mốc đúng lần thi này ("đến MTn", "1 tháng") | vẫn hỏi, chọn sẵn Thay |
| 3 | PA cũ khác loại, chưa hết mốc | vẫn hỏi, chọn sẵn Chạy thêm |
| 4 | Từ 2 PA đang chạy | chọn Thay thì tick PA nào bị thay |
| 5 | Đủ 3 PA (N157) | Chạy thêm mờ kèm lý do; Thay, Giữ vẫn chọn được |
| 6 | HV có hai Case cùng kỹ năng đang mở | hỏi MỘT lần, hiện PA của cả hai Case |
| 7 | HV SOS nhiều kỹ năng | mỗi kỹ năng một việc (N332) |
| 8 | PA cũ đang chờ Head duyệt | lựa chọn mới thay yêu cầu cũ; yêu cầu cũ tự rút |
| 9 | Case không còn PA chạy | không hỏi ba ô, vào thẳng Xác nhận PA quy chế như nay |
| 10 | MT mới hết SOS ở kỹ năng đó | như nay: PA sang Kết quả cuối |
| 11 | Case đã đóng rồi SOS lại | như nay: Case mới nối Case cũ |
| 12 | Vắng, kỹ năng bị huỷ | không hỏi (không có điểm) |
| 13 | Lộ trình mới | như nay: Case cũ tự đóng (N182) |

Cần kiểm lúc viết kế hoạch code: sửa điểm MT làm mất SOS khi GV chưa chọn / đã chọn · HV chuyển lớp giữa chừng (việc sang GV lớp mới).

## Gộp việc Case (N332)
Khoá gộp: loại việc + kỹ năng + lớp + lượt MT (Kết quả PA thêm hạn).
- Dòng "n HV" ở Công việc, Nhắc việc, hồ sơ lớp, panel nhóm, khối "PA đang chạy": theo khoá trên.
- "Xác nhận cả · n HV": chỉ HV cùng khoá và cùng loại PA; máy chủ cũng kiểm.
- "Dùng chung cho {kỹ năng}" ở Mô tả Case (GV góp ý 03/12): giữ ô, bỏ tick sẵn.
- Giữ như nay, vì là việc của MỘT HV hoặc người dùng tự tick: PA Bổ trợ chung nhiều môn, Phối hợp SOS, Trao đổi với PH, Head duyệt nhiều thẻ.

Hệ quả phải báo: GV thấy nhiều dòng hơn (Kết quả PA toàn web 249 → 316 dòng trên bản chép).

## Bước kế
Chủ SP duyệt → mockup màn Chọn PA (K10) → duyệt → kế hoạch code Đợt 11, sau Đợt 10.
