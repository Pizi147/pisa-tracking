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
| Ba khối chữ: Mô tả việc chính (gập ở việc con) · Mô tả việc con · Kết quả / ghi chú — bấm chữ là sửa, chân lưu Nháp / Đang lưu… / ✓ Đã lưu hh:mm / lỗi giữ chữ | `KhoiChu` + `OChu` → `PUT …/chu` | THÊM (thay dòng Mô tả + nút Sửa) | ✓ (ký hiệu nhẹ — XM-2) |
| ⋯ đầu panel (N97) | `MenuDong giuMenu` | SỬA: ⋯ luôn là menu kể cả một mục | ✓ |
| Đầu panel: tên · dòng phụ riêng | `KhungPanel` | SỬA: phần phụ xuống dòng riêng; không lặp Phụ trách / Hạn khi thân có khối | ✓ |
| Khối Tuyến: bấm dòng bung, bấm TÊN bước mở việc có "‹" (N95) | `KhoiTuyen` + `MoViecBuoc` (Công việc) | THÊM | ~ (xem XM-3) |
| Trao đổi với PH (một việc) | `PanelBaoPhTvv` | SỬA: bỏ form Kết quả · Ngày · Nội dung → khối Kết quả + nút trạng thái | ✓ |
| Kết quả meeting · Hỏi tình hình · Nhận thông tin | `PanelMeeting` · `PanelHoiTinhHinh` · `PanelNhanTin` | SỬA tương tự | ✓ |
| Việc chính SOS (d9) | `PanelViecChinhSos` | SỬA: khối đầu chung + Mô tả việc chính + Kết quả / ghi chú bấm-là-sửa + Tuyến + Nhật ký | ✓ (thiếu "+ Thêm việc con" — cần máy chủ) |
| Việc tay (d22) | `NganViecVanHanh` | SỬA: nút trạng thái, Mô tả bấm-là-sửa, Dừng việc vào ⋯, Kết quả / ghi chú | ✓ |
| Nhật ký gập | `LichSuGap tieuDe="Nhật ký" phu=…` | SỬA nhãn + chữ phụ | ✓ |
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

## 3. [XM] — PTA đã chốt (rà #2428)

- **XM-1** Nhận thông tin: làm theo N105 — nút trạng thái thay "Xác nhận đã nhận".
- **XM-2** Định dạng chữ: lưu chữ trơn có ký hiệu nhẹ (`**đậm**`, `__gạch chân__`, dòng `- ` = danh sách); `ChuNhe` dựng phần tử React (không HTML). Nút B / U / • chỉ chèn ký hiệu.
- **XM-3** Mở panel từ bước Tuyến ở hồ sơ HV: chờ mockup v31. Ở Công việc: việc có trong danh sách đã nạp mở ngay; riêng việc chính "SOS · {HV}" mở được cả khi người xem (TVV) không có trong danh sách — dựng từ việc con đang mở, panel tự đọc `GET /tuyen/phoi_hop/{lượt}`.
- **XM-4** Kết quả / ghi chú của việc chính SOS và việc tay: CV-M2b (#2429) đã merge → khối Kết quả bấm-là-sửa ở d9 (`PUT /giao-viec/sos/:lượt/chu`) và d22 (`PUT /giao-viec/van_hanh/:id/chu`); lưu trả phần đổi, vẽ ngay. Nút trạng thái ghép phần đổi máy chủ trả (`hoanThanh` · `ketQua` · `conMo` · `lichSuMoi`).
- **XM-5** Huỷ họp vào ⋯ đầu panel (làm trong PR này).
- **Còn thiếu, cần máy chủ:** "+ Thêm việc con" ở việc chính SOS (d9) — chưa có đường thêm bước vào lượt phối hợp; Theo dõi của việc chính SOS ghi "Chưa có" (máy chủ chưa lưu).

## 3b. Sửa thêm sau rà PTA

- Việc con (d11): dòng mờ "SOS · {HV} ›" trên tên panel → mở việc chính; "Mô tả việc con" mặc định = chữ máy điền + ghi chú GVCN (bấm là sửa); Phụ huynh gọn một dòng ngay dưới Mô tả (giữ nút gọi).
- Nhật ký: luôn hiện (cả khi chưa có dòng), chữ phụ "Người giao · Theo dõi · Lịch sử"; việc tay đổi "Lịch sử · n" → cùng thanh Nhật ký.
- Tuyến: mọi bước bấm bung được; cột giữa mờ (chi tiết) + ˅ cuối dòng.
- Lỗi kèm (CV-1): dòng việc không lớp (Vận hành) ở danh sách hẹp bị ép vào cột 100 px — `grid-column: auto` đè vùng `ai`; sửa thành `grid-area: ai`.

## 4. Tốc độ + compute

Không thêm request khi mở panel: khối đọc `GET /giao-viec/:loai/:id` sẵn có (CV-M2a thêm trường cùng câu). Lưu chữ / trạng thái trả khối mới → vẽ ngay (không GET lại),
trừ việc tay (`update` không trả chi tiết → 1 GET `/mgmt-tasks/:id`). N95 mở việc bước từ danh sách đã nạp — 0 request. `/my-work` không đổi.
