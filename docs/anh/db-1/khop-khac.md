# ĐB-1 · Hồ sơ HV theo mockup v31 (chủ SP duyệt 02/12 — "Duyệt cả")

Nguồn: `thiet-ke/v31/dong-bo-ghi-chu.md` (b1–b6, c1–c5, d2; Q1 Có · Q2 Có · Q4 Gộp) · N115 (giữ khung cũ, chỉ đồng bộ phần làm việc) · N101 (panel việc 60 %).
Chủ SP 02/12 lượt 3 (nguyên văn): "những chỗ ở hồ sơ HV thì cũng cần giữ như cũ ở trang học thuật và k bị thiên về công việc quá mức".
Ảnh cặp (không commit): scratchpad session `db1v31/` — `cap-b1-1280.png`, `cap-b2-1280.png`, `cap-b6-375.png`, `cap-c1-1440.png`, `cap-d2-1440.png` (trái = ảnh mockup đã duyệt, phải = web; dữ liệu demo khác mockup).

## 1. Truy vết khung → thành phần

| Khung | Thành phần | Làm |
|---|---|---|
| b1 · khối Cấp bậc (Đã tới · Bậc kế · mốc: đã tới nền đặc, WL đỏ, bậc kế nét đứt · Báo / Hỏi tình hình · + Vi phạm / Nhắc nhở · Sửa / Xác nhận cấp bậc) | `StudentYThucSection` (thay `ThangYThuc` 7 chấm ở hồ sơ HV) | SỬA theo mockup |
| b1 · Ý thức đang chờ (Ngày · Vấn đề Trong đợt / Chưa xử lý · Đã xử lý GVCN / TVV · Bước đang làm · Hạn · ˅) | `DongYt31`, `OVanDe`, `ODaXuLy31`, `OBuoc31`, `DauCot31` (mới, `yThuc/DongYt31.tsx` — hồ sơ lớp dùng lại ở PR sau) | MỚI (thay `DongLan` ở hồ sơ HV) |
| b2 · bấm dòng → khối Tuyến ngay dưới | `TuyenTaiHs` (sẵn có) | DÙNG LẠI |
| a2b · bấm vi phạm → mô tả + tệp + Sửa · Xoá | `HopNeo` + `ChiTietViPham` (sẵn có) + đầu hộp (vi phạm · môn, ngày · người ghi, ✕) | DÙNG LẠI + đầu hộp |
| b1–b3 · Phối hợp SOS: "˄ Phối hợp SOS · n lượt", "Hiện lượt đã xong / Chỉ lượt chưa xong", mỗi lượt một dòng + Tuyến | `KhoiPhoiHop`, `DongLuot31` | SỬA (Q2) — thay `BangPhoiHopHoSo` ở hồ sơ HV |
| b1 · Lịch sử vi phạm luôn thấy: "n lần" · Lộ trình \| Cả lịch sử · Ngày · Vi phạm · Đã xử lý · Báo PH | `BangLs31` (mới) | SỬA (Q4) |
| Q4 · khối "Vi phạm · n lần xử lý" (`DongTuyenHs`) | gộp vào Đang chờ (dòng bung Tuyến) + Lịch sử | BỎ khối trùng |
| b5 · BPXL chỉ Phối hợp SOS | `PhoiHopHocVien` → `KhoiPhoiHop` | SỬA |
| b6 · 375 | lưới khung < 720: Ngày · (Vấn đề \| Hạn) · Đã xử lý · Bước; hai nút Cấp bậc một hàng; bảng lịch sử thành thẻ | SỬA |
| c1–c5 · Học thuật | giữ khung v26 + Case mở ngay dưới dòng, thân Case chung (CV-3b) — đã khớp, không đổi | GIỮ |
| d2 · Việc cần làm → panel 60 % + "i / n" | `StudentDetailPage`: `PanelViec60` + `DemViecPanel` | SỬA |

## 2. Thao tác TRƯỚC → SAU

| # | Trước | Sau | Mất? |
|---|---|---|---|
| 1 | Nút "Xác nhận xử lý" ở dòng Đang chờ | Tên bước "GVCN xử lý" → panel việc 60 % (của tôi: panel Công việc v30; người khác có quyền: panel Xử lý sẵn có) | Không |
| 2 | "Đánh dấu đã thực hiện" | Tên bước "Thực hiện xử lý" → panel | Không |
| 3 | "Ghi kết quả báo PH" (TVV) | Tên bước "Trao đổi với PH" → panel | Không |
| 4 | "Đã xem · n" (vi phạm chưa có việc) | Giữ — dưới dòng Đang chờ; Hoàn tác qua toast (trước: dải "Đã xem · Hoàn tác · Xem lại") | Không ("Xem lại" thay bằng nền vừa ở Lịch sử luôn thấy) |
| 5 | Bấm tên vi phạm → chi tiết dưới dòng (Sửa · Xoá) | Bấm vi phạm → hộp mô tả + tệp + Sửa · Xoá (a2b) | Không |
| 6 | Badge lần xử lý → Xem xử lý (Thu hồi…) | Lịch sử: bấm tên vi phạm của lần → Xem xử lý | Không |
| 7 | Ghi kết quả / Sửa / Rút tình hình | Tên bước → panel tình hình; Sửa · Rút cạnh bước | Không |
| 8 | Phối hợp: form tại dòng, "+ Thêm việc", "Xem việc ▸" | Bấm dòng lượt → Tuyến; ghi ở panel việc con; "+ Thêm việc con" ở panel việc chính SOS (N91) | Không (đổi chỗ, Q2) |
| 9 | "Học thuật ›" ở Phối hợp | Giữ (đầu khối Phối hợp) — [XM-5] | Không |
| 10 | Lịch sử gập; lọc loại · Lộ trình \| Cả lịch sử · Mọi nhóm | Luôn thấy; giữ cả ba lọc | Không |
| 11 | Panel việc từ Việc cần làm 720 px | 60 % + "i / n" | Không |
| 12 | Học thuật, Case trong cột, Hành trình, `?case=`, Bàn giao, Bước tiếp, Lịch MT | Giữ nguyên bề rộng / khung | Không |

## 3. Khác mockup (có lý do)
- Hộp vi phạm mở khi BẤM / Enter, không khi rê chuột: mỗi lần mở đọc chi tiết một lần (luật compute — không gọi API cho từng tooltip).
- "i / n" nằm bên phải đầu panel (chỗ sẵn có của `KhungPanel`, như hồ sơ lớp ĐB-2), mockup đặt ở dòng phụ.
- Khẩn đỏ cạnh hạn ở dòng: tóm tắt tuyến chưa có cờ Khẩn → chưa vẽ (cần máy chủ thêm `khan` vào `dangO` — để PR sau, ghi vào Việc để sau).
- Lịch sử giữ lọc loại + Mọi nhóm (mockup không vẽ, mục 4 #27 ghi Giữ).
- Cột "Báo PH" của mockup ghi "Trao đổi với PH" (luật N108 — phép quét `kiem-trao-doi-ph`).

## 4. Máy chủ
- `tuyen.ts` `dangO`: thêm `viec` (việc lưu sẵn của bước) + `laToi` — cùng dữ liệu đã dựng, 0 câu thêm. Web: tên bước khớp việc trong "Việc cần làm" (`khopBuoc`, `NHOM_BUOC` chuyển vào `lamTaiCho.ts`, thêm `xu_ly`).

## 5. Tốc độ + compute
0 request mới, 0 câu mới (hai trường thêm vào bản tóm đã có). Hộp vi phạm: 1 request khi bấm (như chi tiết dưới dòng cũ). Khối Tuyến: tải khi bung (như cũ).
