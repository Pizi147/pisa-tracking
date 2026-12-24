# Lớp A · bản 1: bốn người đi thử

Thử trên mốc `lop-a-1`. Mỗi P0/P1 tôi tự kiểm lại bằng cách bấm lại hoặc đọc mã; lỗi do công cụ thử đã bỏ.

| Người thử (model) | Việc nào trước | Ít bấm | Dễ đọc | Sang em kế | Tin số liệu | Muốn đổi? |
|---|---|---|---|---|---|---|
| GVCN bận (Fable) | 9 | 8 | 7 | 9 | 6 | Có, sau khi sửa lỗi 2 và 3 |
| TVV gọi 15 PH (Sonnet) | 9 | 9 | 7 | 9 | 4 | Có, sau khi sửa lỗi 1 |
| Head sáng thứ Hai (Opus) | 8 | 8 | 7 | 6 | 7 | Có, sau khi sửa lỗi 4 và 5 |
| GV bộ môn Speaking (Haiku) | 5 | 5 | 6 | 5 | 4 | Chưa (tưởng bảng là điểm tổng, xem lỗi 6) |

5 giây: cả bốn chỉ đúng Doãn Quỳnh Anh (thi mai) và nói được vì sao.

## Lỗi

**P0**
1. **Vi phạm tự thành "Đã báo PH" dù chưa nói** (TVV, luồng 9 → 8, Lục Bảo Long). Em có hai việc: GVCN vừa trả lời câu PH hỏi, và RP 1.2 chưa báo PH. Dòng chỉ ghi "và 1 việc nữa"; "Nói gì" và ô Nội dung không nhắc RP 1.2. Bấm "PH đồng ý" thì RP 1.2 đóng luôn, lịch sử ghi đã báo. Gốc: `cauNoi` chỉ nêu vi phạm khi mở từ việc báo vi phạm, còn `DL.lam.traoDoi` đóng mọi vi phạm đang chờ báo. Sửa: "Nói gì" kể đủ mọi việc sẽ được đóng, bỏ được việc nào chưa nói (bản C đã làm vậy).

**P1**
2. **Enter ở bảng Nhập điểm của GVCN dễ đè điểm cũ** (GVCN, luồng 4). Gõ S cho Đức Duy rồi Enter thì sang L 6.5 của Hải Đăng, số bôi sẵn, gõ tiếp là đè. GV bộ môn thì đúng (chỉ có cột S). Sửa: Enter sang ô trống kế.
3. **Gõ một điểm sinh SOS 3 mà không báo** (GVCN, luồng 4, Cù Ngọc Mai S 6.0): em nhảy lên khối Gấp, chỗ nhập không nói gì; Hoàn tác chỉ còn cho ô gõ cuối. Sửa: báo SOS ngay tại ô vừa gõ, hoàn tác được từng ô.
4. **Nút nhắc chung không theo bộ lọc** (Head, luồng 10). Đang lọc Lệch nhịp mà bấm "Nhắc Vy" thì Kiều Thanh Tùng, Ninh Đức Duy (không có trên màn) cũng bị nhắc. Sửa: chỉ nhắc việc đang thấy, số trên nút đổi theo.
5. **HV "Xem lại" được tính là đã chốt** (Head, luồng 12, hai em): không có lớp, không có hướng mà vẫn vào "đã chốt 9/14". Sửa như bản C: không cho vào nút chốt chung, có tuần xem lại.
6. **Bảng của GV bộ môn không ghi là điểm Speaking** (GV bộ môn, luồng 1): cột chỉ ghi MT1 đến MT5, người thử tưởng là điểm tổng nên không tin. Sửa: ghi "Speaking" ở đầu bảng.
7. **Tutor đã quá hạn 3 ngày mà lời nói với PH vẫn ghi "Lớp đang làm… đến 22/12/26"** (TVV, luồng 8, Mạc Gia Hân), lại điền sẵn vào Nội dung. Sửa: quá hạn thì nói đúng là chưa có kết quả.

**P2**
- Ô Nội dung điền sẵn điểm số và lời GVCN, đọc như biên bản đã nói dù chưa nói (TVV).
- "Hẹn gọi lại" chỉ chọn ngày; mẹ Gia Hân chỉ nghe máy 11:30–13:00 (TVV).
- Câu GVCN trả lời không kèm câu đã hỏi (TVV). Muốn hỏi GVCN phải qua ba bước, không có nút trong khung gọi.
- Bậc vi phạm chọn sẵn RP 1.1 nhưng không nói vì sao, dù mô tả ghi "lần thứ ba trong hai tuần" (GVCN).
- Xử lý xong Đức Duy, việc còn lại của em rời khối Gấp nên không biết ở đâu (GVCN).
- 19 HV đang học, "Tất cả 20", mẫu số 14 rồi 18: ba con số không lời giải thích (GVCN, Head).
- Mở Nhập điểm thì bảng nằm dưới màn; bốn ô trống không nổi (GVCN).
- Đã nhắc rồi mà nút "Nhắc Vy" vẫn còn, chỉ mất viền; "Hoàn tác" mất khi mở một em (Head).
- Nhật Minh "PH chưa biết SOS" nhưng Head chỉ nhắc được GVCN, không nói vì sao.
- Lớp đã kết thúc: "Sang …" không theo thứ tự bảng (Head). Báo cáo PH cũng vậy (GV bộ môn).
- Chọn lớp mới rồi mà dòng đỏ "Chọn lớp mới" vẫn còn. Cuối khoá không có ô chọn hết (Head).
- Dòng "✓ … Hoàn tác" hiện hai nơi (GVCN). Hộp phải ghi "thiếu 0.5", bảng ghi "Speaking thiếu 1.5" (TVV).

## Thừa
Hộp "9 HV của tôi" lặp nút lọc và cột Thi (TVV) · bốn thanh kỹ năng và "Nhập điểm" với Head · dãy SOS trong khung MT5 trùng nút lọc (GVCN).

## Thiếu
Lần nhắc trước lúc nào, đã xem chưa (Head) · cuối khoá: ý kiến GVCN, PH đã biết chưa · lớp mới: sĩ số tối đa, lịch, trình độ · lớp thường đã kết thúc: một số "7/10 đạt" như FT (Head).

Chữ không hiểu: "Mở tuyến", RP 1.1, WL1, "SOS 1 tạm", "Gợi ý" và "Nháp"; "và 1 việc nữa" trông như bấm được.

## Số lần bấm (ít nhất, phiên A cho máy đi; người thử đi khớp hoặc hơn 1–3)
| Luồng | 1 | 2 | 3 | 4 | 5a / 5b | 6a / 6b | 7a / 7b | 8 | 9 | 10 | 11 | 12 | 13 | 14 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| A bản 1 | 0 | 1 | 4 | 2 | 4 / 2 | 1 / 3 | 5 / 2 | 4 cho 3 HV | 7 | 2 | 9 | 8 cho 5 HV | 0 | 4 |

Cột hiện nay đang được đếm lại từ mã, xem `nhap-vai-hien-trang.md` và `so-diem.md`.

## Giữ và cho bản ghép mượn
1. "Cần chú ý / Gọi ai trước": lý do, SĐT, lần trước và nút việc trên một dòng; việc của mình và bên kia đi đôi.
2. Lưu xong tự mở em kế đúng việc đang chờ, có Hoàn tác; TVV mất 1–2 lần bấm cho một PH.
3. Bấm một kỹ năng ở khung MT5 ra ngay HV hụt kèm lý do; lớp FT đã kết thúc trả lời trong 10 giây bằng bốn con số to.
