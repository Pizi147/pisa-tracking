# Bàn giao 53a · câu lỗi tiếng Anh cho GV, nút Xuất Excel ở 1280

Nhánh `phong/dot-53a-cau-loi`, từ main `8682d7310`. Chưa chạy `npm run check` đầy đủ, chưa đẩy, chưa mở PR.

## Đã sửa

**Việc 1.** GV dùng tiếng Anh không còn gặp câu lỗi tiếng Việt ở `duyet`, `loTrinh`, `giaoVien`.
- Phép `EN-LOI-GV` thêm ba thư mục: đỏ 28 câu. Phép cũ chỉ bắt câu trả nguyên chữ Việt, và không thấy câu chọn một trong hai, hằng đầu tệp, câu trong `require_`. Riêng ba thư mục này nay đọc cả ba loại đó và tính câu dịch nửa chừng là chưa dịch: đỏ 51 chỗ (4 chỗ thực ra đã ra tiếng Anh theo mẫu, chỉ chưa đi qua `loi()`). Trong đó có hai câu GV hay gặp nhất: "Bạn chỉ xem được hồ sơ giáo viên của chính mình", "Lộ trình chưa có kết quả thi thật…". Nay còn 0.
- Bản Anh ở `shared/i18n/en/dot53a.ts`, không khoá nào trùng `dot52.ts`. Tám câu có biến chuyển sang `loi()`; chữ Việt và mã lỗi giữ nguyên.
- Panel Lộ trình mới in câu lỗi máy chủ mà không dịch: bọc `dich()` ở `PanelLoTrinhMoi.tsx`. Phép mới `EN-LOI-BT` giữ các câu này.

**Việc 2.** Dựng lại được: Bảng vận hành, đang Chọn khoảng tuần, màn 1280. Head một chi nhánh cũng bị, không riêng người nhiều chi nhánh.

| Màn | Mép phải bảng | Mép phải nút, trước | sau |
|---|---|---|---|
| 1280 | 1260 | 1344 | 1260 |
| 1440 | 1420 | 1420 | 1420 |
| 1920 | 1900 | 1900 | 1900 |

Hàng lọc vẫn một dòng, còn đủ ô. Ở 1280: Tìm người 150 → 128, Vai 150 → 100, ô mờ Mọi lớp 140 → 128. Bản tiếng Anh và khi có thanh cuộn 15 px cũng vừa. Năm tab còn lại của Phân tích không tràn ở 1280 (đo trước khi sửa; sau khi sửa đo lại tab Giáo viên, vẫn vậy).

## Tốc độ + compute
Không thêm request, không thêm câu SQL. Từ điển Anh thêm 42 câu, chỉ tải khi trang tiếng Anh.

## [XM]
1. Kế hoạch bảo co ô Tìm người trước. Chỉ co ô đó thì còn 66 px, không đọc được chữ, nên co cả ô Vai và ô mờ Mọi lớp.
2. Ở 1280 chọn một người tên dài thì tên trong ô Tìm người bị cắt "…" sớm hơn trước.
3. Chín thư mục GV cũ còn 58 chỗ câu lỗi loại "chọn một trong hai / hằng / `require_`" mà phép kiểm chưa thấy (nhiều nhất `classes` 23, `cases` 13, `worklist` 8); phần lớn trả nguyên tiếng Việt, vài câu có biến có thể đã dịch theo mẫu. Có câu GV gặp được, ví dụ "Bạn không có quyền xem học viên này." Chưa sửa vì ngoài hai việc. Muốn làm thì cho `LOI_GV_KY` (`prEn.tests.ts`) nhận mọi thư mục rồi dịch.
4. Không phải câu lỗi nên chưa dịch: tiêu đề danh sách mở từ hồ sơ GV ("3 yêu cầu đang chờ duyệt", "2 lớp đang dạy"), khối "Khi lưu, web sẽ" của panel Lộ trình mới. 40c-2 cho GVCN chọn bước tiếp thì nên dịch khối sau.
5. Lý do không huỷ được quyết định (`chan` ở `loaiYeuCau.ts`) còn tiếng Việt: chỉ Head thấy (D11).
6. Tên cột Bảng vận hành bản tiếng Anh bị cắt ở 1280 ("Conduct & parent…"), có từ trước, màn quản lý.
7. Gộp với Đợt 52 sẽ đụng dòng cuối `shared/i18n/en.ts`: giữ cả `EN_DOT52` lẫn `EN_DOT53A`.

## Phép kiểm
- `prEn`, `prDot37b` và 14 tệp đề xuất, duyệt, bước tiếp, thi thật, hồ sơ GV: 620 đạt.
- 10 tệp đọc Phân tích, Bảng vận hành, cùng `prEn`: 569 đạt. Typecheck đạt.
- Máy kiểm giao diện báo 2 "phải sửa" ở `BangVanHanh.tsx` (viền focus, dòng 439 bấm được); cả hai là mã có sẵn, ngoài việc này.

## Để bấm thử cuối
- GV, tiếng Anh: mở hồ sơ một GV khác bằng đường dẫn; gửi đề xuất sửa Target trùng Target hiện tại; gửi đề xuất thứ hai cho cùng một mục. Câu báo phải là tiếng Anh.
- Head, màn 1280: Phân tích › Bảng vận hành, chọn vai, chọn một người, bấm Xuất Excel.
