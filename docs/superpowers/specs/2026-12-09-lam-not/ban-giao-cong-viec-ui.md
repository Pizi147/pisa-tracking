# Bàn giao S4 `cong-viec-ui` (Opus 5.5 · high)

- Nhánh `claude/cong-viec-ui-940b88`, worktree `.claude/worktrees/quyen-admin-44515a`. Code xong bộ A (a1–a9, b1–b2, g1–g2); khop-khac: `khop-khac-cong-viec.md`.
- Ảnh cặp (không commit): scratchpad session `C:\Users\Admin\AppData\Local\Temp\claude\s\020981830413\scratchpad\` — `mk\*.png` (mockup), `web\*-sau.png` / `*-sang.png` (web).
- DB demo cục bộ đã `npm run migrate` (cột `violations.khoi_phuc_luc` của main) — không phải DB thật.
- Đã rebase lên origin/main 275e171a7 (#2757). [XM] (a) giữ, (j) theo mockup — PTA chốt 08/12. Rà b1 của PTA 08/12: 3 điểm đã sửa (WIP4 b81a6ac24, khop-khac (h)).
- PR nhỏ riêng CaseLo (tab + chip ghi kỹ năng): nhánh `claude/case-lo-ky-nang` ddc48f2ba; mô tả PR soạn sẵn ở `scratchpad\pr-caselo.md`; ảnh `web\caselo-*.png` (ảnh ghép thêm một Case trên trình duyệt để chụp, phải ghi trong mô tả PR).
- Còn: PTA nhắn "tới lượt" (sau S9) → một lượt chạy hai check nối nhau: bộ A trước (sau đó chụp lại b1 cả màn 1440 / 1280 / 375 + zoom màu dòng xong, nút Hoàn thành, thông báo), CaseLo sau (EXIT 0 + đọc hết kiem-* → push, mở PR).
  Bộ A: commit gộp WIP → critique + audit impeccable → PR → chủ SP duyệt ảnh cặp. Sau bộ A: PR panel (Tuyến ✓ khi Hoàn thành; N167 Sửa nội dung · Xoá việc khi S3 merge).
- 08/12 tối: mockup lô PH #2766 đã merge. Bộ A đã rebase lên 70a7615f6, gộp còn f9ab4e713 + một commit ghi rà; critique 29/40, audit 16/20. Đã xin PTA lượt check. Sau khi mở PR bộ A: code N171 lô + lẻ trên nhánh mới từ main (một PR; thứ tự trong prompt PTA 08/12).
- Kế hoạch code N171 (lô + lẻ) đã soạn: thư mục ghi chú chung `s4-ke-hoach-n171-bao-ph-lo.md` (ngoài repo). Chờ lượt check bộ A.
- 09/12: #2788 (N171) và #2794 (L13) đã merge. L15 (bỏ ⓘ trong panel) = PR #2800, nhánh `claude/v35-l15-bo-i`, ảnh `scratchpad\l15\`; đã xin PTA lượt check. Tiếp: L17 → L18 → L14 → L05 + XM-2 → L24 → tab 375, mỗi bộ một PR từ main. DB demo đã migrate tới N159.
