# Khớp, khác: 43a-1, đầu Hồ sơ HV và hai tab

Khung duyệt: `thiet-ke/v75` màn 6 (`y/b-1-ho-so.js`, `y/b-1-dung-chung.js`). Ảnh ở scratchpad của phiên, không commit.

## 1. Khung → thành phần

| Khung | Thành phần web | Kết quả |
|---|---|---|
| Quay lại về lớp, ‹ n/N › ngay sau tên | `dichVe`, `StudentDetailPage` | KHỚP |
| Hàng người: Lớp · TVV, GVCN và GV từng môn, Liên hệ | `DauHoSo` `.hs-nguoi` | KHỚP; thêm "tuần vào lớp – nay" web đang có |
| Điểm: Overall · Kỳ vọng · Thiếu nhiều nhất, một hàng | `DuongToiTarget` | KHỚP |
| SOS, PA, vạch ngăn; nhóm rỗng thì bỏ | `NhomSosPa` | KHỚP; thêm "Không SOS" theo phiếu |
| Hộp PA | `HopNeo` trong `NhomSosPa` | KHỚP; web thêm cột người giữ |
| Chip SOS ở đầu hồ sơ | cao 28 px như khung | chữ 14 px theo thang chữ (K-CHU-1), không lấy 15 px |
| Ý thức: bậc, n chờ xử lý | `NhomYThuc` | KHỚP |
| Đường tới Target, khối Công việc | giữ | GIỮ |
| Bốn tab | ba tab; Hành trình ở 43a-2 | KHÁC theo phiếu |
| Số trên tab Ý thức | `soTabYThuc` | KHỚP; web tô vàng, đỏ khi tới hạn; tab Tình hình cũng có số |
| Khai cấp bậc, + Vi phạm bên phải, rồi Bậc, Cần xử lý | `StudentYThucSection` `phan="vi-pham"` | KHỚP |
| Thẻ SOS trên, Tình hình học tập dưới | `KhoiPhoiHop`, thẻ Tình hình | KHỚP thứ tự; ruột thẻ giữ như nay |
| "SOS cũ n" gập, bảng các đợt | `BangSosCu` | KHÁC: tên theo phiếu, cột theo Hồ sơ Lớp |
| "Đã hết SOS" | "Không SOS" | KHÁC theo N506 ④ |
| Bảng Tình hình học tập, "+ Tình hình" | dòng và hai nút Hỏi / Báo như nay | KHÁC, giữ thao tác [XM 13] |

## 2. Thao tác TRƯỚC → SAU

| Thao tác | Trước | Sau | |
|---|---|---|---|
| Quay lại | Về trang vừa đứng, menu "Các bước" | Về lớp; nút lùi của trình duyệt vẫn về trang trước | ĐỔI |
| HV trước, HV sau | Bên phải | Ngay sau tên | ĐỔI CHỖ |
| Tên lượt cạnh Overall | Chữ, không bấm được | Bấm mở phiếu MT tại chỗ (Fast Track) | THÊM |
| Bấm SOS, PA | Không có ở đầu trang | Mở tuyến; hộp PA, bấm dòng mở Case | THÊM |
| Ô Ý thức | Ở đầu thẻ, bấm sang tab Ý thức & Phối hợp | Nhóm thứ ba sau dãy điểm, bấm sang tab Ý thức - Vi phạm | ĐỔI CHỖ |
| Đọc bàn giao, lớp trước | Ở dải và Công việc | Thêm ở hàng người | THÊM |
| Hai tab con Vi phạm, Tình hình học tập | Trong một tab | Hai tab lớn | ĐỔI CHỖ |
| Khai, Sửa cấp bậc, + Vi phạm, Xử lý, Khôi phục, lọc lịch sử | Tab con Vi phạm | Tab Ý thức - Vi phạm | GIỮ |
| Hỏi, Báo, Sửa, Rút tình hình | Tab con Tình hình | Tab Tình hình học tập - SOS | GIỮ |
| Lượt Phối hợp SOS: bung tuyến, Mở việc, Chỉ lượt chưa xong | Mọi lượt một danh sách | Như cũ; lượt cũ đã xong ở thanh gập | ĐỔI CHỖ |
| Link cũ `sub=`, `mo=xu-ly`, `vp=` | Mở tab con | Mở đúng tab lớn | GIỮ |
| BPXL | Học thuật, Phối hợp SOS | Như cũ | GIỮ |
| Khung "Ý thức · HV" ở Báo cáo PH | Hai tab con | Hai tab trong khung | GIỮ |
