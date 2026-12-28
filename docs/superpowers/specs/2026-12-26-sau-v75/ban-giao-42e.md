# Bàn giao phần 42e: khung việc vừa sinh, tình hình học tập ba bước

Nhánh `claude/dot-42e-khung-viec-bd9a9c`. Kế hoạch `42e-khung-viec-vua-sinh.md` Việc 1 đến 7; Việc 8 đến 13 là phần 43c, chưa làm. Khung → web và bảng thao tác: `khop-khac-42e.md`.

## Đã làm
- Máy chủ: GVCN trả lời tình hình thì TVV có việc báo lại PH, tuyến ba bước; mở lại hoặc hoàn tác thì gỡ việc đó, trừ khi TVV đã ghi gì, thêm việc con, sửa hạn hoặc giao người khác. GVCN đã trả lời rồi Mở lại thì đêm máy không chốt đè. Bảy đường ghi trả thêm `viecSinh` (`viecSinhCua`, đọc sau giao dịch, theo quyền xem của người bấm; đọc lỗi thì trả rỗng, lần lưu vẫn xong).
- Web: `khoVuaSinh.ts` (kho một mục), `HangVuaSinh.tsx` (hàng và lưới), `ViecVuaSinh.tsx` (khung chung ở App, tải khi cần). Nối ở ghi vi phạm, tình hình, xử lý, thu hồi, trả lại, mở tuyến SOS, đổi bước.
- Tuyến tô nền bước vừa chạy do thao tác của người xem ở khung đó (`useBuocMoi`, `mocBuoc`), 0 request.
- Không migrate, không đổi quyền. Không có chú thích `ponytail:` mới.

## Đã kiểm
- `dot42e.tests.ts` 24 phép, gồm hàm thuần của web.
- Mở app dữ liệu mẫu, bấm và chụp 14 trạng thái theo GV bộ môn, GVCN, TVV: Hoàn tác về đúng chỗ, đóng khung thì trang giữ chỗ cuộn, không lỗi console, không tràn chữ ở 1440 và 1280. Bản tiếng Anh xem một màn.
- Bản chép dữ liệu thật (nâng cấu trúc trên bản tạm): 38 HV thử hỏi, trả lời, hoàn tác đều đúng một việc rồi về không; GV bộ môn ghi vi phạm có việc, GVCN tự ghi thì chỉ ghi nhận.
- `/security-review`: không có phát hiện. `/ponytail-review`: bỏ một trường không dùng.

## Chín chỗ PTA rà 28/12, đã sửa
| # | Sửa | Kiểm |
|---|---|---|
| 1 | Mở tuyến rồi Đổi bước: một mục chung, hàng đầu và Hoàn tác của lần sau; hàng tự cuộn vào tầm nhìn ở mỗi lần lưu | bấm: gọi đúng `doi-buoc/hoan-tac` |
| 2 | Đổi trang, đổi người, đổi góc nhìn, đăng xuất thì khung và mục hết | bấm cả bốn: khung đóng, kho trống, không còn tên HV |
| 3 | Đêm chỉ chốt câu chưa ai trả lời (`tra_loi_boi` trống): câu máy từng chốt mà mở lại vẫn được chốt như cũ | `42e-1h` |
| 4 | Việc con, hạn đã chọn, người được giao là dấu giữ việc | `42e-1i` |
| 5 | Mốc so bước theo lần ghi của chính người xem | `42e-6c`, bấm: Head mở lại không thấy hàng |
| 6 | Thu hồi thì hàng của lần lưu hết; hoàn tác thu hồi thì trở lại | bấm |
| 7 | Hoàn tác của Lưu xử lý, Thu hồi gỡ sau 60 giây | bấm, chờ đủ: giây 59 còn nút, giây 60,5 hết; máy chủ cũng từ chối sau 60 giây |
| 8 | Vi phạm vừa ghi không chờ xử lý (lộ trình cũ, GVCN tự ghi nhận) thì `viecSinh = []` | `42e-3f` |
| 9 | Đúng như nghi: mục giờ vào kho lúc khung mở thật; Ở lại hoặc mở khung khác thì bỏ | bấm: Ở lại, mở lại, trang lớp |

## Bốn phép cũ đã đổi, vì luật mới
- `TH-8`, `TUYEN0-8`: tuyến ba bước (theo kế hoạch).
- `GV1-5` (`prGiaoViec`): TVV nhận tin có việc báo PH thay tin "đã trả lời".
- `HT-1` (`prDot28b1`): trần lượt mạng việc tình hình 28 → 32. `TRAN_LUOT_GHI.viPhamNhieu`: 16 / 7 / 25 → 22 / 11 / 29.

## Để bấm thử cuối
- GV bộ môn: ghi vi phạm một HV, nhiều HV, có HV đang có lần xử lý mở; Hoàn tác; bấm ô HV khác; bấm bước Tuyến rồi quay lại.
- GVCN: xử lý ra ba việc (RP 2.1 + M); trả lời tình hình rồi Mở lại; trả lại vi phạm rồi Hoàn tác; thu hồi lần TVV đã báo PH; mở tuyến SOS, đổi bước, Hoàn tác.
- TVV: hỏi tình hình, nhận việc báo lại PH, trả lại vi phạm từ khung Trao đổi với PH.
- Head: xử lý và áp thẳng; xem khung chỉ đọc. Từ hồ sơ HV và Đang theo dõi: trả lại, Hoàn tác về đúng khung trước (đã bấm ở trang Công việc và hồ sơ lớp, chưa bấm ở hai chỗ này).

## [XM]
1. GVCN Mở lại câu trả lời khi TVV đã làm việc báo PH: việc của TVV giữ nguyên, web chưa có chữ báo. PTA 28/12: để như nay.
2. Mở tuyến SOS chỉ liệt kê bước phối hợp; dòng Kỹ năng (Mô tả Case) chưa có ô. PTA 28/12: làm ở 43c cùng loại `case`.
3. Trong khung mở tại chỗ, đổi ô việc rồi bấm bước Tuyến thì "Quay lại" về ô vừa xem, không về việc gốc. PTA 28/12: giữ.
4. Để đợt sửa lỗi (PTA đã ghi): trả lại một vi phạm từng nằm trong đề xuất Head đã từ chối thì việc Sửa vẫn mở, nhưng Tuyến của việc đó ghi "Lần xử lý đã đóng" (`tuyen.ts`, bước `tl` khi lần xử lý không còn).
5. Để đợt sửa lỗi (PTA đã ghi): mã không nơi nào gọi, chế độ `tra-loi` của `HopTinhHinh`, `BuocTinhHinh`, `TheTinhHinh`.
6. Phép `1d` của kế hoạch nói "Chưa liên hệ được", nút này web đã bỏ (CV-M2): phép kiểm viết theo cách TVV báo xong trong lúc GVCN đang mở lại. PTA 28/12: nhận.
7. MỚI, lỗi có từ Đợt 42a, chưa sửa: khung SOS đang gõ lý do bỏ bước (Chọn bước, Đổi bước) mà bấm sang việc khác thì chữ mất, không hỏi. `useNhapTich` gọi `useBaoDangSua` ở ngoài `KhungPanel` nên khung không biết đang có chữ dở. PTA 28/12: để đợt sửa lỗi sau.
8. Ở trang lớp, Head hoặc TVV bấm ô "Trao đổi với PH" thì mở thẳng khung báo PH của trang đó, không có hàng "Đã giao" ở khung này; quay lại lần xử lý thì vẫn còn Hoàn tác trong hạn. PTA 28/12: giữ.
