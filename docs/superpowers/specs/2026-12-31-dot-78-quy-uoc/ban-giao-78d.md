# Bàn giao Đợt 78d · Các màn còn lại theo bộ quy ước chung (N589, N590)

Nhánh `claude/dot-78d-cac-man-con-lai-64429e`, nền `2ebf7bb71` (78b). Commit theo nhóm. Chưa push, chưa chạy `npm run check` đầy đủ. Không chuyển dữ liệu, không đổi quyền, không thêm câu SQL (Tốc độ + compute: không đổi request; chỉ đổi hình và chữ).

## Đã đổi
| Thứ | Trước | Nay |
|---|---|---|
| Mục đang chọn | gạch dưới, dấu chấm, nhiều kiểu | viền nhấn bốn cạnh |
| Mở thêm dòng | "+ n lớp", "+ n người", chữ riêng từng chỗ | một nút "Xem thêm n", bấm nữa "Thu gọn" |
| Mở sang nơi khác | "+n tin nữa", "+ n yêu cầu" | "Xem tất cả ›" |
| Số cạnh tiêu đề | "n việc", "· n", số vàng | viên tròn chỉ số; quá hạn viên đỏ |
| Bậc vi phạm | nhiều kiểu chip | `BacVp`: RP vàng, WL và Đình chỉ đỏ |
| SOS | "SOS 1 · 2 · 3" | S3, S2, S1 kèm số HV; kỹ năng ở ô riêng |
| Chữ trạng thái việc | Cần làm, Muộn, chưa làm, xong trễ | Chưa xong, Quá hạn, làm muộn |
| Tiến độ việc | màu thường | đủ xanh, quá hạn chưa đủ đỏ: cột HV việc Báo cáo PH ở Công việc, panel Theo dõi Báo cáo PH |

Giữ nguyên: "Cần làm lại" (bàn giao), "Cần làm trước" (hồ sơ GV), cột "Cần làm" ở Trao đổi với PH, "nộp muộn", "Đi muộn", "Đang theo dõi" (người theo dõi việc), mọi chỗ ở `truy-vet.md` mục 3.

## Chỗ khác mẫu, chỗ đã tự quyết
- Sửa ngoài `modules/**`: `web/src/index.css` (bỏ gạch dưới ở `.kn-tabs`, `.cs-lo-tab-o`, `.c-vg-ds`, thêm chữ đậm 700; `.kn-tabs` cũng dùng ở `students/NganCase.tsx` của 78c; xoá CSS hết dùng), `ui/KhungPanel.tsx` (`phuNhan` nhận cả phần tử), `ui/BadgeDuKien.tsx` (`BacVp` thêm `doc`), `shared/domain/hanhTrinh.ts` ("Cần làm · …" thành "Chưa xong · …", chữ tính động, không phải chữ đã lưu), `shared/i18n/en/*`.
- Hai nút "Xem tất cả ›" không còn ghi số còn lại.
- "+ n việc đã xong khớp · Xem" thành "n việc đã xong khớp · Xem ›".
- Tổng quan khối GV quá hạn: "Xem thêm n" đếm dòng, gồm cả nhóm "Chưa có người phụ trách" (trước ghi riêng).
- Mục việc đã xong phân trang theo máy chủ giữ "Xem thêm" không số; còn lượt tải thì không có "Thu gọn".
- Khai bậc: bậc đang có là nền nhạt không viền, để phân biệt với bậc đang chọn.
- Chip câu gợi ý ở Ghi vi phạm chọn được nhiều nên dùng dấu "✓".
- Ô chọn bậc đổi tên `ChipBac` thành `ChonBac`; chip mốc ở bảng lần dùng `NutThangBac`.
- Nhãn lọc "Cần làm" ở danh sách Học viên đọc cùng bảng trạng thái nên cũng thành "Chưa xong".
- Nhắc việc cũng ghi "a/b HV" cho Báo cáo PH nhưng không nằm trong `truy-vet.md` 6b: chưa tô.

## Phép kiểm đã sửa theo
`hanhTrinh`, `hocVienLop`, `panelUx3`, `prCongViecMoi`, `prDot25d`, `prRa15TongQuan`, `prS5fb`, `prSos`, `prVaiB`, `thanhPhanChung`: chỉ đổi chữ, tên thành phần theo bảng trên.

## Kiểm đã chạy
- Phép kiểm liên quan: 246 tệp chạy theo lô trên DB demo, đạt sau khi sửa chữ cũ trong phép kiểm và bỏ khoá "SOS" khỏi từ điển. `npm run check` đầy đủ chưa chạy.
- `tocDo.run` đạt 99/99. typecheck web và máy chủ sạch. `kiem-quy-uoc --chat --phan 78a,78b,78d` thoát 0.
- Máy kiểm giao diện (`kiem.mjs --tu 1280 --bo 63,19`, 67 tệp): 85 phải sửa, trước đợt 84. Chỗ lệch duy nhất là dòng phông `.bl-mui` có sẵn từ trước (bản quét "trước" không có `DESIGN.md` nên không báo). Đợt này không thêm lỗi.
- Ảnh trước / sau 1440 và 1280 nền tối, dữ liệu demo: Tổng quan, Công việc (GVCN, Admin), Nhắc việc, Test, Phân tích, Quản trị. Không màn nào tràn ngang.
- Dòng Công việc cao như cũ: 43 px (3 dòng) và 44 px (14 dòng), trước và sau giống nhau.
- Soi ảnh thấy viên số đầu mục Nhắc việc bị đẩy ra giữa dòng, đã sửa và chụp lại.
- Chưa thấy trên màn: màu tiến độ khi quá hạn và đủ (dữ liệu demo không có Báo cáo PH quá hạn), panel Theo dõi Báo cáo PH.

## Câu cần PTA quyết
- Lịch Test, đầu mục "Quá hạn chấm" nay là hai viên số trơn (7 là lớp, 78 là bài) theo `truy-vet.md` dòng 576; mục "Tuần này" ngay dưới vẫn ghi "9 lớp · còn 76 bài". Nhìn ảnh thì khó biết 7 là gì. Đề xuất: giữ chữ như mục "Tuần này".
- Nhắc việc "a/b HV" của Báo cáo PH: tô màu như cột HV ở Công việc không?

## Để bấm thử cuối
- GV, TVV: Công việc, mở mục quá nhiều dòng, "Xem thêm n" rồi "Thu gọn"; chọn dòng, viền bốn cạnh.
- Nhắc việc: tab "Quá hạn" và số trên nút.
- Admin: theo dõi Báo cáo PH, màu "đủ a/b phần" khi quá hạn.
- Head: Tổng quan, "Xem tất cả ›" ở Chờ duyệt mở đúng hộp duyệt.
- Người ghi vi phạm: chọn bậc, khai bậc, thang bậc ở bảng lần.
