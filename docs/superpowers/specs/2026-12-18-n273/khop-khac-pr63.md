# PR-63 · khớp / khác (đợt dọn N273 — máy chủ)

Giao diện chỉ bỏ hai dòng ở Quản trị › Hạn mặc định (bớt dòng theo mẫu `xet_lai`, không mockup — K10). Phần còn lại máy chủ: check + phép kiểm `prDon63` + đo trên bản chép mig.sqlite.

## Thao tác TRƯỚC → SAU

| Chỗ | TRƯỚC | SAU | Luật |
|---|---|---|---|
| Công việc · hạn "Xếp lịch họp" + "Kết quả họp" (BPXL / CX · GĐCN) | Hạn mặc định: 5 / 14 ngày từ ngày tạo phần — lệch 5 ngày của dòng Meeting CX ở Case & SOS | Theo hạn dòng Meeting CX ở Quản trị › Case & SOS (gốc 5 ngày), tính cả ngày lên SOS; một hạn một chỗ sửa (PTA 18/12) | N91, N58 |
| Việc Meeting đang mở lúc lên bản (tạo trước mốc `pr_han_meeting_case_sos_da_chay` = ngày migrate) | — | GIỮ hạn cũ 5 / 14 (không sửa dữ liệu cũ); DB mới không mốc | PTA 18/12 |
| Quản trị › Hạn mặc định | Có hai dòng "Xếp lịch họp CX/GĐCN", "Kết quả meeting CX/GĐCN" | Bỏ hai dòng (giữ khoá như `xet_lai`, bản đã lưu vẫn hợp lệ) | PTA 18/12 |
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
- Ý 1: đọc bản Case & SOS đang dùng — nhớ theo request, +1 câu / request chỉ ở đường chưa nạp bản đó (`viecGiaoChoToi` 3 → 4); mốc đọc qua `getConfig` (nhớ theo tiến trình).
- Ý 2: `ROI_LOP_SQL` thêm một `COALESCE` + điều kiện trên `students` đã nối sẵn; bản chép: 1223 cặp (HV, lớp), 0,01 s.
- Ý 3: thêm một điều kiện OR trong câu đọc ghi danh sẵn có, không thêm câu.
- Ý 4: thêm 1 câu đọc người thu hồi (theo khoá chính lần xử lý) mỗi lần bấm Khôi phục.
