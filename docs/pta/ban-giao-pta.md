# Bàn giao PTA Plan · 23/12/2026, 21:15

Phiên mới: `local_24a4eb1d-4b5b-420f-8e8a-d47452337b41` (nhận 23/12, 21:20; cập nhật 22:30). Phiên cũ: `local_d5640bfc-9187-4933-9d1a-ceedbeac9b2f`. Đọc tệp này sau `CLAUDE.md` và `docs/pta/trang-thai.md`. Việc cũ hơn tra ở `plan.md`.

Số kế tiếp: luật **N390** · mockup **v63** · đợt **Đợt 22** · mã sổ tay **F20**.

## Phiên đang làm

| Tên | Id | Đang ở đâu |
|---|---|---|
| dot-13 | `local_d91c3708-4106-4815-bc0b-065a3055c9bf` | PR 3317. PTA rà `9f8123216` → `8658a7b0e`: sáu lỗi sửa đúng. Đang làm khung v63 (N390) + thêm ca đổi về đúng GV cũ (`cotMo.veLai`), rồi check đầy đủ, gửi sha + ảnh. PTA rà phần đổi từ `f8d0fd832`, gửi ảnh hai hộp cho chủ SP; chủ SP duyệt mới gộp. N391 không thuộc đợt này |
| dot-14 | `local_e424b184-7bac-48e3-869f-803396ddfb2f` | Code xong, check đạt ở `8b7ee74dd`. PTA rà mã + ảnh xong 23/12 tối: ảnh đạt, không lỗi quyền / mất dữ liệu, gửi hai lỗi (người giữ Case ngoài lớp mất ô trả lời bình luận; nút Dịch 403 ở hồ sơ Chỉ xem). Đợt 13 vào main thì PTA nhắn sha, phiên gộp main một lần, check, mở PR. Nhánh `claude/musing-cray-782d04`, worktree `final-mt0-d3e61a` |
| dot-17 | `local_d95d3940-cc24-4625-8d43-fba221e35e37` | ĐÃ MERGE: PR 3307 → `741d56d54`, chủ SP duyệt 23/12 tối. Hết việc |
| dot-19 | `local_5621f2e9-3f5d-4e28-a2dd-7de3cb99afd2` | PTA rà đạt tới `ba8ea7ece`, check đạt ở đó (sqld bỏ qua). Đang kiểm / chặn ca `tx()` lồng khi giao dịch ngoài mất mà luồng còn sống, rồi gộp main, đo lại, check, mở PR, không chờ Đợt 13, 14. Mô tả PR ghi `/my-work` "Tất cả" 34 / 37 lượt (trên mức 30), mức giảm 20 % chưa chứng minh, thử trên Turso THỬ trước; bỏ dòng ghi công ở năm commit đầu khi squash. Chủ SP duyệt mới gộp |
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

Lượt check: tối 23/12 bỏ xếp hàng (N389), ba đợt chạy cùng lúc. Từ ngày sau: ban ngày một check cả máy (K20).

1. (Xong 23/12) Đợt 17 vào main, đã báo dot-13. Nhánh dot-13 đã chứa Đợt 17, nên khi ghép main sau squash dùng `git merge-tree --merge-base=<đầu nhánh Đợt 17>` rồi `commit-tree`.
2. dot-13 check đạt → ghép main → PR → PTA xem → gửi ảnh cặp → chủ SP duyệt → gộp. Ba câu BANG-2, BANG-3, N159-7 phải thấy đạt trong lần check này. Ghép main: `git merge-tree --write-tree --merge-base=25992acc8 HEAD origin/main` rồi `commit-tree` hai cha; `server web shared scripts` không được khác commit đã check. PTA cho hộp Lưu phân công dùng chữ 16 px thay 15 px của v61 (thang chữ không có 15): khi gửi ảnh phải nói chỗ này.
3. dot-14: đã báo N388, sửa đầu cột tab Báo cáo PH; tới lượt thì gộp main, check → PR → duyệt ảnh.
4. dot-19 xong Phần 1 → PTA `/code-review high` (xem phép kiểm đủ bốn loại nhắc MT `mt_thi`, `xep_lai_vang`, `du_kien_thi`, `mt_trung` cho sửa dòng 405 `theoDoiViec.ts`) → check → PR. Trùng tệp `xuatBaoCaoPh.ts` với Đợt 14, khác vùng.
5. Đợt 13, 14 vào main → báo PTA Design UI/UX kéo main.
6. Đợt 13, 14 vào main → giao cùng lúc 18a, 18b và 16c (không chung tệp); 18c nối nhánh 18b (v62 đã duyệt). Kế hoạch: `docs/superpowers/specs/2026-12-23-tuan-that-vi-pham-8/ke-hoach.md`.
7. Đợt 16 đã chia ba phần 16a, 16b, 16c (bảng đầu `docs/superpowers/specs/2026-12-23-khong-lam-chung/ke-hoach.md`): 16a mở khi Đợt 18 vào main, 16b nối nhánh 16a và khép đợt.
8. Giao Đợt 20 rồi 21 (giảm compute tối đa: `docs/superpowers/specs/2026-12-23-giam-compute/ke-hoach-toi-da.md`) sau khi Phần 1 Đợt 19 vào main. PTA đọc lại main và chỉnh số dòng trước khi giao.
9. Cuối nhánh `giao-dien-dong-bo`: `/code-review high`, xếp lượt check, chủ SP duyệt ảnh. Chưa xong hết thì không gộp vào main.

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
- Việc để sau, chưa hỏi chủ SP: Hoàn tác Chốt Cuối khoá · Hoàn tác Kết thúc học đóng nhầm việc SOS · chuông của chi nhánh tới cả Head tự đăng ký · panel GV chấm Speaking mở đè lên panel việc · Thêm học viên / Tạo nhiều lớp / Xếp nhiều MT phủ cả màn · SĐT đăng ký gõ chữ vẫn nhận · Head vai GV thấy "Speaking 27 quá hạn" khi đầu trang ghi 6.
- Lần deploy tới (không nhắc chủ SP): danh sách migrate ở `trang-thai.md` dòng 5. Đợt 14 thêm `prDot14`; lệnh sửa lịch MT chạy sau migrate, chép bản để dành trước; Đợt 15 cần `MAIL_USER`, `MAIL_APP_PASSWORD` do chủ SP tự đặt; Đợt 19 có công tắc `DOC_THANG=0`, sau deploy đọc lại log để so.
