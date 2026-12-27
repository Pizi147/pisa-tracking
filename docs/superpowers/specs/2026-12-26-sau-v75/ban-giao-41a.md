# Bàn giao phần 41a: bài test quá 30 ngày chưa có điểm

Phiếu `41a-bai-qua-30-ngay.md`, Việc 1 đến 7. Nhánh `phong/dot-41a-qua-30-ngay`, nền main 80ccef925. Không migrate. Ảnh, bảng khung và thao tác TRƯỚC → SAU: `khop-khac-41a.md`.

## Đã làm
| Việc | Commit | Kết quả |
|---|---|---|
| 2 | 22637c3eb | `daHuyThat`: dấu 3 ("chưa chấm") là còn thiếu điểm, không phải huỷ. Lớp thường và MT0 còn ô này thì chưa có kết quả |
| 1 | 2d35b3c5e | `baiQuaHan30`: đếm từ Chủ nhật tuần thi, Head dời hạn xa hơn thì chờ hết hạn. Mọi loại lớp, cả lớp đã kết thúc |
| 3 | 8dc2f1c00 | `chamBuBaiCu`: HV đã có MT sau, hoặc Progress đã có điểm Final (N517 ⑤), thì chỉ ghi điểm, không SOS, không Case |
| 4 | 8f817cff3 | `giuBaiQuaHan`: người vốn chấm ô "chưa chấm" giữ quyền tới khi chấm xong |
| 5 | 38555a73f | Chữ "chưa chấm" thay chip "Đã huỷ · quá hạn chấm", bấm vào là chấm |
| 6 | 50a9336ae | `GET /cham/qua-30-ngay`, panel "Bài quá 30 ngày", dòng ở Lưu trữ › Công việc |
| 7 | 1e6c3245f | Dòng "Quá 30 ngày · n bài ›" ở cuối khối Thiếu điểm, và cạnh "✓ Đã chấm đủ" |
| Sau việc 7 | 945968425, e356bc405, 8c29c6c49, dc9cf0908, b8fdbb9ae và một commit chỉ sửa phép kiểm | Viền ô chấm được, cỡ chữ theo thang, sửa lỗi 1 và 3 ở mục dưới, phép cũ |

## Ba lỗi bắt được khi thử, đã sửa
1. **Môn đã ghi "-" (HV không làm bài) bị đánh dấu "chưa chấm".** Chỉ thấy trên bản chép dữ liệu thật: 63 ô lớp thường. Ô "-" không có hạn chấm nên mã cũ bỏ qua, mốc theo tuần thi thì không. Phép D41a-18, đỏ trước khi sửa.
2. **Hoàn tác điểm không tải lại màn đang mở** (có từ trước, ở Hồ sơ HV). `forEach(invalidate)` đưa số thứ tự vào tham số thứ hai, web tưởng đã có bản mới. Sửa cả ba chỗ có mẫu này (`thongBaoVang.ts`, `LuoiThuong.tsx`, `ScoreEntry.tsx`). Phép D41a-16 soi mã, viết sau khi sửa; đã bấm thử trước và sau.
3. **Điểm chấm muộn từ trước đã mở Case thì sửa lên đạt không đóng Case nữa** (do Việc 3). Trên bản chép thật có 61 Case đang mở thuộc loại này, 54 Case mà HV đã có MT sau. Nay điểm nào đã từng sinh tín hiệu SOS thì đi đường thường. Phép D41a-19 (đỏ khi bỏ bản sửa), và phép cũ N199 ở `prDot13`.

## Quyền ở ô "chưa chấm" (D41a-10, 11, 12 gọi thẳng API)
| Vai | Ghi điểm ô mình vốn chấm | Ô khác, lượt khác, ô đã có điểm | Sau khi chấm xong |
|---|---|---|---|
| GV cũ của môn (còn dạy ở chi nhánh) | Được | 403 | 403; Hoàn tác lần của mình được |
| GV cũ, ghi Vắng hoặc Huỷ điểm | 403 | 403 | 403 |
| GV cũ đã sang chi nhánh khác | 403 | 403 | – |
| GV Speaking, MT0 của lớp đã kết thúc | Được (S) | Writing 403, S có điểm 403 | 403 |
| GVCN cũ | 403 | 403 | – |
| GV không liên quan, TVV, BPXL, CX | 403 | 403 | – |
| GVCN, Head, Admin, Quản trị | Như trước, không nới | Như trước | Như trước |

**Danh sách, dữ liệu mẫu:** Quản trị 23, Head Monbay 19, GĐCN 19, GVCN 19 (chỉ môn mình có ô bấm được), GV Writing 6, GV W2 3, GV Speaking 4. Head chi nhánh khác chỉ thấy chi nhánh mình; Admin Monbay 19, Admin Cẩm Phả 0 vì chi nhánh không có bài nào. TVV, CX, BPXL 0. Mở từ khối Thiếu điểm thì GVCN chỉ thấy lớp chủ nhiệm; GV bộ môn không có dòng này ở Test, vào từ Lưu trữ (PTA ④).

## Thử trên bản chép dữ liệu thật (K22)
Chép `mig.sqlite`, migrate, chạy hai đêm × 5 lượt, ngày 27/12/26, bằng mã nền và mã nhánh trên hai bản riêng. Đã xoá các bản chép.

| Ô mang dấu 3 | Trước | Mã nền | Nhánh |
|---|---|---|---|
| Tổng | 91 ô, 77 lượt | 103 ô, 86 lượt | **202 ô, 149 lượt** |
| MT, lớp đang chạy | 88 | 94 | 94 (có 2 ô không còn bắt buộc) |
| MT, lớp đã kết thúc | 1 | 1 | 2 |
| Lớp thường, đang chạy | 2 | 8 | 8 |
| Lớp thường, đã kết thúc | 0 | 0 | 48 ô, 36 lượt |
| MT0, lớp đã kết thúc | 0 | 0 | 50 ô, 26 lượt |

- **Đêm thứ hai không đổi thêm ô nào.**
- **So nhánh với nền sau hai đêm:** Case, PA, tuyến, việc, việc theo dõi, sổ nghĩa vụ đổi 0 dòng. Chuông không thêm, không bớt; một tin khác mã chống trùng nội bộ. Chỉ khác ô được đánh dấu, lịch sử ô và nhật ký (99 dòng mỗi loại), cột `o_cho_tu` của 58 lượt.
- **Khối Thiếu điểm (Quản trị) 407 → 293 bài.** Cả 114 bài rời khối đều có trong "Quá 30 ngày"; không bài nào ở cả hai nơi, không bài nợ nào mới.
- Phiếu ước 189 ô, gồm cả ô "-"; số đúng của nhánh là 111 ô mới (99 ô nhiều hơn mã nền).
- **PTA ⑤:** chỉ một lượt Progress mang dấu 3 sẵn, lượt 2599 (Nghe, Nói), chưa có Case.

## Khác kế hoạch
1. **Ngoài phiếu, sửa thêm:** `students/hanhTrinh.ts` thiếu cột `huy_vang` (nơi thứ bảy). Bài quá mốc rời Công việc, nợ điểm, bảng lớp, trang Test từ 0 giờ, không chờ hàm đêm (hàm đêm đánh dấu tối đa 50 lượt mỗi lần chạy).
2. Phân tích vẫn đếm bài quá 30 ngày là bài chưa làm (N81, QH-5). Tổng quan thì không.
3. Hàm danh sách ở tệp riêng `server/src/cham/baiQuaHan30.ts`, không nhét vào `canCham.ts`. Có cả ô quá mốc mà hàm đêm chưa kịp đánh dấu.
4. Dòng vừa chấm ở lại panel kèm điểm tới khi đóng, để còn Hoàn tác. Số trên đầu panel giảm ngay.
5. Dòng ở Lưu trữ không theo chi nhánh đang lọc, vì tab đó vốn không có ô chi nhánh.
6. Chip "Đã huỷ" của W1, W2 bị huỷ vì lý do khác vẫn chưa hiện như trước; chỉ sửa cho "chưa chấm".

## [XM] cho PTA
1. **Menu ⋯ của ô "chưa chấm"** ẩn Vắng, Huỷ điểm, Dời hạn chấm. Phiếu mục 5 ghi giữ nguyên, nhưng máy chủ không nhận các lệnh này ở ô mang dấu 3. Còn Nhập điểm, Dời lịch (Head, MT), Khôi phục khi có điểm cất.
2. **GV cùng chi nhánh vẫn xem được lượt** qua Hồ sơ HV (N368 ④, có từ trước), chỉ xem.
3. **GV cũ còn bài khác trong hạn** cùng môn cùng lớp thì quyền rộng như trước (có từ trước).
4. **MT0 đủ từ ba kỹ năng** vẫn tính Overall tạm khi còn ô "chưa chấm".
5. **GV cũ chấm xong** thì không viết thêm được nhận xét riêng cho ô đó. Nhận xét lưu cùng lúc với điểm thì được.
6. **GV Speaking** thấy bài S chấm chéo quá 30 ngày của cả chi nhánh mình trong danh sách.
7. **MT trên lưới Test:** ô đã huỷ vì lý do khác vẫn ghi "Đã huỷ" (đúng luật). Nhìn cạnh "chưa chấm" có thể thấy lạ.

## Câu K19
| Mã | Trả lời | Phép kiểm, ảnh |
|---|---|---|
| A1, A2, A3 | Không sinh loại việc mới; bài quá mốc rời việc, chấm được ở ba chỗ | D41a-3b, 14 |
| A4, I1 | Hàm đêm chạy lại không đổi thêm | D41a-3, bản chép thật |
| E1, E5 | Chấm bù có Hoàn tác; ô về "chưa chấm", tuần thi và hệ quả về như cũ | D41a-7, 9b, 10, 14; bấm thử ba chỗ |
| E2 | Không xoá gì; bài tìm lại ở Lưu trữ | D41a-14 |
| F1 | Không thêm điều kiện chặn; nới đúng ô mang dấu 3, chưa có điểm | D41a-10, 11 |
| F3 | Web hiện ô bấm được theo cờ máy chủ; gọi thẳng API như bảng quyền | D41a-10, 11, 12, 13b |
| F4 | GV hết phân công vẫn giữ ô mình chấm lúc thi | D41a-10 |
| G2 | Chấm bù bài cũ không dùng làm SOS, Case mới; Case đã mở từ trước vẫn đóng theo điểm | D41a-7, 9b, 19 |
| G4 | Lớp kết thúc, HV nghỉ, lượt dời vì vắng, bài đặt tên riêng | D41a-1, 2, 11, 17, 18 |
| H1 | Công việc, nợ điểm, bảng lớp, trang Test, chuông dùng một mốc; không trùng Thiếu điểm | D41a-3b, 14, 17, CVM1-7 |
| H2, H3 | Số trên dòng bằng số dòng mở ra; chấm xong giảm ngay, Hoàn tác tăng lại | D41a-14, bấm thử |
| I2 | Đã thử, số ở trên | mục K22 |
| B, C, D | – | không đụng tuyến, lô, panel việc |

## Tốc độ + compute
Bản chép thật, trung vị 9 lần, nền → nhánh:

| Đường | Quản trị | Head | GVCN |
|---|---|---|---|
| `/my-work` | 93 → 92 ms, 58 câu | 94 → 92 ms, 65 câu | 47 → 47 ms, 45 câu |
| `/cham/lich-test` | 126 → 123 ms, 21 câu | 95 → 95 ms, 22 câu | 30 → 31 ms, 22 câu |
| `/cham/thieu-diem` | 128 → 109 ms, 11 câu | 92 → 78 ms, 11 câu | 16 → 15 ms, 11 câu |
| `/cham/qua-30-ngay?rows=1` (mới) | 32 ms, 6 câu | 31 ms, 6 câu | 16 ms, 6 câu |

Số câu các đường cũ không đổi. Đường mới có trần 6 câu ở `tocDoDuong.ts`; ở Test chỉ gọi khi khối đang mở hoặc đã chấm đủ. Hàm đêm: lượt đánh dấu đủ 50 lượt mất 1,2 giây (nền 1,0), 2.408 câu ghi và đọc, chỉ ở đêm đầu; đêm sau 0,6 giây. TD4-a chụp lại 8 băm, có ghi lý do.

## Phép kiểm
- Mới: `prDot41a.tests.ts`, D41a-1 đến 19.
- Sửa phép cũ theo luật mới, có ghi lý do tại chỗ: `prQuaHan30` (QH-0, 1, 3, 6), `prChamTrung` (QS-2, 3), `prDot40a1` (D40a1-10), `prN314`, `prDot7` (Dot7-2 chọn việc MT có từ hai ô), `keHoachTest` (Z2c-c), `prTheoDoiViec` (TDV-4 dựng khoá việc quá mốc), `suaLoiNong` (N1 (7), panel mới không có chân form), `prCvM1` (CVM1-6 mốc mới; CVM1-7 số badge mẫu: GV 7, 8, 10 bớt 2 việc, GV 15 bớt 1, đã đối chiếu từng khoá việc).
- Đã chạy theo lô 355 tệp phép kiểm có dính tới điểm, lịch, việc, quyền, lưới (tìm theo tên hàm đã sửa). 176 tệp chạy lại trên mã cuối, 179 tệp còn lại chạy trước hai commit chỉ sửa phép kiểm. Lượt cuối của mọi lô không còn phép đỏ. 337 tệp không dính thì chưa chạy, để PTA chạy trong check chung.
- `kiem-*` đạt: band, chu-em, css, esbuild, hook, hop-neo, khuon-panel, ten-hv, trao-doi-ph. `tsc` web sạch. `tocDo.run` 99/99.
- **Chưa kiểm được:** `kiem-chong-cat`, `kiem-o-soan`, `kiem-tran-chu`, `kiem-t8-cong-viec` cần Playwright, máy không có. Đã đo tràn bằng script riêng ở 1440 và 1280.
- Máy kiểm giao diện (`kiem.mjs`) trên bốn tệp chính: 5 chỗ "phải sửa", đều báo nhầm. Bốn chỗ là viền focus, nằm ở luật chung của `index.css`; một chỗ là thẻ bọc chặn sự kiện ở `NutDiemMt.tsx`, có từ trước.
- Chưa chạy `npm run check` đầy đủ.

## Để bấm thử cuối
- GV cũ (đã đổi phân công): Lưu trữ › Bài quá 30 ngày, chấm một ô, Hoàn tác, chấm lại; ô đã chấm phải hết bấm được sau khi đóng panel.
- GV Speaking: chấm S của MT0 ở lớp đã kết thúc.
- GVCN: chấm bù bài cũ khi HV đã thi MT sau, điểm thấp; không được có SOS, Case mới.
- GVCN: chấm bù khi HV chưa có MT sau; đủ điểm thì phải chốt như thường.
- Head: Lưu trữ khi có hơn 200 bài, cuộn và chấm liên tiếp nhiều dòng.
- GV bộ môn lớp thường: gõ "-" hoặc số lớn hơn tổng ở ô trong panel.
