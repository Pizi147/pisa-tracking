# Bàn giao Đợt 83b: Công việc, vi phạm, duyệt, chuông

Nhánh `claude/dot-83b-cong-viec`, nền `5ea0221f8`. Chưa đẩy, không PR, không migrate, không bảng mới. Luật: N601, N602 ① (ý 12, dòng luật nằm ở `plan.md` nhánh `claude/dot-83-dem-du-mon`). Phép kiểm: `server/src/tests/prDot83b.tests.ts`.

## Từng ý
Cả 12 ý đều có thật, không ý nào "không tái hiện". Ý 10 chỉ làm nửa đầu (xem "Cần PTA quyết").

| Ý | Gốc | Cách sửa | Phép kiểm |
|---|---|---|---|
| 1 | Mô tả, tên, Khẩn cấp, lịch sử của việc Xử lý vi phạm lưu theo HV, không theo đợt | Chữ của đợt trước ở lại lần xử lý cũ, đợt mới bắt đầu trống (`giaoViec.ts`, `xuLy.ts`) | 83b-1, 83b-1b |
| 2 | Việc con của Xử lý vi phạm, Đã thực hiện, SOS, việc khung bị coi là việc chính còn mở, nên bị ẩn | Việc con hiện thành dòng riêng khi việc chính không còn trong danh sách (`hieuLuc.ts`, `giaoViec.ts`, `mywork.ts`) | 83b-2 |
| 3 | Chỉ đổi tháng thì mốc so của máy chủ không đổi, nên người sau đè | Web gửi kèm tháng cũ, lệch thì báo 409. Cả bảng cấp bậc của lớp và hồ sơ HV | 83b-3 |
| 4 | Lưu xong chỉ báo đã lưu | "Đã lưu · Hoàn tác" ghi lại nội dung trước khi sửa. Làm cả hai form cùng kiểu: thẻ yêu cầu và đề xuất chuyển lớp | 83b-4 |
| 5 | Thẻ "Giữ PA của tôi" không có đường bỏ rút. Lần xử lý mới lấy lại số của đề xuất đã rút | Thêm Hoàn tác rút cho thẻ. Số của đề xuất đã rút không cấp lại | 83b-5a, 83b-5b |
| 6 | Tin gom ghi một lần rồi thôi | Lớp, HV sang người khác thì tin chưa đọc ẩn dòng đó, đếm lại tiêu đề; trả lại thì dòng hiện lại. Tin đã đọc giữ nguyên | 83b-6 |
| 7 | Không phân biệt đợt đã bỏ với không có việc | "Đợt Báo cáo PH này của {lớp} đã bỏ.", chỉ với người xem được lớp | 83b-7 |
| 8 | Đường theo dõi không gửi tên người phụ trách | Ghi "Admin" như dòng ở Công việc | 83b-8 |
| 9 | Web cắt chương trình từ mã lớp; mã đặt khác mẫu thì ra sáu ô của FT | Máy chủ gửi chương trình của lớp (`violations.ts`), không thêm request | 83b-9 |
| 10 | Nhắc việc không tô màu tỉ số | Màu theo `mucTienDo` như Công việc | 83b-10 |
| 11 | Tuyến, Đang theo dõi, panel Meeting lấy mức lưu ở Case; đầu khung, chip hồ sơ tính từ tín hiệu của lượt. Kỹ năng đạt lại hoặc Case đã xoá là lệch | Ba nơi đó dùng chung câu `sosLuotSql` của đầu khung | 83b-11 |
| 12 | Mô tả Case gộp cả HV khác hạn; cả dòng nằm ở nhóm của hạn sớm nhất, mà Quá hạn chỉ đếm HV đã trễ, nên HV chưa trễ không được đếm ở nhóm nào | Chỉ gộp HV cùng hạn (`khoaGopCua`, `gopViec.ts`), như Kết quả PA. Link gửi trước vẫn mở, vào dòng gấp nhất (`khoaMoTaBoHan`, `moViec.ts`) | 83b-12 |

Phép kiểm đỏ trước khi sửa, trừ 83b-4: viết sau khi sửa, chưa chạy trên mã cũ.

## Cần PTA quyết
1. **Ý 11, lượt chấm trước khi đổi cách làm tròn Writing (N169).** Lệch lúc đầu: 19 lượt, 7 đang mở; sau sửa còn 5 lượt, 1 đang mở. Bốn trong năm lượt thuộc nhóm N169: đầu khung giữ mức ghi lúc đó, Mô tả và bước "Hệ thống báo SOS" tính theo W làm tròn mới. Lượt đang mở: đầu khung SOS 2, Mô tả SOS 3. Lượt thứ năm đã đóng, tính lại thì không còn SOS. Khuyến nghị: để nguyên, vì N169 chốt Case đã tạo không tự đổi.
2. **Ý 10, "+n bước" ở bảng lớp.** Chưa đổi chữ vì khác cách đếm: bảng lớp đếm mọi bước đang chạy, hồ sơ HV đếm việc của người xem kèm Case. Khuyến nghị: giữ. Muốn một cách đếm thì bảng lớp phải đọc thêm Case.
3. **Ý 12, hai loại dòng còn làm tổng nhóm ít hơn đầu trang.** Đo trên bản chép ở bốn ngày 10, 18, 21, 24/12: Của tôi lệch ở 1 người, hồ sơ lớp ở 1 lớp, Tất cả ở 11 đến 13 người.
   - Dòng SOS: để nguyên theo N602.
   - Dòng "Trao đổi với PH" của Chuyển lớp: gộp HV khác hạn, cùng nguyên nhân với Mô tả Case. N602 chưa nói tới dòng này nên chưa đổi. Khuyến nghị: cũng chỉ gộp HV cùng hạn.

## Cần biết
- **Ý 1:** Bình luận của đợt cũ vẫn hiện ở đợt mới cho tới lần ghi đầu.
- **Ý 2:** số ở đầu trang không đổi, chỉ thêm dòng ở Tất cả.
- **Ý 3:** web bản cũ chưa tải lại thì không gửi tháng cũ, máy chủ không so.
- **Ý 4:** Hoàn tác trả lại nội dung, không trả hạn duyệt cũ: mỗi lần sửa hạn tính lại từ hôm nay, như trước.
- **Ý 6:** số việc, số Case trên tin là số lúc chuyển. Người nhận còn một ô của lớp thì dòng giữ nguyên. Tin hết sạch dòng thì bị xoá, Hoàn tác không dựng lại.
- **Ý 12:** số ở đầu trang không đổi, trước và sau bằng nhau ở cả bốn ngày đo. Bộ demo ngày 14 và 16/09: trước lệch ở Của tôi 1 người, Tất cả 3 người, hồ sơ lớp 1 lớp, đều do Mô tả Case; sau không còn. Bản chép bốn ngày đó không có dòng Mô tả Case nào gây lệch. Nhắc việc và số quá hạn khớp cả trước lẫn sau.
- **Ý 12:** không phép kiểm cũ nào phải đổi, trừ ảnh chụp `/my-work` ở `tocDo.run.ts` (TD4-a): chụp lại 8 trong 11 băm. Tắt đúng chỗ sửa thì cả 11 băm trùng ảnh cũ, nên không có gì khác bị đổi theo. Việc trong cùng ngày mà khác giờ cũng tách dòng.

## Câu hỏi logic (K19)
| Mã | Trả lời | Phép kiểm |
|---|---|---|
| C3 [M] | Việc hiện thêm ở Tất cả là việc hộp Chọn người đã đếm. Cộng các nhóm bằng đầu trang, trừ hai loại dòng ở "Cần PTA quyết" 3 | 83b-2, 83b-12 |
| D1 [M] | Tin của đợt đã bỏ nói rõ đợt đã bỏ | 83b-7 |
| E1 [B] | Ba form sửa đề xuất có Hoàn tác | 83b-4, bấm thật |
| E5 [M] | Rút rồi Hoàn tác trả thẻ, PA về trước khi rút; số cũ không bị lần khác chiếm | 83b-5a, 83b-5b |
| F3 [M] | Không đổi quyền. Câu "đợt đã bỏ" chỉ cho người xem được lớp | 83b-7 |
| G2 [M] | Đợt vi phạm mới không mang chữ của đợt cũ | 83b-1 |
| G3 [M] | Lớp, HV được trả lại thì dòng trong tin về | 83b-6 |
| H1 [M] | Mức SOS một câu chung; màu tỉ số một hàm chung | 83b-10, 83b-11 |
| I1 [M] | Không migrate | |

## Tốc độ + compute
- **`/my-work`** trên bản chép, 16 nhóm vai, Của tôi và Tất cả: số câu không đổi, 0 dòng mất, 0 dòng thêm (bản chép chưa có việc con nào rơi vào ca này). Thời gian cộng lại 8,2 giây trước, 8,7 giây sau, trong khoảng dao động giữa các lần đo.
- **Khi có việc con của việc khung** (thêm dữ liệu giả vào bản chép): Tất cả thêm đúng các việc con đó (46 đến 50 dòng), thêm 3 câu, ví dụ 102 lên 105. Số ở đầu trang không đổi.
- **Lưu phân công GV:** không thêm lượt mạng (đọc tin gom kèm trong câu đọc tin sẵn có). Đổi TVV: thêm 1 câu đọc. Chỉ khi có tin gom phải sửa mới thêm câu.
- **Ý 11:** thay câu con, không thêm câu. Ý 12 chỉ đổi khoá gộp, 0 câu. Các ý khác không thêm câu, không thêm request lúc mở màn.

## Đã kiểm
- Khoảng 270 tệp phép kiểm liên quan, typecheck máy chủ và web, mười bước `kiem-*`, phép đo tốc độ đường API (99 câu, đạt hết). Không chạy `npm run check` đầy đủ.
- Chạy lẻ gói thì `sosV3`, `keHoachTest`, `prSos`, `prYt4` có 14 câu đỏ, `prOv12c` có 2 câu đỏ; mã nền `5ea0221f8` chạy cùng gói cũng đỏ đúng các câu đó.
- **`prDot61f` câu D61-82 đỏ từ mã nền, kể cả khi chạy riêng, nên check đầy đủ sẽ đỏ.** Commit nền Đợt 83 thêm ô kỹ năng vào khối Công việc ở hồ sơ HV (`viecHocVien.ts`), phép kiểm còn chờ dữ liệu không có `kyNang`. Không thuộc 83b nên chưa sửa.
- `kiem.mjs` (thiet-ke): 7 chỗ "phải sửa" đều có từ trước, không ở dòng vừa sửa.
- App thật, 1440 nền tối: ý 4 (ba form: sửa, lưu, Hoàn tác, nội dung về như cũ), ý 9, ý 10, ý 12 (GV bộ môn: trước 3 + 5 trong khi đầu trang ghi 9, sau 3 + 6; mở dòng gộp và mở link cũ đều được).

## Ảnh
`docs/anh/dot-83b/` (không commit), 1440 nền tối: `9-*`, `10-*`, `12-*` có trước và sau; `4-*` là lúc vừa lưu ở ba form.

## Để bấm thử cuối
1. GVCN: xử lý xong một đợt vi phạm có gõ Mô tả, GV ghi vi phạm mới; khung mới trống, mở lần cũ vẫn thấy chữ cũ (chưa bấm trên app thật).
2. Head, Công việc › Tất cả: việc con còn mở của một lần xử lý đã xong hiện thành dòng riêng (chưa bấm trên app thật).
3. Hai người mở bảng cấp bậc cùng lớp, cùng đổi tháng một HV: người sau thấy câu báo (chưa bấm trên app thật).
4. GV: rút thẻ "Giữ PA của tôi" rồi Hoàn tác (chưa bấm trên app thật).
5. GV nhận lớp qua tin gom, chưa đọc; Head chuyển lớp đó sang người khác: tin bớt dòng (chưa bấm trên app thật).
6. Người theo dõi Báo cáo PH: mở việc thấy "Admin"; bấm tin của đợt đã bỏ thấy câu báo (chưa bấm trên app thật).
7. HV có SOS: mức ở đầu khung, Tuyến, panel Meeting bằng nhau (mới so bằng dữ liệu).
