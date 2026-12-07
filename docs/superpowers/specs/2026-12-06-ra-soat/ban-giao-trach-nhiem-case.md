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

## A2 — trạng thái (07/12, PR #2689 base nhánh A1, đỉnh 4f06a69dc đã push)
- Check đủ lần 2 (35ce9a2de): 6734 + 93 đạt; kiem-chu-em đỏ → sửa c8bdafdcc. PR #2689 mở, đã bind.
- PTA quyết PA Bổ trợ: Dừng hẳn huỷ cả PA bổ trợ; hộp nêu tên PA + người giữ; Hoàn tác khôi phục (T25b).
- Đã sửa ĐỦ 8 lỗi rà #2689 (4f06a69dc): (1) `PA_KHONG_THEO_CHU` — người nghỉ: PA bổ trợ vẫn chuyển theo luật; Tự học có người đi theo chủ · (2) setRoles chỉ `veLaiNguoiCu` khi THÊM CN, lọc CN ·
  (3) `ctxLopNhan` (lớp đang học active/paused) cho nhanCase / banGiaoNgay / giuNguoiKhac / cờ panel; mywork theo {classId} · (4) hộp Dừng hẳn liệt kê PA sẽ huỷ ·
  (5)(7) veLaiNguoiCu theo lô + xoá chuông case_nhan; traLai 'g' xoá chuông · (6) Hoàn tác Bàn giao ngay (`/ban-giao-ngay/hoan-tac`) · (8) hạn chọn theo FT/thường lớp đang học.
  Phép kiểm "Rà #2689 (1)–(6)" cuối prN140.
- Đã chạy (chồng lượt ③, PTA biết): build, nhóm prN140,prEn,prGiaoViec,prR1,prCt2,prS5fA,donLuong,prPhanCongGv 571 đạt, tocDo 93, tsc web, kiem-chu-em/css/hook ok.
- 07/12 tối (session mới sau đổi tài khoản): soát lại 8 lỗi khớp; merge origin/main 179ec0de0 vào A1 (đã push) rồi A1 vào A2 (5054e31cd, đã push), không xung đột. A2 xếp hàng check ④ sau ⑧ ⑨ (PTA nhắn "được").
- Check đủ ĐẠT trên ba3cb27be (đã merge #2690 #2691): EXIT 0, 6744 + 93 tốc độ, mọi kiem-* ok.
- Ảnh A4 (07/12 tối, seed demo + dòng giữ / chờ nhận chèn tay, phông Be Vietnam Pro đã tải): 1440 tối + 375 sáng ở scratchpad `anh-a4/` — (1) người nhận Tiếp tục / Dừng hẳn,
  (2) mở Dừng hẳn liệt kê PA sẽ huỷ, (3) Head xem chờ nhận, (4) GV khác chỉ xem, (5)(6) Head "Đang ở … tới hết kỳ cuối" + Bàn giao ngay (lý do), (7) Công việc: Nhận Case gom theo lớp
  (u8 trong nhóm "5 HV", u9 "Nhận Case · MB BE 05 · 2 HV · 4 việc"), (8)(9) bấm thử Tiếp tục → Hoàn tác về chờ nhận. 0 lỗi console. Máy tự thả Case giữ khi chủ theo lớp = GV cũ (đúng A1).
- **Còn (cũ):** ảnh A4 1440 + 375 (chép @fontsource, tắt dev server) + impeccable critique/audit.
- [XM] đã báo PTA: HV paused ở lớp CN khác → caseDetail 403 cho Head CN mới (loadCase/LOP_CUA_CASE chỉ lớp active + students.branch_id) — ngoài A2.

## Lệnh kiểm (mỗi dòng = một lượt, xin PTA trước)
```
npm run build:server
PISA_CHI_TEP=prN140,prN83ViecCu,prPhanCongGv,donLuong,prS5fA,luatMayChu,soNghiaVu,prN71,prCl,lenLop,prChuyenLopSuaSai node dist-server/server/src/tests/run.js   # sau build:server
node dist-server/server/src/tests/tocDo.run.js   # trần câu
npm run check   # đủ: EXIT 0 + mọi bước kiem-*
```
