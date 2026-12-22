# Bàn giao · dot-10a (Đợt 10, Việc 1, 2, 3, 5, 6)

Nhánh `claude/dot-10a-han-nhac-viec-2ff861`, gốc `91ba7cfb9`. Kế hoạch: `ke-hoach-dot-10.md`. Việc 4, 7–11 là của `dot-10b`.

## Trạng thái
| Việc | Trạng thái | Phép kiểm |
|---|---|---|
| 1 · Hạn mới chỉ áp việc mới | xong | `prDot10` (Dot10-1a…1i) |
| 2 · Hạn có giờ | chưa làm | |
| 3 · Khung Nhắc việc | chưa làm | |
| 5 · Hạn chuyển lớp theo tuần vào lớp | chưa làm | |
| 6 · Head không duyệt thì làm theo người gửi | chưa làm | |

## Việc 1: việc đang mở không đổi hạn
Danh sách Công việc của 85 người, cùng một bản chép, mã trước và mã sau (đã migrate). So khoá việc, hạn, trạng thái Muộn:

| Ngày giả | Số việc trước / sau | Muộn trước / sau | Lệch |
|---|---|---|---|
| 23/12/26 (ngày lên bản) | 19.328 / 19.328 | 12.623 / 12.623 | 0 |
| 25/12/26 (sau ngày áp dụng) | 19.328 / 19.328 | 14.056 / 14.056 | 0 |

- Migrate thêm bản hạn mặc định mới, áp việc sinh từ hôm sau ngày lên bản; khoá `pr_dot10_ngay_ap_dung` giữ ngày đó, Việc 6 dùng lại (rỗng = áp từ đầu, chỉ ở dữ liệu demo).
- Quản trị › Hạn mặc định sau khi lên bản: các dòng đổi hiện "gốc: 5 ngày · Về gốc".
- Chữ hướng dẫn hiện số mới ngay lúc lên bản, sớm hơn ngày áp dụng một ngày.
- Giới hạn: việc Trao đổi với PH về vi phạm sinh trong 2 ngày đầu sau ngày áp dụng, nếu HV Tạm dừng rồi Quay lại thì được cộng 4 ngày thay vì 2. Không việc nào bị ngắn hạn.
