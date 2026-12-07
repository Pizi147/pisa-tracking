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

## A2 — trạng thái (07/12, commit 35ce9a2de)
- Gom giữ + thả cả lô (`giuCaLo`): lưu 8 lớp 148 → 137 câu (trần 166 giữ). Hoàn tác 8 lớp 47.
- Bỏ "Head làm thay" (PTA đồng ý); giữ T07c: GV cũ CÒN vai mà chậm → Head/QL (CASE_APPROVE) vẫn ghi trên Case đang giữ, nhật ký đúng người.
- Thả → `cho_nhan`; người nhận Tiếp tục / Dừng hẳn ở `nhanCase.ts`; Nhận Case làm thay = CASE_APPROVE theo lớp (bỏ N+1).
- `paChoNhan` bỏ PA bổ trợ (GV-CU-BO-TRO giữ). **Hỏi PTA:** Case chỉ có PA Bổ trợ vẫn vào `cho_nhan`; "Dừng hẳn" huỷ cả PA bổ trợ — đúng không?
- Sau check lần 1 (12 đỏ) đã sửa: nhãn nhật ký `case.nhan_*`, thẻ Hướng dẫn `nhan-case`, chữ en, trần tocDo +1 (/my-work lớp cũ 62, tất cả theo chi nhánh 58, viec-theo-em 59), chụp lại 4 băm TD4.
- Còn: check đủ → PR-A2; ảnh A4 1440 + 375 + impeccable critique/audit.

## Lệnh kiểm (mỗi dòng = một lượt, xin PTA trước)
```
npm run build:server
PISA_CHI_TEP=prN140,prN83ViecCu,prPhanCongGv,donLuong,prS5fA,luatMayChu,soNghiaVu,prN71,prCl,lenLop,prChuyenLopSuaSai node dist-server/server/src/tests/run.js   # sau build:server
node dist-server/server/src/tests/tocDo.run.js   # trần câu
npm run check   # đủ: EXIT 0 + mọi bước kiem-*
```
