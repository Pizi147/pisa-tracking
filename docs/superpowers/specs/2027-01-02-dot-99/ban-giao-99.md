# Bàn giao Đợt 99 · Lịch sử vi phạm của lớp gom theo từng HV (N641)

Nhánh `claude/dot-99-lich-su-vi-pham`. Luật: N641, N115, N246, N300, N423, N494; K4, K5, K6, K9, K11. Không migrate, không đổi quyền, không đổi máy chủ.

## Đã làm
- Hồ sơ lớp › Ý thức - Vi phạm › Lịch sử: mỗi HV một nhóm mở sẵn (tên, bậc nay, số mục), HV có mục gần nhất đứng trước, 3 mục mới nhất rồi "Xem thêm n" / "Thu gọn" ngay trong nhóm. Bỏ cột Học viên, tên cột chỉ một hàng trên cùng. Lớp thường đổi theo.
- Cột nút chừa chung cho cả tầng, nên mọi nhóm thẳng cột kể cả khi chỉ một nhóm có nút.
- Lọc nhóm, Tìm HV, Tôi ghi: nhóm không còn mục khớp thì ẩn; số ở tầng bằng tổng số ở các HV, bằng số dòng khi mở hết.
- Lớp bị cắt 150 dòng: số của HV theo `soLsEm`; bấm "Xem thêm" mới đọc `/students/:id/y-thuc` của đúng HV đó. HV bị cắt hết dòng vẫn có nhóm, đứng cuối. Bỏ nút "Xem đủ theo từng HV" và chữ Anh của nó.
- `?hv=`: HV chỉ có lịch sử thì cuộn tới nhóm của HV (có vạch đánh dấu); không có gì thì mở tầng Bậc như cũ.
- Mã: `LichSuLop`, `NhomLs` mới trong `TangViPham.tsx`, dùng lại `DsLichSu` cho từng nhóm. Hồ sơ HV vẫn là `LichSuVp`.

## Thao tác trước → sau
| Trước | Sau |
|---|---|
| Danh sách chung, 10 dòng rồi "Xem thêm" | Mỗi HV một nhóm, 3 mục rồi "Xem thêm" |
| Tên HV trong dòng là chữ thường | Tên HV ở đầu nhóm bấm sang hồ sơ; HV không mở được hồ sơ vẫn là chữ thường |
| Nút "Xem đủ theo từng HV" (lớp bị cắt) | Bỏ, "Xem thêm" của từng HV đọc đủ |
| Lọc nhóm, Tìm HV, Tất cả / Việc của tôi / Tôi ghi, bấm vi phạm, bấm bậc, Xử lý, Khôi phục + Hoàn tác | Giữ |

## Khác kế hoạch / tự chọn
- Chip bậc ở đầu nhóm là chip bấm được như hai tầng trên (mở thang bậc); lớp đã kết thúc là chip tĩnh.
- Lớp bị cắt 150 dòng mà đang lọc nhóm hoặc Tôi ghi: chưa đọc thì chưa biết mục bị cắt có khớp không. HV thiếu dòng vẫn hiện kèm "Xem thêm", số chỉ tính mục đã thấy; đọc xong thì số đúng, không mục nào khớp thì ghi "Không có mục nào khớp".
- Đổi bộ lọc thì các nhóm đang mở về lại 3 mục.
- Kế hoạch ghi phép kiểm cũ cần sửa ở `thanhPhanChung`: tệp đó nói về bảng khác cùng tên, không cần sửa. Chỗ phải sửa là `prDot40b`, `panelUx3`, `prYt4` (kèm ghi chú N641).
- Phiên này không có skill `thiet-ke`; làm theo CLAUDE.md và khung sẵn có. Kế hoạch ghi không cần bản mẫu.

## Còn nghi
- GV bộ môn, lớp trên 150 dòng: "Tôi ghi" lấy danh sách HV từ dòng đã tải, nên HV mà mọi mục do mình ghi đều bị cắt thì không hiện ở "Tôi ghi" (có từ trước, muốn hết phải đổi máy chủ). Kế hoạch ghi lớp nhiều nhất đang có 66 vi phạm.
- Lớp nhiều HV có lịch sử thì tầng này dài hơn trước, vì luật là mọi HV đều hiện.

## Đã kiểm
- `prDot99.tests.ts` (5 phép, vẽ thẻ thật): đỏ cả 5 trên mã cũ, đạt trên mã mới.
- Mở app trên bản chép dữ liệu mẫu, GVCN, GV bộ môn, TVV, Head; GV dạy bổ trợ kiểm bằng phép 99-3. Lớp 13 HV 69 mục (HV có 1, 3, 4, 20 mục), lớp 1 HV, lớp đã kết thúc, lớp 215 mục bị cắt, HV hai lớp cũ. Mọi dòng cùng một bộ mép cột. Tab qua tên HV, chip bậc, vi phạm, nút: đều có viền 2 px.
- Bấm Khôi phục lần đã thu hồi và vi phạm đã rút ở nhóm đang mở: lưu xong, nhóm vẫn mở; Hoàn tác về như cũ.
- Hồ sơ HV: ảnh trước và sau giống hệt từng điểm ảnh.

## Tốc độ + compute
Mở tab lớp: 10 request trước, 10 request sau. Lớp bị cắt: bấm "Xem thêm" một HV là 1 request, mở lại không đọc nữa. Không thêm câu SQL.

## Để bấm thử cuối
1. GVCN: mở Lịch sử, bấm "Xem thêm" một HV, xử lý một mục đã ghi nhận từ đó, xem mục chuyển sang lần xử lý đúng HV.
2. GV bộ môn: Tôi ghi, rồi lọc nhóm, xem số ở đầu tầng.
3. Từ chuông và từ Công việc vào một HV chỉ có lịch sử: trang cuộn tới đúng nhóm.
4. Giao diện sáng: nhìn lại một lượt (ảnh đợt này chỉ chụp nền tối).

## Kết quả check
Đang chạy, ghi khi xong.
