# Kế hoạch Đợt 17 · Thêm LT3, lộ trình Khác chỉ hiện tên (N381)

> **Cho session code:** `karpathy-guidelines`, `ponytail` (full cho máy chủ, lite cho giao diện). Việc giao diện gọi `thiet-ke` đầu tiên, loại A (thêm lựa chọn, đổi chữ theo mẫu sẵn có): không vẽ mockup (K10). Đọc N381, N12, N198, N239, N317 ⑥, N329 trong `plan.md` trước.

**Mục tiêu:** chọn được LT3 ở mọi chỗ chọn lộ trình; HV học lộ trình Khác thì mọi chỗ ghi lộ trình chỉ hiện tên đã đặt, tên tối đa 15 ký tự.

**Nền:** `origin/main`, làm song song với Đợt 13. Đợt 13 cũng sửa `intake.ts`, `buocTiep.ts`, `trangThaiHv.ts`, `IntakePanel.tsx`, `PanelLoTrinhMoi.tsx`, `QuayLaiHoc.tsx`, `StudentManagePanel.tsx` nhưng ở dòng khác: trong các tệp này chỉ đổi đúng dòng cần, không sắp xếp lại. Vào main sau Đợt 13 và Đợt 14; gộp `origin/main` rồi mới check. Opus 5.6 · high; phương án B Sonnet 5.6 · high.

## Luật

1. LT3 chạy đúng như LT2: lịch MT, 3 MT mặc định, kỳ vọng, Target, cam kết. Code hiện chỉ tách riêng RF nên không thêm luật nào cho LT3.
2. Gợi ý lộ trình kế tiếp: LT1 → LT2, LT2 → LT3 (mới), LT3 giữ LT3, còn lại như nay. Chỉ là gợi ý, người dùng đổi được.
3. Chữ "Khác" chỉ còn ở nút / danh sách lúc đang chọn. Đã đặt tên thì mọi chỗ ghi lộ trình hiện tên, không kèm "Khác", không hiện mã `KHAC`.
4. Tên lộ trình Khác: bắt buộc, tối đa 15 ký tự sau khi bỏ khoảng trắng hai đầu.
5. Tên cũ dài hơn 15 ký tự (bản chép có 2) giữ nguyên, hiện đủ, không cắt. Lưu ô khác mà không đổi tên thì không báo lỗi; đổi tên thì áp giới hạn mới.
6. Không đổi quyền, việc, chuông.

## Việc 1 · LT3 vào danh mục

- `shared/domain/students.ts`: `ROUTES`, `ROUTE_NAME` (`LT3: 'Lộ trình 3'`), `ROUTE_LO_TRINH_MOI` thêm `LT3` sau `LT2`; `routeGoiYLoTrinhMoi` theo luật 2.
- `server/src/migrate/prDot17.ts` (mới, gắn vào `migrate.ts`): thêm dòng `LT3` vào bảng `routes`, đang dùng, đứng sau LT2 và trước RF, `lich_mt` chép từ dòng LT2 đang có. Chạy lần hai không đổi gì; đã có LT3 thì để yên. Database mới (`seedRoutes`) có sẵn LT3 cùng lịch với LT2.
- `shared/domain/tongKetLoTrinh.ts`: thêm hướng `len_lt3` "Lên LT3", cùng cách với `len_lt2`.
- Câu lỗi, câu hướng dẫn đang liệt kê "LT1, LT2, RF": thêm LT3 (`intake.ts`, `thongTinLop.ts`, `buocTiep.ts`, `trangThaiHv.ts`, `sysconfig.ts`, `shared/huongDan/ql.ts`, bản tiếng Anh). Chú thích code nói "LT1 / LT2 / RF" chỉ sửa ở chỗ đang đụng.

Phép kiểm (viết trước, phải đỏ): migrate trên bảng có LT1, LT2, RF, KHAC cho đúng thứ tự, đúng lịch, chạy hai lần như một · tạo lớp LT3 · thêm HV vào lớp FT với LT3, cả gõ tay lẫn dán Excel · Bước tiếp chọn LT3: 3 MT, kỳ vọng MT1, MT2, MT3 bằng LT2 · học xong LT2 thì gợi ý LT3 · đổi nhãn lộ trình đang học và lộ trình cũ sang LT3 · chuyển lớp giữ LT3.

Các ô chọn phải có LT3 (mở từng ô một lần): Tạo lớp, Tạo nhiều lớp, Sửa lớp · Thêm HV · Bước tiếp › Lộ trình mới, bảng sửa sau khi lưu · Quay lại học · Sửa thông tin HV · Đề xuất sửa · sửa nhãn lộ trình cũ ở hồ sơ HV · Quản trị › Danh mục.

## Việc 2 · Lộ trình Khác chỉ hiện tên

Đang ghi "Khác" hoặc mã `KHAC` thay cho tên (đã dò ở main 23/12):

| Chỗ | Tệp |
|---|---|
| Lớp › Học viên, cột lộ trình khi HV khác lộ trình lớp | `hocVienLop.ts` 455 (`khacLop`), `DanhSachHvLop.tsx` 364, 366 |
| Lớp › Hồ sơ lớp, dòng "Lộ trình …" dưới tên HV | `classes.ts` 667, `BangHoSoLop.tsx` 161, 162 |
| Panel một lượt MT, dòng Lộ trình | `attempts.ts` 1293, `MockDetailPage.tsx` 385 |
| Đề xuất sửa lộ trình, "đang là …" | `DeXuatSuaPanel.tsx` 108 |
| Tệp Excel xuất MT, cột Lộ trình | `xuatMt.ts` 116 |
| Hồ sơ HV: dải hành trình, tên lộ trình | `profile.ts` 57, 943 |
| Ý thức: "lớp thường → …" | `yThuc/trangThai.ts` 315 |
| Lý do đóng Case "Sang lộ trình …" | `systemClose.ts` 367 |

- Dùng `tenRoute` sẵn có (đã trả tên, không tên mới về "Khác"); nơi thiếu `route_ten` thì lấy thêm cột trong câu SQL đang chạy, không thêm câu mới. Không viết hàm thứ hai.
- Dò lại cả kho bằng `git grep` với `.route`, `route ??`, `maLoTrinhNgan`, `ROUTE_NAME`: chỗ nào in ra màn, tệp Excel, chuông, nhật ký mà HV có thể học lộ trình Khác thì đổi. Chỗ chỉ nói về lớp giữ nguyên (lớp không có lộ trình Khác). Ghi danh sách chỗ đã đổi và chỗ giữ vào `khop-khac.md`.
- Số thứ tự "RF 2" (N198): với lộ trình Khác chỉ thêm số khi trùng tên, để hai lộ trình Khác tên khác nhau không thành "Tên 2".
- Trường gửi lên và mã lưu trong database vẫn là `KHAC` + tên.

Phép kiểm: mỗi chỗ ở bảng trên có một phép với HV lộ trình Khác, ra đúng tên và không chứa "Khác" / "KHAC".

## Việc 3 · Tên tối đa 15 ký tự

- Một hằng số trong `shared/domain/students.ts` dùng cho cả web và máy chủ: `TEN_LO_TRINH_TOI_DA = 15`. Ba ô nhập (`IntakePanel.tsx` 468, `PanelLoTrinhMoi.tsx` 266, `QuayLaiHoc.tsx` 229) và ba chỗ kiểm ở máy chủ (`intake.ts` 399, `buocTiep.ts` 305, `trangThaiHv.ts` 407) thay số 80.
- Luật 5 ở máy chủ: tên gửi lên trùng tên đang lưu thì nhận, dù dài hơn 15.
- Chữ mẫu trong ô đang dài 22 ký tự: đổi thành "Ví dụ: Speaking 1-1", cả bản tiếng Anh.
- Dán Excel tên dài: báo lỗi ở đúng ô như nay, không tự cắt.

Phép kiểm: 15 ký tự lưu được, 16 ký tự báo lỗi ở cả ba đường · tên cũ 18 ký tự, sửa ô khác lưu được, đổi sang tên 16 ký tự thì báo lỗi.

## Kiểm và nộp

1. Phép kiểm máy của ba việc. Chạy migrate trên bản chép của `D:\Github\pisa-mig\mig.sqlite` (chép ra scratchpad trước, bản gốc chỉ đọc).
2. Mở mỗi màn đã đổi một lần. Bấm thử một lượt ngắn, 8 tới 10 tình huống, vai Head, TVV, Admin: thêm HV LT3, Bước tiếp sang LT3, lộ trình Khác có tên rồi xem hồ sơ HV, lớp, panel MT, tệp Excel.
3. Máy kiểm giao diện của `thiet-ke` trên tệp web vừa sửa.
4. Commit theo việc, viết `ban-giao-dot-17.md` và `khop-khac.md` trong thư mục này, nhắn "PTA Plan" sha và đường dẫn ảnh. KHÔNG tự chạy check đầy đủ, không push, không mở PR: chờ PTA xếp lượt.

**Tốc độ + compute:** không thêm request, không thêm câu SQL; chỉ thêm cột vào câu đang có. Đường API không đổi trần.
