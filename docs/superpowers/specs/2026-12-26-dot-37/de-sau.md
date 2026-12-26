# Đợt 37 · Ý thật nhưng để sau, ý chưa kiểm được (rà mã 26/12)

> **Rà lại 26/12 chiều:** mọi ý còn thật đã có chỗ, ở `../2026-12-26-dot-52/ke-hoach.md` (gồm danh sách ý nào vào phiếu nào). Các câu chờ chủ SP dưới đây đã trả lời ở N499.

Đã soát ghi chép "biết mà chưa làm" của PTA: khoảng 34 ý đã hết, bốn phần đưa vào `ke-hoach.md`, còn lại như dưới. Danh sách này thay các ý nhỏ cũ ở `docs/pta/trang-thai.md` "Việc để sau" và `ban-giao-pta.md` "Biết mà chưa làm" khi hai bên nói khác nhau.

**Làm cùng khung v75:** "Bỏ theo dõi" không có Hoàn tác · Tổng quan Head bấm tên TVV ra "Không tìm thấy giáo viên này" · `PanelTheoDoiBc` cắt cột · sửa PA kèm Điều chỉnh / Thay PA không có Hoàn tác · dải "Quá hạn" của GV Speaking đếm mọi lớp · câu cảnh báo vắng không có tiếng Anh · khối thừa `OBaoPh`, `BaoPhDu`.

**Đợt 34 đã vào main (#3515, 26/12):** ba ý chờ nó, hai lỗi nhẹ ở `cases/owner.ts:755` và ba câu trợ giúp sai làm ở **Đợt 38**, `../2026-12-26-dot-38/`.

**Chờ Đợt 35 vào main:** chuông Khẩn của Case đã xoá bấm ra "Không tìm thấy việc" · tab Cuối khoá của TVV có ô tích mà không có nút.

**Chờ Đợt 36 vào main:** ba ý, nay ở **Đợt 46**, `../2026-12-26-dot-46/ke-hoach.md`.

**Chưa kiểm được bằng đọc mã, soi khi bấm thử cuối:** Dán Excel năm 2 số · Hoàn tác đổi người Vận hành giữ tin đã đọc · link cũ "Không tìm thấy việc" · Quá hạn xem lại lớp · Admin mở link việc chính · tìm tên HV ở dòng Chuyển lớp của BPXL · mô tả vi phạm máy tự ghi · tự bỏ theo dõi rồi Hoàn tác báo 400 · Hoàn tác "Bỏ vắng" môn đã huỷ · `followups/hoan-tac` khoảng 60 câu · Báo cáo họp đã nộp không về nháp.
- Quay lại học về lớp cũ mà quyết định **Bảo lưu / Dừng học** đã tới tuần: chưa có bản ghi đảo như quyết định chuyển lớp (37a ý 2). Mới đọc mã, chưa dựng ca; làm cùng đợt sau có đụng `students/trangThaiHv.ts`.

**Đợt 45 (26/12) đã dựng lại 14 ý "chưa kiểm được" và "chờ Đợt 35":** 10 ý sai thật đã sửa, 4 ý đúng (Hoàn tác đổi người Vận hành, Quá hạn xem lại lớp cũ, BPXL tìm tên HV, sửa báo cáo họp). Bốn câu còn lại chờ chủ SP: HV quay lại học mà quyết định Bảo lưu / Dừng học đã tới tuần thì có bỏ quyết định đó không · người chỉ theo dõi việc Vận hành có tự bỏ được không (N58 nói được, mã chặn) · tin "Bạn thôi {lớp}" sau 30 ngày bấm ra 403 · tin nhập điểm cũ của lớp đã kết thúc còn 1 HV trống không mở được.

**Thêm từ 35c và 36c (26/12), chờ chủ SP:** HV quay lại học thì hạn Thêm PA của Case chưa có PA có tính lại không (khuyên có) · chi nhánh chưa có TVV nào để gán thì Head vẫn ghi được Kết quả báo PH, để việc không kẹt (36c đã làm vậy, khuyên giữ).

**Còn từ Đợt 46 (nhỏ, gom đợt sau):** HV chưa có TVV mà hồ sơ HV vẫn hiện nút "Ghi kết quả" cho Head (`DongYtHv.tsx`), hộp GVCN chọn bước SOS còn ghi tên Head (`chonBuocSos.ts:63`), trái N487 ⑥ · HV đổi lớp cùng chi nhánh: dòng "Xếp lịch MTn" ghi lớp của MT cũ · dọn phần giao diện không ai gọi trong `PhoiHopSosSection.tsx` và đường `POST /attempts/:id/phoi-hop-sos`.
