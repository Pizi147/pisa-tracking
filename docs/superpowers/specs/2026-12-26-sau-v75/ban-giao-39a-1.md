# Bàn giao phần 39a-1: cây hạng mục, link cũ, hướng dẫn

Nhánh `claude/dot-39a-1-cay`, tách từ `origin/main` 2f99dd0, đã gộp `origin/main` 53094ac (có Đợt 47a). Đặc tả: `39a-cong-viec.md` Việc 1, 2. Luật: `plan.md` N495 ⑫, N500, N506; sổ tay B17–B22, D21.

## Thao tác TRƯỚC → SAU
| Chỗ | Trước | Sau |
|---|---|---|
| Cột trái Công việc | năm mục: Chấm bài · Case & phương án · Ý thức & phối hợp · Hồ sơ · Vận hành | bốn mục: Học thuật · Ý thức & PH · Hồ sơ & lộ trình · Vận hành. Số Học thuật = số Chấm bài cũ + số nhóm Case cũ + SOS, tình hình, kỳ vọng chuyển sang |
| Đầu mục trong Học thuật | Mock Test, Progress / Final, Checkpoint là ba mục ở Chấm bài | một mục Chấm Test, đứng đầu; rồi Speaking chung, Nhận Case, Mô tả Case, Phương án, Kết quả PA, Phối hợp SOS, Tình hình học tập, Xét kỳ vọng sau lên FT, Khác |
| Ý thức & PH | có Phối hợp SOS, tình hình | còn Vi phạm, Trao đổi với PH, Khác |
| Hồ sơ & lộ trình | có Xét kỳ vọng sau lên FT | mục này sang Học thuật |
| Chip ở "Lớp của tôi", khối lớp | Nhập điểm đếm bài, mục khác đếm việc | chip theo bốn hạng mục, mọi chip đếm việc |
| Khối Ý thức của lớp | theo tab | lọc theo mục, đúng tập cũ (vẫn có Phối hợp SOS, tình hình) |
| Hồ sơ GV, Admin xem | tab Chấm bài | lọc từng dòng chấm trước khi đếm; không lộ Case, SOS |
| Phân tích › Bảng vận hành, Excel | năm cột nhóm | bốn cột nhóm; tổng mỗi người không đổi |
| Tạo việc, Quản trị › Hạng mục | năm hạng mục lớn | bốn; việc tay lưu `mock`, `pf`, `cp`, `khac-cham` đọc thành Chấm Test, Khác, vẫn sửa và lưu được |
| Link cũ `?nhom=cham-diem`, `mock`, `phoi-hop`, `ky-vong`… | mở đúng tab | mở Học thuật |
| Link mở riêng việc chấm ("bài quá hạn nhập điểm" ở Tổng quan) | `nhom=cham-diem` | `loai=score`, chỉ ra việc chấm |

Không bỏ nút hay thao tác nào. Bố cục giữ nguyên nên không có `khop-khac.md` riêng; bảng trên thay cho phần đó.
Quyền không đổi: `phamViXemViec() === 'cham-diem'` và quyền sửa Case giữ nghĩa cũ (qua `laViecHocThuat`, `laViecCham`). Không migrate.

## Lỗi gặp trong lúc làm, đã sửa
Phân tích › Bảng vận hành sập vì lấy cột theo số thứ tự khi còn năm nhóm: đổi sang lấy theo khoá, có phép kiểm đỏ trước.

## Gộp với Đợt 47a
N500 đã bỏ việc "Nhập điểm MT cũ", nên mục "MT cũ" trong đặc tả 39a (11 mục Học thuật) không còn: Học thuật có **10** mục.

## [XM] cho PTA
1. Việc tay cũ lưu `khac-cham` nay là Học thuật › Khác, nên Admin không còn thấy nó ở hồ sơ GV (hẹp hơn trước, không nới quyền).
2. Việc chấm không có tuần thi: Mock và Progress / Final cùng lớp nay chung một dòng gộp. Hiếm gặp.
3. Tên ngắn "Xếp lịch họp" nay áp cho cả Học thuật để BPXL giữ chữ đang quen. 39a-2 cần giữ.
4. Ngoài phiếu: cột Điểm ở Tổng quan của Admin mở `loai=score`.
5. Trong danh sách, đề mục vẫn là "Speaking chấm chung"; phiếu giao 39a-2 đổi thành "Speaking chung". Hướng dẫn đã ghi tên mới.
6. Ở Mọi việc, dòng MT ghi "Chấm Test MT1" còn Progress / Final không có chữ "Chấm Test" (luật N337 cũ). Để 39a-3.
7. Tên ngắn "Tình hình học" vẫn hiện dưới mục "Tình hình học tập". Để 39a-3.
8. Bấm dòng việc ở hồ sơ GV mở Công việc ở Học thuật; Admin rơi về Mọi việc như trước.
9. `docs/cam-nang/**` còn khoảng 25 chỗ dùng tên cũ. Để đợt cập nhật cẩm nang.
10. Nút Xuất Excel ở Bảng vận hành tràn mép khi rộng 1280: đã có sẵn trên main, không sửa ở đây.
11. Phiên không có skill `thiet-ke`. Không có màn mới, không đổi bố cục, nên chỉ so ảnh với khung và chạy các bước `kiem-*`.

## Đã xem trên app
Dữ liệu mẫu, 1440 và 1280, sáng và tối: Công việc của GVCN, Head, BPXL, TVV, Admin; Bảng vận hành. Xem thêm một kiểu sáng 1440 và một kiểu tối 1280: hồ sơ lớp và tab Ý thức, hồ sơ GV, Hướng dẫn, Hạng mục. Lưu trữ, link cũ và link `loai=score` chỉ xem 1440 sáng. Đã bấm chip lớp, cột trái, nút "?". Không lỗi console. Ảnh ở máy cloud của phiên, không commit.

## Tốc độ
Dữ liệu mẫu, trước khi gộp main, 1.114 cặp vai × đường: 17.453 → 17.453 câu SQL, 470.219 → 470.219 dòng đọc, không cặp nào lệch. Chưa đo mili giây.

## Check
`npm run check` một lượt trên commit `615099c` (đã gộp main 53094ac): EXIT 0, `CHECK ĐẠT` (512 s), `TẤT CẢ 9769 KIỂM TRA ĐỀU ĐẠT`, 670 tệp trên 670, mọi bước `kiem-*` và `tsc web` đạt.
Bước `sqld` bỏ qua vì máy cloud không có `sqld` (các ca Hrana chưa chạy). Sau lượt đó chỉ thêm chữ vào tệp bàn giao.

## Để bấm thử cuối
- GVCN: bấm lần lượt bốn mục cột trái, cộng số bốn mục phải bằng Mọi việc; mở một việc Chấm Test, một Case, một việc Phối hợp SOS.
- GVCN: bấm chip Học thuật ở "Lớp của tôi" (lọc theo lớp là phần của 39a-2).
- Head: Tất cả › Học thuật, giao lại người chấm ở một dòng, Hoàn tác.
- Head: Tổng quan, bấm số bài quá hạn nhập điểm: chỉ ra việc chấm, không có Case.
- Head: Phân tích › Bảng vận hành, bấm số Học thuật của một người, Xuất Excel đủ bốn cột nhóm.
- Admin: hồ sơ GV › Việc chỉ có việc chấm, không có Case, SOS.
- BPXL, TVV: Xếp lịch họp và Kết quả họp nằm ở Học thuật; họp của xử lý vi phạm vẫn ở Ý thức & PH.
- Quản trị › Hạng mục: bốn hạng mục lớn; thêm một mục dưới Học thuật rồi tạo việc với mục đó.
- Mở lại một tin chuông cũ và một link cũ `?nhom=cham-diem`: ra Học thuật.
