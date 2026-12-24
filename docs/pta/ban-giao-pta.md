# Bàn giao PTA Plan · 23/12/2026, 21:15

Phiên mới: `local_24a4eb1d-4b5b-420f-8e8a-d47452337b41` (nhận 23/12, 21:20; cập nhật 22:30). Phiên cũ: `local_d5640bfc-9187-4933-9d1a-ceedbeac9b2f`. Đọc tệp này sau `CLAUDE.md` và `docs/pta/trang-thai.md`. Việc cũ hơn tra ở `plan.md`.

Số kế tiếp: luật **N405** · mockup **v65** · đợt **Đợt 25** (Đợt 23 = thông báo, N397; Đợt 24 = lỗi gom trong đêm 24/12, N398) · mã sổ tay **F20**.

## Phiên đang làm

| Tên | Id | Đang ở đâu |
|---|---|---|
| dot-13 | `local_d91c3708-4106-4815-bc0b-065a3055c9bf` | ĐÃ MERGE 24/12: PR 3317 → `de51452b0`. Cất đêm 24/12. Còn bấm thử chung với Đợt 14 (N392) |
| dot-14 | `local_e424b184-7bac-48e3-869f-803396ddfb2f` | ĐÃ MERGE 24/12: PR 3340 → `ae59d92b2`. PTA rà bảo mật phần quyền 24/12: 32 đường mở quyền xem đều là đường đọc, không lỗi. Cất đêm 24/12. Chưa thử gửi ảnh qua Netlify thật. Còn bấm thử chung |
| dot-17 | `local_d95d3940-cc24-4625-8d43-fba221e35e37` | ĐÃ MERGE: PR 3307 → `741d56d54`, chủ SP duyệt 23/12 tối. Hết việc |
| dot-19 | `local_5621f2e9-3f5d-4e28-a2dd-7de3cb99afd2` | ĐÃ MERGE (PR 3325 → `311f1fcff`), ĐÃ ARCHIVE 24/12 theo lời chủ SP. Bộ đo đường ghi cho Đợt 21 Việc 5 ở `docs/superpowers/specs/2026-12-23-giam-compute/do-ghi/`: trước khi chạy, chép vào `node_modules/.do19/` và build `dist-server` của từng mốc vào `node_modules/.do19/<sha>/` |
| dot-20a | `local_34bcdd17-3489-4b56-ad13-983116a1f888` | Đợt 20 Việc 1. PTA rà xong. Đang gộp main `08a8efc6e` và chạy check đầy đủ (giao 24/12 02:45), đạt thì mở PR riêng, PTA gộp (N398) → nhắn dot-20b, dot-20c bắt đầu |
| dot-23a | `local_b0f0eaa1-2e2b-4a10-ae61-ebf7ef595a4e` | Đợt 23 Việc 1, 2, 3. Xong Việc 1 + 2 thì gửi sha → PTA nhắn dot-23b gộp. N394 đã vào main, đã nhắn làm Việc 6 |
| dot-23b | `local_56a8cb5f-0c89-4962-b496-94c184f19944` | Giao 24/12. Đợt 23 Việc 4, 5 (web), khép đợt, một PR. Chờ PTA cho lượt check đầy đủ; chủ SP duyệt ảnh mới gộp |
| dot-18a, dot-18b | (đã cất 24/12) | Xong `ee5004bee` và `39bfbd866`, PTA rà không lỗi; dot-18c đã gộp cả hai |
| dot-18c | `local_6877fc37-2089-456a-91ff-25993f24a0b4` | Đang làm từ 02:5x: Việc 6, 7, hai chỗ sửa thêm, khép Đợt 18, một PR. Không chờ Đợt 23 |
| dot-16c | (đã cất 24/12) | Xong `77f0f8775`, đã gộp main có N394; 16b gộp nhánh `claude/dot-16c-thu-nhac-loc-76ab51` |
| dot-20b | `local_9e84ef84-8e79-4b4d-9c6f-0a16f39b0a87` | Đang làm Việc 2, nền là 20a `e568dbc9b` |
| dot-20c | `local_cf9e66d2-e05e-4523-bcc4-45989c4265a1` | Đang làm Việc 3, nền là 20a `e568dbc9b`; xong gộp dot-20b và main, một PR |
| dot-16a | `local_28cb0c49-9e80-4cc0-9ce0-5f7fa2051396` | Mở 24/12 02:5x, nền nhánh 18b. Xong → PTA rà → mở dot-16b trên nhánh này |
| dot-22b | `local_0711c403-be42-42ba-94ac-ed6583b0129c` | Mở 24/12 02:5x. Đợt 22 Việc 7, 8 và mục 9 của Đợt 24 (cùng tệp Cuối khoá) |
| dot-24a | `local_d842bbf7-2864-4e42-a05e-0ea9edafaf4c` | Mở 24/12 02:5x. Đợt 24 mục 1, 2, 3, 5, 8, thêm N401 ② ③ |
| cloud-22a | cloud, nhánh `cloud/dot-22a` | Đợt 22 Việc 1, 2, 3, 4, 6. Việc 5 làm sau 16a |
| cloud-22c | cloud, nhánh `cloud/dot-22c` | Đợt 22 Việc 9, 11, 12. Việc 10 làm sau 16b |
| dot-16b | `local_0b2bbf97-cc58-4d12-a8e4-93d18f456b64` | Mở sẵn, CHỜ sha 16a. Khép Đợt 16 |
| cloud-21a | cloud, nhánh `cloud/dot-21a` | Đợt 21 Việc 5, nền có 20a `e568dbc9b` |
| cloud-check | cloud | Check đầy đủ `e568dbc9b` (20a), thử xem check chạy được trên cloud không |
| dot-21b | `local_101a513f-a8f6-4eea-a320-99214131600c` | Mở sẵn, CHỜ Đợt 20 vào main. Đợt 21 Việc 4, 6, khép đợt; Việc 4 phải rà bảo mật (K30) |
| dot-24b | `local_1162c505-e134-4570-9508-07f7d5993972` | Mở sẵn, CHỜ Đợt 16, 18, 23 vào main. Đợt 24 phần giao diện + N401 ④ ⑥ ⑦ ⑫, khép đợt |
| PTA Design UI/UX | `local_707aa269-3235-4293-acd2-5b0405da106c` | Nhánh `giao-dien-dong-bo`. Đã báo Đợt 13, 14 vào main: kéo main, làm phần 8 + N391, rồi đồng bộ. KHÔNG sửa hộp chuông và tin góc màn (Đợt 23 làm) |
| MT FIX | `local_2ed7ca3b-68cd-4991-8c44-26a89a637d02` | Chủ SP cho chạy 23/12 22:25. Đã nhắn diễn tập lại trên main có Đợt 13, 14, 19; chưa ghi dữ liệu thật, lên cùng lần deploy sau |
| sua-lich-mt | `local_740eb9e8-4d25-4f0d-8b14-b1de6f85c5a3` | PR 3292 đã gộp. Giữ, không archive tới khi lệnh chạy xong trên dữ liệu thật |

Không đụng nhóm "PISA LMS - Phong" và phiên "Lập kế hoạch gói T3".

## Đang chờ chủ SP

0. (24/12 tối) #3431 (hạn BPXL) đã vào main; #3430 (SOS so MT trước) đã vào main 19:25. #3436 (Hạng mục) đã vào main 19:38. Bố cục phần B đang chạy trên cloud, xong thì chủ SP duyệt ảnh. N434 chủ SP cho chạy 24/12 18:57, đang làm trên cloud.

1. (Xong) Đợt 17 đã duyệt và gộp.
2. (Xong) Ba câu Đợt 14: duyệt theo khuyến nghị (N388).
3. (Xong) Mockup v62 đã duyệt (N388).
4. Lệnh lịch MT Monbay + Uông Bí: cho chạy 23/12 22:25, diễn tập đạt. Chủ SP chốt: "đợi xong ít nhất là hết đợt 19 rồi mới deploy". Trước deploy: thử Đợt 19 trên Turso THỬ, `npm install` ở thư mục chính (thiếu `nodemailer`), diễn tập lại trên main mới, nêu lại danh sách Hải Dương và hỏi một lần (N330 ④).
5. Dọn ổ D: Thùng rác, phim, trò chơi. Phiên `don-o-c-d` không còn trong app; chủ SP muốn làm tiếp thì mở phiên mới.

Đã nói, chủ SP chưa trả lời, đang giữ như nay: nút Hoàn thành Case chưa mở cho GV lớp cũ (N363) · xong LT2 gợi ý LT3 (N381) · HV từ lớp thường lên FT thì GVCN lớp thường cũ không sửa được vi phạm · ba chỗ hiếm còn chữ "Khác".

Chủ SP tự làm: địa chỉ và SĐT ở Quản trị › Chi nhánh; năm HV chưa có hồ sơ đúng trên web trước khi chạy lệnh lịch MT (Monbay dòng 216; Uông Bí dòng 29, 72, 162, 166).

## Hàng việc

0. **N394: ĐÃ GỘP 24/12 02:45, PR 3346 (`08a8efc6e`).** Check theo nhóm: 8601/8602, ca đỏ duy nhất `D15-1` do máy bận (Đợt 24 mục 3). Ảnh cho chủ SP: scratchpad PTA `anh-sang-mai/n394`.

Lượt check: tối 23/12 bỏ xếp hàng (N389), ba đợt chạy cùng lúc. Từ ngày sau: ban ngày một check cả máy (K20).

1. (Xong 23/12) Đợt 17 vào main, đã báo dot-13. Nhánh dot-13 đã chứa Đợt 17, nên khi ghép main sau squash dùng `git merge-tree --merge-base=<đầu nhánh Đợt 17>` rồi `commit-tree`.
2. dot-13 check đạt → ghép main → PR → PTA xem → gửi ảnh cặp → chủ SP duyệt → gộp. Ba câu BANG-2, BANG-3, N159-7 phải thấy đạt trong lần check này. Ghép main: `git merge-tree --write-tree --merge-base=25992acc8 HEAD origin/main` rồi `commit-tree` hai cha; `server web shared scripts` không được khác commit đã check. PTA cho hộp Lưu phân công dùng chữ 16 px thay 15 px của v61 (thang chữ không có 15): khi gửi ảnh phải nói chỗ này.
3. dot-14: đã báo N388, sửa đầu cột tab Báo cáo PH; tới lượt thì gộp main, check → PR → duyệt ảnh.
4. (Xong 23/12) dot-19 vào main. Đợt 13 gộp main trước lượt check cuối; vướng một chỗ ở `phanCongGv.ts`, giữ cả hai ý.
5. Đợt 13, 14 vào main → báo PTA Design UI/UX kéo main.
6. (Đã giao 24/12) 18a, 18b, 16c chạy cùng lúc; 18c chờ sha 18b, rồi gộp 18a và main (main lúc đó nên có Đợt 23, vì hai đợt cùng sửa tin vi phạm). Kế hoạch: `docs/superpowers/specs/2026-12-23-tuan-that-vi-pham-8/ke-hoach.md`.
7. Đợt 16 đã chia ba phần 16a, 16b, 16c (bảng đầu `docs/superpowers/specs/2026-12-23-khong-lam-chung/ke-hoach.md`): 16a mở khi Đợt 18 vào main, 16b nối nhánh 16a và khép đợt.
8. Đợt 20: Việc 1 (dot-20a) là PR riêng, check sau N394. Vào main → nhắn dot-20b và dot-20c bắt đầu (`docs/superpowers/specs/2026-12-23-giam-compute/ke-hoach-toi-da.md`), rồi Đợt 21. PTA đọc lại main, chỉnh số dòng trước khi giao.
9. Cuối nhánh `giao-dien-dong-bo`: `/code-review high`, xếp lượt check, chủ SP duyệt ảnh. Chưa xong hết thì không gộp vào main.
10. Bấm thử (N399, chủ SP 24/12): lượt chung Đợt 13 và 14 XONG 24/12 02:35 (15 tình huống, phần lõi đúng, 14 chỗ sai; 2 chỗ đã có ở Đợt 22, còn lại đã vào Đợt 24). Sau đó KHÔNG bấm nữa cho tới khi mọi đợt trong hàng vào main; lúc đó gom mục "Để bấm thử cuối" của các tệp bàn giao, bấm một lượt chung.
10a. **Chạy hết sức tới 07:50 (N400).** Chờ RAM rồi mở tiếp: 22a (Việc 5 chạm `theoDoiViec.ts` của 16a: làm sau 16a), 21 Việc 5 (lưu điểm), 22c Việc 9, 11, 12 (Việc 10 ở `DanhSachViec.tsx`: sau 16b), 21 Việc 4 (sau 20b), 21 Việc 6 (sau 16a và 20c), 24b mục 4, 6, 7, 10 đến 15 (sau 16, 18, 23).
10b. **Đợt 24 = lỗi gom trong đêm 24/12** (N398): danh sách ở `docs/superpowers/specs/2026-12-24-loi-gom-dem/ke-hoach.md`, ghi thêm mỗi khi có phiên báo; viết thành việc và giao khi Đợt 18, 20, 23 vào main.
11. **Đợt 22 (N395, chủ SP 24/12 "Gom một đợt"): lỗi có sẵn + N388 ③.** Kế hoạch `docs/superpowers/specs/2026-12-24-loi-co-san/ke-hoach.md`, ba phiên 22a, 22b, 22c mở cùng lúc khi Đợt 16 và 18 đã vào main; 22c khép đợt. PTA chỉnh số dòng trên main trước khi giao.
12. **Đợt 23 (N397): làm lại thông báo.** Chủ SP duyệt thiết kế + mockup v64 24/12. Kế hoạch `docs/superpowers/specs/2026-12-24-lam-lai-thong-bao/ke-hoach.md`; hai phiên `dot-23a` (máy chủ), `dot-23b` (web, khép đợt). 23a xong Việc 1, 2 → PTA báo 23b gộp; N394 vào main → PTA báo 23a làm Việc 6.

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
