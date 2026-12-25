# Bàn giao PTA Plan · 25/12/2026, 20:30

Đọc sau `CLAUDE.md` và `docs/pta/trang-thai.md`. Quy trình bàn giao: sổ tay F21. Phiên cũ: `local_7532d738-0c6a-4b1b-b7bb-25465d0bf0a9` (nén 73 lần). Nhánh hoặc PR ghi ở đây có thể đã đi tiếp: xem `git log origin/main -5` và `gh pr list --state all --limit 10` trước.

Số kế tiếp: luật **N477** · mockup **v75** · **Đợt 35** (34 đã ghi, chưa giao) · sổ tay **C23, F23**.

## Lời mở phiên (dán cho phiên mới)

```
Bạn là PTA Plan, phiên planning mới của PISA Tracking (Opus 5.6 · high), nhận việc từ phiên local_7532d738-0c6a-4b1b-b7bb-25465d0bf0a9. Tôi là Phong Đỗ, chủ SP, không biết code.

Làm theo thứ tự:
1. Đặt tên phiên này là "PTA Plan" và ghim nó.
2. Đọc CLAUDE.md, docs/pta/trang-thai.md, docs/pta/ban-giao-pta.md, rồi sổ tay F18 đến F22 trong docs/pta/so-tay.md.
3. Xem git status, git log origin/main -5, gh pr list. Tệp và git khác nhau thì tin git.
4. Nhắn phiên cũ "đã nhận" kèm các việc đang dở. Phiên cũ trả lời xong thì bỏ ghim (nếu còn ghim) và cất phiên cũ.
5. Làm tiếp mục "Việc dở" trong ban-giao-pta.md, từ trên xuống.

Giữ nguyên: trả lời tiếng Việt đơn giản, ngắn, theo cái thấy trên màn. Không deploy, không nhắc deploy, không chạm dữ liệu thật, không đọc .env. Tôi đang đi vắng (N474): bạn tự giao việc, chọn model và effort, tự rà, tự gộp PR đạt, tự cất phiên xong; việc khó để tôi duyệt sau. Mockup v74 và 22 câu gửi kèm tôi CHƯA duyệt, không code phần đó. Tôi nhắc gì thì ghi plan.md ngay trong lượt. Kế hoạch viết đủ trước, chia việc nhỏ, ưu tiên cloud. Không đụng nhóm LMS - Phong và phiên "Lập kế hoạch gói T3". Phiên planning không tự cất, trừ khi bàn giao theo F21.
```

## Việc dở, theo thứ tự

Phiên cloud chỉ báo về phiên đã mở nó (phiên cũ), nên phiên mới **tự theo bằng nhánh**: `git ls-remote --heads origin 'claude/dot-3*'` và `gh pr list`. Đặt một lệnh nền canh nhánh, không hỏi liên tục.

1. **32b: XONG, vào main 25/12 17:57 (#3496, `2a944be7d`).** Worktree đo đã gỡ. Phiên 32b chủ SP cất được.
2. **33e: XONG, vào main 25/12 18:18 (#3505, `d63bf6762`), không migrate.** Đo bản chép: 82 tài khoản, 1.218 thành 1.221 dòng việc, chỉ 2 GV thêm đúng 14 bài Final (5, 8, 1); dựng lại ca MT0 thì 10 GV Speaking thấy lại bài sau khi dời cả S và W. Phiên 33e chủ SP cất được.
3. **33d, 33e-2: XONG.** 33d #3507 (`b8666f8ab`): tìm ra bài MT0 theo lớp đang học. 33e-2 #3509 (`9831c3041`): HV lên khoá lớp thường mới, bài khoá cũ bị dời vẫn là việc chấm. Không migrate.
4. **33c, 33b, 33a: XONG, cả Đợt 33 đã vào main.** 33c #3508 (`62ef82187`) không migrate. 33b #3510 (`6e4bf52a7`) CÓ migrate (bản Hạn mặc định 6, một chỉ mục): so trên bản chép thật, 881 PA cũ 0 dòng khác, 6 PA đã xác nhận mà bắt đầu 28/12 sang kỳ 4 tuần, Công việc nhanh như cũ. 33a #3511 (`c2ff524a3`) CÓ migrate (gỡ vai Head tutor, quyền `tutor.*`): bản chép chỉ mất đúng phần đó, lần hai không đổi.
5. **Đợt 34** (nút "?", lỗi nhỏ): `2026-12-25-dot-34/ke-hoach.md`. **Chưa chạy:** app chỉ cho mở phiên khi chủ SP bảo trực tiếp, nên thẻ "Đợt 34" (`task_98c68c9f`, đủ lời giao) chờ chủ SP bấm. Bấm rồi thì canh nhánh `claude/dot-34-nut-hoi`, rà, check, gộp.
6. **Khi chủ SP trả lời 22 câu:** ghi luật N477 trở đi, chốt P6–P17 cuối kế hoạch 33, rồi chia đợt.

## Phiên con

| Phiên | Id | Đang ở đâu |
|---|---|---|
| 32b, 32e, 32f, 33a, 33b, 33c, 33d, 33e, 33e-2, Manual | cloud | xong hết, chủ SP cất được |
| Đợt 34 | thẻ `task_98c68c9f`, nhánh sẽ là `claude/dot-34-nut-hoi` | chờ chủ SP bấm thẻ |
| MT FIX | `local_2ed7ca3b-68cd-4991-8c44-26a89a637d02` | rảnh, chủ SP bảo giữ nguyên |

PTA không cất được phiên cloud: gộp xong đợt nào thì báo chủ SP cất phiên đó. App bỏ qua model và effort PTA ghi khi mở phiên cloud, lấy theo phiên mở.

## Đang chờ chủ SP

- **Mockup v74** (`thiet-ke/v74/`, dựng `node thiet-ke/v74/dung.mjs <tệp ra>`) và **22 câu**, PTA đã đưa khuyến nghị (trong ngoặc); chủ SP có thể trả lời "theo khuyến nghị, trừ câu…":
  1 còn học kèm 1–1 không (chỉ chủ SP biết; phần SOS chờ câu này; còn thì giữ loại PA đổi tên "Học kèm 1–1", thôi thì 738 PA chạy nốt, GV tự chọn PA khác) · 2 bỏ trang riêng Hồ sơ MT, bấm "MT3" mở tại chỗ (có) · 3 hồ sơ vẫn bấm sửa một điểm (có) · 4 L R W chấm hết tuần trước thì tự mở tuần này (có) · 5 GV L R W hai chi nhánh chỉ thấy bài mình (có) · 6 chữ mẫu Kết quả PA, Mô tả Case (như mockup) · 7 PA đang chạy đổi sang một tháng (có) · 8 chuyển lớp thì GV cũ ghi bàn giao ngay (có) · 9 thiếu 0.5 để trống sẵn, không duyệt (có) · 10 GVCN bỏ kỹ năng máy tích thì Head duyệt chung một thẻ, bỏ hết thì đóng SOS (có) · 11 GVBM chờ GVCN khoảng 2 ngày (có) · 12 TVV gọi PH sau khi GVBM chọn PA (có) · 13 SOS hiện ở Đang theo dõi tới khi Case xong (có) · 14 một loại vi phạm, bỏ "Chỉ nhắc nhở" (có) · 15 "Không nâng" không lý do, không Head (có) · 16 lỗi nhẹ thôi tự thành việc gọi PH sau 3 ngày (có) · 17 đầu Hồ sơ HV Cách 1 hay 2 (Cách 1) · 18 khối việc tên "Công việc" (có) · 19 MT 4.1 không sinh SOS, không vào Báo cáo PH (đúng) · 20 việc tự tạo gắn HV tự điền người theo dõi, trừ việc TVV tạo cho mình (có) · 21 người theo dõi mới nhận tin "Có kết quả" (có) · 22 Danh sách học sinh ô tích, bảng lớp chỉ thông tin nền (để sau, vẽ riêng).
- L1–L7 và mục 11 của Đợt 30 (`2026-12-25-hv-lop-moi/ke-hoach.md`).
- Bài Speaking MT0 dời quá 30 ngày sau ngày lớp kết thúc: có còn là việc không (khuyến nghị: có), Đợt 34 phần 4.
- Đợt 33b, ba cách phiên code đã chọn, PTA khuyên giữ: kỳ 3 tuần do Quản trị đặt cũng gộp kỳ cuối · PA của GV chỉ bị kéo mốc theo PA khác thì không gộp · HV nghỉ rồi quay lại khi mốc PA đã qua thì mở ghi ngay, hạn đủ một kỳ từ ngày quay lại.
- Tám bài khoá lớp thường cũ (CP BE 70: 1, MB BE 115: 2, UB FOU 09: 5) xếp lần đầu sau ngày khoá mới bắt đầu nên không có trong Công việc: có cần chấm không.
- Hai Case nhầm sẵn từ trước 32e: 321, 1027. Head đổi tay.
- Chủ SP tự làm: danh sách sửa tay sau MT FIX (`viec-sua-tay-25-12.xlsx`), địa chỉ và SĐT ở Quản trị › Chi nhánh.

## Biết mà chưa làm

- Đợt 33c, lệch có từ trước giữa ô Theo dõi ở panel và tab Đang theo dõi: tin "Có kết quả" không tới người theo dõi mặc định · Xử lý vi phạm, Đã thực hiện: panel ghi Head, GVBM, GVCN mà tab không có · người giữ một bước SOS vẫn còn tên ở panel · GVBM lớp đích ở Chuyển lớp có ở panel, không ở tab · bỏ theo dõi cả tuyến thì panel vẫn ghi tên.
- Đợt 33a: dải "Của bạn · Quá hạn" ở trang Test của GV Speaking đếm mọi lớp, đề xuất chỉ đếm phần của mình, làm cùng khung v74 · `DESIGN.md` G11 còn "Học viên & Lớp" và "Tutor" · ảnh trong sổ tay còn tên trang cũ · DB demo cũ còn tài khoản Head tutor thì migrate dừng.
- Gõ "MT0" ở ô tìm không ra dòng Mock Test L R W (giữ như nay). Trên Linux `npm run check` in thiếu cuối log của `chayNhom`.
- Lệnh `tra-bai-ve-lop-cu` (Đợt 27) chưa ghi vào `TRIEN_KHAI.md`, chưa chạy ở đâu ngoài bản chép.
- Sửa PA kèm Điều chỉnh / Thay PA / Mini Test không có nút Hoàn tác. Hai lượt cùng thêm vào một việc BPXL, hoàn tác lượt trước rồi lượt sau thì hạn dừng ở hạn lượt trước.
- "Không có việc nào khớp bộ lọc" hiện ngay khi vừa xong việc (`DanhSachViec.tsx`).
- Nhập điểm cho lượt `final` chỉ có kỹ năng tổng hợp thì máy chủ trả lỗi 500.
- Công việc của GVCN đúng trần lượt đọc (D19-2d): thêm một câu là đỏ.
- Bố cục: Tuyến ở 1280 dòng đang làm hai dòng · tin tên Case dài ba dòng · Lịch Test lớp PET năm môn cột rộng hẹp · "1 / 4 buổi" có lúc ngắt dòng.
- Plugin `thiet-ke` có tệp chạy impeccable xuống dòng kiểu Windows nên `kiem.mjs` hỏng trên cloud.
- Bấm thử theo vai: chủ SP bỏ ở N446. Danh sách "Để bấm thử cuối" vẫn nằm trong tệp bàn giao từng đợt.

## Web đang dùng

Deploy 25/12 02:22, DB `pisatracking-261225`, main tới #3460. Vào main sau đó, chưa deploy, đều không migrate: #3463, #3466, #3468, #3472, #3476, #3479, #3481, #3482, #3489, #3491, #3497, #3505, #3507, #3508, #3509. CÓ migrate: #3496 (32b, bảng `bao_cao_ph_nguoi`), #3510 (33b), #3511 (33a). Không nhắc chủ SP deploy; chủ SP bảo thì đọc bộ nhớ `deploy`. Công tắc lùi `DOC_THANG=0`, `GHI_GOP=0`.

## Mẹo

- `plan.md` là LF và có đúng một `\r` lẻ phải giữ. `trang-thai.md` (tối đa 80 dòng), `so-tay.md`, `ban-giao-pta.md`, `cau-hoi-logic.md`, `DESIGN.md`, các `ke-hoach.md` cũ là CRLF: sửa bằng Python `open(..., newline='')`, `PYTHONUTF8=1`.
- Công cụ của phiên cũ ở `C:\Users\Admin\AppData\Local\Temp\claude\s\625171448961\scratchpad` (`<S>`), chép cái cần sang scratchpad của mình:
  - `mo-gop6.sh`: mở và gộp PR tài liệu, đổi `NH=`, `TIEU=`. `quet-ten2.py`: quét tên HV trong thư mục chính trước khi commit (tên giả ở `v74`, chữ "Xếp lịch" trùng ngẫu nhiên: bỏ qua).
  - `mt0/m.sqlite` (gốc), `mt0/do4.mjs`, `do5.mjs` (`xem | nguoi <i> <n>`), `so.mjs`, `final.py`: dựng lại ca MT0 và so 82 tài khoản trước / sau, dùng để rà 33e, 33d. **`mt0/node_modules` là đường nối tới thư mục chính: gỡ bằng `cmd /c rmdir`, không xoá đệ quy.**
  - `e32b/thu.mjs`: thử tay 32b. `man/xem.mjs <cuốn>:<trang>`: xem PDF bằng Chrome. `Mockup-gop-y-buoi-hop.html`: bản đã gửi chủ SP.
- Dữ liệu trong `<S>/bt`, `ht`, `e32`, `e32b`, `mt0` và `D:/Github/pisa-mig/mig.sqlite` là bản chép thật: không commit, không đưa lên cloud; `mig.sqlite` chỉ đọc.
- Tài khoản thử trên bản chép: Quản trị 6 · Head 35, 60, 64 · GĐCN 33, 40, 32, 23 · TVV 73, 68, 69, 74 · CX 72, 70 · BPXL 75, 79, 86 · Admin 56, 59, 65 · GVCN 11, 31, 44, 8, 21.
- Phiên cloud nhắn bằng `SendMessage` tới id `session_…` (id `task_…` không nhắn được); một chiều, không cất được từ đây.
- Mỗi lệnh dài có `timeout`; đầu ra ngắn; việc đo chia phần độc lập chạy song song, khoảng một phút. In cả `trang-thai.md` hay `plan.md` mà không cắt cột làm phiên mau đầy.
- Gộp PR (K24): `CLEAN` + đúng sha, kiểm MERGED rồi mới xoá nhánh. Commit và mô tả PR không có dòng ghi công. Không commit `docs/anh/`.
- Không push nhánh cục bộ `docs/pta-ban-giao-19-12`. Không đụng worktree `giao-dien-dong-bo`. Worktree cũ `hvl-ds-1-51756c`, `hvl-lop-c-5ca490`, `pr-d-ho-so-hv-dang-cho-b3a438` chưa dọn: so `cwd` mọi phiên trước khi xoá. Đừng xoá thư mục `hrana` trong scratchpad `468329327649`.
