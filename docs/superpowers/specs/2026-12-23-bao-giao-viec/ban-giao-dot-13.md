# Bàn giao Đợt 13 (Việc 1–10)

Nhánh `claude/dot-13-giao-viec-19e4a0`, PR 3317, chưa gộp. Bảng thao tác, câu hỏi logic, tốc độ: `khop-khac.md`.

## Từng việc

| Việc | Commit | Kết quả |
|---|---|---|
| 1 · Sửa lộ trình cũ (N363) | `4abc73efa`, `2ee52bf00` | Lộ trình đã kết thúc: sửa được điểm MT, vi phạm, thi thật ngay ở hồ sơ HV. Dời tuần / bỏ kỹ năng vẫn chỉ Head, QT. |
| 2 · Mô tả trước PA (N364) | `4341c5fa5`, `0ffd21760` | Case chưa có Mô tả: nút "Viết Mô tả" thay Xác nhận, "+ Thêm PA" mờ; bảng Chọn PA có dòng "Thiếu Mô tả" viết ngay tại chỗ. |
| 4 · MT theo khai giảng (N365) | `9905b7496` | HV mới có điểm đầu vào / MT0 vẫn đi theo lớp. Hộp Dời MT theo có dòng "MT… xếp tay, giữ nguyên". |
| 5 · Lưu trữ › Công việc (N366) | `a9cc55015` | Hạng mục → mã lớp → việc; bỏ dòng nhóm MT / HV / tháng. |
| 3 · Email (N365 ⓐ) | `3c6d48c89` | Email không dấu * ở Thêm HV và Sửa cả lớp; HV không email vẫn vào Thiếu thông tin. |
| 6 · Mục nhỏ (N362) | `9be517b17` | Mục 4, 5, 6, 7, 9, 10, 11, 13, 14, 15 và Đang theo dõi. Mục 18, 19 không làm; mục 1, 3 của phiên Hồ sơ HV. |
| Thêm | `3bd6a869e` | Chờ duyệt: chip "Bổ trợ", "Progress Test" gãy hai dòng (lỗi có từ trước, sửa theo K9). |
| 7 · Hộp báo giao việc (N367) | `0d41fc7c6` | Hộp dùng chung, gắn vào Chuyển lớp một và nhiều HV. |
| 8 | `769a6454e` | Kết thúc học, Lộ trình mới, Đổi GV, Thu hồi. |
| 9 | `55791447e`, `d5b50ef56`, `d5195ae48` | Thêm HV, Quay lại học, Bước tiếp, Lộ trình mới sang lớp khác, Chốt Cuối khoá. |
| 11 · Hộp có tên cột (N390) | commit "Đợt 13: hộp giao việc theo khung v63, có tên cột" | Lưu phân công, Chờ đổi, mọi hộp báo giao việc thành bảng có tên cột; "Đổi mốc" thành "Đổi ngày". Chỉ đổi cách hiện. |
| 10 · Gọn hộp Lưu phân công (N382) | commit "Đợt 13: hộp Lưu phân công gọn lại" | Theo khung v61, cả hộp Chờ đổi. Máy chủ và dữ liệu gửi không đổi. Dòng việc gộp bằng hàm thuần `viecLuuPc`, `casePaLuuPc` (`shared/domain/phanCongGv.ts`), có phép kiểm so với việc thật sinh ra. |

## Phép kiểm đã chạy

Từng việc chỉ chạy phép kiểm liên quan; check đầy đủ cuối đợt ở mục "Check đầy đủ".

- Việc 1: 1057 đạt · Việc 2: 1320 · Việc 4: 476 · Việc 5: 448 · Việc 3: 441 · Việc 6: 1327 và 1336. Không ca nào hỏng ở lượt cuối.
- Kiểu web không lỗi. Bước tĩnh hook, band, ten-hv, chu-em, css, hop-neo, khuon-panel đạt.
- `kiem.mjs` ở Việc 6: 22 "phải sửa", 18 "nên xem". Đều có từ trước, không dòng nào do đợt này; chưa sửa.
- Phép kiểm mới ở `prDot13.tests.ts`. Hai ca của N363 thêm sau khi sửa nên chưa thấy đỏ.
- Phép kiểm CŨ đổi kỳ vọng vì luật đổi, cần rà: `prHoanTacXn`, `prFinalMt0`, `luatMayChu`, `prSos`, `sosV3` (N364, câu "Tuần này đã đủ…") · `prN198`, `nhacNho` (N363) · `prCvTab` (N366) · `prOv2c` (N365 ⓐ) · `prDot10`, `prDot10b` (thêm ca; lọc dòng xếp tay).

**Nhóm 2**
- Mỗi thao tác có ca so danh sách trong hộp với việc thật sinh ra (tên việc, người, hạn) và ca "Chỉ …" không sinh việc.
- Việc 8: 45 tệp liên quan 1770 đạt, 1 đỏ (`prEn`) đã sửa. Việc 9: 40 tệp 1466 đạt, 46 tệp có thêm / chọn PA 2140 đạt; 3 đỏ (`prN273c`, `prS3f`, `prTutor2`) do Case thử thiếu Mô tả (N364), đã sửa dữ liệu thử. Chạy lại `prS3f, prTutor2, prN273c, prDot13, prEn`: 475 đạt.
- Lần chạy chung 46 tệp bị tắt giữa chừng (Segmentation fault) một lần, chia hai nửa thì không. Chưa rõ nguyên nhân, để ý khi chạy check.
- Trần tốc độ 98/98 đạt.
- `kiem.mjs` trên 6 tệp web của Việc 9: 13 "phải sửa", 8 "nên xem", đều có từ trước (không dòng thêm nào của đợt dính); chưa sửa. Bước tĩnh đạt.

## Số đo

**Việc 4, bản chép:** 314 HV cùng tuần khai giảng với lớp FT.

| | Trước | Sau |
|---|---|---|
| HV bị bỏ lại khi đổi khai giảng | 291 | 229 (đều có điểm MT1 trở lên) |
| Trong 85 HV chưa có điểm MT1 trở lên | 62 | 0 |

**Số câu SQL, không đường nào tăng:** `saveScore` 125 → 117 · `/my-work` Head 68, GV 48, QT 64 · `/yeu-cau/dem` 4 (GV 2) · `/yeu-cau` 7 · theo dõi Head 30, GV 14, QT 29 · danh sách lớp 25 · Case 39 · panel Phối hợp 18 (việc đang có hạn chọn: thêm 1 câu hỏi Đề nghị bỏ).

**Case không có nhóm nguyên nhân chính:** MT 266 (mở 94, đang làm 2, xong 170) · chuyển cấp 36 (PA do máy tạo, đang chạy).

## Đã mở màn (bản chép, 1440 sáng, mỗi màn một lần)

Đúng: Case thiếu Mô tả · PA bị từ chối Giữ · ô Hạn chờ duyệt Đề nghị bỏ · Lưu trữ › Công việc (thêm 1280 tối) · Chọn PA nhiều HV có dòng Thiếu Mô tả · Chờ duyệt chọn 3 thẻ khác kỹ năng (Từ chối tắt, Duyệt vẫn bật) · Đề xuất chuyển lớp chưa chọn lớp · Thêm HV · Dời MT theo từ khai giảng lớp · lớp FT chỉ có MT0 (không có ô Lượt mới nhất) · hồ sơ lộ trình cũ của GVCN (có nút + Vi phạm / Nhắc nhở, ô thi thật bấm được). Không có lỗi mã.

Một số tình huống tự dựng trên bản chép vì dữ liệu không có sẵn: thẻ Giữ PA bị từ chối, nhóm Chọn PA, MT xếp tay.

## Người dùng bấm thử (một lượt cuối đợt)

Bản chép, 1440 nền tối, 22 phút, 18 tình huống chính (bỏ Chọn PA nhiều HV theo N374), vai GV, GVCN, Head, QT, TVV, BPXL. Hộp giao việc mở đúng ở 10/11 thao tác; Lộ trình mới sang lớp khác chưa thấy trên màn, chỉ có phép kiểm máy. Việc sinh ra đúng người, đúng hạn, không lưu hai lần. Ảnh ở máy, có tên HV, không commit.

- **Đã sửa:** viết Mô tả ở ngăn Case mở từ hồ sơ HV rồi Đóng, thẻ Case trên trang vẫn "chờ mô tả". Nay đóng ngăn thì thẻ tải lại, chỉ khi có lưu (`StudentDetailPage.tsx`). Đã bấm lại đúng ca: đạt.
- **Có từ trước, không sửa trong đợt:** Hoàn tác Kết thúc học làm GVCN mất việc SOS (Việc để sau, dòng 1).
- **Chưa thử:** sửa MT lộ trình cũ đã đủ điểm bốn kỹ năng; GV bộ môn sửa đúng môn ở lộ trình cũ; việc tới hạn, quá hạn; 1280 và nền sáng.

## Cần chủ SP quyết

Không còn mục nào.

Đã trả lời (PTA 23/12):
- GV lớp cũ sửa Case lộ trình cũ khi HV đã sang lớp khác: **Cho sửa** (N363). Cách làm ở mục "Quyền sửa Case lộ trình cũ".
- Giữ như đang làm: GVCN sửa điểm lộ trình cũ đúng môn mình dạy, trừ MT lịch sử; thi thật lộ trình cũ chỉ mở thêm, không bớt ai.
- Làm trong đợt: năm điểm và một điểm thêm ở mục ngay dưới.
- Không làm trong đợt: Hoàn tác Chốt Cuối khoá (vào Việc để sau).

## Sửa theo trả lời của PTA (sau lượt bấm thử)

- **Vi phạm lộ trình cũ (N363 ⓑ):** thêm GVCN của lớp cuối ở lộ trình đó, kể cả khi HV đã sang lớp khác. Người đang sửa được giữ nguyên. Một điều kiện `suaDuocViPhamLoTrinhCu` (`yThuc/access.ts`) cho thêm, sửa / xoá và nút trên màn. HV lên từ lớp thường sang FT thì bậc nối tiếp, máy không coi là lộ trình cũ, nên GVCN lớp thường cũ không sửa được (giữ bậc hiện tại không đổi). Không mở thêm quyền xem: GVCN lớp cũ chỉ sửa được khi còn xem được hồ sơ (30 ngày từ ngày rời lớp, hoặc tới khi bàn giao xong, N48 / N68).
- **Case tự đóng:** ô đã có điểm từ trước ngày kết thúc lộ trình thì sửa không đóng, không mở Case, kể cả khi MT còn thiếu kỹ năng khác. "Từ trước" = ngày nhập đầu ≤ ngày kết thúc, hoặc có điểm mà không có ngày. Ô nhập lần đầu giữ N199.
- **Tên việc:** "Trao đổi với PH", "Gỡ lịch MT", đổi ở nơi sinh tên. Việc đã tạo trước đợt giữ tên cũ. "GVCN / BPXL nhận thông tin" giữ nguyên.
- **Chuông:** GV bộ môn có việc Bàn giao nhận chuông khi Chuyển lớp (cả "Ngay hôm nay"); nhiều HV vẫn một tin. Đổi GV: mỗi người một tin mỗi lần lưu, dù nhiều lớp; huỷ lịch hay Hoàn tác thì tin mất theo.
- **Hộp nêu tên:** Chuyển lớp ghi "GV {tên}" thay "GV bộ môn"; GV có hạn khác GVCN thì thành dòng riêng. Đổi GV ghi tên Head khi Head nhận. Chưa tính hạn Quản lý đặt tay cho riêng phiếu của một môn (hiếm).
- **Bước tiếp đã lưu:** đổi ô Lớp, hoặc đổi Bắt đầu khi đang sang lớp khác, mà có việc sẽ giao thì hiện cùng hộp; không có việc thì lưu tại chỗ. Đóng hộp thì ô về như cũ. Học tiếp đã lưu cũng vậy.
  - Mở màn mới thấy: danh sách lớp không đóng, che nút Lưu trong hộp. Đã sửa. Cũng sửa ✕ ở ô Lớp của Lộ trình mới đã lưu: trước đợt bấm không có gì xảy ra, nay bỏ chọn để chọn lớp khác.
  - Trước đó đã "Chỉ lưu" thì đổi Bắt đầu vẫn không giao và không hỏi lại; đổi Lớp thì hỏi.
  - Đổi từ lớp khác về Giữ lớp thì không giao việc, như ô "Tạo việc" mặc định tắt.
  - Sửa ô khác (Lộ trình, Môn học, Target, Số lượng MT) khi đang hẹn sang lớp khác: máy vẫn huỷ lịch rồi đặt lại như trước đợt, cùng người, cùng việc, không hiện hộp.

## Quyền sửa Case lộ trình cũ (N363, commit `a896a2ab0` và commit sau khi gộp main)

- **Ai:** GV đúng môn của Case, GVCN với Case môn mình dạy và Case Tổng hợp, ở lớp CUỐI của lộ trình đã kết thúc, khi còn dạy lớp đó và còn xem được Case (30 ngày từ ngày HV rời lớp, hoặc tới khi bàn giao xong). Một hàm `suaDuocCaseLtCu` (`cases.ts`), chỉ hỏi khi quyền thường không cho.
- **Sửa được:** tên, Mô tả, nguyên nhân, PA. **Không mở:** xoá Case, hoàn thành Case, mở lại Case, đổi người phụ trách. Case đang giữ ở người khác vẫn 403.
- **Case cũ đã hoàn thành:** thêm PA cần mở lại Case, nên với GV lớp cũ nút "+ Thêm PA" tắt, cạnh nút ghi "Case đã hoàn thành — nhờ Head mở lại."; máy chủ 403 ngay. Trước khi sửa: gõ xong PA, bấm "Mở lại và lưu" rồi mới bị từ chối. Sửa / xoá kết quả PA trên Case đã xong cũng báo ngay như vậy.
- **Xoá PA** theo người ghi được PA, để Hoàn tác thêm PA chạy được.
- Case cũ còn mở mà GV lớp cũ thêm PA thì việc Kết quả PA vẫn theo người giữ như luật hiện có. Trên bản chép chưa có ca này.
- **Đo trên bản chép:** 299 Case của lộ trình đã đóng; 26 Case, 12 GV được mở thêm quyền, cả 26 đã hoàn thành. `/my-work` của 49 GV giống hệt trước, chuông không đổi (đo trước khi gộp main).
- **Tình huống bấm thử thêm:** GV lớp cũ mở Case cũ từ hồ sơ HV đã sang lớp khác, sửa Mô tả: "✓ Đã lưu", Case vẫn hoàn thành. Đã bấm bằng hai GV, đạt. GVCN mở Case môn mình không dạy: chỉ xem, đúng.

## Gộp main (Đợt 15) và mở lại các hộp

- Gộp `60e96c71f`: xung đột duy nhất ở `shared/i18n/en.ts`, giữ cả hai khối dịch. `npm ci` lại.
- `prN272` a2 (dò chữ trong mã) đỏ vì Việc 2 đổi cách viết đoạn gửi nhóm nguyên nhân; hành vi giữ nguyên, sửa mẫu dò.
- Mở trên bản chép, 1440 sáng, đúng và không lỗi mã: Chuyển lớp W5 DEC · Chuyển 3 HV · Chốt Cuối khoá 3 HV (dừng ở hộp) · Lộ trình mới sang lớp khác, tạo mới từ đầu rồi lưu (trước đây chưa bấm được trên màn). Dòng "Sau khi lưu · việc tự giao" và hộp đều ghi tên GV; giữ cách gom dòng.
- Phép kiểm sau cùng: 20 tệp liên quan Case, quyền, lộ trình 1054 đạt; `prDot13`, `rkcCase`, `prXoaCasePa`, `prHoanTacXn`, `prDich` 505 đạt; tốc độ 98/98; 9 bước tĩnh đạt; kiểu web không lỗi.

## Hộp giao việc: hai chỗ sửa sau rà `b2e96281a`

- Cùng một việc có nhiều hạn: hạn sớm đứng trên, thứ tự các việc giữ nguyên (`xepViecSeGiao`, gọi ở hộp dùng chung nên mọi thao tác đều theo).
- Vai và tên của một người nằm liền nhau, chỉ xuống dòng giữa hai người; tên quá dài ngắt trong ô, không tràn (đã thử tên dài hơn 150 chữ cái).
- Mở lại trên bản chép: Chốt Cuối khoá (sáng 3 HV, tối 2 HV), Chuyển lớp, Chuyển 3 HV. Đúng, không lỗi mã. `prDot13`, `prEn`, `prDich` 479 đạt; 9 bước tĩnh đạt; kiểu web không lỗi; `kiem.mjs` 0 phải sửa.
- Check lượt một đỏ ba ca, đều do đợt này, đã sửa: hộp tự viết bảng ngoài `Bang.tsx` (BANG-2, BANG-3) nay là danh sách, hình không đổi · N159-7 vượt trần: chi tiết lần xử lý kèm người nhận "Báo lại PH" cho hộp Thu hồi, thêm 3 câu cố định khi PH đã báo; trần Sửa cả lần 74 → 77, Hoàn tác 61 → 63.

## Cách đang chạy, cần biết khi rà

**Việc 1**
- Ở lượt lộ trình cũ: "-" = Không dự thi, không dời, không huỷ; gõ điểm không tự dời tuần. Sửa điểm cũ không rút Case hay tín hiệu cũ, trừ MT còn chờ điểm lúc kết thúc (N199, chỉ ô nhập lần đầu).
- Lưới lớp vẫn khoá MT cũ với GV / GVCN; chỉ sửa ở hồ sơ lượt mở từ Hồ sơ HV (`moLtCu`).
- Người giữ việc "Vi phạm bị trả lại" còn mở vẫn sửa được đúng vi phạm đó.
- GV lớp đã kết thúc vẫn sửa được. Bài trên lớp tính quyền theo lớp ghi trên bài nên vốn đã sửa được.

**Việc 2**
- N364 thay L50: PA đã chạy thì ghi kết quả không đòi Mô tả, cả Case Progress. PA còn chờ thì phải xác nhận trước.
- "Có Mô tả" = có nhóm nguyên nhân chính (`hasCause`); mô tả theo nhận xét MT cũng tính.
- Case chuyển lên FT chưa có nhóm trước đây bị kẹt (gửi riêng nhóm hay riêng mô tả đều bị từ chối); nay lưu cùng lúc.
- Chỉ nhóm "Chọn PA" có dòng Thiếu Mô tả. Nhóm "Xác nhận PA" để việc Mô tả Case riêng như cũ.

**Việc 4**
- Dòng xếp tay có ở cả ba đường (khai giảng lớp, Sửa thông tin HV, Sửa cả lớp). Chỉ kể MT còn ở phía trước và khác tuần đề xuất; bỏ MT đã qua, có điểm, vắng.

**Việc 3**
- Không màn nào gọi `tachThieuEmail` nên không có việc riêng tên "Thiếu email"; HV hiện qua Thiếu thông tin / việc Bổ sung hồ sơ.
- Câu dịch "Email *" ở `shared/i18n/en/hdb.ts` không còn nơi dùng, để nguyên.

**Việc 6**
- 4: số ở nút tròn vẫn = Hôm nay + Muộn; thẻ còn hạn (từ mai tới ngày thứ 7) chỉ vào Sắp tới.
- 5: Ý thức tự chốt là thẻ "tự đóng", vốn không có nút huỷ quyết định nên không thuộc mục này.
- 7: áp cho phối hợp, việc báo, Meeting.
- 9: dấu "Head từ chối" hết khi nội dung PA được viết lại.
- 11: áp cả loại "Đề xuất PA"; Writing 1 / 2 tính một kỹ năng. Web gửi lô 6 thẻ, máy chủ kiểm từng lô, nên nút tắt là lớp chặn chính.
- 13: ô "Đạt …" để nguyên. 14: PA đã lưu giữ chữ cũ.
- 15: có người bấm xác nhận đã thi thì giữ. Bản chép có 73 kỹ năng "đã thi" không điểm là dữ liệu cũ, không sửa.
- Đang theo dõi: việc nhiều HV và Đổi GV giữ như cũ.

**N374 (chủ SP 23/12, bỏ làm chung nhiều HV ở Công việc)**
- Bảng Chọn PA nhiều HV (`XacNhanPaLo.tsx`, `DongThieuMoTa`) giữ nguyên phần đã commit, Đợt 16 gỡ. Không bấm thử riêng.
- Hộp báo giao việc không gắn vào `XacNhanPaLo`, `LoYThucPanel`, `BangPhoiHop`, `PanelBaoPhNhieu`. Nơi nhiều HV có hộp đều ở trang lớp / HV, không ở Công việc: Chuyển lớp nhiều HV, Thêm HV, Cuối khoá.

**Nhóm 2**
- Hẹn bắt đầu tuần sau ở Giữ lớp, Quay lại học, Học tiếp không có hộp (lúc lưu chưa giao việc). Lộ trình mới sang lớp khác của HV đang học thì hẹn vẫn có hộp.
- Xem trước chuyển lớp từng HV: chi nhánh nhiều BPXL / Lead TVV, HV chưa có người phụ trách, chuyển nhiều HV một lượt thì lúc lưu chia lần lượt, tên có thể khác hộp (`ponytail:` ở `lienPhongBan.ts`). Cuối khoá đã xem theo lô nên đúng.
- Bước tiếp › Đổi khi lộ trình mới cũ đã có điểm: hộp có thể kể việc mà lúc lưu không sinh (`ponytail:` ở `buocTiep.ts`).
- Hạn Nhận thông tin trong hộp theo HV vào sớm nhất của việc đang mở; HV có việc Kết quả Final đang mở thì giữ người của việc đó.

## Phép kiểm sau khi sửa theo PTA

- `prDot13` 420 đạt. 17 tệp liên quan 746 đạt, 2 đỏ vì trần số câu; nâng trần rồi chạy lại hai tệp đó: 421 đạt. Sau đó chỉ sửa web và trần, chưa chạy lại 17 tệp.
- Tốc độ 98/98 sau khi nâng trần. Trần số câu nâng 1–14 mỗi đường (nhiều nhất: `chuyenNgay` 239 → 252, `chotCaLopNgay` 263 → 276, `TRAN_QUAY_LAI.get` 80 → 94); đọc theo lô, không theo số HV, lý do ghi cạnh từng số ở `tocDoDuong.ts`.
- Phép kiểm CŨ đổi kỳ vọng, cần rà: `prTuyenLe` (tên việc mới), `prPhanCongGv` (so lưu lô với lưu lẻ thì bỏ tin gộp ra khỏi phép so).
- Kiểu web không lỗi, 9 bước tĩnh của check đạt. `kiem.mjs` 1 "phải sửa": báo nhầm (viền focus ở CSS chung).
- Mở màn một lần trên bản chép: sửa Lớp ở Lộ trình mới đã lưu (đóng hộp, lưu, đổi sang lớp khác, Chỉ lưu, đổi tuần, Hoàn tác) · Học tiếp đã lưu · hộp Chuyển lớp, Đổi GV, Cuối khoá · chuông của GV bộ môn và người bàn giao · GVCN lớp cũ thêm vi phạm lộ trình cũ. Đúng, không lỗi mã.

## Việc để sau (thấy khi làm, chưa sửa)

- Hồ sơ HV của GVCN lớp cũ vẫn ghi "Lớp cũ · chỉ xem" dù thêm, sửa được vi phạm và Case lộ trình cũ.
- Chốt Cuối khoá chưa có Hoàn tác (K5; PTA: không làm trong đợt).
- **Hoàn tác Kết thúc học đóng nhầm việc SOS** (lỗi có từ trước, lặp 2/2). Xảy ra khi việc con duy nhất của SOS là Trao đổi với PH do TVV giữ. `moLaiViecLuuTru` (`dongLuuTru.ts`) mở dòng phối hợp trước dòng báo PH; đúng lúc đó trigger đếm 0 việc con nên đóng việc chính. Hướng sửa, chưa thử: mở báo PH trước. Hoàn tác Tạm dừng đi cùng hàm. Bấm "Để mở" thì việc trở lại.
- Dải "Sắp nhận" của một lớp có 1 HV nhưng chuông báo 2 (`daiChuyenLop.ts`, N268 ②).
- Chip "SOS 3 · L, R, W" tràn mép phải bảng Mock Test ở Tổng kết (K9).
- Lộ trình cũ: trang không có dấu là lộ trình cũ, đường tới điểm cũ dài; thêm vi phạm tự điền ngày hôm nay.
- Lưu trữ: bấm "Xem thêm" đẩy dòng đang đọc xuống khoảng 380 px; việc của 2 HV trống cột Lớp.
- Rớt mạng sau khi máy chủ đã lưu: hộp nói "chưa chuyển", Thử lại thì hỏi Lưu đè chính mình.
- Đang theo dõi: vài dòng tên việc nằm ở cột HV, một sự kiện hai dòng.
- Tiêu đề "Lộ trình mới và giao 2 việc" nên là "Mở lộ trình mới và giao 2 việc".
- Thu hồi: dòng Quy chế lặp với ô tick; việc nằm trong dòng gộp hạn 18/12 trong khi hạn thật 27/12.
- Hoàn tác Kết thúc học: TVV, BPXL còn 3 tin. Lớp cũ không có dấu HV sắp chuyển.
- Trang Cuối khoá: ô Tuần cắt mất số cuối của năm ("W3 JAN 202") ở 1440, có từ trước.

## Sửa sau rà của PTA (rà ở `bc7d41710`)

- **Bảng Chọn PA nhiều HV:** gõ Mô tả ở HV B rồi lưu HV A thì chữ ở B mất. Nay giữ bảng cũ tới khi bản mới về (`giuCu`). Đã thử trên bản chép (dựng thêm PA đang chạy cho ba HV, vì dữ liệu thật không có ca này): chữ ở B còn.
- **Lộ trình mới:** chọn lớp khác hoặc tích "Tạo việc" mà xem trước chưa về hay bị lỗi thì vẫn lưu được, việc giao mà không báo. Nay khoá nút; lỗi thì chân panel hiện lỗi + Thử lại. Giữ lớp và không tích thì không khoá. Đã thử tải chậm, lỗi, Thử lại ở ca giữ lớp + "Tạo việc"; ca sang lớp khác dùng chung điều kiện, chưa mở riêng.
- Kết thúc học, Quay lại học, Bước tiếp, Sau thi, Cuối khoá: đọc mã, không dính lỗi này (danh sách việc về cùng dữ liệu của hộp).
- **Phép kiểm "-" (N363):** GV, GVCN lớp cũ gõ rồi gỡ "-" ở MT của lộ trình đã kết thúc: được phép, không việc, chuông, Case; lộ trình đang học không đổi. `prDot13` 412 đạt.

## Hộp Lưu phân công (Việc 10)

- Mở trên bản chép, 1440: đổi một ô, bỏ tick, bấm ô tuần, Case và PA, từ tuần, GV cũ đã nghỉ, việc cũ còn mở, ba lớp, Chờ đổi, Đổi mốc, nền tối; ở Phân công GV và panel Thông tin lớp. Không lỗi mã. "GV cũ đã nghỉ" là tự đặt trên bản chép.
- Chưa thấy trên màn: "Bàn giao … Huỷ" (đổi về đúng GV cũ), Head viết thay; có phép kiểm hàm.
- `kiem.mjs` trên `HopLuuPhanCong.tsx`: 2 chỗ. Ô tuần có onClick là báo nhầm (bàn phím chọn được bằng nút Từ tuần hoặc gõ thẳng); dấu ⚠ ở dòng "chưa đổi được" có từ trước. Các dòng còn lại ở `index.css` nằm ngoài khối đã sửa.
- PTA rà đạt quyền sửa Case lộ trình cũ ở `18798a814`.

## Gộp Đợt 17

Nhánh chứa Đợt 17 (main `741d56d54`). Bảy tệp chồng nhau giữ cả hai phần.

## Check đầy đủ (commit `5003111ac`, 23/12)

- Chạy mười nhóm riêng (`PISA_NHOM=n/10`), không phải một lệnh `npm run check`: cả mười EXIT 0, 8525 đạt, 0 đỏ. Tốc độ 98/98. Kiểu máy chủ, kiểu web và chín bước `kiem-*` EXIT 0. `sqld` bỏ qua vì máy không có.
- Nhóm 1 lần đầu hết giờ 300 giây lúc máy bận, chưa ca nào đỏ; chạy lại một mình 129 giây, đạt.
- Sửa sau hai lần check trước: hai phép kiểm soi chữ theo mã mới (`prDot10b`, `prF`), chữ hộp Lưu phân công 16 px, hai lớp Tailwind thừa.

## Sửa sáu lỗi PTA rà ở `9f8123216`

| Lỗi | Nay |
|---|---|
| 1 · Chuyển lớp tuần xa hơn 6 tuần giao việc mà không báo | Xem trước gửi kèm `tuan`, máy chủ dựng thêm việc và MT0 của tuần đó (`tuanXemTruoc`). Thiếu khoá tuần thì khoá nút, không coi là "không giao". Dùng cho lần đầu, sửa quyết định đang chờ, Head duyệt đề xuất, Lộ trình mới sang lớp khác. Quay lại học hẹn tuần sau không sinh việc lúc lưu nên không dính. |
| 2 · Xem trước lỗi vẫn chuyển được | Khoá nút, có Thử lại (một HV ở khối "Khi chuyển, web sẽ", nhiều HV ở từng dòng). |
| 3 · Esc ở hộp báo đóng luôn hộp dưới | Hộp báo mở thì Quay lại học, Tạm dừng / Kết thúc học không nghe Esc. |
| 4 · Đổi GV khi việc bàn giao cũ còn mở: BPXL nhận việc mà hộp không nêu | Dòng Nhận thông tin tính theo mọi ô tích; ô "Giao việc" hiện cả ở dòng đó. Bỏ tích chỉ bỏ việc của BPXL, việc bàn giao cũ vẫn đổi người nhận / huỷ. |
| 5 · Chốt Cuối khoá hỏng cả lượt mất lý do | Lý do ghi ở từng dòng HV, hộp vẫn ở lại để Thử lại. |
| 6 · Viết Mô tả ở bảng Chọn PA gặp 409 thì kẹt | Lần bấm sau gửi mốc mới (`details.luc`), lưu đè được như câu báo. |
| Thêm · chuông thừa | Đổi tiếp B → C: người viết bàn giao đã có tin từ lần trước không nhận tin lần hai. |

Phép kiểm: `prDot13` + `prBanGiaoGv` 462 đạt; mười tệp chuyển lớp / phân công / Cuối khoá / MT0 614 đạt; kiểu web, chín `kiem-*` EXIT 0. Bỏ bản sửa chuông thừa thì phép kiểm đỏ. Lỗi 2: phép kiểm chỉ soi chữ trong mã web, còn lại bấm trên màn.
Đã bấm trên bản chép: cả sáu lỗi. Lỗi 5 dùng phản hồi máy chủ giả; chưa bấm Head duyệt đề xuất tuần xa và Lộ trình mới tuần xa. Check đầy đủ chưa chạy lại (chạy một lượt sau khung v63).

## Lỗi tìm thêm khi làm khung v63 (23/12)

- Đổi về đúng GV cũ khi việc bàn giao còn mở: việc bị huỷ mà chuông "Việc mới · Bàn giao" còn nằm lại. Sửa ở `phanCongGv.ts` (`loHetViec`), ca kiểm "đổi F → C" ở `prBanGiaoGv`.
- Hạn Bàn giao của GV bộ môn ở hộp Chuyển lớp, Bước tiếp, Chốt Cuối khoá: trước lấy theo phiếu GVCN chưa xác nhận, nay theo việc môn đang mở của chính GV đó (phiếu cũ GVCN đã xác nhận mà môn chưa ghi vẫn giữ hạn cũ; hạn Quản lý đặt tay thắng). `hanMonDangMo` (`banGiao.ts`) đọc lại đúng hàm việc thật `viecBanGiao`. Tốn thêm 2 câu ở hai đường xem trước, không tăng quá trần dòng đọc.
- Màu câu lỗi trong hộp dùng biến không tồn tại (`--late`), đã sửa.
- Gộp Đợt 19: chỉ vướng dòng import ở `phanCongGv.ts`, giữ cả hai bên.
- Đã bấm tuần xa ở Lộ trình mới (W3 JAN 2027) và Head duyệt đề xuất (W2 MAR 2027): lưu được, việc sinh đúng tuần.

## Check đầy đủ 24/12 (đã có Đợt 19)

Mười nhóm EXIT 0, 8553 đạt; tốc độ 98/98; chín `kiem-*`, kiểu web, build EXIT 0; sqld bỏ qua vì máy không có. Sửa hai phép kiểm: `prMatChu` MC-4, `prAuViec` N46 (đỏ lúc 0–7 giờ sáng vì cắt ngày theo UTC).

## Để bấm thử cuối (N392, sau khi chủ SP duyệt Đợt 13 và 14)

- Head đổi GV C → F rồi đổi về C: C chỉ còn tin "được phân công lớp", không còn chuông Bàn giao; Hoàn tác thì việc và chuông trở lại.
- Chuyển lớp cho HV của lớp có phiếu cũ GVCN đã xác nhận mà GV bộ môn chưa ghi: hộp có hai dòng Bàn giao khác hạn; GV bộ môn mở Công việc thấy đúng hạn đó.
- Chốt Cuối khoá ở lớp có phiếu cũ như trên: hạn ở hộp = hạn ở Công việc của từng GV.
- Head duyệt đề xuất chuyển lớp có tuần xa: hộp, quyết định và việc sinh ra cùng tuần (session đã mở một lần trên bản chép, đạt).
- Lộ trình mới sang lớp khác từ tuần xa: như trên (session đã mở một lần, đạt).
- Lưu phân công nhiều ô ở màn 1280 × 720: phần giữa cuộn, hai nút luôn thấy.

## Còn lại của đợt

Chủ SP duyệt ảnh khung v63 · `/security-review` và `/code-review high` (đụng quyền) → gộp PR.
