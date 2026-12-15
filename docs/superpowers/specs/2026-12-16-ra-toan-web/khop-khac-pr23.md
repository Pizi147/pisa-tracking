# PR-23 · Quản trị + Tutor — khớp / khác

PR-23a (Đã xoá thêm lọc) đã merge riêng ở #2989, nên PR này không làm lại.
Không đổi bố cục trang: bảng Tài khoản theo mockup v21 đã duyệt; phần còn lại là sửa chữ, độ rộng cột và luồng tại chỗ.
Ảnh trước / sau ở scratchpad, không commit:
- `truoc-*` / `sau-*`: tai-khoan, tao-tk, config, catalog, da-xoa, tutor, tutor-panel ở 1440 / 1280 / 375
- `sau-them-tutor-xong`, `sau-tai-nhieu-loi` (vai Head)

## Lỗi → sửa

| Mã | Sửa | Kiểm |
|---|---|---|
| K8-02 | Bảng Tài khoản dùng cột cố định (220 / 270 / còn lại / 250 / 112). Email xuống dòng ở bất kỳ chỗ nào, Họ tên xuống dòng được | Đo: bảng 1446 → 1398 px ở 1440, 1238 px ở 1280, không cuộn ngang |
| K8-03 | Nhật ký chung: vai, quyền, môn, kỹ năng, số việc đã chuyển thành chữ. Ẩn khoá máy (`note`, `truoc`, `roleIds`…). `note` của lần đổi vai / kỹ năng / quyền đưa về cùng khoá với phần trước để ra một dòng "cũ → mới" | Phép kiểm `K8-03` (prQtv2Quyen). Ảnh config: 291 → 0 dấu JSON |
| K8-04 | Thêm tutor xong thì chuyển sang chip Tất cả và mở panel người mới (người mới 0 buổi nên không nằm trong "Đang dạy"). Gộp tên gõ tay giữ chỗ cũ | Bấm thử Head: panel người mới mở, chip Tất cả được chọn |
| K8-05 | Panel tutor, bảng Kết quả đã ghi: Nội dung thành dòng cả hàng dưới mỗi lần ghi; Ngày dạng dd/mm/yy. 375 giữ thẻ có Nội dung | Đo: bảng 902 → 679 px trong khung 679, không cuộn ngang |
| K8-08 | Câu kỹ năng ghi đúng luật: có S và vai GV thì chấm S Mock lớp FT ở chi nhánh của vai GV (bảng, panel Sửa, Hồ sơ cá nhân) | Đọc ảnh |
| K8-09 | Panel Tạo vừa mở ghi "Đóng". Mật khẩu sinh sẵn không tính là đã sửa | Ảnh tao-tk: "Huỷ thay đổi" = 0 |
| K8-10 | Toast đổi vai ghi tên chi nhánh như chip của bảng | Đọc code + ảnh |
| K8-11 | Đã xoá: người xoá trống ghi "Hệ thống" (cùng chữ với nhật ký); ô tìm cũng khớp chữ này | Ảnh da-xoa: 144 dòng "Hệ thống" |
| K8-14 | Hộp Xoá tài khoản: khối "Khi xoá", câu thường nêu hậu quả và đường khôi phục; bỏ "dấu vết", "→" và lưu ý tĩnh sao lưu | Phép kiểm xoaDuLieu đổi theo câu mới |
| K8-15 | Tải danh sách tutor: lỗi nơi dạy ngoài chi nhánh báo cùng lượt với lỗi ô khác. Cột Kết quả xuống dòng, mỗi lỗi một dòng (trước bị cắt chữ) | Phép kiểm K8-15 (prTutor5) + bấm thử Head: dòng "123 · Cẩm Phả" thấy cả hai lỗi |

## Bảng thao tác TRƯỚC → SAU

| Ai | Thao tác | TRƯỚC | SAU |
|---|---|---|---|
| QT | Xem bảng Tài khoản ở 1280 / 1440 | Phải cuộn ngang mới thấy Sửa / ⋯ | Thấy hết, không cuộn |
| QT | Mở panel Tạo rồi đóng ngay | Nút ghi "Huỷ thay đổi" dù chưa gõ gì | Ghi "Đóng" |
| QT | Đọc Nhật ký chung | JSON, mã vai, mã quyền | Chữ: "Giáo viên · MB", tên quyền, tên môn |
| QT | Đổi vai tại dòng | Toast ghi mã chi nhánh | Toast ghi tên chi nhánh |
| QT | Xoá tài khoản | Câu kỹ thuật + lưu ý sao lưu | Câu thường; bảng "Đã có trong hệ thống" giữ nguyên |
| Head / QT | Thêm tutor | Lưu xong không thấy người mới (đang lọc "Đang dạy") | Sang Tất cả, mở panel người mới |
| Head / QT | Đọc Kết quả đã ghi trong panel tutor | Cuộn ngang, Nội dung là cột hẹp | Không cuộn, Nội dung là dòng cả hàng |
| Head | Tải danh sách có dòng nơi dạy ngoài chi nhánh và lỗi khác | Sửa xong lỗi này mới thấy lỗi kia; chữ lỗi bị cắt | Thấy mọi lỗi một lần, đủ chữ |

Không bỏ thao tác nào.

## Câu hỏi logic (F2, F3)

| Mã câu | Trả lời | Phép kiểm |
|---|---|---|
| F2 [B] Bị chặn thì nói lý do và bước tiếp tại chỗ? | Tải danh sách: mọi lỗi của dòng hiện ngay ở cột Kết quả, ô lỗi sửa tại chỗ, chân ghi "n dòng lỗi chưa lưu". Hộp Xoá tài khoản: lý do chặn (`d.chan`) vẫn ở khối "Khi xoá", nút Xoá tắt | Ảnh `sau-tai-nhieu-loi` (log bấm thử Head) |
| F3 [M] Web ẩn / hiện khớp quyền máy chủ? Gọi API thẳng có lọt? | Lỗi nơi dạy chỉ báo sớm hơn. Lúc lưu, máy chủ vẫn chạy lại cùng hàm `noiDayHopLe` nên Head không lưu được tutor ở chi nhánh khác. Phần Quản trị không đổi quyền | `TU2-5 (6)` + `K8-15` (prTutor5) |

## Tốc độ + compute

Không thêm đường mới, không thêm request. K8-03 đổi chữ trên các dòng đã đọc, không thêm câu SQL. K8-04 dùng lại danh sách đã tải.

## [XM]

- **[XM] K8-06** (tên gõ tay trùng y hệt người có sẵn thì tự nối): chờ chủ SP duyệt, PR này không làm.
- **K8-03, phần `LichSuThayDoi` (/lich-su):** không tái hiện được ở Quản trị (chỗ đó đã hiện chữ), nên không sửa.
- **Chân panel kiểu cũ (`KhungPanel`, không `v3`):** `dongTren` nằm sát mép, không có lề. Tải danh sách đã chuyển sang `trai`. Các nơi khác còn dùng `dongTren` ở chân kiểu cũ chưa rà: PR riêng.
