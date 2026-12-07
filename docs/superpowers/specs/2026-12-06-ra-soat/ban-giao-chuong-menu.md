# Bàn giao — session `chuong-menu` (plan.md 1.3c)

Worktree `.claude/worktrees/chuong-menu-fad24a` · Opus 5.5 high · báo / xin lượt: PTA Plan. Cập nhật 07/12.

| PR | Việc | Nhánh | Commit đầu nhánh | Trạng thái |
|---|---|---|---|---|
| PR1 | N148 · F13 chuông / badge vàng + đỏ | `chuong-vang-do` | — | **#2677 đã merge** (06/12) |
| PR2 | F14 menu ⋯ dòng HV = ⋯ hồ sơ HV (+ trang Học viên & Lớp) | `menu-dong-hv` | 60b8c7aea | check ĐẠT (acad04c06: EXIT 0, 6717 + tốc độ 93); merge main 07/12 tối; **#2700 đã merge** (07/12) |
| PR3 | Ảnh chủ SP ②: Case & phương án ở hồ sơ HV | `case-ho-so-hv` | 1dbc676be | merge main 07/12 tối, tsc đạt, **PR nháp mở**; chờ PTA "được" để chụp ảnh (kịch bản: scratchpad `chup-case.mjs`) |

## Đã xong
- PR2:
  - `mucQuanLyDong` (shared/domain/quanLyHocVien.ts) dựng ⋯ dòng từ một nguồn `mucQuanLyHocVien`.
  - Menu dòng = việc hằng ngày │ việc quản lý. Panel mở tại chỗ (`SuaThongTinMotEm`, `StudentPlanPanel`).
  - Lớp KET / PET có "Kết quả thi thật".
  - `/hoc-vien-lop` thêm 2 cờ `coTheSuaLoTrinh`, `coTheNhapThiThat` (0 câu SQL thêm).
  - Test OV10b-14 so ⋯ dòng (hồ sơ lớp + Học viên & Lớp) với ⋯ hồ sơ theo từng vai.
  - Bảng thao tác trước → sau và chỗ nối N143 cho wl-quyen: `khop-khac-f14-menu-dong.md`.
- PR3: `CotCaseHv.tsx` — cột theo fr, chip trạng thái max-content, tên clamp 2 dòng, bỏ hậu tố "[SOS n]" lặp.

## Còn lại (mỗi PR một lượt check)
1. PR2:
   - Rebase origin/main, rồi `npm run check`. Báo đạt chỉ khi EXIT 0 và mọi `kiem-*` ok.
   - Đo số câu `/hoc-vien-lop` (H2 trong log) so với main.
   - Dev server ngắn: ảnh cặp toàn trang 1440 + 375 (hồ sơ lớp FT, lớp thường, Học viên & Lớp; menu ⋯ mở). Phông theo memory "phong-worktree-anh-cap".
   - Bấm thử theo vai QL / GVCN / GVBM / TVV / Admin bằng Playwright tự viết. Tắt server ngay.
   - impeccable critique + audit, rồi mở PR, rồi nhắn PTA.
2. PR3: như trên, ảnh trước / sau 1440 / 1280 / 375; giữ thông tin N33 ①.

## Lệnh kiểm
- `npm run check > <scratchpad>/check-prN.log 2>&1; echo EXIT $?` (nền, ~8 phút, đỉnh ~1,6 GB).
- Đọc cuối log: dòng "TẤT CẢ … ĐỀU ĐẠT", "TỐC ĐỘ: … ĐỀU ĐẠT", các dòng `kiem-*`, `EXIT 0`.
- `git diff --stat origin/main` trước khi push: chỉ tệp của PR.
