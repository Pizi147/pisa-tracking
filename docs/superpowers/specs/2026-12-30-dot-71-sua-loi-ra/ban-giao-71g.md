# Bàn giao 71g · Hai người cùng sửa; việc đã xong giữ nguyên khung

Nhánh `claude/dot-71f-cong-viec`, sau 71f (`7d6c13387`) và 75a (`64ba68859`). Không mở PR. Chưa chạy `npm run check` đầy đủ.

## Đã sửa, theo cái thấy trên màn

### Hai người cùng sửa (mục 3)
| Lỗi | Trước | Sau |
|---|---|---|
| K3-L04 · ô Mô tả, Kết quả ở mọi panel việc | báo "người khác vừa sửa", nhưng rời ô lần nữa thì đè mất chữ của người kia | hiện cả hai bản, không tự lưu; chọn "Giữ của tôi" hoặc "Dùng bản mới", có Hoàn tác |
| L2-L03 · ô Kết quả của từng HV (Trao đổi với PH nhiều HV) | như trên | như trên |
| K5-L02 · Báo cáo PH | chỉ có "Tải lại", bấm là mất chữ mình | hiện hai bản; dùng bản mới rồi vẫn Hoàn tác lấy lại chữ mình |
| K9-L14 · lưu hỏng lúc chuyển HV | dòng HV vẫn ghi "Nháp" | ghi "Chưa lưu"; mở lại còn chữ và có Thử lại |
| K3-L13 · việc đã dừng | "Đã bỏ", "Dừng hẳn", "Lý do dừng hẳn" | "Đã dừng" ở khối đầu, một dòng Lý do |
| K3-L16 · Mở lại việc quá hạn | câu "Đã đổi hạn · Hoàn tác" ép tên người xuống hai dòng (cột tên còn 138 px) | câu báo nằm dưới ngày, tên một dòng (253 px) |
| K3-L17 · số ở chân panel | đếm hai kiểu | một kiểu |

### PTA giao thêm
- "Lưu, sang HV kế" ở Báo cáo PH: ô Nhận xét của HV kế nằm trọn phía trên thanh nút (đo 1440, 1280, 1920 và phần Listening; trước khuất cả bốn).
- "Nháp" cạnh "✓ Đã lưu" đổi thành "Thiếu nhận xét", "Thiếu mức".

### Việc đã xong (mục 13)
| Lỗi | Trước | Sau |
|---|---|---|
| K3-L05 · Bàn giao đã xong, lớp có lần chuyển sau | hiện hạn, HV và số đếm của lần sau ("1/2 HV") | đúng HV, hạn, Tuyến của lần đó, chỉ xem ("1/1 HV") |
| K3-L06 · GV chấm chéo mở lại việc đã chấm | HV của GV khác đứng đầu, con trỏ ở ô của họ | chỉ HV của mình; nút "Cả lớp" vẫn còn |
| K3-L07 · SOS đã xong rồi HV tạm dừng | Phụ trách nhảy sang Head | vẫn là GVCN lúc xong |
| K3-L09 · việc con SOS đã xong | đầu panel không có HV | có HV; sổ nghĩa vụ không đổi số |
| K3-L10 · Xếp lịch MT (HV thiếu MT) | không có Phụ trách, Theo dõi, Mô tả, Nhật ký | đủ khung như "MT sau ngày thi", đổi được người |
| K3-L12 · Trao đổi với PH nhiều HV | "Còn 9 HV chưa báo" | "Còn 9 HV" |
| K3-L14 · đầu panel việc đã xong | mở từ tuyến, chuông thì không có ngày, người | "Hoàn thành [ngày] · [người]" ở mọi việc |
| K3-L15 · Bình luận | nền rộng hơn ô viết 8 px mỗi bên | trùng mép ô viết |
| K3-L18 · Trả lại vi phạm | bước ghi "GV sửa vi phạm" trong khi dòng khác ghi "Chờ GVCN sửa" | người sửa là GVCN thì ghi "GVCN sửa vi phạm" |
| K3-L19 · Theo dõi Báo cáo đợt | dấu ✓ xanh khi chưa xong; hạn lặp ở mọi phần | "Xong khi đủ n lớp", không ✓; chỉ lớp khác hạn mới ghi hạn |
| L1-L02 · tin khi HV tạm dừng | "Xong · SOS", "Tự xong theo việc con" | "Dừng · SOS", dòng dưới "HV tạm dừng" (hoặc lý do máy đóng) |
| L2-L08 · Đang theo dõi | việc chờ sửa vi phạm vẫn ghi hạn cũ | "Chờ GV sửa" hoặc "Chờ GVCN sửa", cột Hạn ghi "tạm dừng" |

## Bác, chuyển
- **"Hoàn thành" hiện hai lần (một phần K3-L14):** nút trạng thái và hàng ngày, người là hai thứ khác nhau theo N269. Giữ.
- **K3-L21** đã chuyển phiên khác. **Tên nút "Lịch sử" (một phần K3-L18)** nằm ở `KhungPanel.tsx`, giao nhóm 6.

## PTA cần biết
1. **K3-L10 mở thêm quyền.** Head giao việc Xếp lịch MT cho ai thì người đó sửa được lịch Test của **đúng HV đó**, như việc "MT sau ngày thi" đang có. Người không được giao vẫn không sửa được (D71g-9 kiểm cả hai chiều). Làm ở `viecKhoa.ts`; `server/src/platform/moSuaLichTest.ts` không đụng tới.
2. **Tin "Dừng" có ở mọi lần máy đóng việc con**, không riêng tạm dừng: lượt Test huỷ, điểm sửa, HV rời lớp, kết thúc lộ trình. Lý do ghi đúng từng loại. Lượt còn Case thì ghi "Phối hợp dừng".
3. Chụp lại bốn băm TD4-a (`QL toi`, `QL tat-ca`, `QT tat-ca`, `QT tat-ca cn`): dòng Xếp lịch MT có thêm quyền đổi người. Đã so danh sách của cả 35 tài khoản dữ liệu mẫu: cùng dòng, cùng thứ tự, chỉ khác trường đó.
4. **Còn chờ PTA:** dòng "n lớp" ở khung Nhắc việc (N578) cần sửa `web/src/modules/platform/NhacViec.tsx`, thư mục cấm. Xem `ban-giao-75a.md`.

## Câu hỏi logic (K19)
| Câu | Trả lời | Phép kiểm |
|---|---|---|
| Có mất chữ đang gõ không | không: sau khi có người sửa, rời ô không gửi nữa cho tới khi chọn bản | D71g-1 … 4; thử thật hai người trên ba loại ô |
| Việc đã xong có đổi theo hôm nay không | người, HV, tuyến lấy ở lúc xong | D71g-5, 7, 8 |
| Việc còn mở có đổi cách tính không | không: SOS còn mở vẫn theo lớp hôm nay | D71g-5 |
| Tin máy đóng có nói thật không | "Dừng" kèm lý do, câu ở chuông ghi "đã dừng" | D71g-6 |
| Quyền có rộng hơn không | chỉ mục 1 ở trên, đúng một HV | D71g-9 |
| Sổ nghĩa vụ (Phân tích) có đổi số không | không: HV ở trường riêng `hvXem`, `studentId` vẫn trống | D71g-8, `prN91`, `prDot62d` |
| Trang cũ còn mở có lưu được không | được: không đổi đường lưu; tham số `dot=1` là thêm, không bắt buộc | D71g-7 |

## Tốc độ + compute
Không thêm request, không thêm câu SQL. Câu đọc việc chính SOS thêm một cột con, chỉ chạy với việc đã xong. `tocDo.run`: 99 mục đạt, không nâng trần nào.

## Đã kiểm
- `prDot71g` 11 ca; các ca mục 13 chạy đỏ trước khi sửa.
- 186 tệp phép kiểm có đọc các tệp vừa sửa, trên mã cuối: 4.143 ca đạt, 14 ca đỏ (`sosV3` 3, `keHoachTest` 1, `prSos` 1, `prYt4` 9). Chạy đúng nhóm đó trên `9701df834` (trước Đợt 74) đỏ y 14 ca này; lượt `npm run check` đầy đủ sẽ cho biết chúng có xanh khi chạy đúng thứ tự không.
- Hai phép kiểm cũ dò chữ trong mã đã đổi theo: `prMtCham` ③ (thêm luật chấm chéo), `prN272` a1 (nay kiểm hành vi, không dò tên biến).
- Kèm một commit riêng sửa hai phép kiểm đỏ từ Đợt 74, ghi ở cuối `ban-giao-74.md`.
- `tsc` máy chủ và web đạt. Máy kiểm trên các tệp vừa sửa: 59 "phải sửa", 24 "nên xem", bằng đúng bản trước, không thêm lỗi mới.
- Mở màn tối, 1440 và 1280, cặp trước / sau trên cùng dữ liệu thử.
- **Chưa xem trên màn:** đầu panel việc con SOS đã xong (K3-L09; dữ liệu mẫu không có dòng để bấm, chỉ kiểm bằng máy) và tin "Dừng" ở chuông (L1-L02, chỉ kiểm bằng máy). Chưa thử trên bản chép thật.

## `ponytail:`
Không có chú thích mới.

## Để bấm thử cuối
- Hai TVV mở cùng một Trao đổi với PH, cùng gõ Kết quả: người lưu sau thấy cả hai bản.
- Hai GV viết cùng một Báo cáo PH: như trên.
- GVCN: "Lưu, sang HV kế" liên tục 5 HV, ô viết luôn thấy đủ.
- Tạm dừng một HV đang SOS: chuông GVCN ghi "đã dừng", mở việc đã xong thấy Phụ trách là GVCN.
- Đã xong › mở một việc con SOS: đầu panel có tên HV, bấm được.
- GV chấm chéo: Đã xong › mở lại việc Chấm Speaking, chỉ thấy HV của mình.
- Head giao Xếp lịch MT cho một GV: GV thấy việc, xếp được lịch của HV đó, không xếp được HV khác.

## Sửa sau rà mã (31/12)
Bốn lỗi PTA rà đều đúng, đã sửa cả bốn.

| Lỗi | Sau khi sửa | Kiểm |
|---|---|---|
| P1 · ô Mô tả có câu máy, đang đóng mà hiện "vừa sửa · Giữ của tôi", bấm là xoá chữ vừa lưu | ô đóng luôn theo bản mới; nháp bắt đầu và sau Hoàn tác là chữ đang có hoặc câu máy; người chỉ xem không thấy hai nút | D71g-10; thử hai người: lưu rồi mở lại sau 11 giây, người khác sửa, người khác xoá, đang gõ, Hoàn tác về câu máy |
| Cùng loại, tự soát thêm · Trao đổi với PH có chữ từ lần báo cũ | chữ cũ mất đi đúng lúc người khác ghi Kết quả, mình chưa gõ gì: theo bản mới, không hỏi | D71g-10 |
| P2 · SOS xong ở lớp A rồi HV chuyển lớp B | Phụ trách, tin Xong và Dừng theo GVCN lớp HV học đúng ngày xong | D71g-12 |
| P2 · Báo cáo PH, "Giữ của tôi" rồi Hoàn tác | về bản người kia, bấm nữa thì về bản mình; đổi HV rồi quay lại vẫn còn nút | D71g-11; thử hai người |
| P3 · Kết quả từng HV: hai người ghi trùng chữ | hết báo xung đột, gõ tiếp thì lưu được | thử hai người |

**Khác lời PTA một điểm:** ngày xong mà HV không còn học lớp nào (nghỉ đúng ngày máy đóng việc) thì giữ GVCN lớp của lượt SOS, thay vì nhảy sang Head.
Tốc độ: không thêm request, không thêm câu SQL.

Đã kiểm: 73 tệp phép kiểm liên quan; chỉ còn 4 ca đỏ có sẵn từ trước Đợt 74 (`sosV3` 3, `keHoachTest` 1). `prN272` sửa lời gọi hàm theo kiểu mới, luật giữ nguyên. `tocDo.run` 99 mục đạt. `tsc` hai phía đạt. Máy kiểm giao diện bằng đúng bản trước.

## Sửa sau rà lần hai (31/12)
Các lỗi PTA rà đều đúng, đã sửa hết. Hàng P2 ở "Sửa sau rà mã" phía trên thay bằng hàng đầu bảng này.

| Lỗi | Sau khi sửa | Kiểm |
|---|---|---|
| P2 · SOS của lớp A, HV sang B trước hạn, GVCN A làm nốt | Phụ trách và người nhận tin = người đang giữ ở ngày xong (`nguoiGiuCha` tính tại ngày đó, chỉ tính lần rời lớp đã có lúc ấy); hàm không trả ai mới lấy GVCN lớp HV học ngày đó. "Đã hoàn thành" và Phân tích cùng người với panel | D71g-12 |
| P3 · ghi danh cũ hoàn thành mà thiếu ngày kết thúc | xếp sau ghi danh còn hiệu lực, rồi lấy lớp vào sau cùng | D71g-13 |
| P3 · câu máy đổi khi Mô tả còn trống | chưa gõ thì ô theo câu mới, rời ô không lưu câu cũ; đã gõ thì giữ, không hỏi | D71g-10 |
| P3 · Báo cáo PH, "Giữ của tôi" rồi đổi HV | quay lại vẫn còn Hoàn tác | D71g-11; bấm thử |
| P3 · Đợt 74, câu đỏ "Cần ít nhất n ký tự" | tự hết khi Kết quả đổi | bấm thử |
| P3 · Đợt 74, ô bước A còn chữ chưa lưu được | ô A ở lại, lỗi của bước B báo ở góc màn | bấm thử (mất mạng) |

**Làm thêm, cùng loại:** "Mô tả việc chính" mang câu máy như chữ của người: câu máy đổi lúc đang gõ thì hỏi "người khác vừa sửa", Hoàn tác thì lưu câu máy thành chữ người. Nay dùng chung cách với ô Mô tả. "Dùng bản mới" ở Báo cáo PH cũng giữ Hoàn tác khi đổi HV, vì chữ của mình chỉ còn ở đó.
**Giữ nguyên:** quyền sửa việc SOS đã xong vẫn tính theo hôm nay, không rộng thêm. Người giữ lúc đó nay đã nghỉ việc thì ra Head chi nhánh lớp gốc, đúng như `nguoiGiuCha`.
Tốc độ: panel không thêm câu SQL (người giữ hôm nay và ở ngày xong đi chung một câu). "Đã hoàn thành" đọc thêm một lô, chỉ khi có SOS đã xong mà HV đã rời lớp của lượt.

Đã kiểm: 136 tệp phép kiểm liên quan; chỉ còn 4 ca đỏ có sẵn từ trước Đợt 74 (`sosV3` 3, `keHoachTest` 1). `tocDo.run` 99 mục đạt, không nới trần. `tsc` hai phía đạt. Máy kiểm giao diện bằng đúng bản trước.
