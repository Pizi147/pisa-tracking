# Bàn giao — trách nhiệm Case N140 (A1 → A4)

Cập nhật: 07/12 (trước khi xin lượt check / trước khi dừng). Đặc tả: `A-trach-nhiem-case.md`.

## Nhánh · commit · PR
- **A1** — `claude/trach-nhiem-case-c0d6d4`, **PR #2683** (chưa merge — PTA giữ tới A2). Đã sửa 7 lỗi `/code-review high`, check đủ EXIT 0 (6729 + 93 tốc độ), đã push. Số đo: lưu 8 lớp 150 → 148, chuyển cả lớp sang FT 331 → 311, /my-work lớp cũ 61.
- **A2 + A4** — `claude/trach-nhiem-case-a2` (WIP 1f1ad449c, trên A1 495513cf2); chưa check đạt, chưa PR. Rebase lên A1 sau khi A1 sửa xong.

## A1 — sửa 7 lỗi rà #2683 (phép kiểm ở cuối `prN140.tests.ts`, "Rà #2683 (n)")
1. GV cũ nghỉ / mất vai ở chi nhánh lớp em → `banGiaoCaseCho` thả ngay (`cu_con_lam`). Kiểm (1).
2. Người giữ phải còn vai sửa Case ở chi nhánh (`coVaiPhu` mới trong permissions.ts) — `suaDuocCase` + mywork `coTheThemPa`. Kiểm (2).
3. `banGiaoCaseCho` theo lô: đổi chủ / lịch sử / tên / PA / lịch sử PA / khoá — mỗi bước một câu cả lô. Kiểm (3) + trần `chuyenCaLopSangFT` 331 → 311.
4. `kyCuoiXong` tự đọc (2 câu, bỏ `viecCaseQuaHan`): Xác nhận PA máy gán tạo từ mốc không chặn; Speaking chấm chéo không chặn. Spec mục 2 đã ghi. Kiểm (4).
5. `cho_khep` mà máy không khép được → bỏ dòng giữ, dựng khoá (`caseDedupKey`), Case đi theo em như bàn giao. Kiểm (5).
6. `doiChuTheoLopMoi` bỏ số trả (không nơi gọi nào dùng).
7. Không sửa: Hoàn tác chuyển lớp đảo bằng ảnh chụp `ghi_dao` (không dùng `chup`); Case khép muộn → Hoàn tác báo 409 "đã có thay đổi" — ghi hạn chế trong mô tả PR.

## A2 — còn lại (sau A1)
- PTA chọn (a): gom giữ + thả cả lô một lần, KHÔNG nâng trần 166 (lưu 8 lớp đang 244).
- Test cũ kỳ vọng đổi chủ ngay → `cho_nhan` + `nhanCase`: run.ts "Case 148", prS5fA (3)(4), donLuong K8, prPhanCongGv A3 / A4 Hoàn tác / RF3 / A6 xemTruoc, prN71.
- T25 Hoàn tác "đã có thay đổi (viec_han_lan)", T07 / T07b Head làm thay = undefined (lỗi 1 làm phần lớn Head làm thay thừa — báo PTA).
- A4 web: tsc, ảnh 1440 + 375 cả màn.

## Lệnh kiểm (mỗi dòng = một lượt, xin PTA trước)
```
npm run build:server
PISA_CHI_TEP=prN140,prN83ViecCu,prPhanCongGv,donLuong,prS5fA,luatMayChu,soNghiaVu,prN71,prCl,lenLop,prChuyenLopSuaSai node dist-server/server/src/tests/run.js   # sau build:server
node dist-server/server/src/tests/tocDo.run.js   # trần câu
npm run check   # đủ: EXIT 0 + mọi bước kiem-*
```
