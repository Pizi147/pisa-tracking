# Bàn giao PTA Plan · 24/12/2026, 21:45

Đọc sau `CLAUDE.md` và `docs/pta/trang-thai.md`. Quy trình bàn giao: sổ tay F21. Phiên cũ: `local_24a4eb1d-4b5b-420f-8e8a-d47452337b41` (nén 147 lần). Nhánh hoặc PR ghi ở đây có thể đã đi tiếp: xem `git log origin/main -5` và `gh pr list --state all --limit 10` trước.

Số kế tiếp: luật **N441** · mockup **v72** · **Đợt 29** · sổ tay **F22**.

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

1. **N434 · GVCN chọn bước phối hợp SOS** (cloud `session_01RTBZa1MUwSxUvtTB7kTVnZ`, nhánh `claude/chon-buoc-sos`, đầu nhánh `838a752d2` lúc 22:05, chưa có PR). Đã rà `/code-review high` hai lượt ở `a3fda3dcb`, thử 21/21 đạt trên bản chép, tuyến đang mở không đổi dòng nào, panel và thẻ Chờ duyệt khớp khung v70. Hai lỗi đã gửi phiên N434 lúc 22:02, chờ sửa: lượt chưa chọn bước bị MT mới thay thì kẹt hẳn (`phoiHop.ts` `chanChon`); bước Trao đổi với PH đang chờ duyệt bỏ thì kẹt khi MT mới thay (`shared/domain/sos.ts` `boTheoThe` thiếu `system_thay_mt`). 14 mục "Chờ PTA" đã trả lời: nhận hết, mục 9 đổi bản tiếng Anh nếu khoá không dùng chung. Có PR thì: đọc phần sửa, chạy lại `bt/n434-thu/ket.mjs` và `ket2.mjs` trên bản chép, gửi ảnh, chủ SP duyệt mới gộp. Chủ SP muốn kịp đêm 24/12; quá 23h chưa có PR, hoặc lỗi ở duyệt / Hoàn tác, thì để bản sau.
2. **N438 · Ảnh đại diện:** khung v71 DUYỆT 24/12 (N441). Kế hoạch code `docs/superpowers/specs/2026-12-24-avatar/ke-hoach.md`; giao cloud ngay khi N434 vào main (Opus 5.6, high), lời giao ở cuối kế hoạch.
3. **N439 · Làm nhanh hơn:** chủ SP chọn theo khuyến nghị (N441), luật đã đổi. Đợt 29 check nhanh: `docs/superpowers/specs/2026-12-24-tang-toc/ke-hoach.md`, giao cloud 24/12 tối (Opus 5.6, medium), nhánh `claude/dot-29-check-nhanh`.
4. **N437 · Đợt 28 giảm compute:** chủ SP cho chạy (N441). 28a giao cloud 24/12 tối (Opus 5.6, high), nhánh `claude/dot-28a-luu-gop`. 28b giao khi N434 và 28a vào main; 28c cùng lúc 28b. Không hỏi lại chủ SP.
5. **Bấm thử theo vai (N399):** một lượt chung khi mọi đợt trên đã vào main. Danh sách `docs/superpowers/specs/2026-12-24-bam-thu-cuoi/danh-sach.md`.

## Phiên con

| Phiên | Id | Đang ở đâu |
|---|---|---|
| N434 | cloud `session_01RTBZa1MUwSxUvtTB7kTVnZ` | đang sửa hai lỗi, xem Việc dở 1 |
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

Danh sách migrate ở `trang-thai.md` dòng 5. Đợt 14 thêm `prDot14`; lệnh sửa lịch MT chạy sau migrate, chép bản để dành trước; Đợt 15 cần `MAIL_USER`, `MAIL_APP_PASSWORD` do chủ SP đặt; `npm install` ở thư mục chính (thiếu `nodemailer`); công tắc lùi `DOC_THANG=0`, `GHI_GOP=0`. Lệnh lịch MT Monbay + Uông Bí: diễn tập lại trên main mới, nêu lại danh sách Hải Dương và hỏi một lần (N330 ④).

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
