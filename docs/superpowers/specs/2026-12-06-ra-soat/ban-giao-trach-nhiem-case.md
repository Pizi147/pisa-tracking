# Bàn giao — trách nhiệm Case N140 (A1 → A4)

Cập nhật: 07/12 (trước khi xin lượt check / trước khi dừng). Đặc tả: `A-trach-nhiem-case.md`.

## Nhánh · commit · PR
- **A1** — `claude/trach-nhiem-case-c0d6d4`, **PR #2683** (chưa merge — PTA giữ tới A2). Đã sửa 7 lỗi `/code-review high`, check đủ EXIT 0 (6729 + 93 tốc độ), đã push. Số đo: lưu 8 lớp 150 → 148, chuyển cả lớp sang FT 331 → 311, /my-work lớp cũ 61.
- **A2 + A4** — `claude/trach-nhiem-case-a2`, dựng lại trên A1 f2e4f886d (bản cũ giữ ở nhánh cục bộ `a2-cu-1f1ad449c`); WIP chưa check, chưa PR. Push lần tới phải `--force-with-lease`.

## A1 — sửa 7 lỗi rà #2683 (phép kiểm ở cuối `prN140.tests.ts`, "Rà #2683 (n)")
1. GV cũ nghỉ / mất vai ở chi nhánh lớp em → `banGiaoCaseCho` thả ngay (`cu_con_lam`). Kiểm (1).
2. Người giữ phải còn vai sửa Case ở chi nhánh (`coVaiPhu` mới trong permissions.ts) — `suaDuocCase` + mywork `coTheThemPa`. Kiểm (2).
3. `banGiaoCaseCho` theo lô: đổi chủ / lịch sử / tên / PA / lịch sử PA / khoá — mỗi bước một câu cả lô. Kiểm (3) + trần `chuyenCaLopSangFT` 331 → 311.
4. `kyCuoiXong` tự đọc (2 câu, bỏ `viecCaseQuaHan`): Xác nhận PA máy gán tạo từ mốc không chặn; Speaking chấm chéo không chặn. Spec mục 2 đã ghi. Kiểm (4).
5. `cho_khep` mà máy không khép được → bỏ dòng giữ, dựng khoá (`caseDedupKey`), Case đi theo em như bàn giao. Kiểm (5).
6. `doiChuTheoLopMoi` bỏ số trả (không nơi gọi nào dùng).
7. Không sửa: Hoàn tác chuyển lớp đảo bằng ảnh chụp `ghi_dao` (không dùng `chup`); Case khép muộn → Hoàn tác báo 409 "đã có thay đổi" — ghi hạn chế trong mô tả PR.

## A2 — trạng thái (07/12)
- Gom giữ + thả cả lô: `chuyenViecKhiDoi({ gomGiu })` gom vào `SanLo.giu`, `luuPhanCong` gọi `giuCaLo` một lần cuối (phanCongGv.ts); khi không lô (`!o.san`) vẫn `giuVaTha` từng lớp. Chưa đo trần 166.
- Bỏ "Head làm thay" (lamThay): lỗi A1 (1) đã thả ngay khi GV cũ mất vai → `cho_nhan` cho người nhận, Head không cần làm thay (T07 / T07b viết lại). Báo PTA.
- `banGiaoCaseCho` thả → `cho_nhan` (người nhận chọn ở `nhanCase.ts`), thông báo `case_nhan:<case>:<người>`.
- Test đã sửa sang `cho_nhan` + `nhanCase`: run.ts, prS5fA (3)(4), donLuong K8, prPhanCongGv (A4 Hoàn tác, RF3, A6, chupBang xếp notifications theo user_id, dedup_key), prN140 Rà (1)(3)(5).
- Chưa chạy: T25 Hoàn tác "đã có thay đổi (viec_han_lan)", prN71 trần /my-work — xem khi có lượt.
- A4 web: tsc, ảnh 1440 + 375 cả màn (sau check A2).

## Lệnh kiểm (mỗi dòng = một lượt, xin PTA trước)
```
npm run build:server
PISA_CHI_TEP=prN140,prN83ViecCu,prPhanCongGv,donLuong,prS5fA,luatMayChu,soNghiaVu,prN71,prCl,lenLop,prChuyenLopSuaSai node dist-server/server/src/tests/run.js   # sau build:server
node dist-server/server/src/tests/tocDo.run.js   # trần câu
npm run check   # đủ: EXIT 0 + mọi bước kiem-*
```
