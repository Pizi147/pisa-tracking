# Bàn giao mockup v44 (Tuyến gọn + Vi phạm) — 20/12

Worktree: `D:\Github\Pisa-tracking\.claude\worktrees\mockup-v44-tuyen-vi-pham-43f40e` · nhánh `claude/mockup-v44-tuyen-vi-pham-43f40e` · commit `6570a0fd6` (chưa push, chưa PR).
Đề bài: `docs/superpowers/specs/2026-12-19-tuyen-vi-pham/prompt-mockup-v44.md` (thư mục chính) + N282, N283 (plan.md thư mục chính dòng 411–412).

## Đã có (trong commit)
- `thiet-ke/v44/khuon.js` — `window.KHUON` 12 khuôn HTML trang web thật (main f052b17ef, DB chép mig.sqlite, tên giả, đã grep không tên thật): hv-ythuc, hv-vipham, hv-xuly, hv-ghi, hv-phoihop, lop-ythuc (GVCN id 21) · cv-meeting, cv-sos (TVV id 68) · hv-tvv (73), hv-head (1), hv-bpxl (75), hv-gvbm (6).
- `thiet-ke/v44/web-nen.css` — CSS web đầy đủ (index.css, bỏ @font-face). `<html class="dark" style="color-scheme:dark">` như v43.
- `thiet-ke/v44/truy-vet.md` — phân tích từng vai (Intent làm tay: skill Intent không có), bảng ý → khung (C1–C6, D1–D6, E1–E4, F1–F5), thao tác TRƯỚC → SAU, 5 [XM] có khuyến nghị, mục 5 N282 / N283.

## Còn làm
1. Dựng `v44.html` (mục lục + thanh chọn C/D/E/F + iframe 1440), `khung.html?k=`, `v44.js`, `v44.css` theo mẫu `thiet-ke/v43/` (đọc KHUON, thay nội dung panel bằng markup lớp web; bỏ dải "Dữ liệu demo"). Thêm theo N282: tuyến vi phạm RP4+M có Xếp lịch họp (BPXL) + Kết quả meeting (GĐCN/CX) + TVV báo PH "Cùng lúc"; N283: "+ Việc con" ở mọi khung C, E (dưới Tuyến).
2. Chụp mỗi khung 1440 vào scratchpad (không commit ảnh), soi, impeccable critique + audit ≥ 35, không P0/P1.
3. Commit chỉ `thiet-ke/v44/*`, mở PR "thiet-ke(v44): mockup Tuyến gọn + Vi phạm (N280 ③ ④) — CHỜ DUYỆT, không merge"; nhắn PTA Plan link PR + thư mục ảnh.

## Công cụ (scratchpad cũ `C:\Users\Admin\AppData\Local\Temp\claude\s\309793878630\scratchpad`, có thể bị dọn)
- `js/chup.mjs`, `chup2.mjs` (Playwright msedge, chụp khuôn), `js/css.mjs` (gom CSS), `js/khuon.py` (giả tên → khuon.js), `js/cay.py` (in cây HTML một khuôn: `python -I cay.py khuon.js <khuôn> '<chuỗi trong thẻ mở>' 400`), `js/q.py` (đọc DB).
- Máy chủ chụp đã tắt. Muốn chụp lại: chép mig.sqlite ra scratchpad, `VAO_NHANH=1 PORT=4744 PISA_DB=<bản chép> node dist-server/server/src/index.js` + Vite `PORT=4744 WEB_PORT=5744`; cần build dist-server và chép @fontsource vào node_modules worktree.
- Đường web hữu ích: `/hoc-vien/106?tab=y-thuc`, `&sub=phoi-hop`, `/hoc-vien/lop/4?tab=y-thuc`, `/cong-viec?viec=bao-ph:736`. Đăng nhập: `fetch('/api/demo/session',{method:'POST',body:{userId}})`.
