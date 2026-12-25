# Kế hoạch làm năm cuốn MANUAL (N466)

Khung đã duyệt: `thiet-ke.md` cùng thư mục, làm đúng khung đó. Một phiên cloud, nhánh `claude/manual-pdf`. Opus 5.6 · high (phương án B Sonnet 5.6 · high). Chỉ tài liệu, không sửa mã web, không migrate.

## 1. Dựng đúng bản web
1. Nhánh tài liệu cắt từ `origin/main`. Web để chụp và để đối chiếu nằm ở worktree thứ hai, đúng commit `4cf93f54b` (web thật, deploy 25/12 02:22): `git worktree add --detach .claude/worktrees/web-deploy 4cf93f54b`, `npm ci`.
2. Dữ liệu giả: ở worktree đó, `PISA_DB=<thư mục tạm>/demo.sqlite npm run seed`, rồi chạy máy chủ và web với cùng `PISA_DB`. Tài khoản, đường demo: `DEMO.md`. Không dùng dữ liệu thật, không đọc `.env`.
3. Mọi câu hỏi "web làm thế nào" trả lời bằng mã hoặc màn ở `4cf93f54b`, không bằng main. Khác nhau giữa hai bản: `git log --oneline 4cf93f54b..origin/main`.

## 2. Bảng sự thật (làm trước khi viết chữ)
Tệp `docs/superpowers/specs/2026-12-25-manual/bang-su-that.md`: mỗi việc của mỗi vai một dòng: tên trên web · khi nào có · nút phải bấm (chữ đúng trên màn) · xong khi · hạn mặc định · ai làm tiếp · hoàn tác · chỗ trong mã.
- Danh sách việc lấy từ `shared/huongDan/*.ts` tại `4cf93f54b`, từng dòng kiểm lại bằng mã và màn, vì nút "?" có chỗ lệch (`grep -n "soát sổ tay MANUALS" plan.md`; N317).
- Luật: `grep -n "^| N301 \|^| N325 \|^| N384 \|^| N386 \|^| N434 \|^| N140 " plan.md`. Dòng ghi "SỬA" thì đọc luật mới hơn. Luật và web khác nhau: viết theo web đang chạy, ghi chỗ khác vào báo cáo.

## 3. Trang Dễ nhầm
Bản nháp chủ SP đã xem; kiểm từng ô với mã, sai thì sửa và báo:

| | Là gì | Ai làm tiếp |
|---|---|---|
| Nhắc nhở | GV ghi lỗi nhẹ | Chờ 3 ngày để gộp, rồi TVV trao đổi với PH |
| Vi phạm | GV ghi lỗi cần xem xét | GVCN ghi nhận hoặc xử lý trong 3 ngày |
| Xử lý | GVCN chọn bậc cho vi phạm | TVV báo PH; không phải nâng 1 bậc thì Head duyệt trước |
| Tình hình | TVV hoặc Head hỏi HV học thế nào | GVCN trả lời |
| SOS | Kết quả Mock Test đưa HV lên SOS | GVCN mở tuyến, rồi TVV, BPXL, GĐCN/CX cùng làm |

Phải trả lời được:
- Nhắc nhở và vi phạm chọn khi nào; ghi nhầm loại thì sửa ở đâu.
- "Chỉ ghi nhận" khác "Xử lý" ở đâu; ghi nhận rồi thì vi phạm nằm chỗ nào.
- Vi phạm ghi thêm khi lần xử lý trước chưa xong thì đi đâu; tối đa 8.
- Tình hình có hai chiều: TVV / Head hỏi GVCN, và GV chủ động gửi TVV.
- SOS, Case và PA khác nhau thế nào; SOS không phải vi phạm.
- "Trao đổi với PH" của TVV đến từ những nguồn nào, nhìn đâu để biết.
Năm khái niệm giống nhau ở mọi cuốn; tình huống viết từ phía vai của cuốn đó. Vai không làm việc đó vẫn có bảng, ghi "bạn thấy gì".

## 4. Viết và dàn trang
- Dùng lại `docs/cam-nang/cam-nang.css` và cách in PDF trong `sinh.mjs`; được viết lại `sinh.mjs`. Nội dung manual là chữ viết riêng, không đổ thẳng từ nút "?".
- Gọi skill `thiet-ke` (có tiền tố trên cloud) trước khi dàn trang; khung nội dung đã duyệt nên không dừng chờ duyệt lại. Phông Be Vietnam Pro, chữ số Inter, màu của app; A4 dọc.
- Ảnh cắt vừa đủ vùng thao tác, chữ trong ảnh đọc được khi in A4; số trên ảnh khớp số bước.
- Chữ theo K6: "HV", "việc chính", nút viết đúng như trên màn, in đậm. Mỗi bước một câu. Không ghi "mới", "sắp có".
- Bìa nhỏ ở đầu trang 1: tên cuốn, vai, "Theo web ngày 25/12/2026". Không bìa riêng.
- Số việc không ít hơn bản 18/12, trừ việc web đã bỏ (liệt kê). Số từ khoảng một nửa bản đang có trong kho: GV ~2.700, HEAD ~2.700, TVV ~2.300, BPXL ~1.300, CÔNG VIỆC CHUNG ~1.300; đó là hướng, không cắt mất việc để đạt số.

## 5. Tự kiểm trước khi báo xong
1. Bấm lại từng việc trên web `4cf93f54b` đúng theo chữ trong manual; bước nào không làm được thì sửa. Ghi kết quả vào `bang-su-that.md`.
2. Kịch bản nhỏ: mọi chữ in đậm là tên nút / tab phải có trong mã web tại `4cf93f54b`.
3. Mở từng trang PDF thành ảnh và nhìn: không chữ tràn, ảnh mờ, tiêu đề mồ côi cuối trang, trang gần trống.
4. Quét: không tên HV thật, không thứ chỉ có sau `4cf93f54b` (N450, N451, bỏ trang Hành trình, Admin đổi GV, nút + Task mới, ngày sinh dưới tên, gửi gộp lần lưu).

## 6. Giao
- PDF đúng tên ở `docs/cam-nang/`: `MANUAL - GV.pdf`, `MANUAL - HEAD.pdf`, `MANUAL - TVV.pdf`, `MANUAL - BPXL.pdf`, `MANUAL - CÔNG VIỆC CHUNG.pdf`; kèm HTML nguồn, ảnh, `sinh.mjs`. Bỏ năm cuốn `So-tay-*` và ảnh không còn dùng.
- Mở PR vào main, mô tả: số trang, số từ trước và sau, việc đã bỏ, chỗ web khác luật, chỗ nút "?" sai. Không tự gộp.
- Commit và PR không có dòng ghi công. Lưu lên nhánh sau mỗi cuốn, thứ tự: GV, TVV, HEAD, BPXL, CÔNG VIỆC CHUNG.
- PTA rà, đưa chủ SP, chép PDF về thư mục MANUALS.

**Tốc độ + compute:** không đụng web.
