# Khớp / khác — N204 PR A2 (① tuần MT gốc)

Đề bài: `de-bai-n204.md` dòng ①. Chủ SP 11/12: "Để nguyên tuần MT gốc kể cả bị dời lịch". **Sửa theo đề bài chủ SP 13/12** (thay XM-1 cũ, `plan.md` N204):
chỉ VẮNG (và tạm nghỉ → quay lại, lớp lùi do nghỉ — tính như vắng) giữ tuần gốc; mọi nguồn khác là kế hoạch mới, gốc đổi theo, không hiện gì thêm.
Không đổi bố cục, không mockup mới (giữ form ô trên main, thêm chữ đậm / chip theo mẫu sẵn có). Ảnh: scratchpad của session (không commit) — tên ở cuối tệp.

## Cách làm

- Cột `assessment_attempts.tuan_goc_id` (migration `prN204TuanGoc`). `planned_period_id` giữ nghĩa "tuần đang xếp": **mọi chỗ TÍNH** (hạn, việc, chậm, đếm, SOS…)
  vẫn đọc cột này. `tuan_goc_id` chỉ để HIỆN.
- Ghi gốc: trigger `trg_attempt_tuan_goc` (mọi đường tạo lượt: gốc = tuần lúc tạo). Đổi gốc ở `recomputeCompletionWeek(..., nguon)`:
  `nguon` ∈ {`vang`, `nghi`} → giữ gốc; không nguồn (bấm dời, kéo, Kế hoạch Test, đặt tuần, thi lại, nhập sớm / muộn, máy tính lại lịch) → gốc theo tuần mới.
  Đường vắng: `absence.ts` (8 chỗ), `regular.ts` (dấu "-" lớp thường). Đường nghỉ: `dichLichNghi.ts` (Quay lại học / lớp lùi lịch do nghỉ — không có đường
  riêng "lớp lùi", chỉ `dichLichSauNghi`). Đổi mốc Progress / Final của lớp (`doiBaiTheoMoc`) = kế hoạch mới, gốc sang mốc mới.
- Điền ngược khi chạy migration (`TUAN_GOC_DIEN_NGUOC_SQL`, cùng luật): gốc ≠ tuần đang xếp CHỈ khi lần đổi tuần cuối của lượt (dòng `planned_period`) do vắng / nghỉ
  (có dòng lịch sử vắng / nghỉ của lượt trong ± 5 giây); khi đó gốc = tuần ngay trước chuỗi đổi vì vắng / nghỉ cuối. Còn lại gốc = tuần đang xếp.
- Seed demo: seed xếp / dời bằng SQL thẳng → cuối `seed/run.ts` chạy cùng câu điền ngược (chỉ bản demo; bộ phép kiểm không đổi).

Thử trên bản chép DB thật (`mig.sqlite` 11/12, chép ra scratchpad, 13/12): điền **3 460** lượt trong 126 ms; **186** lượt còn hiệu lực có gốc khác tuần đang xếp —
mock 142, progress 29, final 13, MT0 2 (luật cũ 12/12: 193). Không lượt nào có tuần mà thiếu gốc.

## 11 trường hợp — ô Kế hoạch Test (form ô main: mỗi dòng một tuần + chip L R W S, chip mờ = không làm tuần đó)

Dòng gốc = tuần kế hoạch (chữ **đậm**); dòng bù = chữ thường màu phụ; chip môn VẮNG ở dòng tuần đó: viền nét đứt màu danger, chữ danger, nền trong, `aria-label` / `title` "S vắng".

| Ca | Ô hiện | Ảnh |
|---|---|---|
| 1 Bình thường | 1 dòng **W1 NOV** L R W S | — (mọi ô thường) |
| 2 Có điểm | như main (chip ✓ / Overall) | — |
| 3 Bấm dời / kéo / đổi mốc | 1 dòng tuần mới, không gì thêm | — |
| 4 Nhập sớm / muộn khác tuần | 1 dòng tuần thật | — |
| 5 Vắng S đã bù | **W4 AUG** L R W S⁻ · W1 SEP S | `a2b-ca5` (Đặng Thu Hà MT1) |
| 6 Vắng cả MT đã bù | **W2 SEP** L⁻ R⁻ W⁻ S⁻ · W3 SEP L R W S | `a2b-ca6` (Hồ Ngọc Diệp MT1) |
| 7 Vắng S 2 lần | **W3 SEP** L R W S⁻ · W4 SEP S⁻ · W1 OCT S | `a2b-ca7` (Vũ Hải Đăng MT3, dựng trên DB demo) |
| 8 Vắng chưa xếp bù | **W3 SEP** L R W⁻ S · — W | `a2b-ca8` (Lê Quang Huy MT3, dựng trên DB demo) |
| 9 Vắng không xếp bù (huỷ vắng 2 lần) | gốc + dòng vắng, chữ "đã huỷ · vắng 2 lần" như hiện tại | `a2b-ca9` (Ngô Bảo Châu MT1) |
| 10 Tạm nghỉ / lớp lùi | như ca 6 (nguồn `nghi`) | phép kiểm N204-3 / N204-4 |
| 11 Chưa xếp tuần | giữ nguyên | — |

(⁻ = chip nét đứt.) **Không dòng chữ vắng dưới ô** (PTA 13/12, chủ SP: giảm chữ tối đa): "Vắng · dời W…" / "S vắng · dời W…" chỉ còn trong `aria-label` / `title` của ô;
chữ hiện duy nhất về vắng là "đã huỷ · vắng 2 lần" (ca 9, `vangHuy`). Phép kiểm `N204-7` khoá ca 1, 3, 5–9 bằng `oGon`.

## Thao tác TRƯỚC → SAU

| Chỗ | TRƯỚC (main) | SAU | Lý do |
|---|---|---|---|
| Kế hoạch Test FT / lớp thường — ô đợt (`ODotGon`) | Dòng theo tuần thi thật; vắng ghi chữ "… vắng · dời W…" cuối ô | Cùng form; thêm dòng tuần vắng; dòng gốc đậm, dòng bù thường; chip vắng nét đứt; bỏ chữ "vắng · dời" (vào câu đọc) | Chủ SP 13/12 |
| Panel MT — ô chọn đợt | `MT1 · W1 SEP` | `MT1 · W4 AUG · bù W1 SEP` khi dời vì vắng (ô chọn chỉ có chữ) | ① |
| Panel MT — dòng thông tin "Lịch" | (không có) | **W4 AUG** W1 SEP chỉ khi dời vì vắng | ① |
| Panel MT / lượt lớp thường — cột Lịch từng kỹ năng | ~~W4 AUG~~ → W1 SEP (cả QL dời tay) | **W4 AUG** W1 SEP + "vắng lần n" — chỉ chuỗi vắng / nghỉ cuối; QL dời tay = 1 tuần mới | Bỏ gạch + mũi tên (chủ SP 13/12) |
| Hồ sơ HV — bảng Mock Test cột Tuần (+ thẻ 375, lớp thường) | `W1 SEP` | **W4 AUG** W1 SEP | ① |
| Hồ sơ HV / Ngăn xếp lịch MT — chip MT (`OMt`) | `W1 SEP` | **W4 AUG** W1 SEP; câu đọc "tuần gốc W4 AUG, bù W1 SEP" | ① |
| Báo vắng / dấu "-" / gỡ dấu, Quay lại học, dịch lịch nghỉ | Đổi tuần | Đổi tuần, **giữ gốc** | Chỉ vắng / nghỉ giữ gốc |
| Bấm dời, kéo, Kế hoạch Test, đặt tuần, thi lại, nhập sớm / muộn, đổi mốc lớp, máy tính lại lịch | Đổi tuần | Đổi tuần **và** gốc (không hiện gì thêm) | Kế hoạch mới |

Không mất thao tác nào. Không thêm nút / bước. Không còn "→", "dời →" hay gạch tuần cũ ở các chỗ trên.

## Tốc độ + compute

Không thêm câu SQL ở đường nào: tuần gốc lấy bằng `LEFT JOIN report_periods` (khoá chính) trong câu đang có — `ATTEMPT_SELECT` (panel MT), `luoiFT`
(Kế hoạch Test FT), `lichMtLoTrinh` (Ngăn xếp / hồ sơ), câu lượt của hồ sơ HV. Tuần vắng của chip lấy từ câu lịch sử vắng đã có trong `luoiFT` (giờ gom cả
chuỗi thay vì chỉ lần cuối, +0 câu). Lớp thường không cần cột gốc (tuần vắng = tuần của dấu "-", câu đã có). `/my-work`, panel Công việc không đụng.

## [XM]

1. **Lịch Test tuần** (và lưới nhập điểm, việc Nhập điểm / Chấm): không sửa. Màn lọc theo tuần đang xem, ô chỉ có tuần đó; đã ghi chữ "vắng W…" (không mũi tên,
   không gạch). Muốn hiện "gốc W4 AUG" cạnh tên em thì PR sau (đụng câu `/my-work` → cần đo compute). Đã có ở Việc để sau (XM-4 12/12).
2. "Mock Test gần nhất · MT2 · W3 AUG" (đầu hồ sơ HV): giữ tuần đang xếp (dòng tóm tắt).
3. Ô chọn đợt (thẻ `<select>`) không in đậm được → chữ một dòng `W4 AUG · bù W1 SEP`.
4. Ca 9: ô có "Quá hạn chấm" thì chữ "đã huỷ · vắng 2 lần" vào `title` như main (luật ô hiện một trạng thái).

## Phép kiểm

`server/src/tests/prN204TuanGoc.tests.ts` — N204-1 trigger tạo lượt · N204-2 đổi tuần không nguồn → gốc theo · N204-3 vắng / nghỉ giữ gốc, xếp lại sau đó → gốc theo ·
N204-4 điền ngược (vắng, xếp tay sau vắng, vắng + nghỉ liền chuỗi, đổi mốc) · N204-5 hiển thị gốc + bù · N204-7 ô Kế hoạch Test ca 1, 3, 5–9.
`prLtGon.tests.ts` N204-6 — đổi mốc Final: gốc ở mốc cũ → mốc mới.

## Bấm thử (Playwright tự viết, DB demo seed mới + dựng ca 7, 8, vai Quản trị, 1440 + 375, phông Be Vietnam Pro đã tải)

Kế hoạch Test MB FT 101: 11 chip vắng, 4 dòng bù, 0 mũi tên ở cả hai bề ngang. Panel MT 138, hồ sơ HV 52. Không lỗi trang.
Ảnh: `a2b-ke-hoach-{1440,375}.png` (cả màn), `a2b-ca{5,6,7,8,9}-{1440,375}.png`, `a2b-panel-mt-{1440,375}.png`, `a2b-ho-so-{1440,375}.png`.
