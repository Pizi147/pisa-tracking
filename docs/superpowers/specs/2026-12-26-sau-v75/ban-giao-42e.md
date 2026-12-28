# Bàn giao phần 42e: khung việc vừa sinh, tình hình học tập ba bước

Nhánh `claude/dot-42e-khung-viec-bd9a9c`. Kế hoạch `42e-khung-viec-vua-sinh.md` Việc 1 đến 7; Việc 8 đến 13 là phần 43c, chưa làm. Khung → web và bảng thao tác: `khop-khac-42e.md`.

## Đã làm
- Máy chủ: GVCN trả lời tình hình thì TVV có việc báo lại PH, tuyến ba bước; mở lại hoặc hoàn tác thì gỡ việc đó, trừ khi TVV đã ghi gì. Bảy đường ghi trả thêm `viecSinh` (`viecSinhCua`, đọc sau giao dịch, theo quyền xem của người bấm; đọc lỗi thì trả rỗng, lần lưu vẫn xong).
- Web: `khoVuaSinh.ts` (kho một mục), `HangVuaSinh.tsx` (hàng và lưới), `ViecVuaSinh.tsx` (khung chung ở App, tải khi cần). Nối ở ghi vi phạm, tình hình, xử lý, thu hồi, trả lại, mở tuyến SOS, đổi bước.
- Tuyến tô nền bước vừa chạy từ lúc mở khung (`useBuocMoi`), 0 request.
- Không migrate, không đổi quyền. Không có chú thích `ponytail:` mới.

## Đã kiểm
- `dot42e.tests.ts` 20 phép, gồm hàm thuần của web.
- Mở app dữ liệu mẫu, bấm và chụp 14 trạng thái theo GV bộ môn, GVCN, TVV: Hoàn tác về đúng chỗ, đóng khung thì trang giữ chỗ cuộn, không lỗi console, không tràn chữ ở 1440 và 1280. Bản tiếng Anh xem một màn.
- Bản chép dữ liệu thật (nâng cấu trúc trên bản tạm): 38 HV thử hỏi, trả lời, hoàn tác đều đúng một việc rồi về không; GV bộ môn ghi vi phạm có việc, GVCN tự ghi thì chỉ ghi nhận.
- `/security-review`: không có phát hiện. `/ponytail-review`: bỏ một trường không dùng.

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
1. GVCN Mở lại câu trả lời khi TVV đã ghi việc báo PH: việc của TVV giữ nguyên, web chưa có chữ báo. Đề xuất: để như nay, Tuyến đã hiện bước ba còn chạy.
2. Mở tuyến SOS chỉ liệt kê bước phối hợp; dòng Kỹ năng (Mô tả Case) chưa có ô. Đề xuất: thêm ở 43c cùng loại `case`.
3. Trong khung mở tại chỗ, đổi ô việc rồi bấm bước Tuyến thì "Quay lại" về ô vừa xem, không về việc gốc. Đề xuất: giữ.
4. Lỗi có từ trước, không sửa ở đây: trả lại một vi phạm từng nằm trong đề xuất Head đã từ chối thì việc Sửa vẫn mở, nhưng Tuyến của việc đó ghi "Lần xử lý đã đóng" (`tuyen.ts`, bước `tl` khi lần xử lý không còn). Đề xuất: sửa ở đợt lỗi nhỏ.
5. Mã không nơi nào gọi: chế độ `tra-loi` của `HopTinhHinh`, `BuocTinhHinh`, `TheTinhHinh` (GVCN trả lời chỉ qua Hoàn thành). Đề xuất: xoá ở đợt dọn.
6. Phép `1d` của kế hoạch nói "Chưa liên hệ được", nút này web đã bỏ (CV-M2): phép kiểm viết theo cách TVV báo xong trong lúc GVCN đang mở lại.
