# Bàn giao Đợt 12 · Dọn lỗi nhỏ

Nhánh `claude/dot-12-loi-nho-5634c3`. Kế hoạch: `ke-hoach-dot-12.md` cùng thư mục.

| # | Kết quả | Gốc và cách sửa | Tệp · phép kiểm |
|---|---|---|---|
| 1 | Đã sửa | Còn bàn giao mở thì quyền xem là "tới khi xong" (ngày giả 31/12/9999), màn in thẳng ngày đó. Hồ sơ trả `den: null`, dải bỏ phần "bạn xem tới …". | `profile.ts`, `StudentDetailPage.tsx`, `en/b.ts` · `prAuViecLopCu` N68 |
| 2 | Đã sửa | Thanh Trước · Sau gọi `/classes/:id/roster` của lớp ĐANG học dù người xem chỉ còn quyền lớp cũ (hoặc lớp sắp vào) → 403. Vào xem kiểu đó thì không dựng danh sách dự phòng; màn như cũ (trước đây lỗi nên cũng không hiện). Đo trên bản chép: trước 403, sau không còn lời gọi nào ≥ 400 ở cả ba tab. | `StudentDetailPage.tsx` · bấm thử |
| 3 | Đã sửa | Link `?classId=` chỉ mở lớp, không có lệnh cuộn (lớp thường cũng vậy, cùng sửa). Lưới tải xong thì đưa hàng lớp ngay dưới thanh trên; gập / mở bằng tay thì thôi; link kèm em vẫn cuộn tới hàng em. | `KeHoachTestTab.tsx`, `LopKeHoach.tsx` · ảnh `03-truoc.png` (hàng lớp ở y=1475) → `03-sau.png` (y=97) |
| 5 | Đã sửa | Xoá MT đặt mọi kỹ năng ra khỏi đợt, hồ sơ HV vẫn nạp lượt đó (0 kỹ năng → "không hợp lệ"). Câu nạp lượt của hồ sơ bỏ MT đã xoá (`LUOT_DA_XOA_SQL` có sẵn); Kế hoạch Test và hồ sơ MT giữ nguyên "Đã xoá" + Khôi phục | `students/profile.ts` · `xoaMt.tests.ts` XM-1 (đỏ → xanh) |
| 6 | Đã sửa | Cột lưới Thêm HV đặt bề rộng cứng: Grammar 60 cắt thành "Gramma"; cùng lưới cụt "W4 DE", "6.5 KC", "12/202". Chia lại bề rộng, tổng giữ 1396 px, không cuộn ngang | `students/IntakePanel.tsx` · đo 1440, ảnh `06-truoc` / `06-sau` |
| 8 | Đã sửa | Ở ≥ 1280, có hộp mở thì toast dời sang góc trái dưới; panel Thêm HV rộng hết màn nên góc đó là nút Đóng. Panel `toan` gắn `data-toan`, toast đứng trên chân panel | `KhungPanel.tsx` · `index.css` · đo 1440: trước đè nút Đóng, sau không (ảnh 08-truoc / 08-sau) |
| 9 | Đã sửa | Hộp nhập điểm coi cả đổi tuần / GV / nhóm là "đã gõ" nhưng luôn hỏi "Bỏ điểm…?". Giờ chỉ hỏi "Bỏ điểm" khi điểm đổi thật, còn lại "Bỏ thay đổi?" | `HopNhapDiemHop.tsx` · `prHk2` (ghim câu mới, 422 đạt) · tsc sạch |
| 10 | Đã sửa | Khoá chống trùng của tin gắn giờ tới mili giây, nên mỗi lời gọi (web tách nhiều lời, hoặc Head đổi lại) ra một tin. Giờ khoá theo lớp + ngày; tên / số HV gộp theo nhật ký trong ngày; tin cũ đã đọc thì về chưa đọc | `lenhChuyen.ts` · `audit.ts` · `prOv3b` OV3b-6 đỏ → xanh, `prEn` `prTb2` đạt (403) |
- **11** ĐÃ SỬA: tin "Khẩn cấp" của việc theo luật (khoá `khan-dong:{dòng}:{người}`, gắn vào HV) không bị câu xoá Case / PA quét tới → bấm ra "Không tìm thấy việc". `CAU_XOA_CASE` / `CAU_XOA_PA` gỡ theo (nằm trong bộ chụp: Khôi phục trả lại). Phép kiểm XCP-1 đỏ → xanh.
- 12 · Đã sửa · Hoàn tác "Lộ trình mới" gửi lại tin "Kết thúc học" (người đã đọc thấy chưa đọc) và nút "Hoàn tác Kết thúc học" ở hồ sơ mất. Gốc: Đổi thu tin, Hoàn tác tạo tin mới; việc cuối "Hoàn tác Học lại" không được coi là còn đảo được. Nay trả đúng tin cũ, nút còn. Phép kiểm M13-17 (prOv13m) đỏ → xanh; prOv13m, prN224, prSvLoTrinh, prOv3b, prN273a, prSuaLuuTruC 491 đạt.
- 13 · Đã sửa · `useKheChan` luôn gọi đủ hook (`web/src/ui/KhungPanel.tsx`); không đổi gì trên màn. tsc web sạch.
- 14 · Đã sửa · Xoá `ChonPhuTrach.tsx` (không nơi nào nhập), 3 câu dịch chỉ tệp đó dùng, sửa danh sách trong `prEn` / `thanhPhanChung` và CODE_MAP. tsc web sạch; thanhPhanChung, prEn 446 đạt.
- 4 · Đã sửa (hiển thị chưa rõ, không phải lệch số) · Hồ sơ HV ghi "Mini Test 24/01/27 · hạn ghi 26/01/27" (trước: "Mini Test — 26/01/27"): ngày đầu là buổi cuối, ngày sau là hạn ghi kết quả. PTA chốt chữ "hạn ghi" (ngoại lệ tại ô này so với luật hạn 24/11 chỉ ghi ngày). `students/KetLuanKhoa.tsx`, `en/b.ts` · ảnh `04-truoc` / `04-sau` (bản chép, Mini Test thêm tay) · tsc web sạch, `prEn` 394 đạt.
- 7 · Chờ PTA chọn (chưa sửa) · Panel Nhập điểm lớp FT ở 1440: khung 720, chỗ cho bảng 677 px, bảng cần 908 px. A: giữ 720, bóp cột (ô gõ ~48, HV 144, Kết quả 100). B (khuyến nghị): riêng panel này rộng 960 (`rong="viet"`).
- 24 · Đã đo, không sửa · Số trong `do-so-lieu.md`. Cần quyết: Tổng quan "Người quá hạn" có bỏ việc của chính Head cho khớp "Của GV" không (khuyến nghị giữ nguyên).
- 25 · Đã đo, không sửa · Nhập điểm rồi xoá thì "đã làm bài" không trả về, dời tuần vẫn giữ; hiện còn ghi ra được. 4 kỹ năng ở tuần chưa tới (3 lượt). Chi tiết và đề xuất sửa trong `do-so-lieu.md`.

Máy kiểm giao diện (`kiem.mjs --tu 1280 --bo 63,19`, 7 tệp web đã sửa, sau mục 1–14): có cảnh báo, không cảnh báo nào do dòng mới của đợt này (không dòng thêm nào chứa mẫu bị bắt). Chạy lại sau Nhóm 2 trước khi mở PR.
