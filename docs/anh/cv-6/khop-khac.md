# CV-6 · Ý thức + Báo cáo PH — khớp / khác mockup v30

Mockup: `thiet-ke/v30/cong-viec.html` (d7 · d8 · d14 · d15 · g7; h1 `xu-ly-lo`, `da-thuc-hien`). Kế hoạch: `docs/superpowers/plans/2026-12-01-cong-viec-v30.md` mục 9.
Luật: N98 · N99 · N105 · N106 · N109 ② · N110 · N113. Ảnh cặp (không commit): scratchpad session `cv4/` — `cap6-*`.

## 0. Commit đầu (rà #2434, PTA chốt)
- Câu chấm trùng bỏ chữ thừa "Ghi nhận" (`thoiGianThongBao(…, nhanGhiNhan = false)`).
- Gỡ `emThieu` (máy chủ, chỉ Admin) + `gomEmThieu` / `tenPhuTrach` (shared) + phép kiểm cũ — không còn nơi dùng sau khi bỏ `PanelLopAdmin`.
- Ô "Tìm học viên" vào TRONG mục Speaking (nó chỉ lọc bài Speaking; đầu danh sách sẽ đọc như tìm mọi việc).

## 1. Truy vết khung → thành phần

| Khung mockup | Thành phần web | Làm | KHỚP |
|---|---|---|---|
| d7 đầu "Xử lý · {HV}" + "MB FT 101" | `XacNhanXuLyPanel` (`dau.tieu`; tên HV là link hồ sơ) | SỬA | ✓ |
| d7 khối Phụ trách · Theo dõi · Hạn | `KhoiGiaoViec` (CV-2) | GIỮ | ✓ |
| d7 "Vi phạm · 3" (ngày · vi phạm · người ghi) | `DongViPham` + ô tick chọn vi phạm | SỬA nhãn; GIỮ ô tick (chọn vi phạm đưa vào), nhãn trạng thái | ~ |
| d7 "Bậc xử lý" ⓘ — nút đoạn "{bậc kế} · kế tiếp · …" | `BoLocDoan v8` (thay hàng chip) · ⓘ = bậc hiện tại · bậc kế · TVV + hậu quả | SỬA; BỎ dải "Bậc hiện tại · Bậc kế · TVV" (N109 ② bớt badge) | ✓ |
| d7 Ngày · Người thực hiện · Mô tả | giữ form | GIỮ | ✓ |
| d7 Tuyến dưới Mô tả | `KhoiTuyen` chuyển xuống sau Bằng chứng | SỬA thứ tự | ✓ |
| d7 chân "Lưu xử lý" | `NutVaTiep` "Lưu xử lý" (+ "Lưu · việc tiếp ›" khi còn việc) | SỬA nhãn (trước "Xác nhận · REPORT 2"); trái trống → Nháp → Đang lưu / lỗi | ~ (giữ Đóng · việc tiếp) |
| d8 "Vi phạm bị trả lại · {HV}" + lớp | `PanelTraLai` | SỬA | ✓ |
| d8 "{TVV} trả lại · {lúc}" + khung lời | `PanelTraLai` | SỬA (luôn hiện trên đầu; trước có lúc chỉ trong Tuyến) | ✓ |
| d8 "Cách xử lý" nút đoạn Sửa rồi gửi lại · Giữ nguyên · Xoá vi phạm (· Thu hồi) | `BoLocDoan v8` | SỬA (thay hàng chip "Bạn chọn") | ✓ |
| d8 Ngày vi phạm · Môn · Mô tả vi phạm · Tuyến · Nhật ký | form sẵn có; Tuyến xuống cuối | SỬA nhãn + thứ tự; GIỮ ô "Vi phạm" (tên) + chip môn nhiều lựa chọn | ~ |
| d14 "Báo cáo PH · {lớp}" + "Tháng 11" | `PanelVietBc` (tên phần sang tab) | SỬA | ✓ |
| d14 khối Phụ trách · Hạn | `KhoiPtHan` mới (ui, `.kgv`) — chỉ khi mở từ Công việc | THÊM | ~ (không Theo dõi — XM-1) |
| d14 danh sách "HV · n" khung viền; ✓ đủ; viền vàng nét đứt nháp (N98) | `PanelVietBc` | SỬA (bỏ chữ "✓ đủ" / "nháp") | ✓ |
| d14 tab Chung · Listening ✓ · Reading | `TabPhan` mới — đổi phần tại chỗ (đẩy lưu trước) | THÊM | ✓ |
| d14 tiêu chí: tên trên, 5 mức hết bề ngang (N99) | `HangThang` + `.thang-bc.rong` | SỬA | ✓ |
| d14 "Đặt nhanh · ô trống" | "Cả n tiêu chí" (đặt mọi tiêu chí một mức) | GIỮ | ~ |
| d14 chân "còn 5 / 6 HV" · "Lưu · HV tiếp ›" | `PanelVietBc` chân | SỬA (bỏ "Tiếp: {HV}" + Đóng — HV kế ở title nút; đóng bằng ✕) | ✓ |
| d15 Head mở phần GV khác → Phụ trách = GV đó | `PanelVietBcViec` (`nguoi`) | SỬA | ✓ |
| g7 375 | dải chọn HV ‹ ô tìm › (GD-5) giữ; tab + 5 mức full | GIỮ / SỬA | ~ |
| h1 `xu-ly-lo` danh sách HV trái + "Lưu · HV tiếp ›" | `LoYThucPanel` (xác nhận cả lô một lần + Sửa riêng) | GIỮ (XM-2); đổi tên "Xử lý vi phạm" (N110) | ✗ |
| h1 `da-thuc-hien` | `DaThucHienPanel` tên "Thực hiện xử lý" (N110) | SỬA tên | ~ |
| Nhật ký ở Báo cáo PH | — | BỎ (XM-1) | ✗ |

**KHỚP ước tính: 19 / 22 khung ✓ hoặc ~ có lý do → ~ 90 %.**

## 2. Thao tác TRƯỚC → SAU

| # | Trước | Sau | Mất? |
|---|---|---|---|
| 1 | Xử lý: "Cách xử lý" hàng chip 4 cách | "Bậc xử lý" nút đoạn; cách không dùng được ẩn (trước: chip mờ) | Không |
| 2 | Xử lý: dải "Bậc hiện tại · Bậc kế · TVV" | Trong ⓘ "Bậc xử lý" + mục đầu "{bậc kế} · kế tiếp" | Không (đổi chỗ) |
| 3 | Xử lý: nút "Xác nhận · REPORT 2" | "Lưu xử lý" (bậc ở nút đoạn) | Không |
| 4 | Trả lại: "Bạn chọn" chip | "Cách xử lý" nút đoạn ("Giữ nguyên" thay "Giữ nguyên + trả lời" — ô Trả lời TVV vẫn hiện khi chọn) | Không |
| 5 | Báo cáo PH: đổi phần chỉ khi xong ("Phần tiếp ›") | Tab phần ở đầu form, đổi bất cứ lúc (lưu phần đang viết trước) | Thêm |
| 6 | Báo cáo PH chân: "Tiếp: {HV}" · Đóng · Lưu · HV tiếp › | "còn n / N HV" · Lưu · HV tiếp › (HV kế ở title; đóng = ✕ / Esc) | Bỏ nút Đóng trùng ✕ |
| 7 | Báo cáo PH: tên HV + nhãn Đủ / Nháp trên form | ✓ / viền vàng ở danh sách (tên còn cho trình đọc màn) | Không |
| 8 | Speaking: ô Tìm HV giữa các mục | Trong mục Speaking | Không (đổi chỗ) |
| 9 | Mọi thao tác khác (tick vi phạm, Chèn, Bằng chứng, Không xử lý, Đề xuất Head, Hoàn tác, Thu hồi, Cả n tiêu chí, Chèn "Bạn đã ghi", sửa Điểm) | Giữ | Không |

## 3. [XM] — cần PTA chốt
- **XM-1** Báo cáo PH chưa có bản ghi giao việc → khối chỉ Phụ trách · Hạn, không Theo dõi / Nhật ký (như việc chấm, CV-4 XM-1).
- **XM-2** Xử lý vi phạm lô: mockup h1 vẽ từng HV + "Lưu · HV tiếp ›"; web xác nhận cả lô MỘT lần (+ "Sửa riêng" từng HV) — ít bước hơn, giữ. Đổi sang kiểu mockup = đổi luồng → chờ chủ SP.
- **XM-3** Hàng vi phạm ở d7 còn ô tick + nhãn "Quá hạn n ngày" + chip môn (mockup chỉ ngày · tên · người) — ô tick là thao tác chọn vi phạm đưa vào, nhãn là trạng thái thật; giữ.

## 4. Tốc độ + compute
0 request mới: khối Báo cáo PH đọc trang đã nạp (`TrangBc`); tab phần dùng lại `GET …/bao-cao-ph/phan` như "Phần tiếp ›" cũ. `/my-work` bớt trường `emThieu` (Admin) — JSON nhỏ hơn, cùng số câu.
