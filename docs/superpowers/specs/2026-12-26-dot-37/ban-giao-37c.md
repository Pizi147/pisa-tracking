# Bàn giao Đợt 37c · Lưu xong Hoàn tác được (N489)

Nhánh `claude/dot-37c-luu-co-hoan-tac`. Không đổi bố cục, không migrate, không đường API mới, không chữ mới (nên không có `en/dot37c.ts`).

## Đã làm
- **Việc 3, Gia hạn / Bỏ gia hạn sau thi:** toast có Hoàn tác. `PUT /cycles/:id/han-sau-thi` trả thêm `dao`; gửi `{ hoanTac: dao }` thì trả lại hạn, giờ, lý do, số lần, hạn đặt tay, dòng lịch sử. Có người gia hạn tiếp, hoặc Sửa hạn ở Công việc sau đó: 409, không đè. Nhật ký ghi cả hai lượt.
- **Việc 4, S Ex:** Thêm và Lưu có Hoàn tác, chỉ gửi lại ô vừa đổi. Máy tự dời tuần theo điểm thì người sửa được lịch được trả cả tuần cũ.
- **Việc 5, tài khoản và hồ sơ cá nhân:** Hoàn tác chỉ gửi lại ô đã đổi. Hồ sơ cá nhân giữ chữ đang gõ thêm.
- **Việc 6, chuông:** bấm toast không còn tính là bấm ra ngoài, ở mọi hộp dùng `useBamNgoai`.

## Biết mà không sửa
- S Ex: sau Hoàn tác, người chấm là người vừa bấm (máy chủ ghi theo lượt sửa cuối).
- S Ex: GV không sửa được lịch, nhập điểm sớm làm máy dời tuần; Hoàn tác trả điểm, nhận xét, tuần vẫn ở tuần này.
- S Ex, tài khoản, hồ sơ: gửi lại giá trị cũ nên nếu người khác vừa sửa **đúng ô đó** trong 10 giây thì bị ghi đè (máy chủ không so bản; kế hoạch bảo không sửa máy chủ). Ô khác không ảnh hưởng.
- Đổi email đăng nhập rồi Hoàn tác thì gửi kèm danh sách email khác lúc mở, theo kế hoạch.

## [XM]
- `server/src/platform/ghiDao.ts` không có trong danh sách tệp của 37c nhưng phải thêm một tên bảng (`viec_han_gio`) vào `ID_TU_DO`: bảng không có cột id, SQLite cấp lại số dòng vừa xoá cho giờ của việc khác, nên Hoàn tác Bỏ gia hạn bị từ chối oan. Các luồng khác có chụp bảng này cũng theo cách mới; check đủ đạt.
- Hoàn tác Gia hạn không giới hạn 15 phút ở máy chủ (kế hoạch chỉ nêu hạn này cho 37a); nút trên màn vẫn chỉ hiện 10 giây.

## Số đo
`PUT /cycles/:id/han-sau-thi`: 12 → 26 câu (trần 36, phép D37c-4). S Ex, tài khoản, hồ sơ, chuông: 0 câu thêm lúc lưu.

## Đã kiểm
- `prDot37c` 7 phép; chạy lại `prOv13q`, `prSvSExpert`, `sexHang`, `prQtTk`, `prDot22a`, `prEn`: đạt.
- `npm run check` sau khi gộp `origin/main` (`f5849524a`): CHECK ĐẠT, EXIT 0. Bước sqld bỏ qua vì máy cloud không có sqld.
- Mở app dữ liệu mẫu 1440, bấm Lưu rồi Hoàn tác ở cả năm chỗ: về đúng như cũ.

## Để bấm thử cuối
1. TVV: Chọn bước tiếp › ngày hạn › Lưu › Hoàn tác; Bỏ gia hạn › Hoàn tác (có giờ, có lý do).
2. Head: Kế hoạch Test › + S Ex › Hoàn tác; sửa ngày và điểm › Hoàn tác. GV Speaking: chấm S Ex › Hoàn tác.
3. Quản trị: Tài khoản › ⋯ › Sửa thông tin, đổi email › Hoàn tác › người đó đăng nhập bằng email cũ.
4. Hồ sơ cá nhân: Lưu, gõ tiếp ô khác, Hoàn tác: chữ đang gõ còn.
5. Chuông › Đã xem hết › Hoàn tác: hộp còn mở, tin trở lại; bấm ra nền thì hộp đóng.
