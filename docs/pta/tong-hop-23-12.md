# Tổng hợp sáng 23/12 cho chủ SP (đêm uỷ quyền N320)

PTA ghi dần trong đêm. Mỗi mục: việc gì · PTA đã làm gì / quyết thay gì · bạn cần xem lại hay quyết gì · khuyến nghị.

## Cần bạn quyết
1. **Dấu hiệu khi chuyển HV vào lớp đang ở tuần cuối** (#3232 ①). Hiện chuyển vào lớp tuần cuối không có dấu hiệu gì. **Khuyến nghị:** chỉ hiện một dòng nhỏ "Lớp ở tuần cuối" ngay trong hộp chọn lớp mới, không chặn, không hỏi lại (K3, K5). Bạn đồng ý thì PTA gom vào đợt sau.
2. **Màu hồng báo cáo PH** (đề xuất unslop): chữ trắng trên #F25A98 hơi mờ (3,1 : 1). **Khuyến nghị:** giữ #F25A98 vì giống mẫu ELE bạn chọn; chỉ đổi nếu PH phàn nàn khó đọc khi in.

## PTA đã duyệt / merge thay bạn đêm nay
- **Đợt 3 hỏi:** người ở chi nhánh khác được giao việc "dữ liệu MT" có mở được panel không. Bạn bảo "cứ để cho mở" → họ mở được panel đúng việc đó, đúng HV đó; người phụ trách làm được, người theo dõi xem. Vẫn không mở cả hồ sơ HV. Đã báo Đợt 3 làm luôn.
- **Đợt 3 đề xuất tách "giao Nhập điểm cho bất kì ai"** sang PR riêng, vì phải sửa lõi quyền nhập điểm ở 4 chỗ. PTA đồng ý, xếp làm ngay sau Đợt 3 (Đợt 7). Đợt 7 gộp thêm: cho người theo dõi được 4 việc nhắc MT (hiện chưa ai theo dõi được) và giao việc "Nhập MT cũ" cho bất kì ai. Trong lúc chờ: người được giao mà không giữ ô điểm thì xem được bảng điểm, có dòng ghi ai đang giữ ô, không bị gõ rồi mới báo lỗi.
- **Mockup v48 của Đợt 6** (ảnh: `C:\Users\Admin\AppData\Local\Temp\claude\s\063360185970\scratchpad\anh\khung-1.png`, `khung-2.png`, `khung-3.png`). PTA duyệt thay. Nội dung:
  - Khối Case & phương án thêm cột **Người giữ**. Case có nguyên nhân mà chưa có phương án ghi **"Chờ PA"**, không còn ghi nhầm "Chờ xác nhận PA".
  - Mô tả việc báo PH của SOS ghi rõ từng kỹ năng thiếu bao nhiêu, Target, kỳ vọng MT tới, nhận xét GV (có nút Dịch), Case từng kỹ năng (trạng thái · nguyên nhân · PA · người giữ).
  - Mô tả kết luận FT có MT0, kỹ năng thiếu, phương án (Học Tutor · số buổi).
  Bạn xem 3 ảnh, muốn đổi gì thì nói, PTA cho sửa trước khi merge.
- **ĐÃ MERGE Đợt 6 (#3233).** Có trên main, chưa lên web thật (chưa deploy). Đã có: người giữ Case + nhãn "Chờ PA"; Mô tả báo PH đủ chi tiết; mức SOS đầu panel khớp Mô tả; hộp Trả lại mờ nút khi ô trống; chip RP ở hồ sơ HV mở được lần xử lý; lần đã thu hồi bớt lặp; "Quay lại việc chính" khi mở từ hồ sơ HV; HV hết Final ghi "Cuối khoá". Check đạt 8029 phép, bấm thử 5 vai không lỗi. Ảnh so mockup | web: `C:\Users\Admin\AppData\Local\Temp\claude\s\063360185970\scratchpad\anh\cap-khung-1.png` (và `-2`, `-3`).
- **Sau Đợt 6, PTA quyết thay:** thêm "Nhận xét GV" vào việc TVV lẻ của tuyến SOS (như việc nhóm đã có) → ĐÃ MERGE Đợt 6b (#3234), kèm sửa lỗi nhận xét Writing không hiện. Ảnh: `C:\Users\Admin\AppData\Local\Temp\claude\s\063360185970\scratchpad\anh6b\web-6b-tvv66-1440.png`. Không thêm "+1" ở cột Nguyên nhân (ít chữ). Mô tả giữ Writing gộp một kỹ năng (đúng N314 bạn đã chốt).
- **Đợt 3 bấm thử xong, tìm ra mấy chỗ thiếu.** PTA cho làm luôn trong Đợt 3:
  - Head đổi được người phụ trách ngay trong panel việc nhắc.
  - Panel Viết Báo cáo PH có ô Phụ trách / Theo dõi (không có thì không giao được).
  - Kết quả họp ghi giờ họp ở đầu panel, chưa ghi kết quả thì chưa bấm Hoàn thành được (giống Trao đổi với PH).
  - Sửa hạn Theo dõi BC đợt ngay trong panel.
  - Việc đã bỏ không hiện nút "Chưa hoàn thành".
  - Dòng Kết quả họp của CX mở đúng panel việc.
  Bình luận cho Theo dõi BC đợt và người theo dõi Nhập điểm dời sang Đợt 7. Vài nâng cấp nhỏ khác ghi Việc để sau.
- **ĐÃ MERGE Đợt 3 (#3235):** giao và theo dõi mọi loại việc cho bất kì ai, kể cả chi nhánh khác; việc nhắc có đủ khối Phụ trách / Theo dõi / Mô tả; các sửa từ bấm thử. Check đạt 8052 phép, đã rà bảo mật + rà code. Có trên main, chưa lên web thật. Ảnh: `C:\Users\Admin\AppData\Local\Temp\claude\s\380700947311\scratchpad\anh-dot3\` (nên xem t2, a2, f1, e2).
- **ĐÃ MERGE Đợt 7 (#3236):** giao Nhập điểm và Nhập MT cũ cho bất kì ai; người giữ ô cũ vẫn nhập được; Nợ điểm về người được giao; người theo dõi 5 việc nhắc MT chỉ xem; Bình luận cho Theo dõi BC đợt. Check đạt 8059 phép, rà bảo mật không thấy lỗi. Không đổi cơ sở dữ liệu. Ảnh: `C:\Users\Admin\AppData\Local\Temp\claude\s\380700947311\scratchpad\bam-lai-dot7\`.

## Cần bạn quyết (từ bấm thử Đợt 7)
1. **Head tìm việc Nhập điểm của GV để giao lại:** hiện chưa có chỗ lọc. Khuyến nghị: thêm lọc "Của GV / Chọn người" ở tab Chấm bài.
2. **GV bị giao mất việc:** sau khi Head giao ô điểm cho người khác, GV cũ bấm link / chuông cũ thì thấy "Không tìm thấy việc". Khuyến nghị: vẫn mở panel xem, kèm dòng "Đã giao cho …" (đúng luật panel việc không có màn rỗng).
3. **"MT sau ngày thi" không có ô Mô tả khi trống.** Khuyến nghị: sửa luôn, cùng đợt với 1–2.
→ **Chủ SP 23/12: "Gom một đợt" → Đợt 8.** PTA đề xuất gom 1–3 + vài lỗi nhỏ (số việc của Head nhảy theo cách vào trang, chữ "i" thừa ở cột hạn, Lịch MT vừa báo "xếp sau ngày thi" vừa báo "Đã đúng") thành một đợt nhỏ.

## Session đang chạy
- `dot-3`: xong Đợt 3 + Đợt 7, đang làm Đợt 8.
- Đợt 6 (`dot-6`): xong cả 6 và 6b, đã archive.

## Việc để sau (không gấp)
- Hai ca chưa thử của #3230: vai chỉ xem, ô "Vắng".
- Băng "Dữ liệu demo" vẫn hiện khi chạy bản chép thật (chỉ ảnh hưởng lúc chụp ảnh thử).
- Lần deploy tới có 3 migrate: prN315, prN317, prDot3ViecKhoa.
