# Bàn giao Đợt 62d · Quyền xem, Hoàn tác trả lời

Nhánh `claude/dot-62d-quyen-xem`, cắt từ `claude/dot-62` (1ea024916). Luật: N539 ⑭ ⑮ ⑯ ⑰ ⑱. Đủ 5 ý, mỗi ý một commit. Không migrate, không mở PR, chưa chạy `npm run check` đầy đủ.
Phép kiểm mới: `server/src/tests/prDot62d.tests.ts` (đăng ký ở `run.ts`), mọi ca đều đỏ trên mã cũ trước khi sửa. Riêng 62d-14c lúc đó đỏ vì phép kiểm gọi sai tên hàm liệt kê, nên chưa thấy nó đỏ đúng lý do.

## Vai × dữ liệu

| Ý | Vai | Trước | Sau |
|---|---|---|---|
| ⑮ Danh sách HV | BPXL chi nhánh, Lead BPXL | Mức SOS chỉ của HV Fast Track (suy từ bài của HV); số trên tab trống | Mức SOS của mọi HV đang SOS trong phạm vi, cùng tập với Head, cùng trường với Admin: HV, lớp, khung, TVV, mức, kỹ năng, tạm. Không điểm, không Case, PA |
| | Admin | Đã đủ | Như cũ |
| | Chỉ là BPXL: tab Đang SOS | Có tab, bấm vào ra câu báo không xem được | Không có tab (N545) |
| | BPXL, Admin gọi thẳng bảng Đang SOS | 403 | 403 |
| | GV, GVCN, TVV, CX, Head, GĐCN, Quản trị | | Không đổi |
| ⑯ Công việc › Đã xong | Admin, "Tất cả" và "Của GV" | Chỉ việc của chính mình; gọi thẳng thì 403 | Việc đã xong của mọi người ở chi nhánh có vai Admin, trừ Case, PA và mọi việc gắn Case. Số theo mục cũng không đếm Case |
| | Admin chọn một GV | Chỉ việc chấm | Như Head xem GV đó, trừ Case, PA |
| | Admin kiêm GV chi nhánh khác | | Không thấy việc của người khác ở chi nhánh kia |
| | GV, TVV, BPXL | 403 khi xem người khác | 403 |
| | Head, GĐCN, CX, Quản trị | | Không đổi |
| ⑰ Hành trình | GV cùng chi nhánh, không dạy lớp đó | "Đổi GV" chỉ có môn, không tên; Chuyển lớp không ghi ai còn nợ | GV cũ, GV mới, tên người còn nợ bàn giao |
| | GV đó mở phiếu bàn giao đổi GV | 403 | 403 |
| | GV chi nhánh khác | 403 | 403 |
| | BPXL | Không có mốc này | Không có mốc này |
| ⑱ Chọn TVV ở dòng | Lead TVV đúng chi nhánh HV | Không có ô | Có ô, khi mình giữ việc và khi Head giữ. Danh sách chỉ TVV của chi nhánh |
| | Head | Có ô khi Head giữ | Như cũ |
| | Lead TVV chi nhánh khác, TVV, GVCN | Không có ô | Không có ô; Lead chi nhánh khác gán qua API thì 403 |
| ⑭ Câu trả lời xin ý kiến | Người duyệt được thẻ, người hỏi chưa đọc | Chỉ Sửa trả lời | Hoàn tác (ngay ở tin vừa gửi, và ở Đã xử lý) hoặc Sửa trả lời |
| | Người duyệt được thẻ, người hỏi đã đọc | Chỉ Sửa trả lời | Chỉ Sửa trả lời; gọi thẳng thì 409 |
| | GV hỏi, GV khác, Head chi nhánh khác | 403 | 403 |

## Năm ý

| Ý | Gốc | Sửa ở đâu | Phép kiểm |
|---|---|---|---|
| ⑮ BPXL đếm đủ HV đang SOS | Máy chủ chỉ gửi mức SOS cho Admin (`chiXemMucSos`), không gửi cho BPXL | `classes/hocVienSos.ts`, `routes/index.ts` (`trangHocVienLop`), web `StudentsPage.tsx` | 62d-15a, 15b, 15c (N545); 40c1-3b đổi theo luật |
| ⑯ Admin xem Đã xong | Web không gửi "Tất cả" cho Admin, khoá ở việc chấm; máy chủ không coi Admin là người xem được việc người khác | `worklist/xemViec.ts` (`cnAdminXemXong`), `phanTich/viecDaXong.ts`, `routes/index.ts`, `shared/domain/tongQuan.ts` (`laViecCase`), `congViecNhe.ts` (`tabCuaAdmin`), web `HoTroHocVienTab.tsx`, `DanhSachViec.tsx` | 62d-16a, 16b, 16c; D39a3-13 đổi theo luật |
| ⑰ Hành trình | `students/suKien.ts` cố ý che tên với GV chỉ xem nhờ cùng chi nhánh | Bỏ phần che và câu đọc lớp chỉ dùng cho nó | 43a2-5e đổi sang luật mới |
| ⑱ Lead TVV chọn TVV | Cờ ở dòng (`yThuc/tuyen.ts`) chỉ có khi Head giữ việc và người xem duyệt được yêu cầu. Panel và danh sách TVV vốn đã đúng cho Lead | `yThuc/tuyen.ts`, web `DongYtHv.tsx` (Lead đang giữ vẫn có nút Ghi kết quả) | 62d-18a, 18b, 18c |
| ⑭ Hoàn tác trả lời | Trả lời không nằm trong các quyết định huỷ được | `duyet/loaiYeuCau.ts` (`traLoiChuaDoc`, `khiHuy`), `duyet/yeuCau.ts`, web `TheYeuCau.tsx`, `BangDaXuLy.tsx`. Dùng đường Huỷ quyết định sẵn có, không thêm cột | 62d-14a đến 14d |

"Đã đọc" ở ⑭ = người hỏi đã đọc tin trả lời hoặc tin sửa trả lời ở chuông. Hoàn tác thì thẻ về chờ, tin chưa đọc và dòng Hành trình của câu trả lời được gỡ; lần Hoàn tác đó cũng Hoàn tác lại được.

## Trên bản chép

Bản chép `mig.sqlite` ra thư mục tạm, đã migrate. So 860 câu trả lời của máy chủ (20 tài khoản, 43 đường) trước và sau: chỉ khác ở các dòng của bảng vai. Bản chép không có thẻ xin ý kiến nào, nên ⑭ thử bằng dữ liệu dựng.

- ⑮: BPXL chi nhánh 87 HV, bằng GĐCN cùng chi nhánh.
- ⑯: hai Admin, 854 và 702 việc đã xong trong 30 ngày; không Case, không việc chi nhánh khác, không việc nào Head không thấy.
- ⑱: cờ mới chỉ hiện với Lead TVV đúng chi nhánh, ở hai việc báo PH đang chờ.

## Số câu SQL (đo trên bản chép)

| Đường | Trước | Sau |
|---|---|---|
| Danh sách HV, BPXL | 52 | 57 (Admin 50, Head 57 ở chi nhánh tương đương) |
| Đã xong "Tất cả", Admin | 403 | 26 (bằng Head) |
| Đã xong "Của GV", Admin | 403 | 27 (bằng Head) |
| Hành trình | 17 đến 26 | bớt 1 câu |
| `/my-work`, chuông, Hồ sơ HV, Ý thức | | không đổi |
| Đã xử lý ở Chờ duyệt | | thêm 1 câu khi danh sách có thẻ xin ý kiến đã trả lời |

## Bảng mã câu (K19)

| Mã | Trả lời | Phép kiểm |
|---|---|---|
| A4 | Trả lời lại sau Hoàn tác: người hỏi chỉ có một tin, Hành trình một dòng | 62d-14a |
| E1 | Trả lời xong có Hoàn tác ở tin vừa hiện | 62d-14d |
| E5, G3 | Hoàn tác trả đủ thẻ, tin, Hành trình; Hoàn tác lần nữa về đúng như trước | 62d-14a |
| F3 | Mỗi quyền thử gọi thẳng máy chủ, có người chi nhánh khác | 62d-15b, 16a, 16b, 18a, 18b, 14c, 43a2-5e |
| H1 | BPXL, Admin, Head đếm SOS bằng một hàm; số theo mục của Admin bằng số dòng | 62d-15a, 16a |

## Chú thích `ponytail:`

- `duyet/loaiYeuCau.ts`: người hỏi đọc câu trả lời ở Case mà chưa mở tin chuông thì chưa tính là đã đọc.

## Đã kiểm

- `tsc` máy chủ và web sạch. Phép kiểm chạy theo nhóm, tất cả đạt: ý mới và Công việc, thẻ duyệt, Trao đổi với PH, Hành trình, Bàn giao, quyền, bản dịch (51 tệp). `tocDo` 99/99; thêm trần cho hai đường mới mở (`tocDoDuong.ts`: Admin xem Đã xong "Tất cả", BPXL xem Danh sách).
- Mở mỗi màn một lần trên bản chép, tối, 1440: Danh sách của BPXL, Đã xong của Admin, Hành trình của GV cùng chi nhánh, dòng việc của Lead TVV, Chờ duyệt và Đã xử lý của Head. Máy kiểm giao diện: các chỗ báo đều có từ trước, không ở dòng vừa sửa.
- **Chưa chạy:** `npm run check` đầy đủ.

## PTA cần biết

**Luật nói chưa tới, đã chọn cách ít đổi nhất**
- ⑮ N545 (chủ SP 29/12): BPXL không còn tab "Đang SOS" và số trên tab. Mức SOS ở tab Tất cả, lọc SOS 1, 2, 3 bên trái. Link `view=sos` và số SOS ở dòng lớp mở tab Tất cả, tích sẵn đúng mức. BPXL kiêm vai khác vẫn có tab. Admin như cũ: `view=sos` mở Tất cả, không tích sẵn.
- ⑯ "Case" hiểu là việc Case, PA và mọi việc gắn một Case. Phối hợp SOS, Meeting, Vi phạm, Trao đổi với PH, việc giao tay vẫn hiện như Head. Panel Phối hợp SOS mở được với quyền Admin vốn có, trong đó có số thiếu so với kỳ vọng.
- ⑯ Chỉ mở phần đã xong. "Chưa xong" của Admin vẫn là việc chấm và việc của mình, nên số hai bên không cùng phạm vi. Ô Chọn người vẫn chỉ kể GV đang có việc chấm.
- ⑯ Admin kiêm Lead BPXL: giữ như trước (chỉ người của đội BPXL), không cộng thêm phần Admin.
- ⑰ Phiếu của lần chuyển lớp thì GV cùng chi nhánh vốn đọc được từ trước; không đổi.
- ⑭ "Đánh dấu đã đọc tất cả" ở chuông cũng tính là đã đọc. PA đã huỷ hoặc Case đã đóng thì không có Hoàn tác.

**Cần quyết**
- "Tất cả" vẫn bỏ mọi việc của HV không còn lớp, kể cả HV chi nhánh mình (có từ trước). Chọn từng GV thì thấy các việc đó, nên số ở "Tất cả" có thể ít hơn. Muốn khớp: dùng cùng cách lấy chi nhánh của HV.
- Head, GĐCN mở bằng link được việc đã xong của GV mình ở chi nhánh khác (GV dạy hai chi nhánh), dù danh sách Đã xong không hiện việc đó (chủ SP 06/11: quản lý chỉ việc ở chi nhánh mình). Có từ trước, giữ nguyên để không mất quyền đang có. Muốn chặn: bỏ điều kiện `cham-diem` ở `viecNguoiKhac`.

## Ba lỗi có trước, đã sửa (PTA giao 29/12, sau khi gộp `claude/dot-62` ee648fc2f)

| Lỗi | Gốc | Sửa ở đâu | Phép kiểm |
|---|---|---|---|
| Đã xong, "Xem thêm" rơi dòng (mọi vai) | Sắp bằng `localeCompare`, cắt trang bằng `<`: hai phép so xếp dấu câu và chữ có dấu khác nhau | `phanTich/viecDaXong.ts` (`catTrang`): sắp và cắt cùng phép `<` trên "ngày, khoá việc, người làm". Cần người làm vì hai người làm hai kỳ của một PA là hai dòng cùng khoá (bản chép: 8 cặp). Thứ tự các dòng cùng một ngày có thể đổi nhẹ, ngày mới vẫn ở trên | 62d-1a (100 dòng cùng giờ, tên môn có dấu), 62d-1a2 (hai dòng cùng khoá ở mép trang); 62d-16a, 16b nay bắt số dòng tải hết bằng số đếm |
| Admin mở bằng link việc đã xong của GV: thấy cả Case, PA và việc chi nhánh khác | `worklist/moViec.ts` (`viecNguoiKhac`) đọc thẳng việc của GV, không qua phần lọc của danh sách | Admin đi qua `daXongCuaNguoi`, đúng hàm của danh sách, không viết điều kiện thứ hai. Vai khác giữ đường cũ | 62d-1b (Admin hai chi nhánh, Head, GĐCN, CX, QT, GV, TVV, BPXL) |
| Đã xong khi chọn MỘT GV: thấy tên HV và việc của HV chi nhánh khác, khi HV đó không còn lớp và GV dạy hai chi nhánh | `daXongCua` cho qua dòng không rõ chi nhánh | `phanTich/viecDaXong.ts`, một chỗ cho mọi vai: dòng không có lớp thì theo chi nhánh của HV, vẫn không rõ thì bỏ. Thêm một câu SQL, chỉ khi có dòng như vậy | 62d-1c (Admin, Head hai chi nhánh, GĐCN, QT, GV tự xem) |

Admin mở link việc bị chặn thì nhận "Không tìm thấy việc" (404).

Trên bản chép:
- "Xem thêm": 56 người có hơn một trang, trước thiếu 1 dòng (một GV: 134 việc, tải được 133), sau đủ. "Tất cả" của hai Head, hai Admin, Quản trị cũng đủ, không trùng.
- Mở bằng link: 264 lần mở của Admin, TVV kiêm Admin, Quản trị, CX, BPXL, Lead TVV, trước và sau chỉ khác 12 lần, đều là Admin với việc Case hoặc việc chi nhánh khác. Head, GĐCN không nằm trong lượt đo này; phép kiểm 62d-1b giữ hai vai đó.
- Chọn một GV: trước đây Head thấy tới 25 việc, Admin tới 20 việc của HV chi nhánh khác (tính mọi thời gian). Sau khi sửa: so 468 cặp người xem và người được chọn trong 30 ngày, không cặp nào còn việc của HV chi nhánh khác, việc của HV đúng chi nhánh vẫn đủ.
- Hai lỗi đầu không thêm câu SQL nào (đọc theo code, không đo lại).

Phép kiểm: mọi tệp có dùng các đường này và màn Danh sách HV đều đạt, trừ hai tệp đỏ sẵn ở dưới.

**Đỏ sẵn trên `claude/dot-62` ee648fc2f, không do phần này** (đã chạy lại với mã chưa sửa, đỏ y hệt): `prDot28a` GB-8 (mở lại Case: 35 lượt mạng, trần 34) và GB-13 (Kết thúc PA: 17 lượt, trần 16); `prDot20c` DC-1 (trang Case: 11 lượt, trần 10) và DC-1b (9 lượt, trần 8). Chưa tìm phần nào của đợt gây ra.

**Sau khi gộp `claude/dot-62` a770f0896:** thêm `prDot42a1` 42a1-5e (đổi 4 mục của Case: 219 câu SQL, trần 218), cũng đỏ y hệt với mã chưa sửa.

## Sửa sau rà của PTA (29/12): việc tay "Toàn hệ thống"

- Lỗi: Quản trị giao tay cho GV một việc "Toàn hệ thống" (không chi nhánh, không lớp, không HV). Head chọn GV đó thì thấy lúc việc đang mở, làm xong thì việc mất khỏi Đã xong và số đếm. Do lượt sửa `7c94f0a16` bỏ mọi dòng không rõ chi nhánh.
- Sửa: `daXongCua`, khi chọn một GV, giữ dòng đó, như `viecCuaNguoi` lúc việc còn mở. Mọi vai xem được Đã xong của GV đều thấy, kể cả Admin (N539 ⑯: thấy như Head). Không thêm câu SQL.
- Việc "Toàn hệ thống" có gắn HV thì vẫn ẩn ở Đã xong: dòng chỉ mang tên HV, không biết HV chi nhánh nào. Lúc đang mở thì việc này vẫn hiện (có từ trước, không đổi). Bản chép không có việc "Toàn hệ thống" nào.
- Phép kiểm: 62d-1d (Head và Admin MB, GĐCN MB, Head CP, QT, GV tự xem; có việc của chi nhánh kia và việc gắn HV chi nhánh kia).
- Không đụng "Tất cả": đang chờ chủ SP trả lời.

## Góp ý của chủ SP ở phiên này (29/12)

Nguyên văn, kèm ảnh Danh sách HV: "trường thông tin rõ ra, ví dụ như kiẻu GVCN nên in đậm hẳn còn tên GV viết gọn lại cho đỡ dày chữ và để chữ tone nhẹ nhàng là được".
Đã làm ở Danh sách HV, mọi vai: dòng lớp, dòng Lớp cũ, dải lớp khi lọc một lớp (`StudentsPage.tsx` `GvcnLop`, `index.css`). Tên gọn theo cách rút tên của N524, tên đủ khi rê chuột. Chưa có số N trong `plan.md`: PTA ghi giúp.
Còn chỗ khác ghi "GVCN + tên đủ" (đầu Hồ sơ lớp, Hồ sơ HV, Chuyển lớp): chưa đổi, chủ SP mới nói về màn này.

## Để bấm thử cuối

1. BPXL mở Danh sách HV: không có tab Đang SOS; số ở ô lọc SOS 1, 2, 3 cộng lại bằng số trên tab Đang SOS của Head cùng chi nhánh, lớp thường cũng có mức SOS; bấm số SOS ở dòng lớp thì lọc tại chỗ.
2. Admin mở Công việc › Đã xong: thấy việc của mọi người trong chi nhánh, có tên người làm, không việc Case; đổi "Của GV", chọn một GV, bấm từng mục bên trái.
3. GV mở Hành trình của HV cùng chi nhánh mà mình không dạy: có GV cũ, GV mới, ai còn nợ bàn giao.
4. Lead TVV mở lớp có HV chưa có TVV, tab Ý thức - Vi phạm: chọn TVV ngay ở dòng, rồi Hoàn tác.
5. Công việc › Đã xong, bấm "Xem thêm" tới hết: số dòng bằng số ở đầu trang.
6. Head trả lời xin ý kiến rồi bấm Hoàn tác: thẻ về Chờ duyệt, GV không còn tin. GV đọc tin rồi thì ở Đã xử lý không còn nút Hoàn tác, Sửa trả lời vẫn còn.
