# ĐB-2 · Đồng bộ ngoài Công việc — hồ sơ lớp

Kiểm kê: `docs/superpowers/plans/2026-12-02-dong-bo-ngoai-cong-viec.md` (#1 thanh việc, #3 lưới điểm, #4 tab Ý thức, #7 tab Báo cáo PH, #8 Bàn giao).
N115: GIỮ khung trang hồ sơ lớp; chỉ đổi phần LÀM việc — "bấm bước → panel 60 %" (N101). PTA chốt 02/12: panel việc ở hồ sơ lớp rộng 60 % như Công việc. Ảnh (không commit): scratchpad session `cv4/` — `db2-*`.

## 0. Commit đầu (PTA rà #2438)
- Hàng hỏi chấm trùng: nền VÀNG nhạt `--soon-bg` + vạch trái `--soon` (trước bị nền surface của cột dính trong panel đè thành nền tối).
- Đang hỏi = chưa lưu → không hiện "Đang lưu…" dưới tên HV.
- Sửa kèm: cột Kết quả lớp thường trong panel trống khi chưa có / chưa đủ điểm (N98, như lưới FT CV-4); "Đã huỷ" vẫn hiện.

## 1. Soi từng lối làm việc ở hồ sơ lớp

| Lối | Thành phần | Thân panel | Làm |
|---|---|---|---|
| Thanh "Việc cần làm" (chip Case · n / Ý thức · n) | `ThanhViecLop` → `PanelViec` | đúng v30 (CV-2/4/6) | **SỬA** bề rộng → 60vw (≥ 1024) |
| Tab Ý thức & Phối hợp → "Xác nhận xử lý" · lô · khai bậc · tình hình | `ClassYThucCard` → `usePanelYThuc` / `LoYThucPanel` | đúng v30 (CV-6) | **SỬA** 60vw; khung tab GIỮ (N115) |
| Tab Báo cáo PH → viết | `TabBaoCaoPh` → `PanelVietBc` | đúng v30 (CV-6) | **SỬA** 60vw (trước 960) |
| Bàn giao (lớp · đọc lệnh · đổi GV) | `BanGiaoPanel` / `BanGiaoGvPanel` | chờ CV-5 | **SỬA** 60vw (chỉ bề rộng, không đụng thân) |
| Lưới "Điểm Mock Test của lớp" cuối trang · nút Nhập điểm | `KhoiDiemLop` / `LuoiChamLop` | phần của TRANG (không panel) | GIỮ; chấm trùng hỏi trong hộp (FT) / tại hàng (lớp thường) đã có |
| Case trong bảng HV (cột Case) | `NganCase` | CV-3 (session A) | — (chưa đụng) |
| Thông tin lớp · Phân công · thêm / sửa HV | panel riêng (không phải việc) | — | GIỮ 720 |

Cách làm: `PanelViec60` (context ở `ui/KhungPanel.tsx`) — `ClassOverviewPage` bọc đúng vùng mở panel việc; panel nổi đọc context → `lg:w-[60vw]`; hộp lồng (`longTrong`) giữ bề rộng riêng; < 1024 như cũ (640–1023 720 px, < 640 trọn màn).

## 2. Thao tác TRƯỚC → SAU

| # | Trước | Sau | Mất? |
|---|---|---|---|
| 1 | Panel việc ở hồ sơ lớp 720 px (Báo cáo PH 960) | 60 % bề ngang (≥ 1024) như Công việc | Không |
| 2 | Chấm trùng: hàng hỏi nền tối, chữ "Đang lưu…" dưới tên | Hàng vàng nhạt + vạch trái; không "Đang lưu…" khi đang hỏi | Không |
| 3 | Mọi thao tác hồ sơ lớp | Giữ (khung trang N115) | Không |

## 3. Bấm thử
- Chip "Ý thức · 7" → panel Xử lý 1/9 (864 px ở 1440, 768 px ở 1280, trọn màn ở 375); Báo cáo PH viết 864 px.
- Chấm trùng lớp thường trong panel Nhập điểm (Công việc) + Lịch Test: hàng vàng; Ghi đè / Giữ điểm đúng.

## 4. Tốc độ + compute
0 request mới (chỉ CSS / context). `/my-work` không đổi.
