# Hồ sơ lớp › Ý thức & Phối hợp theo mockup v31 (a1–a18) — chủ SP duyệt 02/12 "Duyệt cả"

Nguồn: `thiet-ke/v31/dong-bo-ghi-chu.md` ĐX1 (Q1 Có · Q2 Có), mục 2d ý 2 (Vấn đề Trong đợt / Chưa xử lý, rê / bấm ra mô tả + tệp), N115 (giữ khung cũ), N101, N91.
Dòng dùng lại `DongYt31` của ĐB-1 (#2450). Ảnh cặp (không commit): scratchpad `db1v31/` — `cap-a1-1440.png`, `cap-a4-1440.png`, `cap-a13-375.png`.

## 1. Truy vết khung → thành phần

| Khung | Thành phần | Làm |
|---|---|---|
| a1 · hai tab con · Tất cả / Việc của tôi · Tìm HV · Báo / Hỏi tình hình · + Vi phạm / Nhắc nhở · ⋯ | giữ (`TabNho`, `ChipLoc`, `MenuDong`) | GIỮ — bỏ thẻ viền ngoài như mockup |
| a1 · đầu cột Học viên · Vấn đề · Đã xử lý · Bước đang làm · Hạn | `DauCot31` | MỚI |
| a1 · khối HV: tên · chip bậc gọn ("Report 1", "WL 2" đỏ) · "Lịch sử · n ˅" | `KhoiEm` (200 px) + `ChipBac ngan` | SỬA |
| a1 · dòng: Vấn đề (Trong đợt xử lý · n / Chưa xử lý · n, ngày · loại · môn · 📎) · Đã xử lý GVCN / TVV · Bước (chuỗi chấm + tên bước mở panel · người · +n bước) · Hạn · ˅ bung Tuyến | `DongYt31` (ĐB-1) | DÙNG LẠI |
| a2b · bấm vi phạm → mô tả + tệp + Sửa · Xoá | `HopNeo` + `ChiTietViPham` | DÙNG LẠI |
| a1 · vi phạm chưa có việc → nhóm "Chưa xử lý" của lần đang mở mới nhất (Ngô Bảo Châu) | gom trong `ClassYThucCard` | SỬA |
| a3 · tên bước → panel việc 60 % (khung N113) | `PanelViec` khi việc trong danh sách việc lớp của người xem (`useViecLop`, bản đã tải); không → panel Ý thức sẵn có | SỬA |
| a5–a7 · Head: Từ chối… · Duyệt (· Xem) | khay dưới dòng → `PanelDuyetXuLy` sẵn có | SỬA chỗ |
| a10 · lịch sử một HV: bảng Ngày · Vi phạm · Đã xử lý · Trao đổi với PH, Lộ trình \| Cả lịch sử | `BangLs31` (ĐB-1) | DÙNG LẠI |
| a4 · tab con Phối hợp SOS: mỗi HV một dòng SOS · lượt + bước + hạn, bấm bung Tuyến (việc chính SOS + việc con) | `DongLuot31` (ĐB-1) | SỬA (Q2) — bỏ form tại dòng + lô Xác nhận (N91) |
| a13 · 375 | khối HV xếp dọc, hạn góc phải | SỬA |

## 2. Thao tác TRƯỚC → SAU (mockup mục 4)

| # | Trước | Sau | Mất? |
|---|---|---|---|
| 1 | Nút "Xác nhận xử lý" / "Xử lý" ở dòng | Tên bước "GVCN xử lý" → panel (việc của tôi: panel Công việc; Head / người có quyền: panel Xử lý sẵn có); vi phạm chưa có việc: nút dưới dòng | Không |
| 2 | "Đánh dấu đã thực hiện" | Tên bước "Thực hiện xử lý" → panel | Không |
| 3 | Duyệt · Từ chối… · Xem (đề xuất / thu hồi) | Khay "Từ chối… · Duyệt / Duyệt thu hồi · Xem" dưới dòng | Không |
| 4 | "Ghi kết quả báo PH" | Tên bước "Trao đổi với PH" → panel | Không |
| 5 | Badge lần xử lý → Xem xử lý | Lịch sử: bấm tên vi phạm của lần → Xem xử lý (Thu hồi ở đó) | Không |
| 6 | Bấm tên vi phạm → chi tiết dưới dòng | Bấm vi phạm → hộp mô tả + tệp + Sửa · Xoá | Không |
| 7 | Chip bậc → thang + Khai bậc | Giữ (chip gọn); HV chưa có bậc: không chip, Khai bậc ở ⋯ › Xác nhận / sửa cấp bậc | Không |
| 8 | "Xem lịch sử · n" dưới khối | "Lịch sử · n" ở cột Học viên, bảng 4 cột | Không |
| 9 | Sửa · Rút · Ghi kết quả tình hình | Sửa · Rút cạnh bước; tên bước "Trả lời tình hình" → panel / hộp | Không |
| 10 | Đã xem · n | Giữ (dưới dòng vi phạm chưa có việc) | Không |
| 11 | Phối hợp: form tại dòng, "+ Thêm việc", lô Xác nhận | Dòng SOS + Tuyến; ghi ở panel việc con / việc chính (N91) | Bỏ lô có lý do (N91, mockup #22) |
| 12 | Chọn nhiều (Xác nhận xử lý · Xác nhận cấp bậc theo lô) | Giữ | Không |

## 3. Khác mockup (có lý do)
- Hộp vi phạm mở khi BẤM (không khi rê) — mỗi lần mở đọc chi tiết một lần (luật compute).
- Nhãn Khẩn cạnh hạn chưa có (tóm tắt tuyến chưa có cờ `khan` — Việc để sau, PTA đã ghi).
- 375: "Báo tình hình" vẫn là nút riêng (chưa vào ⋯) — giữ thanh công cụ cũ.
- Hồ sơ HV · Phối hợp SOS 0 lượt: nút "Hiện lượt đã xong" chỉ có khi HV có lượt đã xong (HV demo 4 không có lượt nào); "Học thuật ›" giữ ([XM-5] chờ PTA).

## 4. Máy chủ + tốc độ
- `GET /classes/:id/y-thuc` trả thêm `chuoiTuyen` (`chuoiYThucLop`): tóm tắt mọi tuyến còn mở của bảng trong MỘT lô `dungTuyenLo` — không gọi `/tuyen/:loai/:khoa` từng dòng (mockup mục 7); khối Tuyến vẫn tải khi bung.
- `dongThoiGian` (lớp + HV): `soTep` của vi phạm — MỘT câu đếm theo lô (chỉ khi có vi phạm).
- Số câu: `/classes/3/y-thuc` QT 23 → 24 (trần `tocDoDuong`), vai khác vẫn trong trần cũ.
