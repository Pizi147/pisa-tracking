# KC-1 · Khẩn cấp không còn "tự hoàn thành" — khớp / khác với mockup v30 (d8 · b9)

Luật: N84, N102, N105, N126 ⑨, N127 (Khẩn ở mọi loại việc — làm ở PR KC-1b). Ảnh cặp CẢ MÀN (trái mockup v30 #d8 · phải web, Head Nguyễn Khánh Vy, việc
Trao đổi với PH · REPORT 1 · Trịnh Ngọc Ánh vừa bật Khẩn), ảnh ở scratchpad của session (không vào repo):
`C:\Users\Admin\AppData\Local\Temp\claude\412f9cae721c361c\035f7fe4-8d9e-486b-b7d3-182ddcf5457d\scratchpad\anh\cap-kc1-khan-{1440,1280,375}.png`.

## Gốc lỗi (đã kiểm)

- **Máy chủ không hoàn thành việc**: bật Khẩn ở 9 loại việc (Trao đổi với PH · Xếp lịch họp · Xử lý · Nhận thông tin · Bàn giao · Bàn giao môn · Chốt lộ trình · việc tay ·
  Kết quả họp) — sau tải lại, trạng thái giữ nguyên, việc còn ở `/my-work`.
- **Web**: khối đầu panel (`KhoiGiaoViec`) gọi `onDaDoi` = `onDaLam` ("đã làm xong") cho MỌI thay đổi (Khẩn · hạn · theo dõi · mô tả); danh sách
  (panel mở thì không tải lại — T8) giấu dòng như việc đã xong (`anCho`) + dải "✓ Đã lưu" → việc biến mất tới khi đóng panel, không nhãn "Khẩn", chip lọc không đếm.
  Cùng lỗi ở `PanelMeeting.datPhan` và việc tay (`MgmtTasksPage` `patch` / `datKhan` gọi `xong()`).
- **Máy chủ — Bàn giao môn**: dòng chưa có người giao / hạn mang `khungViec.id = null` → `ganKhan` không gắn cờ → không nhãn "Khẩn" dù đã bật.
- Kèm: `PanelNhanTin.datKhoi` bỏ mất lần đổi đầu (chỉ ghép khi đã có bản tạm) — trước đây bị che bởi tải lại.

## Sửa

| Chỗ | Sửa |
|---|---|
| `KhoiGiaoViec.daDoi` | `onDaDoi` CHỈ khi đổi trạng thái (Hoàn thành / mở lại); mọi thay đổi khối báo danh sách qua `BaoDoiViec` { loại, id, Khẩn, hạn, mở lại } |
| `HoTroHocVienTab` | áp Khẩn / hạn lên dòng của bản danh sách đang hiện (khớp dòng ↔ việc bằng `giaoCuaDong` — chuyển sang `shared/`, máy chủ + web một hàm); mở lại sau Hoàn thành → dòng hiện lại |
| `PanelMeeting` · `MgmtTasksPage` | đổi thuộc tính không gọi "xong"; Hoàn thành / Huỷ họp / Khôi phục / mở lại vẫn gọi |
| `PanelNhanTin.datKhoi` | ghép lên dữ liệu đang hiện |
| `giaoViec.ganKhan` (máy chủ) | Bàn giao môn chưa có id → tìm id khung theo lớp × môn đầu (một câu, chỉ khi có dòng như vậy) |

## Bảng truy vết khung → thành phần → ảnh

| Khung mockup | Thành phần web | Ảnh | Kết quả |
|---|---|---|---|
| d8 / b9 dòng việc khẩn: nhãn "Khẩn" ngay trước ngày, ngày giữ màu hạn | `HanA` (DanhSachViec) — dòng nay MANG cờ ngay sau khi bật | cap-kc1-khan-1440 / 1280 / 375 | KHỚP |
| d8 nút "Khẩn cấp" trong ô Hạn, thế bật viền đỏ | `nut-khan` (KhoiGiaoViec) `aria-pressed` | cả ba | KHỚP |
| b9 chip "⚡ Khẩn cấp n" trên hàng phạm vi, đếm việc khẩn | `cv-chip-khan` (đếm từ dòng đã áp) | 1440 / 1280 | KHỚP |
| b9 việc khẩn lên đầu mục | `soSanhDongViec` — áp khi danh sách tải lại (đóng panel / đổi tab); lúc panel còn mở dòng ĐỨNG YÊN (không nhảy dưới tay) | kịch bản (d) | KHÁC nhỏ — có chủ ý |
| Dòng KHÔNG thành "✓ Đã lưu", không biến mất | `daLam` chỉ khi đổi trạng thái | khan-kc1-2-sau.png | KHỚP |
| Thân panel (Mô tả, Tuyến, Việc con…) | ngoài phạm vi KC-1 (PR khung KC-5) | — | GIỮ |

Tỉ lệ khớp: 5 KHỚP / GIỮ · 1 KHÁC nhỏ (nửa) → 5,5 / 6 ≈ **92 %**.

## Thao tác TRƯỚC → SAU PR

| Thao tác | Trước | Sau |
|---|---|---|
| Bật Khẩn cấp ở panel | dòng thành "✓ Đã lưu" rồi biến mất tới khi đóng panel; không nhãn | dòng ở lại, nhãn "Khẩn" ngay, chip Khẩn cấp đếm; đóng panel → lên đầu mục |
| Tắt Khẩn / Hoàn tác (toast) | như trên | nhãn mất ngay |
| Sửa hạn / theo dõi / mô tả ở panel | dòng bị giấu như đã xong | dòng ở lại; hạn mới hiện ngay ở dòng |
| Hoàn thành | dải "✓ Đã lưu · Hoàn tác" | giữ nguyên |
| Bấm lại (mở lại việc) | dòng vẫn bị giấu tới khi đóng panel | dòng hiện lại ngay |
| Bàn giao môn bật Khẩn | không nhãn ở dòng | có nhãn |

Không mất thao tác nào.

## Câu hỏi còn lại (PTA)

- Trao đổi với PH: máy chủ chặn Hoàn thành khi Kết quả trống ("Ghi Kết quả trước khi Hoàn thành") — N100 không nói Kết quả bắt buộc. Giữ hay bỏ?
- N127 (Khẩn ở MỌI loại việc: chấm, Case, Báo cáo PH, SOS việc chính…) cần máy chủ cho thêm loại việc + nút ở panel luồng riêng → PR KC-1b ngay sau PR này.
