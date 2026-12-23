# Bàn giao 18a · Tuần thi thật của từng kỹ năng (N383)

Nhánh `claude/dot-18a-tuan-thi-that-2ada4f`, nền `0f1c0caa9`. Chưa push, chưa có PR; 18c gộp sau khi PTA rà. Kế hoạch: `ke-hoach.md`, phần 18a. Không migrate, không chữ giao diện mới (nên không có `shared/i18n/en/dot18a.ts`).

## Đã làm

| Việc | Commit | Kết quả |
|---|---|---|
| 1 | `712116c67` | Phiếu điểm MT và ô chọn lượt chỉ in tuần thi; API phiếu điểm, danh sách lượt, hồ sơ HV không gửi tuần gốc nữa; hồ sơ HV gửi thêm `tuanKyNang` |
| 2 | `86dd5390c` | Case, PA, "Từ đã ghi", Báo cáo PH in tuần của đúng kỹ năng, qua một mảnh SQL chung `tuanKnSql` (`fasttrack/mt0.ts`) |

`tuanKyNang` (cho hồ sơ HV mới): `{ listening: '2026-10-19', … }`, chỉ kỹ năng có thi, chưa huỷ, khác tuần của lượt; cùng tuần hết thì `{}`.

## Cần chủ SP quyết

1. **Báo cáo PH, điểm gốc: lọc theo tuần nào?** Tuần IN đã đúng kỹ năng. Việc chọn lượt nào vào báo cáo tháng vẫn theo tuần của lượt, vì kế hoạch chỉ cho đổi tuần in. Kỹ năng thi tháng 10 của một lượt xếp tháng 11 vì thế vẫn tính vào tháng 11. Khuyến nghị: một đợt sau lọc theo tuần thi của kỹ năng.

## Còn sót, ngoài cột "Được sửa" của 18a

1. `server/src/phanTich/viecDaXong.ts:100`: Case ở tab Đã xong còn in tuần của lượt, nên có thể khác tuần của chính Case đó lúc còn đang làm. Sửa một dòng: thay câu con bằng `tuanKnSql('a.id', 'sc.topic', …)`. Khuyến nghị 18c làm luôn.
2. `web/src/modules/fasttrack/LuotThuongPage.tsx:414`: phiếu điểm Progress / Final của lớp thường còn in tuần gốc đậm cạnh tuần bù. N383 nói về MT, còn N204 đã sửa thì ghi tuần gốc chỉ ở Kế hoạch Test và bảng Lịch MT. Khuyến nghị bỏ như phiếu MT.

## Lệch kế hoạch

- Bảng từng tệp để ở đây, không để `khop-khac.md` (theo đề bài).
- `students/profile.ts` bỏ hẳn trường `goc`. `StudentDetailPage.tsx` không sửa: thiếu `goc` thì nó tự chỉ in tuần thi.
- Phiếu điểm giữ dòng phụ "vắng lần n" dưới tuần thi và chữ hiện khi rê chuột (ai dời, lý do). Dòng "Lịch" ở đầu phiếu bỏ, vì chỉ có để in tuần gốc.
- `tuTuan`, `doiTu`, `vangCu` ở phiếu điểm giữ: đó là tuần vắng của chính kỹ năng, không phải tuần gốc của lượt.
- `OMt.tsx`, `shared/domain/oMt.ts` không sửa: chỉ dùng cho Kế hoạch Test và bảng Lịch MT.

## Bảng từng tệp (Việc 2)

| Tệp | In tuần của một kỹ năng? | Làm gì |
|---|---|---|
| `worklist/mywork.ts` · `COT_CASE`, `cauPaGhiKetQua` | Có, việc Case và Kết quả PA | Đổi, theo `sos_cases.topic` |
| `worklist/mywork.ts` · các câu còn lại nối tuần | Việc của cả lượt, hoặc đã theo kỹ năng | Giữ |
| `cases/cases.ts` · `NAP_CASE.dot` | Có, chân thẻ Case | Đổi |
| `cases/cases.ts` · `LUOT_CASE_SQL` | Có, dòng Lượt ở panel Case | Đổi |
| `cases/cases.ts` · điểm ở bảng kỹ năng (`bandWeek`) | Có; kế hoạch chưa kể | Đổi, theo kỹ năng của điểm |
| `classes/chuDaGhi.ts` · `nx-mt` | Có, "Từ đã ghi" | Đổi |
| `classes/baoCaoPh.ts` · `diemGoc` | Có | Đổi tuần in; lọc, sắp theo lượt giữ |
| `fasttrack/attempts.ts` · `TUAN_S_SQL` | Có, Speaking | Gọi lại mảnh chung, kết quả như cũ |
| `worklist/highlights.ts`, `worklist/danhGia.ts`, `worklist/diemDong.ts`, `students/standing.ts` | Không, của cả lượt | Giữ |
| `worklist/metrics.ts`, `phanTich/giaoVien.ts`, `phanTich/soNghiaVu.ts` | Đã theo kỹ năng | Giữ |
| `phanTich/tongHop.ts` | Không, gom theo kỳ | Giữ |
| `cases/boTro.ts`, `cases/sosAuto.ts`, `cham/canCham.ts`, `cham/diemTheoLuot.ts` | Không in, chỉ tính / đếm | Giữ |
| `classes/classes.ts`, `hocVienLop.ts`, `lichThi.ts`, `phanTichLop.ts`, `schedule.ts`, `transition.ts` | Không, của lượt; lớp thường đã có tuần từng môn | Giữ |
| `duyet/loaiYeuCau.ts`, `fasttrack/doiLoTrinh.ts`, `overallLuot.ts`, `mt0.ts` (phần cũ) | Không, của lượt | Giữ |
| `loTrinh/banChup.ts`, `students/hanhTrinh.ts`, `students.ts` | Không, của lượt | Giữ |
| `normal/regular.ts` | Đã theo kỹ năng | Giữ |
| Chuông có mã tuần (`skillSchedule.ts`, `regular.ts`) | Có, đã in tuần mới của kỹ năng vừa dời | Giữ, khoá chống trùng không đổi |
| `keHoach/keHoachTest.ts`, `TuanGoc`, `tuanGocBu`, `tuanGocLich` | Nơi xếp lịch | Giữ tuần gốc |

## So Công việc trước / sau

Bản chép của `mig.sqlite`, cùng một bản nền cho cả hai lượt chụp. Tám lượt mở (hai GVCN, GV bộ môn, Head, GĐCN, QT; cả "Tất cả"): số dòng, khoá việc (kể cả việc con trong dòng gộp), thứ tự và số đếm từng tab đều bằng nhau. Khác duy nhất là `tuanThi` của việc Case / PA.

`tuanThi` có nằm trong khoá ĐẾM của dòng gộp (`khoaDemCu`, `shared/domain/gopViec.ts`), nên số trên tab về lý thuyết đổi được khi một dòng gộp có Case của hai kỹ năng khác tuần. Trên bản chép, số đếm không đổi ở tab nào.

Cột ms: bản cũ và bản mới chạy liền nhau trong cùng một lần đo.

| `/my-work` | Câu SQL trước / sau | Dòng đọc trước / sau | ms trước / sau |
|---|---|---|---|
| GVCN (lớp 48) | 53 / 53 | 2.399 / 2.399 | 129 / 155 |
| GVCN (lớp 69) | 48 / 48 | 674 / 674 | 62 / 53 |
| Head | 58 / 58 | 1.569 / 1.569 | 108 / 104 |
| Head · Tất cả | 73 / 73 | 10.350 / 10.350 | 471 / 466 |
| QT | 45 / 45 | 1.912 / 1.912 | 106 / 99 |
| QT · Tất cả | 73 / 73 | 14.263 / 14.263 | 460–829 / 490–1.166 |

Máy đang bận nên ms dao động mạnh, nhất là QT · Tất cả: 6 lần bản cũ (636, 577, 722, 829, 546, 460), 6 lần bản mới (1.166, 633, 624, 763, 807, 490). Trung vị 607 và 698 ms, chưa tách được khỏi nhiễu. Riêng câu đọc 1.139 Case đang mở, đo 15 lần: 26,5 → 31,2 ms, tức thêm khoảng 5 ms. Câu con đi chỉ mục `(attempt_id, skill)`.

Panel Case, bảng kỹ năng, hồ sơ HV, "Từ đã ghi", Báo cáo PH: số câu và số dòng đọc cũng bằng nhau trước / sau.

## Phép kiểm

- `prDot18a.tests.ts`: 9 ca. Bảy ca đỏ trước khi sửa code; 18a-4 (nơi xếp lịch còn tuần gốc) và 18a-9 (kỹ năng không có tuần, Case không gắn lượt) là ca giữ hành vi cũ, xanh từ đầu. Chạy riêng tệp: 379/379.
- Phép kiểm cũ: 176 tệp có đọc các chỗ vừa đổi, 0 ca hỏng, không xoá hay sửa ca nào. 128 tệp chạy trọn trong 10 lô, mã thoát 0. 48 tệp còn lại đạt trong hai lượt bị cắt ở mốc 5 phút; chúng đã xong trước lúc cắt.
- `npm run build:server` và kiểu web: đạt. Chín script `kiem-*` nhẹ của `npm run check`: đạt.
- Chưa chạy `npm run check` đầy đủ (theo đề bài).
- Máy kiểm `thiet-ke` trên `MockDetailPage.tsx`: 2 "phải sửa", 3 "nên xem", giống hệt bản nền, không mục nào do 18a. Hai mục: thiếu viền focus trong tệp (máy báo nhầm, viền đặt chung ở CSS toàn app) và dòng kỹ năng là `div` bấm được (có từ trước).

## Câu hỏi logic (K19)

| Mã | Trả lời | Phép kiểm |
|---|---|---|
| A1 | Việc Case vẫn gắn HV, lượt, Case như cũ; chỉ tuần in lấy theo kỹ năng của Case | 18a-5 |
| A2 | Không đổi ai làm, ai theo dõi | So khoá việc |
| A4 | Không sinh thêm bản nào: khoá việc và khoá chuông giữ công thức | So khoá việc |
| D1 | Công việc, panel Case, thẻ Case, hồ sơ HV ra cùng một tuần. Tab Đã xong còn lệch (mục Còn sót 1) | 18a-5, 18a-7 |
| D5, E1, E5, G3 | Không đụng ghi dữ liệu, Hoàn tác hay sự kiện HV | Không đổi đường ghi nào |
| F1, F3 | Không thêm chặn, không đổi quyền; hai API chỉ bớt trường tuần gốc | Phép kiểm cũ về quyền |
| U5 | Bỏ dòng "Lịch"; kỹ năng cùng tuần không thêm chú thích | 18a-2, 18a-3 |
| U12 | Tuần gốc ở phiếu điểm là phần thừa, đã bỏ; ai cần thì xem Kế hoạch Test, bảng Lịch MT | 18a-1, 18a-4 |
| U17, U22 | Ít chữ hơn trước; tuần thi là chữ đậm sáng ở mọi dòng | Ảnh phiếu điểm |

## Để bấm thử cuối

1. GVCN mở phiếu điểm MT của HV có kỹ năng thi bù: mỗi dòng một tuần, có "vắng lần n", không còn hai tuần cạnh nhau. Ô chọn lượt chỉ một tuần mỗi lượt.
2. GVCN mở Case Writing và Case Speaking của lượt có hai tuần thi khác nhau: dòng ở Công việc, panel Case, thẻ ở hồ sơ HV cùng ghi tuần của kỹ năng đó.
3. GV bộ môn ghi Kết quả PA của Case đó: tuần trên dòng đúng kỹ năng.
4. GVCN viết Báo cáo PH, mở "Từ đã ghi": nhận xét MT ghi tuần của kỹ năng đang viết.
5. Head mở Kế hoạch Test, hồ sơ HV bảng Lịch MT: vẫn thấy tuần gốc đậm cạnh tuần bù.

## Ảnh

1440, dữ liệu bản chép nên có tên HV: chỉ để ở máy, không commit. Thư mục `C:/Users/Admin/AppData/Local/Temp/claude/s/165346206136/scratchpad/anh/`

- `phieu-diem-110-dark.png`, `phieu-diem-110-light.png`: L, R thi W3 NOV (vắng lần 1); W, S thi W2 NOV.
- `phieu-diem-288-dark.png`, `phieu-diem-288-light.png`: L, R, W thi W2 DEC (vắng lần 1); S thi W1 DEC.
- `ho-so-hv-dark.png`: hồ sơ HV hiện nay, bảng Mock Test chỉ còn tuần thi.
