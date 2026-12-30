# Bàn giao Đợt 70 · Admin nhận tin và việc "Nhận thông tin" (N569, N570)

Nhánh `claude/dot-70-admin-nhan-tin-e15b53`, đặt trên 67b (`177a03603`). Không migrate, không mở PR. Chưa chạy `npm run check` (PTA chạy khi ghép).

## Đã làm
| Ý | Nay chạy thế nào |
|---|---|
| **N569** Một Admin có việc | HV mới, Lộ trình mới, Chuyển lớp, Đổi GV, Lớp mới, Tạm dừng, Quay lại học, Học tiếp: một Admin chi nhánh có việc con "Admin nhận thông tin". Hạn: Chủ nhật trước tuần đó |
| Các Admin khác | Mỗi người một tin cho một lần bấm, kể cả khi việc đã chuyển cho người khác |
| Chỉ tin | Chuyển ngay, Đổi GV không tích, Kết thúc học, kết thúc lớp, đổi ngày khai giảng |
| Chuyển phụ trách | Chuyển được cho bất kì ai; quyết định đổi tuần, thêm HV thì việc giữ người mới |
| **N570 ①②③** | Tin gửi ngay lúc đặt, tới tuần không gửi lại. Bấm tin mở việc chính khi có; người có tin được thêm vào Theo dõi, tự bỏ được |
| **N570 ④** | Hàng Theo dõi chỉ còn ảnh, bấm mở hộp đủ tên. Phụ trách giữ ảnh kèm tên |

## Lỗi tìm thấy khi chạy lại phép kiểm cũ, đã sửa
1. Đổi GV nhiều lớp không tích "Tạo việc" rồi Hoàn tác: báo lỗi vì tin gộp của Admin (70-4c, D32d-10).
2. Đang hẹn sang lớp khác, HV Kết thúc học rồi Hoàn tác: việc Admin vẫn dừng (70-2o, D62i-8a).
3. Lộ trình mới làm ngay sang lớp khác rồi Hoàn tác: sót tin Admin (70-7f, 40c2-12d).
4. Duyệt đề xuất chuyển lớp rồi "Huỷ quyết định": sót việc Admin (CLSS-7).
5. Đề xuất chuyển lớp tự duyệt vì quá hạn: Admin không có việc (Dot10-6a, 7r).
6. Tin kết thúc lớp tự thành đã đọc khi máy chủ khởi động lại; tin khai giảng không hiện ở chuông (70-5a, prDot23a).
7. Sửa hẹn sang tuần xa hơn: hộp báo ghi hạn cũ của Admin (prDot13).
8. Dừng việc chính Chuyển lớp: Admin nhận hai tin "Dừng hẳn" (65b-10a).

## Quyết định lúc làm (PTA xem lại)
- Việc đã chuyển tay thì giữ người mới; chỉ chọn lại khi lớp đến sang chi nhánh khác.
- Trong 10 phút, các lần bấm hàng loạt của một người về cùng một Admin.
- Hệ thống tự làm thì không giao việc mới cho Admin, trừ đề xuất tự duyệt: người đứng tên quyết định là người giao.
- Tin đã đọc thì thêm "Cập nhật · …" hoặc "Đã huỷ · …"; chưa đọc thì sửa hoặc gỡ.
- Lộ trình mới làm ngay sang lớp khác: hạn của Admin là Chủ nhật tuần này, của GVCN là hôm nay (N559).
- Đổi GV từ ô trống thành có GV: không báo Admin.
- Admin giữ việc hết vai: việc sang Admin khác; không còn ai thì việc dừng.
- GV đã có tin "Sắp nhận" thì tới tuần không thêm "Bạn nhận …", trừ khi nhận kèm Case, PA.
- HV sang chi nhánh khác: tin "Bạn báo PH nốt" (N295) vẫn gửi lúc đó vì tới lúc đó mới biết.

**PTA trả lời 30/12:**
1. Tin gộp nhiều việc chính: cùng một lớp thì mở việc chính đầu tiên của lớp đó, khác lớp thì mở Công việc › Đang theo dõi (`duongGop`). Hiện một lần lưu chỉ sinh một việc chính mỗi lớp, nên tin gộp thật luôn là khác lớp.
2. Ô Theo dõi ở panel tạo việc mới (`PanelViecNhap.tsx`) giữ tên, vì đang chọn người.

`DESIGN.md` dòng NH8 cần PTA sửa theo hàng Theo dõi mới.

## Quyền
Người đang giữ việc Admin đọc được tiến trình của đúng lần chuyển đó, chỉ đọc, như N566. Không mở được hồ sơ HV chi nhánh khác. Người tự bỏ theo dõi vẫn mở được việc chính từ tin cũ của mình.

## Phép kiểm
`prDot70` xanh hết. Khoảng 180 tệp có gọi hàm liên quan chạy lẻ xanh. `tsc` máy chủ và web sạch.

**Phép kiểm cũ phải đổi:**
- Chi nhánh mẫu có sẵn một Admin nên số việc, số tin thêm một. `tatAdminMau.ts` tắt vai đó ở: 62i, 62e, 65d, 67b (cả tệp); 40c2, 65a, N204c, PhanCongGv (từng ca).
- Theo N570 ③, tin mở việc chính: 67b-1, CT (3h), PhanCongGv A3.
- Thêm Admin vào số mong đợi: prDot13, 63d-1a, TB-11.
- `prDot9` 9-7b: BPXL có một tin khi chuyển ngay. Đây là luật của 67b (N563), không phải Đợt 70.
- 32e-9, 32f-23, D53b-3, N224-31: sửa cách đo số câu, không đổi điều được kiểm.

| Câu | Trả lời | Phép kiểm |
|---|---|---|
| A4 chạy lại có sinh trùng không | Không, tới tuần không sinh, không báo thêm | 70-2h, 3f, 7b |
| B3 người giữ một bước xem được việc chính | Được, chỉ đọc | 70-6a, 7a |
| D1 mở từ chuông ra đúng panel | Đúng, thử bằng tài khoản từng người | 70-7a, 7c |
| E5, G3 Hoàn tác trả đủ | Đủ việc, tin, người theo dõi | 70-2o, 3f, 4c, 7d, 7f |
| F3 gọi thẳng máy chủ có lọt không | Không | 70-6a |
| G4 việc mồ côi | Không, HV cuối huỷ thì việc dừng | 70-3d, 7f |
| C3, H1 số ở menu khớp | Khớp, kể cả Admin kiêm TVV, GV | 70-6h |

## Tốc độ + compute
Không câu nào của Admin theo số HV hay số lớp. Trần phải nâng; phần thêm là đọc, ghi việc và tin của Admin, đường mở tin, chụp để Hoàn tác:

| Đường | Trần cũ → mới | Đo |
|---|---|---|
| Lưu đổi GV 8 lớp · Hoàn tác | 210 → 236 · 82 → 97 câu | 230 · 93 |
| Chốt cả lớp ngay · Hoàn tác | 283 → 298 · 43 → 45 câu | 296 · 45 |
| Chốt cả lớp từ tuần sau · Hoàn tác | 137 → 165 · 80 → 94 câu | 161 · 91 (20 và 40 HV bằng nhau) |
| Lộ trình mới ngay sang lớp khác | 330 → 360 câu | 353 |
| Chuyển một HV: tuần sau · ngay | 59 → 66 · 94 → 100 lượt mạng | 66 · 100 |
| Bước tiếp: đổi · đổi lớp ngay | 52 → 53 · 95 → 100 lượt mạng | trong trần |
| Kết thúc học kèm huỷ chuyển lớp | 53 → 61 lượt mạng | 61 |

`ponytail:` trong `viecAdmin.ts`, `tuyenLe.ts`: dò mọi tin gộp đổi GV · hai lần bấm hàng loạt trong 10 phút về cùng Admin · Hoàn tác lần sửa thứ hai thì tin "Cập nhật" chưa đọc mất phần của lần đầu · một câu mỗi lớp khi tìm người vào lớp.

**Máy kiểm giao diện:** 8 "phải sửa" (biểu tượng ⚠, viền focus đặt chung ở `index.css`, dòng bấm được) nằm ngoài phần đợt này sửa.

## Để bấm thử cuối
- Admin: chuông có tin, bấm mở đúng việc; Hoàn thành; chuyển phụ trách cho BPXL rồi Hoàn tác.
- Admin kiêm TVV, Admin kiêm GV: việc "Nhận thông tin" nằm ở mục nào của Công việc.
- Head: Cuối khoá, chốt nhiều HV sang nhiều lớp, hộp báo có một dòng Admin; chuông Admin chỉ một tin.
- Head: đổi GV nhiều lớp, có tích và không tích, rồi Hoàn tác.
- GV mới chưa tới tuần dạy: bấm tin "Sắp nhận" mở được việc chính.
- Panel hẹp, việc có từ ba người phụ trách: người thứ ba trở đi có hiện đủ không.
- Hàng Theo dõi có hơn 10 người: hiện "+n".
- Bản tiếng Anh: hộp giao việc, tin của Admin, mục Trợ giúp của Admin.
