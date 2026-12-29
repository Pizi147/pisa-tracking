# Bàn giao Đợt 61 · lô 10 và 11 (ý 76 đến 94)

Nhánh `claude/dot-61f-loi-bam-thu`, gốc `805ddd245`. Không có PR riêng, gộp vào PR 3683. Không migrate, không đổi quyền. Chưa chạy `npm run check` đầy đủ. Đã chạy: `tsc` hai bên, `tocDo.run` 99 đạt, khoảng 150 nhóm phép kiểm liên quan.
Phép kiểm: `server/src/tests/prDot61f.tests.ts` (đăng ký cuối `run.ts`). Chữ mới có bản Anh ở `shared/i18n/en/dot61f.ts`.

## Từng ý

| Ý | Nguyên nhân | Sửa ở đâu | Đã kiểm |
|---|---|---|---|
| 76 | "Việc tiếp ›" tính từ chỗ mới của dòng (cuối mục) | `chenTheoViTri` (`shared/domain/congViec.ts`) nhận cờ vừa xong, giữ chỗ cũ | D61-76 |
| 77 | Mỗi chỗ tự lấy một lượt để ghi | `luotViec`, `tenViecDu` (`shared/domain/tenViecDu.ts`): dòng, dòng gộp, đầu panel, tin cùng một hàm | D61-77, ảnh "MT1, MT4, MT5, MT6" |
| 78 | Panel đang mở thì danh sách hoãn tải | `HoTroHocVienTab.tsx`, `OPtGhiDe.tsx`: đổi người, Hoàn tác thì tải lại dòng, panel giữ | Bấm trên bản chép: đổi rồi Hoàn tác, dòng đổi ngay cả hai lần |
| 79 | Dòng gộp chỉ đếm HV; việc đã xong không mang lượt, kỹ năng | `DanhSachViec.tsx`, `phanTich/viecDaXong.ts` | D61-79 |
| 80 | Mở bằng link `?nguoi=` thì không nhớ người | `HoTroHocVienTab.tsx` nhớ như khi chọn ở ô | Bấm trên bản chép |
| 81 | Không phải lỗi, xem [XM] | Không sửa | Bấm trên bản chép, đọc luật N72 ① |
| 82 | Hồ sơ lấy lượt mở Case, panel lấy lượt đang gắn | `students/viecHocVien.ts` lấy lượt đang gắn | D61-82 |
| 83 | vite dò mọi tệp HTML trong kho | `vite.config.ts` | App thử mở ngay |
| 84 | Form gửi cả bộ ô, máy chủ ghi đè | `platform/oVuaDoi.ts`; form gửi chữ lúc mở (`cu`) và chỉ ô đã đổi. Áp cho HV, ghi chú TVV, thông tin lớp, tuần lớp, lộ trình (Target), tài khoản, hồ sơ cá nhân | D61-84a đến 84g; hai người cùng sửa trên bản chép: báo, không đè, chữ còn |
| 85 | Hộp neo đưa con trỏ vào nút đầu tiên | `web/src/ui/HopNeo.tsx`: vào ô nhập trước | Gõ ngay sau khi mở, 1440 và 1280 |
| 86 | Tín hiệu của kỹ năng đã sửa thành đạt vẫn nối Case, còn mức cũ | `sosLuotSql` (`yThuc/sosCha.ts`) chỉ tính kỹ năng còn dưới kỳ vọng | D61-86 đỏ rồi xanh |
| 87 | Admin đếm từ tập HV khác Head | Máy chủ gửi `sosMuc` cho Admin, cùng cách đếm Head. Góc Đang SOS vẫn không mở cho Admin | D61-87; ảnh 142 HV như Head |
| 88 | Chỉ nhìn Case của lượt mới nhất | `classes/hocVienSos.ts` đếm thêm Case còn mở của kỹ năng đang SOS | D61-88; bản chép: dòng "Chưa mở Case" 82 còn 24 |
| 89 | Hai màn không đọc cờ tạm | `DanhSachHvLop.tsx`: chữ "tạm", viền đứt | D61-89, ảnh |
| 90 | Ý 8 đã sửa ở `suKien.ts` | Không sửa thêm | Bản chép: mốc ghi "Vi phạm · Không nâng bậc VP" |
| 91 | "KQ" không qua bản dịch; bản Anh có hai tên cho một khái niệm | `GocLichThi.tsx`, `shared/i18n/en/*`: Lịch thi là Exam schedule, Vi phạm là Incident, PA là PA | Ảnh bản Anh |
| 92 | Cột hẹp hơn chữ | `index.css`, `DanhSachHvLop.tsx`, `TongHopTestSos.tsx`, `OGv.tsx`. Tên GV ở Phân công GV xuống hai dòng | Đo chữ cắt ở bốn tab, hai cỡ màn: hết |
| 93 | Thi thật mở hai tuần, Chi nhánh mở một tháng | `PhanTich.tsx`: Thi thật mở các tuần của tháng này | Bản chép: 14 HV, như tab Chi nhánh |
| 94 | Không phải lỗi, xem [XM] | Không sửa | Đọc tuần bắt đầu của HV và của lớp |

## [XM]
- **Ý 81.** TVV cũ còn thấy tuyến khi đã làm xong một bước trong đó: người đã làm thì theo dõi cả tuyến (N72 ①). TVV chưa làm bước nào thì mất ngay. Đúng luật.
- **Ý 84.** Trang mở từ trước khi lên bản mới không gửi chữ lúc mở: lưu sẽ bị báo, tải lại trang là được. Điểm đầu vào so cả cụm. Tự sửa Hồ sơ cá nhân không ghi nhật ký nên câu báo có thể là "người khác".
- **Ý 86.** Còn 24 trong 317 lượt trên bản chép có mức ở Hành trình khác đầu hồ sơ. Mở bốn lượt xem: ba lượt có Writing 1 dưới kỳ vọng mà không có tín hiệu, một lượt đầu hồ sơ đã hết SOS. Có từ trước, sửa thì phải sinh lại tín hiệu: để nguyên.
- **Ý 87.** BPXL vẫn đếm theo cách cũ (129, thiếu 13 HV lớp thường): sửa thì đổi điều BPXL xem được.
- **Ý 91.** "phương án" trong Báo cáo gửi PH và kế hoạch riêng của HV vẫn là "plan": phụ huynh không biết chữ PA.
- **Ý 92.** Cột trống cuối bảng Phân công GV là chỗ của nút Lưu, Huỷ sửa. Chủ SP chốt 31/10 cho cột luôn có để bảng không nhảy: giữ.
- **Ý 93.** Mặc định hai tuần là lời chủ SP 06/11 cho cả Phân tích; Chi nhánh, SOS, Bảng vận hành đã đổi sau đó. Thi thật theo Chi nhánh.
- **Ý 94.** HV vào học một tuần trước tuần khai giảng ghi ở lớp, nên HV tuần 10, lớp tuần 9. Đúng luật.
- **Hai phép kiểm đỏ sẵn ở gốc**, không do nhánh này: `prDot35Han` D35c-10, `prThongBao` TB-4.

## Để bấm thử cuối
- GVCN lưu Kết quả PA ở mục Hôm nay rồi bấm "Việc tiếp ›" liên tục tới hết mục (ý 76 mới có phép kiểm máy).
- Hai người cùng sửa Thông tin lớp, Tuần lớp, Target, tài khoản (ý 84: trên app mới bấm form Sửa thông tin HV).
- Sửa điểm một kỹ năng thành đạt rồi mở tab Hành trình và panel SOS (ý 86).
- Bản Anh: panel Case, hướng dẫn, trang Ý thức sau khi đổi tên Incident, PA.
