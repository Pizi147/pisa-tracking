# PR-36 · Chân panel một mẫu + hạn — khớp / khác

Nguồn: `01-loi.md` RC09 · RC10 · RC14 · RC17 · RC18 · RC21, `02-ke-hoach.md` mục PR-36 + quyết định chủ SP 17/12 (mục 3 ①: RC09). Không mockup (theo mẫu chân `KhungPanel`).
Ảnh trước / sau (KHÔNG commit, K14) ở scratchpad session: `truoc/`, `sau/` — 44 ô (loại việc × trạng thái × vai), mỗi ô 1440 + 1280 + panel dài.

## Sửa

| Mã | Sửa | Kiểm |
|---|---|---|
| RC09 | Công tắc "○ Hoàn thành" (N113) báo lên chân panel: việc chưa xong → "Việc tiếp ›" / "Việc kế: …" thành nút phụ; đã ghi Kết quả mà chưa Hoàn thành → chân có nút chính "Hoàn thành" (cùng đường bấm công tắc, có Hoàn tác). Xong → "Việc tiếp ›" lại là nút chính. Việc chính SOS mang `ketQua` vào khối để chân biết đã ghi | ảnh `sau/21`, `31`, `36`; `sau/rc09-27-coKq`, `rc09-27-daXong` |
| RC10 | Form trong thẻ PA (Xác nhận PA, Kết quả PA / Kết quả cuối) đưa hàng nút xuống chân panel ngoài — thấy ngay khi mở. Hai form cùng mở (Case Listening + Reading xếp chồng): form đầu lên chân, form sau giữ nút tại chỗ, dính đáy khi cuộn tới (`.hang-luu-dinh`). Thân HV đang ẩn (CaseLo) không lên chân | ảnh `sau/00`, `01`, `09` |
| RC14 | Thẻ PA quá hạn: bỏ "quá hạn n ngày", hạn qua `<Han>` (dd/mm/yy) | `sau/00`, `09` |
| RC17 | Bỏ "Tự lưu khi ngừng gõ" (ô ghi tại chỗ Case), hộp "… là MT cũ…" ở Nhập điểm theo lớp (đã có ở "?"), chân Trao đổi với PH "Còn thiếu Kết quả ↑" | DL-5 |
| RC18 | ⓘ cạnh "PA đang chạy" — đã không còn trên main | — |
| PR-47 báo | Câu lỗi gửi bình luận bị chân panel che → cuộn vào tầm nhìn trên chân + nút thật "Thử lại" (K5); nút ô soạn giữ "Gửi" (không hai nút cùng việc) | `sau/bl-loi-1440`, `bl-loi-1280` (giả lỗi 500, Thử lại → gửi được) |
| Bấm thử | Kết quả PA, HV hai PA: chân thuộc form mở SAU CÙNG (form vừa bấm "Ghi kết quả"), form kia giữ nút tại chỗ — trước đó "Lưu nháp" ở chân ghi nháp rỗng vào PA đầu. Xếp lịch họp xong: "Việc tiếp ›" thành nút chính như panel khác. CaseLo không đăng ký trùng thân HV (StrictMode vẽ hai khối Case) | `sau/pa2-truoc-luu` (PUT đúng PA 1439, `partial`); `sau/xl-xong`, `xl-chua` |
| PTA báo (K9) | Danh sách Công việc khi panel mở: việc không lớp, không chi tiết (vd TVV "Hẹn PH họp lại") thụt vào cột lớp trống → tên sát trái như dòng khác | đo lề tên: trước 100 px, sau 16 px (= dòng có lớp); `sau/kl2-1440`, `kl2-1280` |
| (f) | Nhóm "Phương án" đếm theo dòng HV (`donViDem`), như Kết quả PA | GN-9 |

## Thao tác TRƯỚC → SAU

| Thao tác | Trước | Sau |
|---|---|---|
| Việc có công tắc, chưa xong | Chân: Đóng · **Việc tiếp ›** (đậm) | Đóng · Việc tiếp › (phụ) |
| Đã ghi Kết quả, chưa Hoàn thành | Chỉ công tắc đầu panel | Thêm **Hoàn thành** (chính) ở chân; công tắc giữ |
| Đã Hoàn thành | Đóng · Việc tiếp › | Như trước |
| Kết quả PA / Xác nhận PA mở từ Công việc | Nút lưu cuối thẻ PA, phải cuộn | Nút lưu ở chân panel |
| Giữ nguyên | Lưu nháp, Lưu · việc tiếp ›, HV tiếp ›, ⋯, Hoàn tác, Đóng | Giữ |

## Chưa làm trong PR này (tệp của PR khác)

| Chỗ | Tệp | PR |
|---|---|---|
| "Tự lưu khi rời ô" · ngày 27/11/2026 lẫn 27/11/26 (RC21, ảnh 059) | `classes/BanGiaoPanel.tsx` | PR-46 |
| Chân 3 nút "Lưu · Lưu · việc tiếp › · Hoàn thành", "Đã thực hiện" dưới nếp gấp (yt_thuc_hien, khai_bac) | `yThuc/*` | PR-48 |
| "Xác nhận xử lý · 4 HV" dưới nếp gấp ở 1280 | `yThuc/LoYThucPanel.tsx` | PR-48 |
