# Khớp / khác · Đợt 18

Khung: `thiet-ke/v62/hop-lan-dang-do.html` (chủ SP duyệt 23/12, N388). Ảnh 1440 trên dữ liệu mẫu, tên HV giả, để ở scratchpad, không commit (K14).

## Khung → thành phần → ảnh

| Khung | Thành phần | Ảnh | Kết quả |
|---|---|---|---|
| Lần đang có còn chỗ | `HopLanDangDo.tsx` | `hop1-con-cho-sang` · `mk1-sang` | KHỚP. Tên lần, tuần, số theo dữ liệu; ô tích là ô chung của app (bo góc) |
| Lần đang có đã đủ 8 | `HopLanDangDo.tsx` | `hop2-du-8-sang` · `mk2-sang` | KHỚP |
| Chỉ còn 2 chỗ | `chonLan.ts` `tichSan` | `hop3-con-2-cho` | Tích sẵn 2 mục cũ nhất, ô chưa tích mờ, "Thêm 2, thành 8/8". Khung không vẽ |
| Hàng chờ dài | như trên | `hop4-hang-cho-dai` | Danh sách cuộn trong hộp, hai nút luôn thấy. Khung không vẽ |
| Chỉ một mục | `HopLanDangDo.tsx` | — | Cùng thành phần, không ô tích; chưa chụp |
| Mất mạng khi đưa vào | `HopLanDangDo.tsx` | `hop5-mat-mang` | Câu lỗi ngay trong hộp, nút thành "Thử lại", ô tích giữ nguyên |
| Cỡ chữ trong hộp | `HopLanDangDo.tsx` | `co16-con-cho` | KHÁC: khung 15 / 22, web 16 / 22 theo thang cỡ chữ (`prNenTypoMau`), như hộp Lưu phân công |
| Tên lần dài (loại "Khác" gõ tới 120 chữ) | như trên | `co16-du-8-ten-dai` | Tên tự xuống dòng, trạng thái không vừa thì xuống cả cụm. Khung không vẽ |
| Nền tối | như trên | `hop1-con-cho-toi`, `hop2-du-8-toi` · `mk1-toi`, `mk2-toi` | KHỚP |

Ảnh khác: `ds-truoc-khi-hoi` (danh sách trước khi hỏi) · `form-tao-moi-8` (Tạo lần mới, 8 / 8) · `sau-dua-vao` (tin "Đã thêm 3 mục" · Hoàn tác) · `lan-tu-vao` (lần có mục tự vào) · `mo-lan-tu-hop` · `tin-tu-vao` (nút "Mở lần") · `da-xong` · `phieu-lop-thuong` · `phieu-ft`.

## Thao tác TRƯỚC → SAU

| Trước | Sau |
|---|---|
| HV có lần chờ Head: mở việc Xử lý vi phạm là vào thẳng lần đó, không thấy mục đang chờ | Còn mục chờ thì mở ở danh sách như mọi HV; hết mục chờ thì vẫn mở lần đó |
| "Xử lý vi phạm · n" vào thẳng form | HV có lần còn dở thì hỏi trước: "Đưa vào lần đang có" hoặc "Tạo lần mới" (khoá 5 giây). HV khác như cũ |
| Lần đang chờ Head thì không tạo được lần khác (báo lỗi) | "Tạo lần mới" tạo được |
| Người khác vừa gửi lần khác: báo lỗi | Hiện hộp hỏi, chữ và tệp đang nhập còn nguyên |
| "Lưu và xử lý" luôn vào form | Mục vừa ghi đã tự vào lần còn dở thì mở lần đó |
| Tin sau khi ghi: "Đã ghi…" | GIỮ. Mục đã vào lần thì "Đã ghi · vào {lần}", thêm nút "Mở lần" khi ghi cho một HV |
| Tích bao nhiêu mục cũng được | Tối đa 8, ô chưa tích mờ đi, cạnh tiêu đề ghi "8/8" (panel xử lý, Gộp vi phạm, Sửa cả lần) |
| "Chỉ ghi nhận", "Trả lại", "Khôi phục", "Không xử lý", Hoàn tác | GIỮ. "Không xử lý" hiện thêm ở danh sách khi HV có lần còn dở |
| Bỏ vi phạm khỏi lần rồi Hoàn tác | GIỮ, kể cả lần cũ có quá 8 mục |
| Phiếu điểm MT (18a) và phiếu lớp thường: tuần gốc cạnh tuần bù | BỎ tuần gốc (N383), GIỮ chữ "vắng" |
| Tab Đã xong: Case in tuần của lượt | In tuần của đúng kỹ năng, giống lúc còn làm |
