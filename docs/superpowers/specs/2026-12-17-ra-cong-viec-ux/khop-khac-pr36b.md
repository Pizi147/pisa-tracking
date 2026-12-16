# PR-36b · Chân panel tiếp — khớp / khác

Nguồn: `plan.md` Việc để sau 17/12 đêm (PR-36 #3152): (a)–(g) + phần yThuc của `khop-khac-pr36.md` "Chưa làm". Không mockup (theo mẫu chân `KhungPanel`). Bấm thử mức ② GỌN.
Ảnh (KHÔNG commit, K14) ở scratchpad session: `sau-thu/` (a, c), `sau-36b/` (5 ô × 1440 + 1280 + panel dài).

## Sửa

| Mục | Sửa | Kiểm |
|---|---|---|
| (a) | Việc tay: khối giao việc nhận `ketQua` → ghi Kết quả xong, chân có **Hoàn thành** (chính) như việc khác | `sau-thu/a1-viec-tay-kq` (chân: Đóng · Hoàn thành) · R36b-a |
| (b) | Hoàn thành → ô Kết quả bỏ "✓ Đã lưu · Hoàn tác" (Hoàn tác còn ở toast Hoàn thành) | `sau-thu/c1-xong` · R36b-b/e |
| (c) | Mở lại việc quá hạn (máy chủ dời hạn → hôm nay + 3) → ô Hạn "**✓ Đã đổi hạn · Hoàn tác**" (Hoàn tác trả hạn cũ) | `sau-thu/c2-mo-lai-1280` (15/12 → 20/12/26) · R36b-c |
| (d) | Mở việc đã xong theo link / F5 (`moViecTheoKhoa`) trả thêm `mine` → vẫn "Việc tiếp ›" (trước coi là việc theo dõi) | U27 `sos_cha:2908` xong → tải lại: Đóng · **Việc tiếp ›** · N251a-2 |
| (e) | Ô chữ tự lưu (Kết quả, Mô tả, biên bản…): bỏ "Huỷ · Lưu"; Esc = lưu (không mất chữ) | `sau-thu/a1` (Esc → "✓ Đã lưu 05:36 · Hoàn tác") · R36b-b/e |
| (f) | Hoàn tác ở toast so bản danh sách mới nhất → dòng việc chính SOS không biến sau Mở lại → Hoàn tác | dòng còn "✓ Xong 17/12/26" · R36b-f/g |
| (g) | CX: mặc định "Của tôi" chốt lúc mở trang → làm xong việc cuối + "Việc tiếp ›" không nhảy sang "Tất cả". Tải lại trang thì theo K3-25 (CX hết việc → Tất cả) | R36b-f/g |
| Mục 12 | Chân không làm mờ "Lưu · việc tiếp ›" (chỉ nút đi "Việc tiếp ›"); Đã thực hiện / Khai bậc (form hoàn thành riêng, `htRieng`) không thêm "Hoàn thành" của công tắc → chân **Đóng · Lưu · Lưu · việc tiếp ›** | `sau-36b/00-…-1280` · R36b-12 |
| Mục 12 | Xử lý vi phạm cả lớp: "Xác nhận xử lý · n HV" xuống chân panel (thấy ngay ở 1280); xong hết → chân chỉ Đóng + "✓ Đã lưu n HV" | `sau-36b/02-…-1280` · R36b-12 |

## Thao tác TRƯỚC → SAU

| Thao tác | Trước | Sau |
|---|---|---|
| Việc tay đã ghi Kết quả | Chân chỉ Đóng | Đóng · **Hoàn thành** |
| Sửa ô Kết quả / Mô tả | Huỷ · Lưu dưới ô; Esc bỏ chữ | Không nút; rời ô / Esc đều lưu; "✓ Đã lưu · Hoàn tác" |
| Mở lại việc quá hạn | Hạn tự đổi, không báo | "✓ Đã đổi hạn · Hoàn tác" tại ô Hạn |
| Đã thực hiện (yt_thuc_hien) | Đóng · Lưu · Lưu · việc tiếp › (mờ) · Hoàn thành | Đóng · Lưu · **Lưu · việc tiếp ›** |
| Xử lý vi phạm cả lớp | Nút cuối thẻ, phải cuộn | Nút ở chân panel |
| Giữ nguyên | Công tắc "○ Hoàn thành" đầu panel, Hoàn tác toast, Việc tiếp ›, ⋯, Đóng | Giữ |

## Chưa làm

| Chỗ | Lý do |
|---|---|
| (h) | Chờ chủ SP trả lời (sáng 18/12) |
| "PR riêng sau" của plan.md (① 3 tin Head một lần bật / tắt, ② Trao đổi PH Final…) | Ngoài phạm vi PR-36b |
| Ô chữ đọc cho trình đọc màn hình ngày giờ thô `2026-12-16T22:36…` (`OChu` `luc` sr-only, có từ trước) | PR nhỏ: định dạng dd/mm/yy hh:mm |
