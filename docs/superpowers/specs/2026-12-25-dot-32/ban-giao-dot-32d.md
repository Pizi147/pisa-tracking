# Bàn giao · Đợt 32d: GV cũ luôn có tin khi đổi GV của lớp (N464)

Nhánh `claude/dot-32d-tin-gv-cu`. Chỉ máy chủ và chữ: không đổi giao diện, quyền, migrate.

## Đã làm
- `phanCongGv.ts` `dongBoTinThoi`: mỗi (GV cũ, lớp, ngày hiệu lực) một tin. Gọi ở Lưu, Đổi mốc, Huỷ lịch, Hoàn tác; không gọi lúc lịch tới hạn được áp.
- Chữ: "Bạn thôi {lớp} · {ô}" (đổi ngay), "Sắp thôi {lớp} · {ô} từ {tuần}" (hẹn tuần), dòng phụ "GV mới: {tên}".
- Ô đã có việc Bàn giao giao cho chính GV cũ: không gửi thêm. Lớp không có HV nào phải góp ý thì việc đó không hiện và không có tin việc, nên vẫn gửi tin thôi.
- Bấm tin mở Hồ sơ lớp khi còn quyền xem; hết quyền thì tin không có đường dẫn.
- `cauTin.ts`, `chuong.ts`: khai báo loại tin `thoi_day` để chuông hiện dòng phụ. Tiếng Anh: `shared/i18n/en/dot32d.ts`.
- Phép kiểm: `prDot32d.tests.ts`, D32d-1 đến D32d-13.

## [XM]
1. Tin ở nhóm để biết: không nằm trong "Của bạn", không bật hộp ở góc màn.
2. Lịch hẹn đã lưu trước khi có bản này: GV cũ không có tin khi lịch tới hạn được áp.
3. A → B → A trong ngày: A hết tin, B vẫn có tin "Bạn thôi".
4. Quá hạn xem lại lớp thì tin cũ không còn mở được lớp.
5. GV tự hẹn nhường ô, sau đó Head đổi mốc: GV đó vẫn không có tin.

## Để bấm thử cuối
1. Head: đổi GV một ô của lớp, bỏ ô "Tạo việc bàn giao". Vào bằng GV cũ: chuông có "Bạn thôi {lớp} · {ô}", dòng phụ GV mới, bấm mở được Hồ sơ lớp.
2. Head: đổi như trên nhưng giữ ô tích. GV cũ chỉ có tin việc Bàn giao.
3. Head: hẹn đổi từ tuần sau rồi huỷ lịch. Tin "Sắp thôi" chưa đọc biến mất.
4. Head: đổi ô duy nhất của một GV thành Chưa có. GV đó có tin, bấm không ra màn báo lỗi quyền.
