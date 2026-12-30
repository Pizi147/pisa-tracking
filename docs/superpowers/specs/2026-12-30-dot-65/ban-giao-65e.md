# Bàn giao Đợt 65e · Về lộ trình cũ (N558)

Nhánh `claude/dot-65e-c3948b`, nền `origin/main` a2c284677. Luật: N558, N555, N191, N224, N543. Tám mục của kế hoạch đều xong.

## Trước → Sau

| Trường hợp | Trước | Sau |
|---|---|---|
| Lộ trình mới chưa tới tuần | Đổi thẳng, kể cả Kết thúc học | Như cũ, đã kiểm lại |
| Đã chạy, lớp khác, bấm ngay | Hoàn tác trong 15 phút | "Về lộ trình cũ", không hạn thời gian |
| Đã chạy, lớp khác, hẹn tới tuần | Không có đường nào | Như trên; lúc hẹn chạy cũng chụp để trả lại đúng |
| Đã chạy, giữ lớp, lộ trình mới trắng | Hoàn tác được | Như trên, lộ trình mới gỡ hẳn |
| Lộ trình mới đã có điểm, Case, vi phạm | HV vẫn ở lộ trình mới | HV về lộ trình cũ. Lộ trình mới đóng, ghi "Đã về lộ trình cũ", còn xem đủ |
| Lớp cũ đã kết thúc | Không có đường nào | Hộp hỏi bắt chọn lớp |
| Lớp cũ đã đổi GV | Case về GV cũ | Case về GV đang dạy |
| Bấm nhầm "Về lộ trình cũ" | Chưa có | Hoàn tác ở thông báo, và nút "Hoàn tác về lộ trình cũ" ở cùng chỗ khi chưa chọn hướng khác |

Ba chỗ có nút: Tổng kết ở hồ sơ HV, panel Bước tiếp, panel Thi thật. Nút đứng đúng chỗ của Hoàn tác cũ. Đổi, Huỷ hẹn, Hoàn tác của các hướng khác giữ nguyên.

## Cách làm

- **Ba đường về.** Lớp khác và lộ trình mới trắng: đảo đúng bản chụp của lần chuyển. Giữ lớp và trắng: hàm Hoàn tác sẵn có. Còn lại (đã có dữ liệu, bản chụp đã dọn, dòng đã đổi): đường chung, đóng lộ trình mới rồi mở lại lộ trình cũ.
- **Lộ trình hiện tại.** Nhiều nơi đọc bằng `seq` lớn nhất. Lộ trình mới được giữ lại nhận `seq` nhỏ hơn mọi lộ trình, nên các nơi đó vẫn ra lộ trình cũ. Nơi đếm "LT1 2" và nơi tìm lộ trình liền trước so thêm theo `id`.
- **Case, Phối hợp đã đóng** lưu vào quyết định ngay lúc chuyển (`dongCaseLt`, `dongPhoiHop`). Quyết định cũ không có danh sách thì dò theo lý do và ngày đóng.
- **Không migrate.** Không thêm bảng hay cột.
- Đường API mới: `GET` và `POST /cycles/:id/ve-lo-trinh-cu`, `POST /cycles/:id/ve-lo-trinh-cu/hoan-tac`.

## Tệp đã sửa

| Phần | Tệp |
|---|---|
| Mới | `loTrinh/veLoTrinhCu.ts`, `tests/prDot65e.tests.ts`, `i18n/en/dot65e.ts`, web `students/NutVeLoTrinhCu.tsx` |
| Hoàn tác, đóng mở lộ trình | `loTrinh/buocTiep.ts`, `classes/luatLoTrinh.ts`, `classes/lenhChuyen.ts`, `classes/hoanTacChuyenNgay.ts`, `classes/dungTuyen.ts`, `students/students.ts` |
| Đọc lộ trình theo thứ tự mở | `fasttrack/cycles.ts`, `fasttrack/loTrinhDong.ts`, `loTrinh/thiThat.ts`, `phanTich/tuanDay.ts`, `classes/suaCaLop.ts`, `students/profile.ts`, `students/suKien.ts`, `students/tamDung.ts`, `worklist/tuyenLe.ts` |
| Nhãn lộ trình đã đóng | `shared/domain/tongKetLoTrinh.ts`, `loTrinh/tongKet.ts`, web `TabTongKetLop.tsx` |
| Nút | web `PanelBuocTiep.tsx`, `PanelSauThi.tsx`, `KhungThiThat.tsx` |
| Khác | `routes/index.ts`, `i18n/en.ts`, `scripts/man-gv.json` (chạy `node scripts/man-gv.mjs`) |
| Phép kiểm cũ | `prSvLoTrinh` HT-3c (luật mới, mục 8), `prOv13m` M13-6 (trần 283 → 288 câu), `prTk` TK-1 (9 → 10 lý do đóng), `run.ts` một dòng đăng ký |

**Khi gộp với 65d:** `buocTiep.ts` và `tuyenLe.ts` hai phiên cùng sửa. 65e không đụng chỗ sinh việc, tin; ở `tuyenLe.ts` chỉ đổi cách đếm và tìm lộ trình liền trước. Sau khi gộp cần chạy lại `prDot65e`: 65E-1 và 65E-13 so mọi bảng, nên việc mới do 65d sinh mà lần về không dừng sẽ hiện ra ở đó. 65E-12 kiểm mỗi người đúng một tin.

## Phép kiểm

- `prDot65e`: 15 phép. 14 phép đầu đỏ đủ khi chưa có hàm; 65E-15 (trần số câu) viết sau.
- Lượt gộp 81 tệp liên quan, một tiến trình: 2.401 đạt, 2 đỏ. Hai phép đỏ là danh sách đếm cứng (TK-1 số lý do đóng, EN-GV danh sách tệp màn GV), đã sửa.
- Chạy lại `prDot65e`, `prTk`, `prEn` trên bản cuối: 451 đạt, 0 đỏ.
- Trong 81 tệp có đủ các tệp đề bài nêu: `prSvLoTrinh`, `prOv13m`, `prDot36b`, `prDot55b`, `prDot62a`, `prN224`, `prDot40c2`, `prDot28a`.
- `npm run typecheck`: sạch.
- Mở thật trên dữ liệu giả, nền tối, 1440 và 1280: hồ sơ HV, panel Bước tiếp, panel Thi thật; bấm về, bấm Hoàn tác, thử lớp cũ đã kết thúc. Ảnh ở scratchpad, không commit.

Máy kiểm giao diện (`kiem.mjs --tu 1280 --bo 63,19`, bốn tệp web): 3 "phải sửa", cả ba là "không có `:focus-visible` trong tệp". Báo nhầm: viền focus nằm ở lớp nút chung.

**Chưa chạy:** `npm run check` đầy đủ, theo đề bài.

## Bản chép dữ liệu thật (K22)

Chép `mig.sqlite` ra scratchpad, migrate, chạy từng HV trong giao dịch rồi cuộn lại. So 139 bảng, 146.983 dòng.

| Đo | Kết quả |
|---|---|
| Quyết định Lộ trình mới đã chạy | 44 |
| Về được | 34: giữ lộ trình mới 27, gỡ 7. Trong đó 19 phải chọn lớp vì lớp cũ đã kết thúc |
| Không có nút | 10: 8 HV đang nghỉ, 2 đã chọn bước tiếp ở lộ trình mới |
| Dòng dữ liệu bị mất | 0 |
| Case không mở lại được | 1 HV, hộp báo nói tên Case |
| Hoàn tác lần về | thử 14, cả 14 trùng mọi bảng |
| Quyết định mới, lộ trình trắng, lớp khác | thử 6, cả 6 trùng mọi bảng, trừ hạn của việc Chọn bước tiếp |
| Quyết định mới, lộ trình trắng, giữ lớp | thử 2, chỉ khác dòng lịch sử và giờ sửa |

Số trên đo trước khi sửa nhãn "Đã về lộ trình cũ" ở Tổng kết. Phần sửa sau đó chỉ đổi cách đọc và hiện, không đổi chỗ ghi.

## Tốc độ + compute (K18)

- Đọc Bước tiếp: 9 câu khi Lộ trình mới đã chạy (5 câu khi còn chờ chọn). Không thêm lượt mạng ở `/my-work`, chuông, Tổng quan.
- Chọn Lộ trình mới: thêm 3 câu cố định để lưu danh sách Case, Phối hợp.
- Hộp hỏi 37 câu, về 299 đến 325 câu, Hoàn tác 78 câu. Đều cho một HV, có trần ở 65E-15. Không đặt ở `tocDoDuong.ts` vì tệp đó không dựng được HV đã sang lộ trình mới.

## Câu K19

| Mã | Trả lời | Phép kiểm |
|---|---|---|
| D1 | Ba chỗ dùng chung một nút, một hộp, một đường API | ảnh 1440, 1280 |
| E5, G3 | Hoàn tác trả đủ, so mọi bảng | 65E-1, 65E-13, bản chép |
| F1 | Chỉ chặn khi có quyết định mới hơn đè lên: HV đang nghỉ, lộ trình mới đã có bước tiếp. Hoàn tác cái sau trước | 65E-11 |
| F2 | Lớp cũ kết thúc: báo ngay ở ô Lớp. Không về được thì không hiện nút | 65E-7, ảnh |
| F3 | Máy chủ kiểm quyền ở cả ba đường, nút hiện theo cùng hàm | 65E-11, 65E-13 |
| G1 | Việc của quyết định cũ dừng. Case, PA, Phối hợp, MT đóng ở lần chuyển mở lại | 65E-2, 65E-5, 65E-6, 65E-12 |
| G2 | Điểm lộ trình mới ở lại lộ trình đó | 65E-4, 65E-10 |
| G4 | Quyết định chuyển lớp đang chờ từ lớp mới huỷ theo | 65E-14 |
| H1 | Mọi nơi vẫn ra lộ trình cũ, không bao giờ hai lộ trình đang học | 65E-9 |
| I1, I2 | Không migrate. Đã thử trên bản chép | bảng trên |
| U5, U12, U17 | Hộp hai dòng, không chú thích thừa | ảnh |

## Để bấm thử cuối

- **TVV:** HV đã sang Lộ trình mới, lớp khác, đã có điểm. Hồ sơ › Tổng kết › Về lộ trình cũ. Xong chọn Kết thúc học ngay. Lộ trình mới còn ở hồ sơ, ghi "Đã về lộ trình cũ".
- **TVV:** lớp cũ đã kết thúc, chưa chọn lớp mà bấm thì ô Lớp đỏ; chọn lớp rồi về được.
- **TVV:** bấm về, tải lại trang, bấm "Hoàn tác về lộ trình cũ".
- **GVCN, GVBM hai lớp, BPXL:** mỗi người một tin, không có phiếu Bàn giao mới, việc của quyết định cũ hết ở Công việc.
- **GV không chọn được Bước tiếp:** không thấy nút.

## PTA cần biết

- Nút "Về lộ trình cũ" thay nút Hoàn tác khi Lộ trình mới đã chạy. Không để hai nút cho một việc.
- HV đang Tạm dừng hoặc Kết thúc học thì chưa có nút, phải hoàn tác lần nghỉ trước. Trên bản chép có 8 HV như vậy.
- Case đang mở của lộ trình mới đóng theo với lý do "Kết thúc lộ trình", không chuyển sang lộ trình cũ.
- Đường chung luôn đưa HV về đang học và Chờ chọn, kể cả khi lúc chọn Lộ trình mới HV đang nghỉ.
- MT cũ mở lại giữ tuần cũ, có thể đã qua. Hệ thống không tự dời.
- Quyết định chuyển lớp cũ thành "đã huỷ".

## Để sau

- Hoàn tác 15 phút của đường đổi lớp (`hoan-tac-doi-lop`) còn lỗi đã gặp ở đây: trả từng việc con thì việc chính SOS tự khép giữa chừng. 65e chặn ở đường của mình, chưa sửa đường cũ.
- Đợt Báo cáo PH đọc môn theo lộ trình `seq` lớn nhất. HV về lộ trình cũ có môn khác thì đợt nằm trong thời gian ở lộ trình mới đọc theo môn của lộ trình cũ.
- HV về lớp cũ có hai khoảng ghi danh chồng nhau trong lịch sử (lớp cũ và lớp mới).
