# Bàn giao PTA Plan · 28/12/2026 tối

Đọc sau `CLAUDE.md` và `docs/pta/trang-thai.md`. Quy trình bàn giao: sổ tay F21. Phiên cũ: `local_a9a3f5a3-3035-43a4-97f9-99199e74825e` (nén 8 lần, chủ SP bảo bàn giao). Nhánh hoặc PR ghi ở đây có thể đã đi tiếp: xem `git log origin/main -5` và `gh pr list` trước.

Số kế tiếp: luật **N539** · **Đợt 62** · luật cứng **K32** · sổ tay **C24, F26**. (Đợt 39 đến 44 đã có số, chưa code.)

## Lời mở phiên (dán cho phiên mới)

```
Bạn là PTA Plan, phiên planning mới của PISA Tracking (Opus bản mới nhất · high), nhận việc từ phiên local_a9a3f5a3-3035-43a4-97f9-99199e74825e. Tôi là Phong Đỗ, chủ SP, không biết code.

Làm theo thứ tự:
1. Đặt tên phiên này là "PTA Plan".
2. Đọc CLAUDE.md, docs/pta/trang-thai.md, docs/pta/ban-giao-pta.md, rồi F18 đến F25 và C23 trong docs/pta/so-tay.md.
3. Xem git status, git log origin/main -5, gh pr list. Tệp và git khác nhau thì tin git.
4. PR 3640 (43b-2) và 3641 (42c) đã vào main 28/12, không còn PR code nào dở. Cất phiên cũ.
5. Đang TẠM DỪNG: không mở phần mới, không giao phiên code nào cho tới khi tôi bảo chạy. Đọc xong thì báo tôi ngắn gọn: phần nào đã xong, phần kế là gì, bạn khuyên làm gì trước. Phần kế gồm Đợt 56 (báo cáo tháng tự về GV dạy HV đó nhiều hơn, N529) và 42e.

Giữ nguyên: trả lời tiếng Việt đơn giản, ngắn, theo cái thấy trên màn. Không deploy, không nhắc deploy, không chạm dữ liệu thật, không đọc .env. Khi tôi đã bảo chạy thì tự giao việc, chọn model và effort, tự rà, tự gộp PR đạt theo N439; chỗ khó quyết thì đưa ảnh cho tôi trước. Phiên nào PR đã vào main thì cất luôn. Tôi góp ý mockup thì sửa đúng ý rồi gửi luôn, không soi lại theo vai (N494). Mockup chỉ đổi chỗ tôi bảo đổi; thứ web đang có mà tôi không nhắc thì giữ y nguyên; luôn xem ở giao diện tối trước. Tôi nhắc gì thì ghi plan.md ngay trong lượt. Kế hoạch viết đủ trước, chia việc nhỏ. Giữ phiên nhẹ theo F23; nén đủ 20 lần thì tự bàn giao. Không đụng nhóm LMS - Phong và phiên "Lập kế hoạch gói T3". Commit và mô tả PR không có dòng ghi công.
```

> Remote Control: N511 (26/12) dặn phiên mới bật khi chủ SP đi vắng. 28/12 chủ SP từ chối bật ở phiên này, nên phiên mới không tự bật, chờ chủ SP bảo.

## Việc dở, theo thứ tự

(Cập nhật 28/12 tối. 43b-2 và 42c đã vào main, rồi **CHẠY TIẾP theo N530**: Đợt 56 và 42e đang code cùng lúc. Trước đó chủ SP bảo tạm dừng, nguyên văn: "làm nốt đợt PR đang làm này tạm thời dừng lại và cho tôi prompt bàn giao sang session planning khác nhé".)

1. **Đã vào main tới 27/12 sáng:** lượt 1 đến 4, Đợt 54, 50b, 53c, 41c, 40a-2, 39f (#3578 đến #3610), 42a-1 (#3612), 41a (#3613), 42a-3 (#3615), 40c-1 và 42a-2 (#3616), 42b-1 (#3618), 40c-2 (#3619), 42b-2 (#3620).
2. **Phần kế, chỉ mở khi chủ SP bảo chạy:** ① Đợt 56, báo cáo tháng theo GV dạy từng HV nhiều tuần hơn (N529, `docs/superpowers/specs/2026-12-28-dot-56/ke-hoach.md`): PTA khuyên làm trước vì chủ SP đã nhắc lại lần hai, và đợt tháng 12 tới hạn cuối tháng. ② 42e (`42e-khung-viec-vua-sinh.md` Việc 1 đến 7, cộng "42e thêm" ở `ke-hoach.md`). ③ Lượt 9 (43a-1, 43a-2, 43c), lượt 10 (44). Thứ tự gốc: dòng "LÀM TIẾP" ở mục 2 của `2026-12-26-sau-v75/ke-hoach.md`. PR khó tự duyệt thì gửi ảnh cho chủ SP trước.
   - 28/12 sáng sớm: 55c (#3630), 42d-1 (#3628, CÓ migrate), 43b-1 (#3629) đã vào main; ba phiên đã cất 28/12 (chủ SP: "cái gì xong rồi thì archive đi nhé"; phiên nào PR vào main thì PTA cất luôn, gỡ lối tắt node_modules trong worktree trước). 28/12 trưa: 55b (#3635, CÓ migrate), 55a và N526 (#3634, đã gồm nhánh 55a), N527 (#3638), 42d-2 (#3637, ảnh so khung đã gửi, phiên đã cất) đã vào main. 28/12 tối: 43b-2 (#3640, check 10.561 phép) và 42c kèm N528 Tuyến không gom bước đã xong (#3641, check 10.625 phép) đã vào main, không migrate, ảnh đã gửi chủ SP (`docs/anh/ban-giao-28-12/`, `docs/anh/duyet-28-12/`, không commit); mục "Để bấm thử cuối" ở `ban-giao-43b-2.md`, `ban-giao-42c.md`. Ảnh 55c, 42d-1 đã gửi chủ SP. Tuyến Case đã duyệt (N521), trang xem ở `docs/anh/tuyen-case-27-12/` (không commit).
2b. **29/12 sáng: Đợt 61 và Đợt 48 lượt 2 vào main (#3683, #3680 đóng), không phiên, không trợ lý nào đang chạy.** Đoạn dưới là nhật ký đêm 28 và 29/12. **Mới nhất:** 57a, 57b, 58 đã vào main (không theo dõi nữa); 43a-1 vào main (#3665). 43c vào main (#3663, `315cba4ed`), phiên đã cất. 43a-2 vào main (#3669, `71b318a3f`), phiên đã cất. Đợt 60 vào main (#3671, `cea562c7a`, gồm 60a; #3672 đóng), hai phiên đã cất. 44 vào main (#3674, `28fa30f8f`), phiên đã cất: HẾT hàng code. **Bấm thử theo vai (từ 03:10 29/12):** bản chép đã migrate, ảnh, báo cáo ở scratchpad phiên PTA `s/476944631065/scratchpad/bam-thu/` (`goc.sqlite`, mỗi mảng một thư mục `mN/bao-cao.md`); thứ tự 5, 3, 4, 7, 8, 9, 6, 2, 10, 11, 1, 12, hai mảng một lúc, cổng 330N / 530N. Không build lại thư mục chính khi agent đang bấm. **06:25: bấm đủ 12 mảng.** Lỗi ở `2026-12-29-dot-61/ke-hoach.md` (94 ý, 11 lô, mục "Chờ chủ SP" có các câu để hỏi buổi sáng), năm nhánh `claude/dot-61{,b,c,d,e,f}-loi-bam-thu`, gộp vào PR #3683 (gồm Đợt 48 lượt 2, #3680 đóng khi gộp), rồi một lượt check. Lượt 2 Đợt 48 xong (#3680), chưa có log Netlify, ảnh Turso (chờ chủ SP). Bước phép kiểm máy chủ nay mất tới 20 phút khi máy ít RAM, đừng dừng ở phút 10. Bẫy: app cấp lại worktree của phiên đã cất cho phiên mới, nên check ở worktree tự tạo. Cloud ở account khác, chủ SP đã dán: 57a, 57b (`docs/superpowers/specs/2026-12-28-dot-57/ke-hoach.md`), 58 (`2026-12-28-dot-58/ke-hoach.md`); nhánh `claude/dot-57a-ket-qua-dau-ra`, `claude/dot-57b-doc-truoc-ban-giao`, `claude/dot-58-loi-nho`, theo qua PR nháp. Trên máy: Đợt 56 `local_e57841c0-abf0-4499-8c8b-33468108839f`, 42e `local_9934bc66-c910-467b-a7eb-45007e29c705`, 43a-1 `local_fb26eeeb-f337-46ca-bdbd-bb44dbdc2cfe` (Việc 4 chờ 42e vào main: PTA nhắn khi gộp). Sau 42e: ô "Chọn TVV" ở dòng lớp cùng chữ "Không nâng bậc VP" ở Tuyến (cuối kế hoạch Đợt 58), 43c. Sau 43a-1: 43a-2, 44. **57b XONG (#3652).** 58 (PR 3653) PTA ghép main, thêm bản sửa hộp "Bỏ chữ đang gõ?", đang chờ check. **Đợt 59 (N534 đến N536)** chạy trên máy: `docs/superpowers/specs/2026-12-28-dot-59/ke-hoach.md`.
3. **Giao việc:** lượt không phải chủ SP nhắn thì `start_session` bị từ chối, dùng trợ lý (Agent) trong worktree riêng; tối đa hai, ba cái cùng lúc, cả máy một lượt check. Phần chạy cloud ở account khác: đưa khối chữ trong chat (N514, N519). Đừng làm trùng phần đã đưa.
4. **Bẫy:** mỗi worktree một lượt phép; `node_modules` của worktree là junction, gỡ bằng PowerShell `[IO.Directory]::Delete(<đường>, $false)` trước khi gỡ worktree. Sau khi gộp squash, nhánh xếp chồng dùng `git merge -s ours origin/main` khi cây main bằng đúng bản nhánh đã ghép.
5. **Đợt 40 đến 44:** đủ kế hoạch chi tiết từng phiếu, câu hỏi đã chốt. Mở theo bảng "Các lượt chạy" ở mục 2 của `ke-hoach.md`; lời giao ở cuối mỗi tệp.
6. Luật "ba vai chỉ soi lần đầu" (N494): đã sửa K10, C23 (N517 ⑩).
7. Khi mọi đợt sắp lên web đã vào main: lượt 2 của Đợt 48 (`2026-12-26-giam-doc-turso/ke-hoach.md` mục 6). **35b và 35d phải lên web cùng lần.**

## Đang chờ chủ SP

**29/12, hỏi sáng:** GV cùng chi nhánh, không dạy lớp đó, mở tab Hành trình có được thấy tên GV cũ, GV mới, ai còn nợ bàn giao không. Đang để KHÔNG như hồ sơ nay; khuyên cho xem (N522 "đừng stingy").

**29/12, hỏi sáng:** Case còn mở mà mọi PA đã kết thúc (gồm Case chốt rồi mở lại) không sinh việc Thêm PA, chỉ chờ MT kế; bản chép có 71 Case như vậy. Có nhắc GV thêm PA không (chạy vậy từ trước, đổi là đổi luật).

**29/12, từ bấm thử:** các câu ở `docs/superpowers/specs/2026-12-29-dot-61/ke-hoach.md` mục "Chờ chủ SP", mỗi câu kèm khuyến nghị. Đợt 48 còn chờ log Netlify 24 giờ và ảnh Turso Top Queries.

Mười câu chờ đã trả lời hết (N517).

Không nâng bậc ở HV đang RP 2.1 thì không họp PH: chủ SP đồng ý 28/12 (N532).

11 câu chờ đã trả lời (N522). Câu BPXL đã trả lời (N524 ⑥). Phiên cloud của PR 3584, 3593, 3594, 3597, 3602, 3603, 3608 nhờ chủ SP cất (PTA không thấy phiên cloud trong danh sách của app).

**Chủ SP / Head tự làm:** `viec-sua-tay-25-12.xlsx` · địa chỉ, SĐT ở Quản trị › Chi nhánh · Head đổi người Case 321, 1027 · chọn lại tuần Writing MT2 cho một HV lớp UB FT 16 · đọc `docs/pta/pta-da-quyet.md` · ba việc skill: gỡ 14 superpowers cũ trên claude.ai, nối 21st cho cloud, mở một phiên cloud xem gói phong-bo-sung.

## PTA tự chọn khi vẽ, đã nói hoặc cần nói với chủ SP

Nhãn Ý thức nét đứt tới khi hết báo PH và họp · Lịch thi chỉ HV Fast Track · TVV xem HV của TVV khác thì chỉ đọc · Hồ sơ Lớp gọi "Chuyển đến / Chuyển đi" như Danh sách · nhãn Thiếu GV nằm trong ⋯ của lớp · Test của Head, GĐCN, Admin cũng mở tuần trước · Kết thúc PA được duyệt thì PA dừng, Case còn mở · bỏ "Sửa PA này" vì Tiếp tục đã thay · giữ Thu hồi ở lần đã xử lý · bài L R W tuần này không còn ở Công việc, tuần sau mới là việc.

Web có mà khung chưa vẽ, lúc code phải GIỮ: "Mở tất cả lớp" và lọc theo TVV ở Test (Head) · hai người cùng sửa một ô, "chưa lưu được, thử lại" ở Tiến độ và Báo cáo · ghi nhận xét GVCN một lần cho nhiều HV, ghi chú cho GV lớp mới, bổ trợ n buổi, Kỳ vọng FT lúc chốt cuối khoá · các nút báo "Mở như web đang dùng".

## Phiên con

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
