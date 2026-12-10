# N198 — MT / Test của lộ trình đã kết thúc: chỉ xem (trừ Head + Quản trị)

Nguồn: `de-bai-n198.md` (PTA Plan 10/12) + dòng N198 trong `plan.md`. Đây là quyết định của chủ SP, không phải luật mới: không đổi dữ liệu, không migrate.

## Luật đã làm
- Lộ trình **FT** (LT1 / LT2 / RF / Khác) đã kết thúc (`status != 'active'`): mọi đường ghi của lượt đều bị chặn với GV, GVCN, TVV, CX… → **403** "Lộ trình {LT} đã kết thúc — chỉ Head hoặc Quản trị sửa được." Các đường ghi gồm sửa / xoá điểm, "-", dời tuần (lượt / kỹ năng), hạn, bỏ kỹ năng, khôi phục, huỷ, xoá, mở lại, Kế hoạch Test (lưu đợt, thi lại, Xếp hàng loạt), Áp lịch gợi ý, tạo MT trong lộ trình đã đóng.
  - Máy chủ chặn ở **một cổng** cho mọi `POST/PUT/PATCH/DELETE /attempts/:id/…` (`routes/index.ts`, `chanLuotLtDong`). Thêm chỗ chặn riêng cho các đường không qua `/attempts/:id`: `keHoachTest.luuDot` / `thiLai`, `applySuggestedMockWeeks`, `createAttempt`.
  - Head (manager) và Quản trị **trong phạm vi** (`laHeadQtCua`) sửa như cũ, có ghi nhật ký như cũ.
- **N199 (chủ SP duyệt 10/12) — "chờ điểm" giữ ở lộ trình cũ.** Lượt có ô chờ mà tuần test đã tới lúc lộ trình kết thúc (`status != 'cancelled'` và `o_cho_tu <= ended_at`) là **chờ điểm**: GV / GVCN vẫn nhập mọi ô của lượt, lượt vẫn là việc / nợ điểm, và vẫn là "lượt hiện tại" kể cả khi đã có lộ trình FT mới (`LUOT_LO_TRINH_CUOI_SQL` bỏ ngoại lệ chỉ cho lớp thường). Đủ điểm (`o_cho_tu` NULL) thì về chỉ xem như trên. Dải ở hồ sơ lượt: "Còn chờ điểm — nhập đủ thì chỉ Head hoặc Quản trị sửa."
  - Đổi lộ trình cùng chu kỳ (`apDoiLoTrinh`): lượt chờ điểm (ô chờ trước tuần này) giữ nhãn lộ trình cũ (`route_at_attempt`) như lượt đã có điểm; lịch của nó vốn không dời (`khongVeQua`).
- **④ (chủ SP 10/12) — kết thúc lộ trình thì huỷ MT chưa tới, kể cả HV đang tạm dừng.** `huyMtLoTrinhDong` huỷ lượt chưa điểm có tuần test sau ngày kết thúc (hoặc không có ô chờ); lượt đã tới tuần (chờ điểm) giữ (N199 ②).
- **⑥–⑧ — quay lại học tự xếp lại đúng tuần.** Quay lại học sau Tạm dừng (`setStudentStatus`) và Học lại (`hocLai`) dời các ô MT chưa test từ tuần dừng trở đi đúng số tuần đã nghỉ (`dichLichSauNghi`, `fasttrack/dichLichNghi.ts`); nhật ký ghi `dichLich`, Hoàn tác trả lại đúng tuần cũ (`traLichSauNghi`).
- Ô chưa thi của lộ trình FT đã kết thúc **không còn là việc**: không tính "còn trống", không tính nợ điểm / quá hạn, không vào "việc của tôi" (`LT_DONG_SQL` ở `CON_O_SQL` và câu nợ điểm `scoreDebtCells`; `skillCells` tắt `overdue` / `viec` / `mine`).
- Web: ô bị khoá hiện lý do "Lộ trình đã kết thúc — chỉ Head hoặc Quản trị sửa được" (cùng kiểu lý do chỉ đọc đã có, `lyDoChiDoc`). Hồ sơ lượt có dải "Lộ trình LT1 đã kết thúc" và một câu cho biết người xem chỉ xem hay sửa được với vai Head / Quản trị.
- Nhãn **"LT1 · MT2"** chỉ đặt ở chỗ rộng: hồ sơ HV (link lượt trong bảng MT, 1440 + thẻ 375), hồ sơ lượt (ô "Lộ trình"), đầu hộp chấm (`nguCanhChiTiet`). Dòng Công việc, ô lưới và chip **không** đổi. Lộ trình cùng loại thứ hai ghi "LT1 2".

## [XM] — chờ PTA / chủ SP
- **Lớp thường giữ như cũ — PTA đồng ý 10/12.** Khoá lớp thường đóng lúc chuyển lớp, nhưng luật LOP-CU (chủ SP 11/11) còn coi Final chờ điểm là việc của GV lớp cũ. N198 chỉ áp cho lộ trình FT (LT1 / LT2 / RF / Khác, `route` khác NULL); Test lớp thường theo LOP-CU.
- **Tự chọn, báo PTA:** "chờ điểm" xét ở mức LƯỢT (còn một ô chờ thì GV sửa mọi ô của lượt). Lượt chờ điểm của lộ trình đã đóng vẫn là việc / nợ điểm (N198 ② chỉ nói ô "chưa thi"). ~~Khoảng 21 lượt có điểm dở ở lộ trình FT cũ hiện lại là việc~~ → không còn: xem mốc deploy bên dưới.
- Không chặn: Phối hợp SOS (`/attempts/:id/phoi-hop-sos`), `canEditSos`, `/diem/hoan-tac`. Hoàn tác trong 15 phút chỉ áp cho lần sửa vừa được phép.

## Thao tác TRƯỚC → SAU
| Thao tác | Vai | Trước | Sau |
|---|---|---|---|
| Sửa / xoá điểm, "-" ở MT lộ trình FT đã kết thúc | GV, GVCN, TVV | được | **chỉ xem**, máy chủ 403 kèm lý do |
| Như trên | Head, Quản trị | được | được (như cũ) |
| Dời tuần / hạn / bỏ kỹ năng / huỷ / xoá / mở lại lượt đó | GV, GVCN | được | 403 |
| Kế hoạch Test (lưu đợt, thi lại, Xếp hàng loạt) cho lượt đó | GV, GVCN | được | 403 |
| Áp lịch gợi ý / tạo MT trong lộ trình đã đóng | không phải Head / QT | được | 403 |
| Ô chưa thi của lộ trình đã đóng trong "còn trống", nợ điểm, việc của tôi | mọi vai | hiện | **không hiện** |
| Xem điểm, nhận xét, lịch sử, Dịch nhận xét | mọi vai | được | được (như cũ) |
| Phối hợp SOS, Hoàn tác 15 phút | như cũ | được | được (như cũ) |
| Nhập điểm lượt **chờ điểm** (tuần test đã tới lúc kết thúc) | GV, GVCN | được (nhưng sau N182 lượt bị huỷ / bị lượt mới thay) | **được**, ở lộ trình cũ, tới khi đủ điểm |
| Kết thúc lộ trình: MT chưa điểm tuần chưa tới | — | huỷ | huỷ (như cũ, kể cả HV tạm dừng) |
| Kết thúc lộ trình: MT đã tới tuần, chưa điểm | — | huỷ (N182) | **giữ, chờ điểm** |
| Quay lại học / Học lại | GVCN, TVV, Head | MT ở tuần đã nghỉ thành quá hạn | MT chưa test dời đúng số tuần nghỉ; Hoàn tác trả lại |
| MT / Test lộ trình đang chạy, lớp thường | mọi vai | — | không đổi |

Không thao tác nào bị bỏ. Thứ duy nhất mất là quyền sửa của các vai ngoài Head / QT ở lộ trình đã kết thúc, và đó là đúng yêu cầu.

## Bản chép thật (`mig.sqlite`, chép ra tạm, không ghi)
- Có 21 lượt MT của 21 HV thuộc lộ trình FT đã kết thúc mà vẫn còn ô chờ đã tới tuần, nên trước N198 các ô này vẫn bị tính "còn trống" / nợ. Sau N198 chúng không còn bị tính.
- Bấm thử Playwright (dev server riêng cổng 4198 / 5198 trên bản chép), 1440 + 375. Ảnh để ở scratchpad, không commit.
  - Lượt 3126 (LT1 đã kết thúc, BC FT 48): GVCN (46) thấy dải "Lộ trình LT1 đã kết thúc · Chỉ xem…", 0 ô sửa được; ghi điểm → 403. Head (35) và QT (24) thấy câu "Bạn sửa được với vai Head / Quản trị…", sửa được 5 ô.
  - Lượt 1029 (HV 2: LT1 đã xong → LT2): GVBM (11) chỉ xem, ghi → 403. Hồ sơ HV ghi "LT2 · MT1 ›".
  - GV 18 không mở được lượt 3126 do phạm vi xem có sẵn (không còn dạy lượt đó). Đây không phải thay đổi của N198.
- Không lần ghi nào thành công với vai bị chặn. Head / QT không gửi lần ghi nào, nên bản chép không đổi.

## Dữ liệu cũ — N199 ③ (chủ SP 10/12 chốt "Theo đề xuất" PTA)
- **Mốc deploy:** lộ trình FT kết thúc TRƯỚC ngày deploy (`ended_at` < mốc) không có "chờ điểm": lượt dở không thành việc / nợ điểm, GV chỉ xem, lộ trình mới thay lượt như trước; Head / QT vẫn nhập tay. Mốc = ngày migrate chạy lần đầu (`migratePrN199`, khoá `demo_config` `pr_n199_moc_cho_diem`); DB mới '' (luật áp từ đầu). Không đổi dữ liệu nào. Đọc mốc trong cùng câu (`MOC_N199_SQL`), không thêm câu.
- `scripts/n199-liet-ke.mjs` CHỈ ĐỌC, chỉ in danh sách ① cho Head xem. Bỏ kịch bản sửa `n199-sua.mjs`.
- ① Nghi gõ nhầm điểm sang lộ trình mới: **4 lượt / 3 HV** (PISA-000115 lượt 2908, 2909 · PISA-000381 lượt 3387 · PISA-000596 lượt 3092); kèm SOS / tín hiệu / PA. Ngày kết quả không phân biệt được, nên cần người xem từng ca và sửa trên web. Ca "RF test 17/11" chủ SP kể không có trong bản chép.
- ② Đã tới tuần mà bị huỷ "Kết thúc lộ trình": **224 lượt / 99 HV / 28 lớp** (LT1 144, LT2 57, RF 23) — **KHÔNG mở lại** (chủ SP 10/12).

## Rà
- `/ponytail-review`: bỏ `ltDong` và `cycles[].nhanLt` khỏi profile vì không có nơi đọc. Phần còn lại gọn.
- `/security-review`: phát hiện cổng có thể bị vượt bằng id viết khác (`/attempts/%31%32/…`, `0x0c`, `12.0`). Express khớp trên đường dẫn thô rồi mới giải mã `:id`, còn `pInt` đọc bằng `Number`. Đã sửa: cổng giải mã rồi đọc id bằng chính `toInt`. Thêm phép kiểm HTTP thật (8 cách viết, gồm cả chữ hoa) → 403 / 400 / 404 và điểm không đổi.

## Tốc độ + compute
- GET `/attempts/:id`: thêm 1 câu (`nhanLoTrinhCua`) và chỉ chạy khi lượt thuộc lộ trình FT. Trạng thái lộ trình đọc chung câu ATTEMPT_SELECT (JOIN đã có).
- Mỗi lần ghi `/attempts/:id/…` thêm 1 câu đọc theo khoá chính (`chanLuotLtDong`). Lúc bị chặn mới thêm 1 câu đọc nhãn.
- `CON_O_SQL` / nợ điểm: thêm một `EXISTS` theo khoá chính `learning_cycles.id`, không quét bảng.
- Hồ sơ HV: nhãn lộ trình tính trên danh sách lộ trình đã nạp, không thêm câu.
- Quay lại học / Học lại: thêm 1 câu đọc ô MT chưa test; ghi theo số ô dời (theo lô). Hoàn tác: ghi theo số ô đã dời.
- N199: điều kiện "chờ điểm" nằm trong cùng câu (`o_cho_tu` + `ended_at` đã JOIN), không thêm câu.
