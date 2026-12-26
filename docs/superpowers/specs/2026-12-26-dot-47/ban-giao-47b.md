# Bàn giao 47b: Admin sửa nốt phần lớp

Nhánh `claude/dot-47b-admin-lop`, tách từ `origin/main` c869408 (đã có 39e, #3556). Luật: `plan.md` N499 ①, N143, N461, N412. Đề bài: `ke-hoach.md` mục 47b.

## Đã làm
| Việc | Máy chủ | Trên web (Admin, chỉ chi nhánh mình) |
|---|---|---|
| Kết thúc, mở lại lớp | `duocKetThucLop` ở `xemXoaKetThuc`, `ketThucLop`, `moLaiLop`; cờ nút ở hồ sơ lớp và Lưu trữ | ⋯ › Kết thúc lớp, ⋯ › Mở lại lớp, nút Mở lại ở Lưu trữ |
| Lớp đã kết thúc | `canAddStudents` = `duocThemHv`; `phanCongGvDuoc` bỏ điều kiện "lớp đang chạy" | có "+ Học viên" và Đổi GV; web hỏi "Mở lại lớp để …?" rồi mới lưu, như Head |
| Target, Môn học, Tuần bắt đầu | `duocDoiTarget`, `duocDoiMon` | Sửa thông tin một HV, Sửa thông tin cả lớp, chọn môn lúc thêm HV |
| Ghi chú lớp, ghi chú lộ trình | `suaThongTinLop`, `updateCycle` | web chưa có ô nào cho hai ghi chú này (xem [XM] 2) |
| Tạo lớp nối từ lớp trước (PTA nêu) | `taoLopHangLoat`: lớp trước không có thật 404; ở chi nhánh người tạo không tạo lớp được 403, cả Head | không đổi |

- Quyền đều là "quyền cũ HOẶC `laAdminCua`", vai `office_admin` không thêm khoá nào. Xoá lớp, xoá HV, Cuối khoá, dấu KCK vẫn 403. Không migrate, không đổi bố cục.
- Cờ `doiTarget` mới trong `viewer` hồ sơ HV: ô Target trên web và máy chủ hỏi cùng một hàm (thay việc web tự ghép hai cờ).
- Hướng dẫn Admin: thẻ mới "Kết thúc, mở lại lớp"; bỏ các câu "Target, môn học: việc của Head"; bản Anh ở `shared/i18n/en/dot39e.ts`.
- Phép kiểm: `prDot39e.tests.ts` 12 ca (thêm D39e-8 đến D39e-11), qua HTTP thật. D39e-0 so quyền 7 vai với số chụp trên mã trước khi sửa. Đổi mong đợi "Admin 403" theo N499 ở `prOv2a`, `prOv2b`, `prOv8b`, `prLoTrinhHv`, `prDot32c`.

## [XM] cho PTA
1. **"Kỳ cuối khoá"** không khớp ô nào tên vậy. Tuần Final của lớp thường thì Admin đã sửa được từ trước (Lịch Test của lớp). Chốt lộ trình tiếp theo ở Cuối khoá vẫn của Head. Nếu chủ SP muốn nói phần đó thì cần mở thêm.
2. **"Ghi chú"**: đã mở ghi chú lớp và ghi chú lộ trình ở máy chủ, nhưng web không có ô sửa hai ghi chú này cho vai nào. Ghi chú của HV giữ N412 (chỉ TVV, Lead TVV thấy và sửa).
3. **Dấu KCK** giữ Head, Quản trị, TVV, CX: N499 chỉ nói Target.
4. **Lớp có HV đang hẹn chuyển từ chi nhánh khác tới**: Admin kết thúc lớp có thể bị báo lỗi như Head hiện nay.
5. Đổi Target xong chỉ có "Đã lưu", không có Hoàn tác (mọi vai, có từ trước, trái K5). Hướng dẫn của Head (`shared/huongDan/ql.ts`, thẻ `pst-sua`) lại ghi "có Hoàn tác". Chưa sửa vì ngoài phạm vi.

## Tốc độ
Dữ liệu mẫu, main → nhánh, câu SQL · dòng, Admin MB: `/hoc-vien-lop?kem=sos-dem` 43 · 2476, hồ sơ lớp FT 27 · 525, lớp thường 35 · 180, hồ sơ HV 52 · 117, Lưu trữ 6 · 15, Sửa cả lớp 6 · 111: bằng nhau. Head, Quản trị cũng bằng. `/classes/:id/xoa-ket-thuc` với Admin: 403 → 4 · 10, bằng Head. Tạo lớp có lớp trước: thêm 1 câu; không có thì 0.

## Đã xem trên app
Dữ liệu mẫu, Admin MB, 1440, sáng và tối: Sửa thông tin HV, Sửa cả lớp, menu lớp đang chạy và đã kết thúc, Thông tin lớp, hộp Kết thúc, Lưu trữ, Hướng dẫn. Bấm lưu thật: đổi Target 6.5 → 7 có lý do, kết thúc MB FOU 12 (còn 7 HV), mở lại MB FOU 03. Không lỗi console, chỉ có 409 là câu hỏi xác nhận. Ảnh ở máy cloud, không commit.
Repo không có skill `thiet-ke`; không đổi bố cục nên không chạy impeccable, unslop.

## Để bấm thử cuối
- Admin MB: kết thúc lớp còn HV, bấm Hoàn tác trong hộp báo; mở lại từ Lưu trữ.
- Admin MB: lớp đã kết thúc, bấm "+ Học viên" và Đổi GV, đọc câu hỏi Mở lại lớp.
- Admin MB: Sửa thông tin cả lớp, đổi Target nhiều HV với một lý do; đổi Tuần bắt đầu, chọn Dời MT theo / Không dời, Hoàn tác.
- Admin CP mở lớp MB: không có nút nào ở trên. TVV, GVCN, Head, CX: như trước.

## Check
`npm run check` một lượt trên commit `689f849c9` (gốc main c869408): EXIT 0, `CHECK ĐẠT` (482 s), `TẤT CẢ 9745 KIỂM TRA ĐỀU ĐẠT`, 667 tệp trên 667, mọi bước `kiem-*` và `tsc web` đạt.
Bước `sqld` bỏ qua vì máy cloud không có `sqld` (các ca Hrana chưa chạy).
Trong lúc check, main thêm #3560 (chỉ tài liệu và `thiet-ke/`): đã gộp vào nhánh, không check lại theo sổ tay E2.
Chưa chạy `/security-review` cho phần này: PTA chạy (`ke-hoach.md` 47b).
