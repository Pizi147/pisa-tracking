# Đợt 89 · Panel Bàn giao gọn lại (N618 đến N620)

Nhánh `claude/dot-89`, worktree `.claude/worktrees/dot-89`. Không migrate. Mẫu: `thiet-ke/v81/ban-giao.html` (nút "Mẫu mới"), **chủ SP duyệt 02/01 (N621)**.

## Đã xong trong nhánh (không cần duyệt)
- Panel Bàn giao của lớp cũ và dải ở Hồ sơ lớp bỏ HV đã tạm dừng mà phiếu chưa xác nhận (N539 ①), cùng số với việc. GV lớp mới vẫn đọc được phiếu đó (57b-1).
- N619: Mô tả việc Trao đổi với PH khi chuyển lớp kể các HV cùng lần chuyển do cùng người giữ việc báo PH, mỗi HV sang lớp nào, tuần nào. Một HV thì một câu có tên. Báo lại, huỷ: chỉ HV đó. Dữ liệu đi cùng câu đọc việc, không thêm câu.
- N620: ô gõ trong phiếu Bàn giao về nét thường.
- Phép kiểm: `prDot89.tests.ts`.

## Panel theo mẫu, đã làm (`BanGiaoPanel.tsx`, `banGiaoChung.tsx`, `index.css`)
| Trước | Sau |
|---|---|
| Ba nhóm Thiếu nhận xét, Chờ bạn xác nhận, Đã xác nhận (v80) | Một khối mỗi lớp mới, đầu khối ghi lớp, tuần, số HV. Trong khối HV thiếu đứng trước, xếp một lần lúc mở |
| "L, W2 chưa viết · chờ W1" ở từng dòng | Cột L, R, W1, W2, Nhận xét theo môn của lớp: ✓ đã viết, vòng vàng mình chưa viết, vòng xám người khác chưa viết, "–" cùng GV ở lớp mới. Bấm dấu thì mở đúng ô đó; dấu không nằm trong chuỗi Tab, có tên đọc được |
| HV đã xác nhận gom nhóm gập | Ở nguyên chỗ, tên mờ, ✓ tròn ở chỗ ô chọn, vẫn giữ dấu; mở ra thấy ai xác nhận, ngày, Mở lại |
| Ô chọn chỉ hiện khi có hai HV đủ | Luôn chừa chỗ, HV đủ nhận xét là có ô chọn |
| ✕ bỏ bàn giao ở từng dòng | Nút "Bỏ bàn giao" bên phải, cuối phần mở của HV |
| Hạn lặp ở từng kỹ năng | Chỉ ghi khi khác hạn của việc |
| "✓ Đã lưu · Hoàn tác" ở hàng vừa ghi | "Hoàn tác" thay chỗ ngày sinh, tên không co |
| (chưa có) | Ghim hàng cột và đầu khối lớp mới khi cuộn; cuộn tới HV thì chừa phần ghim |

Giữ: Tab sang HV thiếu kế, không nhảy hàng lúc đang gõ, lỗi lưu, người khác vừa sửa, Dùng cho n HV, Chỉ xác nhận HV này, xác nhận thay, chỉ xem, chờ người khác xác nhận, nhiều đợt (mỗi khối là lớp và tuần). Bàn giao khi đổi GV không đổi bố cục.

Ba vai soi 02/01: bốn chỗ vướng đã sửa vào mẫu. Không thêm dòng "ai còn nợ" vì Tuyến ngay dưới đã ghi.

Thêm lúc dựng: ghim cả tên HV đang viết; cột S có khi lớp học Speaking; "Mở lại" đứng cùng dòng "ai xác nhận · ngày".
