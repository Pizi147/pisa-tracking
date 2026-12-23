# Bàn giao Đợt 13 · Nhóm 1 (Việc 1–6)

Nhánh `claude/dot-13-giao-viec-19e4a0`, nền `63f1548ef` (nhánh Đợt 12). Chưa rebase lên main, chưa mở PR.
Nhóm 2 (Việc 7–9) CHƯA làm, chờ PTA nhắn "v58 đã duyệt".

## Từng việc

| Việc | Commit | Kết quả |
|---|---|---|
| 1 · Sửa lộ trình cũ (N363) | `01cc08f69` | Lộ trình đã kết thúc: sửa được điểm MT, vi phạm, thi thật ngay ở hồ sơ HV. Dời tuần / bỏ kỹ năng vẫn chỉ Head, QT. |
| 2 · Mô tả trước PA (N364) | `a35270aca`, `48c3a3079` | Case chưa có Mô tả: nút "Viết Mô tả" thay Xác nhận, "+ Thêm PA" mờ; bảng Chọn PA có dòng "Thiếu Mô tả" viết ngay tại chỗ. |
| 4 · MT theo khai giảng (N365) | `15b280a31` | HV mới có điểm đầu vào / MT0 vẫn đi theo lớp. Hộp Dời MT theo có dòng "MT… xếp tay, giữ nguyên". |
| 5 · Lưu trữ › Công việc (N366) | `beead3fa1` | Hạng mục → mã lớp → việc; bỏ dòng nhóm MT / HV / tháng. |
| 3 · Email (N365 ⓐ) | `0298d5638` | Email không dấu * ở Thêm HV và Sửa cả lớp; HV không email vẫn vào Thiếu thông tin. |
| 6 · Mục nhỏ (N362) | `e6e4f1a06` | Mục 4, 5, 6, 7, 9, 10, 11, 13, 14, 15 và Đang theo dõi. Mục 18, 19 không làm; mục 1, 3 của phiên Hồ sơ HV. |
| Thêm | `4eb231113` | Chờ duyệt: chip "Bổ trợ", "Progress Test" gãy hai dòng (lỗi có từ trước, sửa theo K9). |

## Phép kiểm đã chạy

Chỉ phép kiểm liên quan, chưa chạy `npm run check` đầy đủ.

- Việc 1: 1057 đạt · Việc 2: 1320 · Việc 4: 476 · Việc 5: 448 · Việc 3: 441 · Việc 6: 1327 và 1336. Không ca nào hỏng ở lượt cuối.
- Kiểu web không lỗi. Bước tĩnh hook, band, ten-hv, chu-em, css, hop-neo, khuon-panel đạt.
- `kiem.mjs` ở Việc 6: 22 "phải sửa", 18 "nên xem". Đều có từ trước, không dòng nào do đợt này; chưa sửa.
- Phép kiểm mới ở `prDot13.tests.ts`. Hai ca của N363 thêm sau khi sửa nên chưa thấy đỏ.
- Phép kiểm CŨ đổi kỳ vọng vì luật đổi, cần rà: `prHoanTacXn`, `prFinalMt0`, `luatMayChu`, `prSos`, `sosV3` (N364, câu "Tuần này đã đủ…") · `prN198`, `nhacNho` (N363) · `prCvTab` (N366) · `prOv2c` (N365 ⓐ) · `prDot10`, `prDot10b` (thêm ca; lọc dòng xếp tay).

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

CHƯA thấy trên màn, để lượt bấm thử cuối đợt:
- Gõ và lưu điểm MT, vi phạm của lộ trình cũ (mới có phép kiểm máy chủ; HV đã mở chỉ có MT bị huỷ).
- Đang theo dõi: dòng việc một HV ghi tên HV.
- Hộp Dời MT theo mở từ Sửa thông tin HV và Sửa cả lớp.
- "Xem thêm" ở Lưu trữ: dòng tải sau chèn vào đúng lớp; dựa vào neo cuộn của trình duyệt để không nhảy chỗ đang đọc.

## Cần chủ SP quyết

1. **GVCN sửa điểm lộ trình cũ: cả 4 kỹ năng hay môn mình dạy?** Đang làm và khuyến nghị: như lộ trình đang học (môn mình dạy, trừ MT lịch sử thì mọi ô).
2. **Ai sửa vi phạm lộ trình cũ?** N363 ⓑ ghi "GVCN lớp cũ". Đang làm và khuyến nghị: GVCN lớp HV đang học, Head, QT, đúng nhóm sửa vi phạm hiện nay. HV không còn lớp thì chỉ Head, QT.
3. **Thi thật của lộ trình cũ: mở thêm cho GV bộ môn lớp cũ?** Đang làm theo bản PTA vừa sửa: chỉ mở thêm, không bớt ai. PTA đang hỏi.
4. **GV lớp cũ sửa Case lộ trình cũ khi HV đã sang lớp khác?** Không làm, khuyến nghị giữ như nay: GV đúng môn lớp cũ sửa được khi HV không còn lớp nào, hoặc khi là người phụ trách Case.

## Cách đang chạy, cần biết khi rà

**Việc 1**
- Ở lượt lộ trình cũ: "-" = Không dự thi, không dời, không huỷ; gõ điểm không tự dời tuần. Sửa điểm cũ không rút Case hay tín hiệu cũ.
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

## Còn lại của đợt

Rebase lên main → Nhóm 2 khi được duyệt → bấm thử một lượt → `npm run check` → `/security-review` và `/code-review high` (đụng quyền) → PR.
