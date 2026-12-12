# Khớp / khác — N204 PR A2 (① tuần MT gốc)

Đề bài: `de-bai-n204.md` dòng ①. Chủ SP 11/12: "Để nguyên tuần MT gốc kể cả bị dời lịch".
Không đổi bố cục, không mockup mới (thêm chữ theo mẫu sẵn có). Ảnh: scratchpad của session (không commit) — tên ở cuối tệp.

## Cách làm

- Cột mới `assessment_attempts.tuan_goc_id` (migration `prN204TuanGoc`). `planned_period_id` giữ nguyên nghĩa "tuần đang xếp": **mọi chỗ TÍNH** (hạn, việc, chậm, đếm, SOS…)
  vẫn đọc cột này — không viết lại 86 câu SQL tính toán. `tuan_goc_id` chỉ để HIỆN.
- Ghi gốc: trigger `trg_attempt_tuan_goc` (mọi đường tạo lượt: gốc = tuần lúc tạo). Đổi gốc chỉ ở MỘT chỗ — `recomputeCompletionWeek(..., nguon)`:
  nguồn trong `DOI_TUAN_GOC` = {`ke-hoach`, `dat-tuan`} (người xếp lịch chọn tuần) thì gốc theo tuần mới; mọi nguồn khác giữ gốc.
  Riêng đổi mốc Progress / Final của lớp (`doiBaiTheoMoc`, câu loạt) cũng là kế hoạch mới (PTA chốt 12/12): bài có gốc ở mốc cũ → gốc sang mốc mới.
- Điền ngược khi chạy migration: từ `attempt_schedule_history` (lần xếp tay / đổi mốc lớp cuối sau lần tạo → tuần sau lần đó; không ai xếp → tuần lúc tạo; không lịch sử → tuần hiện tại).

Thử trên bản chép DB thật (`mig.sqlite`, 12/12, sau chốt XM-1): điền **3 460** lượt; **193** lượt còn hiệu lực có gốc khác tuần đang xếp — mock 148,
final 12 + progress 31 (đều có dời vắng / dấu "-"; trước chốt là 83 + 54 vì đổi mốc lớp), MT0 2. Chạy migration lần 2: "Không có gì để nâng cấp". DB demo: 342 lượt, 11 khác.

## Thao tác TRƯỚC → SAU

| Chỗ | TRƯỚC | SAU | Lý do |
|---|---|---|---|
| Panel MT (`/mock-test/:id`) — ô chọn đợt | `MT1 · W1 SEP` (tuần đang xếp) | `MT1 · W4 AUG · dời → W1 SEP` khi khác gốc; trùng thì như cũ | ① |
| Panel MT — dòng thông tin đầu | Lộ trình · Lớp lúc Test · Target · Kỳ vọng | Thêm "Lịch  W4 AUG · dời → W1 SEP" **chỉ khi** đã dời (cùng ô "Lịch" đang hiện khi chưa chốt tuần) | ① — chỗ cần biết ngày thật thì thêm chữ phụ |
| Panel MT — cột Lịch từng kỹ năng | ~~W4 AUG~~ → W1 SEP (đã có, theo lịch sử từng môn) | Giữ nguyên | Đã đúng ý ① |
| Hồ sơ HV — bảng Mock Test cột Tuần (+ thẻ 375, lớp thường) | `W1 SEP` | `W4 AUG → W1 SEP` | ① |
| Hồ sơ HV / Ngăn xếp lịch MT — ô MT (`OMt`) | Chip `W1 SEP` | Chip `W4 AUG → W1 SEP`; câu đọc màn hình "tuần gốc W4 AUG, dời sang W1 SEP" | ① |
| Kế hoạch Test FT / lớp thường — ô đợt (`ODotGon`) | Dòng tuần từng nhóm kỹ năng | Thêm dòng đầu `W4 AUG · dời →` khi **không** nhóm nào còn ở tuần gốc; các dòng tuần thật giữ bên dưới | Ô hẹp (ellipsis) — không đổi dòng tuần đang có, chỉ thêm |
| Xếp / dời ở Kế hoạch Test, đặt tuần kỹ năng (panel MT, dời cả đợt) | Đổi tuần | Đổi tuần **và** gốc | Người xếp lịch chọn = kế hoạch mới |
| Đổi mốc Progress / Final của lớp | Bài chưa điểm dời theo mốc | Dời theo **và** gốc sang mốc mới (gốc đã xếp tay khác mốc thì giữ) | PTA chốt 12/12 (XM-1): người lập kế hoạch chọn mốc mới |
| Báo vắng / dấu "-" / gỡ dấu, thi lại, nhập điểm sớm, dịch lịch nghỉ, tính lại lịch tự động | Đổi tuần | Đổi tuần, **giữ gốc** (hiện "dời →") | ① "lùi / dời buổi / dời lớp chỉ đổi ngày làm" |

Không mất thao tác nào. Không thêm nút / bước.

## Tốc độ + compute

Không thêm câu SQL ở đường nào: tuần gốc lấy bằng `LEFT JOIN report_periods` (khoá chính) ngay trong câu đang có — `ATTEMPT_SELECT` (panel MT, danh sách lượt),
`luoiFT` / lớp thường (Kế hoạch Test), `lichMtLoTrinh` (Ngăn xếp / hồ sơ), câu lượt của hồ sơ HV (truy vấn con theo khoá chính). `/my-work`, panel Công việc không đụng.

## [XM] — PTA đã chốt 12/12 (XM-1 đổi như dưới; XM-2..7 đồng ý; XM-4 vào Việc để sau)

1. ~~Đổi mốc lớp giữ gốc~~ → **ĐÃ ĐỔI**: đổi mốc Progress / Final = kế hoạch mới, gốc theo mốc mới (`doiBaiTheoMoc` + điền ngược dòng `Đổi mốc …`).
   Lùi lịch do nghỉ / dịch lịch nghỉ vẫn giữ gốc.
2. **Tính lại lịch tự động** khi đổi tuần bắt đầu học: giữ gốc. Có ca lạ trên bản chép: lượt 2014 gốc W3 JUL 2026 nhưng đang ở W2 FEB 2026 (dữ liệu cũ).
3. **Lượt kéo theo** khi dời ở Kế hoạch Test ("Dời theo MT1"): đổi gốc (cùng lần người xếp).
4. **Lịch Test tuần, lưới nhập điểm, việc Nhập điểm / Chấm (panel Công việc)**: CHƯA thêm tuần gốc — các màn này lọc theo tuần làm bài thật (tuần đang xem),
   tiêu đề "Nhập điểm · W1 SEP" là tuần làm bài. Muốn hiện "gốc W4 AUG" cạnh tên em thì PR sau (đụng câu `/my-work` → cần đo compute).
5. "Mock Test gần nhất · MT2 · W3 AUG" (đầu hồ sơ HV): giữ tuần đang xếp (dòng tóm tắt).
6. Chữ: chip / bảng dùng `W4 AUG → W1 SEP` (bỏ "dời" cho gọn), panel dùng `W4 AUG · dời → W1 SEP`.
7. Lượt đã Xoá lịch (không còn tuần) vẫn giữ gốc trong máy; web không hiện "dời" khi chưa có tuần.

## Phép kiểm

`server/src/tests/prN204TuanGoc.tests.ts` — N204-1 trigger tạo lượt · N204-2 người xếp đổi gốc · N204-3 vắng / thi lại / tự động giữ gốc · N204-4 điền ngược (cả dòng đổi mốc) · N204-5 hiển thị.
`prLtGon.tests.ts` N204-6 — đổi mốc Final: gốc ở mốc cũ → mốc mới (cả bài dời vắng), gốc xếp tay khác mốc giữ.

## Bấm thử (Playwright tự viết, DB demo, vai Quản trị + GVCN Trần Ngọc Hà, 1440 + 375)

Panel MT 138 (W4 AUG → W1 SEP), hồ sơ HV 52, Kế hoạch Test MB FT 101 (7 ô có dòng gốc). Không lỗi trang.
Ảnh: `a2-panel-mt-u{1,7}-{1440,375}.png`, `a2-ho-so-u{1,7}-{1440,375}.png`, `a2-ke-hoach-u{1,7}-1440.png`.
