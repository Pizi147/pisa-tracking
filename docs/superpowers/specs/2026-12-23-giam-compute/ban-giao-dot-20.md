# Bàn giao Đợt 20 · Việc 1 (N387)

Nhánh `claude/dot-20-nho-cau-doc-748e9d`, gốc main `311f1fcff`. Đã gộp main `ae59d92b2` (có Đợt 13 và 14). PTA đã rà bản `9af63f261`: không có lỗi phải sửa. Chưa push, chưa mở PR. Check đầy đủ sau lần gộp này CHƯA chạy, chờ PTA xếp lượt; xem mục Phép kiểm. Việc 2 và Việc 3 không nằm ở đây.

| Phần | Commit | Đã làm |
|---|---|---|
| Mức 1 · đúng địa chỉ | `fc3ef2ffd` | `platform/nhoCau.ts` (tệp mới): mỗi trang GET nhớ các câu đọc đã dùng, lần sau gửi cả danh sách một lượt vào kho gửi trước của Đợt 19. |
| Mức 2 · theo khuôn | `139a20203` | Lần đầu mở một HV / Case / lớp khác: mượn câu chung của hai trang cùng loại vừa mở. |
| Ba kết nối | `f50cb4ef8` | Lô từ 12 câu chia qua 3 kết nối song song (`docTurso.ts`), dùng cho cả lô của `docTruoc`. |

Tắt khẩn cấp: `NHO_CAU=0` tắt mức 1 và 2 · `DOC_KET_NOI=1` về một kết nối · `DOC_THANG=0` tắt tất cả. Cả ba đọc lúc chạy, đặt biến trên Netlify rồi deploy lại là có hiệu lực.

## Số đo · mở lại một trang đã mở

Bản chép thật, Turso giả trễ 4 ms mỗi lượt, `scripts/do-turso-gia.mjs`, ngày 24/12, bốn vòng xen kẽ. "Trước" là `NHO_CAU=0 DOC_KET_NOI=1` (đúng đường của Đợt 19), "sau" là mặc định. ms là trung vị bốn vòng. Máy có hai phiên khác chạy phép kiểm trong phần lớn thời gian đo, nên ms có nhiễu; số lượt mạng không đổi giữa các vòng.

| Đường | Lượt mạng, kết nối mới | ms | Lượt mạng, kết nối ấm | ms | Câu | Dòng |
|---|---|---|---|---|---|---|
| GVCN · /my-work | 22 → 5 | 273 → 172 | 18 → 4 | 189 → 101 | 42 | 570 |
| GVCN · /classes/:id/ho-so | 92 → 4 | 622 → 192 | 77 → 4 | 489 → 140 | 77 | 1321 |
| GVCN · /hoc-vien-lop | 61 → 4 | 472 → 182 | 48 → 4 | 340 → 122 | 48 | 2742 |
| GVCN · /students/:id | 68 → 4 | 426 → 105 | 60 → 4 | 334 → 59 | 60 | 191 |
| GVCN · /cases/:id | 43 → 4 | 291 → 93 | 38 → 4 | 218 → 39 | 38 | 77 |
| Head · /my-work | 21 → 4 | 272 → 177 | 18 → 4 | 204 → 116 | 49 | 730 |
| Head · /my-work (Tất cả) | 34 → 4 | 660 → 438 | 26 → 4 | 516 → 367 | 71 | 5736 |
| Head · /classes/:id/ho-so | 125 → 4 | 886 → 280 | 104 → 4 | 723 → 229 | 104 | 2637 |
| Head · /hoc-vien-lop | 52 → 4 | 480 → 252 | 41 → 4 | 384 → 204 | 41 | 6514 |
| Head · /students/:id | 68 → 4 | 423 → 96 | 59 → 4 | 324 → 52 | 59 | 231 |
| Head · /cases/:id | 45 → 4 | 297 → 77 | 40 → 4 | 226 → 36 | 40 | 84 |
| Admin văn phòng · /my-work | 20 → 4 | 188 → 100 | 9 → 2 | 72 → 37 | 9 | 90 |
| QT · /my-work | 16 → 4 | 305 → 195 | 15 → 4 | 197 → 148 | 45 | 1883 |
| QT · /my-work (Tất cả) | 37 → 4 | 1240 → 1086 | 28 → 4 | 1057 → 904 | 73 | 14111 |
| QT · /hoc-vien-lop | 55 → 5 | 495 → 311 | 44 → 5 | 399 → 226 | 44 | 7263 |
| Tổng | 759 → 62 | 7330 → 3756 | 625 → 59 | 5672 → 2780 | như trước | như trước |

- Nội dung 15 đường trùng từng ký tự ở cả bốn vòng. Câu và dòng không tăng ở lần mở lại ổn định.
- Đếm theo lời gọi mạng. "4" là câu kiểm phiên cộng ba lời gọi đi cùng lúc, nên chỉ phải chờ hai lần. Với một kết nối, đúng các đường này còn 2–3 lượt.
- Turso giả là một tiến trình một luồng nên bảng này không thấy lợi của ba kết nối. Phần đó đo riêng ở dưới.

## Số đo · lần mở đầu tiên (mức 2)

Sau khi cùng người đó đã mở hai trang cùng loại, trễ 4 ms. Đo trước khi thêm ba kết nối, nên mỗi lô lớn đang tính là một lượt; với bản cuối số lời gọi cao hơn một ít, số lần chờ không đổi.

| Đường | Lượt mạng | ms |
|---|---|---|
| GVCN · /students/:id | 53,7 → 32,7 (bớt 39 %) | 310 → 203 |
| GVCN · /cases/:id | 36,3 → 15,5 (bớt 57 %) | 201 → 100 |
| GVCN · /classes/:id/cham | 12,7 → 8,7 (bớt 32 %) | 92 → 79 |
| Head · /students/:id | 52,3 → 33,5 (bớt 36 %) | 294 → 198 |
| Head · /cases/:id | 36,2 → 16,5 (bớt 54 %) | 195 → 102 |
| Head · /classes/:id/cham | 11,0 → 10,5 (bớt 5 %) | 74 → 73 |

Ngưỡng 15 % đạt ở `/students/:id` và `/cases/:id`. `/classes/:id/cham` đạt với GVCN, không đạt với Head; mã chung cho mọi đường nên không tách riêng.

Khác kế hoạch: kế hoạch ghi khoá khuôn = khuôn đường + vai, dùng chung giữa mọi người cùng vai. Ở đây khuôn chỉ dùng trong cùng một phiên. Đổi quyền, đổi góc nhìn hay đổi người thì không câu nào của lần trước được gửi, và không phải thay id người dùng trong tham số. Giá phải trả: mỗi người phải mở hai trang cùng loại rồi mới có lợi.

## Số đo · ba kết nối song song

Cả trang, trung vị 11 lần, Turso giả bốn tiến trình trên cùng tệp, chỉ đổi số kết nối.

| Trễ mỗi lượt | Tổng 7 trang: 1 / 2 / 3 kết nối | Nhanh thêm: 2 / 3 kết nối |
|---|---|---|
| 4 ms | 1593 / 1316 / 1170 ms | 17 % / 27 % |
| 25 ms | 2123 / 1742 / 1628 ms | 18 % / 23 % |

Trang nặng lợi nhiều (hồ sơ lớp của Head 32 % / 26 %), trang Case gần như không (4 % / 1 %).

## Bộ nhớ

2.000 lượt địa chỉ khác nhau (HV, Case, hồ sơ lớp, chấm, Công việc): đủ 500 danh sách, 20.899 câu. Bộ nhớ JS ở 73–79 MB so với 49 MB khi tắt, tức thêm khoảng 24–30 MB; đầy 500 thì không tăng nữa, xoá danh sách thì về 49 MB. Bộ nhớ cả tiến trình 323 so với 285 MB.

## Phép kiểm

`server/src/tests/prDot20.tests.ts`, chạy cùng Đợt 19: `PISA_CHI_TEP=prDot20,prDot19 node dist-server/server/src/tests/run.js` → 404 đạt, EXIT 0. CT-1 đến CT-6 theo kế hoạch, thêm:

- CT-7: lô hỏng thì đọc lẻ và vẫn đúng, cảnh báo không có mã phiên; hai công tắc tắt hẳn.
- CT-8: 500 khoá, 150 câu một khoá; khoá và danh sách không chứa mã phiên.
- CT-9: mức 2.
- CT-10: ba kết nối, kể cả lúc một kết nối đứt hoặc lỗi.

Đã thấy đỏ trước khi viết mã: CT-1, 2, 3, 4, 6, 7, 8, 9. CT-5 xanh từ đầu vì đường cũ vốn đúng, ca này chỉ để giữ. CT-10 viết sau mã. tsc web, tsc máy chủ và `kiem-esbuild` đạt.

**Check đầy đủ, 24/12, trên `5229aa8fe`: CHƯA ĐẠT, EXIT 1.** 8502 đạt, 1 không đạt.

| Bước | Kết quả |
|---|---|
| build máy chủ, tsc web, `kiem-esbuild`, tám bước `kiem-*` còn lại | EXIT 0 |
| `chayNhom` (2 nhóm + tốc độ, 01:06–01:15) | EXIT 1, chỉ đỏ N46 |
| Tốc độ (`tocDo.run`, nằm trong `chayNhom`) | 98 đạt |
| `sqld.run` | EXIT 0 nhưng bỏ qua, máy không có `sqld` |

N46 (`prAuViec.tests.ts`, khoảng dòng 169) là lỗi có sẵn của phép kiểm khi chạy từ 0 đến 7 giờ sáng (theo PTA), Đợt 13 đã sửa.

**Sau khi gộp main có Đợt 13 và 14, trên `6f48e7158`** (24/12, 01:24–01:39, chưa phải check đầy đủ):

| Phần | Kết quả |
|---|---|
| `prDot20`, `prDot19`, `prAuViec` | EXIT 0, 412 đạt, N46 xanh |
| Tốc độ (`tocDo.run`, trần ở `tocDoDuong.ts`) | EXIT 0, 98 đạt, không đổi trần |
| Nhóm 1/2 (nhóm có N46) | EXIT 0, 4535 đạt, 0 đỏ |

Câu đọc mới của Đợt 14 (tìm "Lớp khác", cảm xúc bình luận, danh sách ảnh đại diện) không cần sửa gì ở phần nhớ câu: tham số là chữ và số, dữ liệu ảnh không nằm trong database. Bảng số đo ở trên đo trước lần gộp này, chưa đo lại.

## Điều chưa chắc

1. **Chưa đo trên Turso thật.** Turso giả trả lời đều, không có hàng chờ và chạy cùng máy. Mức giảm compute thật chỉ biết sau khi lên bản chính.
2. **Hàm Netlify vừa mở không có danh sách nào.** Danh sách nằm trong bộ nhớ của từng bản hàm: bản mới, hoặc lời gọi rơi vào bản khác, thì trang đi như lần mở đầu. Tỉ lệ này chưa biết.
3. **Ba kết nối** chỉ lợi nếu Turso chạy song song các luồng đọc của một database. Không thấy lợi thì đặt `DOC_KET_NOI=1`.
4. **Cỡ trả lời:** lô lớn nhất là QT Công việc "Tất cả", khoảng 5,9 MB, chia ba còn khoảng 2 MB mỗi lời gọi. Chưa biết trần của Turso. Vượt trần thì lô hỏng, trang đọc lẻ và vẫn đúng, nhưng cứ hai lần mở lại tốn thêm một lô hỏng; log có dòng `[turso] gửi … câu của lần mở trước hỏng`.
5. **Câu gửi thừa:** lần mở ngay sau khi hàm mất các bảng nhớ sẵn dùng nhiều câu hơn, nên lần kế gửi thừa khoảng 5–20 câu rồi tự chỉnh.

## Để bấm thử cuối

Chủ SP chuyển lượt bấm thử về cuối, sau khi xong hết (N392). Chưa ai bấm tay phần này.

Phải bấm trên máy chủ nối Turso giả (`tests/hranaGia.ts`, cách nối như `scripts/do-turso-gia.mjs`). App chạy trên tệp cục bộ không đi qua phần nhớ câu, bấm ở đó không thử được gì của Việc 1.

Mỗi ca mở trang hai lần trước rồi mới thao tác, để lần sau đi bằng danh sách đã nhớ.

| Vai | Bấm | Phải thấy |
|---|---|---|
| GVCN | Nhập điểm một HV, mở lại hồ sơ HV và lớp | Điểm mới ở cả hai nơi |
| Head | Giao một việc, rồi mở Công việc của người nhận | Việc mới có ngay |
| GVCN | Xong một việc, tải lại Công việc, rồi Hoàn tác | Việc rời danh sách, Hoàn tác thì trở lại |
| Quản trị | Đổi góc nhìn sang GVCN rồi đổi về | Mỗi góc nhìn đúng danh sách của nó |
| GVCN + Head | Hai trình duyệt cùng mở một Case, một bên sửa, bên kia tải lại | Bên kia thấy nội dung mới |
| GVCN | Đăng xuất, người khác đăng nhập trên cùng trình duyệt | Không còn gì của người trước |
| GVCN | Để máy qua đêm, sáng mở lại Công việc | Việc và hạn theo ngày mới |

Phép kiểm máy đã có: sửa / thêm / xoá dòng từ nơi khác (CT-2), đổi góc nhìn, đổi quyền, hết phiên (CT-3), hai người cùng địa chỉ (CT-5). Chưa có: ca để máy qua đêm, mới chỉ có ngày nằm trong khoá.

## Để sau

- Gửi kèm danh sách cùng câu kiểm phiên: bớt thêm một lần chờ mỗi trang. Chưa làm vì phải gửi trước khi biết phiên còn hợp lệ.
- `tocDoDuong.ts` không cần đổi trần: phép đo đó chạy trên tệp cục bộ, không có đường đọc thẳng.
