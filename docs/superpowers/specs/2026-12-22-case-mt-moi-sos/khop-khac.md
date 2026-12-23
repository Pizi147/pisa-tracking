# Đợt 11 · Case và PA khi MT mới vẫn SOS: khớp / khác

Mockup: `thiet-ke/v53/chon-pa.html`, Cách 1 (chủ SP đã duyệt). Ảnh cặp mockup | web để ở máy, không commit.

## Thao tác TRƯỚC → SAU

| Thao tác | TRƯỚC | SAU |
|---|---|---|
| MT mới vẫn SOS, PA cũ còn chạy | Case dùng lại im lặng, không hỏi GV | Một việc "Chọn PA" cho GV bộ môn, mỗi MT hỏi một lần; PA cũ chạy nguyên tới khi GV chọn |
| Biết vì sao phải chọn | Không có | Ba dòng SOS cũ → mới · Điểm cũ → mới, kỳ vọng · Quy chế |
| Xử lý PA đang chạy | Xác nhận PA mới, PA cũ tuỳ nơi | Chạy thêm · Thay · Giữ, máy chọn sẵn, đổi được; mỗi PA ghi rõ "Được thay" hay "Chạy tiếp" |
| Hai PA trở lên, chọn Thay | Không có | Tick từng PA muốn thay |
| Đủ 3 PA | Báo lỗi khi lưu | Chạy thêm mờ, ghi "Đã đủ 3 PA"; Thay, Giữ vẫn bấm được |
| Giữ PA khác loại quy chế | "Đề xuất PA khác" | Giữ + Lý do → Head duyệt, im 3 ngày thì theo GV. "Đề xuất PA khác…" vẫn còn |
| Hoàn tác Xác nhận PA | Có | Giữ; trả đúng mọi cột của PA. Còn Hoàn tác thì bấm ô khác là đổi lựa chọn |
| Nội dung cụ thể, Bắt đầu | Có | Giữ. Bảng nhiều HV: Bắt đầu lùi ngày (tới 30 ngày) nay được lưu đúng, trước đây bị bỏ qua. Form một HV vẫn chỉ chọn từ hôm nay |
| Người dạy, Số buổi khi chọn PA | Phải điền | Không hỏi. PA đã có sẵn thì vẫn hiện để sửa / xoá |
| Ghi Kết quả PA | Số buổi, Tutor bắt buộc | Vẫn có ô, để trống được; Nội dung vẫn bắt buộc |
| Trang Tutor | Lần ghi nào cũng có số buổi | Lần ghi để trống không cộng buổi, hiện "—" |
| Bổ trợ nhiều môn | Tick "Dùng chung cho …", ghi một môn chép sang môn kia | Bỏ tick; mỗi môn một dòng Kết quả riêng. Mini Test vẫn một dòng chung |
| Kết thúc sớm một PA khi bộ còn PA khác chạy | Hỏi Mini Test / "Không làm", bỏ luôn bài của cả bộ | Không hỏi; Mini Test sang PA còn lại, PA cuối của bộ mới được "Không làm" |
| Admin ghi hộ Mini Test (N324) | Khép việc Kết quả của cả nhóm | Mỗi người dạy vẫn phải tự ghi Kết quả PA của mình |
| ⋯ Ghi kết quả… · Đề xuất PA khác… · Không cần theo dõi… | Có | Giữ, đúng chỗ cũ |
| Xác nhận PA nhiều HV | Bảng; Nội dung, Người dạy, Bắt đầu chung; Sửa riêng | Giữ; bỏ Người dạy chung (N339). Có PA đang chạy thì thêm cột ba lựa chọn, SOS và điểm cũ → mới |
| "‹ Từng HV", bỏ tick từng HV, Hoàn tác cả lô | Có | Giữ; qua lại hai màn không mất chữ và lựa chọn, HV đã lưu ở màn này rời màn kia |
| Dòng gộp Case ở Công việc | Gộp theo lớp, lẫn kỹ năng và loại PA | Chỉ gộp khi giống hết loại việc, kỹ năng, lớp, MT, loại PA |
| Ô kỹ năng ở dòng Case Writing | W cho cả Task 1, Task 2 | W1 / W2; Case ghi Writing chung và dòng chấm, nhập điểm vẫn W (PTA chốt, chờ chủ SP xem) |
| "PA đang chạy" | Gộp theo lớp + hạn | Gộp theo lớp + hạn + kỹ năng + MT + loại PA, dòng ghi đủ các ý đó |
| "Chọn PA" ở bảng Số liệu (Phân tích) | Xác nhận thẳng một nút | Mở panel để thấy PA đang chạy; Xác nhận PA thường vẫn một nút |
| Việc trao đổi / gặp / gọi của MT cũ | Nằm lại | Tự đóng "Thay bởi MTn", vẫn mở xem và Khôi phục được; họp đã xếp lịch giữ |

## Truy vết khung → thành phần

| Khung mockup | Thành phần | |
|---|---|---|
| ① Panel một HV: SOS, Điểm, Quy chế | `CasePanel.tsx`, `dongSosMoi` | KHỚP |
| ① PA đang chạy + ba ô | `KhoiChonPa.tsx` | KHỚP |
| ① Hai PA, tick để thay | `KhoiChonPa.tsx` | KHỚP |
| ① Giữ khác loại: Lý do, Gửi Head | `CaseSosControls.tsx` | KHỚP |
| ① Đã lưu · Hoàn tác, đổi lựa chọn | `CaseSosControls.tsx`, `KhuonViec.tsx` | KHỚP |
| ② Nhiều HV một bảng | `XacNhanPaLo.tsx` | KHỚP; nút Xác nhận ở chân panel, thẳng mép hộp trên |
| ③ Khối Case ở việc chính | `KhoiCasePa.tsx` | KHỚP |
| Dòng gộp ở Công việc | `gopViec.ts`, `CaseLo.tsx`, `PaDangChay.tsx` | KHỚP |

## Khác mockup (có lý do)

- Ba dòng SOS · Điểm · Quy chế nằm ở chặng Case của panel, không lặp lại trong thẻ PA (K6).
- ⋯ (Ghi kết quả, Đề xuất PA khác, Không cần theo dõi) mockup không vẽ, web giữ (K11).
- Case chưa có Mô tả thì thẻ Chọn PA mờ, ghi "chờ Mô tả Case" như trước. Máy chủ chỉ chặn khi Case chưa có nguyên nhân; đủ nguyên nhân mà thiếu Mô tả thì vẫn chọn được (có từ trước, chờ chủ SP).
