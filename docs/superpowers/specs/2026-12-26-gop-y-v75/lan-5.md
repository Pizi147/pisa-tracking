# Góp ý khung v75, lượt 5 (N497, 26/12)

Lời chủ SP và mô tả ảnh: `plan.md` N497. Khung đã sửa xong; phần dưới là điều phiên code phải mang theo.

## 1 · Chữ đè cột ở Danh sách Học Viên
- **Nguyên nhân (khung):** bề ngang cột tính một lần lúc mở. Khung mở khi còn hẹp thì phần dư ra số âm, cột Đầu vào, Target, Dự kiến thi co về 0, kéo rộng cũng không tính lại.
- **Luật khi code, mọi bảng:** cột không bao giờ hẹp hơn chữ của nó; dùng CSS (`minmax`, `min-width`), không đo bằng JS một lần. Hẹp quá thì kéo ngang trong khung, không đè.
- **Phép kiểm:** `node thiet-ke/v75/de-cot.mjs <tệp html> [số mục]` cho khung. Lúc code viết phép kiểm cùng cách cho bảng Danh sách, Hồ sơ Lớp, Test: 1280, 1440, 1920, và mở lúc hẹp rồi kéo rộng.

## 2 · Sắp chuyển
Khung riêng có viền, nền xanh lớp học (`--lop-n`, viền `--lop`), tách khỏi bảng HV; "n chờ bàn giao" ở mép phải. Đây là ngoại lệ có chủ ý của Luật PHÂN TẦNG T1: chỉ dải này được nền thứ tư.

## 3 · Tiến độ trên lớp (phiếu 42d)
- **Chọn tuần:** đúng thanh của trang Test (‹ tuần và khoảng ngày › Tuần này, bấm ra lịch tuần).
- **Kỹ năng:** cả ô là một nút, gồm cả dòng tên GV.
- **Hàng Học đến đâu:** ô có viền, "+ Bài" cùng hàng, không nằm trong đầu bảng (K4).
- **Cột:** ô tích 44 · Học viên 188 · mỗi bài 124 (từ 3 bài: 104) · Bài riêng 104, có bài thì 208 · Nhận xét phần còn lại. "Đã lưu · Hoàn tác" nằm trong ô Nhận xét, không cột riêng.
- **Gõ điểm:**
  - Bấm vào ô là chọn cả số, kể cả khi đang đứng ở ô đó.
  - Đọc được `7,5` · `7/10` · `7.` · band `65` = 6.5, `6` = 6.0. `-` = không làm bài. Chữ không gõ được.
  - Vượt thang hoặc band lẻ: ô đỏ, giữ số vừa gõ, chưa lưu, Enter không rời ô. Esc trả số cũ. Không tự đoán.
  - Enter, ↑ ↓ sang HV kế; ← → sang bài bên cạnh.
  - Nút "–" (không làm) chỉ hiện khi con trỏ đã ở trong ô.
- **Ghi chung:** hàng Cả lớp chỉ điền ô trống, rồi có nút "Ghi đè n HV đã có". Đã tích HV mà gõ điểm thì ghi cho đúng các HV đó, kể cả HV đã có điểm. Nhận xét luôn chỉ điền ô trống, muốn đè thì bấm nút. Mọi lần có Hoàn tác, trả về đúng số trước đó.
