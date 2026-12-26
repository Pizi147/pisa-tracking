# Admin (vận hành chi nhánh) sửa lớp và HV · phiếu 39e (N496 ⑪)

Tra mã 26/12, chưa chạy app. Quyền gốc `server/src/seed/data.ts:98`, phần theo chi nhánh `laAdminCua` (`permissions.ts:976`). Quản trị cấp riêng được từng quyền trong app nên máy chủ thật có thể khác.

| Thao tác | Nay | Chỗ khoá | Đợt này |
|---|---|---|---|
| Tạo lớp | chặn; "+ Mở lớp mới…" trong Chuyển nhiều HV vẫn hiện, bấm vào thì tắc | `intake.ts:818`, `StudentsPage.tsx:541`, `ChuyenLopPanel.tsx:738` | mở |
| Sửa số lớp, chương trình | chặn | `thongTinLop.ts:28`, `ThongTinLopPanel.tsx:41` | mở |
| Sửa lịch lớp | lớp thường được, FT chặn | `permissions.ts:966-972` | mở FT |
| Thêm HV | chặn | `intake.ts:616`, `classes.ts:1003` | mở |
| Sửa thông tin cả lớp | chặn | `suaCaLop.ts:55` | mở |
| Target, kỳ cuối khoá, môn học, tuần bắt đầu, ghi chú | chặn | `cycles.ts:351,416,674`, `monDangKy.ts:53` | hỏi chủ SP, khuyên mở |
| Kết thúc, mở lại lớp | chặn | `xoaKetThucLop.ts:186,334` | hỏi chủ SP, khuyên mở |
| Xoá lớp, xoá HV | chặn | `xoaKetThucLop.ts:120`, `xoaHocVien.ts:287` | giữ chặn (N143) |
| Đổi GV, GVCN, TVV; sửa hồ sơ; chuyển lớp; tạm dừng, kết thúc, quay lại; lịch thi, KQ thi; lịch MT | được | | giữ |

Mọi quyền chỉ trong chi nhánh Admin phụ trách. Đổi cả máy chủ, nút trên web, bài hướng dẫn `shared/huongDan/admin.ts:104,220`; phép kiểm: Admin chi nhánh khác vẫn bị chặn. `/security-review`. Không đổi bố cục.
