# CV-2 · Khung panel việc chung — khớp / khác mockup v30

Mockup: `thiet-ke/v30/cong-viec.html` (d9–d13 · d21–d24 · e1–e2 · f1–f16 · g2–g4). Kế hoạch: `docs/superpowers/plans/2026-12-01-cong-viec-v30.md` mục 5.
Luật: N95 · N97 · N100 · N102 · N105 · N112 · N113. Máy chủ: CV-M2a (#2427) — `POST …/hoan-thanh`, `PUT …/chu`, `hoanThanh` · `ketQua` · `viecChinh` · `conMo`.
Ảnh cặp (không commit): scratchpad session `cv2/` — d9 · d11 · d22 (1440) · g2 (375).

## 1. Truy vết khung → thành phần

| Khung mockup | Thành phần web | Làm | KHỚP |
|---|---|---|---|
| Khối đầu `.kgv3` (N113): ô Trạng thái trái · Phụ trách · Theo dõi / Hạn + Khẩn cấp | `KhoiGiaoViec` (DÙNG CHUNG ~12 panel) | SỬA bố cục | ✓ |
| Nút "Đang làm" ⇄ "Hoàn thành" + "còn n việc con" (N100, N112) | `KhoiGiaoViec` `.nut-ht` → `POST …/hoan-thanh` (việc tay: `/mgmt-tasks/:id/update`; việc chính SOS: `viec-chinh/hoan-thanh`) | THÊM | ✓ |
| Theo dõi "Vy, Tâm +1 ▾" — chọn / xoá tại chỗ (N102) | `DongTheoDoi gon` | SỬA | ✓ |
| Hạn bấm = gia hạn · Khẩn cấp cạnh ngày | `DongHan` (ô bấm sẵn có) + `.nut-khan` | SỬA | ✓ |
| Ba khối chữ: Mô tả việc chính (gập ở việc con) · Mô tả việc con · Kết quả / ghi chú — bấm chữ là sửa, chân lưu Nháp / Đang lưu… / ✓ Đã lưu hh:mm / lỗi giữ chữ | `KhoiChu` + `OChu` → `PUT …/chu` | THÊM (thay dòng Mô tả + nút Sửa) | ✓ (chữ trơn — xem XM-2) |
| ⋯ đầu panel (N97) | `MenuDong giuMenu` | SỬA: ⋯ luôn là menu kể cả một mục | ✓ |
| Đầu panel: tên · dòng phụ riêng | `KhungPanel` | SỬA: phần phụ xuống dòng riêng; không lặp Phụ trách / Hạn khi thân có khối | ✓ |
| Khối Tuyến: bấm dòng bung, bấm TÊN bước mở việc có "‹" (N95) | `KhoiTuyen` + `MoViecBuoc` (Công việc) | THÊM | ~ (xem XM-3) |
| Trao đổi với PH (một việc) | `PanelBaoPhTvv` | SỬA: bỏ form Kết quả · Ngày · Nội dung → khối Kết quả + nút trạng thái | ✓ |
| Kết quả meeting · Hỏi tình hình · Nhận thông tin | `PanelMeeting` · `PanelHoiTinhHinh` · `PanelNhanTin` | SỬA tương tự | ✓ |
| Việc chính SOS (d9) | `PanelViecChinhSos` | SỬA: khối đầu chung + Mô tả việc chính bấm-là-sửa + Tuyến | ✓ (không Kết quả — XM-4) |
| Việc tay (d22) | `NganViecVanHanh` | SỬA: nút trạng thái, Mô tả bấm-là-sửa, Dừng việc vào ⋯ | ✓ (không Kết quả — XM-4) |
| Nhật ký gập | `LichSuGap tieuDe="Nhật ký"` | SỬA nhãn | ✓ |
| 375: khối đầu hai cột, nhãn trên giá trị (g2) | CSS `.kgv` < 640 | SỬA | ✓ |
| Xếp lịch họp (d12) · Thực hiện xử lý · Phối hợp lô | giữ form của luồng (ngày giờ họp · ngày / người thực hiện) | GIỮ | — |

## 2. Thao tác TRƯỚC → SAU

| # | Trước | Sau | Mất? |
|---|---|---|---|
| 1 | Trao đổi với PH: chọn "Đã báo PH" + Ngày + Nội dung → Lưu / Lưu · việc tiếp | Ghi Kết quả / ghi chú → bấm Hoàn thành (ngày = hôm nay) · bấm lại = mở lại | **Bỏ ô Ngày** (N100: ghi ngày trong Kết quả nếu khác hôm nay) |
| 2 | Tình hình: ô Kết quả + "Lưu · gửi TVV" | Kết quả / ghi chú + Hoàn thành (= gửi TVV) | Không |
| 3 | Kết quả meeting: form + nút Hoàn thành ở chân | Kết quả / ghi chú + nút trạng thái | Không |
| 4 | Nhận thông tin: "Xác nhận đã nhận" ở chân | Nút trạng thái (Hoàn thành = xác nhận; bấm lại = mở lại) | Không (đổi chỗ — N105) |
| 5 | Việc tay: "Trạng thái · Cập nhật tiến độ" (Đang làm / Hoàn thành / Tạm ngưng / Dừng hẳn) | Nút trạng thái; Dừng việc ở ⋯ (mở hộp cũ) | **Bỏ chọn Tạm ngưng** (N100); việc cũ đang Tạm ngưng vẫn hiện |
| 6 | Mô tả: dòng "Mô tả việc" + nút Sửa / "+ Thêm mô tả việc" | Bấm chữ là sửa; trống → "+ Thêm mô tả" | Không |
| 7 | Việc chính SOS: hộp riêng (mô tả · ô ngày · Hoàn thành / Hoàn tác) | Khối đầu chung + Mô tả bấm-là-sửa; Hoàn tác = bấm lại nút / toast | Không |
| 8 | Theo dõi: dãy chip + "+" | "Vy, Tâm +1 ▾" mở hộp chip ✕ + "+ Thêm người" | Không |
| 9 | ⋯ một mục thành nút chữ ("Bỏ việc…") | ⋯ luôn là menu (N97) | Không |
| 10 | Đổi người · gia hạn · Khẩn cấp · việc con · lịch sử | Giữ (Lịch sử → Nhật ký) | Không |

## 3. [XM] — hỏi PTA Plan

- **XM-1** Nhận thông tin: mockup d21 ghi "Một nút Xác nhận đã nhận · giữ v28"; N105 xếp Nhận thông tin vào nhóm nút Hoàn thành → làm theo N105 (luật mới hơn), chân không còn nút riêng.
- **XM-2** Định dạng chữ (đậm, nghiêng, danh sách, gạch chân — mockup d9 / N102): máy chủ lưu chữ trơn; CV-2 giữ chữ trơn (xuống dòng giữ nguyên). Cần chốt kiểu lưu (markdown gọn?) trước khi thêm thanh định dạng.
- **XM-3** N95 bấm tên bước: chỉ mở được việc có trong danh sách Công việc đã nạp (0 request); việc của người khác ngoài phạm vi → tên là chữ, bấm dòng vẫn bung nội dung. Hồ sơ HV (e2) chưa mở panel từ bước (đổi cấu trúc trang hồ sơ — đề xuất PR riêng).
- **XM-4** Việc chính SOS và việc tay chưa có khối "Kết quả / ghi chú" (máy chủ chưa có trường) — cần CV-M2b nếu giữ như mockup d9 / d22.
- **XM-5** Xếp lịch họp: Huỷ họp vẫn là nút trong phần họp (chưa vào ⋯ đầu panel); dải "Lịch họp đổi …" giữ dạng dòng bối cảnh.

## 4. Tốc độ + compute

Không thêm request khi mở panel: khối đọc `GET /giao-viec/:loai/:id` sẵn có (CV-M2a thêm trường cùng câu). Lưu chữ / trạng thái trả khối mới → vẽ ngay (không GET lại),
trừ việc tay (`update` không trả chi tiết → 1 GET `/mgmt-tasks/:id`). N95 mở việc bước từ danh sách đã nạp — 0 request. `/my-work` không đổi.
