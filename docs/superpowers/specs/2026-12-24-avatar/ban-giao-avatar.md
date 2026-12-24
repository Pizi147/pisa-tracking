# Bàn giao: ảnh đại diện và khối đầu việc (N438)

Nhánh `claude/avatar-khoi-dau`. Kế hoạch `ke-hoach.md`, so khung `khop-khac.md`.

## Đã làm

1. Ảnh đại diện: `.anh-nguoi` trong `web/src/index.css`. Chỗ đứng trên nền khác chỉ đổi hai biến `--anh-nen`, `--anh-chu`.
2. Khối đầu panel việc: các luật "N438" sau `.kgv .o-bam` trong `index.css`. Ô Phụ trách của Case và lô Case thêm lớp `kgv-pt`.
3. Hộp Theo dõi: `.hang-nguoi`, dựng trong `DongTheoDoi`. Hộp chọn người: `ChonNguoi` thêm `anh`, nguồn tìm thêm cờ `nguoi`.
4. Thanh đầu: nút tài khoản trong `Header.tsx`.

**Thêm ô chọn người mới:** nguồn `/ref/nguoi` tự có ảnh. Dùng `ds` là danh sách tài khoản thì thêm `anh`; dùng `tim` thì thêm `nguoi: true`. HV, lớp, tutor thì để nguyên, vì id trùng số sẽ ra ảnh của người khác.

## Số đo (dữ liệu mẫu, 16 việc, 1440 và 1280)

| | 1440 | 1280 |
|---|---|---|
| Mép trái Phụ trách so với Theo dõi trong cùng một việc | lệch 0 px | lệch 0 px |
| Mép trái khi không có ô trạng thái | 89 | 89 |
| Mép trái khi có ô trạng thái, chưa xong / đã xong | 286,4 / 250,3 | 270,4 / 234,3 |
| Ngày hạn cách mép phải | 213, mọi việc | 213, mọi việc |
| Chiều cao khối | 90, mọi việc | 90, mọi việc |

Tên ba chữ không xuống dòng, kể cả panel hộp 720 (tên dài nhất đã đo rộng 130 px).
Tương phản chữ trên ảnh: thấp nhất 8,73 ở nền sáng, 7,35 ở nền tối.

## Chờ PTA

- Panel hộp 720 có ô trạng thái: cột Hạn 220 px thay vì 256 px của khung, để tên ba chữ đứng một dòng (N185 giữ hai hàng). Tên rộng hơn khoảng 140 px vẫn xuống hai dòng.
- Khẩn cấp đang bật giữ nền và viền đỏ, vì khung không vẽ trạng thái này.
- Ô Phụ trách của Case vẫn dùng mũi tên khác và mở ô chọn ngay trong khối, các việc khác mở hộp nổi. Có từ trước, nằm ngoài kế hoạch nên chưa đổi.
- Chip người trong ô chọn nhiều và dòng Theo dõi đứng riêng của Meeting vẫn là chip có viền, vì khung không vẽ.

## Để bấm thử cuối

- GVCN, Head: mở việc, đổi Phụ trách, sửa Hạn, bật Khẩn cấp, thêm và bỏ người theo dõi rồi Hoàn tác.
- GV không có quyền sửa: hộp Theo dõi chỉ có ✕ ở hàng của mình.
- Người đã tải ảnh thật lên: xem ảnh ở khối đầu, hộp chọn, chuông, thanh đầu. Dữ liệu mẫu không ai có ảnh.
- Chuông có dòng mang ảnh người: các vai đã thử trong dữ liệu mẫu không có dòng nào như vậy.
- Panel việc mở từ chuông và hồ sơ HV (hộp 720): mới đo bằng cách ép bề ngang.
- Ô TVV ở hồ sơ HV, ô người xếp lịch của lớp: dùng chung mã với ô đã xem, chưa mở tận nơi.
