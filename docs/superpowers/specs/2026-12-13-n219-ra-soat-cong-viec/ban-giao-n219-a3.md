# Bàn giao N219 A3 (session n219-a2 làm tiếp, nhánh `claude/n219-a3` từ origin/main 6922cb20f)

Cập nhật 14/12. Ghi đè ở mỗi mốc.

## Phạm vi (02-prompt-n219.md mục A3)
1. Việc chưa tới hạn ở lại GV cũ: Phối hợp SOS (việc con) · việc chính SOS · Ý thức xử lý / thực hiện · Hỏi tình hình · Mini Test không Người dạy → người giữ PA; tạm dừng rồi quay lại → hạn tính lại.
2. `giuViec` mở cho các loại trên (vẫn đòi vai thật — `khongQuyenTam`).
3. Một hàm lớp hiện tại / gần nhất (N214), tái hiện HV 362 trên bản chép.
4. `LIMIT 1` không ORDER BY (trừ `bao_len_*`).
5. Panel N222 ② (việc con tay `cha_loai`) · ③ (Nhận Case tại chỗ) · Quay lại tuyến vi phạm.
6. [XM] 12–13/12: khung "4 HV" ≠ Tuyến "5 HV" · `/y-thuc/bao-ph` tuyến riêng · `ganChuCaseThieu`.

## Đã làm (chưa commit, tsc server sạch)
- ③ Nhận Case mở tại chỗ: `lamTaiCho.ts` (`nhan_case` + NHOM_CASE_LO), `PanelViec.tsx`, `CaseLo.tsx`.
- ② việc con tay `cha_loai`: `mgmttasks.ts` `chaViecCua` → `chaViec`; web `MgmtTasksPage.tsx` BaoCha + `TuyenViecChinh` (MucViecCon `loai`).
- Tuyến vi phạm "Quay lại": `MucViecCon.tsx` `TuyenViec` (BaoCha "Xử lý vi phạm · em").
- Mục 1 — MỘT hàm `nguoiGiuGoc` (`cases/lucHan.ts`: `hanGiu` + `nguoiLucHan` + Head chi nhánh lớp gốc khi mất vai; `roiLop`, `ROI_LOP_SQL`):
  Hỏi tình hình (`nguoiGiuTinhHinh`, cột roi/cn_goc trong câu danh sách, không N+1) · Ý thức (`nguoiGiuYThuc` trong trangThai.ts, lớp gốc = lớp vi phạm; mywork + xuLy + access dùng chung)
  · Phối hợp SOS (`dongPhoiHopTheoViec` roi theo lớp CỦA LƯỢT, `nguoiGiuPhoiHop`, `lucHanCuaToi`; mywork cuTu bỏ giới hạn 30 ngày, + ghi danh completed)
  · việc chính SOS (`nguoiGiuCha` sosCha.ts; `dongChaCongViec` + lượt của lớp em đã rời; `chaCuaLuot` phụ trách/coTheSua; mywork lồng việc con "Của tôi")
  · Mini Test (`laMiniTest` trong giuKetQua: có chủ Case → chủ Case, không tra theoPa bằng id mini_test) · `datLaiHanCase` dời hạn Mini Test khi quay lại.
- Mục 2: `giuViec` + DISCIPLINE_MANAGE; `giuQuanYThuc` (access.ts) dùng ở tinhHinh / xuLy / access / phoiHop.

- Mục 3 (N214): tái hiện HV 362 trên bản chép (bản chụp 306 lưu RF 12 dù tạm dừng ở RF 13 — lớp lượt thi thắng ghi danh). `banChup.lopCuoi`: ghi danh lúc đóng trước lớp lượt thi;
  `LOP_GAN_NHAT_ORDER` (access.ts) dùng ở `lopGanNhat`, Lưu trữ, tongKet `lopDang`, `lopCuoiCuaLoTrinh`; sExpert ORDER BY id. Bản chụp cũ đã lưu (306) không tự sửa (không chạy script ghi).
  Dải "Đã chuyển" giữ: chỉ lớp đích đúng (RF 13), ẩn sẽ mất nút Bàn giao.
- Mục 4: ~32 chỗ LIMIT 1 thêm ORDER BY (a3-limit1.md), bỏ `bao_len_*`.
- Mục 6: `ganChuCaseThieu` em đã rời lớp của lượt → `phanCongCuaLuot` (khuôn A2) · `lenhDemHv` (shared) một cách đếm HV cho tên khung + đầu Tuyến ·
  `khoaBaoPh` chuyển lớp → tuyến khung `chuyen_lop_lo` (neo = lệnh nhỏ nhất của lô).
- Phép kiểm `prN219A3.tests.ts` (7) + sửa N83VC-7 (câu hỏi chưa tới hạn ở lại GVCN cũ). Lọc ~40 tệp liên quan: đạt. prVaiB đỏ khi chạy lẻ — đỏ cả khi gỡ hết thay đổi (không do A3).

## Còn lại
- PR #2912 mở (nhánh claude/n219-a3, merge main 7a4f0c7a0 — không force-push). tsc sạch; lọc 16 tệp 689/689 + sau merge 410/410 (prN221 …). Đo /my-work + ảnh trong mô tả PR.
- Chờ PTA "tới lượt" → `npm run check` đầy đủ; prVaiB lẻ đỏ (không do A3) cần soi trong check.
- Việc chính SOS quá hạn KHÔNG rời lớp: vẫn GVCN hôm nay (chưa đổi, [XM] trong PR).
