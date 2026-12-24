# N412 · Ghi chú của HV chỉ TVV thấy, Mô tả vi phạm gọn lại

Trạng thái: chủ SP ĐÃ DUYỆT 24/12 mockup `thiet-ke/v66/ghi-chu-va-mo-ta.html` (`#toi` = nền tối). Đang code.
Làm ở nhánh `giao-dien-dong-bo` (phiên PTA Design UI/UX, từ `59c38f42d`), vào main cùng bản giao diện mới.

## Vì sao
Lời chủ SP 24/12 (hai ảnh): "ghi chú nên để bản bên trái (tối hơn), và chỉ hiển thị ở vai TVV, và nên hiển thị thế nào cho gọn gàng hơn ở chỗ nào ok hơn vì thường ghi chú sẽ RẤT DÀI" · "Sao mô tả vi phạm nó bị kệch cỡm thế?"

- Ghi chú là lộ trình TVV đã tư vấn. Dòng ở đầu hồ sơ (N407 ⑤) cắt chữ nên không đọc được gì, bấm mở thì đẩy cả hồ sơ xuống.
- Mô tả vi phạm: `ChiTietVp` (`TraLai.tsx`) chia hai cột, cột nhãn "Mô tả" 120 px gần như trống. Chữ lệch 132 px so với tên vi phạm, hẹp lại, gạch đầu dòng thụt thêm; dòng trên có nền, phần mô tả không có nên nhìn như hai khối rời.

## Cách đã cân nhắc (Ghi chú)
1. **Chọn:** nút "Ghi chú" cạnh "Liên hệ", bấm thì hộp mở ngay dưới nút. Đầu hồ sơ không tốn dòng nào, chữ dài mấy cũng cuộn trong hộp, cùng kiểu với Liên hệ.
2. Giữ một dòng, bấm mở xuống: chữ dài vẫn đẩy cả trang.
3. Thẻ riêng trong một tab: xa đầu hồ sơ, TVV phải đổi tab rồi cuộn.

## Ghi chú
| Việc | Nội dung |
|---|---|
| a1 | Bỏ dòng Ghi chú ở đầu hồ sơ. Thêm nút "Ghi chú" bên trái "Liên hệ" (`HopNeo`, rộng 720, mép phải thẳng mép thẻ). HV chưa có ghi chú: nút là "+ Ghi chú" |
| a2 | Mở ra là ô gõ được ngay, nền tối như ảnh trái (`.field`), cao theo chữ, tối đa khoảng 16 dòng rồi cuộn trong ô. Đọc và sửa cùng một ô |
| a3 | Giữ nguyên cách lưu của `GhiChuHv`: Đóng / Lưu, có chữ mới thì "Huỷ thay đổi", Ctrl + Enter lưu, Esc đóng khi chưa sửa, chặn rời trang khi chưa lưu, "✓ Đã lưu · Hoàn tác". Bấm ra ngoài khi đang có chữ chưa lưu thì hộp KHÔNG đóng |
| a4 | Chỉ TVV và Lead TVV ở chi nhánh của HV thấy và sửa (xét theo `vaiVoiEm`; người nhiều vai thì có một vai TVV là đủ). CX, QT, Admin, QL, GĐCN, GVCN, GV: không nút, không chữ. CX không tính là phía TVV ở đây dù `grantPhiaTvv` có CX |
| a5 | Máy chủ: `studentProfile` chỉ trả `note` cho người ở a4; `updateStudent` nhận `note` chỉ từ người ở a4, vai khác 403 |
| a6 | **Chống mất chữ:** hộp Sửa thông tin (`StudentManagePanel.tsx:336`) đang gửi `note: note \|\| null` cho QL, GVCN, CX. Vai không còn thấy ghi chú thì ô ẩn và KHÔNG gửi `note`, nếu không lưu là xoá mất. TVV giữ ô này |
| a7 | Lịch sử sửa của HV (`lichSuSua.ts`): bỏ trường Ghi chú khi người xem không thuộc a4 |

## Mô tả vi phạm
| Việc | Nội dung |
|---|---|
| b1 | Mọi danh sách dùng `DongViPham` (panel việc của GV, GVCN, TVV, panel trả lại): bỏ nhãn "Mô tả", chữ nằm ngay dưới tên vi phạm, cùng mép trái với tên, chạy tới mép phải khung |
| b2 | Gạch đầu dòng sát mép tên, dòng thứ hai của mỗi ý thẳng chữ dòng đầu |
| b3 | Dòng đang mở và phần mô tả chung một nền. Ngày, người ghi, nút thẳng hàng với tên |
| b4 | Tệp nằm dưới mô tả, không nhãn "Tệp" |
| b5 | Bỏ hàng "Ngày · người ghi" trong phần mở của `ChiTietVp` (dòng đã có ngày, người, môn); giờ ghi hiện khi rê vào ngày |
| b6 | Khối "Lý do trả lại" cùng mép trái với mô tả |

Không đổi: Dịch, lịch sử vi phạm, "đã sửa", chờ GV, bảng Lịch sử vi phạm ở hồ sơ HV (tab Ý thức & Phối hợp).

## Phép kiểm
- `prOv8b.tests.ts` ca `OV8b-GC` đang đòi mọi vai đọc được Ghi chú: giữ mã, sửa thành TVV, Lead TVV đọc và sửa được; QT, CX, QL, Admin, GVCN, GV không nhận trường `note` và lưu `note` bị 403.
- QL, GVCN, CX lưu Sửa thông tin (đổi email) thì `students.note` giữ nguyên.
- Lịch sử sửa: QL không thấy dòng Ghi chú, TVV thấy.
- TVV chi nhánh khác: không thấy, không sửa.
- Ảnh 1440 và 1280, sáng và tối: hộp Ghi chú có chữ dài trên 16 dòng; panel Trao đổi với PH có hai vi phạm mở, một đang trả lại.

Tốc độ: không thêm request, không thêm câu SQL.

Máy kiểm mockup: các mục "phải sửa" còn lại là của trang trưng bày (tên phông rút gọn, trang rộng cố định 1440, khung mẫu lồng khung, hộp nổi đè trang có chủ ý).
