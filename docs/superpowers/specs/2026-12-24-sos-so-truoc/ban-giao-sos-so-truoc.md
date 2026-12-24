# Bàn giao · SOS so với MT trước (N426)

Nhánh `claude/sos-so-truoc`. Kế hoạch: `ke-hoach.md`; đối chiếu khung: `khop-khac.md`. Số PR, sha và kết quả check ở mô tả PR. **Ảnh đã được duyệt trong phiên 24/12 (PR 3430). PTA đã đo trên bản chép, số khớp khung. Chưa gộp: PTA gộp.** Không migrate, không sửa dữ liệu cũ.

## Đã làm

| Việc | Kết quả |
|---|---|
| 1 | Máy chủ tính ba cột Tiến bộ, Giữ nguyên, Kém đi cho Fast Track. MT trước ở ngoài khoảng tuần hoặc ở lớp khác chỉ dùng để so, không vào cột nào |
| 2 | Nhóm cột "So với MT trước" trên bảng, trong Cột hiện, trong Excel, trong nút cách tính ở đầu thẻ bảng |
| 3 | Bấm số mở danh sách HV chia nhóm. Người Xếp lịch xem ngoài chi nhánh chỉ thấy mức SOS ("SOS 3 → Đạt"), máy chủ không gửi điểm |
| 4 | Ô đoạn "Xem theo" ở đầu thẻ bảng thay ô thả xuống, cả Fast Track và Lớp thường |

Phép kiểm: `server/src/tests/soTruoc.tests.ts`, ST-1 đến ST-10. ST-1 đến ST-9 đã thấy đỏ trước khi sửa. **ST-10 chưa từng đỏ vì đúng lý do**: hai lần đỏ đầu là lỗi viết phép kiểm, nên nó chỉ giữ cho link cũ không hỏng về sau.

Phép kiểm cũ có sửa: `prPb2a` (danh sách cột), `prPtPanel` (ba cột có kiểu panel riêng), `prBpxl` (thêm một cột vào vòng thử quyền), trần ở `tocDoDuong.ts`.

## Tốc độ

| Đường | Câu SQL trước → sau | Dòng đọc trước → sau |
|---|---|---|
| Bảng Fast Track, quản lý một chi nhánh | 8 → 9 | 623 → 714 |
| Bảng Fast Track, Quản trị | 8 → 9 | 771 → 1055 |
| Bảng Lớp thường | 9 → 9 | không đổi |
| Panel cột cũ Fast Track (lượt MT) | 11 → 12 | 888 → 892 · 1613 → 1620 |
| Panel cột cũ Fast Track (Listening) | 12 → 13 | 829 → 833 · 1451 → 1458 |
| Panel mới Giữ nguyên | 12 | 795 · 1477 |

Panel cột cũ thêm một câu vì dùng chung hàm tính với bảng (`tinh`).

## Cách hiểu luật, PTA xem lại

- MT trước = MT đã có điểm, chưa huỷ, liền trước trong cùng lộ trình. MT chưa chấm thì bỏ qua để tìm MT trước nó; MT thiếu điểm hoặc KCK thì chặn, không so nhảy.
- "Thiếu điểm" hiểu đúng như cột Thiếu điểm của bảng. MT còn thiếu một kỹ năng nhưng mức SOS đã chốt (thêm điểm cũng không đổi mức) thì vẫn so, OVR hiện "—". Vẫn SOS mà một trong hai MT chưa có OVR thì vào nhóm "chưa tăng".
- Vì ba cột ghi theo lượt nên một HV thi ba đợt trong khoảng có thể đếm hai lần. Đầu panel ghi cả số lượt và số HV.
- MT có điểm mà không có tuần thì không được lấy làm MT trước. Chưa gặp ở dữ liệu mẫu.

## Để bấm thử cuối

| Vai | Bấm | Phải thấy |
|---|---|---|
| Quản trị, Head | Phân tích › SOS, đổi Tuần · Đợt Test · Lớp · Chi nhánh | Tổng ba cột mới không đổi giữa bốn cách xếp |
| Quản trị, Head | Bấm số ở Tiến bộ, Giữ nguyên, Kém đi, ở hàng lớn, dòng con, hàng Tổng | Số dòng trong danh sách bằng số vừa bấm |
| Quản trị | Trong danh sách bấm tên, lớp, "MT2", OVR; rồi Quay lại | Mở đúng nơi, quay lại đúng bảng |
| Head | Chọn khoảng tuần chỉ có MT3 | Vẫn so với MT2 ngoài khoảng, Lượt MT chỉ đếm MT3 |
| Người có quyền Xếp lịch | Xem chi nhánh khác, bấm ba cột mới | Chỉ tên, lớp, "SOS 3 → Đạt", không điểm |
| Người từng tắt một nhóm ở Cột hiện | Mở lại trang | Nhóm cũ vẫn tắt, nhóm mới hiện |
| Quản trị | Xuất Excel | Ba cột sau Kết quả, đúng số trên bảng |

## PTA thử trên bản chép

Dữ liệu mẫu ở cloud chỉ có 1 lượt Tiến bộ, 4 Kém đi (đều Mới SOS), 35 Giữ nguyên. Vì vậy ảnh panel Tiến bộ chỉ có một dòng, nhóm "Nhẹ hơn" và "Nặng hơn" chưa lên ảnh (có phép kiểm ST-8).

1. Mở bản chép của `mig.sqlite`, so số ba cột với số trong khung v68 (Cẩm Phả, W1 OCT đến W4 DEC): Tổng 14 · 75 · 29. Lệch thì xem HV nào thi trước W1 OCT.
2. So mọi cột cũ với bản main trên cùng bộ lọc: phải bằng nhau.
3. Mở panel Kém đi, xem nhóm "Nặng hơn" có dòng và chữ không tràn ở 1280.
4. Đếm lượt có điểm mà `week_start` trống; có thì báo lại, vì lượt đó không được dùng làm MT trước.

## Thấy mà không sửa

- Tắt nhóm Kết quả ở Fast Track rồi sang Lớp thường thì bảng Lớp thường trống cột, và ở đó không có Cột hiện để bật lại. Có từ trước.
- Bản tiếng Anh của "Giữ nguyên" đang là "Keep" (khoá dùng chung), chưa hợp làm tên cột.
- Chữ "Xếp theo", "Theo đợt Test" trong từ điển tiếng Anh có thể không còn nơi dùng, chưa dọn.
