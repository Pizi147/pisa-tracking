# Bàn giao 16a · Khoá gộp, link cũ, số đếm (N374)

Nhánh `claude/dot-16a-khoa-gop-11883a`, đã gộp Đợt 18, 22a, 24a (`ad9719b22`), nên vào main sau 22a và 24a. Kế hoạch: `ke-hoach.md`, Việc 1, phần Link của Việc 2, Việc 4. Đã push, chưa PR, không migrate. Check đầy đủ do PTA chạy trên cloud.

## Đã làm

| Việc | Kết quả |
|---|---|
| 1 | `gopDuoc` (`shared/domain/gopViec.ts`) thành danh sách ĐƯỢC gộp. Nhóm việc thêm sau này mặc định mỗi HV một dòng |
| 1 | Báo PH Chuyển lớp gộp theo lớp mới, người giữ và tuần vào. Báo lại vì huỷ lệnh đứng riêng. Việc theo luật và việc được giao dùng chung hàm `nhomChuyenLopCua` |
| 2 (Link) | Link mang khoá gộp cũ mở HV gấp nhất của nhóm, đúng người giữ (`timDongTheoKhoa` ở `moViec.ts`, `khoaGopTruocDot16`). Người ngoài phạm vi vẫn 403 |
| 4 | `DEM_TUNG_VIEC`, `khoaDemCu`, `donViDem` giữ nguyên. Thêm phép kiểm số tab = số dòng |

**Còn gộp:** việc Case giống hết (loại việc, kỹ năng, lớp, MT, loại PA, người; Kết quả PA thêm cùng hạn) · Nhập điểm của lớp, kể cả chấm chéo · báo PH Chuyển lớp. Mọi việc khác mỗi HV một dòng. Việc chính SOS vẫn chứa việc con của nó như trước.

## 16b cần biết

- Khoá Chuyển lớp: `gop:chuyen-lop:bao_ph_yt:{lớp mới}:u{người}|lchuyen_lop|t{thứ Hai tuần vào}`. Khoá Case và Nhập điểm không đổi.
- Hết hẳn các khoá `gop:bao-ph:…`, `gop:vi-pham:…`, `gop:phoi-hop:…`, `gop:thi-that:…`, `…|mt-thi`. Chúng chỉ còn trong link đã gửi.
- `/my-work/mo?khoa=<khoá cũ>` trả dòng có `key` KHÁC khoá trong link (ví dụ `bao-ph:52`). Web đã dùng `key` trả về (`moNgoai` ở `HoTroHocVienTab.tsx`), 16b không phải sửa. Đã mở web thử: TVV và GVCN mở link cũ ra đúng panel một HV, địa chỉ tự đổi sang khoá mới.
- `nhomChuyenLop` ở máy chủ có thêm `tuan` (ngày thứ Hai, hoặc null) và `huy`. Kiểu ở `web/src/modules/worklist/WorkList.tsx:82` chưa khai hai trường này; `tsc` web vẫn đạt.
- Một dòng Chuyển lớp giờ chỉ có một tuần vào: nhánh nhiều tuần ở `DanhSachViec.tsx` 642–643 thành mồ côi.
- Việc Chuyển lớp ĐƯỢC GIAO đổi chỗ: từ mục "Trao đổi với PH" (Ý thức) sang mục "Chuyển lớp" (Hồ sơ), cùng chỗ với việc theo luật.
- `tuan_bat_dau` trong dữ liệu không phải lúc nào cũng là thứ Hai, nên khoá lấy thứ Hai của tuần đó.

## 16a vào main một mình

Màn Công việc không hỏng. Đã mở web trên dữ liệu mẫu: từng HV một dòng, mở được, Hoàn thành một HV lưu được và có Hoàn tác, dòng Chuyển lớp cùng tuần vẫn mở bảng nhiều HV. Các bảng nhiều HV khác không còn lối vào từ Công việc, thành mã thừa cho 16b gỡ. Chữ đang gõ dở trong bảng của dòng gộp cũ, chưa lưu trước lúc lên bản mới, không chuyển sang panel từng HV.

## Số dòng trước → sau (bản chép 18/12)

Số dưới đây đo trước khi gộp 18, 22a, 24a. Đo lại sau khi gộp: 889 → 989 dòng, vẫn thêm 100, vẫn 18 người, `/my-work` vẫn 98 câu và cùng số dòng đọc trước, sau (12.783).

Cả hệ thống 893 → 993 dòng, **thêm 100**; kế hoạch dự kiến 104. Không mất, không lặp việc nào (so từng khoá việc của 84 người). Phần thêm đúng bằng số việc của các nhóm bị tách trừ số dòng gộp cũ. Tách theo tuần và báo huỷ không góp dòng nào: bản chép không có trường hợp đó, chỉ phép kiểm tự dựng. Tôi chưa truy ra vì sao lệch 4 so với số đếm lúc lập kế hoạch.

18 người thay đổi (số là mã tài khoản trong bản chép). "Tab" = tổng số ở các tab. "Nhắc việc" = số trên nút; "Khung" = tổng dòng trong khung.

| Mã | Dòng | Tab | Nhắc việc | Khung |
|---|---|---|---|---|
| 2 | 29 → 33 | 33 → 33 | 21 → 21 | 26 → 30 |
| 8 | 13 → 16 | 16 → 16 | 8 → 11 | 12 → 15 |
| 11 | 17 → 22 | 22 → 22 | 7 → 12 | 17 → 22 |
| 25 | 8 → 10 | 10 → 10 | 3 → 3 | 7 → 9 |
| 27 | 10 → 14 | 14 → 14 | 7 → 11 | 10 → 14 |
| 31 | 14 → 16 | 15 → 15 | 1 → 1 | 12 → 14 |
| 48 | 13 → 14 | 13 → 13 | 3 → 4 | 10 → 11 |
| 57 | 17 → 23 | 22 → 22 | 6 → 12 | 12 → 18 |
| 66 | 26 → 47 | 47 → 47 | 17 → 32 | 22 → 43 |
| 68 | 10 → 18 | 18 → 18 | 0 → 0 | 10 → 18 |
| 69 | 10 → 12 | 13 → 13 | 3 → 3 | 9 → 11 |
| 72 | 2 → 3 | 3 → 3 | 2 → 3 | 2 → 3 |
| 73 | 17 → 33 | 40 → 40 | 8 → 11 | 17 → 33 |
| 74 | 12 → 17 | 17 → 17 | 6 → 7 | 12 → 17 |
| 77 | 26 → 29 | 35 → 35 | 10 → 11 | 18 → 21 |
| 80 | 11 → 12 | 12 → 12 | 6 → 6 | 10 → 11 |
| 82 | 12 → 17 | 21 → 21 | 4 → 5 | 10 → 15 |
| 83 | 16 → 27 | 33 → 33 | 11 → 16 | 15 → 26 |

- Số ở tab không đổi với ai. Số tab lớn hơn số dòng ở riêng mục Chuyển lớp, vì dòng n HV đếm n (5 người).
- HV cùng lớp, cùng hạn đứng liền nhau trong từng mục: đúng với mọi người trong bản chép.
- **Khung Nhắc việc dài hơn, số trên nút tăng.** Code không có trần cho khung (`gomNhacViec` ghi rõ "Không cắt bớt"), nên không có mức nào để đối chiếu.

## Tốc độ `/my-work` (quản trị, "Tất cả")

| | Trước | Sau |
|---|---|---|
| Câu SQL | 98 | 98 |
| Dòng đọc | 12.942 | 12.942 |
| Kích thước trả về | 2.624.593 | 2.584.621 byte |
| Dòng | 826 | 926 |

Số câu và số dòng đọc của cả 84 người không đổi. Thời gian không kết luận được: đo xen kẽ, bản trước 0,7–1,2 giây, bản sau 0,7–0,8 giây, máy đang chạy việc khác. `tocDo.run`: 98 phép đạt, không nâng trần nào.

## Phép kiểm

Mới: `prDot16a.tests.ts`, 8 phép. Phép 1–7 đỏ trước khi sửa code. Phép 8 (số đếm) viết sau, chỉ canh.

Phép cũ đổi phần "gộp thành một dòng", không bỏ phép nào:

| Tệp | Đổi |
|---|---|
| `prGop` GOP-1a, 1c | Ví dụ gộp chuyển từ Trao đổi với PH sang Case |
| `prCvM1` CVM1-3 | Thi thật, Chọn bước tiếp thành dòng riêng |
| `prMtQuaThi`, `prN223`, `prN280`, `prDot11Case` | Các việc này không còn khoá gộp |
| `prYt4` | 6 HV thành 6 dòng, vẫn đếm 6 |
| `prOv8a` OV8a-7, `prUiCvTvv` UICV-3 | Hai HV thành hai dòng. Hai tệp này không có trong danh sách của kế hoạch |
| `prRa49` R49-2b | Mẫu khoá nhận thêm phần đuôi |
| `tocDo.run` TD4-a | Chụp lại 7 băm, đã so JSON trước và sau ở 11 góc nhìn |

Đã chạy, đều đạt: 64 tệp quanh khoá gộp, 241 tệp có đọc danh sách việc, `tocDo.run`, `tsc` web, `build:server`. Các tệp còn lại của bộ kiểm chưa chạy.

## Có từ trước, chưa sửa

Dòng Case FT gộp HV của hai tuần SOS khác nhau đếm 2 ở tab dù chỉ là một dòng (`khoaDemCu` tách theo tuần, khoá gộp thì không). Có trong dữ liệu mẫu, bản chép 18/12 không có. Kế hoạch bảo để nguyên `khoaDemCu` nên tôi không đụng.

## Để bấm thử cuối

- TVV: 5 HV vi phạm cùng lớp ra 5 dòng liền nhau.
- TVV: 4 HV chuyển cùng lớp mới, một HV vào tuần khác, một HV báo huỷ: ba dòng.
- Head giao một việc Chuyển lớp cho TVV khác: người nhận thấy ở mục "Chuyển lớp".
- Mở một chuông gửi trước đợt này, trỏ tới dòng gộp cũ: ra đúng panel một HV.
- TVV nhiều việc nhất mở khung Nhắc việc: xem độ dài có chịu được không.
