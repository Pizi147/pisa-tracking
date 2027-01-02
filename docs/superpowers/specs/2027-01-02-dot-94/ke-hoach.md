# Đợt 94 · Học Tutor và Kèm 1-1 với GV là hai phương án (N633, N634)

02/01/2027. Một phiên code, một PR, ưu tiên: xong trước thì vào main trước Đợt 91, 92, 93. Không migrate. Thêm một ô theo mẫu sẵn có, không đổi bố cục, không cần mẫu mới (K10). Model: Opus bản mới nhất · high (phương án B: Sonnet bản mới nhất · high).

## Luật
Chủ SP 02/01/2027: "có 2 phương án, gốc vẫn là Học tutor, còn kèm 1-1 là phương án khác". Thắng câu 1 của N478 và phần đổi tên của N479.
- **Học Tutor** = loại `tutor` đang có: PA quy chế theo mốc SOS, PA của HV không đạt kỳ vọng khi lên FT, mọi PA cũ, form Kết quả có dòng Tutor và số buổi. Chỉ trả lại tên.
- **Kèm 1-1 với GV** = loại MỚI, mã `kem_gv`, GV tự chọn. Không tự sinh ở mốc nào.
- Không dựng lại trang quản lý Tutor và phần đánh giá tutor (N467 ⑦, N472 vẫn đúng).

## Hiện trạng (đã kiểm trên bản chép 01/01)
- 1.527 PA loại `tutor`, 755 đang chạy; chưa có bản cấu hình `phuong_an` nào được lưu, nên tên đang đọc từ mã.
- #3527 (26/12) đổi nhãn `tutor` thành "Kèm 1-1 với GV". Các đợt sau viết thêm chữ này: #3612, #3641, #3716, #3720.
- #3592 (26/12) lọc loại đang chạy khỏi Kết quả PA › Điều chỉnh › Thay PA (`CapNhatTuan.tsx`, `dsLoai`). 726 / 851 Case đang chạy PA đang dùng `tutor` nên gần như không ai thấy loại này.

## Làm
1. **Trả tên `tutor`:** nhãn gốc "Học Tutor" (`NHAN_LOAI_PA_GOC`), chỗ hẹp "Tutor" (`sos.ts` 86, 87 "Tutor · đến MT{x}", "Tutor · đến lúc thi"; `nhanPaDong` ở `loaiYeuCau.ts`), câu quy chế ở `server/src/cases/sos.ts` 76 đến 82, `kyVong.ts` 549 (đọc `tenLoaiPa('tutor')`, không viết cứng). Rà hết `grep -rn "Kèm 1-1" shared server/src web/src`: chỗ nào nói về `tutor` thì trả tên. Bỏ cảnh báo tên ở `kiemSauInit.ts` 69 đến 71.
2. **Thêm `kem_gv`:** vào `SUPPORT_KINDS`, `SELF_SERVE_KINDS` ngay sau `tutor`, nhãn "Kèm 1-1 với GV", cấu hình gốc `nhom: gv_tu_lam`, `nguoiDay: true`, `soBuoi: true`. Đi đường chung của loại "có người dạy, đếm số buổi" (như mục Quản trị thêm), KHÔNG chép nhánh riêng của `tutor`: Kết quả có Số buổi, Người dạy kỳ này (trống được), Nhận xét. `LOAI_PA_DOI`, `gocMa` ở `BangDanhSach.tsx`: lấy từ hằng số chung, không chép tay danh sách nữa nếu được.
3. **Bản cấu hình đã lưu từ trước thiếu `kem_gv`:** lúc đọc thì chèn mục gốc còn thiếu ngay sau `tutor` (cùng chỗ với `gopHopMocSos`), không sửa dòng đã lưu. Kiểm cả Lưu, Hoàn tác, Khôi phục bản cũ ở Quản trị › Case & SOS. Bản đã lưu có tên "Kèm 1-1 với GV" cho `tutor` thì hiện "Học Tutor", tránh hai ô cùng tên.
4. **Thay PA:** hiện đủ mọi loại, kể cả loại đang chạy, chọn được (như trước #3592). **Đề xuất PA khác** (PA quy chế, `de_xuat`, và `DoiPa.tsx`): loại đang chạy vẫn hiện nhưng mờ, ghi "đang chạy", không bấm được, vì đề xuất đổi sang chính nó không đổi gì. Kiểm máy chủ nhận Thay PA cùng loại: PA cũ khép, PA mới chạy, Hoàn tác về đúng như cũ, không bị gộp vì chống bấm đúp.
5. **Nơi hai loại phải tách nhau:** Thêm PA, Xác nhận PA, Chọn PA theo quy chế (giữ PA `kem_gv` khi quy chế là `tutor` là khác loại, qua Head như các loại khác), Case nhiều HV, bộ lọc và Phân tích hiệu quả PA, tên việc ở Công việc, Chờ duyệt, Lịch sử Case, chuông, Xuất.
6. **Tiếng Anh:** "Học Tutor" = "Tutoring", "Kèm 1-1 với GV" = "1-on-1 with teacher"; giữ cả hai trong từ điển vì lịch sử cũ đã lưu chữ. Các câu Hướng dẫn (`shared/huongDan/gv.ts` 771, 774, `ql.ts` 235, 493) và bản Anh: sửa theo, thêm một dòng nghĩa cho loại mới.

## Kiểm
- Phép kiểm đỏ trước: tên của `tutor` và `kem_gv`; mốc SOS vẫn sinh `tutor`; không đạt kỳ vọng vẫn sinh `tutor`; tạo, ghi kết quả, Thay PA, Hoàn tác với `kem_gv`; Thay PA `tutor` sang `tutor`; cấu hình cũ thiếu mục; hai loại ra hai dòng ở Phân tích. Phép kiểm cũ đổi theo #3527 thì trả lại chữ, không xoá phép.
- Bản chép `D:/Github/pisa-mig/len-ban-270101.sqlite` (chỉ đọc, chép ra scratchpad trước): 1.527 PA cũ đều hiện "Học Tutor", số PA theo trạng thái không đổi.
- Ảnh trước và sau 1440: Thêm PA, Kết quả PA › Thay PA của PA không theo quy chế, Đề xuất PA khác của PA quy chế, khung Case, Quản trị › Case & SOS › Phương án, Phân tích. Kiểm chữ không tràn ở dãy ô chọn bảy loại.
- Tốc độ + compute: không thêm request, không thêm câu SQL.
- K19: bảng mã câu cho phần sinh việc và Case. `npm run check` đầy đủ một lượt, theo lượt PTA xếp.

## Nói với chủ SP khi gửi
PA mà GV tự tạo trên web từ bản lên 02/01 tới khi bản này lên, lúc ô còn ghi "Kèm 1-1 với GV", sẽ hiện "Học Tutor". Muốn đổi thì Thay PA ở Case đó.
