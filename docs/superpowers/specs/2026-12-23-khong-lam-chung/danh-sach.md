# Công việc: việc nào gộp, việc nào làm lẻ từng HV (N374)

Rà bằng đọc code main `020cac5b3`, 23/12; chưa mở web bấm từng chỗ. Luật của chủ SP (23/12): việc có tuyến riêng của HV thì làm lẻ; việc mà thông tin giữa các HV gần như trùng nhau thì PTA đề xuất gộp, chủ SP chọn; còn lại bỏ gộp.

"Lẻ" = mỗi HV một dòng ở Công việc, mở ra đúng panel một HV đang có. Không bảng nhiều HV, không nút "n HV".

## A. Gộp

| Việc | Thông tin trùng nhau | Trạng thái |
|---|---|---|
| Trao đổi với PH · Chuyển lớp | Cùng lớp mới, cùng tuần vào; ghi kết quả chung, HV nào khác thì sửa riêng | Chủ SP chọn gộp (23/12) |
| Bổ sung hồ sơ thiếu | Cùng loại ô còn trống; một dòng, điền lần lượt từng HV | Chủ SP chọn gộp (23/12) |
| Xác nhận cấp bậc vi phạm HV cũ | Cùng một câu hỏi cho cả lớp | Giữ (chủ SP 23/12, số 5) |
| Bàn giao khi chuyển lớp, "Dùng cho n HV chưa ghi" | Cùng lớp cũ, lớp mới | Giữ (số 6) |
| Xét kỳ vọng sau lên FT | Cùng lớp nguồn, kết luận riêng từng HV | Giữ (số 7) |
| Chờ duyệt, tick nhiều yêu cầu | Cùng loại yêu cầu | Giữ (số 8) |

Việc vốn của cả lớp, không phải gộp nhiều HV, để nguyên: Nhập điểm, Chấm Speaking, viết Báo cáo PH, chốt lộ trình lên FT, Nhận thông tin (BPXL), nhận xét lớp khi đổi GV.

Nút "+ Task" chọn nhiều HV lúc ghi vi phạm, báo tình hình (tối đa 8 HV) để nguyên: đây là lúc tạo, mỗi HV ra một việc riêng.

## B. Lẻ từng HV (N409, 24/12: hiện chung một dòng "n HV", làm riêng từng HV; Đợt 25d)

| Việc | Vì sao không trùng |
|---|---|
| Trao đổi với PH · Vi phạm, Nhắc nhở, Tình hình học tập, Phối hợp SOS, Kết quả Test, sau họp | Mỗi PH nghe một chuyện, nói lại một kiểu |
| Phối hợp SOS (GVCN) | Nằm trong tuyến SOS của HV |
| Xử lý vi phạm, Sửa vi phạm bị trả lại, Tình hình học tập (TVV hỏi) | Lỗi và cách xử lý khác nhau |
| Kết quả thi thật, Chọn bước tiếp | Điểm và hướng đi của từng HV |
| MT sau ngày thi, Xếp lịch MT | Ngày thi khác nhau |

Tab Vi phạm ở hồ sơ lớp có nút chọn nhiều HV để xử lý chung (`ClassYThucCard`, cùng bảng `LoYThucPanel`): bỏ theo, giữ phần cấp bậc.

## C. Case

Theo lời riêng của chủ SP cho tuyến Case: cùng loại việc, cùng lớp, cùng kỹ năng thì một dòng, mở ra có danh sách HV ở cạnh; mỗi HV tự ghi, tự lưu. Bỏ "Chọn cả n HV", "Xác nhận cả n HV" (bảng `XacNhanPaLo`).

## Số dòng tăng bao nhiêu

Đếm trên bản chép 18/12, 74 người có việc, chỉ tính phần B:

- Cả hệ thống thêm 104 dòng, 18 người thấy thay đổi. Mức giữa mỗi người 18 → 20 dòng.
- Nhiều nhất là TVV: 26 → 47, 17 → 34, 17 → 29, 13 → 22. GV nhiều nhất 30 → 36.
- Các HV cùng lớp, cùng hạn vẫn nằm liền nhau (`soSanhDongViec`).

## Cho kế hoạch Đợt 16

- Việc phần B không vào khoá gộp (`shared/domain/gopViec.ts` `khoaGopCua`); Trao đổi với PH chỉ còn loại `chuyen_lop`, khoá thêm tuần vào; việc báo huỷ chuyển lớp không chung dòng với việc báo chuyển lớp.
- Link chuông và Nhắc việc đã gửi mang khoá gộp cũ phải mở được đúng việc (`khoaGopCu`, `server/src/worklist/moViec.ts`).
- Gỡ `LoXacNhan`, phần xử lý chung của `LoYThucPanel`, `XacNhanPaLo`; `PanelBaoPhNhieu` chỉ còn Chuyển lớp.
- Không có bố cục mới: panel một HV, khung Case có danh sách HV, panel Chuyển lớp đều có sẵn. Không cần mockup v61.
