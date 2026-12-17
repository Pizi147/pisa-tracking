# PR-50 · N269 — 13 điểm chủ SP đồng ý (18/12)

- **Model:** Opus 5.5 · high (phương án B: Sonnet 5.5 · high).
- **Luật:** N269 (①–⑬) · N152 · N255 · N261 · N266 · N219 · N267 · N268 · K5 · K8 · K6.
- **Bấm thử:** mức ① ĐỦ (đụng panel việc, tuyến, chuông, quyền, bàn giao) — tự bấm theo vai rồi skill `nguoi-dung-bam-thu`. Ảnh 1440 + 1280 ở scratchpad (K14).
- **Mockup:** không cần (thêm dòng / nút theo mẫu sẵn có: `HangHoanThanh`, nút "Tải lại", nút "Khôi phục"; K10).
- **Câu hỏi logic:** B4, D2, D5, D6, F, G1, G4, H1, U1, U2, U5 (bảng trong mô tả PR).
- **Tốc độ + compute:** không thêm request. ① thêm một câu con vào câu tuyến Phối hợp đã có; ② `mgmtTaskDetail` thêm một câu con (người bấm xong) vào câu chi tiết; ⑦ một tin chuông trong giao dịch thu hồi; ⑧ một POST khi bấm; ⑪ ⑫ đổi điều kiện SQL, không thêm câu; ⑩ thêm một cột câu con vào câu ghi danh sẵn có. Đường gọi nhiều (`/my-work`, Tuyến) giữ số câu — đo bằng `tocDo` sẵn có.

| Mục | Tệp đụng | Cách làm | Phép kiểm |
|---|---|---|---|
| ① việc chính SOS Hoàn thành tay khi còn việc con | `server/src/yThuc/tuyen.ts` (`dungPhoiHop`), `server/src/worklist/mywork.ts` | Câu tuyến đọc thêm `viec_sos_cha.xong_luc / xong_boi`. Việc chính đã Hoàn thành → bước **đang làm của chính người bấm** khép ✓ (ngày = lúc Hoàn thành, người = người bấm, chi tiết "theo việc chính"); bước người khác giữ nguyên. Đếm "Xong n/m" (Tuyến, dòng Công việc, dòng Case — cùng `dungLo`) tự đúng. Công việc: việc con đứng riêng của người bấm (sau Hoàn thành) không còn ở "Của tôi". Hoàn tác = xoá `xong_luc` → trở lại như cũ (không đổi dữ liệu việc con). | R50-1 |
| ② việc tay đã xong | `server/src/worklist/mgmttasks.ts`, `web/src/modules/worklist/MgmtTasksPage.tsx`, `web/src/modules/congViec/MucViecCon.tsx`, `shared/domain/chuong.ts` | `mgmtTaskDetail` trả `xongLuc` + `nguoiXong` (dòng `task_history` progress→done cuối). Panel việc tay có `HangHoanThanh` như việc máy; bước "Thực hiện" của `tuyenViecDon` có ngày + người. Chuông "Xong": tiêu đề `"{A} đã xong · việc"` → `truongTin` tách nhãn "Xong" + ai = A (✓ xanh như cũ). | R50-2 |
| ③ TVV / GV bộ môn mở việc Ý thức | `server/src/yThuc/tuyen.ts` (`xuat`) | Bước việc Ý thức (xu_ly / da_thuc_hien / khai_bac…) chỉ đưa khoá mở thường cho người LÀM được (`requireLamViecYThuc` / người giữ bước); người chỉ xem được HV → `xem` = panel chỉ đọc N152 (`PanelXemViec`, đủ nội dung, không nút). Quyền ghi máy chủ không đổi. | R50-3 |
| ④ lưu Kết quả PA khi phiên khác đã lưu | `web/src/modules/cases/CapNhatTuan.tsx` | 409 `daChot`: câu ngắn ngay chân (cạnh nút Lưu, cùng khối `kheNut`) + nút "Tải lại" (đọc lại Case, giữ panel). Chân không còn "chưa chốt". | bấm thử + `kiem-*` |
| ⑤ số đầu nhóm Phương án | `shared/domain/tongQuan.ts` (`donViDem`) | Dòng gộp chỉ gồm việc mục Phương án / Kết quả PA (`no_plan`, `xac_nhan_pa`, `ghi_ket_qua_pa`) = MỘT (số đầu nhóm = số dòng, như N266). Bỏ đếm theo việc CV-M1 cho mục này. | R50-5 |
| ⑥ việc con dưới SOS khi trống người + hạn | — | Giữ (đã không chặn). | R50-6 (giữ hành vi) |
| ⑦ chuông khi người khác thu hồi lần xử lý của GVCN cũ | `server/src/yThuc/xuLy.ts` (`thuHoiXuLy`) | Tin `biet` cho người tạo lần xử lý (`created_by`) khi khác người thu hồi (khoá `yt-thu-hoi:{id}` — Hoàn tác đã xoá theo khoá). Tin cũ `bo` (không ghi dòng) cho GVCN hiện tại bỏ. | R50-7 |
| ⑧ "Khôi phục" ở panel đã thu hồi | `server/src/yThuc/xuLy.ts`, `server/src/routes/index.ts`, `web/src/modules/yThuc/XemXuLyPanel.tsx`, `web/src/modules/yThuc/kieu.ts` | Đường sẵn có PR-48 (`huyThuHoiYThuc` + `moLaiTraLaiKhiHoanTacThuHoi` + đóng phiếu) qua POST `/discipline-measures/:id/khoi-phuc`: người sửa được lần xử lý (`requireSuaXuLy`), không giới hạn 60 giây. `xemXuLy` trả `coTheKhoiPhuc`. Panel: nút "Khôi phục" ở dòng "Đã thu hồi …". | R50-8 |
| ⑨ chuyển lớp không báo Head việc Ý thức ở lại | — | Giữ (đã không báo). | R50-9 (giữ) |
| ⑩ chuyển lớp cuối khoá: hạn việc GVCN cũ giữ | `server/src/yThuc/trangThai.ts`, `shared/domain/yThuc.ts` | Ghi danh vào lớp bằng lệnh `cuoi-khoa`: mốc vào lớp KHÔNG đặt lại hạn của vi phạm mà hạn cũ còn chưa tới lúc em rời lớp (việc GVCN cũ giữ — N219). Vi phạm đã quá hạn trước khi rời: như cũ. | R50-10 |
| ⑪ Bàn giao đếm theo HV của lớp đích | `server/src/classes/banGiao.ts`, `server/src/yThuc/tuyen.ts` (`buocMon`) | Đầu panel đếm HV theo khối lớp đích của đợt; bước môn của tuyến lô chỉ lấy việc môn của ĐÚNG lệnh trong lô (không theo id HV qua lệnh khác). | R50-11 (gồm "lớp nguồn có 2 HV đi 2 lớp khác nhau", N261) |
| ⑫ HV vào rồi rời lớp | `shared/domain/chuyenLop.ts` (`LENH_BI_THAY_SQL`), `server/src/classes/daiChuyenLop.ts` | Lệnh A→B bị thay khi có lệnh sau (không huỷ) cùng HV từ A (N255) **hoặc từ B** (em đã rời B) → việc bàn giao A→B đóng; dải Đã nhận của B dùng cùng điều kiện (bỏ HV đã rời). Chữ đã ghi giữ. | R50-12 |
| ⑬ câu chặn trang | `shared/domain/people.ts`, `web/src/App.tsx`, `shared/i18n/en/uiConLai.ts` | ≤ 3 vai: kể tên; nhiều hơn: "Trang này dành cho quản lý và bộ phận vận hành". | R50-13 |

Phép kiểm ở `server/src/tests/prRa50.tests.ts` (mọi ca ghi trong giao dịch cuộn lại). Thử trạng thái / hoàn tác trên bản chép `mig.sqlite` ở scratchpad (K22).
