# Đợt 97 · Nhân bản việc giao tay (N639)

Model: Opus bản mới nhất · high (phương án B: Sonnet bản mới nhất · high). Loại: lớn vừa, thao tác mới theo khung nháp sẵn có, không cần mockup (K10). Không migrate. Không đổi quyền xem, quyền giao.
Luật: N639, N226 (thiết kế đã duyệt 15/12: `docs/superpowers/specs/2026-12-15-overhaul-viec-tay/01-thiet-ke.md` mục 6.5), N62, N273, N287, N326, N478.

## Hiện trạng (đã đọc mã 02/01)
- Thiết kế Nhân bản duyệt từ 15/12 nhưng **web chưa có nút**. Máy chủ mới có một phần: `createMgmtTask` nhận `tepTu` (chép dòng tệp của việc nguồn, cùng khoá kho) cho việc chính; việc con gộp (`ViecConGop`) chưa nhận.
- Khung nháp `PanelViecNhap.tsx` (`FormNhap`) đủ mọi ô cần chép, gồm việc con, nhưng mới điền sẵn được `lienQuan`, `defaultGroup`.
- `mgmtTaskDetail` không trả đủ mô tả, người theo dõi, lịch lặp, tệp của từng việc con.

## Làm

### 1. Máy chủ: một đường đọc bản nháp
`GET /mgmt-tasks/:id/nhan-ban`: trả đủ để điền nháp, **một request**, số câu không tăng theo số việc con.

| Chép | Không chép |
|---|---|
| Tên, mô tả (kèm ảnh trong mô tả), Hạng mục, Loại việc | Kết quả, bình luận, lịch sử |
| Người phụ trách | Dấu xong, dừng, tiến độ |
| **Mọi người đang theo dõi** lúc bấm, gồm người giao của việc gốc | Đề nghị hạn, tin báo |
| **Hạn và giờ, giữ nguyên** | Mã việc, người giao (người giao bản mới là người bấm) |
| Khẩn, lặp lại, Liên quan (lớp, HV), tệp | Nối với báo cáo kỳ họp |
| **Từng việc con**: tên, mô tả, người phụ trách, người theo dõi, hạn, giờ, Khẩn, lặp, Liên quan, tệp | |

1. Chỉ việc giao tay. Việc máy sinh: 400, web không hiện mục này.
2. Ai xem được nội dung việc (`quyenXem`) thì nhân bản được. Việc con mà người bấm không xem được thì không trả; trả `boQua: n` để web nói ra.
3. Người đã nghỉ: người phụ trách để trống, người theo dõi bỏ ra; trả tên trong `daNghi` để web nói ra.
4. Việc con đã xong, đã dừng vẫn chép, bản mới ở trạng thái chưa làm. Trần 20 việc con như khi giao; nhiều hơn thì báo rõ, không cắt lặng.
5. `ViecConGop` nhận thêm `tepTu`, cùng phép kiểm quyền tệp như việc chính. Chép tệp giữ cột `khoi` (ảnh trong mô tả), bỏ tệp của ô Kết quả.

### 2. Web
1. ⋯ của khung việc giao tay có mục **Nhân bản**, đứng ngay trên "Dừng việc…". Hiện cả khi việc đã xong, đã dừng, cả với người chỉ theo dõi.
2. Bấm vào: khung đang mở đổi thành **nháp** ngay tại chỗ (`FormNhap`), điền sẵn mọi thứ, tên thêm " (bản sao)", con trỏ ở ô tên. Sửa gì cũng được, bấm **Giao việc** mới tạo. Chưa giao thì không ai nhận tin.
3. Theo dõi điền đúng danh sách của việc gốc, coi như người dùng đã chọn (`theoSua`), không để gợi ý theo HV ghi đè.
4. Hạn đã qua vẫn điền đúng ngày cũ, hiện màu quá hạn như mọi ô hạn; không chặn Giao việc.
5. Tệp của việc gốc hiện trong danh sách tệp của nháp, bỏ ra được; gửi bằng `tepTu`, không tải lại.
6. Có người đã nghỉ hoặc việc con không xem được: một dòng ở chỗ báo của nháp, ví dụ "Bỏ {tên}: đã nghỉ".
7. Đóng nháp thì về lại việc gốc. Chưa sửa gì thì đóng không hỏi. Giao xong mở việc mới, có "Đã giao việc · Hoàn tác" như khi giao mới; Hoàn tác không đụng việc gốc và tệp của việc gốc.
8. Nhân bản một **việc con**: nháp là việc con mới của cùng việc chính, giao bằng `parentTaskId` / `chaLoai` / `chaKhoa` sẵn có. Người bấm không được thêm việc con ở đó thì không hiện mục Nhân bản ở việc con.

### 3. Hướng dẫn
Thêm một câu về Nhân bản vào bài giao việc trong "?" và Manual, cùng chỗ nói về "+ Task".

**Không làm:** nhân bản nhiều việc một lúc · mẫu việc lưu sẵn · dời hạn tự động · đổi ô Sửa nội dung, quyền sửa, tin báo (Đợt 96 đang làm ở cùng tệp `MgmtTasksPage.tsx`, `mgmttasks.ts`: chỉ thêm đúng chỗ của mình, không dọn hay sắp lại mã quanh đó).

## Kiểm
- Chép đủ: việc có 3 việc con, mỗi việc con khác người, hạn có giờ, người theo dõi, tệp; so từng trường của bản mới với bản gốc.
- Việc đã xong, đã dừng, quá hạn, lặp (ngày, tuần, tháng), Khẩn, có lớp, có nhiều HV, tự giao cho mình.
- Người bấm: người giao · người phụ trách · người chỉ theo dõi · Head · Quản trị · người không xem được (403, không lộ tên) · việc con không xem được · tệp của việc khác (403).
- Người đã nghỉ ở cả ba chỗ. Đóng nháp không tạo gì, không tin. Bấm Giao hai lần ra một việc. Mất mạng rồi Thử lại. Xoá tệp, Hoàn tác ở bản mới: tệp của bản gốc còn mở được.
- Mỗi người nhận một tin "Việc mới" cho một lần giao, như khi giao mới.
- Tốc độ + compute: đường đọc mới có trần ở `tocDoDuong.ts`, đo với 1 và 20 việc con ra cùng số câu.
- Mô tả PR có bảng K19 (Công việc, sinh việc, chuông). Ảnh 1440 và 1280, nền tối: ⋯ đang mở; nháp vừa điền, có việc con và tệp; bản mới sau khi giao; nhân bản một việc con.

## PTA tự quyết, báo chủ SP
- Bấm Nhân bản ra bản nháp để xem lại rồi mới giao, không tạo ngay (đúng thiết kế đã duyệt).
- Hạn giữ nguyên kể cả khi đã qua.
