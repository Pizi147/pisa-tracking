# Bàn giao 63a: tin và ngày khi HV đổi trạng thái

Nhánh `claude/dot-63a`. Phép kiểm: `server/src/tests/prDot63a.tests.ts` (D63a-1a đến D63a-10).

| Ý | Trước | Sau | Sửa ở đâu | Phép kiểm |
|---|---|---|---|---|
| 1 | Kết thúc học: chuông không có tin, vì mọi tin của HV đã kết thúc bị ẩn | Hiện đúng tin Kết thúc học và tin "Đã huỷ hẹn" của lần đó. Tin khác vẫn ẩn, kể cả "Xong · SOS" | `platform/thongBao.ts` (`TIN_KET_THUC`), khoá tin huỷ thêm đuôi `:kt` | 1a, 1b, 1c, 1d |
| 2 | Ô ngày báo lỗi mà nút vẫn lưu thành hôm nay | Nút lưu cùng hộp không chạy, con trỏ về ô, chữ đang gõ còn nguyên | `ui/ONgay.tsx`; nút lưu phụ gắn `data-nut-luu`; ô lọc của trang gắn `loc` để không chặn. Máy chủ: `docNgayDung`, `hangLoat.ts` từ chối ngày sai dạng | 2a, 2b |
| 3 | Tin của hẹn không ghi tuần | "quay lại học từ W2 JAN", "học tiếp từ …", "Lộ trình mới từ …". Làm ngay thì như cũ. Có bản Anh | `shared/domain/cauTin.ts`, `i18n/en/dot63a.ts` | 3a, 3b |
| 4 | Tới tuần, người đã có "Sắp nhận" nhận thêm "chuyển vào lớp" | Người đó thôi, người chưa có vẫn nhận | `classes/lenhChuyen.ts`, `luatLoTrinh.ts`, `worklist/nguoiNhan.ts` | 4, 4b |
| 5 | Tin Tạm dừng, Quay lại một HV của GVCN, BPXL thiếu lớp, bấm mở trang lớp | Có tên lớp, bấm mở hồ sơ HV | `worklist/tuyenLe.ts` (`motHv`, `duongLe`) | 5 |
| 6 | Huỷ hẹn rồi Hoàn tác: TVV còn tin "đã bỏ chọn bước tiếp" | Chọn lại đúng hẹn vừa bỏ thì gỡ tin đó. Hẹn khác, hoặc tin đã đọc, thì giữ | `loTrinh/buocTiep.ts` (`lanBoCuoi`) | 6 |
| 7 | Đổi hẹn từ lớp A sang B: GVCN lớp A còn tin "Học tiếp, lớp A" | Chưa đọc thì gỡ; đã đọc thì có một tin báo không còn. TVV, GVCN lớp B thấy đúng lớp. Hoàn tác về như trước | `loTrinh/buocTiep.ts` (`doiTinHocTiep`, `traTinHocTiep`) | 7 |
| 8 | Đổi A → B, người nhận đọc tin, đổi về A, rồi Hoàn tác: tin Cập nhật của lần đầu mất | Tin đó trở lại, còn dấu đã đọc | `worklist/viecHen.ts` (`dongBoViecHen` chụp cả lần đổi về); `platform/ghiDao.ts`: chèn lại dòng đã xoá theo thứ tự cha trước con | 8 |
| 9 | Đổi tuần khi GVCN chưa đọc: tin "Việc mới" còn hạn cũ | Tin chưa đọc ghi hạn mới, không thêm tin | `worklist/viecHen.ts` (`capNhat`) | 9 |
| 10 | Lộ trình mới ghi "Môn học" | "Kỹ năng học" ở mọi form và dòng đọc của Bước tiếp | `PanelSauThi`, `PanelLoTrinhMoi`, `PanelBuocTiep`, `KhungThiThat` | 10 |

Phép kiểm cũ đổi theo: `prTuyenLe` TLE-4, TLE-7 (tiêu đề có lớp, ý 5); `prDot40c2` 11a (tên ô, ý 10).

## Còn lại
- **Ý 8, hẹn đổi qua lại giữa "giữ lớp" và "sang lớp khác" rồi Hoàn tác:** không mất tin Cập nhật, nhưng người nhận còn thêm tin "Dừng hẳn · Chuyển lớp" của quyết định vừa gỡ, và tin đã đọc có thể gửi lại. Quyết định chuyển lớp được tạo mới, không khôi phục.
- **Ý 3:** tin "Cập nhật" trên chuông vẫn chỉ có tiêu đề, không nói đổi gì. Ngoài mười ý.
- **Ý 10:** hồ sơ, Sửa cả lớp, Thêm HV và Lịch sử vẫn ghi "Môn học", vì kế hoạch chỉ nói tới Lộ trình mới và Học tiếp.

## Để bấm thử cuối
- Hộp Tạm dừng / Kết thúc học, khung Thi thật, Sau thi, Lộ trình mới: gõ ngày sau hôm nay rồi bấm Lưu. Ô mới chỉ thử riêng trên trình duyệt (chuột, phím thật), chưa bấm trong từng hộp.
- Kết thúc một lớp có HV đang SOS, xem chuông của GVCN và BPXL.
