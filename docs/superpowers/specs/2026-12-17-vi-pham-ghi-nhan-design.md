# Vi phạm vào Công việc + tab Ý thức hồ sơ lớp làm lại (thiết kế — chờ chủ SP duyệt)

Nguồn lời chủ SP: `plan.md` mục "Chủ SP 15/12 tối — OVERHAUL TẠO VIỆC TAY + VI PHẠM" phần B② · N243 ③ ④ (17/12) · trả lời brainstorm 17/12 khuya:
A "giữ luật 3 vi phạm / 2 tuần" · hai tab con "Vi phạm / Nhắc nhở · Tình hình học tập" · SOS gộp vào Tình hình học tập ("cũng được") · "UX là quan trọng hàng đầu… vai trò của họ là gì, họ thấy gì, cần thấy gì" (CLAUDE.md, 17/12).

## 1. Vì sao
- Hiện ghi MỘT vi phạm chỉ gửi GVCN tin "Vi phạm mới" (Để biết); việc "Xử lý vi phạm" chỉ sinh khi đủ 3 vi phạm / 2 tuần. Dưới ngưỡng không ai phải quyết
  (demo: 48 vi phạm chưa thuộc lần xử lý nào). Chủ SP muốn mọi vi phạm có người quyết: chỉ ghi nhận, hay xử lý nâng bậc.
- Tab Ý thức ở hồ sơ lớp trộn vi phạm, nhắc nhở, tình hình học tập, phối hợp trong một bảng; không thấy ngay em nào cần quyết; lịch sử không ghi vi phạm vào lần xử lý nào, ngày nào.

## 2. Mục tiêu · không làm · phản mục tiêu
- Làm: mỗi vi phạm thường → GVCN có việc, hạn 5 ngày, quyết "Chỉ ghi nhận" hoặc "Xử lý" · tab Ý thức hai tab con theo vai.
- Không làm: đổi thang bậc, panel Xác nhận xử lý (4 cách), luật Head duyệt, luật Trả lại vi phạm (N61), nhắc nhở (vẫn không việc) · không loại việc mới · không bảng mới.
- Phản mục tiêu: hai việc cho một em cùng lúc · GVCN nhận cả tin lẫn việc cho cùng vi phạm · thêm bước cho GVCN khi chính GVCN ghi · vai không có quyền thấy nút.

## 3. Các cách đã cân nhắc
- **A (chọn — PTA, chủ SP giao "gọn, không thừa"):** mở rộng việc `yt_xu_ly` có sẵn: sinh từ 1 vi phạm chưa quyết (thay vì chỉ khi bắt buộc); thêm nút "Chỉ ghi nhận" trong panel việc. Dùng lại cột `violations.ghi_nhan_luc / ghi_nhan_boi` (PR-YT4; hiện là dấu "bỏ ra" của N158 — `boRaTu` trong `trangThai.ts`, `trangThaiViPham` trong `shared/domain/yThuc.ts`).
- B: loại việc mới "Vi phạm mới" riêng → bỏ: hai việc cho cùng em (vi phạm mới + xử lý) đúng cái chủ SP chê "gộp loạn / thừa".
- C: một việc cho cả lớp liệt kê mọi em → bỏ: GVCN phải mở lô để tìm em, hạn lẫn giữa các em; vẫn được gom ở danh sách Công việc theo nhóm lớp như hiện nay.

## 4. Luật (đề xuất ghi plan.md N246)
1. Vi phạm thường (không "Chỉ nhắc nhở") ghi xong ở trạng thái **Chờ GVCN quyết**. Em có ≥ 1 vi phạm chờ quyết → GVCN (không GVCN → Head như nay) có MỘT việc
   "Vi phạm · {em}" — chính việc `yt_xu_ly`, gom mọi vi phạm chờ quyết của em. Hạn = 5 ngày (`HAN_Y_THUC_NGAY`) tính từ vi phạm chờ quyết SỚM nhất.
2. Hai đường, ngay trong panel việc:
   - **Chỉ ghi nhận** (một bấm, toast Hoàn tác): mọi vi phạm đang chờ của em → "Đã ghi nhận · {người} · {ngày}" (`ghi_nhan_luc`, `ghi_nhan_boi`), việc xong.
   - **Xử lý**: panel Xác nhận xử lý như nay (cả cụm, N158; bỏ tích được từng vi phạm). Vi phạm bỏ ra khỏi lần xử lý → "Đã ghi nhận" ngay (suy ra khi đọc như `boRaTu` nay, bỏ độ trễ 14 ngày; không migrate).
   - Em đang có lần xử lý đang đi (chờ Head duyệt / đã duyệt chưa "Đã thực hiện", N184): vi phạm mới gộp vào lần đó như nay, KHÔNG sinh việc chờ quyết (một em một việc).
   - Khôi phục (`khoi_phuc_luc`) giữ: vi phạm "Đã ghi nhận" khôi phục → về chờ quyết → việc sinh lại.
3. **Luật 3 vi phạm / 2 tuần giữ nguyên (chủ SP chọn A):** đủ 3 trong cửa sổ (`batBuocTu`) → nút "Chỉ ghi nhận" ẩn, câu lý do tại chỗ
   "3 vi phạm trong 2 tuần — phải xử lý". Vi phạm "Đã ghi nhận" VẪN đếm vào cửa sổ 3 (như "Đã xem" hiện nay, N126 ㉖a) và vẫn đưa được vào lần xử lý sau.
   Vi phạm mới làm em chạm ngưỡng → việc mở lại (hoặc việc đang mở) chuyển sang bắt buộc; hạn = min(hạn chờ quyết đang có, hạn bắt buộc) — không bao giờ lùi.
4. **GVCN tự ghi vi phạm** → tự "Đã ghi nhận" (người ghi = GVCN), không sinh việc cho chính mình; chạm ngưỡng thì việc bắt buộc vẫn sinh.
5. Bỏ tin "Vi phạm mới" (Để biết) cho GVCN — việc thay tin. GIỮ tin "Nhắc nhở" (nhắc nhở không có việc). Tin "Cần xử lý · 3 vi phạm" giữ.
6. **Thay N158 phần "vi phạm không đưa vào xử lý → 2 tuần tự vào Lịch sử":** bỏ trạng thái tự "Vào lịch sử" (`vaoLichSu` / `vaoLichSuTu`); vi phạm chờ quyết chờ tới khi GVCN quyết.
   Quá hạn: việc vẫn của GVCN, trễ tính GVCN (N92). Quá 30 ngày: như N203 cho việc tính khi đọc — việc ẨN khỏi danh sách, KHÔNG ghi dữ liệu, vi phạm vẫn "Chờ GVCN quyết" ở tab Ý thức (áp cả việc bắt buộc; máy không vượt luật 3).
   Sổ nghĩa vụ (N92): "Chỉ ghi nhận" = GVCN đã phản hồi (`ghiPhanHoi`); hạn chờ quyết chốt vào `han_xu_ly` như việc bắt buộc — số "Xử lý vi phạm đúng hạn" ở Phân tích nay đếm cả việc chờ quyết (đổi nghĩa có chủ ý, ghi chú ở mô tả PR).
7. Sửa / xoá vi phạm, Trả lại (N61), Tạm dừng em, chuyển lớp: việc tính lại theo cùng hàm (không việc mồ côi). Chuyển lớp: theo N83 / N219 A3 như nay (`nguoiGiuYThuc`, `gocXl` — em rời lớp gốc trước hạn thì GVCN lớp gốc giữ việc).
8. Dữ liệu cũ khi deploy: vi phạm chưa thuộc lần xử lý nào, chưa có `ghi_nhan_luc`, `reported_on` trong 14 ngày gần nhất → chờ quyết (sinh việc); có `ghi_nhan_luc` cũ hoặc `reported_on` cũ hơn → "Đã ghi nhận · máy" (không dồn việc cũ). PTA chốt, chủ SP sửa được.

## 5. Tab Ý thức ở hồ sơ lớp (cả lớp thường và FT) — theo vai
Hai tab con: **Vi phạm / Nhắc nhở** · **Tình hình học tập**. Bỏ tab "Phối hợp" / "Phối hợp SOS".

| Vai | Quyền (code) | Thấy | Nút |
|---|---|---|---|
| GVCN | `violation.record`, `discipline.manage` lớp mình | đủ hai tab | Chỉ ghi nhận · Xử lý (dòng em chờ), + Vi phạm / Nhắc nhở, Xác nhận / sửa cấp bậc, Chọn nhiều (khi ≥ 2 em gộp được, N236), Báo tình hình |
| GV bộ môn | `violation.record` | đủ hai tab, chỉ đọc phần xử lý | + Vi phạm / Nhắc nhở, Báo tình hình |
| TVV | xem Ý thức | đủ hai tab | Hỏi tình hình, trả lời lượt hỏi của mình |
| Lead TVV / CX | như CX: ghi + xử lý | đủ hai tab | như GVCN trừ "Xác nhận / sửa cấp bậc" nếu quyền máy chủ không cho (đọc quyền, không chép tay) |
| Head / GĐCN / QT | toàn quyền | đủ hai tab | như GVCN (làm thay) |
| Admin | chỉ xem | đủ hai tab | không nút nào |
| BPXL, Head tutor | không quyền Ý thức | không thấy tab | – |

Nút hiện theo quyền máy chủ (cùng hàm quyền), không theo danh sách vai chép tay.

**Tab Vi phạm / Nhắc nhở**
- Đầu bảng: em có vi phạm **chờ quyết**, xếp hạn gần nhất trước; mỗi em một dòng: tên · "n vi phạm chờ quyết" · hạn · Chỉ ghi nhận / Xử lý (theo vai). Bấm dòng mở đúng panel việc của Công việc tại chỗ.
- Dưới: các em khác (có vi phạm cũ / nhắc nhở / chưa có gì) — gọn, không cột Hạn, không "Bước đang làm" khi không có việc. Bỏ dòng "Nhắc nhở · Không cần làm gì".
- Mở một em → lịch sử 4 cột: **Ngày · Vi phạm · Kết quả · Trao đổi với PH**. Kết quả một trong: "Chờ GVCN quyết · hạn …" · "Chỉ nhắc nhở" · "Đã ghi nhận · {người} · {ngày}" ·
  "{bậc} · {ngày lần xử lý}" (vd "Report 1 · 14/09") · "Không xử lý" · "Đã thu hồi". Bấm "Report 1 · 14/09" mở lần xử lý đó (tuyến, N238).
- Bỏ đếm "Trong 2 tuần: n / 3" ở mọi em; chỉ hiện ở em còn thiếu ≤ 1 vi phạm tới ngưỡng ("Thêm 1 vi phạm trong 2 tuần → phải xử lý") — thông tin GVCN cần để quyết ghi nhận.

**Tab Tình hình học tập**
- Lượt Báo tình hình (GV → TVV) và Hỏi tình hình (TVV → GVCN), theo em; lượt đang chờ người đang xem trả lời lên đầu.
- Mỗi lần em lên SOS = một dòng "SOS · {MT} · đang ở {bước} · {người}" (xong: "SOS · MT2 · xong {ngày}"), bấm mở tuyến SOS (một lối vào tuyến, N243).
- Nút Báo tình hình / Hỏi tình hình ở tab này (không ở thanh chung).

## 6. Tốc độ + compute
- Không request mới cho danh sách: số việc / tab dùng lại dữ liệu `ClassYThucCard` + `trangThai.ts` đã nạp; dòng SOS lấy từ dữ liệu SOS đã có của lớp (gộp vào cùng lượt đọc, không N+1).
- Việc `yt_xu_ly` sinh nhiều hơn (mỗi em có vi phạm chờ) → đo `/my-work`, badge, Công việc nhóm Ý thức trước / sau trên bản chép (số câu, thời gian), trần ở `tocDoDuong.ts`.

## 7. Kiểm
- Câu hỏi logic: A, B, C, D, E, G, H, U (`docs/pta/cau-hoi-logic.md`). Ma trận U8: việc Vi phạm × (việc chính / dòng trong lô lớp) × (chờ / đã ghi nhận / đã xử lý / quá hạn) × vai bảng mục 5.
- Phép kiểm: ghi 1 vi phạm → 1 việc GVCN hạn +5 · ghi thêm → vẫn 1 việc, hạn theo vi phạm sớm nhất · Chỉ ghi nhận → việc xong, vi phạm "Đã ghi nhận", còn đếm luật 3 ·
  chạm 3 → nút ẩn + bắt buộc · GVCN tự ghi → không việc · nhắc nhở → không việc · không còn tin "Vi phạm mới" · migrate 14 ngày đúng · vai không quyền gửi ghi nhận → 403.
- Bấm thử Playwright mọi vai bảng mục 5, 1440 + 375, bản chép thật.

## 8. Chia việc (đề xuất)
1. Mockup v42 tab Ý thức hai tab con + panel việc Vi phạm có "Chỉ ghi nhận" (đổi bố cục → phải có mockup duyệt; nền đúng web).
2. PR máy chủ: luật mục 4 + migrate mục 4.8 + phép kiểm (có thể đi trước mockup vì không đổi bố cục; nút "Chỉ ghi nhận" thêm theo mẫu nút sẵn có).
3. PR giao diện tab theo mockup.

## 9. Để người làm tự quyết
- Chữ toast, chữ lý do ẩn nút (giữ ý), thứ tự cột phụ, cách gom em trong danh sách Công việc (theo mẫu nhóm lớp hiện có).

## 10. PTA tự chốt (chủ SP xem khi duyệt)
1. Hạn 5 ngày tính từ vi phạm chờ quyết sớm nhất của em.
2. Vi phạm bỏ ra khỏi lần xử lý = "Đã ghi nhận".
3. Bỏ "tự vào Lịch sử sau 2 tuần" (N158); quá 30 ngày chỉ ẩn việc (N203), không tự ghi nhận.
6. Em đang có lần xử lý đang đi → vi phạm mới gộp vào, không việc mới.
7. "Chỉ ghi nhận" tính là phản hồi đúng hạn ở Phân tích.
4. Migrate: vi phạm treo ≤ 14 ngày thành chờ quyết, cũ hơn thành "Đã ghi nhận · máy".
5. Đếm "n / 3" chỉ hiện khi em thiếu ≤ 1 vi phạm tới ngưỡng.
