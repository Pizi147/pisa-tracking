# Đợt 79 · Sửa lỗi sau lượt bấm thử chung (N399), 01/01/2027

Bấm thử ba nhóm vai trên bản chép 25/12 đã migrate, 44 tình huống, các đợt 74 đến 78, chừa lưới chấm. Luồng chính chạy hết, không mất chữ đang gõ ở Công việc.

| Phần | Việc | Ai làm | Nhánh |
|---|---|---|---|
| 79a | Công việc, SOS, meeting: Hoàn tác giữ ngày thật, rút tin "đã xong", Nhắc việc phân biệt dòng, thanh "Bạn cần làm" | phiên 78c, Opus | `claude/dot-79a-sua-cong-viec` |
| 79b | Điểm, Hồ sơ, Báo cáo: mất chữ ở Sửa thông tin, RP vàng, chữ đè / cắt, sót quy ước | phiên 78d, Sonnet | `claude/dot-79b-sua-ho-so` |
| 79c | Chuyển lớp, đổi người, dán Excel: ô tên gộp, một tin cho cả lần xoá, Hoàn tác rút tin và quyền xem, phiếu bàn giao không trắng | trợ lý của PTA, Opus | `claude/dot-79c-sua-chuyen-nguoi` |

**XONG, vào main 01/01/2027 (#3737, `ace92f504`), 12.089 phép, không migrate, chưa deploy.** PTA rà hai lượt, sửa thêm hai lỗi: cột giới tính, trường không tiêu đề bị ghép vào tên HV; tin gom của Head mất câu "Lớp … thiếu GV". Bàn giao: `ban-giao-79a.md`, `-79b.md`, `-79c.md`, mỗi tệp có mục để bấm thử.

Báo cáo PH quá hạn không tính vào Nợ quá hạn ở Quản trị: đúng N234 (chủ SP 24/12), không sửa. Bài học: trước khi giao sửa "số đếm sai", đọc hết cả dòng luật ở 1.6, kể cả phần làm rõ ở cuối.

Việc nhỏ để sau: chữ "SOS n" còn ở `congViec/*`, `worklist/giaoViec.ts`, tệp Excel, vài câu văn (`ban-giao-79b.md`).

## Chờ chủ SP quyết (gửi một lần, kèm khuyến nghị)

1. Số trên nút Nhắc việc và ở menu đếm khác nhau. Khuyên: cùng cách của menu (N148), Chờ duyệt để số riêng.
2. Tick một việc SOS mà số giảm hai (việc chính, việc con). Khuyên: chỉ đếm việc con của mình.
3. CVXL bấm xong Xếp lịch meeting khi chưa có ngày giờ. Khuyên: vẫn cho xong, hỏi ngay ô ngày giờ.
4. Tick ở hồ sơ HV thì số ở menu đứng yên khoảng một phút. Khuyên: đổi ngay.
5. Báo cáo PH viết chữ mà chưa chọn mức: tính đủ nhưng vẫn ghi "Thiếu mức".
6. Bấm nhầm Mở lại thì hạn thành hôm nay + 3 ngày, mất dấu trễ. Khuyên: giữ hạn cũ.
7. "Xem thêm" mỗi lần 10 dòng khi có vài trăm việc. Khuyên: từ lần hai mở 50.
8. GVCN mới có dòng SOS đỏ vì bước của người cũ. Khuyên: ghi "Chờ {tên}".
9. "Đạt từ": ghi mức ở Thông tin lớp; báo trước "sẽ thêm n HV SOS" khi đổi.
10. Số quá hạn của một GV: Tổng quan 28, trang giáo viên 32, Bảng vận hành 57. Gốc: hai cách đếm (Công việc gộp PA cùng lớp, cùng kỹ năng thành một việc; sổ nghĩa vụ đếm từng PA, từng bài chấm), cộng khớp đến từng việc. Khuyên: giữ cả hai, ghi rõ đơn vị ("việc" và "PA, bài").
11. GVCN bấm số Target: hộp nhỏ số mới + lý do; ghi "chờ duyệt 6.0" cạnh số.
12. Phân tích SOS thêm số Đạt.
13. Vi phạm mới tự vào lần xử lý đã duyệt. Khuyên: mở lần mới.
14. Một lần xử lý ba tên ("Chỉ nhắc nhở", "Không nâng bậc VP", "RP 1.1"). Khuyên: một tên.
15. Dán "+ Học viên" thêm cột SĐT HV.
16. Tin GVCN mới nhận lớp ghi thêm phiếu bàn giao phải viết và hạn.
17. GVCN lớp mới mở việc Chuyển lớp thấy Tuyến thiếu bước (không có quyền xem lớp cũ). Khuyên: cho xem bản rút gọn như N566: tên bước, người, ngày; là nới quyền.
18. TVV cũ gõ tên vẫn tìm ra HV từng học một lớp ở chi nhánh mình. Khuyên: giữ, để tìm lại được HV đã nghỉ.
