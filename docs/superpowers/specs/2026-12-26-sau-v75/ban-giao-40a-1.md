# Bàn giao phần 40a-1: trang Test, khối Thiếu điểm

Nhánh `claude/dot-40a-1-trang-test`, tách từ `origin/main` 52452a9. Kế hoạch: `40a-trang-test.md` Việc 1 đến 7 (Việc 8 đến 10 là 40a-2, chưa làm). Khung: `thiet-ke/v75` màn 3, 8, 10. Không migrate, không ghi DB thật.

## Đã làm
| Việc | Kết quả |
|---|---|
| 1, 2 | `GET /cham/thieu-diem` (chi nhánh, TVV, hoặc một lớp). Ô thiếu lấy nguyên từ hàm tính nợ điểm của Công việc, không có luật đếm riêng. Xem được: Head, GĐCN, Admin, Quản trị trong phạm vi; GVCN lớp mình. Vai khác 403. |
| 3 | Khối Thiếu điểm đầu trang Test: thu sẵn, mở ra góc Theo lớp hoặc Theo GV; bấm dòng thì mở đúng lớp, đúng tuần. |
| 4 | Vào bằng một lớp: trang đủ lớp, lớp đó mở sẵn, cuộn tới, sáng một nhịp. HV thi ở lớp cũ rồi chuyển lớp: bài vẫn ở hàng lớp cũ, ghi "nay ở …". |
| 5 | Bố cục theo khung: Thiếu điểm, thanh tuần, Quá hạn chấm, Tuần này, Tuần trước, Speaking chưa ai nhận. Tuần mở sẵn do máy chủ chọn. Bỏ dải số và "Lịch thi thật ›". |
| 6 | Hàng lớp và hàng HV khác nền; cột Còn lại "Bạn · n bài", "GV khác · n bài", "Còn n bài", "✓ Đã chấm đủ"; tên GV ở đầu cột L R W1 W2. |
| 7 | Hồ sơ Lớp: dòng "Thiếu điểm n HV · MT3 · n HV ›". Tổng quan: tên ở Người quá hạn mở hồ sơ GV; cột "Họp". Cảnh báo dời lịch có bản Anh. Hướng dẫn Quản lý, GV sửa theo. |

## Khác kế hoạch, [XM] cho PTA
1. **Chung commit.** Việc 1 và 2 một commit; phần chọn tuần mở sẵn của Việc 5 nằm ở commit Việc 4.
2. **Quá hạn chấm không có cột Tiến độ:** máy chủ chỉ biết số còn nợ, không biết tổng. Bỏ nút "Nhập điểm / Xem", bấm cả hàng.
3. **Bài quá 30 ngày** vẫn đếm và vẫn là tuần mở sẵn khi vào bằng lớp (41a xử lý).
4. **Khối Thiếu điểm lọc theo khung đang xem** (Fast Track, Lớp thường), chi nhánh và TVV.
5. **Đường dẫn có tuần** thì mở hàng đúng tuần đó, không nhảy lên Quá hạn. Đổi tuần, chi nhánh, phạm vi thì bỏ lớp trên đường dẫn.
6. **Tên GV đầu cột** chỉ ghi khi mọi hàng cùng một người.
7. **Hồ sơ Lớp:** một đợt thiếu ở hai tuần thì link vào tuần gần nhất. Lớp thường ghi "thiếu từ 2 đợt", Fast Track ghi "thiếu từ 2 MT".
8. **Dời vì vắng có nhiều cảnh báo:** nối bằng " · " thay dấu cách, để dịch từng câu.
9. **Quá hạn chỉ còn Speaking chưa ai nhận:** ghi "Còn n bài", không ghi "GV khác".
10. **Phiên không có skill `thiet-ke`, repo không có `kiem.mjs`:** máy kiểm K15 là KHÔNG KIỂM ĐƯỢC. Đã dùng impeccable `detect` thay, và soi mắt.
11. **Mã thừa để lại:** `/cham/lich-test/qua-han` và hàm đi kèm không còn được web gọi. Chưa xoá, cần một PR dọn.

## Phép kiểm
Mới: `prDot40a1.tests.ts` (D40a1-1 đến D40a1-9). Phép cũ sửa theo giao diện mới: `prDl`, `prHk2` C10, `prW1GopTaiLai`, `prSuaLoiA` SLA-4, `prUxG` G4.

## Tốc độ + compute
| Đường | Trước | Sau |
|---|---|---|
| `/cham/lich-test`: Head · Quản trị · GVCN · GV bộ môn | 20 · 25 · 18 · 15 câu | như trước, số dòng cũng vậy |
| `/cham/thieu-diem`: Head · Quản trị · GVCN | chưa có | 11 · 12 · 11 câu; 638 · 957 · 466 dòng |
| `/cham/thieu-diem?classId=`: Head · GVCN | chưa có | 11 câu; 237 dòng |

Người xem được khối này thêm một request khi mở trang Test và khi mở hồ sơ Lớp; vai khác không thêm. GV chỉ dạy L R W mà tuần trước đã hết bài: máy chủ dựng trang hai lần (tuần trước rồi tuần này). Trần mới ở `tocDoDuong.ts`, không nâng trần cũ. Đo bằng bộ demo; chưa đo mili giây trên Turso.

## Đã mở app soi
Dữ liệu mẫu, tối: Head, Quản trị, GVCN, GV L R W, GV Speaking, GV chỉ L R, TVV, CX, BPXL. Bề rộng 1280, 1440, 1700, 1920 và 390 không cuộn ngang; bản sáng và bản Anh mỗi thứ một màn. Nhập một điểm: ô giữ con trỏ, số Còn lại giảm, tuần không nhảy. Không lỗi console.

Lớp của Đợt 50a, dựng thêm trên bản chép dữ liệu mẫu: lớp Toán + L (môn tự đặt), lớp không chia môn có bài Test, lớp chưa có bài nào. Trang Test, khối Thiếu điểm và hồ sơ Lớp ghi đúng tên môn, tên bài "Test"; lớp chưa có bài vào trang Test ở tuần này, không có hàng riêng.

## Để bấm thử cuối
- GV L R W: chấm hết bài tuần trước, tải lại trang, phải sang tuần này.
- GVCN: mở Thiếu điểm, bấm một dòng, chấm xong, số ở khối phải giảm.
- Head: Theo GV, mở một GV, bấm một lớp. Đổi chi nhánh, đổi TVV, số đổi theo.
- Head: hồ sơ Lớp, bấm "MT… ›", sang đúng lớp đúng tuần; Quay lại về hồ sơ Lớp.
- GV Speaking: nhận một bài ở "Speaking chưa ai nhận", bài phải rời khối đó.
- HV đã chuyển lớp: chấm bài ở hàng lớp cũ, lưu được.
- Tổng quan: bấm tên ở Người quá hạn với người không phải GV.
- Lớp môn tự đặt: nhập một điểm Toán ở trang Test, số Còn lại và Thiếu điểm cùng giảm.

## Check
`npm run check` trên 90ebbb0, main 52452a9: **CHECK ĐẠT, EXIT 0**, 589 giây, đủ chín `kiem-*`. NỬA 1,2,3/3 · 685 tệp trên 685 · 10176 phép.
Lượt đầu đỏ bốn phép (`kiem-css`, DB2-8, SANG S4, K-CHU-1), đã sửa rồi chạy lại cả lượt. K-CHU-1 thêm một ngoại lệ hẹp: chữ 15 px ở lớp `lt-` và `.td-h`, theo khung.
Trong lượt check, bước sqld tự bỏ qua vì máy chưa có sqld. Chạy riêng với sqld thật: 5 kiểm tra đều đạt.
