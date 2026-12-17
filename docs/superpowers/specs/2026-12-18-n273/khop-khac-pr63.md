# PR-63 · khớp / khác (đợt dọn N273 — máy chủ)

Không đổi giao diện, không mockup (K10); bấm thử mức ③ (K13): check + phép kiểm `prDon63` + đo trên bản chép mig.sqlite.

## Thao tác TRƯỚC → SAU

| Chỗ | TRƯỚC | SAU | Luật |
|---|---|---|---|
| Công việc · hạn "Kết quả họp" (CX / GĐCN) | 14 ngày từ ngày GVCN xác nhận (gốc Hạn mặc định) — lệch 5 ngày của Meeting CX ở Case & SOS | 5 ngày, tính cả ngày xác nhận, như "Xếp lịch họp"; nguồn = Hạn mặc định (QT sửa ở đó) | N91, N58 |
| Việc Kết quả họp đã có hạn sửa tay (`han_chon`) | Giữ hạn tay | GIỮ | N58 |
| Lớp kết thúc · việc Ý thức (lần xử lý) của HV Kết thúc học | Người giữ nhảy về Head (ghi danh `completed` không có ngày rời) | GVCN lớp gốc giữ (ngày rời = ngày Kết thúc học của HV) | N71, PR-54 |
| Lớp kết thúc · việc Ý thức còn mở của HV vào Lưu trữ | "Dừng — HV vào Lưu trữ" | GIỮ ([XM] b) | Lưu trữ 26/11 |
| Báo cáo PH · tab lớp đã kết thúc, đợt mở trước ngày kết thúc | "0/0 HV" | Có HV kết thúc cùng ngày lớp: xem / viết / lưu được | N273 24 |
| Báo cáo PH · HV Kết thúc học TRƯỚC ngày lớp kết thúc | Không có | GIỮ không có | N71 |
| Báo cáo PH · việc GV / chip lớp đã kết thúc | Theo PR-54 | GIỮ (không sinh việc) | N273 24 |
| Chuông "đã khôi phục" lần xử lý | GVCN lớp hôm nay (trừ người bấm) | Người lập lần xử lý (cùng người nhận tin thu hồi) + người đã thu hồi, trừ người bấm — GVCN tự khôi phục thì Head được báo | N273 23 |
| Hoàn tác Khôi phục | Gỡ tin khôi phục | GIỮ (gỡ cho mọi người nhận) | K5 |

Mọi thao tác cũ giữ nguyên (Thu hồi, Hoàn tác, Khôi phục, sửa hạn, mở Báo cáo PH).

## Tốc độ + compute
- Ý 1: không thêm câu SQL.
- Ý 2: `ROI_LOP_SQL` thêm một `COALESCE` + điều kiện trên `students` đã nối sẵn; bản chép: 1223 cặp (HV, lớp), 0,01 s.
- Ý 3: thêm một điều kiện OR trong câu đọc ghi danh sẵn có, không thêm câu.
- Ý 4: thêm 1 câu đọc người thu hồi (theo khoá chính lần xử lý) mỗi lần bấm Khôi phục.
