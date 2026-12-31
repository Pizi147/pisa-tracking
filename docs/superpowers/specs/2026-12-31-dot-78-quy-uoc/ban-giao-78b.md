# Bàn giao Đợt 78b · Số, thời gian, màu điểm (N589, N590)

Nhánh `claude/dot-78b-so-thoi-gian`, nền `c8d2c4c89`, đã gộp `claude/dot-76-gop` (`5a9c24fac`). Commit không tách theo nhóm vì một tệp chứa nhiều nhóm. Chưa push, chưa chạy `npm run check` đầy đủ.

## Đã đổi ở mọi màn
| Thứ | Trước | Nay |
|---|---|---|
| Ô chưa có số | "—" | "–" |
| Phần trăm | "67%" | "67 %", không gãy dòng |
| Tỉ số | "4 / 7" | "4/7" |
| Phần trăm cạnh tỉ số | nhiều kiểu | "57 % · 4/7" |
| Ngày, tháng | có chỗ thiếu năm | đủ năm, tháng "01/2027" |

Giữ nguyên: "—" là dấu câu, "-" ghi vắng (N410), điểm so kỳ vọng "5.5 / 6.0", tệp Excel ("—", phần trăm vẫn là số, nhãn cột "Từ 70%", "60–69 %" như cũ), tên đợt "Tháng 12" của Báo cáo PH, khoảng ngày ở bộ lọc Phân tích "28/09 – 11/10/26" (năm ở mốc cuối).

## Màu điểm lớp thường (N590)
Đạt thì xanh lá, dưới mức học lại thì đỏ, ở giữa thì vàng. Mốc lấy đúng của lớp, đúng bản ngưỡng lúc nhập điểm, so trên tỉ lệ chưa làm tròn. Máy chủ gửi kèm `nguong`, `mocNguong`, không thêm câu SQL. ✓ ✗ vẫn theo kết quả.

Có màu ở: lưới Nhập điểm, trang lượt Test, Bảng điểm lớp, Cuối khoá, Tổng kết lớp, Tổng kết HV, KQĐR lớp FT, Hồ sơ HV (cả ô Kết luận khoá), điểm từng HV ở Phân tích lớp, cột Điểm ở Danh sách, phần mở rộng SOS, Lịch thi.

Không tô: Fast Track (giữ màu theo kỳ vọng), lớp chỉ ghi điểm (ngưỡng 0), điểm tổng khi còn thiếu môn, Mini Test (giữ hai màu).

## Chỗ con số hoặc màu khác trước
- "đạt từ 70 %" ở phần mở rộng Bảng điểm trước viết cứng, nay theo ngưỡng của lớp. Hộp điểm Progress ở Cuối khoá trước luôn so 70 %, nay so ngưỡng của lớp.
- Gợi ý Cuối khoá ở Danh sách dùng đúng bản ngưỡng lúc nhập, như các màn khác.
- Ô nhập điểm làm tròn "83 %", trước là "82,5%". Mini Test giữ một số lẻ và cắt xuống, để không hiện như đã vượt ngưỡng.
- Hồ sơ HV lớp thường: ô mới nhất có viền hồng thay nền hồng, chữ mang màu mức. Bài trên lớp tô theo ngưỡng của bài Test trong lộ trình; lộ trình chưa có Test thì không tô.
- Tổng kết đã chụp không lưu mức "Học lại dưới" của lúc đó: điểm từng môn dùng mức hiện hành, bài cuối khoá dùng mức đã chụp.

## Ngày đủ năm
Chuông, hạn, dòng phụ, mô tả vi phạm, khoảng ngày của tuần: 36 chỗ máy chủ, 5 chỗ web trước ghi "28/12". Lệnh kiểm bắt thêm ngày tự cắt chuỗi và "%" sau khoảng cách thường.

## Năm lỗi PTA rà
1. Khoá dịch: "cần từ {n}", "{phanTram}" không kèm "%", nên tin cũ "55%" và tin mới "55 %" đều dịch được (prDot78b 78b-4).
2. Việc Đổi GV lưu trước N589 ghi "GV: — → …": đổi trước khi so, Admin không nhận tin "Cập nhật" thừa. Phép kiểm 70-4d đã thấy đỏ khi bỏ bản sửa.
3. Tệp Excel của Phân tích giữ nhãn cũ.
4. Ô Final ở Cuối khoá có "%".
5. Lệnh kiểm miễn theo hàm hoặc chuỗi, không miễn cả tệp. Thu hẹp xong lộ thêm hai chỗ "—" ở `TongHopTestSos.tsx` và một chỗ "%" ở `phoiHop.ts`, đã sửa.

## PTA rà commit cuối (01/01/2027)
Phân tích lớp tô xanh điểm HV ở lớp chỉ ghi điểm (mốc 0), vì máy chủ luôn trả "đạt". Nay không tô, tách hàm `mauThuong`; phép kiểm 78b-4 đã thấy đỏ trước khi sửa.

## Việc nhỏ kèm
Ô "Giao việc" ở hộp Xoá, Thay GV thẳng hàng tiêu đề (lệch 3,5 px còn 0,25 px). Hộp Đổi TVV dùng chung khối này, HV mẫu không có khối "Việc sẽ giao" nên chỉ chụp được phần trên.

Việc Trao đổi với PH sau Meeting CX / GĐCN đã giao tay nay có nhãn mức SOS ở Công việc (`giaoViec.ts`), không thêm câu SQL.

## Chữ đã lưu từ trước
Tin, mô tả việc ghi "—" hoặc "8 / 8" vẫn đọc được và gộp đúng với tin mới (`cauTin.ts`, `viecHen.ts`, `viecAdmin.ts`, `lienPhongBan.ts`). Không chuyển dữ liệu cũ: ghi chú Case cũ vẫn hiện "Mini Test 85% ≥ 70%".

## Chặn trong check
`scripts/check.mjs` chạy `kiem-quy-uoc --chat --phan 78a,78b`. Xong 78c, 78d thì bỏ `--phan`.

## Để lại cho 78c, 78d
Tên mục "Case đang theo dõi" ở `PhanTichLopTab.tsx`; mục đang chọn, Xem thêm, chip, chữ trạng thái, màu tiến độ việc, số cạnh tiêu đề.

## Kiểm đã chạy
- Đủ 20 nhóm phép kiểm: 19 đạt, nhóm 8 đỏ một phép (MK-4, dòng tô màu ở `PhanTichLopTab.tsx`), sửa cùng mục dưới; `npm run check` đầy đủ chạy sau đó, kết quả ở mô tả PR.
- `tocDo.run` đạt. Bốn ảnh chụp Công việc (Admin, QL, QT) chụp lại: so JSON trước và sau, chỉ chữ `statusLabel` đổi ("3 / 3" thành "3/3", hạn có năm).
- Ảnh chụp bảng điểm FT (prDl DL-2) giữ mã cũ: băm bỏ `mocNguong` và năm của `weekRange`.
- tsc máy chủ, web sạch; `kiem-quy-uoc --chat --phan 78a,78b` về 0; máy kiểm giao diện không thêm lỗi so với trước.
- MK-4 miễn thêm `LuoiThuong.tsx`: N590 cho điểm lớp thường xanh lá.
- Ảnh trước, sau của mười màn ở 1440 và 1280, ba hộp ở 1440: không màn nào tràn ngang.

## Để bấm thử cuối
- GV lớp thường: nhập điểm ở lưới, màu đổi ngay khi gõ, đúng mốc của lớp.
- Quản lý: đổi "Đạt từ" của một lớp, xem Bảng điểm và Cuối khoá cùng đổi màu.
- TVV, GV nhận việc sau Meeting: thấy nhãn mức, bấm vào đúng việc.
