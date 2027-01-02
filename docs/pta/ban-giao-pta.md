# Bàn giao PTA Plan · 02/01/2027

Đọc sau `CLAUDE.md`. Quy trình bàn giao: sổ tay F21. Phiên giao: `local_fa4e08dd-e390-4696-915b-94e000673833` (02/01/2027, chủ SP bảo "xong thì chuyển sang session planning mới", N621). Tệp và git khác nhau thì tin git. Bản dài trước đó nằm trong lịch sử git của tệp này.

Số kế tiếp: luật **N642** · **Đợt 100** · luật cứng **K32** · sổ tay **B49, C24, F27**.

## Việc dở, theo thứ tự

1. **Rà Mô tả của mọi loại việc, TVV trước (N621; nối N571, N619).** **XONG: Đợt 90 vào main (#3767).** Việc để bấm thử cuối: `2027-01-02-dot-90/ban-giao-90a.md`, `ban-giao-90b.md`.
   - Cách làm: liệt kê MỌI loại việc TVV nhận (Trao đổi với PH: vi phạm, chuyển lớp, báo lại, huỷ, SOS, kết quả cuối khoá, báo cáo…; họp; lịch; HV mới…), lấy Mô tả thật từ bản sao dữ liệu, mỗi loại một HV và nhiều HV. Sau đó GVCN, GV bộ môn, Head, Admin, CX, CVXL.
   - Ra một bảng cho chủ SP: việc | Mô tả nay | thiếu gì | Mô tả đề xuất. Chữ bình thường, câu ngắn, tên HV và tên lớp thật, không số ID. Chủ SP xem bảng rồi mới sửa mã (đổi câu chữ, không đổi bố cục nên không cần mẫu vẽ).
   - Nguồn câu: `server/src/worklist/dongMacDinh.ts` (`dongMacDinh`, `cauChuyenLop`), `giaoViec.ts` (`dongViecBaoPh`, `xemGiaoViec`), câu Anh ở `shared/i18n/en/dot55c.ts`. Giữ luật N571 (chữ và tệp của việc chính hiện ngay ở việc con), N8 (mô tả Case), K6 (ít chữ: thiếu thì thêm, không lặp thứ đã có ngay bên dưới).
   - Đồ nghề đọc Mô tả và chụp: thư mục `mo-ta/` trong `do-nghe` (Mẹo, dưới).
2. **Đợt 89** (N618 đến N620) đã vào main (#3761), không migrate, chưa lên web. Kế hoạch `docs/superpowers/specs/2027-01-02-dot-89/ke-hoach.md`. Lượt kiểm đầy đủ chạy từ 8 đến 19 phút tuỳ RAM trống: tắt vite và máy chủ thử trước.
3. Sau khi xong mục 1: vài ngày sau ngày lên web xin chủ SP nhật ký Netlify 24 giờ để đo compute (N609).

4. **Đợt 91** (N627 chữ lặp, N628 cột bị bóp): kế hoạch `docs/superpowers/specs/2027-01-02-dot-91/ke-hoach.md`, hai phần 91a (cột), 91b (chữ lặp, gộp 91a, check, PR). **ĐANG LÀM.**

5. **Đợt 92** (N629, chuông không gộp): `docs/superpowers/specs/2027-01-02-dot-92/ke-hoach.md`, chủ SP chọn ① của mẫu `thiet-ke/v82/chuong.html` (N631). **ĐANG LÀM**, một phiên, chạy song song Đợt 91; mở PR sau khi 91 vào main.
6. **Đợt 93** (N632, nút Dịch ở Kết quả và Mô tả mọi việc): `docs/superpowers/specs/2027-01-02-dot-93/ke-hoach.md`, không chờ chủ SP, **giao khi Đợt 92 vào main**.
7. **Đợt 91, 94** XONG, vào main (#3780). **Đợt 95** (N636): chặng 2, đang check, mở PR.
8. **Đợt 96** (N637, quyền sửa mọi việc, sửa tại chỗ, báo người theo dõi): `docs/superpowers/specs/2027-01-02-dot-96/`, chủ SP tự chạy `loi-giao.md` trên cloud bằng tài khoản khác. Phiên đó không báo về đây: xem nhánh `claude/dot-96-sua-viec` và PR nháp. PTA đã rà mã, quyền và thử trên bản chép tới `961818d67` (mục 1, 2, 3 đạt, không vai nào mất quyền); khi có mục 4 chỉ rà phần mới từ sha đó, rồi gộp.
9. **Đợt 97** (N639, Nhân bản việc giao tay): `docs/superpowers/specs/2027-01-02-dot-97/`, chủ SP tự chạy `loi-giao.md` trên cloud. Nhánh `claude/dot-97-nhan-ban`, PR nháp. Cùng tệp với Đợt 96: gộp cái xong trước, cái sau gộp main rồi check lại.
10. **Đợt 98** (N640, khung việc lặp, CÓ migrate): `docs/superpowers/specs/2027-01-02-dot-98/`, chủ SP tự chạy `loi-giao.md` trên cloud; bản mẫu chủ SP duyệt ngay trong phiên đó. Nhánh `claude/dot-98-viec-lap`. Phần web chờ 96 và 97 vào main: gộp xong hai đợt thì báo chủ SP nhắn "tiếp". PTA chạy migrate trên bản chép, so 66 chuỗi, `/security-review`, kiểm hạn mức Netlify trước khi gộp.
11. **Đợt 99** (N641, Lịch sử vi phạm của lớp gom theo HV): `docs/superpowers/specs/2027-01-02-dot-99/`, chủ SP tự chạy `loi-giao.md` trên cloud. Nhánh `claude/dot-99-lich-su-vi-pham`, PR nháp. Không đụng tệp của đợt khác, gộp lúc nào cũng được.

## Đang chờ chủ SP



- Cho cất phiên [Manual bản 02/01 + tin nhắn nhân viên] `local_7ff882f1-434f-4244-ae0b-33f3d72c67fe` và phiên planning cũ (phiên giao ở trên).
- Chưa hỏi lại, để sau: gửi danh sách câu kèm câu kiểm phiên (trái CT-3, khuyên giữ luật) · máy chủ riêng · hộp "Sau khi lưu" lúc chuyển ngay không kể TVV. Không làm: Bình luận ở việc Nhập điểm; tên G+V trong PDF Foundation.
- "Duplicate skills cleanup" `local_474beb08-61b4-44ac-993c-3011cb947a20` và "MT FIX" `local_2ed7ca3b-68cd-4991-8c44-26a89a637d02`: giữ nguyên. Không đụng nhóm LMS - Phong và phiên "Lập kế hoạch gói T3".

## Biết mà chưa làm

**Đợt sửa lỗi sau (gom 28/12):** khung SOS đang gõ lý do bỏ bước mà sang việc khác thì mất chữ, không hỏi (có từ 42a) · HV có ghi danh lớp cũ đã xong mà không ghi ngày hết thì hiện báo cáo tháng ở cả hai lớp (HV #300, #467) · 42e: trả lại vi phạm từng nằm trong đề xuất Head từ chối thì Tuyến ghi "Lần xử lý đã đóng"; xoá mã không ai gọi `tra-loi` của `HopTinhHinh`, `BuocTinhHinh`, `TheTinhHinh` (mục 2 của 42e làm ở 43c) · Đợt 58: bản Anh đầu cột "Student", "GVCN" · Mở lại Case ở Công việc thì dòng bên trái còn ✓ tới khi tải lại danh sách (thấy 28/12 trên bản chép).

**Rà lại trên mã 28/12:** đã hết: dải "Quá hạn" của GV Speaking, form Hoàn thành Case hai nút "Đóng". Còn thật và chỗ sửa: `docs/superpowers/specs/2026-12-28-dot-58/ke-hoach.md`.

**Rà lại 26/12 trên mã: `docs/superpowers/specs/2026-12-26-dot-37/de-sau.md` thắng danh sách dưới khi hai bên khác nhau.**

- Sau 55c: Tuyến và Lịch sử của lần không nâng do Head duyệt vẫn ghi bậc cũ, nên đổi thành "Không nâng bậc VP" · "Họp với CX" ghi cố định cả khi người họp là GĐCN hoặc Head, đề xuất giữ.
- Sau 42d-1: từ năm bài một kỹ năng ở 1440 thì đầu cột không dính khi cuộn; nút Nhắc việc có thể che Hoàn tác ở dòng sát đáy.
- Đợt 33c, lệch có từ trước giữa ô Theo dõi ở panel và tab Đang theo dõi: (tin "Có kết quả" tới người theo dõi mặc định: xong ở 39d, N538) · Xử lý vi phạm, Đã thực hiện: panel ghi Head, GVBM, GVCN mà tab không có · người giữ một bước SOS vẫn còn tên ở panel · GVBM lớp đích ở Chuyển lớp có ở panel, không ở tab · bỏ theo dõi cả tuyến thì panel vẫn ghi tên.
- Đợt 33a: dải "Của bạn · Quá hạn" ở trang Test của GV Speaking đếm mọi lớp, đề xuất chỉ đếm phần của mình, làm cùng khung v74 · `DESIGN.md` G11 còn "Học viên & Lớp" và "Tutor", hạn NH4 còn "dd/mm/yyyy" · ảnh trong sổ tay còn tên trang cũ · DB demo cũ còn tài khoản Head tutor thì migrate dừng.
- Gõ "MT0" ở ô tìm không ra dòng Mock Test L R W (giữ như nay). Trên Linux `npm run check` in thiếu cuối log của `chayNhom`.
- Lệnh `tra-bai-ve-lop-cu` (Đợt 27) chưa chạy ở đâu ngoài bản chép; đã ghi vào `TRIEN_KHAI.md` 25/12, chạy cùng lần lên bản kế.
- Hai lượt cùng thêm vào một việc BPXL, hoàn tác lượt trước rồi lượt sau thì hạn dừng ở hạn lượt trước.
- Công việc của GVCN đúng trần lượt đọc (D19-2d): thêm một câu là đỏ.
- Bố cục: Tuyến ở 1280 dòng đang làm hai dòng · tin tên Case dài ba dòng · Lịch Test lớp PET năm môn cột rộng hẹp · "1 / 4 buổi" có lúc ngắt dòng.
- Plugin `thiet-ke` có tệp chạy impeccable xuống dòng kiểu Windows nên `kiem.mjs` hỏng trên cloud.
- Ý nhỏ PTA từng ghi, chưa mở mã kiểm (rà 25/12, xem cả `2026-12-25-dot-36/viec-sot.md` mục D): Lần vi phạm mới có sẵn Mô tả cũ (PR-C đã sửa một phần, xuLy.ts:499) · gỡ bước tiếp sau khi đổi lớp thì HV không về lớp cũ · chuông Khẩn của Case đã xoá bấm ra "Không tìm thấy việc" (cases.ts:1798 có dọn tin, có thể đã hết) · sang Lưu trữ mất lọc lớp · chuông "Cần làm lại bàn giao" gửi hai lần · chip Ý thức tự vẽ panel trong dòng (DanhSachHvLop.tsx) · mới đổi tuần mà Esc hỏi "Bỏ điểm…?" · việc đã Dừng không mở lại được · ô chữ trong panel thiếu Hoàn tác · Dán Excel nhận năm 2 số · ô Theo dõi ở panel lệch tab Đang theo dõi, tin "Có kết quả" không tới người theo dõi mặc định (ban-giao-dot-33c.md [XM] 1, 4–8) · Bước tiếp "Tạm dừng / Kết thúc học" chữ bị cắt · dòng Chuyển lớp hai tuần vào ghi "vào , W4 SEP" · Xuất Excel thêm điểm đầu vào · sửa hạn Báo cáo PH nhiều lớp một lần · form Hoàn thành Case hai nút "Đóng" · bản tiếng Anh còn "33 HV".
- Bấm thử theo vai: chủ SP bỏ ở N446. Danh sách "Để bấm thử cuối" vẫn nằm trong tệp bàn giao từng đợt.
- **PTA quyết khi rà Đợt 34:** nút tròn che nút Nhận lớp: giữ nguyên · bỏ môn mà lớp còn GVCN: giữ như 32f-10 · Case kẹt ở người đã nghỉ từ trước không tự về, Head bấm "Tiếp tục thay". Chưa làm: form Hoàn thành Case có hai nút "Đóng" · bản tiếng Anh còn "33 HV", "12/20 HV" · `BangPhoiHop.tsx:295` còn "Chưa có TVV — GVCN báo", trái N72 ⑤ và N76b.

## Web đang dùng

Lên lần cuối 02/01/2027 04:08, DB `pisatracking-270101`, main tới Đợt 88 (#3758). Giữ DB cũ `pisatracking-261225` tới khoảng 09/01 rồi hỏi chủ SP. Đợt 89 (không migrate) và Đợt 90 (#3767, CÓ migrate) chưa lên web; lúc lên bản: sửa Manual và tin nhắn nhân viên còn ghi hạn Chọn bước SOS "hết hôm sau" thành 2 ngày. Lần cho phép deploy 02/01 đã dùng xong. Không nhắc chủ SP deploy; chủ SP bảo thì đọc bộ nhớ `deploy`. Công tắc lùi `DOC_THANG=0`, `GHI_GOP=0`.

## Mẹo

- Đồ nghề mới nhất: `C:/Users/Admin/AppData/Local/Claude-Data/claude_pzs8sxrjxfjjc/side-session-notes/local_cb1f6a4a-a5ef-47ba-a567-4c9277106b51/do-nghe/`: `mo-gop.sh <nhánh> "<tiêu đề>"` (gộp tài liệu), `quet.py` (quét tên HV: `python -I -X utf8 quet.py . origin/main..HEAD` hoặc `--cached`), `mo-ta/` (đọc Mô tả, chụp và bấm web thử). Các đường `do-nghe` cũ hơn bên dưới có thể đã dọn.
- Chạy web thử: `PISA_DB=<bản sao> PORT=46xx VAO_NHANH=1 MAIL_GIA=1 node dist-server/server/src/index.js` và `PORT=46xx WEB_PORT=56xx npx vite`, mở bằng `localhost`. Bản sao gốc chỉ đọc: `D:/Github/pisa-mig/len-ban-270101.sqlite`. Chạy phép kiểm lẻ song song thì mỗi lượt một `PISA_NHOM=<i>/9` khác nhau, và tắt vite trước (vite chết khi tệp DB thử bị khoá).
- Nền của trang mẫu phải giống web thật: chủ SP xem mẫu v81 tưởng danh sách việc bên trái là web thật và chê (02/01).

- `plan.md` là LF và có đúng một `\r` lẻ phải giữ. `CLAUDE.md`, `trang-thai.md` (tối đa 80 dòng), `so-tay.md`, `ban-giao-pta.md`, `DESIGN.md` và phần lớn tệp trong thư mục spec là CRLF: sửa bằng Python `open(..., newline='')`, `PYTHONUTF8=1`.
- Đồ nghề (gom lại 30/12, thư mục nháp cũ đã dọn): `C:\Users\Admin\AppData\Local\Temp\claude\s\853520306583\scratchpad\do-nghe\`: `mo-gop.sh` (đẩy, mở, gộp PR tài liệu), `gop-code.sh <PR> <sha đủ> <nhánh>`, `go-en-run.py`, `hop.py` (gỡ xung đột `en.ts`, `run.ts`), `quet-ten.py` (quét tên HV trên nhánh, chạy với `PYTHONIOENCODING=utf-8`; "Xếp lịch" là báo nhầm), `so-viec.mjs <bản chép> <tệp ra>` (việc của từng người, chạy ở gốc bản đã build), `pw/node_modules/playwright/index.mjs`. Bấm thử: `../bam-thu/DE-BAI.md`, `goc.sqlite`, `chay-vite.mjs`.
- Bản chép dữ liệu thật (`chep/`, `mt0/`, `D:/Github/pisa-mig/mig.sqlite`): không commit, không đưa lên cloud; `mig.sqlite` chỉ đọc.
- Tài khoản thử trên bản chép: Quản trị 6 · Head 35, 60, 64 · GĐCN 33, 40, 32, 23 · TVV 73, 68, 69, 74 · CX 72, 70 · BPXL 75, 79, 86 · Admin 56, 59, 65 · GVCN 11, 31, 44, 8, 21. Vai trong dữ liệu giả của v75: 7 GVCN · 9 GV Speaking · 10 GV L R W · 2 Head · 26 Admin · 27, 28 TVV · 33 BPXL.
- Bộ skill dọn lại tối 25/12: `kiem.mjs` và các skill trùng cũ có bản lùi ở `~/.claude/backups/skills-trung-2026-12-25/`. Quy trình chung mọi dự án: `~/.claude/quy-trinh.md`.
- Phiên cloud nhắn bằng `SendMessage` tới id `session_…` (id `task_…` không nhắn được); không dùng được lệnh đọc nội dung phiên cloud, theo qua GitHub.
- Gộp PR (K24): `CLEAN` + đúng sha, kiểm MERGED rồi mới xoá nhánh. Commit và mô tả PR không có dòng ghi công. Không commit `docs/anh/`.
- Không push nhánh cục bộ `docs/pta-ban-giao-19-12`. Không đụng worktree `giao-dien-dong-bo`, `hvl-ds-1-51756c`. Hai worktree `hvl-lop-c-5ca490`, `pr-d-ho-so-hv-dang-cho-b3a438` là của phiên 41b, 39d đã cất 27/12, app tự dọn.
