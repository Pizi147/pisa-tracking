# Khớp / khác · Đợt 17

Loại A (thêm lựa chọn, đổi chữ theo mẫu sẵn có), không có mockup (K10). Ảnh 1440 nền tối ở scratchpad, không commit (K14).

## Thao tác trước → sau

| Chỗ | Trước | Sau | Ảnh |
|---|---|---|---|
| Tạo lớp, Tạo nhiều lớp, Sửa lớp | LT1 · LT2 · RF | thêm LT3 | `01-tao-lop-LT3`, `02-nhieu-lop`, `03-sua-lop` |
| Thêm HV, cột Lộ trình | LT1 · LT2 · RF · Khác | thêm LT3 | `06-them-hv`, `06c-them-hv-1280` |
| Bước tiếp › Lộ trình mới, bảng sửa sau khi lưu | LT1 · LT2 · RF · Khác | thêm LT3 | `11b-lo-trinh-moi-LT3`, `18-sau-luu-lo-trinh-moi` |
| Quay lại học | LT1 · LT2 · RF · Khác | thêm LT3 | `08-quay-lai-hoc-LT3`, `08b-quay-lai-hoc-Khac` |
| Sửa thông tin HV | LT1 · LT2 · RF | thêm LT3 | `12-doi-Khac-LT3` |
| Đề xuất sửa (GV) | LT1 · LT2 · RF, "đang là KHAC" | thêm LT3, "đang là" + tên | `14-de-xuat-sua-LT3` |
| Nhãn lộ trình cũ ở hồ sơ HV | LT1 · LT2 · RF | thêm LT3 | `17-nhan-lo-trinh-cu` |
| Tên lộ trình Khác (ba ô nhập) | tối đa 80, chữ mẫu dài | tối đa 15, "Ví dụ: Speaking 1-1" | `08b-quay-lai-hoc-Khac`, `11c-lo-trinh-moi-Khac` |
| Thêm HV, bề ngang cột | "Khác" cụt thành "Khá" | hiện trọn: Lộ trình 78, Email 80, TVV 120; tổng giữ nguyên | `06-them-hv`, `06c-them-hv-1280` |

Không bỏ thao tác nào.

## Việc 2 · chỗ đã đổi sang tên

| Chỗ người dùng thấy | Tệp |
|---|---|
| Lớp › Học viên, lộ trình khác lớp | `classes/hocVienLop.ts`, `shared/domain/hocVienLop.ts`, `DanhSachHvLop.tsx` |
| Lớp › Hồ sơ lớp | `classes/classes.ts`, `BangHoSoLop.tsx` |
| Panel một lượt MT | `fasttrack/attempts.ts`, `MockDetailPage.tsx` |
| Đề xuất sửa: bảng gửi và thẻ duyệt | `duyet/deXuatSua.ts`, `duyet/loaiYeuCau.ts`, `DeXuatSuaPanel.tsx` |
| Tệp Excel xuất MT | `phanTich/xuatMt.ts` |
| Hồ sơ HV: dải hành trình, tên lộ trình | `students/profile.ts`, `students/students.ts` |
| Đổi lộ trình: Hành trình, lý do, Lịch sử sửa | `fasttrack/doiLoTrinh.ts`, `students/lichSuSua.ts`, `StudentManagePanel.tsx` |
| Bước tiếp, đóng lộ trình | `loTrinh/buocTiep.ts`, `fasttrack/loTrinhDong.ts`, `PanelBuocTiep.tsx`, `PanelSauThi.tsx` |
| Ý thức "lớp thường → …" | `yThuc/trangThai.ts` |
| Chuyển lớp, tuyến việc | `classes/luatLoTrinh.ts`, `worklist/tuyenLe.ts` |

Số thứ tự (N198): lộ trình Khác chỉ thêm số khi trùng tên; "RF 2" như cũ.

## Việc 2 · chỗ giữ nguyên

- Chỉ nói về lớp hoặc dùng nội bộ (lớp không có lộ trình Khác): `platform/lichSu.ts` 244, 249 · `fasttrack/cycles.ts` 205, 210 · `classes/hocVienTheoVai.ts` 75 · `worklist/viecTvv.ts` 144 · `students/hanhTrinh.ts` 140 · `classes/schedule.ts` 688, 700 · `classes/transition.ts` 270 · Phân tích, Học viên & Lớp, Phân công GV, Lớp tôi dạy (`LopToiDay.tsx`), Thông tin lớp, `QuayLaiHoc.tsx` 41.
- `cases/systemClose.ts` (có trong bảng kế hoạch): không bao giờ nhận `KHAC`, nên không đổi.
- `classes/transition.ts` 293 và `students/profile.ts` khoảng 776 còn trả mã; dò trên web không thấy chỗ nào in ra.
- Nút và danh sách lúc đang chọn vẫn ghi "Khác" (luật 3). Mã lưu trong database vẫn là `KHAC` kèm tên.
