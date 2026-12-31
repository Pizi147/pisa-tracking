# Bàn giao Đợt 71m · nhóm 21 (Quản trị và Phân tích) và nhóm 22 (hạn N480 ①, mức SOS)

Nhánh `claude/dot-71m-quan-tri`, **xếp chồng trên 71d** (tách từ `d3c8347d7`): gộp 71d trước. Chưa mở PR, chưa `npm run check` đầy đủ.

## Đã sửa
Ca kiểm ở `server/src/tests/prDot71m.tests.ts` (dữ liệu tên giả; phần web chạy component thật trên DOM giả).

| Lỗi | Sửa | Ca |
|---|---|---|
| K10-L04 đang gõ, bấm sang chỗ khác là mất | Móc chung `useGacSua.tsx`: đã đổi mà bấm ô khác, mục khác, đổi danh sách, đổi tab, rời màn, Đóng thì hỏi "Chưa lưu thay đổi" (Ở lại · Bỏ thay đổi). Chưa đổi thì đi thẳng | 71m-8, 9, 10, 12 |
| K10-L05 gạt công tắc quyền rồi đổi tab | Cùng móc: rời tab, rời màn thì hỏi. Đổi vai trong khung vẫn giữ công tắc như cũ | 71m-13 |
| K10-L06 thẻ Quá hạn | "Quá hạn · gồm việc cũ", dòng nhỏ "n người · n việc từ trước khoảng này". Cách đếm giữ nguyên | 71m-6, 15 |
| K10-L07 thẻ Giáo viên khi tìm một GV | Thẻ cộng từ danh sách đang hiện, ẩn "+ n bài S chéo chung"; panel Chưa làm mở từ thẻ cũng chỉ GV đó. Excel giữ đủ mọi GV và hàng Tổng | 71m-16 |
| K10-L08 Ý thức so kỳ trước | Toàn bộ: không so (thẻ bỏ dòng so, cột ghi "—"). Kỳ đang chạy: so cùng số ngày đã qua | 71m-4 |
| K10-L09 Đã xoá › Việc | Quản trị cũng xét quyền từng việc: việc tự giao của người khác không hiện; số tab đếm cùng phép | 71m-5 |
| K10-L10 đang sửa mà đổi thứ tự | Nhớ mục đang sửa bằng mã | 71m-11 |
| K10-L11 màn 1280 nút Xuất Excel tràn | Tràn 23 px ở Bảng vận hành. Hai ô tuần còn 130 px ở bề ngang 1280–1439 (từ 1440 vẫn 148). Thứ tự ô giữ nguyên | ảnh 1280 |
| K10-L14 gõ thẳng tab không có quyền | Quản trị và Phân tích cùng một câu "Không xem được tab này — đang mở {tab}" | 71m-14 |
| K10-L15 quyền cấp riêng Phân công GV | Mô tả thêm "sửa kỹ năng giáo viên". Không đổi quyền | 71m-7 |
| K10-L12 hạn Mô tả / Xác nhận | Chủ nhật của tuần mở tuyến, tối thiểu 4 ngày, mọi mức; việc đang mở giữ hạn cũ; ẩn dòng ở Hạn mặc định; đổi chữ hướng dẫn, quy chế, Mốc SOS | 71m-1, 2 |
| L2-L07 dòng việc SOS 2, Mô tả SOS 3 | Nhập / sửa điểm thì tín hiệu còn hiệu lực của lượt theo mức mới | 71m-3 |
| Chữ nút (71d thấy thêm) | "Tìm ở mọi chi nhánh" | `prDot24b` |

## 71n · Thêm HV dán bảng không có dòng tiêu đề (PTA thêm, commit riêng)
**Gốc:** không tiêu đề thì cột được gán theo VỊ TRÍ của mẫu chung (`Overall L R W S Target …`, W1 · W2 nằm cuối). Bảng `L R W1 W2 S` vào thành W1 → W, W2 → S, S → Target; band vẫn hợp lệ nên dòng "Sẵn sàng". Số cột và kiểu giá trị trùng hệt mẫu chung, máy không suy chắc được.

| Tình huống | Bây giờ |
|---|---|
| Không tiêu đề, vùng dán có điểm | Mọi dòng có ô ngoài Họ tên · Ngày sinh · Email đều không "sẵn sàng", không được thêm. Câu của dòng: "Chưa chắc cột điểm. Đang đọc: Overall 6 · L 6 · R 5.5 · W 5 · S 6 · Target 6.5" (không ô nào đọc được: "Chưa đọc được ô điểm nào") |
| Người nhập soát | Sửa một ô điểm / Target của dòng · bấm "Đúng thứ tự cột" (cả lưới) · dán lại kèm tiêu đề (dòng chưa chắc của cùng HV được thay) |
| Không có điểm nào | Sẵn sàng như trước |
| Lần dán sau không tiêu đề, đủ số cột và đúng kiểu với lần có tiêu đề | Đọc theo cột lần đó, **vẫn hỏi** (một lần "Đúng thứ tự cột"): "Đã đọc theo cột của lần dán trước: …", kèm "Theo mẫu chung" |

- Tệp: `shared/domain/nhapHocVien.ts`, `server/src/classes/intake.ts`, `server/src/routes/index.ts` (một dòng), `IntakePanel.tsx`, `shared/i18n/en/dot71n.ts`. Không đổi bố cục, không migrate, không thêm request.
- Phép kiểm `prDot71n.tests.ts`: 71n-1 (10 kiểu dán, đỏ trước), 3, 5 đỏ trước; 71n-2, 71n-4 giữ hành vi cũ.
- **PTA xem lại:** thêm một nút ngoài hai đường đề bài nêu ("Đúng thứ tự cột"), vì người dùng đúng mẫu chung mà chỉ được "sửa ô hoặc dán lại" thì không có ô nào để sửa. Bỏ nút là bỏ một đoạn trong `IntakePanel.tsx`.
- Cái giá: ai vẫn dán theo mẫu chung không tiêu đề nay phải bấm thêm một lần.
- Bấm thử cuối: dán 2 dòng không tiêu đề có điểm → cả hai "1 lỗi" → "Đúng thứ tự cột" → "Sẵn sàng".

### Sửa sau rà mã 71n (commit "Đợt 71n: sửa sau rà mã", nằm trên nhánh 75d)
- P2-1: xét cả vùng dán — điểm rơi vào Target, "Đã thi tới MT" hay cột Overall mà lớp thường bỏ đều bị giữ lại. Ca 71n-6.
- P2-2: dán lại kèm tiêu đề thay dòng chưa chắc **theo tên** (một đổi một); hai ngày sinh hoặc email đều đọc được mà khác nhau thì giữ cả hai. Ca 71n-7.
- P2-3, P3-1: đọc theo cột lần trước vẫn giữ cờ; có "Theo mẫu chung"; dòng thiếu ô cuối, ô điểm sai không còn đẩy cả lần dán về mẫu chung. Ca 71n-3, 5 (hàm đọc thật).
- P3-2 (tab còn bản web cũ): không sửa, theo PTA.
- Kẽ hở "một dòng chỉ có ô S / Target" đã đóng ở lần sau.

### Sửa sau rà lần hai (commit "Đợt 71n, 75d: sửa sau rà lần hai")
- **Tính theo cả lần dán** (thay P2-1): không tiêu đề mà có ô ngoài Tên · Ngày sinh · Email thì mọi dòng chưa chắc, kể cả HV để trống điểm. Ca 71n-2, 6, 8.
- **Thay dòng** (thay P2-2): bảng có tiêu đề thay dòng của mọi lần dán chưa chắc, một đổi một theo tên trong từng lần. Ô gõ tay mà bảng mới không có thì giữ. "Đã thay n dòng · Hoàn tác" trên lưới; Hoàn tác trả dòng cũ, giữ dòng mới. Ca 71n-11, 12, 13.
- Ô ngày sinh "12/5", email gõ sai không còn làm cả lần dán lệch (ca 71n-9); câu "Đang đọc" tiếng Anh (ca 71n-10).

### Sửa sau rà lần ba (commit "Đợt 71n: sửa sau rà lần ba")
- A: ô Ngày sinh / Email là một con số thì cả lần dán cũng chưa chắc (ca 71n-14, 14b).
- B: ghép một-một theo tên trên toàn lưới, dòng giống nhất trước; thay thêm bản ở lần dán khác chỉ khi nội dung dán giống hệt; cùng tên khác nội dung thì không chép ô gõ tay (ca 71n-15).
- C: "Đúng thứ tự cột" chỉ gỡ lần dán chưa chắc gần nhất, ghi "Dòng n:" khi không phải lần dán đang tả ở dòng trên (ca 71n-16). D: đổi lớp bỏ "Hoàn tác" (71n-17). E: Hoàn tác bỏ dòng mới đã thế chỗ mà chưa ai sửa (71n-13, 18).
- Đổi ở E so với lần hai: hai HV khác nhau trùng tên (một ở lần dán cũ, một ở bảng mới) thì Hoàn tác bỏ người mới; bấm "Đúng thứ tự cột" trước rồi dán thì giữ được cả hai.
- 35 tệp liên quan: 1315 đạt, 0 lỗi; sau khi rút câu "Dòng n:" chạy lại 5 tệp: 465 đạt. `tsc`, 9 `scripts/kiem-*`, `kiem.mjs` (0 phải sửa) đạt. Ảnh `71n-hai-lan-1440-sau.png` chụp trước khi rút câu.
- Còn: lần dán đã bấm "Đúng thứ tự cột" không bị thay (dán lại thì nối thêm); đổi cách đọc của chính một lần dán vẫn đọc lại từ đầu, mất ô đã sửa ở lần đó (như trước). Ô TVV chọn tay đi cùng đường giữ ô nhưng chưa có ca riêng.

## Tệp ngoài dòng "Tệp" của kế hoạch
Không tệp nào nằm trong danh sách cấm.
- `server/src/cases/hanChuyenLop.ts`: một dòng, để hạn Nhận Case giữ cách tính cũ (`hanNhanCase`).
- `web/src/modules/platform/CauHinhCaseSos.tsx`: đổi danh sách / loại lớp cũng hỏi.
- `web/src/modules/phanTich/PanelChuaLam.tsx`: lọc theo GV đang tìm.
- `web/src/modules/platform/useGacSua.tsx` (mới), `shared/domain/{phanTich,vanHanh,quyCheCase}.ts`, `shared/huongDan/gv.ts`, `StudentsPage.tsx`, các tệp `shared/i18n`.

## Câu cần PTA quyết
- **Hạn Nhận Case** (đổi người phụ trách, `hanChuyenLop.ts`): PTA chốt GIỮ 5 ngày, SOS 3 / gấp 3 ngày tới khi chủ SP trả lời (đề xuất vẫn là theo luật Chủ nhật tối thiểu 4 ngày, đổi một dòng và câu ở thẻ Hướng dẫn "nhận Case").
- Dòng "Xác nhận Case" đã ẩn theo kế hoạch, nên số 5 / 3 của hạn Nhận Case không còn chỗ sửa trên màn.
- `server/src/worklist/mywork.ts:349` còn chữ hạn cũ (thư mục cấm): giao 71f như kế hoạch.

## Sửa sau rà mã (PTA)
- P2-1: đang sửa tên nhóm, đổi Fast Track ↔ Lớp thường rồi Bỏ, ô sửa còn mở với chữ cũ → `BangNguyenNhan` dựng lại theo loại lớp. Ca 71m-10b (đỏ trước).
- P2-2: thẻ Hướng dẫn "nhận Case" trả về 5 / 3 ngày, đúng số máy đang tính (mã chèn `{han:xac_nhan_case}`).

## Câu K19
| Mã | Trả lời | Phép kiểm |
|---|---|---|
| E5 [M] | Hoàn tác điểm thì mức SOS ở tín hiệu về theo | 71m-3 |
| F3 [M] | Chỉ bớt: Đã xoá không hiện việc người đó vốn không khôi phục được; máy chủ vẫn chặn như cũ | 71m-5 |
| H1 [M] | Số tab Đã xoá = số dòng; thẻ GV = hàng đang hiện; mức SOS dòng việc = Mô tả | 71m-5, 16, 3 |
| H2 [B] | Số Chưa làm của thẻ mở đúng danh sách đó | 71m-16 |

Không migrate, không tính lại hạn đã ghi vào Case. Mức SOS đã lệch sẵn trong dữ liệu chỉ tự đúng khi lượt đó được lưu điểm lần sau.
Hạn dài hơn nên số Quá hạn sẽ giảm, không phải lỗi.

**Tốc độ + compute:** không thêm request. Lưu điểm MT có kỹ năng dưới kỳ vọng: thêm 1 câu UPDATE theo chỉ mục `idx_signal_attempt`, chỉ ghi dòng khác mức. Đã xoá của Quản trị: danh sách xét quyền thêm cho mục Việc (≤ 300); số trên tab vẫn một câu, đọc thêm nội dung của mục Việc để xét quyền.

**Chú thích `ponytail:`:** không có mới.

## Để bấm thử cuối
1. **Admin, Hạn mặc định:** đổi một số chưa lưu, bấm hạn khác rồi bấm tab khác: cả hai đều hỏi; Ở lại giữ số.
2. **Admin, Case & SOS:** đang sửa tên một nhóm, dời nhóm khác qua rồi Lưu: đúng nhóm đang sửa đổi tên. Đang tick việc ở Mốc SOS, đổi sang Phương án: hỏi.
3. **Admin, Quyền theo vai:** gạt công tắc, bấm tab Đã xoá: hỏi.
4. **Head, Phân tích › Giáo viên:** tìm một GV, bốn thẻ khớp hàng GV đó.
5. **GVCN:** chọn Case SOS giữa tuần, hạn Mô tả là Chủ nhật; chọn từ thứ Năm thì đúng 4 ngày.

## Kết quả chạy
- 16 ca `71m-*` đỏ trước khi sửa, xanh sau.
- 150 tệp phép kiểm liên quan (chạy từng nhóm, `PISA_NHOM=1/9`): xanh. Chưa `npm run check` đầy đủ.
- Phép kiểm cũ đổi theo luật hạn mới và câu đếm Đã xoá: `prHan` (HAN1, 3, 4, 5), `prSos`, `prOv12c`, `prDot35Han` (D35c-19), `thanhPhanChung` (GD-16).
- Câu hạn trong Hướng dẫn dùng mã chèn sẵn có `{hang:cn_4}` ("Chủ nhật, tối thiểu 4 ngày"), không gõ tay (HD-HAN, HD-DAI).
- `tsc` web, `build:server`, 9 `scripts/kiem-*`: đạt. `kiem.mjs --tu 1280 --bo 63,19` trên các `.tsx` đã sửa: không thêm lỗi so với trước khi sửa.
- Ảnh trước / sau 1440 (thêm 1280) ở scratchpad. Ảnh "trước" là mã web của 71d chạy với máy chủ mới.

## Thấy thêm, chưa sửa
- Bảng vận hành: đường kẻ giữa hàng nhóm cột và hàng tên cột lệch 1 px (có từ trước).
