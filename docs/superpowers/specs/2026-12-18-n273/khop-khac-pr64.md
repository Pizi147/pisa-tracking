# Khớp / khác · PR-64 — việc tay + Case (đợt dọn sau N273)

Nguồn: `ke-hoach-don.md` mục PR-64 (5 đề xuất PTA · 4 câu chủ SP chốt 17/12 · 2 lỗi K5 từ `khop-khac-pr62.md`). Luật: K1, K5, K8, K17, K19, K22.
Bấm thử mức ①: agent `nguoi-dung-bam-thu` chạy trên bản chép `mig.sqlite` (Head, GV giữ việc chính, GV việc con, GĐCN, CX, QT); chủ SP bảo dừng giữa chừng ("thôi bấm thử thế thôi được rồi") — phần đã bấm: giao việc + việc con, Khẩn việc con, người theo dõi, panel việc chính theo 5 vai (1440 / 1280). Ảnh: `C:\Users\Admin\AppData\Local\Temp\claude\s\244704879604\scratchpad\bam64\` (không commit).

## Thao tác TRƯỚC → SAU

| Chỗ | TRƯỚC | SAU | Phép kiểm / ảnh |
|---|---|---|---|
| Khẩn ở việc con việc tay | Chỉ người giao / Head / QT / CX / GĐCN; người giữ việc chính không bật được | + người giữ việc chính (nút + máy chủ); người nhận việc con vẫn không | prDon64 · ảnh 08b, 12 |
| Xoá việc tay | Người nhận không biết việc biến mất | Người nhận việc chính + việc con (trừ người xoá) nhận chuông "{tên} đã xoá việc · {việc}"; Khôi phục rút chuông | prDon64 |
| Tin quá hạn việc con | Người giao / theo dõi nhận một tin cho MỖI việc con | Một tin cho việc chính (cùng hạn), liệt kê việc con, mở việc chính; người nhận việc con vẫn tin riêng | prDon64 |
| GĐCN theo dõi | Đã tự thêm khi giao việc chính (L04) | Giữ nguyên; việc con không thêm (N258) — chỉ thêm phép kiểm | prDon64 · ảnh 11-gdcn |
| Việc tay đã dừng từ trước | Chip "Dừng hẳn" + "Lý do dừng hẳn: …"; Mở lại nằm trong ⋯ | Một dòng "Đã dừng (cũ) · lý do · Mở lại" (Mở lại ngay tại dòng, cùng hộp hỏi + Hoàn tác); ⋯ không còn Mở lại cho việc tay (việc tuyến giữ) | prDon64 |
| Chuyển việc chính | Không kéo việc con (đã đúng) | Giữ — chủ SP 17/12; thêm phép kiểm | prDon64 |
| Hạn việc con mặc định | Hạn chính − 1 ngày (form giao, "+ Việc con" việc tay); việc khác loại để trống | = hạn việc chính ở cả ba chỗ (form giao, "+ Việc con" việc tay, việc khác loại); hạn đã qua thì trống | prDon64, prGva GVa-4 |
| Nút Hoàn thành việc tay | Theo `canUpdate` (quản lý + người phụ trách): Head chỉ theo dõi vẫn có nút; người giao / người giữ việc chính KHÔNG có nút dù máy chủ cho | Người phụ trách, người giao, người giữ việc chính, quản lý (cùng cổng máy chủ) — trừ người CHỈ ở ô Theo dõi (Head / GĐCN / CX): không nút, máy chủ 403; vẫn Mở lại, ghi Kết quả, sửa. QT giữ quyền (chủ SP 17/12, PTA 18/12) | prDon64 · ảnh 11-* |
| Xác nhận Case Progress | GVCN lớp đang học xác nhận được Case kỹ năng GV khác (OV-12c) | Chỉ người sửa được Case (GV kỹ năng, chủ Case, QL); GVCN không nút, máy chủ 403, Công việc GVCN không còn dòng đó. Case về GVCN (không ai dạy) vẫn của GVCN | prOv12c 7 / 7b |
| Hoàn tác kết quả PA (K5) | Chữ vừa ghi mất, phải gõ lại | Mức + nhận xét thành nháp của PA — mở lại "Ghi kết quả" thấy ngay (nháp có sẵn thì giữ) | prDon64 |
| Hoàn thành Case (K5) | Toast "Đã hoàn thành Case · Hoàn tác" (mất sau vài giây); Kết quả cuối + tick Hoàn thành Case: KHÔNG Hoàn tác (lời 13/11) | "✓ Đã hoàn thành Case · Hoàn tác" ngay ở Kết luận (rồi Mở lại như cũ); Kết quả cuối + tick: Hoàn tác = mở lại Case rồi đảo lần ghi (chữ thành nháp) | prDon64, prHoanThanhCase HTC-2 |
| Mọi thao tác cũ | — | GIỮ: Giao việc, + Việc con, Khẩn, Theo dõi, đổi người, sửa hạn, Xoá + Khôi phục, Mở lại, Hoàn tác, Ghi kết quả / Lưu nháp, Hoàn thành Case, Mở lại Case | bấm thử |

## Check

`npm run check` sau khi gộp origin/main: EXIT 0 · 7584 đạt · tốc độ 96 đạt · đủ kiem-* (SQLD bỏ qua — máy không có sqld). Lần đầu đỏ 5 (do PR này: 3 phép kiểm soi mã cũ, trần câu) → đã sửa.

## Cần PTA biết

- **Thay lời 13/11:** HTC-2 ghi "chủ SP 13/11: không Hoàn tác" ở form Kết quả cuối + tick Hoàn thành Case. Lỗi K5 (PTA giao 18/12) mới hơn → đã thêm Hoàn tác, sửa phép kiểm. Chủ SP muốn giữ lời 13/11 thì bỏ `moCase` ở `CapNhatTuan.tsx`.
- **a8 đổi việc của GVCN:** GVCN không dạy kỹ năng đó mất dòng "Xác nhận Case" ở Công việc (GV kỹ năng nhận). Đây là hệ quả trực tiếp của câu chốt 17/12.

## Bảng K19

| Mã câu | Trả lời | Phép kiểm |
|---|---|---|
| A2 [Đ] | Người nhận tin xoá / quá hạn: người nhận (Cần làm) · người giao + theo dõi (Để biết, gộp theo việc chính); GĐCN theo dõi việc chính, không việc con | prDon64 |
| A4 [M] | Hàm đêm chạy lại không thêm tin quá hạn gộp (khoá `qua-han-vh:{việc chính}:con:{hạn}`) | prDon64 |
| B4 [Đ] | Việc chính và việc con độc lập: chuyển việc chính không kéo việc con | prDon64 |
| E1 [B] | Hoàn thành Case + Hoàn tác kết quả PA có "✓ … · Hoàn tác" tại chỗ; Khẩn việc con có Hoàn tác | prDon64 · ảnh 12b |
| E2 [Đ] | Xoá việc tay → Thùng rác, người nhận được báo, Khôi phục rút tin | prDon64 |
| E5 [M] | Hoàn tác kết quả PA giữ chữ (nháp); Hoàn tác Hoàn thành Case cùng lần ghi: mở lại Case + đảo lần ghi | prDon64 |
| F3 [M] | Web ẩn / hiện khớp máy chủ: `canKhan` = `coTheKhanVh`, `canXong` = cổng `updateMgmtTask` trừ người chỉ theo dõi, `coTheXacNhanCase` một hàm | prDon64, prOv12c, prN273d |
| H1 [M] | Tin quá hạn một hàm (`baoQuaHanViecTay`); dòng "Xác nhận Case" ở Công việc / Tổng quan / panel cùng `suaDuocCase` | prOv12c 7b |
| U5 [M] | Việc tay dừng cũ: một dòng, không khối lặp | prDon64 |

## Tốc độ + compute

- `/mgmt-tasks/:id`: `canXong` dừng sớm ở `coQuyen || phuTrach` (AU-2111: TVV không thêm câu); chỉ thêm tối đa 1 câu (`laNguoiTheoDoi`) cho quản lý không phải người giao / nhận.
- Hoàn tác kết quả PA: +1 câu UPDATE ghi nháp → trần `hoanTacKetQua` 106 → 107 (OV13b-8).
- Xoá việc: +1 câu đọc người nhận cả cây. Hàm đêm quá hạn: thêm cột tên việc chính (subquery theo khoá chính), không thêm vòng.
- Công việc (`/my-work`): bỏ vế GVCN ở dòng `cause` — không thêm câu.

## ponytail

- Không thêm chú thích `ponytail:` mới. Chú thích cũ ở `baoQuaHanViecTay` (quét `substr(due_date)`) giữ nguyên.
