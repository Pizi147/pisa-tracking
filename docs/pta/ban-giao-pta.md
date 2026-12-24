# Bàn giao PTA Plan · 24/12/2026, 21:45

Đọc sau `CLAUDE.md` và `docs/pta/trang-thai.md`. Quy trình bàn giao: sổ tay F21. Phiên cũ: `local_24a4eb1d-4b5b-420f-8e8a-d47452337b41` (nén 147 lần). Nhánh hoặc PR ghi ở đây có thể đã đi tiếp: xem `git log origin/main -5` và `gh pr list --state all --limit 10` trước.

Số kế tiếp: luật **N453** · mockup **v73** · **Đợt 31** · sổ tay **F23**.

## Lời mở phiên (dán cho phiên mới)

```
Bạn là PTA Plan, phiên planning mới của PISA Tracking (Opus 5.6 · high), nhận việc từ phiên local_24a4eb1d-4b5b-420f-8e8a-d47452337b41. Tôi là Phong Đỗ, chủ SP, không biết code.

Làm theo thứ tự:
1. Đặt tên phiên này là "PTA Plan" và ghim nó.
2. Đọc CLAUDE.md, docs/pta/trang-thai.md, docs/pta/ban-giao-pta.md, rồi sổ tay F18 đến F21 trong docs/pta/so-tay.md.
3. Xem git status, git log origin/main -5, gh pr list. Tệp và git khác nhau thì tin git.
4. Nhắn phiên cũ "đã nhận" kèm các việc đang dở, để phiên cũ báo các phiên con quy về bạn. Phiên cũ báo xong thì bỏ ghim và cất phiên cũ.
5. Làm tiếp mục "Việc dở" trong ban-giao-pta.md, từ trên xuống.

Giữ nguyên: trả lời tiếng Việt đơn giản, ngắn, theo cái thấy trên màn. Không deploy, không nhắc deploy, không chạm dữ liệu thật, không đọc .env. PR code chỉ gộp khi tôi duyệt, trừ phần tôi đã chọn trong đề xuất N439. PR tài liệu bạn tự gộp. Tôi nhắc gì thì ghi plan.md ngay trong lượt. Kế hoạch viết đủ trước, chia việc nhỏ, ưu tiên cloud. Không đụng nhóm LMS - Phong và phiên "Lập kế hoạch gói T3". Phiên planning không tự cất, trừ khi bàn giao theo F21.
```

## Việc dở, theo thứ tự

1. **N434 · GVCN chọn bước phối hợp SOS: XONG, vào main 24/12 22:50 (#3447, `32d32d405`).** Check EXIT 0, 9.237 phép. PTA thử trên bản chép: 21/21 thao tác đạt; qua Turso giả Mở tuyến rồi Hoàn tác 6/6 trả đúng từng dòng.
2. **N438 · Ảnh đại diện: XONG, vào main 24/12 23:55 (#3450, `67daa01de`).** Check EXIT 0, 9.243 phép. Chỗ chưa bấm được ở `ban-giao-avatar.md` mục "Để bấm thử cuối".
3. **N439 · Đợt 29 check nhanh: XONG, vào main 24/12 23:25 (#3449, `82e4fb787`).** 9.242 phép, không mất phép nào. Một máy không nhanh hơn (khoảng 10 phút); chia hai máy còn 6 phút. Còn nợ: đo trên cloud rồi ghi lại bảng giờ.
4. **N437 · Đợt 28 giảm compute:** **25/12 00:50:** 28c vào main (#3453, `cb8c73b90`). 28a vào main 00:55 (#3456, `7cc2af587`), PTA so trên bản chép thật khớp cách cũ. 28b chạy trên nền 28a, hai phiên: `local_f5f0bcc0-d325-4859-953a-5e82867b37e3` (Việc 3, 4, 5a) và `local_9ad29dc4-90eb-45ad-a3cb-2d468d1d845f` (5b đến 5e); PTA ghép, check một lần, một PR. Trước đó: **25/12 00:20:** 28a đã rà, bốn điểm nhẹ gửi phiên đó sửa, đợi 28c vào main rồi mới gộp main và check. 28c (PR #3453) đã rà, đạt, đang check bản ghép với main `acbddcdf7`. chủ SP cho chạy (N441). 28a chạy trên máy từ 22:40 (N442), phiên `local_ec150f63-baca-477a-87a3-a1157b19ab6c`, Opus 5.6, high; kế hoạch ghi nhánh `claude/dot-28a-luu-gop`. 28c chạy trên máy từ 23:20, phiên `local_02c76ee5-eacf-44dc-950b-756f1e7f109e`, Opus 5.6, medium. 28b giao khi 28a vào main (lời giao cuối kế hoạch; app không cho mở phiên thì dùng agent phụ có worktree). PTA tự rà, tự gộp (N444).
5. **N442 · Thứ tự khi chủ SP đi vắng:** N434 → 28a, Đợt 29 → ảnh đại diện, 28b, 28c → ~~bấm thử chung (N399)~~ **bỏ, N446** → đợi chủ SP về deploy. MT FIX chạy thử ngay từ 24/12 gần nửa đêm (N445), chạy lại một lượt khi 28a, 28b, 28c đã vào main. Lượt thử đầu đạt cả hai chi nhánh. Hai chỗ nó tìm ra **đã vào main 25/12 00:12 (#3452, `acbddcdf7`)**, trước ở nhánh `claude/sos-khong-tu-xong`: việc chính SOS tự khép khi bước cũ rút trước lúc bước mới có việc, và `suaLichMt.ts` chưa nạp thẳng cấu hình Case & SOS. **Chạy lại trên `7cc2af587`: đạt** (Monbay 205 HV, Uông Bí 97 HV, lần hai 0 thay đổi, bước lùi bằng thay tệp trả đúng; 31 + 43 dòng cần người xem). Chủ SP: "Đợi 28b" (N447). 28b vào main thì nhắn phiên MT FIX chạy lượt ngắn. Lúc deploy: bản sao lưu mới, xem trước lại, đưa chủ SP chỗ khác bảng đã duyệt rồi mới ghi.
6. **Bấm thử theo vai (N399):** một lượt chung khi mọi đợt trên đã vào main. Danh sách `docs/superpowers/specs/2026-12-24-bam-thu-cuoi/danh-sach.md`.

## Phiên con

| Phiên | Id | Đang ở đâu |
|---|---|---|
| N434 | cloud `session_01RTBZa1MUwSxUvtTB7kTVnZ` | xong, đã vào main, chỉ còn cất |
| cloud-check | cloud `session_01RTBZa5tGD1zbzZJPhLmVYM` | chỉ chạy kiểm. Từ 21:29 đang đo giờ từng bước của check ở `783c48044` (cho N439), chưa đọc được kết quả |
| MT FIX | `local_2ed7ca3b-68cd-4991-8c44-26a89a637d02` | rảnh, giữ lại, hẹn chạy thử trước deploy. Dùng chung thư mục chính |

Các phiên cloud Bố cục A, B · Đợt 26, 27 · Hạng mục · Bảng SOS · Hạn BPXL · 25a, c, d đã xong; chủ SP tự cất trong app vì PTA không cất được phiên cloud.

## Đang chờ chủ SP

Ba mục N437, N438, N439 đã duyệt (N441). Bốn chỗ của 25b, chủ SP không nói thì giữ như nay: chuyển từng HV thì người Trao đổi với PH nhận mỗi HV một tin · Bàn giao mỗi lớp một dòng, lấy hạn sớm nhất · GV sắp nhận mở lớp từ tin · đã đọc "Sắp nhận" rồi huỷ thì không có tin huỷ.

Chủ SP tự làm: địa chỉ và SĐT ở Quản trị › Chi nhánh; hồ sơ năm HV trước khi chạy lệnh lịch MT (Monbay dòng 216; Uông Bí dòng 29, 72, 162, 166).

## Biết mà chưa làm

- Lệnh `tra-bai-ve-lop-cu` (Đợt 27) chưa ghi vào `TRIEN_KHAI.md`, chưa chạy ở đâu ngoài bản chép.
- Sửa PA kèm Điều chỉnh / Thay PA / Mini Test không có nút Hoàn tác. Hai lượt cùng thêm vào một việc BPXL, hoàn tác lượt trước rồi lượt sau thì hạn dừng ở hạn lượt trước.
- "Không có việc nào khớp bộ lọc" hiện ngay khi vừa xong việc (`DanhSachViec.tsx:322`).
- Nhập điểm cho lượt `final` chỉ có kỹ năng tổng hợp thì máy chủ trả lỗi 500.
- Công việc của GVCN đúng trần lượt đọc (D19-2d): thêm một câu là đỏ.
- Bố cục: Tuyến ở 1280 dòng đang làm hai dòng · tin tên Case dài ba dòng · Lịch Test lớp PET năm môn cột rộng hẹp · "1 / 4 buổi" có lúc ngắt dòng.
- Plugin `thiet-ke` có tệp chạy impeccable xuống dòng kiểu Windows nên `kiem.mjs` hỏng trên cloud.
- Tên HV thật cũ còn trong kho, chưa báo chủ SP: `plan.md` (dòng "ảnh CP FT 131"; N242), `docs/superpowers/specs/2026-12-10-sau-deploy/de-bai.md`, `ket-qua-n184.md`, hai mockup `thiet-ke/mockup-hk2-2026-10-07.html`, `mockup-khung-cuon-chu-cat-2026-10-06.html`, chú thích PR-20b trong `XacNhanXuLyPanel.tsx`.

## Trước lần deploy tới (không nhắc chủ SP)

**ĐÃ DEPLOY 25/12 02:22**, DB `pisatracking-261225`, main tới #3460 (`grep -n "ĐÃ DEPLOY 25/12" plan.md`). Chưa có 28b: gộp xong thì đợi chủ SP bảo, chỉ cần `git pull`, `npm install`, `netlify deploy --build --prod`, không migrate, không đổi database. Chủ SP đã xem web sau deploy: "ổn hết". **MT FIX giữ nguyên, không cất (chủ SP 25/12 02:30)**; phiên đó đang lập danh sách chỗ phải sửa tay trên web, không gồm điền điểm. Công tắc lùi `DOC_THANG=0`, `GHI_GOP=0`.

**Sau deploy 25/12, đã vào main, CHƯA deploy:** N450 (#3463: mở Học thuật của HV học vài kỹ năng, nút Xử lý cho vi phạm ở Lịch sử) · N451 (#3466, `7c7707a91`: đã ghi nhận quá 15 ngày vào Lịch sử, nhãn "Quá cũ"; check EXIT 0, 9.285 phép; PTA mở thử form Xử lý, việc Trao đổi với PH, panel Lần xử lý bị trả lại trên bản chép). Cả hai không migrate; chủ SP bảo chưa vội deploy. **Đang chạy đêm 25/12 (N452, Đợt 30):** tám phiên hvl-… vẽ mockup, nhánh chung `mockup/hv-lop-v72`; việc, giờ mốc, câu chờ chủ SP ở `docs/superpowers/specs/2026-12-25-hv-lop-moi/ke-hoach.md`. **28b:** hai nửa xong (`68e9e775a`, `b422a3817`), một phiên cloud ghép vào `claude/dot-28b-ghep`; PTA so trên bản chép thật ở máy rồi mới gộp.

**MT FIX, lịch sử MT:** 111 MT có dòng "Sửa theo DSHS" ghi tuần khác tuần thi đang hiện. Phiên MT FIX đếm và soi: dòng đó ghi tuần gốc, đúng DSHS; tuần thi giữ do dời tay hoặc đã có điểm. Không phải ghi hụt, nhưng người mở lịch sử có thể hiểu nhầm.

## Mẹo

- `plan.md` là LF và có đúng một `\r` lẻ phải giữ. `trang-thai.md` (tối đa 80 dòng), `so-tay.md`, `ban-giao-pta.md`, `cau-hoi-logic.md`, `DESIGN.md`, các `ke-hoach.md` 24/12 là CRLF: sửa bằng Python `open(..., newline='')`.
- Công cụ của phiên cũ ở `C:\Users\Admin\AppData\Local\Temp\claude\s\674320307917\scratchpad`, chép sang scratchpad của mình trước khi dùng: `mo-29.sh` (mở và gộp PR tài liệu, đổi `NH=`, `TIEU=`) · `quet-ten2.py` (quét tên HV sau `git add`) · `bt/may2.mjs` (chạy một bản web trên bản chép) · `bt/goc.sqlite` (bản chép thật đã migrate 24/12) · `bt/av/` (dữ liệu mẫu, tên giả, chụp mockup được) · `pw/` (Playwright, `channel: 'msedge'`).
- Ảnh và dữ liệu trong `bt/` lấy từ bản chép thật, trừ `bt/av/`: không commit, không đưa lên cloud.
- Tài khoản thử trên bản chép: Quản trị 6 · Head 35, 60, 64 · GĐCN 33, 40, 32, 23 · TVV 73, 68, 69, 74 · CX 72, 70 · BPXL 75, 79, 86 · Admin 56, 59, 65 · GVCN 11, 31, 44, 8, 21.
- Giao check cho cloud-check: đúng sha, `npm ci`, `npm i --no-save --ignore-scripts @sqld/linux-x64`, `npm run check`, báo mã thoát thật, số phép, từng `kiem-*`; không sửa, không đẩy, không mở PR.
- Phiên cloud nhắn bằng `SendMessage` tới id `session_…`; không cất được từ đây.
- Mỗi lệnh dài có `timeout`; đầu ra ngắn. Không đọc cả `trang-thai.md` hay `plan.md` mà không cắt cột: in dài làm phiên mau đầy.
- Gộp PR (K24): `CLEAN` + đúng sha, kiểm MERGED rồi mới xoá nhánh; gộp xong kiểm phiên còn ghim không.
- Commit và mô tả PR không có dòng ghi công. Không commit `docs/anh/`. Không push nhánh cục bộ `docs/pta-ban-giao-19-12` (lịch sử có tên thật HV). Không đụng worktree `giao-dien-dong-bo`, `ra-h`, `skill-unslop`.
- Đừng xoá thư mục `hrana` trong scratchpad `468329327649`.
