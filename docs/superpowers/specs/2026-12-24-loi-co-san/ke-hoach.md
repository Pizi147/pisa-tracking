# Kế hoạch Đợt 22 · Lỗi có sẵn

> **Cho session code:** `karpathy-guidelines`, `ponytail` (full cho máy chủ, lite cho giao diện). Việc có giao diện gọi `thiet-ke` đầu tiên, loại A. Đọc N395 trong `plan.md` và luật ghi ở việc của mình trước khi viết code.

**Mục tiêu:** sửa các lỗi có từ trước mà các đợt gần đây gặp nhưng không làm. Chủ SP 24/12: "Gom một đợt" (N395). Ý N388 ③ đã duyệt từ 23/12 cũng làm ở đây.

**Nền:** main sau khi Đợt 16 và Đợt 18 đã gộp. PTA đọc code ở `5abfd0ca8` (đầu nhánh Đợt 14), chưa chạy thử. Số dòng dưới đây lấy ở đó, PTA chỉnh lại trên main lúc giao.

**Không cần mockup** (K10): không màn mới, không đổi bố cục. Không migrate.

**Tốc độ + compute** (K18): không thêm câu SQL vào `/my-work`, chuông, Tổng quan. Đường đọc bảng HV của lớp, hồ sơ lớp và Theo dõi việc giữ nguyên số câu. Chốt Cuối khoá là đường ghi: ghi số câu trước và sau cho lớp 20 HV, không tăng theo từng HV nếu làm được một lần cho cả lô.

## Chia việc

| Phần | Làm gì | Được sửa | Mở khi |
|---|---|---|---|
| **22a** | Sáu lỗi ở máy chủ (Việc 1–6) | `students/dongLuuTru.ts`, `duyet/loaiYeuCau.ts`, `duyet/deXuatSua.ts`, `classes/classes.ts`, `classes/daiChuyenLop.ts`, `worklist/theoDoiViec.ts`, `platform/accounts.ts`, `DaiChuyenLop.tsx`, ô SĐT ở form đăng ký; `prDot22a.tests.ts` | Đợt 16, 18 vào main |
| **22b** | Hoàn tác Chốt Cuối khoá, ô Tuần (Việc 7, 8) | `classes/hoanTacLenh.ts`, `classes/hoanTacChuyenNgay.ts`, `CuoiKhoaLop.tsx`, `chuyenLopChung.tsx` (`OTuan`); `prDot22b.tests.ts` | cùng lúc 22a |
| **22c** | Bốn lỗi giao diện (Việc 9–12), rồi gộp cả đợt, nộp | `GvCham.tsx`, `DanhSachHvLop.tsx`, bảng Mock Test ở Tổng kết, `DanhSachViec.tsx`, `PanelTheoDoiBc.tsx`, `ChuyenLopPanel.tsx`, `classes/mocChuyen.ts`; `prDot22c.tests.ts` | cùng lúc 22a |

- Mỗi phần một phiên: Opus 5.6 · high; phương án B: Sonnet 5.6 · high. Tên phiên `dot-22a`, `dot-22b`, `dot-22c`.
- Ba phần không chung tệp code. Tệp chung `run.ts`, `shared/i18n/en.ts` chỉ thêm dòng. Cần sửa tệp của phần khác thì nhắn PTA trước.
- 22a, 22b xong thì viết `ban-giao-dot-22a.md` / `-22b.md`, nhắn "PTA Plan" sha. Không check đầy đủ, không push, không PR.
- 22c khép đợt: gộp 22a, 22b và main vào nhánh mình, check đầy đủ (K20), ảnh cặp (K12), mở MỘT PR. Chủ SP duyệt mới gộp.
- Chỉ mở màn vừa sửa một lần để chụp ảnh và soi (K13, N392). Chỗ cần bấm tay ghi vào mục "Để bấm thử cuối" của bàn giao.

## Luật làm việc

1. Mỗi lỗi: dựng lại bằng một phép kiểm đỏ trước, rồi mới sửa. Không dựng lại được thì ghi "không tái hiện" kèm cách đã thử, không sửa đoán.
2. Không thêm luật (K1). Chỗ hai cách hiểu: ghi "Cần chủ SP quyết" kèm khuyến nghị, làm tiếp việc khác.
3. Việc 1, 2, 7 đụng hoàn tác: thử trên bản chép của `D:\Github\pisa-mig\mig.sqlite` (K22).
4. PR có bảng câu hỏi logic (K19) cho Việc 1, 3, 5, 7.

## 22a · Máy chủ

### Việc 1 · Hoàn tác Kết thúc học đóng nhầm việc SOS

- **Thấy:** HV có việc SOS, việc con duy nhất là Trao đổi với PH do TVV giữ. Kết thúc học rồi Hoàn tác: việc con trở lại, việc chính SOS thành "tự xong".
- **Vì sao:** `moLaiViecLuuTru` (`dongLuuTru.ts:116`) mở `phoiHop` trước. Trigger `trg_sos_cha_ph_doi` chạy đúng lúc chưa có việc con nào mở nên đóng việc chính. Con là phần Meeting cũng vậy.
- **Sửa:** mở `baoPh` và `meeting` trước, `phoiHop` sau. Không sửa trigger.
- **Phép kiểm:** con là Trao đổi với PH · con là Meeting · có cả hai · có thêm phối hợp loại khác. Mỗi ca: việc chính còn mở, không có dòng "tự xong" trong Nhật ký. Chạy cả ba đường dùng chung hàm: Hoàn tác Kết thúc học, Hoàn tác Tạm dừng, Quay lại học. Việc chính đã xong trước khi HV kết thúc thì vẫn xong.

### Việc 2 · Huỷ quyết định đổi lộ trình "Khác" thì báo lỗi

- **Thấy:** GV đề xuất đổi HV từ lộ trình Khác sang LT, Head duyệt, sau đó bấm "Vẫn huỷ quyết định": báo lỗi, HV không về lộ trình cũ.
- **Vì sao:** `loaiYeuCau.ts:421` chỉ trả mã, không trả tên của lộ trình Khác. Tên nằm sẵn ở `cuTen` của thẻ (`kiemGiaTriDeXuat`, N381).
- **Sửa:** trả cả mã và tên. Kiểm `cuTen` là tên trần hay tên có chữ kèm; có chữ kèm thì lưu thêm tên trần ở thẻ mới. Thẻ cũ không có tên thì báo câu nói rõ phải làm gì.
- **Phép kiểm:** Khác → LT2 → huỷ thì về đúng tên cũ; LT1 → LT2 → huỷ như trước.

### Việc 3 · HV cũ: GV bấm mở được hồ sơ (N388 ③, đã duyệt)

- **Thấy:** GV mới vào lớp thấy tên HV đã rời lớp trước ngày mình vào, bấm không mở.
- **Sửa:** `hvCuCuaLop` (`classes.ts:338`) đang hỏi `can(p, STUDENT_VIEW, …)` bằng quyền thường. Hỏi bằng `moXemCaCn(p)` (N368 ④) thì HV còn cùng chi nhánh sẽ bấm được. Trang hồ sơ đã mở được theo quyền đó, chỉ xem. Không mở thêm quyền ghi, không đụng `classRoster`.
- **Phép kiểm:** còn cùng chi nhánh → bấm được, trang mở, không nút ghi; đã sang chi nhánh khác → vẫn chỉ thấy tên; người từng dạy → như cũ. Số câu không tăng theo HV.

### Việc 4 · Dải "Chỉ xem" và dải "Sắp nhận" ở hồ sơ lớp

- **"Chỉ xem":** GV thôi hai môn, mỗi môn giao một người, dải ghi mọi môn cho người cuối cùng. `daiChuyenLop.ts:171` gộp môn nhưng chỉ lấy một `nguoiMoi`. Trả môn theo từng người nhận. Dải ghi "Listening giao A, Speaking giao B từ …". Một người nhận thì chữ như cũ.
- **"Sắp nhận":** dải ghi 1 HV, chuông báo 2. Câu đọc của dải bỏ HV không có phiếu bàn giao (N268 ②), chuông thì đếm đủ. Sửa dải: đếm mọi HV sắp vào; phần "đã ghi bàn giao x/y" chỉ tính HV có phiếu, đúng N268 ②. Không đổi chuông.
- **Phép kiểm:** hai môn hai người; hai môn một người; hai HV, một có phiếu và một không: dải và chuông cùng ghi 2.

### Việc 5 · Người nhận Báo cáo PH không dạy lớp mất ô Theo dõi

- **Thấy:** Head giao Báo cáo PH cho người không dạy lớp. Người đó mở việc: phần Theo dõi trống vì máy chủ từ chối (403).
- **Sửa:** `suaDuoc` (`theoDoiViec.ts:75`) với `bc_ph`: thêm "đang được giao đúng khoá này", đọc từ `ghiDeHieuLuc()`. KHÔNG tin id người ở khoá do trình duyệt gửi: chú thích ngay tại hàm nói vì sao.
- Kiểm luôn việc Nhập điểm (`cham`) được giao cho người ngoài lớp; lỗi giống thì sửa cùng chỗ.
- **Phép kiểm:** người được giao đọc và thêm người theo dõi được; bị giao lại cho người khác thì 403; người lạ tự viết khoá mang id mình vẫn 403.

### Việc 6 · SĐT đăng ký gõ chữ vẫn nhận

- **Sửa:** `kiemDangKy` (`accounts.ts:140`) dùng `docSoDienThoai` (`shared/domain/lienHe.ts:38`); ô ở form đăng ký báo lỗi ngay dưới ô bằng cùng hàm. Trống vẫn được. Hai chỗ khác lưu SĐT tài khoản (`:616` Quản trị sửa, `:687` tự sửa hồ sơ) đang mỗi chỗ một luật: ghi vào bàn giao, chỉ sửa chỗ `:616` nếu nó cũng nhận chữ.
- Số cũ sai không bị chặn khi lưu ô khác.

### Dọn kèm

Thay tên trùng HV thật trong chú thích và dữ liệu thử ở `attempts.ts`, `ketQuaHuy.ts`, `prSos.tests.ts`, chú thích PR-20b ở `XacNhanXuLyPanel.tsx`. Chỉ đổi tên, không đổi logic. Không ghi lại tên cũ vào commit hay bàn giao. Phần tài liệu và mockup PTA tự làm.

## 22b · Cuối khoá

### Việc 7 · Chốt Cuối khoá có Hoàn tác (K5)

- **Nay:** chốt "Ngay hôm nay" và lưu Kỳ vọng đã có Hoàn tác. Chốt "Từ tuần …" chỉ ghi "Đã chốt n HV", muốn lùi phải Huỷ từng HV; Hoàn tác không trả lại nháp, đề xuất của GVCN và quyết định trước đó.
- **Dùng lại:** `hoanTacLenhTuanSau` (`hoanTacLenh.ts:50`) đã trả đủ các phần đó cho một HV. Thiếu ở hai chỗ: `chotCaLop` (`hoanTacChuyenNgay.ts:158`) không chụp khi không có dòng "Ngay hôm nay", và web không nhận bản chụp nào cho lượt này.
- **Làm:** lượt chốt tuần sau trả `dao` của từng HV. Một nút Hoàn tác cho cả lượt, nhiều lô vẫn là một nút. Lượt có cả "Ngay hôm nay", "Từ tuần" và Kỳ vọng: một nút đảo hết, theo thứ tự ngược lúc ghi.
- **Tất cả hoặc không:** một HV đã bị người khác sửa hoặc đã sang lớp thì cả lượt không đổi gì và nói HV nào, ai sửa. Đây là cách "Ngay hôm nay" đang làm.
- **Chỗ hiện:** hộp báo sẵn có "Đã chốt n HV" thêm "Hoàn tác", cùng kiểu lượt "Ngay hôm nay". Đóng hộp rồi thì Huỷ từng HV như nay.
- **Bàn giao:** việc giao kèm lượt chốt (N367) đóng theo khi hoàn tác, như Huỷ quyết định đang làm. GVCN đã ghi bàn giao thì chữ không mất.
- **Quyền:** như chốt (`coTheChotLoTrinh`), kiểm ở máy chủ cho từng HV.
- **Phép kiểm:** chốt mới; sửa quyết định cũ rồi hoàn tác về bản cũ; có nháp và đề xuất của GVCN; có MT0; lớp thường và FT; lượt trộn ba loại; người khác sửa xen giữa; bấm Hoàn tác hai lần; người không có quyền; chuông "Sắp nhận" đếm lại đúng.

### Việc 8 · Ô Tuần cắt số năm

Ở 1440, ô Tuần của Cuối khoá hiện "W3 JAN 202". Nới ô vừa đủ mã tuần có năm, cột khác cân lại (K9). Kiểm thêm 1280 và những màn khác dùng `OTuan`.

## 22c · Giao diện

### Việc 9 · "GV chấm Speaking" mở đè lên panel việc

`GvCham.tsx:85` mở một panel chồng lên panel Chấm Speaking (trái K4). Đổi thành hộp nhỏ ngay dưới nút, theo hộp neo sẵn có trong app. Giữ mọi thao tác: chọn người, gợi ý, bỏ chọn, Esc. Nơi khác gọi `NutGvCham` ngoài panel cũng dùng hộp này.

### Việc 10 · Chip Vi phạm mất panel khi dòng đổi chỗ

`OYThuc` (`DanhSachHvLop.tsx:251`) tự giữ panel trong dòng, bảng tải lại mà dòng đổi chỗ thì panel mất. Đưa trạng thái mở lên bảng, như cách đã sửa Chuyển lớp ở Đợt 10 B (Việc 8). Phép kiểm: đang gõ trong panel, bảng tải lại, chữ còn nguyên.

### Việc 11 · Chip SOS tràn mép bảng Mock Test ở Tổng kết

"SOS 3 · L, R, W" tràn mép phải (K9). Nới cột hoặc cho chip xuống dòng trong ô; không cắt chữ. Ảnh ở 1440 và 1280.

Cùng lỗi ở Công việc 1440: chip "→ RP 1.1" cạnh tên HV dài bị cắt mép phải (phiên Đợt 14 thấy 24/12). Cho tên ngắn lại, chip giữ nguyên chữ. Tệp `DanhSachViec.tsx` thêm vào phần 22c.

Panel Theo dõi Báo cáo PH ở 1440 khuất cột W2 và S, phải cuộn ngang mà không có dấu hiệu gì (có từ #2972). `PanelTheoDoiBc.tsx`: cột tên 190 + sáu phần × 120 = 910 px, panel chỉ khoảng 760 px. Hạ cột phần còn khoảng 95 px cho đủ sáu phần; tên người dài xuống dòng, "Chưa viết" không bị cắt. Đo lại cả ở 1280.

### Việc 12 · Chuyển lớp: "Lưu đè" chính mình

- **Rớt mạng sau khi máy chủ đã lưu:** hộp nói "chưa chuyển", Thử lại thì bị hỏi Lưu đè quyết định của chính mình. `kiemMoc` (`mocChuyen.ts:28`) so nội dung nhưng không xét lần gửi lại. Sửa: quyết định đang chờ do chính người này vừa lưu và trùng nội dung đang gửi thì coi là đã lưu, trả kết quả như lần đầu, kể cả Hoàn tác, không ghi lần hai. Câu báo khi rớt mạng: "Chưa rõ đã lưu chưa · Thử lại".
- **"Lưu đè" dùng lựa chọn cũ:** PTA thấy ở code, chưa dựng lại. Sau báo trùng, người dùng đổi lớp hoặc tuần rồi bấm Lưu đè: `giaoRef` (`ChuyenLopPanel.tsx:284`, `:579`) vẫn giữ câu trả lời của hộp trước, nên có thể giao việc khác với việc hộp đã liệt kê. Danh sách việc đã đổi thì hỏi lại hộp; không đổi thì giữ như nay.
- **Phép kiểm:** gửi hai lần cùng nội dung → một quyết định, một bộ chuông; người khác sửa thật → vẫn báo.

## Không làm trong đợt này

| Mục | Vì sao |
|---|---|
| "Speaking n quá hạn" lớn hơn số ở đầu trang | Không phải lỗi. T18: Speaking chấm chung chỉ ghi quá hạn, không tính vào số của ai |
| Thêm HV, Tạo nhiều lớp, Xếp nhiều MT phủ cả màn | Lưới nhiều cột, làm rộng có chủ ý. Đổi thì thuộc nhánh đồng bộ giao diện, cần mockup |
| Chuông chi nhánh tới cả Head tự đăng ký | Head tự đăng ký vẫn là Head của chi nhánh. PTA khuyên giữ |
| Chữ chuông "Việc đã chuyển lại cho [tên GV]", gỡ tin "được giao" sau Hoàn tác, khung "Không có trong lớp của bạn" một dòng | Nâng cấp, chủ SP chưa duyệt. Duyệt thì thêm vào 22a |
| Hoàn tác Kết thúc học: TVV, BPXL còn 3 tin | Chưa rõ tin nào nên gỡ. 22a ghi rõ ba tin đó là gì vào bàn giao rồi PTA hỏi chủ SP |
| Ba phần máy chủ của Hồ sơ HV (`plan.md`, Việc để sau 23/12) | Đi cùng nhánh đồng bộ giao diện |
