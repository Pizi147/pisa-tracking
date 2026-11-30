# CV-4 · Chấm bài — khớp / khác mockup v30

Mockup: `thiet-ke/v30/cong-viec.html` (d1 · d2 · b2 · g6; Admin theo XM-9). Kế hoạch: `docs/superpowers/plans/2026-12-01-cong-viec-v30.md` mục 7.
Luật: N98 · N102 · N104 · N105 · N113 · XM-9 · XM-15. Ảnh cặp (không commit): scratchpad session `cv4/` — d1 1440 / 1280 · g6 375 · b2 1440 · Admin 1440 · d2 (hỏi tại ô).

## 1. Truy vết khung → thành phần

| Khung mockup | Thành phần web | Làm | KHỚP |
|---|---|---|---|
| Đầu panel "Nhập điểm · MB FT 101" + dòng phụ "W4 NOV · MT2 · L R" | `PanelNhapDiemTuan` · `PanelNhapDiem` (tiêu đề + `dauViec`) | SỬA: tên lớp vào tiêu đề; dòng phụ tuần · lượt · kỹ năng viết tắt (vẫn là link Lịch Test / nút "Cả lớp" — giữ thao tác) | ✓ |
| Khối Phụ trách · Hạn (`.kgv`, N113) | `KhoiDauCham` mới — dùng lại `.kgv` của CV-2 | THÊM (hạn rời khỏi dòng phụ) | ~ (thiếu Theo dõi — XM-1) |
| Lưới: HV thiếu lên trước, "Đã có điểm · n HV" gập | `LuoiFT` / `LuoiThuong` (đã có từ v24) | GIỮ | ✓ |
| Đầu cột "HV · L · R · Kết quả" | `LuoiFT` `oKn` trong panel → viết tắt; "Học viên" → "HV" | SỬA | ✓ |
| Kết quả trống khi chưa có / chưa đủ điểm (N98) | `LuoiFT` cột Kết quả trong panel | SỬA: bỏ chữ "Chưa có điểm / Chưa đủ điểm" (giữ cho trình đọc màn) | ✓ |
| Chân "✓ Đã lưu 15:40 · còn 5 / 11 bài" + "Việc tiếp ›" | `chanTraiCham` | SỬA: "còn n / m bài" luôn ở chân (trước: ở dòng phụ đầu panel) | ✓ |
| d2 "Đã chấm bởi … · Giữ / Ghi đè" tại ô | `HopNhapDiemHop` (`SaveOpts.hoi` → `api.put` hỏi tại chỗ) | SỬA: câu hỏi trong hộp nhập neo ở ô thay hộp chung giữa màn | ~ (XM-2) |
| b2 "Chấm Speaking · MB FT 101" · "W4 NOV" · khối Phụ trách GV Speaking · Hạn · GV chấm · lưới HV · S | `PanelChamSpeaking` | SỬA: tiêu đề có lớp, khối đầu, lưới trong khung viền (`luoi-khung`), chân "còn n HV" | ✓ |
| Mục "Speaking · n việc" · "Speaking CN khác [chi nhánh ▾] n việc ⓘ" gập sẵn (N104) | `ChamSpeakingMuc` | SỬA: tên mục, đếm việc (N102 — không đếm bài), chi tiết chỉ mã tuần, ô chi nhánh + ⓘ | ✓ |
| Admin mở thẳng lưới (XM-9) | `HoTroHocVienTab` bỏ `PanelLopAdmin` | BỎ panel bảng; dòng gộp mang `nguoiGop` + đủ kỹ năng | ✓ |
| 375 (g6): lưới trong màn, tên co | `LuoiFT` trong panel (có sẵn) | GIỮ | ✓ |
| Nhật ký (Người giao · Theo dõi · Lịch sử) | — | BỎ (XM-1) | ✗ |
| Ô điểm hai tầng "6.5 / 29 câu" (L, R) | `ODiemMt` | GIỮ (thông tin số câu đúng; mockup chỉ vẽ band) | ~ |
| "Mở lưới đầy đủ › · Cả lớp" trên lưới | `LuoiChamLop` | GIỮ (thao tác cũ, mockup không vẽ) | ~ |
| Ô "Tìm học viên" trên mục Speaking | `ChamSpeakingMuc` | GIỮ (thao tác cũ, mockup không vẽ) | ~ |

**KHỚP ước tính: 15 / 17 khung ✓ hoặc ~ có lý do → ~ 92 %.**

## 2. Thao tác TRƯỚC → SAU

| # | Trước | Sau | Mất? |
|---|---|---|---|
| 1 | Admin bấm dòng Điểm → bảng "Học viên · Còn thiếu · Người phụ trách · Hạn" → "Nhập điểm ›" | Mở thẳng lưới; HV thiếu lên trước, ô trống = thiếu; người phụ trách ở khối đầu | **Bớt một bước** (XM-9); cột người theo từng HV → một dòng tên ở khối đầu |
| 2 | Chấm trùng: hộp "Xác nhận" giữa màn | Câu hỏi + Giữ điểm / Ghi đè trong hộp nhập ngay tại ô; Esc = Giữ | Không |
| 3 | Đầu panel: link "lớp · MT · tuần · còn n / m bài" + hạn | Link "tuần · MT · L R"; hạn ở khối đầu; "còn n / m" ở chân | Không (đổi chỗ) |
| 4 | Speaking: "Chấm Speaking · 22 bài" · "Chi nhánh khác" | "Speaking · n việc" · "Speaking CN khác" + chọn chi nhánh | Không (thêm lọc chi nhánh) |
| 5 | Nhập điểm, "Cả lớp", "Mở lưới đầy đủ ›", hộp nhập (tiêu chí W / S, nhận xét, ⋯ Huỷ / Khôi phục), Việc tiếp › / Lớp tiếp ›, GV chấm, Tìm HV | Giữ | Không |

## 3. [XM] — cần PTA chốt

- **XM-1** Theo dõi + Nhật ký ở việc chấm: việc chấm không có bản ghi giao việc (`LOAI_GIAO` không có `score`) → chưa có người theo dõi / lịch sử giao. Khối đầu chỉ Phụ trách · Hạn. Muốn có → PR máy chủ thêm loại `score` vào giao việc.
- **XM-2** Lưới web giữ hộp nhập neo ở ô (XM-15) nên câu Giữ / Ghi đè nằm TRONG hộp đó, không thành hàng vàng dưới HV như mockup d2. Câu máy chủ hiện "lúc Ghi nhận dd/mm/yyyy hh:mm" (chữ "Ghi nhận" thừa — máy chủ `attempts.ts` `canXacNhan`, chưa sửa).
- **XM-3** Máy chủ vẫn trả `emThieu` cho Admin (dùng cho `PanelLopAdmin` đã bỏ) và `gomEmThieu` (shared) chỉ còn phép kiểm dùng → PR máy chủ nhỏ bỏ được.

## 4. Sửa kèm (thấy khi làm)

- Thiếu `key` ở mục Speaking (`DanhSachViec`, cảnh báo React).
- Ký hiệu kỹ năng lẫn thứ tự ("R L") → luôn L · R · W · G · S (`kyHieuKyNang`).
- Speaking nhiều tuần: giữ "MTn ›" dưới tên HV (đầu panel không ghi được một lượt).

## 5. Tốc độ + compute

Không request mới: khối đầu đọc phiên + dòng việc đã nạp; Admin bỏ một bước panel (cùng `GET /classes/:id/cham`); chấm trùng thêm 0 request (cùng PUT, hỏi tại chỗ).
`/my-work` không đổi đường / câu (máy chủ chỉ đổi thứ tự mảng ký hiệu trong bộ nhớ).
