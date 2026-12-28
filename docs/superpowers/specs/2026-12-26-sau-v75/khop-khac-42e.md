# Khớp, khác: 42e, khung việc vừa sinh

Khung duyệt: `thiet-ke/v75` màn 2, 5, 7 (`C.vuaGiao` ở `y/c-0-chung.js`, `.c-vg` ở `y/c-0-chung.css`, `y/a-4-sos.js`, `y/b-1-tinh.js`, `y/b-2-vi-pham.js`). Ảnh ở scratchpad của phiên, không commit: 17 trạng thái, phần lớn đủ 1440 và 1280, tối và sáng; cặp khung và web: `cap-khung-web-1440-toi`, `cap-khung-web-1440-sang`.

## 1. Khung → thành phần

| Khung | Thành phần web | Kết quả |
|---|---|---|
| Lưu xong thì khung việc vừa giao hiện ngay trên màn đang đứng | `KhungVuaSinh` (App) | KHỚP |
| Dòng "✓ Đã giao cho {tên}", Hoàn tác sát phải | `HangVuaSinh` `.c-vg` | KHỚP |
| "Đã giao n việc", lưới chọn việc, ô đang mở có nền và gạch dưới | `.c-vg-ds` | KHỚP |
| Mỗi việc một ô | nhiều HV cùng một loại việc: lưới tên HV; nhiều loại: ô "n HV", bấm ra từng HV | KHÁC theo N409 |
| Lưới dài | quá bốn hàng thì cuộn trong lưới, hàng thứ năm hiện nửa | THÊM, khung không vẽ |
| Xử lý xong thì đóng form, bật khung việc TVV | Ở lại lần vừa lưu, hàng việc vừa giao ở đầu khung | KHÁC, PTA chốt ① 26/12 |
| Gửi Head thì bật khung thẻ Duyệt | Giữ thông báo và Tuyến | KHÁC, PTA chốt ② |
| Mở tuyến SOS: hàng vừa giao, bước mới tô nền | `ThanViec` + `useBuocMoi`, `.tb.moi` | KHỚP; dòng Kỹ năng (Case) chưa có trong hàng, để 43c |
| Tuyến tình hình học tập ba bước | `KhoiTuyen` | KHỚP |
| Tiêu đề "Việc · HV" | giữ đầu khung chung của web | KHÁC, giữ khuôn panel chung |

## 2. Thao tác TRƯỚC → SAU

| Thao tác | Trước | Sau | |
|---|---|---|---|
| Ghi vi phạm (một, nhiều HV) | Thông báo, Hoàn tác | Khung việc, Hoàn tác ở đầu khung | ĐỔI |
| Vi phạm vào lần đang có | "Mở lần", Hoàn tác | Như cũ; lẫn HV mới thì ghi thêm "n HV vào lần đang có" | GIỮ |
| GVCN ghi rồi sang Xử lý; GVCN chỉ ghi nhận | Form Xử lý; thông báo | Như cũ | GIỮ |
| Lưu xử lý | Ở lại, thông báo | Ở lại, hàng việc vừa giao kèm Hoàn tác | ĐỔI |
| Lưu và sang việc kế | Thông báo | Như cũ | GIỮ |
| Gửi Head duyệt | Thông báo | Như cũ; người gửi có quyền áp thẳng thì có hàng việc vừa giao | GIỮ |
| Thu hồi, nhờ TVV báo lại PH | Thông báo | Hàng việc vừa giao, khung tự cuộn tới | ĐỔI |
| Thu hồi khi chưa báo PH | Thông báo | Như cũ | GIỮ |
| Trả lại vi phạm, trả lại lần xử lý | Thông báo hoặc dải trong khung | Khung việc Sửa tại chỗ; Hoàn tác (60 giây) thì về lại việc đang làm. Đang có chữ dở ở ô khác thì không rời đi, báo như cũ | ĐỔI |
| TVV hỏi, GV gửi tình hình | Thông báo | Khung việc | ĐỔI |
| GVCN trả lời tình hình | Việc xong, TVV chỉ có tin | Việc xong, TVV có việc báo lại PH; khung ghi "Đã giao cho {TVV}" | ĐỔI |
| Mở tuyến SOS, Đổi bước | Thông báo Hoàn tác | Hàng đầu khung, "Phần bỏ chờ Head duyệt" nằm cùng hàng | ĐỔI |
| Hộp "sẽ giao n việc", chờ 5 giây, "Chỉ lưu"; + Task, + Việc con | Có | Giữ nguyên | GIỮ |
