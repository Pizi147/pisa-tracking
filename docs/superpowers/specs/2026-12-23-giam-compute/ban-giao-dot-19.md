# Bàn giao Đợt 19 · Phần 1 (N385)

Nhánh `claude/dot-19-doc-database-26b6f9`, gốc `8f575ff84`. Mỗi việc một commit. Đã gộp main `0c6649839` (có Đợt 17). Kết quả check ở mục Phép kiểm; bước `sqld` chưa chạy được.

| Việc | Commit | Đã làm |
|---|---|---|
| 1 · Đọc thẳng Turso | `ebdc5ee26` | Câu SELECT / WITH ngoài giao dịch đi thẳng `/v3/pipeline` qua một luồng giữ kết nối (`platform/docTurso.ts`). Ghi và mọi câu trong `tx()` vẫn đi libsql, bộ nhớ câu lệnh (K21) giữ nguyên. `DOC_THANG=0` trở về đường cũ. |
| 2 · Gửi trước cho Công việc | `b12a21667` | `docTruoc` trong `db.ts`, dùng ở `worklist/mywork.ts`. |
| 3 · Gói dòng | `68214d1b8` | `docGoi` trong `db.ts`, dùng ở lịch kỹ năng, lượt theo HV, HV của đợt báo cáo. Lịch kỹ năng bỏ hai cột không nơi nào đọc: `deadline_override_reason`, `absent_from_no_show`. |
| 4 · Sai số tham số | `7db970789` | `PISA_KIEM_THAM_SO=1` (bật trong `run.ts`, `tocDo.run.ts`): số tham số khác số câu cần thì ném lỗi kèm câu, không in giá trị. Bản chính không kiểm. |

## Số đo

Đo lại sau khi gộp main `0c6649839` và sửa đường ghi: bản chép thật (đã nâng cấp tới Đợt 17), Turso giả trễ 4 ms mỗi lượt, ba vòng xen kẽ cũ / mới, máy không chạy tiến trình Node nào khác. "Trước" là `DOC_THANG=0`, "sau" là mặc định. ms là trung vị ba vòng; số lượt mạng ba vòng giống nhau.

| Đường | Lượt mạng, kết nối mới | ms | Lượt mạng, kết nối ấm | ms | Câu | Dòng |
|---|---|---|---|---|---|---|
| GVCN · /my-work | 104 → 22 | 587 → 230 | 42 → 18 | 282 → 162 | 42 | 596 |
| GVCN · /classes/:id/ho-so | 176 → 92 | 1009 → 594 | 77 | 453 → 467 | 77 | 1346 |
| GVCN · /hoc-vien-lop | 111 → 61 | 616 → 431 | 48 | 344 → 307 | 48 | 2767 |
| GVCN · /students/:id | 135 → 68 | 659 → 397 | 60 | 302 → 318 | 60 | 216 |
| GVCN · /cases/:id | 85 → 43 | 424 → 284 | 38 | 199 → 200 | 38 | 102 |
| Head · /my-work | 118 → 21 | 661 → 242 | 49 → 18 | 330 → 183 | 49 | 756 |
| Head · /my-work (Tất cả) | 166 → 34 | 1182 → 524 | 70 → 26 | 654 → 483 | 70 → 71 | 5849 → 5852 |
| Head · /classes/:id/ho-so | 229 → 125 | 1342 → 867 | 104 | 705 → 654 | 104 | 2662 |
| Head · /hoc-vien-lop | 96 → 52 | 668 → 436 | 41 | 345 → 357 | 41 | 6539 |
| Head · /students/:id | 135 → 68 | 687 → 393 | 59 | 306 → 325 | 59 | 256 |
| Head · /cases/:id | 89 → 45 | 448 → 283 | 40 | 209 → 218 | 40 | 109 |
| Admin văn phòng · /my-work | 40 → 20 | 230 → 163 | 9 | 65 → 68 | 9 | 115 |
| QT · /my-work | 106 → 16 | 666 → 244 | 45 → 15 | 320 → 189 | 45 | 1912 |
| QT · /my-work (Tất cả) | 173 → 37 | 1545 → 1060 | 73 → 28 | 1057 → 976 | 73 | 14263 |
| QT · /hoc-vien-lop | 100 → 55 | 645 → 448 | 44 | 390 → 387 | 44 | 7363 |

Nội dung trả về của 15 đường giống nhau từng byte. `DOC_THANG=0` vẫn có Việc 3 (gói dòng), nên lợi của Việc 3 không nằm trong bảng này.

## Đọc số cho đúng

- Hàm vừa mở, hoặc Turso đã bỏ luồng sau khoảng 10 giây rảnh, là "kết nối mới". Việc 1 chỉ lợi ở đây: số lượt mạng còn khoảng một nửa. Kết nối đang ấm thì đường cũ cũng đã một lượt mỗi câu (PR-BN): Việc 1 không giảm thêm, thời gian ngang nhau.
- Việc 2 lợi ở cả hai trường hợp, nhưng chỉ cho `/my-work`.
- Mục tiêu ≤ 30 lượt đạt ở "Của tôi" của GVCN, Head, Admin, QT. "Tất cả" khi kết nối mới còn 34 (Head) và 37 (QT).
- Request nào gánh lượt quét nền (nhiều nhất một lần mỗi 60 giây cho cả hệ thống) tốn thêm khoảng 9 lượt.
- TVV, CX, Admin văn phòng chưa có lô gửi trước.
- "Dòng" trong bảng đếm cả dòng nằm trong gói, để trần dòng không giảm giả.
- Mọi số đo trên máy này, Turso giả trễ 4 ms mỗi lượt. Chưa đo trên Turso thật, nên mức giảm 20 % compute của kế hoạch chưa được chứng minh.

## Việc 3 trên bản chép thật (mọi lượt, mọi HV)

| Câu | Dòng | Dữ liệu qua mạng | Dòng so với câu cũ |
|---|---|---|---|
| Lịch kỹ năng | 14.703 | 5.398 KB còn 1.169 KB | giống hệt |
| Lượt theo HV | 3.281 | 2.471 KB còn 599 KB | giống hệt |
| HV của đợt báo cáo | 1.040 | 245 KB còn 82 KB | giống hệt |

`docGoi` không dùng được cho câu có blob, số nguyên vượt 2^53, số thực quá 15 chữ số, cột là kết quả hàm JSON. Phần 2 gói thêm câu thì kiểm bốn điều này; phép kiểm D19-3b tự bắt lệch danh sách cột cho câu nào thêm vào `NOI`.

## Lỗi thật mà Việc 4 bắt được

`cases/owner.ts`, hàm `doiChuCua` (hộp "Đổi người phụ trách" của Case): câu cần hai tham số, code truyền một. HV không còn lớp đang học thì chi nhánh trả về trống, nên danh sách người không xếp theo chi nhánh của HV. Đã sửa, có phép kiểm D19-4c.

`worklist/theoDoiViec.ts:405`, hàm `loTrinhNhacMt`: ba loại nhắc `mt_thi`, `xep_lai_vang`, `du_kien_thi` cần một tham số, code luôn truyền hai. Turso từ chối câu thừa tham số: không sửa thì người theo dõi một dòng nhắc MT đã xong mở tab "Đang theo dõi" sẽ gặp lỗi. Đã sửa ở commit riêng `6b64394e0`; tệp này vốn cấm sửa, PTA cho ngoại lệ đúng dòng này (23/12). Phép kiểm D19-4d gọi đủ bốn loại, kiểm cả số tham số lẫn lộ trình trả về.

Ngoài hai chỗ này, cả bộ phép kiểm không còn câu nào sai số tham số. Câu mà phép kiểm chưa chạy tới thì chưa biết.

## Sửa theo rà của PTA (`35fc7b404`, `24007ab6a`)

1. `mywork.ts`, `gvcnLop` và `lopCua`: đọc xong mới gán bảng. Tình huống PTA tả (lô 1 hỏng, bảng lớp chưa nạp) hiện chưa xảy ra được: `goiYLopBc()` đọc bảng lớp ngay trước lô 2. Bỏ thử dòng đó thì code cũ ra sai lặng lẽ, code mới vẫn đúng, nên vẫn sửa. Phép kiểm D19-2e cho hỏng lần lượt từng lượt mạng (GVCN, Head "Tất cả"): hoặc báo lỗi như cũ, hoặc ra đúng.
2. Dòng 405 `theoDoiViec.ts`: xem mục trên.
3. `docTruoc` đếm số lần dừng: hơn một lần, hoặc chạy tới cuối mà đã dừng, là hàm nuốt tín hiệu; bỏ bộ nhớ request, phép kiểm thì ném lỗi. Ba chỗ `catch` ném lại tín hiệu: `khungDoc.ts`, `phanCongGv.ts`, `moSuaLichTest.ts`. Phép kiểm D19-2f.
4. Admin kiêm GV không gửi lô 2 nữa; D19-2d thêm vai này.
5. Lô gửi trước hỏng thì ghi một dòng `[turso] gửi trước n câu hỏng…` kèm lý do, không có tham số. Phép kiểm D19-2g.
6. `prChamTrung.tests.ts` trả nguồn hạn về `dsBanHan`; `prDot10` chạy cùng tiến trình hết đỏ.

## Lỗi nặng PTA thấy ở lượt rà hai (`4e46f8e46`)

**Người dùng gặp:** mở Công việc, đọc hơn 10 giây rồi lưu thì nhận "Có lỗi · mã …", ô không lưu. Đã dựng lại qua API thật với Turso giả bỏ luồng: đường cũ lưu được, đường mới hỏng cả lưu trong giao dịch lẫn ghi lẻ.

**Vì sao:** câu đọc không còn chạm luồng của libsql, nên lệnh ghi đầu tiên mới là câu gặp luồng đã bị Turso bỏ. Luồng bị giữ lại sau câu `RETURNING`, mà lượt quét khi mở Công việc luôn chạy một câu như vậy. libsql không tự mở luồng mới.

**Rộng hơn chỗ PTA nêu:** lượt quét nền bắt lỗi rồi chỉ ghi log, nên bộ thử lại của `app.ts` không thấy và lượt quét bị bỏ (D19-5d đỏ trước khi sửa). Hàm định kỳ cũng không có bộ thử lại.

**Cách sửa, khác hướng PTA gợi ý:** `db.ts` nối lại ngay trong đối tượng kết nối đang dùng rồi chạy lại đúng câu đó một lần; `app.ts` không đổi. Luật:

- `STREAM_EXPIRED` / `stream not found` ở `run`, `RETURNING`, `prepare`: chạy lại, vì câu chắc chắn chưa chạy.
- `BEGIN` hỏng vì bất kì lỗi mất kết nối nào: chạy lại, vì chưa ghi gì.
- Đứt mạng giữa một câu ghi lẻ: báo lỗi, không chạy lại.
- Đang trong giao dịch: báo lỗi, không nối lại. `db.ts` tự giữ dấu "mã đang mở giao dịch" (`dangGiaoDich`): thêm khi `BEGIN` xong, bỏ khi `COMMIT` xong, gọi `ROLLBACK`, hoặc `tx()` ngoài kết thúc bằng lỗi. Dấu này phủ cả `conn.transaction()`, `exec('BEGIN')` và câu ghi của Hoàn tác ngay trước COMMIT.
- `DOC_THANG=0`: không nối lại, đúng như trước Đợt 19.

**Vì sao không hỏi `inTransaction`** (PTA gợi ý hỏi cờ này trước khi chạy câu): Turso giả cuộn giao dịch lại ngay sau một câu ghi trả về thành công thì cờ đã là `false` từ trước câu kế tiếp, và câu đó bị ghi lẻ 1 dòng. Đã thử cách gợi ý, D19-5c vẫn đỏ ở ca này; dùng dấu riêng thì xanh. Chưa biết Turso thật có lúc nào làm vậy.

**Giao dịch đã mất nhưng luồng còn sống** (PTA nêu với `tx()` lồng, có từ trước đợt này): thử thì mọi lệnh ghi kế tiếp cũng ghi lẻ 1 dòng, không chỉ `tx()` lồng. Vì vậy chặn ở chỗ mọi lệnh ghi đi qua (`chanGhiLe`, gọi trong `run`, `RETURNING`, `exec`): mã còn đang mở giao dịch mà kết nối không còn trong giao dịch thì ném "Giao dịch bị mất giữa chừng". `tx()` ngoài bỏ dấu như thường, kết nối ghi tiếp được. Phần chặn này chạy cả khi `DOC_THANG=0`.

Phép kiểm D19-5a đến 5d. Mỗi lần nối lại ghi một dòng log `[turso] luồng ghi đã bị bỏ lúc rảnh…`: sau khi lên bản chính, đếm dòng này để biết bao lâu gặp một lần.

## Ghi trong mô tả PR

- `/my-work` "Tất cả" khi kết nối mới còn 34 lượt (Head) và 37 lượt (QT): chưa đạt mục tiêu ≤ 30.
- Mức giảm 20 % compute: chưa chứng minh, vì chưa đo trên Turso thật.

## Khác kế hoạch

- `docTruoc` nhận các hàm đọc có sẵn, không nhận danh sách câu như kế hoạch viết: khỏi chép lại SQL ở hai nơi. Nó chạy thử từng hàm tới câu đọc đầu tiên chưa có kết quả, gửi chung các câu đó một lượt, rồi lặp lại (tối đa 12 vòng). Hàm đưa vào chỉ được đọc; có ghi thì kết quả gửi trước bị bỏ.
- Trong `mywork.ts`, một số câu viết thẳng được bọc thành hàm tại chỗ và khối đọc lượt chuyển xuống sau `gvcnLop`. Không đổi điều kiện hay thứ tự việc trả về.
- Blob vẫn ra `ArrayBuffer` như libsql, không phải `Buffer`.
- Tham số `true` / `false` ném `TypeError`. Đường cũ làm sập cả tiến trình.
- `tocDo.run.ts`: phép kiểm "không đọc lặp" mở gói ra để đếm lượt.

## Phép kiểm

- `prDot19`: 24 phép, mỗi việc đều thấy đỏ trước khi viết code.
- Cả bộ (chia nhóm nhỏ, không phải `npm run check`): 8.462 phép đạt, 8 phép đỏ. Bảy phép là `prDot10` vì cách chia 8 nhóm (xem "Còn lại"), chạy riêng `prDot10` thì đạt hết. Một phép là Dot7-1, đỏ vì dòng 405 ở trên; sau `6b64394e0` chạy lại `prDot19` + `prDot7`: 394 phép đạt.
- Sau khi sửa theo rà: 23 tệp phép kiểm có chạm phần vừa sửa, một tiến trình, 474 + 1.218 + 475 phép đạt, 0 đỏ (mỗi lượt đều kèm phần viết thẳng của `run.ts`). Lượt này chạy trước khi gộp main.
- Check đầy đủ ở `87c62ee31`, từng bước của `npm run check` chạy tay, hai tiến trình một lúc: ba nhóm 3.503 + 2.642 + 2.348 phép, tốc độ 98 phép, 0 đỏ; `sqld` EXIT 0 nhưng là BỎ QUA; `kiem-trao-doi-ph` EXIT 1 vì chữ "lệnh" trong một thông báo lỗi mới. Đã đổi chữ đó, rồi chạy lại build, bảy tệp phép kiểm liên quan (709 phép), tsc web và cả chín bước quét: EXIT 0. Không chạy lại ba nhóm và tốc độ sau khi đổi chữ.
- `tocDo`: 98 phép đạt.
- `sqld.run.js`: máy này không có `sqld` nên chưa kiểm được với Turso server thật.

## Chú thích `ponytail:`

- `platform/docTurso.ts`: kết nối rảnh quá 30 giây thì bỏ, mở lại. 30 là số đoán, chỉnh khi có số đo bản chính.

## Còn lại

- Đợt 13, 14 vào main thì gộp lại và chạy lại phần bị ảnh hưởng. `server/src/tests/run.ts` lại xung đột thì giữ cả các phần; Đợt 14 vào main rồi thì xem lại `mywork.ts`.
- Trần ở `tocDoDuong.ts` chưa hạ, chờ sau khi gộp.
- Đo lại sau khi lên bản chính: số giây hàm chạy mỗi ngày, và số lần mất kết nối Turso.
- Đo lại bằng `scripts/do-turso-gia.mjs <bản chép> <danh sách đường> <tệp ra>`; `DOC_THANG=0` cho số của đường cũ.
