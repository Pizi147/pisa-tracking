# Bàn giao Đợt 71a · Lịch thi, Xét kỳ vọng, lịch MT (nhóm 1 và 5)

Nhánh `claude/dot-71a`, nền `a7663b2a9`. Bảy lỗi được giao đều đúng, không bác lỗi nào. Không migrate, không đường API mới, không mockup.

## Đã sửa

| Mã | Trước | Sau | Phép kiểm |
|---|---|---|---|
| K4-L01 | Hai người cùng sửa ngày thi, Ghi chú, Nơi thi: người sau đè, Hoàn tác cũng đè | Người sau thấy bản của người trước và chọn "Giữ của tôi" hoặc "Dùng bản mới". Hoàn tác không đè, ô nhận bản mới và báo ai vừa đổi | 71a-1, 2, 3, 4 |
| K4-L03 | Lưu Ghi chú lỗi rồi sửa ô khác: lỗi và chữ vừa gõ biến mất | Mỗi ô giữ lỗi, chữ và nút Thử lại riêng | 71a-5 |
| K4-L21 | Dấu Đã lưu của Nơi thi hiện ở ô Lịch thi | Hiện ở đúng ô Nơi thi | 71a-5 |
| K3-L01 | Việc gom hai lớp cũ chỉ hiện HV một lớp, lưu xong việc vẫn còn | Đủ HV cả hai lớp, một nút Lưu, việc xong hẳn. Lớp nào lỗi thì nói tên lớp đó, bấm lại chỉ gửi lớp đó | 71a-6, 7, 8 |
| K3-L03 | Nút ghi "tạo n Case" cả khi HV đang có Case cùng kỹ năng | Nút và câu báo đúng số Case thật, kèm "n HV đang có Case" | 71a-9 |
| K3-L02 | Áp lịch MT bỏ lượt rơi sau ngày thi nhưng báo "đã có lịch" | Bảng ghi "Vướng ngày thi" ngay từ đầu, câu báo đếm riêng | 71a-10, 11 |
| K3-L11 | HV đã thi, MT sau ngày thi vẫn giục "Dời lịch" | "Không cần nữa", nút chính là Xoá MT, có Hoàn tác và Khôi phục. Dời lịch nằm trong ⋯ | 71a-12 |

## Lượt hai: rà lại `8efa68cf2` và mở màn thật

| Lỗi | Sau khi sửa | Phép kiểm |
|---|---|---|
| Ô đang chờ chọn vẫn mở lại được, rời ô thì đè người kia và mất phần gõ thêm | Ô khoá tới khi chọn. "Giữ của tôi" gửi chữ mới nhất | 71a-4b |
| Ô lỗi hoặc đang chờ chọn mất chữ khi đổi Tìm, tháng, lọc, tải lại | Hàng ở lại với đủ chữ. Rời trang thì hỏi | 71a-4c |
| Ngày thi đổi bằng đường khác (Học tiếp, nhập KQ) vẫn bị coi là bản của mình | Chỉ cho qua khi nhật ký cuối đúng bằng bản đang lưu | 71a-3b |
| Hộp Lịch thi ở hồ sơ HV đè người khác, kể cả lúc Hoàn tác | Hiện hai bản, nút lưu tắt tới khi chọn. Chỉ gửi ô đã đổi | 71a-13 |
| Khung Chốt ngày thi đè người khác | Như trên | 71a-14 |
| Hai người cùng Xét kỳ vọng: người sau đè, sinh Case theo bản cũ | HV đã có người chốt khác thì không ghi, không tạo Case, hiện hai bản dưới tên HV. HV còn lại vẫn lưu | 71a-9b |
| Chỉ thấy khi mở màn: lưu xong, đổi Tìm rồi quay lại thì Lịch thi hiện chữ cũ (có từ trước) | Lưu xong thì tải bản mới | 71a-4c |
| Chỉ thấy khi mở màn: bảng Lịch thi ở 1280 bị cắt 30 px cột Ghi chú (có từ trước) | Vừa khung: Target, SOS, KQ mỗi cột bớt 10 px | ảnh |
| Chỉ thấy khi mở màn: khối hai bản thụt 10 px so với ô, dư khoảng trống dưới | Thẳng mép trái | ảnh |

Đường lưu Lịch thi trên web có đúng ba nơi gọi (Lịch thi, hồ sơ HV, Chốt ngày thi), cả ba đều gửi `cu`; 71a-15 canh nơi gọi mới. **Máy chủ nhận lời gọi thiếu `cu` thì không so và lưu như trước**, để trang mở sẵn từ bản cũ không bị chặn. Xét kỳ vọng cũng vậy.

Xét kỳ vọng trả 200 kèm `trung` thay vì 409, vì một lần Lưu gồm nhiều HV: HV vướng được giữ lại, HV khác vẫn lưu.

Gặp thêm khi sửa K3-L11: Áp lịch tính MT đã xoá là "đã có lịch" hoặc xếp tuần lại cho nó. Nay bỏ qua, MT đã xoá chỉ về bằng Khôi phục (71a-12).

## Dùng lại cho 71b, 71c

- **`web/src/ui/HaiBan.tsx`**: `<HaiBan bao kia onGiu onDung />`. Chỉ vẽ. `bao` là câu máy chủ trả ("… vừa sửa lúc 10:05"), `kia` là bản của người kia (trống = họ vừa xoá). Chữ nhiều đoạn giữ xuống dòng. Nơi gọi tự giữ chữ đang gõ, gửi lại và nhận bản mới. Mẫu gọi: `LuoiTienDo.tsx`, `GocLichThi.tsx` (`luu`, `duoiHang`).
- **Máy chủ**: gửi kèm `cu: { ô: giá trị lúc mở }`. Lệch và người đổi cuối không phải mình thì 409, `details = { truong, hien, ai, chu, moi }`. Không gửi `cu` thì lưu như trước.
- **Phép kiểm web**: `napWebThiThat` (trong `prDot40c2.tests.ts`) nhận thêm danh sách màn cần nạp.

## Đã chọn, cần PTA biết

- Người đổi cuối là chính mình thì cho lưu, kể cả khi mở hai máy cùng tài khoản.
- Khối chọn nằm dưới hàng HV vì cột Nơi thi chỉ rộng 88 px.
- Panel Xét kỳ vọng nay lọc HV giống hệt dòng việc: HV đã sang FT chỉ hiện ở việc của lớp FT đang học, không hiện lại ở việc của lớp cũ.

## Chưa làm

- "W đang có Case" ở từng dòng HV: chờ chủ SP.
- **Hoàn tác Chốt ngày thi chưa trả đủ.** Ngày thi về như cũ, nhưng PA "đến lúc thi" đã nhận mốc theo ngày thi thì giữ mốc đó, nên việc "Nhập dự kiến thi" không quay lại. Mọi đường bỏ ngày thi đều vậy từ trước (`cases/sosAuto.ts`, `keHoachMocQuyChe` không xoá mốc khi hết ngày thi). Sửa là đổi luật mốc PA: chờ PTA.
- Kết quả đầu ra ghi ở hồ sơ HV (`ghiKetLuanFt`) chưa so bản lúc mở, hai người cùng sửa thì người sau vẫn đè.
- Lượt MT có sẵn nhưng chưa có tuần vẫn được Áp lịch xếp sau ngày thi. Đây là câu về luật.
- MT đã có điểm một phần mà nằm sau ngày thi vẫn hiện nút Nhập điểm.

## Bảng câu hỏi logic (K19)

| Câu | Trả lời | Phép kiểm |
|---|---|---|
| Hai người cùng sửa | Người sau nhận 409, dữ liệu người trước còn nguyên, không thêm nhật ký | 71a-1, 4, 4b, 9b, 13, 14 |
| Lưu lỗi giữa chừng | Lịch thi ghi trong một giao dịch, một ô lệch thì không ghi ô nào. Kỳ vọng: lớp đã xong giữ nguyên, lớp lỗi được nêu tên | 71a-3, 5, 7 |
| Trang cũ chưa tải lại | Không gửi `cu` thì lưu như trước; `cu` sai kiểu thì bỏ qua | 71a-3 |
| E5 Hoàn tác trả đủ | Xoá MT rồi Hoàn tác: MT và việc đều về. Hoàn tác Lịch thi không đè người sau | 71a-2, 4, 12, 13, 14. Khôi phục MT trả đúng tuần, Case, PA và tin (71a-12). Thiếu: mốc PA, xem Chưa làm |
| E2 Ai xoá được MT | Quyền như cũ, dùng đường xoá sẵn có. MT vào "Đã xoá", có Khôi phục | 71a-12 |
| F1 Có chặn mới không | Không. 409 chỉ để hỏi, bấm "Giữ của tôi" là lưu | 71a-1, 71a-4 |
| F3 Quyền | Không đổi quyền nào | phép kiểm quyền cũ |
| G2 Lấy nhầm lần cũ | HV có lệnh ở hai lớp cũ chỉ hiện một lần, theo lệnh mới nhất | 71a-8 |
| H1 Số ở dòng việc và panel | Cùng cách lọc, cùng số HV | 71a-6, 71a-8 |
| A, B, C, D | – không sinh việc mới, không đụng tuyến hay khung panel | |

## Tốc độ + compute

- Lịch thi: bớt một câu đọc mỗi lần lưu (nơi thi lấy từ dòng vừa đọc). Tìm người đổi cuối chỉ chạy khi giá trị đã lệch.
- Bảng lịch MT: chỉ chạy thử khi có ngày thi cụ thể và còn lượt sẽ tạo. HV khác không thêm câu nào.
- Xét kỳ vọng: việc gom hai lớp đọc hai request thay vì một. Mỗi lần đọc thêm câu tìm lộ trình FT và Case đang mở, theo lô, không theo từng HV.
- `/my-work`: ba cột thêm vào câu đã có, không thêm câu. `/lich-su` thêm `nay` lấy từ dòng vừa đọc.
- Xét kỳ vọng so bản lúc mở bằng dòng đã đọc sẵn; câu tìm tên người chốt chỉ chạy khi lệch.
- Trần ở `tocDoDuong.ts` không đổi: `tocDo.run` 99/99 đạt, lưu Lịch thi vẫn ≤ 24 câu.

## Kết quả chạy

- `prDot71a`: 19 ca. 12 ca đầu đỏ trên mã gốc. 7 ca thêm (3b, 4b, 4c, 9b, 13, 14, 15) đỏ trên `8efa68cf2`. Trên mã mới đạt đủ 19.
- Phép kiểm liên quan, bốn lượt: 545, 643, 924, 606 đạt, 0 đỏ (có phần chung lặp lại, không cộng được). `tocDo.run` 99/99.
- `tsc` máy chủ và web sạch. Chín `kiem-*` sạch. Máy kiểm giao diện: 6 "phải sửa", 6 "nên xem", đều là mẫu có sẵn hoặc báo nhầm.
- Đã mở màn thật trên bản chép dữ liệu với HV giả, nền tối, 1440 và 1280, so với bản gốc `a7663b2a9`. Ảnh gửi PTA, không commit.
- **Chưa làm:** `npm run check` (theo đề bài).

## Để bấm thử cuối

| Màn | Vai | Làm | Đúng là |
|---|---|---|---|
| Lịch thi, hai trình duyệt | Head và Admin | Cùng mở Ghi chú của một HV, Admin lưu trước, Head lưu sau | Head thấy bản của Admin dưới hàng HV, chữ đang gõ còn ở ô. Hai nút đều chạy |
| Như trên | Head và Admin | Làm lại với Nơi thi và ngày thi, rồi thử Hoàn tác sau khi người kia đã sửa | Không đè, có câu báo ai vừa đổi |
| Lịch thi, 1280 và 1440 | Head | Lưu Nơi thi | "✓ Hoàn tác" không tràn cột Nơi thi |
| Lịch thi | Head | Ngắt mạng, lưu Ghi chú, nối lại, sửa Nơi thi | Lỗi và chữ ở Ghi chú còn, Thử lại lưu được |
| Tiến độ trên lớp | Hai GV cùng lớp | Cùng sửa một ô | Giống hệt trước đợt này |
| Công việc › Xét kỳ vọng, lớp FT nhận HV từ hai lớp cũ | Head | Mở, Lưu | Đủ HV cả hai lớp, số Case trên nút khớp câu báo, việc mất khỏi danh sách |
| Lịch MT của HV có ngày thi sớm | Head | Mở, Áp lịch | "Vướng ngày thi", không nói "đã có lịch" |
| Lịch MT của HV đã thi, còn MT sau đó | Head | Bấm Xoá MT, rồi Hoàn tác | "Không cần nữa" → "Đã xoá" → về như cũ |
| Hồ sơ HV, hộp Lịch thi; Công việc › Chốt ngày thi | Head và Admin | Cùng mở, Admin lưu trước, Head lưu sau | Hai bản hiện dưới ô, nút lưu tắt tới khi chọn |
| Xét kỳ vọng, hai trình duyệt | Head và Admin | Admin chốt một HV trước, Head lưu cả lớp | Chỉ HV đó hiện hai bản, HV khác đã lưu |
