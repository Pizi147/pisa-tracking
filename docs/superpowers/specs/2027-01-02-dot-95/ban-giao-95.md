# Bàn giao Đợt 95 · chặng 1 (02/01/2027)

Nhánh `claude/dot-95-05bf9f`, gốc `3d6fc8a5b`. Xong việc 1–5 của `ke-hoach.md`. Chưa gộp origin/main, chưa check đầy đủ, chưa push, chưa PR. Không migrate, không đổi quyền, không thêm đường API.

## Đã làm
1. **Mô tả:** bước hệ thống khép theo việc chính (`system_theo_cha`) lại có dòng; bước người bỏ tay, bước hệ thống rút thì không (`phoiHop.ts` `moTaSosTuDong`).
2. **Kỹ năng đã xoá Case:** dòng mờ "Đã xoá Case dd/mm/yy · người xin", đúng thứ tự kỹ năng; "Khôi phục" chỉ hiện cho người khôi phục được theo luật Thùng rác (`khoiPhucDuocCase`, dùng chung với `kiemQuyen`). Thẻ kỹ năng ở khung Case ghi "Đã xoá". Case mở tay mới cùng kỹ năng thì hiện Case mới thay dòng đã xoá (`sosCha.ts`, `tuyen.ts`, `KhoiCasePa.tsx`, `NganCase.tsx`).
3. **Trạng thái:** PA tới ngày mở ghi mà chưa ghi kỳ đó = "Chờ kết quả", vòng nét đứt; cùng chữ ở khối Case & phương án, thẻ kỹ năng, dòng Case trong Tuyến và chữ Case ở Mô tả việc nhóm Trao đổi với PH.
4. **Cột:** mọi dòng chung một bộ cột (subgrid), người giữ rút hai chữ, rê thấy đủ tên. Kiểu hẹp dưới 560 px: sửa luôn tên người dính ngày hạn (có từ trước).
5. **Xin xoá Case phải ghi lý do** (chủ SP 02/01): người phải xin (`cachXoaCase` = 'xin') bấm "Đề nghị Head xoá Case" thì ô Lý do mở ngay dưới đầu khung Case (`FormXinXoaCase`, `CasePanel.tsx`; trong cột Hồ sơ HV thì mở ở nút cuối Case). Ít nhất 3 chữ cái, cùng luật `duLyDoBuoc` với ô lý do bỏ kỹ năng (N434). Máy chủ chặn 400 kèm câu chỉ tải lại trang; lưu ở `yeu_cau_duyet.ly_do`. Lý do hiện ở thẻ Chờ duyệt, Lịch sử Case (người, đã duyệt / đã rút / chờ) và dòng "Đã xoá Case" (hai dòng, dài hơn thì rê). Thẻ cũ không lý do: không thêm dòng. Head xoá thẳng, GV xoá Case tự tạo, xin xoá PA, xoá Kết quả PA giữ nguyên. `CaseLo` không có lối xoá riêng (dùng chung `NganCase`).
   `DELETE /cases/:id` nay đọc `lyDo` trong thân gửi lên. Hướng dẫn GV, Head và câu tiếng Anh đã sửa.

## Đã kiểm
- Việc 5: D95-7, 8, 9 (7 và 9 đỏ trước khi sửa). 24 tệp phép kiểm liên quan đạt (601 phép); sửa cuối (con trỏ về ô khi thiếu chữ) chạy lại 8 tệp, 157 phép đạt. Bốn tệp kiểm cũ có lời gọi xin xoá Case được thêm lý do, `prP1Case` đổi tên hàm dò. Bấm thật trên bản chép: thiếu chữ, mất mạng giữ chữ, gửi, Head duyệt, khôi phục.
- Trước khi sửa D95-1, 2, 3, 5, 6 đỏ; nay `prDot95` 6 / 6. Tính cả tệp này, 27 tệp phép kiểm liên quan đều đạt (gồm trần số câu của tuyến ở `prTuyenBam`); 14 tệp trong đó chạy trước hai sửa cuối (một chữ ở `NganCase.tsx`, CSS kiểu hẹp). `tsc` hai phía 0, `kiem-css` sạch.
- `prDot42a1`: đổi hai chuỗi dò mã theo tên mới, không bớt phép kiểm.
- Bản chép 360 lượt SOS: 62 lượt Mô tả đổi, lượt khác giữ từng chữ. 56 lượt chỉ thêm dòng GVCN; 6 lượt có lại cả mã tuần / dòng Kỳ vọng, hoặc dòng GVCN dài thêm phần meeting (trước đó mọi bước đều bị loại).
- Mở việc chính: 25 câu trước = 25 câu sau (Head, GVCN, TVV).
- Ảnh 1502: trước có nền sáng, sau có sáng và tối; chưa có ảnh trước nền tối.
- Cột ở 640, 700, 750, 840, 540 px: không tràn, mũi tên lệch 0 px. 750 trở lên mọi ô một dòng; 700 chỉ Nguyên nhân hai dòng; 640 Nguyên nhân tới ba dòng, Phương án hai dòng. Ở màn 1502 (khung khoảng 680) Nguyên nhân dài vẫn hai dòng vì hết chỗ.
- `kiem.mjs` ba tệp tsx: 5 dòng "phải sửa" là báo nhầm hoặc có từ trước (viền focus nằm ở CSS chung, dấu ⚠ cũ).

## Để bấm thử cuối
- Head: bấm Khôi phục ở dòng "Đã xoá Case" → Case về đúng chỗ, số kỹ năng tăng; GV bộ môn, TVV không thấy nút.
- GV: ⋯ › Đề nghị Head xoá Case → gửi thiếu lý do bị báo ở ô; đủ thì thành dòng chờ + Rút lại; rút rồi xin lại được. Từ Hồ sơ HV: ô mở ở cuối Case (chưa bấm thật).
- Head: thẻ Xoá Case có mục Lý do; xoá thẳng không bị hỏi.
- GV ghi kết quả kỳ đang nợ → "Chờ kết quả" thành "Đang chạy", hạn sang kỳ sau.
- GVCN Hoàn thành việc chính rồi mở lại → Mô tả vẫn có dòng GVCN.
- Khung Case: thẻ kỹ năng "Đã xoá" mờ, các thẻ khác mở đúng.

## Khi gộp (chặng 2)
Đợt 91b cũng sửa `NganCase.tsx`, `KhoiTuyen.tsx`, `KhoiEmBaoPh.tsx`, `index.css`, khác dòng. Chú thích `ponytail:` ở `CASE_XOA_JSON` (`sosCha.ts`): quét mục Case của Thùng rác, tới hàng nghìn mục thì thêm chỉ mục. Còn `/ponytail-review`, bảng K19, check đầy đủ.

## Chưa chắc
- Ngưỡng lý do là 3 chữ cái (theo N434), không phải 8 ký tự của N50.
- Lý do áp cho mọi lần XIN xoá Case, kể cả Case tự tạo còn PA theo quy chế.
- Nhóm "Kỹ năng cần PA" trong Tuyến chưa ghi kỹ năng đã xoá Case (kế hoạch không nêu).
- Mục Thùng rác đã dọn sau 30 ngày: dòng chỉ còn ngày, không tên người, không Khôi phục.
- HV tạm dừng vẫn có thể ghi "Chờ kết quả".
- Case mở tay mới cùng kỹ năng nay hiện ở khung SOS của lượt; dữ liệu thật chưa có ca nào.
