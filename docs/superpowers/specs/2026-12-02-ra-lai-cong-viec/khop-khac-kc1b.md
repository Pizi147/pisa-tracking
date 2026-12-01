# KC-1b · Khẩn cấp ở MỌI việc (N127) — khớp / khác với mockup v30

Luật: N84, N102, N105, N127 (chủ SP 02/12 "Giữ ở mọi việc"). PTA đồng ý 02/12 cách lưu: bảng `viec_khan_dong(khoa)` theo khoá dòng `/my-work`, kèm 4 điều — không hàm đêm dọn bảng;
đọc cờ một câu cho cả danh sách (gộp vào câu `ganKhan` sẵn có, 0 câu thêm); bật trên việc chính / dòng gộp KHÔNG lan việc con; rủi ro khoá chấm đổi khi lịch tuần đổi — chấp nhận (`ponytail:`).
Xếp chồng trên PR KC-1 (#2530) — đổi base sang `main` trước khi merge.

Ảnh CẢ MÀN (scratchpad của session, không vào repo — Head Nguyễn Khánh Vy, vừa bật Khẩn):
`C:\Users\Admin\AppData\Local\Temp\claude\be56d5a5db8db251\e51caf49-cb30-4c43-a947-6c6ef34cf082\scratchpad\anh\kc1b-{cham,sos-cha,case}-{1440,1280,375}.png`.

## Hiện trạng trước PR
Nút Khẩn chỉ có ở việc giao (`LOAI_GIAO`, việc khung, việc tay — khối `KhoiGiaoViec`). Việc theo luật (chấm, Case mọi bước, Báo cáo PH, Mini Test, SOS việc chính, Ghi nhận xét, Cấp bậc HV cũ…) không có cách bật Khẩn.

## Sửa

| Chỗ | Sửa |
|---|---|
| `schema.sql` + `migrate/prKhanDong.ts` | bảng `viec_khan_dong(khoa TEXT PK, boi, luc)` — chỉ thêm, chạy lặp được |
| `giaoViec.ganKhan` | dòng không giao được (và không phải việc khung) đọc cờ theo khoá dòng — CÙNG câu (UNION ALL) với `viec_khan` → 0 câu thêm trên `/my-work` |
| `worklist/khanDong.ts` (mới) | `POST /viec-khan` { khoa, nhom, khan, khanCu }: việc phải có trong "Tất cả" của người bật (hàm danh sách thật, thu hẹp theo `nhom`) → 404 khi không còn; việc giao → 400 (đi đường cũ); quyền `quanKhanCn` (Head / Quản trị / CX / GĐCN chi nhánh việc) → 403; so-và-đổi `khanCu` → 409; nhật ký `giao_viec.khan`; bật → MỘT tin "Khẩn cấp · {việc}" cho người giữ; tắt → gỡ tin chưa đọc. `ganKhanDuoc` (0 câu) gắn `khanDuoc` cho dòng "Tất cả" |
| `ui/NutKhanDong.tsx` (mới) | nút dùng chung — đặt ngay sau Hạn ở khối đầu `.kgv` (`KhoiPtHan` chấm / Báo cáo PH, `CasePanel`, `PanelXetKyVong`, `KhoiGiaoViec` khi việc không giao được — SOS việc chính); panel không khối → cuối dòng phụ đầu panel (sau Hạn) |
| `HoTroHocVienTab` | cấp trạng thái + thao tác cho việc đang mở; bật / tắt áp ngay nhãn "Khẩn" lên dòng (`doiTam`), toast Hoàn tác; lỗi gắn theo việc |
| `xoaTaiKhoan` | cột `viec_khan_dong.boi` = dấu vết |

## Bảng truy vết khung → thành phần → ảnh

| Khung mockup (v30 `v30.js` 250–253) | Thành phần web | Ảnh | Kết quả |
|---|---|---|---|
| `.kgv` hàng Hạn: ngày + nút "Khẩn cấp" ngay cạnh, thế bật viền đỏ | `NutKhanDong` trong `.kgv-han` | kc1b-cham / kc1b-case / kc1b-sos-cha (1440, 1280, 375) | KHỚP |
| Người không có quyền: chữ tĩnh "Khẩn cấp" khi đang khẩn | `NutKhanDong` → `.nut-khan.tinh` | (người giữ việc: không có nút, dòng có nhãn) | KHỚP |
| Dòng việc khẩn: nhãn "Khẩn" trước hạn, chip "Khẩn cấp n" | sẵn có (`khan` trên dòng) | ba ảnh, cột trái | KHỚP |
| Panel không có khối đầu (Cấp bậc HV cũ, lô Phối hợp SOS cũ, tóm tắt "Chỉ … làm được") | nút cuối dòng phụ đầu panel, sau Hạn | kịch bản (đầu panel) | KHÁC nhỏ — mockup luôn có khối đầu; khối đầu cho các panel này thuộc KC-2 / KC-5 |

Tỉ lệ khớp: 3 KHỚP · 1 KHÁC nhỏ (nửa) → 3,5 / 4 ≈ **88 %** (dưới 90 % chỉ vì panel chưa có khối đầu — sẽ hết khi KC-2 bỏ tóm tắt, KC-5 khung panel chung).

## Thao tác TRƯỚC → SAU PR

| Thao tác | Trước | Sau |
|---|---|---|
| Head / QT / CX / GĐCN bật Khẩn việc chấm, Case, Báo cáo PH, Mini Test, SOS việc chính… | không có | nút "Khẩn cấp" cạnh Hạn; dòng nhãn "Khẩn", chip đếm, lên đầu mục khi tải lại; người giữ có tin |
| Tắt / Hoàn tác | — | nhãn mất ngay; tin chưa đọc được gỡ |
| Người giữ việc (GV, TVV…) | — | thấy nhãn "Khẩn" trên dòng; không nút; API 403 |
| Việc giao (Trao đổi với PH, Xử lý, việc tay…) | nút ở khối giao | giữ nguyên (KC-1) |

Không mất thao tác nào.

## Giới hạn (ghi rõ)
- Dòng GỘP tạo trên web (vd "4 HV · Trao đổi với gia đình", Case gộp cùng lớp) không có nút trên dòng gộp: bật theo từng việc bên trong khi mở việc đó; dòng gộp hiện "Khẩn" nếu có việc bên trong khẩn.
- Dòng mở sang trang khác (Bổ sung lịch sử `lich-su:`) không có panel → không có nút.
- `ponytail:` khoá dòng chấm gồm tuần — đổi lịch tuần thì cờ cũ mất (PTA chấp nhận).

## [XM] cho PTA
- Dòng đang "tạm dừng" (vd Trao đổi với PH chờ GV sửa) hiện chữ "tạm dừng" ở ô hạn thay cho hạn → nhãn "Khẩn" không hiện dù đã bật (máy chủ có cờ). Ô hạn ở `DanhSachViec.tsx` (đang trong #2529) — đề xuất: giữ nhãn "Khẩn" trước chữ "tạm dừng".
