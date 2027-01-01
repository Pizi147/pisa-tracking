# Bàn giao Đợt 81b: khung việc, Công việc, Nhắc việc, tuyến, chuông

Nhánh `claude/dot-81b-cong-viec`, nền `a17e1fc73`. Chưa đẩy, không PR, không migrate, không bảng mới. Luật: N598 (`plan.md`). Phép kiểm: `server/src/tests/prDot81b.tests.ts`.

## Từng mục
| Mục | Gốc | Cách sửa | Phép kiểm |
|---|---|---|---|
| 1 | Kho khung chung chỉ giữ một khung. Khung Case dựng trong cụm của khung việc đang ẩn nên gọi đóng cả cụm, tự đóng luôn mình | Kho nhận ra khung mở từ bên trong cụm đang mở thì giữ cả cụm (`khoPanel.ts`, `KhungPanel.tsx`). Cùng gốc, sửa kèm: Tổng quan › Chờ duyệt › "+ Thêm PA" | 81b-1, 81b-2 |
| 2 | Số chỉ được so khi hồ sơ HV của lần lưu còn mở | Lần ghi xong khi đã sang trang khác, hoặc bấm nút trên thông báo của trang trước, thì tải lại số một lần (`api.ts`, `Toast.tsx`, `App.tsx`) | 81b-3 |
| 3 | N570 ③ đặt mọi tin nhận lớp về việc chính Đổi GV | Tin có phiếu thì mở việc "GVCN bàn giao" của lớp đó; dòng "Bàn giao 1 việc" cũng vậy. Không có phiếu thì như cũ | 81b-4 |
| 4 | Số ở nhóm đếm cả việc của người khác, đầu trang và menu thì không | Nhóm đếm như đầu trang. Dòng của người khác vẫn hiện; nhóm chỉ có dòng đó thì không ghi số. Không thêm chữ "làm thay" | 81b-6 |
| 5 | Tuyến tải lỗi (404) thì web tự dựng tuyến "Giao việc › Thực hiện" | Không vẽ khối. Không nới quyền | 81b-7 |
| 6 | Thẻ Bàn giao chuyển lớp đổi sang trang lớp | Mở phiếu trong khung việc ngay tại hồ sơ, đứng ở HV đó. Cả GVCN và GV bộ môn | 81b-8 |
| 7 | Số ở tab, ở đầu mục cộng thẻ chờ duyệt | Chỉ đếm việc. Dòng "Chờ bạn duyệt" giữ số yêu cầu của nó; mục chỉ có thẻ duyệt thì không ghi số | 81b-9 |
| 8 | Mỗi nơi tự cắt tên bước một kiểu; hồ sơ đếm mọi bước, khung đếm việc của bạn kèm Case | Tên: một hàm `tenBuocHien` cho Tuyến, tiêu đề khung, nút về, dòng "Chờ", tab hồ sơ. Số "+n": một hàm `viecChoSos` cho khung và hồ sơ | 81b-10, 81b-11 |
| 9 | Câu cách bấm viết sẵn trong tin | Bỏ câu đó | 81b-5 |

Đã thấy đỏ trên mã cũ: 81b-1 đến 81b-4 và 81b-6 đến 81b-10. 81b-5 viết cùng lúc sửa, chưa chạy riêng trên mã cũ. 81b-11 là trần tốc độ.

## Chưa hết: mục 4, chỗ lệch ngược
Ở Công việc, tổng các nhóm vẫn có thể **ít hơn** đầu trang. Số quá hạn thì luôn khớp.

- **Gốc:** một dòng chứa cả việc trễ lẫn việc chưa trễ thì đứng ở Quá hạn. Nhóm Quá hạn chỉ đếm việc trễ, nên phần chưa trễ không nhóm nào đếm.
- **Gặp ở hai loại dòng:** dòng gộp "n HV · Mô tả Case" khác hạn; dòng Phối hợp SOS có việc con trễ mà việc chính chưa trễ.
- **Vì sao không sửa:** phải tách dòng, tức đổi luật gộp (N273 c17, N583). Ngoài quyền của đợt này.
- **Khuyến nghị:** Mô tả Case chỉ gộp các HV cùng hạn, như Kết quả PA đang làm. Dòng SOS để nguyên.

## Cần biết
- **Mục 4 thay quyết định PTA 30/11** (nhóm đếm đúng danh sách đang nhìn). Phép kiểm cũ ở `prS4LamThay` đã sửa theo.
- **Mục 7:** số ở tab Quan trọng giảm theo (Head demo 21 còn 11), vì trước đó cộng cả 10 thẻ duyệt.
- **Mục 8, tab hồ sơ:** "+n bước" thành "+n việc" vì nay tính cả Case. Người xem chỉ còn Case của mình thì dòng ghi Case đó và nút "Mở việc" mở thẳng Case; bước của người khác vẫn mở được ở Tuyến ngay dưới.
- **Mục 8, cùng số nhưng có thể khác dòng đầu:** hồ sơ ghi bước trước, khung ghi việc hạn gần nhất trước.
- **Mục 8, chưa đổi:** tên trong danh sách Công việc và khối Công việc ở hồ sơ ("Trao đổi với PH · SOS") giữ theo N493. Bảng của hồ sơ lớp vẫn ghi "+n bước".
- **Mục 8, việc đã giao tay cho người khác:** Tuyến bỏ chữ "GVCN" ở đầu tên; nút về ở Case vẫn suy ra "GVCN …".

## Câu hỏi logic (K19)
| Mã | Trả lời | Phép kiểm |
|---|---|---|
| B2 [M][B] | Bấm kỹ năng ở Tuyến mở Case, bấm về còn nguyên khung trước | 81b-1, ảnh `1-*` |
| C3 [M] | Số nhóm, đầu trang, menu cùng cách đếm; còn chỗ lệch ngược nêu trên | 81b-6 |
| D1 [M] | Chuông, thẻ hồ sơ, Nhắc việc mở đúng phiếu và đúng khung | 81b-1, 81b-4, 81b-8 |
| E5 [M], H3 [B] | Hoàn tác ở trang khác thì số trả về đúng | 81b-3, bấm thật: 18, 17, rồi về 18 |
| F3 [M] | Không nới quyền. Case chỉ được đếm khi người xem có quyền xem Case của HV | 81b-7 |
| H1 [M] | Tên bước chung `tenBuocHien`, việc còn chờ chung `viecChoSos` | 81b-10 |
| I1 [M] | Không migrate | |

## Tốc độ + compute
- **Mục 2:** làm và Hoàn tác tại chỗ không thêm request. Lưu trễ hoặc Hoàn tác muộn thì thêm một lần `/my-work`.
- **Mục 8:** `GET /students/:id/phoi-hop-sos` thêm đúng 1 câu (19 lên 20; 20 lên 21). Chỉ còn Case của mình thì thêm vài câu đọc hạn (đo 29 trong phép kiểm). HV không có SOS: không đổi.
- **Mục 3:** chỉ lúc phân công hoặc chuyển người. Các mục khác: không thêm.

## Đã kiểm
- 259 tệp phép kiểm liên quan, typecheck, mười bước `kiem-*`. Không chạy `npm run check` đầy đủ.
- Chạy lẻ gói thì `sosV3`, `keHoachTest`, `prSos`, `prYt4` có câu đỏ; mã cũ chạy cùng gói cũng đỏ đúng các câu đó.
- `kiem.mjs` (thiet-ke): 13 chỗ "phải sửa" đều có từ trước, không ở dòng vừa sửa.
- App thật, bản trước và sau: mục 1 ở hồ sơ HV, hồ sơ lớp, Nhắc việc, Tổng quan, Công việc, bằng chuột và Enter; mục 2, 4, 6, 7, 8.

## Phép kiểm cũ đã sửa
- `prS4LamThay`: số ở nhóm không đếm việc của người khác.
- `prDot42a1`: hàm `cungLoaiPa` dời sang `shared/domain/sos.ts`.

## Ảnh
`docs/anh/dot-81b/` (không commit), 1440 nền tối, tên theo mục, đuôi `-truoc` / `-sau`.

## Để bấm thử cuối
1. GVCN, hồ sơ HV có SOS: mở khung việc, bấm tên kỹ năng ở Tuyến, bấm về, rồi Esc.
2. GVCN: Hoàn thành một việc trễ ở hồ sơ HV, sang HV khác, bấm Hoàn tác trên thông báo; số ở menu về như cũ.
3. GVCN mới của lớp còn phiếu: bấm tin "Bạn nhận lớp", mở đúng việc GVCN bàn giao (chưa bấm trên app thật).
4. GV bộ môn lớp đến mở việc chính Chuyển lớp: không có khối Tuyến (chưa bấm trên app thật).
5. GV bộ môn lớp đi: bấm thẻ Bàn giao chuyển lớp ở hồ sơ HV, viết một câu, đóng, còn ở hồ sơ.
6. Head: số Quá hạn trong hộp Nhắc việc bằng số ở nút và ở Công việc.
