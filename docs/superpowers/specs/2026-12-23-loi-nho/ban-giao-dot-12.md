# Bàn giao Đợt 12 · Dọn lỗi nhỏ

Nhánh `claude/dot-12-loi-nho-5634c3`. Kế hoạch: `ke-hoach-dot-12.md` cùng thư mục.

| # | Kết quả | Gốc và cách sửa | Tệp · phép kiểm |
|---|---|---|---|
| 1 | Đã sửa | Còn bàn giao mở thì quyền xem là "tới khi xong" (ngày giả 31/12/9999), màn in thẳng ngày đó. Hồ sơ trả `den: null`, dải bỏ phần "bạn xem tới …". | `profile.ts`, `StudentDetailPage.tsx`, `en/b.ts` · `prAuViecLopCu` N68 |
| 2 | Đã sửa | Thanh Trước · Sau gọi `/classes/:id/roster` của lớp ĐANG học dù người xem chỉ còn quyền lớp cũ (hoặc lớp sắp vào) → 403. Vào xem kiểu đó thì không dựng danh sách dự phòng; màn như cũ (trước đây lỗi nên cũng không hiện). Đo trên bản chép: trước 403, sau không còn lời gọi nào ≥ 400 ở cả ba tab. | `StudentDetailPage.tsx` · bấm thử |
