# Bàn giao Đợt 25a: vi phạm, Case, điểm, số SOS

Nhánh `claude/dot-25a-vi-pham-case`. Phép kiểm mới ở `server/src/tests/prDot25a.tests.ts`. Không migrate, không chạm DB thật. Mỗi việc một commit, mỗi phép kiểm đều đã thấy đỏ trên mã cũ rồi xanh (riêng D25a-6 kiểm một tính năng mới, mã cũ chưa có gì để chạy).

## Từng việc

| Việc | Gốc lỗi | Cách sửa | Phép kiểm |
|---|---|---|---|
| a1 · Hai người cùng sửa Case | Web luôn gửi giờ lúc mở panel, nên sau lỗi 409 bấm lại vẫn lỗi. Câu báo ghi giờ UTC | Máy chủ trả kèm chữ người kia và mốc mới. Ô hiện chữ đó, giữ chữ đang gõ, có hai nút "Lưu đè" và "Lấy bản mới". Giờ Việt Nam | D25a-1a, 1b |
| a2 · Hoàn tác kết quả PA Tutor | Bản nháp dùng để Hoàn tác thiếu các dòng buổi Tutor | Nháp giữ đủ a / b, hình thức, đánh giá, Nội dung | D25a-2a, 2b |
| a3 · Hộp "Tạo lần mới" | Vi phạm không tích bị coi là đã ghi nhận | Vi phạm đó ở lại hàng chờ (N406 ①): lưu thẳng, gửi Head, Head duyệt, Head tự lưu. Đường khác giữ N246 | D25a-3a, 3b, 3c |
| a4 · Nút đếm ngược | Nút đổi hẳn chữ khi đếm | Luôn là "Tạo lần mới · 5s" | D25a-4 |
| a5 · Vi phạm đã xoá | Chỉ Thùng rác của Quản trị khôi phục được | Lịch sử vi phạm có dòng đã xoá kèm nút Khôi phục trong 30 ngày, cho người xoá, GVCN, Head cùng chi nhánh (N406 ②). Máy chủ kiểm quyền cả lúc đọc lẫn lúc bấm | D25a-5a, 5b, 5c |
| a6 · Hai lần cùng chờ duyệt | Thẻ không có gì để phân biệt | HV có từ hai thẻ chờ: mỗi thẻ thêm ngày gửi và vài chữ đầu của lý do (N406 ③) | D25a-6 |
| a7 · Sửa điểm lên đạt | Case tạm bị xoá kể cả khi đã có Mô tả | Case có Mô tả vào lịch sử "Đã rút (sửa điểm)"; điểm xuống lại thì mở đúng Case cũ, số Case không tăng (N406 ④). Case trống vẫn tự mất. Nhập dần mà nhập nốt thì Overall đạt không phải sửa điểm: Case tạm vẫn vào Thùng rác như N271 ⑤, kể cả đã có Mô tả, khôi phục được | D25a-7a, 7c, 7d, 7e, STP-8 (`prN271`, `prSosTamPa`), `prOv13a` |
| a8 · "Vi phạm chờ 0" | Chỉ đếm vi phạm bắt buộc xử lý, bỏ sót vi phạm Mới | Đếm cả hai, 0 thì ẩn dòng | D25a-8 |
| a9 · Số tab Đã xoá | Số đếm mọi chi nhánh, danh sách lọc theo chi nhánh đang chọn | Số theo cùng chi nhánh | D25a-9 |
| a10 · Đang SOS khác hàng lớp | Hàng lớp lấy Target của lộ trình khi bài chưa có, Đang SOS thì không | Đang SOS lấy cùng cách (N408 ①). Không đổi đường sinh Case, số Case không đổi | D25a-10 |
| a11 · Dòng "Chờ Head duyệt" | Xin xoá kết quả PA và xin Không theo dõi gửi xong thì panel không ghi gì | Cả hai có dòng trạng thái kèm ngày gửi; người gửi rút lại được (N408 ②). Xoá Case, xoá PA, đổi PA, đề xuất PA đã có dòng từ trước | D25a-11 |
| a12 · Mã thừa | Ba phần ở `BangLan.tsx` không ai gọi | Gỡ, kèm ba câu dịch chỉ chúng dùng. Đường `GET /y-thuc/bao-ph/:id` vẫn còn hai panel dùng nên giữ | D25a-12 |

### Soi thêm
- **Đang SOS ghi "Từ W1 FEB 2027": có gốc, đã sửa.** Cột "Từ" lấy tuần muộn nhất của cả bài, nên một kỹ năng dời sang tháng 2 kéo mốc theo. Nay lấy tuần thi muộn nhất của các kỹ năng đang dưới kỳ vọng. Tệp xuất danh sách cũng đổi theo. Không thêm câu SQL. Phép kiểm D25a-13.
- **Case ghi W3 DEC, bảng điểm W4 DEC: đúng luật, không sửa.** Case ghi tuần thi của đúng kỹ năng đó (N383). Bảng điểm ghi tuần xong cả bài, tức tuần muộn nhất. Hai số khác nhau khi các kỹ năng thi khác tuần.

### Bổ sung sau khi vào main (N420, PR riêng)
- **Người phụ trách Case tự xoá kết quả PA, không cần Head.** Trước đây kết quả của PA theo quy chế dùng chung quyền với xoá PA nên phải xin Head. Nay có quyền riêng `quyenXoaKetQua`, dùng cho nút, lúc xoá và lúc khôi phục. Thẻ xin xoá đang chờ thì tự đóng; Hoàn tác mở lại thẻ. Xoá PA và xoá Case không đổi. Phép kiểm: XCP-8, XCP-12 (`prXoaCasePa`), D25a-11.
- Case chưa có người phụ trách: GV vẫn phải xin Head như cũ.
- Để bấm thử cuối: GV phụ trách xoá kết quả của PA theo quy chế rồi bấm Hoàn tác; GV không phụ trách Case đó vẫn thấy "Đề nghị Head xoá kết quả".

### Bổ sung: Đang SOS chỉ lộ trình đang học (N423, PR riêng)
- **Lỗi:** HV lớp thường lên lớp mới, chưa có điểm, vẫn ở Đang SOS theo bài Final của lớp cũ; chip ở hàng lớp thì không. Bộ demo lệch 7 HV.
- **Sửa ở gốc:** câu đọc lượt (`attemptsNewestFirstGoc`) chọn lộ trình như `standingFor`; mọi nơi dùng `latestAttempts` đi cùng. 0 câu SQL thêm, không đụng đường sinh Case.
- **Phép kiểm:** D25a-14 (thấy đỏ rồi xanh); L-2-1 đổi theo luật mới; S3-d so lại với câu con.

## Cần chủ SP quyết
1. **Vi phạm đã xoá, người xoá đã rời lớp:** hiện không còn khôi phục được, vì người đó không xem được HV nữa. GVCN và Head vẫn khôi phục được. Khuyến nghị: giữ như vậy.

## Cần PTA thử trên bản chép
1. **a10:** 14 HV, 18 bài có Target điền sau khi thi. Ở từng lớp Fast Track, số Đang SOS bằng chip hàng lớp; tổng số Case trước và sau khi mở trang bằng nhau.
2. **a7:** một HV có Case tạm đã có Mô tả: sửa điểm của chính kỹ năng đó lên đạt khi bài còn thiếu điểm kỹ năng khác, Case vào lịch sử "Đã rút (sửa điểm)"; sửa điểm xuống lại, đúng Case cũ mở lại, số Case không tăng.
3. **a5:** vi phạm đã xoá trong 30 ngày hiện ở Lịch sử vi phạm của HV, đúng chi nhánh.
4. **a9:** với chi nhánh từng ghi "Đã xoá 31" mà mở ra 0 dòng: hai số bằng nhau.
5. **Cột "Từ":** Đang SOS không còn dòng nào ghi tuần ở tương lai khi kỹ năng dưới kỳ vọng đã thi.
6. **N423:** ở mọi lớp, số Đang SOS bằng số chip SOS ở hàng lớp; ghi lại số Đang SOS toàn hệ thống trước và sau (sẽ giảm); tổng số Case không đổi.

## Để bấm thử cuối
1. Hai GV cùng mở một Case, sửa Mô tả rồi lần lượt lưu. Người sau thấy chữ người trước, chữ mình còn nguyên; thử cả "Lưu đè" và "Lấy bản mới".
2. GV ghi kết quả PA Tutor hai dòng, lưu, bấm Hoàn tác: mọi ô về như trước.
3. GVCN có lần xử lý đang chờ, bấm "Tạo lần mới", chỉ tích một vi phạm: vi phạm còn lại vẫn ở Chờ xử lý.
4. GV xoá một vi phạm, đợi hết giờ Hoàn tác, mở Lịch sử vi phạm và bấm Khôi phục. Thử lại bằng GVCN, Head và một GV không liên quan (không thấy nút).
5. Head mở Chờ duyệt khi một HV có hai lần cùng chờ: phân biệt được hai thẻ.
6. GV sửa điểm lên đạt rồi xuống lại ở HV có Case đã mô tả.
7. GV xin xoá kết quả của PA theo quy chế, và xin Không theo dõi một Case: panel ghi dòng chờ, bấm "Rút lại" thì về như cũ.
8. Head, Quản trị mở Lưu trữ, đổi chi nhánh: số ở tab Đã xoá bằng số dòng.
9. GVCN mở chip Ý thức ở hàng lớp của HV không còn vi phạm chờ: không có dòng "Vi phạm chờ".

## Bảng K19

| Mã | Trả lời | Phép kiểm |
|---|---|---|
| A4 | Điểm lên rồi xuống lại mở đúng Case cũ, không sinh Case thứ hai | D25a-7a, 7c, 7d |
| E1, E2 | Vi phạm đã xoá khôi phục được trong 30 ngày ở ngay hồ sơ HV. Yêu cầu gửi Head rút lại được | D25a-5a, 5c, 11 |
| E5 | Hoàn tác kết quả PA Tutor trả đủ mọi ô | D25a-2a, 2b |
| F1 | Không thêm chặn. a1 bỏ thế kẹt: sau lỗi 409 luôn lưu được tiếp | D25a-1a, 1b |
| F2 | Ô bị trùng lưu hiện chữ người kia và hai nút đi tiếp ngay tại ô | D25a-1b |
| F3 | Máy chủ kiểm quyền Khôi phục cả lúc đọc lẫn lúc ghi: GV lớp khác, GV cùng lớp không xoá, Head chi nhánh khác đều 403 | D25a-5b |
| F4 | Người xoá rời lớp thì GVCN, Head khôi phục | D25a-5a, 5b |
| G2 | Đang SOS lấy Target của đúng lộ trình của bài | D25a-10 |
| H1 | Đang SOS và hàng lớp cùng Target, cùng lộ trình (N423); số tab Đã xoá cùng tập với danh sách | D25a-8, 9, 10, 14 |
| H2 | Bấm tab Đã xoá mở đúng số dòng đã ghi | D25a-9 |
| U5 | Bỏ dòng "Vi phạm chờ 0" | D25a-8 |

**Tốc độ + compute:** không thêm request.

| Đường | Trước | Sau | Vì sao |
|---|---|---|---|
| `GET /y-thuc?pham-vi=tat-ca` (Quản lý / Quản trị / GVCN) | 29 / 28 / 29 câu | 30 / 29 / 30 câu | a5: một câu đọc vi phạm đã xoá của HV |
| Hoàn tác kết quả PA Tutor | n | n + 1, trần 108 | a2: đọc các dòng Tutor trước khi đảo |
| Bỏ Case tạm khi sửa điểm | n | n + 1 | a7: xem Case có Mô tả chưa |
| `GET /cases/:id` | không đổi | + 1 chỉ khi Case có kết quả PA theo quy chế / Bổ trợ; đo 30, trần 80 | a11 |
| `GET /thung-rac/dem`, Công việc, Đang SOS, danh sách lớp | không đổi | không đổi | a8, a9, a10, cột "Từ" |

**Chú thích `ponytail:` / `shortcut:` mới:** không có.

## Kiểm đã chạy
- `npm run check` đầy đủ trên `514d38c` (đã gộp origin/main có 25c): **EXIT 0**. 9012 phép máy chủ, 98 phép tốc độ, 5 phép SQLD đều đạt, SQLD không bị bỏ qua; đủ 9 bước `kiem-*`. Sau đó chỉ thêm tệp bàn giao này.
- Phép mới của đợt: 23 (D25a-1a … D25a-13).
- Chạy riêng đã xanh: `prDot25a`, `prN271`, `prOv13a`, `prSosTamPa`, `prSos`, `prS3CauCon`.
- Máy kiểm giao diện (`kiem.mjs`): Hallmark và 21st chạy được, chỗ báo đều có từ trước, trừ ký hiệu ⚠ theo mẫu báo lỗi sẵn có. **Impeccable KHÔNG KIỂM ĐƯỢC** (phải tải thêm tệp chạy).
- Ảnh trước / sau 1440, dữ liệu demo: 9 cặp, để ngoài kho; đã mở xem cả 9 ảnh mới, ảnh cũ mới xem của a1. a2, a7, a10, a12 không đổi hình.
