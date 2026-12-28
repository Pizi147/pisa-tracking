# Bàn giao 43b-2 · Panel Bàn giao, Case đổi GV, áp chung ở Chốt lộ trình

Nhánh `phong/dot-43b-2-ban-giao`. Kế hoạch: `43b-chuyen-lop.md`, Việc 7 đến 10 xong, cộng ba lỗi 43b-1 để lại. Khớp khác: `khop-khac-43b-2.md`. Không đổi quyền, không migrate.

## Ba lỗi 43b-1 để lại (PTA đồng ý 28/12), đã sửa
- **Đổi GV bỏ sót Case có Test ở lớp cũ.** Case đã có chủ tìm theo lớp HV đang học; Case chưa có người và Case đang treo giữ lớp của lượt như cũ (`LOP_DOI_GV`, `cases/owner.ts`). Phép `43b-7a`.
- **Dải Hồ sơ Lớp gọi tên GV mới.** Nay gọi người giữ môn, giữ lớp ngày ra quyết định của từng HV, trùng người có việc Bàn giao (`giuMonLuc`). Phép `42b2-2e`.
- **Chuyển lùi xa làm kỳ Kết quả PA quá hạn ngay.** Hạn tính lại đã qua thì lấy kỳ kế tiếp (`hanChuyenLop.ts`). Phép `43b-7b`, `43b-7c`.

## Kết quả bản chép (mig.sqlite, nâng bằng migrate của nhánh, ngày giả 28/12/26)
- 28 Case của 16 HV có Test ở lớp cũ. 19 lần đổi GV: 26 / 26 Case phải sang đều sang, Hoàn tác trả y nguyên 19 / 19. Dòng treo 15 · 1 · 11 không đổi.
- Chuyển lùi từ 02/11, 16/11, 23/11: 21, 22, 26 PA quá hạn ngay trước đây, nay 0. Phần này gọi thẳng hàm tính hạn, chưa đi qua cả lần chuyển lớp.

## Đã chọn trong mã
- Xem trước chuyển lớp trả `caseDoiGv` từ dữ liệu đã đọc, không thêm câu. Case tự đóng, Case ở nguyên GV, Case chưa có người không kể.
- "Case đã sang … từ …" lấy trong câu Case sẵn có của phiếu (`sang_tu`), chỉ hiện khi quá hạn.
- Chốt lộ trình: ô áp chung đọc giá trị chung của các HV đã tích (`huongChung`). Khác Bước tiếp thì khoá Lớp mới, Tuần, nên bỏ đoạn "gán lớp kèm hướng của thanh" (PTA rà #2144 ③, phép `CK-11` sửa theo); vẫn chỉ gán lớp hợp hướng của từng HV.
- Panel Chốt lộ trình: lưới cũ rộng tối thiểu 714 px trong thân 680 px nên cột Tuần bị cắt mép phải từ trước. Thu khe cột và cột tên, ô Tuần giữ 138 px.
- Việc 10, "hiện ở cả hai lớp": `42b2-2` và `42b2-2b` đã giữ (hai chiều Đến / Đi, dải lớp cũ còn khi nợ phiếu). Không thêm mã.
- Bỏ hàm `trangThaiEmBg` và phép B2 của nó: màn không còn dùng.

## [XM] đã theo đề xuất
1. Dải bàn giao riêng của người xem (khi HV đã đi hẳn) vẫn theo phân công đang chạy. Đề xuất giữ.
2. Đổi GV ở lớp cũ không còn kéo Case của HV đã sang lớp khác. Đề xuất giữ: Case theo lớp HV đang học.
3. Lớp mới có GVCN mà thiếu GV môn: Case sang GVCN, khối "Case đổi GV" ghi tên GVCN. Đề xuất giữ.
4. Khung có "Không cần bàn giao" cả HV và việc "Nhận Case" phải hoàn thành: không làm (kế hoạch mục 9 câu ③, ④).
5. Bảng GVBM vẫn gõ thẳng mọi HV, không gập: gập thì thêm một lần bấm mỗi HV. Đề xuất giữ.
6. Dòng phụ đầu panel đổi GV ("0/32 HV đủ góp ý") lệch trái 4 px so với tiêu đề. Có từ trước, nằm ở khung panel chung (`ngCanh` của `KhungPanel`), chưa đụng vì đổi mọi panel.

## Phép mới
`42b2-2e` · `43b-7a` · `43b-7b` · `43b-7c` · `43b-7d` · `43b-7e` · `43b-8` · `43b-8b` · `43b-9`. Sửa theo luật mới: `prCl`, `prDot53c` ("43b thay N140"), `prCuoiKhoa` `CK-11`.

## Kiểm
- Chỉ chạy phép liên quan và `tsc` web: đạt. `npm run check` đầy đủ CHƯA chạy, chờ lượt PTA.
- Đã bấm trên app thử (dữ liệu mẫu, vai Head, GVCN, GV): áp chung chỉ ghi vào HV đã tích, khác Bước tiếp thì khoá; panel đổi GV gõ dở rồi mở HV khác thì chữ được lưu, máy chủ lỗi thì chữ còn nguyên khi mở lại. Không cảnh nào cuộn ngang ở 1440, 1280.
- `sosV3` chạy riêng có 3 phép đỏ, đỏ y hệt trên bản trước Việc 7 (`d32fed75c`). Cần xem lại trong check đầy đủ.

## Để bấm thử cuối
- Head chuyển một HV có Case: khối "Case đổi GV" đúng kỹ năng, người cũ, người mới; chuyển xong mở Case thấy "Nhận từ …".
- Head chuyển nhiều HV một lần: Case cùng kỹ năng, cùng hai người gộp một dòng.
- GVCN mở việc Bàn giao nhiều HV: mỗi HV một hàng, gõ dở rồi mở HV khác chữ không mất; Xác nhận xong tự mở HV kế.
- GV bị đổi mở việc Bàn giao L cho GV mới: 32 HV, "Còn n HV thiếu góp ý" nhảy đúng hàng.
- Bàn giao quá hạn sau ngày chuyển: dòng "Quá hạn · Case đã sang … từ …".
- Chốt lộ trình, tích hai HV khác Bước tiếp: Lớp mới, Tuần khoá; chọn chung một Bước tiếp thì mở. HV không tích giữ nguyên. Lưu nháp, Chốt, Hoàn tác như cũ.
- GVCN ở Chốt lộ trình: tích HV thì ô Nhận xét chung nằm ở hàng đầu bảng.
