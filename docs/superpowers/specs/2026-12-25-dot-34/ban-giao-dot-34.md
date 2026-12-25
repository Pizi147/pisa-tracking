# Bàn giao Đợt 34

Nhánh `claude/dot-34-nut-hoi`. Kế hoạch: `ke-hoach.md` cùng thư mục.

## Phần 1 · Nút "?" (xong)
Sửa chữ mọi vai (`shared/huongDan/*.ts`) và bản Anh theo tên nút có trong mã web. Phép kiểm `HD-D34` (`prHd.tests.ts`): 13 tên nút cũ không còn ở vai nào, 14 tên nút mới có bản Anh đúng tên trên web; `HD-NHAN` nay soát cả Quản trị và BPXL.

Dòng kế hoạch bỏ vì đã hết đúng hoặc sai một phần:
- Ý thức HV "trong 30 ngày": `gv.ts` đã ghi 15 ngày từ trước.
- "⋯ dòng HV › Xác nhận xử lý": nhãn thật (`shared/domain/hocVienLop.ts`), chỉ bỏ trong các bước của form Xử lý.
- "Chấm bài": chỉ Admin có mục **Điểm** và **Báo cáo PH** ở cột trái; GV, Head vẫn là **Chấm bài**, giữ.
- "Mở lại": còn thật ở Case, bàn giao, Lưu trữ; chỉ việc có dấu tròn mới đổi chữ.
- Bảng Phối hợp SOS trong hồ sơ lớp vẫn có nút Ghi kết quả / Hoàn thành / Xác nhận / Lưu, giữ chữ của bảng đó.
- "Hạn ghi 5 ngày, thật là 3 ngày": số ngày trong hướng dẫn là mã `{han:…}`, web điền theo Quản trị › Hạn mặc định đang áp dụng (`migratePrDot10Han` đã thêm bản 3 ngày), nên không còn số viết cứng để sửa. Thêm PA dùng chung hạn Xác nhận Case (5 ngày, gấp 3), phần này của kế hoạch sai.
- TVV chuyển lớp: nhãn đúng là **Tuần bắt đầu**; tab **Đang theo dõi** của chuông và nút **+ Task** cũng là nhãn thật, giữ.
- Báo cáo họp đơn vị: thẻ và màn đã tự ẩn theo cờ `HOP_DON_VI_BAT`, không còn chữ nào hiện ra.
- Câu "nút chép chữ nhắc GV" ở Tổng quan của Head: nút không còn trên web, bỏ câu.

## Phần 2 · Lỗi trên web (xong)

| Lỗi | Dựng lại | Đã sửa |
|---|---|---|
| Hạn Kết quả họp sớm hơn Xếp lịch họp | giao 14/09: họp 20/09, kết quả 18/09 | `hanPhanMeeting` lấy ngày muộn hơn giữa 5 ngày và Chủ nhật tuần giao; phép `HB-6b`; phép cũ `GV2-3` chốt cứng 5 ngày nên đổi theo; ảnh chụp Công việc `TD4-a` chụp lại 4 góc, chỉ hạn của 5 việc Kết quả họp đổi |
| Quản trị › Chương trình, ô chữ tràn cột | 1440 và 1280 | chia lại cột, Nhật ký đứng cạnh từ 1400 px; máy đo 0 chỗ tràn ở cả hai cỡ |
| "Khớp: 0" khi còn dòng Speaking | GV chấm chéo, tìm "Chấm Speaking" | không vẽ số 0 khi mục Speaking còn dòng khớp |
| Xử lý mức WL thiếu tệp | Vượt bậc › WL1 › Lưu | chân nói thêm "Thiếu tệp thư WL" |
| Hoàn thành Case, chân che ô chữ | hồ sơ HV, màn 900 | bấm nút thì cả form vào tầm nhìn |
| "Người khác…" ở Báo cáo PH, hộp sang trái tên | màn cao 640: mép trái 418 thành 112 | hộp luôn trên / dưới tên (`HopNeo` thêm `ngayDuoi`), ô tìm và danh sách hiện ngay |
| Tiếng Anh: tab và cột "Chung" | có | dịch ở chỗ vẽ: "Monthly/weekly report", "General" |

**Không sửa, chờ quyết:**
- [XM-1] **Nút tròn Nhắc việc che Nhận lớp.** Cuộn hết trang thì hàng cuối không bị che (đo 5 cỡ màn, FT và lớp thường: 0 nút bị che; trang đã chừa 88 px). Chỉ che hàng đang nằm dưới nút khi cuộn dở. Muốn hết hẳn phải lùi cột nút vào trong, trái luật cột cuối sát mép phải (K9). Khuyến nghị: giữ nguyên.
- [XM-2] **Admin ở hộp MT.** Xoá cả lượt đi theo quyền sửa lịch Test (Admin có), Xoá từng kỹ năng đi theo `attempt.skip_skill` (Admin không có, phép `OV10a-3` chốt). Bảng 1.6 không có luật nào nói Admin xoá từng kỹ năng. Đụng quyền nên không tự đổi. Khuyến nghị: cho Admin xoá từng kỹ năng, vì Admin đã xoá được cả lượt.

**Thấy thêm, ngoài kế hoạch:** `npm run check` khi đỏ có thể mất log của nhóm 2, 3: `chayNhom` gọi `process.exit` lúc log còn trong ống, chỉ thấy "ĐỎ" mà không thấy phép nào (chạy riêng với `PISA_CHI_NHOM` và ghi ra tệp thì đủ) · form Hoàn thành Case có hai nút "Đóng" cùng hàng (một của panel, một của form) · bản tiếng Anh còn "33 HV", "12/20 HV" ở đầu hồ sơ lớp · `BangPhoiHop.tsx:295` còn chữ "Chưa có TVV — GVCN báo", trái N72 ⑤ / N76b.

## Phần 3 · Bàn giao Case (xong)

Mỗi ý viết phép kiểm trước (`prDot34.tests.ts`, 13 phép); chạy trên mã cũ thì 11 phép đỏ, hai phép còn lại giữ hành vi đang đúng.

| Ý trong kế hoạch | Dựng lại | Kết quả |
|---|---|---|
| Gợi ý người nhận lúc chuyển lớp | có: gợi ý cả GV đã mất vai; Case Writing Task 1 / 2 rơi về GVCN dù lớp có GV Writing | dùng chung luật tạo Case (`chuCaseTheoKyNang`, N208, N69); `d34-1`, `d34-2` |
| HV nghỉ rồi vào lớp khác, lời hẹn cũ còn trỏ GV lớp cũ | có, ở đường **Tạm dừng › Quay lại học › lớp khác**: máy mời GV của lớp HV không học | người hẹn trước không dạy lớp đang học thì chọn lại theo lớp đang học; về lớp GV cũ dạy thì Case ở hẳn GV cũ; gỡ chuông của người hẹn trước; `d34-3`, `d34-4` |
| Người nhận nghỉ hoặc mất vai lúc Case chờ nhận | có, cả xoá tài khoản và đổi vai: Case kẹt ở người đã nghỉ | Case về giữ ở GV cũ, lượt quét mời người theo lớp; trả lại vai / tài khoản ngay thì vẫn mời đúng người đó; `d34-5` đến `d34-7` |
| Đổi môn chương trình, đổi chương trình lớp làm ô GV trống | có, cả hai đường | Case về giữ ở GV cũ như khi Head gỡ GV (`traVeGiu` dùng chung); `d34-8`, `d34-9` |
| Điểm về muộn sau khi chuyển (`capNhatCuoiKhoaSauChuyen`) | **không có** | Case lấy người phụ trách ngay lúc tạo; lớp chưa có GV thì xếp GV là Case có người. Thêm một phép `D34` ở `prLt2b.tests.ts` để giữ |
| Khoá chống trùng trống lâu hơn | chỉ ghi nhận | không sửa, như N140 |

Kết thúc học (không phải Tạm dừng) đóng mọi Case, nên đường **Học lại** từ Lưu trữ không còn Case nào để bàn giao.

**Chờ quyết:**
- [XM-3] Người nhận Head **chọn tay** trước đó mất vai rồi được trả lại: máy mời người theo lớp, không nhớ lựa chọn tay. Hai người này thường là một. Khuyến nghị: giữ vậy.
- [XM-4] Bỏ môn mà lớp còn GVCN: Case vẫn chờ người nhận cũ, đúng như khi Head gỡ GV (32f-10). Nếu muốn chuyển sang GVCN thì đổi cả hai đường cùng lúc. Khuyến nghị: giữ vậy.

Không đổi dữ liệu cũ: Case đang kẹt từ trước ở người đã nghỉ không tự về. Head bấm **Tiếp tục** thay ở Case đó rồi đổi người phụ trách.

## Để bấm thử cuối

- GV: nút "?" ở Công việc, Chấm bài, hồ sơ lớp: tên nút in đậm có đúng trên màn. Đổi sang tiếng Anh xem lại một trang.
- GV Speaking: gõ tìm "Speaking" ở Công việc, không còn dòng "Khớp: 0".
- GV: Hoàn thành Case ở hồ sơ HV trên màn thấp, ô chữ không bị chân nút che.
- GVCN: đổi người viết Báo cáo PH › **Người khác…**, hộp nằm ngay dưới hoặc ngay trên tên.
- BPXL, Head: xử lý mức WL khi chưa đính tệp, chân form nói thiếu tệp gì.
- Head: chuyển lớp một HV có Case Writing Task 1 sang lớp có GV Writing, ô người nhận gợi ý GV Writing.
- Head: HV Tạm dừng khi Case đang bàn giao, Quay lại học ở lớp khác, Case mời GV lớp mới.
- Admin: xoá tài khoản một GV đang có việc **Nhận Case**, Case hiện ở GV cũ hoặc mời GVCN.
- Quản trị › Chương trình: bảng ở 1440 và 1280 không tràn chữ.
