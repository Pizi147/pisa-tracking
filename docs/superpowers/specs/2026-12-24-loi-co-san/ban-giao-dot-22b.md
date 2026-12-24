# Bàn giao Đợt 22b — Cuối khoá (24/12/2026)

Nhánh `claude/dot-22b-cuoi-khoa-a3e37d`. Gồm Việc 7, Việc 8 (`ke-hoach.md`) và mục 9 của Đợt 24. Vào main riêng.

## Đã làm
- **Việc 7 · Hoàn tác cả lượt chốt:** hộp "Đã chốt n HV" có một nút "Hoàn tác" cho mọi HV của lượt (Từ tuần, Ngay hôm nay, Kỳ vọng). Tất cả hoặc không: một HV đã bị người khác sửa, huỷ, hoặc đã sang lớp thì cả lượt không đổi gì, báo HV nào và ai sửa. "Thử lại n HV" gộp vào cùng nút. Đóng hộp rồi thì huỷ từng HV như trước.
  - Máy chủ: cả lô một bản ghi hoàn tác (`raLenhCoHoanTac`), kiểm hết rồi mới ghi trong một giao dịch. Quyền `coTheChotLoTrinh`, kiểm ở máy chủ.
  - Hai thông báo Hoàn tác riêng (chuyển ngay, Kỳ vọng) bỏ, nhập vào nút chung. Số Case Kỳ vọng đã huỷ hiện ở hộp.
  - Chốt xong, trang cuộn tới hộp.
- **Việc 8 · Ô Tuần:** cột Tuần 150 px ở trang, 138 px ở panel; cột Lớp mới của panel 122 px. Đã đo trên màn, xem "Đo trên màn".
- **Đợt 24 mục 9:** lớp chi nhánh khác mà người đang xem không chốt được thì báo ngay ở dòng, không vào hộp giao việc. Máy chủ vẫn chặn như cũ.

## Tệp ngoài danh sách "Được sửa"
- `server/src/normal/kyVong.ts`: tách `daoKyVong` để đảo Kỳ vọng trong cùng giao dịch; điều kiện cũ giữ nguyên (người lưu, 15 phút).
- `web/src/index.css`: độ rộng cột Tuần.
- `server/src/tests/tocDoDuong.ts`: trần số câu, xem dưới.
- `server/src/classes/tinLuotChuyen.ts` (`boDongLuot`), `server/src/classes/banGiao.ts` (`thuTinBanGiao`): nhận danh sách, để số câu không theo HV.

## Số đo (K18)
| | Trước | Sau |
|---|---|---|
| Chốt mới 20 HV | 119 câu | 127 (40 HV cũng 127) |
| Sửa quyết định 20 HV | 107 | 115 |
| Hoàn tác lượt chốt mới | chưa có | 40 (20 và 40 HV như nhau; bản đầu 173 · 313) |
| Hoàn tác lượt sửa quyết định | chưa có | 72 (20 và 40 HV như nhau; bản đầu 162 · 262; trước khi gộp chuông mới của main là 70) |

- Chốt tốn thêm 8 câu cố định mỗi lô. Ba trần cũ nâng đúng 8: `raLenhCaLop` 111 → 119, `raLenhSinhBoTro` 100 → 108, `doiLenhHuyBoTro` 88 → 96.
- Hoàn tác đọc và ghi theo danh sách: `huyCacLenh` (tách từ `huyMotLenh`), `traVe` nhận nhiều dòng, `boDongLuot` nhận cả lô. Trần `hoanTacTuanSauLo` 200 → 80, `chotTuanSauLo` 200 → 137. D22b-7 so 20 với 40 HV.
- `ponytail:` trong `huyCacLenh`: hẹn "Lộ trình mới · Lớp khác" bị huỷ thì ghi từng lộ trình; loại này ra từng HV, không ra theo lô.

## Đo trên màn (px)
| Chỗ | Main | Đợt 22b |
|---|---|---|
| Trang 1440 và 1280: ô Tuần / chỗ cho chữ | 130 / 80 | 150 / 100 |
| Panel 1440 và 1280: ô Tuần / chỗ cho chữ | 112 / 62 | 138 / 100 |
| Panel: ô Lớp mới / chỗ cho chữ | 112 / 66 | 122 / 76 |
| Panel: ô Bước tiếp | 112 | 106 |
| Cột tên: trang 1440 · 1280 | 608 · 448 | 588 · 428 |
| Cột tên: panel 1440 · 1280 | 249 · 217 | 219 · 187 |

- Chữ cần: "W3 JAN 2027" 93,3; mã tuần rộng nhất "W1 MAR 2027" 98,3; "MB ELE 92" 68,4; "MB ELE 102" 74,4; "Lên ELE" 50,2.
- Không tràn bảng, không tràn trang; các dòng cao đều 56.
- Đo xong mới thấy độ rộng tính trước đó (142 / 128, Lớp mới 106) còn thiếu 1 đến 3 px ở ô Tuần và cắt mã lớp trong panel. Đã sửa.
- Lớp 24 HV: đang cuộn ở dòng cuối (đầu bảng y = -502) mà chốt thì trang cuộn về, hộp ở y = 207.
- Lượt có HV lỗi: chốt 4, 4 lỗi → "Thử lại" đủ 8 → Hoàn tác còn 0 quyết định. Lượt 24 HV: Hoàn tác còn 0, tuần vừa gõ còn nguyên.

## Bảng K19
| Mã câu | Trả lời | Phép kiểm |
|---|---|---|
| Hoàn tác về đúng trước đó | Quyết định cũ, nháp, đề xuất của GVCN, MT0 trả lại | D22b-1, D22b-2 |
| Bấm hai lần | Lần hai báo lỗi, không đổi gì | D22b-1; bản chép 13/13 lượt |
| Người khác sửa xen giữa | Cả lượt không đổi, nói HV nào và ai | D22b-3 |
| Lượt trộn ba loại | Một lời gọi, đảo ngược thứ tự ghi | D22b-4, D22b-5 |
| Quyền | GVCN, Head chi nhánh khác bị chặn | D22b-1, D22b-8 |
| Chuông, việc bàn giao | "Sắp nhận" đếm lại; việc bàn giao đóng; chữ GVCN đã ghi còn | D22b-6 |

## Đã kiểm
- `npm run build:server` (có kiểm kiểu) và `tsc -p tsconfig.web.json --noEmit`: đạt.
- 904 phép kiểm ở 36 tệp có đường ra / sửa / huỷ / hoàn tác quyết định, tin lượt, chữ EN: đạt hết.
- Sau khi gộp main `678fcff12` (Đợt 20b, 22c): dịch lại, chạy lại các tệp trên cùng `prDot20b`, `prDot22c`, `prSl`, đo tốc độ, `kiem-*`: đạt. Riêng `prDot22c` ở máy Windows ném lỗi vì mẫu tìm chỉ nhận LF (`prDot22c.tests.ts:12`), tệp nguồn để LF thì đạt; không thuộc đợt này, chưa sửa.
- Sau khi gộp main `7979b93bc` (mọi đợt còn lại): dịch lại, 2041 phép kiểm ở 63 tệp đạt hết, gồm các tệp trên và phép kiểm của Đợt 16, 18, 20 đến 24, `prGop`, `prBanGiaoGv`, `prChuongV2`. Chạy lại đo tốc độ, `kiem-*`, 26 lượt trên bản chép: đạt.
  - Ghép tay: `hoanTacLenh.ts` (một bản ghi cả lô của 22b chạy trong `ghiGop` của 21a; đếm lại "Sắp nhận" và báo lớp cũ theo cách gọi mới của main), `lenhChuyen.ts` (import), `en.ts` (câu dịch hai bên).
- Phép đo tốc độ `tocDo.run.js`: 98/98. Chín bước `kiem-*` của `npm run check`: đạt.
- Bản chép `mig.sqlite` (đã migrate ở scratchpad), 13 lớp (7 thường, 6 FT): chốt mới cả lớp rồi hoàn tác, và sửa quyết định của HV trong lớp (nửa đổi tuần, nửa sang Bảo lưu) rồi hoàn tác. Quyết định, bàn giao, lộ trình, nháp, đề xuất, ghi danh, Case về đúng như trước ở cả 26 lượt; `integrity_check` ok, 0 lỗi khoá ngoại.
- Lỗi tìm thấy ở lượt sửa: quyết định Lên lớp đổi sang Bảo lưu rồi hoàn tác thì Lộ trình tiếp theo còn sót ngày xem lại. Đã sửa ở `theoQuyetDinhCu`, phép kiểm D22b-1b.
- Máy kiểm giao diện `kiem.mjs --tu 1280 --bo 63,19`: số mã trên hai tệp vừa sửa bằng bản trên main, không thêm mã mới.

## CHƯA làm
- Ảnh đã chụp trên dữ liệu mẫu (chủ SP cho phép 24/12), để ở scratchpad, không commit. Chưa bấm: lượt trộn ba loại và hai người sửa xen nhau (mới có phép kiểm máy).
- Chưa chạy `npm run check` đầy đủ (PTA chạy trên cloud).

## Lỗi có sẵn, chưa sửa
- Panel: chọn Bước tiếp "Tạm dừng / Kết thúc học" cần 157 px, ô không đủ chỗ (main 112, nay 106) nên chữ bị cắt. Tính từ số đo, chưa chụp.
- Thông báo nổi "Đã hoàn tác" che nút Chốt ở góc phải dưới cho tới khi nó tắt.

## Để bấm thử cuối
1. Head, Cuối khoá lớp thường: chốt vài HV "Từ tuần" → hộp có "Hoàn tác" → bấm → quyết định mất, lựa chọn đang nhập còn.
2. Lượt trộn "Ngay hôm nay" + "Từ tuần" + Kỳ vọng → một nút đảo hết.
3. Hai người: người thứ hai sửa một HV rồi người đầu bấm Hoàn tác → không HV nào đổi, báo tên.
4. Chọn lớp chi nhánh khác → báo ngay ở dòng, nút chốt không mở hộp giao việc.
5. Ô Tuần "W3 JAN 2027" đủ chữ ở 1440, 1280 và trong panel Công việc.
6. Lớp đông: chốt xong thấy ngay hộp có nút.

## Cần chủ SP quyết
- Lượt chốt có Kỳ vọng: quá 15 phút, hoặc Kỳ vọng do người khác lưu, thì cả lượt không hoàn tác được. Khuyến nghị giữ, vì "tất cả hoặc không" cần Kỳ vọng cũng đảo được.
