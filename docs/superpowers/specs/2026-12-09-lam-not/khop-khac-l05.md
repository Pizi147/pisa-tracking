# L05 · ⋯ cùng chỗ, cùng mục ở mọi loại việc — khớp / khác

Luật: chủ SP 07/12 (L05) — ⋯ đầu panel mọi việc: **Sửa nội dung · Xoá việc · Lịch sử**; Mini Test có Khẩn; Bàn giao ✕ từng môn.
Mockup: `thiet-ke/v35/cong-viec.html#mk=c4` · `#mk=c5` (`v35-cong-viec.js` dòng 279–312), ghi chú `thiet-ke/v35/cong-viec-ghi-chu.md` mục C.
Code: `web/src/modules/congViec/KhoiGiaoViec.tsx` (`KhoiChu`, `OTenViec`, `dongLichSuGiao`) · `web/src/ui/LichSuThayDoi.tsx` (`LichSuGap menu`) · `web/src/ui/MenuDong.tsx` · `web/src/modules/students/NganCase.tsx` · `web/src/modules/worklist/MgmtTasksPage.tsx` · 12 panel việc thêm `menu` cho khối Nhật ký.
Máy chủ: không đổi (dùng `PUT /giao-viec/:loai/:id/ten` của N167 #2797).

## Bảng truy vết khung → thành phần → ảnh

| Khung | Ý | Thành phần web | Ảnh | Kết luận |
|---|---|---|---|---|
| c4 · c5 | ⋯ "Sửa nội dung" ở mọi việc | Việc có khối giao việc: mục `sua-nd` → ô **Tên việc** một dòng (N167, ≤ 200, rời ô / Enter lưu, Esc thôi, xoá trống = tên máy đặt) + ô Mô tả tại chỗ · Case (Mô tả Case, PA, Kết quả PA, Mini Test): mở ô sửa tên Case / kỹ năng (cùng nút ✎) · việc giao tay: chữ "Sửa công việc" → "Sửa nội dung" (mở form sửa sẵn có) | web-sua-* · web-c4-* | KHỚP (KHÁC nhỏ: tại chỗ thay vì hộp — luật "xử lý tại chỗ") |
| c4 · c5 | "Thêm mô tả" riêng ở ⋯ (N137) | gộp vào "Sửa nội dung" ở khối giao việc (một mục cho tên + mô tả) | web-sua-* | KHỚP |
| c4 · c5 | ⋯ "Lịch sử" | `LichSuGap menu`: chọn = mở khối Nhật ký + cuộn tới (một khối mỗi panel) | web-c4-* | KHỚP |
| c4 · c5 | Thứ tự Sửa nội dung · Xoá việc · Lịch sử | Sửa nội dung · (mục riêng của việc) · Lịch sử · **Xoá** cuối | web-c4-* · web-sua-* | KHÁC: Xoá luôn cuối, kẻ đỏ (luật N153 ③ — mục nguy hiểm tách cuối menu) |
| c4 · c5 | Xoá việc ở mọi việc | giữ quyền máy chủ: Bàn giao (`coTheXoa`), việc giao tay (`canXoa`), Case ("Xoá Case" / "Đề nghị Head xoá Case") | — | KHÁC: việc theo luật khác (chấm, Báo PH…) không có Xoá — máy chủ chưa cho xoá; không tự thêm quyền |
| c5 | Mini Test có Khẩn | đã có sẵn trên main: dòng `minitest:{id}` có `khanDuoc`, nút Khẩn ở khối đầu panel, khoá `minitest:` | (bấm thử uid 1 · minitest:1, bật + Hoàn tác) | KHỚP — không sửa |
| c7 | Bàn giao ✕ từng môn · "Đã xoá môn … · Hoàn tác" | — | — | [XM] PR riêng: cần bảng mới (môn bỏ khỏi bàn giao theo HV) + migrate + luật việc GVBM của môn đó (còn HV nào thì giữ việc, hết thì đóng?) — hỏi PTA |
| c4 | "n / 3 PA đang chạy", đủ 3 → nút tắt (N157) | — | — | Ngoài phạm vi L05 (chưa có trên web) — chép vào Việc để sau |

## Thao tác TRƯỚC → SAU

| Trước | Sau | Lý do |
|---|---|---|
| ⋯ khối giao việc: "Thêm mô tả" (chỉ khi chưa có) | ⋯ "Sửa nội dung": ô Tên việc + ô Mô tả tại chỗ | L05; tên việc (N167) chưa có lối sửa trên web |
| Tên việc: không sửa được trên web | Sửa tại chỗ, Hoàn tác trên thông báo "Đã đổi tên việc", Nhật ký "Đổi tên việc · cũ → mới" | N167 |
| ⋯ việc giao tay "Sửa công việc" | "Sửa nội dung" (cùng form) | một khái niệm một tên |
| ⋯ panel Case: Lịch sử? không; chỉ "Xoá Case" | Sửa nội dung · Lịch sử · Xoá Case | L05 |
| Nhật ký chỉ mở bằng bấm khối cuối thân | thêm lối ⋯ "Lịch sử" | L05 |
| Mục thân panel gửi lên ⋯ nối SAU "Xoá" của panel | chen TRƯỚC mục nguy hiểm | Xoá cuối (N153 ③) |

Không mất thao tác: "Thêm mô tả" ở việc giao tay vẫn còn (tại chỗ, nhanh hơn mở form); Mô tả vẫn bấm-là-sửa ở thân.

## Ảnh

Dữ liệu THẬT (seed demo, uid 1 Quản trị, "Tất cả"): `minitest:1` (Kết quả PA · Vương Bảo Ngọc — Mini Test) và `ban_giao:25` (Bàn giao MB FOU 23 → MB BE 09).
Ảnh `web-c4-{1440,375}.png` (⋯ mở) · `web-sua-{1440,375}.png` (sau "Sửa nội dung") · mockup `mk-c4-*` · `mk-c5-*` (scratchpad `l05\`, không commit).
Bấm thử: đổi tên → lưu → Nhật ký "Đổi tên việc" → Hoàn tác → xoá trống về tên máy (DB demo trả về như cũ); Khẩn Mini Test bật → Hoàn tác.

## Tốc độ + compute

0 request thêm khi mở panel (tên máy / tên riêng / quyền đã có trong `KhoiGv` của #2797). Đổi tên: 1 PUT (trả khối mới) + làm mới `/my-work` như mọi lần lưu ô chữ.
"Lịch sử" ở ⋯ chỉ mở khối đã tải — 0 request.
