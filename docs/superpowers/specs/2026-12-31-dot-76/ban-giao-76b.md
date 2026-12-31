# Bàn giao Đợt 76b: người nghỉ, việc báo PH (N581 câu 5, 6, 7, 11, 20, 28)

Nhánh `claude/dot-76b-nguoi-nghi-b1996a`, nền `03537e5c2`. Chưa đẩy, không PR, không bảng mới, không migrate.

## Đã làm
- **Câu 5** `bb3294fb6`: để trống người nhận thì việc về Head chi nhánh. "Không có Head" = chỉ lùi được về Quản trị thì giữ luật cũ. Case và PA theo Case vẫn giữ tên người nghỉ (N140). Người nhận vi phạm trả lại, người viết bàn giao, việc BPXL / Admin giữ luật cũ. Việc Trao đổi với PH đi TVV của HV, Lead TVV, rồi Head. "Theo lớp" có ở máy chủ, màn chọn để 77e.
- **Câu 6** `8c400ad26`: có Lead TVV thì việc báo PH Head đang giữ tạm, chưa ghi gì, sang Lead. Việc giao tay và HV đã có TVV đứng yên.
- **Câu 7** `0cc56ca87`: xoá hoặc gỡ vai GV thì BPXL, Admin nhận việc và tin như đổi GV, ghi "chưa có GV mới". Không tạo phiếu bàn giao. Ô còn GV khác, lớp đã kết thúc, đóng chi nhánh thì không báo. Khôi phục, Hoàn tác gỡ việc và tin; ô đã giao người khác thì giữ.
- **Câu 11** `3bff1aeb6`: người theo dõi mở, tải được tệp Tình hình học tập, không gỡ, không thêm.
- **Câu 20** `265b0b630`, `0cc56ca87`: sửa cấp bậc thì TVV một tin, việc thêm câu "Bậc đã sửa thành RP 1.2". Hết bậc thì việc dừng, có bậc lại thì mở lại. TVV đã ghi lần báo thì không đụng. Dòng bậc đọc từ dòng khai bậc, không lưu thêm.
- **Câu 28** `265b0b630`: Quay lại học (kể cả hẹn ngày, xếp lớp cho HV Tạm dừng) thì tính lại PH đang tin lớp nào, sai thì đúng một việc.
- **Lỗi có từ trước** (76a thấy, PTA giao thêm): khôi phục TVV chỉ gán lại HV tạo trước lúc xoá tài khoản, HV mới dùng lại số cũ không bị gán nhầm. Câu "n học viên đã có TVV khác" không còn đếm cả HV đã xoá hẳn. Phép kiểm 76b-7b.

## Sửa sau rà (nhánh `claude/dot-76b-sua`, nền `063f80394`)
| Lỗi | Nay | Phép kiểm |
|---|---|---|
| Sửa bậc mở lại việc báo PH của lần xử lý cũ | Chỉ mở việc của lần xử lý mới nhất. Hoàn tác chỉ trả việc chính lần sửa đó dừng | 76b-18 |
| Có bậc lại thì việc mở với hạn cũ | Hạn tính từ hôm nay; hạn tự chọn còn tới thì giữ. Hoàn tác giữ hạn cũ | 76b-19 |
| Gỡ vai rồi xoá tài khoản: lớp báo mất GV hai lần | Ô đã báo và chưa có ai nhận thì không báo nữa | 76b-16 |
| Cấp lại vai bằng tay: việc, tin "chưa có GV mới" vẫn mở | Gỡ như Hoàn tác, chỉ ở chi nhánh vừa cấp vai GV, Head | 76b-16 |
| Khôi phục GV: mô tả việc Đổi GV còn dòng của ô đã có GV | Bỏ dòng đó. Mọi ô đều về thì việc dừng, giữ đủ nội dung | 76b-17 |
| Kết thúc học, Quay lại học, Hoàn tác: việc báo PH còn mở | Đóng như lúc vào Lưu trữ; Hoàn tác Kết thúc học mở lại đúng việc cũ | 71l-35 |
| Học tiếp sau thi, Lộ trình mới, Học lại hàng loạt cho HV đã nghỉ không tính lại việc báo PH | Tính lại như Quay lại học; Hoàn tác thì đóng | 71l-36 |

## Tệp ngoài danh sách đầu (PTA đã cho)
`routes/index.ts` (hai đường tài khoản) · `worklist/viecAdmin.ts` ("—" thành "chưa có GV mới") · `platform/viecKhiXoa.ts` (việc Head tự giao ghi đúng tên Head) · `classes/phanCongGv.ts` (`export`) · `shared/domain/baoPhTvv.ts` (dòng bậc) · `web/.../SuaTaiDong.tsx`, `AccountsAdmin.tsx` (ô tích ở bảng đổi vai).

## Phép kiểm cũ đã sửa
- Đổi theo luật mới: prDot72, prDot65b, 71l-31, 71l-29, 62a-2, 62a-2b và các ca của câu 5.
- Sửa dữ liệu dựng cho giống thật: 37a-18, 37a-19 (đổi tuần thì việc và tin đổi theo), 71l-16 (HV sang lớp thật).

## Câu hỏi logic (K19)
| Mã | Trả lời | Phép kiểm |
|---|---|---|
| D1 [M] | Việc đã dừng vì hết bậc vẫn mở được, có lý do | 76b-12, prYtBaoPh |
| E1 [B] | Hộp Xoá có Hoàn tác ngay | bấm trên dữ liệu mẫu |
| E5 [M] | Trả đủ người giữ, việc, tin. Ngoại lệ ở "Còn biết" | 76b-1, 76b-8, 76b-11, 76b-12, 71l-33, 62a-2 |
| F3 [M] | Chỉ Quản trị; giá trị sai thì 400 | 76b-9d |
| G3 [M] | Hoàn tác Quay lại học thì việc đóng lại, quay lại lần nữa vẫn một việc | 71l-33, 71l-34, 37a-18 |
| Chuỗi | 300 chuỗi có bước Quay lại học: không chuỗi nào sai | 71l-29 (`SO_CHUOI=300`) |

## Số câu (trước → sau)
| Thao tác | Không thêm việc | Thêm 10 việc giao tay |
|---|---|---|
| Xoá tài khoản | 413 → 276 | 453 → 276 |
| Gỡ hết vai | 34 → 82 | 54 → 82 |
| Khôi phục / Hoàn tác | 35 / 38 → 64 / 66 | 55 / 58 → 84 / 86 |

Phần tăng là việc và tin Đổi GV. `/my-work` trên bản chép: 38 câu (TVV), 102 câu (Quản trị, Tất cả), không đổi; thời gian trước và sau chênh trong mức dao động (khoảng 40 ms và 600 ms).

## Kiểm
- Phép kiểm liên quan xanh; kiểu máy chủ và web đạt. Chạy lẻ ở nhóm 2 thì sosV3 (3 ca), keHoachTest (1 ca) đỏ, có sẵn ở bản mốc; ở nhóm 1 thì xanh. **Chưa chạy `npm run check`.**
- Bản chép `mig.sqlite`: xoá / gỡ vai rồi trả lại (8 người), quay lại học (20 HV), sửa bậc rồi hoàn tác (20 HV).
- `ponytail:` một chỗ ở `cases/owner.ts`: khi chọn "Theo lớp", mỗi HV một câu tìm lớp; người nghỉ đứng tên hàng trăm việc thì gom lô.

## Còn biết
- Hoàn tác Quay lại học: việc báo PH đã đóng có thể mang hạn mới (1 HV trên bản chép).
- Sửa bậc từ trước đợt này, nay sửa tiếp rồi Hoàn tác: TVV có thể thêm một tin ghi bậc của lần trước.
- Bảng đổi vai chỉ hiện khi có việc đổi người. GV không giữ việc nào mà bị gỡ vai thì không có ô tích, web vẫn báo BPXL, Admin.

## Để bấm thử cuối
- Quản trị: xoá một GV đang dạy, để tích rồi bỏ tích; Hoàn tác. Gỡ vai GV ở ô tại dòng và ở hộp Sửa.
- BPXL, Admin: việc và tin Đổi GV ghi "chưa có GV mới".
- TVV: Head sửa bậc khi việc báo PH còn mở; HV Tạm dừng rồi quay lại khi PH chưa được báo lớp mới.

## PTA cần quyết
HV quay lại học ở **lớp thứ ba**, không quyết định chuyển lớp nào nói tới, mà PH đang tin lớp khác: hiện không sinh việc báo PH, vì việc lấy tên lớp từ quyết định nên sẽ ghi sai lớp. TVV vẫn có tin Quay lại học. **Đề xuất:** giữ như vậy ở đợt này; muốn có việc thì làm riêng, cho lần Quay lại học ghi thành một quyết định chuyển lớp.
