# Đợt 39 · Lời giao cho phiên code

> **Khung v75 đã duyệt 26/12 (N506).** Lượt 1 thêm phiên 39g. Khung và `DESIGN.md` T6, T7 trái nhau thì theo T6, T7.

Bốn lượt, ba lượt đầu mỗi lượt hai phiên chạy cùng lúc. Lượt sau mở khi lượt trước đã vào main.

| Phiên | Lượt | Cần có trên main | Chạy cùng | Model · effort (B) |
|---|---|---|---|---|
| 39a-1 | 1 | Không cần PR nào trước. | 39b-1 | Opus 5.6 · high (Sonnet 5.6 · xhigh) |
| 39b-1 | 1 | Không cần PR nào trước. | 39a-1 | Opus 5.6 · high (Sonnet 5.6 · xhigh) |
| 39g | 1 | Không cần PR nào trước. | 39a-1, 39b-1 | Opus 5.6 · high (Sonnet 5.6 · xhigh) |
| 39a-2 | 2 | 39a-1 đã vào main. | 39b-2 | Opus 5.6 · high (Sonnet 5.6 · xhigh) |
| 39b-2 | 2 | 39b-1 đã vào main. | 39a-2 | Opus 5.6 · high (Sonnet 5.6 · xhigh) |
| 39a-3 | 3 | 39a-2 đã vào main. | 39c | Opus 5.6 · high (Sonnet 5.6 · xhigh) |
| 39c | 3 | 39b-2 đã vào main. | 39a-3 | Opus 5.6 · high (Sonnet 5.6 · xhigh) |
| 39d | 4 | 39a-3 đã vào main. | không | Opus 5.6 · high (Sonnet 5.6 · xhigh) |
| 39e | XONG | #3556, #3561 | | |
| 39b-3 | lúc nào cũng được | Không cần PR nào trước. | mọi phiên | Opus 5.6 · high (Sonnet 5.6 · xhigh) |
| 39f | 4 | 39a-3 đã vào main. | 39d | Opus 5.6 · high (Sonnet 5.6 · xhigh) |

PTA khi nhận PR: đọc diff · 39a-1, 39a-2, 39b-2, 39c, 39d, 39e chạy `/security-review` · 39b-2 thêm `/code-review high` và thử Hoàn tác trên bản chép thật (K22) · so ảnh với khung · gộp theo K24.

## 39a-1

```text
Bạn làm phần 39a-1 của Đợt 39 trong repo PISA Tracking. Model Opus 5.6, effort high (phương án B: Sonnet 5.6, xhigh). Trả lời tiếng Việt.

1. `git fetch`, tạo nhánh `claude/dot-39a-1-cay` từ `origin/main`. Kiểm trên `origin/main` đã có `docs/superpowers/specs/2026-12-26-sau-v75/ke-hoach.md`. Không cần PR nào trước. Thiếu thì dừng và báo.
2. Đọc `CLAUDE.md`; `docs/superpowers/specs/2026-12-26-sau-v75/ke-hoach.md` mục 3 và phiếu 39a; rồi `docs/superpowers/specs/2026-12-26-sau-v75/39a-cong-viec.md`: các mục đầu, dòng "PTA 26/12" ở cuối (thắng khuyến nghị), và đúng phần của bạn: PR 39a-1 (Việc 1, 2: cây hạng mục). Không làm phần khác, không sửa tệp của phiên 39b-1 đang chạy cùng lúc.
3. Dựng khung để xem: `node thiet-ke/v75/dung.mjs <tệp ra>`, mở bằng trình duyệt, chọn đúng màn. Khung đã duyệt quyết định hình; `plan.md` N479 đến N511 quyết định tính năng; mọi thao tác web đang có phải còn (K11). Khung và kế hoạch trái nhau thì theo khung và ghi lại, trừ chỗ phiếu ghi chủ SP hoặc PTA đã chốt.
4. Làm từng việc: phép kiểm đỏ trước, rồi mới sửa mã; xong việc nào commit việc đó. Có giao diện thì gọi skill `thiet-ke` đầu tiên. Mở app bằng dữ liệu mẫu, chụp từng màn vừa sửa ở 1440 và 1280, sáng và tối, đặt cạnh khung rồi tự soi.
5. Xong mọi việc: gộp `origin/main`, chạy `npm run check` một lần. Đạt là EXIT 0 và mọi bước `kiem-*` đều xong.
6. Ghi `docs/superpowers/specs/2026-12-26-sau-v75/ban-giao-39a-1.md` (có mục "Để bấm thử cuối") và `khop-khac.md` nếu đổi bố cục; push nhánh, mở PR NHÁP. Mô tả PR có bảng câu K19, dòng "Tốc độ + compute" với số đo trước và sau, dòng cuối của check. Rồi dừng, không tự gộp.

Chỗ kế hoạch chưa nói thì chọn cách ít đổi nhất và ghi [XM] vào tệp bàn giao. Không deploy, không ghi DB thật, không đọc `.env`, không commit ảnh. Commit và PR không có dòng ghi công.
```

## 39b-1

```text
Bạn làm phần 39b-1 của Đợt 39 trong repo PISA Tracking. Model Opus 5.6, effort high (phương án B: Sonnet 5.6, xhigh). Trả lời tiếng Việt.

1. `git fetch`, tạo nhánh `claude/dot-39b-1-case-pa` từ `origin/main`. Kiểm trên `origin/main` đã có `docs/superpowers/specs/2026-12-26-sau-v75/ke-hoach.md`. Không cần PR nào trước. Thiếu thì dừng và báo.
2. Đọc `CLAUDE.md`; `docs/superpowers/specs/2026-12-26-sau-v75/ke-hoach.md` mục 3 và phiếu 39b; rồi `docs/superpowers/specs/2026-12-26-sau-v75/39b-case-pa.md`: các mục đầu, dòng "PTA 26/12" ở cuối (thắng khuyến nghị), và đúng phần của bạn: PR 1 (các việc ghi cho PR 1 ở đầu tệp). Không làm phần khác, không sửa tệp của phiên 39a-1 đang chạy cùng lúc.
3. Dựng khung để xem: `node thiet-ke/v75/dung.mjs <tệp ra>`, mở bằng trình duyệt, chọn đúng màn. Khung đã duyệt quyết định hình; `plan.md` N479 đến N511 quyết định tính năng; mọi thao tác web đang có phải còn (K11). Khung và kế hoạch trái nhau thì theo khung và ghi lại, trừ chỗ phiếu ghi chủ SP hoặc PTA đã chốt.
4. Làm từng việc: phép kiểm đỏ trước, rồi mới sửa mã; xong việc nào commit việc đó. Có giao diện thì gọi skill `thiet-ke` đầu tiên. Mở app bằng dữ liệu mẫu, chụp từng màn vừa sửa ở 1440 và 1280, sáng và tối, đặt cạnh khung rồi tự soi.
5. Xong mọi việc: gộp `origin/main`, chạy `npm run check` một lần. Đạt là EXIT 0 và mọi bước `kiem-*` đều xong.
6. Ghi `docs/superpowers/specs/2026-12-26-sau-v75/ban-giao-39b-1.md` (có mục "Để bấm thử cuối") và `khop-khac.md` nếu đổi bố cục; push nhánh, mở PR NHÁP. Mô tả PR có bảng câu K19, dòng "Tốc độ + compute" với số đo trước và sau, dòng cuối của check. Rồi dừng, không tự gộp.

Chỗ kế hoạch chưa nói thì chọn cách ít đổi nhất và ghi [XM] vào tệp bàn giao. Không deploy, không ghi DB thật, không đọc `.env`, không commit ảnh. Commit và PR không có dòng ghi công.
```

## 39g

```text
Bạn làm phần 39g của Đợt 39 trong repo PISA Tracking. Model Opus 5.6, effort high (phương án B: Sonnet 5.6, xhigh). Trả lời tiếng Việt.

1. `git fetch`, tạo nhánh `claude/dot-39g-khung-nut-mo` từ `origin/main`. Kiểm trên `origin/main` đã có `docs/superpowers/specs/2026-12-26-sau-v75/ke-hoach.md`. Không cần PR nào trước. Thiếu thì dừng và báo.
2. Đọc `CLAUDE.md`; `DESIGN.md` mục "Luật PHÂN TẦNG" (T1 đến T7); `docs/superpowers/specs/2026-12-26-sau-v75/ke-hoach.md` mục 3; rồi làm trọn `docs/superpowers/specs/2026-12-26-sau-v75/39g-khung-gach-nut-mo.md`. Hai phiên 39a-1 và 39b-1 chạy cùng lúc: không sửa các tệp liệt kê ở mục 3 của phiếu.
3. Dựng khung để xem: `node thiet-ke/v75/dung.mjs <tệp ra>`, mở bằng trình duyệt, chọn đúng màn. Khung đã duyệt quyết định hình; `plan.md` N479 đến N511 quyết định tính năng; mọi thao tác web đang có phải còn (K11). Khung và `DESIGN.md` T6, T7 trái nhau thì theo T6, T7.
4. Làm từng việc: phép kiểm đỏ trước, rồi mới sửa mã; xong việc nào commit việc đó. Có giao diện thì gọi skill `thiet-ke` đầu tiên. Mở app bằng dữ liệu mẫu, chụp từng màn vừa sửa ở 1440 và 1280, sáng và tối, đặt cạnh khung rồi tự soi.
5. Xong mọi việc: gộp `origin/main`, chạy `npm run check` một lần. Đạt là EXIT 0 và mọi bước `kiem-*` đều xong.
6. Ghi `docs/superpowers/specs/2026-12-26-sau-v75/ban-giao-39g.md` (có mục "Để bấm thử cuối") và `khop-khac.md` nếu đổi bố cục; push nhánh, mở PR NHÁP. Mô tả PR có bảng câu K19, dòng "Tốc độ + compute" với số đo trước và sau, dòng cuối của check. Rồi dừng, không tự gộp.

Chỗ kế hoạch chưa nói thì chọn cách ít đổi nhất và ghi [XM] vào tệp bàn giao. Không deploy, không ghi DB thật, không đọc `.env`, không commit ảnh. Commit và PR không có dòng ghi công.
```

## 39a-2

```text
Bạn làm phần 39a-2 của Đợt 39 trong repo PISA Tracking. Model Opus 5.6, effort high (phương án B: Sonnet 5.6, xhigh). Trả lời tiếng Việt.

1. `git fetch`, tạo nhánh `claude/dot-39a-2-cham-test` từ `origin/main`. Kiểm trên `origin/main` đã có `docs/superpowers/specs/2026-12-26-sau-v75/ke-hoach.md`. 39a-1 đã vào main. Thiếu thì dừng và báo.
2. Đọc `CLAUDE.md`; `docs/superpowers/specs/2026-12-26-sau-v75/ke-hoach.md` mục 3 và phiếu 39a; rồi `docs/superpowers/specs/2026-12-26-sau-v75/39a-cong-viec.md`: các mục đầu, dòng "PTA 26/12" ở cuối (thắng khuyến nghị), và đúng phần của bạn: PR 39a-2 (Việc 3 đến 8: Chấm Test, Admin, khung panel 720). Đọc thêm `ban-giao-39a-1.md`, `ban-giao-39g.md` cùng thư mục và làm nốt phần để lại cho bạn: đổi mũi mở cũ ở `congViec/**`, `ClassOverviewPage.tsx`, `DanhSachHvLop.tsx` sang `MuiTenMo` / `MuiChev noi`, xong tệp nào gỡ tệp đó khỏi `CHO_39A2_39B2` trong `prDot39g.tests.ts`. Không làm phần khác, không sửa tệp của phiên 39b-2 đang chạy cùng lúc.
3. Dựng khung để xem: `node thiet-ke/v75/dung.mjs <tệp ra>`, mở bằng trình duyệt, chọn đúng màn. Khung đã duyệt quyết định hình; `plan.md` N479 đến N511 quyết định tính năng; mọi thao tác web đang có phải còn (K11). Khung và kế hoạch trái nhau thì theo khung và ghi lại, trừ chỗ phiếu ghi chủ SP hoặc PTA đã chốt.
4. Làm từng việc: phép kiểm đỏ trước, rồi mới sửa mã; xong việc nào commit việc đó. Có giao diện thì gọi skill `thiet-ke` đầu tiên. Mở app bằng dữ liệu mẫu, chụp từng màn vừa sửa ở 1440 và 1280, sáng và tối, đặt cạnh khung rồi tự soi.
5. Xong mọi việc: gộp `origin/main`, chạy `npm run check` một lần. Đạt là EXIT 0 và mọi bước `kiem-*` đều xong.
6. Ghi `docs/superpowers/specs/2026-12-26-sau-v75/ban-giao-39a-2.md` (có mục "Để bấm thử cuối") và `khop-khac.md` nếu đổi bố cục; push nhánh, mở PR NHÁP. Mô tả PR có bảng câu K19, dòng "Tốc độ + compute" với số đo trước và sau, dòng cuối của check. Rồi dừng, không tự gộp.

Chỗ kế hoạch chưa nói thì chọn cách ít đổi nhất và ghi [XM] vào tệp bàn giao. Không deploy, không ghi DB thật, không đọc `.env`, không commit ảnh. Commit và PR không có dòng ghi công.
```

## 39b-2

```text
Bạn làm phần 39b-2 của Đợt 39 trong repo PISA Tracking. Model Opus 5.6, effort high (phương án B: Sonnet 5.6, xhigh). Trả lời tiếng Việt.

1. `git fetch`, tạo nhánh `claude/dot-39b-2-ket-qua-pa` từ `origin/main`. Kiểm trên `origin/main` đã có `docs/superpowers/specs/2026-12-26-sau-v75/ke-hoach.md`. 39b-1 đã vào main. Thiếu thì dừng và báo.
2. Đọc `CLAUDE.md`; `docs/superpowers/specs/2026-12-26-sau-v75/ke-hoach.md` mục 3 và phiếu 39b; rồi `docs/superpowers/specs/2026-12-26-sau-v75/39b-case-pa.md`: các mục đầu, dòng "PTA 26/12" ở cuối (thắng khuyến nghị), và đúng phần của bạn: PR 2 (các việc ghi cho PR 2 ở đầu tệp; mục 8 là PR 3, phiên khác làm). Đọc thêm `ban-giao-39b-1.md`, `ban-giao-39g.md` cùng thư mục và làm nốt phần để lại: mũi mở cũ ở `FormPa.tsx`, `CasePanel.tsx`, `CaseSosControls`, `TheYeuCau`, `MockDetailPage`; xong tệp nào gỡ khỏi `CHO_39A2_39B2` trong `prDot39g.tests.ts`; đổi `mywork.ts` thì sửa kèm `PaDangChay.tsx`. Không làm phần khác, không sửa tệp của phiên 39a-2 đang chạy cùng lúc.
3. Dựng khung để xem: `node thiet-ke/v75/dung.mjs <tệp ra>`, mở bằng trình duyệt, chọn đúng màn. Khung đã duyệt quyết định hình; `plan.md` N479 đến N511 quyết định tính năng; mọi thao tác web đang có phải còn (K11). Khung và kế hoạch trái nhau thì theo khung và ghi lại, trừ chỗ phiếu ghi chủ SP hoặc PTA đã chốt.
4. Làm từng việc: phép kiểm đỏ trước, rồi mới sửa mã; xong việc nào commit việc đó. Có giao diện thì gọi skill `thiet-ke` đầu tiên. Mở app bằng dữ liệu mẫu, chụp từng màn vừa sửa ở 1440 và 1280, sáng và tối, đặt cạnh khung rồi tự soi.
5. Xong mọi việc: gộp `origin/main`, chạy `npm run check` một lần. Đạt là EXIT 0 và mọi bước `kiem-*` đều xong.
6. Ghi `docs/superpowers/specs/2026-12-26-sau-v75/ban-giao-39b-2.md` (có mục "Để bấm thử cuối") và `khop-khac.md` nếu đổi bố cục; push nhánh, mở PR NHÁP. Mô tả PR có bảng câu K19, dòng "Tốc độ + compute" với số đo trước và sau, dòng cuối của check. Rồi dừng, không tự gộp.

Chỗ kế hoạch chưa nói thì chọn cách ít đổi nhất và ghi [XM] vào tệp bàn giao. Không deploy, không ghi DB thật, không đọc `.env`, không commit ảnh. Commit và PR không có dòng ghi công.
```

## 39a-3

```text
Bạn làm phần 39a-3 của Đợt 39 trong repo PISA Tracking. Model Opus 5.6, effort high (phương án B: Sonnet 5.6, xhigh). Trả lời tiếng Việt.

1. `git fetch`, tạo nhánh `claude/dot-39a-3-ten-viec` từ `origin/main`. Kiểm trên `origin/main` đã có `docs/superpowers/specs/2026-12-26-sau-v75/ke-hoach.md`. 39a-2 đã vào main. Thiếu thì dừng và báo.
2. Đọc `CLAUDE.md`; `docs/superpowers/specs/2026-12-26-sau-v75/ke-hoach.md` mục 3 và phiếu 39a; rồi `docs/superpowers/specs/2026-12-26-sau-v75/39a-cong-viec.md`: các mục đầu, dòng "PTA 26/12" ở cuối (thắng khuyến nghị), và đúng phần của bạn: PR 39a-3 (Việc 9 đến 12: tên việc), bảng `../2026-12-26-gop-y-v75/ten-viec.md`. Đợt 51 (`../2026-12-26-dot-51/`) có thể đã vào main: tên và mô tả việc họp dùng lại hàm của Đợt 51, không dựng hàm thứ hai. 39a-1 để lại hai chỗ: dòng Progress / Final thiếu chữ "Chấm Test", tên ngắn "Tình hình học" dưới mục "Tình hình học tập". Không làm phần khác, không sửa tệp của phiên 39c đang chạy cùng lúc.
3. Dựng khung để xem: `node thiet-ke/v75/dung.mjs <tệp ra>`, mở bằng trình duyệt, chọn đúng màn. Khung đã duyệt quyết định hình; `plan.md` N479 đến N511 quyết định tính năng; mọi thao tác web đang có phải còn (K11). Khung và kế hoạch trái nhau thì theo khung và ghi lại, trừ chỗ phiếu ghi chủ SP hoặc PTA đã chốt.
4. Làm từng việc: phép kiểm đỏ trước, rồi mới sửa mã; xong việc nào commit việc đó. Có giao diện thì gọi skill `thiet-ke` đầu tiên. Mở app bằng dữ liệu mẫu, chụp từng màn vừa sửa ở 1440 và 1280, sáng và tối, đặt cạnh khung rồi tự soi.
5. Xong mọi việc: gộp `origin/main`, chạy `npm run check` một lần. Đạt là EXIT 0 và mọi bước `kiem-*` đều xong.
6. Ghi `docs/superpowers/specs/2026-12-26-sau-v75/ban-giao-39a-3.md` (có mục "Để bấm thử cuối") và `khop-khac.md` nếu đổi bố cục; push nhánh, mở PR NHÁP. Mô tả PR có bảng câu K19, dòng "Tốc độ + compute" với số đo trước và sau, dòng cuối của check. Rồi dừng, không tự gộp.

Chỗ kế hoạch chưa nói thì chọn cách ít đổi nhất và ghi [XM] vào tệp bàn giao. Không deploy, không ghi DB thật, không đọc `.env`, không commit ảnh. Commit và PR không có dòng ghi công.
```

## 39c

```text
Bạn làm phần 39c của Đợt 39 trong repo PISA Tracking. Model Opus 5.6, effort high (phương án B: Sonnet 5.6, xhigh). Trả lời tiếng Việt.

1. `git fetch`, tạo nhánh `claude/dot-39c-phan-tich` từ `origin/main`. Kiểm trên `origin/main` đã có `docs/superpowers/specs/2026-12-26-sau-v75/ke-hoach.md`. 39b-2 đã vào main. Thiếu thì dừng và báo.
2. Đọc `CLAUDE.md`; `docs/superpowers/specs/2026-12-26-sau-v75/ke-hoach.md` mục 3 và phiếu 39c; rồi `docs/superpowers/specs/2026-12-26-sau-v75/39c-phan-tich.md`: các mục đầu, dòng "PTA 26/12" ở cuối (thắng khuyến nghị), và đúng phần của bạn: cả phiếu. Không làm phần khác, không sửa tệp của phiên 39a-3 đang chạy cùng lúc.
3. Dựng khung để xem: `node thiet-ke/v75/dung.mjs <tệp ra>`, mở bằng trình duyệt, chọn đúng màn. Khung đã duyệt quyết định hình; `plan.md` N479 đến N511 quyết định tính năng; mọi thao tác web đang có phải còn (K11). Khung và kế hoạch trái nhau thì theo khung và ghi lại, trừ chỗ phiếu ghi chủ SP hoặc PTA đã chốt.
4. Làm từng việc: phép kiểm đỏ trước, rồi mới sửa mã; xong việc nào commit việc đó. Có giao diện thì gọi skill `thiet-ke` đầu tiên. Mở app bằng dữ liệu mẫu, chụp từng màn vừa sửa ở 1440 và 1280, sáng và tối, đặt cạnh khung rồi tự soi.
5. Xong mọi việc: gộp `origin/main`, chạy `npm run check` một lần. Đạt là EXIT 0 và mọi bước `kiem-*` đều xong.
6. Ghi `docs/superpowers/specs/2026-12-26-sau-v75/ban-giao-39c.md` (có mục "Để bấm thử cuối") và `khop-khac.md` nếu đổi bố cục; push nhánh, mở PR NHÁP. Mô tả PR có bảng câu K19, dòng "Tốc độ + compute" với số đo trước và sau, dòng cuối của check. Rồi dừng, không tự gộp.

Chỗ kế hoạch chưa nói thì chọn cách ít đổi nhất và ghi [XM] vào tệp bàn giao. Không deploy, không ghi DB thật, không đọc `.env`, không commit ảnh. Commit và PR không có dòng ghi công.
```

## 39d

```text
Bạn làm phần 39d của Đợt 39 trong repo PISA Tracking. Model Opus 5.6, effort high (phương án B: Sonnet 5.6, xhigh). Trả lời tiếng Việt.

1. `git fetch`, tạo nhánh `claude/dot-39d-nguoi-theo-doi` từ `origin/main`. Kiểm trên `origin/main` đã có `docs/superpowers/specs/2026-12-26-sau-v75/ke-hoach.md`. 39a-3 đã vào main. Thiếu thì dừng và báo.
2. Đọc `CLAUDE.md`; `docs/superpowers/specs/2026-12-26-sau-v75/ke-hoach.md` mục 3 và phiếu 39d; rồi `docs/superpowers/specs/2026-12-26-sau-v75/../2026-12-26-gop-y-v75/theo-doi.md`: các mục đầu, dòng "PTA 26/12" ở cuối (thắng khuyến nghị), và đúng phần của bạn: mục 1, bảng T1 ở mục 3 (5 việc), câu trả lời ở mục 4 và BỐN việc thêm ở mục 4 (tự viết phép kiểm đỏ trước cho từng việc). Không làm phần khác, không sửa tệp của phiên khác đang chạy cùng lúc.
3. Dựng khung để xem: `node thiet-ke/v75/dung.mjs <tệp ra>`, mở bằng trình duyệt, chọn đúng màn. Khung đã duyệt quyết định hình; `plan.md` N479 đến N511 quyết định tính năng; mọi thao tác web đang có phải còn (K11). Khung và kế hoạch trái nhau thì theo khung và ghi lại, trừ chỗ phiếu ghi chủ SP hoặc PTA đã chốt.
4. Làm từng việc: phép kiểm đỏ trước, rồi mới sửa mã; xong việc nào commit việc đó. Có giao diện thì gọi skill `thiet-ke` đầu tiên. Mở app bằng dữ liệu mẫu, chụp từng màn vừa sửa ở 1440 và 1280, sáng và tối, đặt cạnh khung rồi tự soi.
5. Xong mọi việc: gộp `origin/main`, chạy `npm run check` một lần. Đạt là EXIT 0 và mọi bước `kiem-*` đều xong.
6. Ghi `docs/superpowers/specs/2026-12-26-sau-v75/ban-giao-39d.md` (có mục "Để bấm thử cuối") và `khop-khac.md` nếu đổi bố cục; push nhánh, mở PR NHÁP. Mô tả PR có bảng câu K19, dòng "Tốc độ + compute" với số đo trước và sau, dòng cuối của check. Rồi dừng, không tự gộp.

Chỗ kế hoạch chưa nói thì chọn cách ít đổi nhất và ghi [XM] vào tệp bàn giao. Không deploy, không ghi DB thật, không đọc `.env`, không commit ảnh. Commit và PR không có dòng ghi công.
```

## 39e

XONG 26/12 (#3556, phần còn lại #3561). Không dán lại.

## 39f

```text
Bạn làm phần 39f của Đợt 39 trong repo PISA Tracking. Model Opus 5.6, effort high (phương án B: Sonnet 5.6, xhigh). Trả lời tiếng Việt.

1. `git fetch`, tạo nhánh `claude/dot-39f-chuong` từ `origin/main`. Kiểm trên `origin/main` đã có `docs/superpowers/specs/2026-12-26-sau-v75/ke-hoach.md`. 39a-3 đã vào main. Thiếu thì dừng và báo.
2. Đọc `CLAUDE.md`; `docs/superpowers/specs/2026-12-26-sau-v75/ke-hoach.md` mục 3 và phiếu 39f; rồi `docs/superpowers/specs/2026-12-26-gop-y-v75/lan-4.md` mục B2 và dòng 39f ở mục "Khung không vẽ". Phần của bạn: đúng năm ý của phiếu 39f, chỉ đổi dáng. Không làm phần khác, không sửa tệp của phiên khác đang chạy cùng lúc.
3. Dựng khung để xem: `node thiet-ke/v75/dung.mjs <tệp ra>`, mở bằng trình duyệt, chọn đúng màn. Khung đã duyệt quyết định hình; `plan.md` N479 đến N511 quyết định tính năng; mọi thao tác web đang có phải còn (K11). Khung và kế hoạch trái nhau thì theo khung và ghi lại, trừ chỗ phiếu ghi chủ SP hoặc PTA đã chốt.
4. Làm từng việc: phép kiểm đỏ trước, rồi mới sửa mã; xong việc nào commit việc đó. Có giao diện thì gọi skill `thiet-ke` đầu tiên. Mở app bằng dữ liệu mẫu, chụp từng màn vừa sửa ở 1440 và 1280, sáng và tối, đặt cạnh khung rồi tự soi.
5. Xong mọi việc: gộp `origin/main`, chạy `npm run check` một lần. Đạt là EXIT 0 và mọi bước `kiem-*` đều xong.
6. Ghi `docs/superpowers/specs/2026-12-26-sau-v75/ban-giao-39f.md` (có mục "Để bấm thử cuối") và `khop-khac.md` nếu đổi bố cục; push nhánh, mở PR NHÁP. Mô tả PR có bảng câu K19, dòng "Tốc độ + compute" với số đo trước và sau, dòng cuối của check. Rồi dừng, không tự gộp.

Chỗ kế hoạch chưa nói thì chọn cách ít đổi nhất và ghi [XM] vào tệp bàn giao. Không deploy, không ghi DB thật, không đọc `.env`, không commit ảnh. Commit và PR không có dòng ghi công.
```

## 39b-3

```text
Bạn làm phần 39b-3 của Đợt 39 trong repo PISA Tracking: đổi lớp, quay lại học thì hạn tính lại. Model Opus 5.6, effort high (phương án B: Sonnet 5.6, xhigh). Trả lời tiếng Việt.

1. `git fetch`, tạo nhánh `claude/dot-39b-3-quay-lai-hoc` từ `origin/main`. Kiểm có mục 8 trong `docs/superpowers/specs/2026-12-26-sau-v75/39b-case-pa.md`; thiếu thì dừng và báo.
2. Đọc `CLAUDE.md`, mục 8 của tệp đó, luật N469, N478, N499, N219, N465 trong `plan.md` (tìm bằng grep), và `docs/superpowers/specs/2026-12-26-dot-37/ban-giao-37a.md`. Chỉ làm Việc 11, 12, 13.
3. Mỗi việc: phép kiểm đỏ trước, sửa, chạy phép kiểm liên quan và tsc, commit riêng. Số dòng có thể lệch, tìm theo tên hàm. Không đổi màn, không đổi quyền, không migrate.
4. Xong: gộp `origin/main`, chạy `npm run check` một lần. Đạt là EXIT 0 và mọi bước `kiem-*` xong.
5. Ghi `docs/superpowers/specs/2026-12-26-sau-v75/ban-giao-39b-3.md` (đã làm gì, [XM], "Để bấm thử cuối", kết quả check), đẩy nhánh, mở PR NHÁP. Mô tả PR có bảng câu K19 theo `docs/pta/cau-hoi-logic.md` và dòng "Tốc độ + compute". Rồi dừng, không tự gộp.
6. Không deploy, không ghi DB thật, không đọc `.env`, không commit ảnh. Kho công khai: không ghi tên thật của HV. Commit và PR không có dòng ghi công.
```
