# Bàn giao N219 A1 — N213a + N215 (14/12)

Nhánh `claude/n219-a1-0ba126` (từ main `5a03c8c97`). Model Opus 5.5 · high.

## Trạng thái
- Xong code + kiểm. `npm run check` 14/12: 7018 đạt, đỏ 3 chỗ do đổi có chủ ý (sosV3 danh sách mã lý do · trần `chuyenCaLopSangFT` 312 → 314 · băm TD4-a) → đã sửa; chạy lại sosV3 + prN219a1 454/454, tocDo 93/93 (PTA: không cần chạy lại cả check, PTA check chung lúc merge).
- TD4-a: PTA chốt (a) — mọi nguồn `bao_ph_tvv` có lượt (Progress + Final) hiện lớp CỦA BÀI; rút nguồn khi rời lớp chỉ Progress. Chụp lại 4 băm.
- PR #2897. PTA rà: nguồn rút `system_roi_lop` không hồi → sửa: nhánh hồi `dongBoNguonBaoPh` nhận cả `system_roi_lop`; `moLaiLop` đồng bộ lại bài có dòng đó (phép kiểm N215 ⑦). prN219a1 + sosV3 455/455, 13 tệp có Mở lại lớp 598/598.
- Rà PTA #2897 vòng 2 (chủ SP: chỉ merge khi sạch hẳn) — 4 điểm, mỗi điểm một phép đỏ → xanh (N215 ⑧ ⑨ ⑩, N213a ②):
  - `hoanTacHocLai` đóng lại lớp → `rutBaoPhRoiLop` như `ketThucLop`.
  - Hoàn tác chuyển ngay mở lại lớp tự kết thúc → `hoiBaoPhRoiLop(lớp nguồn)` (tách từ `moLaiLop`, một hàm cho cả hai).
  - Phạm vi rời lớp: CHỌN hẹp — chỉ Trao đổi với PH (`bao_ph_tvv`) rút `system_roi_lop`; việc điền sẵn khác của mốc Progress theo điểm như cũ. Lý do: luật N215 chủ SP chỉ nói Trao đổi với PH; `rutBaoPhRoiLop` + migrate `prN215` đã chỉ `bao_ph_tvv` → hai đường cùng phạm vi, cùng mã, Mở lại lớp / Hoàn tác hồi đủ; không mở rộng luật khi chưa có quyết định.
  - `xacNhanCase` dùng `eff_cycle_id` (lộ trình của bài khi Case không ghi) như `suaCase` / `caseDetail`.
  - Khôi phục tay nguồn `system_roi_lop`: KHÔNG có đường (`moLaiCoordination` chặn nguồn TVV + mã hệ thống; `khoiPhucViecBaoPh` chỉ nhận lý do người dùng) → migrate `prN215` không cần khoá chạy một lần.
  - Kiểm: prN219a1 + sosV3 459/459; 16 tệp (13 Mở lại lớp + prChuyenLopSuaSai, prAdminChuyenLop, prBaoPh0) 645/645; tsc máy chủ đạt.

## Đã sửa
- **N213a:** `ctCuaCase(goc, cycleId)` (cases.ts) = một hàm chương trình của Case cho mọi chỗ gọi `maNhomHopLe` / `issuesForTopic`: `suaCase`, `caseDetail`, `xacNhanCase` (sosAuto), `ganMoTaTuO` (lô đọc sẵn chương trình trong câu chọn, không thêm câu mỗi Case).
- **N215:** `dongBoNguonBaoPh` không sinh / hồi nguồn khi bài không còn điểm hoặc em rời lớp của bài (một câu đọc); `rutBaoPhRoiLop` (phoiHop.ts) rút nguồn chưa làm `system_roi_lop` — gọi sau chuyển lớp một em / cả lớp, xếp lớp em Tạm dừng, `dongLopNeuHet`, `ketThucLop`; huỷ / khôi phục điểm lớp thường đồng bộ Báo PH qua `refreshRegularOutcome` ([XM] 1); dòng việc Trao đổi với PH · Kết quả Test ghi lớp của BÀI.
- Migrate `prN215` (chạy lặp theo dữ liệu).
- **[XM] 1 (PTA giao sửa):** `huyDiemKn` lớp thường gọi `refreshRegularOutcome` (thay `refreshOutcome` FT, bỏ lời gọi Báo PH riêng — hàm này đã đồng bộ); `evaluateRegular` trả `huyChuaDiem` (môn huỷ chưa điểm — trước bị loại khỏi kết quả nên không vào `clearedSkills`) → tín hiệu rút, Case dựng trên điểm đó máy đóng qua `retireCaseForCorrectedScore` ("điểm … đã bị xoá" + mã `dong_do_xoa`, khôi phục điểm thì Case mở lại). Bản chép sau migrate: còn **1** Case mở có bài huỷ hết điểm (1225, lượt 3134) — dọn để A5.

## Số trước → sau (bản chép 11/12)
- Nguồn Trao đổi với PH · Progress chờ: 47 → 15 (32 em rời lớp / lớp kết thúc; 0 bài không điểm còn lại sau bước rời lớp). Việc TVV mở 47 → 15. Lần hai: 0 đổi.
- `/my-work` TVV 66: 18 → 18 câu, 517 → 509 dòng, việc 46 → 43 (quá hạn 35 → 32). GV 27 `/my-work` 58 → 58 câu; `/cases/1513` 39 → 39.
- Case 1513 / 1517 xác nhận: 400 → 200 (1516 vẫn 200).

## [XM] báo PTA
1. ĐÃ SỬA (PTA 14/12) — xem mục Đã sửa.
2. Case 1516: bấm trên web (Playwright, GV 27, nhóm "Ngôn ngữ") → **web 200, không tái hiện**.
3. `ganMoTaTuO` theo chương trình gốc — PTA: đúng khuôn, giữ.
