# Bàn giao phần 40c-1: Danh sách Học Viên

Nhánh `phong/dot-40c-1-danh-sach`, nền `dd68a4855`. Phiếu `40c-danh-sach-hv.md` Việc 1 đến 6; Việc 7 đến 11 (Lịch thi, Phân công GV, bước tiếp) là 40c-2, chưa làm. Khung `thiet-ke/v75` màn 1. Khung → web và bảng thao tác: `khop-khac-40c-1.md`.

## Đã làm
- **Dữ liệu dòng (Việc 1):** Đầu vào (MT0), bậc Ý thức kèm "đang xử lý", Phối hợp xong / tổng, mức và kỹ năng cho số đếm Đang SOS.
- **Lọc và chia trang (Việc 2, 3):** cột ô tích bên trái, thu mở được; cùng nhóm là hoặc, khác nhóm là và. Số cạnh ô là số HV. Trang 20 / 50, cắt theo lớp. URL `tich=`, `gap=`, `khung=tat-ca`; link cũ vẫn đọc.
- **Tất cả (Việc 4):** đầu lớp một hàng, dính khi cuộn; bảng một dòng mỗi HV; cột "Việc của bạn" chỉ có việc của người xem.
- **Đang SOS (Việc 5):** theo lớp, tám cột; dòng mở hiện Kỹ năng yếu và Tuyến SOS.
- **Trang đầu GV (Việc 6):** GV đang có lớp mở app vào Danh sách, thanh Danh sách · Công việc · Test. GV chưa có lớp và vai khác như cũ. Mở trang thì mọi lớp gập. Hướng dẫn bốn vai viết lại theo cột ô tích.
- **Tên việc:** "Chọn bước SOS" có lượt phía sau ("MT2"), hết lặp "SOS SOS". Đổi ở `tenViecDu.ts` nên Công việc cũng đổi theo.

## Khác phiếu
| Phiếu | Làm | Lý do |
|---|---|---|
| Phối hợp: hàm mới, 1 câu | Dùng `demBuocSos` của `tuyen.ts` (chỉ gọi, không sửa tệp) | 1 câu lệch số với tuyến ở 3 / 28 lượt; nay cùng số với đầu tuyến và Công việc |
| Đầu vào đọc riêng | Câu con trong `docHocVien` | không thêm câu |
| BPXL ở Đang SOS chỉ có ba cột | Không làm | máy chủ vẫn 403, mở ra là đổi quyền |

## [XM] cho PTA
1. Khung vẽ Đang SOS cho BPXL và Admin, web chặn cả hai: giữ, không đổi quyền.
2. Tên trang: khung "Danh sách Học Viên", web "Danh sách học sinh" (N473, khoảng 211 chỗ). Phiếu không có việc đổi tên nên giữ.
3. Ý thức nét đứt cả khi lần xử lý đang chờ Head duyệt hoặc chờ thực hiện, tới hết tuyến.
4. Chân trang ở Tất cả (trên 20 / 50 HV): khung không vẽ.
5. Bỏ hết ô mức ở Đang SOS thì thấy hết (theo phiếu).
6. Ô Mọi lớp, TVV giữ ô gõ tìm của web; khung vẽ nút gọn. Nút mở 26 px có khung (`DESIGN.md` T6) thay mũi trần; mỗi HV ở Tất cả vẫn có nút mở, khung không vẽ.
7. Dòng mở SOS: "+ Case" không còn chọn sẵn kỹ năng; kỹ năng quá hạn không tô đỏ (đã có ở cột Hạn, Việc).
8. "Chờ chọn bước tiếp" ở ô tích rút thành "Chờ bước tiếp" cho vừa cột.
9. BPXL ở Tất cả vẫn thấy kỹ năng trong chip SOS như trước; khung chỉ vẽ mức. Bớt hay giữ là việc của chủ SP.
10. BPXL: "Việc tuỳ chỉnh", "Hồ sơ lớp" là nút có viền như mọi nút một mục; khung vẽ chữ xanh, không vẽ "Hồ sơ lớp".
11. Link cũ `view=can-chu-y` ra Tất cả như nay.
12. GV chưa có lớp: khung vẽ Danh sách đứng đầu thanh, phiếu giữ Công việc đứng đầu. Làm theo phiếu.

## Quyền
Không đổi quyền nào.

## Tốc độ + compute
Dữ liệu mẫu, số trước → sau. Chưa đo trên Turso.

| Đường | GVCN câu | GVCN dòng | Head câu | CX câu |
|---|---|---|---|---|
| `/hoc-vien-lop` | 51 → 51 | 1850 → 1852 | 43 → 43 | 42 → 42 |
| `?kem=sos-dem` | 56 → 56 | 2011 → 2013 | 48 → 48 | 47 → 47 |
| `?goc=sos` | 19 → 23 | 1205 → 1245 | 19 → 23 | 25 → 29 |
| `/my-work` | 49 → 49 | 627 → 627 | 37 → 37 | 5 → 5 |

- `goc=sos` thêm 4 câu (GV bộ môn thêm 2), dòng thêm tối đa 3,3 %, vẫn dưới trần của `tocDoDuong.ts`; đi chung lượt mạng, trần 13 lượt giữ nguyên.
- GV mở app: 5 request (Công việc) → 4 (Danh sách); GV Speaking 6 → 4. GVCN: trước `/my-work` hai lần (98 câu, 1.254 dòng), nay `/my-work` một lần + danh sách (105 câu, 2.640 dòng). KB danh sách tăng khoảng 17 % (GVCN 37,7 → 44).

## Phép kiểm
Mới: `prDot40c1`. Phép cũ sửa theo khung mới, không bỏ phép quyền, dữ liệu hay hoàn tác: `khung`, `prOv15d` (trang đầu GV) · `prHvLopViec`, `prHk2`, `prDot39a1`, `prPanelRieng`, `prSvSo3`, `prS4f` (cột, chip, tên HV) · `prS3Chu`, `sosV3` (cho phép nhãn "Việc của bạn", "Cần chú ý" của khung).
`prRa20b` RA20b-6 đỏ từ nền, main đã sửa.

## Để bấm thử cuối
- GV một lớp, GV nhiều lớp: mở app vào Danh sách, mọi lớp gập; bấm chip việc, làm xong chip mất, lớp vẫn mở.
- GV chưa có lớp: mở app vào Công việc; Danh sách hiện "Chưa có lớp nào".
- TVV: đổi "HV của tôi" ⇄ "Mọi HV"; cột và ô TVV ẩn, hiện theo; lọc giữ khi sang tab khác.
- Head: "Chờ duyệt n ›" ở đầu lớp; Đang SOS mở một HV, vào Tuyến SOS, đóng về đúng chỗ.
- BPXL: "Việc tuỳ chỉnh" ở từng dòng; Đang SOS vẫn báo không có quyền.
- Mọi vai: thu cột lọc rồi tải lại trang; tích nhiều ô, Quay lại từ hồ sơ còn nguyên; Xuất Excel theo đúng ô đang tích.
