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
