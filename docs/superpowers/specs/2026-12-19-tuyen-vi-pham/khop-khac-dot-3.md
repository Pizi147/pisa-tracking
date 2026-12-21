# Đợt 3 · khớp / khác gộp (PR-83 + PR-86 + hai ý bấm thử #3228; N287, N294, N295, N316, N319)

Một nhánh `claude/dot-3-giao-bat-ki-ai-dcfb19`, nền `origin/main` = `0eabbe2bc`. Kế hoạch: `ke-hoach-dot-3.md`. Không mockup mới: khối theo khuôn panel sẵn có (K10). Migrate: `prDot3ViecKhoa` (chỉ thêm cột `viec_khoa.nhan`, `lop_id`, `hv_id`).

## 1. Thao tác TRƯỚC → SAU

| Việc | Chỗ | TRƯỚC | SAU |
|---|---|---|---|
| 1 | Ô chọn người (Phụ trách, Theo dõi) của việc tính lúc đọc | Chỉ người có vai ở lớp / chi nhánh | Mọi tài khoản còn làm việc; thứ tự liên quan → cùng chi nhánh → khác (N287 ③) |
| 2 | Người theo dõi / phụ trách mở việc tính lúc đọc | 403 khi khác lớp / chi nhánh | Mở được ĐÚNG việc đó (chấm, MT, Kỳ vọng, BC PH, Case, Khai bậc); hồ sơ HV, việc khác vẫn 403 |
| 3 | Người được giao làm việc | Chỉ người có quyền lớp | Người phụ trách ghi được Khai bậc, BC PH; chủ Case sửa được (N316 ①). Nhập điểm giao bất kì ai: chờ PTA [XM] |
| 4 | "@" ở bình luận Case / SOS | Người chưa xem được thì báo lỗi | Người đó tự vào Theo dõi đúng việc đó, nhận tin, mở được (N316 ②) |
| 5 | Bước tiếp Thi thật, người được giao | — | "Chờ {TVV} chọn" (không TVV → Head) (N295 ⑮) |
| 6 | Giao Chốt lộ trình cho người không chốt được | Người đó không mở được trang | Đọc được trang, thấy "{Head} sẽ chốt"; Head một tin; giao lại / Hoàn tác gỡ tin (N295 ⑯) |
| 7 | Xoá HV | — | Bỏ `hv_id`, tên ở `viec_khoa` (chụp thùng rác, khôi phục HV thì về) |
| 8 | Panel dòng nhắc (Khai bậc, Kỳ vọng, Theo dõi BC đợt, Case chưa người giữ) | Thân riêng, thiếu Theo dõi / Mô tả / Nhật ký | Khuôn đủ: Theo dõi, Mô tả (Hoàn tác), Khẩn, + Việc con, Bình luận, Nhật ký (N294 ③, K8) |
| 8 | Panel lô Ý thức | Tên HV chỉ chữ | Bấm tên HV mở panel của HV đó; khuôn theo từng HV (N316 ③) |
| 9 | Việc con của dòng nhắc | Không có | "+ Việc con"; người nhận vào Theo dõi việc chính; "‹ Quay lại việc chính" mở panel dòng nhắc kèm trạng thái; việc chính không tự xong theo việc con |
| 10 | Sửa hạn cả dòng Theo dõi BC đợt | Mô tả, theo dõi, việc con mất theo khoá cũ | Giữ đủ theo khoá mới, Hoàn tác về khoá cũ; hai dòng thành một thì gộp |
| 11 | ⋯ của panel việc | Có "Thêm việc con" | BỎ (đã có nút "+ Việc con", K4) |
| 11 | Tên việc họp | "GĐCN/CX ghi kết quả họp", "BPXL xếp lịch họp"… | "Xếp lịch họp" / "Kết quả họp" ở danh sách, panel, chuông, Tuyến, trợ giúp (K6, N319 ②) |
| 12 | Tin người giữ Kết quả họp khi Xếp lịch xong | "Có kết quả · Xếp lịch họp" | "Đến lượt bạn · Kết quả họp"; người khác vẫn "Có kết quả · …" |
| 12 | BPXL mở lại Xếp lịch khi Kết quả họp đã xong | Thanh đỏ "Chưa lưu." | Báo nhẹ "Kết quả họp đã xong nên Xếp lịch tự xong." (N67) |
| 12 | Panel ở cửa sổ 1280 | Tên Phụ trách 2 dòng, ô "Tìm HV" cụt, tab lệch 2 hàng | Tên một dòng, ô tìm một hàng riêng khi gọn, tab thẳng lề trái (K9) |
| a | Ô Phụ trách panel Khai bậc / Kỳ vọng (bấm thử, PTA 22/12) | Chữ tên, chỉ đọc | Head / GĐCN / QT bấm tên đổi người tại chỗ (hộp sẵn có), "Đã giao cho … · Hoàn tác"; người khác chỉ đọc (K4) |
| f | Ô Phụ trách panel Viết Báo cáo PH | Chữ tên GV | Head đổi người viết tại chỗ (`OPtGhiDe`), Hoàn tác; ô Theo dõi luôn hiện (cả khi rỗng) |
| e | Kết quả họp | Hoàn thành được khi Kết quả trống | Như Trao đổi với PH: chặn, "Còn thiếu Kết quả ↑"; đầu panel có "Họp {giờ}" khi Xếp lịch đã có giờ |
| e | Dòng Kết quả họp / Xếp lịch họp ở link /my-work (CX, bấm thử ca 13) | Dẫn tới hồ sơ HV (tab Ý thức) | Mở đúng panel việc ở Công việc |
| 2 | Người theo dõi dòng Kỳ vọng của HV đã sang FT (khoá theo lớp FT; bấm thử ảnh t2) | Panel "Không có quyền" (cổng đọc so khoá lớp nguồn) | Mở được panel lớp nguồn; lớp nguồn không liên quan vẫn 403 |
| 2 | Người phụ trách / theo dõi Kỳ vọng không quyền Head mở panel | Ô Đạt / Không đạt, Nguyên nhân, Tutor bật; nút "Lưu · tạo n Case" bấm ra 403 | Chỉ xem: ô tắt, không nút Lưu; Head / GĐCN / QT như cũ |
| 8 | Dòng nhắc đã hết, mở lại | "Hoàn thành · Đã xong" | "Hoàn thành · Xong" (một nghĩa một chữ, S3) |
| — | Phần việc đã bỏ (họp huỷ / Meeting về Cần xử lý) | Nút trạng thái rỗng | Nhãn tĩnh "Đã bỏ" như "Đã rút" (K8) |
| — | Theo dõi rỗng (critique) | Bấm "Thêm người" hai lần | Bấm một lần mở thẳng ô chọn |
| b | Hạn Theo dõi BC đợt | — | Không đổi: panel đã sửa hạn cả dòng (PR-89), Việc 10 giữ Mô tả / theo dõi theo khoá mới; ghi đè không có loại `bc_ph_dot` nên không giao người |
| mọi | Thao tác cũ | — | GIỮ đủ |

## 2. Còn để lại (ghi vào báo cáo PTA)
- Câu mô tả vai họp chưa đổi: `dongMacDinh.ts` "Xếp lịch họp CX/GĐCN {voi}…", `loaiYeuCau.ts` "· BPXL xếp lịch họp", câu trợ giúp "BPXL xếp lịch, GĐCN/CX ghi kết quả họp" (câu kể vai, không phải tên việc).
- Tên bước Tuyến họp không còn vai đứng đầu (cột người đã có tên).
- Đợt 7 (PTA 22/12, sau khi Đợt 3 merge): khối Theo dõi + Mô tả cho 4 dòng nhắc MT; giao Nhập điểm cho bất kì ai; "Nhập MT cũ". Bình luận BC đợt, Theo dõi Nhập điểm cũng vào Đợt 7.
- Kết quả họp nay bắt buộc có Kết quả (schema ghi "tuỳ chọn" — câu chú thích cột chưa sửa).
