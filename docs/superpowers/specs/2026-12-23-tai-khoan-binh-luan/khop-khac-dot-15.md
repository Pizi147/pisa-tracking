# Khớp / khác · Đợt 15

Khung: `thiet-ke/v59/tai-khoan-binh-luan.html` mục `dk`, `qmk`, `thu`. Ảnh cặp 1440 nền tối và sáng (`-dark`, `-light`) ở scratchpad, không commit (K14).

## Khung → thành phần → ảnh

| Khung | Thành phần | Ảnh | Kết quả |
|---|---|---|---|
| `dk` 1. Điền thông tin | `WelcomePage.tsx` form Đăng ký | `cap-dk-1` | KHỚP |
| `dk` 2. Nhập mã, đủ 6 số là vào | `MaXacNhan.tsx` | `cap-dk-2` | KHỚP |
| `dk` Thư nhận được | `maXacNhan.ts` + `khungThu` | `thu-ma-600`, `thu-ma-360` | KHỚP |
| `dk` Sai mã | `MaXacNhan.tsx` | `cap-dk-sai` | KHỚP; còn trong 60 giây thì ghi "Gửi lại sau" như khung 2 |
| `dk` Mã quá 10 phút | `MaXacNhan.tsx` | `cap-dk-het` | KHỚP; còn trong 60 giây thì nút ghi "Gửi lại sau" |
| `dk` Email đã có tài khoản | `WelcomePage.tsx` | `cap-dk-daco` | KHỚP |
| `qmk` 1. Ở màn đăng nhập | `WelcomePage.tsx` | `cap-qmk-1` | KHỚP |
| `qmk` 2. Nhận mã | `WelcomePage.tsx` | `cap-qmk-2` | KHỚP |
| `qmk` 3. Nhập mã | `MaXacNhan.tsx` | `cap-qmk-3` | KHỚP |
| `qmk` 4. Mật khẩu mới | `WelcomePage.tsx` | `cap-qmk-4` | KHỚP |
| `thu` Thư 7 giờ sáng thứ Hai | `ops/thuNhacViec.ts` | `thu-dai-600`, `thu-vua-360` | KHỚP; đầu thư (tiêu đề, người gửi) do Gmail vẽ |

Khác khung có chủ ý:
- Khung trang đăng nhập thu từ `max-w-3xl` còn `max-w-xl`; tab demo của máy dev giữ rộng.
- Vai trò, chi nhánh, kỹ năng giữ kiểu ô chọn sẵn có của app (có ✓ khi chọn).
- Bước nhập mã và mật khẩu mới của Quên mật khẩu có thêm "Về đăng nhập".
- Sai đủ 5 lần ghi "Mã đã sai 5 lần" (khung không vẽ), ảnh `lai-sai-5`.
- "Nhận mã" tắt khi vai bắt buộc chi nhánh mà chưa chọn chi nhánh.
- N376: dưới "Nhận mã" có dòng "Còn thiếu: …" khi đã gõ mà chưa đủ ô, ảnh `n376-dk-con-thieu`, `n376-dk-du`.
- N376: hộp đăng nhập lại điền sẵn email, ảnh `n376-dang-nhap-lai`.
- Đủ 6 số mà mất mạng thì có "Thử lại" (khung không vẽ).
- Thư: tên việc có kèm ký hiệu kỹ năng và kỳ test ("Nhập điểm MT1 L R"); việc nhiều HV ghi "lớp · 4 HV".

## Thao tác TRƯỚC → SAU

| Trước | Sau |
|---|---|
| Đăng ký xong chờ Quản trị duyệt | Nhập mã 6 số là vào ngay |
| Chuông "đăng ký mới" cho Quản trị | Bỏ, không ai phải duyệt; chuông cũ để yên |
| Quên mật khẩu: nhờ Quản trị đặt lại | Tự đặt lại bằng mã; nút của Quản trị vẫn còn |
| Hộp đăng nhập lại chỉ có mật khẩu | Thêm "Quên mật khẩu?", xong quay về đúng trang |
| Quản trị sửa kỹ năng giảng dạy cho mọi vai | Chỉ người có vai Giáo viên; kỹ năng đã lưu để yên |
| Hồ sơ cá nhân: câu "nhờ Quản trị hệ thống đặt lại" (chỉ bản demo) | Bỏ, vì tự lấy lại được |
| Khối chờ duyệt ở trang Tài khoản | Giữ, chỉ hiện khi còn đơn cũ |
| Không có thư nhắc | 7 giờ sáng thứ Hai, mỗi người một thư |
| Đăng nhập, đăng xuất, Vào nhanh, tab demo | Giữ nguyên |

## Câu hỏi logic (K19)

Đợt này không sinh việc, không đổi tuyến, không đổi trạng thái việc; nhóm A, B, C, D, G không áp dụng trừ các dòng dưới.

| Mã câu | Trả lời | Phép kiểm |
|---|---|---|
| A4 | Chạy lại thư nhắc không gửi hai lần: khoá (người, tuần) giữ chỗ trước khi gửi | `D15-5 · Mỗi người một thư mỗi tuần` |
| F4 | Head tự đăng ký ở chi nhánh đã có Head: việc ở nguyên Head cũ; gỡ hoặc khoá Head cũ thì sang người mới; chi nhánh trống thì nhận ngay | `D15 · N376` |
| C3 | Số quá hạn trong thư = số trên trang Công việc của chính người đó, cùng hàm `donViDem` | `D15-5 · GV, TVV, Head`; bản chép 85 / 85 tài khoản khớp |
| C4 | Một thư hỏng không chặn người khác; người hỏng nhận ở lượt sau | `D15-5 · Lỗi giữa chừng` |
| F2 | Mỗi lỗi có bước tiếp: Gửi lại mã, Đăng nhập, Quên mật khẩu, Đăng ký, Liên hệ Quản trị | bấm thử, ảnh |
| F3 | Vai ngoài danh sách tự đăng ký, thiếu mã, tài khoản khoá: máy chủ chặn khi gọi thẳng | `D15-3`, `D15-4` |
| H1 | Thư dùng `myWork` + `donViDem` của web, không có cách đếm riêng | `D15-5 · GV, TVV, Head` |
| I1 | Migrate chạy hai lần: lần hai không đổi gì; chỉ thêm bảng `ma_xac_nhan`, `thu_nhac` | `D15-2`, `D15-5 · Bảng thu_nhac`; bản chép integrity ok |
| U9 | Đăng ký: "tôi vào bằng gì, vai gì, ở đâu". Mã: "gửi tới đâu, bao lâu, sai thì sao" | bấm thử |
| U19 | Đăng ký một form + sáu số; dán mã là vào, không thêm nút | bấm thử |
| U21 | Mã hết hạn, mất mạng, bấm "Đổi": chữ đã gõ còn nguyên | bấm thử |
