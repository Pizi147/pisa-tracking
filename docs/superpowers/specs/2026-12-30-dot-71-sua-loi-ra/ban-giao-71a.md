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
- Hộp Lịch thi ở hồ sơ HV và panel Chốt ngày thi chưa gửi giá trị cũ, nên hai chỗ này vẫn đè như trước.
- Lượt MT có sẵn nhưng chưa có tuần vẫn được Áp lịch xếp sau ngày thi. Đây là câu về luật.
- MT đã có điểm một phần mà nằm sau ngày thi vẫn hiện nút Nhập điểm.

## Bảng câu hỏi logic (K19)

| Câu | Trả lời | Phép kiểm |
|---|---|---|
| Hai người cùng sửa | Người sau nhận 409, dữ liệu người trước còn nguyên, không thêm nhật ký | 71a-1, 71a-4 |
| Lưu lỗi giữa chừng | Lịch thi ghi trong một giao dịch, một ô lệch thì không ghi ô nào. Kỳ vọng: lớp đã xong giữ nguyên, lớp lỗi được nêu tên | 71a-3, 5, 7 |
| Trang cũ chưa tải lại | Không gửi `cu` thì lưu như trước; `cu` sai kiểu thì bỏ qua | 71a-3 |
| E5 Hoàn tác trả đủ | Xoá MT rồi Hoàn tác: MT và việc đều về. Hoàn tác Lịch thi không đè người sau | 71a-2, 4, 12 |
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
- Trần ở `tocDoDuong.ts` không đổi: `tocDo.run` 99/99 đạt, lưu Lịch thi vẫn ≤ 24 câu.

## Kết quả chạy

- `prDot71a`: 12 ca. Trên mã gốc đỏ đủ 12, trên mã mới đạt đủ 12.
- Phép kiểm liên quan (65 tệp khác, chia năm lượt): 542, 828, 568, 847, 818 đạt, 0 đỏ. Các số có phần chung lặp lại, không cộng được. Một lượt gộp quá to bị cắt ở 290 giây (chưa đỏ ca nào), đã chia nhỏ chạy lại đủ.
- `tsc` máy chủ và web sạch. Chín `kiem-*` sạch.
- Máy kiểm giao diện (`kiem.mjs`): 7 "phải sửa", 9 "nên xem", đều là mã có sẵn hoặc báo nhầm (viền focus nằm ở CSS chung, "⚠" và dòng HV bấm được đã có từ trước).
- **Chưa làm:** chưa mở màn thật, chưa chụp ảnh, chưa chạy `npm run check` (theo đề bài).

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
