# Bàn giao phần 42a-2: Đang theo dõi theo mục

Nhánh `phong/dot-42a-2-theo-doi`, nền `dd68a4855`. Đặc tả: `42a-case-trong-tuyen.md` Việc 7 đến 10; luật: `plan.md` N479, N331, N470, N493.
Không migrate, không thêm cột, không thêm đường API. Chưa push, chưa mở PR, chưa chạy `npm run check` đầy đủ (theo lời giao).

## Đã làm
| Việc | Người dùng thấy gì | Trong mã | Commit |
|---|---|---|---|
| 7 | Tuyến SOS hết bước mà còn Case vẫn ở Đang theo dõi, không hạn, không đỏ | `caseMoLo`, `sosMacDinh`, `DongTheoDoiTuyen.chiConCase` ở `tuyen.ts` | `97d6b47ab` |
| 8 | Ai có tên ở ô Theo dõi của vi phạm thì có đúng một dòng | `viPhamMacDinh`, `phamViMacDinh`, cùng `theoDoiMacDinh` | `08d96bf5d` |
| Thêm | PA đang chờ Head duyệt Kết thúc mà GV bấm "Xác nhận, chạy tiếp": thẻ tự rút; Hoàn tác trả thẻ lại | `rutTheKetThuc`, `traTheKetThuc` (`cases.ts`), `giuPaGvGoc`, `traChonPa` | `c661e9cb9` |
| 9 | Năm mục; Head, GĐCN, CX gộp theo lớp; dòng vi phạm có bậc và bước đang ở; việc tay của lớp ghi lớp | `mucTheoDoi.ts` (mới), `TabTheoDoi.tsx`, `tenViecDu.ts` | `619b8b183` |

## Quyền từng vai
Không nới quyền xem. Mọi dòng mới đều là tuyến người đó mở được từ trước: 165 dòng thêm trên bản chép thật, mở thử cả 165 đều được.

| Vai | Vi phạm còn mở: trước → sau | Tuyến chỉ còn Case: trước → sau |
|---|---|---|
| GVCN của lớp | có → có | mất sau 7 ngày → còn tới khi hết Case |
| GV bộ môn của HV | chỉ khi đã làm một bước → có, chỉ xem | mất sau 7 ngày → còn, nếu đang theo dõi tuyến |
| TVV của HV | có → có | mất sau 7 ngày → còn |
| Head, GĐCN chi nhánh | một phần → mọi vi phạm đang mở của chi nhánh | mất sau 7 ngày → còn |
| CX, Lead TVV | như cũ | không có dòng, như cũ |
| BPXL, Lead BPXL | không | không; không nhận bậc, kỹ năng, người giữ Case |
| Admin, Quản trị | như cũ | như cũ |

## Câu K19 (`docs/pta/cau-hoi-logic.md`)
| Mã | Trả lời | Phép kiểm |
|---|---|---|
| A3 | Hết bước và hết Case thì sang "Vừa xong", 8 ngày sau mất | `42a2-7a` |
| B3 | Người theo dõi có dòng khi và chỉ khi có tên ở ô Theo dõi | `42a2-8a`, `42a2-8b` |
| C2, C3 | Bấm dòng lớp mở từng HV; số HV, số mức SOS, số vi phạm bằng số dòng mở ra | `42a2-9b`, ảnh `cap-head-1440` |
| D1 | Link chuông tới dòng nằm trong mục gập, lớp gập: tự mở đúng panel | bấm thử |
| D4 | 1440, 1280 không cuộn ngang | đo `scrollWidth` |
| E5 | Hoàn tác xác nhận PA trả thẻ Kết thúc đúng từng cột; đã gửi thẻ mới thì không dựng lại thẻ cũ | `42a2-k1`, `42a2-k2` |
| F3 | BPXL không nhận kỹ năng, người giữ Case, bậc vi phạm qua API | `42a2-7b`, `42a2-9d` |
| H1 | Đầu trang và cột mục cùng một hàm đếm | `42a2-9a`, `42a2-9c` |
| I2 | Không migrate, không ghi dữ liệu khi đọc | mục dưới |

## Bản chép thật (chép từ `mig.sqlite` 25/12, đã xoá)
- 82 tài khoản đang hoạt động, 16 kiểu vai, so với nền: **không ai mất dòng nào**, Công việc của mọi người giống hệt.
- 180 tuyến SOS, **38 chỉ còn Case**, đúng số trong phiếu; chi nhánh 1 đến 4 có 9, 13, 15, 1 tuyến và mỗi Head thấy đủ số của chi nhánh mình. Không dòng nào có hạn hay đỏ.
- 4 lượt "Thay bởi MTn": không ở "Chỉ còn Case".
- Đọc bằng mọi vai rồi chạy hàm đêm: `viec_sos_cha` 113 dòng, `viec_giao_lan` 1001 dòng, 0 dòng đổi. Hàm đêm ra cùng kết quả như nền.
- Tuyến có `xong_luc`: không dòng nào về Công việc. **54 tuyến từng bấm Hoàn thành tay khi còn bước chưa làm vẫn có hạn, phần lớn quá hạn, trong "Đang phối hợp"**, y như trước phần này. Xem [XM] 2.

## Tốc độ + compute (`GET /my-work/theo-doi`)
| Vai | Câu trước → sau (cùng bản mẫu) | Trần cũ → mới |
|---|---|---|
| Head | 25 → 33 | 21 → 32 |
| GVCN | 25 → 33 | 22 → 33 |
| GV bộ môn | 24 → 32 | 21 → 32 |
| GĐCN | 25 → 33 | không có trần riêng |
| TVV | 30 → 31 | 29 → 31 |
| CX, BPXL, Lead TVV, Quản trị, Admin | không đổi | giữ |

Cột giữa đo bằng script riêng lúc kho nhớ còn trống nên cao hơn số `tocDo.run` (Head 29, GVCN 30, GV bộ môn 29, TVV 28); trần mới = số đó + 3. Tám câu thêm là các câu dựng tuyến vi phạm một lô và một câu Case mở. Số câu không theo số tuyến: 1 HV và 20 HV bằng nhau ở mọi vai (`42a2-8c`); trên bản chép thật, GV có 1 tuyến 28 câu, GV có 34 tuyến 33 câu.
Dòng đọc: Head 494, GVCN 374, GV bộ môn 321; trần 390 → 545, 330 → 412, 215 → 354. Bản chép thật, lâu nhất mỗi vai: Head kiêm GV 89 → 103 ms, GV 32 → 40 ms. `/my-work` không đổi câu nào. Mở trang không gọi thêm request. Chưa đo trên Turso.

## Khác kế hoạch
- Nhãn bậc, nút gập mục dùng kiểu sẵn có của danh sách việc, không vẽ kiểu mới (xem `khop-khac-42a-2.md`).
- `prDot33c` 33c-1 bỏ ngoại lệ "GV bộ môn không có dòng vi phạm": luật mới cho có.
- `TRAN_TUYEN.theoDoi` 23 → 32 câu, 560 → 730 dòng.

## Phép đã chạy
- 325 tệp phép có đọc phần vừa sửa, chia nhóm, cuối cùng đều đạt; `tocDo.run` 99 đạt; `tsc` web sạch; chín `scripts/kiem-*.mjs` không cần app đạt.
- Lượt đầu bắt một lỗi của phần này: chữ "Đình chỉ" so thẳng trong `yThuc.ts` (`EN-NGUON`), đã sửa. Sau dòng sửa đó chỉ chạy lại `prEn`, `prDich`, `prRa20b`, `prDot42a1`, `prDot42a2`, `prDot52`, `yThuc` và nhóm `prDot16c` đến `prDot32a`.
- **Có từ trước, chưa sửa:** `prNhanTrangThai` PR85-K5 là hàm async gọi qua `check` (không phải `checkAsync`), nên hỏng mà vẫn in ✓, có lượt làm dừng cả nhóm. Nó tìm chữ `tuan: tuanChinh }}` không còn trong `PanelBaoPhNhieu.tsx` (nền và 42a-3 đều không có).
- Chưa chạy: `npm run check` đầy đủ, `/security-review`, `/code-review`, đo trên Turso.

## Ghép với 42a-3 (panel Case bốn bước, "Chốt Case")
- Phần này không sửa `CasePanel.tsx` và không có chỗ nào cần sửa ở đó. Không chữ nào mới dùng "Hoàn thành Case", "Kết thúc Case".
- Ghép thử với `12c1cbff0` (không ghi cây): `cases.ts`, `sosAuto.ts`, `tocDoDuong.ts`, `run.ts`, `dot42a.ts` tự ghép. Chỉ `server/src/tests/prDot42a1.tests.ts` vướng, chỗ hai bên cùng thêm phép; giữ cả hai (của phần này là `42a2-k1`, `42a2-k2`).
- Ghép xong chạy lại `prDot42a1`, `prDot42a2`, `tocDo.run`: thẻ Kết thúc tự rút nằm cùng hàm `giuPaGvGoc` mà 42a-3 cũng sửa tệp. Chưa chạy trên mã đã ghép.
- `prRa20b.tests.ts` lấy đúng bản của main (main đã sửa RA20b-6 theo 42a-1), ghép không vướng.

## [XM]
1. Lần xử lý đang chờ Head duyệt chưa có dòng theo dõi mặc định cho TVV, GV bộ môn (như trước); khung có.
2. 54 tuyến từng bấm Hoàn thành tay khi còn bước: có nên thôi hiện hạn đỏ không. Phiếu muốn không đỏ, nhưng tuyến còn bước thật nên giữ như cũ.
3. Thẻ Kết thúc chỉ tự rút khi quy chế cùng loại PA đang chạy. "Thay", "Chạy thêm" và Head duyệt Giữ không đổi.
4. Dòng vi phạm ghi bước đang ở theo khung, trái câu cũ N358 "không ghi bước". Chưa gắn dấu vào N358.
5. Số ở đầu mục không tô màu hạn (khung), trái N349 phần Đang theo dõi; màu chỉ ở ngày từng dòng.
6. Việc tay tôi theo dõi vào "Đang phối hợp"; Nhận thông tin, Bàn giao vào "Chuyển lớp".
7. Dòng lớp có việc không gắn HV thì ghi "n việc"; thêm "Việc khác n".
8. CX gộp theo lớp như GĐCN; BPXL, Lead BPXL danh sách phẳng.

## Để bấm thử cuối
1. GVCN: tuyến SOS làm xong bước cuối khi còn Case: dòng sang "Chỉ còn Case"; đóng Case cuối thì sang "Vừa xong".
2. GV bộ môn: HV mình dạy có vi phạm mới: có dòng ở "Đang phối hợp", mở ra chỉ xem; Bỏ theo dõi thì mất, vi phạm đổi bước cũng không tự hiện lại.
3. GV có PA đang chờ Head duyệt Kết thúc, MT mới vẫn SOS cùng loại: bấm "Xác nhận, chạy tiếp", thẻ biến khỏi trang Duyệt của Head; Hoàn tác, thẻ về lại.
4. TVV: HV chưa có TVV và HV có TVV đã nghỉ: chữ vàng ở cột Phụ trách.
5. Head: gập, mở từng lớp; bấm chuông tới dòng nằm trong lớp đang gập; đổi chi nhánh ở đầu trang.
6. GĐCN: chi nhánh nhiều lớp, tên lớp dài, nửa màn khi mở panel.
7. BPXL: danh sách phẳng, không thấy kỹ năng, bậc vi phạm, mục "Chỉ còn Case".
8. Bản tiếng Anh của năm mục và dòng gộp theo lớp.
