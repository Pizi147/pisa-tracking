# Prompt PR-D: "Vi phạm đang chờ" + hồ sơ HV hai tab (N280 ④.1 ④.2, N289)

**Opus 5.5 · high** (B: Sonnet 5.5 · high). **Mở khi:** PR-78 đã merge. Song song được với PR-C.
Đọc `prompt-cdef-chung.md` trước.

**Luật:** N280 · N289 · N63 · N184 · N246 · N282.
**Khung:** D1–D6. Dòng "Chờ duyệt thu hồi" ở D1 KHÔNG làm (chủ SP đã chốt, N291 ①).

## Mục tiêu theo vai
- **GVCN, Head** mở hồ sơ HV là thấy mọi vi phạm chưa xong ở một chỗ; Lịch sử chỉ còn cái đã xong.
- **TVV** thấy lần đang chờ mình báo PH, và chỗ Hỏi tình hình. **BPXL** vẫn chỉ một tab "Phối hợp SOS".
- **GVCN ở hồ sơ lớp** thấy ai chờ mình quyết, ai còn vi phạm đang chờ, ai không còn gì.

## Cần làm
1. **Hai tab con ở hồ sơ HV:** "Vi phạm / Nhắc nhở" · "Tình hình học tập" (đúng tên ở hồ sơ lớp). BỎ tab "Phối hợp SOS" với vai xem được Ý thức; nội dung của nó vào tab 2.
   - Link cũ `sub=phoi-hop` (chuông, duyệt, phân tích, Công việc) mở thẳng tab 2, đúng mục.
   - BPXL: giữ một tab "Phối hợp SOS" (D5), không lộ vi phạm ở cả màn lẫn dữ liệu máy chủ trả về.
2. **Tab 1 (D1, D3, D4):** Cấp bậc · "+ Vi phạm / Nhắc nhở" · **Vi phạm đang chờ** · Lịch sử vi phạm (lọc Tất cả · Vi phạm · Nhắc nhở; lọc "Tình hình" chuyển sang Lịch sử tình hình ở tab 2).
3. **Tab 2 (D2):** Hỏi / Báo tình hình theo quyền như nay · Tình hình đang mở · SOS / Phối hợp · Lịch sử tình hình.
4. **Luật "đang chờ"**, tính ở MỘT chỗ phía máy chủ, hồ sơ HV và hồ sơ lớp dùng chung:
   | Loại | Ở "đang chờ" tới khi |
   |---|---|
   | Vi phạm chờ GVCN quyết | được quyết |
   | Đã ghi nhận, nhắc nhở, GVCN tự ghi; chưa vào lần xử lý | vào một lần xử lý, hoặc quá 30 ngày → Lịch sử |
   | Lần xử lý chờ Head duyệt đề xuất | Head trả lời |
   | Lần xử lý đã chốt | TVV báo PH có kết quả; có Meeting thì cả họp cũng xong (N282); lần không sinh việc báo PH thì xong ngay khi chốt |
   30 ngày tính từ ngày vi phạm (PTA tự chốt, N280 không nói rõ mốc); đúng ngày thứ 30 vẫn ở đang chờ. Một vi phạm chỉ hiện ở một nơi.
   Đây là cách XẾP CHỖ HIỆN. KHÔNG đổi N184 ("lần đang đi" để gộp vẫn là `cho_duyet` / `da_duyet`) và không đổi cách tính bậc.
5. **Hồ sơ lớp (D6):** "Chờ bạn quyết" (giữ) · "Vi phạm đang chờ" · "Các HV khác" (chỉ Lịch sử). Thay mốc "2 tuần" đang dùng bằng luật trên.
6. **Nhãn:** cột "Vấn đề" → "Vi phạm"; "Chờ báo PH" · "Chờ báo PH, họp" · "Chờ Head duyệt"; nhiều bước cùng lúc ghi bước đầu + "+n bước". Số trên tab = số dòng đang chờ (lớp: số HV), vàng khi có dòng gần hạn. Tên mở được có gạch chân mờ sẵn.
7. **Ba ý unslop chủ SP duyệt, phần dùng chung:**
   - Thẻ điểm: điểm màu trắng, đỏ chỉ ở phần lệch, bỏ ✗, giữ `aria-label` "Dưới kỳ vọng".
   - Hồ sơ lớp: bậc cạnh tên, "Lịch sử · n ›" là chữ bấm được. "Việc cần làm": lý do cạnh tên việc, dòng 44 px.
   - "+ Task" cao bằng nút cạnh nó.

## Con trỏ code
- Web: `modules/yThuc/StudentYThucSection.tsx` (`phan`, `dong`, `dongTh`, `dongLs`, `LocLs`, `KhoiPhoiHop`) · `modules/yThuc/ClassYThucCard.tsx` (`kDang`, `choTvv`, `choQuyet`, `ghi`) · `modules/classes/thaoTacDongHocVien.tsx` · `modules/students/DanhSachHvLop.tsx`.
- Máy chủ: `yThuc/board.ts` (`dongEm`, `dongThoiGian`, `bangYThucLop`, `hangCuaEm`) · `yThuc/trangThai.ts` · `yThuc/tuyen.ts`.
- Link `sub=phoi-hop`: `shared/domain/duongHoSo.ts` · `duyet/yeuCau.ts` · `phanTich/viecDaXong.ts` · `phanTich/giaoVien.ts` · `students/viecHocVien.ts` · `worklist/giaoViec.ts` · `worklist/mywork.ts` · `yThuc/baoPhTvv.ts`. Grep lại, đổi ở hàm chung nếu được; link đã gửi trong chuông cũ vẫn phải mở đúng.
- Hướng dẫn: `shared/huongDan/{gv,ql,tvv}.ts`, mục phoi-hop-sos / tinh-hinh.

## Bấm thử ①
- Vai: GVCN, GV bộ môn, Head, TVV, GĐCN, CX, BPXL, QT × HV (không có gì, chỉ nhắc nhở, ghi nhận 29 / 30 / 31 ngày, lần chờ Head, chờ TVV, chờ họp, đã xong, đã thu hồi).
- Chuỗi: ghi → ghi nhận → xử lý → TVV báo xong → họp xong: mỗi bước dòng nhảy đúng chỗ ở cả hồ sơ HV lẫn lớp, không tải lại trang. TVV bỏ Hoàn thành → dòng về đang chờ.
- Đếm trên bản chép: tổng dòng đang chờ + lịch sử trước = sau, không mất, không trùng.
- Bấm từng chuông / link `sub=phoi-hop`.
- **Tốc độ:** đo hồ sơ lớp đông nhất và hồ sơ HV nhiều vi phạm nhất trước / sau; không N+1 theo HV.

**Song song:** PR-C. Không đụng `PanelBaoPhTvv.tsx`, `PanelMeeting.tsx`, `KhoiGiaoViec.tsx`. "+ Task" và nút chân panel: PR-D chỉ sửa "+ Task", PR-C chỉ sửa chân panel + "Đang theo dõi".
**Tên PR:** `PR-D · Vi phạm đang chờ + hồ sơ HV hai tab (N280, N289)`.
