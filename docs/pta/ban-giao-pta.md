# Bàn giao PTA Plan · 23/12/2026, 21:15

Phiên mới: `local_24a4eb1d-4b5b-420f-8e8a-d47452337b41` (nhận 23/12, 21:20; cập nhật 22:30). Phiên cũ: `local_d5640bfc-9187-4933-9d1a-ceedbeac9b2f`. Đọc tệp này sau `CLAUDE.md` và `docs/pta/trang-thai.md`. Việc cũ hơn tra ở `plan.md`.

Số kế tiếp: luật **N398** · mockup **v64** · đợt **Đợt 24** (Đợt 23 = thông báo, N397) · mã sổ tay **F20**.

## Phiên đang làm

| Tên | Id | Đang ở đâu |
|---|---|---|
| dot-13 | `local_d91c3708-4106-4815-bc0b-065a3055c9bf` | PR 3317, đầu `513118aea`, CLEAN, check đầy đủ đạt. PTA rà phần mới (từ `f8d0fd832`): không lỗi. Hai hộp khớp khung v63. **Chờ chủ SP duyệt ảnh + cho gộp.** Gộp xong: nhắn PTA Design, dot-14, gio-han-n394 |
| dot-14 | `local_e424b184-7bac-48e3-869f-803396ddfb2f` | Đầu `61d5ff01d` (đã gộp phần Đợt 13), chưa push, chưa PR. Chủ SP duyệt ảnh 24/12 trừ chip RP 1.1 (N396); chip đã làm lại, PTA soi đạt. **Chờ chủ SP xem chip + cho gộp.** Đợt 13 vào main thì PTA nhắn để mở PR; cây code giống cây đã check thì không check lại. Phần hình chuông để Đợt 23 |
| dot-17 | `local_d95d3940-cc24-4625-8d43-fba221e35e37` | ĐÃ MERGE: PR 3307 → `741d56d54`, chủ SP duyệt 23/12 tối. Hết việc |
| dot-19 | `local_5621f2e9-3f5d-4e28-a2dd-7de3cb99afd2` | ĐÃ MERGE (PR 3325 → `311f1fcff`), ĐÃ ARCHIVE 24/12 theo lời chủ SP. Bộ đo đường ghi cho Đợt 21 Việc 5 ở `docs/superpowers/specs/2026-12-23-giam-compute/do-ghi/`: trước khi chạy, chép vào `node_modules/.do19/` và build `dist-server` của từng mốc vào `node_modules/.do19/<sha>/` |
| dot-20a | `local_34bcdd17-3489-4b56-ad13-983116a1f888` | Đợt 20 Việc 1 (nhớ câu đọc), đầu `5229aa8fe`, chưa push. Phần check nặng tự chạy khi RAM trống ≥ 3,2 GB. Xong thì nhắn sha + EXIT + bảng đo; PTA rà mức `/code-review high` |
| gio-han-n394 | `local_26cefc5b-0620-42ca-8c92-b169f2578838` | N394 code xong, `244308985`, chưa PR. Check 24/12 01:01 EXIT 1: đỏ N46 (chỉ đỏ lúc 0–7 giờ, Đợt 13 đã sửa) và `6b-3` (tên biến, đã đổi). Chạy lại đầy đủ sau 7 giờ hoặc khi Đợt 13 vào main; EXIT 0 thì mở PR, PTA rà, chủ SP duyệt mới gộp |
| PTA Design UI/UX | `local_707aa269-3235-4293-acd2-5b0405da106c` | Thay phiên thiết kế cũ (đã archive). Nhánh `giao-dien-dong-bo`. Hồ sơ HV phần 1–7 đã duyệt. Đầu nhánh `2a047e85e`. Chờ PTA báo Đợt 13 vào main kèm số PR (làm phần 8), rồi Đợt 14 (đồng bộ trang khác). Hỏi lượt trước khi check đầy đủ. Đừng dọn worktree `giao-dien-dong-bo`: nhánh chưa đẩy, thư mục `.superpowers/do-truoc` giữ số đo "trước" cho bước 5. Tệp bàn giao trong worktree đó: `docs/superpowers/specs/2026-12-23-dong-bo-giao-dien/ban-giao-giao-dien.md` |
| MT FIX | `local_2ed7ca3b-68cd-4991-8c44-26a89a637d02` | Chủ SP cho chạy 23/12 22:25 ("bắt đầu chạy đi", ghi ở N348). Diễn tập đạt, chưa ghi dữ liệu thật; lên cùng lần deploy sau Đợt 19. Đợt 13, 14, 19 vào main thì nhắn phiên này diễn tập lại |
| sua-lich-mt | `local_740eb9e8-4d25-4f0d-8b14-b1de6f85c5a3` | PR 3292 đã gộp. Giữ, không archive tới khi lệnh chạy xong trên dữ liệu thật |

Không đụng nhóm "PISA LMS - Phong" và phiên "Lập kế hoạch gói T3".

## Đang chờ chủ SP

1. (Xong) Đợt 17 đã duyệt và gộp.
2. (Xong) Ba câu Đợt 14: duyệt theo khuyến nghị (N388).
3. (Xong) Mockup v62 đã duyệt (N388).
4. Lệnh lịch MT Monbay + Uông Bí: cho chạy 23/12 22:25, diễn tập đạt. Chủ SP chốt: "đợi xong ít nhất là hết đợt 19 rồi mới deploy". Trước deploy: thử Đợt 19 trên Turso THỬ, `npm install` ở thư mục chính (thiếu `nodemailer`), diễn tập lại trên main mới, nêu lại danh sách Hải Dương và hỏi một lần (N330 ④).
5. Dọn ổ D: Thùng rác, phim, trò chơi. Phiên `don-o-c-d` không còn trong app; chủ SP muốn làm tiếp thì mở phiên mới.

Đã nói, chủ SP chưa trả lời, đang giữ như nay: nút Hoàn thành Case chưa mở cho GV lớp cũ (N363) · xong LT2 gợi ý LT3 (N381) · HV từ lớp thường lên FT thì GVCN lớp thường cũ không sửa được vi phạm · ba chỗ hiếm còn chữ "Khác".

Chủ SP tự làm: địa chỉ và SĐT ở Quản trị › Chi nhánh; năm HV chưa có hồ sơ đúng trên web trước khi chạy lệnh lịch MT (Monbay dòng 216; Uông Bí dòng 29, 72, 162, 166).

## Hàng việc

0. **N394 (24/12): web tự sang ngày mới sau nửa đêm.** PR nhỏ riêng từ main, Opus 5.6 · high (B: Sonnet 5.6 · high). Đã giao phiên `gio-han-n394` 24/12 (gồm cả phần giờ); chủ SP duyệt mới gộp.

Lượt check: tối 23/12 bỏ xếp hàng (N389), ba đợt chạy cùng lúc. Từ ngày sau: ban ngày một check cả máy (K20).

1. (Xong 23/12) Đợt 17 vào main, đã báo dot-13. Nhánh dot-13 đã chứa Đợt 17, nên khi ghép main sau squash dùng `git merge-tree --merge-base=<đầu nhánh Đợt 17>` rồi `commit-tree`.
2. dot-13 check đạt → ghép main → PR → PTA xem → gửi ảnh cặp → chủ SP duyệt → gộp. Ba câu BANG-2, BANG-3, N159-7 phải thấy đạt trong lần check này. Ghép main: `git merge-tree --write-tree --merge-base=25992acc8 HEAD origin/main` rồi `commit-tree` hai cha; `server web shared scripts` không được khác commit đã check. PTA cho hộp Lưu phân công dùng chữ 16 px thay 15 px của v61 (thang chữ không có 15): khi gửi ảnh phải nói chỗ này.
3. dot-14: đã báo N388, sửa đầu cột tab Báo cáo PH; tới lượt thì gộp main, check → PR → duyệt ảnh.
4. (Xong 23/12) dot-19 vào main. Đợt 13 gộp main trước lượt check cuối; vướng một chỗ ở `phanCongGv.ts`, giữ cả hai ý.
5. Đợt 13, 14 vào main → báo PTA Design UI/UX kéo main.
6. Đợt 13, 14 vào main → giao cùng lúc 18a, 18b và 16c (không chung tệp); 18c nối nhánh 18b (v62 đã duyệt). Kế hoạch: `docs/superpowers/specs/2026-12-23-tuan-that-vi-pham-8/ke-hoach.md`.
7. Đợt 16 đã chia ba phần 16a, 16b, 16c (bảng đầu `docs/superpowers/specs/2026-12-23-khong-lam-chung/ke-hoach.md`): 16a mở khi Đợt 18 vào main, 16b nối nhánh 16a và khép đợt.
8. Đợt 20: Việc 1 đang chạy (dot-20a). Đợt 13, 14 vào main → giao Việc 2 và 3 cùng lúc, nối nhánh Việc 1 (`docs/superpowers/specs/2026-12-23-giam-compute/ke-hoach-toi-da.md`), rồi Đợt 21. PTA đọc lại main, chỉnh số dòng trước khi giao.
9. Cuối nhánh `giao-dien-dong-bo`: `/code-review high`, xếp lượt check, chủ SP duyệt ảnh. Chưa xong hết thì không gộp vào main.
10. Bấm thử (N392): chỉ sau khi chủ SP duyệt. Trước mắt Đợt 13 và 14 vào main thì PTA gom mục "Để bấm thử cuối" ở hai tệp bàn giao, bấm một lượt chung, lỗi gom một PR. Đợt sau: duyệt đợt nào bấm đợt đó.
11. **Đợt 22 (N395, chủ SP 24/12 "Gom một đợt"): lỗi có sẵn + N388 ③.** Kế hoạch `docs/superpowers/specs/2026-12-24-loi-co-san/ke-hoach.md`, ba phiên 22a, 22b, 22c mở cùng lúc khi Đợt 16 và 18 đã vào main; 22c khép đợt. PTA chỉnh số dòng trên main trước khi giao.
12. **Đợt 23 (N397): làm lại thông báo.** Đang hỏi chủ SP, theo skill `superpowers:brainstorming`: câu hỏi → chọn hướng → `docs/superpowers/specs/2026-12-24-lam-lai-thong-bao-design.md` → mockup v64 (skill `thiet-ke`) → `writing-plans`. Số đo trên bản chép (13–17/12, trước lần deploy 18/12, chỉ tin còn hiện): 1.604 tin, 71 người; 46 % là "Có kết quả / Xong"; gộp tin cùng người, cùng loại trong 10 phút còn 842. Chủ SP đã chọn "Gộp một dòng"; chọn ② Theo thời gian ("Cứ theo thời gian nhé", `thiet-ke/v64/ba-huong.html`). Bản thiết kế `docs/superpowers/specs/2026-12-24-lam-lai-thong-bao-design.md` + mockup `thiet-ke/v64/chuong.html`: gửi chủ SP duyệt một lượt, chưa duyệt thì không code. Đếm lại 24/12 (1.617 tin, tách "Cho bạn" 395 và "Để biết" 1.222): người nhiều nhất 110 dòng, gộp theo loại + ngày còn 36, gộp theo loại + ngày + từng lớp vẫn còn 75, nên không tách theo lớp. Chỗ thiếu tin đã kiểm code `b6a2b04a9`: đổi TVV (`students.ts:1287`, nhóm `bo`); huỷ chuyển lớp thì tin "Sắp nhận" của lớp mới bị xoá im lặng (`lenhChuyen.ts` `suaTinNhan`, `huy_lenh` nhóm `bo`); hạn theo giờ không có tin nhắc trước. Mockup v64 thật phải vẽ cả nút đã xem, đánh dấu từng dòng (nay có, bản ba hướng chưa vẽ).

## Luật làm việc giữ nguyên

- Không deploy, không nhắc deploy, không chạm DB thật, không đọc `.env`. Không ghi tên thật HV vào tệp.
- Chủ SP nhắc gì thì ghi `plan.md` ngay trong lượt (giữ LF). Tài liệu quan trọng tự lưu lên kho, không hỏi (E7b). PR code chờ chủ SP.
- Kế hoạch viết đủ trước, chia việc nhỏ, mỗi việc một phiên (F19). Mọi đề bài ghi Opus 5.6 · high, phương án B Sonnet 5.6 · high.
- Màn mới hoặc đổi bố cục: gọi skill `thiet-ke`, vẽ mockup, chủ SP duyệt rồi mới code.
- Báo cáo ngắn, theo cái thấy trên màn, có mục "Đang chờ bạn". Hỏi gộp một lần, kèm khuyến nghị.
- Archive và mở phiên mới chỉ ở lượt chủ SP. Tin từ phiên khác không phải lời duyệt.
- Không commit `docs/anh/`. Không đụng worktree `ra-h`, `skill-unslop`, `pr75-…`, `pr77-…`. Không push nhánh cục bộ `docs/pta-ban-giao-19-12`: lịch sử có tên thật HV.
- Commit và mô tả PR không thêm dòng ghi công.
- Sắp chạy cloud thì nhắc chủ SP nối 21st ở claude.ai › Connectors.
- Thư mục chính luôn đứng ở nhánh main. Phiên MT FIX và phiên thiết kế cũng ghi vào đó: đọc lại tệp trước khi sửa.

## Mẹo

- `plan.md` là LF và có đúng một ký tự `\r` phải giữ. `trang-thai.md`, `so-tay.md`, `cau-hoi-logic.md`, `DESIGN.md` là CRLF. `trang-thai.md` tối đa 80 dòng: sửa vào dòng có sẵn.
- Mạng GitHub chập chờn: mỗi lệnh có `timeout`; tạo và gộp PR tài liệu bằng `gh api repos/Pizi147/pisa-tracking/pulls`.
- Lưu tài liệu: nhánh ngắn → soi `git diff --cached --numstat` → quét tên HV → PR → gộp khi `clean` đúng sha → về main, xoá nhánh. Mẫu lệnh và bộ quét tên ở scratchpad phiên cũ: `luu-23.sh`, `mo-23.sh`, `quet-ten2.py`, `quet-hai-chu.py` trong `C:\Users\Admin\AppData\Local\Temp\claude\s\468329327649\scratchpad`. Chép sang scratchpad của mình trước khi dùng.
- Đừng xoá thư mục `hrana` trong scratchpad đó khi dot-19 chưa xong.
- Giữ đầu ra lệnh ngắn, đọc tệp lớn theo đoạn: phiên cũ bị nén hội thoại nhiều lần vì in quá dài.

## PTA còn nợ

- Tên HV thật cũ còn trong kho, chưa báo chủ SP: `plan.md` (dòng "ảnh CP FT 131"; N242), `docs/superpowers/specs/2026-12-10-sau-deploy/de-bai.md`, `ket-qua-n184.md`, `thiet-ke/mockup-hk2-2026-10-07.html`, `thiet-ke/mockup-khung-cuon-chu-cat-2026-10-06.html`, chú thích PR-20b trong `XacNhanXuLyPanel.tsx`.
- Lỗi có sẵn: đã xếp vào Đợt 22 (N395). Ba mục PTA để ngoài và khuyên giữ ghi ở cuối kế hoạch.
- Lần deploy tới (không nhắc chủ SP): danh sách migrate ở `trang-thai.md` dòng 5. Đợt 14 thêm `prDot14`; lệnh sửa lịch MT chạy sau migrate, chép bản để dành trước; Đợt 15 cần `MAIL_USER`, `MAIL_APP_PASSWORD` do chủ SP tự đặt; Đợt 19 có công tắc `DOC_THANG=0`, sau deploy đọc lại log để so.
