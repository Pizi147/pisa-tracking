# Bàn giao Đợt 16b · không làm chung nhiều HV (N374)

Nhánh `claude/dot-16b-go-lam-chung`, đã gộp main `e3e1bfd89` (có 16a, 21a), chưa có PR. Bảng thao tác: `khop-khac-dot-16.md`.

## Đã xong
- Phương án: bỏ bảng ghi một lần cho nhiều HV, nút "Xác nhận cả" và "Chọn cả". Mỗi HV một Case, lưu riêng, "HV tiếp ›" như cũ.
- Xử lý vi phạm và việc của TVV sau Meeting ở Công việc: chỉ còn panel của từng HV.
- Máy chủ: gỡ `POST /interventions/xac-nhan-pa-lo`, hoàn tác của nó, và `GET /interventions/chon-pa` (kế hoạch không nêu tên, nhưng chỉ bảng cũ gọi).
- Công việc: cột Lớp rộng sẵn 99 px, đủ mã 11 ký tự; việc đã xong tải về không đẩy cột. Mã 13 ký tự (chỉ có ở dữ liệu mẫu) vẫn làm cột giãn.
- Hướng dẫn GV: "Việc có nhiều HV" ghi mỗi HV lưu riêng.
- Nháp theo khoá mới của 16a: có phép kiểm, link cũ `/my-work/mo` dùng `key` máy chủ trả về.
- "Việc tiếp ›" đi hết HV cùng lớp, cùng loại rồi mới sang việc khác (`soSanhHanLop`, dùng chung cho Công việc và hai khung Quá hạn / Tuần này).
- `PanelBaoPhNhieu.tsx` chỉ còn Chuyển lớp.
- Trang lớp: xoá `LoYThucPanel.tsx`; Chọn nhiều chỉ còn Xác nhận cấp bậc. Panel Phối hợp SOS ở Công việc bỏ "Xác nhận n HV". Máy chủ gỡ `POST /classes/:id/y-thuc/lo/xu-ly` và hàm `loXuLy`.
- Đợt 18 (hộp "lần xử lý còn dở", giới hạn 8 vi phạm) nằm ở `XacNhanXuLyPanel.tsx`, không chung mã với bảng cũ: giữ nguyên.
- Đợt 22 Việc 10 (commit riêng): chip Ý thức ở Học viên & Lớp (`DanhSachHvLop.tsx`, không phải `DanhSachViec.tsx`) mở panel của trang.

## Phép kiểm cũ đã bỏ (canh thứ không còn)
N272 (a7) ô chung · Đợt 8 nhãn nội dung GV · D11-40, D11-45 chọn PA cả nhóm · OV13c-8 dừng khi sắp hết giờ (chỉ có ở lô) · hai phép đo tốc độ của lô. Các ca còn lại chuyển sang từng HV. Phép đo mới: xác nhận PA một HV ≤ 80 câu SQL trên dữ liệu ×3 (đo được 74).

Ở trang lớp: ca xử lý chung chuyển sang từng HV (OV13d-1, -3, -4, -6; SVYT-K12; S4-LUAT ③; N301). Bỏ 18b-18, TEPXL-LO, WLBC-4, WLBC-9, RA-LUONG-11, OV13d-2 vì đường một HV đã có ca riêng canh cùng luật.

## Kết quả kiểm
- Kiểm kiểu hai bên 0 lỗi; mọi `kiem-*` đạt. Kết quả phép kiểm và tốc độ trên bản đã gộp main: xem mô tả PR.
- Bản chép dữ liệu: Công việc, Case, tab Ý thức, chip Ý thức, Phối hợp SOS mở không lỗi. Lưu xử lý một HV: trang không tải lại, sang HV kế cùng lớp, dòng vừa xong xuống Đã hoàn thành.
- Chip Ý thức: đang gõ mà danh sách tải lại, không còn HV nào, panel và chữ vẫn nguyên.
- Tab trong panel Case: 32 ô, ô nào cũng có viền; `CaseLo.tsx` không phải sửa.

## Để sau
- Chữ viết tắt ở ô Phụ trách hiện "T(" khi tên có "(bạn)"; có từ trước.

## Để bấm thử cuối
- GV có dòng "Xác nhận PA · n HV": xác nhận HV đầu, sang HV kế, Hoàn tác một HV; HV khác giữ nguyên.
- HV thiếu Mô tả: chọn PA bị chặn, viết Mô tả xong thì chọn được.
- Đi hết danh sách HV trong panel Phương án chỉ bằng bàn phím, thấy viền ở ô đang đứng.
- GVCN, lớp có vi phạm chờ xử lý: Chọn nhiều chỉ còn Xác nhận cấp bậc; xử lý từng HV ở dòng.
- TVV có nhiều HV cùng lớp: xong một HV bấm "Việc tiếp ›" sang HV kế cùng lớp.
- Học viên & Lớp: bấm chip Ý thức, Xác nhận xử lý, lưu; danh sách tải lại, panel vẫn hiện kết quả.
