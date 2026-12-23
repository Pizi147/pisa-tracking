# Khớp / khác · Đợt 14

Khung: `thiet-ke/v59/tai-khoan-binh-luan.html` mục `anh`, `cx`, `cu`. Ảnh cả màn 1440 nền sáng và tối (`-1440-sang`, `-1440-toi`), thêm `-1280-sang` cho trang Học viên và Hồ sơ lớp. Ảnh ở scratchpad, không commit (K14).

## Khung → thành phần → ảnh

| Khung | Thành phần | Ảnh | Kết quả |
|---|---|---|---|
| `anh` Hồ sơ cá nhân, chưa đặt / đã đặt ảnh | `ProfilePage.tsx`, `AnhNguoi.tsx` | `1-ho-so-ca-nhan` | KHỚP |
| `anh` Bấm Đổi ảnh, chọn tệp | `HopCatAnh.tsx`, `DoiAnh.tsx` | `1-cat-anh` | KHỚP |
| `anh` Đầu trang, menu Tài khoản | `Header.tsx` | `1-menu-tai-khoan` | KHỚP; phần dưới menu giữ như cũ |
| `anh` Panel việc: Phụ trách, Theo dõi | `KhoiPtHan.tsx`, `OPtGhiDe.tsx`, `KhoiGiaoViec.tsx` | `xem-viec-27` | KHỚP; riêng ô Phụ trách của Case chưa có ảnh (tệp của Đợt 13) |
| `anh` Gõ @ trong bình luận | `BinhLuanViec.tsx` | `1-goi-at` | KHỚP |
| `cx` Sau: có ảnh và cảm xúc | `CamXucBinhLuan.tsx`, `BinhLuanViec.tsx` | `2-cam-xuc` | KHỚP |
| `cx` Rê chuột thấy ai đã thả | `CamXucBinhLuan.tsx` | `2-ai-tha` | KHỚP |
| `cu` GV vừa bàn giao lớp | `StudentsPage.tsx` nhóm "Lớp cũ" | `3-lop-cu`, mở lớp: `3-mo-lop-cu` | KHỚP |
| `cu` HV vừa chuyển đi, trong hồ sơ lớp | `HvCu.tsx`, `BangHoSoLop.tsx`, `BangDiemLopThuong.tsx` | `3-hv-cu` | KHỚP |
| `cu` GV tìm HV lớp khác cùng chi nhánh | `Header.tsx`, `StudentsPage.tsx` | `4-tim-dau-trang`, `4-tim-hoc-vien`, hồ sơ mở ra: `4-ho-so-chi-xem` | KHỚP |

Ngoài khung, theo lời chủ SP 24/12: chip bậc vi phạm ở Công việc (`DanhSachViec.tsx`), ảnh `8-chip-rp-du-kien`, `8-chip-rp-dang-co`, `8-chip-rp-gop` (1440 và 1280, sáng và tối).

Khác khung có chủ ý:
- Bảng HV cũ dùng đúng cột của bảng đang có (thêm Kết quả, Ngày thi; W một cột). Khung chỉ vẽ mẫu.
- Hàng HV cũ mọi chữ một màu phụ, không ✓ / ✗ màu; nhãn SOS chỉ còn viền, vì nền đậm thì chữ phụ không đọc được.
- Hồ sơ HV mở từ "Lớp khác" ghi "Chỉ xem"; khối bình luận chỉ đọc hay viết được tính theo từng việc (người giữ Case, PA vẫn viết được); chỉ đọc mà chưa có bình luận thì ẩn cả khối.

## Thao tác TRƯỚC → SAU

| Trước | Sau |
|---|---|
| Báo cáo PH đợt tháng: người giữ từ 3 tuần viết, không ai đủ thì người giữ tuần cuối | Người giữ nhiều tuần nhất viết; bằng nhau thì GV mới |
| Đổi người viết Báo cáo PH: Head, GĐCN, Quản trị, từ dòng Công việc | Thêm Admin của chi nhánh đó, chỉ hai loại Báo cáo PH; mọi vai này đổi được cả ở ô Phụ trách của panel viết (tab Báo cáo, bảng lớp ở Theo dõi) |
| Đầu cột tab Báo cáo PH và Theo dõi Báo cáo PH ghi GV theo luật, kể cả khi việc đã giao người khác | Ghi người đang được giao, Hoàn tác thì về tên cũ (N388 ①). Ở Theo dõi, chữ "GVCN" dưới cột Nhận xét chung chỉ còn khi GVCN tự viết. Hai người thì mỗi người một dòng, tên dài tự xuống dòng. Người được giao thấy ô có khung và viết được ngay ở tab lớp |
| Dòng Báo cáo PH ở Công việc không ghi phần | Ghi phần khi việc được giao lại, hoặc một người có hai dòng cùng lớp, cùng đợt |
| Tên lớp ở hồ sơ HV, bài Test luôn là link | Là link khi người xem mở được lớp đó, còn lại là chữ |
| GV thôi lớp: lớp mất khỏi danh sách, chỉ còn vào bằng link | Nằm ở nhóm "Lớp cũ" cuối danh sách, ghi "đến dd/mm/yy" |
| HV chuyển đi: mất khỏi hồ sơ lớp ngay | Nằm ở nhóm "HV cũ" cuối bảng trong hạn 30 ngày |
| GV chỉ tìm được HV lớp mình | Tìm được cả HV lớp khác cùng chi nhánh, mở ra chỉ xem |
| Bình luận: chỉ Trả lời | Thêm năm cảm xúc, bấm lại để bỏ; người viết nhận một tin chuông mỗi bình luận, gộp người thả (chủ SP 24/12, khung không vẽ) |
| Người chỉ có chữ tắt tên | Có ảnh nếu đã đặt; chưa đặt thì vẫn chữ tắt |
| Đổi thông tin ở Hồ sơ cá nhân | Thêm Đổi ảnh, Bỏ ảnh, có Hoàn tác |
| Trả lời, sửa, xoá, Hoàn tác xoá bình luận, @ nhắc người, đính kèm | Giữ nguyên |
| Xuất Excel, sĩ số, số trên chip | Giữ nguyên, không tính lớp cũ và HV cũ |

## Mã câu (K19)

Nhóm áp dụng: F (quyền), G4 (dữ liệu mồ côi), I (thêm bảng, cột), B2 / D (panel việc), H1, U1–U8.

| Mã câu | Trả lời | Phép kiểm / ảnh |
|---|---|---|
| A1–A4 | – Không sinh loại việc mới, không thêm nguồn việc | – |
| B2, D1, D2, U4 | Panel giữ một khung, thêm ảnh người và cảm xúc; "Quay lại việc chính" còn | `2-cam-xuc`, bất biến chung `prN222BatBien` |
| D3 | Thả cảm xúc lưu ngay, chữ đang gõ còn; lỗi mạng thì trả lại số cũ và báo lỗi. Đổi người viết khi đang gõ: chữ còn nguyên | lượt bấm thử; `sua5/1f-theo-doi-da-doi` |
| E1, E5 | Đổi người viết, đổi ảnh, bỏ ảnh, xoá bình luận đều có Hoàn tác; Hoàn tác trả đủ | `D14-2a`, `sua5/1g-hoan-tac`, `D14-6c`, `D14-5b`, `D14-5c` |
| F1 | Chặn duy nhất thêm vào là "chỉ xem" ở hồ sơ HV lớp khác, đúng N368 ④ | – |
| F3 | Web ẩn / hiện khớp máy chủ: gọi thẳng đường ghi vẫn 403; chỉ 31 đường GET và `POST /dich` (chỉ đọc) mở | `D14-4a`, `D14-4b`, `D14-4d`, `D14-4e`, `D14-2c`, `D14-5b`, `D14-6d` |
| F2 | Hồ sơ mở từ "Lớp khác" ghi "Chỉ xem" ở đầu trang, không bày nút ghi | `4-ho-so-chi-xem`, `D14-4a` |
| G3, G4 | HV quay lại lớp thì hết là HV cũ; xoá cứng bình luận thì cảm xúc đi theo, khôi phục thì về | `D14-3c`, `D14-5c` |
| H1 | Các nơi dùng chung một hàm cho lớp cũ, HV cũ, tìm HV lớp khác. Nhóm "Lớp cũ", "HV cũ", "Lớp khác" không vào sĩ số, chip, chuông, Xuất Excel | `D14-3a`, `D14-3b`, `D14-4d` |
| H, D1 (chuông cảm xúc) | Một tin mỗi bình luận, không nhân theo số người thả; link theo vai: người phụ trách `?viec=`, người theo dõi `?theo-doi=`, kèm `&bl=` tới đúng bình luận; người không còn xem được việc không nhận | `D14-5a`, `D14-5e` đến `D14-5h`, `7-chuong-cam-xuc` |
| H3 | Đổi ảnh, thả cảm xúc xong thì chỗ khác cập nhật, không tải lại trang | lượt bấm thử |
| I1 | Chỉ thêm bảng `viec_binh_luan_cam_xuc`, cột `users.anh`, `users.anh_truoc`; bản chép giữ đủ dữ liệu | nâng cấp cấu trúc trên bản chép, mã 0 |
| U1, U5, U6 | Việc của tôi, nút chính không đổi chỗ; không thêm khối rỗng | `2-cam-xuc`, `xem-viec-27` |
| U22 | Chữ mờ thấp nhất 4,97 : 1 (nền sáng), 6,74 : 1 (nền tối); đủ hai nền, đủ 1280 | `3-hv-cu`, `v3-lop-cu` |
| U8 | Ma trận mọi loại việc: – Đợt này không đổi bố cục panel | – |
