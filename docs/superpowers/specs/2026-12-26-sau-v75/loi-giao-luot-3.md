# Lượt 3 · Lời giao để dán ở account khác (N514)

> **39c đã đưa chủ SP 26/12 tối** (chỉ cần 39b-1, đã trên main). **39a-3, 53b đã đưa 26/12 đêm** (39b-2 vào main, #3592). Việc 8, 9 của 53b chuyển sang 39b-5 làm trên máy. 50a-2 cũng đã đưa. Ba phiên chạy cùng lúc được. PTA tìm PR bằng `gh pr list`. Khi nhận: đọc diff · 39c chạy `/security-review` · 53b việc 4 thử bản chép · so ảnh với khung · ghép, một lượt check, gộp theo K24.

## 39a-3 · Tên việc

```text
Bạn làm phần 39a-3 (tên và mô tả từng việc trong Công việc) trong repo PISA Tracking (GitHub Pizi147/Pisa-tracking). Model Opus bản mới nhất, effort high (phương án B: Sonnet, xhigh). Trả lời tiếng Việt. Bạn không nhắn được cho phiên planning, nên đừng chờ trả lời: chỗ chưa rõ thì chọn cách ít đổi nhất và ghi [XM] vào tệp bàn giao.

1. `git fetch`, tạo nhánh `claude/dot-39a-3-ten-viec` từ `origin/main`. Trên `origin/main` phải có: `docs/superpowers/specs/2026-12-26-sau-v75/ban-giao-39a-2.md`, `docs/superpowers/specs/2026-12-26-sau-v75/ban-giao-39b-2.md`, `docs/superpowers/specs/2026-12-26-dot-51/ban-giao.md`. Thiếu cái nào thì dừng và nói thiếu gì.
2. Đọc `CLAUDE.md`; `docs/superpowers/specs/2026-12-26-sau-v75/ke-hoach.md` mục 3; rồi phiếu 39a trong tệp đó (cả dòng "39a-3 thêm" và "PTA quyết sau khi rà 39a-2": Của GV gộp như Tất cả, ô Chọn người, chữ "Chấm Test" trước Progress / Final, thứ tự L R W S G); `docs/superpowers/specs/2026-12-26-sau-v75/39a-cong-viec.md`: các mục đầu, dòng "PTA 26/12" ở cuối (thắng khuyến nghị), và đúng phần PR 39a-3 (Việc 9 đến 12); bảng tên `docs/superpowers/specs/2026-12-26-gop-y-v75/ten-viec.md`; `ban-giao-39a-1.md`, `ban-giao-39a-2.md` cùng thư mục. Tên và mô tả việc họp dùng lại hàm của Đợt 51 (`tenHop`, `dongMacDinh.ts`), không dựng hàm thứ hai.
3. Dựng khung: `node thiet-ke/v75/dung.mjs <tệp ra>`, mở bằng trình duyệt, màn 2 (Công việc). Khung đã duyệt quyết định hình. Tính năng theo `plan.md` N479 đến N515 (tra bằng grep). Mọi thao tác web đang có phải còn (K11). Khung và kế hoạch trái nhau thì theo khung và ghi lại, trừ chỗ ghi chủ SP hoặc PTA đã chốt.
4. Làm từng việc: phép kiểm đỏ trước, rồi sửa mã, xong việc nào commit việc đó (chỉ `git add` tệp mình sửa). Câu lỗi mới phải có bản Anh (phép `EN-LOI-GV`). Có giao diện thì gọi skill `thiet-ke` đầu tiên nếu phiên có; mở app dữ liệu mẫu, chụp màn vừa sửa ở 1440 và 1280, nền tối trước rồi sáng, tự soi: cột thẳng, chữ không đè, mép phải thẳng.
5. Xong mọi việc: gộp `origin/main`, chạy `npm run check` một lần. Đạt là EXIT 0 và mọi bước `kiem-*` đều xong.
6. Ghi `docs/superpowers/specs/2026-12-26-sau-v75/ban-giao-39a-3.md` (có mục "Để bấm thử cuối", kèm bảng thao tác trước → sau nếu đổi bố cục), push nhánh, mở PR NHÁP. Mô tả PR có bảng câu K19 (`docs/pta/cau-hoi-logic.md`), dòng "Tốc độ + compute" với số đo trước và sau, dòng cuối của check. Rồi dừng, không tự gộp.

Các phiên khác đang chạy cùng lúc: không sửa `phanTich/**`, `web/src/modules/cases/**`, `keHoachTest.ts`, màn Quản trị, Tạo lớp. Không deploy, không ghi DB thật, không đọc `.env`, không commit ảnh, không ghi tên thật HV. Commit và PR không có dòng ghi công.
```

## 39c · Phân tích SOS, Phân tích lớp

```text
Bạn làm phần 39c (Phân tích SOS, Phân tích lớp) trong repo PISA Tracking (GitHub Pizi147/Pisa-tracking). Model Opus bản mới nhất, effort high (phương án B: Sonnet, xhigh). Trả lời tiếng Việt. Bạn không nhắn được cho phiên planning, nên đừng chờ trả lời: chỗ chưa rõ thì chọn cách ít đổi nhất và ghi [XM] vào tệp bàn giao.

1. `git fetch`, tạo nhánh `claude/dot-39c-phan-tich` từ `origin/main`. Trên `origin/main` phải có: `docs/superpowers/specs/2026-12-26-sau-v75/39c-phan-tich.md` và hàm `tenKhac` ở `shared/domain/khac.ts`. Thiếu cái nào thì dừng và nói thiếu gì.
2. Đọc `CLAUDE.md`; `docs/superpowers/specs/2026-12-26-sau-v75/ke-hoach.md` mục 3; rồi phiếu 39c trong tệp đó và trọn `docs/superpowers/specs/2026-12-26-sau-v75/39c-phan-tich.md` (câu "Giao khi 39b-2 vào main" ở đầu tệp đã bỏ, làm được ngay; dòng "PTA 26/12" ở cuối thắng khuyến nghị); `docs/superpowers/specs/2026-12-26-gop-y-v75/lan-5.md` mục 1 (chữ không đè cột).
3. Dựng khung: `node thiet-ke/v75/dung.mjs <tệp ra>`, mở bằng trình duyệt, màn 9 và màn 8. Khung đã duyệt quyết định hình. Tính năng theo `plan.md` N479 đến N515 (tra bằng grep). Mọi thao tác web đang có phải còn (K11). Khung và kế hoạch trái nhau thì theo khung và ghi lại, trừ chỗ ghi chủ SP hoặc PTA đã chốt.
4. Làm từng việc: phép kiểm đỏ trước, rồi sửa mã, xong việc nào commit việc đó (chỉ `git add` tệp mình sửa). Câu lỗi mới phải có bản Anh (phép `EN-LOI-GV`). Có giao diện thì gọi skill `thiet-ke` đầu tiên nếu phiên có; mở app dữ liệu mẫu, chụp màn vừa sửa ở 1440 và 1280, nền tối trước rồi sáng, tự soi: cột thẳng, chữ không đè, mép phải thẳng.
5. Xong mọi việc: gộp `origin/main`, chạy `npm run check` một lần. Đạt là EXIT 0 và mọi bước `kiem-*` đều xong.
6. Ghi `docs/superpowers/specs/2026-12-26-sau-v75/ban-giao-39c.md` (có mục "Để bấm thử cuối" và bảng khung → thành phần → ảnh, thao tác trước → sau), push nhánh, mở PR NHÁP. Mô tả PR có bảng câu K19 (`docs/pta/cau-hoi-logic.md`), dòng "Tốc độ + compute" với số đo trước và sau, dòng cuối của check. Rồi dừng, không tự gộp.

Các phiên khác đang chạy cùng lúc: không sửa `congViec/**`, `worklist/**`, `web/src/modules/cases/**`, `server/src/cases/**` (trừ `effectiveness.ts`), `DanhSachHvLop.tsx`. Không deploy, không ghi DB thật, không đọc `.env`, không commit ảnh, không ghi tên thật HV. Commit và PR không có dòng ghi công.
```

## 53b · Năm lỗi treo

```text
Bạn làm phần 53b (năm lỗi treo nhỏ, việc 3 đến 7) trong repo PISA Tracking (GitHub Pizi147/Pisa-tracking). Model Opus bản mới nhất, effort high (phương án B: Sonnet, xhigh). Trả lời tiếng Việt. Bạn không nhắn được cho phiên planning, nên đừng chờ trả lời: chỗ chưa rõ thì chọn cách ít đổi nhất và ghi [XM] vào tệp bàn giao.

1. `git fetch`, tạo nhánh `claude/dot-53b-loi-treo` từ `origin/main`. Trên `origin/main` phải có: `docs/superpowers/specs/2026-12-26-sau-v75/ban-giao-39b-2.md`, `docs/superpowers/specs/2026-12-26-sau-v75/ban-giao-39b-3.md`, `docs/superpowers/specs/2026-12-26-dot-51/ban-giao.md`, `docs/superpowers/specs/2026-12-26-dot-52/ban-giao.md`, `server/src/migrate/prDot50a.ts`. Thiếu cái nào thì dừng và nói thiếu gì.
2. Đọc `CLAUDE.md`; `docs/superpowers/specs/2026-12-26-sau-v75/ke-hoach.md` mục 3; rồi `docs/superpowers/specs/2026-12-26-dot-53/ke-hoach.md`: mục 1 và phần chi tiết của Việc 3 đến 7. Chỉ làm năm việc đó (việc 8, 9 đã giao phiên khác). Việc 4 ghi "thử trên bản chép thật": máy cloud không có, ghi vào bàn giao để PTA thử.
3. Tính năng theo `plan.md` N479 đến N515 (tra bằng grep). Mọi thao tác web đang có phải còn (K11). Khung và kế hoạch trái nhau thì theo khung và ghi lại, trừ chỗ ghi chủ SP hoặc PTA đã chốt.
4. Làm từng việc: phép kiểm đỏ trước, rồi sửa mã, xong việc nào commit việc đó (chỉ `git add` tệp mình sửa). Câu lỗi mới phải có bản Anh (phép `EN-LOI-GV`). Có giao diện thì gọi skill `thiet-ke` đầu tiên nếu phiên có; mở app dữ liệu mẫu, chụp màn vừa sửa ở 1440 và 1280, nền tối trước rồi sáng, tự soi: cột thẳng, chữ không đè, mép phải thẳng.
5. Xong mọi việc: gộp `origin/main`, chạy `npm run check` một lần. Đạt là EXIT 0 và mọi bước `kiem-*` đều xong.
6. Ghi `docs/superpowers/specs/2026-12-26-dot-53/ban-giao-53b.md` (có mục "Để bấm thử cuối"), push nhánh, mở PR NHÁP. Mô tả PR có bảng câu K19 (`docs/pta/cau-hoi-logic.md`), dòng "Tốc độ + compute" với số đo trước và sau, dòng cuối của check. Rồi dừng, không tự gộp.

Các phiên khác đang chạy cùng lúc: không sửa `congViec/**`, `phanTich/**`, `web/src/modules/cases/**`, màn Quản trị, Tạo lớp. Không deploy, không ghi DB thật, không đọc `.env`, không commit ảnh, không ghi tên thật HV. Commit và PR không có dòng ghi công.
```
