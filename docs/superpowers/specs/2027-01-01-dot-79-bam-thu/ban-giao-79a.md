# Bàn giao Đợt 79a · Sửa lỗi bấm thử nhóm Công việc

Nhánh `claude/dot-79a-sua-cong-viec`, nền `80e472b89`. Chưa push, chưa chạy `npm run check` đầy đủ. Không migrate, không đổi luật.

## Lỗi · gốc · cách sửa · phép kiểm
| Lỗi | Gốc | Cách sửa | Phép kiểm |
|---|---|---|---|
| 1. Mở lại rồi Hoàn tác thì ngày xong thành hôm nay | Hoàn tác bấm Hoàn thành lại từ đầu; ngày cũ phải nhờ web gửi, mà chỉ Trao đổi với PH gửi | Máy chủ chụp các dòng lần Mở lại đổi (`ghi_dao`, loại `mo_lai_viec`), Hoàn tác trả đúng các dòng đó: ngày, người làm, kết quả, hạn, tin, lần báo PH. Web thôi gửi ngày; máy chủ bỏ qua ngày nếu có ai gửi | 79a-1, 79a-2, 79a-3, 79a-5 |
| 2. Hoàn tác không rút tin "Có kết quả" | `ghiMoLaiPhoiHop` thiếu bước rút tin; Tình hình học tập, Nhận thông tin, Trao đổi với PH về tình hình cũng thiếu một phần | Rút tin chưa đọc ở mọi loại. Tin đã đọc giữ | 79a-4 |
| 3. Nhắc việc có hai dòng SOS giống hệt | Nhóm "Phối hợp SOS" gom chung, dòng chỉ ghi tên HV | Dòng việc con có thêm tên việc ở hàng dưới, cùng hàm tên với Công việc | 79a-6 |
| 4. Mở SOS từ Nhắc việc thì mất "Bạn cần làm", tên bước không bấm được | Nơi vẽ khung việc phải tự cấp bộ mở bước; sáu nơi quên | `PanelViec` tự có bộ mở (`MoBuocTaiCho`) khi nơi gọi không cấp. Sửa luôn cột Công việc của lớp, danh sách HV, hồ sơ một HV, Tổng quan, Case mở việc SOS. Đang theo dõi dùng chung bộ này | 79a-7, prRa20b |
| 5a. Tự mở lại việc của mình thì hiện "✓ Đã giao cho bạn" | Bước từ xong về đang chạy bị coi là việc mới | Bước đã xong mà chạy lại thì không tính là việc vừa giao | 79a-8 |
| 5b. Hoàn tác thêm một lần báo PH trùng | Cùng gốc lỗi 1 | Hết theo lỗi 1 | 79a-1, 79a-3 |
| 5c. Hồ sơ HV ghi "Đã trao đổi với HV" | Chữ viết cứng | Ghi tên bước ("GVCN meeting với HV 07/09/26") | 79a-8 |
| 5d. Lead đổi chi nhánh, số ở menu đứng yên | Không phải chủ ý: hàm chọn đường cho số ở menu kể thiếu CX và Lead, nên hai vai này bị coi như GV | Một hàm `duongViecCua`, thêm CX, Lead TVV, Lead BPXL. Cách đếm giữ nguyên | 79a-8 |
| 5e. Tên người dài đẩy "+ Task" xuống hàng | Tiêu đề không được co khi có ô chi nhánh | Đang xem một người: tên cắt "…", rê chuột thấy đủ | 79a-8 |

Hoàn tác "Mở lại" bị từ chối (409, báo rõ, không đè) khi: người khác bấm thay, Kết quả vừa sửa, việc đã đổi sau đó. Tự đổi hạn ở giữa thì giữ hạn mới.

## Câu [M] (K19)
| Mã | Trả lời | Phép kiểm |
|---|---|---|
| C3 | Không đổi cách đếm. Số ở menu của CX, Lead nay cùng đường với trang | 79a-8, prChuongV2 |
| D1 | Nhắc việc, lớp, hồ sơ, Tổng quan ra cùng khung, cùng thao tác với Công việc | 79a-7 |
| D6 | Mở lại rồi Hoàn tác: tuyến ghi đúng ngày, người của lần đó | 79a-1, 79a-2 |
| E5 | Trả đủ: so mọi bảng trước và sau, chỉ khác nhật ký và lịch sử đổi hạn | 79a-1, 79a-2, 79a-3 |
| F3 | Quyền không đổi. Chỉ người vừa mở lại được Hoàn tác | 79a-3 |
| G3 | Việc sinh kèm (báo PH, phần họp) về đúng như trước | 79a-1, 79a-2 |
| H1 | Một hàm trả nguyên cho năm loại việc; tin "đã xong" không còn khi việc đã mở | 79a-4 |

## Đã thử
- Bấm thật trên demo ở 1440: GVCN (khung việc, Tuyến, Nhắc việc, cột Công việc của lớp), CVXL (Xếp lịch meeting), GĐCN (Kết quả meeting), Lead TVV hai chi nhánh (thêm 1280), hồ sơ HV.
- Bản chép dữ liệu thật (đã xoá sau khi thử): 118 lượt Mở lại rồi Hoàn tác ở năm loại việc, không lượt nào lệch.
- Mọi `kiem-*`, typecheck hai bên đạt. 188 tệp phép kiểm liên quan chạy theo cụm: tám tệp đỏ vì ghép cụm lạ, chạy riêng đều xanh; trừ `prS6fB` (soi chữ `/my-work` ở tệp cũ) và `man-gv.json` đã cập nhật.

## Tốc độ + compute
Mở lại: trần câu SQL 34 → 46 (đọc trước và sau rồi lưu bản chụp), số lượt gửi không tăng. Nhắc việc, khung việc: không thêm request khi vẽ. Số ở menu của CX, Lead: vẫn một GET, nay trùng đường với trang.

## Để bấm thử cuối
- Mở một việc có Tuyến từ Tổng quan, bấm tên bước. Demo không có việc nào như vậy ở đó nên chưa bấm tay; cùng một bộ mở với Nhắc việc.
