# Hướng dẫn Công việc — nút "?" + sổ tay PDF (chủ SP 17/12)

**Vì sao:** deploy đêm 17/12; mọi vai cần học phần Công việc của bản mới. Viết như bản đang chạy (không "sắp tới", không ô "Sắp đổi").

**Hiện trạng (PTA kiểm 17/12):** nút "?" (`shared/huongDan/*.ts`, 8 vai) và 3 cẩm nang PDF (`docs/cam-nang/` Head · TVV · BPXL, 22–25 trang) đều theo web 03/12 (`PHIEN_BAN_HD = 4`) — lệch nhiều luật sau đó (N219–N277: panel một khung N251, Hoàn thành một chỗ, Kết thúc PA ở thẻ PA, Khẩn, bộ lọc / Góc nhìn / Lưu trữ N274, việc con, Mở lại có hộp hỏi, bỏ Dừng hẳn N275, tuyến không tuần tự, chuông một luật N277…). Chưa có cuốn cho GV.

## Đầu ra 1 — Nút "?" (PR code, chủ SP chọn "nút ? nhé")
- Cập nhật nội dung `shared/huongDan/*.ts` cho mọi vai khớp web mới về **Công việc + việc của từng vai**: thẻ việc (Khi nào có · Làm · Xong khi · Hạn · Làm sai · Không làm được · Sau đó), tab Trường hợp, màn Công việc / panel việc, Tôi muốn…, thuật ngữ. Bỏ thẻ / bước của thao tác đã bỏ.
- Giữ khuôn HD3 sẵn có, không đổi giao diện "?" (K3, K16). Chữ mới có bản Anh (`tsc` báo chữ chưa dịch).
- `PHIEN_BAN_HD = 5` + `CO_GI_MOI` ≤ 5 dòng tóm thay đổi lớn từ 03/12.
- Phép kiểm `prHd.tests.ts` (HD-NHAN chữ đậm có trên web, HD-CHI "Chỉ cho tôi" trỏ `data-hd` có thật…) đạt; thêm `data-hd` chỉ khi cần cho "Chỉ cho tôi" mới.
- Bấm thử mức ② (gọn): mở "?" bằng từng vai, bấm "Chỉ cho tôi" của thẻ mới; ảnh 1440.

## Đầu ra 2 — Sổ tay PDF (tài liệu, thay 3 cuốn cũ)
- `So-tay-Cong-viec.pdf` **chung** (6–8 trang): Công việc gồm gì (tab, nhóm, bộ lọc, Góc nhìn), mở một việc (panel một khung: Hoàn thành, Phụ trách, Hạn, Khẩn, Tuyến, việc con, bình luận, Hoàn tác / Mở lại), chuông, Đã hoàn thành, Lưu trữ, nút "?".
- 4 cuốn **theo nhóm vai** (5–8 trang mỗi cuốn): GV + GVCN · Head + GĐCN (kèm QT) · TVV + CX · BPXL + Admin. Mỗi cuốn: nhịp ngày / tuần / tháng · việc của vai (khi nào có · bấm gì · xong khi · hạn) · trường hợp hay gặp · không phải việc của vai.
- Ảnh chụp bản demo (dữ liệu giả, không tên HV thật), 1440. HTML + `docs/cam-nang/cam-nang.css` → PDF (Chrome headless như bản cũ). Ít chữ (K6), một khái niệm một tên.
- Xoá 3 cuốn cũ + ảnh không còn dùng.

## Chung
- Nguồn: `plan.md` 1.6 (K1, không viết theo trí nhớ) + web main mới nhất. PR-57 (tuyến không tuần tự) / PR-58 (chuông một luật, N277) sắp merge: viết theo `docs/superpowers/specs/2026-12-18-n273/ke-hoach.md`, soi lại code khi merge.
- Hai đầu ra nói cùng một điều: sổ tay dựa trên nội dung "?" mới (cùng thứ tự việc, cùng tên).
- Không ghi DB thật; chụp ảnh trên seed demo / bản chép.
