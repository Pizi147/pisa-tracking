# Bàn giao · Đợt 35b: một loại vi phạm, "Không nâng bậc VP", "Kèm 1-1 với GV" (N478, N479)

Nhánh `claude/dot-35b-vi-pham`. Không migrate, không đổi bố cục, không câu SQL mới.

## Đã làm
- **Một loại vi phạm (Việc 3):** form ghi không còn công tắc "Chỉ nhắc nhở". Máy chủ trả 400 khi ghi một, ghi nhiều, hoặc đổi vi phạm thành nhắc nhở; câu lỗi: `Đã bỏ "Chỉ nhắc nhở". Tải lại trang rồi ghi lại.`
- **Bỏ việc TVV nhắc nhở phụ huynh sau 3 ngày:** hàm đêm không sinh việc này nữa. Việc cũ đang mở vẫn trả lại, hoàn thành, Hoàn tác được; không nhận thêm mục.
- **Nhắc nhở cũ:** còn việc mở thì ở "Vi phạm đang chờ", không thì ở Lịch sử. Vẫn sửa chữ được. Đổi thành vi phạm thì máy chủ còn nhận, web không còn chỗ bấm (đúng kế hoạch).
- **Chữ "Vi phạm / Nhắc nhở"** thành "Vi phạm" ở menu, nút, tab, hướng dẫn, bản Anh. Dòng cũ và ô lọc ở hồ sơ HV giữ chữ "Nhắc nhở".
- **"Không nâng bậc VP" (Việc 4):** nút, thẻ Head duyệt (kể cả thẻ đang chờ), Mô tả việc, câu lỗi, hướng dẫn, bản Anh.
- **"Kèm 1-1 với GV" (Việc 5):** tên loại PA. PA quy chế mới ghi "Kèm 1-1 · đến MT3"; chip ở thẻ duyệt ghi "Kèm 1-1". Câu GV đã gõ, lịch sử cũ giữ nguyên.
- `npm run kiem-sau-init` in một dòng cảnh báo khi Quản trị › Case & SOS › Phương án còn tên "Học Tutor".
- **Hộ 35d:** hai câu hướng dẫn Cuối khoá nói theo ô tích.
- **Phép kiểm:** `prDot35Vp.tests.ts`, 35B-1 đến 35B-9. Chạy lẻ: `npm run build:server`, rồi `PISA_CHI_TEP=prDot35Vp node dist-server/server/src/tests/run.js`.

## So bậc
DB mẫu 146 HV, thêm 57 nhắc nhở và vi phạm mới, chạy hàm đêm 5 ngày trên main và trên nhánh này: bậc, bậc kế, số "3 / 2", hạn khác nhau ở 0 HV. Main sinh 57 việc nhắc nhở, nhánh này sinh 0. **Chưa so trên bản chép dữ liệu thật** (máy cloud không có); PTA so.

## Đã chốt sau khi mở PR (26/12)
**Vi phạm bị máy tự rút** (GV không phản hồi trả lại, N125): **thêm nút "Khôi phục"**, làm ở phần bố cục sau, không ở PR này. Vì sao cần: công tắc vừa bỏ là lối duy nhất trên web để tính lại vi phạm này; chưa có nút thì phải ghi vi phạm mới.
- Chỗ đặt: dòng "Đã rút · GV không phản hồi" ở hồ sơ HV, hồ sơ lớp, Lịch sử của panel Xử lý (nay ẩn vì dòng đó mang `chi_nhac = 1`, `XacNhanXuLyPanel.tsx`, biến `nut`).
- Máy chủ: sửa vi phạm với `chiNhac: false` đã xoá dấu rút và tính lại. **Hoàn tác thì chưa có:** đổi ngược lại nay bị chặn 400 và ngày rút đã mất, nên cần đường riêng trả đúng `chi_nhac`, `rut_luc`.
- Khôi phục làm HV tính lại "3 / 2", có thể sinh việc Xử lý vi phạm. Vi phạm không tự quay về lần xử lý cũ. Phép kiểm cần cả hai.

## [XM] Cần PTA trả lời
1. **Thứ tự gộp với 35d:** hướng dẫn Cuối khoá đã ghi "HV không tích thì vẫn Chưa chốt", nhưng nút Chốt trên main vẫn chốt mọi HV sẵn sàng. Deploy 35b mà chưa có 35d thì Head làm theo hướng dẫn sẽ chốt nhầm HV. Đề xuất: 35d vào main trước hoặc cùng lúc, chưa có thì chưa deploy.

## Tôi tự quyết, PTA xem lại
1. Chặn ghi mới ở đường API, chặn đổi vi phạm thành nhắc nhở ở hàm sửa. Hàm ghi bên trong vẫn nhận nhắc nhở, chỉ để phép kiểm dựng dòng cũ.
2. Nhắc nhở cũ không có việc mở thì không tích sẵn ở form Xử lý; thêm tay vẫn được.
3. HV Lưu trữ rồi học lại, thu hồi lần xử lý, Head từ chối: nhắc nhở cũ không sinh lại việc (theo PTA quyết 9). Chỉ Hoàn tác mới trả việc về.
4. PA quy chế đang chờ xác nhận còn chữ "Tutor · đến MT3"; chỉ đổi sang chữ mới khi máy tính lại SOS của lượt đó. Không báo, không đổi hạn.

## Biết mà không sửa
- `docs/cam-nang/` (cẩm nang HTML và nguồn) còn dạy "Chỉ nhắc nhở": không thuộc tệp được giao.
- Nhãn "Chỉ nhắc nhở" ở thẻ Ý thức của lớp giữ cho dòng cũ.
- Prop `vua` ở `DongYtHv.tsx`, `DongYt31.tsx` không còn ai truyền: xoá ở lần sửa bố cục.
- Chữ "Tutor" nghĩa buổi học, người dạy, "Case Tutor": để phần chờ v75 (PTA quyết 11).
- Nhánh hiện nhắc nhở "đang chờ" không có việc (`ClassYThucCard.tsx`, `StudentYThucSection.tsx`) và tin "Nhắc nhở" cho GVCN lúc ghi (`xuLy.ts`) nay không còn dữ liệu nào đi tới: dọn khi sửa bố cục.
- Trang cũ mở từ trước, đã ghi xong mà mất mạng rồi tự gửi lại sau khi lên bản: có thể thấy báo lỗi dù đã ghi. Rất hiếm.

## Để bấm thử cuối
1. GV: + Vi phạm ở hồ sơ HV, hồ sơ lớp, + Task: form không có công tắc, lưu được, Hoàn tác được.
2. Trang ghi vi phạm mở sẵn từ bản cũ, chọn "Chỉ nhắc nhở", bấm Lưu sau khi lên bản: báo lỗi, chữ còn nguyên.
3. TVV: việc nhắc nhở cũ đang mở: hoàn thành, trả lại, Hoàn tác.
4. GVCN: Xử lý, chọn "Không nâng bậc VP" ở HV đang RP 2.1 + M; Head mở thẻ duyệt thấy cùng chữ.
5. GV: Thêm PA, chọn "Kèm 1-1 với GV"; Head thấy chip "Kèm 1-1". PA cũ "Học Tutor …" giữ câu.
6. Trang tiếng Anh: form ghi, hàng nút xử lý, tên PA.
