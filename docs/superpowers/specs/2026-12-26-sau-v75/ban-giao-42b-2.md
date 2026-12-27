# Bàn giao phần 42b-2: Hồ sơ Lớp, Sắp chuyển, SOS, Kết quả đầu ra, menu ⋯

Nhánh `phong/dot-42b-2-sap-chuyen-sos`, nền `4b85797b4`. Phiếu `42b-ho-so-lop.md` Việc 6 đến 10. Khung `thiet-ke/v75` màn 8. Khung → web và bảng thao tác: `khop-khac-42b-2.md`.

## Đã làm
- **Sắp chuyển (Việc 6, 7):** một dải trong thẻ Tổng hợp, "Đến n · Đi n", mở ra từng HV: từ đâu, tuần nào, còn chờ phiếu của ai. HV đã vào có nhãn "Mới vào" và nút "Đọc bàn giao" ở dòng tên; HV sắp đi có "Chuyển đi W…". HV đã đi mà GV cũ còn nợ phiếu thì dải Bàn giao cũ vẫn còn.
- **Hai tab (Việc 8):** "Ý thức - Vi phạm" và "Tình hình học tập - SOS" (`?tab=tinh-hinh`). Link cũ `?tab=y-thuc&sub=…&hv=` mở đúng tab. BPXL không có cả hai, như trước.
- **SOS theo đợt (Việc 9, lớp Fast Track):** mỗi HV một dòng so MT này với MT trước: "Tiến bộ", "Không tiến bộ", "Nặng hơn", cộng khối HV đã hết SOS. Bấm dòng mở khung Tuyến 720; bấm bước mở panel việc, đóng thì về lại tuyến. Lớp thường giữ khối cũ.
- **Kết quả đầu ra (Việc 10):** lớp thường mở Cuối khoá ngay trong tab Học viên, không sang trang riêng. Đủ thao tác cũ: chọn hướng, lớp mới, tuần, nhận xét, lưu nháp, chốt, Hoàn tác, bàn giao, mở lớp mới. Địa chỉ vẫn `?xem=cuoi-khoa[&em=]` nên link cũ và việc trong Công việc không đổi. Đang sửa dở mà đổi cách xem, đổi tab hay bấm Nhập điểm thì hỏi trước. Lớp Fast Track: bảng nằm chung thẻ, cột theo khung, Case thành ô kỹ năng bấm được.
- **Menu ⋯ của HV (Việc 10):** chia tầng + Task · Học tập · Hồ sơ · Lớp · Lịch sử · Xoá. Cùng một hàm cho dòng HV ở hồ sơ Lớp, Danh sách Học Viên và ⋯ Hồ sơ HV.

## Khác phiếu
| Phiếu | Làm | Lý do |
|---|---|---|
| Cuối khoá ở cách xem Kết quả đầu ra | Địa chỉ giữ `xem=cuoi-khoa`, không đổi sang `che-do=ket-qua` (link kiểu này tự chuyển) | luật hỏi khi rời lúc sửa dở dựa vào địa chỉ này |
| Dải "Chốt lộ trình" | Ẩn khi đang đứng ở Kết quả đầu ra | số đã chốt và hạn có ngay đầu thẻ (K6) |
| `keTruoc` ở `mucQuanLyHocVien` | Web không dùng nữa, chưa xoá | phép kiểm cũ còn đọc; dọn được ở đợt sau |

## Đụng tệp phần khác
- `StudentDetailPage.tsx`: chỉ chỗ dựng ⋯ (gọi chung hàm chia tầng). Không đụng tệp nào của 40c-2.
- Danh sách Học Viên (tệp của 40c-2) dùng chung `mucCua` nên ⋯ ở đó cũng chia tầng, không phải sửa tệp.
- `server/src/yThuc/tinhHinh.ts`: link việc Hỏi tình hình mở thẳng tab mới.
- `suaLoiNong.tests.ts`: thêm `ClassYThucCard` vào danh sách panel chỉ xem (khung Tuyến không có form).
- `scripts/do-thang-cot.mjs`: thêm ba màn.

## [XM] cho PTA
**Sắp chuyển**
1. Dải và nhãn hiện ở cả lớp thường; khung chỉ vẽ Fast Track.
2. Phiếu chưa đủ xác nhận thì GV lớp mới chưa có nút "Đọc bàn giao": khung có nút, nhưng máy chủ không cho đọc. Không đổi quyền.
3. Head, GVCN bấm "Đọc bàn giao" ở HV sắp đi thì mở panel đủ quyền làm thay.
4. Cả lớp cùng mới vào thì ẩn chữ "Mới vào", giữ nút.
5. Nhãn "Mới vào" tính theo lần sửa phiếu cuối: sửa câu sau khi đủ thì nhãn dài thêm (chú thích `ponytail:`).
6. Dải không ghi hạn bàn giao; GV cũ đã thôi dạy không nằm trong "Chờ …".

**Hai tab, SOS**
7. Số cạnh tab là việc của người xem. Head không giữ việc thì không có số (khung có số). GV không còn số của việc bị trả lại ở tab; việc vẫn ở cột Công việc. TVV: việc trao đổi với PH về SOS sang tab SOS, về vi phạm chỉ còn ở cột Công việc.
8. Fast Track bỏ hai nhóm "Chờ bạn / Các lượt khác" (thay bằng lọc "Việc của tôi") và dòng "Chưa có lượt: tên…". Người và bước đang ở hiện khi rê chuột vào ô Hạn.
9. HV chưa kết luận được (thiếu điểm, không cam kết) nằm ở khối "Lượt SOS khác".
10. "Không SOS từ" ghi tuần của MT đầu tiên không còn SOS. Còn SOS thì "–". Dòng "2 → 2 kỹ năng" theo phiếu, khung ghi "vẫn SOS 2".
11. Link `hv=` ở tab SOS chưa cuộn tới đúng dòng, như cũ.

**Kết quả đầu ra**
12. Khung lớp thường có Nhận xét, Kết quả và nút Chốt ngay trên từng dòng. Phiếu bảo dùng nguyên `CuoiKhoaLop`, nên chốt vẫn ở thanh cuối và nhận xét ở cột của GVCN. Muốn đúng khung thì là một việc riêng.
13. Khung có cách xem "Điểm test" ở lớp thường: chưa làm, lưới điểm cuối trang vẫn giữ (PTA câu ①).
14. Fast Track gom theo chương trình rồi theo đợt như cũ; khung ghi "Vào lớp W…". Kết quả đầu ra là nhãn bấm được, khung vẽ ô chọn.

**Khác**
15. Ô "Chọn TVV" ngay trong dòng lớp (`ke-hoach.md` ghi cho 42b, phiếu 42b không có): chưa làm. Nay bấm tên bước, mở việc có ô chọn. Làm thì `/y-thuc` phải mang thêm danh sách TVV.
16. Hai cỡ chữ của khung (17, 15) đổi thành 16, 14; bỏ viền trái 5 px của dải.

## Quyền
Không đổi quyền nào. Kết quả đầu ra ở lớp thường hiện đúng với ai đã có nút "Cuối khoá ›" và `GET /classes/:id/transition` trả 200: kiểm tám vai trên app.

## Câu kiểm (K19)
| Mã | Trả lời | Phép kiểm |
|---|---|---|
| C3 | Số ở tab, số trên dải và số dòng mở ra cùng một nguồn | `42b2-2`, `42b2-5` |
| D1 | Việc mở từ tuyến, từ cột Công việc và từ link là cùng panel | `42b2-5`, `42b2-6`, bấm thử |
| E5 | Chốt một HV rồi Hoàn tác về đúng như trước; Rút tình hình rồi Hoàn tác còn đủ | bấm thử, `prCuoiKhoa`, `prTinhHinh` |
| F3 | ⋯ từng vai: tập mục trước = sau; TVV không có Case, Vi phạm | `42b2-7`, `42b2-8`, `prVaiB`, `prOv10b` |
| G4 | HV đã đi còn nợ phiếu vẫn có chỗ viết | `42b2-2b` |
| H1 | Mỗi việc nằm đúng một tab, một hàm `laViecTinhHinhLop` | `42b2-5` |
| U4 | Một lối vào tuyến: bấm dòng | `42b2-6` |
| U5 | Tầng menu rỗng không vẽ; dải không HV không vẽ | `42b2-4`, `42b2-7` |

## Tốc độ + compute
Dữ liệu mẫu, trước → sau. Chưa đo trên Turso.

| Đường | Head | GVCN | GV | TVV | BPXL | QT |
|---|---|---|---|---|---|---|
| `/overview` (câu) | 27 → 27 | 36 → 36 | 35 → 35 | 27 → 27 | 15 → 15 | 26 → 26 |
| Bó mở trang `ho-so` (câu) | 45 → 45 | 68 → 68 | 67 → 67 | 44 → 44 | 33 → 33 | 44 → 44 |

- Dòng đọc: thêm 6 mỗi lần mở trang (Head `/overview` 495 → 501, GVCN bó `ho-so` 1771 → 1777), do nới dải tới 45 ngày. 1 hay 10 HV chuyển thì số câu như nhau (`42b2-3`).
- Không đường API mới, không trần nào phải nâng. Mở khung Tuyến: 2 request khi bấm. Mở Kết quả đầu ra: thêm một `/transition`, như trang cũ. Đổi cách xem, mở dải, ⋯: 0 request.
- `tocDo.run`: 99 / 99.
- K22, bản chép `mig.sqlite`: 90 lớp, 364 lượt SOS, 0 lỗi, 0 dòng lệch. Không có migrate.

## Phép kiểm
- Mới: `prDot42b2` (10 phép). Sửa theo khung: `hocVienLop`, `prTk`, `pr39cPhanTich`, `prDot50a`, `prYt4`, `prDot40b`, `suaLoiNong`, `xoaDuLieu`.
- Đã chạy, đạt: các tệp phép kiểm dính phần sửa, `tocDo.run`, `tsc` web, chín `kiem-*` không cần app.
- Chưa chạy: `npm run check` đầy đủ, bốn `kiem-*` cần app (`chong-cat`, `o-soan`, `t8-cong-viec`, `tran-chu`), `/code-review`.

## Để bấm thử cuối
- Head: ra quyết định chuyển một HV, xem dải ở cả lớp đi và lớp đến; huỷ quyết định thì HV rời dải.
- GVCN lớp mới: "Đọc bàn giao" ở HV mới vào; GV cũ còn nợ một môn thì dải ghi đúng tên người chờ.
- GVCN: tab SOS, bấm dòng, bấm bước, làm xong, đóng, về lại tuyến với bước đã xong.
- Head: lớp thường, chọn hướng, bấm "Tổng hợp" giữa chừng, có hỏi; chốt hai HV rồi Hoàn tác; chốt chuyển lớp rồi "Bàn giao", quay lại.
- Head: lớp Fast Track, chốt Kết quả đầu ra, sửa lại, bấm ô Case.
- GVCN: nhận xét ở Kết quả đầu ra, Lưu, tải lại trang.
- ⋯ ở dòng HV với từng vai, ở Hồ sơ HV với HV tạm dừng và HV đã kết thúc (có "Hoàn tác", "Tổng kết").
- Link cũ: `?tab=y-thuc&sub=phoi-hop&hv=`, `?tab=dau-ra&em=`, `?che-do=lo-trinh`, `?nhap-diem=`.

## Rà độc lập (27/12) và phần đã sửa
- MT còn thiếu điểm ghi "Thiếu điểm", không ghi "Tiến bộ" (`soDotSos`, `42b2-6`).
- HV tạm dừng còn quyết định chuyển lớp: dải ghi "Tạm dừng", không ai bị báo nợ bàn giao (`42b2-2d`).
- Người dạy bổ trợ chỉ mở được hồ sơ HV mình dạy từ dải Sắp chuyển (`42b2-2d`).
- Lớp thường đã kết thúc: từ Kết quả đầu ra đổi cách xem vẫn ở tab Học viên (`42b2-6b`).
- Bảng trong dải dùng `Bang` chung.

Để bấm thử cuối, thêm: đổi GV bộ môn sau khi ra quyết định chuyển lớp thì GV mới thấy "Viết bàn giao" còn việc vẫn ở GV cũ ([XM], chưa rõ có phải lỗi).
