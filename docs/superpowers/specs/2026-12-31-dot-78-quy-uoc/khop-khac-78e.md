# Đợt 78e · Khớp / khác với mẫu `thiet-ke/v80/luoi-cham.html` (B, "2/3 môn đạt", "Ghi mờ")

Ảnh ở `docs/anh/dot-78e/` (không commit).

## Khung mẫu → thành phần → ảnh

| Khung mẫu | Thành phần web | Ảnh | Kết quả |
|---|---|---|---|
| Cặp ô: khung 44 × 34, "/" 16, tổng mờ 38 × 34, giữa cột | `ODiemThuong`, `.o-hai-so` `.o-dung` `.o-tong` | 1, 2, 3 | KHỚP |
| Chưa chấm, thường | `.o-tong` không khung, chữ mờ | 4 | KHỚP |
| Rê vào cặp ô: gạch chấm; rê đúng tổng: hiện khung | `.o-cap:hover .o-tong` | 4 | KHỚP |
| Đang sửa tổng (bấm, hay gõ "/") | `.o-tong:focus`, chọn sẵn cả số | 4 | KHỚP |
| Đề khác cả lớp: khung và số vàng, rê ghi "Cả lớp 40 câu" | `.o-khac` | 4 | KHỚP |
| Sai: "Ít nhất 30" sau ô tổng, không che | `DongLoiNhap`, `.o-cap[data-loi]` | 4 | KHỚP |
| Vừa lưu: "✓ Hoàn tác" sau ô tổng | `DauDaLuu` | 4 | KHỚP, trừ gạch chân (KHÁC 1) |
| "vắng" mờ trong ô | `placeholder` | 8 | KHỚP |
| "Vắng", "Đã huỷ", "W1 JAN" chữ trơn giữa cột | `OHuyGo` (`chu`), `.o-chu` | 8 (W3 AUG), 9 (Vắng); "Đã huỷ" chỉ có phép kiểm 78e-8 | KHỚP |
| Viên "2/3 môn đạt", Final "82 %", chưa chấm "–" | `KetQua luoi`, `.kq-vien` | 1, 7, 8 | KHỚP, cỡ viên theo app (KHÁC 2) |
| Hàng 56, đầu cột không còn "/40" | `.luoi-thuong … td`, `cotDs` | 1, 7 | KHỚP |
| Tổng số câu cuối bảng | `congCu` | 1 | GIỮ |
| Nhãn Case, "còn … chưa chấm · quá hạn", chữ dưới ô | | 7 | BỎ (sang chữ rê chuột) |

## Khác mẫu, có chủ ý

1. "Hoàn tác" không gạch chân lúc đứng yên: luật D39g-1 của app.
2. Viên Kết quả cao 22, chữ 12 như mọi viên trong app (`CHIP_TRON`); mẫu vẽ 24 / 13.
3. Panel việc bốn môn, cột chỉ 102 px: "✓ Hoàn tác" và câu lỗi đứng dưới cặp ô, ô 36 và tổng 30; "Vắng → huỷ" xuống hai dòng. Hàng vẫn 62, không xê dịch.
4. Màn 1280: ⋯ ẩn trong lúc "✓ Hoàn tác" đang hiện (tối đa 10 giây), vì không đủ chỗ.

## [XM]: PTA trả lời 01/01/2027

Câu 1: giữ như web (đúng N38). Câu 2: đã đổi, ô chỉ đọc cũng ghi "Vắng" (phép 78e-8b). Câu 3: đã báo chủ SP, giữ ở chữ rê chuột tới khi chủ SP muốn khác.

1. **"Vắng → huỷ" chỉ hiện khi lần vắng này thật sự huỷ bài.** Mẫu ghi chữ đó cho mọi HV đã vắng một lần, nhưng N38 mục 3: lớp thường vắng nhiều lần vẫn dời, không huỷ. Web theo máy chủ (`vangRa.kq`).
2. **Ô chỉ đọc vẫn ghi "-"** ở tuần vắng (lời giao: giữ như nay), còn ô sửa được ghi "Vắng". Đề xuất: cả hai cùng ghi "Vắng".
3. **Gợi ý cuối khoá** ("→ Pass", "→ lên + bổ trợ") và "… dời sang W3 SEP" không có trong mẫu nên chuyển vào chữ rê chuột của viên. Nếu TVV cần thấy ngay, phải vẽ thêm vào mẫu.

## Thao tác trước → sau

| Thao tác | Trước | Sau |
|---|---|---|
| Gõ điểm, Enter, ↑ ↓, Esc, gõ "-" | có | giữ |
| Đổi tổng một HV | Tab hay bấm vào ô tổng | bấm vào ô tổng, hoặc gõ "30/38"; dán "25/38" cũng tách đôi |
| Xoá trống ô tổng | báo "Nhập cả tổng số câu." | về tổng của lớp; lớp chưa có tổng thì báo như cũ |
| Tab | điểm → tổng → ⋯ → ô kế | thẳng ô điểm kế; còn sai thì đứng lại như Enter |
| ⋯ bằng phím | Tab tới ⋯ | Alt + ↓ từ ô nhập; ô không nhập được vẫn Tab tới ⋯ |
| Tổng nhỏ hơn số câu đúng | lỗi ở ô điểm | lỗi ở ô tổng, "Ít nhất 30" |
| Hoàn tác khi ô khác còn chữ đang gõ | chữ nằm lại, chưa lưu | chữ đó lưu trước, rồi hoàn tác |
| Ô tuần vắng | ô nhập có "-" | chữ "Vắng", bấm hay Tab vào là ô nhập như cũ; Enter bỏ qua ô này |
| Nút Vắng, Nhận xét, Dời lịch, Huỷ / Khôi phục, Lịch sử, chấm trùng, hỏi khi rời trang, "n ô chưa lưu" | có | giữ |
| Hạn chấm, tuần vắng, tuần thi khác, Case, môn còn thiếu | chữ trên màn | rê chuột |
