# Bàn giao — S1 `case-pa` (N157 · A3 · L55 · CV-CT-CAT)

Nhánh `claude/case-pa-f3f92e` (worktree `.claude/worktrees/n156-mo-ta-dep-7e3eff`). Kế hoạch: `00-ke-hoach.md` mục S1.

## Hiện trạng đã kiểm (08/12)
- Thêm PA tay (`recordIntervention`) KHÔNG khép PA cũ — phép kiểm N157-1 đạt trước khi sửa.
- Gốc N157: `xacNhanPaQuyChe` ("Xác nhận PA" / "Chọn PA → Theo PA quy chế") và `apDungGiuPaGv('tu_choi')` (Head từ chối "Giữ PA của tôi")
  gọi `thayPaGvBangQuyChe` → PA của GV khép `completed / superseded`. Thay PA (Ghi kết quả → "Thay PA") và Đổi PA (Head duyệt) là thao tác người dùng chọn — giữ.
- Bản chép `D:\Github\pisa-mig\mig.sqlite` (nhật ký tới 02/12 02:20): 3 PA GV bị khép kiểu này — PA 468 (Case 420, 3 KQ), 490 (Case 580, 1 KQ),
  493 (Case 585, 2 KQ); cả 3 Case đang xử lý, mỗi Case còn 1 PA chạy (PA quy chế). 3 dòng nhật ký `case.preset.confirm` có `paGvThay`.

## Thiết kế N157 (đã làm, PR máy chủ)
- `sosState.ts`: `PA_DANG_CHAY` (mở, chưa khép, không phải PA máy gán chưa xác nhận; đề xuất chờ duyệt có tính) · `TOI_DA_PA_CHAY = 3` · `LY_DO_DU_PA` · `soPaDangChay`.
- `recordIntervention`: chặn trong giao dịch (sau tra khoá gửi lại) khi ≥ 3; bỏ qua Thay PA (`thayThe`), Đổi PA (`doiPa`), PA "đã xong".
- `xacNhanPaQuyChe`: chặn ≥ 3 (trong giao dịch), KHÔNG khép PA GV. `apDungGiuPaGv tu_choi`: không khép PA GV, đủ 3 → chặn lúc Head bấm (quá hạn tự duyệt không thêm PA, không chặn).
- `caseDetail.themPaChan` = lý do khi đủ 3 (đọc từ danh sách đã nạp, 0 câu thêm) — web tắt nút "+ Thêm PA" + nói lý do (PR giao diện).
- Giữ `traPaGv` để Hoàn tác lần xác nhận cũ còn `paGvThay`.
- Phép kiểm: `prN157` (N157-1..4), `prSosTamPa` STP-4 / STP-6 đổi theo N157 + STP-4b (trần ở Xác nhận PA) + STP-6b (trần lúc Head từ chối).
- [XM] đã nhắn PTA: chữ web "Theo PA quy chế = PA của GV dừng" phải đổi (PR giao diện): `CaseSosControls.tsx:255`, `shared/domain/quyChe.ts:11`, hướng dẫn.

## A3 (đã làm, cùng PR máy chủ)
- F05 `viecXongCua`: kỳ Kết quả PA đã ghi thuộc người giữ LÚC HẠN kỳ — `chuLucTheoSuKien` (chung với sổ `chuLuc`) trên các lần chuyển `chuyen_lop:*` (1 câu, chỉ mục `(loai, viec_id)`). Kiểm CVM2b-7b (T10).
- F16 `classIssueBoard`: "Đã xong" bỏ Case máy đóng (`system_close_reason`); Hiệu quả PA đã loại `system_closed` từ trước; phanTich khác không đếm Case `done`. Kiểm "A3 F16" (prHvl).
- Sổ: Case `cho_nhan` → việc còn mở `khong_tinh = 'cho-ban-giao'` (1 câu / lượt tính sổ). `giaoChuCase(…, moc)`: mốc đổi người = ngày SAU hạn kỳ cuối của A (≤ hôm nay) → kỳ khoảng chờ đặt lại hạn không thành "Chưa làm" của A. Kiểm T25c (prN140).
- Số câu (tocDo): /my-work/vua-xong, /da-xong +1 (23 → 24); /phan-tich/giao-vien +1 (84 → 85); /giao-vien/:id/chi-so +1 (102 → 103); còn lại như cũ.
- Mốc nhận đổi theo spec (ngày sau hạn kỳ cuối của A) — điều kiện (3) của PTA thoả bằng "làm đúng spec"; T25c kiểm.

## Quyết định PTA 09/12
- [XM] N157 ĐỒNG Ý (lời chủ SP 09/12 mới hơn SOS-TAM-PA 11/11): bỏ khép PA GV ở `xacNhanPaQuyChe` + `apDungGiuPaGv tu_choi`; giữ "Chọn PA", trần 3; Thay / Đổi / nhập bù "đã xong" không tính.
  Đủ 3 → chặn ở cả hai đường, lý do kèm bước tiếp (`LY_DO_DU_PA`: "Đủ 3 PA đang chạy — hoàn thành hoặc xoá một PA trước."). Quá hạn tự duyệt không chặn.
- 3 PA bản chép (468 / Case 420, 490 / Case 580, 493 / Case 585): PR máy chủ KHÔNG mở lại (chỉ liệt kê). **Chủ SP 08/12 đồng ý MỞ LẠI** → làm trong PR "dữ liệu A3".
- A3: TÁCH (không bỏ) phần dữ liệu ra PR riêng.

## Việc để sau
- PR "dữ liệu A3" (S1 tự làm SAU khi PR máy chủ merge): `scripts/doi-chieu-n140.py` + migrate có cờ khôi phục 9 Case nhóm 1 + MỞ LẠI 3 PA N157 (468 / 490 / 493 — chủ SP 08/12 đã đồng ý): chạy một lần, về đúng trạng thái trước khi khép (theo `before` / `paGvThay` nhật ký `case.preset.confirm`), không đụng PA khác, có ghi đảo / cách khôi phục; thử trên `mig.sqlite`, ghi số dòng trước | sau.

## Tiến độ
- [x] N157 máy chủ + phép kiểm
- [x] A3 (F05 · F16 · sổ cho-ban-giao + mốc nhận)
- [x] rà `/code-review high` (sửa: Vừa xong chỉ dời người cho PA theo chủ Case — CVM2b-7c; PA chờ được thay không tính trần — N157-4) + `/ponytail-review` (gọn)
- [x] check đạt (6 nhóm 6 829 · tocDo 93 · tsc · kiem-* ; sau rebase #2756: 801 liên quan đạt) → PR máy chủ #2757 ĐÃ MERGE
- [x] PR dữ liệu A3 (nhánh `claude/du-lieu-a3`, commit 500950c64): migrate `prA3DuLieu.ts` mở lại 3 PA N157 (một lần, khoá `pr_a3_mo_lai_pa_n157`, khôi phục `khoiPhucPaN157`) · lệnh có cờ `npm run mo-lai-case-n140` (liệt kê; `-- --lam` mở 9 Case nhóm 1 + giữ `cho_khep`; `-- --khoi-phuc`) · `scripts/doi-chieu-n140.py`. Thử bản chép: 3 PA → started (490 kỳ mới hạn 22/12), 9 Case mở + khôi phục đúng. → PR #2775 (check đạt; khoá chỉ ghi khi có PA luật cũ — DEPLOY-1c; khôi phục cả PA `planned`, chỉ đổi nhật ký dòng đã khôi phục — PTA rà). Chờ PTA merge.
- PTA 09/12: đồng ý PA quá hạn mở kỳ mới từ hôm nay (giữ hạn cũ = việc trễ giả); ghi rõ trong mô tả PR. Hàng check S9 → S4 → S3 → S7 → S1; trong lúc chờ làm PR giao diện (không chạy check).
- [x] PR giao diện: nút + PA, chữ Chọn PA, L55, CV-CT-CAT, ảnh 1440 + 375 → #2776 ĐÃ MERGE
- [ ] N172 Báo cáo PH một form + lịch sử (nhánh `claude/bao-cao-ph-form`, chưa push): rà xong, sửa tx; chờ lượt check rồi PR
