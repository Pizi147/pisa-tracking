# Bàn giao Đợt 96 · Mọi việc luôn sửa được, bấm vào là sửa (N637)

Nhánh `claude/dot-96-sua-viec`. **Xong cả bốn mục.** Đã gộp main tới `f4cd298f5` (có Đợt 92, 95, 97, 99; mục Nhân bản của Đợt 97 còn nguyên). Không migrate, không đổi cấu hình. Không tự gộp PR.

## Đã làm
- **Quyền** (`mgmttasks.ts`, `giaoViec.ts`, `baoPhTvv.ts`, `tinhHinh.ts`): người giao, lãnh đạo, người tạo việc chính, người phụ trách việc chính sửa được tên, mô tả, hạn, người, theo dõi, Khẩn ở mọi loại việc, cả khi việc hay việc chính đã xong, đã dừng. Việc tự giao của người khác: Quản trị như mọi việc tay; Head, GĐCN, CX khi đang theo dõi; danh sách và số đếm không đổi. Vi phạm: GVCN, Head và người ghi lần xử lý. Tình hình: người hỏi sửa được câu hỏi sau khi có trả lời.
- **Bấm là sửa**: `OTen` (`KhoiGiaoViec.tsx`) vẽ vào chỗ tên ở đầu khung (`KheTen`, `KhungPanel.tsx`). Ô tên và ô Mô tả / Kết quả chung MỘT bộ tự lưu, tách từ `OChu` ra `useLuuO`. Việc máy sinh nối ở `ThanViec` nên mọi khung tự có. Phần sau tên (tên HV, "n HV", thẻ Chờ GV sửa) khai ở `dau.duoiTen`, đứng ngoài ô gõ. Tên mới hiện ngay ở dòng ngoài danh sách. Việc giao tay chưa có mô tả thì người sửa được thấy luôn ô trống; bỏ mục ⋯ "Thêm mô tả".
- **Lịch sử**: `task_history` thêm `title`, `note`; Hoàn tác Mở lại bỏ qua hai loại này.
- **Tin báo** (mục 4, `server/src/worklist/tinDoi.ts`, `baoDoi` / `baoDoiMay` ở `giaoViec.ts`, `baoDoiVh` ở `mgmttasks.ts`, `baoDoiCha` ở `sosCha.ts`): người phụ trách và người theo dõi nhận "A đổi hạn …", kèm cũ → mới; đổi tên, mô tả, hạn, người, hạng mục, lớp, HV, lặp; mọi loại việc, đang mở hay đã xong. Người sửa không nhận. Loại tin `doi_viec`, khoá `gv:{loại}:{id}:doi:{người sửa}:{nhật ký}`. Một lần Lưu là một tin. Sửa lại đúng một ô trong 30 phút mà người nhận chưa đọc thì sửa chữ của tin đó; về như cũ thì gỡ. Người chỉ thấy tên việc không nhận nội dung mới. Câu ở `cauTin.ts` (`case 'doi_viec'`), tiếng Anh ở `dot96.ts`.
- Lỗi có sẵn, sửa kèm: (a) hạn Trao đổi với PH: web cho bấm mà máy chủ từ chối người khởi đầu không đọc được hồ sơ HV; (b) đổi tên việc máy sinh đã xong làm mất người giao, người theo dõi, lịch sử của việc.

## Khác kế hoạch
- **Việc con "GVCN / CVXL / Admin nhận thông tin · …" của tuyến: tên để chữ thường, không bấm được.** Máy tìm lại các việc này theo đầu tên (hơn 20 chỗ trong mã), đổi tên là tuyến mất dấu việc và có thể giao thêm việc trùng. Máy chủ giữ như cũ, không thêm lệnh chặn. Mô tả, hạn, người vẫn sửa được. (Việc Nhận thông tin loại `nhan_tin` không dính, bấm tên được.) Chủ SP: không cần đổi.
- Lịch sử dùng chữ sẵn có "Đổi tên việc", "Sửa mô tả việc", không thêm chữ "Sửa tên", "Sửa mô tả".
- Người giữ việc chính không có mục ⋯ "Sửa nội dung" ở việc con, vì máy chủ vốn không cho họ đổi Hạng mục, lớp, HV, lặp; tên, mô tả, hạn, người thì bấm thẳng.
- Nút Sửa / Rút ở danh sách Tình hình học tập giữ như cũ; quyền sửa sau khi có trả lời mở ở khung việc.
- Phiên không có skill `thiet-ke` và Intent: làm theo K15 (impeccable, unslop). Máy kiểm `kiem.mjs` của `thiet-ke`: **KHÔNG KIỂM ĐƯỢC**.
- Quản trị nay xoá được việc tự giao của người khác (N637). Tab Đã xoá vẫn không hiện việc loại này (N226), trừ việc do chính Quản trị xoá, để còn khôi phục được.
- **Tin báo, kế hoạch chưa nói nên đã chọn:**
  - Người đã ĐỌC tin rồi chữ được trả về cũ: nhận thêm một tin báo chữ về lại (theo N405 ⑩). Chưa đọc thì gỡ.
  - Đổi người: người mới chỉ nhận tin giao việc; người cũ, người theo dõi nhận "A chuyển … cho B". Mỗi lần đổi người một tin, không gộp; Hoàn tác gỡ đúng tin của lần đó. Việc máy sinh giữ thêm tin "Việc chuyển sang …" cho người vừa mất việc, như trước.
  - Việc đã xong mà đổi người: người mới nhận tin "chuyển cho", không phải tin giao việc.
  - Người chỉ theo dõi việc chính không nhận tin sửa việc con.
  - Người giao nhận tin vì họ tự theo dõi việc mình giao; đã Bỏ theo dõi thì không nhận.
  - Duyệt đề nghị hạn: người xin đã có tin duyệt nên không nhận thêm tin đổi hạn.
  - Không báo: "Gia hạn sau thi" ở Bước tiếp; sửa mô tả lần xử lý cũ khi đợt mới đang mở.
  - Tin "A đã sửa …" cũ nay chỉ còn cho Mở lại và sửa kết quả.
- Phép cũ nói ngược mục 4 đã sửa kèm ghi chú N637: `prDot23a`, `prDot24c`, `prDot39d`, `prGiaoViec`, `prN273d`, `prN273f`, `prSuaViecXong`, `prVanHanh`. Bốn trần tốc độ ở `tocDoDuong.ts` nâng 1–2 (xem dòng Tốc độ).
- Phép 96-11 đến 96-20 viết cùng lượt với mã, chưa chạy đỏ trước khi sửa.
- Hai phép cũ nói ngược N637 đã sửa kèm ghi chú: `prN167Quyen`, `prCvM2`; L05 ở `thanhPhanChung`.

## Chủ SP đã trả lời (02/01/2027, "1. không cần đổi tên 2. có luôn, được sửa được hoàn thành")
1. Việc "… nhận thông tin" của tuyến: không cần bấm đổi tên, giữ như nay.
2. Head, GĐCN, CX đang theo dõi một việc tự giao: Hoàn thành, Mở lại được. Đã làm (phép 96-2).
3. Việc giao cho người khác mà Head, GĐCN, CX có tên ở ô Theo dõi ("Cho Hoàn thành hộ luôn"): cũng Hoàn thành được, thay luật PR-64 17/12. Đã bỏ hẳn `chiTheoDoiVh`; ô tròn ở Tuyến (`htBuoc.ts`) theo cùng cổng `coTheCapNhat`. GV chỉ theo dõi vẫn chỉ xem. Phép ở `prDon64`.

## Chỗ còn nghi
- Việc chính Chuyển lớp: người đổi tên rồi mà lô đổi HV hoặc lớp thì máy đặt lại tên theo lô (có từ trước, `lienPhongBan.ts`). Nay bấm tên dễ hơn nên dễ gặp hơn.
- Người đang sửa ô tên mà cùng lúc bấm ô khác của việc giao tay: hai lần lưu so cùng một phiên bản, lần sau có thể báo "Người khác vừa sửa" và cần Thử lại. Giống ô Mô tả từ trước.
- `scripts/kiem-t8-cong-viec.mjs` (không nằm trong `npm run check`) dừng vì tìm nút "Cập nhật tiến độ"; chưa chạy nó trên main để so.
- Một lượt check trước đó treo ở bước `kiem-esbuild` đến hết giờ; chạy riêng và hai lượt sau đều đạt, chưa rõ nguyên nhân.

## Đã kiểm
- **`npm run check` đầy đủ: EXIT 0 trên `045468dc3`: 816 tệp, 12.455 phép đạt, đủ mười `kiem-*`, `tsc` web và máy chủ. Bước `sqld` bỏ qua vì máy không có sqld**
- Mục 4: `prDot96` 20 phép đạt; `prN283` thêm câu: người chỉ thấy tên việc biết ai sửa mô tả, không nhận chữ mới; trình duyệt: bấm tin mở đúng việc; Head có tên ở Theo dõi đổi tên rồi Hoàn thành được; ảnh hộp chuông 1440, 1280, nền tối, người theo dõi và người phụ trách.
- Mục 1–3, trước khi gộp Đợt 92: `prDot96` 10 phép; `prN167Quyen`, `prN226`, `prCvM2`, `prN167Ten`, `prDot62d`, `thanhPhanChung`, `prTuyenBam`: đạt với mã cuối của máy chủ.
- 115 tệp kiểm liên quan, chạy sau mục 1, chia ba nhóm: hai nhóm đạt; nhóm còn lại đỏ 14 phép, chạy trên main cùng cách chia cũng đỏ đúng 14 phép đó (do chạy tách tệp). Cần `npm run check` để chốt.
- `tsc` web, máy chủ và mười `kiem-*` của `npm run check`: đạt.
- 167 tệp kiểm có đọc tới các tệp web vừa sửa, chạy trên mã cuối, chia ba nhóm: hai nhóm đạt; nhóm còn lại đỏ 14 phép (`sosV3`, `prYt4`, `prSos`, `keHoachTest`), chạy main cùng cách chia cũng đỏ đúng 14 phép đó (lượt chạy main hết giờ ở cuối, còn khoảng 16 phép chưa chạy tới).
- Trình duyệt, dữ liệu mẫu, 19/19: Enter, Esc, rời ô, dán nhiều dòng, để trống, quá 200 ký tự, Hoàn tác, bấm sang việc khác, ✕, mất mạng rồi Thử lại, hai người cùng sửa (409), Quản trị sửa việc tự giao, người chỉ theo dõi.
- 11 nhóm việc đổi tên rồi Hoàn tác đúng trên trình duyệt (Vi phạm, Trao đổi với PH, hai việc Meeting, SOS của GVCN, Tình hình, Bàn giao, Nhận thông tin, Thi thật, Chốt lộ trình, việc giao tay). Nhập điểm, Báo cáo PH, Case, PA, khung nhiều HV: chữ thường.

**Tốc độ + compute** (câu SQL, main → nhánh, dữ liệu mẫu): mở khung việc, người giao 13 → 13, Quản trị 13 → 12 · `/my-work` GV 49 → 49, Quản trị 33 → 33 · PATCH tên 22 → 26, mô tả 22 → 26, hạn 24 → 26 (lịch sử, đọc tin chưa đọc, ghi tin). Lượt mạng cao nhất của một lần sửa việc giao tay: tên, hạn 13 → 13 · đổi người 18 → 18 · Hoàn tác đổi người 17 → 17 · lớp, HV, lặp 13 → 14 · đổi chi nhánh 14 → 15. Trần nâng: `suaHanBaoPh` 34 → 36, `suaHanPhoiHop` 22 → 23, hai trần lượt mạng cuối +1. Không migrate.

## Để bấm thử cuối
- Quản trị xoá một việc tự giao của GV rồi khôi phục ở Lưu trữ › Đã xoá; số trên tab khớp số dòng.
- Người theo dõi: mở chuông sau khi người khác đổi hạn, mô tả, người; bấm tin mở đúng việc. Làm với việc giao tay, Trao đổi với PH, SOS, Bàn giao.
- Sửa hạn rồi Hoàn tác ngay: chuông người theo dõi không còn tin đó.
- Sửa mô tả ba lần liền: người theo dõi chỉ thấy một tin, chữ là lần cuối.
- GVCN, Head: đổi tên một việc con của tuyến Chuyển lớp đã xong, xem tên mới ở Tuyến và ở việc chính.
- CX, GĐCN đang theo dõi một việc tự giao: sửa tên, hạn, Hoàn thành rồi Hoàn tác; bỏ theo dõi rồi mở lại thì không vào được.
- Người ghi lần xử lý (không phải GVCN): sửa mô tả, hạn của Trao đổi với PH sinh từ lần đó.
- Sửa tên rồi bấm Hoàn thành ngay, không rời ô trước.
- Giao diện tiếng Anh: ô tên, câu báo để trống.
