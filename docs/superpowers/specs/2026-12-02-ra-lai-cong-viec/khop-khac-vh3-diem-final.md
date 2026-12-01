# VH3 · Khối điểm Final ở Bàn giao môn (mockup v30 d18 không vẽ — GIỮ, đặt cân đối)

Ảnh: `docs/anh/vh3-diem-final/` — `cap-1440.png` (mockup d18 | web GVBM), `web-1280.png`, `web-375.png`, `gvcn-1440.png` (Bàn giao GVCN, dòng phụ thẳng mép).

## Hiện trạng đã kiểm (trước)
GVBM chỉ có việc SAU khi GVCN xác nhận (N78) nhưng máy chủ trả `diemMon = null` cho phiếu đã xác nhận → GVBM luôn thấy chuỗi chụp dài
"Final Test 66% (L 68 · R 64 · G+V 68 · P 64)" gãy dòng ("… P↵64)"), mỗi HV một kiểu; khối điểm có cấu trúc (lượt · Overall ✓/✗ · lưới kỹ năng, môn đang bàn giao đậm — mockup v11 đã duyệt) không bao giờ hiện.

## Truy vết

| Khung d18 | Thành phần | Kết quả |
|---|---|---|
| Tên HV trái, ô môn phải | giữ | KHỚP |
| (không vẽ) điểm dưới tên | `banGiao.ts`: tính `diemMon` cả cho phiếu đã xác nhận (`ketQuaTheoLo` vào cùng `stEm` / `diemCk`); web dùng `KetQuaBanGiao` sẵn có: "Final Test ✓ 80 %" + lưới 2 cột, môn bàn giao đậm | GIỮ — cân với hai ô môn |
| Dòng phụ "môn R · W · 0/3 HV" cỡ 14, thẳng mép tiêu đề | `BangGvbm` + `BanGiaoPanel` (GVCN) dùng `dau.dong2` thay `ngCanh` 12 px lệch 4 px | KHỚP |
| Chữ Kết quả của phiếu | lớp thường: đọc mới (như PR-S5F-a); FT: giữ chữ bản chụp | không đổi |

## Thao tác trước → sau
Không đổi thao tác (ô môn tự lưu khi rời ô, Chèn cho n HV, Việc tiếp ›, Head / QT mở việc GVBM → panel Bàn giao lớp như cũ).

## Tốc độ + compute
Mở panel Bàn giao môn khi đã có phiếu xác nhận: thêm lượt `standingFor` cho các em đã xác nhận (lớp thường vốn đã gọi `ketQuaTheoLo` cho nhóm này — nay truyền thêm map giữ kết quả, không gọi lần hai). Chỉ chạy khi mở panel, không ở /my-work.
