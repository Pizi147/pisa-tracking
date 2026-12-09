# PR C — N180: bấm tiêu đề cột để xếp HV trong hồ sơ lớp (khớp / khác)

Nguồn: `plan.md` N180 (chủ SP 09/12) · mở rộng ngoại lệ N123 ② · luật V5 "cấm điều khiển trong tiêu đề bảng" — chữ tiêu đề bấm được là ngoại lệ đã chốt ở N123 ② (Bảng vận hành), không thêm nút.
Không đổi bố cục, không mockup mới (plan.md 1.3b: chỉ đổi chữ tiêu đề thành bấm được, theo mẫu `NutXep` sẵn có của Bảng vận hành).

## Thao tác trước → sau

| Thao tác | Trước PR | Sau PR |
|---|---|---|
| Thứ tự mặc định HV (FT + lớp thường, 1440 + 375) | xếp theo **họ** (`localeCompare` cả họ tên: Bùi, Chu, Đặng…) | xếp **tên → tên đệm → họ** kiểu Việt (`soTenViet`, N123 ①: An, Anh, Bảo…). Chủ SP tưởng đã như vậy — nay mới đúng |
| HV đã lưu trữ | cuối danh sách | vẫn cuối, cả khi đang xếp theo cột |
| FT 1440: xếp theo L · R · W · S · Overall | không có | bấm chữ tiêu đề → giảm dần (▼), bấm lại → tăng dần (▲); `aria-sort` trên `th` |
| FT 1440: xếp theo Kết quả | không có | bấm "Kết quả": SOS mức cao trước (SOS 3 → 1) → Đạt → Chưa đủ dữ liệu; HV không xét (KCK dưới, đã nghỉ) cuối. FT không có "chưa đạt" ngoài SOS |
| FT 1440: xếp theo Học viên | không có | bấm "Học viên" đảo A–Z ↔ Z–A (kiểu Việt) |
| FT 375 | không có | bấm nhãn L / R / W / S / Overall trong ô điểm của thẻ (vùng chạm nới rộng, không mở thẻ); ▼▲ hiện ở mọi thẻ |
| Lớp thường 1440 | không có | bấm chữ môn của từng mốc (Progress L, Final R…), cột % và "Học viên" |
| Lớp thường 375 | không có | bấm chữ môn / % trong lưới của thẻ = xếp theo **mốc mới nhất có điểm** của em |
| Ô trống / không học | — | luôn cuối, cả hai chiều; cùng giá trị → theo tên kiểu Việt |
| Lọc chip (Tất cả · SOS · Chưa đủ dữ liệu · Chưa đạt · Có Case), Chọn nhiều, mở thẻ, ⋯, Nhập điểm | có | giữ nguyên, không đổi |

Không gọi API: xếp trên danh sách đã tải. Không thêm nút, không hàng nút xếp riêng. Thứ tự xếp không lưu qua lần tải trang (như Bảng vận hành).

## Khác / để sau

- **[KHÁC] 375 FT chưa xếp được theo Kết quả**: thẻ 375 không có nhãn cột "Kết quả" (chỉ huy hiệu Đạt / SOS ở góc), nên chưa có chỗ bấm. Muốn có thì cần quyết nơi đặt (vd bấm huy hiệu) → để PTA / chủ SP quyết, không tự thêm nút.
- **[KHÁC] Lớp thường không có cột SOS / Kết quả** trên bảng (SOS chỉ là màu ô điểm Progress) → xếp theo SOS ở lớp thường chưa có; xếp theo điểm từng môn của Progress cho thứ tự gần tương đương.
- Kiểm: `VH-8` trong `server/src/tests/prBangVanHanh.tests.ts` (thứ tự mặc định + có cột xếp + không hàng nút riêng).

## Ảnh cặp (không commit — scratchpad `anh-n180/`)

`n180-3-*` = MB FT 101 (33 HV), `n180-6-*` = MB FOU 12 (lớp thường). Mỗi lớp: `1440|375` × `truoc` (main) · `sau` (mặc định) · `sau-xep` (đã bấm Overall / R).
