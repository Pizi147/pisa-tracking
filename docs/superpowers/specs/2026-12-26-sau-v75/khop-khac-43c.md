# Khớp, khác: 43c, khung việc vừa giao ở các luồng còn lại

Khung duyệt: `thiet-ke/v75` màn 5, 11; ô Chọn TVV ở màn 7. Ảnh cặp ở scratchpad của phiên, không commit.

## 1. Khung → thành phần

| Khung | Thành phần web | Kết quả |
|---|---|---|
| Màn 5: "✓ Đã giao 4 việc", ô Trao đổi với PH và ba ô Mô tả Case | `HangVuaSinh`, `KhungViecChung` (`kyNang`) | KHỚP |
| Màn 5: ô ghi mã kỹ năng "R", "W1" thành nhãn riêng | tên việc "Mô tả Case · R" | KHÁC nhẹ, cùng chữ, không có nền nhãn |
| Màn 11: bấm Chuyển lớp thì hiện việc vừa giao | `ChuyenLopPanel` → khung việc chính Chuyển lớp | KHỚP |
| Màn 11: danh sách "Việc tự giao" nằm ngay trong form, nút "Chuyển lớp, giao 4 việc" | hộp "sẽ giao n việc", chờ 5 giây | KHÁC, giữ N367, N499 ⑦ |
| Màn 7: ô "Chọn TVV" trong dòng HV | `OTvvTaiDong` ở `TangViPham` | KHỚP |

## 2. Thao tác TRƯỚC → SAU

| Thao tác | Trước | Sau | |
|---|---|---|---|
| Hộp "sẽ giao n việc", chờ 5 giây, "Chỉ lưu" | Có | Như cũ | GIỮ |
| Chuyển lớp, thêm HV, lộ trình mới, học tiếp, quay lại, kết thúc, thi thật | Thông báo, Hoàn tác | Có giao việc: khung việc chính, Hoàn tác ở đầu khung. Không giao việc: thông báo như cũ | ĐỔI |
| Đổi GV | Thông báo, Hoàn tác; khung Thông tin lớp còn mở | Đóng khung đó, mở khung việc Đổi GV | ĐỔI |
| Đổi GV khi phần khác của khung còn chữ chưa lưu | Thông báo | Ở lại, thông báo thêm "Xem việc" | GIỮ + THÊM |
| Chốt cuối khoá | Dải kết quả, Hoàn tác | Dải giữ nguyên, thêm khung việc. Trong panel Công việc còn dòng đang sửa thì ở lại, có "Xem việc" | ĐỔI |
| Duyệt một thẻ | Thông báo, sang thẻ kế | Khung việc khi có giao việc; danh sách ở dưới vẫn sang thẻ kế | ĐỔI |
| Từ chối, trả lời, duyệt nhiều | Thông báo | Như cũ | GIỮ |
| Xét kỳ vọng, đợt Báo cáo PH, đổi người xếp lịch | Thông báo | Thông báo thêm "Xem việc" | THÊM |
| Nhập điểm làm lượt ra SOS | Không báo | Dòng nhỏ "SOS · {HV} · Xem việc", không chuyển con trỏ | THÊM |
| Dòng HV đang chờ báo PH mà chưa có TVV | Mở việc rồi mới chọn | Chọn ngay trong dòng, "✓ Đã lưu · Hoàn tác" | THÊM |
| Lần Head giữ bậc ở Tuyến, Lịch sử | Ghi tên bậc đang giữ | "Không nâng bậc VP" | ĐỔI |
