# Bàn giao PR-82 · việc đã giao, theo dõi thêm bất kì ai (N287)

Nhánh `claude/pr82-viec-da-giao-775bdf`, gốc `8785347f1`. Kế hoạch: `plan-pr82-viec-da-giao-them-bat-ki-ai.md` (thư mục gốc, 7 Task).

## Tiến độ
- Task 1, 2, 3: xong, đã commit. Task 4 đang làm; 5 → 7 chưa.

## Lệch kế hoạch
- `giuChinh` (giaoViec.ts) vẫn xét chi nhánh qua `hoatDongO`: đây là người giữ việc CHÍNH, không phải người được giao của chính việc đó. Cần bấm thử: người ngoài chi nhánh được giao việc chính Chuyển lớp / Đổi GV có mở được việc con không.
- Chốt lộ trình: danh sách ở Công việc chỉ liệt kê lớp mà người xem có quyền chốt, nên người được giao không có quyền chốt không thấy việc. `mywork.ts` thêm lớp được giao vào danh sách; quyền chốt ở đường ghi giữ nguyên.
- `da_thuc_hien`: N278 ② đã bỏ khỏi Công việc, phép kiểm N287-17 chỉ kiểm giao + mở panel.
- Head tutor có Công việc nên phải sửa thêm: `mywork.ts` (`viecCuaNguoi` dùng nhóm việc TVV cho mọi vai không có `work.view`; ai có vai mà chưa có việc thì thấy trang Công việc trống bình thường, không còn câu "Bạn chưa được cấp phạm vi nào", để mở được Đang theo dõi) và kỳ vọng ở `prTu`, `prChu`, `prGvChuaLop`, `prHd`. Lý do là menu Head tutor, không phải quyền chi nhánh.
- `heViec.ts`: bỏ trường `cn` (không còn nơi dùng).
- `conVaiO` (tuyen.ts): người đã chuyển chi nhánh nhưng từng giữ một bước vẫn ĐỌC được tuyến đó. Nêu ở `/security-review`.
- `prGvChuaLop` còn phép "không nằm trong ô Giao việc" cho Head tutor: đổi ở Task 5.
