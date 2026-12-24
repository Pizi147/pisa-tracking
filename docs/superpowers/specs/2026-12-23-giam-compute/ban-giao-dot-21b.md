# Bàn giao Đợt 21b · Việc 6: giảm phần máy tính toán của Công việc

Nhánh `claude/gifted-mccarthy-m31m34`, mã ở commit `d7b8cd147`, gốc `main` `421024cd5` (chưa có Đợt 24c). PTA đã ghép main mới ở `claude/dot-21-viec-6-gop` (`58f8a295d`) và kiểm riêng bản đó. Không mở PR, không deploy, không migrate, không đụng `web/`.

**Kết quả**
- Phần tính toán của GV giảm khoảng 40 %, của danh sách "Tất cả" (Head, Quản trị) khoảng 20 đến 25 %. Nội dung trả về giống hệt bản cũ.
- Head "Của tôi" không giảm: phần tính vốn chỉ khoảng 22 ms.
- **Gói "Tất cả" của Quản trị chưa nhỏ đi.** Muốn nhỏ đáng kể thì phải đổi cách web dựng danh sách, nên dừng ở đây theo lời giao. Xem mục "Gói Tất cả".

## Số đo

Dữ liệu mẫu nhân lên, KHÔNG phải bản chép thật: 1.314 HV, 102 lớp, 3.078 lượt Test, 498 phân công. Turso giả, 0 ms mạng, máy cloud. "Tính" lấy từ hồ sơ CPU 25 lượt mỗi đường, chưa gồm dọn bộ nhớ. "Cả lượt" là trung vị 25 lượt khi không bật máy đo. Hai bản chạy xen kẽ. Đo lại cùng đường có thể lệch khoảng 10 đến 20 %.

| Đường | Tính trước | Tính sau | Cả lượt trước | Cả lượt sau | Câu SQL | Gói (nén) |
|---|---|---|---|---|---|---|
| GV `/my-work` | 111 ms | 66 ms | 183 ms | 131 ms | 48, không đổi | 80 KB (7) |
| Head `/my-work` | 23 ms | 22 ms | 70 ms | 73 ms | 36, không đổi | 58 KB (4) |
| Head "Tất cả" một chi nhánh | 340 ms | 265 ms | 615 ms | 484 ms | 70, không đổi | 1.097 KB (55) |
| Quản trị "Tất cả" | 485 ms | 369 ms | 739 ms | 671 ms | 73, không đổi | 1.446 KB (74) |

Tổng quan có kèm việc cũng gọi hàm này, đo 5 lượt nên chỉ để tham khảo: Quản trị 1.453 → 1.137 ms, Head 1.070 → 940 ms.

## Nguyên nhân và cách sửa

`docTruoc` (Đợt 19) chạy thử từng hàm để gom câu đọc rồi bỏ kết quả. Lượt chạy thật lại tính từ đầu. Trước khi sửa, phần chạy thử chiếm 47 % thời gian tính của Quản trị "Tất cả" và 51 % của GV.

1. `motLanTinh(fn)` (`db.ts`): hàm đã chạy thử tới hết thì lượt thật nhận luôn kết quả ấy, đúng một lần. Vòng chạy thử sau cũng dùng lại. Kết quả nằm trong kho của từng request, không dùng chung giữa hai người.
2. Kho bị xoá ở mọi câu ghi, cùng chỗ với kho câu đọc gửi trước (`ghiNhanBang`), và khi một hàm nuốt tín hiệu dừng. Không có `docTruoc` (tệp cục bộ) thì tính như cũ.
3. `mywork.ts` bọc ba hàm nặng: lượt Test, Báo cáo PH, hồ sơ thiếu.
4. `todayInBusinessTz` (`util.ts`) nhớ ngày theo từng giờ. Trước khi sửa, đường lấy ngày hôm nay chiếm 13 % thời gian tính của GV.

Tệp sửa: `server/src/{db,util}.ts`, `server/src/platform/nguCanhRequest.ts`, `server/src/worklist/mywork.ts`, `server/src/tests/prDot19.tests.ts`. Không có chú thích `ponytail:` hay `shortcut:` mới. Không đụng ba chỗ Đợt 24b đang sửa.

**Chỗ còn từ 10 % trở lên, không sửa**
- `listAttempts`: 33 % phần tính của Quản trị, 52 % của GV; trong đó `skillCells` là 14 % và 28 %. Thời gian chia cho nhiều bước nhỏ, bước lớn nhất dưới 10 %. Giảm thêm phải viết một bản đếm rút gọn riêng, dễ lệch luật với bản đầy đủ.
- Báo cáo PH: 13 % của Quản trị, cũng chia nhỏ như vậy.

## Gói "Tất cả" của Quản trị

1.446 KB khi mở ra, 74 KB khi gửi qua mạng: 1.046 dòng và 571 việc con. Web tính TẠI MÁY từ đủ mọi dòng và việc con: số trên tab, bộ lọc, ô tìm (tên HV, lớp, tên việc, cả của việc con), nhóm, mở việc từ link, và panel một HV (`PanelMotEm`).

| Phần có thể bỏ | Mở ra | Gửi qua mạng | Nhận xét |
|---|---|---|---|
| Hai trường web không đọc (`hanEm`, `ghiNhanh`) | −34 KB (2 %) | −4 KB | Lợi quá ít, chưa bỏ |
| Trường rỗng (`null`) | −100 KB (7 %) | −1 KB | Web có chỗ so `=== null`, dễ lệch |
| Việc con | −563 KB (39 %) | −23 KB | Số đếm, bộ lọc, ô tìm đang cần |

Trả "phần đang hiện và số đếm" như kế hoạch thì máy chủ phải đếm, lọc, tìm thay web, và mỗi lần đổi tab hay gõ tìm lại thêm một lượt gọi. **Khuyến nghị: không làm**, vì qua mạng chỉ 74 KB.

## Phép kiểm

- `prDot19.tests.ts`, D21-6a đến 6c: lượt thật không tính lại, đúng một lần; ghi xen giữa, hàm lỗi, hàm nuốt tín hiệu thì tính lại; ngày nghiệp vụ đúng ở hai bên nửa đêm giờ VN.
- D19-2d và 2e có sẵn vẫn đạt: Công việc bốn vai giống từng byte, và hỏng mạng ở bất kì lượt nào cũng không ra kết quả sai.
- So từng ký tự bản cũ và bản mới: 4 bộ dữ liệu × 2 cách chạy (tệp cục bộ, Turso giả), 8 tài khoản thuộc 7 vai, 17 đường `/my-work` mỗi lượt. Tệp cục bộ giống hệt. Turso giả chỉ khác giờ ghi của tin chuông sinh lúc chạy; bỏ giờ đó ra thì giống hệt. Tổng quan kèm việc so trên 2 bộ dữ liệu ở Turso giả, cũng giống. Số câu SQL ở đường `/my-work` không đổi.
- Không đường API nào mới hay đổi số câu, nên `tocDoDuong.ts` giữ nguyên trần.

## Kết quả check

`npm run check` đầy đủ trên đúng mã `d7b8cd147`: **EXIT 0**. 8.923 phép máy chủ, 98 phép tốc độ, `sqld` thật 5/5 (không bỏ qua), esbuild và mọi bước kiem-* đạt. Kết quả này chưa gồm Đợt 24c.

## Để bấm thử cuối

Trên bản chép dữ liệu thật:
1. GVCN mở Công việc: số ở menu, số trên tab và số dòng khớp nhau. Nhập một điểm, đóng panel: dòng mất, số giảm.
2. Quản trị mở Công việc "Tất cả": đổi tab, lọc, tìm tên HV nằm trong dòng gộp, mở việc từ link chuông.
3. Head mở Tổng quan rồi sang Công việc: hai nơi cùng số.

PTA đo thêm trên bản chép: `/my-work` của GVCN và `nguoi=tat-ca` của Quản trị, so với 110–140 ms và hơn 900 ms trong kế hoạch.

## Chưa làm

- Việc 4, chờ PTA bảo.
- **Cần chủ SP quyết:** không có. PTA chọn có thu nhỏ gói "Tất cả" hay không.

---

# Mô tả PR (PTA dùng khi mở PR)

**Đợt 21b: Công việc tính nhanh hơn trên máy chủ**

**Người dùng thấy gì khác:** mở Công việc nhanh hơn một chút ở GV và ở "Tất cả" của Head, Quản trị. Màn hình, số đếm, thứ tự không đổi.

**Luật:** không đổi luật nghiệp vụ. Áp dụng K17, K18, K19, K21 (không đụng bộ nhớ câu lệnh, không gọi `prepare` đường vòng).

**Tốc độ + compute** (dữ liệu mẫu 1.314 HV, Turso giả)

| Đường | Tính trước → sau | Câu SQL |
|---|---|---|
| GV `/my-work` | 111 → 66 ms | 48, không đổi |
| Head `/my-work` | 23 → 22 ms | 36, không đổi |
| Head "Tất cả" | 340 → 265 ms | 70, không đổi |
| Quản trị "Tất cả" | 485 → 369 ms | 73, không đổi |

**Bảng câu K19**

| Mã câu | Trả lời | Phép kiểm |
|---|---|---|
| A1–A5 | Không thêm hay đổi nguồn sinh việc; danh sách việc giống bản cũ | D19-2d, so JSON |
| B, D, E, G, I | – Không đổi tuyến, panel, hoàn tác, sự kiện HV, migrate | – |
| C1–C3 | Dòng gộp và số trên dòng giống bản cũ | D19-2d, so JSON |
| C4 | – Không đổi đường lưu | – |
| F1, F3 | Không đổi quyền; kết quả giữ trong đúng một request, mỗi vai ra như cũ | D21-6a, so JSON 7 vai |
| H1 | Cùng hàm đếm; ghi xen giữa thì tính lại, không ra số cũ | D21-6b, D19-2b |
| H2, H3 | – Không đổi giao diện | – |

**Check:** `npm run check` EXIT 0 trên `d7b8cd147` (trước khi ghép Đợt 24c); 8.923 phép máy chủ, 98 tốc độ, `sqld` 5/5, mọi bước kiem-* đạt. Kết quả trên bản ghép `58f8a295d`: PTA điền.

**`ponytail:`** không có chú thích mới.

**Còn lại:** đo và bấm thử trên bản chép dữ liệu thật.
