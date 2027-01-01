# Bàn giao 83c · Chữ, tên môn, SOS, tutor, hướng dẫn, Hoàn tác (N601)

Nhánh `claude/dot-83c-chu-hoan-tac`, nền `5ea0221f8`. Chưa push, chưa mở PR. **Không có migrate.** Hai commit code: `b97da8897` (ý 1 đến 10), `5b7479b31` (ý 11). Phép kiểm: `server/src/tests/prDot83c.tests.ts`.

Ảnh tối, không commit: `C:/Users/Admin/AppData/Local/Temp/claude/s/489267919542/scratchpad/anh83c/truoc` và `.../anh83c/sau`. Ba ảnh `y11-*` bản trước chụp khi phông chưa nạp nên khác phông, chỉ so nội dung.

## Ý 1 đến 10

| Ý | Gốc | Cách sửa | Phép kiểm |
|---|---|---|---|
| 1 Tên môn Foundation | Case, khung tin Đổi GV, bảng Giáo viên không biết chương trình nên lấy tên chung | Case của lượt mang chương trình (cùng câu SQL). Đủ các chỗ kế hoạch nêu, thêm Tuyến và chuỗi chấm. GV chỉ dạy một chương trình thì tên của chương trình đó, dạy nhiều thì tên chung | D83c-1a đến 1d |
| 2 Nhãn S1, S2, S3 | Chuỗi viết tay "SOS n" | Nhãn rời ở mọi chỗ kế hoạch nêu, cột Tổng hợp, Excel Mock, Báo cáo, Bảng chi nhánh. Câu văn, chữ đọc màn hình giữ | D83c-2 |
| 3 Đang SOS | Danh sách không biết Case tạm, Case ẩn | Dòng ghi "n Case", không đỏ "Chưa mở Case", "Chưa có PA". Trên dữ liệu demo, "Chưa có PA" của Head từ 22 xuống 16. Tổng quan CX dùng chung số đó. Nhãn tạm đủ bốn kỹ năng ở vai BPXL vừa một hàng: cần 155 trên 159 px ở 1280, 159 trên 169 px ở 1440 | D83c-3a đến 3c |
| 4 Tutor | N472 | Bỏ khối đánh giá. Giữ loại PA, ô người dạy, dòng buổi. Lưu lại kết quả cũ thì đánh giá cũ gửi kèm đủ. Trang Họp bỏ đơn vị Tutor part-time, số đã ghi còn | D83c-4a, 4b |
| 5 "Môn học" | Ô ở năm màn tên "Kỹ năng học" | Một tên ở năm màn, mô tả việc và tin Cập nhật. Hẹn đã lưu với tên cũ vẫn được nhận ra là cùng một ô | D83c-5, 5b |
| 6 Câu báo Hoàn tác | Dùng câu của nút Lưu | `cauHoanTacTrung` ở ba màn | D83c-6 |
| 7 Hướng dẫn GV | Chữ cũ | `gv.ts`, bản Anh, sổ tay in. Không in PDF | D83c-7 |
| 8 Tiếng Anh | Thiếu số ít | "1 incident", "2 incidents"; bỏ câu không ai dùng | D83c-8 |
| 9 Tên môn có "/" "%" | | Đường chạy được, **không sửa** | D83c-9, 10 |
| 10 Đường cũ | | Gỡ `POST /tinh-hinh/:id/tra-loi`, `/tra-loi/hoan-tac`, `GET /admin/accounts/:id/xoa`. **Giữ** `/cham/lich-test/qua-han` (phép kiểm tốc độ gọi), `addCoordination` và `xemXoaTaiKhoan` (phép kiểm dùng dựng dữ liệu) | D83c-9, 10 |

## Ý 11: dựng ca trước

| Ca | Kết quả | Gốc và cách sửa |
|---|---|---|
| a Ngày thi | **Ra lỗi, đã sửa** | Bỏ ngày thi mà PA vẫn giữ mốc cũ. Nay không còn ngày thi, cũng chưa có MT cuối thì mốc về trống, việc "Nhập dự kiến thi" trở lại |
| b Học tiếp kèm đổi lớp | **Không tái hiện, không sửa** | Thử Học tiếp và Lộ trình mới, mỗi loại bốn cách ghép việc con (báo PH, meeting, GVCN). Việc chính SOS luôn còn mở sau Hoàn tác |
| c Huỷ quyết định chuyển lớp | **Ra lỗi ở "từ tuần sau", đã sửa** | "Ngay hôm nay" không có việc cho Admin (chỉ tin), huỷ được, không lỗi. Hẹn tuần: Admin đã xong, đang làm hoặc đã bình luận thì thẻ báo 409. Nay quyết định còn chờ và chưa ai sửa thì huỷ bằng đường Huỷ quyết định ở Chuyển lớp: việc Admin đã xong giữ nguyên, việc còn mở dừng. Hoàn tác huỷ trả đúng |
| d Hoàn tác Quay lại học | **Không tái hiện, không sửa** | Tạm dừng, Quay lại học, Hoàn tác: người giữ Case không có tin "vào Thùng rác" |
| e Đổi chương trình lớp | **Ra lỗi, đã sửa** | Hoàn tác chỉ gửi lại chương trình cũ, GV các môn bị gỡ không về. Nay mở lại đúng dòng phân công vừa kết thúc. Môn đã có người khác đứng, GV đã nghỉ thì để nguyên |
| f Hẹn đổi qua lại | **Ra lỗi, đã sửa** | Đang hẹn sang lớp khác, đổi thành giữ lớp, GVCN và BPXL đã đọc tin, rồi Hoàn tác: vừa có "Việc mới" vừa có "Dừng hẳn". Chỗ gộp tin ở `viecHen.ts` chưa tính Bàn giao, Nhận thông tin. Nay một tin, cả lúc đổi hẹn lẫn lúc Hoàn tác |
| g Esc ở khung Tổng kết | **Ra lỗi, đã sửa** | Nút Hoàn tác biến mất thì con trỏ về trang, Esc đóng cả khung. Nay Esc đóng hộp trên cùng trước |
| h Chấm bù ở Phân tích › SOS | **Ra lỗi, đã sửa** | Bảng phía sau không tải lại. Nay tải lại sau khi lưu |
| i Bấm "Công việc" khi đang gõ | **Ra lỗi, đã sửa** | Cùng trang nên bộ chặn cho qua. Nay hỏi "Bỏ chữ đang gõ?". "+ Task" không mất chữ nên không hỏi |

g, h, i bấm trên trình duyệt, trước và sau, chưa có phép kiểm tự động. a đến f có phép kiểm D83c-11a đến 11f; a, c, e, f đỏ trên bản cũ.

## Cần PTA quyết

1. **11a.** Đợt 71a từng ghi ý này là "đổi luật, chờ PTA". Đợt này làm theo luật sẵn có OV-13a (mốc "đến lúc thi" luôn theo mốc hiện tại). Nếu không đồng ý, bỏ lời gọi `boMocHetNgayThi` ở `fasttrack/cycles.ts` và D83c-11a.
2. **Ý 5 ngược Đợt 63a-10** (lúc đó chốt tên "Kỹ năng học"). Đã theo kế hoạch 83c.
3. **Trang Họp đơn vị đang tắt** (`HOP_DON_VI_BAT = false`), nên phần đó của ý 4 chưa ai thấy.

## Ngoài phạm vi, chưa sửa

- `prDot61f` D61-82 **đỏ sẵn trên `5ea0221f8`**: dòng trả về có thêm `kyNang`, kỳ vọng cũ chưa có. Cần sửa kỳ vọng trước khi chạy check đầy đủ.
- `/meeting/tutor-rollup`: web không gọi, chỉ script đo gọi.
- Hộp hỏi ở 11i có nút "Bỏ chữ, sang việc khác": chữ của hộp dùng chung, chưa khít với bấm menu.

## Câu M (K19)

| Mã | Trả lời | Phép kiểm |
|---|---|---|
| A4 | Không sinh thêm việc; việc "Nhập dự kiến thi" trở lại đúng một | D83c-11a |
| E5, G3 | Hoàn tác trả đủ phân công, mốc PA, quyết định chuyển lớp; không xoá phần Admin đã làm | D83c-11a, 11c, 11e |
| F3 | Không đổi quyền. Huỷ ở thẻ vẫn qua kiểm quyền của đường Chuyển lớp | D83c-11c |
| H1 | "Chưa có PA" ở danh sách bằng Tổng quan CX | D83c-3b |

## Tốc độ

Đo trên bản chép `mig.sqlite` (số câu trước → sau; ms là một lượt đo, chỉ để tham khảo):

| Đường | Câu | ms |
|---|---|---|
| `/my-work` Head · GVCN · CX | 61 → 61 · 49 → 49 · 19 → 19 | 187 → 198 · 99 → 94 · 31 → 40 |
| Tổng quan Head · CX | 62 → 62 · 24 → 24 | 404 → 314 · 257 → 219 |
| Danh sách học sinh Head, kèm SOS | 73 → 74 | 338 → 307 |
| Danh sách học sinh Head, thẻ Đang SOS | 26 → 27 | 143 → 160 |

Câu thêm ở danh sách chỉ chạy khi có HV đang SOS không có Case hiện. Chấm bù ở Phân tích › SOS thêm một request tải lại sau khi lưu. Mở màn không thêm request.

## Đã kiểm

- Typecheck 0; mười `kiem-*` đạt; `tocDo` EXIT 0.
- Phép kiểm liên quan: chuỗi 919 xanh; các tệp còn lại xanh, trừ D61-82 nói trên. D62i đỏ vì đổi tên ô, đã sửa kỳ vọng, chạy lại xanh.
- Máy kiểm giao diện: 18 "phải sửa", bằng đúng bản cũ, không thêm chỗ mới.
- **Chưa chạy** `npm run check` đầy đủ. KHÔNG KIỂM ĐƯỢC: `kiem-chong-cat`, `kiem-o-soan`, `kiem-t8-cong-viec`, `kiem-tran-chu` (máy không có `playwright`).

## Để bấm thử cuối

- Head: duyệt đề xuất chuyển lớp từ tuần sau, Admin bấm xong việc, Head Huỷ quyết định rồi Hoàn tác.
- Head: đổi chương trình một lớp có GV từng môn rồi Hoàn tác, xem lại Phân công GV.
- Head: hẹn Học tiếp sang lớp khác, đổi thành giữ lớp, Hoàn tác; xem chuông GVCN và BPXL.
- GV: mở Kết quả PA "Kèm 1-1 với GV" cũ có đánh giá, sửa nội dung, lưu.
- GV Foundation: khối Case, Bạn cần làm, khung tin Đổi GV ghi G+V, P.
