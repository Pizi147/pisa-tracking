# Bàn giao Đợt 52: bảy lỗi nhỏ

Nhánh `claude/dot-52-loi-nho`. Loại việc: lỗi. Không đổi luật, không đổi bố cục, không migrate. Phép kiểm: `server/src/tests/prDot52.tests.ts`.

| Việc | Dựng lại | Đã sửa | Phép kiểm |
|---|---|---|---|
| 1. Admin đặt được KCK khi thêm HV | có | Thêm HV, Dán Excel, Lộ trình mới, Học tiếp, Quay lại học đều hỏi `duocDoiKck`. Thêm HV: dòng sai báo "Head hoặc TVV đặt KCK", các dòng khác vẫn thêm | D52-1 |
| 2. Đổi Target, Môn một HV không có Hoàn tác | có, xem "Kiểm" | Một lần lưu Sửa thông tin có một nút Hoàn tác cho Target, KCK, Môn, Tuần bắt đầu, Lộ trình. Có người sửa sau đó: 409. Đề xuất Target: Hoàn tác là rút đề xuất | D52-2 |
| 3. Đổi mốc, huỷ lịch, Hoàn tác phân công ở lớp đã kết thúc không hỏi Mở lại lớp | có | Cùng câu hỏi, cùng cách mở lại như lúc lưu | D52-3 |
| 4. Bản Anh còn câu Việt | có | 44 câu lỗi Ý thức có bản Anh; "Chốt lộ trình" một tên "Set pathway" | D52-4 |
| 5. Hướng dẫn Phân công GV | có | Head và Admin: "Ô trống: chọn là lưu. Đổi người: Lưu cuối dòng", có bản Anh | D52-5 |
| 6. Mã không ai gọi | grep | Xoá `ptMtCu` (loại `mt_cu` đã bỏ từ N500, `ghiDeHieuLuc` không trả ra nữa nên không đổi quyền ai) và `POST /ke-hoach-test/thi-lai`. Giữ hàm `thiLai` vì Xếp hàng loạt dùng. **Chưa làm** phần `PhoiHopSosSection` | prBpxl, prOv2a, prXlmt |
| 7. Đổi khai giảng lớp FT không ghi lịch sử ở HV | có | Mỗi HV bị kéo Tuần bắt đầu có một dòng ở Lịch sử thay đổi, nguồn "Đổi khai giảng <lớp>"; Hoàn tác cũng ghi; HV đứng yên thì không | D52-7 |

**Còn lại của Việc 6:** Đợt 51 chưa vào main lúc gộp, nên `PhoiHopSosSection.tsx` và `POST /attempts/:id/phoi-hop-sos` để nguyên. Khi làm: chuyển kiểu `CoordTurn`, `CoordAction` sang tệp cạnh đó; các phép kiểm và `scripts/man-gv.json` có đọc tệp này.

## Kiểm
- `npm run check` sau khi gộp `origin/main`: EXIT 0, chín bước `kiem-*`, `tsc` web, phép kiểm máy chủ và sqld đều đạt (562 giây), trên bản đã gộp Đợt 39 lượt 1 và 49a (#3578). Chạy hai lượt: lượt đầu đạt nhưng ngay sau đó main nhận #3578, trùng mười tệp và có Hoàn tác nên chạy lại theo E2.
- Phép kiểm mới đỏ trên mã cũ ở Việc 1, 3, 4, 5, 7. Việc 2: phép kiểm viết trước nhưng chưa có lượt chạy đỏ trên mã cũ.
- Mở màn thật trên dữ liệu demo, vai Head: đổi Target ở Sửa thông tin, hiện "Đã lưu · Hoàn tác", bấm Hoàn tác thì Target về số cũ. Các màn khác chưa mở.
- Chưa thử trên bản chép dữ liệu thật (K22): phiên chạy trên máy đám mây, không có tệp đó.

## [XM]
- Việc 1: các đường ngoài Thêm HV chỉ chặn chiều ĐẶT KCK, không chặn chiều bỏ. Lệnh Chuyển lớp lên FT (`raLenh`) cũng nhận KCK mà chưa hỏi quyền, ngoài bảy việc nên chưa sửa.
- Việc 1: cột Target ghi "-" được đọc là KCK, nên Admin và GVCN ghi "-" cũng bị báo.
- Việc 2: Hoàn tác không gồm Dự kiến thi, Số lượng MT (đổi riêng), Điểm đầu vào; hộp báo nói rõ phần không Hoàn tác. Lưu lỗi giữa chừng thì chưa có nút Hoàn tác, như trước.
- Việc 2: Hoàn tác Tuần bắt đầu, Lộ trình (đường có sẵn) không tính lại sổ nghĩa vụ ngay, chờ đối chiếu đêm. Có từ trước, chưa sửa.
- Việc 3: Hoàn tác ở lớp đã kết thúc thì lớp ở lại trạng thái mở, có nhật ký.
- Việc 4: ngoài Ý thức, máy chủ còn nhiều câu lỗi chưa có bản Anh. Nên có một việc riêng.

## Để bấm thử cuối
- Head, Sửa thông tin HV: đổi Target, Môn, Tuần bắt đầu, Lộ trình cùng một lần lưu; Hoàn tác trả đủ cả bốn.
- GV gửi đề xuất Target rồi Hoàn tác: thẻ ở Chờ duyệt của Head biến mất.
- Admin, + Học viên và Dán Excel có "6.5 KCK": dòng đó báo lỗi, dòng khác vẫn thêm.
- Head, Phân công GV ở lớp đã kết thúc: đổi mốc, huỷ lịch, Hoàn tác đều hỏi Mở lại lớp; đóng hộp hỏi thì không hiện lỗi.
- Đổi khai giảng lớp FT: hồ sơ HV, ⋯, Lịch sử có dòng đổi Tuần bắt đầu.
