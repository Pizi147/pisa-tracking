# Đợt 67: bốn câu sau bấm thử Đợt 65 (N563 đến N566)

Chủ SP duyệt 30/12 "Theo khuyến nghị". Hai phần, hai phiên, không chung tệp. PTA ghép, kiểm đầy đủ một lần, một PR.

## 67a · Số Checkpoint theo HV (N564) · Opus bản mới nhất, high · phương án B Sonnet, high
**Hiện nay.** `assessment_attempts.attempt_no` vừa là số của HV (duy nhất theo lộ trình) vừa là lượt của lớp (cột "Checkpoint n" ở Kế hoạch Test, Điểm theo lớp; `luotCheckpointLop`, `sinhCheckpointKeTiep`, `taoCheckpointTay`, `theoLopMoiKhiChuyen` ở `server/src/normal/regular.ts` đều khớp theo số này). HV đã thi Checkpoint 3 ở lớp cũ, lớp mới đang lượt 1: lượt mới thành Checkpoint 1 (đi lùi), hoặc báo "Đã thi Checkpoint 1 ở lớp cũ" và không xếp được.

**Làm.**
1. Tách hai ý: `attempt_no` là số của HV; thêm một cột trống cho lượt của lớp (đề xuất `luot_lop`, NULL = bằng `attempt_no`), migrate chỉ thêm cột, không sửa dòng nào.
2. Số của HV cho lượt mới = số lớn hơn giữa lượt của lớp và số lớn nhất HV đang có (không tính lượt huỷ) cộng 1. Số đó đang là lượt huỷ thì mở lại lượt ấy theo đường sẵn có.
3. Mọi nơi khớp theo LỚP dùng lượt của lớp; mọi nơi gọi tên cho một HV dùng số của HV. Dò hết các tệp có `checkpoint` và ghi bảng "nơi đọc | theo lớp hay theo HV" vào bàn giao.
4. Màn theo lớp giữ nguyên cột. Ô của HV khác số thì ghi số của HV bằng chữ phụ theo mẫu sẵn có trong ô, không thêm cột, không thêm chú thích.
5. Chuyển lớp khi còn lượt chưa thi (N562): dời chính lượt đó theo lịch lớp mới, giữ số của HV; lớp mới không có lượt sắp tới thì huỷ; Hoàn tác trả đủ cả lượt của lớp.
6. Bật Tự xếp Checkpoint (N557): HV chuyển tới vẫn theo lịch lớp, không bị bỏ qua, không bị xếp hai lượt cùng tuần.

**Đầu ra:** HV chuyển lớp luôn xếp được Checkpoint, số ở hồ sơ chỉ tăng.
**Phép kiểm:** `prDot67a.tests.ts`, đỏ trước. Đủ ca: đã thi 3 sang lớp lượt 1; đã thi 1 sang lớp lượt 1 (nay bị chặn); chưa thi 2 sang lớp lượt 5; HV mới; xếp cả lớp; bật tự xếp; Hoàn tác chuyển lớp; chuyển đi rồi về lớp cũ.
**Kiểm trên bản chép thật (K22):** trước và sau migrate, mọi lượt cũ giữ tên cũ ở mọi màn.
**Tốc độ + compute:** không thêm câu đọc; cột mới lấy cùng câu đang có.

## 67b · Tin và quyền xem (N563, N565, N566) · Opus bản mới nhất, high · phương án B Sonnet, high
1. **N563** (`server/src/classes/lienPhongBan.ts` và nơi chuyển ngay gọi): gửi BPXL một tin khi làm ngay. Mẫu chữ theo tin chuyển lớp đang có. Bấm mở hồ sơ HV hoặc lớp mới, nơi BPXL xem được. Hoàn tác thì gỡ tin chưa đọc. Hộp báo trước N367: thêm dòng cho đúng với điều sẽ xảy ra, nếu hộp đang liệt kê người nhận tin.
2. **N565** (`server/src/platform/xoaTaiKhoan.ts`, `viecKhiXoa.ts`): Head của lớp vừa thiếu GVCN, GV môn luôn có tin, gộp với tin "n việc chưa có người" đang có, ghi tên GV đã nghỉ. Head nhiều chi nhánh chỉ thấy lớp mình phụ trách.
3. **N566** (cổng `/api/tuyen` loại Chuyển lớp): người giữ việc con "Nhận thông tin" của lần chuyển đó đọc được tiến trình. Máy chủ chỉ trả tên bước, người, hạn, trạng thái; không trả nội dung bước khác. Có phép kiểm chặn: GVCN lớp khác, GV bộ môn, người giữ việc của lần chuyển khác, mọi đường ghi.
4. **Hai lỗi cùng vùng:** đầu khung việc "GVCN nhận thông tin" ghi lớp của việc, không ghi lớp cũ · tin "Trao đổi với PH" chưa đọc của TVV theo tuần mới khi đổi tuần (như lỗi 7 Đợt 66a, `suaChuLuot`).

**Phép kiểm:** `prDot67b.tests.ts`, đỏ trước. **Tốc độ + compute:** một tin mỗi lần bấm; không thêm câu theo số HV.

## Chung cho hai phiên
Làm trong worktree của mình. Không sửa `plan.md`, tài liệu PTA. Chữ mới có bản tiếng Anh ở `shared/i18n/en/dot67a.ts` hoặc `dot67b.ts`. Chạy lẻ, không chạy `npm run check`. Mở đúng màn vừa sửa một lần, giao diện tối, 1440, chụp ảnh. Viết `ban-giao-67a.md` hoặc `ban-giao-67b.md` ở thư mục này, có mục "Để bấm thử cuối". Commit, đẩy nhánh, không mở PR, không dòng ghi công. Không đưa tên HV thật vào kho.

## Để sau
Dời tuần Checkpoint theo cách thường vẫn giữ hạn chấm riêng cũ · gỡ hết vai mà không xoá tài khoản thì Head chưa có tin · các mục "Để sau" của Đợt 62 đến 66.
