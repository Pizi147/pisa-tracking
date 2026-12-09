# v37 · Tiến độ trên lớp ở hồ sơ Lớp + hồ sơ HV, ghi cho cả lớp — ghi chú mockup

Chủ SP 09/12 đêm: "Phục hồi lại phần ghi tiến độ lớp hàng tuần… ở trong HS lớp" · "tiến độ trên lớp cho cả hồ sơ Lớp và HV, có liên kết với nhau" · "có cả ghi cho cả lớp".
Model Opus 5.5 · medium. Skill: Intent `journey` → impeccable (dựng + `critique`). **Đề xuất chờ chủ SP duyệt, chưa là luật.**

Mở: `python -m http.server 5480 --directory thiet-ke` → `http://localhost:5480/v37/tien-do-lop.html` (khung `#k1` … `#k7`).
Dựng TRÊN khung đã duyệt: hồ sơ lớp `../v21/ho-so-lop.html` (K1) + hồ sơ HV `../v26/hs-hoc-thuat.html` (A4). `v37.css` chỉ thêm phần mới, dùng token sẵn có, không màu mới.
Tối + 1440 / 1280 (375 không cần — chủ SP 09/12).

## 1. Luồng (Intent journey)

- **KHÔNG BẮT BUỘC (chủ SP 09/12: "nhớ đây là việc không bắt buộc"):** không ô bắt buộc, không việc / nhắc / chuông / quá hạn, không số đếm "chưa ghi" / "còn thiếu", không chặn gì — áp cho cả ghi của lớp lẫn bài từng em. Tuần chưa ghi = ô trống nhẹ "–" (có nút ghi nếu có quyền), không đánh dấu thiếu.
- **Việc phát sinh từ đâu:** sau buổi học trong tuần, GV muốn ghi lại lớp học gì / lớp thế nào, và điểm một bài làm trên lớp cho từng em. Không phải việc bắt buộc: không sinh việc, không nhắc, không vào MT / Overall / KPI.
- **Ai làm / ai cần biết:** GV dạy kỹ năng đó (chỉ cột mình), GVCN, QL / QT (mọi cột) — quyền `cotCua` như hiện nay. Ai xem được lớp / em thì đọc (TVV, CX, GV khác).
- **Đầu ra:** (a) mỗi tuần × kỹ năng một ô chữ của LỚP; (b) mỗi em có dòng `bai_tren_lop` (bài + điểm / band + nhận xét) — cùng nguồn đang hiện ở hồ sơ HV.
- **Luồng A — ghi một bài cho cả lớp (thường gặp nhất):** hồ sơ lớp › Học viên › cách xem **Tiến độ trên lớp** (tuần này mở sẵn) → **+ Ghi bài cả lớp** → hộp nhỏ: kỹ năng · tên bài · Điểm /10 (hoặc Band / Chỉ nhận xét) → **Bắt đầu ghi điểm** → cột kỹ năng thành ô điểm, gõ số, Enter xuống em sau; rời ô = lưu ngay → **Xong**.
  3 bấm + gõ điểm; không chuyển trang; không nút Lưu cả lô (mỗi ô đã lưu). Ô trống = không tạo dòng.
- **Luồng B — ghi ô của lớp:** bấm ô hàng **Cả lớp** (hoặc "+ Ghi cho lớp") → gõ → rời ô = lưu. 1 bấm.
- **Luồng C — sửa một em:** bấm ô của em → hộp nhỏ (form Ghi tiến độ đang có, bỏ Kỹ năng + Tuần vì đã biết) → Lưu / Xoá.
- **Liên kết hai nơi:** tên em (hồ sơ lớp) → hồ sơ HV, khối Tiến độ, đúng kỹ năng; hồ sơ HV: dòng **Cả lớp ›** + "Cả lớp ›" đầu khối → hồ sơ lớp đúng lớp + tuần (+ kỹ năng). Quay lại về đúng nơi.
- **Sửa sai:** mọi lưu có "✓ Đã lưu · Hoàn tác" (10 s); xoá số của ô đã lưu = xoá dòng (Hoàn tác được); xoá hết chữ ô lớp = xoá; lỗi lưu giữ chữ + "Thử lại"; Lịch sử ở ⋯ › Lịch sử thay đổi của lớp / em (audit).
- **Tình huống thật:** em vắng → để trống (không dòng, không "chờ"); lô lỗi một phần → ô lỗi viền đỏ, ô khác đã lưu, Xong hỏi "1 ô chưa lưu (tên em) · Thử lại / Bỏ ô đó"; ghi nốt hôm sau → "Tiếp bài đã có" trong hộp; hai GV cùng lớp → mỗi người cột mình; tuần trước → ‹ ›.

## 2. Quyết định + lý do

1. **Cách xem thứ tư trong tab Học viên, không tab mới** — hàng vẫn là em, dùng lại bảng + điều khiển cách xem có sẵn (Tổng hợp · Kết quả đầu ra · Thông tin lớp). URL `?che-do=tien-do&tuan=YYYY-MM-DD`.
2. **Một tuần một màn** (‹ W2 DEC ›, ô gõ mã tuần + lịch `ONgay`), tuần này mặc định, không sang tuần tới (máy chủ đã chặn).
3. **Ghi của lớp = hàng đầu "Cả lớp"** trong cùng bảng — đọc lớp rồi đọc em cùng cột, không khối rời.
4. **Ghi bài cả lớp = chế độ trong bảng** (không panel, không trang mới) — giống lưới Điểm MT GV đã quen; lưu ngay từng ô.
5. **Hồ sơ HV giữ khối v26**; chỉ thêm dòng "Cả lớp ›" (chỉ đọc, sửa ở hồ sơ lớp) + link đầu khối. Overall không thêm (đỡ dài).
6. Góp ý tuần cũ (`gop_y_tuan`, 8 dòng) giữ chỉ đọc như nay, không hiện ở cách xem mới.

## 3. Bảng truy vết khung → thành phần

| Khung | Thành phần | Web (dự kiến) | GIỮ / MỚI |
|---|---|---|---|
| K1 | Cách xem "Tiến độ trên lớp" | `TabHocVienLop` (`CHE_DO_NHAN`) + component mới `TienDoLop.tsx` | MỚI |
| K1 | ‹ tuần › + `ONgay kieu="tuan"` | `ONgay` sẵn có | GIỮ |
| K1 | Hàng Cả lớp | bảng `tien_do_lop` mới | MỚI |
| K1 | Ô em: chip bài · điểm + nhận xét | `KetQuaBai` + `ChuDich` (tách ra dùng chung từ `TienDoTrenLop.tsx`) | GIỮ |
| K2 | Hộp chọn bài | hộp nhỏ, nút chọn như `FormTienDo` | MỚI |
| K3 | Dải Ghi bài cả lớp + ô điểm | `POST /students/:id/bai-tren-lop` từng ô | MỚI (API GIỮ) |
| K4 | Ô lớp sửa tại chỗ, Đang lưu / Đã lưu · Hoàn tác / lỗi | `PUT /classes/:id/tien-do` | MỚI |
| K4 | Hộp nhỏ ô em | `FormTienDo` (ẩn Kỹ năng + Tuần) | GIỮ |
| K5 | Tuần rỗng: ô trống nhẹ + link nhỏ "Xem W2 DEC" (không chữ "chưa có", không đếm) | như "ganNhat" của Góp ý tuần cũ | GIỮ cách |
| K6 | Chỉ đọc | quyền máy chủ `cotCua` | GIỮ |
| K7 | Dòng "Cả lớp ›" + link đầu khối | `TienDoTrenLop` + `GET /students/:id/bai-tren-lop` thêm `lopGhi[]` | MỚI |
| — | Lịch sử | `audit_logs` `tien_do_lop.*` (lớp), `bai_tren_lop.*` (em) | GIỮ cách |
| BỎ | — | không bỏ thao tác nào | — |

## 4. Máy chủ dự kiến (bước B, sau duyệt)

- Bảng `tien_do_lop` (class_id, skill, tuan, noi_dung, ghi_boi, ghi_luc, sua_boi, sua_luc; UNIQUE(class_id, skill, tuan)) + migrate + audit `tien_do_lop.ghi / .sua / .xoa`.
- `GET /classes/:id/tien-do?tuan=` → cột (`cotCua`) · ô lớp tuần đó · bài của lớp tuần đó · bài đã có (gom tên bài + thang) · tuần gần nhất có ghi khi rỗng. Danh sách em lấy lại `/classes/:id/roster` đã tải.
- `PUT /classes/:id/tien-do { skill, tuan, noiDung }` — ghi / sửa; chữ rỗng = xoá. Quyền `cotCua`.
- Ô em: dùng lại `POST /students/:id/bai-tren-lop`, `PUT|DELETE /bai-tren-lop/:id` (không đổi).
- `GET /students/:id/bai-tren-lop` thêm `lopGhi[]` (ô lớp của các lớp em học) — một câu.

**Tốc độ + compute:** mở cách xem = 1 GET (~5 câu: lớp, cột/phân công, ô lớp, bài tuần, gần nhất khi rỗng); không gọi theo từng em. Ghi một ô = 1 request (~5 câu như hiện nay); lưu xong chỉ cập nhật ô đó, không tải lại cả bảng. Hồ sơ HV +1 câu. Trần câu ở `tocDoDuong.ts` cho đường mới.

## 5. Câu hỏi / [XM] cho chủ SP

- [XM-1] Ghi bài cả lớp lưu **từng ô** (như lưới Điểm MT) — một lớp 18 em = 18 request. Khuyến nghị giữ (không mất điểm khi lỗi giữa chừng, cùng thói quen); nếu muốn gom thì thêm một đường lưu lô sau.
- [XM-2] Ở hồ sơ HV, dòng "Cả lớp" **chỉ đọc** (sửa ở hồ sơ lớp) — khuyến nghị, tránh hai nơi sửa cùng ô.

## 6. Critique (impeccable, tự chấm)

Nielsen ~34/40: rõ trạng thái (Đang lưu / Đã lưu / lỗi tại ô) 4 · khớp thế giới thật (tuần, bài, thang) 4 · kiểm soát + Hoàn tác 4 · nhất quán (bảng, cách xem, hộp nhỏ, chip bài như hồ sơ HV) 4 · chống lỗi (điểm > thang chặn tại ô) 3 · nhận ra hơn nhớ (Tiếp bài đã có) 3 · linh hoạt (Enter xuống em, Tab sang nhận xét) 3 · tối giản 3 (hàng Cả lớp chữ dài làm cao hàng) · sửa lỗi 3 · trợ giúp 3 ("?" đầu trang).
Không P0 / P1. P2: ô lớp nhiều chữ làm hàng đầu cao (đã giữ chữ đủ, không cắt "…"); em hai bài cùng tuần × kỹ năng chưa vẽ (ô xếp hai chip, hộp liệt kê cả hai).
