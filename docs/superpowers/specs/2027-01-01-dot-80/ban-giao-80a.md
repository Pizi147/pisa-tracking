# Bàn giao Đợt 80a: Công việc, Nhắc việc, tuyến, vi phạm

Nhánh `claude/dot-80a-cong-viec`, nền `c8850c121`. Chưa đẩy, không PR, không migrate, không bảng mới. Luật: N596 (`plan.md`). Phép kiểm: `server/src/tests/prDot80a.tests.ts`.

## Từng câu
| Câu | Gốc | Cách sửa | Phép kiểm |
|---|---|---|---|
| 1 | Nút Nhắc việc đếm "Hôm nay + Muộn" rồi cộng thẻ chờ duyệt; menu đếm "quá hạn + còn tối đa 2 ngày" (N148) | Nút dùng đúng hàm đếm của menu (`demDongViec`). Chờ duyệt thành số riêng ở góc trái nút, bằng số ở tab Chờ duyệt; có thẻ quá hạn thì đỏ | 80a-1, 80a-2, 80a-3 |
| 4 | Việc làm ở hồ sơ HV không báo cho số ở menu, chờ lượt tải sau | Hồ sơ tải lại thì so khoá "việc của bạn" trước và sau: mất thì trừ ngay, Hoàn tác thì trả lại. Việc mới hoặc dòng chung nhiều HV thì tải `/my-work` ngay | 80a-4, 80a-5, 80a-6 |
| 7 | Mỗi lần "Xem thêm" chỉ thêm 10 dòng | Lần đầu 10, từ lần hai 50. Nút ghi đúng số sẽ mở. Thu gọn thì về như lần đầu | 80a-7 |
| 8 | Thanh trong khung SOS biến mất khi người xem không có việc | Cùng chỗ đó ghi "Chờ {tên}" kèm việc, hạn sớm nhất trước. Mở được thì bấm vào, không thì là dòng chữ. Không ai phải làm thì không có thanh | 80a-8 |
| 14 | Hai chỗ tự ghi tên khác: dòng việc "Chỉ nhắc nhở", nhãn vi phạm "Khác" | Cả hai lấy tên chung "Không nâng bậc VP" (`TEN_KHONG_NANG`). Câu Mô tả "Chỉ nhắc nhở, không report" giữ nguyên | 80a-9, D61-8 |
| 16 | Tin "Bạn nhận lớp" không nói về phiếu bàn giao của GVCN đã nghỉ | Tin thêm "phải viết n phiếu bàn giao, hạn dd/mm/yy", lấy từ đúng việc Bàn giao của người nhận. Ở tin lẻ, tin gom, và khi tin nhận lớp được viết lại | 80a-10 đến 80a-13 |
| 17 | GVCN lớp đến mở việc chính Chuyển lớp thì Tuyến trả 404 | `xemTuyen` mở thêm cho GVCN đang phụ trách lớp đến, bản rút gọn như N566 | 80a-14 |

Trên mã cũ, 13 trong 14 phép kiểm mới đỏ. 80a-6 xanh sẵn: nó chỉ giữ điều câu 4 dựa vào (khoá ở hồ sơ trùng khoá ở Công việc).

Mã được sửa trước, phép kiểm viết sau rồi chạy ngược trên mã cũ để thấy đỏ.

## Cần biết
- **Câu 1:** số chờ duyệt ở nút là toàn bộ thẻ đang chờ, không chỉ thẻ tới hạn như trước. Hộp Nhắc việc giữ nguyên: mục Quá hạn trong hộp vẫn gộp thẻ duyệt quá hạn, nên có thể lớn hơn phần việc ghi ở nút.
- **Câu 1, sửa kèm:** khi trang còn cuộn được và hộp đang mở, số ở nút bị mép phải màn hình cắt (có từ trước). Đã dời số vào trong.
- **Câu 16, N83:** GVCN cũ còn đi dạy thì phiếu cũ vẫn là việc của họ, nên tin của GVCN mới không ghi. Riêng quyết định ra đúng ngày đổi GVCN: việc đã thuộc GVCN mới nên tin có ghi.
- **Câu 16:** thông báo đẩy ra điện thoại gửi trước lúc gom, nên người chỉ nhận một lớp có thể thấy bản đẩy chưa có phần phiếu. Chuông trong app thì đủ.
- **Câu 17:** lần chuyển sang nhiều lớp thì GVCN của lớp nào trong đó cũng xem được. Bản rút gọn không có tên HV; tên việc ở đầu Tuyến có số HV và mã lớp đến (từ ba lớp thì chỉ ghi số lớp).

## Quyền ở câu 17
| Ai | Xem Tuyến |
|---|---|
| GVCN đang phụ trách một lớp đến | Được: tên bước, người, hạn, trạng thái |
| GVCN lớp khác, GV bộ môn lớp đến, GVCN cũ của lớp đến, GVCN chi nhánh khác | 404 |
| Thôi GVCN, hết vai, hoặc quyết định sang lớp mình đã huỷ | 404 |
| Nội dung bước, theo dõi, bình luận, tệp | Vẫn chặn với GVCN lớp đến |

Gói trả về không có nhận xét, số điện thoại, tên HV, đường dẫn hồ sơ.

## Câu hỏi logic (K19)
| Mã | Trả lời | Phép kiểm |
|---|---|---|
| C3 [M] | Số ở nút bằng số ở menu, với mọi người trong dữ liệu demo | 80a-1, 80a-2 |
| D1 [M] | "Chờ {tên}" mở đúng bước hoặc Case như bấm ở Tuyến | 80a-8 |
| F3 [M] | Chỉ nới một đường đọc `xemTuyen`; gọi thẳng các đường khác vẫn 404 | 80a-14, 67b-11 |
| H1 [M] | Nút và menu chung `demDongViec`; kết quả xử lý chung `TEN_KHONG_NANG`; số phiếu lấy từ `viecBanGiao` | 80a-2, 80a-9, 80a-10 |
| I1 [M] | Không migrate | |

## Tốc độ + compute
- Câu 1, 7, 8, 14: không thêm request, không thêm câu SQL.
- Câu 4: ca thường không thêm request; chỉ việc mới hoặc dòng chung mới tải `/my-work` một lần.
- Câu 16: thêm một lượt đọc việc Bàn giao cho mỗi lớp có GVCN mới, chỉ lúc phân công hoặc chuyển người.
- Câu 17: thêm một câu SQL, chỉ khi người mở không có quyền xem đủ.

## Phép kiểm cũ đã sửa theo luật mới
- prDot10 (3a), prDot25c (8b): số ở nút tính như menu.
- prDot55c: dòng việc ghi "Không nâng bậc VP". prDot61 (8): thêm nhãn của từng vi phạm.
- prDot67b (67b-11): giao việc "Nhận thông tin" cho người khác thì GVCN lớp mới vẫn xem được Tuyến vì đang phụ trách lớp đến; hết vai vẫn 404.

## Để bấm thử cuối
1. Head: số ở nút Nhắc việc bằng số ở menu Công việc; số góc trái bằng số tab Chờ duyệt.
2. GV: bấm Hoàn thành một việc ở hồ sơ HV, số ở menu giảm ngay; Hoàn tác thì tăng lại.
3. Head mở khung SOS không có việc của mình: thấy "Chờ {tên}", bấm mở đúng bước.
4. Xoá tài khoản một GVCN còn phiếu bàn giao: GVCN mới thấy số phiếu và hạn trong chuông.
5. GVCN lớp đến mở việc chính Chuyển lớp: thấy Tuyến, không thấy nội dung bước.
