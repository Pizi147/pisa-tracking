# Khớp, khác: 39f, hộp chuông và cột Lớp của tôi

Khung duyệt: `thiet-ke/v75`, chuông và màn 2 Công việc (`y/c-2-cv.css`). Ảnh ở scratchpad của phiên, không commit.

## 1. Khung → thành phần → ảnh

| Khung | Thành phần web | Ảnh web | Kết quả |
|---|---|---|---|
| Hộp chuông 400, tin hai hàng, giờ bên phải | `HopChuong`, `ThanTin` | `sau-dark-*-{1440,1280}`, `ca-tin-{dark,light}` | KHỚP |
| Chuông: tin chưa đọc chấm xanh, chữ đậm | `.tbc-dong`, `.cham` | `ca-tin-*` | KHỚP |
| (không vẽ) tin gộp trải ra từng HV | `.tbc-ct` | `ca-gop-{dark,light}` | GIỮ, thu cỡ chữ theo hộp |
| (không vẽ) tab, Đã xem hết, Xem tất cả, hộp rỗng, gợi ý đẩy | `HopChuong` | `ca-rong`, `ca-tin-*` | GIỮ |
| (không vẽ) tin góc màn, Nhắc việc, toast | `NhacViec`, `Toast` | `ca-pu1`, `ca-pu2`, `ca-nhac`, `ca-toast` | GIỮ, cùng cỡ chữ |
| Cột Lớp của tôi 320, chip một cột bên phải | `LopCuaToi`, `.lct` | `sau-dark-gvcn-cv-*` | KHỚP; chip đỏ, lớp mờ khi hết việc giữ như web |
| Cột HV của tôi 320 | `HvCuaToi` | `sau-dark-tvv-cv-*`, `ca-hv23-*` | KHỚP bề rộng; giữ ô Tìm HV, cột Trạng thái, "n HV khác" mà khung không vẽ |

## 2. Thao tác TRƯỚC → SAU

| Trước | Sau | |
|---|---|---|
| Bấm tin mở việc; tin chỉ để đọc không bấm được | Như cũ | GIỮ |
| Bấm tin gộp trải ra từng HV, bấm từng HV | Như cũ | GIỮ |
| Rê hoặc Tab tới dòng hiện ✓ Đã xem, đánh dấu | Như cũ, nút 28 px (trước 34) | GIỮ |
| Đã xem hết · Hoàn tác, ba tab, Xem tất cả, ẩn gợi ý đẩy | Như cũ | GIỮ |
| Tên việc, lời nhắn dài xuống nhiều dòng | Cắt ở hai hàng, rê thấy đủ | ĐỔI |
| Xem tất cả rộng 540 | Rộng 400, vẫn cao hết màn | ĐỔI |
| Tin góc: bấm mở, ✕, "+n tin nữa" | Như cũ, rê thấy đủ chữ | GIỮ |
| Toast: Hoàn tác, Mở lần, ✕ | Như cũ, cùng vùng bấm | GIỮ |
| Lớp của tôi: chip ngang, có hàng tiêu đề cột | Chip dọc bên phải, không hàng tiêu đề (theo khung) | ĐỔI |
| Bấm chip lọc danh sách, bấm lại bỏ lọc; "Báo cáo PH · mở …" | Như cũ | GIỮ |
| HV của tôi: ô tìm rộng 200 | Rộng 120 | ĐỔI |
