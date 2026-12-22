# Đợt 9 · Đầu trang Công việc, việc con SOS, sửa nhỏ — khớp / khác

Mockup đã duyệt 22/12: `v49/dau-trang-cong-viec.html`, `v50/dot-9.html` (k=9, 10, 6), `v52/chi-nhanh-cong-viec.html` (ô chi nhánh, mới hơn v49).
Web: nhánh `claude/dot-9-dau-trang-cong-viec-2cbc55`, bản chép DB. Ảnh cặp 1440 và 1280 không commit (K14).

## Bảng truy vết khung → thành phần

| Khung mockup | Thành phần | Kết quả |
|---|---|---|
| Hàng 1: tiêu đề, ô chi nhánh, số việc, Đang theo dõi, Chờ duyệt, + Task, + Giao việc | `HoTroHocVienTab.tsx` (`cv-dau`), `OChiNhanh` ở `Filters.tsx` | KHỚP |
| Hàng 2: năm nhóm một hàng, tên ngắn dưới 760 px | `BangNhom.tsx`, `index.css` (`cv-nhom`) | KHỚP |
| Hàng 3: ô tìm tối đa 280, Lọc, Lưu trữ sát phải | `HoTroHocVienTab.tsx` | KHỚP |
| Đang theo dõi: "Tất cả · Đã giao n", hiện cả khi 0 | `TabTheoDoi.tsx` | KHỚP |
| Ô chi nhánh: cột dưới 640 px thành hàng riêng | `Filters.tsx`, `index.css` | KHỚP |
| SOS một HV: Mô tả việc chính → Nhận xét GV → Case gập → Mô tả → Kết quả | `KhuonThan.tsx` (ô `nhanXet`), `PanelBaoPhTvv.tsx` | KHỚP |
| SOS nhiều HV: Mô tả → Nhận xét GV → thanh Case gập → Kết quả | `KhoiEmBaoPh.tsx`, `KhungCasePa` | KHỚP; mũi tên thanh Case giữ sát mép phải như Case một HV |
| Ô "Thi tuần" khi phần đã huỷ | `HopNhapDiemHop.tsx`, `ONgay kieu="tuan"` | KHỚP |

## Thao tác TRƯỚC → SAU

| Chỗ | Trước | Sau |
|---|---|---|
| Lọc chi nhánh ở Công việc | trong hộp Lọc (Head), dải nút (GV) | ô cạnh tên trang; "Lọc · n" không đếm chi nhánh; đường dẫn `cn=` giữ |
| Ô chi nhánh các trang khác (Tổng quan, Phân tích, Lịch Test…) | kiểu cũ | cùng ô mới, cùng thao tác. Học viên & Lớp vẫn ô chọn kiểu khác |
| Số việc đầu trang | "Khớp n", "n việc đang làm" | luôn "n việc · m quá hạn" |
| Đang theo dõi / Chờ duyệt | có hàng phạm vi "Của tôi / Của GV / Tất cả" không tác dụng | bỏ hàng đó ở hai chỗ xem này |
| Đã giao | nút tròn, ẩn khi 0 | "Tất cả · Đã giao n" luôn có |
| Khẩn cấp | nút tròn nhỏ | nút cùng chiều cao hàng lọc |
| Trạng thái, Lưu trữ, ô tìm, + Task, + Giao việc | có | GIỮ |
| Nhận xét GV (SOS) | dưới Mô tả việc con; nhiều HV nằm trong Mô tả | trước Case; nút Dịch GIỮ; không nhận xét thì không có khối |
| Case việc nhóm SOS | dòng chữ trong Mô tả | thanh gập, tóm tắt trạng thái; bấm mở ra đúng các dòng cũ |
| Kết quả Progress / Final, vi phạm, chuyển lớp | | KHÔNG ĐỔI |
| Chọn lớp đến ở tuần cuối | "tuần học n" | "Lớp ở tuần cuối" màu vàng, không chặn; nhiều HV thêm dòng dưới ô lớp |
| Phân tích: việc sau thi | "Cập nhật kết quả thi thật" tính TVV + CX | TVV; Head làm thay vẫn ra Head |
| Nhập điểm phần đã huỷ | bỏ huỷ, giữ tuần cũ | thêm ô "Thi tuần", một thông báo gộp có Hoàn tác; Excel / API cũ như trước |
| Lưới Nhập điểm trong panel lớp | S bị vệt mờ che khi có cột W | thu cột HV, cột ô, cột W; lượt không có cột W không đổi. "vắng W3 NOV" xuống dòng trong ô, ô chỉ xem ghi "29 câu" dưới band (trước tràn sang ô bên, cắt "29/4") |
| Hồ sơ HV lộ trình "Khác" | đầu hồ sơ, thẻ Hành trình ghi mã "KHAC" | ghi tên lộ trình đã nhập |
| Quay lại học sang lớp khác khi lớp cũ còn chạy | tin ghi "lớp cũ đã kết thúc" | chỉ ghi khi lớp cũ kết thúc thật |
| Lộ trình ở lưới Thêm HV | LT1 · LT2 · RF | thêm "Khác", ô "Tên lộ trình" ngay dưới dòng; dán "Khác" nhận |
| Số lượng MT khi lộ trình "Khác" | gõ được nhưng bị bỏ qua | ẩn ở Lộ trình mới, Học tiếp, Sửa thông tin, Thêm HV; số đã lưu giữ nguyên |

## Ai nhận tin khi HV vào lớp (N329)

| Sự kiện | Người | Trước | Sau |
|---|---|---|---|
| Quay lại học, Lộ trình mới (giữ lớp) | GV bộ môn, Head | không | một tin để biết |
| Lộ trình mới, giữ lớp, không tạo việc | GVCN, BPXL | không | một tin để biết |
| Chuyển lớp, học lại sang lớp khác | GVCN lớp đến | tin là việc, có đẩy | như cũ |
| | GV bộ môn lớp đến | "Đã nhận n HV" | "chuyển vào lớp", để biết |
| | Head chi nhánh lớp đến | chỉ khi khác chi nhánh ("Đã nhận") | một tin để biết, cả khi cùng chi nhánh |
| Nhiều HV vào một lớp trong một lần | GV bộ môn, Head | "Đã nhận n HV" (GV) | một tin "Đã nhận n HV" / tin gộp của lượt |

Người bấm không nhận. Hoàn tác gỡ hết tin. "Để biết" chỉ vào chuông, không đẩy điện thoại.
