# Đợt 68: rà toàn bộ website (N567)

Rà trên main mới nhất (không phải bản đang trên web), dữ liệu bản chép, giao diện tối, 1440 và 1280. Chỗ thuộc Đợt 67 rà sau khi đợt đó vào main.

## Tám câu hỏi cho mọi màn (lời chủ SP)
1 lỗi web · 2 lỗi logic theo tình huống · 3 bước bỏ được · 4 luồng nâng cấp được · 5 nhìn bằng mắt người dùng có rõ không · 6 chữ thừa, phân tầng thông tin · 7 gói gọn được không · 8 điều gì nên nổi bật hơn, bằng cách nào.

## Chia khu
| Mã | Khu | Thư mục mã |
|---|---|---|
| K1 | Tổng quan, khung đầu trang, chuông, tìm kiếm, nút Nhắc việc, Hồ sơ cá nhân, đăng nhập | `worklist`, `App.tsx`, `ui`, phần `platform` cá nhân |
| K2 | Công việc: danh sách, lọc, nhóm, gộp dòng, Lưu trữ, Đang theo dõi, + Task | `congViec` (danh sách) |
| K3 | Panel việc: mọi loại việc, việc chính, tiến trình | `congViec` (panel), `worklist` (panel) |
| K4 | Danh sách học sinh: lớp, HV, Phân công GV, Lịch thi, Lưu trữ, Thêm HV, Tạo lớp, Hồ sơ giáo viên | `students` (danh sách), `classes` (tạo, phân công), `giaoVien` |
| K5 | Trang lớp: mọi tab, Thông tin lớp, Cuối khoá, thao tác nhiều HV | `classes` |
| K6 | Hồ sơ HV: mọi tab, lộ trình, chuyển lớp, tạm dừng, sau thi, lịch sử | `students` |
| K7 | Case, PA, kết quả, Duyệt | `cases`, `duyet` |
| K8 | Test: Lịch Test, Kế hoạch Test, nhập điểm, nhận xét, lượt test | `test`, `cham`, `fasttrack` |
| K9 | Ý thức, vi phạm, Trao đổi với PH, họp, Báo cáo PH | `yThuc` |
| K10 | Phân tích, Quản trị, Hướng dẫn | `phanTich`, `platform`, `huongDan` |
| L1 | Một ngày làm việc của GV, GVCN, Head: đếm bước, chỗ phải nhớ, chỗ đi vòng | mọi nơi |
| L2 | Một ngày làm việc của TVV, Lead TVV, BPXL, Lead BPXL, CX, GĐCN, Quản trị | mọi nơi |
| U1 | Nhìn cả web một lượt: chữ, màu, phân tầng, một ý một cách hiện | ảnh của K1 đến K10 |

## Cách làm
1. Mỗi khu một trợ lý: đọc mã để lập danh sách đủ mọi màn, panel, hộp, nút; bấm thử theo từng vai; trả lời tám câu cho từng màn. Danh sách phủ được so bằng máy với tệp mã, sót tệp nào thì rà bù.
2. PTA bấm lại phát hiện nặng, bỏ trùng, bỏ ý trái luật đã chốt.
3. Lỗi trái luật đã có: sửa gộp một đợt. Đổi luồng, bố cục, bỏ hoặc làm nổi thông tin: bảng đề xuất kèm hình, chủ SP duyệt mới làm.

## Kết quả
(ghi khi xong: `01-loi.md`, `02-de-xuat.md`)
