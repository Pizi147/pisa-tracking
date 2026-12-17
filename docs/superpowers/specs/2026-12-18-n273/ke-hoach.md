# N273 · Kế hoạch sửa 24 điểm logic sau rà Task + Case (chủ SP 18/12)

Luật: `grep -n "^| N273 " plan.md` (sửa N11 phần Case khi tạm dừng, N140 / N83 phần vi phạm, N206 Q7 cổng Báo cáo PH). Nguồn lỗi: `docs/superpowers/specs/2026-12-17-ra-cong-viec-ux/ra-task-case-ket-qua.md` mục c. Dò code ngày 18/12 trên main 347d91e7e (3 agent đọc), chỗ code ghi ở từng PR.

**Chung cho mọi PR:** model Opus 5.5 · high (phương án B Sonnet 5.5 · high). K5 (Hoàn tác + lịch sử), K13 mức ① ĐỦ (bấm theo vai + skill `nguoi-dung-bam-thu` trước check), K17 (karpathy + ponytail full), K18 (dòng Tốc độ + compute; đo `/my-work` trước / sau nếu đụng), K19 (bảng mã câu | trả lời | phép kiểm), K20 (check đầy đủ sau gộp origin/main; ban ngày 1 check cả máy), K22 (thử trên bản chép `mig.sqlite` trong scratchpad). Mỗi điểm một phép kiểm fail trước / pass sau. Không cần mockup (thêm nút / dòng / hộp hỏi theo mẫu sẵn có, K10). Không đổi luật ngoài N273; gặp điểm luật chưa rõ → hỏi PTA.

## Quyết định PTA cho chỗ N273 chưa nói (mặc định hiển nhiên, K3 — chủ SP đổi được)

| # | chỗ | quyết định |
|---|---|---|
| Q1 | c1 · Case cũ của HV đang tạm dừng (đã `done / luu_tru`) | Không migrate: đã khép, không ảnh hưởng đầu ra. Chỉ HV tạm dừng từ nay. |
| Q2 | c12 · "trước buổi học đầu ở B" (không có bảng buổi học) | Gần đúng: HV rời B trong cùng tuần vào B → bỏ bàn giao B. |
| Q3 | c13 · Hoàn tác chuyển lớp | Chỉ lệnh "Chuyển ngay" (có bản chụp). Lệnh theo tuần máy thi hành: sửa bằng lệnh ngược như nay → Việc để sau nếu chủ SP cần. Hoàn tác Tạm dừng / Kết thúc học mà phải mở lại lớp đã kết thúc → hỏi trước. |
| Q4 | 24 · tắt Báo cáo PH lớp đã kết thúc | Chỉ bỏ đợt mở SAU ngày kết thúc; đợt đã mở trước vẫn làm được (N71). |
| Q5 | c18 · một chỗ kết thúc PA sớm | Nút "Kết thúc sớm…" ở thẻ PA cho GV phụ trách, GVCN, Head, QT (Mở lại cùng quyền); bỏ "Kết thúc PA" ở dòng "HV vắng" (giữ "Xếp bù tuần sau") và khỏi Quyết định PA quy chế của Head. Quyết định "Kết thúc PA" của PA thường trong form Kết quả giữ (là kết luận kỳ, không phải kết thúc sớm). |
| Q6 | c8 · việc chính SOS | Hoàn tác ngay trên toast = đảo y nguyên (gồm bước khép theo N269 ①). "Mở lại" về sau: hộp "Chắc chưa?" → chỉ việc chính về Đang làm + dời hạn; việc con giữ nguyên. |
| Q7 | c15 · việc tay đang `stopped` | Đọc như việc đã khép; mở lại được (a4, PR-52). Không còn nút Dừng hẳn; xoá thay cho dừng. |
| Q8 | c6 · PA cũ có người thực hiện khác GV bộ môn | Không migrate (cột không quyết định việc); chỉ PA mới mặc định chủ Case. |
| Q9 | c4 · lượt SOS / vi phạm đang mở | Migrate sinh bù việc con còn thiếu (một lần, chạy lại không đổi), có khoá migrate cho DB mới (mẫu N258). |

## Chia PR (không trùng tệp trong cùng đợt; PR-52 đang sửa `cases.ts`, `sosAuto.ts`, `mgmttasks.ts`, `moViec.ts`, `khoPanel.ts`, `CasePanel.tsx`, `HoTroHocVienTab.tsx`, `KhoiGiaoViec.tsx`, `PanelViec.tsx`, `XacNhanPaLo.tsx`, `NganCase.tsx`, `MgmtTasksPage.tsx`, `ui/KhungPanel.tsx`, `ui/KhuonViec.tsx`)

### Đợt 1 — giao ngay, 3 session song song (không đụng tệp PR-52)

**PR-53 · HV tạm dừng và chuyển lớp (c1, c13)**
- c1: `server/src/students/dongLuuTru.ts` `dongViecLuuTru` nhánh `luu_tru` → `boCaseTamVaoThungRac` (import từ `cases.ts`, không sửa tệp đó) thay `closeCasesBySystem`, lưu id Thùng rác vào bản chụp; `moLaiViecLuuTru` khôi phục (giữ nhánh cũ cho nhật ký cũ); câu `trangThaiHv.ts` `dongTomTat` "Bỏ n Case vào Thùng rác". Tạm dừng KHÔNG `huyLenh` (`trangThaiHv.ts:156-163`, `hangLoat.ts:221`; Kết thúc học giữ). `classes/lenhChuyen.ts` `thiHanhMotNhom`: HV ghi danh `paused` → lệnh giữ `cho`. Quay lại học (`thongTinQuayLai`, `lamQuayLai`): còn lệnh `cho` đã tới tuần → vào lớp đích, thi hành lệnh với ngày quay lại.
- c13: `classes/daiChuyenLop.ts` `daiHocVienGoc` dòng "Đã chuyển" có nút "Hoàn tác chuyển lớp" khi còn `ghi_dao` `lenh.chuyen_ngay` và người xem chuyển lớp được → endpoint sẵn có `/students/:id/hoan-tac-chuyen-ngay`; web `DaiChuyenLop.tsx`, `StudentDetailPage.tsx`. `students.ts` `hoanTacKetThuc` / `hoanTacTamDung` và `hangLoat.ts`: phải mở lại lớp đã kết thúc → `canXacNhan` hỏi trước (hàng loạt hỏi trước vòng lặp, mẫu `khoi-phuc-lenh`).
- Test: `prLuuTruDong`, `luatMayChu:632` (sửa theo luật mới), `rkcHocVien`, `prRaPr09`, `prChuyenLopSuaSai`, `prN271`. Phép kiểm mới `prN273a`.
- Tốc độ: không thêm request; tạm dừng thêm ≤ 1 câu / Case.

**PR-54 · Vi phạm, Ý thức, Báo cáo PH (c14, 23, 24)**
- c14: `server/src/yThuc/trangThai.ts` `nguoiGiuYThuc`: HV đang học lớp khác lớp gốc → việc về GVCN hiện tại; hạn tính lại từ ngày vào lớp mới (bỏ `cuoiKhoa` / `giuHanCu` ở `shared/domain/yThuc.ts:265` cho vi phạm); `chotHanXuLy(ghiDe)` cho HV vừa chuyển. Việc đã giao tay cho người cụ thể giữ người đó.
- 23: `yThuc/xuLy.ts` `khoiPhucThuHoi` chụp `GhiDao` + `hoanTacKhoiPhucThuHoi` + POST `/discipline-measures/:id/khoi-phuc/hoan-tac`; tin cho GVCN (khoá `yt-khoi-phuc:{id}`, Hoàn tác gỡ); web `XemXuLyPanel.tsx` toast "✓ · Hoàn tác".
- 24: `classes/baoCaoPh.ts` `dotCuaLop`: lớp `finished` bỏ đợt mở sau `finished_at` (Q4). Web `congViec/LopCuaToi.tsx` `dungLopCuaToi`: thêm lớp có việc của tôi mà chưa trong danh sách (đánh dấu lớp cũ). Không sửa `HoTroHocVienTab.tsx`.
- Test: `prN219A3`, `prLoi4`, `prRa50` (R50-8, R50-10 — sửa theo N273), `prBaoCaoPh`, `prN71`. Phép kiểm mới `prN273b`.

**PR-55 · Case và PA (c6, c10, c17, c21)**
- c6: `shared/domain/paDongBo.ts` `coNguoiDay` chỉ đúng với loại có người dạy (Bổ trợ, Bổ trợ miễn phí, mục cấu hình `nguoiDay`) → ô "Người thực hiện" tự ẩn mọi nơi. `server/src/cases/taoPa.ts` `chenPa`: loại còn lại → người = chủ Case (chưa có → `suggestCaseOwner`); `planRevisions.ts` `nguoiSauSua` theo. Q8.
- c10: `cases/systemClose.ts` `closeCasesOnProgrammeSwitch` + `cases/hanChuyenLop.ts` `banGiaoCaseCho`: lý do `moved_to_ft` → không giữ `cho_khep`, không sinh Xác nhận, máy khép (mốc tương lai thì khép khi tới mốc).
- c17: `shared/domain/gopViec.ts` `khoaGopCua`: mục `kq-pa` nối `|h{hạn}` (dùng `|`, không dùng `:` — regex `moViec.ts:119`).
- c21: bấm thử trước (Head, Case SOS 3, PA quy chế "đến lúc thi") tìm vì sao thiếu "Đề xuất PA khác"; sửa cho giống SOS 1. Nếu chỗ sửa nằm trong tệp PR-52 → để sang PR-60, báo PTA.
- Test: `prPa:49`, `prTutor2`, `prN140` (158, 412, 539 sửa theo luật mới), `prOv5a:98`, `prOv13b`. Phép kiểm mới `prN273c`.

### Đợt 2 — sau khi PR-52 merge (chung tệp PR-52)

- (N275) Hộp hỏi Mở lại / mở lại lớp: có đầu có đuôi — làm gì, với cái gì, hệ quả, nút ghi đúng hành động; không "Chắc chưa?".

**PR-56 · Việc tay và Mở lại (c8, c15, c16)** — `worklist/mgmttasks.ts`, `worklist/hoanThanh.ts`, `yThuc/sosCha.ts` `hoanThanhCha`, `worklist/giaoViec.ts` `hanKhiBoXong`, web `KhoiGiaoViec.tsx`, `MgmtTasksPage.tsx`, `PanelViecNhap.tsx`.
- c15: bỏ "Dừng hẳn" ở việc tay; gỡ chặn `stopped` ở đổi người / sửa hạn; Xoá có Hoàn tác + khôi phục thay cho dừng (bỏ câu chặn "dùng Dừng hẳn"); GV chuyển việc → tin người giao; Khẩn cấp chỉ người giao / quản lý (`coTheKhanVh`). Q7.
- c16: một người nhận; việc con mặc định người nhận việc chính, không bắt chọn người / hạn; chữ "Bỏ hoàn thành" → "Mở lại"; một tin "Quá hạn" ngày đầu quá hạn (khoá theo việc + ngày).
- c8: "Mở lại" mọi loại việc chính: hộp "Chắc chưa?" → việc đó về Đang làm + dời hạn (luật dời có sẵn `hanKhiBoXong`); việc con giữ nguyên trạng và hạn. Q6.

**PR-57 · Tuyến không tuần tự (c2, c4, c9, c19)** — sau PR-56 (chung `sosCha.ts`, `giaoViec.ts`).
- c4: sinh mọi việc con cùng lúc: SOS Meeting chèn cả `ket_qua` (`giaoViec.ts` `moPhanMeeting`); TVV "Trao đổi với PH" sinh khi dòng phối hợp tạo (`phoiHop.ts` `dongBoViecTvv`); bỏ cổng chờ Báo cáo PH (`baoPhTvv.ts:302-318`, `baoCaoPh.ts:769-805`; N273 thay N206 Q7); vi phạm sinh Trao đổi với PH / Đã thực hiện lúc mở (`xuLy.ts`); tuyến đổi bước ○ "chờ" thành bước mở (`yThuc/tuyen.ts`). Migrate sinh bù (Q9).
- c2: dùng MỘT bộ đếm việc con (`demBuocSos` ≡ `CON_MO / CON_TONG`); hết việc con → việc chính tự xong, có dòng dữ liệu + Hoàn tác (SOS hiện chỉ tính khi đọc).
- c9: `phoiHop.ts` `syncSosCoordination`: lượt SOS mới mở → lượt cũ tự khép "Thay bởi MTn".
- c19: cột lưu người phụ trách việc chính SOS (hiện tính khi đọc `sosCha.ts:161-170`); Head đổi tại ô Phụ trách, Hoàn tác + lịch sử.

- (N277 → PR-58) Head nhận một chuông mỗi lô HV mới (`tuyenLe.ts:94–103`), trừ khi Head là người bấm.

**PR-58 · Tin chuông một luật (c3, c22)** — sau PR-57. `shared/domain/chuong.ts`, `platform/audit.ts` `notify`, các chỗ sinh tin (`tuyenChinh.ts`, `tuyenLe.ts`, `sosCha.ts`, `xuLy.ts`, `tuyen.ts`). Luật: việc mới → người nhận; bước con xong → người giữ việc chính; xong → người giao; người theo dõi chỉ Xong / Dừng / quá hạn. Tin "Có kết quả" / "Đã duyệt" mở thẳng panel việc / PA. Bảng TRƯỚC → SAU mọi loại tin trong mô tả PR.

**PR-59 · Bộ lọc Trạng thái, chi nhánh, Speaking chấm chung, tốc độ Công việc (N274, c5, c7, d1, d2)** — sau PR-52 (chung `HoTroHocVienTab.tsx`); song song PR-56 được.
- N274 Góc nhìn: mọi tài khoản ≥ 2 vai có "Góc nhìn" (`shared/domain/people.ts:55` bỏ điều kiện manager / system_admin; kiểm `apGocNhin` giữ dữ liệu vai đang chọn; sửa phép kiểm cũ khẳng định luật cũ).
- N274 Lưu trữ: link "Lưu trữ ›" luôn có cạnh bộ lọc Trạng thái (dùng `duongLuuTru`), mọi vai / góc nhìn / cả khi trống; giữ hai link cũ.
- N274 ô chọn người: Lead TVV "Của TVV", Lead BPXL "Của BPXL" (`HoTroHocVienTab.tsx:946`, `congViec.ts:376`); Admin GIỮ như cũ (không ô chọn người), chỉ cần bộ lọc Trạng thái luôn hiện + Lưu trữ ›.
- N274 (làm ĐẦU TIÊN): bộ lọc Chưa hoàn thành · Đã hoàn thành · Tất cả luôn hiện — mọi vai, mọi cách xem, cả khi trống (`HoTroHocVienTab.tsx:344` `coDaXong`, `:996` `elTt`); `/my-work/da-xong` trả theo phạm vi đang xem (quyền xem, trần dòng, ghi trần ở `tocDoDuong.ts`).
- c7: Head, GĐCN, GV, TVV chỉ thấy chi nhánh của mình (máy chủ theo grant, ẩn bộ lọc khi một chi nhánh); CX, QT mặc định "Tất cả", số menu + đầu trang đếm mọi chi nhánh (`useChiNhanhMacDinh`, `chiNhanhMacDinh.ts`).
- c5: một dòng "Speaking chấm chung · n bài", bỏ câu tĩnh (`HoTroHocVienTab.tsx:1084-1091`, `v34CongViec.ts:19`).
- d2: badge và trang dùng chung `branchId` → một GET (`App.tsx:287-297`).
- d1: `/my-work` 1242 câu: tìm gốc (nghi `permissions.ts` `coKhoa` không duyệt chuỗi `s.cha`, `banGiao.ts:777-784`); số đo trước / sau, trần ở `tocDoDuong.ts`.

**PR-60 · Kết thúc PA sớm, bàn giao chồng (c12, c18, c21 nếu chưa xong)** — sau PR-52 (`cases.ts`) và PR-53 (`lenhChuyen.ts`, `chuyenLop.ts`).
- c18: Q5 — `cases.ts` `coTheKetThucPa`, `ketThucPaQuyChe`, `ketThucVang`; `paDongBo.ts` `nutDongPa`; `CapNhatTuan.tsx`; hướng dẫn `shared/huongDan/gv.ts`, `ql.ts`.
- c12: `classes/banGiaoGv.ts` `EM_GV_CU_DA_DAY_SQL` + `viecBanGiaoGv` bỏ HV có lệnh cuối khoá (ẩn việc `tong = 0`); HV rời B trong tuần vào B (Q2) → lệnh không phiếu (`raLenh` / `CO_PHIEU_SQL`).

## Thứ tự và hàng check
Đợt 1: PR-53, PR-54, PR-55 code song song; check xếp lượt (ban ngày 1 check cả máy, RAM đang thiếu). Đợt 2 mở khi PR-52 merge: PR-56 + PR-59 song song, rồi PR-57 → PR-58; PR-60 sau PR-53 + PR-52. Migrate mới (PR-57 sinh bù việc con) thêm vào danh sách deploy ở `docs/pta/trang-thai.md`.
