# Prompt PR-C: một khuôn panel cho mọi loại việc (N293, N280 ③, N289)

**Opus 5.5 · high** (B: Sonnet 5.5 · high). Mockup khuôn chung + dòng mô tả mặc định: chủ SP ĐÃ DUYỆT 20/12. **Viết kế hoạch ngay; code khi PTA nhắn PR-79 đã merge.** Chạy TRƯỚC PR-85 (cùng `KhoiGiaoViec.tsx`).
Đọc `prompt-cdef-chung.md` trước.

**Luật:** **N296 (mới nhất, thắng) · N293 (thắng mọi luật dưới khi trái)** · N280 · N289 · N61 · N63 · N105 · N126 · N251 · N267 · N273 · N278 · N282 · N283 · N284.
**Khung:** `docs/anh/panel-chung-20-12/` ở thư mục chính (3 ảnh, 6 panel; HTML trong `mockup/`: chép `panel-chung.js` + `khung2.html` vào `thiet-ke/v44/` và commit cùng PR, mở `khung2.html?k=tay|tvv|cx|bpxl|vp|cxvp`) THẮNG C2–C7 của mockup v44. Từ v44 chỉ còn lấy: C5 chỉ xem, C8, C9, C11, C12, C13. C10 KHÔNG làm (N291 ①).

## Mục tiêu theo vai
Ai mở việc gì cũng thấy đúng một bố cục như việc tạo tay: làm gì (Mô tả), ghi gì (Kết quả), bấm Hoàn thành ở một chỗ.
- **TVV, GĐCN / CX:** Mô tả việc chính + Case, rồi Mô tả việc con (N293 ⑤). **BPXL:** Mô tả việc xếp lịch + ô Kết quả; không Case, không Ý thức (N63 ⑤), không ô ngày giờ.
- **GVCN** mở việc của người khác: đọc đủ, không sửa; giữ việc chính thì vẫn "+ Việc con" (PR-79).

## Cần làm
1. **Một khuôn, một thành phần.** Lấy `NganViecVanHanh` (việc tạo tay) làm gốc, tách thân panel thành MỘT thành phần dùng chung; mọi loại việc đi qua nó, loại việc chỉ truyền dữ liệu. Không chép bố cục ra từng panel. Thứ tự cứng:
   "‹ Quay lại việc chính" (chỉ việc con) · tên việc của CHÍNH việc đó · HV · lớp · chip → khối đầu (Hoàn thành | Phụ trách · Theo dõi · Hạn · Khẩn cấp) → Mô tả (việc con: Mô tả việc chính → Case & phương án gập → Mô tả việc con) → phần làm riêng (chỉ các loại ở mục 3) → Kết quả / ghi chú → Tuyến → + Việc con → Bình luận → Nhật ký → chân: Đóng trái, Việc tiếp phải.
   Mỗi panel nhiều nhất MỘT nút Hoàn thành, ở khối đầu (việc có luồng sẵn: không có, N105). Không Hoàn thành ở chân hay trong thân.
2. **Sửa từng loại (soát 20/12):**
   | Loại việc | Đang lệch | Sửa |
   |---|---|---|
   | TVV trao đổi với PH của Meeting (`PanelBaoPhTvv.tsx`, nhánh `laMeeting`) | chồng ô Theo dõi riêng + thẻ Xếp lịch họp + thẻ Kết quả họp có nút Hoàn thành riêng; tên việc "Meeting CX/GĐCN" | bỏ hết; tên "Trao đổi với PH"; khuôn chung + Mô tả + Case |
   | TVV trao đổi với PH (SOS, vi phạm) | tên, thứ tự Case / Kết quả khác nhau | khuôn chung; vi phạm: chữ GVCN + danh sách vi phạm nằm ở Mô tả việc chính |
   | BPXL xếp lịch họp | thẻ ngày giờ họp | Mô tả một dòng + ô Kết quả, gợi ý "Họp ngày nào, mấy giờ, phòng nào" |
   | BPXL nhận thông tin | gọi nhầm "Mô tả việc chính" | "Mô tả" |
   | GĐCN / CX ghi kết quả họp | thiếu Mô tả + Case việc chính | SOS: thêm Mô tả việc chính + Case. Vi phạm: thêm Mô tả việc chính + DANH SÁCH VI PHẠM chỉ đọc (khung `cxvp`, N296 ③) |
   | Xử lý vi phạm · Thi thật / Bước tiếp · Vi phạm bị trả lại · GVCN bàn giao | khối đầu mỗi loại một kiểu; Bàn giao không có Hạn | cùng khối đầu: Phụ trách · Theo dõi · Hạn · Khẩn cấp. KHÔNG thêm ô Hoàn thành (N105: việc có luồng sẵn giữ nút của luồng, ở chân bên phải) |
   | Việc con tay của SOS (N284) | khối "Việc chính · SOS" có hạn + nút Hoàn thành chen trong thân | Mô tả việc chính + Case; Mô tả việc con = chữ người giao viết; việc chính mở bằng "Quay lại việc chính". Vẫn giữ quyền ở N284, làm tại việc chính |
   | Người xem không giữ phần nào (Head, QT) mở Meeting (`PanelMeeting.tsx`, nhánh cuối) | xếp chồng ba thẻ | mở việc chính SOS / Xử lý, bấm bước ở Tuyến để xem từng việc |
   Mọi loại: "Mô tả" một kiểu (tiêu đề vạch, khung mảnh khi chỉ đọc) · chân một kiểu · bỏ "Đã làm · hồ sơ lớp ›", "✓ Đã báo PH", "Tự lưu khi rời ô · Mở lại" ở chân · dòng xong = ngày cạnh ô Hoàn thành.
2b. **Hai phần Mô tả (N293 ⑤), cùng kiểu mục, khung mảnh khi chỉ đọc:**
   - **Mô tả việc chính:** chỉ người giao việc chính (GVCN, người giữ thay) + Head / GĐCN / QT sửa; TVV, BPXL, CX, GV bộ môn chỉ đọc. Người có quyền sửa ngay tại việc con. SOS dùng sẵn `viecChinh.coTheSua` (`sosCha.ts`); vi phạm: thêm cùng luật, nguồn = chữ GVCN của lần xử lý. Chặn ở MÁY CHỦ, không chỉ ẩn ô.
   - **Mô tả việc con:** máy điền sẵn MỘT dòng theo loại (dùng `moTaMacDinh` sẵn có, chưa sửa thì không lưu DB), quyền sửa giữ như `coTheSuaMoTa`. BỎ phần nối ghi chú GVCN vào dòng này (`PanelMeeting.tsx` `lyDoHop`, `PanelBaoPhTvv.tsx` `moTaMd`): chữ đó đã ở Mô tả việc chính. Không có việc chính hiện ở panel (BPXL, việc lẻ) → nhãn chỉ "Mô tả".
   - Dòng mặc định, tên bài thi lấy thật, đặt chung MỘT chỗ để mọi lối mở ra cùng chữ:
     | Việc tự giao | Dòng mặc định |
     |---|---|
     | GVCN meeting với HV | Họp với HV về SOS 3 sau MT4. |
     | TVV · SOS | Trao đổi với PH về SOS 3 sau MT4. |
     | TVV · vi phạm | Trao đổi với PH về 2 vi phạm, xử lý RP2. |
     | TVV · kết quả Test | Trao đổi với PH về kết quả MT4. |
     | TVV · chuyển lớp | Trao đổi với PH về chuyển sang lớp {lớp}. |
     | BPXL xếp lịch họp | Xếp lịch họp CX/GĐCN với HV và PH sau MT4. (chỉ HV khi họp không có PH; vi phạm: "về vi phạm") |
     | BPXL nhận thông tin | giữ câu đang có |
     | GĐCN / CX | Họp với HV và PH về SOS 3 sau MT4, ghi kết quả họp. |
     Loại tự giao khác chưa có trong bảng: viết một dòng cùng kiểu, liệt kê trong mô tả PR.
3. **Giữ phần làm riêng ở giữa** (đã có từ trước, chủ SP chưa bảo bỏ): Nhập điểm · Case / PA · Báo cáo PH · Chốt lộ trình · Phân công · Xử lý vi phạm (chọn bậc) · Thi thật (Bước tiếp) · Bàn giao. Chỉ đồng bộ khối đầu, Mô tả, Tuyến, chân. KHÔNG tự thêm phần riêng nào khác (N293 ④).
3b. **Bỏ ô Ngày họp / Giờ:** BPXL ghi ở Kết quả; người sau đọc ở bước "BPXL xếp lịch họp" trong Tuyến (bước ĐÓNG, bấm mũi tên mới đọc, N296 ②). `ngay_gio` đã lưu KHÔNG xoá, KHÔNG migrate: lịch cũ vẫn đọc được ở bước đó (hiện chung với Kết quả). Hiện ngày giờ vốn tuỳ chọn và không tính hạn nào. Báo "Lịch họp đổi" + dòng "Báo lại PH" đang dựa vào `ngay_gio`: đổi sang dựa vào lần BPXL SỬA Kết quả sau khi đã xong, TVV và GĐCN / CX vẫn được báo. Giữ Huỷ họp ở ⋯.
4. **Câu 1:** panel đã có khối Tuyến thì không có nút "Tuyến ›". Nút chỉ ở thẻ của việc gộp nhiều nội dung / nhiều HV (PR-75).
5. **Câu 5, Trả lại (C6, C12, C13):** "Trả lại" ngay trên dòng vi phạm ở "Nội dung báo PH" → ô Lý do mở dưới dòng → "Chờ GV sửa" + Rút. Giữ nguyên luật N61: quyền, ≥ 8 ký tự, hạn GV, hạn tạm dừng, Hoàn tác, việc đã xong vẫn trả lại được. "Trả lại cả lần xử lý" vẫn ở ⋯. Người chỉ xem không có nút.
6. **Câu 8, hỏi lúc Lưu (C11):** Kết quả có chữ, việc chưa Hoàn thành, bấm Lưu hoặc Lưu · việc tiếp → hộp nhỏ ngay trên nút: "Hoàn thành luôn?" · **Hoàn thành** (nút chính) · Chỉ lưu. Enter = Hoàn thành; Esc = đóng, chưa lưu, chữ còn nguyên. Từ "việc tiếp" thì cả hai nút đều sang việc tiếp. Áp cho MỌI việc có ô Kết quả + Hoàn thành (`LOAI_HOAN_THANH`), làm một chỗ chung. Kết quả trống hoặc việc đã xong: không hỏi.
7. **C8:** bấm Hoàn thành khi thiếu Kết quả → "Thiếu Kết quả" dưới nút, ô viền đỏ. **C9:** vừa xong → ngày cạnh ✓, toast Hoàn tác, "Việc tiếp ›".
8. **C5 chỉ xem (N267):** mọi ô chỉ đọc, chân "Chỉ xem · {người}, Head hoặc QT làm"; vẫn đọc và trả lời bình luận.
9. **Dùng chung:** "Đang theo dõi" cùng kiểu nút cạnh nó; mọi nút chân panel cao 36.

## Con trỏ code
- Web, `web/src/modules/congViec/`: `PanelBaoPhTvv.tsx` (`DsViPhamBaoPh` trong bước Tuyến, `PhanMeeting`, `chan`, `luuRoiTiep`, `traLaiDuoc`) · `PanelMeeting.tsx` · `PanelViec.tsx` · `KhoiGiaoViec.tsx` · `KhoiEmBaoPh.tsx` · `MucViecCon.tsx` · `NutTask.tsx`; `web/src/modules/yThuc/TraLai.tsx`.
- Máy chủ: `worklist/hoanThanh.ts` (`lyDoChan`) · `worklist/giaoViec.ts` (`LOAI_HOAN_THANH`) · `yThuc/baoPhTvv.ts` · `yThuc/traLai.ts`.
- "Hoàn thành luôn" phải lưu Kết quả rồi mới báo xong. Lưu hỏng thì không báo xong, không sang việc tiếp, không mất chữ (K5).

## Phép kiểm chống lệch lại
Một phép kiểm web dựng mọi loại việc, khẳng định: thứ tự khối đúng khuôn · một nút Hoàn thành (việc có luồng sẵn: không nút) · việc BPXL không có Case, không ô ngày giờ · việc con TVV, GĐCN / CX có Mô tả việc chính + Case + Mô tả việc con · việc tự giao nào cũng có dòng Mô tả không rỗng · TVV, CX, BPXL gọi API sửa Mô tả việc chính → 403; GVCN, Head, GĐCN được. Thêm loại việc mới mà lệch khuôn thì phép kiểm đỏ.

## Bấm thử ①
Trước hết: ảnh MỌI loại panel đặt cạnh panel việc tạo tay, gửi PTA.
Loại (SOS có Meeting · SOS không Meeting · vi phạm có / không Meeting · tình hình · nhắn tin · việc tay) × bước (TVV, BPXL, GĐCN / CX) × trạng thái (mới, có Kết quả, xong, Chờ GV sửa, dừng) × vai (TVV, BPXL, GĐCN, CX, GVCN, GV bộ môn, Head, QT).
Thêm: lưu hỏng giữa chừng · Enter / Esc ở hộp hỏi · việc gộp nhiều HV của PR-75 chỉ xong một phần · BPXL không thấy vi phạm ở cả màn lẫn dữ liệu máy chủ trả về.

**Song song:** không chạy cùng PR-85. Không đụng `StudentYThucSection.tsx`, `ClassYThucCard.tsx`, `board.ts`.
**Tên PR:** `PR-C · Một khuôn panel cho mọi loại việc (N293, N280)`.

## Thêm 20/12 chiều (N296, chủ SP nhắc lại lần hai)
"Panel công việc con thì nó như công việc chính luôn VÀ KHÔNG PHA TẠP thêm công việc ở cùng tuyến nữa."
- Không `moSan` bước nào trong Tuyến ở panel việc con. Nội dung TVV bắt buộc phải đọc (GV gửi tình hình) thuộc Mô tả việc chính, không phải bước mở sẵn.
- Bỏ dải `v.lichHop` (Lịch họp đổi / Huỷ họp / Khôi phục họp) trong thân `PanelBaoPhTvv`; tin vẫn tới chuông, Nhật ký vẫn ghi. Huỷ họp, Khôi phục họp chỉ ở ⋯ của chính việc họp.
- Việc gộp nhiều nội dung cùng loại (N280 ②, N223): thẻ nội dung cũng không có ô / nút / kết quả của bước khác.
- Danh sách vi phạm HIỆN SẴN ngay dưới Mô tả việc chính ở việc TVV và việc họp: kể cả 1 vi phạm, kể cả khi GVCN không viết chữ, việc mới / xong / chờ GV sửa, mở từ Công việc / hồ sơ HV / hồ sơ lớp / chuông / Tuyến. Mỗi dòng bấm xem được mô tả của GV + tệp. Việc gộp: danh sách nằm trong thẻ nội dung của nó. Bước "GV ghi n vi phạm" trong Tuyến không vẽ lại danh sách lần hai.
- Phép kiểm: mở panel việc con → không bước nào mở; thân không có tên, kết quả, ô, nút của bước khác ngoài khối Tuyến; việc họp vi phạm có danh sách vi phạm.
