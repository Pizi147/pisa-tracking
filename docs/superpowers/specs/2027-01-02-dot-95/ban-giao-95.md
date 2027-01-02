# Bàn giao Đợt 95 (02/01/2027)

Nhánh `claude/dot-95-05bf9f`, gốc `3d6fc8a5b`. Xong việc 1–5 của `ke-hoach.md`. Đã gộp origin/main (Đợt 91, 94 và kế hoạch Đợt 96); số check và PR ở mô tả PR. Không migrate, không đổi quyền, không thêm đường API.

## Đã làm
1. **Mô tả:** bước hệ thống khép theo việc chính (`system_theo_cha`) lại có dòng; bước người bỏ tay, bước hệ thống rút thì không (`phoiHop.ts` `moTaSosTuDong`).
2. **Kỹ năng đã xoá Case:** dòng mờ "Đã xoá Case dd/mm/yy · người xin", đúng thứ tự kỹ năng; "Khôi phục" chỉ hiện cho người khôi phục được theo luật Thùng rác (`khoiPhucDuocCase`, dùng chung với `kiemQuyen`). Thẻ kỹ năng ở khung Case ghi "Đã xoá". Case mở tay mới cùng kỹ năng thì hiện Case mới thay dòng đã xoá (`sosCha.ts`, `tuyen.ts`, `KhoiCasePa.tsx`, `NganCase.tsx`).
3. **Trạng thái:** PA tới ngày mở ghi mà chưa ghi kỳ đó = "Chờ kết quả", vòng nét đứt; cùng chữ ở khối Case & phương án, thẻ kỹ năng, dòng Case trong Tuyến và chữ Case ở Mô tả việc nhóm Trao đổi với PH. HV không đang học (`HV_DANG_HOC_SQL`, cùng luật với việc Kết quả PA) thì không ghi "Chờ kết quả", trong cùng câu đọc.
4. **Cột:** mọi dòng chung một bộ cột (subgrid), người giữ rút hai chữ, rê thấy đủ tên. Kiểu hẹp dưới 560 px: sửa luôn tên người dính ngày hạn (có từ trước).
5. **Xin xoá Case phải ghi lý do** (chủ SP 02/01): người phải xin (`cachXoaCase` = 'xin') bấm "Đề nghị Head xoá Case" thì ô Lý do mở ngay dưới đầu khung Case (`FormXinXoaCase`, `CasePanel.tsx`; trong cột Hồ sơ HV thì mở ở nút cuối Case). Ít nhất 3 chữ cái, cùng luật `duLyDoBuoc` với ô lý do bỏ kỹ năng (N434). Máy chủ chặn 400 kèm câu chỉ tải lại trang; lưu ở `yeu_cau_duyet.ly_do`. Lý do hiện ở thẻ Chờ duyệt, Lịch sử Case (người, đã duyệt / đã rút / chờ) và dòng "Đã xoá Case" (hai dòng, dài hơn thì rê). Thẻ cũ không lý do: không thêm dòng. Head xoá thẳng, GV xoá Case tự tạo, xin xoá PA, xoá Kết quả PA giữ nguyên. `CaseLo` không có lối xoá riêng (dùng chung `NganCase`).
   `DELETE /cases/:id` nay đọc `lyDo` trong thân gửi lên. Hướng dẫn GV, Head và câu tiếng Anh đã sửa.

## Đã kiểm
- Tạm dừng: D95-5b đỏ trước khi sửa. Bấm Tạm dừng thật thì máy khép Case nên ghi "Xong"; "Đang chạy" chỉ gặp khi HV tạm dừng mà Case còn mở (bản chép: 0 ca).
- Việc 5: D95-7, 8, 9 (7 và 9 đỏ trước khi sửa). 24 tệp phép kiểm liên quan đạt (601 phép); sửa cuối (con trỏ về ô khi thiếu chữ) chạy lại 8 tệp, 157 phép đạt. Bốn tệp kiểm cũ có lời gọi xin xoá Case được thêm lý do, `prP1Case` đổi tên hàm dò. Bấm thật trên bản chép: thiếu chữ, mất mạng giữ chữ, gửi, Head duyệt, khôi phục.
- Trước khi sửa D95-1, 2, 3, 5, 6 đỏ; nay `prDot95` 6 / 6. Tính cả tệp này, 27 tệp phép kiểm liên quan đều đạt (gồm trần số câu của tuyến ở `prTuyenBam`); 14 tệp trong đó chạy trước hai sửa cuối (một chữ ở `NganCase.tsx`, CSS kiểu hẹp). `tsc` hai phía 0, `kiem-css` sạch.
- `prDot42a1`: đổi hai chuỗi dò mã theo tên mới, không bớt phép kiểm.
- Bản chép 360 lượt SOS: 62 lượt Mô tả đổi, lượt khác giữ từng chữ. 56 lượt chỉ thêm dòng GVCN; 6 lượt có lại cả mã tuần / dòng Kỳ vọng, hoặc dòng GVCN dài thêm phần meeting (trước đó mọi bước đều bị loại).
- Mở việc chính: 25 câu trước = 25 câu sau (Head, GVCN, TVV).
- Ảnh 1502: trước có nền sáng, sau có sáng và tối; chưa có ảnh trước nền tối.
- Cột ở 640, 700, 750, 840, 540 px: không tràn, mũi tên lệch 0 px. 750 trở lên mọi ô một dòng; 700 chỉ Nguyên nhân hai dòng; 640 Nguyên nhân tới ba dòng, Phương án hai dòng. Ở màn 1502 (khung khoảng 680) Nguyên nhân dài vẫn hai dòng vì hết chỗ.
- `kiem.mjs` bốn tệp tsx: 16 dòng "phải sửa". 12 dấu ⚠ đều có từ trước (`CasePanel.tsx` 10, `NganCase.tsx` 2, bằng bản gốc; nhánh này không thêm dấu nào). 4 dòng viền focus là báo nhầm (nằm ở CSS chung).

## Để bấm thử cuối
- Head: bấm Khôi phục ở dòng "Đã xoá Case" → Case về đúng chỗ, số kỹ năng tăng; GV bộ môn, TVV không thấy nút.
- GV: ⋯ › Đề nghị Head xoá Case → gửi thiếu lý do bị báo ở ô; đủ thì thành dòng chờ + Rút lại; rút rồi xin lại được. Từ Hồ sơ HV: ô mở ở cuối Case (chưa bấm thật).
- Head: thẻ Xoá Case có mục Lý do; xoá thẳng không bị hỏi.
- GV ghi kết quả kỳ đang nợ → "Chờ kết quả" thành "Đang chạy", hạn sang kỳ sau.
- GVCN Hoàn thành việc chính rồi mở lại → Mô tả vẫn có dòng GVCN.
- Khung Case: thẻ kỹ năng "Đã xoá" mờ, các thẻ khác mở đúng.

## Sau khi gộp main
- `run.ts` giữ cả hai dòng khai (Đợt 94, 95); các tệp khác tự gộp, không dòng nào trùng.
- Chụp lại ảnh khối Case & phương án, thẻ kỹ năng, Tuyến: "Học Tutor" vừa cột, nền sáng và tối đều không vỡ hàng. Tên loại PA chỉ đọc qua `tenLoaiPa`.
- Bảy tệp kiểm dựng HV nghỉ bằng `paused` (`prAuSoQl`, `prBanGiaoDot`, `prBaoCaoPh`, `prDot62b`, `prN434`, `prTraLai`, `prTu22`) đổi sang `inactive`: đều đạt, không lộ lỗi nào.
- `kiem.mjs` chạy lại trên mọi tệp tsx đã sửa: 18 dòng "phải sửa" = 13 dấu ⚠ có từ trước, 5 dòng viền focus báo nhầm; nhánh không thêm dấu ⚠ nào.
- Chú thích `ponytail:` duy nhất: `CASE_XOA_JSON` (`sosCha.ts`) quét mục Case của Thùng rác, tới hàng nghìn mục thì thêm chỉ mục.

## PTA đã chốt (02/01)
- Lý do ít nhất 3 chữ cái (theo N434); áp cho mọi lần phải XIN xoá Case, kể cả Case tự tạo còn PA theo quy chế.
- Nhóm "Kỹ năng cần PA" trong Tuyến không thêm gì. Mục đã dọn khỏi Thùng rác: chỉ còn ngày, không tên người, không Khôi phục.
- Case mở tay mới cùng kỹ năng hiện ở khung SOS của lượt (dữ liệu thật chưa có ca nào).

## Sửa thêm theo PTA (02/01)
- Tin "Dừng · SOS": HV tạm dừng nay ghi "HV tạm dừng", trước luôn ghi "Học viên vào Lưu trữ" (`xetTuXongSos` tìm `students.status = 'paused'`, app chỉ ghi `inactive`). Nhận Tạm dừng bằng `inactive`, như trang Lưu trữ và hồ sơ HV. Phép D95-5c đỏ trước; `prDot71g` đổi bộ dựng `paused` → `inactive` vì nó che lỗi này.
