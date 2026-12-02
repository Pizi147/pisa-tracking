# VH3 · Rà workflow Vận hành — #11 Bàn giao đổi GV chỉ đòi HV GV cũ đã dạy (PTA chốt 02/12)

| Trước | Sau |
|---|---|
| Xác nhận bàn giao đổi GV đòi góp ý cho MỌI HV đang học lúc bấm — cả HV vào lớp sau khi GV cũ đã thôi dạy (GV cũ chưa từng dạy) → "Còn n HV thiếu góp ý", kẹt | Chỉ HV vào lớp không sau ngày hiệu lực đổi GV (`hieu_luc`). MỘT điều kiện `EM_GV_CU_DA_DAY_SQL` cho panel, Xác nhận, Công việc (`viecBanGiaoGv` — lọc tại chỗ, không thêm câu) và dải lớp (`daiChuyenLop` 'hv') |

Phiếu đã xác nhận vẫn đọc đúng các HV trong bản chụp (không đổi).
Phép kiểm: `prBanGiaoGv` B2 · VH3 #11 (HV vào sau hiệu lực không ở panel / Công việc; xác nhận được khi đủ HV GV cũ đã dạy).
Không đổi giao diện (danh sách HV ngắn lại khi có HV vào sau) — không ảnh cặp. Tốc độ + compute: không thêm câu.
