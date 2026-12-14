# N224 · Lưu trữ — khớp / khác (chủ SP 15/12)

Luật: `plan.md` dòng `| N224 ` (①–⑥). Hiện trạng trước PR: `docs/superpowers/specs/2026-12-15-n224-luu-tru/01-ra-soat.md`.
Không đổi bố cục màn (không mockup mới): chỉ nút, chữ, hộp Quay lại học theo mẫu hộp sẵn có (`Modal` + `NutChon` + `KhoiKhiLuu`).

Nhóm xử lý Lưu trữ = Quản trị, Head, GĐCN, Admin, Lead TVV, TVV, CX (`nhomXuLy`).
TD = em Tạm dừng · KT = em Kết thúc học.

## Thao tác TRƯỚC → SAU
| Vai | Thao tác | TRƯỚC (main) | SAU |
|---|---|---|---|
| Nhóm xử lý | Quay lại học em TD | lớp cũ: lưu ngay · lớp cũ đã kết thúc: chọn lớp (TVV, Admin 403) · lộ trình đóng: Bước tiếp | một hộp, hai cách **Học tiếp / Lộ trình mới**; lớp cũ đã kết thúc → chọn lớp trong hộp; có Bước tiếp chờ chọn → "Tiếp ›" mở panel Bước tiếp |
| Nhóm xử lý | Quay lại học em KT | panel Học lại (Về lớp cũ / Sang lớp mới) chỉ cho `cycle.edit`; TVV / CX / Admin không làm được | như em TD (cùng hộp, cùng hai cách) |
| Nhóm xử lý | Hoàn tác Quay lại học | lớp cũ: có · chọn lớp: không có · Học lại: qua hàng loạt `hoan-tac-hoc-lai` · Admin 403 | một đường `hoan-tac-quay-lai` cho mọi cách; em vốn TD về TD |
| Nhóm xử lý | Hoàn tác Lộ trình mới khi lớp cũ đã kết thúc | (đường này chưa có) | lớp cũ vẫn kết thúc, em về TD — `hoanTacKetThuc` không còn mở lại lớp đã kết thúc từ trước |
| Nhóm xử lý | Tạm dừng / Kết thúc học từ trang Lưu trữ | Kết thúc em TD chỉ ở hồ sơ; KT → TD chỉ qua Bước tiếp | nút ngay ở trang Lưu trữ, có Hoàn tác |
| Nhóm xử lý | Bước tiếp em ở Lưu trữ | khoá theo cờ `luuTruDoBuocNay` (ghi thiếu nhánh) → có lúc không chọn được | chọn / Đổi / Huỷ hẹn / Hoàn tác như nhau, không ngõ cụt |
| GV (`student.edit`, lớp mình) | Quay lại học em TD | lớp cũ: lưu ngay | hộp: **Học tiếp** được; **Lộ trình mới** tắt, lý do hiện thành chữ dưới nút |
| GV | Quay lại học em TD, lớp cũ đã kết thúc | nút có, nhưng chọn lớp chỉ cho nhóm xử lý → ngõ cụt | không nút (phải chọn lớp — chỉ nhóm xử lý, luật ①); cờ = `duoc` của GET (N224-9) |
| GV | Quay lại học em KT | không nút | ngoài phạm vi (em KT đã rời lớp — ghi danh `completed`) — như trước |
| GV | Hoàn tác Kết thúc học em lớp mình | 403 (đòi `cycle.edit`) | được (lệch 10) |
| Admin | Quay lại học + Hoàn tác | 403 (lệch 9) | được, như nhóm xử lý |
| Nhóm xử lý · GV (việc mình làm) | Hoàn tác Tạm dừng / Kết thúc học / Quay lại học | chỉ toast 10 s | **thêm** nút "Hoàn tác" cố định: dòng Lưu trữ + đầu hồ sơ (em Lưu trữ), mục ⋯ "Hoàn tác Quay lại học" (em đang học); GV không thấy với việc người khác làm (⑦) |
| Nhóm xử lý | Tạm dừng hàng loạt | Hoàn tác cả lô trong 10 s, không chuông | từng em Hoàn tác riêng ở dòng Lưu trữ; chuông GVCN · BPXL như một em (⑦) |
| Nhóm xử lý | Quay lại học lớp thường → lớp FT | máy chủ 400 "Lên FT cần Target" (ngõ cụt trong hộp) | Target sẵn có dùng luôn; không có → ô Target + KCK trong hộp (mẫu ô Chuyển lớp) (⑦) |
| Nhóm xử lý | Quay lại học em TD có KQ thi thật chưa chọn bước | Học tiếp thẳng (bỏ qua Bước tiếp) | "Tiếp ›" mở panel Bước tiếp (⑦) |
| Nhóm xử lý · GV | Quay lại học: dự kiến thi + môn học | không có trong hộp — phải mở Bước tiếp / hồ sơ sửa riêng | hộp có **Thi tiếp** (ngày hoặc tháng) + **Kỹ năng học** như khối Học tiếp ở Bước tiếp; lưu vào lộ trình (Học tiếp: lộ trình dở · Lộ trình mới: lộ trình mới); Hoàn tác trả lịch thi + môn như cũ, trừ khi người khác đã sửa sau (⑧) |
| Nhóm xử lý | Quay lại học › Lộ trình mới (lớp FT): chọn lộ trình | luôn theo gợi ý máy chủ | thêm hàng **LT1 · LT2 · RF · Khác** (+ ô Tên khi Khác), mặc định theo `routeGoiYLoTrinhMoi` (⑧) |
| Nhóm xử lý | Lưu trữ: em chưa có khoá học | nút mờ "Tổng kết · chưa có khoá học" | **BỎ** nút mờ, giữ chỗ trống cho cột nút thẳng hàng (⑧) |
| Mọi vai | Panel Học lại cũ (`HocLaiPanel`) | có | **BỎ** — gộp vào hộp Quay lại học (⑥). Route `/hoc-lai`, `/hoc-lai/lop-dich` giữ làm API cũ |
| Nhóm xử lý | Quay lại học: chọn lớp (⑩) | ô Lớp chỉ hiện khi lớp cũ đã kết thúc | ô **Lớp luôn có** (mặc định lớp cũ, đổi được sang lớp đang mở trong phạm vi); đổi lớp = Quay lại học + Chuyển lớp, không Hoàn tác tự động (như [XM] 1) |
| GV (`student.edit`) | Quay lại học: ô Lớp (⑩) | không có | lớp cũ hiện dạng **chữ** (không đổi được — máy chủ 403 nếu gửi lớp khác) |
| Nhóm xử lý · GV | Quay lại học từ tuần sau (⑩) | không có — chỉ quay lại ngay hôm nay | ô **Tuần bắt đầu** (`OTuanBatDau`, cùng thành phần Chuyển lớp): Ngay hôm nay · tuần sau… → **hẹn**: em ở Lưu trữ tới thứ Hai tuần đó, máy tự cho học lại (quét lệnh đến hạn + hàm đêm); máy chủ kiểm hết điều kiện lúc hẹn |
| Nhóm xử lý · GV | Sửa / huỷ hẹn (⑩) | — | mở lại hộp: dòng "Đã hẹn quay lại {lớp} từ {tuần}", nút **Lưu hẹn** (sửa) + **Huỷ hẹn**; Huỷ / Hẹn có Hoàn tác (toast + khôi phục hẹn cũ); dòng Lưu trữ có chữ "Hẹn quay lại · W4 DEC" |
| Hệ thống | Hẹn tới tuần mà không làm được (⑩) | — | bỏ hẹn, ghi Hành trình, chuông người hẹn "Lỗi" + lý do (vd lớp đã kết thúc) — em vẫn ở Lưu trữ, không mất dữ liệu. Rà ⑩-1: chỉ lỗi nghiệp vụ (4xx); máy chủ bận / mất mạng → giữ hẹn, lượt sau thử lại |
| GV (`student.edit`) | Mở hộp khi đã có hẹn lớp khác do nhóm xử lý đặt (rà ⑩-2) | hộp hiện lớp cũ, "Lưu hẹn" âm thầm đổi hẹn về lớp cũ | hiện đúng lớp đã hẹn (chữ) + "Chỉ quản lý, TVV, CX hoặc Admin cho HV quay lại học ở lớp khác."; Lưu / Huỷ hẹn mờ (máy chủ 403) |
| Nhóm xử lý | Mở hộp khi lớp đã hẹn không còn mở (rà ⑩-2) | ô Lớp về lớp cũ, lưu là đổi hẹn | ô Lớp **trống** + lỗi "Lớp {lớp} đã hẹn không còn nhận HV — chọn lại lớp."; chưa chọn thì nút chính mờ |
| Nhóm xử lý · GV | Hoàn tác "quay lại ngay" khi đang có hẹn (rà ⑩-3) | hẹn mất | hẹn trở lại (nếu tuần hẹn chưa tới) |
| Nhóm xử lý · GV | Hoàn tác lần lưu hẹn sau khi người khác vừa sửa hẹn (rà ⑩-7) | đảo hẹn của người kia | 409 "Hẹn đã được sửa sau lần lưu này — mở Quay lại học để xem hẹn mới." |
| QT | Khôi phục HV có hẹn từ Thùng rác (rà ⑩-8) | hẹn cũ đi theo (tuần đã qua → tự quay lại học) | không mang hẹn — mở Quay lại học để hẹn lại |

Không mất thao tác nào. Panel Học lại bỏ vì hộp Quay lại học làm đủ việc của nó (về lớp cũ = Học tiếp; sang lớp mới = chọn lớp).

## Hình ảnh
- Hộp dùng lại mẫu hộp Tạm dừng / Kết thúc học: `NutChon` hai cột, `KhoiKhiLuu` "Khi lưu, web sẽ", chân Đóng · Quay lại học.
- Trang Lưu trữ: nút Quay lại học luôn `btn-primary` (việc chính của dòng).
- Màn 375: lý do cách bị tắt hiện thành chữ (không chỉ `title`), nút cao 44 px.
- ⑦ Nút "Hoàn tác" ở dòng Lưu trữ cùng kiểu `btn btn-sm` các nút dòng; nhãn đầy đủ ("Hoàn tác Tạm dừng · tên") ở `aria-label` / `title`. Ô Target dùng `OTarget` của Chuyển lớp (tách tệp `OTarget.tsx`), lỗi "Chưa điền" dưới ô.
- ⑦ Hành trình: Hoàn tác Kết thúc (em TD trước đó) không thêm mốc, gỡ mốc Kết thúc; Hoàn tác Học lại không thêm mốc "Hoàn tác Học lại".

- ⑧ Thi tiếp dùng `OThiTiep` (ô gõ + nút lịch, ngày hoặc tháng), Kỹ năng học dùng `NutMon` — cùng thành phần khối Học tiếp ở Bước tiếp. Lộ trình dùng `NutChon` như hàng Cách quay lại. Kỹ năng học + Lộ trình chỉ hiện khi lớp đích là FT.
- ⑧ (PTA 14/12, "cột cân hết bề ngang") Lưu trữ › Học viên ≥ 640: nút dòng một hàng, mỗi nút một ô cố định cùng thứ tự Tổng kết · Sửa thông tin · Kết thúc học / Tạm dừng · Hoàn tác · Quay lại học (ô trống khi không có nút) → thẳng cột giữa các dòng; cột Trạng thái 230→210, Lộ trình 110→100, Từ ngày 140→120 nhường cột nút. Lộ trình "Khác" tên dài xuống dòng (trước bị cắt). 375 giữ cách xếp cũ. Tab Lớp đã kết thúc vốn một hàng, thẳng cột — không đổi.
- ⑨ (chủ SP 15/12 đêm "quá nhiều text, loạn, trường không rõ") hộp Quay lại học, cả Học tiếp / Lộ trình mới: khối "Khi lưu, web sẽ" (3–5 gạch đầu dòng) → MỘT dòng kết quả dưới vạch ("Vào lại BC FT 54 tuần này · đẩy tiếp MT · giữ bậc vi phạm" / "… · bậc vi phạm về 0"); dòng vàng "Không có Hoàn tác tự động" GIỮ (lưu ý cần thiết, chỉ khi Học tiếp sang lớp khác). Mỗi trường một nhãn `Truong`, một cột, cách đều 16 px: Cách quay lại (thêm nhãn) → Lớp / Target → Lộ trình → Thi tiếp → Kỹ năng học. Thi tiếp: gợi ý "mm/yyyy", bỏ dòng phụ "MAR 2027" (`OThiTiep ngan`, ô vẫn gõ được ngày). Nút kỹ năng (`NutMon`, mọi nơi): tắt = viền đứt, không nền, chữ sáng — bỏ gạch ngang + chữ mờ; bật = nền + viền nhấn + ✓ như cũ. Giữ: kiểm tại ô, Hoàn tác, mặc định.

  NutMon dùng chung (PTA đồng ý 15/12: một khái niệm một kiểu) — ảnh `1440-truoc-*` / `1440-sau-*`, môn W2 đang tắt:

  | Nơi | TRƯỚC | SAU | Thao tác |
  |---|---|---|---|
  | Sửa thông tin (hồ sơ HV) | W2 tắt = chữ mờ + gạch ngang | viền đứt, không nền, chữ sáng | giữ: bấm bật / tắt, ✓ khi bật, chặn tắt hết |
  | Lộ trình mới (Bước tiếp) | như trên | như trên | giữ |
  | Sửa thông tin học viên (cả lớp: thanh "Áp cho n HV" + ô từng dòng) | như trên | như trên | giữ |
  | Thêm học viên (Môn học cả lô) | như trên | như trên | giữ |
- ⑧ **Lệch mockup L2** (`thiet-ke/` Lưu trữ vẽ nút "Tổng kết" mờ cho em chưa có khoá học): bỏ theo lời chủ SP 15/12 — nút tắt không làm được gì; ô Tổng kết để trống (ẩn ở 375) trong lưới ô cố định, các nút dòng khác không xô lệch.

- ⑩ (chủ SP 15/12 đêm "Hộp Quay lại học LUÔN có Lớp + Tuần bắt đầu") — ảnh `bam13/1440-1…7`, `375-*`. Thứ tự trường: Cách quay lại → Lớp → Tuần bắt đầu → Thi tiếp → Kỹ năng học; một dòng kết quả nói lớp + tuần ("Vào lại BC FT 54 từ W4 DEC · …"), tuần sau thêm dòng "Tới tuần đó HV vẫn ở Lưu trữ · sửa hoặc huỷ hẹn ở đây". Nút chính đổi chữ: Quay lại học / Hẹn quay lại / Lưu hẹn.
- ⑩ Chữ lý do khi GV không chọn được Lộ trình mới: "Bạn không có quyền cho học viên này quay lại học" (sai — GV vẫn Học tiếp được) → "Lộ trình mới: chỉ quản lý, TVV, CX hoặc Admin chọn."
- ⑩ Tốc độ + compute: GET `/students/:id/quay-lai` và danh sách Lưu trữ **0 câu thêm** (thêm cột vào câu sẵn có). Lưu hẹn = các câu kiểm của Quay lại học (chạy thử `chiKiem`, cuộn lại) + 2 câu ghi; quét hẹn đến hạn: 1 câu dùng chỉ mục `idx_student_hen_quay_lai` (LIMIT 20) gắn vào quét lệnh sẵn có. TỐC ĐỘ 95 đạt.

## [XM]
1. **Em TD hoặc KT · lớp cũ đã kết thúc · Học tiếp** (rà #2939 ④: em KT cùng đường em TD — lộ trình dở chạy tiếp, không mở lại lớp cũ) = Quay lại học + Chuyển lớp: máy chủ chưa đảo được (main cũng vậy). Hộp nói rõ đường lui ngay trước khi lưu, khối "Khi lưu" chuyển nền vàng:
   "Không có Hoàn tác tự động — nhầm thì Chuyển lớp hoặc Tạm dừng lại ở hồ sơ HV". Lưu xong chỉ báo xong, không nút Hoàn tác.
   ("Huỷ chuyển lớp" ở trang lớp là huỷ LỆNH đang chờ, không đảo được lần chuyển đã làm — nên không dùng chữ đó.) Hoàn tác thật → Việc để sau (PTA đã ghi).
2. Bước tiếp › Lộ trình mới chỉ reset bậc vi phạm khi em đang ở Lưu trữ.
3. Lộ trình mới làm thẳng trong hộp (không qua panel Lộ trình mới). FT → FT giữ Target cũ; lớp FT cần Target thì lỗi máy chủ hiện trong hộp.
4. MT đã quá hạn từ trước tuần dừng vẫn đứng yên (N198); MT chưa thi dời theo số tuần nghỉ.
5. `coTheTamDung` (`classes/classes.ts:906`, `hocVienLop.ts:337`) chưa gộp vào cổng chung — ngoài phạm vi.
6. ⑧ Lộ trình mới không điền Thi tiếp → lộ trình mới giữ dự kiến thi của lộ trình cũ (như Bước tiếp › Lộ trình mới); điền thì thay. Môn mặc định lấy từ lộ trình cũ khi lộ trình cũ là FT.
7. ⑩ Hẹn quay lại không tự đổi khi lớp hẹn kết thúc / đổi lịch trước tuần hẹn: tới tuần máy kiểm lại, không làm được thì bỏ hẹn + chuông "Lỗi" cho người hẹn (không tự chọn lớp khác). Em KT có KQ thi thật chưa chọn bước vẫn đi "Tiếp ›" sang Bước tiếp (không ô Lớp / Tuần trong hộp — panel Bước tiếp có lớp + tuần riêng).
8. Rà ⑩-1: `batDauHenDenHan` (Hẹn bắt đầu của Bước tiếp, `loTrinh/buocTiep.ts`) cùng mẫu "mọi lỗi đều bỏ hẹn" — hàm riêng, không dùng chung với hẹn Quay lại học → Việc để sau (sửa cùng cách: chỉ bỏ hẹn khi `HttpError` 4xx).
