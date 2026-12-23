# Bàn giao Đợt 15 · Đăng ký bằng mã, quên mật khẩu, thư nhắc thứ Hai

Nhánh `claude/dot-15-tai-khoan-a7d317`, nền `a72f8ca50`. Chưa push, chưa có PR, chưa chạy check đầy đủ. Kế hoạch: `ke-hoach-dot-15.md`; khớp khung: `khop-khac-dot-15.md`.

## Việc xong

| Việc | Commit | Kết quả |
|---|---|---|
| 6 | `65477b145` | Kỹ năng giảng dạy chỉ cho người có vai Giáo viên, cả web lẫn máy chủ |
| 1 | `63a8e198b` | Gửi thư bằng Gmail của trung tâm; máy dev dùng bộ gửi giả, bản chính bỏ qua bộ giả |
| 2 | `ed8468cf5` | Mã 6 số: hạn 10 phút, sai 5 lần thì hỏng, 60 giây mới gửi lại, lưu dạng băm |
| 3 | `6af29c350` | Đăng ký bằng mã là vào ngay, bỏ bước duyệt |
| 4 | `f3421d9da` | Quên mật khẩu bằng mã, cả ở hộp đăng nhập lại; mọi máy khác bị đăng xuất |
| 5 | `0a98cabf8` | Thư nhắc việc 7 giờ sáng thứ Hai, mỗi người một thư mỗi tuần |
| Sửa sau bấm thử | `b3ff60c84` | Sáu lỗi ở mục "Người dùng bấm thử" |

## Chủ SP phải đặt trên Netlify

`MAIL_USER`, `MAIL_APP_PASSWORD`. Thiếu thì không ai đăng ký hay lấy lại mật khẩu được ("Chưa gửi được thư. Báo Quản trị.") và không có thư nhắc. Địa chỉ web (`URL`) Netlify tự cấp.

## Cần chủ SP quyết

1. **Thư nhắc có thể không kịp gửi hết.** Trên bản chính, đọc việc của một người khoảng 1,2–2,4 giây (log Netlify cũ), nên 85 người cần khoảng 100–200 giây; lịch hiện có sáu lượt, mỗi lượt 20 giây, tổng 120 giây. Đây là ước tính, chưa đo trên bản chính. Thiếu thì luôn thiếu người có tài khoản mới nhất. Khuyến nghị: thêm sáu lượt, tới 07:55 (`*/5 0 * * 1`).
2. **Head tự đăng ký nhận ngay việc của Head cũ.** Việc của chi nhánh chia cho Head phụ trách ít chi nhánh nhất (N74). Khi thử, Head mới vào là 3 việc Báo cáo PH rời Head cũ (số quá hạn 9 còn 6). Khuyến nghị: chi nhánh đã có Head thì Head tự đăng ký chưa nhận việc tới khi được giao. TVV và Chuyên viên Xếp lịch có thể giống vậy, chưa thử.
3. **Tên việc trong thư khác tên trên web ở vài loại**: "Nhập điểm" / "Mock Test", "Kết quả cuối" / "Kết quả PA", "SOS" / "Phối hợp SOS", "Cập nhật kết quả thi thật" / "Thi thật". Trang Công việc ghép tên ngay trong màn, muốn dùng chung phải tách hàm đó ra. Khuyến nghị: làm một đợt nhỏ riêng, lấy tên của web.
4. **Nâng cấp nhỏ từ bấm thử** (khuyến nghị làm hai ý đầu): hộp đăng nhập lại điền sẵn email ở Quên mật khẩu · form đăng ký nói còn thiếu gì khi "Nhận mã" chưa bấm được · bấm vào từng số để sửa mã · nút trong thư mở sẵn "Tất cả chi nhánh" · bỏ một chữ "Mật khẩu mới" lặp (khung đã duyệt vẽ lặp).

## PTA cần biết

- **Số câu SQL vượt kế hoạch.** Nhập mã đăng ký 27 câu, xin mã 11 (kế hoạch ≤ 10). Phần lớn là tạo tài khoản, cấp vai và chi nhánh, mỗi người chạy một lần. Quên mật khẩu 9 · 3 · 9. `tocDoDuong.ts` chỉ đo đường GET nên trần của các đường này nằm trong `prDot15`.
- Thư nhắc: khoảng 37 câu mỗi người trên dữ liệu mẫu (trần 40), 49 trên bản chép.
- `npm ci` trước khi check: thêm gói `nodemailer`. Không thêm gói kiểu của nó.
- Gmail nhận thư sau hơn 8 giây thì lượt sau có thể gửi lần hai. Máy sập giữa lúc giữ chỗ và gửi thì người đó mất thư tuần đó.
- Đơn cũ đang chờ duyệt vẫn thấy "đang chờ duyệt" khi đăng nhập; đăng ký lại bằng mã thì vào được bằng chính dòng cũ.
- `hoSo.ts` (`suaKyNang`) cũng đòi vai Giáo viên. Hồ sơ gửi lại đúng bộ kỹ năng cũ thì cho qua.
- Email của tài khoản đã xoá: xoá mềm đổi email thành `da-xoa-…`, nên máy chủ tra nhật ký xoá để chặn đúng như kế hoạch. Quản trị vẫn khôi phục được.

## Số đo

- Bản chép: 85 tài khoản, 64 thư, 20 người không có việc, 3,7 giây một lượt; lượt hai không gửi thêm thư nào. Số quá hạn khớp trang Công việc 85 / 85.
- Migrate bản chép: chỉ thêm bảng, lần hai không đổi gì, integrity ok.
- Phép kiểm nhóm liên quan (`prDot15`, `prDeploy`, `banChinh`, `suaRa1311`, `luatMayChu`, `anToan`, `prEn`, `prChu`): 756 đạt, 0 đỏ. `tsc` web sạch, `kiem.mjs` 0 phải sửa.

## Người dùng bấm thử

Một lượt, 12 tình huống, vai GV, Head, TVV, Quản trị: 10 đạt, 2 đạt một phần. Đã sửa: thư chưa xếp theo hạn · thư có hai dòng giống hệt nhau · sai 5 lần báo nhầm "Mã đã hết hạn" · câu lỗi email chưa có tiếng Anh · Edge hiện hai con mắt ở ô mật khẩu · người đã xoá tự đăng ký lại thành tài khoản thứ hai. Ba ca màn hình đã bấm lại và chụp ảnh; thư đã xuất lại; ca tài khoản đã xoá chỉ kiểm bằng phép kiểm.

Chưa thử được: thư thật qua Gmail, lịch 7 giờ thật trên Netlify, vai CX / Admin / Xếp lịch tự đăng ký, dòng "Email này đã bị khoá" trên màn.

## Ngoài đợt này

- Hồ sơ cá nhân (`ProfilePage.tsx`, Đợt 13) còn câu "Quên mật khẩu: nhờ Quản trị hệ thống đặt lại", nay sai.
- Số điện thoại gõ chữ "abc" vẫn nhận.
- Head có vai GV thấy "Speaking 38 việc · 27 quá hạn" trong khi đầu trang ghi 6 quá hạn.
- `npm audit`: 10 cảnh báo có sẵn từ trước (proxy-addr, express, xlsx, react-router…).
