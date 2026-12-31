# Bàn giao Đợt 71h · Trang lớp, Hồ sơ HV (nhóm 12, 9)

Nhánh `claude/dot-71c-duyet-tong-quan`. Commit `1ea50ba8e` (Trang lớp), `29818677e` (Hồ sơ HV). Không migrate, không đường API mới, không theo mẫu v80, không đụng tệp nào trong danh sách cấm.

## Đã sửa · nhóm 12 Trang lớp

| Mã | Sau | Phép kiểm |
|---|---|---|
| K9-L03, L08 | "HV có bậc", "cần xử lý" ở đầu lớp bằng đúng hai tầng của tab Vi phạm; vi phạm chờ Head ghi "chờ Head" | 71h-1, 8 |
| K5-L03, L14 | Xác nhận xong HV này thì HV kế lên đầu khung, con trỏ vào ô Nhận xét; Hoàn tác báo "Đã hoàn tác" | bấm thử |
| K5-L04 | Nút ‹ › giữ tab, cách xem, tuần | 71h-5 |
| K5-L05 | SOS của HV chưa đủ điểm ghi "tạm" | 71h-9 |
| K5-L09 | Lớp đã kết thúc đọc lộ trình học ở lớp đó | 71h-2 |
| K5-L10 | Tổng kết: ô Khác, Rời sớm, các ô cộng đủ số HV | 71h-6 |
| K5-L11 | Sửa thông tin cả lớp: band một số lẻ, cột tên rộng hơn | 71h-7 |
| K5-L12, L13 | Cuối khoá: chữ "Hạn", nút nổi không che dòng cuối; Kết thúc lớp: câu Hoàn tác | xem màn |
| K5-L17 | Thiếu điểm nói rõ HV đã chuyển lớp | 71h-4 |
| K3-L20, L22, L1-L04, L1-L09 | Panel Bàn giao đổi GV làm mới Tuyến; hết chữ lặp; ✕ ẩn khi ô có chữ | xem mã |
| Ý 71h | Tin gộp có Nhận thông tin thì bấm mở đúng việc đó | 71h-3 |

## Đã sửa · nhóm 9 Hồ sơ HV

| Mã | Sau | Phép kiểm |
|---|---|---|
| K6-L02 | Khoảng tuần của Fast Track theo Tuần bắt đầu LT ở hồ sơ, hàng lộ trình, Tổng kết, Hành trình, khung Thi thật. Chỉ đổi chữ, không đổi cách cắt dữ liệu, biểu đồ | 71h-10 |
| K6-L01 | Lượt chưa có tuyến Phối hợp: chip SOS mở Case của lượt; không có Case thì chỉ đọc | 71h-16, bấm thử |
| K6-L03 | Đã chốt ngày thi thì tới đúng ngày mới thành "Chưa có điểm", nút sửa lịch còn nguyên | 71h-14, xem màn |
| K6-L04 | HV mới vào: biểu đồ mở ở ba tháng đầu | xem mã, chưa có HV mẫu |
| K6-L05, L12 | Một việc một dòng; Bàn giao chưa xong tính một việc | 71h-15 |
| K6-L07 | Đổi lộ trình, bấm mốc Test giữ trang tới khi có bản mới | bấm thử: 60 lần đọc, không lần nào mất trang |
| K6-L09, L10, L14 | "Progress" một dòng; "Chưa có bậc" ở cả hai nơi; không quyền xem Case thì không có thẻ | xem màn (L09, L14 bằng tài khoản xếp lịch); L10 xem mã |
| K6-L13 | SOS ở Hành trình không sớm hơn tuần thi | 71h-11 |
| K5-L16 | Ghi tiến độ cho lớp cũ chỉ tới tuần HV rời lớp; Hoàn tác của người vừa xoá vẫn trả về được | 71h-12 |
| 71a để lại | Kết quả đầu ra (hồ sơ HV, bảng lớp Fast Track): người khác đã chốt khác đi thì hỏi "Ghi đè · Giữ bản đó" | 71h-13 |

- **K6-L06 đã xong từ trước:** nhóm 1 (71a) đưa `useLuuLich` vào, có "Đã lưu · Hoàn tác".
- **K6-L11 không đổi:** nút chính trước, Đóng sau là đúng khung v57 đã duyệt.

## Sửa sau rà mã

Không bác lỗi nào. Commit `832543104`.

| Lỗi | Sau khi sửa | Phép kiểm |
|---|---|---|
| P1 Lớp thường: HV vào giữa chừng bị ghi khoảng tuần từ đầu khoá | Tuần bắt đầu LT chỉ dùng cho Fast Track; lớp thường từ ngày mở | 71h-17 |
| P2-1 Hỏi đè sai khi MT0 đã đạt mốc | So với kết luận người dùng đang thấy | 71h-18 |
| P2-2 Mở HV khác bị lỗi thì đứng ở khung chờ | Mỗi HV một trang riêng, lỗi hiện ngay | bấm thử: HV có thật → mã không có → quay lại |
| P3 Câu hỏi đè | Người và giờ lấy ở nhật ký, có tên kỹ năng; chính mình vừa chốt thì không hỏi. Lưu cả lớp nay ghi kèm HV nào vào nhật ký; lần lưu cũ thì vẫn dùng người sửa dòng cuối | 71h-18 |
| P3 Esc ở câu hỏi | Khung và chữ còn nguyên; chỉ nút "Giữ bản đó" mới đóng và tải lại | 71h-19 |
| P3 (nghi) Bản lúc mở | Đúng là lỗi: hồ sơ tải lại giữa chừng thì mất câu hỏi. Nay giữ bản lúc mở, cả ở bảng lớp Fast Track | 71h-19 |
| Rà lần hai, P2 có từ trước: hộp Chốt ở bảng lớp Fast Track mang lựa chọn và chữ của HV A sang HV B | Mỗi HV một hộp mới; đang có chữ chưa lưu thì hỏi trước khi sang. Lần lưu về muộn không đóng hộp của HV khác | 71h-20 |
| Rà lần hai, P3: Hoàn tác lần chốt cả lớp, câu hỏi ghi giờ chốt | Ghi giờ hoàn tác | 71h-18 |

Hộp cùng kiểu ở trang lớp thường (Cuối khoá: chốt, Bỏ chốt, điểm từng kỹ năng; lưới Tiến độ): xem mã, dữ liệu gắn theo HV hoặc hộp đã có `key`, không ghi nhầm người.

Đếm trên bản chép dữ liệu thật (chỉ đọc): cách ghi trước khi sửa làm 72 HV lớp thường (76 / 330 lộ trình) đổi tuần đầu; nay cả 72 về ngày mở. Fast Track vẫn theo Tuần bắt đầu LT: 167 HV (168 / 891 lộ trình) khác ngày mở, đúng ý K6-L02.

## Bảng câu hỏi logic (K19)

| Câu | Trả lời | Phép kiểm |
|---|---|---|
| Hai người cùng sửa | Kết quả đầu ra: người sau được hỏi, dữ liệu người trước còn nguyên. Trang cũ không gửi bản lúc mở thì lưu như trước | 71h-13 |
| F1 Có chặn mới không | Có một: ghi tiến độ cho lớp cũ sau tuần rời lớp (đúng K5-L16). Dòng cũ vẫn sửa, xoá, Hoàn tác được | 71h-12 |
| F3 Quyền | Không đổi | |
| Sinh việc, tuyến | Không đổi | |

## Kiểm
- `prDot71h` 16 phép, `prDot71c` 14 phép: xanh. Trên mã gốc 71e, 15 phép 71h và 14 phép 71c đỏ; 71h-16 thêm sau, chưa chạy trên mã gốc.
- Chạy 156 tệp phép kiểm đọc các tệp đã đổi. Bốn phép đỏ do đợt này đã sửa (`prDot42c`, `prRa20b`, `prSuaLoiA` so chữ mã cũ; `TheYeuCau.tsx` sai luật chữ). Mười bốn phép còn đỏ (`PR-T`, `PR-Rc2`, `SOS (7)`, `YT4`, `LG-12`, `UI-Y-THUC-LOP`) đỏ y hệt trên mã gốc khi chạy lẻ.
- Sau rà mã: chạy lại 80 tệp phép kiểm liên quan, chỉ còn đúng 14 phép đỏ sẵn nói trên; `prDot71c` 19, `prDot71h` 19 phép xanh.
- **Chưa chạy `npm run check`** (theo lời PTA).

## Tốc độ + compute
`tocDo.run`: 99 / 99 đạt, không nới trần. Hồ sơ HV không thêm câu SQL, thêm một cột con ở câu đọc lượt (`co_tuyen`). `/students/:id/bai-tren-lop` thêm một câu nhỏ theo HV. Hàng lộ trình, Tổng kết, Hành trình lấy thêm tuần trong câu sẵn có.

## Để bấm thử cuối
- HV mới vào Fast Track đã có lịch MT: biểu đồ mở ở ba tháng đầu (K6-L04).
- Hai Head cùng chốt Kết quả đầu ra: hộp hỏi hiện và "Giữ bản đó" tải lại đúng.
- GV lớp cũ bấm + Ghi tiến độ: tuần chọn sẵn là tuần HV rời lớp.
