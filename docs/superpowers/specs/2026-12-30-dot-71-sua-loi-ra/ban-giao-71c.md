# Bàn giao Đợt 71c · Duyệt, Tổng quan, chuông, Hồ sơ cá nhân (nhóm 15, 16)

Nhánh `claude/dot-71c-duyet-tong-quan`, xếp trên `claude/dot-71e-diem-cd400f` (nền `6596da058`). Commit `2aaf09c0d` (Duyệt), `411159db5` (Tổng quan). Không migrate, không đường API mới, không mockup, không theo mẫu v80. Đợt 71h ở cùng nhánh, xem `ban-giao-71h.md`.

## PTA đã quyết về 71e
- "Nhận xét GV phụ trách" (`luuNhanXetPhuTrach`) so bản lúc mở, người khác vừa sửa thì hiện hai bản (71c-1).
- TVV đang xem HV của mình mà hết bài thiếu: "HV của bạn đã đủ" (71c-8).

## Đã sửa · nhóm 15 Duyệt, Yêu cầu của tôi

| Mã | Sau | Phép kiểm |
|---|---|---|
| K7-L07 | Head khác quyết trước: ô lý do đóng, sang thẻ kế, báo ai đã quyết | 71c-5 |
| K7-L08 | Lý do dưới mức tối thiểu báo ngay tại ô, không gửi máy chủ | 71c-3 |
| K7-L09, L16 | Esc đóng ô mà giữ chữ; bấm Từ chối lại vẫn thấy; Huỷ mới bỏ chữ | 71c-3, 4 |
| K7-L14, L21 | GV mở dòng ở Yêu cầu của tôi là đã đọc câu trả lời, chuông bớt đúng tin đó, Head thôi Hoàn tác được | 71c-2, 6 |
| K7-L19 | Yêu cầu người gửi tự rút không ghi tên họ ở Người duyệt | 71c-7 |
| K7-L20 | Thanh chọn nhiều không đẩy danh sách | ảnh |
| K7-L23 | "Kết quả PA", câu hướng dẫn chỉ đúng đường | prEn |
| K7-L26 | Đổi PA đang chờ rút được ngay tại dòng | 71c-6 |

## Đã sửa · nhóm 16 Tổng quan, đầu trang, chuông, Hồ sơ cá nhân

| Mã | Sau | Phép kiểm |
|---|---|---|
| K1-L02, L09, L23 | Khung danh sách đọc bản sống và nằm trên địa chỉ: xong một việc thì dòng và số bớt theo, quay lại đúng dòng vừa mở, nút Quay lại của trình duyệt đóng khung | 71c-13, bấm thử |
| K1-L03 | Tên loại việc thay mã máy | 71c-9 |
| K1-L06, L16, L17 | Chuông: tên HV ở tin sửa kết quả thi, không lặp câu, có tiếng Anh | 71c-10 |
| K1-L07 | Chữ dưới tên theo vai đang có | 71c-11 |
| K1-L08 | Panel Điểm chưa đủ của Admin | bấm thử |
| K1-L10, L11 | Ô tìm nhớ Enter bấm trước khi có kết quả | bấm thử |
| K1-L12, L13 | Họ tên trống, email sai báo tại ô, tắt Lưu | 71c-14 |
| K1-L18, L19, L20, L21 | Liên kết chờ biết số chi nhánh; "Xem hết" mang theo chương trình; "+ n người", "+ n lớp" có Thu gọn; đăng xuất dọn thông báo cũ | bấm thử một phần |
| L2-L05 | Ô Meeting chờ kết quả của CX đếm theo chi nhánh đang chọn | 71c-12 |

**Không làm: K1-L22 (mã thừa `PanelGvTre`, `worklist/gvTre.ts`, `/tong-quan/gv-tre`).** Người dùng không thấy, mà tám tệp phép kiểm đang gọi. Đề xuất gỡ ở một lượt dọn mã riêng.

## Sửa sau rà mã

Không bác lỗi nào. Commit `ce84d7549`; phần 71e ở commit riêng `7c356c7fb`.

| Lỗi | Sau khi sửa | Phép kiểm |
|---|---|---|
| P2-1 Khung Tổng quan ẩn việc mới lưu một phần | Dòng chỉ ẩn tới khi có bản dữ liệu mới; việc còn mở thì hiện lại | 71c-15 |
| P2-2 Việc họp của CX thiếu tên người phụ trách | Đủ tên, giờ, Khẩn như dòng ở Công việc. `ganTenNguoi` nằm trong tệp cấm nên tên điền tại `hvCuaToi.ts` | 71c-12 |
| P3-1 `hop=1` trả cho người không xem hết việc | Chỉ trả khi xem được hết việc; TVV không nhận | 71c-12 |
| P3-2 Chữ vừa Esc mất khi tìm hoặc kéo hẹp cửa sổ | Giữ đúng thẻ, giữ kiểu cột | 71c-16 (tìm); kéo cửa sổ: xem mã |
| P3-3 Esc ở lý do của một phần mất chữ | Giữ chữ theo từng phần; Huỷ mới bỏ | 71c-17 |
| P3-4 Head sửa câu trả lời thì không báo đã đọc lại | Đọc lại theo từng bản trả lời | 71c-18 |
| P3-5 Rút đề xuất đổi PA không Hoàn tác được, hai nút Rút | Có Hoàn tác, trả PA mới, PA gốc, Case, thẻ y như cũ; Case đã đóng hoặc có PA mới thì báo rõ, không ghi. Head tự gửi còn một nút Rút | 71c-20 (`prOv13b`) |
| P3-6 Bàn giao giật con trỏ | Đang gõ ở HV kế thì con trỏ đứng yên | 71c-19 |
| P3-7 (nghi) KET, PET hiện "140.0" | Đúng là lỗi; nay "140" | 71h-7 |
| Rà lần hai, P3: bỏ chữ để đổi bộ lọc ở Duyệt mà thẻ bên phải còn chữ cũ, lần sau lại hỏi | Thẻ dựng lại, trống chữ, không hỏi lại | 71c-16 |

## Tốc độ
`/tong-quan/hoc-vien` của CX: trước 18 câu, sau 21 câu (`?hop=1`), 0 lượt gọi thêm, trần 31. Sau rà mã, phần `hop` tốn 6 câu thay vì 3 (tên, giờ, Khẩn; đo riêng hàm này trên dữ liệu mẫu), vẫn trong trần, `tocDo.run` 99 / 99. Vai khác không xin `hop` nên không đổi. Mở dòng đã trả lời ở Yêu cầu của tôi gửi một lần `da-doc`.

## Để bấm thử cuối
- Chuông với tin thật của từng vai; Tổng quan ở màn 1280.
- Số Meeting của CX so với Công việc › Tất cả trên bản chép dữ liệu thật (mới so trên dữ liệu mẫu).
