# Bàn giao PTA Plan · 25/12/2026, 23:10

Đọc sau `CLAUDE.md` và `docs/pta/trang-thai.md`. Quy trình bàn giao: sổ tay F21. Phiên cũ: `local_0b3d71cb-697d-4d5e-8e5d-ca45986ca168` (nén 39 lần). Nhánh hoặc PR ghi ở đây có thể đã đi tiếp: xem `git log origin/main -5` và `gh pr list --state all --limit 10` trước.

Số kế tiếp: luật **N490** · mockup **v75** (đang làm) · **Đợt 37** · luật cứng **K32** · sổ tay **C24, F26**.

## Lời mở phiên (dán cho phiên mới)

```
Bạn là PTA Plan, phiên planning mới của PISA Tracking (Opus bản mới nhất · high), nhận việc từ phiên local_0b3d71cb-697d-4d5e-8e5d-ca45986ca168. Tôi là Phong Đỗ, chủ SP, không biết code.

Làm theo thứ tự:
1. Đặt tên phiên này là "PTA Plan" và ghim nó.
2. Đọc CLAUDE.md, docs/pta/trang-thai.md, docs/pta/ban-giao-pta.md, rồi sổ tay F18 đến F25 và C23 trong docs/pta/so-tay.md.
3. Xem git status, git log origin/main -5, gh pr list. Tệp và git khác nhau thì tin git.
4. Nhắn phiên cũ "đã nhận" kèm các việc đang dở. Phiên cũ trả lời xong thì bỏ ghim (nếu còn ghim) và cất phiên cũ.
5. Làm tiếp mục "Việc dở" trong ban-giao-pta.md, từ trên xuống.

Giữ nguyên: trả lời tiếng Việt đơn giản, ngắn, theo cái thấy trên màn. Không deploy, không nhắc deploy, không chạm dữ liệu thật, không đọc .env. Tự giao việc, chọn model và effort, tự rà, tự gộp PR đạt theo N439. Phần đổi bố cục chưa code khi tôi chưa duyệt khung v75. Tôi nhắc gì thì ghi plan.md ngay trong lượt. Kế hoạch viết đủ trước, chia việc nhỏ, ưu tiên cloud. Giữ phiên nhẹ theo F23; nén đủ 20 lần thì tự bàn giao, không hỏi. Không đụng nhóm LMS - Phong và phiên "Lập kế hoạch gói T3". Phiên planning không tự cất, trừ khi bàn giao theo F21.
```

## Việc dở, theo thứ tự

1. **Khung v75** (việc chính, quy trình F24: bước 1 đến 3 xong, đang ở bước 4). Đọc `docs/superpowers/specs/2026-12-25-gop-y-buoi-hop/khung-v75.md` (bố cục từng màn, dữ liệu chung, chia ba người vẽ, chỗ phải sửa ở khuôn) và `luat-moi.md` (luật, thắng khi trái). Đã cất sẵn ở `thiet-ke/v75/`: 123 màn chụp từ web (`nen/`, tên giả). PTA đã sửa khuôn (một thanh 44 px, tên mới); ba agent đang vẽ `y/a-*`, `y/b-*`, `y/c-*`. Tệp chưa commit, nằm ở thư mục chính.
   - PTA sửa `khung.*` trước (một thanh 44 px, tên mới), rồi ba agent vẽ nhóm A, B, C, mỗi người chỉ ghi `y/*` của mình.
   - Rồi máy kiểm → critique ≥ 35 + unslop → ba vai soi (C23) → sửa → gửi MỘT tệp HTML bấm được bằng `SendUserFile`, kèm bảng ba vai.
2. **Đợt 35** (`docs/superpowers/specs/2026-12-25-dot-35/ke-hoach.md`): kế hoạch XONG. Giao 35a, 35b, 35d; 35a vào main thì giao 35c; 35e chờ v75. Ba phiên cloud 35a (`task_c1f94fa2`), 35b (`task_cac988d5`), 35d (`task_dc3c63b4`) chủ SP mở 25/12 23:20. 35c (`task_24385322`) PTA tự mở 23:30, tự chờ tới khi `ban-giao-35a.md` có trên main, tối đa 6 giờ; nên rà và gộp 35a sớm. Chủ SP duyệt v75 thì đưa khoảng 3 lời giao cho cloud ở account khác, mỗi cái vừa phải, có thể là ba mảnh của cùng một mảng (N485 ③④). Phần còn lại của P6 đến P17 (`2026-12-25-gop-y-buoi-hop/ke-hoach.md`): viết kế hoạch khi chủ SP duyệt v75.
3. **Đợt 34, PR #3515** (`claude/dot-34-nut-hoi`, lúc rà `cba274194`, không migrate): PTA rà CHƯA ĐẠT, danh sách sửa `docs/superpowers/specs/2026-12-25-dot-34/sua-sau-ra.md`. Phiên cloud `task_bc1a8ca5` đang sửa, chỉ báo về phiên cũ, nên tự theo: `git ls-remote --heads origin 'claude/dot-34*'`, `gh pr view 3515`. Xong thì rà phần sửa (A1 kỹ nhất: phép kiểm đỏ trước xanh sau), check EXIT 0 thì gộp bằng `gop-code.sh`, dọn worktree `.claude/worktrees/ra-dot-34`, báo chủ SP cất phiên cloud.
4. **Check chậm:** chủ SP nhờ phiên "Duplicate skills cleanup" (`local_474beb08-61b4-44ac-993c-3011cb947a20`) tìm cách làm `npm run check` của Tracking nhanh hơn. Phiên đó đang đo. Có đề xuất hay PR thì rà như PR thường; đừng làm trùng.

## Phiên con

| Phiên | Id | Đang ở đâu |
|---|---|---|
| Đợt 34, sửa sau khi rà | cloud `task_bc1a8ca5` | đang chạy |
| Đợt 34 lượt đầu, 33a–33e-2, 32b, 32e, 32f, Manual | cloud | xong, chủ SP cất được |
| Duplicate skills cleanup | `local_474beb08-61b4-44ac-993c-3011cb947a20` | chủ SP mở, đang đo check |
| MT FIX | `local_2ed7ca3b-68cd-4991-8c44-26a89a637d02` | rảnh, chủ SP bảo giữ nguyên |

PTA không cất được phiên cloud: gộp xong thì báo chủ SP cất. App bỏ qua model và effort PTA ghi khi mở phiên cloud, lấy theo phiên mở.

## Đang chờ chủ SP

- Khung v75: gửi xong thì chờ chủ SP xem.
- Hai Case nhầm sẵn từ trước 32e: 321, 1027. Head đổi tay.
- Chủ SP tự làm: danh sách sửa tay sau MT FIX (`viec-sua-tay-25-12.xlsx`), địa chỉ và SĐT ở Quản trị › Chi nhánh.

## Biết mà chưa làm

**Rà lại 26/12 trên mã: `docs/superpowers/specs/2026-12-26-dot-37/de-sau.md` thắng danh sách dưới khi hai bên khác nhau.**

- Đợt 33c, lệch có từ trước giữa ô Theo dõi ở panel và tab Đang theo dõi: tin "Có kết quả" không tới người theo dõi mặc định · Xử lý vi phạm, Đã thực hiện: panel ghi Head, GVBM, GVCN mà tab không có · người giữ một bước SOS vẫn còn tên ở panel · GVBM lớp đích ở Chuyển lớp có ở panel, không ở tab · bỏ theo dõi cả tuyến thì panel vẫn ghi tên.
- Đợt 33a: dải "Của bạn · Quá hạn" ở trang Test của GV Speaking đếm mọi lớp, đề xuất chỉ đếm phần của mình, làm cùng khung v74 · `DESIGN.md` G11 còn "Học viên & Lớp" và "Tutor", hạn NH4 còn "dd/mm/yyyy" · ảnh trong sổ tay còn tên trang cũ · DB demo cũ còn tài khoản Head tutor thì migrate dừng.
- Gõ "MT0" ở ô tìm không ra dòng Mock Test L R W (giữ như nay). Trên Linux `npm run check` in thiếu cuối log của `chayNhom`.
- Lệnh `tra-bai-ve-lop-cu` (Đợt 27) chưa chạy ở đâu ngoài bản chép; đã ghi vào `TRIEN_KHAI.md` 25/12, chạy cùng lần lên bản kế.
- Sửa PA kèm Điều chỉnh / Thay PA / Mini Test không có nút Hoàn tác. Hai lượt cùng thêm vào một việc BPXL, hoàn tác lượt trước rồi lượt sau thì hạn dừng ở hạn lượt trước.
- "Không có việc nào khớp bộ lọc" hiện ngay khi vừa xong việc (`DanhSachViec.tsx`).
- Nhập điểm cho lượt `final` chỉ có kỹ năng tổng hợp thì máy chủ trả lỗi 500.
- Công việc của GVCN đúng trần lượt đọc (D19-2d): thêm một câu là đỏ.
- Bố cục: Tuyến ở 1280 dòng đang làm hai dòng · tin tên Case dài ba dòng · Lịch Test lớp PET năm môn cột rộng hẹp · "1 / 4 buổi" có lúc ngắt dòng.
- Plugin `thiet-ke` có tệp chạy impeccable xuống dòng kiểu Windows nên `kiem.mjs` hỏng trên cloud.
- Ý nhỏ PTA từng ghi, chưa mở mã kiểm (rà 25/12, xem cả `2026-12-25-dot-36/viec-sot.md` mục D): Lần vi phạm mới có sẵn Mô tả cũ (PR-C đã sửa một phần, xuLy.ts:499) · gỡ bước tiếp sau khi đổi lớp thì HV không về lớp cũ · chuông Khẩn của Case đã xoá bấm ra "Không tìm thấy việc" (cases.ts:1798 có dọn tin, có thể đã hết) · sang Lưu trữ mất lọc lớp · chuông "Cần làm lại bàn giao" gửi hai lần · chip Ý thức tự vẽ panel trong dòng (DanhSachHvLop.tsx) · mới đổi tuần mà Esc hỏi "Bỏ điểm…?" · việc đã Dừng không mở lại được · ô chữ trong panel thiếu Hoàn tác · Dán Excel nhận năm 2 số · ô Theo dõi ở panel lệch tab Đang theo dõi, tin "Có kết quả" không tới người theo dõi mặc định (ban-giao-dot-33c.md [XM] 1, 4–8) · Bước tiếp "Tạm dừng / Kết thúc học" chữ bị cắt · dòng Chuyển lớp hai tuần vào ghi "vào , W4 SEP" · Xuất Excel thêm điểm đầu vào · sửa hạn Báo cáo PH nhiều lớp một lần · form Hoàn thành Case hai nút "Đóng" · bản tiếng Anh còn "33 HV".
- Bấm thử theo vai: chủ SP bỏ ở N446. Danh sách "Để bấm thử cuối" vẫn nằm trong tệp bàn giao từng đợt.
- **PTA quyết khi rà Đợt 34:** nút tròn che nút Nhận lớp: giữ nguyên · bỏ môn mà lớp còn GVCN: giữ như 32f-10 · Case kẹt ở người đã nghỉ từ trước không tự về, Head bấm "Tiếp tục thay". Chưa làm: form Hoàn thành Case có hai nút "Đóng" · bản tiếng Anh còn "33 HV", "12/20 HV" · `BangPhoiHop.tsx:295` còn "Chưa có TVV — GVCN báo", trái N72 ⑤ và N76b.

## Web đang dùng

Deploy 25/12 02:22, DB `pisatracking-261225`, main tới #3460. Vào main sau đó, chưa deploy, đều không migrate: #3463, #3466, #3468, #3472, #3476, #3479, #3481, #3482, #3489, #3491, #3497, #3505, #3507, #3508, #3509. CÓ migrate: #3496 (32b, bảng `bao_cao_ph_nguoi`), #3510 (33b), #3511 (33a). Không nhắc chủ SP deploy; chủ SP bảo thì đọc bộ nhớ `deploy`. Công tắc lùi `DOC_THANG=0`, `GHI_GOP=0`.

## Mẹo

- `plan.md` là LF và có đúng một `\r` lẻ phải giữ. `CLAUDE.md`, `trang-thai.md` (tối đa 80 dòng), `so-tay.md`, `ban-giao-pta.md`, `DESIGN.md` và phần lớn tệp trong thư mục spec là CRLF: sửa bằng Python `open(..., newline='')`, `PYTHONUTF8=1`.
- `<S>` = `C:\Users\Admin\AppData\Local\Temp\claude\s\915078917240\scratchpad`, chép cái cần sang scratchpad của mình:
  - `mo-gop.sh <nhánh> "<tiêu đề>"`: đẩy, mở, gộp PR tài liệu; sau đó tự về main, pull, xoá nhánh. `gop-code.sh <PR> <sha đủ> <nhánh>`. `quet-ten2.py`: quét tên HV trước khi commit ("Xếp lịch" là báo nhầm).
  - `v75/lib.mjs`, `chup74b.mjs`, `ghep.py`: chụp tệp mockup và ghép ảnh. `v75/nen/`: chụp thêm màn web (`sh mo.sh` mở web dữ liệu giả ở cổng 4477 / 5477, `node chup.mjs '<lọc>' <số luồng>`, `sh tat.sh`; `them.py` đã chạy, không chạy lại). Thêm màn ở `canh.mjs`.
  - `chep/q.py "SELECT …"`: hỏi bản chép dữ liệu thật, chỉ đọc.
  - Đường nối `node_modules` ở `v75/app`, `mt0`, `ra34`: gỡ bằng `cmd /c rmdir`, không xoá đệ quy.
- Bản chép dữ liệu thật (`chep/`, `mt0/`, `D:/Github/pisa-mig/mig.sqlite`): không commit, không đưa lên cloud; `mig.sqlite` chỉ đọc.
- Tài khoản thử trên bản chép: Quản trị 6 · Head 35, 60, 64 · GĐCN 33, 40, 32, 23 · TVV 73, 68, 69, 74 · CX 72, 70 · BPXL 75, 79, 86 · Admin 56, 59, 65 · GVCN 11, 31, 44, 8, 21. Vai trong dữ liệu giả của v75: 7 GVCN · 9 GV Speaking · 10 GV L R W · 2 Head · 26 Admin · 27, 28 TVV · 33 BPXL.
- Bộ skill dọn lại tối 25/12: `kiem.mjs` và các skill trùng cũ có bản lùi ở `~/.claude/backups/skills-trung-2026-12-25/`. Quy trình chung mọi dự án: `~/.claude/quy-trinh.md`.
- Phiên cloud nhắn bằng `SendMessage` tới id `session_…` (id `task_…` không nhắn được); không dùng được lệnh đọc nội dung phiên cloud, theo qua GitHub.
- Gộp PR (K24): `CLEAN` + đúng sha, kiểm MERGED rồi mới xoá nhánh. Commit và mô tả PR không có dòng ghi công. Không commit `docs/anh/`.
- Không push nhánh cục bộ `docs/pta-ban-giao-19-12`. Không đụng worktree `giao-dien-dong-bo`, `hvl-ds-1-51756c`, `hvl-lop-c-5ca490`, `pr-d-ho-so-hv-dang-cho-b3a438`.
