# PR-56 · N273 c8, c15, c16 + N275 — khớp / khác

Nguồn: `plan.md` N273 (chủ SP 18/12) mục c8, c15, c16 · N275 (hộp hỏi có đầu có đuôi) · kế hoạch `ke-hoach.md` dòng 48–51, Q6, Q7. Không mockup (không đổi bố cục — thêm hộp hỏi nhỏ dưới nút theo mẫu sẵn có, bỏ mục menu, K10). Bấm thử mức ① ĐỦ (panel việc, quyền, chuông, sinh việc).
Ảnh (KHÔNG commit, K14) ở scratchpad session: `pr56/anh/truoc`, `pr56/anh/sau`, `pr56/agent`.

## Sửa

| Mục | Sửa | Phép kiểm |
|---|---|---|
| c8 + N275 | "Mở lại" việc đã xong / đã dừng (nút Hoàn thành ✓ ở panel, ⋯ › Mở lại) → hộp nhỏ ngay dưới nút: "Mở lại việc “tên”?" · "Việc về Đang làm · hạn dd/mm/yy · A, B được báo" · nút "Để nguyên" · "Mở lại việc". Chỉ việc đó về Đang làm, hạn đã qua → hôm nay + 3 (`hanKhiBoXong`); việc con giữ nguyên. Hoàn tác trên toast vẫn về nguyên trạng (việc con khép theo mở lại như cũ) | prN273d "N273 c8 · Mở lại việc chính SOS", "N275 · Mở lại có hộp hỏi", SVX-1, SVX-4 |
| c15 | Việc tay bỏ Dừng hẳn (`canDung` false, API 400 "cần thêm thời gian thì sửa hạn, không cần nữa thì Xoá"); Hoàn tác (nhanh) của dữ liệu cũ vẫn được | prN273d "c15 · không còn Dừng hẳn", RA03-5, N272 a4 |
| c15 | Việc tay đã dừng từ trước (dữ liệu cũ): đổi người, sửa hạn được (gỡ chặn) | prN273d "c15 · việc đã dừng từ trước", N167-7 |
| c15 | Xoá việc tay mọi trạng thái (kể cả đã có cập nhật) → Thùng rác cả cây việc con, Hoàn tác + khôi phục. Còn chặn: việc lặp đã có bản sau, việc đã sinh PA. Việc tuyến giữ luật cũ | prN273d "c15 · Xoá thay Dừng", R2-C8 |
| c15 | Người nhận đổi người phụ trách → người giao được báo | prN273d "c15 · người nhận chuyển việc" |
| c15 | Khẩn việc tay: chỉ người giao / quản lý (người nhận hết nút Khẩn, API 403) | prN273d "c15 · Khẩn cấp", KHAN-2, N167-4 |
| c16 | Việc con: người thực hiện mặc định người nhận việc chính; không bắt chọn người / hạn (để trống → máy chủ lấy theo việc chính) — cả "+ Giao việc" kèm việc con lẫn "+ Việc con" trong panel | prN273d "c16 · việc con không bắt người / hạn", N226-4, R50-6 |
| c16 | "Bỏ hoàn thành" → "Mở lại" (toast, chuông, title nút) | prN273d "c16 · Bỏ hoàn thành → Mở lại", SVX-1, SVX-4 |
| c16 + c3 | Một tin "Quá hạn" ngày đầu việc tay quá hạn cho người nhận + người giao + người theo dõi (c3), một người một tin (khoá việc + ngày; hàm đêm `doiChieuSo`) | prN273d "c16 · việc tay quá hạn" |
| Agent bấm thử (sửa) | Hoàn tác trên toast sau Mở lại việc quá hạn: về nguyên trạng (hạn cũ, ngày xong cũ, không chuông "Xong", rút "mở lại"); ô hạn tắt "Đã đổi hạn" | prN273d "c8 · Hoàn tác (toast) lần Mở lại" |
| Agent bấm thử (sửa) | Việc con: người giữ việc chính không còn thấy nút Khẩn (máy chủ vốn chặn) | prN273d "c15 · việc con của việc tay" |
| Agent bấm thử (sửa) | Esc trong hộp "Mở lại việc" chỉ đóng hộp (con trỏ vào "Để nguyên" khi mở), không đóng panel | prN273d "N275" |
| Agent bấm thử (sửa) | Sửa việc đã xong rồi Mở lại trong 30 phút: một chuông giữ đủ ("đổi phụ trách: B, mở lại") — người mới không mất tin được giao | prN273d "sửa việc đã xong rồi Mở lại" |
| Agent bấm thử (sửa) | Chữ: toast ⋯ Mở lại "Mở lại · tên" (trước "Đã mở lại"); ô tên việc con trong form giao "Tên việc con" (trước "Mô tả việc con") | đọc diff |

## Thao tác TRƯỚC → SAU

| Thao tác | Trước | Sau |
|---|---|---|
| Người nhận bấm lại Hoàn thành ✓ (việc đã xong) | Về Đang làm ngay, toast "Bỏ hoàn thành" | Hộp hỏi có đầu có đuôi; "Mở lại việc" → Đang làm, toast "Mở lại · Hoàn tác"; "Để nguyên" → không đổi |
| ⋯ của việc tay (Head / người giao / người nhận) | Có "Dừng việc…" | Không còn; Xoá việc ở cuối menu |
| ⋯ › Mở lại (việc đã dừng từ trước) | Mở lại ngay | Qua hộp hỏi như trên |
| Xoá việc tay đã có cập nhật | 400 "dùng Dừng hẳn" | Xoá được, Hoàn tác + khôi phục |
| Đổi người / sửa hạn việc đã dừng | Bị chặn | Được |
| Người nhận bấm Khẩn cấp | Được | Không có nút |
| "+ Việc con" trong panel | Ô Người phụ trách trống, bắt chọn người + hạn | Điền sẵn người nhận việc chính; để trống vẫn thêm được |
| "+ Giao việc" kèm việc con | Việc con thiếu người / hạn → chặn | Lấy theo việc chính |
| Chuông mở lại | "A đã bỏ hoàn thành · việc" | "A đã mở lại · việc" |
| Việc tay quá hạn | Không tin | Một tin "Quá hạn" ngày đầu (người nhận + người giao + người theo dõi) |
| Hoàn tác trên toast sau Mở lại việc quá hạn | Về Xong nhưng giữ hạn mới, ngày xong = hôm nay, thêm chuông "Xong" | Về y nguyên trước khi mở |
| Giữ nguyên | Hoàn tác trên toast, Hoàn thành, sửa hạn, đổi người, Theo dõi, Việc con, Xoá, Lưu trữ › Đã xoá, mọi thao tác của việc tuyến (Dừng hẳn việc tuyến giữ) | Giữ |

## Ghi chú

- Hạn mặc định ô "+ Việc con" trong panel giữ như cũ (hạn việc chính − 1 ngày, `giaTriDauGiaoViec`); đề bài c16 chỉ đổi người mặc định + bỏ bắt buộc.
- Việc chính SOS (`hoanThanhCha`): "Mở lại" (không `nhanh`) không còn mở lại việc con đã khép theo — Q6; Hoàn tác trên toast vẫn mở lại (N91-4, R50-1 đổi sang `nhanh`).

## Chưa làm / [XM]

Xem mô tả PR-56.
