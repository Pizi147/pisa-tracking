# Bàn giao 75a · N578: Báo cáo PH nhiều lớp chung một dòng

Nhánh `claude/dot-71f-cong-viec`. Phép kiểm `server/src/tests/prDot75a.tests.ts` (trước khi sửa đỏ cả năm). Chưa chạy check đầy đủ, chưa mở PR, chưa deploy.

## Đã sửa
- **Dòng "n lớp"**: từ hai lớp trở lên, cùng kỳ báo cáo, cùng khoảng hạn, cùng người giữ (và cùng Khẩn hay không) → một dòng "2 lớp · Báo cáo PH · Tháng 12". Sửa ở hàm gộp chung `gopDeHien` (`shared/domain/gopViec.ts`), không có đường gộp thứ hai.
- **Bấm mở ra từng lớp**: mã lớp và "3/10 HV" (HV đã viết đủ phần của người giữ / tổng). Bấm một lớp mở đúng panel viết của lớp đó. Mỗi lớp vẫn là một việc: số ở menu, đầu mục, badge không đổi.
- **Lớp vừa viết xong** nằm cuối nhóm, không tính vào "n lớp"; xong hết thì ra từng dòng (như dòng "n HV", N409).
- **Hai kỳ khác nhau của cùng một lớp** không gộp thành "2 lớp".
- Dòng một lớp đứng riêng cũng ghi "3/10 HV" thay "Cả lớp", như mẫu. Người chỉ còn giữ một HV thì vẫn ghi tên HV đó.
- Máy chủ thêm `hvBc` (đã đủ / tổng) cho dòng Báo cáo PH, lấy từ số đã đếm sẵn, 0 câu SQL thêm.

## Khung Nhắc việc
- Báo cáo PH cùng kỳ của nhiều lớp chung một dòng "2 lớp · Progress · W2 SEP", cùng phép gom với trang Công việc (`gomNhacViec` → `gopDeHien`). Bấm dòng thì xổ ra từng lớp ngay tại chỗ; bấm một lớp mở đúng panel viết của lớp đó, khung vẫn mở và đánh dấu lớp đang làm.
- Dòng nhóm là nút thật (`aria-expanded`, `aria-controls`), lớp con nằm trong `.nv-con`. Hình theo bản Sau của `thiet-ke/v80/so-viec-menu.html`, chỉ phần dòng "n lớp"; các phần khác của mẫu chưa duyệt nên giữ như web.
- Số ở khung không đổi: vẫn đếm từng lớp.

## Sửa sau rà mã (31/12)
| Lỗi | Sau khi sửa | Phép kiểm |
|---|---|---|
| P2 · lớp vừa viết xong vẫn ghi "3/10 HV" | ghi "10/10 HV", trong nhóm và khi đứng riêng, ở Công việc và Nhắc việc | D75a-4, 5, 6 |
| P3 · khoá nhóm có dấu cách, làm hỏng `id` / `aria-controls` | thay bằng `_`, như khoá "n HV" | D75a-1, 6 |

## Bảng K19
| Mã câu | Trả lời | Phép kiểm |
|---|---|---|
| Có việc nào mất khỏi danh sách không | Không: mọi người của dữ liệu mẫu, mỗi việc có mặt đúng một lần | D75a-3, D25d-1g |
| Số có đổi không | Không: `donViDem` đếm từng lớp | D75a-2, D75a-5 |
| Việc nào không được chung dòng | Khác kỳ, khoảng hạn, người giữ, Khẩn | D75a-1 |
| Mở, lưu riêng từng lớp | Có: dòng con là chính việc của lớp | D75a-4, ảnh `sau-mo-lop-1440` |

## Tốc độ + compute
Không thêm request, không thêm câu SQL. Mở khung Nhắc việc và xổ dòng "n lớp": 0 request (trước cũng 0), chuông không đổi. `tocDo.run` 99 mục đạt; băm TD4-a bỏ trường mới `hvBc`, 11 băm cũ trùng (không chụp lại).

## Kiểm
- Phép kiểm liên quan: 77 tệp. Đỏ còn lại là bốn ca có sẵn khi chạy lẻ nhóm (`sosV3` ×3, `keHoachTest`), đỏ cả ở mã trước đợt này.
- Phiên giả của `prDot25d` thiếu ngày hôm nay (app thật luôn có), nên dòng Kết quả PA vẽ lỗi ngay khi phép kiểm chạm tới. Đã thêm ngày vào phiên giả; không phải lỗi trên app.
- Máy kiểm: 3 chỗ "phải sửa" có từ trước (dòng bấm được bằng chuột, bên trong có nút thật cho bàn phím).

## `ponytail:`
Không có chú thích mới.

## Để bấm thử cuối
- GV nhiều lớp, cuối tháng: xổ dòng "n lớp", viết xong một lớp → lớp đó xuống cuối nhóm, số giảm một; Hoàn tác thì về lại.
- Head xem "Của GV": hai GV cùng lớp là hai dòng riêng.
- Khung Nhắc việc: xổ "n lớp", viết xong một lớp ngay từ khung → lớp đó ghi "✓ Xong" ở cuối nhóm (mới có phép kiểm, chưa bấm hết luồng viết).

**Lượt Nhắc việc (31/12):** 63 tệp phép kiểm liên quan; 14 ca đỏ đều có sẵn khi chạy lẻ nhóm (`sosV3` 3, `keHoachTest` 1, `prSos` 1, `prYt4` 9). `tocDo.run` 99 mục đạt, `typecheck` đạt, máy kiểm giao diện bằng đúng bản trước. Phép kiểm mới đỏ trước khi sửa (D75a-1, 4, 5, 6).
