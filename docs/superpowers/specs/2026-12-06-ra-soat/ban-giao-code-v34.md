# Bàn giao — session code-v34 (Opus 5.5 · high)

Cập nhật: 08/12 — mốc 6: #2701 PR-B đã merge. PR nháp #2728 (PR-C, đích main) và #2729 (PR-D, đích PR-C) đã mở; ảnh không commit (luật 08/12), ở scratchpad `anh/`. Check đạt ở `cee2f90b2`; sau đó có sửa L20 / L16 / ô tìm + merge main → cần một check nữa; chưa critique / audit. PR-C khớp 80 % ([XM] b2 ✓ hai lần + gạch, chờ PTA). Worktree `.claude/worktrees/mockup-v34-cv-d24b7d`.
Nguồn: `plan.md` N141 · N142 · XM-10 / XM-1 / XM-2 · mockup `thiet-ke/v34/cong-viec-tra-cuu.html` + `-ghi-chu.md` (mục 3 thao tác, 5 compute, 8 Lưu trữ) · đề bài B1 B3 F06–F08.

## Chia PR (máy chủ trước, rồi một màn một PR — xếp chồng)
1. **PR-A máy chủ B1 (N141)** — phạm vi chọn người + `GET /my-work/nguoi-chon` + `?nguoi=` cho TVV / BPXL / Head.
2. **PR-B máy chủ B3 (N142)** — `GET /my-work/da-xong` (30 ngày · tìm · lớp · nhóm · người · trang) + `cu=1` (Lưu trữ, Từ – Đến) + quyền sửa / mở lại việc đã xong (XM-2).
3. **PR-C giao diện Công việc** — bộ chọn người, đầu trang "Công việc của X", Đã hoàn thành cuối mỗi nhóm, ô tìm + Mọi lớp chung.
4. **PR-D = gói T3** (PTA 07/12, đổi nghĩa; Lưu trữ › Công việc XM-10 chưa giao lại): L20 · L16 · L11 · L14 (`docs/chuyen-giao-lms/luat-cong-viec.md`).

## Điều đã đọc (đừng đọc lại)
- `viecCuaNguoi` / `gvDangXem` (`server/src/worklist/mywork.ts` ~2377): người xem qua `phamViXemViec` + `phamViHoSoGv` (chỉ GV có vai teacher).
- Lead TVV = grant `roleKey 'cx'` + `vaiThat 'lead_consultant'` (quyền CX, có `analysis.view_teacher` → hiện XEM ĐƯỢC GV qua `?nguoi=` — trái N141, PR-A chặn).
  Đội Lead TVV = TVV (`consultant`) cùng chi nhánh grant. Lead BPXL = grant `scheduler` không chi nhánh (`laLeadBpxl`); đội = mọi BPXL.
- Làm thay của Lead đã có sẵn phần lớn ở máy chủ: Lead TVV qua quyền CX (`vaiQuanLy`, `grantPhiaTvv`, `quanLyVanHanh` chiCx); Lead BPXL qua `laLeadBpxl` (Nhận thông tin, Xếp lịch họp).
- "Vừa xong 7 ngày": `vuaXongCuaToi` (`server/src/phanTich/viecDaXong.ts` ~291) = `viecXongCn` + Kết quả PA + Chấm + Việc tay; web `VuaXong` trong `DanhSachViec.tsx` ~285.

## Trạng thái
- PR-A #2696 (nháp): nhánh `claude/v34-nguoi-may-chu` `787fbbd6d`; PTA chạy check theo hàng + merge.
  Số đo: QL `/my-work?nguoi=7` 46 câu · 560 dòng → 45 · 586; `/my-work/nguoi-chon` 58–59 câu.
- PR-B: nhánh `claude/v34-da-xong-may-chu` (chồng PR-A): `viecXongCua(x, {tu, den})` (vuaXong dùng lại) + `daXongCua` + route `GET /my-work/da-xong`;
  PR-B #2701 (nháp, base PR-A): `prV34DaXong` đạt · tocDo 93/93 đạt (da-xong 21–23 câu · 170–406 dòng). XM-2 nêu trong mô tả + đã nhắn PTA.
- Quyết định đã làm (ghi vào mô tả PR): CX / Admin không bộ chọn (đường cũ) · Lead TVV không còn xem GV · Head xem TVV 403 ·
  Lưu trữ trống Từ = từ 2025-01-01 · chân "cũ hơn 30 ngày" KHÔNG ghi số n (compute) [XM] · `vua-xong` giữ tới PR-C (web còn gọi).
- [XM] XM-2 "phụ trách LÚC XONG mở lại được": các luồng mở lại kiểm người phụ trách HIỆN NAY; không có cột người xong → hỏi PTA khi mở PR-B.

- PR-C (WIP `a69a6de00`): `ChonNguoiXem` (nhãn theo vai như `luatChon`), ô tìm `q=` (300 ms) + "Mọi lớp" (`lop=`, thay chip lớp), tab giữ khi tìm + số khớp
  (đang làm + `dem` máy chủ, nhớ theo bộ tìm), "Đã hoàn thành" (`useDaXong`, chỉ khi mở / tìm; một người), 403 ngoài đội → "Về việc của tôi",
  đầu trang "Công việc của X" · "n việc đang làm" · "Khớp: …". Test nguồn `prCvM2b` sửa theo. Còn: khop-khac.md, critique/audit, ponytail-review, ảnh cặp, mở PR.
  Bỏ sang PR-D: chân "Việc cũ hơn 30 ngày ở Lưu trữ ›", "Tìm trong Lưu trữ". Mã HV chỉ khớp ở Đã hoàn thành (dòng đang làm không mang mã) [XM].

- PR-D (nhánh `claude/v34-t3-cong-viec`, chồng PR-C): L20 `oLai` (HoTroHocVienTab) — dòng vừa xong ở lại cuối mục, `.cvA-o-lai` nền ok-bg, chữ không gạch, xoá khi `khoaLoc` đổi; Bổ sung hồ sơ lưu HV cuối không đóng panel ·
  L16 bỏ `truoc` (lịch sử) ở Công việc, `duongCha` của KhungPanel thành nút "‹ Quay lại việc chính" (khối gọn Meeting cũng báo) · L11 `.cvA-con` nền 85 % + thụt 16 px (375: 32 px) ·
  L14 KhoiTuyen bỏ phần tên trùng tên tuyến ở cột giữa; máy chủ bỏ chiTiet "xong khi có Kết quả meeting". [XM] hồ sơ HV / lớp vẫn "‹ việc trước" theo lịch sử (không có danh sách để chọn việc khác).

## Lệnh kiểm
- tsc / test lẻ được; `npm run check`, dev server, Playwright → xin lượt PTA Plan trước, chờ trả lời. Log vào scratchpad.
