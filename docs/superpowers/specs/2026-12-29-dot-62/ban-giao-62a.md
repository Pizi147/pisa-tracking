# Bàn giao Đợt 62a · Tạm dừng, Quay lại học

Nhánh `claude/dot-62a-tam-dung`. Luật: N539 ① ⑨ ⑩ ⑪ ⑳, N273 c1, N276 (bị ① sửa), N128 ①, N198 ⑧.

## Bảng loại việc còn mở của HV lúc Tạm dừng

"Đóng" = đổi dữ liệu, id giữ ở nhật ký để Hoàn tác trả. "Mốc" = việc tính khi đọc, không có dòng để đóng: lọc theo lần quay lại, Hoàn tác Quay lại gỡ mốc thì hết lọc.

| Loại việc | Nơi giữ | Trước Đợt 62 | Sau Đợt 62 |
|---|---|---|---|
| Case, PA, Mini Test, Nhận Case, hẹn chuyển Case | `sos_cases`, `case_interventions`, `mini_test` | Vào Thùng rác, Quay lại học tự về | Đóng Case lý do `luu_tru`, hồ sơ vẫn đọc được |
| Tín hiệu chờ xác minh | `case_signals` | Đóng | Đóng |
| Chọn bước SOS, Phối hợp SOS, việc chính SOS | `sos_coordination_actions`, `viec_sos_cha` | Đóng, Quay lại học mở lại việc chọn | Đóng, không mở lại |
| Meeting (SOS, xử lý vi phạm) | `meeting_phan` | Đóng | Đóng |
| Trao đổi với PH | `viec_bao_ph` | Đóng | Đóng |
| Tình hình học tập, Trả lại vi phạm | `tinh_hinh_hoc_tap`, `vi_pham_tra_lai` | Đóng | Đóng |
| Lần xử lý chờ duyệt, đã duyệt chưa làm; việc giao Xử lý vi phạm | `discipline_measures`, `viec_xu_ly` | Đóng | Đóng |
| Vi phạm chưa xử lý | tính khi đọc | Mốc, hụt khi quay lại cùng ngày hoặc bằng Lộ trình mới | Mốc, đủ cả hai trường hợp |
| Bàn giao GVCN, Bàn giao môn theo quyết định chuyển lớp | tính khi đọc từ `lenh_chuyen_lop` | Ẩn, quay lại thì hiện | Mốc: quyết định ra trước lần quay lại không còn phiếu |
| Bàn giao đổi GV | `ban_giao_gv` (theo lớp) | HV ẩn, quay lại thì vào lại phiếu cũ | Mốc: phiếu tạo trước lần quay lại không tính HV này |
| Nhận thông tin Chuyển lớp (BPXL) | `viec_nhan_tin_dong` | Ẩn dòng của HV, quay lại thì hiện | Đóng dòng của HV, hết HV thì đóng việc |
| Việc chính các tuyến (HV mới, Lộ trình mới, Quay lại, Chuyển lớp, Kết luận FT) và việc con | `tasks`, `task_students` | Còn nguyên | Đóng khi không còn HV nào đang học; còn HV khác thì chỉ bỏ HV này |
| Việc giao tay và việc con | `tasks`, `task_students` | Việc gốc một HV: đóng; việc con, việc nhiều HV: còn nguyên | Như dòng trên |
| Thẻ chờ duyệt, xin ý kiến, đề nghị hạn | `yeu_cau_duyet` | Chỉ thẻ Ý thức đóng, thẻ của Case đi theo Thùng rác | Mọi thẻ đang chờ của HV đóng |
| Chốt ngày thi, Bước tiếp, Bổ sung hồ sơ, Xếp lịch MT đã giao người | `viec_chot_ngay_thi`, `viec_buoc_tiep`, `viec_bo_sung_ho_so`, `viec_xep_lich_mt` | Đóng | Đóng |
| Ô chấm Test | tính khi đọc | Mốc theo tuần quay lại | Như cũ |
| Ghi kết quả thi thật | `viec_thi_that` | Giữ (lời chủ SP) | Như cũ |
| MT chưa thi | `assessment_attempts` | Dời theo số tuần nghỉ (N198 ⑧) | Như cũ |
| Quyết định chuyển lớp đã chốt | `lenh_chuyen_lop` | Giữ, chạy lúc quay lại (N273 c1) | Như cũ, không sinh Bàn giao |
| Việc của chính lần Tạm dừng (tích "Tạo việc") | `tasks` tuyến `tam_dung` | Giữ | Như cũ |
| Khai bậc, hồ sơ thiếu, MT chưa xếp, kỳ vọng đầu ra | tính từ hồ sơ hiện tại | Hiện khi HV đang học và còn thiếu | Như cũ, xem "PTA cần biết" |
