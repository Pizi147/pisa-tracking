# Bàn giao 22c · Việc 9, 11, 12

Nhánh `cloud/dot-22c`, tách từ main `899ef9eef`. Không PR, không gộp đợt. Chưa làm: Việc 10, 22a, 22b.

| Việc | Commit |
|---|---|
| 9 | `5f15d3ada` |
| 11 | `87227044f` |
| 12 | `d6b093e42` |

## Việc 9 · GV chấm Speaking

- **Gốc lỗi:** `NutGvCham` (`GvCham.tsx`) mở `KhungPanel`, nên bấm trong panel Chấm Speaking là panel chồng panel.
- **Đã sửa:** hộp nhỏ ngay dưới nút (`HopNeo` + `ChonNguoi`). Mở ra là gõ tìm được ngay; chọn xong thì lưu và đóng. Dòng gợi ý, Esc và bấm ra ngoài vẫn như cũ. Cả năm chỗ gọi `NutGvCham` dùng chung hộp này.
- **Phép kiểm:** 22C-9; SL-7 cũ đổi theo (trước đòi `KhungPanel`).
- **Màn cần soi:** panel Chấm Speaking, hai lưới điểm (FT và một kỹ năng), trang chi tiết MT.
- Kế hoạch nhắc "bỏ chọn", nhưng trước nay ô này không có, nên không thêm.

## Việc 11 · Bảng tràn

**Mock Test ở Tổng kết** (`NganTongKet.tsx`)
- **Gốc lỗi:** ô Kết quả không cho chip xuống dòng, nên chip SOS dài đẩy bảng rộng hơn khung.
- **Đã sửa:** chip và dòng "Không đạt" xuống dòng trong ô, đệm ô 8 px, nhãn "huỷ phần" nằm dưới tên MT.

**Theo dõi Báo cáo PH** (`PanelTheoDoiBc.tsx`)
- **Gốc lỗi:** cột tên 190 cộng sáu phần × 120 là 910 px, panel hẹp hơn.
- **Đã sửa:** cột tên 160, cột phần từ 90 và giãn theo panel; tên người dài xuống dòng.

| Bảng | Trước | Sau, 1440 | Sau, 1280 |
|---|---|---|---|
| Tổng kết, lớp thường (khung 677 px) | 701 | 677 | 677 |
| Tổng kết, FT, chip dài nhất (giả ở trình duyệt) | 761 | 677 | 677 |
| Theo dõi Báo cáo PH | 910 | 759, cột phần 95 | 727, cột phần 91 |

Không ô nào bị cắt chữ, không còn cuộn ngang. Phép kiểm: 22C-11a, 22C-11b (đọc mã; số đo ở trên lấy từ trình duyệt).

## Việc 12 · Chuyển lớp, "Lưu đè" chính mình

**Rớt mạng sau khi máy chủ đã lưu**
- **Gốc lỗi:** `kiemMoc` thấy quyết định khác lúc mở panel là báo trùng, kể cả khi người đổi là chính người đang gửi.
- **Đã sửa:** khi quyết định mới nhất là của chính người gửi, máy chủ trả kèm nội dung và mã Hoàn tác của lượt đó (`cuaToi`). Web so với nội dung vừa gửi (`daLuuRoi`). Trùng thì báo đã lưu, có Hoàn tác, không ghi lần hai. Lệch một ô, hoặc người khác sửa, thì vẫn báo như cũ.
- **Câu báo:** "Chưa rõ đã lưu chưa · Thử lại" khi không nhận được câu trả lời (mất mạng, 502, 504). Panel nhiều HV báo ở từng hàng và ở câu tổng. Lỗi khác vẫn là "Không lưu được — chưa chuyển".
- **Phần so nội dung nằm ở web:** `kiemMoc` không nhận nội dung đang gửi; muốn so ở máy chủ phải sửa `routes/index.ts` và `lenhChuyen.ts`, ngoài phạm vi 22c.

**"Lưu đè" dùng lựa chọn cũ**
- **Dựng lại được:** người khác lưu trước, mình bấm "Chỉ chuyển lớp", gặp báo trùng, đổi sang W2 OCT rồi Lưu đè. Bản cũ lưu luôn, không hỏi.
- **Đã sửa:** danh sách việc khác lần trả lời trước thì hộp hỏi lại; không đổi thì không hỏi. Panel nhiều HV nhớ riêng từng HV.

**Phép kiểm:** 22C-12a (gửi hai lần, tuần sau và ngay hôm nay: một quyết định, một bộ chuông, Hoàn tác được), 12b (duyệt thẻ hai lần), 12c (người khác sửa, hoặc mình đổi nội dung: vẫn báo, không lộ nội dung), 12d (so nội dung), 12e (Lưu đè hỏi lại, kiểm bằng đọc mã). N291-A sửa theo tên biến mới.

**Đã bấm thử** ở 1440 và 1280, trước và sau, rớt mạng giả sau khi máy chủ lưu xong:

| Ca | Trước | Sau |
|---|---|---|
| Rớt mạng | "Không lưu được — chưa chuyển" | "Chưa rõ đã lưu chưa · Thử lại" |
| Thử lại, một HV | hỏi Lưu đè chính mình | báo đã lưu, giao 3 việc, có Hoàn tác |
| Thử lại, nhiều HV | HV rớt mạng bị hỏi Lưu đè | báo đủ 2 HV, có Hoàn tác |
| Người khác lưu trước, đổi tuần, Lưu đè | lưu luôn | hộp hỏi lại với hạn mới |

**Giới hạn:** Head duyệt thẻ mà xoá trống Lý do (máy chủ lấy lý do của thẻ) rồi rớt mạng thì vẫn bị báo như cũ. Không mất dữ liệu.

**Tốc độ:** đường lưu bình thường không thêm câu SQL. Chỉ lúc báo trùng với chính mình mới thêm một đến hai câu.

## Câu hỏi logic

Bảng K19 theo kế hoạch chỉ cần cho Việc 1, 3, 5, 7. Việc 12 đụng lệnh chuyển lớp; phần quyền: `cuaToi` chỉ trả cho người chuyển được lớp nguồn và là người ra quyết định đó.

## Cần chủ SP quyết

Không có.

## Để bấm thử cuối

1. GV chấm Speaking: mở hộp từ panel Chấm Speaking, từ lưới FT và từ trang chi tiết MT; chọn người, Esc, bấm ra ngoài.
2. Chuyển lớp một HV: tắt mạng đúng lúc bấm lưu, bật lại rồi Thử lại, sau đó Hoàn tác.
3. Duyệt đề xuất chuyển lớp trong lúc mạng chập chờn (mới có phép kiểm máy chủ, chưa bấm trên màn).
4. Panel nhiều HV: Lưu đè ở một hàng sau khi đổi lớp của hàng đó.

## Ảnh

Đã chụp cả màn 1440 và 1280, trước và sau, cho cả ba việc. Ảnh nằm ở máy cloud, không commit (K14) và mất khi phiên đóng, nên PTA chụp lại ở máy nếu cần ảnh cặp cho PR. Chưa chụp nền tối. Ảnh chụp trước khi gộp nền Đợt 20b, chưa chụp lại sau gộp.

Hai chỗ nhỏ thấy khi xem lại ảnh, chưa sửa: ở Theo dõi Báo cáo PH, đầu cột Nhận xét chung ngắt thành "GVCN ·" rồi mới tới ngày ở dòng dưới; ở Tổng kết FT, chip hai dòng để lại dấu "·" cuối dòng đầu ("SOS 3 ·" / "L, R, W, S").

## Máy kiểm giao diện

`kiem.mjs --tu 1280 --bo 63,19` trên bốn tệp giao diện: 3 phải sửa, 9 nên xem, **chưa kiểm đủ**.
- 3 "phải sửa" đều là "không có `:focus-visible` trong tệp": báo nhầm, viền bàn phím đặt chung ở `web/src/index.css`.
- 9 "nên xem": kiểu bấm / khoá đặt chung ngoài tệp, màu chữ của hệ sẵn có, bảng Tổng kết tối thiểu 560 px (khung 677 px). Không sửa.
- **KHÔNG KIỂM ĐƯỢC: impeccable.** Tệp chạy của nó lưu kiểu xuống dòng Windows nên hỏng trên Linux, và còn phải tải thêm chương trình từ ngoài. Tôi không tự cài (K29). PTA chạy lại ở máy.

## Kết quả check

Nền mới: gộp Đợt 20b `b410a51d4` (đã chứa main có Đợt 16c, 20a), không vướng. `npm run check` đầy đủ ở `204eadec9` (sau đó chỉ sửa tệp này): **EXIT 0**.
- 8644 phép kiểm đạt, 0 đỏ. Tốc độ: 98 đạt.
- SQLD chạy thật: 5 đạt (cài `@sqld/linux-x64` tạm, không commit tệp gói).
- `tsc` web và chín bước kiem-* đạt.
- Lần trước, trên nền `899ef9eef`: 8610 và 98 đạt, SQLD bỏ qua.
