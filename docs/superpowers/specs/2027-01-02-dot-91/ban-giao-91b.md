# Bàn giao Đợt 91b: chữ lặp (N627)

Nhánh `claude/dot-91b-781178`, cắt từ `671d78fda`. Chặng 1 xong: mục 4, 5, 6 của `ke-hoach.md`. Chưa gộp 91a, chưa gộp `origin/main`, chưa chạy `npm run check`, chưa có PR.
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
- **Chấm Speaking mất một lối bấm:** khi mọi bài cùng tuần, "MTn ›" dưới tên HV (mở phiếu) không còn, đúng như kết quả ghi ở mục 4. Trước đây lối này chỉ hiện khi lớp có bài ở nhiều tuần. Muốn giữ luôn thì phải sửa `LuoiFT.tsx` (tệp của 91a).
- Chữ mới: "Đổi riêng HV này", "Xong khi đủ lớp"; đều có câu Anh.
- Sáu tệp phép kiểm cũ dò đúng chữ trong mã nên phải đổi theo: `prSCheoCn`, `panelUx3`, `prNhanTrangThai`, `prN252`, `prTuyenBam`, `prDot77c` (số cạnh lớp mới khi chỉ một lớp).
- Ngoài phạm vi, chưa sửa: bảng chi tiết một lớp ở Theo dõi Báo cáo PH bị cắt cột S ở panel 1440 (6d2), có từ trước.

## Đã kiểm
- `npm run typecheck` đạt. `prDot91b` 18 ca đạt. Khoảng 145 tệp phép kiểm có nhắc tới tệp vừa sửa: đạt, sau khi đổi sáu tệp trên.
- `kiem.mjs --tu 1280 --bo 63,19`: 13 phải sửa, 12 nên xem, bằng đúng số của bản gốc; không có lỗi mới.
- `kiem-*` tĩnh: hook, khuon-panel, quy-uoc, chu-em, ten-hv, css, trao-doi-ph, hop-neo đạt. `o-soan`, `tran-chu`, `chong-cat` chưa chạy: cần gói `playwright`, worktree không có.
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
