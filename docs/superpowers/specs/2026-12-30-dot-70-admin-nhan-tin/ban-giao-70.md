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

## Sửa theo 17 ý PTA rà trên `19bae9c12`
Cả 17 ý đều đúng. Mỗi ý P1, P2 có ca đỏ trước khi sửa.

| Ý | Nay chạy thế nào | Phép kiểm |
|---|---|---|
| 1, 2 Quyền xem việc chính | Xem mục Quyền. Chỉ xét ở việc chính của tuyến, việc giao tay như cũ | 70-8a, 8b, N287-22 |
| 3 Xoá HV đang hẹn | Việc Admin, GVCN chỉ còn HV đó thì dừng; còn HV khác thì việc, tin chỉ kể HV còn lại; khôi phục HV thì trở lại. Hoàn tác thêm HV: người đã đọc vẫn có một tin "Dừng hẳn" | 70-8c, TB-4, D61e-74 |
| 4 Hoàn tác Chuyển ngay | Admin đã xong hoặc đã chuyển việc của HV khác vẫn Hoàn tác được; quyết định hẹn đã tới đúng tuần thì việc cũng mở lại | 70-8d, 8q |
| 5 "Ngay hôm nay" cùng ngày với HV hẹn | HV làm ngay không vào việc Admin; thêm: hẹn hôm trước mà hôm sau đổi sang làm ngay cũng rời việc | 70-8e, 8p |
| 6 Người vừa nhận việc | Tin để biết cũ chưa đọc gỡ | 70-8f |
| 7 Hẹn giữ lớp ↔ sang lớp khác | Mỗi Admin một tin mỗi lần bấm, mở việc chính | 70-8g |
| 8 Hẹn → làm ngay | Admin đang giữ việc giữ tiếp | 70-8h |
| 9 Dừng việc chính kèm huỷ | Một tin | 70-8i |
| 10, 11 Tin thừa, tin mất | Đã xong việc thì không có tin mới; tự thêm HV thì tin cũ của mình còn, chữ theo HV mới | 70-8j |
| 12 Đã chuyển tay cho TVV rồi làm ngay | TVV có tin "Dừng hẳn" | 70-8h |
| 13 Người ra quyết định | Không nhận việc, tin về quyết định của chính mình | 70-8k |
| 14 Lớp hẹn kết thúc | Admin có tin "Lớp … sắp kết thúc" ngay lúc bấm, lúc lớp tự đóng không thêm | 70-8l |
| 15 Admin hết vai, xoá tài khoản | Mọi tuyến đều sang Admin khác | 70-8m |
| 16 GVCN đọc tiến trình khi việc đã dừng | Trả lại như 67b; Admin thì hết khi việc dừng | 70-8p |
| 17 Câu đọc người cùng tuyến | Không còn quét cả bảng (đã xem kế hoạch truy vấn trên bản chép thật) | |

**Xác minh thêm:** duyệt đề xuất bấm đôi, lượt tự duyệt chạy hai lần: vẫn một việc, một tin (70-8n) · khôi phục HV trả đủ việc Admin (70-8c) · xoá lớp vừa tạo có để lại việc Admin mở, đã sửa (70-8o).

**Còn lại, PTA xem:**
- Ý 14, "huỷ hẹn kết thúc lớp": web chưa có thao tác nào huỷ hẹn này, nên chưa có gì để gỡ tin. Mở lại lớp thì tin chưa đọc đã gỡ như cũ.
- Xoá HV, xoá lớp vừa tạo: việc con của BPXL vẫn mở. Có từ trước Đợt 70, không sửa.
- Ý 4 mới sửa cho đường Chuyển ngay. Duyệt đề xuất "Ngay hôm nay" vẫn chụp cả việc Admin như trước.
- Duyệt đề xuất rồi Admin làm xong việc: "Huỷ quyết định" ở thẻ đề xuất báo đã có thay đổi. Huỷ ở Chuyển lớp thì được (70-8n).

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
Người đang giữ việc Admin đọc được tiến trình của đúng lần chuyển đó, chỉ đọc, như N566. Không mở được hồ sơ HV chi nhánh khác.

Người máy thêm vào Theo dõi (vì có tin) xem được việc chính khi còn hai điều: còn vai ở chi nhánh việc, chi nhánh lớp cũ hoặc lớp đến; còn tin hoặc việc về HV còn trong lần chuyển. Hết thì rời khỏi Theo dõi, tin cũ mở lớp hoặc danh sách HV thay vì việc chính. Admin từng giữ việc ở chi nhánh đã hết liên quan cũng thôi xem. Người được mời tay giữ nguyên. Người tự bỏ theo dõi vẫn mở được việc chính từ tin cũ, nếu lần cuối đúng là tự bỏ và còn vai ở chi nhánh liên quan.

## Phép kiểm
`prDot70` xanh hết. Sau 17 ý rà: mọi nhóm tệp gọi hàm liên quan chạy lại, xanh hết. `tsc` máy chủ và web sạch.

**Phép kiểm cũ phải đổi:**
- CK-8 tắt Admin mẫu: việc Admin nay không vào bản chụp Hoàn tác (ý 4), phần đó thử ở 70-8d, 8q.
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
| Chuyển một HV: tuần sau · ngay | 59 → 67 · 94 → 102 lượt mạng | 67 · 102 |
| Chuyển ngay một HV, tính câu | 269 → 270 câu | 270 |
| Bước tiếp: đổi · đổi lớp ngay | 52 → 53 · 95 → 100 lượt mạng | trong trần |
| Kết thúc học kèm huỷ chuyển lớp | 53 → 61 lượt mạng | 61 |

`ponytail:` trong `viecAdmin.ts`, `tuyenLe.ts`: dò mọi tin gộp đổi GV · hai lần bấm hàng loạt trong 10 phút về cùng Admin · Hoàn tác lần sửa thứ hai thì tin "Cập nhật" chưa đọc mất phần của lần đầu · một câu mỗi lớp khi tìm người vào lớp.

**Máy kiểm giao diện:** 8 "phải sửa" (biểu tượng ⚠, viền focus đặt chung ở `index.css`, dòng bấm được) nằm ngoài phần đợt này sửa.

## Sửa trên bản ghép (`39eb9ab38`, 13 ca đỏ của lượt kiểm đầy đủ)
**Chủ SP nhắn thẳng 31/12:** hộp Theo dõi "cuộn được, không dài quá, cho gọn lại để phần thêm người rõ ràng". Danh sách cao tối đa năm hàng rưỡi rồi cuộn; hàng nút đứng yên, "+ Thêm người" là nút chính. Hộp dùng chung nên mọi panel đều đổi.

- DTL1: đặt tên cột cho mọi vế của các câu gộp (Turso đòi).
- GB-18, GD-8, GD-11 không do Admin: nhánh riêng `1474b4543` xanh. Mô tả việc chính (N573, Đợt 73) phải chờ kiểm quyền rồi mới đọc. Nay đọc cùng lượt, có trả ra hay không vẫn theo quyền. Về 20 · 31 · 18 lượt, **không nâng trần**.
- Thêm 35 HV lớp FT, thêm 30 HV lớp thường: chèn việc con lấy luôn dòng vừa sinh, khỏi đọc lại. Về 87 · 81 câu, **không nâng trần**.
- `/transition/lop-khac` về 15 câu, **không nâng trần**.
- Chỗ PTA ghép tay `tinChuyenNgay`: đúng ý cả hai nhánh, không sửa. Tin cũ đọc cho mọi người nhưng `baoViecLuot` lọc theo từng người.

Gộp ở đường có Admin: gỡ người hết liên quan chạy một lần mỗi lần lưu (trước hai, ba lần) · việc chính vừa sinh thì không đọc việc, tin của nó · người giữ phiếu Bàn giao đọc chung câu người liên quan · đổi GV đọc năm câu trong hai lượt.

| Đường | Trần cũ → mới | Trước khi gộp → đo |
|---|---|---|
| Quyết định cả lớp sang FT | 119 → 133 câu | 140 → 133 |
| Quyết định cả lớp kèm bổ trợ | 108 → 122 câu | 130 → 122 |
| Đổi 10 HV lên lớp thành học lại | 98 → 108 câu | 113 → 108 |
| Chuyển một HV tuần sau: ra mới · ghi đè · Hoàn tác | 72 → 84 · 65 → 74 · 56 → 66 câu | 91 · 78 · 75 → 84 · 74 · 66 |
| Huỷ 8 quyết định | 176 → 177 câu | 179 → 177; Admin chạy một lần sau mọi lệnh, phần theo số lệnh là câu có từ trước |
| Lưu phân công một lớp | 77 → 84 lượt mạng | 88 → 84 |
| Hộp Chuyển lớp cả lớp | 51 → 52 câu, 280 → 281 dòng | 53 → 52 |

Không theo số HV: 70-6d đo phần thêm vì Admin ở 1 và 30 HV, bằng nhau. Không theo số lớp: 70-4c.

## Để bấm thử cuối
- Hộp Theo dõi có nhiều người: cuộn, bỏ một người ở cuối danh sách, bấm "+ Thêm người".
- Admin: chuông có tin, bấm mở đúng việc; Hoàn thành; chuyển phụ trách cho BPXL rồi Hoàn tác.
- Admin kiêm TVV, Admin kiêm GV: việc "Nhận thông tin" nằm ở mục nào của Công việc.
- Head: Cuối khoá, chốt nhiều HV sang nhiều lớp, hộp báo có một dòng Admin; chuông Admin chỉ một tin.
- Head: đổi GV nhiều lớp, có tích và không tích, rồi Hoàn tác.
- GV mới chưa tới tuần dạy: bấm tin "Sắp nhận" mở được việc chính.
- Panel hẹp, việc có từ ba người phụ trách: người thứ ba trở đi có hiện đủ không.
- Hàng Theo dõi có hơn 10 người: hiện "+n".
- Bản tiếng Anh: hộp giao việc, tin của Admin, mục Trợ giúp của Admin.
