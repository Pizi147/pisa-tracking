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

---

# CV-5b · Bàn giao (d17) + Bàn giao môn (d18)

## 1. Truy vết khung → thành phần

| Khung mockup | Thành phần web | Làm | KHỚP |
|---|---|---|---|
| d17 tiêu đề "Bàn giao · lớp cũ → lớp mới", dòng phụ "GVCN · a/b HV đã xác nhận" | `MasterDetail` (BanGiaoPanel) | SỬA | ✓ |
| Khối Phụ trách · Theo dõi · Hạn | khung việc chung Công việc (`KhungViecChung`, LPB-3 — sẵn có) | GIỮ | ✓ |
| Danh sách HV · n trái | `DsEmBanGiao` (dùng chung với Bàn giao đổi GV) | GIỮ dữ liệu (Môn a/b, → lớp · tuần, quá hạn) | ~ (375: mockup chip, web dọc — thành phần dùng chung, để PR đổi GV) |
| "Cần lưu ý": Việc dở · Case | `.bg-luu-y` từ tự điền | THÊM | ✓ |
| "Môn cần bàn giao": môn cùng GV gộp một hàng; môn còn lại mỗi môn một hàng (Viết / Sửa tại hàng) | `.bg-mon` | SỬA | ✓ |
| Nhận xét * (+ khối "Bạn đã ghi", Chèn) | `Truong` sẵn có | SỬA nhãn | ✓ |
| "Chi tiết" gập: Kết quả khoá · Ý thức | `.bg-chi-tiet` (Tự điền đủ + Tuyến chuyển lớp) | THÊM | ✓ |
| Chân "Tự lưu khi rời ô" · "Xác nhận · 1 HV" | chân panel | SỬA | ✓ |
| d18 tiêu đề "Bàn giao môn · lớp → lớp mới", dòng phụ "môn R · W · a/b HV" | `BangGvbm` | SỬA | ✓ |
| d18 mỗi HV một hàng; ô từng môn có nhãn môn trong khung | `.bg-o-mon` | SỬA (bỏ cột Kết quả riêng — kết quả gọn dưới tên) | ✓ |

## 2. Thao tác TRƯỚC → SAU

| # | Trước | Sau | Mất? |
|---|---|---|---|
| 1 | d17: tên HV + "từ W…" + hạn đầu thân phải | Tên ở danh sách; trạng thái (Đã xác nhận / Chờ môn) giữ khi có | Không |
| 2 | d17: Tuyến chuyển lớp + Tự điền luôn mở | Vào "Chi tiết" gập (cùng nội dung) | Không |
| 3 | d17: chú thích "Môn còn trống: GVBM vẫn ghi sau xác nhận" ở chân | Bỏ chú thích tĩnh (memory "Bỏ chú thích"); quy chế ở ⓘ | Không (thông tin) |
| 4 | d18: cột Kết quả riêng | Kết quả gọn dưới tên HV | Không |
| 5 | Viết / Sửa môn, Chèn, Giữ và lưu, Xác nhận · việc tiếp ›, Sửa phiếu đã xác nhận | Giữ nguyên | Không |
| 6 | "↑↓ đi từng HV" (d17) · "Còn n HV ↑" (d18) | Bỏ (PTA rà #2449, v30 mục 7 dòng 21): danh sách / hàng xếp HV còn thiếu lên đầu, xếp một lần khi mở (không nhảy hàng khi vừa lưu); phím ↑↓ trong danh sách vẫn chạy | Không (thay bằng thứ tự) |
| 7 | d17: nút Xác nhận mờ khi thiếu nhận xét, lý do trong title | Nút luôn bấm; bấm khi thiếu → chân trái "Thiếu nhận xét · Tới ô" (mockup v30-panel g3) + lỗi dưới ô | Không |

## 3. Tốc độ + compute

Không đổi đường đọc / lưu (chỉ bố cục).
