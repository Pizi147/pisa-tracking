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
- `xacNhanPaQuyChe`: chặn ≥ 3 (trong giao dịch), KHÔNG khép PA GV. `apDungGiuPaGv tu_choi`: không khép PA GV (ponytail: không kiểm trần).
- `caseDetail.themPaChan` = lý do khi đủ 3 (đọc từ danh sách đã nạp, 0 câu thêm) — web tắt nút "+ Thêm PA" + nói lý do (PR giao diện).
- Giữ `traPaGv` để Hoàn tác lần xác nhận cũ còn `paGvThay`.
- Phép kiểm: `prN157` (N157-1..3), `prSosTamPa` STP-4 / STP-6 đổi theo N157 + STP-4b (trần ở Xác nhận PA).
- [XM] đã nhắn PTA: chữ web "Theo PA quy chế = PA của GV dừng" phải đổi (PR giao diện): `CaseSosControls.tsx:255`, `shared/domain/quyChe.ts:11`, hướng dẫn.

## Tiến độ
- [x] N157 máy chủ + phép kiểm
- [ ] A3 (F05 `vuaXongCuaToi` theo sổ · F16 máy đóng ≠ GV hoàn thành)
- [ ] rà `/code-review high` + `/ponytail-review`, xin lượt check, PR máy chủ
- [ ] PR giao diện: nút + PA, chữ Chọn PA, L55, CV-CT-CAT, ảnh 1440 + 375
