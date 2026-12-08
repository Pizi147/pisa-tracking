# khop-khac — PR N163 (Xét kỳ vọng: số buổi Tutor khi Không đạt · Học viên)

Đổi ô theo mẫu có sẵn (ô số như "Số buổi" ở CaseLo / FormPa), không mockup. Ảnh trước | sau 1440 + 375 (không commit, gửi PTA) chụp khi máy rảnh.

## Thao tác TRƯỚC → SAU
| Thao tác | Trước | Sau | Lý do |
|---|---|---|---|
| Panel Xét kỳ vọng · Không đạt · Học viên | chỉ ghi phương án, không Case | + ô "Tutor [n] buổi" điền sẵn 5 (không quá mốc Trung tâm); > 0 → "tạo n Case + PA Tutor b buổi: …"; 0 → không Case | N163 chủ SP 08/12 |
| Ô phương án (Học viên) | có, bắt buộc | giữ | — |
| Nút Lưu | đếm Case Trung tâm | đếm cả Case Học viên khi số buổi > 0 | cùng luật |
| Hồ sơ HV · Kết luận khoá · Học viên | "Ghi phương án, không Case." | "Sau khi HV sang Fast Track: mỗi kỹ năng một Case + PA Tutor 5 buổi." — không ô số buổi | PTA chốt: không gửi = mặc định 5 |
| Bảng Kết quả đầu ra lớp FT · Học viên | "Ghi phương án, không Case." | "Ghi phương án · mỗi kỹ năng một Case + Tutor 5 buổi" — không ô số buổi | như trên |
| Trang Cuối khoá lớp (ⓘ luật Kỳ vọng) | "do HV → ghi PA, không Case" | "do HV → ghi PA + Case Tutor 5 buổi / kỹ năng" — không ô số buổi | như trên |
| Hoàn tác (không có `dao`) ở hồ sơ / bảng KQĐR | gửi lại kết luận cũ | gửi lại cả số buổi cũ (dòng cũ = 0) | không tạo Case ngoài ý muốn |
| Sửa số buổi PA Tutor sau khi tạo | Sửa PA | giữ | đường đổi số buổi ở hồ sơ HV / Cuối khoá / KQĐR |

## Ghi chú (PTA chốt 08/12)
- Trang Cuối khoá lớp và bảng KQĐR **không có ô 0**: cần không Case thì huỷ Case sau (Case chưa ghi nhận huỷ được) hoặc dùng panel Xét kỳ vọng.
- Kết luận Học viên lưu trước N163 (cột `ky_vong_tutor` NULL) giữ như cũ: không Case khi thi hành lệnh.
- **Deploy cần migrate**: thêm cột `lo_trinh_tiep_theo.ky_vong_tutor` (`migrate/prN163.ts`, chỉ thêm cột).
