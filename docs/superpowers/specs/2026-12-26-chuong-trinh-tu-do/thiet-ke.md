# Chương trình tuỳ chỉnh (N505)

Bản vẽ: `thiet-ke/v76/` (`node thiet-ke/v76/dung.mjs <tệp ra>`). **Chủ SP DUYỆT 26/12 (N507)**, thêm: lớp không có Test vẫn tạo được bài ở Test › Kế hoạch Test, gọi chung là "Test". Chủ SP: "chương trình đơn giản lắm không cần soi" (bỏ lượt ba vai soi).

## Bản vẽ nói gì

- **Bảng Chương trình** (Quản trị): bấm ô là sửa như nay. Môn gõ tên bất kỳ, xếp thứ tự, để trống được. Độ dài: Số tuần / Liên tục. Mốc Test: Không có Test / Tuần cố định (mỗi bài một tên, một tuần, thêm bao nhiêu cũng được) / Lặp mỗi n tuần. Không có Test thì Đạt từ là "—".
- **Đang có lớp vẫn sửa được:** hộp sửa hỏi "Áp cho: Lớp mở sau / Cả n lớp đang chạy". Mặc định Lớp mở sau. Riêng Môn: áp mọi lớp, chỉ có hộp hỏi (N510). Bài đã có điểm giữ nguyên; đổi Đạt từ cho lớp đang chạy thì tính lại đạt, chưa đạt. Có Hoàn tác.
- **Chương trình mới:** Tên trước, Mã tự gợi ý từ tên (sửa được), mặc định Liên tục và Không có Test. "Báo cáo PH hằng tháng" chỉ hỏi khi không có Test, mặc định tắt.
- **Tạo lớp:** chương trình mới hiện cùng hàng nút; phân công GVCN và từng môn, 0 môn thì chỉ GVCN.
- **Hồ sơ Lớp không có Test:** bỏ Nhập điểm, Lượt mới nhất, tab Phân tích lớp, tab Báo cáo (còn tab Báo cáo nếu bật báo cáo PH). Bảng: Học viên, Môn, TVV, Vào lớp, Vi phạm, Case, ⋯. Giữ Ý thức, Tiến độ trên lớp.
- **Hồ sơ HV:** bỏ Overall, Đường tới mức đạt, Target, Điểm từng kỹ năng, Kết quả Test; thêm Môn. Giữ Case, Tiến độ, Ý thức & Phối hợp, Lớp đã học.
- Lớp này không sinh việc điểm, Final, Cuối khoá, SOS theo điểm.

## Đã dò trên mã (26/12)

- Màn `web/src/modules/platform/CatalogAdmin.tsx`; máy chủ `server/src/platform/sysconfig.ts` (`:83, 141, 157, 174, 233–240, 248–252, 265, 297–313`); bảng `programmes`, `programme_skills`, `programme_checkpoints` (`schema.sql:32–60`), lớp chụp lại lúc tạo (`:96–102`).
- Đang chặn: phải có ít nhất một bài; môn chỉ trong 6 môn (`MON_CHON`, `shared/domain/normal.ts:161`); có lớp rồi thì không đổi được Số tuần, Liên tục, Progress; `classes/schedule.ts:652` thiếu mốc Final thì tự lấy số tuần làm Final.
- Dùng lại: `laLienTuc` (`normal.ts:335`, khoảng 15 tệp) đang là cổng tắt Final, Cuối khoá; Pre FOU chỉ GVCN (`CHUONG_TRINH_KHONG_CHIA_MON`); `mon_dang_ky` cho HV học một phần môn.
- Môn tự đặt tên: lớp không có Test thì nhẹ; lớp có Test thì đụng `cases.ts:70, 85–90, 477`, `yThuc.ts:141`, `violations.ts:216`, `keHoachTest.ts:103`, `accounts.ts:214`, `phanCong.ts:138`.

## Chia việc (Đợt 50), chi tiết ở `50a.md`, `50b.md`

1. **50a:** chương trình không có Test, môn tự đặt cho chương trình đó, tạo lớp, Hồ sơ Lớp, Hồ sơ HV.
2. **50b** (sau 50a): môn tự đặt và bài tự đặt tên cho lớp có Test; sửa chương trình đang có lớp ("Áp cho").
