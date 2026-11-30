# PR lối vào / điều hướng (rà luồng 30/11) — chỉ sửa hành vi, không đổi bố cục

| Mã | Trước | Sau |
|---|---|---|
| B-1 | `/test/cham?lop=8&tuan=2&hv=5` bỏ hết tham số; Admin rơi "Chờ bạn duyệt" | giữ `lop`, tab Chấm điểm (Admin: tab Điểm) + `nguoi=tat-ca` cho QL/Admin/CX. `tuan`, `hv` bỏ: Công việc chưa có bộ lọc đó [XM nhỏ] |
| B-2 | `/test/diem-lop?lop=3` → "Nhập điểm · " | "Nhập điểm · MB FT 101" (mã lớp từ bảng đã tải, 0 request thêm) |
| A-4 | đổi Của tôi / tab / một GV: panel biến, URL còn `viec=` | việc không còn trong danh sách đích → đóng panel + xoá `viec/panel/lc/ln`; còn thì giữ; còn nháp thì hỏi như mọi chỗ rời |
| A-5 | mỗi tab một kiểu (có tab im lặng) | một câu "Việc này đã xong hoặc không còn." + "Về danh sách" ở mọi tab (khung gọn, bỏ khung 320 px) |
| D-1 | ⓘ chỉ mở khi bấm | mở khi rê / focus / chạm; bấm = ghim; rời / blur / Esc / bấm ngoài đóng; Tutor 375 hiện ⓘ; bỏ `title` trùng |

Thao tác TRƯỚC → SAU: không mất thao tác nào. Không có link "mở việc / hồ sơ" ở A-5 vì việc đã mất thì không còn dữ liệu để dựng link.
Ảnh: `d1-1440-toi-re-chuot.png`, `d1-375-sang-cham-mep.png`, `d1-375-sang-man-thap.png` (hộp lật lên khi sát đáy màn). Script chụp: `chup.mjs`.
