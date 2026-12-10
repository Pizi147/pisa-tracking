# N202 · Rà soát Công việc + Vi phạm (10/12, chỉ rà, không sửa code)

Nền: `origin/main` 1ee11c59f. Cách rà: 4 lượt đọc code (A Công việc lõi · B Vi phạm / Xử lý / Trả lại / Báo PH / Case-PA · C việc mồ côi khi đổi trạng thái HV / xoá người / xoá HV · D nút khoá + lệch quyền web ↔ máy chủ),
đếm SQL trên bản chép thật (`mig.sqlite` chép ra scratchpad, chỉ đọc), bấm thử Playwright 12 vai trên DB demo (1440 + 375, mỗi vai mở tối đa 10 panel). Không chạy `npm run check`. Ảnh và log nằm ở scratchpad, không commit.

Mức: **P0** mất dữ liệu / kẹt việc thật · **P1** chặn thao tác · **P2** lệch số / luật · **P3** nhỏ.
Độ chắc: **ĐÃ KIỂM** = đã đọc đường code và (nếu ghi) đã đếm trên bản chép · **NGHI** = mới thấy qua code, chưa thử.

## 5 lỗi nặng nhất

| # | Mức | Lỗi | Hiện trạng đã kiểm | Luật | Đề xuất sửa (1 dòng + tệp) |
|---|---|---|---|---|---|
| 1 | P2 (có dữ liệu thật) | **Điểm nhập muộn vẫn sinh Case cho HV đã Tạm dừng.** `raiseSignalsForResult` chỉ chặn `em_status === 'finished'`, không chặn `inactive`. | ĐÃ KIỂM: bản chép thật có **3 Case mở của HV Tạm dừng, tạo SAU ngày vào Lưu trữ** (id 1608: tạo 02/12, lưu trữ 01/12 · id 1818, 1819: tạo 09/12, lưu trữ 04/12). `cases/sos.ts:~410`. | N11 + quyết định 26/11 (Lưu trữ đóng Case, `dongViecLuuTru`) | `const daKetThuc = attempt.em_status !== 'active'` (hoặc thêm `inactive`) — `cases/sos.ts`; dữ liệu: đóng 3 Case trên lý do "Tạm dừng" lúc deploy |
| 2 | P1 (tiềm ẩn) | **Việc con mồ côi không ai thấy.** Người phụ trách hết vai → `vanHanhHetHieuLuc` đặt `assignee_user_id = NULL`; vế "Tất cả" của Head / QT / CX lọc `parent_task_id IS NULL AND cha_loai IS NULL`, nên việc con "Chưa giao" không hiện ở danh sách, badge, chuông nào; chỉ thấy khi mở panel việc cha. | ĐÃ KIỂM QUA CODE `worklist/giaoViec.ts:965-975` (đặt NULL) · `:2012-2020` (lọc). Bản chép thật: bảng `tasks` hiện **0 dòng** → chưa có ca thật. | N59 (9) "Head thấy Chưa giao" | Vế Tất cả thêm `OR (t.assignee_user_id IS NULL AND (t.parent_task_id IS NOT NULL OR t.cha_loai IS NOT NULL))` — `giaoViec.ts` |
| 3 | P1 (tiềm ẩn) | **Việc "Giao GV theo lớp" (`teacher_task`) của người nghỉ / hết vai treo mãi.** `vanHanhHetHieuLuc` chỉ xử lý `kind='branch_ops'`; vế Tất cả cũng chỉ lấy `branch_ops`; hộp xem trước xoá tài khoản (`docNguoi`) không đếm loại này → Head xoá người mà không biết còn việc. | ĐÃ KIỂM QUA CODE `giaoViec.ts:966` (chú thích "teacher_task giữ nguyên") · `platform/xoaTaiKhoan.ts:250-292`. Bản chép: 0 dòng `tasks` → chưa có ca thật. | N69, N74 | Bỏ điều kiện `kind` trong `vanHanhHetHieuLuc` (cả hai loại về "Chưa giao") + đếm `teacher_task` trong `docNguoi` — `giaoViec.ts`, `xoaTaiKhoan.ts` |
| 4 | P1 | **N142 chưa áp cho việc tay (Vận hành):** người phụ trách LÚC XONG (sau khi đã đổi người) và người tạo việc con không phải quản lý bị 403 khi mở lại / sửa việc đã xong. Việc giao (`giaoViec`) đã có `lucXongCuaToi`, Vận hành thì chưa. | ĐÃ KIỂM QUA CODE `worklist/mgmttasks.ts:659-660` `coTheCapNhat` = quản lý ‖ assignee hiện tại ‖ giữ việc cha (so `giaoViec.ts:1401-1406`). | N142 ("phụ trách lúc xong LẪN hiện nay", "người giao") | Thêm `‖ (t.progress==='done' && người lúc xong) ‖ t.created_by===p.userId` vào `coTheCapNhat` — `mgmttasks.ts` |
| 5 | P2 | **Kết thúc học khi HV chưa có TVV (hoặc TVV đã bị xoá) → mất việc "TVV báo PH".** `tuyenLe` lấy thẳng `e.tvv`; null thì không tạo việc, không rơi về Lead TVV → Head như mọi việc TVV khác. | ĐÃ KIỂM QUA CODE `worklist/tuyenLe.ts:~53` · `students/trangThaiHv.ts:118-126`. Bản chép: **29 HV active không có TVV** — kết thúc học các em này sẽ mất việc báo PH. | N76b, N177 | Dùng hàm người nhận việc TVV chung (TVV → Lead TVV → Head, như `baoPhTvv.ts:100-116`) thay `e.tvv` — `tuyenLe.ts` |

## Đã kiểm thấy lỗi

### Công việc lõi (A)

| Mức | Lỗi | Hiện trạng đã kiểm (tệp:dòng · vai) | Luật | Đề xuất sửa |
|---|---|---|---|---|
| P2 | Việc cha Vận hành đã `done` vẫn tạo / sửa việc con (`giuViecCha` chỉ chặn `stopped`; chú thích ghi "cha chưa khép" lệch code). Việc con mới dưới việc đã xong dễ thành mồ côi (lỗi #2). | `mgmttasks.ts:115-130` · GV giữ việc cha | N112 | TẠO việc con: `progress NOT IN ('done','stopped')`; sửa việc con cũ giữ — `mgmttasks.ts` |
| P2 [XM] | Lead TVV mang roleKey `cx` → `vaiQuanLy` cho **làm thay mọi việc cả chi nhánh**, phần XEM thì đã giới hạn theo đội. N141 "ngoài đội bị chặn" vênh N76 "quyền = bộ quyền CX". | `permissions.ts:31` · `giaoViec.ts:442` ↔ `xemViec.ts:44,104` · Lead TVV | N76 ↔ N141 | Chủ SP chốt; nếu N141 thắng: lọc grant `lead_consultant` theo đội trong `vaiQuanLy` / `lamThayCua` — `giaoViec.ts` |
| P2 [XM] | CX (và Lead TVV) đổi người / hạn / Khẩn được cả việc học thuật của GV (`phoi_hop`, `xu_ly`, `tinh_hinh`…) vì `vaiQuanLy` gồm `cx`. | `giaoViec.ts:442` dùng ở `doiNguoiChung`, `coTheSuaHan:497`, `quanKhanCn:~1270` · CX | N52 (CX không học thuật) ↔ N119 ③ | Chủ SP chốt; nếu N52 thắng: tách `vaiQuanLy` (Head / QT) với CX chỉ cho việc phía TVV — `giaoViec.ts` |
| P3 | `laGdcnO` so `roleKey === VAI_GDCN` nhưng grant GĐCN mang `roleKey:'manager'` → luôn false (mã chết; chưa hại vì `vaiQuanLy` đã gồm manager). Cùng kiểu ở `ghiDe.ts:94,125`, `giaoViec.ts:457`. | `giaoViec.ts:1300` | N75 | Dùng `laVaiThat(g, VAI_GDCN)` hoặc xoá vế — `giaoViec.ts`, `ghiDe.ts` |
| P3 | Việc tay Toàn hệ thống (`branch_id IS NULL`) không bao giờ vào báo quá hạn (câu lặp theo từng chi nhánh). | `worklist/quaHan.ts:125-126` · Head, QT | N81 | Thêm một lượt `branch_id IS NULL` gửi QT — `quaHan.ts` |
| P3 | "Xem thêm" ở Đã hoàn thành 30 ngày nuốt lỗi im lặng (`.catch(() => {})`). | `web/.../congViec/useDaXong.ts:27-30` · mọi vai | "bị chặn thì nói lý do" | `toast.push('err', t('Chưa tải được — bấm lại'))` — `useDaXong.ts` |
| P3 | Vai chỉ có `head_tutor` (không kèm GV) bị 403 ở `/api/my-work`, trang "Không có quyền", menu chỉ còn Tutor. | Bấm thử: demo id 25. Bản chép thật: **0 người** chỉ có vai này. | N43 | Cho `head_tutor` vào nhóm đọc `/my-work` như GV — `routes/index.ts` (cổng my-work) |

### Việc kẹt khi đổi trạng thái HV / xoá người / xoá HV (C)

| Mức | Lỗi | Hiện trạng đã kiểm | Luật | Đề xuất sửa |
|---|---|---|---|---|
| P2 | Xoá tài khoản giữ `students.consultant_user_id` trỏ người đã xoá: hồ sơ vẫn ghi TVV cũ, việc TVV sinh sau lấy người này (nối lỗi #5). | `platform/xoaTaiKhoan.ts:250-292` (không UPDATE students). Bản chép: 0 HV đang trỏ người đã nghỉ. | N69, N177 | Đặt NULL (hoặc chuyển Lead TVV) trong bản chụp xoá — `xoaTaiKhoan.ts` |
| P2 | Em vào Lưu trữ: `dongViecLuuTru` không đóng việc tay (`tasks` qua `task_students`) → vẫn mở, vẫn quá hạn, vẫn chuông. | `students/dongLuuTru.ts:154-183` · `giaoViec.ts:~1998` không lọc em Lưu trữ. Bản chép: 0 dòng `tasks`. | N11, N128 | `tasks` mở mà mọi em gắn đều Lưu trữ → `stopped` trong bản chụp (Quay lại học mở lại) — `dongLuuTru.ts` |
| P2 | Chữ hộp Tạm dừng ghi "n Case dừng hạn", thực tế Case + PA bị ĐÓNG (26/11) và Quay lại học không mở lại. | `students/trangThaiHv.ts:74-80` · `dongLuuTru.ts:154-156` · Head, GVCN | N11 (chữ cũ "dừng hạn") | Đổi chữ "Đóng n Case" — `trangThaiHv.ts`; đồng thời sửa dòng N11 trong plan cho khớp quyết định 26/11 |
| P2 | Xoá HV: `tasks` mở gắn em chỉ gỡ liên kết → việc mở không còn tên HV, vẫn quá hạn. | `students/xoaHocVien.ts` (phần gỡ liên kết) | N12 | Việc tay chỉ gắn MỘT em đã xoá → `stopped` trong bản chụp — `xoaHocVien.ts` |
| P2 | Xoá HV đóng `viec_nhan_tin` NGOÀI bản chụp thùng rác → khôi phục HV, việc nhắn tin BPXL vẫn đóng (chú thích trong code thừa nhận). | `students/xoaHocVien.ts` | N73 | Đưa UPDATE vào `chup.chay(...)` — `xoaHocVien.ts` |
| P3 | Hoàn tác "Quay lại học" không đóng lại việc đã sinh sau lần quay lại. | `students/students.ts:725-748` | N11 | Gọi lại `dongViecLuuTru(..., 'luu_tru')` khi hoàn tác — `students.ts` |
| P3 | `ketThucSangTamDung` không tự ghi `ghiSoHocVien` (nơi gọi có ghi) → dễ sót ở đường mới. | `students/students.ts:665-686` | — | Chuyển `ghiSoHocVien` vào trong hàm — `students.ts` |

### Nút khoá không nói lý do (D)

Máy chủ tính cờ `coThe…` bằng chính hàm chặn ghi, web chỉ đọc cờ → không thấy cặp "nút hiện + 403". Còn 4 nút tắt thiếu lý do tại nút (P3, ĐÃ KIỂM QUA CODE):

| Nút | Tệp | Đề xuất |
|---|---|---|
| Chip loại phối hợp đã có | `PhoiHopSosSection.tsx:439` | `title`: "Đã có việc {loại} — mở việc đó để sửa" |
| Chip kỹ năng Ghi bù | `QuickReport.tsx:583` | `title`: "Chỉ ghi bù được kỹ năng bạn dạy" |
| Bước tiếp sau thi (`khoaBuoc2` khi không quyền) | `PanelSauThi.tsx:~320` | Dòng "Chỉ {ai} chọn bước tiếp" khi `!coTheChon && !chon` |
| Chip trường khi đang sửa đề xuất | `duyet/DeXuatSuaPanel.tsx:85` | `title`: "Đề xuất này sửa {trường} — gửi đề xuất mới cho trường khác" |

## Nghi, chưa kiểm (cần bấm thử trên seed / bản chép)

| Mức | Nghi | Chỗ | Luật | Cách chốt |
|---|---|---|---|---|
| P2 | `coTheHoanThanh` cho `tinh_hinh` / `da_thuc_hien` / `phoi_hop` thiếu người giao / người bắt đầu tuyến (TVV hỏi Tình hình) và GVCN "lúc hạn" (N83) — trong khi `requireLamViecYThuc` có gồm → vai đúng luật không thấy nút Hoàn thành / mở lại. | `giaoViec.ts:1405-1416` ↔ `yThuc/xuLy.ts:37-47` | N83, N142 | GVCN lúc hạn POST `/api/giao-viec/da_thuc_hien/:id/hoan-thanh` (kỳ vọng 200) so `/api/y-thuc/xu-ly/:id/da-thuc-hien` |
| P2 | Hộp "Chọn người" đếm việc theo phạm vi NGƯỜI XEM, danh sách mở ra dựng bằng `viecCuaNguoi` (phạm vi người được xem) → số có thể khác danh sách (GV dạy 2 chi nhánh). Vai không có `phamViXemViec` thì mọi người hiện 0. | `routes/index.ts:704-717` · `mywork.ts:2432-2445` | N141, "cùng số cùng nguồn" | GĐCN mở hộp, so số với danh sách của GV dạy 2 CN |
| P2 | `lanDangDi` / `qua_han` của Ý thức lấy MỌI lần xử lý của em, không lọc theo chuỗi lộ trình như bậc → lần `da_duyet` cũ chặn GVCN mới tạo lần mới (409). | `yThuc/trangThai.ts:242-251` (so `:230`) · `xuLy.ts:105` | N184, N36 | Bản chép: **0 em dính** hiện nay. Hỏi chủ SP: lần đã duyệt ở lộ trình cũ có phải làm tiếp không |
| P2 | Xoá tài khoản không chuyển `ban_giao_gv.nguoi_cu`, `viec_ban_giao_mon`, phần xác nhận `lenh_chuyen_lop` của người nghỉ. | `xoaTaiKhoan.ts:250-292` · `giaoViec.ts:908` | N69, N128 | Đọc `banGiaoGvHetVai` xem có xét `nguoi_cu` |
| P2 | `dongViecLuuTru` không đụng `discipline_measures` nháp, `violations` chưa xử lý, `mini_test`; chưa rõ Phân tích / badge còn đếm không. | `dongLuuTru.ts:154-183` | N128, N140 | Bản chép: 4 vi phạm chưa xử lý của HV đã lưu trữ; đối chiếu `phanTich/soNghiaVu.ts` |
| P3 | Meeting "Xếp lịch": chi nhánh không BPXL / CVXL thì lùi về TVV trước Head (N74 ghi "không ai → Head"). Code nhất quán hai chỗ, có chú thích cố ý. | `giaoViec.ts:1914`, `:1609` | N74 | PTA đối chiếu luật |
| P3 | N179: số ngày dừng tính tới lúc quét, không tới lúc duyệt → lệch hạn tối đa ~1 ngày. | `yThuc/deNghiBo.ts:68-74` | N179 | Duyệt muộn 1 ngày rồi xem hạn |
| P3 | Lead BPXL không có trong `quanLyVanHanh` (hiện BPXL không có việc Vận hành nên có lẽ không lỗi). | `mgmttasks.ts:84,1179` | N118 | Không cần làm trừ khi BPXL có việc Vận hành |

Ghi để biết (đúng thiết kế, không sửa): Head không Từ chối được giữ PA GV khi Case đã đủ 3 PA, có lý do `LY_DO_DU_PA` (`cases/sosAuto.ts:258`, N157).

## Đếm trên bản chép thật

Bản chép `mig.sqlite` chụp 10/12 00:58, mốc ghi cuối 09/12 17:56Z. Chỉ SELECT.

| Đếm | Số | Ý nghĩa |
|---|---|---|
| HV active · inactive · finished | 777 · 57 · 109 | — |
| Case open · in_progress · done | 319 · 840 · 415 | — |
| PA planned · started | 191 · 697 | — |
| `tasks` (việc tay / Vận hành) | **0** | Lỗi #2, #3, #4 và các lỗi việc tay chưa có ca thật — sửa trước khi dùng nhiều |
| Người nhận việc mở đã nghỉ / hết vai (mọi bảng việc) | 0 | Không có việc treo vì người nghỉ |
| **Case mở của HV Tạm dừng, tạo sau ngày lưu trữ** | **3** (1608, 1818, 1819) | Lỗi #1 |
| HV active không có TVV | 29 | Lỗi #5 sẽ xảy ra nếu các em này kết thúc học; hiện không việc Báo PH nào kẹt vì thiếu TVV |
| Case mở có `han_xac_nhan` quá hạn > 30 ngày | **100** (95 in_progress — 67 còn PA mở; 5 open) | Đúng N90 (không ẩn), nhưng là việc treo lâu → Head nên soi danh sách |
| Báo PH vi phạm mở, quá hạn > 30 ngày | 5 (id 1, 4, 8, 9, 12; hạn 26/10–07/11) | Theo N81 đã thôi hiện ở danh sách quá hạn nhưng vẫn mở → TVV / Head nên đóng |
| Việc con Phối hợp SOS pending khi việc chính đã xong | 15 | Đúng N86 / N112, không lỗi |
| Vi phạm chưa xử lý của HV đã lưu trữ | 4 | Nghi C-10 |
| Lần xử lý: chờ duyệt · đã duyệt · thu hồi | 4 · 3 · 9 | id 133 `da_duyet` từ 26/11 chưa "Đã thực hiện" → GVCN nên làm |
| Lần xử lý `done` (báo cáo 1, tháng 11) không có vi phạm liên kết | 1 | Dữ liệu lẻ, P3 — soi khi rảnh |
| Em dính nghi `lanDangDi` ngoài chuỗi · lớp có HV mà không GVCN · `task_students` mồ côi · lệnh chuyển lớp chờ của HV đã nghỉ · dm chưa xong | 0 · 0 · 0 · 0 · 0 | Không có |

## Bấm thử (vòng 1, Playwright, DB demo ngày 14/09/2026)

12 vai: QT 1 · Head 2–6 · GVCN 7 · GV 8 · TVV 23 · Lead TVV 35 · CX 24 · Head tutor 25 · GĐCN 34 · BPXL 33, 36 · Admin 22, 26. Mỗi vai: trang Công việc 1440 + 375, mở tối đa 10 panel.
- Không lỗi console / 4xx / 5xx, trừ Head tutor id 25 (403 `/api/my-work`, ghi ở bảng A).
- 375: không vai nào cuộn ngang. Badge = `summary.canLamNgay`, khớp số dòng.
- Đã gỡ nghi: dòng gom Báo PH của TVV bung tại chỗ (đúng thiết kế); "Xong · đã báo PH" khoá có lý do qua `aria-describedby` (đúng N129); "Gửi" bình luận khoá khi chưa gõ (bình thường); GĐCN mở mặc định tab Chờ duyệt (đúng).
- Chưa bấm thử các ca cần GHI dữ liệu (đổi người, xoá tài khoản, mở lại việc đã xong) — kịch bản kèm mã HTTP kỳ vọng ở mục "Nghi" và các dòng lỗi trên.

## Việc cho chủ SP chốt

1. [XM] Lead TVV làm thay cả chi nhánh hay chỉ trong đội (N76 ↔ N141).
2. [XM] CX có đổi người / hạn / Khẩn việc học thuật của GV không (N52 ↔ N119 ③).
3. Lần xử lý đã duyệt ở lộ trình cũ có còn chặn lần mới không (N184).
4. Dữ liệu: đóng 3 Case của HV Tạm dừng (1608, 1818, 1819) lúc deploy bản sửa lỗi #1.
