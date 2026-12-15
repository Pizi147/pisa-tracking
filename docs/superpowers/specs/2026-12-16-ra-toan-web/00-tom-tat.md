# Rà toàn web 16/12 — tóm tắt cho chủ SP

16 agent rà bản main trên bản chép DB thật (ngày nghiệp vụ 15/12), mọi vai, 11 khu trang + 5 luồng. Chi tiết: `01-loi.md` · `02-ke-hoach-sua.md` (26 PR) · `03-nang-cap.md`.

**Số lỗi:** 254 mục → gộp trùng còn 210 + 6 đã biết. **P0 1 · P1 13 · P2 69 · P3 127.** Mọi P0 / P1 đã bấm lại xác nhận; phần lớn P3 chưa bấm lại (ghi rõ ở cột xác minh).

**Lỗi nặng nhất**
1. P0 · K4-01 — Thêm HV: cảnh báo trùng lộ tên + email + lớp của HV chi nhánh khác cho TVV / GV / CX.
2. K3-01..03 — Việc tay: người giao không duyệt được đề nghị hạn; sửa hạn tay không đóng đề nghị; link chuông báo nhầm "đã xong".
3. B1-01 — Số "Chờ bạn duyệt" lệch giữa chuông, Tổng quan và trang (Head nhiều chi nhánh).
4. K1-01 — Ô "HV SOS cần chú ý" lệch khối Tình hình SOS trên cùng trang Tổng quan (lớp thường).
5. K4-10 — Máy chủ vẫn cho thêm HV vào lớp đã kết thúc.
6. B4-02 — Hoàn tác lô Tạm dừng huỷ luôn Tạm dừng do người khác đặt.
7. B3-01, B3-02 — Đổi GV rồi đổi lại trong ngày: Nhận Case trỏ GV trung gian; hộp Lưu phân công còn nói luật cũ N79.
8. K5-05, K5-12 — Lịch Test: ô vắng "-" vẫn tính quá hạn chấm; 63/70 lớp FT kẹt "MT1 đang làm bài".
9. B2-01, B2-02 — Sau thi: một việc hai hạn (Công việc ≠ hồ sơ); Huỷ quyết định Cuối khoá để trống lý do thì nút không chạy.
10. K9-01 — GV chưa có lớp vẫn bị giao việc nhưng không có trang Công việc để làm.

**5 nâng cấp đáng làm** (đề xuất, chưa duyệt)
1. Một nguồn đếm cho Chờ duyệt, SOS, "việc của tôi" — hết cảnh số mỗi nơi một kiểu.
2. Một mẫu chung cho thao tác lô + so-và-đổi: Hoàn tác đúng đối tượng, không ghi đè im lặng.
3. Đổi mốc / khai giảng: tự tạo bài còn thiếu, HV lớp mới dời theo, báo hậu quả ngay dưới ô.
4. Phép kiểm ma trận quyền tự động + lọc liên hệ PH ở máy chủ (không chỉ ẩn ở web).
5. Không để em kẹt sau thi: Bước tiếp không ẩn sau 30 ngày; hạn bước sau tự dời khi bước trước trễ.

**Chưa phủ:** hàm đêm (lặp việc, tin sáng, tự chốt 5 / 3 ngày, lệnh chuyển lớp tới hạn) vì không đổi ngày nghiệp vụ · bản build / Netlify (nén, request trùng mới đo trên dev) · thao tác ghi thật trên dữ liệu chung (duyệt, chốt Cuối khoá, Meeting, PA lô) · đối chiếu Rulebook + bộ câu hỏi logic · vài người nhiều vai (user 1, 23, 33), 375 / nền sáng một số vai · ảnh cặp so mockup · tải tệp, phiên / cookie.

**Chủ SP cần quyết** (→ khuyến nghị)
1. K1-02 "GV quá hạn" đang đếm cả TVV / BPXL / Admin → đổi tên "Người quá hạn" + nhãn vai.
2. K10-10 Bước tiếp quá hạn > 30 ngày biến khỏi Công việc → miễn ẩn như N90.
3. K5-05 Đổi mốc lớp thường: ô vắng "-" có đặt lại không → có (N38: dời = reset).
4. K6-04 TVV bỏ thẳng Trao đổi PH của SOS (PTA từng cho) → qua Đề nghị bỏ (N179 ①), chỉ với nội dung nguồn SOS.
5. B5-04 SOS3 thiếu bước TVV trao đổi PH (cấu hình 15/11 bỏ `talk_family`) → bật lại bằng cấu hình, sửa chữ việc.
6. K3-08 Việc tự giao: GĐCN tự vào theo dõi → không (L-VT3). K3-11 người giao TVV có "Dừng việc" → có.
7. B1-19 Xoá hết vi phạm của lần đã duyệt → huỷ lần như N125 ②. B1-03 CX duyệt "sửa khai bậc"? → có, hiện thẻ cho CX.
8. K7-03 "Toàn bộ" nhỏ hơn tháng → ghi "Toàn bộ · đến W3 DEC". K4-04 cột lưới Thêm HV → giữ bề rộng 08/12, thêm chữ khi rê.
9. K8-06 Tên tutor gõ tay trùng đúng một người → tự nối khi ghi buổi, vẫn Hoàn tác được.

**Đề nghị chạy:** đợt 1 song song PR-01 (P0), PR-03, PR-06, PR-08, PR-09, PR-12, PR-13; tối đa 3 check một lúc.

**Chủ SP chốt 17/12 (plan.md N237):** theo khuyến nghị cả 9 câu, trừ: câu 7 — CX KHÔNG duyệt "sửa khai bậc" · câu 8 K7-03 — chờ chốt (chủ SP hỏi lý do) · câu 9 — không làm. Nâng cấp mục A duyệt hết trừ A2 (Netlify đã nén br) và A6. Phân về PR: `02-ke-hoach-sua.md` mục "Chủ SP chốt 17/12".
