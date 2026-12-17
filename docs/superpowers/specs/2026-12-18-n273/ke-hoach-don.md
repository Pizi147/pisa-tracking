# Đợt dọn sau N273 (chủ SP 17/12: "còn gì phải làm thì lên plan rồi làm đi")

Nguồn: Việc để sau 17/12 + 18/12 (`grep -n "Việc để sau (1[78]/12" plan.md`), `khop-khac-pr5[5-9].md`, `khop-khac-pr60.md`. Bấm thử mức ② GỌN (tự bấm, ảnh 1440, không agent). 3 PR song song, KHÔNG trùng tệp; đêm nên 3 check được (K20).
Để sau, KHÔNG làm đợt này: lỗi "0 bài" Test › Quá hạn chấm (chủ SP: chưa vội) · d1 1242 câu SQL (cần log máy thật) · `/my-work` GV 30 N+1 → đợt tốc độ.

## PR-61 · Danh sách Công việc (web `modules/worklist/*`, `modules/congViec` phần danh sách / tab; máy chủ `mywork*`)
1. Số tab nhảy khi mở panel ở Đã hoàn thành / Của tôi: lượt tải `/my-work?nguoi=tat-ca&cuaToi=0` thiếu chi nhánh.
2. Dòng Chuyển lớp / bàn giao đã xong thiếu tên HV.
3. Câu "Không có việc quản lý nào của bạn" hiện ở Của GV / Tất cả → câu đúng theo góc đang xem.
4. Đổi góc nhìn bị đưa về Tổng quan → ở lại trang đang xem. "Chi nhánh" lặp ở 1280.
5. Không còn tab việc: tab giữ lại theo vai đang nhìn (TVV không thấy "Chấm bài") — PTA chọn theo đề xuất session.
6. Đang theo dõi › Vận hành (TVV): việc tay đã xong vẫn trong nhóm đang làm.
7. Lọc Đã hoàn thành mà số tab vẫn đếm việc chưa xong → số tab theo bộ lọc đang chọn (K3).
8. Panel cũ không gửi `phienBan` (`MgmtTasksPage.tsx:194`) → gửi, chống ghi đè (K17 chống mất dữ liệu).

## PR-62 · Panel việc + Case / PA (web `congViec/PanelViec*.tsx`, `dauPanelViec.tsx`, ô chọn người, `modules/case*`)
1. Việc đã xong vẫn hiện Hạn đỏ ⚠ → xong thì hạn thường (K8: một dòng trạng thái).
2. `PanelViec.tsx` "còn n/N" tụt khi Thêm PA (cùng lỗi PR-60 đã sửa ở `CaseLo`).
3. Esc ở ô chọn người tự chọn người duy nhất đang khớp → Esc chỉ đóng.
4. Chip tên người xuống dòng (K9).
5. PR-55: "✓ Đã thêm PA · Hoàn tác" ra ngoài tầm nhìn → giữ trong tầm nhìn; nhóm "PA đang chạy" lệch hạn / người với đầu panel; nút "Thay PA" trùng tên một lựa chọn trong form.

## PR-63 · Máy chủ: hạn và việc khi lớp / HV đổi (server `worklist`, `yThuc`, `baoCaoPh`, chuông)
1. Hạn việc Kết quả họp: một chỗ code 14 ngày, cấu hình Hạn mặc định 5 ngày → một nguồn = Hạn mặc định (tra luật 1.6 trước, K1).
2. Lớp kết thúc → việc Ý thức mất, phụ trách nhảy về Head (PR-54).
3. Đợt Báo cáo PH mở trước ngày kết thúc hiện "0/0 HV".
4. Tin thu hồi gửi người lập còn tin khôi phục gửi GVCN hiện tại → cùng người; GVCN tự khôi phục thì Head không được báo → báo.

## PR-64 · Việc tay (sau khi chủ SP trả lời; server việc tay + panel phần Khẩn / theo dõi)
Đề xuất PTA (làm theo, trừ khi chủ SP bác): Khẩn ở việc con cho người giữ việc chính · Xoá việc báo người nhận · tin quá hạn gộp vào việc chính · GĐCN tự thành người theo dõi khi Head giao · việc dừng từ trước một dòng "Đã dừng (cũ) · Mở lại". Chủ SP chốt 17/12: chuyển việc chính KHÔNG chuyển việc con (việc chính và việc con riêng biệt, giữ người cũ) · việc con tạo mới hạn mặc định = hạn việc chính · người chỉ theo dõi KHÔNG bấm Hoàn thành · a8 GVCN KHÔNG Xác nhận Case kỹ năng GV khác (chỉ GV kỹ năng đó). Giao sau khi PR-62 merge (cùng tệp panel việc).
Thêm 2 lỗi trái K5 (khop-khac-pr62, mục Cần thiết; PTA giao 18/12): Hoàn tác kết quả PA làm mất chữ vừa ghi → chữ thành nháp của PA, mở lại form thấy ngay · Hoàn thành Case không có Hoàn tác → "✓ Đã hoàn thành Case · Hoàn tác" ở Kết luận (cả khi ghi kết quả cuối + hoàn thành Case cùng lần bấm — thay lời 13/11 "không Hoàn tác ở form").
