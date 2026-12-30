# Bàn giao Đợt 69: thang bậc vi phạm của lộ trình RF (N568)

Nhánh `claude/dot-69-bac-rf-1547e3`. **Có migrate** (`server/src/migrate/prDot69.ts`, xem dưới). Chưa chạy `npm run check` (PTA chạy khi gộp).

## Đã làm: thang bậc RF
- HV lộ trình RF đi thang RP1 › WL1 › RP2 + M › WL2 › RP 3.1 › RP 3.2…; lộ trình khác giữ nguyên từng chữ.
- Hai mã mới: `rp_1` (bậc 1), `rp_2_meeting` (bậc 4). Số bậc giữ như cũ nên so bậc, thống kê không đổi.
- Lộ trình lấy từ `learning_cycles.route` của lộ trình đang tính (`EmYThuc.rf`), không theo lớp, không thêm câu SQL nào.
- `kindCuaBac`, `bacKeTiep`, `dongThang`, `bacHoacNgoaiThang` nhận `rf` **bắt buộc**: nơi gọi mới quên lộ trình thì `tsc` đỏ.
- Danh sách bậc của một HV lấy ở một hàm `thangCua(rf)`.
- Máy chủ chặn khai RF ở bậc 2, 5 (400) và chặn đề xuất mã không thuộc thang của HV.
- Thẻ duyệt của HV RF mang `rf: true` trong `du_lieu` để thẻ đọc đúng tên bậc; HV khác không thêm gì.
- "Khai cấp bậc" cả lớp: mỗi HV hàng chip theo thang của mình. Chọn lẫn hai thang thì "Đặt bậc" chỉ có các bậc chung, ghi cả hai tên ("RP 1.1 / RP1").
- Thống kê, Excel: RP1 cộng vào dòng RP 1.1, RP2 + M cộng vào dòng RP 2.1 + M. Nút "?" ở Phân tích và Hướng dẫn (GV, Head, CX) có thang RF.

## HV RF đang có bậc từ trước (lời chủ SP sau N568)
RP 1.1, RP 1.2 → RP1 (kế WL1); RP 2.1 + M, RP 2.2 → RP2 + M (kế WL2). Chỉ đổi tên, không nâng ai.
- **Bậc của HV** quy ở một chỗ, `bacTheoThang` trong `trangThai.ts` (cả bậc đã khai). HV lớp thường ở RP 1.2 sang RF cũng thành RP1; lần xử lý của lớp thường giữ tên RP 1.2.
- **Lần xử lý** thuộc lộ trình RF: migrate đổi `kind`, mã cũ giữ ở cột mới `kind_goc`. Khoảng 40 câu SQL đọc `kind` nên đổi lúc hiện dễ sót.
- **Đổi lộ trình đang học** sang hoặc rời RF, kể cả Hoàn tác: trigger `trg_lo_trinh_rf_bac` đổi mã theo, rời RF thì về mã cũ.
- Migrate chỉ ghi `kind`, `kind_goc`: không thêm lần, việc, họp, tin, thẻ (Đ69-5 so cả 10 bảng). Chạy lại không làm gì. Lùi bản: chạy `LUI_DOT69` (`prDot69.ts`), trả cả lần xử lý RF ghi sau khi lên bản về mã thang thường.
- Tên lưu sẵn ở việc báo PH, thẻ duyệt, câu máy ghi trong Mô tả: đọc theo mã bây giờ, không ghi lại dữ liệu (`NHAN_BP_SQL`, `noteTheoTen`).
- Nhật ký hệ thống và tin chuông đã gửi giữ chữ lúc ghi.
- Lần cũ RP 2.2 đổi tên thành RP2 + M không sinh việc họp.

Trên bản chép, sau so với trước (HV chưa lưu trữ): 14 HV RP 1.1 → RP1, 2 HV RP 1.2 → RP1, 3 HV RP 2.1 + M → RP2 + M, 35 HV RF chưa có bậc giữ nguyên; HV ngoài RF không ai đổi. 15 lần xử lý đổi mã, việc báo PH của cả 15 đã xong từ trước. (Số này tính cả bậc đã khai nên lớn hơn số đếm theo lần xử lý.)

## Lỗi mất bậc ở Sửa cấp bậc
Nguyên nhân: panel chọn sẵn bậc **khai lúc đầu**; lưu lại bậc đó thì các lần xử lý trước lúc lưu không còn được tính. Bản chép có 90 HV có lần xử lý sau lúc khai, là nhóm gặp lỗi khi sửa.
- Hai panel (một HV, cả lớp): chọn sẵn, đánh dấu, so "chưa đổi gì" và câu "Lần xử lý kế tiếp" theo bậc **đang có**; gửi kèm `bacDangCo`. GVCN có thẻ đang chờ vẫn thấy nội dung đã gửi.
- Máy chủ: `bacDangCo` khác bậc thật → 409. Trang mở từ trước (không gửi) mà gửi lại bậc khai cũ thấp hơn bậc đang có → 409, ghi chú đang gõ giữ. Hạ bậc có chủ ý vẫn được.
- HV đã quá WL2: có thêm chip đúng bậc đang có để chỉ sửa ngày / tháng; vẫn không khai được bậc khác quá WL2.
- Thẻ Head ghi "bậc đang có → bậc xin"; thẻ cũ thiếu số này hiện như trước.
- Thẻ đang chờ mà bậc của HV đổi: thẻ tự đóng, người gửi nhận tin "Tự đóng: Bậc đã đổi sau lúc gửi…". Lần "Không nâng bậc VP" không đổi bậc nên thẻ vẫn sống. Thẻ gửi trước bản này cũng được xét, tính bậc tới lúc gửi.
- Hoàn tác (một HV, cả lớp) trả cả mốc sửa trước đó nên bậc về đúng; Head huỷ quyết định vốn đã trả đúng dòng khai. Lần sửa lưu trước khi lên bản không có mốc trong nhật ký nên không Hoàn tác được nữa, chỉ báo lỗi, không làm mất bậc.
- Không sửa dữ liệu cũ: HV đã mất bậc vì lỗi này trước đây không tự trở lại.

## Sửa sau khi PTA rà mã
- **Chỉ đổi tháng hoặc ghi chú không phải xác nhận lại bậc** (PTA quyết 30/12): bậc gửi lên bằng bậc đang có thì bậc khai, mốc sửa, người sửa giữ nguyên. Sau đó thu hồi lần xử lý thì bậc về đúng. Áp cho Head sửa thẳng, GVCN gửi rồi Head duyệt, thẻ hết hạn tự chốt, cả lớp, HV đã quá WL2.
  - Hoàn tác đọc người lưu và ngày lưu ở nhật ký (dòng khai không còn đổi mốc). Dòng khai đã được Head duyệt sửa tháng thì GVCN không Hoàn tác lần khai để xoá được.
  - Hệ quả: dòng "khai {ngày}" giữ ngày xác nhận bậc, không nhảy theo ngày đổi tháng. Hai người cùng mở bảng cả lớp và cùng đổi tháng một HV thì người lưu sau thắng, không báo.
- Huỷ quyết định, Hoàn tác không so và không trả lại mã bậc (`kind`, `kind_goc`) của lần xử lý. Đã rà mọi câu ghi: chỉ trigger và migrate đổi mã, nên không quyết định nào dựa vào nó.
- Thẻ Sửa cấp bậc và Thu hồi đang chờ đọc tên bậc theo lộ trình bây giờ. Lúc Head duyệt, từ chối hoặc máy tự chốt thì ghi lộ trình lúc đó vào thẻ, nên Đã xử lý giữ như lúc quyết.
- Thẻ gửi trước bản này hiện bậc đang có, không tự đóng khi bậc chưa đổi.
- Khôi phục từ Thùng rác (lần xử lý, hoặc cả HV) đặt lại mã theo lộ trình bây giờ, cả hai chiều.
- Sửa cấp bậc một HV đọc trạng thái Ý thức một lần thay vì hai.

## Cách hiểu đã chọn (PTA, chủ SP xem lại nếu khác ý)
1. Chữ "RP1", "RP2" trước đây tự đổi thành "RP 1.1", "RP 1.2" khi hiện. Nay để nguyên, vì là tên bậc của RF.
2. Lớp đã kết thúc: bậc gọi theo tên của lần xử lý ở lớp đó.
3. Hai câu gợi ý ở ô ghi chú khai bậc đổi ví dụ "RP 1.1", "RP 1.2" thành "WL1" để đúng cho cả hai thang.

## Phép kiểm
- Mới: `prDot69.tests.ts`, 29 ca, đỏ trước rồi xanh. Đ69-14 xanh ngay từ đầu ở máy chủ (lỗi nằm ở panel, Đ69-20 giữ panel); Đ69-19 so bậc tính bằng SQL của luật tự đóng thẻ với bậc của hồ sơ.
- Cũ phải đổi:
  - `prDot10b` (2 chỗ đầu): "RP1" trần không còn đổi thành "RP 1.1" (mục 3 ở trên).
  - `prYt4`: thêm tham số `false` khi gọi hàm, giá trị mong đợi giữ nguyên; ca "Khai bậc" đọc mã nguồn, trỏ sang danh sách bậc theo thang HV.
  - `catBaoPh0.ts` (bộ cắt lược đồ cũ), `prYt4`, `prGiaoViec`: biết cột `kind_goc`, trigger mới; chạy thêm migrate Đợt 69 khi so cột.
  - `prOv7a`, `prOv13d`: mỗi tệp một chỗ GVCN gửi đúng bậc HV đang có. Nay đó là "chưa đổi gì", nên ca gửi kèm tháng hoặc gửi bậc khác; điều kiểm giữ nguyên.
  - `yThuc`: danh sách cột có `kind_goc`; ca dựng dữ liệu cũ bỏ trigger mới trước khi migrate (dữ liệu cũ thật không có trigger này).
  - `tocDo.run`: khai trigger mới ghi `discipline_measures`. Đã rà: không chỗ nào nhớ tạm bảng này.
  - `prDot10b` thêm một chỗ: ca soát tên bậc cũ trong mã nguồn cho phép "RP1", "RP2".
- Đã chạy lại 262 tệp phép kiểm có đụng vi phạm, họp, báo PH, duyệt, phân tích, bản Anh, deploy: đạt hết sau khi sửa. `tocDo.run.js` 99/99, `tsc` web sạch, `kiem-css` sạch.
- `kiem.mjs` còn 3 mục "phải sửa" đều có từ trước, không nằm ở dòng đợt này sửa.

## Tốc độ + compute
Không thêm request. Cột `route` đã có sẵn trong câu đọc lộ trình. Lưu Sửa cấp bậc thêm một câu đọc theo khoá (mốc sửa cũ để Hoàn tác), bớt một lượt đọc trạng thái. Hộp Chờ duyệt thêm một câu cho cả lô, chỉ khi có thẻ Sửa cấp bậc đang chờ. Khôi phục từ Thùng rác thêm hai câu theo khoá, chỉ khi có lần xử lý.

## Để bấm thử cuối
Lớp có cả HV RF và HV lộ trình khác, vai GVCN, Head, TVV:
1. HV RF chưa có bậc: xử lý lần lượt tới RP 3.1. WL1, WL2 thiếu thư thì bị chặn. RP2 + M sinh Xếp lịch họp và Kết quả họp với PH.
2. TVV mở Trao đổi với PH: tên bậc là RP1, RP2 + M.
3. HV RF gửi "Không nâng bậc VP" và "Vượt bậc": thẻ của Head ghi đúng tên bậc và bậc kế.
4. Thu hồi lần WL1 của HV RF: câu hỏi ghi bậc về RP1.
5. Khai cấp bậc cả lớp, chọn một HV RF và một HV khác, "Đặt bậc": mỗi HV nhận đúng tên bậc; Hoàn tác được.
6. Phân tích › Ý thức, Excel: tổng số lần xử lý không lệch sau khi có RP1, RP2 + M.
7. HV RF trước đây ở RP 1.2: hồ sơ, Lịch sử, Tuyến ghi RP1, bậc kế WL1.
8. HV khai "Chưa có xử lý vi phạm" rồi bị xử lý một lần: mở Sửa cấp bậc thấy sẵn bậc đang có; chỉ đổi tháng rồi lưu (Head) hoặc gửi (GVCN), bậc giữ nguyên; Hoàn tác về đúng như trước.
9. GVCN gửi sửa bậc, rồi xử lý thêm một vi phạm: thẻ của Head tự đóng, GVCN có tin.
10. HV đang RP 1.1 trên web, Head chỉ đổi tháng rồi thu hồi lần xử lý: bậc về như lúc khai, tháng mới giữ.
