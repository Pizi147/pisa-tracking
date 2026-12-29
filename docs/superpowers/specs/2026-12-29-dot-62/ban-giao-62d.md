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

**Hai câu đã chốt (PTA 29/12), đã làm:** xem mục "N549, N539 ⑯: link khớp danh sách".

## Ba lỗi có trước, đã sửa (PTA giao 29/12, sau khi gộp `claude/dot-62` ee648fc2f)

| Lỗi | Gốc | Sửa ở đâu | Phép kiểm |
|---|---|---|---|
| Đã xong, "Xem thêm" rơi dòng (mọi vai) | Sắp bằng `localeCompare`, cắt trang bằng `<`: hai phép so xếp dấu câu và chữ có dấu khác nhau | `phanTich/viecDaXong.ts` (`catTrang`): sắp và cắt cùng phép `<` trên "ngày, khoá việc, người làm". Cần người làm vì hai người làm hai kỳ của một PA là hai dòng cùng khoá (bản chép: 8 cặp). Thứ tự các dòng cùng một ngày có thể đổi nhẹ, ngày mới vẫn ở trên | 62d-1a (100 dòng cùng giờ, tên môn có dấu), 62d-1a2 (hai dòng cùng khoá ở mép trang); 62d-16a, 16b nay bắt số dòng tải hết bằng số đếm |
| Admin mở bằng link việc đã xong của GV: thấy cả Case, PA và việc chi nhánh khác | `worklist/moViec.ts` (`viecNguoiKhac`) đọc thẳng việc của GV, không qua phần lọc của danh sách | Admin đi qua `daXongCuaNguoi`, đúng hàm của danh sách, không viết điều kiện thứ hai. Vai khác: xem mục "link khớp danh sách" | 62d-1b (Admin hai chi nhánh, Head, GĐCN, CX, QT, GV, TVV, BPXL) |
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
- "Tất cả": làm ở mục N549 dưới đây.

## N549: "Tất cả" hiện cả việc của HV không còn lớp (chủ SP 29/12)

Ba chỗ làm "Tất cả" lệch với chọn từng người, đã sửa cả ba:
1. "Tất cả" bỏ dòng không có lớp. Nay theo chi nhánh của HV; việc tay "Toàn hệ thống" không HV, không lớp cũng hiện.
2. "Tất cả" lấy chi nhánh từ mọi vai của người xem. Head, GĐCN kiêm GV ở chi nhánh khác thấy cả việc của người khác ở chi nhánh họ chỉ dạy. Nay chỉ tính vai được xem việc người khác, như khi chọn từng người. **Vì vậy số của các tài khoản này giảm.** Việc của chính họ ở chi nhánh kia vẫn đủ.
3. Đang lọc một chi nhánh rồi chọn một người thì Đã xong không lọc theo chi nhánh (web không gửi). Nay gửi và lọc.

Một phép lọc cho cả ba kiểu xem, ở `daXongCua` (`phanTich/viecDaXong.ts`). `daXongPhamVi` (mới, cạnh `daXongCuaNguoi`) dựng "Tất cả", "Của GV"; đường API gọi thẳng. Chi nhánh của phạm vi: `cnPhamViViec` (`worklist/xemViec.ts`), đọc cùng luật với danh sách người. Xem nhiều người mà quên nói chi nhánh thì chỉ ra việc của mình.

Số dòng trên bản chép (30 ngày), qua đường API:

| Người xem | Tất cả | Của GV | Lưu trữ | Câu SQL (Tất cả) |
|---|---|---|---|---|
| Quản trị; CX mọi chi nhánh | 4061 → 4218 | 3969 → 4125 | 2732 → 2851 | 27 → 27 |
| Head hai chi nhánh | 2082 → 2169 | 1982 → 2068 | 796 → 804 | 27 → 28 |
| Head hai chi nhánh, kiêm GV chi nhánh thứ ba | 2487 → 2180 | 2371 → 2066 | 1551 → 1185 | 27 → 28 |
| GĐCN một chi nhánh | 735 → 742 | 651 → 658 | 598 → 621 | 27 → 28 |
| GĐCN một chi nhánh, kiêm GV chi nhánh khác | 1065 → 765 | 1006 → 718 | 423 → 260 | 27 → 28 |
| Admin (hai chi nhánh khác nhau) | 854 → 906; 702 → 751 | 817 → 869; 665 → 714 | 384 → 386; 724 → 767 | 26 → 27 |
| Lead TVV | 1354 → 1407 | 139 → 191 | 537 → 545 | 26 → 27 |
| Lead BPXL | 281 → 286 | 229 → 234 | 210 → 223 | 26 → 26 |

Thêm đúng một câu (chi nhánh của các HV không còn lớp, đọc một lần), không câu nào trong vòng lặp. `tocDo` 99/99.

So "Tất cả" với hợp của từng người (30 ngày, có và không lọc chi nhánh) cho Head, GĐCN, Admin, Lead TVV, Lead BPXL, CX: không thiếu, không thừa dòng nào của người chọn được; "Xem thêm" tới hết thì số dòng bằng số đếm. Quản trị: chỉ so số trước và sau (tăng 157, đúng số việc còn thiếu đo được trước khi sửa) và phép kiểm. Hai chỗ khác nhau là do luật khác, giữ nguyên:
- "Tất cả" còn việc của người không có trong ô chọn (Admin, CX không chọn được TVV, Head; Lead TVV chỉ chọn được TVV).
- Chọn đúng tài khoản Admin thì có thêm dòng "theo dõi Báo cáo PH" của Admin đó; "Tất cả" của người khác không có dòng này.

Mở bằng link: xem mục "N549, N539 ⑯: link khớp danh sách".

Phép kiểm: 62d-1e (chín kiểu người xem, thêm Head CP, GV bị 403, lọc chi nhánh, link của Admin; đỏ trước khi sửa), 62d-1f (web gửi chi nhánh); prN274 gọi hàm mới.

## N549, N539 ⑯: link khớp danh sách (PTA chốt 29/12)

**a. Head, GĐCN mở link việc ĐÃ XONG của người khác.** Chỉ mở được việc danh sách Đã xong của mình có (`daXongCuaNguoi`, `worklist/moViec.ts`). Ngoài chi nhánh: vẫn mở được việc của chính mình, việc mình đang theo dõi (dòng việc hoặc Case), việc mình đã giao (`lienQuan`). CX, QT như cũ. Còn lại nhận 404, như Admin.

**b. Admin mở việc giao tay ĐÃ XONG của chi nhánh mình, chỉ đọc.** Đúng tập đang có ở Đã xong của Admin (`daXongPhamVi`), gồm việc "Toàn hệ thống". Mọi nút tắt; sửa, Mở lại, xoá, thêm việc con, Kết quả, bình luận, thả cảm xúc: máy chủ trả 403. Việc đang mở, việc tự giao, việc con đang mở, chi nhánh khác: 403. Web không sửa gì, nút theo cờ máy chủ.

**Bản chép** (lấy mỗi loại việc, mỗi chi nhánh một việc, 7 người gồm Head, Admin, CX): trước, hai Head kiêm GV mở được 5 và 9 loại việc ngoài danh sách; nay còn một, là Thi thật của HV ở lớp chính Head đó dạy (quyền GV của lớp). Admin mở được việc giao tay trong danh sách.

**Tốc độ:** link không thêm câu nào khi việc chưa xong; việc đã xong của người khác thêm một lượt đọc Đã xong của người đó. Panel việc giao tay: vai khác 0 câu thêm; Admin mở việc đã xong 52 câu, khoảng 0,2 giây trên máy (chỉ khi mở một việc).

**Phép kiểm:** 62d-1g, 1g2, 1h, đỏ trước khi sửa; 62d-1b đổi theo luật mới.

**Ba lỗi có từ trước, đã sửa (PTA giao 29/12, lượt hai):**

| Lỗi | Gốc | Sửa |
|---|---|---|
| GV không còn dạy lớp nào mở lớp cũ thấy 0 Case | `listCases` thoát sớm khi không còn lớp đang dạy, chưa xét quyền xem tạm | Còn quyền xem tạm (lớp cũ, bổ trợ) thì đi tiếp, `can()` lọc từng Case. Thấy đúng bằng GV bị đổi mà còn dạy lớp khác |
| Lead BPXL thấy việc giao tay của đội mà bấm 403 (bản chép: 17 việc đã xong, 9 việc đang mở) | Panel việc tay không hỏi danh sách | Danh sách đúng theo N118, N141 nên cho đọc: `trongDanhSach` (`mgmttasks.ts`) hỏi thẳng Đã xong "Tất cả" và danh sách của người phụ trách. Chỉ đọc, không bình luận. Admin dùng chung hàm này, vẫn 403 với việc đang mở |
| Link việc đã xong báo 404 dù danh sách có (Xác nhận cấp bậc, Bước tiếp, Thi thật) | Link dò từng người làm: CX, Admin không chọn được TVV; dòng cũ không có trong sổ người làm | Các đường cũ không thấy thì hỏi danh sách (`dongDaXong`, một luật) |

Bản chép sau khi sửa: Lead BPXL mở được đủ 49 việc đang mở và 48 việc đã xong; bốn link từng 404 (CX, Head) mở được. Số câu: Lead BPXL mở việc của đội 34 đến 56 câu; link không thấy ở các đường cũ khoảng 150 câu (đường hiếm). Khối Tuyến không hỏi danh sách, để số câu không theo số việc.
Phép kiểm: 62d-1i, 1j, 7b3, đỏ trước khi sửa. `mgmttasks.ts` nạp vòng với `mywork.ts`, `viecDaXong.ts`: cả 4 hàm Netlify đóng gói và nạp được (chạy riêng phép DEPLOY-3b với gói của thư mục chính, vì worktree này không có `node_modules`).

**Sau lượt rà quyền độc lập và check đầy đủ (PTA giao 29/12, lượt ba):**

| Mã | Lỗi | Sửa |
|---|---|---|
| R1 | Bài chưa chấm đã chuyển cho người đang dạy (N225) hoặc giao người khác (N287) mà GV cũ vẫn mở được lớp | `conBaiCham` (`scoreDebt.ts`): còn việc khi ô vẫn do mình giữ theo đúng luật chấm (`laNguoiGiuO`, `giaoCham`). Đường chấm không đổi |
| R2 | Quá 30 ngày, còn việc cũ: việc của GV khác vẫn có ô bình luận, gửi thì 403 | GET bình luận hỏi quyền viết như request ghi (`boXemConViec`). Cổng ghi đóng thì bình luận cũ của mình cũng không có Sửa, Xoá |
| R3 | Hết vai ở chi nhánh của lớp cũ: dòng lớp vẫn hiện, bấm ra 403 | Mục "Lớp từng dạy" chỉ giữ lớp mở được (`can`), cả lớp đã kết thúc |
| R4 | CX gán một chi nhánh mở link việc đã xong ở chi nhánh khác bị 404 | CX, QT như trước (N273 c7); Head, GĐCN, Lead TVV vẫn theo chi nhánh |
| DB2-16 | Mở một việc tay đã xong dựng cả danh sách Đã xong: 22 lượt mạng, 37 câu | Đọc đúng một việc (`viecTayXongMot`), qua cùng bộ lọc của danh sách; việc đang mở chỉ hỏi danh sách cho Lead BPXL. Trong phép kiểm còn nhiều nhất 10 lượt, không nâng trần |

Phép kiểm: 62d-1g thêm CX một chi nhánh, 62d-1k (một việc = đúng dòng của danh sách, 7 vai × 7 việc), 62d-7b4, 7b5, 7b6. 62d-7a sửa mẫu: người đang dạy nhận môn đúng ngày đổi, vì trước đó ô vốn là của người đang dạy.
Đo trên bản chép (lượt mạng, câu): Lead BPXL mở việc đang mở 9, 18; đã xong 21 đến 32, 32 đến 40; Admin mở việc đã xong 19, 27. Người bị từ chối ở phép kiểm: 9 câu khi chưa có phần này, nay 10. Link việc đã xong mà các đường cũ không thấy: thêm 6 đến 7 lượt, khoảng 20 câu (30 đến 35 lượt cả trang, đường hiếm).

## N554 · Lead BPXL làm thay việc giao tay của đội (chủ SP 30/12)

Trước N554 Lead chỉ xem. Nay Lead làm được đúng những gì người phụ trách làm được; phép `62d-1l` cho hai người đi cùng một chuỗi 22 thao tác trên hai việc giống hệt và so từng kết quả.

| Đường ghi, việc giao tay của BPXL trong đội | Người phụ trách | Lead trước | Lead nay |
|---|---|---|---|
| Tên, mô tả, người theo dõi (`PATCH /mgmt-tasks/:id`) | được | 403 | được |
| Hoàn thành, mở lại, Hoàn tác (`POST …/update`), gồm việc đã dừng từ trước | được | 403 | được |
| Dừng (việc giao tay không còn Dừng hẳn, N273 c15) | không | 403 | không |
| Kết quả (`PUT /giao-viec/van_hanh/:id/chu`) | được | 403 | được |
| Bình luận, tệp đính kèm | được | 403 | được |
| Thêm việc con | được | 403 | được |
| Chuyển người phụ trách, Hoàn tác chuyển | được | 403 | được |
| Hạn khi đang mở | chỉ đề nghị (N119) | 403 | đổi thẳng, kèm giờ (N133) |
| Khẩn, lặp, hạng mục, Liên quan, Xoá | không (của người giao, quản lý) | 403 | không |

Trong đội: `doiBpxl` (`xemViec.ts`), cùng luật `luatChon` với bộ chọn người và danh sách; đội là mọi BPXL của mọi chi nhánh. Vẫn 403: việc tự giao, việc của GV, TVV, việc của BPXL đã nghỉ; Lead đã mất vai, BPXL một chi nhánh. Admin với việc đã xong vẫn chỉ xem (N539 ⑯).

Chỗ luật chưa nói, đã chọn cách hẹp:
- Việc con giao cho GV, TVV dưới việc của đội: người phụ trách quản được, Lead chỉ mở đọc và bình luận như người thấy Tuyến (N267).
- Lead cũng là người giao việc đó: đổi hạn là quyền người giao, Nhật ký không ghi làm thay; hoàn thành, ghi kết quả thì có ghi.

**Việc máy sinh (PTA giao 30/12, theo N118, N141, N133).** Phép `62d-1l` (việc con của tuyến trong `tasks`), `62d-1m` (Xếp lịch họp, Nhận thông tin).

| Việc máy sinh giao cho BPXL trong đội | Trước | Nay |
|---|---|---|
| Việc con của tuyến ("BPXL nhận thông tin"…): mọi đường ghi, hạn | chỉ xem | như người phụ trách; hạn đổi thẳng |
| Xếp lịch họp, Nhận thông tin: hoàn thành, kết quả, hạn, chuyển, theo dõi | được | được, Nhật ký ghi làm thay |
| Xếp lịch họp, Nhận thông tin: mô tả, tên, thêm việc con | 403 | được |
| Khẩn | 403 | 403 |
| Việc khung (việc chính của tuyến), việc con giao GV, TVV | 403 | 403 (trừ khi thấy qua Tuyến: chỉ đọc) |

- **Không có chuông khi đổi hạn.** N133 (03/12) nói người giữ và người theo dõi nhận tin, nhưng N206 Q5 (11/12) bỏ chuông "Đổi hạn"; lời mới hơn thắng, giữ `NHOM_SU_KIEN.han`.
- Việc giao cho chính Lead: vẫn đề nghị hạn như mọi người nhận.
- Xếp lịch MT của Head giao tay cho BPXL (`xep_lich_mt`, việc khung): chưa mở cho Lead; bản chép không có việc nào.
- Người phụ trách sửa hạn việc đã xong từng bị 403 vì web gửi kèm `gio`; đã nhận `gio`, việc đang mở vẫn chỉ đề nghị.
- Nhật ký của Xếp lịch họp, Nhận thông tin: `ghiLamThay` (`giaoViec.ts`) ghi dấu `lam_thay` đầu mỗi lần ghi, `THAY_SQL` đọc cùng câu lịch sử (không thêm lượt).
- Cờ ở dòng Công việc: `lamThayCua` dùng thẳng tập đội, bớt một câu.

Nhật ký: "Lead X làm thay Y". Trước đây N118 chỉ ghi tên người bấm, chưa có chữ này. Mỗi cặp (Lead, người phụ trách) ghi một dòng `viec_giao_lan` `lam_thay` trong cùng giao dịch, lúc đọc mới ghép chữ theo người phụ trách lúc đó; không thêm cột, không migrate. Tin cho người phụ trách đi theo luật sẵn có (xong, sửa sau khi xong, mở lại, chuyển, bình luận); sửa khi việc đang mở không có tin, như với người khác.

Tốc độ (bản chép, lượt mạng, câu): Lead mở việc giao tay đang mở 9, 18 còn 5, 12 (người phụ trách 8, 15); việc đã xong 8, 16; việc máy sinh đang mở 19, 28 còn 10, 18, đã xong 21, 32 còn 9, 17; Xếp lịch họp 20, Nhận thông tin 18 (người phụ trách 19, 16: thêm một câu đọc đội); `/my-work?nguoi=` 12, 13 còn 11, 12. Người không có quyền: 403 sau 4 đến 5 lượt, bằng trước 62d. `mgmttasks.ts` thôi nạp thẳng `mywork.ts`; còn vòng qua `viecDaXong.ts`, cần cho Admin, chưa gỡ.

## N550 · Mục "Lớp từng dạy" (đã làm)

**Hiện trạng trước khi sửa** (bản chép, mọi GV):

| Trường hợp | Danh sách HV | Mở lớp | Hồ sơ HV |
|---|---|---|---|
| GV bị đổi khỏi lớp, trong 30 ngày | có, mục "Lớp cũ" | được | được |
| GV bị đổi quá 30 ngày, còn Case | không có | **bị chặn 403** | được |
| HV chuyển lớp, GV vẫn dạy lớp cũ | lớp ở phần trên | được | được |
| Lớp đã kết thúc, GV còn phân công | **không có** | được | được |

Dòng hai là lỗi so với N71, bản chép có một GV ở hai lớp như vậy: đã sửa.

**Nay:** cuối Danh sách HV có mục "Lớp từng dạy", chữ mờ: lớp đã đổi GV và lớp đã kết thúc. Còn hạn N68 hoặc còn việc cũ thì ở lại, hết cả hai thì rời. Không vào số HV, số lớp, số trên tab; dạy lại thì chỉ còn dòng ở phần trên. Bản chép: từ 7 GV, 9 lớp thành 30 GV, 51 lớp. "Lớp của tôi" ở Công việc gom các dòng mờ dưới cùng tên mục.

- Việc cũ gồm: Case đang mở phát sinh ở lớp đó (`goc_class_id`), Báo cáo PH chưa viết xong (sổ nghĩa vụ), bài thi trước ngày đổi chưa chấm (`phanCongCu`), bàn giao còn mở. Lớp đã kết thúc: thêm mọi việc `/my-work` còn ở lớp đó. Hạn vẫn là `xemCuDen`, không có luật thời hạn thứ hai (`CON_VIEC_LOP_CU_SQL`, `xemTam.conViec`, `permissions.ts`; `lopChiXem`, `hocVienLop.ts`).
- **Quyền ghi không rộng hơn.** Nhiều đường ghi chỉ hỏi "được xem lớp" (tạo việc cho lớp, chẳng hạn), nên phần xem kéo dài chỉ có ở request GET: `boXemConViec` gỡ nó ở mọi request ghi, tại một chỗ (`auth.ts`). Hồ sơ HV giữ luật cũ. Lớp chỉ còn xem nhờ việc cũ thì ẩn "+ Task", "Việc tuỳ chỉnh"; dải "Chỉ xem" ghi "còn xem tới khi xong việc cũ".
- **Lớp GV chưa từng dạy mà còn việc** (lớp mới của HV cũ, Báo cáo PH viết hộ): "Lớp của tôi" vẫn giữ dòng mờ để không mất nút việc, đứng trên mục, bỏ nhãn "Lớp cũ" vì sai. Bấm mã lớp đó vẫn bị chặn như trước.

**Số đo** (48 GV, bản chép): Danh sách HV thêm 1 câu ở 32 GV, 0 câu ở 16 GV, câu này đi chung lượt mạng (`docTruoc`); `/my-work` 0 câu. Câu phiên thêm hai phép tìm theo chỉ mục, thời gian không khác rõ (trung bình 0,2 đến 0,3 ms).

- **Soát GET có ghi, POST chỉ đọc.** Mọi đường GET của trang lớp chạy bằng GV cũ: không ghi dòng nào (chỉ có lượt quét lệnh tới hạn của hệ thống, ai mở cũng như nhau). `POST /dich` chỉ đọc: trước khi sửa, GV cũ dịch ô Tiến độ của lớp đang xem thì bị 403; nay theo đúng quyền xem trang. Các POST xem trước, xuất tệp vẫn chặn.

**Phép kiểm:** 62d-7a đến 7e và 7b2 (đỏ khi bỏ phần còn việc, đỏ khi bỏ phần siết quyền ghi, đỏ khi cột Case đọc thiếu). Ảnh tối 1440 và 1280 đã xem: Danh sách HV, Công việc, trang lớp cũ.

`listCases` với GV không còn dạy lớp nào: đã sửa, xem bảng "Ba lỗi có từ trước, đã sửa (lượt hai)".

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
7. Công việc › Đã xong, Tất cả: có việc của HV đã rời lớp ở chi nhánh mình; chọn một chi nhánh rồi chọn một người thì chỉ còn việc ở chi nhánh đó.
8. GV vừa bị đổi khỏi lớp, và GV có lớp vừa kết thúc, mở Danh sách HV: lớp ở mục "Lớp từng dạy" cuối trang, mở được, không có "+ Task" khi đã quá 30 ngày; làm xong việc cuối thì lớp rời mục.
9. Admin mở Công việc › Đã xong, bấm một việc giao tay của người khác: panel đủ nội dung, không nút sửa, không ô bình luận. Head kiêm GV chi nhánh khác dán link việc đã xong của người khác ở đó: không mở được; việc của chính mình ở đó thì mở được.
10. Lead BPXL mở Công việc, chọn một BPXL, bấm việc giao tay, "BPXL nhận thông tin", Xếp lịch họp đang mở: đổi hạn thẳng, sửa mô tả, ghi kết quả, Hoàn thành, Hoàn tác, bình luận được, không có Khẩn cấp ở việc máy sinh; Nhật ký ghi "Lead X làm thay Y"; người đó có tin. Việc tự giao của họ không mở được.
11. GV vừa bị đổi khỏi lớp duy nhất của mình mở lớp đó từ mục "Lớp từng dạy": cột Case đang mở có số.
12. CX hoặc Admin bấm việc Bước tiếp, Thi thật do TVV làm ở Đã xong, tải lại trang: panel vẫn mở.
13. Head chuyển bài chưa chấm của GV cũ (đã đổi quá 30 ngày) cho người đang dạy: GV cũ mở Danh sách HV không còn lớp đó.
14. GV cũ quá 30 ngày, còn một Case ở lớp: mở Case của GV khác trong lớp thì đọc được bình luận, không có ô viết.
