# Khớp / khác bản vẽ · Đợt 50b-2 (`thiet-ke/v76`)

Ảnh không commit (K14). 1440 tối và 1280 tối, dữ liệu mẫu.

## 1. Khung → thành phần → ảnh

| Khung v76 | Thành phần | Ảnh | Kết quả |
|---|---|---|---|
| 1 · Bảng Chương trình | `CatalogAdmin` | `CAP-2-bang` | KHỚP. Nhiều bài thì ô Mốc Test xuống dòng, không tách "tuần 5" khỏi tên bài |
| 1 · Hộp Mốc Test, "Áp cho" | `CatalogAdmin`, `SuaTaiDong` | `CAP-1-hop-moc` | KHỚP. Khác: hộp dài thì cuộn, Áp cho và nút Lưu dính đáy (bản vẽ chỉ vẽ hộp ngắn) |
| 2 · Thêm chương trình | `CatalogAdmin` | `CAP-3-them` | KHỚP. Ảnh web chọn "Tuần cố định" có bốn bài, bản vẽ chọn "Không có Test" |
| 4 · Hồ sơ Lớp | `BangDiemLopThuong` | `CAP-4-lop` | Bản vẽ là lớp không có Test (đã làm ở 50a). Lớp có Test dùng bảng điểm sẵn có, cột theo tên bài |
| 5 · Hồ sơ HV | `DuongToiTarget`, `DiemKyNang` | `CAP-5-hv` | Như trên: khung có sẵn, tên bài riêng |

## 2. Thao tác trước → sau

| Trước | Sau |
|---|---|
| Sửa Số tuần, Mốc Test khi có lớp: bị chặn hoặc chỉ áp lớp mới, kèm một câu giải thích | Chọn "Lớp mở sau" hoặc "Cả n lớp đang chạy" ngay trong hộp |
| Lưu xong Hoàn tác bằng cách gửi lại giá trị cũ | Áp cho lớp đang chạy: Hoàn tác trả lại cả lớp và lịch HV |
| Mốc Test là ô tuần cố định của Progress, Final | Danh sách bài: tên, tuần, ✕, + Bài |
| Đổi Tên, Môn, Đạt từ, Còn dùng; + Chương trình; Nhật ký | GIỮ |
| Nhập điểm, + Task, ⋯, Chọn nhiều, sắp cột ở Hồ sơ Lớp | GIỮ |

BỎ: không thao tác nào.

## 3. Chỗ sửa thêm ngoài bản vẽ (tên dài)

| Màn | Trước | Sau |
|---|---|---|
| Hồ sơ Lớp, ba bài trở lên | "21/25" tràn sang nhóm bên | Cột rộng theo chữ, thừa thì cuộn ngang |
| Hồ sơ HV, Đường tới mức đạt | Tên bài đè nhau | Tối đa hai dòng, rê chuột thấy đủ |
| Kế hoạch Test | Tên môn dài tràn khỏi ô | Xuống dòng trong ô |
| Công việc | Mã tuần bị cắt còn "W." | Mã tuần đủ; tên bài trên 14 chữ thì cắt |
| Lớp của tôi | Tên môn dài tràn khỏi cột | Xuống dòng |
