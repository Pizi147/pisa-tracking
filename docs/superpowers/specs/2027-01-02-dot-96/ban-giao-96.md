# Bàn giao Đợt 96 · Mọi việc luôn sửa được, bấm vào là sửa (N637)

Nhánh `claude/dot-96-sua-viec`, bốn commit mã. **Xong mục 1, 2, 3. Mục 4 (tin báo) chờ Đợt 92 vào main**: 02/01/2027, `origin/main` `2fe7b72f9` chưa có `server/src/tests/prDot92.tests.ts`. Đã gộp main tới đó (chỉ có tài liệu). Chưa chạy `npm run check` đầy đủ, chưa mở PR.

## Việc tiếp (khi chủ SP nhắn "tiếp")
1. `git fetch`; có `prDot92.tests.ts` ở main thì gộp `origin/main` vào nhánh (không rebase), đọc `../2027-01-02-dot-92/ban-giao-92.md`.
2. Làm mục 4 của `ke-hoach.md`: phép kiểm đỏ thêm vào `prDot96.tests.ts`, rồi sửa. Chỗ nối: `editMgmtTask` đã gom mọi trường đổi vào `historyRows` một lần lưu; `suaTen`, `suaMoTa`, `suaHan` ở `giaoViec.ts`.
3. Chụp thêm hộp chuông trước / sau (1440, 1280, nền tối), bấm thử lại ô tên.
4. Gộp main lần nữa, `npm run check` đầy đủ (EXIT 0 và đủ mọi `kiem-*`), điền kết quả vào đây, mở PR nháp có bảng K19 và dòng "Tốc độ + compute". Không tự gộp.

## Đã làm
- **Quyền** (`mgmttasks.ts`, `giaoViec.ts`, `baoPhTvv.ts`, `tinhHinh.ts`): người giao, lãnh đạo, người tạo việc chính, người phụ trách việc chính sửa được tên, mô tả, hạn, người, theo dõi, Khẩn ở mọi loại việc, cả khi việc hay việc chính đã xong, đã dừng. Việc tự giao của người khác: Quản trị như mọi việc tay; Head, GĐCN, CX khi đang theo dõi; danh sách và số đếm không đổi. Vi phạm: GVCN, Head và người ghi lần xử lý. Tình hình: người hỏi sửa được câu hỏi sau khi có trả lời.
- **Bấm là sửa**: `OTen` (`KhoiGiaoViec.tsx`) vẽ vào chỗ tên ở đầu khung (`KheTen`, `KhungPanel.tsx`). Ô tên và ô Mô tả / Kết quả chung MỘT bộ tự lưu, tách từ `OChu` ra `useLuuO`. Việc máy sinh nối ở `ThanViec` nên mọi khung tự có. Phần sau tên (tên HV, "n HV", thẻ Chờ GV sửa) khai ở `dau.duoiTen`, đứng ngoài ô gõ. Tên mới hiện ngay ở dòng ngoài danh sách. Việc giao tay chưa có mô tả thì người sửa được thấy luôn ô trống; bỏ mục ⋯ "Thêm mô tả".
- **Lịch sử**: `task_history` thêm `title`, `note`; Hoàn tác Mở lại bỏ qua hai loại này.
- Lỗi có sẵn, sửa kèm: (a) hạn Trao đổi với PH: web cho bấm mà máy chủ từ chối người khởi đầu không đọc được hồ sơ HV; (b) đổi tên việc máy sinh đã xong làm mất người giao, người theo dõi, lịch sử của việc.

## Khác kế hoạch
- **Việc con "GVCN / CVXL / Admin nhận thông tin · …" của tuyến: tên để chữ thường, không bấm được.** Máy tìm lại các việc này theo đầu tên (hơn 20 chỗ trong mã), đổi tên là tuyến mất dấu việc và có thể giao thêm việc trùng. Máy chủ giữ như cũ, không thêm lệnh chặn. Mô tả, hạn, người vẫn sửa được. (Việc Nhận thông tin loại `nhan_tin` không dính, bấm tên được.) Chủ SP: không cần đổi.
- Lịch sử dùng chữ sẵn có "Đổi tên việc", "Sửa mô tả việc", không thêm chữ "Sửa tên", "Sửa mô tả".
- Người giữ việc chính không có mục ⋯ "Sửa nội dung" ở việc con, vì máy chủ vốn không cho họ đổi Hạng mục, lớp, HV, lặp; tên, mô tả, hạn, người thì bấm thẳng.
- Nút Sửa / Rút ở danh sách Tình hình học tập giữ như cũ; quyền sửa sau khi có trả lời mở ở khung việc.
- Phiên không có skill `thiet-ke` và Intent: làm theo K15 (impeccable, unslop). Máy kiểm `kiem.mjs` của `thiet-ke`: **KHÔNG KIỂM ĐƯỢC**.
- Hai phép cũ nói ngược N637 đã sửa kèm ghi chú: `prN167Quyen`, `prCvM2`; L05 ở `thanhPhanChung`.

## Chủ SP đã trả lời (02/01/2027, "1. không cần đổi tên 2. có luôn, được sửa được hoàn thành")
1. Việc "… nhận thông tin" của tuyến: không cần bấm đổi tên, giữ như nay.
2. Head, GĐCN, CX đang theo dõi một việc tự giao: Hoàn thành, Mở lại được. Đã làm (`chiTheoDoiVh`, phép 96-2).

## Câu hỏi cho chủ SP
- Việc giao cho NGƯỜI KHÁC mà Head, GĐCN, CX có tên ở ô Theo dõi: sửa được nhưng vẫn không Hoàn thành hộ được (luật 17/12, PR-64, phép kiểm ở `prDon64`). Câu trả lời trên là cho việc tự giao nên chưa đổi chỗ này. Khuyến nghị: cho luôn, để một luật "sửa được là hoàn thành được".

## Chỗ còn nghi
- Việc chính Chuyển lớp: người đổi tên rồi mà lô đổi HV hoặc lớp thì máy đặt lại tên theo lô (có từ trước, `lienPhongBan.ts`). Nay bấm tên dễ hơn nên dễ gặp hơn.
- Người đang sửa ô tên mà cùng lúc bấm ô khác của việc giao tay: hai lần lưu so cùng một phiên bản, lần sau có thể báo "Người khác vừa sửa" và cần Thử lại. Giống ô Mô tả từ trước.
- `scripts/kiem-t8-cong-viec.mjs` (không nằm trong `npm run check`) dừng vì tìm nút "Cập nhật tiến độ"; chưa chạy nó trên main để so.

## Đã kiểm
- `prDot96` 10 phép; `prN167Quyen`, `prN226`, `prCvM2`, `prN167Ten`, `prDot62d`, `thanhPhanChung`, `prTuyenBam`: đạt với mã cuối của máy chủ.
- 115 tệp kiểm liên quan, chạy sau mục 1, chia ba nhóm: hai nhóm đạt; nhóm còn lại đỏ 14 phép, chạy trên main cùng cách chia cũng đỏ đúng 14 phép đó (do chạy tách tệp). Cần `npm run check` để chốt.
- `tsc` web, máy chủ và mười `kiem-*` của `npm run check`: đạt.
- 167 tệp kiểm có đọc tới các tệp web vừa sửa, chạy trên mã cuối, chia ba nhóm: hai nhóm đạt; nhóm còn lại đỏ 14 phép (`sosV3`, `prYt4`, `prSos`, `keHoachTest`), chạy main cùng cách chia cũng đỏ đúng 14 phép đó (lượt chạy main hết giờ ở cuối, còn khoảng 16 phép chưa chạy tới).
- Trình duyệt, dữ liệu mẫu, 19/19: Enter, Esc, rời ô, dán nhiều dòng, để trống, quá 200 ký tự, Hoàn tác, bấm sang việc khác, ✕, mất mạng rồi Thử lại, hai người cùng sửa (409), Quản trị sửa việc tự giao, người chỉ theo dõi.
- 11 nhóm việc đổi tên rồi Hoàn tác đúng trên trình duyệt (Vi phạm, Trao đổi với PH, hai việc Meeting, SOS của GVCN, Tình hình, Bàn giao, Nhận thông tin, Thi thật, Chốt lộ trình, việc giao tay). Nhập điểm, Báo cáo PH, Case, PA, khung nhiều HV: chữ thường.

**Tốc độ + compute** (câu SQL, main → nhánh): mở khung việc, người giao 13 → 13, Quản trị 13 → 12 · `/my-work` GV 49 → 49, Quản trị 33 → 33 · PATCH tên 22 → 23, mô tả 22 → 23 (câu ghi lịch sử), hạn 24 → 24. Không migrate.

## Để bấm thử cuối
- GVCN, Head: đổi tên một việc con của tuyến Chuyển lớp đã xong, xem tên mới ở Tuyến và ở việc chính.
- CX, GĐCN đang theo dõi một việc tự giao: sửa tên, hạn, Hoàn thành rồi Hoàn tác; bỏ theo dõi rồi mở lại thì không vào được.
- Người ghi lần xử lý (không phải GVCN): sửa mô tả, hạn của Trao đổi với PH sinh từ lần đó.
- Sửa tên rồi bấm Hoàn thành ngay, không rời ô trước.
- Giao diện tiếng Anh: ô tên, câu báo để trống.
