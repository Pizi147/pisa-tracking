# L05 · ⋯ cùng chỗ, cùng mục ở mọi loại việc — khớp / khác

Luật: chủ SP 07/12 (L05) — ⋯ đầu panel mọi việc: **Sửa nội dung · Xoá việc · Lịch sử**; Mini Test có Khẩn; Bàn giao ✕ từng môn.
Mockup: `thiet-ke/v35/cong-viec.html#mk=c4` · `#mk=c5` (`v35-cong-viec.js` dòng 279–312), ghi chú `thiet-ke/v35/cong-viec-ghi-chu.md` mục C.
Code: `web/src/modules/congViec/KhoiGiaoViec.tsx` (`KhoiChu`, `dongLichSuGiao`) · `web/src/ui/LichSuThayDoi.tsx` (`LichSuGap menu`) · `web/src/ui/MenuDong.tsx` · `web/src/modules/students/NganCase.tsx` · `web/src/modules/worklist/MgmtTasksPage.tsx` · 12 panel việc thêm `menu` cho khối Nhật ký.
Máy chủ: không đổi. API đổi tên N167 (#2797) giữ ở máy chủ; web không có lối sửa tên việc (chủ SP 09/12).

## Bảng truy vết khung → thành phần → ảnh

| Khung | Ý | Thành phần web | Ảnh | Kết luận |
|---|---|---|---|---|
| c4 · c5 | ⋯ "Sửa nội dung" ở mọi việc | Việc có khối giao việc: mục `sua-nd` → mở ô Mô tả tại chỗ (khi chưa có; có rồi thì ô Mô tả bấm-là-sửa ở thân) · Case (Mô tả Case, PA, Kết quả PA, Mini Test): mở ô sửa tên Case / kỹ năng (cùng nút ✎) · việc giao tay: chữ "Sửa công việc" → "Sửa nội dung" (mở form sửa sẵn có) | web-sua-* · web-c4-* | KHỚP (KHÁC nhỏ: tại chỗ thay vì hộp — luật "xử lý tại chỗ") |
| c4 · c5 | Sửa tên việc trong "Sửa nội dung" | — | — | BỎ — chủ SP 09/12: "cần gì phải sửa tên việc ở trong panel… tên việc để đó được rồi, mô tả thì để đó ok" |
| c4 · c5 | "Thêm mô tả" riêng ở ⋯ (N137) | đổi chữ thành "Sửa nội dung" ở khối giao việc (cùng chữ mọi việc) | web-sua-* | KHỚP |
| c4 · c5 | ⋯ "Lịch sử" | `LichSuGap menu`: chọn = mở khối Nhật ký + cuộn tới (một khối mỗi panel) | web-c4-* | KHỚP |
| c4 · c5 | Thứ tự Sửa nội dung · Xoá việc · Lịch sử | Sửa nội dung · (mục riêng của việc) · Lịch sử · **Xoá** cuối | web-c4-* · web-sua-* | KHÁC: Xoá luôn cuối, kẻ đỏ (luật N153 ③ — mục nguy hiểm tách cuối menu) |
| c4 · c5 | Xoá việc ở mọi việc | giữ quyền máy chủ: Bàn giao (`coTheXoa`), việc giao tay (`canXoa`), Case ("Xoá Case" / "Đề nghị Head xoá Case") | — | KHÁC: việc theo luật khác (chấm, Báo PH…) không có Xoá — máy chủ chưa cho xoá; không tự thêm quyền |
| c5 | Mini Test có Khẩn | đã có sẵn trên main: dòng `minitest:{id}` có `khanDuoc`, nút Khẩn ở khối đầu panel, khoá `minitest:` | (bấm thử uid 1 · minitest:1, bật + Hoàn tác) | KHỚP — không sửa |
| c7 | Bàn giao ✕ từng môn · "Đã xoá môn … · Hoàn tác" | — | — | [XM] PR riêng: cần bảng mới (môn bỏ khỏi bàn giao theo HV) + migrate + luật việc GVBM của môn đó (còn HV nào thì giữ việc, hết thì đóng?) — hỏi PTA |
| c4 | "n / 3 PA đang chạy", đủ 3 → nút tắt (N157) | — | — | Ngoài phạm vi L05 (chưa có trên web) — chép vào Việc để sau |

## Thao tác TRƯỚC → SAU

| Trước | Sau | Lý do |
|---|---|---|
| ⋯ khối giao việc: "Thêm mô tả" (chỉ khi chưa có) | ⋯ "Sửa nội dung": mở ô Mô tả tại chỗ | L05: cùng chữ ở mọi việc |
| Tên việc: không sửa được trên web | giữ như cũ (Nhật ký vẫn hiện dòng "Đổi tên việc" nếu máy chủ ghi) | chủ SP 09/12 |
| ⋯ việc giao tay "Sửa công việc" | "Sửa nội dung" (cùng form) | một khái niệm một tên |
| ⋯ panel Case: Lịch sử? không; chỉ "Xoá Case" | Sửa nội dung · Lịch sử · Xoá Case | L05 |
| Nhật ký chỉ mở bằng bấm khối cuối thân | thêm lối ⋯ "Lịch sử" | L05 |
| Mục thân panel gửi lên ⋯ nối SAU "Xoá" của panel | chen TRƯỚC mục nguy hiểm | Xoá cuối (N153 ③) |

Không mất thao tác: "Thêm mô tả" ở việc giao tay vẫn còn (tại chỗ, nhanh hơn mở form); Mô tả vẫn bấm-là-sửa ở thân.

## Ảnh

Dữ liệu THẬT (seed demo, uid 1 Quản trị, "Tất cả"): `minitest:1` (Kết quả PA · Vương Bảo Ngọc — Mini Test) và `ban_giao:25` (Bàn giao MB FOU 23 → MB BE 09).
Ảnh `web-c4-{1440,375}.png` (⋯ mở) · `web-sua-{1440,375}.png` (sau "Sửa nội dung") · mockup `mk-c4-*` · `mk-c5-*` (scratchpad `l05\`, không commit).
Bấm thử: ⋯ "Sửa nội dung" → ô Mô tả mở tại chỗ, không có ô Tên việc; Khẩn Mini Test bật → Hoàn tác.

## Tốc độ + compute

0 request thêm khi mở panel; "Sửa nội dung" chỉ mở ô Mô tả (lưu như mọi ô chữ).
"Lịch sử" ở ⋯ chỉ mở khối đã tải — 0 request.
