# Bàn giao Đợt 78a · Nền dùng chung cho bộ quy ước (N589, N590)

Nhánh `claude/dot-78a-quy-uoc-nen-3e62f2`, nền `bb1d1d024`. Chưa push, chưa chạy `npm run check` đầy đủ. Danh sách chỗ còn phải đổi: `truy-vet.md`.

## Thứ nào dùng cái gì
| Thứ | Dùng |
|---|---|
| Mục đang chọn | `BoLocDoan`, `.doan`, `CHON`: viền 1 px bốn cạnh, chữ đậm. `NutChon` chọn một truyền `dau={null}`, chọn nhiều giữ ✓ |
| Mở thêm dòng | `NutXemThem` ("Xem thêm 13", bấm nữa "Thu gọn"); `XemThem` + `useXemThem` cho danh sách dài |
| Số cạnh tiêu đề | `DauMuc so`, `BadgeMo`, `.so-dem`: viên tròn nhỏ, mỗi số một viên, không đơn vị. Quá hạn: `BadgeTabSo`, viên đỏ |
| Bậc vi phạm | `BacVp`: RP vàng, WL đỏ. Dự kiến: `BadgeDuKien`, nét đứt |
| SOS | một HV: `NhanS`, `ChipSos` ("S3" + ô kỹ năng). Số HV theo mức: `DemMuc`, S3 trước |
| Case chưa chốt, PA | `CaseMo`, `CHU_CASE_MO` "Đang mở"; `CHU_PA_CHAY` "đang chạy" |
| Việc chưa xong | `CHU_VIEC`: Chưa xong, Quá hạn, Làm muộn |
| Ngày, tháng | `ngay`, `ngayNgan` luôn đủ năm; `nhanThang` "01/2027" |
| Phần trăm, tỉ số | `chuPhanTram` "67 %" (khoảng cách không ngắt dòng); `tiSo` "4/7"; cạnh nhau `SoTiLe` "57 % · 4/7" |
| Màu theo mức | nơi gọi truyền `muc` cho `SoTiLe`, `TyLe`, `ODiem`. Điểm lớp thường: `mucDiemThuong(tyLe, nguong, mocNguong)`, có sẵn `dai` thì `mucTuDai(dai, nguong)`. Tiến độ việc: `mucTienDo(xong, tong, quaHan)` |
| Ô chưa có số | `O_TRONG` "–", `<OTrong />` |

## Màn đã đổi hình ngay
- Danh sách, trang lớp, Hồ sơ HV: mục đang chọn có viền bốn cạnh, bỏ gạch dưới và ô xám.
- Trang lớp, Hồ sơ HV, Case, nhập điểm FT, panel việc: "SOS 3" thành "S3", kỹ năng thành ô riêng.
- Ngăn danh sách khi bấm vào ô số (`SoLieu`, `BangLuotPanel`): nút Xem thêm có Thu gọn; "Trễ n ngày" thành "Quá hạn"; ngày đủ năm.
- Tab Danh sách, đầu khối trong panel, khối Lịch sử và Nhật ký: số nay là viên tròn ("Lịch sử · 3" bỏ dấu chấm).
- Mọi nơi gọi `fmtBand`, `ngay` và các hàm chữ chung: ô trống là "–". Chỗ tự viết "—" vẫn còn tới 78b, nên giữa hai phần sẽ thấy hai kiểu gạch.
- Danh sách việc ở màn Công việc: ảnh trước và sau giống nhau, phần này thuộc 78d.

## Lệnh kiểm
`node scripts/kiem-quy-uoc.mjs` báo số chỗ còn lại, luôn thoát 0. Thêm `--chi-tiet --phan 78c` để xem từng chỗ, `--chat` để chặn. Chưa nối vào `npm run check`; nối khi 78d xong.
Máy đọc chữ và lớp CSS, không hiểu nghĩa: chỗ soi tay nằm ở `truy-vet.md` mục 2, mục 5 (số cạnh tiêu đề) và mục 6 (phần trăm, tỉ số: chỗ nào tô theo mốc nào, chỗ nào không).

## Kiểm đã chạy
- `tsc` web và máy chủ đạt.
- 163 tệp phép kiểm có liên quan, chia 12 cụm và một chuỗi. Hai phép đỏ do phần này (`78a-5`, `D39g-5`), đã sửa và chạy lại xanh. Phép kiểm mới: `prDot78a` (11 phép).
- Lượt N590: 117 tệp có liên quan, xanh. Phép C1 của `prPanelChung` so nguyên văn dòng màu của `ODiem` nên sửa theo. Tệp thuộc chuỗi (`prYt4`) chạy lẻ phải để `PISA_NHOM=1/n`, nhóm khác sẽ đỏ giả.
- Máy kiểm giao diện: lượt đầu 58, lượt N590 49 "phải sửa", đều bằng bản gốc.
- Chưa bấm thử theo vai, chưa chạy các bước `kiem-*` khác.

## Khác mẫu
- Lớp chỉ ghi điểm (ngưỡng 0) không có mốc nên không tô. Mini Test có ngưỡng riêng, giữ hai màu đạt / chưa đạt.
- Lớp thường: màu đạt đổi từ xanh dương sang xanh lá khi 78b truyền `muc`; hôm nay chưa nơi nào truyền nên màn chưa đổi màu.
- Mũi của "Xem thêm" dùng mũi chung có khung (N506), vì phép kiểm `D39g-5` cấm vẽ mũi riêng.
- "S2 tạm" giữ viền nét đứt để phân biệt với mức đã chốt; nhãn này cao 20 px, nhãn thường 18 px.

## PTA đã quyết 31/12
Giữ nét đứt SOS tạm, nháp, môn tắt; giữ "5.5 / 6.0"; "Cần làm" thành "Chưa xong" ở 78d; Mini Test giữ hai màu. Chi tiết: `truy-vet.md` mục 3.
