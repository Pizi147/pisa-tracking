# Bàn giao — session wl-quyen (Opus 5.5 · high)

Cập nhật: 07/12 — trước khi xin lượt check lại #2680. Worktree `.claude/worktrees/c2d-bo-tro-lan-cuoi-e31c66`.

## PR1 — N146 WL cần bằng chứng (F02) · nhánh `claude/wl-quyen-971ab2` · PR #2680 (chưa merge)
- Commit: `841d337c7` (bản đã đẩy) + WIP `48057aa14` (sửa 3 điểm rà PTA) + WIP `e86cc88fd` (chủ SP 07/12) — CHƯA đẩy, gộp khi check đạt.
- Đã xong:
  - Máy chủ chặn chốt bước NÂNG bậc có WL (lẻ, lô, đề xuất, áp thẳng, Head duyệt, tự chốt) khi thiếu bằng chứng. "Không nâng" giữ N117 (PTA 06/12).
  - **Chủ SP 07/12:** bằng chứng = tệp / liên kết RIÊNG của lần xử lý (thư cảnh cáo); tệp gộp từ vi phạm không tính (vẫn gộp). `coBangChungWl` một câu, chỉ tệp riêng.
  - Lẻ: tải tệp riêng lên nháp (`POST /students/:id/y-thuc/xu-ly/nhap`) → lưu kèm `nhapId`.
  - Lô: `EmLo.xuLy.canBc` = bước kế WL; web "Sửa riêng" có ô "Thư cảnh cáo" (TepCho), Lưu tải lên nháp từng HV rồi gửi `nhapId`; HV WL thiếu tệp → lỗi tại hàng, HV khác vẫn lưu. Máy chủ lỗi lô: "WL cần thư cảnh cáo riêng — Sửa riêng để thêm tệp."
  - Head Duyệt đề xuất WL thiếu tệp: câu "… Từ chối để người gửi đề xuất lại kèm tệp." mig.sqlite (02/12): 0 thẻ WL chờ.
  - Gửi lại cùng khoá (lẻ + lô) có `nhapId` → dọn nháp đó (`boNhapTep`).
  - Test: `prWlBangChung` WLBC-1…10; sửa test cũ đi qua WL: prYt4, prOv13d, prLuat5, prTinhHinh, prTuyenQuaHan, yThuc.tests.
- Còn lại: chờ PTA "chạy" → `npm run check` → gộp commit (rebase origin/main, reset --soft) → push --force-with-lease → cập nhật mô tả #2680 → nhắn PTA, trả lượt.

## PR2 — N143 (F11, F12) quyền Admin · nhánh `claude/wl-quyen-pr2` (chưa có PR)
- Commit: `a6baa2c46`, `668588081`, `ef3c44b04` (WIP).
- Đã xong: Admin chuyển lớp trong chi nhánh, Tạm dừng / Kết thúc lẻ + Chọn nhiều (chủ SP 06/12); Lưu trữ cho TVV/CX; Chọn nhiều theo quyền; test ADCL-1…7; `docs/anh/wl-quyen-n143/khop-khac.md`.
- Chủ SP 07/12 đã làm (`ef3c44b04`): lớp đích chi nhánh khác được — bỏ `lopDichNgoaiPhamViAdmin`; `danhSachLopDich` ORDER BY cùng chi nhánh trước
  (Chuyển lớp, Học lại, Quay lại học); Admin Huỷ / Khôi phục chuyển lớp hàng loạt (`VIEC_ADMIN`) + nút ở thanh chọn nhiều; Xoá giữ `cycle.edit`; ADCL-1/2/5 sửa.
- Còn lại:
  - Sau rebase menu-dong-hv: mục "Huỷ chuyển lớp" ở ⋯ dòng HV cho Admin (cùng nguồn `mucQuanLyHocVien`).
  - Chờ menu-dong-hv (chuong-menu) merge → rebase → nối quyền Admin vào `mucQuanLyHocVien` (một nguồn).
  - Check (xin lượt) → Playwright theo vai, ảnh 1440 + 375 → impeccable polish/critique/audit + /ponytail-review → mở PR.

## Lệnh kiểm
- `npm run check` (cả máy MỘT lần, xin lượt PTA trước) — log vào scratchpad, đọc tới `EXIT` + mọi `kiem-*`.
