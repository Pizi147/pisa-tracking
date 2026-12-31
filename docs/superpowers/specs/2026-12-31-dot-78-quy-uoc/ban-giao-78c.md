# Bàn giao Đợt 78c · Danh sách, Hồ sơ lớp, Hồ sơ HV (N589, N590), N593 và N594

Nhánh `claude/dot-78c-ho-so-lop-cb5a89`, nền `2ebf7bb71`. Chưa push, chưa chạy `npm run check` đầy đủ.

## Đã đổi (78c)
| Thứ | Trước | Nay |
|---|---|---|
| Mục đang chọn | có chỗ thêm gạch dưới, viền đôi, bóng trong | một viền và nền |
| Xem thêm | mỗi chỗ một kiểu, có chỗ mở rồi không thu lại được | nút chung, ghi số còn ẩn, thu lại được |
| Số cạnh tiêu đề | "Công việc 11 · 5 quá hạn", "Của bạn … 3" | viên nhạt là tổng, viên đỏ là số quá hạn |
| Mức SOS | "SOS 3", "S1 · 1", chip kèm kỹ năng nối bằng "·" | S3 S2 S1 theo thứ tự nặng trước, kỹ năng là ô riêng; còn thiếu điểm thì viền đứt, chữ "tạm" |
| Bậc ý thức | nhiều kiểu chip | một chip; đang xử lý là chấm xanh |
| Case mở | nhiều tên | "Đang mở"; cột và ô "Case đang mở" |
| Việc | "Chưa làm" | "Chưa xong" |
| Màu tiến độ bàn giao, chốt, báo cáo | tự tô từng chỗ | một hàm chung: quá hạn đỏ, đủ xanh lá |

Mọi thao tác cũ còn nguyên. Các chỗ ở mục 3 của `truy-vet.md` không đổi.

## N593: Overall đầu vào tạm
Fast Track, đầu vào mới có vài kỹ năng, chưa ai nhập Overall: hiện Overall tạm kèm "2/4" như MT thiếu kỹ năng (N539 ㉔). Có Overall nhập tay thì giữ số đó; MT0 có điểm thì MT0 thắng. Một chỗ tính: `dauVaoXem` ở `shared/domain/tongKetLoTrinh.ts`, máy chủ và web cùng gọi.

Hiện ở: Danh sách (cột Đầu vào) · Hồ sơ lớp (cột Đầu vào, phần mở rộng, Mock Test) · Hồ sơ HV (đầu trang, Đường tới Target, biểu đồ, bảng, Hành trình) · Tổng kết HV · bảng Tổng kết lớp.

- Kỹ năng chưa có điểm là "–", không có chấm trên biểu đồ. W1 hoặc W2 một mình chưa tính là Writing.
- Số tạm không ghi vào `baseline_score`, không vào kỳ vọng, SOS, Phân tích. Không migrate, không thêm câu SQL.
- Tổng kết, Khung Thi thật: Overall thi thật không so tăng, giảm với số tạm. Áp dụng cả với MT0 thiếu kỹ năng, trước đây vẫn so.
- Tổng kết lớp: `server/src/loTrinh/tongKet.ts` gửi số tạm ở ô riêng `dauVaoTam`, chỉ để vẽ; `dauVao` vẫn là số đã lưu. Không thêm câu SQL. Tệp Excel giữ như cũ.

## N594: điểm lớp thường mức giữa để chữ trắng
Đạt vẫn xanh, dưới "Học lại dưới" vẫn đỏ, ✓ ✗ giữ nguyên, vàng ở hạn, SOS, cảnh báo không đổi. `mucDiemThuong`, `mucTuDai` giữ nguyên, chỉ đổi chỗ vẽ.
- Màu chung ở `TyLe.tsx` (`MAU_MUC.soon`) nên mọi màn đổi cùng lúc, kể cả ô điểm `ODiem`, trang lượt Test và chữ phần trăm ở lưới Nhập điểm.
- Nhãn, thẻ sang dáng trung tính, chữ trắng: Tổng kết lớp, Tổng kết HV (cả "Lên + bổ trợ", "Cân nhắc" cạnh điểm Final), chip điểm ở "Kết quả Test" của Hồ sơ HV.
- Biểu đồ Hồ sơ HV: số mức giữa trước đỏ, nay trắng như bảng bên cạnh.
- Chưa đổi: cột Kết quả của `LuoiThuong.tsx` còn vàng, để 78e. Giữ nguyên theo PTA: "Thiếu nhiều nhất Reading -2 %" ở đầu Hồ sơ HV đỏ, chú thích dải "60–69 %" ở báo cáo Phân tích vàng.
- Nhãn "1/4 môn đạt" ở Tổng kết HV: dáng trung tính, chữ trắng, một dòng (trước gãy ba dòng; bớt đệm bảng lớp thường để vừa khung).
- **PTA quyết:** cột Progress Test ở bảng Tổng kết lớp ghi "1/4 môn" vẫn đỏ, cùng số đó ở Tổng kết HV nay trắng.
- `DESIGN.md` dòng "Số (N590)" đã sửa. `shared/domain/cuoiKhoa.ts` chỉ sửa chú thích.
- Kiểm: ba phép đỏ trước (78a-5, 78b-4, 78c-5), nay 53 tệp phép kiểm có đọc các tệp này đạt; tsc sạch; chín `kiem-*` và `kiem-quy-uoc` đạt. Đo màu trong trình duyệt ở sáu màn, 1440 và 1280: không còn điểm nào vàng.

## Khối "Điểm theo lượt" ở Hồ sơ lớp
- Lớp thường: mỗi môn 62 px, đủ cho "✗ 20/40"; khối trái rộng theo số môn. Bốn ô không còn đè nhau.
- Fast Track: bớt đệm ngang, khối trái tối thiểu 416 px. "Đầu vào" một dòng; ở 1280 cột OVR và Kỳ vọng trước bị khuất, nay hiện đủ. Bỏ vạch thừa dưới ô "Đầu vào".
- Lớp thường ở 1280: bảng ngoài vẫn rộng hơn khung và cuộn ngang như trước, nên khối Môn bên phải vẫn phải cuộn mới thấy hết.

## Tệp chạm ngoài hai thư mục được giao
78d cũng sửa hai tệp đầu, ở đoạn khác; để ý khi gộp.
- `web/src/index.css`: bỏ luật không còn dùng do đợt này đổi, viền mục đang chọn 1 px, thêm `.nut-bac`.
- `web/src/ui/BadgeDuKien.tsx`: viết nguyên tên lớp `rp`, `wl`. Tailwind chỉ đọc chữ trong `web/src`, không viết nguyên thì chip RP mất màu vàng.
- `server/src/loTrinh/tongKet.ts`: PTA cho sửa, xem mục N593.
- `shared/i18n/en/{baoCaoPh,c,cv6,dot43a}.ts`: thêm chữ mới, bỏ chữ không còn dùng.
- Phép kiểm cũ sửa theo chữ hoặc thành phần mới: `prDot22c`, `prDot24b`, `prDot61f`, `prDot62c`, `prDot71h`, `prDot77d`. `prDot71h` thêm ý "viên đỏ chỉ đếm việc quá hạn".

## Kiểm đã chạy
- 187 tệp phép kiểm liên quan chạy lẻ và ba tệp chạy nối tiếp (`prSos`, `prVaiB`, `prYt4`): đạt hết. Sau đó sửa một ô ở `BangHoSoLop.tsx`, chạy lại 21 tệp có đọc ô đó: đạt.
- Danh sách trên sót 32 tệp. Trong đó `77d-44` đỏ từ commit N593 vì còn đòi Danh sách để trống Overall; đã sửa phép kiểm theo N593. Lượt cuối, sau ba chỗ sửa thêm: 73 tệp liên quan, gồm đủ 32 tệp sót, đạt hết.
- Ba chỗ sửa thêm: 78c-5, 78c-6, 78c-7 đỏ trước khi viết mã. Khối "Điểm theo lượt" đo trong trình duyệt ở 1440 và 1280: không ô nào đè, không cột nào tràn.
- `prDot78c` bốn phép cho N593: ba phép đỏ trước khi viết mã; phép giữ kỳ vọng, SOS, lớp thường xanh cả trước lẫn sau.
- `kiem-quy-uoc --chat --phan 78a,78b,78c` về 0 (78d còn 68 ở nhánh này). Chín `kiem-*` của check đạt. tsc máy chủ, web sạch.
- Không chạy được: `kiem-chong-cat`, `kiem-o-soan`, `kiem-t8-cong-viec`, `kiem-tran-chu` (cần gói playwright, máy này không cài; không thuộc check).
- Máy kiểm giao diện (`kiem.mjs --tu 1280 --bo 63,19`) vẫn báo "PHẢI SỬA" ở các tệp đã chạm. Lọc dòng thêm mới theo các mẫu chính thì chỉ có viền trong 1 px của mục đang chọn, là chủ ý; chưa chạy so cả bộ với nền.
- Ảnh trước, sau: 16 màn ở 1440 và 1280, thêm 8 màn có bấm ở 1440. Không màn nào tràn ngang.

## Để bấm thử cuối
- GVCN Fast Track: HV chỉ có điểm đầu vào L, R. Xem Danh sách, Hồ sơ lớp, Hồ sơ HV cùng số, cùng "2/4"; lớp kết thúc thì cả Tổng kết lớp; nhập đủ bốn kỹ năng thì "2/4" mất.
- TVV: mở Hồ sơ HV đó, bấm từng kỹ năng trên biểu đồ; kỹ năng chưa có điểm không có chấm đầu vào.
- GVCN: cột Công việc ở Hồ sơ lớp, Xem thêm rồi Thu gọn; số trên viên đỏ khớp số dòng ngày đỏ.
- Head: Danh sách, tab Đang SOS, mở một HV có mức "tạm".
- GV, GVCN lớp thường: điểm dưới "Đạt từ" một chút là chữ trắng ở Hồ sơ lớp, Cuối khoá, Hồ sơ HV, Tổng kết; dưới "Học lại dưới" vẫn đỏ.
- GVCN lớp thường: Báo cáo và Cuối khoá, màu "đã viết", "đã chốt" đổi khi làm xong.
