# Bàn giao S7 `don-nho` (nhánh `claude/don-nho-8043d4`)

## PR 1 — N161: BPXL ghi / gỡ vắng lịch MT (chủ SP 08/12, sửa N57)

**Đã làm**
- `server/src/fasttrack/absence.ts`: hàm mới `vangLichMt(p, a)` = lượt Mock / MT0 (`laLuotMt`) + `can(PLAN_WEEK)` → Head, GĐCN, Admin, QT, BPXL, Lead BPXL.
  TVV / Lead TVV / CX không có `plan.week` → không.
  - `baoVang`: thêm `vangLichMt`; BPXL gặp kỹ năng đã có điểm (Báo vắng sẽ cất điểm) → 403 (`chanBpxlCoDiem`).
  - `duocGoDau` (Bỏ vắng / Hoàn tác): thêm `vangLichMt` khi nơi gọi truyền `kind`; lớp thường (`regular.ts`) không truyền `kind` → BPXL vẫn không (BPXL-1).
  - `canRequest` KHÔNG đổi (còn dùng cho Huỷ điểm `huyDiemKn` + vắng lớp thường) → BPXL vẫn không Huỷ / Khôi phục điểm, không sửa điểm.
- `attempts.ts`: ô lưới Mock truyền `kind` cho `duocGoDau` → `daChot.goDuoc` đúng cho BPXL (nút Bỏ vắng ở hộp ô).
- `shared/domain/thaoTacMt.ts`: menu kỹ năng "Vắng" thêm người xếp lịch ở lịch MT (`ql && laFt`) — Kế hoạch Test (HopKyNang), hồ sơ Mock, ô lưới FT; lớp thường giữ như cũ. Lý do mờ "Việc của GV, Head" giờ chỉ cho Huỷ điểm.
- `HopThaoTacMt.tsx`: Hoàn tác vắng Writing dừng sau ô đầu khi máy chủ đã gỡ cả buổi (`goVang`) — trước đó gọi thêm W2 (BPXL sẽ 403 ở ô điểm).
- Phép kiểm `prN161Vang` (N161-1..4: mỗi vai một ca được / 403, BPXL có điểm 403, Huỷ điểm 403, bảng thao tác). Sửa BX-8, BX-14 (`prBpxl`), SQ-6 (`prSuaQuyen`) theo luật mới.

**Ghi chú cho PTA**
- "BPXL chi nhánh khác": theo N77 lịch MT của BPXL phủ MỌI chi nhánh (`PLAN_WEEK` của họ), nên BPXL CP ghi vắng lớp MB **được** — phép kiểm khẳng định như vậy. Muốn giới hạn theo CN gán thì báo.
- Không đổi đường API → không sửa trần `tocDoDuong.ts`. Thêm 0 câu SQL ở đường đọc; `baoVang` của BPXL thêm 1 câu (`bpxlVuongDiem`), vai khác 0.
- Chưa bấm thử trên web (đổi nhỏ ở bảng thao tác chung, phép kiểm N161-4 bao).

**Kiểm**: `tsc` máy chủ + web đạt; `PISA_CHI_TEP=prN161Vang,prBpxl,prSuaQuyen,prBpxl2,prMtVang` 432/432 đạt. `npm run check` đầy đủ: chờ lượt PTA.

## PR 2 — N153 ④ hàng Đầu vào ở danh sách lớp (nhánh `claude/don-nho-viec-nho`, commit 99f4fcaac)

- Lỗi: lộ trình mới lấy đầu vào từ MT gần nhất của lộ trình trước chỉ ghi `baseline_attempt_id`, cột baseline trống → danh sách lớp không có hàng Đầu vào (hồ sơ HV đã có qua `banChup`).
- Sửa `classRoster` / `dauVaoCua`: đọc điểm bài căn cứ bằng một câu `json_each` cho cả lớp (chỉ khi có em như vậy, vai khác 0 câu), band + Overall bằng `assessedBands` / `evaluateAttempt` như `banChup`.
- Kiểm: N153-2 thêm hàng Đầu vào; `prSvLoTrinh,hocVienLop` 456/456, `tocDoDuong` 370/370 đạt. Chưa `npm run check` đầy đủ, chưa push.
- Không làm (hỏi PTA): N156 CasePanel / PanelMeeting / BangPhoiHop (đụng session khác), Excel chuTron (YAGNI); TC-HV / TC-LOP / TC-TEST cần dev server + Playwright (luật RAM ban ngày).

**PTA quyết (09/12):** Excel chuTron bỏ hẳn · N156 phần CasePanel / PanelMeeting / BangPhoiHop để lại, giao sau khi S1, S9, S4 merge giao diện · TC-HV / LOP / TEST làm buổi tối khi máy rảnh RAM (PTA báo) · hàng check: S9 → S3 → S7 (cả hai nhánh) → S1.

## PR 3 — N163 số buổi Tutor khi Không đạt · Học viên (nhánh `claude/don-nho-xet-ky-vong`, commit 8520b602c)

- Panel "Xét kỳ vọng sau lên FT": Học viên có ô "Tutor [n] buổi" (mặc định 5 — `tutorHvMacDinh()` = min(5, mốc), chủ SP 08/12; 0…`mocThuong().khongDatKyVong.tutor`); > 0 → dòng "tạo n Case + PA Tutor b buổi: W · S", nút Lưu đếm Case; ô phương án giữ.
- Máy chủ: `kiemDongKyVong` kiểm số nguyên 0…mốc (400); cột mới `lo_trinh_tiep_theo.ky_vong_tutor` (migrate `prN163` chỉ thêm cột + schema.sql) vì HV chưa sang FT thì Case tạo lúc thi hành lệnh; `taoCaseKyVong` / `huyCaseKyVongKhongCon` dùng chung `coCaseKyVong`; hồ sơ HV (`ghiKetLuanFt`) ghi / xoá cùng cột (nhận `tutor`, không gửi = 0).
- **Deploy cần migrate** (thêm một cột) — ghi vào hướng dẫn deploy khi chủ SP bảo.
- Kiểm: `prKv,prCuoiKhoa` 416/416 (N163: vượt mốc / -1 / 2.5 / "3" → 400, 0, 3, đúng mốc, về 0 huỷ Case, lệnh chưa thi hành); 11 tệp liên quan 661/661; tsc máy chủ + web đạt. Ảnh trước | sau 1440 / 375: chờ PTA báo máy rảnh.
- Tốc độ: 0 câu thêm (cột đọc cùng câu sẵn có).
- PTA chốt [XM]: không gửi `tutor` = mặc định 5 (`tutorHvMacDinh()`), chỉ 0 rõ ràng mới không Case; không thêm ô ở hồ sơ HV. Áp cho mọi đường: panel, hồ sơ HV, trang Cuối khoá lớp (PUT ky-vong + chốt cả lớp chuyển ngay), bảng Kết quả đầu ra lớp FT. Chữ "không Case" ở hồ sơ HV / bảng KQĐR / ⓘ Cuối khoá đổi thành "Case + Tutor 5 buổi". Dòng lưu trước N163 (cột NULL) vẫn không Case khi thi hành lệnh. Commit 9…: xem `git log claude/don-nho-xet-ky-vong`.

## PR 4 — N168 ②③ lý do = hộp nổi (nhánh `claude/don-nho-ly-do-hop`, 54791d4d5)
- `BoViec` (PanelBaoPhTvv) + `UpdateDialog` (MgmtTasksPage) → `ConfirmDialog`; Dừng việc chọn sẵn Dừng hẳn. tsc web đạt.
- Còn: bấm thử 1440 + 375, critique + audit, ảnh trước | sau (chờ máy rảnh) · check cùng lượt sau S3.

## PR 5 — N169 band tiêu chí làm tròn xuống (nhánh `claude/don-nho-lam-tron`)
- `bandTieuChi` / `lamTronXuongNua` (shared) cho `bandFromCriteria` + xem trước; `saveScore` chỉ tính lại band khi tiêu chí đổi. code-review high xong. 485/485 + tsc.
- W gộp: chủ SP "Có, đổi cả cũ" → đã merge nhánh -w vào PR 5 (85cc6ce39); code-review high phần W xong (e568a4b14: N169-4, MDK). 514/514 + tsc máy chủ + web.
- Bản chép mig 02/12 (chỉ đọc, scratchpad `n169-dem.mjs`): 844 lượt đủ W1 + W2 → 239 đổi W, 33 Overall, 36 mức SOS (Mock FT, đều tăng; 22 đã chốt). Đã gửi PTA.
- PTA chốt CHẶN (chủ SP duyệt): c2335bf68 — mốc `KHOA_N169` + `mucSosDongBo` (lượt W trước mốc đồng bộ Phối hợp theo W tròn cũ), N169-5. 742/742 tệp SOS. Nếu xung đột với N170 (S9) → rebase sau S9. Mô tả: scratchpad `pr5-mota.md`.

## Lượt check S7 (08/12 tối) — 5 PR đã mở, check đầy đủ đều đạt
| PR | Việc | Nhánh | Check |
|---|---|---|---|
| #2767 | N161 BPXL vắng MT | `claude/don-nho-8043d4` | 6824 + 93 |
| #2768 | N153④ | (xem PR) | 6820 + 93 |
| #2770 | N163 Tutor khi Không đạt · HV (**migrate** cột `ky_vong_tutor`) | `claude/don-nho-xet-ky-vong` | 6831 + 93; bấm thử lưu Tutor trên DB demo |
| #2771 | N168 ②③ hộp nổi Bỏ việc / Dừng việc | `claude/don-nho-ly-do-hop` | 6840 + 93; bấm thử Esc / Enter 1440 + 375 |
| #2772 | N169 làm tròn band (**migrate** khoá `pr_n169_w_tron_xuong_tu`) | `claude/don-nho-lam-tron` | 6845 + 93 |
Ảnh trước | sau (không commit): scratchpad S7 `anh/n163-*`, `anh/n168-*`.
