# Bàn giao phần 39f: hộp chuông, tin góc màn, cột Lớp của tôi

Nhánh `claude/dot-39f-chuong`. Cắt từ `phong/dot-39a-3-ghep` 8babf7abb, đã `rebase --onto` main 52452a91f (39a-3 và Đợt 54), rồi gộp main c2b68a3cc (39d, 40a-1, 41b, 41c, 50b). Phiếu 39f ở `ke-hoach.md`, luật N496 ⑮, khung `thiet-ke/v75` (chuông, Công việc). Mỗi ý một commit. Khung → web và bảng thao tác: `khop-khac-39f.md`.

## Đã làm
- **Hộp chuông (ý 1)**: rộng 400, chữ 14 / 13, mỗi tin tối đa hai hàng, cao 48 px (trước 62 đến 134). Hàng trên là việc và HV, hàng dưới là người gửi, lớp, hạn. Hết chỗ thì tên việc cắt trước, hạn không bao giờ bị cắt; rê vào thấy đủ chữ và ngày giờ.
- **Tin góc màn, Nhắc việc, toast (ý 2)**: rộng 340, 400, 384 px. Nút Hoàn tác, Mở lần, ✕ giữ vùng bấm cũ.
- **Ý 3, 4**: khung "việc vừa giao" không làm (của 42e). Tin gộp bấm ra từng HV, gợi ý bật thông báo đẩy, "đã lưu n bài", tin chỉ để đọc, đánh dấu tin, mũi cuối tin: không sửa phần xử lý, còn đủ.
- **Tên việc trong tin (ý 6)**: tin mới gọi việc cùng tên với danh sách, ví dụ "Trao đổi với PH · SOS · MT2 · {HV}" thay "Phối hợp SOS". Hàm `tenTin`, `tenTinDong` ở `shared/domain/tenViecDu.ts`. Tên người gõ và tên đã ẩn bậc, mức SOS giữ nguyên. Khoá gộp, người nhận, số tin không đổi; tin cũ giữ chữ.
- **Cột phải Công việc (ý 7)**: 320 px, dưới 1440 còn 300 (trước 480 / 420). Chip xếp một cột bên phải mỗi lớp; bấm lọc, bấm lại bỏ lọc như cũ. HV của tôi cùng bề rộng.

## Khác kế hoạch
| Kế hoạch | Làm | Lý do |
|---|---|---|
| Hộp chuông khoảng 360 px | 400 px | khung đã duyệt vẽ 400 |
| Dòng hai là người gửi và giờ | Giờ ở bên phải, thẳng hàng một | theo khung |
| Chỉ nói "Lớp của tôi" | Cả "HV của tôi" của TVV | hai bảng dùng chung một cột, khung vẽ như nhau |

## [XM] cho PTA
1. Ba dòng ở bảng trên.
2. Dưới 1440 cột phải 300: khung không vẽ cỡ này, tôi giữ tỉ lệ cũ (hẹp hơn 1440).
3. Tin sự kiện trả lại vẫn ghi "Vi phạm bị trả lại", "Lần xử lý bị trả lại"; danh sách ghi "Sửa vi phạm". "Case chờ xác nhận nguyên nhân", "Phụ trách Case", "Thêm PA · Case" cũng giữ.
4. Tin của việc phối hợp SOS, họp chỉ có tên việc và HV, chưa có mẩu "SOS · MTn", "Vi phạm" như danh sách.
5. Tin gộp theo lượt "Trao đổi với PH · 2 HV" chưa có chữ "Chuyển lớp". Việc con của tuyến lẻ: tin "Việc mới" có tên sự kiện, tin về sau (dừng hẳn, đổi hạn) thì chưa.
6. "Gán TVV" trong tin vẫn là "Trao đổi với PH". Mẩu nhạt của danh sách ("từ {lớp}") không vào tin.
7. `DESIGN.md` chưa có số đo mới của hộp chuông, tin góc, cột 320: phiên planning ghi.
8. Tin đề nghị hạn mới có HV tên dài: câu và lời nhắn bị cắt nhiều vì nhường chỗ cho hạn. Hai tin trùng chữ ở hàng một (cùng việc, tên HV rất dài) chỉ phân biệt khi rê chuột.
9. `kiem.mjs --tu 1280 --bo 63,19`: **KHÔNG KIỂM ĐƯỢC**, máy cloud không có skill `thiet-ke`. Thay bằng `kiem-tran-chu.mjs` chín màn ở 1440 tối và 375 sáng (không tràn) và xem ảnh.
10. Không có `mig.sqlite` trên máy cloud. PR không đổi cấu trúc dữ liệu, không migrate.

## Tốc độ + compute
Dữ liệu mẫu, qua HTTP, main 52452a91f và nhánh chạy cạnh nhau, trung vị 25 lần. Không đo trên `mig.sqlite`.

| Đường | Câu SQL | ms | Byte |
|---|---|---|---|
| `/notifications` GVCN | 3 → 3 | 4,0 → 3,8 | 20.154 → 20.154 |
| `/notifications` GV | 3 → 3 | 3,7 → 3,7 | 17.568 → 17.568 |
| `/notifications` Head | 2 → 2 | 3,8 → 3,8 | 27.431 → 27.431 |
| `/my-work` GVCN | 49 → 49 | 27,6 → 27,6 | 44.852 → 44.852 |
| `/my-work` GV | 41 → 41 | 26,7 → 25,2 | 30.460 → 30.460 |
| `/my-work` Head | 37 → 37 | 13,5 → 13,5 | 21.326 → 21.326 |

Mở Công việc 5 → 5 request, mở chuông 3 → 3, Xem tất cả 0 → 0, bấm chip lớp 1 → 1. Lúc ghi tin chỉ thêm phép dựng chữ, không thêm câu SQL. Không nâng trần nào ở `tocDoDuong.ts`.

Số đo lấy trước khi gộp main c2b68a3cc; chưa đo lại sau khi gộp.

## Phép kiểm
`prDot39f.tests.ts`, chín phép D39f-1 đến D39f-9, thấy đỏ trước khi sửa. Năm tệp cũ đổi chữ mong đợi của tin (prDot24c, prDot25b, prDot25c, prN280, prN295), không bỏ phép nào.

**`npm run check`** trên bản đã gộp main c2b68a3cc: EXIT 0, **10.283 phép đạt**, 690 tệp, chín bước `kiem-*` và `tsc` web đạt, 434 giây. `sqld` bỏ qua vì máy cloud không có.
Check chạy hai lượt: lượt đầu đạt (10.168 phép), sau đó main nhận thêm bốn phần và trùng tệp nên chạy lại theo sổ tay E2.

Gộp main đụng ở năm tệp, giữ cả hai bên: `run.ts`, `giaoViec.ts` (tin về việc chính của 39d), `mgmttasks.ts`, `tuyenLe.ts` (người giao tự theo dõi), `LopCuaToi.tsx` (vai dạy dài được xuống dòng).

## Đã xem trên app
Dữ liệu mẫu, 1440 và 1280 tối: sáu vai mở chuông và Công việc. Thêm: chuông sáng 1440, tin tên dài nhất, tin gộp 20 HV trải ra, hộp rỗng, tin góc một tin và nhiều tin, Nhắc việc, toast một nút và hai nút, cột phải ở 1920, 1100, 1024. Bàn phím: Tab đi hết hộp, Esc đóng và trả về nút chuông. Sau khi gộp main đã chụp lại sáu vai và chạy lại các ca khó. Toast hai nút chụp bằng cách ghép nút trên trang, chưa đi qua thao tác ghi vi phạm thật.

## Để bấm thử cuối
1. GVCN: mở chuông, bấm một tin gộp, bấm từng HV, đánh dấu, "Đã xem hết" rồi Hoàn tác.
2. TVV: nhận tin "Trao đổi với PH" từ SOS, vi phạm, chuyển lớp; tên trong tin giống tên ở danh sách.
3. Sửa hạn một việc hai lần trong 30 phút: người theo dõi có một tin gộp; Hoàn tác thì tin rút đúng mục.
4. BPXL: tin không lộ bậc, mức SOS.
5. GVCN: ghi hai vi phạm liền, toast "Mở lần" và "Hoàn tác" bấm được cả hai.
6. GVCN, TVV: Công việc 1440 và 1280, bấm chip lớp để lọc rồi bỏ lọc; tìm HV ở HV của tôi.
