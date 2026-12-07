# Bàn giao session code `cham-han` (plan.md 1.3c) — cập nhật 07/12

Worktree `.claude/worktrees/c2d-xm-769410` · báo cáo / hỏi: PTA Plan · không merge, không mở session con.

| PR | Việc | Nhánh | Trạng thái |
|---|---|---|---|
| #2676 | N145 Lưu · bài tiếp → bài kế CÙNG HV (`shared/domain/baiKeTiep.ts`) | `cham-han-pr1-bai-tiep` | ĐÃ MERGE |
| #2678 | N147 Đổi hạn lưu ngay (`web/src/ui/DongHan.tsx`) + Tuyến sau khi ghi (`kemTuyen` ở `server/src/routes/index.ts`) | `cham-han-pr2-doi-han` | ĐÃ MERGE 07/12 (main dd6df68f1) |
| #2692 (nháp) | PR3 ô L/R lưới FT tràn "✓ 5.0 · 17/40" (`web/src/modules/cham/LuoiFT.tsx` `rongKn` 96 → 132 cho kỹ năng thô) | `cham-han-pr3-o-lr` (merge origin/main 07/12 tối, 091f42530) | chủ SP DUYỆT ảnh 07/12 (sau sửa lệch lần 2, 06b2f2d41); check 07/12 EXIT 0 · 6721 đạt · tốc độ 93 · kiem-* ok; bỏ nháp, chờ PTA merge |

## #2678 — đã xong
- Chọn ngày ở lịch = lưu; gõ ngày lưu khi Enter / rời ô; một lệnh một lúc, ngày sau cùng thắng; Đang lưu / ✓ Đã lưu · Hoàn tác / Chưa lưu + Thử lại; 409 Tải lại.
- Bỏ toast "Đã lưu hạn" ở mọi nơi dùng DongHan (KhoiGiaoViec, PhoiHopSosSection, BangPhoiHop).
- Chủ SP 07/12: bỏ "Huỷ sửa" — rời ô / Esc không đổi ngày = thôi sửa; BangPhoiHop giữ cụm hạn sau lưu + "✓ Đã lưu · Hoàn tác" tại chỗ (commit 1ccb19bb0).
- `kemTuyen`: GET + mọi đường ghi khối /giao-viec gắn `tuyen` (Tình hình / Xử lý / Đã thực hiện); check N147-TUYEN (tuyến = 5 câu, trần 12).
- "Việc tiếp ›" mất: không tái hiện trên main lẫn PR (cùng bước) — không do PR.
- Check 07/12 01:22: EXIT 0 · 6707 đạt · tốc độ 93 · mọi kiem-* đạt (đã gồm sửa 07/12 — sửa 01:20:52 trước bước kiểm web).

- Ảnh cặp sau sửa 07/12 (1440 tối + 375 sáng, GVCN, `/cong-viec?viec=yt_hoi_tinh_hinh:1`, reseed, lưu 30/09 qua lịch) → scratchpad `anh-pr2/cap2/` — XONG; đã push + sửa mô tả PR.

## #2678 — còn lại
- Chờ PTA / chủ SP duyệt ảnh cặp. Dòng hạn của Bảng Phối hợp (lượt không có cột Tuyến) chưa bấm thử trên giao diện — seed không có ca.

## PR3 — còn lại
- Ảnh cặp → scratchpad `530050631987/scratchpad/anh-pr3/` (1440 tối · 1280 tối · 375 sáng dạng bảng; MB FT 101 vì seed không có UB FT 27). Mô tả PR đã cập nhật (đo, critique + audit, [XM]).
- Lịch Test `.lt-luoi` chia đều cột → thêm `data-cot` ở `<col>` (Bang.tsx) + CSS ≥ 1280 L/R 132.
- [XM] 1024–1279 Lịch Test còn chật; 375 dạng bảng cột tên 230 → ô L phải cuộn.
- Còn: `npm run check` khi PTA cho lượt → bỏ nháp.

## Lệnh kiểm
- `npm run check` (~6 phút, ~1,6 GB; xin lượt PTA trước) — đọc đến `EXIT`.
- Dev: preview_start `dev`; reseed `node dist-server/server/src/seed/run.js` (tắt server trước); đăng nhập `POST /api/demo/session {userId: 7}`.

## T1 (07/12) — nhánh `cham-han-t1`, chưa PR
- Code + typecheck xong 5 việc (3 commit): L45 máy chủ trả `dsCn` (mọi CN khác có lớp chấm chéo) cho ô Chi nhánh + số việc · L41 xếp tên Việt ở Báo cáo PH, Cuối khoá, Tổng kết, Cần hỗ trợ, phiếu bàn giao · L42 cờ `HIEN_PH = false` (shared/domain/lienHe.ts) ẩn PH ~12 chỗ, bỏ ô nhập PH, bỏ GET `/y-thuc/bao-ph/:id` ở form TVV · L46 lỗi ở SEED (Case thật MT3 2/4 kỹ năng) → `tam: true` + phép kiểm seed.
- L12: token sáng đã ≥ 5,1:1 trên nền trắng / dòng chọn / nền vàng-đỏ nhạt — cần đo trong trình duyệt tìm chỗ lệch thật.
- Còn: xin lượt dev server (ảnh trước | sau + đo L12) → check → PR.
