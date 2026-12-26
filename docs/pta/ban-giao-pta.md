# Bàn giao PTA Plan · 26/12/2026 chiều

Đọc sau `CLAUDE.md` và `docs/pta/trang-thai.md`. Quy trình bàn giao: sổ tay F21. Phiên cũ: `local_38d95601-3a0d-41fc-acb6-2867df44d982` (nén khoảng 19 lần). Nhánh hoặc PR ghi ở đây có thể đã đi tiếp: xem `git log origin/main -5` và `gh pr list` trước.

Số kế tiếp: luật **N500** · **Đợt 48** · luật cứng **K32** · sổ tay **C24, F26**. (Đợt 39 đến 44 đã có số, chưa code.)

## Lời mở phiên (dán cho phiên mới)

```
Bạn là PTA Plan, phiên planning mới của PISA Tracking (Opus bản mới nhất · high), nhận việc từ phiên local_38d95601-3a0d-41fc-acb6-2867df44d982. Tôi là Phong Đỗ, chủ SP, không biết code.

Làm theo thứ tự:
1. Đặt tên phiên này là "PTA Plan" và ghim nó.
2. Đọc CLAUDE.md, docs/pta/trang-thai.md, docs/pta/ban-giao-pta.md, rồi F18 đến F25 và C23 trong docs/pta/so-tay.md.
3. Xem git status, git log origin/main -5, gh pr list. Tệp và git khác nhau thì tin git.
4. Nhắn phiên cũ "đã nhận" kèm các việc đang dở. Phiên cũ trả lời xong thì bỏ ghim và cất phiên cũ.
5. Làm tiếp mục "Việc dở" trong ban-giao-pta.md, từ trên xuống. Khung v75 lượt 4 đã gửi tôi, tôi sẽ góp ý hoặc duyệt ở phiên này.

Giữ nguyên: trả lời tiếng Việt đơn giản, ngắn, theo cái thấy trên màn. Không deploy, không nhắc deploy, không chạm dữ liệu thật, không đọc .env. Tự giao việc, chọn model và effort, tự rà, tự gộp PR đạt theo N439. CHƯA CODE phần khung v75 khi tôi chưa duyệt hết. Tôi góp ý mockup thì sửa đúng ý rồi gửi luôn, không soi lại theo vai (N494). Mockup chỉ đổi chỗ tôi bảo đổi; thứ web đang có mà tôi không nhắc thì giữ y nguyên; luôn xem ở giao diện tối trước. Tôi nhắc gì thì ghi plan.md ngay trong lượt. Kế hoạch viết đủ trước, chia việc nhỏ, ưu tiên cloud. Giữ phiên nhẹ theo F23; nén đủ 20 lần thì tự bàn giao. Không đụng nhóm LMS - Phong và phiên "Lập kế hoạch gói T3". Commit và mô tả PR không có dòng ghi công.
```

> **Chủ SP 26/12: "xong thì cho tôi prompt bàn giao sang session planning mới nhé".** Xong khung v75 lượt 4 (N496, `lan-4.md`) thì gửi bản vẽ kèm lời bàn giao để chủ SP tự dán.

## Việc dở, theo thứ tự

1. **Khung v75, bản sửa lần 6: ĐÃ GỬI chủ SP 26/12, chờ duyệt.** Lời góp ý: N493 đến N498. Đề bài từng lượt: `docs/superpowers/specs/2026-12-26-gop-y-v75/lan-1.md` đến `lan-6.md` (luật phân tầng màu ở đầu `lan-4.md`, cũng ở `DESIGN.md` "Luật PHÂN TẦNG"). Dựng: `node thiet-ke/v75/dung.mjs <tệp ra>`. Có góp ý thêm: ghi `plan.md`, viết `lan-7.md`, chia người vẽ theo nhóm tệp: `c-1-*` · (`a-*` trừ `a-2`, `c-0`, `c-2`, `c-4`, `c-12`) · (`c-3`, `c-9`, `c-10`, `a-2`) · (`b-0`, `b-1`, `b-2`) · `b-3`. Tự kiểm, gửi lại tệp HTML. Máy kiểm nền xám: `thiet-ke/v75/nen.mjs` · chữ đè cột: `de-cot.mjs` · lỗi và tràn: `mo-man.mjs`.
   **Bài học:** khung làm mất thứ web đang có mà chủ SP không bảo bỏ (ô chọn tuần, lọc TVV ở Test) là chủ SP bực; đề bài chỉ ghi "bỏ" khi có lời chủ SP. Xem ở giao diện tối trước.
2. **Chủ SP duyệt xong:** đối chiếu câu trả lời ở mục "Đang chờ chủ SP", sửa phiếu, rồi giao **Đợt 39** theo `docs/superpowers/specs/2026-12-26-sau-v75/loi-giao-39.md` (9 phiên, 4 lượt; 39e không cần chờ khung). Kế hoạch chi tiết: `39a-cong-viec.md`, `39b-case-pa.md`, `39c-phan-tich.md`, và sẵn cho đợt sau `40b-vi-pham.md`, `41b-chon-buoc-sos.md`, cùng thư mục; 39d ở `../2026-12-26-gop-y-v75/theo-doi.md`.
3. **Đợt 40 đến 44:** thứ tự, phiếu và đề bài cho người viết chi tiết ở `ke-hoach.md` (mục 2, 4, 6). Viết chi tiết Đợt 40 khi Đợt 39 sắp xong.
4. **Luật "ba vai chỉ soi lần đầu" (N494)** mới có ở `plan.md`. Sửa K10 trong `CLAUDE.md`, C23 trong `so-tay.md` và tệp nhớ `quy-trinh-lam-viec.md` thì chế độ tự động đã chặn một lần; hỏi chủ SP rồi mới sửa.
5. Đợt 35 đến 38, 45, 46: XONG, vào main. **35b và 35d phải lên web cùng lần.** Lỗi nhỏ còn lại: `docs/superpowers/specs/2026-12-26-dot-37/de-sau.md`.

## Đang chờ chủ SP

**Khung v75 lượt 6 (đã gửi 26/12):** duyệt khung, hoặc góp ý tiếp.
Câu mở, gửi cùng khung, chưa trả lời thì theo khuyến nghị (trừ câu đổi luật, đổi quyền thì giữ như nay):
0. Admin trong chi nhánh mình: sửa Target, môn, tuần bắt đầu; kết thúc, mở lại lớp? Khuyên mở; xoá lớp, xoá HV giữ như nay. (quyền, phiếu 39e; phần tạo lớp, sửa lớp, thêm HV đã chốt N496 ⑪, giao được ngay không cần chờ khung)
1. GVCN ở khung Nhập KQ có chọn luôn bước tiếp? Khuyên không, TVV chọn. (quyền)
2. PA Head đã kết thúc: chỉ Head mở lại? Khuyên có. (quyền)
3. Khôi phục vi phạm máy đã rút: hạn tính từ ngày khôi phục? Khuyên có. (luật)
4. HV đổi lớp hoặc quay lại học: kỳ Kết quả PA kế đếm đủ 4 tuần? Khuyên có. (luật) Kèm xác nhận N492; Đang theo dõi thêm một mẩu sau tên việc, khuyên có.
5. Người theo dõi: `theo-doi.md` mục 4, câu 3 đến 6.

**Sáu câu nhỏ từ Đợt 45, 46, đều khuyên "có":** HV quay lại học thì bỏ quyết định Bảo lưu / Dừng học đã tới tuần · người chỉ theo dõi việc Vận hành tự bỏ theo dõi · tin "Bạn thôi {lớp}" sau 30 ngày giữ tin, không cho bấm · tin nhập điểm cũ của lớp đã kết thúc còn 1 HV trống cho mở xem · HV quay lại học thì tính lại hạn Thêm PA của Case chưa có PA · chi nhánh chưa có TVV thì Head vẫn ghi được Kết quả báo PH.

**Chủ SP / Head tự làm:** `viec-sua-tay-25-12.xlsx` · địa chỉ, SĐT ở Quản trị › Chi nhánh · Head đổi người Case 321, 1027 · chọn lại tuần Writing MT2 cho một HV lớp UB FT 16 · đọc `docs/pta/pta-da-quyet.md` · ba việc skill: gỡ 14 superpowers cũ trên claude.ai, nối 21st cho cloud, mở một phiên cloud xem gói phong-bo-sung.

## PTA tự chọn khi vẽ, đã nói hoặc cần nói với chủ SP

Nhãn Ý thức nét đứt tới khi hết báo PH và họp · Lịch thi chỉ HV Fast Track · TVV xem HV của TVV khác thì chỉ đọc · Hồ sơ Lớp gọi "Chuyển đến / Chuyển đi" như Danh sách · nhãn Thiếu GV nằm trong ⋯ của lớp · Test của Head, GĐCN, Admin cũng mở tuần trước · Kết thúc PA được duyệt thì PA dừng, Case còn mở · bỏ "Sửa PA này" vì Tiếp tục đã thay · giữ Thu hồi ở lần đã xử lý · bài L R W tuần này không còn ở Công việc, tuần sau mới là việc.

Web có mà khung chưa vẽ, lúc code phải GIỮ: "Mở tất cả lớp" và lọc theo TVV ở Test (Head) · hai người cùng sửa một ô, "chưa lưu được, thử lại" ở Tiến độ và Báo cáo · ghi nhận xét GVCN một lần cho nhiều HV, ghi chú cho GV lớp mới, bổ trợ n buổi, Kỳ vọng FT lúc chốt cuối khoá · các nút báo "Mở như web đang dùng".

## Phiên con

**26/12 14:40, phiên PTA mới đã nhận việc.** App không còn thấy phiên cũ `local_38d95601…` nên không nhắn, không cất được; đã đọc đoạn cuối bản ghi, không có việc dở ngoài tệp này. **39e đã xin mở phiên cloud** (`task_ea965ae1`, nhánh `claude/dot-39e-admin-lop`), chỉ làm các dòng "mở"; PR nháp về thì chạy `/security-review`.

Không phiên nào đang chạy, không PR nào mở. "Duplicate skills cleanup" `local_474beb08-61b4-44ac-993c-3011cb947a20`: đừng cất. "MT FIX" `local_2ed7ca3b-68cd-4991-8c44-26a89a637d02`: chủ SP bảo giữ nguyên. PTA không cất được phiên cloud: gộp xong thì báo chủ SP cất. App bỏ qua model và effort PTA ghi khi mở phiên cloud, lấy theo phiên mở.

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

Deploy 25/12 02:22, DB `pisatracking-261225`, main tới #3460. Vào main sau đó, chưa deploy, đều không migrate: #3463, #3466, #3468, #3472, #3476, #3479, #3481, #3482, #3489, #3491, #3497, #3505, #3507, #3508, #3509. CÓ migrate: #3496 (32b, bảng `bao_cao_ph_nguoi`), #3510 (33b), #3511 (33a). Đêm 26/12 thêm: #3515 (CÓ migrate), #3529 (CÓ migrate, 35a) · không migrate: #3526, #3527, #3530, #3531, #3532, #3533, #3535, #3536, #3538, #3540, #3542, #3544, #3545, #3547. Không nhắc chủ SP deploy; chủ SP bảo thì đọc bộ nhớ `deploy`. Công tắc lùi `DOC_THANG=0`, `GHI_GOP=0`.

## Mẹo

- `plan.md` là LF và có đúng một `\r` lẻ phải giữ. `CLAUDE.md`, `trang-thai.md` (tối đa 80 dòng), `so-tay.md`, `ban-giao-pta.md`, `DESIGN.md` và phần lớn tệp trong thư mục spec là CRLF: sửa bằng Python `open(..., newline='')`, `PYTHONUTF8=1`.
- Đồ nghề mới nhất: `C:\Users\Admin\AppData\Local\Temp\claude\s\344720032761\scratchpad\v75\`: `lib.mjs` (chụp khung), `gop2/cuoi.mjs` (mở mọi màn, báo lỗi và tràn), `gop2/xem.mjs`, `quet-ten2.py`, `mo-gop.sh`, `gop-code.sh`, `de-bai-ve.md`, `de-bai-sua2.md`, `de-bai-ke-hoach.md`.
- Đồ cũ `<S>` = `C:\Users\Admin\AppData\Local\Temp\claude\s\915078917240\scratchpad`, chép cái cần sang scratchpad của mình:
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
