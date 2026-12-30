# Bàn giao Đợt 71e · Điểm, nhận xét, trang Test (nhóm 2, nhóm 8, hai ý P3)

Nhánh `claude/dot-71e-diem-cd400f`, nền `9701df834`. Mười một lỗi nhóm 2, sáu lỗi nhóm 8 và hai ý P3 đều đúng, **không bác lỗi nào**. Không migrate, không đường API mới, không mockup.

## Đã sửa

### Nhóm 2 · người sau đè người trước

| Mã | Trước | Sau | Phép kiểm |
|---|---|---|---|
| K8-L01 | Hai người cùng sửa nhận xét: người sau đè, không ai hay | Hiện hai bản ngay dưới ô, nút Lưu tắt tới khi chọn. Ở hộp nhập điểm MT, hộp Nhận xét lớp thường, ô nhận xét hồ sơ MT và bài lớp thường | 71e-1, 2, 3, 9, 10, 11 |
| K8-L02 | Ghi vắng đè điểm người khác vừa chấm | Hỏi "… vừa chấm … — vẫn ghi vắng?" (Ghi vắng · Giữ điểm), ở "-", nút Vắng và hộp Ghi vắng | 71e-4, 5, 12 |
| K8-L03 | Lưu nhận xét được thì nút "Lưu lại" của điểm đang lỗi biến mất | Nút ở lại tới khi điểm lưu thật | 71e-12 |
| K8-L05, L08 | S Expert: đè band, nhận xét của nhau, kể cả lúc Hoàn tác. Đổi ngày rồi đóng không hỏi | Chỉ gửi ô đã đổi, hai bản dưới đúng ô, Hoàn tác không đè. Đổi ngày cũng tính là chưa lưu | 71e-6, 13 |
| K9-L07 | Sửa câu hỏi tình hình đè người khác | Hiện hai bản | 71e-14 |
| K8-L10 | Lọc Còn trống: chấm ô cuối thì hàng biến mất cùng Hoàn tác | Hàng và lớp ở lại, đúng chỗ, tới khi tắt lọc hay đổi tuần | 71e-16, ảnh |
| K8-L11 | Người kia mới chấm vài tiêu chí: câu hỏi ghi "—" | "… đang chấm dở lúc …: TA 5, CC 6" | 71e-8 |
| K8-L12 | Hoàn tác bị từ chối, ô vẫn hiện số cũ | Ô tải lại số đang lưu | 71e-12 |
| K8-L14 | Ghi vắng ở lưới: thông báo góc che ô đang gõ | "✓ Vắng · Hoàn tác" ngay tại ô | 71e-12, ảnh |
| K8-L19 | "Ghi {ngày}" không dịch; câu MT0 chỉ tới trang đã bỏ | Có tiếng Anh; chỉ "Test › Lịch Test tuần" | prEn |

### Nhóm 8 · trang Test

| Mã | Trước | Sau | Phép kiểm |
|---|---|---|---|
| K8-L04 | Gõ ô hai lúc ô một đang lưu: trang chạy lặp hết sức, Back không ăn | Ghi tuần lên địa chỉ đúng một lần, chữ đang gõ còn nguyên | 71e-17, đo bên dưới |
| K8-L06 | Admin kiêm TVV chỉ thấy HV của mình, "Đã chấm đủ" | Thấy cả chi nhánh; HV của mình chọn ở ô TVV | 71e-15 |
| K8-L17 | Dời hạn chấm, xếp cả lớp loại thường không Hoàn tác được | Có Hoàn tác, trả đúng hạn và lý do cũ. Người khác đổi tiếp thì không đè | 71e-18, 19 |
| K8-L13 | Kế hoạch Test, Xếp lịch Test: HV trùng tên giống hệt nhau | Ngày sinh dưới tên. Người chỉ xem lịch không nhận | 71e-20 |
| K8-L16 | Màn 1280, sáu cột MT: "+ MT" nằm ngoài màn (đã đo: bảng 1396 trong khung 1229) | Cột Thêm ghim mép phải | ảnh |
| K8-L18 | Chọn GV chấm lưu lỗi: im lặng về người cũ | "Không lưu được · Thử lại" | 71e-21 |

### Hai ý P3 · Checkpoint của HV chuyển lớp

| Ý | Sau | Phép kiểm |
|---|---|---|
| Bài có điểm về lớp mới | Lấy đúng lượt gần nhất. Bài chưa thi HV đang giữ ở lượt đó dời lượt sau, hết lượt thì huỷ như lúc chuyển lớp. Lượt đã có điểm, đã qua tuần, hoặc chỉ mình HV này có thì không đẩy | 67a-14 (đổi), 71e-22 |
| Lớp Tự xếp chỉ có bài HV mang sang | Vẫn chờ Head xếp lượt đầu | 71e-23 |

## Cách làm, cần PTA biết

- Dùng lại `kiemChamTrung` và `HaiBan`, không có khối thứ hai. Trang cũ không gửi bản lúc mở thì lưu như trước (có phép kiểm).
- Tệp sửa ngoài danh sách nhóm 2, 8: `PhieuMt.tsx`, `LuotThuongPage.tsx`, `MotKyNang.tsx`, `PanelQuaHan30.tsx`, `DongThi.tsx`, `LuoiFT.tsx`, `thongBaoVang.ts`, `keHoachTest.ts`, `hoanTacLich.ts`, `NganXepLichMt.tsx`, `kieu.ts`, `index.css` (một dòng). Không đụng tệp nào trong danh sách cấm.
- Nhận ra "bài mang sang": bài tạo trước lúc HV vào lớp và từ đó chưa ai xếp hay dời theo lớp này.
- Năm phép kiểm cũ so chữ trong mã được đổi theo bản mới: `dot26Vang` (ba chỗ), `prDot40a2`, `prDot42b1`. Khung thử web ở `prDot40c2` thêm `patch` và nút của thông báo.

## Cần PTA quyết

1. **Hoàn tác điểm sau khi bài về lớp mới.** Nhập điểm làm bài chưa thi dời hoặc huỷ; Hoàn tác điểm đó không trả lại bài đã dời, đã huỷ (bài đổi lớp cũng vậy từ trước). Đề xuất: giữ, vì lớp Tự xếp mở lại bài huỷ, lớp thường thì Head xếp lại.
2. **"Nhận xét GV phụ trách"** của Speaking chấm chéo (`luuNhanXetPhuTrach`) chưa so bản lúc mở. Không nằm trong lỗi được giao. Đề xuất: làm cùng 71c.
3. Đang lọc theo TVV, chữ "✓ Đã chấm đủ" chưa nói là của riêng HV mình. Đề xuất: "HV của bạn đã đủ".

## Bảng câu hỏi logic (K19)

| Câu | Trả lời | Phép kiểm |
|---|---|---|
| Hai người cùng sửa | Người sau nhận 409, dữ liệu người trước còn nguyên | 71e-1 đến 6, 9 đến 14 |
| Lưu kèm điểm và chữ mà chữ lệch | Chặn cả lần lưu, điểm chưa ghi; "Giữ của tôi" gửi điểm và chữ đang ở hộp | 71e-2, 10 |
| Trang cũ chưa tải lại | Không gửi bản lúc mở thì lưu như trước; gửi sai kiểu thì 400 | 71e-1, 3, 4, 6 |
| E5 Hoàn tác trả đủ | Hạn chấm, xếp cả lớp trả như trước. Thiếu: câu 1 ở trên; HV chưa có lộ trình thì lộ trình rỗng vừa mở ở lại | 71e-18, 19 |
| F1 Có chặn mới không | Không. 409 chỉ để hỏi | 71e-4, 9 |
| F3 Quyền | Không đổi. Ngày sinh không tới người chỉ xem lịch | 71e-20 |
| H1 Admin kiêm TVV | Mặc định cả chi nhánh; TVV thường như cũ | 71e-15, prLocTvv |
| A, B, C, D | – không sinh việc mới, không đụng tuyến hay khung panel | |

## Tốc độ + compute

- Đường nhập điểm **không thêm câu SQL** khi không ai sửa chen (71e-7). Tìm người sửa cuối chỉ chạy khi đã lệch.
- Trang Test lúc gõ ô hai khi ô một đang lưu (mạng chậm 4 giây), số nhịp máy rảnh trong 3 giây: **trước 448, sau 778.645**. Địa chỉ đổi đúng một lần.
- `tocDo.run`: 99 / 99 đạt, không đổi trần.
- Dời hạn chấm, xếp cả lớp: thêm bản chụp lịch để Hoàn tác (như Dời lịch), chỉ khi bấm các nút này.
- Tự xếp Checkpoint: thêm một câu, chỉ khi lớp có đúng một lượt. Bài về lớp mới: thêm một câu đọc, chỉ ở lần bài đổi lớp.

## Chú thích `ponytail:`

- `hoanTacLich.ts` `lopCoHoanTac`: lộ trình vừa mở ở lại sau Hoàn tác.
- `regular.ts` `sinhCheckpointKeTiep`: chỉ nhận ra lớp "toàn bài mang sang" khi lớp có đúng một lượt.

## Đã kiểm

- 23 phép kiểm 71e đạt. Chạy lại 71e-1 đến 23 (trừ 71e-7, là phép đo) trên mã gốc: đều đỏ.
- 191 tệp phép kiểm có đụng điểm, Test, Kế hoạch Test chạy lẻ theo nhóm; các ca đỏ đã sửa và chạy lại đạt. `prDot28a` có một lượt "fetch failed" khi máy bận, chạy riêng thì 27 / 27 đạt.
- `keHoachTest` chạy lẻ có bốn ca đỏ, mã gốc chạy lẻ cũng đỏ đúng bốn ca đó.
- `tsc` máy chủ và web sạch, chín `kiem-*` đạt. **Chưa chạy `npm run check` đầy đủ** (PTA xếp lượt).
- `kiem.mjs` trên mọi tệp web vừa sửa, so với cùng các tệp ở mã gốc: "phải sửa" cùng loại, cùng số chỗ, đợt này không thêm lỗi nào. Bản mới có thêm dòng phông `Segoe UI Symbol` ở `index.css` 4377: dòng cũ, bản gốc không báo vì được quét ngoài kho, không có `DESIGN.md`.

## Để bấm thử cuối

1. GV và Head cùng mở nhận xét một bài MT, bài lớp thường, S Expert: Giữ của tôi, Dùng bản mới, rồi Hoàn tác.
2. GV gõ "-" vào ô Head vừa chấm: Giữ điểm, rồi Ghi vắng và Hoàn tác tại ô. Cả hộp Ghi vắng ở hồ sơ MT.
3. TVV và Admin cùng sửa câu hỏi tình hình.
4. Head: dời hạn chấm một môn, cả đợt, "Dùng lại hạn mặc định", Xếp cả lớp theo đề xuất, mỗi việc một lần Hoàn tác.
5. Admin kiêm TVV mở Test từ menu.
6. Kế hoạch Test ở 1280, lớp có sáu cột MT, cuộn ngang.
