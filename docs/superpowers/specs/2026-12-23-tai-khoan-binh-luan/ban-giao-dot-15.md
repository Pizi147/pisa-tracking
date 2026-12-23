# Bàn giao Đợt 15 · Đăng ký bằng mã, quên mật khẩu, thư nhắc thứ Hai

Nhánh `claude/dot-15-tai-khoan-a7d317`, nền `a72f8ca50`. Đã gộp origin/main; kết quả check đầy đủ ghi ở mô tả PR. Kế hoạch: `ke-hoach-dot-15.md`; khớp khung: `khop-khac-dot-15.md`.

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
| N376 · thư | `2db012e90` | Mười hai lượt |
| N376 · Head | `2332a483d` | Head tự đăng ký chưa nhận việc của Head cũ |
| N376 · màn | `15e4f67ea` | Email điền sẵn, "Còn thiếu", bỏ câu sai ở Hồ sơ và trang Tài khoản |
| Sao lưu | `fb257d918` | Bản sao lưu không chép mã 6 số |
| Rà PTA · 1 | `135967ca4` | Sổ thư nhắc có trong danh sách cột trỏ tài khoản |
| Rà PTA · 2 | `afe817593` | Hướng dẫn Quản trị, README, TRIEN_KHAI theo đăng ký bằng mã |

## Chủ SP phải đặt trên Netlify

`MAIL_USER`, `MAIL_APP_PASSWORD`. Thiếu thì không ai đăng ký hay lấy lại mật khẩu được ("Chưa gửi được thư. Báo Quản trị.") và không có thư nhắc. Địa chỉ web (`URL`) Netlify tự cấp.

## Đã quyết (N376, chủ SP 23/12)

- Thư nhắc chạy mười hai lượt, 07:00 tới 07:55 (`*/5 0 * * 1`). Mỗi lượt 20 giây, tổng 240 giây; ước tính 85 người cần 100–200 giây, chưa đo trên bản chính.
- Head tự đăng ký xếp sau Head đang có của chi nhánh (`headCua`), vẫn trước Head toàn hệ thống và Quản trị. Quản trị gỡ chi nhánh khỏi Head cũ, hoặc Head cũ bị khoá, là việc sang người mới. TVV và Chuyên viên Xếp lịch không đổi.
- Hộp đăng nhập lại điền sẵn email của người đang làm dở, ở cả ô đăng nhập lẫn Quên mật khẩu.
- Form đăng ký ghi "Còn thiếu: …" dưới nút "Nhận mã". Số điện thoại không bắt buộc nên không bao giờ nằm trong dòng này.
- Bỏ câu "nhờ Quản trị hệ thống đặt lại" ở Hồ sơ cá nhân.
- Để Đợt 16: tên việc trong thư theo tên trên web ("Nhập điểm" / "Mock Test", "Kết quả cuối" / "Kết quả PA", "SOS" / "Phối hợp SOS", "Cập nhật kết quả thi thật" / "Thi thật").
- Chưa làm: bấm vào từng số để sửa mã · nút trong thư mở sẵn "Tất cả chi nhánh" · bỏ một chữ "Mật khẩu mới" lặp.

## PTA cần biết

- **Số câu SQL vượt kế hoạch.** Nhập mã đăng ký 27 câu, xin mã 11 (kế hoạch ≤ 10). Phần lớn là tạo tài khoản, cấp vai và chi nhánh, mỗi người chạy một lần. Quên mật khẩu 9 · 3 · 9. `tocDoDuong.ts` chỉ đo đường GET nên trần của các đường này nằm trong `prDot15`.
- Thư nhắc: khoảng 37 câu mỗi người trên dữ liệu mẫu (trần 40), 49 trên bản chép.
- `npm ci` trước khi check: thêm gói `nodemailer`. Không thêm gói kiểu của nó.
- Gmail nhận thư sau hơn 8 giây thì lượt sau có thể gửi lần hai. Máy sập giữa lúc giữ chỗ và gửi thì người đó mất thư tuần đó.
- Đơn cũ đang chờ duyệt vẫn thấy "đang chờ duyệt" khi đăng nhập; đăng ký lại bằng mã thì vào được bằng chính dòng cũ.
- `hoSo.ts` (`suaKyNang`) cũng đòi vai Giáo viên. Hồ sơ gửi lại đúng bộ kỹ năng cũ thì cho qua.
- Email của tài khoản đã xoá: xoá mềm đổi email thành `da-xoa-…`, nên máy chủ tra nhật ký xoá để chặn đúng như kế hoạch. Quản trị vẫn khôi phục được.

- Hai chỗ sửa ngoài năm ý, đều do Đợt 15 làm sai: ① bản sao lưu chép cả bảng `ma_xac_nhan`, nay để rỗng như bảng phiên đăng nhập; ② ô "Đặt lại mật khẩu" ở trang Tài khoản có lời nhắc "Hệ thống chưa có luồng quên mật khẩu", nay bỏ.
- Trang Tài khoản không có nút "Khoá", nên Hướng dẫn chỉ ghi "sửa hoặc xoá".
- Phiên (`GET /demo/session`) trả thêm email của chính người đăng nhập, thêm 1 câu đọc theo khoá chính ở đúng đường này. Không gắn vào `principal` (luật TD2-d).
- Chuông gửi cho mọi Head của chi nhánh (đổi lịch MT…) vẫn tới cả Head tự đăng ký; N376 chỉ đổi người nhận việc.

## Số đo

- Bản chép: 85 tài khoản, 64 thư, 20 người không có việc, 3,7 giây một lượt; lượt hai không gửi thêm thư nào. Số quá hạn khớp trang Công việc 85 / 85.
- Migrate bản chép: chỉ thêm bảng, lần hai không đổi gì, integrity ok.
- Phép kiểm nhóm liên quan sau N376 (`prDot15`, `prDeploy`, `banChinh`, `suaRa1311`, `luatMayChu`, `anToan`, `prEn`, `prChu`, `prDongChiNhanh`, `prMon`, `prS3Chu`, `prSuaQuyen`, `prOv14a`, `prN205`): 874 đạt, 0 đỏ. Nhóm dùng luật chọn Head (`prDot3`, `prDot7`, `prDot8`, `prAuViec`, `prBanGiaoDot`, `prCvChung`, `prLoiBpxlTq`, `prSosYt`, `prTuyen0`, kèm `prDot15`): 510 đạt, 0 đỏ. `tsc` web sạch, `kiem.mjs` 0 phải sửa.

## Người dùng bấm thử

Một lượt, 12 tình huống, vai GV, Head, TVV, Quản trị: 10 đạt, 2 đạt một phần. Đã sửa: thư chưa xếp theo hạn · thư có hai dòng giống hệt nhau · sai 5 lần báo nhầm "Mã đã hết hạn" · câu lỗi email chưa có tiếng Anh · Edge hiện hai con mắt ở ô mật khẩu · người đã xoá tự đăng ký lại thành tài khoản thứ hai. Ba ca màn hình đã bấm lại và chụp ảnh; thư đã xuất lại; ca tài khoản đã xoá chỉ kiểm bằng phép kiểm.

Chưa thử được: thư thật qua Gmail, lịch 7 giờ thật trên Netlify, vai CX / Admin / Xếp lịch tự đăng ký, dòng "Email này đã bị khoá" trên màn.

## Ngoài đợt này

- Số điện thoại gõ chữ "abc" vẫn nhận.
- Head có vai GV thấy "Speaking 38 việc · 27 quá hạn" trong khi đầu trang ghi 6 quá hạn.
- `npm audit`: 10 cảnh báo có sẵn từ trước (proxy-addr, express, xlsx, react-router…).
