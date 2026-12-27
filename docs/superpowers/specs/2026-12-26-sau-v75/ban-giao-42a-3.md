# Bàn giao phần 42a-3: panel Case bốn bước, một tên việc

Nhánh `phong/dot-42a-3-ten-viec`. Luật: `plan.md` N520, N521 (chủ SP 27/12); mẫu bước: `thiet-ke/v77/case-mot-tuyen.html`, khung panel cũ giữ nguyên. Không migrate, không đổi quyền.

## Đã làm
| Chỗ | Trước | Sau |
|---|---|---|
| Thân Case | Case, Phương án, Kết luận; kết quả nằm trong thẻ PA | Case → Phương án → Kết quả → Chốt Case. Bước Case xong thì gập một dòng, "Xem Case" để mở |
| MT mới vẫn SOS, quy chế cùng loại | Khung "SOS mới" đứng riêng trên mục Case | Form xác nhận nằm trong thẻ PA đang chạy (`ThePa` `duoi`); mục Case thôi lặp dòng SOS |
| Xác nhận chạy tiếp xong | Thêm một thẻ PA "Xong" chưa từng chạy riêng | Không vẽ thẻ đó (`daGop`); lịch sử Case vẫn ghi |
| Kết quả | Nút ghi, hạn, form, kỳ đã ghi trong thẻ PA | Mỗi PA một dòng ở bước Kết quả (`phanKq`, cổng `oKq`), form và kỳ đã ghi mở ngay đó |
| Tên việc | "Chọn PA", "SOS mới" | Cùng loại PA đang chạy: "Xác nhận PA" ở Công việc, hồ sơ, việc đã xong, tiêu đề panel; trạng thái "Chờ xác nhận PA" |
| Tên bước cuối | "Hoàn thành Case", "Kết thúc Case", "Kết luận" | "Chốt Case" cả web và hướng dẫn. Bản Anh giữ khoá cũ của câu đã lưu trong nhật ký |

## Thao tác TRƯỚC → SAU
Giữ đủ: Xác nhận, Đổi phương án (Thay, Chạy thêm, Giữ), + Thêm PA, sửa từng trường PA, Kết thúc sớm, Mở lại PA, Xoá PA, Ghi kết quả, Nháp kỳ này, Sửa và Xoá kết quả, Hoàn tác, Không cần theo dõi, Chốt Case, Mở lại.
- Chưa tới kỳ: bỏ nút "Ghi kết quả" mờ, còn "Nháp kỳ này" và chữ "mở từ {ngày}".
- Bỏ link "Thông tin PA" trong form kết quả: bấm thẻ PA ở bước Phương án là xem đủ, form không mất.
- PA đang chờ xác nhận chạy tiếp mà chưa tới kỳ: chưa bày "Nháp kỳ này" cho tới khi xác nhận.

## Phép kiểm
`42a1-6d`, `6e`, `6h`, `6i` (`prDot42a1`); sửa phép canh bố cục cũ: `prHoanTacXn`, `prFormPaGon`, `prPilotCase`, `prPilotViec`.

## Để bấm thử cuối
- GV bộ môn, GVCN, Head: mở Case từ Công việc, từ Tuyến, từ hồ sơ HV; xác nhận chạy tiếp, đổi PA, ghi kết quả, chốt Case, mỗi thao tác một lần Hoàn tác.
- Case nhiều PA (hai PA cùng loại), Case Progress có Bổ trợ miễn phí, Case chưa mô tả.
- Ghi cả lô ở Công việc (`CaseLo`): form kết quả nằm ở bước Kết quả.
