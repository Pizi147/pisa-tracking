# Lời giao lượt 4 (27/12: cloud 39f, 40a-1; trên máy 39d, 41b)

Bốn phần chạy cùng lúc được. 53c mở sau khi 39d vào main (chung `baoPhTvv.ts`), lời giao ở `../2026-12-26-dot-53/ke-hoach.md`. PTA khi nhận: 39d, 40a-1, 41b chạy `/security-review`; 41b thêm `/code-review high` và thử migrate trên bản chép (K22).

## 39d

```text
Bạn làm phần 39d trong repo PISA Tracking: mở khung việc nào cũng thấy đủ người theo dõi. Model Opus 5.6, effort high (phương án B: Sonnet 5.6, xhigh). Trả lời tiếng Việt.

1. git fetch, tạo nhánh claude/dot-39d-nguoi-theo-doi. Nền: nếu origin/main đã có server/src/tests/prDot54.tests.ts thì cắt từ origin/main; chưa có thì cắt từ origin/phong/dot-39a-3-ghep (39a-3 và Đợt 54, PTA đang gộp vào main) và ghi lại sha nền. Tài liệu mới nhất luôn ở origin/main: tệp nào nền chưa có hoặc cũ hơn thì đọc bằng git show origin/main:<đường dẫn>.
2. Đọc CLAUDE.md; docs/superpowers/specs/2026-12-26-sau-v75/ke-hoach.md mục 3 và phiếu 39d; docs/superpowers/specs/2026-12-26-gop-y-v75/theo-doi.md. Làm bảng T1 ở mục 3 của tệp đó (5 việc) và bốn việc thêm ở mục 4; câu trả lời của chủ SP ở mục 4 thắng khuyến nghị. Không thêm dòng ở Đang theo dõi, không migrate, không thêm quyền xem cho ai. Không làm phần khác. Các phiên khác đang chạy cùng lúc: 39d (người theo dõi), 39f (chuông, cột Lớp của tôi), 40a-1 (trang Test), 41b (Chọn bước SOS), 50b-1 (tên bài, tên môn tự đặt); tránh sửa tệp ngoài phần của mình.
3. Dựng khung để xem: node thiet-ke/v75/dung.mjs <tệp ra>, mở các khung việc và Đang theo dõi. Khung đã duyệt quyết định hình; luật trong plan.md (N471 đến N518, tìm bằng grep) quyết định tính năng; mọi thao tác web đang có phải còn (K11).
4. Từng việc: phép kiểm đỏ trước, rồi mới sửa mã, chạy phép liên quan và tsc, commit riêng. Gọi skill thiet-ke đầu tiên nếu phiên có. Mở app bằng dữ liệu mẫu, chụp màn vừa sửa ở 1440 và 1280, tối trước, đặt cạnh khung rồi tự soi.
5. Xong mọi việc: git fetch. Nếu đã cắt từ phong/dot-39a-3-ghep và main đã có prDot54.tests.ts thì chạy git rebase --onto origin/main <sha nền>; không thì gộp origin/main. Rồi chạy npm run check một lần. Đạt là EXIT 0 và mọi bước kiem-* đều xong.
6. Ghi docs/superpowers/specs/2026-12-26-sau-v75/ban-giao-39d.md (đã làm gì, khác kế hoạch, [XM], "Để bấm thử cuối", kết quả check), thêm khop-khac nếu đổi bố cục. Đẩy nhánh, mở PR NHÁP vào main; mô tả có bảng câu K19, dòng "Tốc độ + compute" kèm số đo trước và sau. Rồi dừng, không tự gộp.

Chỗ kế hoạch chưa nói thì chọn cách ít đổi nhất và ghi [XM] vào tệp bàn giao, đừng dừng để hỏi. Không deploy, không ghi DB thật, không đọc .env, không commit ảnh. Kho công khai: không ghi tên thật của HV. Commit và PR không có dòng ghi công.
```

## 39f

```text
Bạn làm phần 39f trong repo PISA Tracking: hộp chuông và tin góc màn gọn, cột Lớp của tôi hẹp lại. Model Opus 5.6, effort high (phương án B: Sonnet 5.6, xhigh). Trả lời tiếng Việt.

1. git fetch, tạo nhánh claude/dot-39f-chuong. Nền: nếu origin/main đã có server/src/tests/prDot54.tests.ts thì cắt từ origin/main; chưa có thì cắt từ origin/phong/dot-39a-3-ghep (39a-3 và Đợt 54, PTA đang gộp vào main) và ghi lại sha nền. Tài liệu mới nhất luôn ở origin/main: tệp nào nền chưa có hoặc cũ hơn thì đọc bằng git show origin/main:<đường dẫn>.
2. Đọc CLAUDE.md; docs/superpowers/specs/2026-12-26-sau-v75/ke-hoach.md mục 3 và phiếu 39f; docs/superpowers/specs/2026-12-26-gop-y-v75/lan-4.md mục B2 và dòng 39f ở mục "Khung không vẽ". Làm đúng bảy ý của phiếu 39f. Chỉ ý 6 được sửa ở máy chủ, các ý khác chỉ đổi dáng. Không làm phần khác. Các phiên khác đang chạy cùng lúc: 39d (người theo dõi), 39f (chuông, cột Lớp của tôi), 40a-1 (trang Test), 41b (Chọn bước SOS), 50b-1 (tên bài, tên môn tự đặt); tránh sửa tệp ngoài phần của mình.
3. Dựng khung để xem: node thiet-ke/v75/dung.mjs <tệp ra>, mở chuông và màn Công việc vai GV, GVCN, TVV. Khung đã duyệt quyết định hình; luật trong plan.md (N471 đến N518, tìm bằng grep) quyết định tính năng; mọi thao tác web đang có phải còn (K11).
4. Từng việc: phép kiểm đỏ trước, rồi mới sửa mã, chạy phép liên quan và tsc, commit riêng. Gọi skill thiet-ke đầu tiên nếu phiên có. Mở app bằng dữ liệu mẫu, chụp màn vừa sửa ở 1440 và 1280, tối trước, đặt cạnh khung rồi tự soi.
5. Xong mọi việc: git fetch. Nếu đã cắt từ phong/dot-39a-3-ghep và main đã có prDot54.tests.ts thì chạy git rebase --onto origin/main <sha nền>; không thì gộp origin/main. Rồi chạy npm run check một lần. Đạt là EXIT 0 và mọi bước kiem-* đều xong.
6. Ghi docs/superpowers/specs/2026-12-26-sau-v75/ban-giao-39f.md (đã làm gì, khác kế hoạch, [XM], "Để bấm thử cuối", kết quả check), thêm khop-khac nếu đổi bố cục. Đẩy nhánh, mở PR NHÁP vào main; mô tả có bảng câu K19, dòng "Tốc độ + compute" kèm số đo trước và sau. Rồi dừng, không tự gộp.

Chỗ kế hoạch chưa nói thì chọn cách ít đổi nhất và ghi [XM] vào tệp bàn giao, đừng dừng để hỏi. Không deploy, không ghi DB thật, không đọc .env, không commit ảnh. Kho công khai: không ghi tên thật của HV. Commit và PR không có dòng ghi công.
```

## 40a-1

```text
Bạn làm phần 40a-1 trong repo PISA Tracking: trang Test, khối Chưa chấm đủ. Model Opus 5.6, effort high (phương án B: Sonnet 5.6, xhigh). Trả lời tiếng Việt.

1. git fetch, tạo nhánh claude/dot-40a-1-trang-test. Nền: nếu origin/main đã có server/src/tests/prDot54.tests.ts thì cắt từ origin/main; chưa có thì cắt từ origin/phong/dot-39a-3-ghep (39a-3 và Đợt 54, PTA đang gộp vào main) và ghi lại sha nền. Tài liệu mới nhất luôn ở origin/main: tệp nào nền chưa có hoặc cũ hơn thì đọc bằng git show origin/main:<đường dẫn>.
2. Đọc CLAUDE.md; docs/superpowers/specs/2026-12-26-sau-v75/ke-hoach.md mục 3 và phiếu 40a; docs/superpowers/specs/2026-12-26-sau-v75/40a-trang-test.md, dòng "PTA" ở cuối nếu có thì thắng khuyến nghị. Làm Việc 1 đến 7. Không làm Việc 8 đến 10 (phần 40a-2). Không làm phần khác. Các phiên khác đang chạy cùng lúc: 39d (người theo dõi), 39f (chuông, cột Lớp của tôi), 40a-1 (trang Test), 41b (Chọn bước SOS), 50b-1 (tên bài, tên môn tự đặt); tránh sửa tệp ngoài phần của mình.
3. Dựng khung để xem: node thiet-ke/v75/dung.mjs <tệp ra>, mở màn 3 và 10. Khung đã duyệt quyết định hình; luật trong plan.md (N471 đến N518, tìm bằng grep) quyết định tính năng; mọi thao tác web đang có phải còn (K11).
4. Từng việc: phép kiểm đỏ trước, rồi mới sửa mã, chạy phép liên quan và tsc, commit riêng. Gọi skill thiet-ke đầu tiên nếu phiên có. Mở app bằng dữ liệu mẫu, chụp màn vừa sửa ở 1440 và 1280, tối trước, đặt cạnh khung rồi tự soi. Chụp trang Test vai GV L R W, GV Speaking, GVCN, Head. Lớp có môn tự đặt và lớp không có Test (Đợt 50a) phải còn đúng.
5. Xong mọi việc: git fetch. Nếu đã cắt từ phong/dot-39a-3-ghep và main đã có prDot54.tests.ts thì chạy git rebase --onto origin/main <sha nền>; không thì gộp origin/main. Rồi chạy npm run check một lần. Đạt là EXIT 0 và mọi bước kiem-* đều xong.
6. Ghi docs/superpowers/specs/2026-12-26-sau-v75/ban-giao-40a-1.md (đã làm gì, khác kế hoạch, [XM], "Để bấm thử cuối", kết quả check), thêm khop-khac nếu đổi bố cục. Đẩy nhánh, mở PR NHÁP vào main; mô tả có bảng câu K19, dòng "Tốc độ + compute" kèm số đo trước và sau. Rồi dừng, không tự gộp.

Chỗ kế hoạch chưa nói thì chọn cách ít đổi nhất và ghi [XM] vào tệp bàn giao, đừng dừng để hỏi. Không deploy, không ghi DB thật, không đọc .env, không commit ảnh. Kho công khai: không ghi tên thật của HV. Commit và PR không có dòng ghi công.
```

## 41b

```text
Bạn làm phần 41b trong repo PISA Tracking: Chọn bước SOS kèm chọn kỹ năng thành Case. Model Opus 5.6, effort xhigh (phương án B: Sonnet 5.6, xhigh). Trả lời tiếng Việt.

1. git fetch, tạo nhánh claude/dot-41b-chon-ky-nang-sos. Nền: nếu origin/main đã có server/src/tests/prDot54.tests.ts thì cắt từ origin/main; chưa có thì cắt từ origin/phong/dot-39a-3-ghep (39a-3 và Đợt 54, PTA đang gộp vào main) và ghi lại sha nền. Tài liệu mới nhất luôn ở origin/main: tệp nào nền chưa có hoặc cũ hơn thì đọc bằng git show origin/main:<đường dẫn>.
2. Đọc CLAUDE.md; docs/superpowers/specs/2026-12-26-sau-v75/ke-hoach.md mục 3; trọn docs/superpowers/specs/2026-12-26-sau-v75/41b-chon-buoc-sos.md, dòng "PTA 26/12" ở cuối là đã chốt; docs/superpowers/specs/2026-12-26-dot-54/ban-giao.md. Làm mọi việc của tệp đó, một PR. Migrate chỉ thêm một cột trống, chạy hai lần đều an toàn; máy cloud không có bản chép dữ liệu thật thì thử trên dữ liệu mẫu và ghi rõ, PTA thử trên bản chép. Đợt 54 vừa sửa cases.ts, duyet/loaiYeuCau.ts, cases/sosAuto.ts: đọc trước, tìm theo tên hàm vì số dòng đã lệch. Không làm phần khác. Các phiên khác đang chạy cùng lúc: 39d (người theo dõi), 39f (chuông, cột Lớp của tôi), 40a-1 (trang Test), 41b (Chọn bước SOS), 50b-1 (tên bài, tên môn tự đặt); tránh sửa tệp ngoài phần của mình.
3. Dựng khung để xem: node thiet-ke/v75/dung.mjs <tệp ra>, mở màn 5 "Chọn bước SOS", "Sau khi mở tuyến" và hai thẻ duyệt. Khung đã duyệt quyết định hình; luật trong plan.md (N471 đến N518, tìm bằng grep) quyết định tính năng; mọi thao tác web đang có phải còn (K11).
4. Từng việc: phép kiểm đỏ trước, rồi mới sửa mã, chạy phép liên quan và tsc, commit riêng. Gọi skill thiet-ke đầu tiên nếu phiên có. Mở app bằng dữ liệu mẫu, chụp màn vừa sửa ở 1440 và 1280, tối trước, đặt cạnh khung rồi tự soi.
5. Xong mọi việc: git fetch. Nếu đã cắt từ phong/dot-39a-3-ghep và main đã có prDot54.tests.ts thì chạy git rebase --onto origin/main <sha nền>; không thì gộp origin/main. Rồi chạy npm run check một lần. Đạt là EXIT 0 và mọi bước kiem-* đều xong.
6. Ghi docs/superpowers/specs/2026-12-26-sau-v75/ban-giao-41b.md (đã làm gì, khác kế hoạch, [XM], "Để bấm thử cuối", kết quả check), thêm khop-khac nếu đổi bố cục. Đẩy nhánh, mở PR NHÁP vào main; mô tả có bảng câu K19, dòng "Tốc độ + compute" kèm số đo trước và sau. Rồi dừng, không tự gộp.

Chỗ kế hoạch chưa nói thì chọn cách ít đổi nhất và ghi [XM] vào tệp bàn giao, đừng dừng để hỏi. Không deploy, không ghi DB thật, không đọc .env, không commit ảnh. Kho công khai: không ghi tên thật của HV. Commit và PR không có dòng ghi công.
```
