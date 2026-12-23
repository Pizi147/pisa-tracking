# Bàn giao Đợt 24a: lỗi gom phần máy chủ

Nhánh `claude/dot-24a-loi-gom-may-chu-5e08fd`, đã gộp origin/main `08185e6c0` (Đợt 16c, 20, 22c, 20c). Nhánh chồng trên Đợt 18 (`ba62b74c8`) và Đợt 22a (`ecb3cd9f5`), hai đợt này chưa vào main. Thứ tự vào main: 18 → 22a → 24a. PTA chạy check đầy đủ, mở PR và gộp. Làm mục 1, 2, 3, 5, 8 của `ke-hoach.md`, thêm N401 ② và ③, thêm chữ "0 ngày". Phép kiểm mới: `server/src/tests/prDot24a.tests.ts`; mỗi mục có phép kiểm đỏ trước khi sửa.

## Từng mục

### Mục 1 · Trễ trong ngày (`3e1ed7b64`, chữ `22075eb67`)
- **Gốc:** danh sách so hạn theo giờ, còn sổ nghĩa vụ, Phân tích và Tổng quan so theo ngày.
- **Sửa:** các nơi đó so theo giờ khi việc có giờ hạn và có giờ xong thật. Giờ xong của Chọn bước tiếp và KQ thi thật lấy từ Hành trình; của Phối hợp SOS và Xử lý vi phạm lấy từ nhật ký.
- **Chữ:** trễ trong ngày ghi "Làm muộn", cột Trễ ghi "< 1 ngày", việc chưa làm ghi "Chưa làm · quá hạn". Ba màn dùng chung `shared/i18n/chuTre.ts`.
- **Vẫn so theo ngày** vì không có mốc giờ: Khai bậc, lịch sử thi 9b, Case, Mini Test, Kết quả PA, Báo cáo PH, ghi bù vào hôm khác.
- **Không sửa** `dongQuaHan30.ts`. Việc còn mở, quá giờ trong ngày, ở sổ vẫn "chưa tới hạn" tới hôm sau (ngoài lời giao).
- **Phép kiểm:** D24a-1a đến 1g.

### Mục 2 · Quyền xem thêm 7 ngày (`6b0c193ec`)
- **Gốc:** ngày cuối cắt theo giờ UTC, lệch 7 giờ.
- **Sửa:** `yThuc/access.ts` tính từ 00:00 giờ Việt Nam.
- **Phép kiểm:** D24a-2.

### Mục 3 · Phép kiểm "Gmail treo" (`fde53eb8e`)
- **Gốc:** đòi xong dưới 2 giây theo đồng hồ thật, nên máy bận thì đỏ nhầm.
- **Sửa:** `prDot15.tests.ts` vẫn chứng minh hết `hanMs` thì trả 502, không còn phụ thuộc máy nhanh hay chậm.

### Mục 5 · Đổi GV rồi đổi về trong ngày (`cff3d2431`, Hoàn tác: `a198abd57`)
- **Gốc:** chỉ lịch đang chờ bị thay mới được đồng bộ. Lần đổi đã áp hôm nay thì không.
- **Sửa:** người đang dạy tính theo chuỗi các lần đổi sau. Về GV cũ thì việc "Nhận thông tin" tự đóng; sang người thứ ba thì việc ghi A → C. Panel, việc chính, chuông và Hoàn tác đều theo.
- **Hai lỗi có sẵn ở Hoàn tác, lộ ra khi thử A → B → C, đã sửa:**
  - Lỗi khoá ngoại: cột bàn giao trỏ tới lần đổi đang bị gỡ.
  - Bị từ chối "đã có thay đổi sau thao tác này" khi lớp có Case đang giữ cho GV cũ. Dòng giữ cũ bị xoá, dòng mới được cấp lại đúng số id vừa xoá, nên bản ghi Hoàn tác không nhận ra dòng mới. Sửa ở `GhiDao.theoDoi` (`platform/ghiDao.ts`) và `giuCoDao` (`phanCongGv.ts`).
- **Phép kiểm:** D24a-5a đến 5e.
- **Bản chép thật** (88 lớp; 11 lớp bị luật "GVCN phải dạy ít nhất một kỹ năng" chặn, 1 lớp thiếu GV, còn 76 lớp thử được): A → B → A tự đóng việc 76/76; A → B → C ghi A → C 76/76; Hoàn tác lần đổi B → C được 76/76 (trước khi sửa `ghiDao.ts`: 37/76).

### Mục 8 · Báo cáo PH, đổi người (`99c4be8d6`, `51f91d6ce`)
- **Gốc:** W1, W2 là hai phần Writing của một việc, không phải hai tuần. Hộp không nói đổi cả hai; dải "Chỉ xem" gộp mọi phần rồi lấy tên GV của lần giao cuối.
- **Sửa:** hộp ghi "Viết Báo cáo PH · W1, W2". Dải ghi đúng người từng phần; cùng người, cùng ngày thì gộp.
- **Phép kiểm:** D24a-8a, 8b. Đã chụp cả màn 1440 trước và sau.
- **Máy kiểm giao diện:** `DaiChuyenLop.tsx` có 1 "phải sửa" (26a, thiếu viền khi dùng bàn phím), báo nhầm vì viền nằm ở `web/src/index.css:232`.

### N401 ② · Báo cáo PH theo tháng thi thật (`e70d318bc`)
- **Gốc:** `diemGoc` (`baoCaoPh.ts`) lọc tháng theo tuần của cả lượt MT.
- **Sửa:** lọc theo tuần thi của từng kỹ năng. Hai bài cùng kỹ năng trong một tháng thì lấy bài thi sau. Không thêm câu SQL.
- **Cần biết:** web không có dấu "đã gửi". Chữ và điểm sửa tay lưu riêng nên không đổi; mở hoặc xuất lại báo cáo tháng cũ thì điểm tự điền theo tháng thi thật.
- **Phép kiểm:** D24a-9, 9b.

### N401 ③ · HV mới tinh không sinh "Xác nhận cấp bậc" (`660d9d728`)
- **Gốc:** việc sinh cho mọi HV có hồ sơ tạo từ 17/11, không xét đã học trước đó chưa.
- **Sửa:** chỉ sinh khi HV có lớp, lộ trình hoặc vi phạm bắt đầu trước tuần được thêm. Việc đang mở và việc đã khai dùng chung điều kiện. Hộp "Thêm và giao việc" kể thêm việc này khi có HV đã học từ trước.
- **Phép kiểm:** D24a-10, 10b, 10c. Trên bản chép: 12 lớp, HV mới tinh không có việc 12/12, HV đã học từ trước có việc 12/12, hộp khớp việc thật 24/24. HV đang bị nhắc khai: 21 trước sửa, 5 sau sửa.

## Chỗ vướng đã gỡ khi gộp Đợt 18 và 22a
- `viecDaXong.ts` (18c): tuần theo đúng kỹ năng của 18c, giờ xong thật của 24a.
- `run.ts`, `en.ts` (18, 22a): giữ đủ phép kiểm và bản dịch của mọi đợt, bỏ dòng 18a bị lặp.
- `classes.ts` (22a): nhóm HV cũ dùng câu đọc của 20c, quyền mở link của 22a. Câu đọc phạm vi của 22a đưa thêm vào phần gửi trước `docHoSoLop`.
- `daiChuyenLop.ts`, `chuyenLop.ts` (22a): dạng dữ liệu của 22a; mỗi phần theo lần giao cuối, cùng người khác ngày thì tách như 24a.
- `DaiChuyenLop.tsx` (22a): lấy câu chữ của 22a. Bản dịch dải trong `banGiaoGv.ts` trả về như main.
- `prBanGiaoGv.tests.ts` (22a), `prDot24a.tests.ts`: đọc theo dạng dữ liệu mới.

## Kiểm đã chạy
Check cloud trên `ad9719b22` đỏ một ca `OV13d-5` (`prOv13d.tests.ts`): ca cũ đòi HV mới tinh có việc khai bậc, trái N401 ③. Chỉ sửa ca kiểm: HV cần có việc là người đã học từ trước, thêm phép HV mới tinh không có việc nhưng vẫn khai được. Chạy lại `prOv13d`, `prDot24a`, `prVaiA`, `prYtGon`, `prN70`, `prYt4`: đạt.

Sau khi gộp thêm `ba62b74c8` (cỡ chữ hộp hỏi của 18c, không xung đột): `tsc` web EXIT 0; `prNenTypoMau`, `prDot18c`, `prDot22a`, `prDot24a` đạt.

Sau khi gộp Đợt 18 `fefef8cb0` và 22a `ecb3cd9f5`:
- `npm run build:server`: EXIT 0. `tsc -p tsconfig.web.json`: EXIT 0.
- 42 tệp phép kiểm, không lỗi: 24a, 22a, 18a, 18b, 18c, 20, 20b, `prDot20c`, 22c, `prGioHan`, `prBanGiaoGv`, `prDot15`, các tệp có Hoàn tác đổi GV và phân công. `tocDo.run.js`: 98 kiểm tra đều đạt.
- Dữ liệu mẫu của `prDot20c` không có HV cũ, nên đã thử tạm (không commit) hồ sơ hai lớp có HV vừa rời: mọi vai ra đúng nội dung như đường cũ, nhiều nhất 32 lượt mạng (trần 32). Bỏ hai chỗ đọc phạm vi của 22a ra thì 37 lượt.
- **Việc sau, không do đợt này:** ở lớp thường có HV cũ, phần gửi trước của 20c gửi thừa câu đọc lượt thi hoặc điểm (nội dung vẫn đúng). Bỏ phần gộp 22a ra vẫn bị. `prDot20c` chưa bắt được vì thiếu dữ liệu HV cũ.
- Dải "Chỉ xem" theo câu chữ mới của 22a, chưa chụp lại ảnh.

Sau khi gộp main `08185e6c0` (thêm Đợt 20c):
- Xung đột ở `baoCaoPh.ts` (dòng import) và `students/profile.ts` (20c chuyển câu đọc lịch kỹ năng vào `docLich`): giữ cách đọc của 20c, thêm cột `tuan` của N383 vào `docLich`.
- `npm run build:server`: EXIT 0. 20c không đổi tệp web.
- 29 tệp phép kiểm (có `prDot20c`, `prDot24a`, `prDot18a`): 881 kiểm tra đạt, không lỗi. `tocDo.run.js`: đạt.

Sau khi gộp main `678fcff12`:
- `npm run build:server`: EXIT 0. `tsc` web: EXIT 0.
- 45 tệp phép kiểm liên quan, gồm `prDot24a`, `prDot18a`, `prDot15`, `prDot16c`, `prDot20`, `prDot20b`, `prDot22c`: 1.370 kiểm tra đạt, không lỗi.
- `tocDo.run.js` (trần câu SQL): 98 kiểm tra đều đạt.
- Lần đầu `prDot22c` đỏ "Không đọc được daLuuRoi": bản trên máy của `ChuyenLopPanel.tsx` xuống dòng kiểu Windows, biểu thức trong phép kiểm chỉ nhận kiểu LF. Đổi bản trên máy về LF thì đạt 8/8. Trong kho tệp vốn là LF nên cloud Linux không gặp; không sửa phép kiểm của main.

Trước khi gộp main (nhóm 128 tệp này chưa chạy lại đủ sau gộp):
- 128 tệp phép kiểm có Hoàn tác (vì `ghiDao.ts` dùng chung cho mọi Hoàn tác): không lỗi nào. Lần đầu một nhóm hết 280 giây khi chưa xong; chia đôi, chạy lại đủ thì xanh.
- `prGvChuaLop`, `prEn`, `prN83Bc`, `prDich`, `prBang0`, `prMauKq`, `prDot18a`, `prSosYt`, `prDonA`, `prDot3`: xanh.

Ảnh 1440, dữ liệu mẫu: hộp đổi người và dải Báo cáo PH (trước, sau), Bảng vận hành tab Trễ (sau), hộp Thêm học viên (sau).

Chưa chạy `npm run check` đầy đủ (theo lời giao). Chưa bấm thử theo vai.

## Bảng K19

| Mã | Trả lời | Phép kiểm |
|---|---|---|
| A1 | Nhận thông tin: gắn lần đổi GV của lớp + kỹ năng. Xác nhận cấp bậc: gắn HV đã học từ trước | D24a-5a, 10 |
| A2 | Không đổi người làm, người chốt | – |
| A3 | Đổi về GV cũ thì việc hết nghĩa và tự đóng | D24a-5a, 5d |
| A4 | Lưu lại hay đổi tiếp không sinh bản trùng; có tích mới có việc riêng | D24a-5b, 5c |
| A5 | Không đổi | – |
| B1, B4 | Việc chính đóng theo khi việc Nhận thông tin cuối cùng tự đóng | D24a-5a |
| B2, B3, B5, B6 | Không đổi khung tuyến | – |
| D1, D6 | Panel ghi đúng cặp GV sau khi đổi tiếp | D24a-5b |
| D2 đến D5 | Không đổi khung panel | – |
| E1 | Có Hoàn tác như cũ | để bấm thử cuối |
| E2, E3 | Không đổi | – |
| E4 | HV mới tinh GV tự khai thì không vào sổ việc xong | D24a-10b |
| E5 | Hoàn tác từng bước trả đủ việc, chuông, dòng giữ Case, chủ Case | D24a-5a, 5b, 5c, 5e |
| F1 | Không thêm chặn nào | – |
| F2, F4 | Không đổi | – |
| F3 | Quyền xem thêm 7 ngày tính theo giờ VN ở máy chủ | D24a-2 |
| G1 | GV cũ sau chuyển lớp vẫn chỉ xem Báo cáo PH; dải ghi đúng người | D24a-8b |
| G2 | Điểm báo cáo lấy đúng tháng của từng kỹ năng | D24a-9, 9b |
| G3 | Hoàn tác đổi GV trả đủ | D24a-5e |
| G4 | Hết việc Nhận thông tin mồ côi sau khi đổi về | D24a-5a, 5d |
| H1 | Danh sách, sổ, Phân tích, Tổng quan cùng một cách so giờ; hộp thêm HV khớp việc thật | D24a-1a đến 1g, 10c |
| H2, H3 | Không đổi | – |
| I1 đến I3 | Không migrate, không dọn dữ liệu | – |
| U1 đến U4, U6 đến U8 | Không đổi bố cục panel | – |
| U5 | Bỏ chữ "0 ngày" vô nghĩa | D24a-1g |
| U9 đến U26 | Chỉ đổi chữ theo mẫu sẵn có, không đổi bố cục. U13: hộp và dải kể đủ các phần, đủ người. U15: "< 1 ngày" thay "0 ngày" | D24a-8a, 8b, 1g; ảnh 1440 |

**Tốc độ + compute:** không thêm request. Công việc không thêm câu SQL. Hộp thêm HV thêm 1 đến 2 câu, chỉ khi có HV đã học từ trước. Hoàn tác không thêm câu.

## Để bấm thử cuối
1. Admin hoặc Head: đổi GV "Ngay hôm nay" A → B, rồi đổi về A bằng tay. BPXL không còn việc "Nhận thông tin".
2. Như trên nhưng A → B → C ở lớp có Case đang giữ: việc BPXL ghi A → C; bấm Hoàn tác hai lần, mỗi lần về đúng người trước đó.
3. BPXL đã xác nhận A → B, rồi đổi sang C không tích: BPXL nhận một tin "Cập nhật".
4. GVCN: đổi người ở cột W2 của Báo cáo PH, hộp ghi "W1, W2". GV cũ mở báo cáo, dải ghi đúng người từng phần.
5. Việc hạn 14:00 làm lúc 16:00: sổ nghĩa vụ, Phân tích, Tổng quan đều ghi "Làm muộn". Mới mở và chụp Phân tích › Bảng vận hành ("< 1 ngày"); Tổng quan và Hồ sơ GV chưa mở.
6. Thêm một HV mới tinh và một HV đã học từ trước: hộp và Công việc của GVCN khớp nhau.
7. Báo cáo PH của HV thi bù một kỹ năng sang tháng khác: điểm nằm ở tháng thi thật.

## Cần chủ SP quyết
1. BPXL đã xác nhận A → B, trong ngày đổi sang C không tích: nay gửi một tin "Cập nhật". PR-08 trước đây nói không báo BPXL lần hai. **Khuyến nghị: giữ tin**, không thì BPXL nhớ sai người.
2. HV đã học từ rất lâu, nay thêm thành hồ sơ mới với tuần bắt đầu là tuần này: web không biết là HV cũ nên không nhắc khai cấp bậc. GVCN vẫn khai được ở hồ sơ. **Khuyến nghị: giữ như vậy.**
3. "Chỉ thêm HV" (không giao việc) vẫn sinh việc Xác nhận cấp bậc cho HV đã học từ trước, như trước nay. **Khuyến nghị: giữ như vậy.**
