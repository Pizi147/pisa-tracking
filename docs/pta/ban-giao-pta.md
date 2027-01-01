# Bàn giao PTA Plan · 01/01/2027

Đọc sau `CLAUDE.md`. Quy trình bàn giao: sổ tay F21. Phiên giao: `local_fa4e08dd-e390-4696-915b-94e000673833` (01/01/2027, chủ SP bảo "xong đợt 84 thì nhảy sang session planning mới"). Tệp và git khác nhau thì tin git.

Số kế tiếp: luật **N611** · **Đợt 87** · luật cứng **K32** · sổ tay **C24, F26**.

## Lời mở phiên (dán cho phiên mới)

```
Bạn là PTA Plan, phiên planning mới của PISA Tracking (Opus bản mới nhất · high), nhận việc từ phiên local_fa4e08dd-e390-4696-915b-94e000673833. Tôi là Phong Đỗ, chủ SP, không biết code.

Làm theo thứ tự:
1. Đặt tên phiên này là "PTA Plan · ĐANG LÀM · Đợt 85" (đổi số đợt khi sang đợt khác).
2. Đọc CLAUDE.md, docs/pta/ban-giao-pta.md, dòng 5 của docs/pta/trang-thai.md, rồi F18 đến F25 và C23 trong docs/pta/so-tay.md.
3. Xem git status, git log origin/main -5, gh pr list.
4. Phiên cũ tên "PTA Plan CŨ · đã bàn giao": cất khi tôi cho phép.
5. Làm tiếp theo mục "Việc dở". Báo tôi ngắn gọn là đã nhận việc, phần nào đang chạy, còn gì chờ tôi.

Giữ nguyên: trả lời tiếng Việt đơn giản, ngắn, theo cái thấy trên màn. Không deploy, không nhắc deploy, không chạm dữ liệu thật, không đọc .env. Khi tôi đã bảo chạy thì tự giao việc, chọn model và effort, tự rà, tự gộp PR đạt theo N439; chỗ khó quyết thì đưa ảnh cho tôi trước. Phiên nào PR đã vào main thì cất luôn. Tôi góp ý mockup thì sửa đúng ý rồi gửi luôn, không soi lại theo vai (N494). Mockup chỉ đổi chỗ tôi bảo đổi; thứ web đang có mà tôi không nhắc thì giữ y nguyên; luôn xem ở giao diện tối trước. Tôi nhắc gì thì ghi plan.md ngay trong lượt. Kế hoạch viết đủ trước, chia việc nhỏ. Giữ phiên nhẹ theo F23; nén đủ 20 lần thì tự bàn giao. Không đụng nhóm LMS - Phong và phiên "Lập kế hoạch gói T3". Commit và mô tả PR không có dòng ghi công. Không nói số ID với tôi, ghi tên HV, tên lớp. Gọi là "hệ thống", không gọi "máy".
```

Remote Control: chủ SP bảo bật cho phiên planning mới (01/01/2027).

## Việc dở, theo thứ tự

**MỚI NHẤT (01/01/2027 tối). Dưới khối này là lịch sử, chỉ tra khi cần.**

0. **Phiên `local_fa4e08dd-e390-4696-915b-94e000673833` làm chủ** (chủ SP ở ngoài, 01/01/2027). **Đợt 85 XONG, vào main (#3753)**, mục 2 dưới đây là lịch sử. **Đang làm Đợt 86 (N609)**: `docs/superpowers/specs/2027-01-01-dot-86/ke-hoach.md`, worktree `dot-86`. Để dọn sau: phần vẽ trang phiếu Test cũ (nhánh không `panel` ở `PhieuMt.tsx`, `LuotThuongPage.tsx`, N608). Để bấm thử cuối: bốn lỗi chuyển lớp, thi thật của 85e (huỷ rồi ra lại quyết định y cũ, nút Bỏ chốt ở Cuối khoá).
1. **Đợt 84 (N604)** XONG, vào main (#3751, `c93e63064`), 12.261 phép, không migrate, chưa deploy.
2. **Đợt 85 (N605) là việc kế tiếp**, chủ SP đã bảo làm: `docs/superpowers/specs/2027-01-01-dot-85/ke-hoach.md`. Chỗ làm `.claude/worktrees/dot-85`, nhánh `claude/dot-85` (`node_modules` là lối tắt tới thư mục chính). Thứ tự: 85a bấm thử theo vai (hai trợ lý `nguoi-dung-bam-thu` lần lượt) → 85b đo tốc độ → 85c sửa lỗi, gỡ `/meeting/tutor-rollup` → một lượt kiểm đầy đủ → một PR. Chưa bắt đầu phần nào.
   - Dựng dữ liệu thử: chép `D:/Github/pisa-mig/mig.sqlite` ra scratchpad, `npm run build:server`, rồi `PISA_DB=<bản chép> node dist-server/server/src/migrate/run.js` hai lần. Chạy: `PISA_DB=… VAO_NHANH=1 PORT=4685 MAIL_GIA=1 node dist-server/server/src/index.js` và `PORT=4685 WEB_PORT=5685 npx vite`. Phông bị chặn ở worktree: sửa bằng cách chặn đường tải, mẫu `bt83/d6.mjs` ở scratchpad phiên cũ `C:/Users/Admin/AppData/Local/Temp/claude/s/616219689794/scratchpad/`.
   - Bấm thử, đo và `npm run check` không chạy cùng lúc (RAM 16 GB, lúc kiểm còn khoảng 4 GB).
3. **Công cụ** (cùng scratchpad phiên cũ; cần thì chép sang): `quet.py` quét tên HV thật trước mỗi lần đẩy (`python -I -X utf8 quet.py . origin/main..HEAD`) · `pr84.md` mẫu mô tả PR. Gộp tài liệu: `mo-gop.sh <nhánh> "<tiêu đề>"` ở `C:/Users/Admin/AppData/Local/Claude-Data/claude_pzs8sxrjxfjjc/side-session-notes/local_cb1f6a4a-a5ef-47ba-a567-4c9277106b51/do-nghe/`.
4. Đổi đầu ra Công việc có chủ ý thì phép TD4-a (`server/src/tests/tocDo.run.ts`) đỏ: trả mã cũ trong bản dựng để chứng minh, rồi chụp lại băm. Chạy riêng: `node dist-server/server/src/tests/tocDo.run.js`, khoảng 90 giây.
5. **Cấp phép:** auto mode chặn cất phiên, chủ SP cho từng lần. Lượt do sự kiện tự động mở thì không `start_session` được, dùng trợ lý.
6. **Phiên con Đợt 83** (83a đến 83d) đã xong, đã vào main: cất được khi chủ SP cho; worktree của chúng dọn được sau khi xem không còn gì chưa commit.
7. **Chờ chủ SP:** không còn. Ảnh Turso Top Queries đã nhận 01/01/2027 (số của bản web 25/12): bốn trong năm câu nặng nhất nằm ở `phanTich/viecDaXong.ts` (Đã hoàn thành, sổ nghĩa vụ), 17 đến 47 lượt một ngày, tổng khoảng 6 giây database một ngày; main đã thu hẹp đường Đã hoàn thành ở Đợt 48.
8. **Trước lần deploy kế:** migrate `prDot76a`, `prDot81a`; xong 85b.

Đợt 62 (#3696) và Đợt 63 (#3697) đã vào main 30/12, đều check đạt (11.160 và 11.208 phép); Đợt 64 (N556) cũng vào main 30/12, 11.210 phép. Chưa deploy cả ba. **Đợt 65 (N557 đến N560) vào main 30/12 (#3702), 11.285 phép, CÓ migrate một cột trống, chưa deploy; PTA rà hai lượt, sửa mười lỗi, ghi ở cuối `docs/superpowers/specs/2026-12-30-dot-65/ke-hoach.md`.** Máy đã dọn 30/12.

0. **Đợt 67, 69, 70, 71a, 71b, 72, 73 vào main 31/12, một PR (#3716), kiểm đầy đủ đạt 11.500 phép, CÓ migrate (cột `luot_lop` của 67a; tên bậc RF của 69), chưa deploy.** Kế hoạch và bàn giao từng đợt ở `docs/superpowers/specs/2026-12-30-dot-67/`, `-dot-69-bac-rf/`, `-dot-70-admin-nhan-tin/`, `-dot-71-sua-loi-ra/`, `-dot-72-viec-con-du-thong-tin/`, `-dot-73-tach-viec-ph/`.
0a. **Đêm 31/12 (N576): Đợt 74, 75a, 75b, 75d, cả Đợt 71 và N577 đến N580 vào main 31/12, ba PR: #3719, #3720, #3721 (`a97eab832`), kiểm đầy đủ đạt 11.819 phép, không migrate, chưa deploy.** Kế hoạch đêm: `docs/superpowers/specs/2026-12-31-dem/ke-hoach.md`; bàn giao từng phần `ban-giao-71*.md`. Chưa ai bấm thử theo vai (N399).
0. **ĐANG LÀM (01/01/2027):** Mới nhất: Đợt 82 (#3748), Đợt 83 (#3749) đã vào main; không đợt nào đang dở, xem `trang-thai.md`. Trước đó: Đợt 76a, 76b, 76c, 77, 78a (#3728) và 78b (#3730, 12.038 phép) đã vào main, chưa deploy; migrate mới `prDot76a`. Chủ SP trả lời đủ tám điều (N592) và bảo làm tiếp. **78c, 78d, N593, N594 vào main 01/01 (#3733, `83928f5b4`, 12.045 phép), không migrate; `kiem-quy-uoc` nay soi mọi màn.** **76d vào main 01/01 (#3735, `80e472b89`, 12.048 phép).** Bấm thử chung các đợt 74 đến 78 (N399) xong; **Đợt 79 sửa lỗi sau bấm thử vào main 01/01 (#3737, `ace92f504`, 12.089 phép), không migrate, chưa deploy**, `docs/superpowers/specs/2027-01-01-dot-79-bam-thu/ke-hoach.md`; **Đợt 80 và lưới chấm 78e vào main 01/01 (#3741, `7c669baf0`, 12.133 phép), không migrate, chưa deploy** (N596, N597), `docs/superpowers/specs/2027-01-01-dot-80/ke-hoach.md`; bốn câu ②③⑥⑬ không làm vì trái luật cũ. **Bấm thử chung (N399) xong; Đợt 81 (81a, 81b, 81c) vào main 01/01 (#3746, `09eb83ac3`, 12.172 phép), CÓ migrate `prDot81a` (bảng trống `tong_cau_lop`; lưới chấm đọc bảng này nên phải chạy migrate trước khi chạy bản mới), chưa deploy**, `docs/superpowers/specs/2027-01-01-dot-81/ke-hoach.md`. Đợt 82 (N600, GV bộ môn lớp đến xem Tuyến Chuyển lớp rút gọn) vào main cùng ngày, không migrate. Không còn phần nào đang làm. Còn lại ở Việc để sau (01/01/2027).
0b. **Đợt 76, 77 (đã xong, giữ để tra)**, kế hoạch viết xong: `docs/superpowers/specs/2026-12-31-dot-76/ke-hoach.md` (bảng chia việc, chỗ sửa, model, câu còn chờ). Luật N581 đến N585.
   - **Chủ SP bỏ lệnh tạm dừng (31/12 chiều): "sau đợt này vẫn có thể làm tiếp, làm tiếp đi nhé".** Sáu phần 76a, 76b, 76c, 77b, 77d, 78a đã ghép ở `claude/dot-76-gop` (worktree `dot-76-gop`): rà mã, thử dán Excel thật, kiểm đầy đủ, gộp (lần 1). Lần 2, giao tiếp phiên cũ, nhánh cắt từ `claude/dot-76-gop`: 77a phiên 76c (`claude/dot-77a-cong-viec`) · 77c phiên 76a (`claude/dot-77c-ban-giao`) · 77e phiên 76b (`claude/dot-77e-tong-quan-nghi`). Sau đó 78b, rồi 78c và 78d, cuối cùng 76d. PTA quyết khi rà: HV quay lại lớp thứ ba không sinh việc báo PH (76b) giữ; nét đứt SOS tạm, nháp, môn tắt giữ; "Cần làm" thành "Chưa xong" ở 78d; Mini Test giữ hai màu. Chiều 31/12: rà mã đủ sáu phần, sửa xong (nhánh `-sua` đã ghép); kiểm đầy đủ lần 2 đỏ 11 ca, trợ lý đang sửa ở `dot-76-gop`, trợ lý khác thử Excel thật. 77a, 77c, 77e code xong, 77a và 77c sửa xong sau rà, 77e đang rà. PTA quyết: hộp Thay GV không thêm hàng chọn người nhận việc cũ (N83); Tổng quan đổi ô "Người quá hạn" thành "Việc của tôi" theo mẫu. **Tối 31/12 chủ SP: "làm nốt 78b dừng lại nhé và cho tôi danh sách thứ cần duyệt và khuyến nghị"** → gộp chín phần (kiểm đầy đủ lần 4 đang chạy), làm nốt 78b, rà, kiểm, gộp rồi DỪNG; (hết hiệu lực 01/01/2027, chủ SP bảo làm tiếp). **Chín phần ĐÃ vào main (#3728, 31/12 tối; kiểm đầy đủ 12.032 phép đạt).** Migrate mới chưa chạy trên bản thật: `prDot76a`. 78b: phiên 78a, nhánh `claude/dot-78b-so-thoi-gian`. Tám điều, chủ SP đã trả lời 01/01/2027 ở N592 (đề xuất lúc hỏi): ① N591 điểm đầu vào thiếu kỹ năng vẫn lưu, đề xuất giữ · ② đổi TVV hàng loạt nay theo quyền sửa hồ sơ (cả TVV, GVCN), đề xuất chỉ Head, Lead TVV, CX, Admin, Quản trị · ③ HV quay lại lớp thứ ba không sinh việc báo PH, giữ · ④ TVV gán nhầm vẫn đọc được hồ sơ, giữ · ⑤ hộp Thay GV không có hàng chọn người nhận việc cũ, giữ · ⑥ phiếu Bàn giao thêm nhóm "Chờ {tên} xác nhận", giữ · ⑦ CVXL khi nói người, BPXL khi nói bộ phận, làm cùng 76d · ⑧ làm tiếp 78c, 78d.
   - **Đang chạy từ 31/12 14:10, nền main `03537e5c2`, Opus · high, không push, PTA ghép:** 76a `local_76bb13c8-a0d9-4a59-83f3-d962cd20b90b` (nhánh `claude/dot-76a-quyen-xem-c69201`, chỗ làm `dot-70-admin-nhan-tin-e15b53`) · 76b `local_9af131bc-7eef-43e9-bb25-768ac2bdd2b7` (`claude/dot-76b-nguoi-nghi-b1996a`, `dot-65a-7788e3`) · 76c `local_3127e678-3009-45c5-a10b-927a961e81ff` (`claude/dot-76c-qua-han-a6aad9`, `dot-69-bac-rf-1547e3`).
   - PTA chốt: bảng nhớ TVV cũ (76a) ghi bằng trigger trên `students`, nên 76a không đụng `xoaTaiKhoan.ts` của 76b.
   - Mở 31/12 chiều, nền `fbe3d86cb`: 77b `local_4b79dca1-2bd5-48a0-a59f-2e0f45897c2e` (Sonnet · high, có cả 17a) · 77d `local_668d3251-4115-4b04-a0f7-bc1bc89b5cae` (Opus · high; xong thì giao trợ lý khác thử bằng Excel thật).
   - Phần nối tiếp nhắn cho phiên cũ cùng mạch, không mở phiên mới: 76c xong → 77a · 76a xong → 77c · 76b và 76c vào nhánh gộp → 77e (phiên 76b).
   - Tách tệp: `SuaCaLopPanel.tsx`, `suaCaLop.ts` (cả bỏ dấu * ở lý do đổi Target) thuộc 77d; 77b không đụng hai tệp Bàn giao của 77c.
   - Cụm tham khảo 17a đã duyệt (N588). Bộ quy ước chung ĐÃ DUYỆT (N589): Đợt 78, `docs/superpowers/specs/2026-12-31-dot-78-quy-uoc/ke-hoach.md`, mở sau Đợt 77, trước 76d; chủ SP xác nhận cả bộ ("Muộn" thành "Quá hạn", S1 S2 S3 mọi màn). Phần nền 78a mở sớm 31/12 vì chỉ đụng `web/src/ui`, `index.css`, `shared/domain`; nhánh `claude/dot-78a-…`, ra `truy-vet.md` cho 78b đến 78d. Câu 26 xong 31/12: bản chép 25/12, xét 225 lộ trình, không thấy lô dán nào lệch cột W, chỉ 2 HV lớp UB FT 23 Overall không khớp, tệp đã gửi chủ SP; dòng không có Overall (như BC FT 50) không kiểm được.
   - Đợt 77: chủ SP DUYỆT mười trang mẫu 31/12 (N587), code được ngay theo bảng chia việc. Báo cáo PH thêm cụm tham khảo từng kỹ năng (mục 17a): vẽ thêm vào mẫu, gửi ảnh trước khi code riêng phần đó. Lưới dán HV làm đơn giản, ba bước (mục 23). Sửa Target có ô lý do, không bắt buộc (N586).
   - PTA tự làm song song: danh sách HV nghi sai điểm cột W (câu 26, tệp có tên HV để ngoài kho) · vẽ mẫu bộ quy ước chung (câu 10).
   - Người vẽ mẫu, `SendMessage` không gọi được từ phiên mới; nguồn dựng ở `C:/Users/Admin/AppData/Local/Temp/claude/s/871125321683/scratchpad/ve-a`, `ve-b`, `ve-c` (`build.mjs` / `dung.mjs`, chụp bằng `chup.mjs`).
   - Ghi chú đêm: `C:/Users/Admin/AppData/Local/Claude-Data/claude_pzs8sxrjxfjjc/side-session-notes/local_ac9044d2-8b31-44a3-a9d7-18dc390b5efd/tien-do.md`; công cụ gộp và gỡ xung đột cùng thư mục (`go-en.py`, `go-run.py`, `go-trung.py`), `gop-code.sh`, `quet-ten.py` ở `…/local_cb1f6a4a-a5ef-47ba-a567-4c9277106b51/do-nghe/`.
   - Không còn phiên con nào chạy. Chỗ làm `dot-65a`, `dot-69`, `dot-70`, `dot-72` sạch, đã vào main, dùng lại hoặc gỡ được. Giữ `giao-dien-dong-bo`.
0c. Việc nhỏ để sau: dòng "Việc để sau (31/12, đêm N576)" ở `plan.md`.
0d. **Sót lại sau đợt này, chưa làm:** Hoàn tác Chốt ngày thi không đưa việc "Nhập dự kiến thi" trở lại (`sosAuto.ts`, xem luật mốc trước khi đổi) · Kết quả đầu ra ở hồ sơ HV (`ghiKetLuanFt`) hai người cùng sửa thì người sau đè · hai người cùng mở bảng cấp bậc cả lớp, cùng đổi tháng một HV thì người sau thắng, không báo · việc của BPXL vẫn mở khi xoá HV hoặc xoá lớp vừa tạo · đề xuất chuyển lớp "Ngay hôm nay" đã duyệt, Admin làm xong việc rồi thì Huỷ quyết định có thể báo "đã có thay đổi" · web chưa có thao tác huỷ hẹn kết thúc lớp.
0e. **Bấm thử cuối theo vai** (K13, sau khi hết hàng): mục "Để bấm thử cuối" ở `ban-giao*.md` của từng đợt 63, 65, 67, 69, 70, 71, 73.
1. **Đợt 66** (N561, N562, 17 lỗi bấm thử theo vai Đợt 65) vào main 30/12, không migrate, chưa deploy. Mục "Để sau" và "Chưa bấm được" ở cuối `2026-12-30-dot-65/ke-hoach.md`; "Để sau" của Đợt 62, 63 chưa làm.
2. Các chỗ chưa bấm tay: mục "Để bấm thử cuối" ở `ban-giao-63a.md` đến `63d.md`.

**Cách làm đêm 30/12:** lượt không phải chủ SP nhắn thì `start_session` bị từ chối, nên dùng trợ lý (`Agent`), mỗi trợ lý một worktree riêng, `node_modules` là lối tắt. Trợ lý bấm thử: `nguoi-dung-bam-thu`, mỗi lượt khoảng 35 phút. Chạy lẻ: tệp chuỗi phải `PISA_NHOM=1/9`, nhóm khác đỏ giả.

**35b và 35d phải lên web cùng lần.**

**Bẫy:** `node_modules` là lối tắt thì gỡ bằng PowerShell `[IO.Directory]::Delete(<đường>, $false)` trước khi gỡ worktree. Sau khi gộp squash, nhánh xếp chồng dùng `git merge -s ours origin/main` khi cây main bằng đúng bản nhánh đã ghép.

## Đang chờ chủ SP

1. Ảnh Turso Top Queries: chủ SP gửi sau (N581, câu 27). Ba việc cũ khác ở câu 27 đã xong.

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
- Đồ nghề (gom lại 30/12, thư mục nháp cũ đã dọn): `C:\Users\Admin\AppData\Local\Temp\claude\s\853520306583\scratchpad\do-nghe\`: `mo-gop.sh` (đẩy, mở, gộp PR tài liệu), `gop-code.sh <PR> <sha đủ> <nhánh>`, `go-en-run.py`, `hop.py` (gỡ xung đột `en.ts`, `run.ts`), `quet-ten.py` (quét tên HV trên nhánh, chạy với `PYTHONIOENCODING=utf-8`; "Xếp lịch" là báo nhầm), `so-viec.mjs <bản chép> <tệp ra>` (việc của từng người, chạy ở gốc bản đã build), `pw/node_modules/playwright/index.mjs`. Bấm thử: `../bam-thu/DE-BAI.md`, `goc.sqlite`, `chay-vite.mjs`.
- Bản chép dữ liệu thật (`chep/`, `mt0/`, `D:/Github/pisa-mig/mig.sqlite`): không commit, không đưa lên cloud; `mig.sqlite` chỉ đọc.
- Tài khoản thử trên bản chép: Quản trị 6 · Head 35, 60, 64 · GĐCN 33, 40, 32, 23 · TVV 73, 68, 69, 74 · CX 72, 70 · BPXL 75, 79, 86 · Admin 56, 59, 65 · GVCN 11, 31, 44, 8, 21. Vai trong dữ liệu giả của v75: 7 GVCN · 9 GV Speaking · 10 GV L R W · 2 Head · 26 Admin · 27, 28 TVV · 33 BPXL.
- Bộ skill dọn lại tối 25/12: `kiem.mjs` và các skill trùng cũ có bản lùi ở `~/.claude/backups/skills-trung-2026-12-25/`. Quy trình chung mọi dự án: `~/.claude/quy-trinh.md`.
- Phiên cloud nhắn bằng `SendMessage` tới id `session_…` (id `task_…` không nhắn được); không dùng được lệnh đọc nội dung phiên cloud, theo qua GitHub.
- Gộp PR (K24): `CLEAN` + đúng sha, kiểm MERGED rồi mới xoá nhánh. Commit và mô tả PR không có dòng ghi công. Không commit `docs/anh/`.
- Không push nhánh cục bộ `docs/pta-ban-giao-19-12`. Không đụng worktree `giao-dien-dong-bo`, `hvl-ds-1-51756c`. Hai worktree `hvl-lop-c-5ca490`, `pr-d-ho-so-hv-dang-cho-b3a438` là của phiên 41b, 39d đã cất 27/12, app tự dọn.
