# Bàn giao Đợt 32c · Admin đổi GV của lớp (N461)

Nhánh `claude/dot-32c-admin-doi-gv`, phiên cloud. Không migrate, không ghi `role_permissions`. Bảng "chỗ | đổi / giữ | vì sao" và bảng K19 nằm trong mô tả PR.

## Đã làm

- `phanCongGvDuoc` (`server/src/permissions.ts`) = `class.assign`, hoặc Admin đúng chi nhánh ở lớp chưa kết thúc.
- Hồ sơ Lớp, panel Phân công, tab Phân công GV: Admin xem và sửa như Head, chỉ chi nhánh mình.
- Ô gán BPXL tách sang cờ `canGanXepLich`, vẫn theo `class.assign`.
- Hướng dẫn Admin và bản tiếng Anh. Phép kiểm: `prDot32c.tests.ts` (10 phép, gọi HTTP thật).

## Để bấm thử cuối

1. Admin MB mở Hồ sơ Lớp MB FT 101, bấm hàng tên GV, Đổi GVCN, lưu "Hôm nay", rồi Hoàn tác.
2. Admin MB đổi GV bộ môn "Từ tuần", vào tab Phân công GV đổi ngày, rồi huỷ lịch đổi.
3. Admin MB mở lớp đã kết thúc: không có nút Đổi. Không thấy ô gán BPXL ở lớp nào.
4. Người vừa Admin MB vừa là GVCN lớp CP: ở lớp CP chỉ đổi được GV bộ môn.
5. GV mới và GV cũ mở chuông: tin và việc bàn giao như khi Head đổi.

## Việc để sau

- `docs/cam-nang/*.html` (bản in Hướng dẫn) đã lệch từ trước đợt này, chưa sinh lại.
