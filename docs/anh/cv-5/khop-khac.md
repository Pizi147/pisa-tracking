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

---

# CV-5c · Chốt lộ trình (d19) · Thi thật một panel (d20) · Bổ sung hồ sơ (d26) · Phân công (d27)

## 1. Truy vết khung → thành phần

| Khung mockup | Thành phần web | Làm | KHỚP |
|---|---|---|---|
| d20 tiêu đề "Thi thật · {HV}", dòng phụ "lớp · thi {ngày}" | `PanelSauThi` (`dau.tieu`, tên HV vẫn là link hồ sơ) | SỬA | ✓ |
| d20 dải căn cứ "Target · Ngày thi" | `.tt-can-cu` — Ngày thi là ô `ONgay` khi đang nhập điểm (giữ: sửa ngày thi) | SỬA | ✓ |
| d20 bảng điểm một hàng L R W S Overall, ô 68×44 | `.tt-diem` (subgrid), Overall tự tính mép phải | SỬA | ✓ |
| d20 "Bước tiếp *" ⓘ + ba đoạn | `Truong luat` + `LuaChonRadio doan` (radio thật) | SỬA | ✓ |
| d20 Ghi chú (gợi ý "Ví dụ: PH muốn học tiếp lên 7.0") | textarea cũ | SỬA chữ gợi ý | ✓ |
| d20 chân "Không thi" · "Lưu" | `chan` — một nút Lưu (điểm + bước tiếp) | SỬA | ✓ |
| d20 hai khung ① Kết quả ② Bước tiếp | — | BỎ (mockup một panel) | — |
| d19 tiêu đề "Chốt lộ trình · lớp" | `PanelChotLoTrinh` | SỬA tiêu đề | ✓ |
| d19 thân (giữ v25) | bảng v25 đã duyệt (chọn, lọc, Lưu nháp, Chốt · n HV) | GIỮ | ✓ (mockup ghi "Giữ v25") |
| d27 Phân công (giữ v9) | `PanelPhanCongMon` / `PanelChonPhuTrach` | GIỮ | ✓ (mockup ghi "Giữ v9") |
| d26 tiêu đề "Bổ sung hồ sơ · n HV", dòng phụ lớp · trường thiếu | `ThongTinPanel` chế độ `tiep.chiThieu` (PTA duyệt sửa `StudentManagePanel`) | SỬA | ✓ |
| d26 HV trái, trường thiếu từng HV | `DsEmBanGiao` (dùng lại, ↑↓ chạy) — dòng phụ chỉ trường thiếu (mã lớp ở đầu panel), ✓ khi vừa lưu | SỬA | ✓ |
| d26 phải CHỈ ô còn thiếu (Email *, Target) | bốn ô dùng chung `oNgaySinh` · `oEmail` · `oTuan` · `oTarget` (chốt lúc mở, con trỏ ô đầu) | SỬA | ✓ |
| d26 chân "Bỏ qua ›" · "Lưu · HV tiếp ›" | chân cũ (+ "Đóng" như mọi panel) | GIỮ | ✓ |
| d26 khối Phụ trách · Hạn · Theo dõi + "Nhật ký" cuối thân (PTA rà #2453, N113) | `BocThan` k = `bo_sung_ho_so` · HV đang mở (đơn vị việc khung = HV, LPB-1) → `KhoiGiaoViec` + Nhật ký sẵn có | THÊM | ✓ |
| — (mockup không vẽ) | ô khác gập trong "Thông tin khác" (giữ sửa Họ tên, TVV, Liên hệ, lộ trình… như cũ) | THÊM | — |

## 2. Thao tác TRƯỚC → SAU

| # | Trước | Sau | Mất? |
|---|---|---|---|
| 1 | d20: hai khung ① ② có số / ✓ | Một thân phẳng; trạng thái ở chân ("Bước tiếp chưa chốt", "✓ Đã lưu … · bước") | Không |
| 2 | d20: chip đầu "Đã có kết quả · Chưa chốt bước tiếp" / "Đã thi · chờ KQ" / "Đã chọn: …" | Bỏ chip trùng; chân + ô điểm nói trạng thái | Không (thông tin) |
| 3 | d20: chip hạn của dòng việc ở đầu panel (R4 P3) | Bỏ — hạn ở ô Hạn của khung việc; "hạn dd/mm" bước tiếp (HanBam gia hạn) cạnh ba đoạn | Không |
| 4 | d20: nút "Lưu điểm" / "Lưu điểm · {bước}" / "{bước}" / "{bước} · việc tiếp ›" | "Lưu" / "Lưu · việc tiếp ›" — cùng hàm (lưu điểm rồi chốt khi chọn) | Không |
| 5 | d20: chữ chân "Nhập đủ điểm L R W S để chọn bước tiếp" | Vào ⓘ của "Bước tiếp" (Bỏ chú thích tĩnh) | Không |
| 6 | d20: đoạn "Tạm dừng / Kết thúc học" | "Kết thúc" (mockup); Tạm dừng = ô "Có thể quay lại học" trong khối hiện ra (N51, như cũ) | Không |
| 7 | d20: Sửa điểm · Huỷ sửa · Không thi · Lấy điểm lần trước · Tuần dạy · gia hạn · Lộ trình mới · Hoàn tác · Lịch sử | Giữ nguyên | Không |
| 8 | d19: dòng 2 có link mã lớp | Mã lớp lên tiêu đề; "Mở ở trang riêng ›" vẫn về trang lớp | Không |
| 9 | d26: form "Sửa thông tin · HV i/n" đủ mọi ô, đi tuần tự | HV trái bấm chọn bất kỳ; phải chỉ ô thiếu; ô khác trong "Thông tin khác" | Không |
| 10 | Hồ sơ HV › Sửa thông tin | Y hệt (không truyền `chiThieu`) — phép kiểm `prBoSungHoSo` BS-1 / BS-2 | Không |

## 3. Tốc độ + compute

Không đổi đường đọc / lưu (chỉ bố cục). Bổ sung hồ sơ: danh sách HV + trường thiếu lấy `emBoSung` của dòng việc (0 request thêm), mỗi HV vẫn một `GET /students/:id` + một `GET` khối giao việc (như mọi việc khung), lưu cùng `luu` cũ. Thi thật vẫn `GET /cycles/:id` + `GET /cycles/:id/buoc-tiep`, lưu `PUT outcome` → `POST buoc-tiep`.
