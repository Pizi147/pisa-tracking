# Bàn giao phần 39a-3: Tên việc

Nhánh `claude/dot-39a-3-ten-viec`, tách từ `origin/main` e657056, đã gộp `origin/main` f266b3c. Đặc tả: `39a-cong-viec.md` Việc 9 đến 12, dòng "39a-3 thêm" ở `ke-hoach.md`, bảng tên ở `../2026-12-26-gop-y-v75/ten-viec.md`. Luật: `plan.md` N479–N515 (chính: N298 ⑤, N434, N495); sổ tay B17–B22, B31, C8–C10, D16, D21.

## Đã làm
- **Một hàm dựng tên việc** (`shared/domain/tenViecDu.ts`): việc · đầu việc chính đậm · một mẩu nhạt. Danh sách, đầu panel, chuông, Nhắc việc, thư nhắc, hộp giao việc và Đang theo dõi cùng đọc hàm này. Tên việc họp lấy từ `tenHop` của Đợt 51.
- **Cột Việc**: "Nhận thông tin **Chuyển lớp** từ MB FT 103", "Trao đổi với PH **Vi phạm** RP 1.1", "Chấm Test **Progress** W2 SEP". Không còn "vào W…", không lặp bậc, mức SOS, kỹ năng đã có ô riêng.
- **Hai HV cùng lớp mới, khác tuần vào** nay chung một dòng. Link và khoá cũ vẫn mở được.
- **Đang theo dõi**: dòng tuyến ghi thêm bậc, lượt MT hoặc lớp mới; một lần chuyển lớp một dòng.
- **BPXL, Lead BPXL** không đọc được bậc và số vi phạm ở mọi đường (danh sách, mở việc, panel, tuyến, chuông, thư).
- **Xếp lịch MTn** ghi lớp HV đang học, không ghi lớp của MT cũ.
- **Admin**: Của GV gộp dòng như Tất cả (dữ liệu mẫu 22 → 10 dòng, quá hạn 14 → 6, bằng Tất cả); có ô Chọn người; dòng gộp xếp L R W S G, đủ tên 2, 3 GV.
- Hướng dẫn trích tên việc cũ đã đổi, kèm bản Anh.

## Thao tác trước → sau

| Trước | Sau | |
|---|---|---|
| Bấm dòng mở panel; dòng Chấm Test nhiều lớp sang trang Test | Như cũ | GIỮ |
| Dòng "n HV" bấm xổ từng HV | Như cũ; dòng từng HV chỉ ghi phần khác dòng nhóm | GIỮ |
| Đổi người chấm ▾, đổi người phụ trách trên dòng | Như cũ | GIỮ |
| Lô Chuyển lớp tách theo tuần vào | Gộp theo lớp mới; tuần vào ghi ở từng HV trong panel | ĐỔI |
| Đang theo dõi: dòng tuyến và dòng việc chính của cùng lần chuyển lớp | Một dòng tuyến; không thấy tuyến thì vẫn còn dòng việc chính | ĐỔI |
| Admin không chọn được một người | Ô Chọn người, bấm ✕ để thôi | THÊM |
| Nhãn "Meeting CX/GĐCN" cạnh tên HV | Bỏ, tên việc đã nói họp với ai | BỎ |

## Khác khung
| Khung | Web | Lý do |
|---|---|---|
| Admin: Chọn người liệt kê mọi nhân sự | Chỉ GV đang có việc chấm trong danh sách Admin | không đổi quyền xem |
| Dòng việc người khác giữ không vẽ tên | Có tên, thiếu chỗ thì xuống dòng | đang có (K11) |

## [XM] cho PTA
1. **Đã sửa khi rà** (xem "Sau khi PTA rà"): `GET /my-work/da-xong?nguoi=<GV>` không còn trả Case, vi phạm, bàn giao cho Admin.
2. Admin, Đã xong: chọn một GV thì ra việc chấm của GV đó; "Của GV", "Tất cả" vẫn chỉ ra việc của chính Admin như 39a-2.
3. Việc chấm tên "Chấm Test" / "Speaking chung" thay "Nhập điểm" (theo khung và PTA ③). Nút và trang vẫn ghi "Nhập điểm".
4. "Dòng Mô tả Case ghi Chấm Test trước tên bài" (PTA ③): tôi hiểu là dòng nào cũng có đầu việc trước tên bài, nên ghi "Mô tả Case Progress", không ghi "Chấm Test".
5. Đang theo dõi gom việc chính vào tuyến cả khi tuyến chỉ phủ một phần HV của lô. Bấm Bỏ theo dõi tuyến thì dòng việc chính hiện lại.
6. Trả lại một vi phạm: "Sửa vi phạm". Trả lại cả lần xử lý vẫn "Lần xử lý bị trả lại".
7. Panel xếp MT mở từ Công việc lấy tên việc; mở từ Hồ sơ HV vẫn "Lịch MT". Nhận thông tin Đổi GV vẫn ghi "từ {tuần}".
8. Nhận thông tin **đã xong** không có đầu việc: `phanTich/viecDaXong.ts` chưa trả loại tin, phần này do phiên khác giữ.
9. Nhắc việc: nhóm "Trao đổi với PH · Meeting CX/GĐCN" giữ tên cũ, panel và dòng đã là "Kết quả họp". Màn Quản trị › Hạn mặc định còn "Vi phạm bị trả lại" (ngoài phạm vi).
10. Cẩm nang PDF (`docs/cam-nang`) còn tên cũ, để lần in lại sau Đợt 44.
11. Danh sách hẹp ở 1440 (có cột phải): mẩu nhạt dài bị cắt, ví dụ "từ MB FT …"; rê chuột thấy đủ (mockup v54).
12. `kiem.mjs --tu 1280 --bo 63,19`: **KHÔNG KIỂM ĐƯỢC**, máy cloud không có skill `thiet-ke`. Thay bằng `kiem-tran-chu` sáu màn ở 1440 và 1280 (không tràn) và xem ảnh.

## Tốc độ
Dữ liệu mẫu, qua HTTP, main e657056 và nhánh, trung vị 9 lần. Không đo trên `mig.sqlite` (máy cloud không có).

| Đường | Câu SQL | ms | Byte |
|---|---|---|---|
| `/my-work` GVCN | 49 → 49 | 31 → 32 | 44.846 → 44.825 |
| `/my-work` Head | 37 → 37 | 13 → 14 | 21.289 → 21.327 |
| `/my-work` Admin | 9 → 9 | 3 → 3 | 1.811 → 1.811 |
| `/my-work` TVV | 15 → 15 | 6 → 7 | 13.148 → 13.188 |
| `/my-work` BPXL | 8 → 8 | 3 → 3 | 3.501 → 3.819 |
| `/my-work` CX | 5 → 5 | 3 → 3 | 185 → 185 |
| `/my-work?nguoi=tat-ca` Head | 61 → 61 | 41 → 46 | 161.365 → 161.503 |
| `/my-work?nguoi=tat-ca` QT | 62 → 62 | 47 → 49 | 197.866 → 198.004 |
| `/my-work?nguoi=tat-ca` Admin | 14 → 14 | 11 → 11 | 27.728 → 27.728 |
| `/my-work/theo-doi` Head | 20 → 20 | 18 → 18 | 25.813 → 26.088 |
| `/my-work/theo-doi` GVCN | 21 → 21 | 14 → 15 | 13.048 → 13.329 |
| `/my-work/theo-doi` BPXL | 15 → 15 | 5 → 6 | 2.328 → 2.488 |
| `/notifications` GVCN | 3 → 3 | 3 → 3 | 20.154 → 20.154 |
| `/notifications` Head | 2 → 2 | 3 → 3 | 27.431 → 27.431 |

Không nâng trần nào ở `tocDoDuong.ts`. Ô Chọn người và ba góc nhìn của Admin lọc trên danh sách đã tải, không gọi thêm. Băm `TD4-a` chụp lại 8 góc; đã so JSON từng trường, mọi tài khoản: chỉ lệch tên việc, không mất việc nào.

## Đã xem trên app
Dữ liệu mẫu. Tối 1440: GVCN, TVV, BPXL, Head (Của GV, Tất cả), Admin (Của GV, Tất cả, Chọn người, một GV, Đã xong), Đang theo dõi của GVCN và Head, panel Nhận thông tin và Trao đổi với PH. Tối 1280: GVCN, BPXL, Head, Admin, Đang theo dõi. Sáng 1440: GVCN, Admin, Đang theo dõi, panel TVV. Không lỗi console.

## Check
Lượt đầu ĐỎ 9 phép: 1 lỗi thật (việc thiếu tiêu đề làm vỡ `tenViecDu`, đã sửa), 8 phép khoá luật cũ (đã sửa theo tên việc và khoá gộp mới). Lượt hai ĐẠT, EXIT 0, 831 s: build, `tsc web`, chín `kiem-*`, chayNhom 682 tệp. Dòng cuối: `TẤT CẢ 10068 KIỂM TRA ĐỀU ĐẠT` · `CHECK ĐẠT`. sqld BỎ QUA (máy cloud không có), các ca Hrana chưa chạy.

## Để bấm thử cuối
- BPXL: mở việc Xếp lịch họp của vi phạm WL3, bấm Quay lại việc chính, mở chuông: không chỗ nào thấy bậc hay số vi phạm. GVCN cùng HV vẫn thấy.
- TVV: lô Chuyển lớp có HV khác tuần vào: một dòng, panel ghi tuần ở từng HV; lưu một HV, dòng còn lại đúng số; Hoàn tác.
- Mở link chuông cũ của lô Chuyển lớp (khoá có tuần): vẫn đúng việc.
- Head: Đang theo dõi, bấm Bỏ theo dõi một tuyến Chuyển lớp rồi Hoàn tác.
- Head: đổi lớp HV đang chờ "Xếp lịch MTn" trong cùng chi nhánh: dòng ghi lớp mới, bấm mở đúng HV.
- Admin: Của GV, Chọn người, mở một dòng chấm, nhập điểm, đóng: vẫn ở đúng GV đó; bấm ✕ về Của tôi; Đã xong không có Case hay vi phạm.
- Đổi sang tiếng Anh: danh sách, Nhắc việc, chuông không còn chữ Việt ở tên việc.
- 1280, danh sách và panel cùng mở: tên việc đủ chữ, mẩu nhạt nhường chỗ trước.

## Sau khi PTA rà (27/12)
Đã gộp `phong/dot-50a-2-ghep`: bài tên "Test" và môn tự đặt đi qua `tenViecDu`, mỗi môn tự đặt một ô.

**Quyền (lỗi có sẵn trên main, thu hẹp lại đúng luật cũ):**
- `GET /y-thuc/tra-lai/:id`: BPXL, Lead BPXL đọc được nội dung và bậc vi phạm. Nay 403 (N298 ⑤).
- `GET /my-work/da-xong?nguoi=<GV>`: Admin chỉ còn việc chấm; Head chỉ thấy việc đã xong ở chi nhánh mình.

**Tên việc:**
- Nhắc việc gọi đúng tên danh sách (trước: "Thiếu dữ liệu đánh giá", "Nhập điểm", Gán TVV thành "Trao đổi với PH về…").
- Đang theo dõi: Trao đổi với PH · Chuyển lớp có "từ {lớp cũ}"; HV đã ở lớp mới thì ghi "từ {lớp cũ}", không lặp mã lớp.
- Bàn giao sang ba lớp trở lên ghi "→ 3 lớp".

**Theo khung v75:** Trao đổi với PH · SOS có nhãn S1 đến S3; "Tình hình học tập" ghi ai hỏi; Báo cáo PH, Chốt lộ trình ghi "Cả lớp" (một HV thì ghi tên); góc một GV ghi "n bài" như Của GV. Phép D39a3-12 đến D39a3-15; ba băm TD4-a chụp lại, chỉ thêm trường `sos`.

**Sửa lời bàn giao trên:** tin trong hộp chuông CHƯA đọc `tenViecDu` (còn "Trao đổi với PH · Phối hợp SOS · MT2"), chỉ Nhắc việc và thư đọc. Để 39f.

**Bản chép dữ liệu thật** (83 tài khoản, 15.517 lượt dòng): 0 thiếu tên, 0 ô trống, 0 "vào W…". 1.594 dòng gộp: 0 khác người giữ, 0 khác loại việc; 8 dòng nhiều lớp đều là Chấm Test gộp theo tuần (chủ ý 39a-2). `/my-work` trung vị 49 ms, `/theo-doi` 33 ms. Bản chép đã xoá.

**[XM] thêm:**
13. Panel gọi khác dòng: "Nhập điểm" (Chấm Test), "Phương án" (Thêm PA, Xác nhận PA), "Mô tả Case" (Xác nhận Case, Nhận Case), "Vi phạm" (Xử lý); lô Chuyển lớp ghi tên bước Tuyến "TVV trao đổi với PH". Có phép khoá (RC08), không đổi ở đây.
14. Việc giao tay không gắn HV: tên việc đứng ở cột HV, khung ghi "Cả lớp" ở đó. Giữ vì `ten-viec.md` mục 3 ghi không đổi.
15. Cột phải ở 1440 rộng 480 px, khung 320 px, nên "từ MB FT …" bị cắt ở TVV.
