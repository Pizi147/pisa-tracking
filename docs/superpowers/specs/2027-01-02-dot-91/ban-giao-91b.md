# Bàn giao Đợt 91b: chữ lặp (N627)

Nhánh `claude/dot-91b-781178`, cắt từ `671d78fda`. Chặng 1 xong: mục 4, 5, 6 của `ke-hoach.md`. Chặng 2: đã gộp `origin/main`, 91a, Đợt 94 vào nhánh này, một check, một PR chung (phần cuối tệp).
Ảnh không commit: `C:/Users/Admin/AppData/Local/Temp/claude/s/663016956704/scratchpad/anh/`: `truoc/`, `sau/`, `cap/` (trái là trước, phải là sau). Cột Ảnh ghi đầu tên tệp.

## Bảng mục

| Mục | Có thật | Đã sửa | Ảnh |
|---|---|---|---|
| 4 Chấm Speaking | có | Lớp mới, tuần, lượt chung ghi một lần ở đầu panel; dưới tên HV chỉ ghi phần khác. Nhiều tuần tính riêng cho bài chờ và "Đã có điểm". "GV chấm" cùng người thì cạnh số bài | 4a2 · 4b2 · 4c2 · 4d · 4e |
| 5 Đang theo dõi | có | HV trong nhóm "n HV" không ghi lại tên việc, người phụ trách. Nhóm theo lớp có nhiều loại việc thì giữ | 5a · 5b |
| 5 Công việc | có | HV trong nhóm không ghi lại kỹ năng, người phụ trách. Hạn giữ. Ô đổi người ▾ giữ tên | 5c · 5d · 5e · 5f đến 5h |
| 6 GV chấm trễ | có trong mã | Bỏ chữ "hạn …", giữ chip hạn. **Hiện không màn nào mở panel này** | không có, chỉ phép kiểm |
| 6 Trao đổi với PH nhiều HV | có | Số HV còn ở tiêu đề và "0/3 HV xong". "a/b HV đã chọn" chỉ hiện khi bỏ bớt HV | 6b |
| 6 Thân một HV | có | Bỏ tên HV, "✓ Đã báo", kết quả lặp với dòng ngay trên | 6b2 |
| 6 Trao đổi với PH, Chuyển lớp | có | Lớp cũ → lớp mới một lần | 6b · 6c |
| 6 Theo dõi Báo cáo PH | có | Số lớp chỉ ở "Thiếu 4/12"; vào một lớp thì hạn ở đầu panel, không dưới từng cột | 6d · 6d2 |
| 6 Nhập điểm nhiều lớp | có trong mã | Tuần ở tiêu đề, môn giống nhau ở dòng phụ; khối lớp ghi lượt, số bài, phần khác | không có dữ liệu, chỉ phép kiểm |
| 6 Nhận thông tin | có | Tuần chung một lần; có HV huỷ hoặc khác tuần thì cột "Vào tuần" còn nguyên | 6f · 6f2 · 6f3 |
| 6 Chuyển lớp nhiều HV | có | Bỏ hẳn cột "Đang ở": mã chỉ lấy HV của lớp ở tiêu đề, không có ca khác lớp | 6g |
| 6 Viết Báo cáo PH | có | Cả cột một người viết thì bỏ "{tên} viết". Đổi được người thì nút còn, chữ "Đổi riêng HV này". Màn xong phần mình bỏ lớp, đợt | 6h4 · 6h · 6h2 |
| 6 Xử lý vi phạm đã xong | có | Bậc, ngày ở đầu panel; trạng thái chờ Head, từ chối một lần; ô "Bậc xử lý" chỉ còn khi chờ đổi bậc | 6i |
| 6 Ngăn Case | có | Dòng SOS ghi "Phối hợp SOS · 2/4 ›"; mức S, MT chỉ ghi khi khác đầu panel. Bấm vẫn mở SOS | 6j |
| 6 Tuyến SOS | có trong mã | Có dải "Chờ Head duyệt bỏ" thì bước, kỹ năng chỉ ghi lý do; không có dải thì vẫn ghi | bản chép không có ca chờ, chỉ phép kiểm |
| 6 Bàn giao | có | Bỏ "GVCN ·" ở dòng phụ; một lớp mới thì bỏ số cạnh tên lớp; bàn giao môn: tuần chung lên đầu khối | 6l · 6l2 |
| 6 Case nhiều HV | có | Bỏ số cạnh "HV" ở đầu danh sách | 6l3 |
| 6 Báo cáo PH sắp mở | có | Lớp mở cùng ngày ở tiêu đề thì không ghi lại ngày | 6o |
| 6 Hồ sơ lớp, Thiếu điểm | có trong mã | Thiếu một đợt, cùng số HV thì số ghi một lần. Nhiều đợt giữ nguyên | 6n · 6n2 là ca nhiều đợt, không đổi |
| 6 Sau thi | có trong mã | Target trùng đầu panel không ghi lại ở chi tiết; bỏ chân "Đã chọn: …" | 6p · 6p2 chưa chọn bước nên không đổi |

Không có dòng nào là "không có thật". "Có trong mã" nghĩa là đọc mã thấy lặp nhưng bản chép không có ca để chụp.

## PTA cần biết
- Chữ mới: "Đổi riêng HV này", "Xong khi đủ lớp"; đều có câu Anh.
- Sáu tệp phép kiểm cũ dò đúng chữ trong mã nên phải đổi theo: `prSCheoCn`, `panelUx3`, `prNhanTrangThai`, `prN252`, `prTuyenBam`, `prDot77c` (số cạnh lớp mới khi chỉ một lớp).

## Đã kiểm
- `npm run typecheck` đạt. `prDot91b` 18 ca đạt. Khoảng 145 tệp phép kiểm có nhắc tới tệp vừa sửa: đạt, sau khi đổi sáu tệp trên.
- `kiem.mjs --tu 1280 --bo 63,19`: 13 phải sửa, 12 nên xem, bằng đúng số của bản gốc; không có lỗi mới.
- `kiem-*` tĩnh: hook, khuon-panel, quy-uoc, chu-em, ten-hv, css, trao-doi-ph, hop-neo đạt. `o-soan`, `tran-chu`, `chong-cat`: chạy ở chặng 2 (cuối tệp).
- Ảnh ở 1650 và 1920 mở panel, 1280 không mở (5f đến 5h) chỉ có bản sau.
- Tốc độ: không thêm lời gọi máy chủ nào.

## Để bấm thử cuối
1. GV Speaking: chấm xong một bài trong lớp có hai tuần, đầu panel và dòng HV vẫn đúng; chuyển "Lớp tiếp ›".
2. Head: nhóm "n HV" ở Công việc, đổi người ▾ của một HV rồi Hoàn tác; tên mới hiện ở dòng đó.
3. TVV: Trao đổi với PH nhiều HV, bỏ chọn một HV, ghi kết quả chung, Hoàn tác.
4. Head: Viết Báo cáo PH, "Đổi riêng HV này" rồi tên người mới hiện ở HV đó.
5. GVCN xin bỏ bước SOS: dải "Chờ Head duyệt bỏ", lý do dưới từng bước, Rút lại.
6. GVCN gửi đề xuất bậc chờ Head, Head từ chối: đầu panel và dòng "Head duyệt".
7. GV dạy nhiều lớp: Nhập điểm nhiều lớp cùng tuần, cùng môn và khác môn.
8. TVV: sau thi, mở lại việc đã chọn Học tiếp, Lộ trình mới.

## Chặng 2
Ảnh: `C:/Users/Admin/AppData/Local/Temp/claude/s/663016956704/scratchpad/anh/chang2/`.

| Chỗ | Đã sửa | Ảnh |
|---|---|---|
| Dải kỹ năng ở Báo cáo PH | Tên người viết rút hai chữ, cả khi đổi được người; title vẫn đủ tên | 6h3 |
| Khung việc, ô Phụ trách | Tên bốn chữ một dòng. Bớt lề ô trạng thái và trong các nút; khối vẫn cao 91 px ở năm loại việc đã đo, 1280 và 1502 | khung-viec-1502-truoc · cong-viec-y-thuc-1502, 1877 |
| Khung việc đang chờ Head duyệt bỏ (N628, chủ SP gửi thêm) | Dựng lại được lỗi: tên bốn dòng, đè chữ Hạn. "Chờ duyệt bỏ" nay ở dưới nút Trạng thái (việc không có ô Trạng thái: một dòng riêng trong ô Hạn). Tên giữ chỗ trước, một dòng; ô Hạn thiếu chỗ thì phần sau xuống hàng trong chính ô Hạn | cho-duyet-bo-truoc, -sau · cho-duyet-bo-ca-man-1502-truoc, -sau |
| Theo dõi Báo cáo PH, bảng một lớp | Cột S đủ: bảng 700 px trong thân 679 px, nay cột tên 150, cột phần 86, ô cuối bỏ lề thừa nên "✕ Chưa viết" cũng vừa | theo-doi-bc-cot-s-truoc, -sau |
| Chấm Speaking | "MTn ›" luôn ở dưới tên HV, bấm mở phiếu của HV đó; đầu panel chỉ còn tuần, không ghi lượt. Tuần không quay lại | 4a2 · 4c2 · 4d |
| Công việc ở 1280, dòng có đủ S3, S2, S1 | Số cuối mất 1,8 px, nay đủ. Máy đo của 91a thấy khi đổi tài khoản thử | máy đo |

Màn chủ SP chê (Công việc, tối, Ý thức & PH, Tất cả, mở khung việc): 1502 và 1877 tên HV đủ chữ, S3 / S2 và số không đè tên việc, dòng "7 HV" hai nhãn vẫn gọn.

Khối đầu khung việc, đo bằng máy: tên 21 và 10 chữ; panel 560, 640, 700, 720, 750, 800, 840; 11 tình huống (thường, chờ duyệt bỏ, hạn có giờ, Khẩn bật, Chưa có hạn, tạm dừng, vừa lưu, "n HV khác", "Head làm được", hai ca không có ô Trạng thái). 154 ca: không tên nào xuống dòng, không ô nào đè nhau; bản main vỡ tên ở 40 ca. Không có chữ phụ thì khối cao 91 px như cũ. Panel hẹp hơn 720 thì bỏ ảnh cạnh tên. Khung Chờ duyệt (`mot-hang`), `chi-han`, `vt-kgv` giữ nguyên.

Để lại: ở 1650, tài khoản GĐCN, Vận hành đang mở khung việc, mở một nhóm thì mép cột thứ ba dời 13 px (trong nhóm có tên người dài hơn mọi dòng đang hiện). Nhánh 91a cũng vậy. Hạn có giờ cộng tên bốn chữ thì nút Khẩn cấp xuống dòng hai.

Để bấm thử cuối, thêm: GV Speaking bấm "MTn ›" dưới tên rồi Quay lại; TVV gửi Đề nghị bỏ một việc Trao đổi với PH, xem khối đầu, rồi Rút.

Kiểm trên bản gộp (`215505c7d`):
- `npm run check`: 12.370 phép đạt, EXIT 0, mọi bước `kiem-*` đạt. Bước `sqld` bỏ qua vì máy không có sqld.
- `kiem-o-soan`, `kiem-chong-cat` (25 ca), `kiem-tran-chu`: đạt, chạy riêng trên dữ liệu mẫu. Ba bộ này không nằm trong `npm run check`. Máy chủ thử phải có `VAO_NHANH=1`: thiếu thì `kiem-tran-chu` không đăng nhập được mà vẫn báo đạt.
- `kiem.mjs --tu 1280 --bo 63,19`: không thêm chỗ nào so với main.
