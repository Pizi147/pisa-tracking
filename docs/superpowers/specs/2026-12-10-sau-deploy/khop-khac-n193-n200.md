# Khớp / khác — N193 + N200 (một PR)

Luật: `plan.md` N193, N200 (chủ SP 10/12). Không đổi bố cục → không mockup mới; dùng lại dòng gộp + panel lô sẵn có (TUYEN-2, N171).
Ảnh (không commit, scratchpad PR): `truoc-tvv-*`, `sau-tvv-*`, `sau-tvv-panel-*`, `truoc-head-*`, `sau-head-*` (1440 + 375).

## N193 — Báo PH chuyển lớp gộp theo lớp mới × tuần vào

| Chỗ | Trước | Sau |
|---|---|---|
| Khoá gộp (`nguonBaoPh`) | lớp CŨ × "Chuyển lớp" | lớp MỚI × "Chuyển lớp" × tuần vào (`gopNguon = chuyen_lop:{nhãn}:{tuần}`) |
| Cột Lớp của dòng | lớp cũ (FOU 22, FOU 23, FOU 24 — 3 dòng) | lớp mới: "MB BE 09 · 3 HV · vào W4 SEP" + "MB BE 09 · Nguyễn Phương Thảo · W3 SEP" |
| Dòng em (lẻ / trong lô) | "Lên MB BE 09" | "Lên lớp từ MB FOU 24" · "Lên FT từ …" · "Học lại từ …" · "Từ …" (đổi lớp ngang) |
| Panel lô | "Gọi PH báo chuyển lớp · n HV", em ghi "vào {tuần}" | lô một lớp cũ: như cũ "{cũ} → {mới}"; lô nhiều lớp cũ: tiêu đề "Gọi PH báo chuyển lớp", dòng phụ "MB BE 09 · vào W4 SEP", em ghi "từ {lớp cũ}" |
| Việc được giao (`dongViecGiao`) | lớp nguồn | cùng luật (lớp mới × tuần) |
| Máy chủ | một việc mỗi HV | giữ nguyên (hạn, dữ liệu, Tuyến không đổi) |
| "Chọn bước tiếp" | đã gộp theo lớp × người (CV-M1, panel "Thi thật") | giữ nguyên — đã đúng luật, không sửa |

Số việc đầu trang giảm theo dòng gộp (seed TVV Lê Thu: 11 → 10; Head Vy: 24 → 25 vì lô FOU 25 → BE 05 có hai tuần vào W3 / W4 → hai dòng — đúng luật "lớp mới + tuần vào").

## N200 — sửa lệch luật ↔ web (bản Word chuyển tiếp lộ trình)

| Ý | Trước | Sau |
|---|---|---|
| ① chữ chờ | "Chờ Head / TVV chọn bước tiếp" | "Chờ chọn bước tiếp" (PanelSauThi, CacLoTrinh, NganTongKet, PanelBuocTiep, Hướng dẫn QL) |
| ② Lộ trình mới · Giữ lớp | luôn tạo việc GVCN + BPXL nhận thông tin | ô **"Tạo việc · GVCN, BPXL nhận thông tin"** mặc định KHÔNG tích (L32); không tích → chỉ chuông GVCN. Chuyển lớp khác: như cũ. Máy chủ mặc định cũ (`TAO_VIEC_MAC_DINH`) giữ cho lệnh không gửi cờ |
| ③ lý do tự đóng | Case "Kết thúc lộ trình" · PA "Dừng — kết thúc lộ trình" | một tên "Kết thúc lộ trình" (mã `ket_thuc_lo_trinh` giữ) |
| ④ em chưa có TVV | xem trước + chuông "không bàn giao" về Head | TVV → Lead TVV → Head (N76b) như lúc sinh việc thật; xem trước ghi đúng vai |

## Bảng thao tác TRƯỚC → SAU

| Thao tác | Trước | Sau |
|---|---|---|
| TVV báo PH nhiều em cùng sang một lớp | mở 2–3 dòng lẻ theo lớp cũ | mở MỘT dòng lớp mới → panel lô ghi từng em |
| Chốt Lộ trình mới Giữ lớp | tự sinh 2 việc | tích "Tạo việc" khi cần; mặc định chỉ chuông GVCN |
| Nút lùi panel ("‹ Thi thật"…) | chữ ngắn bị bẻ hai dòng ở 1440 (max-width % trong nút co theo chữ) | một dòng; tên dài ở 375 vẫn xuống dòng trong nút, không tràn (`KhungPanel` `ChuLui`) |
| Chữ "Khi lưu" cuối khối Học tiếp / Lộ trình mới | chữ mồ côi (ⓘ đã ẩn trong panel theo L15) | bỏ — hậu quả đã nằm ở nhãn nút / ô ("Mở lộ trình LT2", "Tạo việc · …") |
| Mọi thao tác cũ (Ghi báo PH, Bỏ việc, Tuyến, Giao lại, Hoàn tác) | có | giữ nguyên — không mất thao tác |

## Tốc độ + compute

- `/my-work`: **0 câu thêm** — N193 thêm một cột subselect (`lc_dich_id`) vào câu Trao đổi với PH sẵn có; câu việc được giao đổi nội dung cột `tao` / `phan` (lớp mới, JSON [mã, tuần]) không thêm cột. Seed TVV 28: ~10 ms máy chủ trước / sau.
- N200 ④: `leadTvvCua` — tối đa +1 câu mỗi request (nhớ trong request `nho`), chỉ khi em chưa có TVV; không đụng `/my-work`.

## [XM] / để sau

- Không có.
