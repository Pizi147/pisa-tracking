# Bàn giao PR-82 · việc đã giao, theo dõi thêm bất kì ai (N287)

Nhánh `claude/pr82-viec-da-giao-775bdf`, gốc `8785347f1`. Kế hoạch: `plan-pr82-viec-da-giao-them-bat-ki-ai.md` (thư mục gốc, 7 Task).

## Tiến độ
- Task 1 (giao / theo dõi không xét chi nhánh): code xong.
- Task 2 → 7: chưa.

## Lệch kế hoạch
- `giuChinh` (giaoViec.ts) vẫn xét chi nhánh qua `hoatDongO`: đây là người giữ việc CHÍNH, không phải người được giao của chính việc đó. Cần bấm thử: người ngoài chi nhánh được giao việc chính Chuyển lớp / Đổi GV có mở được việc con không.
- Chốt lộ trình: danh sách ở Công việc chỉ liệt kê lớp mà người xem có quyền chốt, nên người được giao không có quyền chốt không thấy việc. `mywork.ts` thêm lớp được giao vào danh sách; quyền chốt ở đường ghi giữ nguyên.
- `da_thuc_hien`: N278 ② đã bỏ khỏi Công việc, phép kiểm N287-17 chỉ kiểm giao + mở panel.
- N287-2 và N287-4 còn hỏng ở "thấy ở Đang theo dõi" tới khi xong Task 3 (đúng kế hoạch).
