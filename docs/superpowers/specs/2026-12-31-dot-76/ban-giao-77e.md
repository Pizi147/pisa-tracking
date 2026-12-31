# Bàn giao Đợt 77e: Tổng quan xếp theo số việc, hộp chuyển người (N585 ý 9, 10; N583)

Nhánh `claude/dot-77e-tong-quan-nghi`, nền `063f80394` (`claude/dot-76-gop`). Chưa đẩy, không PR, không bảng mới, không migrate.

## Đã làm
- **Mục 24** `8a202cef4`: Người quá hạn xếp người nhiều việc trước, "Chưa có người phụ trách" cũng theo số việc; mở một người thì việc trễ lâu nhất đứng đầu. Đầu bảng ghi "35 người · 437 việc".
- **Mục 25** `a597f0cc6` (máy chủ), commit "mục 25 (web)": một hộp cho bốn cửa: xoá tài khoản, gỡ vai / bớt chi nhánh, đổi TVV, thay GV.
  - Chọn một người cho tất cả, rồi đổi riêng từng lớp, từng HV, từng phần của lớp (GVCN, L, R, W1, W2, S). Việc đang mở theo người nhận HV; để trống thì về Head.
  - Hộp đọc máy chủ một lần lúc mở, chỉ đọc; đổi lựa chọn thì web tự cộng việc theo HV, theo phần của lớp. Câu báo xong ghi số máy chủ đã ghi.
  - Một lần lưu, một Hoàn tác trả đúng từng HV, từng việc. Người đã bị đổi tiếp thì giữ và báo tên.
  - Đổi TVV, thay GV: HV, phần không chọn thì "Như cũ"; chọn lại người cũ cho một HV cũng là giữ như cũ.
  - Máy chủ tự kiểm người nhận: đúng vai, đúng chi nhánh, còn làm, không phải chính người đó.
- **Cửa mới:** Danh sách học sinh đang lọc một TVV có nút "Đổi TVV · n HV" · Phân công GV gõ đúng tên một GV có nút "Thay … · n phần".
- **Đường mới:** `POST /chuyen-nguoi/:id/{xem,doi-tvv,thay-gv,hoan-tac}`. Xoá tài khoản và lưu vai nhận thêm `chia`.

## Tổng quan Head, CX theo mẫu `v80/tong-quan.html` (PTA quyết sau rà)
- **Head:** ô đầu là "Việc của tôi ›" thay "Người quá hạn". Bảng Người quá hạn bên dưới giữ đủ.
- **CX:** ba ô Việc của tôi · HV SOS 2–3 · Chưa chốt bước tiếp. Bên trái HV cần chú ý có thêm "từ tuần", Đang thiếu, Người phải làm (thay Còn treo, Hạn); bên phải Meeting chờ kết quả theo từng người giữ, dưới là Tình hình.
- Số "Việc của tôi" là số của menu Công việc, không gọi thêm. Quản trị xem như Head. Trang của Admin không đổi.

| Thao tác cũ | Nay ở đâu |
|---|---|
| Link "Việc của tôi · n ›" ở đầu trang Head, CX | Ô "Việc của tôi ›", cùng đích. Admin giữ link |
| Ô "Người quá hạn" mở danh sách mọi người | Bấm "35 người · 437 việc" cạnh tên bảng |
| Ô "Meeting chờ kết quả" mở mọi buổi | Bấm "91 buổi" cạnh tên bảng; bấm một dòng ra các buổi của người đó |
| Link Lịch thi, Báo cáo ở đầu trang | Giữ, như mẫu |
| CX: cột Còn treo, Hạn (chỉ việc của chính CX) | Bỏ, như mẫu; xem ở Công việc |

- **Đang thiếu lấy từ đâu** (`worklist/hvCanChuY.ts`, `thieuCuaHv`): Case và việc tiếp của Đang SOS; việc Trao đổi với PH, họp với HV còn mở như Công việc "Tất cả" của CX. Người phải làm là người của bước đầu.
- HV còn Case tạm (MT chưa chấm đủ) hoặc Case ẩn sau thi thật (N46) không bị ghi thiếu Phương án. Vì vậy số là 7 HV SOS 3 chưa có phương án, mẫu vẽ 41.
- HV chưa từng có Case thì chưa có ai giữ: cột Người phải làm ghi "Chưa có người phụ trách".

| Đường | Trước | Sau (bản chép thật) |
|---|---|---|
| CX mở bảng HV cần chú ý | `sos23`: 11 câu, 0,09 giây, 99 KB | `/tong-quan/hv-can-chu-y`: 42 câu, 0,28 giây, 1,2 KB |
| Một chi nhánh | 10 câu, 0,03 giây | 33 câu, 0,09 giây |

Số câu không theo số HV. Trần: đường mới 50, trang CX 80 → 136 (đo 104).

## Sửa sau rà mã (11 lỗi)
| Lỗi | Nay |
|---|---|
| 1, 8 Hoàn tác trả HV cho người đã nghỉ, hết vai, sai chi nhánh | Chỉ trả khi người cũ còn vai TVV ở chi nhánh của từng HV (GV: còn dạy ở chi nhánh của lớp); không thì giữ, báo tên HV, mã lớp. Khôi phục tài khoản cũng vậy |
| 7 Người nhận cũng nghỉ | HV, phần lớp đang trống thì về người được khôi phục |
| 2 `voiXacNhan` | Dùng chính kho của lời gọi, không mở bản sao |
| 3, 4 Lưu bị chặn ở ô hộp không có | Người nghỉ: chỉ kiểm các ô vừa chọn người. Ô GVCN để trống vẫn nằm trong bản ghi Khôi phục |
| 9 BPXL hai tin | Một lần lưu cho mọi lớp, một tin |
| 5 Danh sách đổi lúc hộp mở | Lưu thì 409; hộp tự đọc lại, giữ lựa chọn, bỏ dòng không còn |
| 6 Nhận thêm HV, lớp giữa lúc xem và lưu | 409, chưa lưu gì, đọc lại như mục 5 |
| 10 Hoàn tác gỡ vai | Báo số HV, mã lớp giữ lại; Case đã về người cũ không đếm là "giữ" |
| 11 Bản xem ghi rồi cuộn lại | Chỉ đọc (`platform/viecGiu.ts`), đọc một lần lúc mở; xem mục dưới |

Phép kiểm 77e-25…42 (có chi nhánh hai Head, không Head, HV hai lớp, 112 HV). 112 HV trên bộ mẫu: xem 48 câu, xoá 163, khôi phục 50, bằng khi 5 HV.

### Rà lần cuối (nhánh `claude/dot-77e-cuoi`)
- GVCN Pre FOU, GV còn môn gộp cũ: xoá tài khoản, gỡ vai không còn bị 409 mãi. Hộp, lúc lưu và số "chưa có GV" lọc chung một hàm (`coO` ở `chiaNghi.ts`). Dòng không có ô: Pre FOU theo GVCN mới, môn gộp cũ hết cùng người nghỉ; Hoàn tác trả đủ (77e-43).
- Số việc theo HV chỉ gửi HV mà người mở hộp sửa được (77e-44).

### Bản xem chỉ đọc (lỗi 11, PTA duyệt cách)
- Mỗi việc máy chủ trả kèm chỗ quyết người nhận (HV, phần của lớp, việc riêng) và ai nhận khi để trống. `tinhViec`, `tinhSeGiao` (`shared/domain/chuyenNguoi.ts`) cộng theo lựa chọn.
- 77e-40 so bản xem với kết quả lưu thật ở cả bốn cửa, và kiểm mở hộp không ghi gì. Đổi luật người nhận mà quên `viecGiu.ts` thì phép kiểm này đỏ.
- So trên bản chép thật, 82 người: để trống hết lệch 4 / 1.401 việc; chọn hết lệch dưới 1 %. "Việc sẽ giao" đúng 82 / 82, thay GV 46 / 46. Khoảng 40 việc (để trống) đến 260 việc (chọn hết) không còn dòng trong Công việc sau khi lưu nên không so được.
- Chỗ còn lệch: Case của HV đã sang lớp khác; bài hai kỹ năng tách cho hai GV thì kể cho một người; thay GV thì vài bài Nhập điểm vẫn sang GV mới mà bảng không kể.

**Khác mẫu:**
- Để trống: chắc một người thì ghi tên (Lead TVV duy nhất, hoặc Head). Chi nhánh có hai Lead TVV thì ghi "Head hoặc Lead TVV nhận".
- Viết Báo cáo PH ghi "GV của lớp", không ghi tên: người viết tính theo số tuần đã dạy, không theo ô vừa chọn.
- Việc của BPXL, CX có nhiều người cùng vai thì ghi "Người cùng vai".
- Lớp chọn người, lớp để trống trong cùng một lần: Admin của lớp để trống ghi "Admin của chi nhánh" khi chi nhánh có từ hai Admin.
- Đổi TVV, thay GV: việc chưa chọn ai ghi "Như cũ".

Hai nơi còn chạy thử rồi cuộn lại, web không gọi tới: `GET /admin/accounts/:id/xoa` và câu hỏi 409 của `PUT …/roles` khi không gửi `chia`. Giữ vì các phép kiểm cũ dùng; muốn bỏ thì làm riêng.

## Số câu trên bản chép thật (trước → sau)
| Thao tác | Trước | Sau |
|---|---|---|
| Lưu gỡ vai | 21 · 29 | 21 · 27 |
| Mở hộp xoá, gỡ vai (đọc một lần, không ghi) | 276 · 289 | tối đa 117 (0,2 giây) |
| Xoá | 326 · 332 | 184 · 188 |
| Mở hộp Đổi TVV (112 HV) | mới | tối đa 48 (0,05 giây) |
| Mở hộp Thay GV | mới | tối đa 115 (0,2 giây) |
| Đổi lựa chọn trên hộp | mới | 0 |

Số câu không theo số HV (77e-13: 5 HV bằng 25 HV).

## Tệp ngoài danh sách, sửa vài dòng
`classes/{lienPhongBan,phanCongGv,hocVienLop}.ts` · `students/students.ts` · `platform/viecKhiXoa.ts` · `shared/domain/phanCongGv.ts` · `web/src/index.css` (khối `.nn-*`) · `web/.../students/{StudentsPage,GocPhanCongGv}.tsx` · `web/.../platform/{SuaTaiDong,AccountsAdmin}.tsx`.

## Khác mẫu, [XM]
1. Chỉ "Việc được giao" có ô chọn người riêng. Mẫu cho chọn riêng từng loại việc của GV; ở đây các việc đó theo GV mới của lớp và kỹ năng.
2. Case: để trống thì ở người nghỉ, Head làm thay (N140); có GV mới thì theo GV mới.
3. Thay GV: mẫu có hàng "26 việc đang giữ · Ở lại …" để chọn người khác nhận việc cũ. **PTA quyết: không thêm** (N83 thắng mẫu), việc quá hạn ở lại GV cũ, hộp chỉ kể việc rời đi.
4. Người không dạy môn đó mờ "không dạy L" như mẫu. GV chưa khai kỹ năng nào thì vẫn chọn được. "Người thay cho tất cả" chỉ nhận GVCN ở lớp họ có dạy; lớp còn lại để trống.
5. Hộp Xoá bỏ dòng email và bảng dấu vết như mẫu. `GET /admin/accounts/:id/xoa` web không gọi nữa, còn giữ vì phép kiểm.
6. Nút "Đổi TVV", "Thay GV" không hiện trên điện thoại, và khi Phân công GV còn dòng chưa lưu.
7. Tổng quan Head, CX: **đã làm theo mẫu**, xem mục riêng ở trên.
8. Số cạnh tiêu đề còn dạng chữ như mẫu; dạng viên tròn (N590) để Đợt 78 đổi cả app.

## Phép kiểm cũ đã sửa
71k-7 (bảng "sang ai" khớp từng HV) · 71k-10, 71k-11, 71k-17, 76b-9b (hộp mới thay bảng hỏi trong hộp Sửa; vẫn kiểm chưa bấm thì chưa lưu, có Hoàn tác, đóng hộp thì lựa chọn còn, lưu nửa chừng nói rõ).

Thêm vì hộp mới: PR-XOA (5), N1 (7), BANG-2, BANG-3, 66b-8.

## Câu hỏi logic (K19)
| Mã | Trả lời | Phép kiểm |
|---|---|---|
| E1 [B] | Bốn cửa có Hoàn tác ngay | bấm trên bản chép cả bốn cửa |
| E5 [M] | Trả đủ HV, lớp, việc | 77e-4, 77e-9, 77e-10, 77e-15; so mọi bảng trên bản chép |
| E5 [M] | Có người đổi tiếp thì giữ, báo tên | 77e-5, 77e-8, 77e-11 |
| F3 [M] | Người nhận sai vai, chi nhánh, đã nghỉ thì không lưu gì; người không có quyền thì 403 | 77e-6, 77e-14, 77e-15 |

## Kiểm
- Kiểu máy chủ, web: 0 lỗi. 77e-1…44 xanh. `tocDo.run` 99 / 99 đạt. Đã chạy lẻ khoảng 70 tệp liên quan (`SO_CHUOI=300`). **Chưa chạy `npm run check`.**
- Bản chép thật: xoá, gỡ vai, đổi TVV, thay GV rồi hoàn tác, so mọi bảng trừ nhật ký, tin và sổ dẫn xuất: dữ liệu về như cũ; vai cũ được cấp lại bằng dòng mới (như trước đợt này), thay GV còn lại dấu các việc đã dừng.
- `kiem.mjs --tu 1280 --bo 63,19`: 3 "phải sửa" đều báo nhầm hoặc có sẵn (viền bàn phím nằm ở luật chung của `index.css`; "↔" ở Danh sách học sinh có từ trước).
- Ảnh cặp mẫu | web 1440 và 1280 nền tối: thư mục ghi chú chung của phiên PTA, `77e/CAP-*.png` (có tên thật, không vào kho).
- Sau phần Tổng quan: chạy lẻ 113 tệp liên quan, chỉ đỏ `prDot34`, `prS3Chu` (có sẵn). Máy kiểm giao diện: 1 "phải sửa" báo nhầm (viền bàn phím nằm ở luật chung).

**Đỏ có sẵn ở nhánh gộp, không do 77e:**
- `prDot34` d34-6b (2 ca): phụ thuộc ngày chạy.
- `prTraLai` AU-2111 R1: TVV đã sang chi nhánh khác vẫn mở được việc Trao đổi với PH cũ (200, phép kiểm cần 403). Nền `063f80394` cũng đỏ. Cần người rà quyền xem, có thể do luật người theo dõi chỉ xem.
- `prS3Chu` S3 (4): nút "Thôi dán" ở `students/BangDan.tsx` (77d).


**Thấy thêm, chưa sửa:** Đang SOS ở Danh sách học sinh ghi "Chưa mở Case", "Chưa có PA" cho HV đang có Case tạm hoặc Case ẩn sau thi thật (28 HV SOS 3 trên bản chép), nên lọc "Chưa có PA" ra nhiều hơn số ở Tổng quan CX.

## Để bấm thử cuối
- CX: Tổng quan, đổi Fast Track / Lớp thường, đổi chi nhánh; bấm một người ở Meeting chờ kết quả, mở một buổi, Quay lại. Head: bấm số cạnh "Người quá hạn", ô Việc của tôi.
- Quản trị: xoá một TVV nhiều HV, chia một lớp cho hai người, Hoàn tác; gỡ vai một GV ở ô tại dòng và ở hộp Sửa, đóng hộp giữa chừng.
- Lead TVV: lọc một TVV, Đổi TVV, giữ một HV như cũ, Hoàn tác.
- Head: Phân công GV, gõ tên GV, Thay; bỏ tích "Giao việc".
- TVV, GV nhận: một tin cho cả lần chuyển, việc đúng HV.

## Ghép phần sửa 76b
- Đã merge `claude/dot-76b-sua` (`fc0b7ba63`). Vướng một chỗ ở `platform/accounts.ts` (`setRoles`): giữ cả chia người của 77e và gỡ báo mất GV khi cấp lại vai.
- Chạy lẻ 36 tệp liên quan sau khi ghép: còn đỏ `prDot34` d34-6b (2 ca), `prTraLai` AU-2111 R1, đều đỏ có sẵn. Phép kiểm cũ 65b-12a sửa theo hộp xoá mới. Chưa chạy `npm run check`.
