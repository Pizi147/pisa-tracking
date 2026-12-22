# Công việc mới (N337, N338) · khớp / khác

Mockup: `thiet-ke/v54/cong-viec-vuot-khung.html`. Ảnh cặp mockup | web: `docs/anh/cong-viec-moi/` (không commit).

## Thao tác TRƯỚC → SAU

| Thao tác | TRƯỚC | SAU |
|---|---|---|
| Chuyển giữa 5 nhóm | Hàng nhóm gạch chân ở đầu trang | Cột trái, một chạm; cột thu gọn còn hình + số |
| Thu gọn, mở rộng cột | Không có | Nút đầu cột. Mở việc thì cột tự thu; mở rộng lại thì danh sách hẹp bớt, khung việc giữ nguyên bề ngang và chữ đang gõ; đóng việc thì về như trước |
| Xem mọi nhóm cùng lúc | Chỉ Admin | Mọi vai có "Mọi việc", mở trang vào đây |
| Khẩn cấp | Nút ở hàng lọc | Mục ở cột trái, ẩn khi không có |
| Đang theo dõi, Chờ duyệt, Lưu trữ | Hai nút góc phải, một chữ cuối hàng lọc | Ba mục cuối cột trái; Lưu trữ vẫn đổi trang, mang theo nhóm / chữ tìm / người |
| Yêu cầu của tôi (GV) | Gập ở cuối trang | Mục ở cột trái, có số, đỏ khi bị từ chối |
| Xếp danh sách | Theo loại việc | Mọi việc theo hạn; một nhóm thì vẫn theo loại việc |
| Khẩn đứng đầu | Đầu mỗi loại việc | Đầu mỗi khoảng hạn, hoặc mỗi loại việc trong một nhóm |
| Gập / mở nhóm dòng | Theo loại việc | Theo khoảng hạn hoặc loại việc; máy nhớ như cũ |
| Cột Lớp · HV · Việc · Phụ trách · Hạn | Có | Giữ thứ tự. Đang mở việc: người phụ trách dưới mã lớp |
| Chưa / Đã hoàn thành / Tất cả | Ba nút | Ba nút; đang mở việc thì một ô bấm xổ, vẫn hiện |
| Của tôi / Của GV / Tất cả, Chọn người, Mọi lớp | Hàng lọc | Hàng lọc; đang mở việc thì trong nút Lọc |
| Tìm, việc đã xong khớp, tìm trong Lưu trữ, Bỏ lọc | Có | Giữ |
| + Giao việc, + Task, ô chi nhánh, ? | Đầu trang | Giữ chỗ |
| Lớp của tôi, Báo cáo PH sắp mở (GV) | Khung phải khi chưa mở việc | Giữ |
| HV của tôi (TVV) | Khung phải khi chưa mở việc | Giữ |
| Khung việc | 60 % bề ngang | 800 px từ màn 1440, 768 px ở màn nhỏ hơn. Nội dung không đổi |
| Duyệt, Từ chối, duyệt nhiều một lần | Tại dòng | Giữ |
| Vừa xong, Hoàn tác, Khôi phục việc đã bỏ qua | Có | Giữ |

## Truy vết khung → thành phần → ảnh

| Khung mockup | Thành phần | Ảnh |
|---|---|---|
| Cột mục rộng / thu gọn | `CotMuc.tsx`, `useThuCot`, `cotSau` | `02-gv`, `04-gv-thu-gon` |
| Mọi việc theo hạn | `chiaMoiViec`, `DanhSachViec` | `02-gv`, `00-head`, `01-head-sang` |
| Đang mở việc | `HoTroHocVienTab` (lưới), `KhungPanel` (`--pn-w`) | `05-gv-mo-viec`, `10-head-mo-viec`, `08-tvv-mo-viec` |
| Mở rộng cột khi đang mở việc | `useThuCot` | `06-gv-mo-viec-mo-rong`, `15-gv-1280-mo-rong` |
| Lớp của tôi / HV của tôi | `LopCuaToi`, `HvCuaToi` | `02-gv`, `07-tvv`, `13-gv-1280` |
| Admin | `TAB_ADMIN` trong cột; Admin kiêm vai khác có thêm nhóm có việc (`tabCuaAdmin`) | `09-admin` |
| Chờ duyệt | `HopChoDuyet` giữ nguyên, đổi chỗ đứng | `11-cho-duyet` |
| Đang theo dõi | `TabTheoDoi`, `chiaMucHan` | `12-theo-doi` |
| Màn 1280 | `index.css` khối LUẬT V6 | `13` → `18` |

## Khác mockup (có lý do)

- **Nhóm của TVV:** mockup vẽ Trao đổi với PH · Sau thi · Chốt ngày thi · Bổ sung hồ sơ · Vận hành. Web giữ năm nhóm chung cho mọi vai (CV-M1), vì chuông và Lưu trữ cùng đếm theo năm nhóm này và kế hoạch không ghi đổi. [XM-1]
- **TVV có nút + Task** (Hỏi tình hình học tập): mockup không vẽ, web đang có nên giữ (K11).
- **Chờ duyệt:** dòng và nút giữ kiểu đang có (kế hoạch: chỉ đổi chỗ đứng). Mockup vẽ dòng có cột mã lớp đứng đầu. [XM-2]
- **Đang theo dõi lọc theo ô chi nhánh (N344, chủ SP chốt 22/12):** danh sách và mọi số đếm theo chi nhánh đang chọn; việc không gắn chi nhánh hiện ở mọi lựa chọn.
- **Màu số cạnh mục (N349, chủ SP 22/12):** theo mockup bản mới. Đỏ khi có quá hạn, vàng khi có việc hạn trong 3 ngày, còn lại màu thường; Hôm nay vàng cả chữ và số. Việc tạm dừng chờ sửa và dòng Admin theo dõi báo cáo (N234) không làm vàng.
- Của GV có số việc quá hạn cạnh chữ (đang có, mockup không vẽ).
- "Quá hạn 7" đếm như đầu trang. Số dòng trong mục có thể nhiều hơn khi dòng gộp có lẫn việc con chưa quá hạn.
- Việc theo dõi báo cáo đã qua ngày mà máy chủ không tính quá hạn nằm ở Hôm nay, ngày vẫn đỏ (không đổi cách tính hạn).
- Lọc Đã hoàn thành: cột cuối ghi "Hoàn thành" thay "Hạn".
- PA đang chạy không vào Mọi việc (không phải việc, không vào số).
- Ở 1280, đang xem một người hoặc bộ lọc dài: hàng lọc vẫn tự gộp vào nút Lọc như trước.
- Ở 1280 đang mở việc: ô chi nhánh bỏ hình ghim để tên trang đủ chữ; rê chuột vào tên thấy đủ.
- **Danh sách gọn (N352, chủ SP 22/12, sau khi xem ảnh):** chỉ khi khung việc đang mở. Tên HV và người phụ trách còn tên đệm + tên gọi; tên đệm là Thị / Văn thì họ + tên gọi; tên nước ngoài còn tên gọi. Dòng dưới còn tên việc · lượt · kỹ năng; bỏ mã tuần, ngày thi, chữ phụ (khung việc có đủ); chữ "chưa có TVV" vẫn ghi vì là chỗ cần xử lý. Giữ tiến độ việc con (0/4), số nội dung và lý do Trao đổi với PH. Mockup vẽ tên đủ rồi cắt "…".
- Ở 1280 mở rộng cột khi đang mở việc: ô chi nhánh xuống hàng hai để tên trang không bị cắt.

## BỎ / GIỮ

- BỎ: hàng nhóm gạch chân, cặp nút Đang theo dõi / Chờ duyệt, nút Khẩn cấp ở hàng lọc, chữ Lưu trữ cuối hàng lọc, khối Yêu cầu của tôi gập cuối trang, `BangNhom.tsx`.
- GIỮ: Lưu trữ vẫn dùng hàng nhóm cũ (`students/NhomLuuTru.tsx`); mọi đường dẫn cũ (`?nhom=`, `?viec=`, `?loc=`, `/cong-viec/yeu-cau?the=`).
