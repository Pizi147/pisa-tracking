# Bàn giao 90a (N622, N624, N625)

Nhánh `claude/dot-90a-8ad8e2`, cắt từ `db38aa4a7`. Chưa push, chưa mở PR: 90b gộp nhánh này. **CÓ migrate**: thêm một khoá mốc ngày, không sửa dòng cũ.

## Đã làm
1. **Cột kỹ năng luôn L, R, W, S** (`BangMockTest.tsx`): bỏ xếp theo môn người xem dạy.
   - Mở bằng GV Speaking, GV Writing (thêm GVCN, Head ở phần lớn bảng): Mock Test, Tổng hợp, Kết quả, Báo cáo PH, Phân tích lớp FT; lớp FOU, ELE, PET; Kế hoạch Test; lưới nhập điểm. Thứ tự cột giống nhau với mọi người.
   - Thêm một chỗ cùng kiểu, sửa theo mục 1 của kế hoạch ("chỗ nào đổi thứ tự thì sửa luôn"): hàng chip kỹ năng ở lưới nhập điểm màn hẹp và panel (`web/src/modules/cham/MotKyNang.tsx`, không có trong cột tệp của 90a, 90b không đụng). Chip đứng yên L, R, W, S; vẫn mở sẵn kỹ năng của người xem.
   - Bảng nguyên nhân ở Phân tích lớp xếp theo số HV, như nhau với mọi người: giữ.
   - Chưa mở: trang Phân tích chung và lớp Ôn thi (dữ liệu mẫu không có lớp này). Đọc mã: không còn chỗ nào xếp kỹ năng theo người xem.
2. **Bỏ dòng "4 → 4 kỹ năng"** (`soSos.ts`), gỡ câu Anh. "SOS 1 → SOS 3" giữ. Đo hàng: ô một dòng nằm giữa, lệch tối đa 0,5 px.
3. **Chọn bước SOS: hết ngày thứ hai sau ngày chốt** (`hanPhoiHop`, chỗ tính duy nhất). Khoá `dot90_han_chon_buoc_da_chay` = ngày lên bản; việc sinh trước mốc, hoặc mã mới chạy trước migrate, giữ + 1 ngày. Web không tự tính hạn này.

## Kiểm
- Phép kiểm mới: `90a-1` (prDot42b1), `90a-3a`, `90a-3b`, `90a-3c` (prN434); `prHd` thêm phần số ngày ở thẻ Hướng dẫn khớp hạn tính thật. Sửa theo luật mới: `42b2-6`, `62g-3`, `N434-1a, 3m, 4a, 4c, 5a, 5d2, 5f`, danh sách khoá ở `banChinh`.
- Đỏ trước khi sửa mã: 13 phép. Sau khi sửa: 40 tệp phép kiểm liên quan đều xanh. `tsc` máy chủ và web đạt. Chưa chạy `npm run check` đầy đủ (90b chạy).
- Migrate hai lần trên bản chép `mig.sqlite` và bản chép `len-ban-270101.sqlite`: một khoá, lần hai giữ giá trị. Bản 270101: 705 dòng Phối hợp SOS (32 việc Chọn bước) không đổi chữ nào.

## Tốc độ + compute
`/my-work` của GVCN: 65 câu trước, 65 câu sau (chưa chọn, chờ duyệt, đã duyệt như nhau). Mốc mới đi chung câu đọc mốc sẵn có, hàm đêm không thêm câu. Mục 1, 2 không đổi request.

## Câu hỏi logic (K19), mục 3
| Câu | Trả lời | Phép kiểm |
|---|---|---|
| Hạn rơi ngày nào, chốt khuya thì sao | chốt thứ Hai (cả 23:30 giờ VN) thì hết thứ Tư | 90a-3a |
| Việc đang mở, việc đã xong trước ngày lên bản | giữ + 1 ngày, số đúng hạn cũ không đổi | 90a-3a, 90a-3b |
| Mọi nơi đọc ra một ngày | việc chính, việc chọn, panel, Tuyến, `/my-work` | 90a-3b, N434-5a, 5d2, 5f |
| Máy mở đủ bước lúc nào | đêm sau hạn mới; đúng ngày hạn chưa mở | N434-4a, 90a-3b |
| SOS về tạm rồi chốt lại | tính từ lần chốt mới | 62g-3 |
| Hạn tự đặt | vẫn thắng | 90a-3a |

## Tệp ngoài cột 90a
- `shared/domain/hanMacDinh.ts` (PTA Plan cho phép): số 2 ngày nằm một chỗ, `HAN_HANG.chon_buoc_sos`; hàm tính hạn và câu Hướng dẫn cùng đọc.
- `web/src/modules/cham/MotKyNang.tsx`: xem mục 1.

## [XM]
- Câu Hướng dẫn GV khác chữ trong kế hoạch (PTA Plan đã duyệt): "Chọn bước: **2 ngày sau chốt**, quá hạn hệ thống mở đủ." Câu của kế hoạch làm đỏ HD-HAN (cấm gõ tay số ngày) và HD-DAI (94 / 90 chữ).

## Để bấm thử cuối
- GV Speaking, GV Writing mở Mock Test một lớp: cột L, R, W, S. Nhập điểm trong panel Công việc: chip đứng yên, mở sẵn kỹ năng của mình.
- GVCN có HV vừa chốt SOS: việc Chọn bước hạn sau hai ngày; qua đêm đầu chưa tự mở, qua hạn thì máy mở.
- Việc Chọn bước đang mở từ trước ngày lên bản: hạn không nhảy.
