# N224 · Rà soát thao tác với HV ở Lưu trữ (PTA 15/12, commit 228e46f94)

Luật: `plan.md` dòng `^| N224 `. Tệp này chỉ là hiện trạng đã kiểm (chỉ đọc code + bảng quyền trên bản chép thật), để session code sửa một lần cho cả cụm.
TD = em Tạm dừng (`inactive`), KT = em Kết thúc học (`finished`), cả hai có `archived_at`.

## 0. Quyền theo vai trên DB thật (role_permissions)
| Vai | student.view | student.edit | student.edit_more | student.edit_info | cycle.edit | class.edit |
|---|---|---|---|---|---|---|
| Quản trị · Head · GĐCN | X | X | . | X | X | X |
| Admin (`office_admin`) | X | . | . | X | . | . |
| TVV (`consultant`) | X | . | X | X | . | . |
| Lead TVV (roleKey `cx`, `VAI_NHU`) · CX | X | . | X | X | . | X |
| GV (`teacher`, theo lớp) | X | X | . | X | . | . |

## 1. Ba gốc của "lúc có lúc không"
1. Quyền Quay lại học tính theo HƯỚNG (lớp cũ / chọn lớp / Lộ trình mới / Học lại) và theo TD / KT, mỗi hướng một cổng khác nhau.
2. Bước tiếp khoá theo cờ `luuTruDoBuocNay` (`buocTiep.ts:165`), cờ chỉ ghi ở một số nhánh.
3. Web có đường mở riêng (`PanelSauThi.tsx:169` `sapChon = !coKq || coTheChon`); máy chủ KHÔNG kiểm `archived` ở mọi đường Bước tiếp.

## 2. Thao tác (web hiện khi · máy chủ cho khi)
| # | Thao tác | TD | KT | Web | Máy chủ | Chỗ |
|---|---|---|---|---|---|---|
| 1 | Sửa thông tin | có | có | `coTheSuaThongTin` = edit ∨ edit_info | `updateStudent` không chặn; GV qua `coreDangHoc` (ghi danh active/paused) | luuTru.ts:137 · LuuTruPage.tsx:234 · quanLyHocVien.ts:80 · students.ts:~984 · permissions.ts:779 |
| 2 | Quay lại học `lop-cu` | có | – | TD: edit ∨ edit_more | `setStudentStatus(active)` edit_more ∨ edit; Admin không | luuTru.ts:133 · profile.ts:17-23 · trangThaiHv.ts:187,206 · students.ts:301 |
| 3 | Quay lại học `chon-lop` | có | – | như #2, không báo trước thiếu class.edit | `can(class.edit, lớp cũ)` + cổng `transferStudent` | trangThaiHv.ts:188-212 · QuayLaiHoc.tsx:76 · students.ts:225 |
| 4 | Quay lại học `lo-trinh-moi` | có | có | TD như #2; KT theo cycle.edit; `chonSan` bỏ qua `coTheChon` | POST buoc-tiep, `chonDuoc` (cycle.edit ∨ edit_more TVV/CX ∨ người được giao) | trangThaiHv.ts:162-186 · PanelBuocTiep.tsx:79,197 · buocTiep.ts:310,507,556 |
| 5 | Quay lại học `hoc-lai` | – | có | `quyen.hocLai` = cycle.edit | `hocLai` cycle.edit; `lopChoHocLai` dùng `coQuyenBuocTiep` | loTrinhTiep.ts:375 · students.ts:432,762 |
| 6 | Quay lại nhiều em | có | có | ô chọn theo `coTheQuayLai` | từng em như #2–#5 | LuuTruPage.tsx:146-170,379 |
| 7 | Hoàn tác Quay lại | sau #2/#3 | – | toast | edit_more ∨ edit; Admin không | students.ts:728 · routes/index.ts:3678 |
| 8 | Hoàn tác Học lại | – | sau #5 | toast | hàng loạt `hoc-lai` ngược, cycle.edit | hangLoat.ts:45 |
| 9 | Kết thúc học từ TD | có | – | chỉ hồ sơ (`tam-dung-ket-thuc`); trang Lưu trữ không có | edit_more ∨ Admin ∨ edit | quanLyHocVien.ts:42,83 · profile.ts:22 · students.ts:301 |
| 10 | KT → TD | – | có | không nút trực tiếp; chỉ Bước tiếp `tam_dung` | `ketThucSangTamDung` edit_more ∨ Admin ∨ edit | students.ts:311,667 · buocTiep.ts:593 |
| 11 | Hoàn tác TD / KT | có | có | toast | TD: edit_more ∨ Admin ∨ edit · KT: edit_more ∨ Admin ∨ cycle.edit | HopTamDungKetThuc.tsx:94 · students.ts:627,691 |
| 12 | Chọn / Đổi bước tiếp | khi `luuTruDoBuocNay` | như TD | `coTheChon`; `PanelSauThi` `!coKq ∨ coTheChon` | `chonDuoc`, không xét `archived`; `hoc_tiep` → 400 `KHONG_HOC_TIEP` | buocTiep.ts:165,435-443,507 · PanelBuocTiep.tsx:180 · PanelSauThi.tsx:166-187 · CacLoTrinh.tsx:46 |
| 13 | Huỷ hẹn / Hoàn tác bước tiếp | như #12 | | `coTheChon` / `hoanTacDuoc` | `chonDuoc` | buocTiep.ts:176,186,652-691 |
| 14 | Lộ trình mới (xem trước, POST) | như #4 | | PanelBuocTiep :197 không xét `coTheChon` | như #12 | PanelLoTrinhMoi.tsx:174 · routes/index.ts:2397,2410 |
| 15 | KQ thi thật | có | có | `outcome` theo `nhapThiThat`; Sửa KQ PanelBuocTiep :145 | `coTheNhapThiThat` (edit, cycle.edit, edit_more, Admin CN, GVCN lớp cuối, người được giao) | thiThat.ts:57-93 · profile.ts:1103 |
| 16 | Gia hạn sau thi | | | `coTheGiaHan` (false với em lưu trữ) | `coQuyenBuocTiep`, không xét `archived` | buocTiep.ts:172 · thiThat.ts:76,342,396 |
| 17 | Chuyển lớp | không | không | ẩn khi chiXem | chặn KT (:237); TD chưa xác minh | students.ts:237 |
| 18 | Hàng loạt | | | Lưu trữ chỉ lô Quay lại học | `coQuyenViec` cycle.edit ∨ `VIEC_ADMIN` | hangLoat.ts:45-73 |
| 19 | Xoá HV / Lịch sử sửa | có | có | `coTheXoa`; `lich-su-sua` | | profile.ts:1124 |

## 3. 18 chỗ lệch (sửa hết trong PR N224)
1. `PanelSauThi.tsx:169` mở chọn bước khi chưa có KQ, khoá khi có KQ (:166); máy chủ không chặn (buocTiep.ts:507).
2. `chonBuocTiep`, `boChonBuocTiep`, `hoanTacHocTiepDoiLop` (buocTiep.ts:507,652-691) chỉ kiểm `chonDuoc`.
3. `luuTruDoBuocNay` không ghi ở: `tam_dung` em đã inactive (:592) · `tam_dung` em finished (:593) · `ket_thuc` em đã finished / archived (:582-584) · hẹn từ Kết thúc `giuKetThuc` (:567) → mất Huỷ hẹn / Đổi.
4. `lo-trinh-moi`: `chonSan` bỏ qua `coTheChon` (PanelBuocTiep.tsx:79), `cycleLoTrinhMoi` (trangThaiHv.ts:162) không xét quyền → GVCN thấy nút, POST 403; ngược lại em KT nút theo cycle.edit (luuTru.ts:135) nên TVV / CX không có nút dù máy chủ cho.
5. `chon-lop`: TVV, GV có nút, 403 ở trangThaiHv.ts:209.
6. Nút Quay lại học trong panel (PanelBuocTiep.tsx:185) chỉ khi chọn `tam_dung` + vào Lưu trữ do chính bước đó.
7. `DaiTamDung onQuayLai` (StudentDetailPage.tsx:384) `undefined` khi chiXem → nhánh `quayLaiBt` chết.
8. Hồ sơ em TD có "Tạm dừng / Kết thúc học", trang Lưu trữ không có.
9. Admin: Kết thúc + hoàn tác được; Quay lại học + Hoàn tác Quay lại 403 (students.ts:729).
10. GV Kết thúc được em TD nhưng `hoanTacKetThuc` đòi cycle.edit (students.ts:629).
11. GV với em KT mất Sửa thông tin + Quay lại học nhưng nhập được KQ thi thật; chú thích luuTru.ts:136, thiThat.ts:61 sai.
12. Hàng loạt `coQuyenViec` (hangLoat.ts:46) cycle.edit ≠ hàm một em (edit_more, edit).
13. Gia hạn: `sauThiCuaEm` (thiThat.ts:403), `datHanSauThi` (:349) không xét `archived`; chú thích :394, :73 sai.
14. Học lại hai cổng: `lopChoHocLai` `coQuyenBuocTiep` (students.ts:763) ≠ `hocLai` cycle.edit (:438).
15. Em `active` có `archived_at` (dữ liệu cũ): nhãn "Kết thúc học" (luuTru.ts:131), nút theo cycle.edit, GET `quay-lai` 400 (trangThaiHv.ts:184), hồ sơ không có `quay-lai` → session đếm trên bản chép, đề xuất dọn.
16. Chọn `hoc_tiep` em lưu trữ chưa có KQ qua PanelSauThi → 400 (buocTiep.ts:443).
17. Chữ sai: trangThaiHv.ts:203 "dùng Quay lại học" ngay trong Quay lại học · hangLoat.ts:66 em inactive lý do "Đang học" · quayLaiLo.ts:15 `lo-trinh-moi` / `hoc-lai` gắn "Cần chọn lớp".
18. `mucQuanLyDong` (quanLyHocVien.ts:118-131) không biết chiXem.

## 4. Test đang khoá hành vi cũ (sửa theo N224, ghi lý do từng chỗ trong PR)
prLuiB :18-19, :285 · prSvLoTrinh :29-37, :179-213, :243-244, :453-454, :474+, :505-515 · prOv13m :151-171 (N191 `coTheChon === false` :159) · prOv11d :162-171 ·
prAdminChuyenLop :175, :187-188 (Admin không `quay-lai`) · prOv2b :207-212 · prVaiB :385 · panelUx3 :252, :356-359 · xoaDuLieu :146, :585-587 · prSo :91 ·
prSuaLuuTruA :124-128 · prSuaLuuTruB :46-64 · prSuaNhoQuyen :73-101 · hocVienLop :184 · prDonB :114 · prOv13q :159, :297.
Chưa có test cho (3) 1, 2, 3, 4, 10, 12, 13 → phép kiểm mới `prN224`.
