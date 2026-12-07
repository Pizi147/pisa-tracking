# PR-C (N141 · N142) · Công việc: chọn người, tìm, Đã hoàn thành. Khớp / khác với mockup v34 `cong-viec-tra-cuu.html`

Ảnh cặp cả màn (trái mockup · phải web), tối, 1440 · 1280 · 375 — KHÔNG commit (luật 08/12), gửi PTA theo thư mục: `c-a1-chon-gv`, `c-a2-xem-mot-gv`, `c-b2-da-hoan-thanh`, `c-b4-tim` (`-1440/-1280/-375.png`). Khung khác (a6, a11, b5, b6, b8) chưa chụp: ghi "chưa chụp".

## Bảng truy vết khung → thành phần → ảnh

| Khung mockup | Thành phần web | Ảnh | Kết quả |
|---|---|---|---|
| a1 / c2 nút "Chọn GV" cạnh Của tôi · Của GV · Tất cả, hộp 380 px, ô tìm tên, nhóm GV · TVV · BPXL · Quản lý, "n việc · m quá hạn" / "Hết việc" | `ChonNguoiXem` (HopNeo), gọi `/my-work/nguoi-chon` chỉ khi mở | c-a1-chon-gv | KHỚP; nhóm "Quản lý" đổi "Head" theo luật đổi tên vai (mockup còn "Quản lý") |
| a7 · a8 · a10 · a12 nhãn theo vai (Chọn người / GV / TVV / BPXL) | `nhanChon` theo grant, cùng luật máy chủ `luatChon` | c-a1-chon-gv (vai QL) | KHỚP vai QL; vai khác chưa chụp |
| a2 / c3 "Công việc của Bùi Thu Ninh" · "5 việc đang làm · 1 quá hạn", nút tên + ✕, không cột Phụ trách, không Chờ duyệt | h1 theo `tenGvChon`, `coPt` tắt khi xem một người, Chờ duyệt đã ẩn sẵn | c-a2-xem-mot-gv | KHỚP; 375 nút tên căn giữa (mockup căn trái) |
| a5 đổi người · đang tải | khung xương sẵn có (`Skeleton`), tiêu đề đổi ngay | — | GIỮ |
| a6 "Đỗ Thu Lan không còn việc đang làm" + Đã hoàn thành mở được | Empty "{ten} không còn việc đang làm" + mục Đã hoàn thành dưới | — | chưa chụp |
| a11 link người ngoài đội | 403 → "Bạn không xem được việc của người này" · "Về việc của tôi" | — | chưa chụp |
| b1 ô "Tìm HV, mã HV, lớp, tên việc" + "Mọi lớp ▾"; đầu trang "n việc đang làm" | ô tìm (`q=`, ghi sau 300 ms, Esc xoá) + `ChonLop gon` (`lop=`) | c-b4-tim | KHỚP; 375 ô tìm hẹp cắt chữ gợi ý; panel mở (1280) ô tìm co lại cho "Mọi lớp" không lọt dưới panel |
| b2 · b3 Đã hoàn thành gập / mở: "n việc · 30 ngày gần nhất", chia mục loại việc, cột "Hoàn thành" = ngày xong, Xem thêm | `DaHoanThanh` + `useDaXong` (chỉ tải khi mở) | c-b2-da-hoan-thanh | KHÁC [XM]: ✓ hai lần (trước tên + cột ngày — luật PTA chốt v30 b10; mockup v34 một ✓ đầu dòng), tên gạch (CV-1), nhiều dòng trống cột Chi tiết |
| b4 tìm: "Khớp: n đang làm · m đã hoàn thành", tab ghi số khớp, tab không khớp mờ, Đã hoàn thành tự mở | `dangTim`, `soO` cộng `dem` máy chủ, `.cv-nhom-o-mo` | c-b4-tim | KHỚP |
| b5 lọc lớp áp cả hai phần | `lop=` lọc đang làm + gửi `/my-work/da-xong` | — | chưa chụp |
| b6 không kết quả "Không có việc đang làm khớp “…”" + "Bỏ tìm và lọc" | Empty + `xoaLoc` (bỏ cả `q`, `lop`) | — | KHÁC: thiếu "Tìm trong Lưu trữ · n việc ›" (PR-D); Đã hoàn thành rỗng khi tìm ghi "Không có việc hoàn thành trong 30 ngày gần nhất.", thiếu "khớp “…”" |
| b8 lỗi tải Đã hoàn thành + Thử lại, phần đang làm không ảnh hưởng | lỗi chỉ trong mục | — | chưa chụp |
| b4 · b13 chân "Việc cũ hơn 30 ngày ở Lưu trữ ›" | chưa có (tab Lưu trữ › Công việc là PR-D, XM-10) | b4 | BỎ sang PR-D |
| Dòng việc đã xong: tên KHÔNG gạch | `DongA` vẫn gạch tên dòng xong (dấu ✓ + gạch đã duyệt từ CV-1) | b3 | KHÁC [XM] — hỏi PTA giữ gạch hay bỏ |
| b10 · b11 · b12 mở lại / sửa việc đã xong | panel sẵn có (bấm dòng → panel); quyền theo PR-B | — | GIỮ (XM-2 chờ PTA) |

Tỉ lệ khớp (khung đã chụp a1 · a2 · b1 · b2/b3 · b4): 4/5 KHỚP = 80 % — DƯỚI cổng 90 % vì b2 (✓ hai lần, tên gạch, Chi tiết trống). Chờ PTA: sửa b2 trong PR này hay giữ [XM].

## Thao tác TRƯỚC → SAU PR

| Thao tác | Trước | Sau |
|---|---|---|
| QL xem việc một GV | chỉ qua link "Của một GV" (chip ✕) | nút "Chọn GV / TVV / BPXL / người" có tìm tên, số việc · quá hạn từng người; ✕ cạnh tên về việc của tôi |
| Xem việc đã xong | "Vừa xong 7 ngày" (chỉ Của tôi) | "Đã hoàn thành" 30 ngày, chia loại việc, Xem thêm; cả khi xem một người |
| Tìm việc theo HV / lớp / tên việc | không có | ô tìm + "Mọi lớp", áp cả đang làm và đã xong |
| Lọc một lớp từ hồ sơ lớp (`lop=`) | chip mã lớp ✕ | ô "Mọi lớp" hiện mã lớp + ✕ (cùng tham số) |
| Link `?nguoi=` ngoài đội | trang lỗi chung | lý do + "Về việc của tôi" |
| Của tôi · Của GV · Tất cả, Khẩn cấp, chi nhánh, + Task, + Giao việc, panel, Hoàn tác | có | GIỮ |

Không mất thao tác nào.

## Khác / [XM]
- [XM] Mã HV (PIS…) chỉ khớp ở Đã hoàn thành: dòng `/my-work` không mang mã HV; thêm vào `/my-work` = thêm trường mọi dòng, để PTA quyết.
- [XM] Tên dòng đã xong vẫn gạch (mockup không gạch).
- PR-D: chân "Việc cũ hơn 30 ngày ở Lưu trữ ›", "Tìm trong Lưu trữ · n việc ›".

## Tốc độ + compute
- Vào trang: KHÔNG gọi `/my-work/vua-xong` / `da-xong` (mục gập) — như trước khi mục gập; bộ chọn người gọi `/my-work/nguoi-chon` chỉ khi mở hộp.
- Tìm: ghi `q=` sau 300 ms (không gọi máy chủ mỗi phím); đang làm lọc tại máy (0 request); Đã hoàn thành MỘT GET mỗi bộ tìm · nhóm (21–23 câu, PR-B).
- Danh sách lớp của "Mọi lớp" lấy từ việc đã nạp (0 request).
