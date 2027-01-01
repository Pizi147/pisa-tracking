# Bàn giao Đợt 79c: dán Excel, chuyển người, bàn giao, lịch sử

Nhánh `claude/dot-79c-sua-chuyen-nguoi`, nền `80e472b89`. Chưa đẩy, không PR, không migrate, không bảng mới. Phép kiểm: `server/src/tests/prDot79c.tests.ts`.

## Từng lỗi
| # | Lỗi | Gốc | Cách sửa | Phép kiểm |
|---|---|---|---|---|
| 1 | Dán Excel, "Họ và tên" gộp hai cột chỉ lấy cột đầu | Mỗi trường chỉ nhận một cột; chọn cột thứ hai thì cột đầu bị bỏ | "Họ và tên" nhận các cột liền nhau, ghép bằng dấu cách, tô vàng để soát. Cột sau là số, ngày thì không ghép | 79c-1, 79c-2 |
| 2 | Xoá tài khoản: người nhận bị nhiều tin | Mỗi bước chuyển (lớp, HV, Case, việc, Đổi GV) tự gửi tin riêng | Cuối lần chuyển gom còn một tin mỗi người (`platform/tinNghi.ts`): số lớp, HV, Case, PA, việc như hộp, mở ra từng dòng, bấm vào được. Cũng áp cho gỡ vai, thay GV, đổi TVV hàng loạt | 79c-3, 79c-5, 79c-6 |
| 3 | Khôi phục để lại tin rác | Không lần trả lại nào rút tin; chính lần trả lại còn gửi thêm "Bạn nhận lớp", "Bạn thôi dạy" | Rút tin chưa đọc; ai đã đọc thì đúng một tin trả lại | 79c-3, 79c-4, 79c-6, 79c-16 |
| 4 | Lịch sử HV: Dự kiến thi "trống → W3 MAR 2027" | Tháng và ngày nằm ở hai cột, mỗi cột đọc riêng | Đọc hai cột thành một giá trị: "03/2027 → W3 MAR 2027"; cả Lịch sử Sửa cả lớp | 79c-7 |
| 5 | Tin 94 HV lặp một câu ở 94 dòng | Dòng không có chữ riêng thì lấy tiêu đề tin | Mỗi dòng: tên HV, lớp, bấm mở hồ sơ | 79c-8 |
| 6 | Hoàn tác đổi TVV vẫn để lại quyền xem | Trigger ghi dấu "đã từng phụ trách" mỗi lần đổi, Hoàn tác không gỡ | Hoàn tác gỡ dấu sinh từ lúc đổi (`tu_luc`); dấu có từ trước không bị đụng. Cả hồ sơ, Sửa cả lớp, đổi hàng loạt, xoá tài khoản | 79c-9 |
| 7 | Huỷ rồi duyệt lại chuyển lớp: phiếu trắng | Quyết định mới = phiếu mới, chữ nằm ở phiếu đã huỷ | Cùng lớp cũ và lớp mới thì mang câu môn, nhận xét, môn đã bỏ từ lần huỷ gần nhất; trạng thái chưa xác nhận | 79c-10 |
| 8 | Hai người ghi một ô bàn giao, đè nhau | Lần lưu thường không gửi chữ đang dựa vào nên máy chủ không biết | Dùng lại cách của mô tả Case: 409, giữ chữ đang gõ, hiện bản kia, nút "Lưu đè" và "Lấy bản mới". Mọi ô của phiếu Chuyển lớp và Đổi GV, cả nút Xác nhận | 79c-11, 79c-12 |
| 9 | Hộp xoá GV ghi "Head làm thay" mà gửi cho GV khác | Hộp và lúc ghi tính người nhận Case bằng hai cách | Hộp hỏi đúng hàm chọn người của lúc ghi. Luật ai nhận Case giữ nguyên | 79c-3, 71k-7c |
| 10 | GVCN lớp mới mở việc chính Chuyển lớp, Tuyến thiếu bước | **Không sửa**, xem "PTA quyết" | | 67b-11 đang giữ luật hiện tại |
| 11 | Hồ sơ "Chỉ xem" có nút "+ Task" | Nút chỉ xét quyền từng mục, không xét "Chỉ xem" | Ẩn cả nút đầu trang và nút nổi | 79c-15, bấm thật |
| 12 | Gõ "Hà Thu" ra lẫn người khác lên trước | Lọc bỏ dấu, bỏ dấu cách rồi giữ thứ tự cũ | Xếp: trọn chữ đúng dấu, đầu chữ đúng dấu, trọn chữ bỏ dấu, đầu chữ bỏ dấu, còn lại. Nhóm vẫn liền nhau. Cả danh sách ở web và `/ref/nguoi` | 79c-13, 79c-14 |
| 13 | TVV cũ ở chi nhánh khác tìm tên HV vẫn ra | Chỉ tìm gốc, xem dưới | | |

Phép kiểm 79c-3 đến 79c-14 đã chạy trên mã trước khi sửa: đỏ ở mọi lỗi 2 đến 9 và 12 (sáu ca 79c-3 của TVV xanh sẵn vì TVV mẫu không giữ loại việc nào gửi tin riêng).

### Lỗi 13: vì sao vẫn tìm ra
Ô tìm đầu trang (`listStudents`, `students/students.ts`) lấy HV có **bất kỳ lần ghi danh nào**, kể cả lần đã rời, ở lớp thuộc phạm vi người tìm. HV từng học một lớp ở chi nhánh của TVV đó thì vẫn ra, không liên quan việc từng làm TVV. Đo trên dữ liệu mẫu: HV chưa từng học ở chi nhánh đó thì 0 kết quả; thêm một lần ghi danh đã rời thì 1 kết quả. Ô chọn HV (`timHocVien`) chỉ lấy lần đang học nên không ra. Bàn giao 76a ghi "không ra" là đúng với HV chưa từng học ở chi nhánh của TVV. Cách tìm này có chủ ý: HV nghỉ học vẫn tìm được để mở hồ sơ.

## PTA quyết
1. **Lỗi 10.** Chuyển lớp thường không sinh việc "GVCN nhận thông tin" (chỉ Lộ trình mới có), nên cổng rút gọn của N566 (`giuNhanThongTin`, `yThuc/tuyen.ts`) không mở cho GVCN lớp mới. Người này đọc được việc chính, nhưng đường xem Tuyến đòi quyền xem lớp cũ nên trả 404. Sửa = cho GVCN lớp mới xem Tuyến của việc chuyển vào lớp mình. Đề xuất: cho xem bản rút gọn như N566 (tên bước, người, ngày, không mở phiếu). Là nới quyền nên chưa làm.
2. **Lỗi 13.** Có bỏ HV đã rời chi nhánh khỏi ô tìm đầu trang không. Đề xuất: giữ. Bỏ thì Head và TVV chi nhánh cũ không tìm lại được HV từng học ở mình.

## Còn biết
- Lớp hay HV trong tin gom đổi tiếp sang người khác: tin chưa đọc không bớt dòng.
- Tin gom dài bị cắt giữa ở hộp chuông ("Bạn nhận việc của … · 32 việc"); mở ra thì đủ.
- Máy đóng chi nhánh (`ops/dongChiNhanh.ts`) không gom tin.
- Khôi phục quá 15 phút: việc ở lại người nhận nên tin cũng ở lại.
- Duyệt lại chuyển lớp: câu môn mang sang tính là đã ghi, GVBM không phải viết lại; chỉ GVCN xác nhận lại.
- Câu cảnh báo ở phiếu không có giờ khi ô không lưu giờ (nhận xét): "Ô này vừa có người sửa".
- Dấu "đã từng phụ trách" do các lần Hoàn tác trước đợt này để lại vẫn còn; gỡ cần sửa dữ liệu thật nên không làm.

## Câu hỏi logic (K19)
| Mã | Trả lời | Phép kiểm |
|---|---|---|
| A4 [M] | Huỷ rồi duyệt lại nhiều lần: mỗi HV một phiếu đang chờ, chữ lấy từ lần huỷ gần nhất | 79c-10 |
| C3 [M] | Số trên tin bằng số trên hộp và bằng số dòng mở ra | 79c-3, 79c-5 |
| D1 [M] | Dòng lớp, HV, Case trong tin mở đúng trang; dòng loại việc mở Công việc | 79c-3, 79c-5, bấm thật |
| E5 [M] | Hoàn tác trả đủ người giữ, lớp, Case; tin chưa đọc rút; quyền xem vừa sinh thì gỡ, có từ trước thì giữ | 79c-3, 79c-4, 79c-6, 79c-9, 79c-16 |
| F3 [M] | Không nới quyền nào. "+ Task" ẩn ở Chỉ xem; máy chủ vẫn chặn như cũ | 79c-9, 79c-15 |
| G2 [M] | Lớp mới khác, hoặc HV đã vào lại lớp cũ sau lần huỷ: không lấy chữ cũ | 79c-10 |
| G3 [M] | Khôi phục trên bản chép: HV, phân công, Case, dấu, tin về như trước | 79c-3, bản chép |
| H1 [M] | Hộp và lúc ghi dùng chung hàm chọn người nhận Case | 79c-3 |
| I1 [M] | Không migrate | |

## Tốc độ + compute
- Xoá tài khoản, gỡ vai, thay GV: đọc hộp chuyển thêm một lần trong giao dịch để lấy số, cố định theo số HV, lớp. Gỡ vai 104 → 126 câu (trần `luuVaiGo` 128); xoá tài khoản thêm 39 câu (trần ở PR-XOA T11: 57 → 96). Là thao tác hiếm của Quản trị.
- Hoàn tác đổi TVV: một câu cho cả lô. Duyệt chuyển lớp: thêm hai câu cho cả lô, chỉ khi có HV từng bị huỷ. Không câu nào lặp theo HV.

## Phép kiểm cũ đã sửa theo cách mới
PR-XOA T11, 76b-1, 71k-7c, prGiaoViec (N69/E-7), prTraLai TL-22 (tin lẻ nay nằm trong tin gom), 77c-5 và 77c-18 (mỗi lần lưu gửi kèm `vuaLuu`).

## Kiểm
- Các tệp phép kiểm liên quan chạy lẻ (Đợt 23 đến 77, giao việc, trả lại, xoá dữ liệu, bàn giao): xanh. `tocDo.run` 99/99, `npm run typecheck`, mười `kiem-*`: đạt. **Chưa chạy `npm run check` đầy đủ.**
- Bản chép `mig.sqlite` (đã migrate trong thư mục tạm): xoá rồi khôi phục năm GV nhiều lớp nhất và năm TVV nhiều HV nhất, có chọn và để trống người nhận. Mỗi người nhận một tin; sau Khôi phục HV, Case, dấu, tin về như trước. Một GV được tạo lại dòng phân công mới, cùng nội dung. Lần đo này tìm ra lỗi của 79c-16.
- Bấm thật trên dữ liệu mẫu, 1440, nền tối: lỗi 1 (cả hai bảng dán), 2, 3, 7, 8, 11.
- Máy kiểm giao diện (`kiem.mjs`) trên năm tệp web vừa sửa: bảy "phải sửa" đều là dấu ⚠ và viền chọn có từ trước, không đụng.
- `ponytail:` một chỗ ở `platform/tinNghi.ts`: tin gom chưa đọc không bớt dòng khi lớp, HV đổi tiếp.

## Để bấm thử lại
- Quản trị: xoá một TVV nhiều HV và một GV nhiều lớp; người nhận mở chuông; Khôi phục khi chưa đọc và khi đã đọc.
- Head + GVCN: hai máy cùng mở phiếu Chuyển lớp và Đổi GV, ghi cùng một ô.
- Head: đổi TVV ở hồ sơ rồi Hoàn tác; TVV nhận tạm mở lại link hồ sơ thì bị chặn (thử với TVV có lớp, chi nhánh khác HV).
- GVCN, GVBM: phiếu sau khi Head huỷ rồi duyệt lại chuyển lớp.
