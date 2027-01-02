# Bàn giao 91a · Cột chia theo chữ thật (N628)

Nhánh `claude/dot-91a-60e44c`, cắt từ `671d78fda`. Chưa push, chưa mở PR, chưa chạy `npm run check` đầy đủ: 91b gộp nhánh này rồi làm. Không migrate, không đổi máy chủ, không thêm request hay câu SQL, không đổi quyền, thứ tự cột, thao tác.

## Số đo (`scripts/do-thang-cot.mjs mo-`, năm vai, 1280 · 1440 · 1536 · 1650 · 1920, chưa mở và có mở khung việc, cột mục rộng và thu)

| | Tên người bị cắt | Cột bị bóp cạnh cột thừa > 24 px | Cột nhảy > 8 px khi mở nhóm |
|---|---|---|---|
| Trước | 574 | 174 | 0 |
| Sau | 0 | 0 | 0 |

Hai cột đầu đếm theo (bề ngang × màn × chữ), nên một tên cắt ở hai bề ngang là hai lỗi. Đo trên bản chép `len-ban-270101.sqlite`.

## Từng mục

| Mục | Có thật không | Đã sửa gì |
|---|---|---|
| 1. Danh sách Công việc, Đang theo dõi, Yêu cầu của tôi, Lưu trữ | Có | Một khuôn cột cho mọi danh sách: Lớp, Phụ trách, Hạn vừa đúng chữ dài nhất đang hiện; HV đủ tên và nhãn; Việc lấy phần còn lại. Gỡ bảy khuôn cột cũ (168 px, 124 px, `:has(.sos-dem…)`, `co-ben`, `cvA-yc`). Sàn cột nằm ở dòng đầu cột, mở nhóm cột không nhảy |
| như trên, danh sách hẹp 641 đến 899 px | Có | Người phụ trách rút hai chữ, nhãn Khẩn xuống dưới ngày, tên việc thiếu chỗ thì xuống dòng hai (hàng vẫn 44 px) |
| như trên, hai tầng (1280, 1440 mở khung việc) | Có, chưa có trong kế hoạch | Cột Lớp rộng theo lớp dài nhất (dòng hai mã lớp kéo cột lên hơn 140 px) làm mất số cạnh nhãn S: cố định 88 / 96 px. Mọi bề ngang: việc hai lớp thì mỗi mã một dòng (hàng vẫn 44 px), không đẩy cột |
| Viết Báo cáo PH, danh sách HV | Có | Tên một hàng riêng, đủ chữ; "Thiếu nhận xét", ✓ xuống hàng hai cạnh ngày sinh |
| Trao đổi với PH nhiều HV | Cột Kết quả thừa: có. Tên bị cắt: không thấy trên dữ liệu đang có (tên dài nhất 130 px, cột 160 px) | Cột tên vừa đúng tên dài nhất, thẳng cột qua mọi dòng |
| Hồ sơ HV, hộp Phương án | Có | Người, trạng thái, hạn vừa đúng chữ |
| Hồ sơ lớp, cột Công việc | Có | Tên HV đủ chữ, người phụ trách rút hai chữ (đủ tên ở title). Chỉ sửa CSS, `CotViecLop.tsx` không đổi |
| Phân tích, Sắp thi · SOS | TVV bị cắt: có. Lớp bị cắt: không | TVV ghi tên hai chữ như bảng lớp. Cột SOS không thừa bao nhiêu (5 ô kỹ năng), giữ nguyên |
| Tổng quan Admin, Điểm chưa đủ | Có: mất ô kỹ năng và số bài | Cột Người 260 → 324, lấy của cột Lớp |
| Hồ sơ GV, bảng Lớp | Có ở 1280 | Cột GVCN 128 → 180, ba cột số vẫn bằng nhau |
| Hồ sơ lớp, Mock Test | Có; thêm một chỗ: "Dưới kỳ vọng · KCK" bị cắt ở 1280 và 1440 | "3/4 kỹ năng" một dòng; W 162 → 119, Overall 72 → 92, Kết quả 112 → 135, tổng vẫn 918 |
| Dải Sắp chuyển | Có ở 1280: "W1 JAN 2027" bị cắt năm | Tuần 96 → 110, Từ / Sang 160 → 146 |
| Cột "TVV của nhóm" (`.nhom-cot`) | Có ở 1280 | Tên dài xuống dòng, không "…" |
| Phân tích lớp (`.knl-ds`) | Không có thật ở 1280 đến 1920 | Không sửa |
| Bảng Vi phạm trong khung việc (`.vp-ds`), chưa có trong kế hoạch | Có: "Người ghi" 144 px cứng | Vừa đúng tên |

`VietBc.tsx`, `BaNhom.tsx`, `CotViecLop.tsx`, `PhanTichLopTab.tsx` không phải sửa: đủ bằng `index.css`.

## Cho 91b (tệp của 91b, 91a không sửa)
`TabBaoCaoPh.tsx` dòng 477, dải kỹ năng trên đầu Báo cáo PH: tên người viết vẫn bị cắt và sát số "0/11" ở 1280 đến 1650. Khi không đổi được người, ghi tên bằng `tenGon` như các danh sách khác (title đã có đủ tên). Ô đổi được người (`ONguoiViet`) cũng nên rút.

## Máy đo
- `do-thang-cot.mjs` thêm ba loại lỗi: tên người bị cắt (kể cả có `title`), cột bị cắt khi cột khác cùng bảng thừa hơn 24 px ở mọi hàng, cột nhảy khi mở nhóm; thêm năm cảnh `mo-*` có mở khung việc. Hai loại đầu cũng chạy ở mọi màn cũ của máy đo.
- Chạy trên bản chép thật: đặt `MO_HEAD`, `MO_GDCN`, `MO_GV`, `MO_TVV`, `MO_ADMIN` là số tài khoản thử. Khoảng 70 giây.
- Cột có sàn khai bằng `min-width` ở ô đầu cột thì phần sàn không tính là thừa.

## Kiểm
- Máy đo `mo-` sau lần sửa CSS cuối: 0 lỗi. `cv-qt` ở 1440 còn một dòng "cột lệch": dòng "Thiếu 4/12 lớp" cố ý chiếm hai ô (N551), bản cũ cũng báo y như vậy.
- `tsc` web đạt. `kiem-` esbuild, hook, band, ten-hv, chu-em, trao-doi-ph, css, hop-neo, khuon-panel, quy-uoc `--chat`: đạt.
- 97 tệp phép kiểm có nhắc tới các tệp vừa sửa: 2.168 phép đạt, 0 đỏ.
- `prDot16b.tests.ts` D16b-5 (ngoài bảng 91a, PTA Plan đã đồng ý): trước dò chữ của khuôn cột cũ, nay dò sàn cột Lớp từ 88 px, trần ô Lớp không quá sàn, hai tầng một bề rộng cố định. Nới trần hoặc quay về CSS cũ thì đỏ.
- `do-thang-cot.mjs` không báo "xuống dòng" cho ô Lớp ghi nhiều mã (cố ý, xem D16b-5).
- `kiem.mjs --tu 1280 --bo 63,19`: các chỗ máy báo trong `index.css` đều có từ trước, so hai bản không thêm chỗ nào. Ở tệp `.tsx` cũng không có chỗ nào thuộc dòng vừa sửa.
- Chưa chạy: `npm run check` đầy đủ, `/ponytail-review` (91b làm trước khi mở PR).

## Cột có xê dịch khi việc đã xong tải về không (D16b-5)
Đo mép trái của Lớp, HV, Việc, Phụ trách, Hạn trước và sau khi 20 việc đã xong tải về. Sáu vai, 1280 · 1440 · 1650, chưa mở và đang mở khung việc: 36 ca mỗi lượt.

| Lượt | Lệch lớn nhất |
|---|---|
| Dữ liệu đang có | 0,0 px |
| Ép mọi việc đã xong thành mã dài nhất "CP ONTHI 02", xem Tất cả người | 0,0 px |
| Ép thành hai mã "CP ONTHI 01, CP ONTHI 02", xem Tất cả người | 0,0 px |

- Trước khi chốt, ca ép hai mã lệch 62 px ở danh sách rộng và 8 px ở hai tầng: đã bỏ luật giãn cột Lớp.
- Cả ô Lớp của mã dài nhất là 84,0 px (ô không có lề riêng), sàn 88. Lề 16 px nằm ở dòng nên cột ra 104 px. Sàn cũ 99 gồm cả lề, tức chỉ 83 px cho chữ.
- Sàn 88 không làm tên HV hay tên việc bị cắt ở 1280: máy đo `mo-` vẫn 0 lỗi.

## Để bấm thử cuối
- Head, GĐCN ở màn khoảng 1650 và 1920: mở một việc trong nhóm Phương án, tên HV đủ hai chữ, không cột nào trống một nửa; mở rồi gập nhóm, cột đứng yên.
- Lead TVV ở 1280, xem "Tất cả": tên việc dài xuống dòng hai, hàng không cao thêm.
- TVV mở việc Trao đổi với PH · Chuyển lớp nhiều HV: bấm dòng HV mở / gập, tick chọn, dấu và mũi thẳng cột.
- GV viết Báo cáo PH: bài viết dở có "Thiếu nhận xét" ở hàng hai, tên đủ chữ.
- Hồ sơ lớp › Mock Test ở 1280: "3/4 kỹ năng" một dòng, bảng không cuộn ngang.
