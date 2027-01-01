# Đợt 84 · Bốn việc nhỏ sau Đợt 83 (N604)

Chủ SP 01/01/2027: "Sửa hết đi". PTA tự làm, một nhánh `claude/dot-84-viec-nho`, không migrate, không đổi bố cục. Mã luật: K4, K6, K18, B6, D9.

| Ý | Chỗ sửa |
|---|---|
| ① Trao đổi với PH Chuyển lớp gộp HV cùng hạn | `shared/domain/gopViec.ts` (`khoaGopCua`, `khoaBoHan`), `moViec.ts` |
| ② "‹ n/N ›" từ trang Test | `canCham.ts` (`luot.ids` thay `attemptId`, theo tên HV), `khungLichTest.ts`, `HangLop.tsx`, `KhoiNo.tsx` |
| ③ Tên MT mở phiếu | `DiemHv.bai`, `SoLieu.tsx` (`TenBai`), `BangLuotPanel.tsx`, `SapThiSos.tsx`, `PanelChuaLam.tsx`, `HangLichThi.tsx`, `DanhSachHvLop.tsx` |
| ④ Hộp chuông, ô tìm trên khung | `index.css`: thanh đầu có hộp mở thì z 55 (khung 50, hộp hỏi 70) |

Tốc độ: không thêm câu SQL, không thêm request; trả lời nặng thêm vài chục byte mỗi dòng.

HV ngoài phạm vi người xem (tên không link hồ sơ) thì tên MT cũng là chữ thường.

## K19

| Mã câu | Trả lời | Phép kiểm |
|---|---|---|
| Gộp dòng, số đếm | Tách theo hạn, không mất và không lặp việc | 84-1, 16a-2, 16a-3, 16a-4, 16a-8 |
| Link cũ | Không hạn, kèm tuần, hạn đã đổi đều mở | 84-1, 16a-6, 16a-7, D39a3-5 |

## Bấm thử (dữ liệu demo, 1440)

Mở hết các số ở sáu tab Phân tích: không còn tên MT nào là chữ thường. Mở phiếu từ HV đang học, Case, Quá hạn của GV rồi đóng: về đúng danh sách. Trang Test: 1/3 sang 2/3. Chuông, ô tìm trên khung; Esc chỉ đóng hộp, phiếu còn.
