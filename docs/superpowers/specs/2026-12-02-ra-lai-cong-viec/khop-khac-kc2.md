# KC-2 · Xem mọi việc cùng form — bỏ panel cụt "Chỉ … hoặc Head làm được" (N126 ⑧⑬⑮)

Luật: N52, N88 ("người chỉ có quyền xem vẫn mở được nội dung theo phạm vi" · "có quyền sửa thì làm NGAY trên cùng form"), N118, N126 ⑧⑬ ("hiện thì làm được"), N128 (chuỗi rơi TVV → Lead TVV → Head).
Bảng lệch `khung-chung.md` #11 · #12 · #13 · #13b · L1 · L7. Xếp chồng trên PR KC-1 (#2530) — đổi base sang `main` trước khi merge.

Ảnh CẢ MÀN (scratchpad của session, không vào repo):
`C:\Users\Admin\AppData\Local\Temp\claude\be56d5a5db8db251\e51caf49-cb30-4c43-a947-6c6ef34cf082\scratchpad\anh\kc2-{qt-nhan-tin,head-bosung,cx-case}-{1440,1280,375}.png`
· sửa hạn: `…\anh\kc2-han-{1,2}-{nhan_tin,bao_ph_yt}-{1440,375}.png`.

## Gốc lỗi
- Web: việc của người khác mà cờ `lamThay` = false → `TomTatTheoDoi` (2–3 dòng + "Chỉ {X} hoặc Head làm được việc này") thay panel thật — kể cả khi người xem LÀ Head / Quản trị.
- Máy chủ: `lamThayCua` là danh sách trắng theo nhóm; thiếu nhánh → `false` với mọi người không giữ việc: Nhận thông tin (`nhan_tin`), Trao đổi với PH / Meeting phía TVV (`bao_ph_yt`, `phoi_hop_tvv` — dòng gộp n HV), Bổ sung hồ sơ thiếu (`bo_sung_ho_so`).

## Sửa

| Chỗ | Sửa |
|---|---|
| `HoTroHocVienTab` | bỏ `TomTatTheoDoi` + `khoaPanel`: MỌI dòng mở CÙNG panel thật; quyền máy chủ không đổi (không quyền → máy chủ chặn khi lưu, panel tự hiện chế độ đọc nếu có) |
| `mywork.lamThayCua` | + `nhan_tin` (Head / Quản trị / CX chi nhánh · lead BPXL — = `coTheHoanThanh` / `coTheDoiNguoi`), + `bao_ph_yt` · `phoi_hop_tvv` (Head / Quản trị / CX chi nhánh · Lead TVV), + `bo_sung_ho_so` (STUDENT_EDIT / STUDENT_EDIT_INFO lớp) — 0 câu |
| `CasePanel` | người không sửa được Case (`viewer.canEdit` false — CX, Head chi nhánh khác) mở từ Công việc → thẻ PA ĐỌC, không mở sẵn form Ghi kết quả / Xác nhận PA (trước đây tóm tắt che việc này) |

## Bảng truy vết khung → thành phần → ảnh

| Khung mockup | Thành phần web | Ảnh | Kết quả |
|---|---|---|---|
| d21 Nhận thông tin — QT mở là làm được, sửa Hạn | `PanelNhanTin` + `KhoiGiaoViec` | kc2-qt-nhan-tin-* · kc2-han-1-nhan_tin-* | KHỚP |
| d11 / g4 Trao đổi với PH (một HV trong dòng gộp) — Head / QT sửa Hạn | `PanelBaoPhTvv` + `KhoiGiaoViec` | kc2-han-{1,2}-bao_ph_yt-* | KHỚP |
| d26 Bổ sung hồ sơ — người sửa được thông tin HV sửa ngay trong panel | `PanelBoSungHoSo` | kc2-head-bosung-* | KHỚP |
| f7 "Chỉ xem" — cùng panel, ô chỉ đọc, chân ghi ai làm được | `CasePanel` thẻ đọc + "chỉ … làm được" sẵn có | kc2-cx-case-* | KHỚP |
| Dòng "n HV" chưa có panel lô (Trao đổi với PH nhóm, Vi phạm bị trả lại nhóm) | bung dòng như cũ — từng HV mở panel thật | kịch bản | GIỮ (#23 chờ chốt "mọi dòng n HV một kiểu") |

## Thao tác TRƯỚC → SAU PR

| Thao tác | Trước | Sau |
|---|---|---|
| QT / Head mở Nhận thông tin của BPXL | tóm tắt + "Chỉ … hoặc Head làm được" | panel thật: Xác nhận, đổi người, sửa Hạn, Khẩn |
| Head / QT mở Trao đổi với PH của TVV (dòng gộp → từng HV) | tóm tắt | panel thật, sửa Hạn |
| QT mở Bổ sung hồ sơ | tóm tắt "Target 1" | panel sửa thông tin HV |
| CX mở Case / Báo cáo PH / Bàn giao của GV | tóm tắt | panel thật; Case: thẻ đọc + "chỉ … làm được" |
| "Mở Case ›" trong tóm tắt | có | không cần — panel Case mở thẳng |

Không mất thao tác (mọi thao tác của tóm tắt có trong panel thật).

## Kiểm
- Playwright `kc2.mjs`: QT 174 · Head 138 · CX 174 dòng của người khác — mở từng dòng: 0 tóm tắt "hoặc Head làm được", 0 lỗi tải, 0 lỗi JS (các dòng "không mở panel" = dòng gộp chưa có panel lô / Bổ sung lịch sử mở trang — như cũ).
- `han.mjs`: QT + Head × Nhận thông tin + Trao đổi với PH × 1440 / 375 — ô Hạn bấm được, mở ô sửa: 24 / 24.
- Phép kiểm máy chủ `KC-2` (prGiaoViec): `lamThayCua` 4 nhóm × Head MB / Quản trị true, Head CP / GV false.

## [XM] / để sau
- Panel luồng riêng chưa có chế độ đọc riêng (vd Bàn giao, Báo cáo PH với người không quyền) → máy chủ vẫn chặn khi lưu (403 có lý do). Chế độ đọc đầy đủ từng panel: vùng VH / YT.
