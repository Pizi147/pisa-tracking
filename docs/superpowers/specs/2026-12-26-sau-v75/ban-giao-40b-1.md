# Bàn giao 40b, PR 1 (Việc 1 đến 5)

Nhánh `phong/dot-40b-1-khoi-phuc`, gốc origin/main d187604e8. Đề bài: `40b-vi-pham.md` mục 3. Việc 6 đến 8 thuộc PR 2, chưa đụng. Chưa chạy `npm run check` đầy đủ, chưa push, chưa mở PR.

## Đã làm

| Việc | Commit | Người dùng thấy gì |
|---|---|---|
| 1 · Cột `violations.de_xuat_nang_bac` | fcdff59d7 | Không thấy gì. Chỉ thêm cột, dòng cũ = 0 |
| 2 · GV đề xuất nâng bậc | 5d5f1f00b | Ô "Đề xuất nâng bậc" cuối form Vi phạm, chỉ hiện với người không tự quyết được bậc. GVCN thấy nhãn ở khung Xử lý, dòng Chờ xử lý của lớp, hộp chi tiết. Không sinh việc, tin, hạn |
| 3 · Câu hay dùng theo nhóm | 39716e34d | Chọn nhiều nhóm thì mỗi nhóm một hàng câu. Bấm là thêm vào ô, bấm lại là gỡ, chữ đã gõ giữ nguyên. Câu nào làm tên quá 60 ký tự thì tắt |
| 4 · Khôi phục vi phạm máy tự rút | 44d5d8988 | Nút "Khôi phục" ở dòng "Đã rút · GV không phản hồi": Hồ sơ HV, Hồ sơ lớp, Lịch sử trong khung Xử lý, hộp chi tiết. Có Hoàn tác |
| 5 · Tin cho TVV | b76b37d02 | Tin có tên vi phạm, bấm vào cuộn tới đúng dòng và mở chi tiết |
| Sau khi tự rà | f520521b8 | Bảng lớp đọc quyền một lượt cho mọi HV có vi phạm đã rút (trước đó tăng 2 câu mỗi HV); thông báo gọn "Đã khôi phục" |

**Luật của Khôi phục (Việc 4)**
- Ai bấm được: người ghi còn dạy HV, GVCN lớp HV đang học, Head, Admin. Còn lại 403. Lộ trình cũ 403.
- Vi phạm về Chờ xử lý, tính lại "3 / 2", hạn đếm từ ngày Khôi phục (N499 ④). Đủ "3 / 2" thì GVCN nhận tin "Cần xử lý".
- Không đổi: lần xử lý đã huỷ, bậc, ngày phản hồi cũ. TVV không có tin lần hai. Tin "đã rút" của người ghi gỡ nếu chưa đọc.
- Nhắc nhở cũ bị rút thì về nhắc nhở, không tính "3 / 2".
- Hoàn tác trong 15 phút trả dòng vi phạm về y từng cột. 409 khi vi phạm đã vào lần xử lý, đã ghi nhận, đã sửa, đang bị trả lại, hoặc quá giờ.

## Chỗ khác kế hoạch
1. `tinViPhamTvv` trong kế hoạch nay là `tinViPhamMoi` (`nhacNho.ts`), do 49a đổi.
2. 40b-3b: máy xếp nhóm theo `VIOLATION_CATEGORIES`, nên nhóm đầu là `attendance`, không phải `homework`. Phép kiểm viết theo thực tế.
3. Cờ `coTheKhoiPhuc` nằm ở dòng thời gian và ở `GET /violations/:id` (hộp chi tiết đọc đường này). Không đặt ở `viPham` của `yThucHocVien`, vì danh sách đó không chứa vi phạm đã rút.
4. Lịch sử của lần Khôi phục được giữ khi Hoàn tác: còn đủ hai dòng "Khôi phục" và "Hoàn tác Khôi phục", như N158. Kế hoạch định cho Hoàn tác xoá dòng đầu.
5. Thêm một ca 409: vi phạm vừa khôi phục đang bị trả lại thì không Hoàn tác được, nếu không yêu cầu trả lại sẽ treo.
6. Vi phạm trong tin đã nằm trong một lần xử lý: cuộn tới dòng của lần đó rồi mở hộp của vi phạm.

## [XM] cho PTA
1. **Hạn của Khôi phục từ Lịch sử (N158) đổi theo ở một ca.** Vi phạm khôi phục mà HV đang bắt buộc xử lý: hạn nay đếm từ ngày Khôi phục, trước đếm từ ngày ghi nên có thể đỏ ngay. Hai loại Khôi phục dùng chung một mốc `khoi_phuc_luc`, chưa tách. Vi phạm khác của HV giữ hạn cũ.
2. **HV có hai vi phạm đã "Chỉ ghi nhận", khôi phục vi phạm thứ ba:** chỉ vi phạm vừa về thành bắt buộc, hai cái kia vẫn "Đã ghi nhận" (luật N158 đang chạy). Tin vẫn ghi "3 vi phạm trong 2 tuần".
3. **Nhãn "Đề xuất nâng bậc" chưa có ở khối "Vi phạm đang chờ" của Hồ sơ HV**, chỉ có trong hộp chi tiết. PR 2 xếp lại màn đó. Bật hoặc tắt ô này tính vào "Đã sửa n lần".
4. Dòng rút trước bản này không ghi trước đó là vi phạm hay nhắc nhở. Máy suy từ lần đổi loại cuối, việc Trao đổi với PH, rồi nhật ký lúc ghi. Không có dấu nào thì coi là vi phạm.
5. Toast Hoàn tác tự tắt sau vài giây như mọi toast. Máy chủ cho tới 15 phút nhưng web chưa có chỗ bấm lại sau khi toast tắt.

## Bảng câu K19

| Mã câu | Trả lời | Phép kiểm |
|---|---|---|
| A4 Bấm hai lần có trùng không | Lần hai 409, không ghi thêm | 40b-4c |
| D1 Mở từ chuông có đúng chỗ không | Tin TVV mở đúng vi phạm; tin GVCN vẫn mở khung Xử lý | 40b-5 |
| E5, G3 Hoàn tác có trả đủ không | Dòng vi phạm y từng cột, hai loại tin, số bắt buộc, dòng giao việc | 40b-4a, 40b-4a2; bản chép thật 120 / 120 |
| F3 Nút có khớp quyền máy chủ không | Nút chỉ hiện theo cờ máy chủ; gọi thẳng khi thiếu quyền là 403 và dòng không đổi | 40b-4b |
| G2 Có lấy nhầm của lần cũ không | Lần đã huỷ vẫn huỷ, bậc giữ, hạn cũ không mang sang | 40b-4a2, 40b-4d |
| G4 Việc mồ côi | Hoàn tác xong hết vi phạm chờ thì dòng giao việc đóng | 40b-4a2 |
| H1 Một hàm tính | Vẫn `trangThaiYThuc`; ô đề xuất không đổi số nào | 40b-2a, 40b-4a |
| I1 Migrate hai lần | Lần hai không áp gì; DB cũ và mới cùng cột, cùng thứ tự | 40b-1a |
| I2 Thử trên bản chép thật | Xem mục dưới | chạy tay 26/12 |
| I3 Trước, sau deploy | Không cần làm gì ngoài migrate | |

## Bản chép thật (mig.sqlite, đã xoá sau khi thử)
- Bản đã nâng tới d187604e8, migrate thêm bản này: chỉ áp "Đợt 40b", lần hai không áp gì.
- `trangThaiYThuc` của 339 HV, 829 vi phạm, trước và sau: giống hệt.
- **Bản chép không có vi phạm máy rút nào.** Đã dựng 120 cái bằng đúng đường trả lại rồi lượt đêm của máy, một nửa bỏ lịch sử `rut` để giả dòng cũ. Khôi phục rồi Hoàn tác từng cái: 120 được, 0 dòng khác, 0 tin khác, 0 cái "Quá hạn" ngay, 35 nhắc nhở về đúng nhắc nhở (gốc cũng 35).

## Tốc độ + compute (số câu SQL)

| Đường | Trước | Sau | Đo ở |
|---|---|---|---|
| `/classes/:id/y-thuc` | 22 | 22; lớp có HV bị máy rút vi phạm: 23, không theo số HV | bản chép thật; bộ mẫu |
| `/students/:id/y-thuc` | 19 | 19 | bản chép thật |
| `/violations` · `/violations/similar` | 7 · 6 | 7 · 6 | bản chép thật |
| `/my-work` (GVCN) | 63 | 63 | bản chép thật |
| Ghi một vi phạm | 40 | 40 | bản chép thật |
| Ghi một HV · 20 HV · panel Vi phạm GVCN | 31 · 161 · 23 | 31 · 161 · 23 | bộ mẫu (prDot49a) |
| Khôi phục · Hoàn tác vi phạm máy rút | chưa có | 43 · 34, trần 53 · 44 | bộ mẫu (40b-4e) |

Không thêm lượt hỏi định kỳ. Mở từ tin mà dữ liệu trên máy chưa có vi phạm đó thì tải lại hồ sơ Ý thức một lần.

## Máy kiểm giao diện
`kiem.mjs --tu 1280 --bo 63,19` trên 10 tệp web đã sửa: 3 "phải sửa", 2 "nên xem", đều là mã có từ trước (hai vùng bấm phủ dòng đã có nút bàn phím bên trong, ký hiệu ⚠ ở khung Xử lý). Đã mở màn một lần, nền tối 1440 và sáng 1280: form Vi phạm, Hồ sơ HV, Hồ sơ lớp, khung Xử lý. Khôi phục lúc đang gõ dở: chữ và ô đã bỏ tích giữ nguyên, vi phạm vừa về được tích sẵn; Hoàn tác thì nó rời danh sách.

`kiem-tran-chu` và `kiem-chong-cat` chưa chạy được: worktree không có gói `playwright`.

## Để bấm thử cuối
- **GV bộ môn:** ghi vi phạm có tích "Đề xuất nâng bậc", chọn hai nhóm, bấm vài câu hay dùng rồi gõ thêm chữ. Sửa lại, bỏ tích.
- **GVCN:** thấy nhãn đề xuất ở lớp và khung Xử lý. Đang gõ mô tả thì mở Lịch sử, Khôi phục một vi phạm máy rút, rồi Hoàn tác.
- **GV đã ghi:** khôi phục từ Hồ sơ HV. Bấm lại từ một tab cũ thì thấy câu báo, không mất gì.
- **TVV:** bấm tin vi phạm mới khi đang ở trang khác, khi đang ở đúng hồ sơ HV đó, và khi vi phạm đã bị xoá. Không thấy nút Khôi phục.
- **Head:** khôi phục ở Hồ sơ lớp, xem GVCN có nhận tin "Cần xử lý" khi HV đủ "3 / 2".
