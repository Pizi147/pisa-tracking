# KC-4 (N128 ④) · Bỏ trang "Bảng giao việc" — việc giao tay MỘT nơi: Công việc

Luật: N128 ④ (chủ SP 02/12: "việc giao tay MỘT nơi: Công việc — bỏ trang Bảng giao việc riêng, đường dẫn cũ tự chuyển về"), N100. Không mockup mới: bố cục Công việc giữ
nguyên (mockup v30 a5 / d22 — tab Vận hành, Của tôi · Của GV · Tất cả, mục "Việc được giao"); thêm một nút "Nhóm…" theo mẫu nút đầu mục sẵn có.
Ảnh CẢ MÀN (scratchpad, không vào repo): `C:\Users\Admin\AppData\Local\Temp\claude\31af3f8fd8a04594\e0b5cba5-c09e-4c59-b8e3-856d71a3f98d\scratchpad\anh\kc4-head-{ds,panel}-{1440,1280,375}.png` ·
`…\anh\kc4-qt-nhom-1440.png` (hộp Nhóm) · `…\anh\kc4-head-tao.png` (lối "tạo việc từ báo cáo" mở sẵn "+ Giao việc").

## Gốc (đã kiểm)

- `/cong-viec/van-hanh` (`TasksBoard`) là nơi DUY NHẤT thấy việc Vận hành của NGƯỜI KHÁC: `viecGiaoChoToi` chỉ đọc `assignee = tôi` → Head / QT / CX không thấy, không sửa hạn /
  đổi người việc mình đã giao ở Công việc (cũng là chỗ ⑦ còn hở).

## Sửa

| Chỗ | Sửa |
|---|---|
| Máy chủ `viecGiaoChoToi` | "Tất cả" của người quản lý Vận hành (Head / QT / CX): thêm vế việc Vận hành đang mở của người khác (kể cả người giữ đã nghỉ) — CÙNG tập bảng cũ: chỉ việc GỐC (`parent_task_id IS NULL`), không việc con của Ý thức / nguồn khác (`cha_loai IS NULL`); phạm vi chi nhánh lọc TRONG SQL bằng cùng hàm `phamVi` của bảng cũ (Toàn hệ thống + chi nhánh trong phạm vi; lọc một chi nhánh: chi nhánh đó + Toàn hệ thống). CÙNG câu (một vế UNION), 0 request thêm. Đo ×1 (22 lượt, trung vị): QT / Head / CX ~190 ms trước ↔ sau, không đổi rõ (rà bảo mật PTA) |
| `dongVanHanh` | dòng đứng tên người giữ (`ownerId`), `mine` đúng người |
| `lamThayCua` | `mgmt` = `quanLyVanHanh` chi nhánh việc → mở panel thật, sửa hạn / người / Khẩn |
| Web `CongViecPage` | `/cong-viec/van-hanh` (+ `?mo-viec`) → `/cong-viec?nguoi=tat-ca&nhom=van-hanh`; `open=<id>` → mở việc tại chỗ; `tao=1[&nhom&baoCao&periodId]` → mở sẵn "+ Giao việc" điền nhóm / báo cáo kỳ họp; `cn` giữ. GV được giao: mở việc tại chỗ |
| `HoTroHocVienTab` | "Tất cả việc đã giao ›" → nút **Nhóm…** (cùng hộp `HopNhomViec`, đọc nhóm khi bấm) ở đầu mục Vận hành / trạng thái rỗng |
| `MgmtTasksPage` | xoá `TasksBoard` + phần chỉ nó dùng (~330 dòng); GIỮ panel việc (`NganViecVanHanh`), form "+ Giao việc" (`CreateTask`) |
| `DanhSachViec` | dòng Vận hành: tên có " · " không lặp ở dòng phụ (lộ ra khi dòng người khác hiện ở Tất cả) |
| Tổng quan | "việc Vận hành cần quyết định" → nút "Mở việc Vận hành" về Công việc › Vận hành › Tất cả |
| Hướng dẫn QL / CX | bỏ màn "Bảng giao việc"; mục "Giao việc, theo dõi vận hành" trỏ Công việc › Vận hành › Tất cả, "Chỉ cho tôi" = nút "+ Giao việc" (`data-hd="cv-giao-viec"`) |

## Bảng thao tác TRƯỚC → SAU

| Thao tác | Trước (Bảng giao việc) | Sau (Công việc › Vận hành) |
|---|---|---|
| Xem việc đã giao của mọi người | bảng riêng | **Tất cả** (chia theo nhóm / hạng mục như mục Vận hành sẵn có) |
| Mở việc, sửa hạn / người / Khẩn / việc con / lặp / tệp | panel `NganViecVanHanh` | cùng panel, tại chỗ |
| + Giao việc | nút đầu bảng | nút đầu trang (đã có từ N62) |
| Nhóm… (tạo / đổi tên / sắp / ẩn nhóm) | nút đầu bảng | nút **Nhóm…** đầu mục Vận hành |
| Tạo việc từ báo cáo kỳ họp (Họp đơn vị, đang tắt) | `?tao=1&nhom&baoCao` mở form | cùng tham số → mở sẵn "+ Giao việc" ở Công việc |
| Lọc chi nhánh | ô chi nhánh của bảng | ô Chi nhánh của Công việc |
| Lọc người phụ trách | ô người | **MẤT một phần**: "Của GV" chọn một GV (không chọn được người không dạy — Admin, TVV, CX); "Tất cả" có cột Phụ trách để đọc |
| Dải 4 số lọc (Quá hạn · Chờ người khác · Cần quyết định · Vừa hoàn thành 7 ngày) | dải số bấm lọc | **MẤT — PTA đồng ý 02/12**: quá hạn tô đỏ + đếm "n quá hạn" ở đầu mục, chip Khẩn cấp; "Vừa hoàn thành" = mục "Vừa xong" (7 ngày); "Chờ người khác / Cần quyết định" xem ở Bảng vận hành (Phân tích, N122) |
| Lọc trạng thái "Đã xong / Mọi trạng thái" | ô trạng thái | **MẤT — PTA đồng ý**: Công việc chỉ việc đang mở; việc đã xong ở "Vừa xong" (7 ngày) và Bảng vận hành (N122) |
| Lọc theo kỳ cập nhật (`periodId`, tuần có cập nhật) | lối từ Họp đơn vị | **MẤT**: Họp đơn vị đang tắt (`HOP_DON_VI_BAT`); lối "tạo việc từ báo cáo" vẫn giữ (mở "+ Giao việc" điền báo cáo + kỳ) |
| Đếm việc con trên dòng ("2/5 việc con") | cột của bảng | **MẤT trên dòng**: việc con xem trong panel việc chính (mục Việc con có đếm n/m); dòng Công việc không vẽ đếm cho việc người khác — đề xuất PR khung KC-5 theo mockup a5 |
| Gập / mở hàng nhóm (nhớ theo người) | có | mục Công việc gập / mở (nhớ theo người) — có sẵn |

## [XM] / để sau

- Dải 4 số lọc + lọc "Đã xong": PTA đồng ý bỏ (02/12). Lọc kỳ cập nhật, lọc người không dạy, đếm việc con trên dòng: mất như bảng trên — PTA / chủ SP quyết có cần bù.
- Panel việc tay còn khối "Trạng thái" trống (N100 bỏ Tạm ngưng) — PR khung KC-5.
- Link builder cũ (`/tien-do-cong-viec`, chỉ số Vận hành, chuông) vẫn tạo `/cong-viec/van-hanh?open=…` — đường này tự chuyển (phép kiểm cũ giữ nguyên).
