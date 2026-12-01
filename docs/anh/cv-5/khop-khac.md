# CV-5a · Xét kỳ vọng sau lên FT tại chỗ — khớp / khác mockup v30 (d27a)

Mockup: `thiet-ke/v30/cong-viec.html` d27a. Luật: N107 (tên việc, panel tại chỗ, ⓘ ngưỡng). Kế hoạch: `docs/superpowers/plans/2026-12-01-cong-viec-v30.md` mục 8.
CV-5 tách: **5a** Xét kỳ vọng (PR này, kèm phép kiểm Ghi nhanh — commit đầu) · **5b** Bàn giao + Bàn giao môn (d17, d18) · **5c** Chốt lộ trình · Thi thật · Bổ sung hồ sơ · Phân công (d19, d20, d26, d27).
Ảnh cặp (không commit): scratchpad session `cv5/a/`.

## 1. Truy vết khung → thành phần

| Khung mockup | Thành phần web | Làm | KHỚP |
|---|---|---|---|
| Tiêu đề "Xét kỳ vọng sau lên FT · {lớp nguồn}", dòng phụ "n HV · lên {lớp FT}", ⓘ | `PanelXetKyVong` (`quyChe`: ngưỡng MT0 + Trung tâm / Học viên) | THÊM | ✓ |
| Khối đầu Phụ trách · Hạn | `.kgv` | THÊM | ✓ (Theo dõi: PR máy chủ chung của PTA) |
| Bảng HV · L R W S · Overall · Kết luận; điểm dưới ngưỡng đỏ, Overall đạt xanh | `.kv-bang` | THÊM | ✓ |
| Máy điền sẵn Đạt / Không đạt từ MT0 | `goiY` máy chủ (sẵn có) | DÙNG LẠI | ✓ |
| Không đạt → Nguyên nhân Trung tâm ("tạo n Case + PA Tutor 10 buổi: L · W · S") / Học viên (ô phương án) | `.kv-nn` | THÊM | ✓ |
| HV thiếu điểm: "Chờ MT0" | — | THÊM | ✓ (chữ "chưa đủ 3 kỹ năng có điểm" — máy chủ không trả band khi MT0 < 3 kỹ năng) |
| "Lưu · tạo n Case" — một lần lưu cả lớp | `PUT /classes/:nguồn/ky-vong` sẵn có (một tx) | DÙNG LẠI | ✓ |
| Nhật ký gập | — | ~ | chưa có (PR máy chủ chung Theo dõi + Nhật ký của PTA) |

## 2. Thao tác TRƯỚC → SAU

| # | Trước | Sau | Mất? |
|---|---|---|---|
| 1 | Bấm dòng "Xét kỳ vọng sau lên FT" → chuyển trang (Kết quả đầu ra lớp FT / Cuối khoá lớp nguồn) | Mở panel tại chỗ, lưu cả lớp, "Việc tiếp ›" | Không (trang cũ vẫn còn ở hồ sơ lớp) |
| 2 | Đạt / Không đạt + Trung tâm (chọn kỹ năng) / Học viên (lý do) ở trang Cuối khoá | Cùng dữ liệu; kỹ năng Trung tâm = kỹ năng MT0 dưới ngưỡng (máy chủ gợi ý) | **Chọn tay kỹ năng Trung tâm** chỉ còn ở trang Cuối khoá (panel dùng kỹ năng gợi ý như mockup) |

## 3. Máy chủ

Dòng việc `ky_vong_dau_ra` thêm `lopNguon` (id lớp BE/ELE nguồn — đã có trong cùng tập `lopKyVong`, 0 câu thêm). Không đường mới.

## 4. Tốc độ + compute

Mở panel: 1 `GET /classes/:nguồn/ky-vong` (sẵn có). Lưu: 1 `PUT` (một tx, như trang cũ). `/my-work` không thêm câu.

## 5. Đã bấm thử (DB dev, dữ liệu dựng bằng hàm máy chủ như prKv)

Lớp MB BE 01 → MB FT 102, 6 HV: 2 HV MT0 đạt (máy điền Đạt), 2 HV Không đạt (Trung tâm → 3 Case + PA Tutor; Học viên → phương án, không Case), 1 HV thiếu MT0 (Chờ MT0, không gửi), 1 HV Đạt. Lưu: 5 HV ghi kết luận, đúng 3 Case Tutor.
