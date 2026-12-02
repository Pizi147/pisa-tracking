# VH3 · Rà workflow Vận hành — PR C (#2: Hoàn tác Lộ trình mới · Lớp khác · Ngay)

| Trước | Sau |
|---|---|
| Lộ trình mới chọn Lớp khác + Ngay bây giờ: HV chuyển lớp + đóng lộ trình cũ NGAY, không có Hoàn tác (lệnh `da_chuyen` → `hoanTac` 409) | Lần lưu chụp mọi dòng của HV như Chuyển lớp "Ngay hôm nay" (`dongDaoChuyenNgay` + lịch sử thi thật + lịch sử Target) → `dao`; nút "Hoàn tác" ở chân panel (giới hạn `HOAN_TAC_PHUT` phút như Học tiếp đổi lớp); Hoàn tác = HV về lớp + lộ trình cũ, lựa chọn về "chờ chọn", DB y như trước |
| Sau lưu / Hoàn tác panel Thi thật báo đỏ "Chọn một bước" dù chưa bấm Lưu | không (đặt lại trạng thái lỗi form) |

Giữ: Lộ trình mới giữ lớp → Hoàn tác như cũ (DELETE); Lộ trình mới hẹn Thứ Hai sau → Huỷ hẹn (không chụp).
Phép kiểm: `prSvLoTrinh` HT-3c — so cả DB trước / sau Hoàn tác (trừ nhật ký, chuông, ghi_dao) + hẹn không chụp.
Ảnh: `docs/anh/vh3-ltm-hoan-tac/` (đã lưu có Hoàn tác · sau Hoàn tác — QT, Dương Minh Quân UB FT 401 → MB FT 102 → về UB FT 401).
Tốc độ + compute: chỉ đường lưu Lộ trình mới đổi lớp ngay (hiếm, một HV) thêm lượt chụp dòng như Học tiếp đổi lớp — đo M13-6: trước < 150 (trần cũ) → 227 câu một lời gọi (trần phép kiểm 150 → 260). Không đụng đường đọc / /my-work.
