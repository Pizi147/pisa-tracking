# Bàn giao phần 39a-2: Chấm Test, Admin ba góc nhìn, panel 720

Nhánh `claude/dot-39a-2-cham-test`, tách từ `origin/main` 4e7ab8832, đã gộp `origin/main` 8682d7310. Đặc tả: `39a-cong-viec.md` Việc 3 đến 8, kèm phần 39g để lại. Luật: `plan.md` N487, N495 ⑤ ⑥ ⑫, N506, N225, N475; sổ tay B6–B12, B22, B31, C8–C10, D16, D21. So khung và bảng thao tác TRƯỚC → SAU: `thiet-ke/v75/khop-khac-39a-2.md`.

## Đã làm
- **Một hàm đếm Chấm Test** (`demChamTest.ts`, `vaoChamTest`): Công việc, trang Test (dữ liệu), hàng HV, Tổng quan cùng một luật. Máy chủ trả thêm `chamTest` ở `/my-work` và `/cham/lich-test`; trang Test hiện số này là phần của 40a.
- **Dòng Chấm Test** gộp theo tuần, bấm sang trang Test. Người chấm đổi người ngay trên dòng.
- **Chip "Lớp của tôi"** là lọc. **Admin** có ba góc nhìn, không đổi quyền xem.
- **Panel 720** mọi màn, năm ô kỹ năng một hàng, dòng đang mở luôn trong màn.
- **Phần 39g để lại:** mũi mở ở `congViec/**`, `ClassOverviewPage`, `DanhSachHvLop`, `ClassYThucCard`, `SkillBoard` dùng `MuiChev`; `CHO_39A2_39B2` chỉ còn tệp của 39b-2.
- Hướng dẫn Nhập điểm, Speaking chung, bản Anh theo cách làm mới.

## Lỗi gặp trong lúc làm, đã sửa
- Lề tên lệch 7 px giữa các mục trong danh sách: bề rộng cột Lớp nay tính chung.
- Ô đổi người chấm trong dòng đẩy chữ "Chấm Test · tuần" ra khỏi màn ở 1440: nay là chữ + ▾ như cột Phụ trách, hẹp thì cắt tên (rê chuột thấy đủ).
- "Thiếu 3 lớp" bị cắt ở Của tôi của Admin.

## Người dùng sẽ thấy khác
Bài L R W thi tuần này không còn trong Công việc tới thứ Hai tuần sau, nên số việc của GV giảm ngay hôm lên web (dữ liệu mẫu: GVCN bớt 4 dòng chấm).

## [XM] cho PTA
1. `chamTest.tong` đếm bài theo người được phân công. Bài môn chưa có GV (Head giữ hộ) và việc Nhập điểm giao tay cho người khác không cộng, không trừ, nên có thể lệch dòng việc.
2. `chamTest` ở `/cham/lich-test` không theo tuần đang xem, bộ lọc TVV, "Lớp tôi dạy"; có theo lớp đang lọc và chi nhánh.
3. Head xem MỘT GV vẫn mỗi lớp một dòng, bấm mở panel (PTA ②), dù không có cột Phụ trách.
4. Trong mục Chấm Test, dòng chỉ ghi mã tuần; ở Mọi việc mới có chữ "Chấm Test". Loại bài xem khi rê chuột. Dòng của Head vẫn ghi "Progress", "Final" không kèm "Chấm Test": để 39a-3.
5. Dòng Chấm Test không có tuần không gộp, bấm mở panel. Lớp vừa chấm xong đứng riêng ở cuối mục.
6. Admin chưa có ô "Chọn người" (khung có vẽ). Đã xong của Admin không theo góc nhìn (PTA ⑤).
7. Admin: Của GV đếm theo từng GV, Tất cả gộp theo lớp, nên Của GV có thể **nhiều dòng hơn** Tất cả (dữ liệu mẫu: 22 và 16 dòng; quá hạn 14 và 6). Đúng kế hoạch, nhưng dễ gây hỏi. Khuyên: cho Của GV gộp như Tất cả.
8. `DESIGN.md` CV2: đã sửa thành 720 lúc rà.
9. Năm ô kỹ năng: muốn ghi "Đạt", "Chờ Head duyệt" như khung thì máy chủ phải trả thêm dữ liệu.
10. Khối đầu panel: kẻ giữa hàng Phụ trách và Theo dõi theo góp ý B1, khung không vẽ. Ngày để độ đậm thường như khung (kế hoạch ghi 600).
11. Viết Báo cáo PH còn 720 (trước 960), cột HV 240 → 200. Bảng "Case & phương án" xuống dòng thay vì cắt chữ.
12. `docs/cam-nang/noi-dung/gv.mjs:34` còn "Chấm bài › Speaking chấm chung": để đợt cập nhật cẩm nang.
13. Máy kiểm `kiem.mjs --tu 1280 --bo 63,19` đã chạy lúc rà: 52 phải sửa, 26 nên xem; `origin/main` 51 và 26. Chỗ thêm duy nhất là thẻ bọc ô đổi người chấm (chỉ chặn bấm lan ra dòng, bên trong là nút thật).

## Đã xem trên app
Dữ liệu mẫu. Tối 1440: GVCN, GV L R W, GV Speaking, TVV, Head (Của GV, panel), Admin ba góc nhìn, Hồ sơ Lớp, thi thật. Tối 1280: GVCN, GV Writing. Sáng: GVCN 1440, Admin 1280, thi thật 1280. Không lỗi console, không trượt ngang. Ô đổi người chấm trong dòng xem bằng dữ liệu giả ở trình duyệt vì dữ liệu mẫu không có ca này; lúc rà đã dựng lớp vừa đổi GV trên dữ liệu mẫu, bấm lưu và Hoàn tác đều đúng.
Chưa mở được: panel Nhập điểm trên trang Test (chỉ mở bằng link cũ `diem-lop`).

## Rà trước khi gộp, đã sửa
- Khung 720 làm danh sách rộng hơn 560 px nên tên người phụ trách dưới mã lớp bị cắt, mất ▾ ở 1440: nay ghi tên gọn.
- Ô đổi người chấm trên dòng của chính mình bị cắt ("Cao K…"): nay ghi "Bạn ▾", tên đủ khi rê chuột.
- Dòng Chấm Test nhiều lớp: hộp Đổi người chấm ghi thêm mã lớp.

## Tốc độ
Cùng bộ dữ liệu mẫu, main 4e7ab8832 và nhánh, trung vị 7 lần gọi. Không đo trên `mig.sqlite` (máy cloud không có).

| Đường | Câu SQL | ms | Byte |
|---|---|---|---|
| `/my-work` GVCN | 49 → 49 | 29 → 30 | 49.138 → 44.846 |
| `/my-work` GVBM | 42 → 42 | 24 → 22 | 30.492 → 28.055 |
| `/my-work` GV Speaking | 41 → 41 | 24 → 23 | 29.953 → 30.461 |
| `/my-work` Head | 37 → 37 | 12 → 11 | 21.210 → 21.271 |
| `/my-work` Admin | 9 → 9 | 2 → 3 | 1.750 → 1.811 |
| `/my-work` TVV, BPXL, CX | 15, 8, 5, không đổi | không đổi | không đổi |
| `/my-work?nguoi=tat-ca` Head | 61 → 61 | 38 → 35 | 170.996 → 161.221 |
| `/my-work?nguoi=tat-ca` Admin | 14 → 14 | 10 → 9 | 36.707 → 27.728 |
| `/my-work/theo-doi` Head, BPXL | 20, 15, không đổi | 15 → 14, 5 → 4 | không đổi |
| `/cham/lich-test` GVCN | 17 → 17 | 8 → 10 | 20.315 → 20.872 |
| `/cham/lich-test` Head | 19 → 19 | 9 → 9 | 27.390 → 27.451 |

Mọi việc không phải việc chấm trùng từng ký tự giữa hai bản. Admin đổi góc nhìn không gọi lại máy chủ. Chưa đo lần vẽ lại của danh sách 200 dòng.

## Check
`npm run check` một lượt trọn trên commit `b37f7b1f5` (đã gộp `origin/main` 8682d7310): EXIT 0, `CHECK ĐẠT` (549 s), `TẤT CẢ 9843 KIỂM TRA ĐỀU ĐẠT`, chín bước `kiem-*` và `tsc web` đạt. Bước `sqld` **bỏ qua** vì máy cloud không có `sqld` (các ca Hrana chưa chạy). Sau lượt đó chỉ thêm chữ vào tệp bàn giao.
Hai lượt trước đỏ, đã sửa: `kiem-css` (tên lớp CSS trùng phủ định trong mã) và bốn phép so chữ mã (`BCT-4`, `RA20a-4`, `Dot10-11c`, mốc cắt ở `prCvM2b`).

## Để bấm thử cuối
- GV dạy hai lớp cùng tuần thi: bấm dòng "n bài" ở Chấm Test, trang Test mở đúng tuần, thấy cả hai lớp. Bấm dòng một lớp: chỉ thấy lớp đó. Quay lại về đúng Công việc.
- GV chấm hết bài của một lớp trong dòng hai lớp: dòng còn lớp kia, lớp vừa xong đứng cuối mục.
- Lớp vừa đổi GV: người đang giữ bài bấm tên trên dòng Chấm Test, chuyển cho GV kia, Hoàn tác.
- GVCN: bấm chip Học thuật của một lớp, bấm lại để bỏ lọc; bấm khi panel đang mở và có chữ đang gõ.
- Head: Của GV, bấm một dòng chấm, đổi hạn, đổi người, "Việc tiếp" qua ba việc; dòng đang mở luôn thấy.
- Admin: đổi ba góc nhìn, tải lại trang vẫn đúng góc nhìn; không thấy Case, SOS, vi phạm.
- Mở link chuông "bài quá hạn" của một lớp: panel Nhập điểm mở, dòng tuần chứa lớp đó được tô.
- 1280: mở panel ở Hồ sơ HV, Hồ sơ Lớp, viết Báo cáo PH, chọn bước sau thi.
