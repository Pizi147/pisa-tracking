# 39a-2 · Chấm Test, Admin ba góc nhìn, panel 720: so với khung v75

Khung: `thiet-ke/v75/` màn 2 "Công việc" (GVCN, GV, GV Speaking, TVV, Head, Admin) và màn 4 "Mô tả Case". Ảnh ở máy của phiên, không commit.

## Truy vết khung → thành phần

| # | Khung | Thành phần web | Kết quả |
|---|---|---|---|
| 1 | Chấm Test: mỗi tuần thi một dòng, ô HV ghi "n bài" | `gopDeHien(gopCham)`, `DongViec` ở `DanhSachViec.tsx` | KHỚP |
| 2 | Ô Lớp: một mã, hai mã xếp dọc, từ ba lớp ghi "3 lớp" | `DongViec` | KHỚP |
| 3 | Bấm dòng Chấm Test sang trang Test đúng tuần | `moSangTest` ở `lamTaiCho.ts` | KHỚP, web thêm "›" cuối dòng (K4: chữ + "›" là đổi trang) |
| 4 | Dòng Chấm Test chỉ có mã tuần | `DongViec` | KHÁC: một lớp thì giữ ô kỹ năng (GV dạy L R cần biết còn môn nào) |
| 5 | Chip "Lớp của tôi" là lọc, chip đang chọn có viền | `LopCuaToi.tsx` | KHỚP |
| 6 | Admin: Của tôi, Của GV, Tất cả | `HoTroHocVienTab.tsx` | KHỚP; khung có ô "Chọn người", web chưa có ([XM] 6) |
| 7 | Panel một cỡ 720 ở mọi màn | `KhungPanel.tsx`, `--pn-w` | KHỚP: đo 720 ở Công việc, Hồ sơ HV (việc, Case, thi thật), Hồ sơ Lớp (phân công, Ý thức, viết Báo cáo PH) |
| 8 | Khối đầu panel: nhãn nhạt, giá trị màu chính | `.kgv-nhan`, `.kgv-gt` | KHỚP; web có kẻ giữa hai hàng theo B1 |
| 9 | Mô tả Case: năm ô kỹ năng một hàng | `.cs-lo-tab`, `.kn-tabs` | KHỚP về hình; ô không có Case ghi "Không có Case", khung còn phân biệt "Đạt", "Chờ Head duyệt" ([XM] 9) |
| 10 | Mũi mở trần cạnh chữ | `MuiChev noi` | KHÁC theo T7 (N506): nút nổi có viền, như 39g |

## Thao tác TRƯỚC → SAU

| Trước | Sau | |
|---|---|---|
| Người chấm bấm dòng Nhập điểm: panel một lớp | Sang trang Test đúng tuần; một lớp thì lọc sẵn lớp đó | ĐỔI (39a ý 3) |
| Mỗi lớp × tuần một dòng ở danh sách của chính mình | Mỗi tuần một dòng | ĐỔI |
| Head, Admin bấm dòng chấm của người khác: panel, đổi người, đổi hạn, người theo dõi | Như cũ, mỗi lớp một dòng | GIỮ (N225) |
| Đổi người chấm ở đầu panel | Người chấm đổi ngay trên dòng; Head vẫn đổi ở cột Phụ trách và ở panel | GIỮ |
| Link chuông, Nhắc việc, Đã xong mở panel Nhập điểm | Như cũ; link cũ tới một lớp tô đúng dòng tuần chứa nó | GIỮ |
| Bài L R W thi tuần này nằm trong Công việc | Sang tuần sau mới thành việc; Speaking vẫn từ thứ Hai tuần thi; quá hạn luôn hiện | ĐỔI (PTA ③) |
| Mục "Speaking chấm chung" | Tên "Speaking chung"; ô tìm, Chi nhánh khác, một lớp một dòng | GIỮ |
| Bấm chip lớp: mở việc đầu tiên | Lọc hạng mục + lớp; bấm lại thì bỏ cả hai | ĐỔI (khung lượt 3) |
| Admin chỉ xem Tất cả | Ba góc nhìn, mở mặc định Tất cả, nhớ lần chọn trước; loại việc được xem không đổi | THÊM (N487) |
| Panel 680, 720, 768, 800, 60vw, 960 tuỳ màn | 720; lưới nhiều HV vẫn toàn màn | ĐỔI (N495 ⑥) |
| Mở việc nằm ngoài màn hoặc sau "Xem thêm" | Danh sách hiện thêm và cuộn tới dòng đó một lần | THÊM |
| Mũi mở vẽ riêng từng chỗ | `MuiChev` chung | ĐỔI hình |
| Nút, ô nhập, Hoàn tác, "Việc tiếp", Xem thêm, tìm, lọc lớp, Đã xong | Như cũ | GIỮ |

Không BỎ thao tác nào.
