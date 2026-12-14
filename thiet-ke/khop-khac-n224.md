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

## [XM]
1. **Em TD hoặc KT · lớp cũ đã kết thúc · Học tiếp** (rà #2939 ④: em KT cùng đường em TD — lộ trình dở chạy tiếp, không mở lại lớp cũ) = Quay lại học + Chuyển lớp: máy chủ chưa đảo được (main cũng vậy). Hộp nói rõ đường lui ngay trước khi lưu, khối "Khi lưu" chuyển nền vàng:
   "Không có Hoàn tác tự động — nhầm thì Chuyển lớp hoặc Tạm dừng lại ở hồ sơ HV". Lưu xong chỉ báo xong, không nút Hoàn tác.
   ("Huỷ chuyển lớp" ở trang lớp là huỷ LỆNH đang chờ, không đảo được lần chuyển đã làm — nên không dùng chữ đó.) Hoàn tác thật → Việc để sau (PTA đã ghi).
2. Bước tiếp › Lộ trình mới chỉ reset bậc vi phạm khi em đang ở Lưu trữ.
3. Lộ trình mới làm thẳng trong hộp (không qua panel Lộ trình mới). FT → FT giữ Target cũ; lớp FT cần Target thì lỗi máy chủ hiện trong hộp.
4. MT đã quá hạn từ trước tuần dừng vẫn đứng yên (N198); MT chưa thi dời theo số tuần nghỉ.
5. `coTheTamDung` (`classes/classes.ts:906`, `hocVienLop.ts:337`) chưa gộp vào cổng chung — ngoài phạm vi.
6. ⑧ Lộ trình mới không điền Thi tiếp → lộ trình mới giữ dự kiến thi của lộ trình cũ (như Bước tiếp › Lộ trình mới); điền thì thay. Môn mặc định lấy từ lộ trình cũ khi lộ trình cũ là FT.
