# Bàn giao · 35d: Admin xoá từng kỹ năng của MT, Chốt cuối khoá theo ô tích

Nhánh `claude/dot-35d-admin-chot`. Không migrate, không cấp quyền mới cho vai, không đổi bố cục.

## Đã làm
**Việc 9 · Admin xoá, khôi phục từng kỹ năng**
- Admin đúng chi nhánh của lớp xoá và khôi phục một kỹ năng như Head, ở hộp MT (Kế hoạch Test) và hồ sơ lượt. Một hàm `duocBoKyNang` (`moSuaLichTest.ts`) cho cả nút và lúc ghi. Admin chi nhánh khác, GV, GVCN, TVV, CX: 403. BPXL giữ luật cũ (chỉ kỹ năng chưa có điểm). Admin CP kiêm BPXL thì ở lớp MB vẫn chỉ là BPXL.
- Kỹ năng đã có điểm: hỏi "Kỹ năng đã có điểm — Xoá cả điểm?". Trước đây hộp MT chỉ báo lỗi đỏ, không có nút đồng ý, kể cả với Head; nay dùng hộp hỏi chung (`canXacNhan`).
- Xoá kỹ năng trống cuối cùng: hỏi "Lượt đủ điểm, máy sẽ chốt kết quả. Vẫn xoá?" trước khi ghi. Xoá, đưa lại nhiều kỹ năng trong một lần lưu thì xét trên kết quả cuối.
- Hoàn tác ở hộp MT sau khi xoá kỹ năng có điểm: điểm về và đúng Case SOS cũ mở lại. Trước khi sửa, thử thấy điểm về mà Case vẫn đóng.
- Nút mờ ghi "Chỉ Head, Admin".

**Việc 10 · Chốt theo ô tích**
- `locSeChot` (`shared/domain/cuoiKhoa.ts`): nút Chốt, số trên nút, câu "Khi chốt", ô "HV đang có bậc", hộp giao việc và lần gửi cùng một danh sách. "Thử lại n HV" giữ như cũ. Không tự tích hộ.
- Chân trang nói rõ HV sẵn sàng mà chưa tích: "tích HV để chốt" khi chưa tích ai, "còn n HV chưa tích" khi mới tích một phần.
- Lưu nháp xong giữ ô tích, bấm Chốt được ngay.

**Phép kiểm:** `prDot35Admin.tests.ts` D35-1 đến D35-10; `prCuoiKhoa.tests.ts` CK-15, CK-15b, CK-16. Chạy lẻ: `npm run build:server`, rồi `PISA_CHI_TEP=prDot35Admin,prCuoiKhoa node dist-server/server/src/tests/run.js`. CK-16 (chốt 2 / 5, Hoàn tác, chốt nốt) xanh ngay từ đầu: máy chủ vốn đã đúng, phép kiểm này để giữ. Phần nút trên web chỉ có phép kiểm đọc mã nguồn và ảnh.

**Tốc độ:** không thêm câu nào vào `/my-work`, Công việc, chuông, Tổng quan. Lưu hộp MT khi bỏ một kỹ năng: bản đầu 19 lượt mạng, sửa còn trong trần 17 (GB-4 của `prDot28a`, không nới trần). Hoàn tác xoá kỹ năng có điểm tính lại kết quả lượt ngay trong giao dịch, chưa đo trên Turso.

**Tệp sửa ngoài danh sách của Việc 9, 10:** `keHoach/hoanTacLich.ts` (Hoàn tác trả Case) · `keHoach/keHoachTest.ts` (thứ tự xử lý trong một lần lưu) · `seed/xlmtSeed.ts` (dữ liệu demo gặp câu hỏi mới) · `HopKyNang.tsx` (một dòng chú thích).

## [XM]
1. **Câu "Lượt đủ điểm…" hỏi cả Head và BPXL**, vì chung một đường. Chọn vậy để không ai mở SOS mà không biết. Đề xuất: giữ.
2. **Xoá kỹ năng trống cuối, đồng ý, rồi Hoàn tác:** kỹ năng về, lượt hết chốt, nhưng Case SOS vừa mở vẫn còn. Đúng luật hiện có (bỏ "Không mock lại" không xoá Case) và Head vốn đã vậy. Cần PTA quyết có rút Case chưa ai làm gì không.
3. **Thi lại hàng loạt rồi Hoàn tác:** điểm về nhưng Case cũ không mở lại. Có từ trước, không sửa ở đây vì mở lại đúng Case cần thêm luật.
4. **Hai kỹ năng có điểm xoá cùng lần lưu:** hỏi một câu chung, không nêu tên kỹ năng.
5. **HV đã sang chi nhánh khác, lượt ở lớp cũ:** nút Xoá vẫn sáng với Admin lớp cũ nhưng bấm thì 403. Head cũng vậy từ trước.
6. **Hướng dẫn Admin** (`shared/huongDan/admin.ts`, "Admin làm / không làm") chỉ ghi "xoá / khôi phục MT", chưa nói từng kỹ năng. Tệp không giao cho 35d.
7. **`HopThaoTacMt.tsx` nhánh `bo-ky-nang`** không còn lối mở; để nguyên.
8. **Câu quy chế ở nút "?" của trang Cuối khoá** vẫn tính theo mọi HV đang sửa, không theo ô tích.

## Để bấm thử cuối
1. Admin, Kế hoạch Test, mở một MT đã có điểm: Xoá L, Lưu, có câu hỏi; Đóng thì chưa đổi gì; đồng ý thì L mất; Hoàn tác thì điểm và Case về.
2. Admin, MT còn một kỹ năng trống: Xoá kỹ năng đó, Lưu, có câu "Lượt đủ điểm…"; đồng ý thì lượt chốt.
3. Admin, bỏ R và đưa lại S trong một lần lưu: không hỏi câu chốt.
4. Admin, hồ sơ lượt MT: "Khôi phục" ở kỹ năng đã xoá. Admin chi nhánh khác: không có nút.
5. BPXL: xoá kỹ năng trống được, kỹ năng có điểm thì không.
6. Head, Cuối khoá: 5 HV đủ hướng, tích 2: nút "Chốt 2 HV", chân ghi "còn 3 HV chưa tích"; chốt xong 3 HV kia còn "Chưa chốt", chữ đang sửa còn nguyên; Hoàn tác trả đúng 2 HV.
7. Head, Cuối khoá: tích, Lưu nháp, ô tích còn, bấm Chốt được ngay.
8. Head, Công việc: mở Chốt lộ trình dạng panel, làm lại bước 6; việc còn cho tới khi chốt hết HV.
