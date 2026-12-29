# Bàn giao PTA Plan · 30/12/2026 sáng

Đọc sau `CLAUDE.md`. Quy trình bàn giao: sổ tay F21. Phiên đang làm: `local_ac9044d2-8b31-44a3-a9d7-18dc390b5efd`. Tệp và git khác nhau thì tin git.

Số kế tiếp: luật **N556** · **Đợt 64** · luật cứng **K32** · sổ tay **C24, F26**.

## Lời mở phiên (dán cho phiên mới)

```
Bạn là PTA Plan, phiên planning mới của PISA Tracking (Opus bản mới nhất · high), nhận việc từ phiên local_ac9044d2-8b31-44a3-a9d7-18dc390b5efd. Tôi là Phong Đỗ, chủ SP, không biết code.

Làm theo thứ tự:
1. Đặt tên phiên này là "PTA Plan".
2. Đọc CLAUDE.md, docs/pta/ban-giao-pta.md, dòng 5 của docs/pta/trang-thai.md, rồi F18 đến F25 và C23 trong docs/pta/so-tay.md.
3. Xem git status, git log origin/main -5, gh pr list.
4. Cất phiên cũ.
5. Làm tiếp theo mục "Việc dở". Báo tôi ngắn gọn là đã nhận việc, phần nào đang chạy, còn gì chờ tôi.

Giữ nguyên: trả lời tiếng Việt đơn giản, ngắn, theo cái thấy trên màn. Không deploy, không nhắc deploy, không chạm dữ liệu thật, không đọc .env. Khi tôi đã bảo chạy thì tự giao việc, chọn model và effort, tự rà, tự gộp PR đạt theo N439; chỗ khó quyết thì đưa ảnh cho tôi trước. Phiên nào PR đã vào main thì cất luôn. Tôi góp ý mockup thì sửa đúng ý rồi gửi luôn, không soi lại theo vai (N494). Mockup chỉ đổi chỗ tôi bảo đổi; thứ web đang có mà tôi không nhắc thì giữ y nguyên; luôn xem ở giao diện tối trước. Tôi nhắc gì thì ghi plan.md ngay trong lượt. Kế hoạch viết đủ trước, chia việc nhỏ. Giữ phiên nhẹ theo F23; nén đủ 20 lần thì tự bàn giao. Không đụng nhóm LMS - Phong và phiên "Lập kế hoạch gói T3". Commit và mô tả PR không có dòng ghi công. Không nói số ID với tôi, ghi tên HV, tên lớp. Gọi là "hệ thống", không gọi "máy".
```

Remote Control: 28/12 chủ SP từ chối bật, nên không tự bật, chờ chủ SP bảo.

## Việc dở, theo thứ tự

Đợt 62 và Đợt 63 đã xong. Không phiên con nào đang chạy.

1. Chờ chủ SP trả lời 17 câu ở `docs/superpowers/specs/2026-12-30-dot-63/ke-hoach.md`, mục "Chờ chủ SP". Trả lời xong thì ghi `plan.md` (từ N556) và làm Đợt 64, kèm mục "Để sau" của kế hoạch Đợt 62 và 63.
2. Các chỗ chưa bấm tay: mục "Để bấm thử cuối" ở `ban-giao-63a.md` đến `63d.md`.

**Cách làm đêm 30/12:** lượt không phải chủ SP nhắn thì `start_session` bị từ chối, nên dùng trợ lý (`Agent`), mỗi trợ lý một worktree riêng, `node_modules` là lối tắt. Trợ lý bấm thử: `nguoi-dung-bam-thu`, mỗi lượt khoảng 35 phút. Chạy lẻ: tệp chuỗi phải `PISA_NHOM=1/9`, nhóm khác đỏ giả.

**35b và 35d phải lên web cùng lần.**

**Bẫy:** `node_modules` là lối tắt thì gỡ bằng PowerShell `[IO.Directory]::Delete(<đường>, $false)` trước khi gỡ worktree. Sau khi gộp squash, nhánh xếp chồng dùng `git merge -s ours origin/main` khi cây main bằng đúng bản nhánh đã ghép.

## Đang chờ chủ SP

1. 17 câu sau bấm thử (mục trên).
2. **Kết quả câu tra ở Turso** (N546): 28/12 có HV nào bị mất hẹn Lộ trình mới, Học tiếp không (dòng "Mất hẹn").
3. Lớp, môn của HV mà chủ SP hỏi 29/12 (vụ lịch sử bị sửa, tên ở chat) (lớp UB FT 16): chủ SP tự sửa, PTA không sửa dữ liệu thật.
4. Hai hồ sơ cùng tên ở lớp MB FT RF 14 có trùng không.
5. Log Netlify 24 giờ và ảnh Turso Top Queries cho lượt cuối Đợt 48.

Mười câu chờ đã trả lời hết (N517).

Không nâng bậc ở HV đang RP 2.1 thì không họp PH: chủ SP đồng ý 28/12 (N532).

11 câu chờ đã trả lời (N522). Câu BPXL đã trả lời (N524 ⑥). Phiên cloud của PR 3584, 3593, 3594, 3597, 3602, 3603, 3608 nhờ chủ SP cất (PTA không thấy phiên cloud trong danh sách của app).

**Chủ SP / Head tự làm:** `viec-sua-tay-25-12.xlsx` · địa chỉ, SĐT ở Quản trị › Chi nhánh · Head đổi người Case 321, 1027 · chọn lại tuần Writing MT2 cho một HV lớp UB FT 16 · đọc `docs/pta/pta-da-quyet.md` · ba việc skill: gỡ 14 superpowers cũ trên claude.ai, nối 21st cho cloud, mở một phiên cloud xem gói phong-bo-sung.

## PTA tự chọn khi vẽ, đã nói hoặc cần nói với chủ SP

Nhãn Ý thức nét đứt tới khi hết báo PH và họp · Lịch thi chỉ HV Fast Track · TVV xem HV của TVV khác thì chỉ đọc · Hồ sơ Lớp gọi "Chuyển đến / Chuyển đi" như Danh sách · nhãn Thiếu GV nằm trong ⋯ của lớp · Test của Head, GĐCN, Admin cũng mở tuần trước · Kết thúc PA được duyệt thì PA dừng, Case còn mở · bỏ "Sửa PA này" vì Tiếp tục đã thay · giữ Thu hồi ở lần đã xử lý · bài L R W tuần này không còn ở Công việc, tuần sau mới là việc.

Web có mà khung chưa vẽ, lúc code phải GIỮ: "Mở tất cả lớp" và lọc theo TVV ở Test (Head) · hai người cùng sửa một ô, "chưa lưu được, thử lại" ở Tiến độ và Báo cáo · ghi nhận xét GVCN một lần cho nhiều HV, ghi chú cho GV lớp mới, bổ trợ n buổi, Kỳ vọng FT lúc chốt cuối khoá · các nút báo "Mở như web đang dùng".

## Phiên con

Chín phiên 62a đến 62k đã cất 30/12.

"Duplicate skills cleanup" `local_474beb08-61b4-44ac-993c-3011cb947a20`: đừng cất. "MT FIX" `local_2ed7ca3b-68cd-4991-8c44-26a89a637d02`: chủ SP bảo giữ nguyên. Không đụng nhóm LMS - Phong và phiên "Lập kế hoạch gói T3". PTA không cất được phiên cloud: gộp xong thì báo chủ SP cất. App bỏ qua model và effort PTA ghi khi mở phiên cloud, lấy theo phiên mở. Lượt do sự kiện tự động thì app không cho mở phiên cloud: mở sẵn trong lượt chủ SP nhắn, dặn phiên tự chờ.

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

Deploy 25/12 02:22, DB `pisatracking-261225`, main tới #3460. Vào main sau đó, chưa deploy, đều không migrate: #3463, #3466, #3468, #3472, #3476, #3479, #3481, #3482, #3489, #3491, #3497, #3505, #3507, #3508, #3509. CÓ migrate: #3496 (32b, bảng `bao_cao_ph_nguoi`), #3510 (33b), #3511 (33a). Đêm 26/12 thêm: #3515 (CÓ migrate), #3529 (CÓ migrate, 35a) · không migrate: #3526, #3527, #3530, #3531, #3532, #3533, #3535, #3536, #3538, #3540, #3542, #3544, #3545, #3547. Không nhắc chủ SP deploy; chủ SP bảo thì đọc bộ nhớ `deploy`. Công tắc lùi `DOC_THANG=0`, `GHI_GOP=0`.

## Mẹo

- `plan.md` là LF và có đúng một `\r` lẻ phải giữ. `CLAUDE.md`, `trang-thai.md` (tối đa 80 dòng), `so-tay.md`, `ban-giao-pta.md`, `DESIGN.md` và phần lớn tệp trong thư mục spec là CRLF: sửa bằng Python `open(..., newline='')`, `PYTHONUTF8=1`.
- Đồ nghề mới nhất: `C:\Users\Admin\AppData\Local\Temp\claude\s\344720032761\scratchpad\v75\`: `lib.mjs` (chụp khung), `gop2/cuoi.mjs` (mở mọi màn, báo lỗi và tràn), `gop2/xem.mjs`, `quet-ten2.py`, `mo-gop.sh`, `gop-code.sh`, `de-bai-ve.md`, `de-bai-sua2.md`, `de-bai-ke-hoach.md`.
- Đồ cũ `<S>` = `C:\Users\Admin\AppData\Local\Temp\claude\s\915078917240\scratchpad`, chép cái cần sang scratchpad của mình:
  - `mo-gop.sh <nhánh> "<tiêu đề>"`: đẩy, mở, gộp PR tài liệu; sau đó tự về main, pull, xoá nhánh. `gop-code.sh <PR> <sha đủ> <nhánh>`. `quet-ten2.py`: quét tên HV trước khi commit ("Xếp lịch" là báo nhầm).
  - `v75/lib.mjs`, `chup74b.mjs`, `ghep.py`: chụp tệp mockup và ghép ảnh. `v75/nen/`: chụp thêm màn web (`sh mo.sh` mở web dữ liệu giả ở cổng 4477 / 5477, `node chup.mjs '<lọc>' <số luồng>`, `sh tat.sh`; `them.py` đã chạy, không chạy lại). Thêm màn ở `canh.mjs`.
  - `chep/q.py` cũ đã bị dọn. Bản mới (từ `mig.sqlite`): `python C:/Users/Admin/AppData/Local/Temp/claude/s/686234071038/scratchpad/chep/q.py "SELECT …"`, chỉ đọc.
  - Đường nối `node_modules` ở `v75/app`, `mt0`, `ra34`: gỡ bằng `cmd /c rmdir`, không xoá đệ quy.
- Bản chép dữ liệu thật (`chep/`, `mt0/`, `D:/Github/pisa-mig/mig.sqlite`): không commit, không đưa lên cloud; `mig.sqlite` chỉ đọc.
- Tài khoản thử trên bản chép: Quản trị 6 · Head 35, 60, 64 · GĐCN 33, 40, 32, 23 · TVV 73, 68, 69, 74 · CX 72, 70 · BPXL 75, 79, 86 · Admin 56, 59, 65 · GVCN 11, 31, 44, 8, 21. Vai trong dữ liệu giả của v75: 7 GVCN · 9 GV Speaking · 10 GV L R W · 2 Head · 26 Admin · 27, 28 TVV · 33 BPXL.
- Bộ skill dọn lại tối 25/12: `kiem.mjs` và các skill trùng cũ có bản lùi ở `~/.claude/backups/skills-trung-2026-12-25/`. Quy trình chung mọi dự án: `~/.claude/quy-trinh.md`.
- Phiên cloud nhắn bằng `SendMessage` tới id `session_…` (id `task_…` không nhắn được); không dùng được lệnh đọc nội dung phiên cloud, theo qua GitHub.
- Gộp PR (K24): `CLEAN` + đúng sha, kiểm MERGED rồi mới xoá nhánh. Commit và mô tả PR không có dòng ghi công. Không commit `docs/anh/`.
- Không push nhánh cục bộ `docs/pta-ban-giao-19-12`. Không đụng worktree `giao-dien-dong-bo`, `hvl-ds-1-51756c`. Hai worktree `hvl-lop-c-5ca490`, `pr-d-ho-so-hv-dang-cho-b3a438` là của phiên 41b, 39d đã cất 27/12, app tự dọn.
- Đồ nghề 27/12 ở `C:\Users\Admin\AppData\Local\Temp\claude\s\686234071038\scratchpad\`: `go-en-run.py` (gỡ xung đột `en.ts`, `run.ts`), `quet-nhanh.py` (quét tên HV trên nhánh), `42b2\` (dựng CSDL mẫu, mở app cổng 4860 / 5860, chụp ảnh: `mo.sh`, `tat.ps1`, `lib.mjs`), `pr-*.md` (mẫu mô tả PR).
- Đồ nghề 29/12 ở `C:\Users\Admin\AppData\Local\Temp\claude\s\476944631065\scratchpad\`: `mo-gop.sh`, `gop-code.sh`, `quet-ten2.py` (chạy với `PYTHONUTF8=1`; quét worktree khác thì đổi dòng `chdir`), `doi-gv/` (chạy hàm quét trên bản chép), `td/` (app demo cổng 4870 / 5870), `bam-thu/m1…m12/bao-cao.md`. Playwright: `C:/Users/Admin/AppData/Local/Temp/claude/s/019781932272/scratchpad/pw/node_modules/playwright/index.mjs`.
