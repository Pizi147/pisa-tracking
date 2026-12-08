# khop-khac — PR giao diện Case / PA (N157 web · L55 · CV-CT-CAT)

Đổi chữ + nút theo mẫu sẵn có (`.ly-do` lý do chặn cạnh nút — G2-14), không đổi bố cục → không mockup mới (plan.md 1.3b). Ảnh trước (main) | sau (PR), không commit, gửi PTA:
- `cap-cv-gvbm-1440.png` / `cap-cv-gvbm-375.png` — Công việc GVBM (Phạm Thu Trang) › Case & phương án: dòng Hồ Diệu Linh (Case tạo tay) "mô tả dài… · Thêm PA · Case ·…" (cắt chữ) → "Thêm PA · Case tự tạo · Pronunciation · S", cùng thứ tự dòng SOS (việc · lượt / loại · kỹ năng).
- `cap-case-3pa-1440.png` / `cap-case-3pa-375.png` — panel Case có 3 PA đang chạy (DB demo, thêm 3 PA qua API): "+ Thêm PA" bấm được (lưu mới báo lỗi) → nút tắt + "Đủ 3 PA đang chạy — hoàn thành hoặc xoá một PA trước." cạnh nút; 375 lý do xuống dòng riêng dưới tiêu đề (không gãy "Phương án · 3").

## Thao tác TRƯỚC → SAU
| Thao tác | Trước | Sau | Lý do |
|---|---|---|---|
| + Thêm PA khi Case đủ 3 PA đang chạy | bấm được, lưu thì máy chủ chặn | nút tắt + lý do + bước tiếp tại nút (`aria-describedby`) | N157 (chủ SP 09/12), lý do chặn đặt tại nút |
| + Thêm PA khi còn chỗ | có | giữ (vị trí, màu như cũ) | — |
| Chọn PA › Theo PA quy chế | chữ "PA của bạn dừng, kết quả giữ" | "PA quy chế chạy cùng PA của bạn" · "Hai PA chạy song song, mỗi PA có hạn và kết quả riêng." | N157: không khép PA GV nữa (máy chủ #2757) |
| Thẻ PA quy chế (CaseSosControls) | "PA của GV dừng" | "chạy cùng PA của GV" | như trên |
| Head duyệt "Giữ PA của tôi" (câu nếu từ chối) | "…PA của GV dừng." | "…cùng PA của GV." | như trên |
| Dòng Công việc của Case GV / Head tạo tay | tên = mô tả Case (dài, cắt) | "Case tự tạo", đứng sau việc (Thêm PA / Xác nhận PA) | L55 (ảnh 8, chủ SP 07/12); N110 đã ghi "cần gọn hơn thì Case tự tạo" |
| Đọc mô tả Case từ dòng | đọc (bị cắt) | rê chuột dòng (title = mô tả đầy đủ) · bấm mở panel | `reason` giữ nguyên |

## Đo
- Máy đo thẳng cột `cv-` (7 vai × 1440 / 375, mọi tab): 0 lỗi; gỡ miễn `CV-CT-CAT` khỏi `scripts/mien-do.json` (đã hết cắt).
- Tốc độ + compute: 0 request, 0 câu thêm — `themPaChan` máy chủ đã trả (#2757); `ten` dòng Case là hằng (bỏ `summary.trim()`).

## [XM]
- Tên "Case tự tạo" (chủ SP dùng cho Case GV tạo tay) trùng chữ trong vài thông báo lỗi máy chủ "Chỉ Case tự tạo từ kết quả Test…" (`sosAuto.ts:411, 1016`) — nghĩa ngược (Case máy tạo). Một khái niệm một tên: đề xuất đổi thông báo lỗi thành "Case tạo từ kết quả Test" — PTA / chủ SP quyết, không đổi trong PR này.
- Detector impeccable: 1 cảnh báo `text-[16px]` ở `DanhSachViec.tsx:276` — có từ trước, ngoài phạm vi.
