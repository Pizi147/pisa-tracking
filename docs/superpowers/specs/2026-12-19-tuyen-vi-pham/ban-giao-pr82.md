# Bàn giao PR-82 · việc đã giao, theo dõi thêm bất kì ai (N287)

Nhánh `claude/pr82-viec-da-giao-775bdf`, gốc `8785347f1`. Kế hoạch: `plan-pr82-viec-da-giao-them-bat-ki-ai.md` (thư mục gốc, 7 Task).

## Tiến độ
- Task 1 → 6: xong, đã commit.
- Task 7: phép cũ trong danh sách, nút "?", rà bảo mật, rà code (2 lượt), ponytail-review: xong. Bấm thử: tự bấm xong, agent người dùng đang làm. Chưa: gộp main (chờ PR-75), check đầy đủ, mở PR.
- Bảng TRƯỚC → SAU và bảng câu hỏi logic: `khop-khac-pr82.md`.

## Lệch kế hoạch
- `giuChinh` (giaoViec.ts) vẫn xét chi nhánh qua `hoatDongO`: đây là người giữ việc CHÍNH, không phải người được giao của chính việc đó. Người ngoài chi nhánh giữ việc chính Chuyển lớp / Đổi GV mở việc con qua tuyến ở chế độ chỉ đọc.
- Panel Kết quả họp: web hỏi thêm khối giao của việc Trao đổi với PH, người ngoài phạm vi nhận 403 chạy nền; panel vẫn đủ, không báo lỗi. Để nguyên.
- Chốt lộ trình: danh sách ở Công việc chỉ liệt kê lớp mà người xem có quyền chốt, nên người được giao không có quyền chốt không thấy việc. `mywork.ts` thêm lớp được giao vào danh sách; quyền chốt ở đường ghi giữ nguyên.
- `da_thuc_hien`: N278 ② đã bỏ khỏi Công việc, phép kiểm N287-17 chỉ kiểm giao + mở panel.
- Head tutor có Công việc nên phải sửa thêm: `mywork.ts` (`viecCuaNguoi` dùng nhóm việc TVV cho mọi vai không có `work.view`; ai có vai mà chưa có việc thì thấy trang Công việc trống bình thường, không còn câu "Bạn chưa được cấp phạm vi nào", để mở được Đang theo dõi) và kỳ vọng ở `prTu`, `prChu`, `prGvChuaLop`, `prHd`. Lý do là menu Head tutor, không phải quyền chi nhánh.
- `heViec.ts`: bỏ trường `cn` (không còn nơi dùng).
- `conVaiO` (tuyen.ts): người đã chuyển chi nhánh nhưng từng giữ một bước vẫn ĐỌC được tuyến đó. Nêu ở `/security-review`.
- `chinhCuaVh` (tự theo dõi việc chính) chỉ nhận việc tay, việc có khối giao và SOS. Case không có danh sách theo dõi loại này.
- N287-9: người đang phụ trách việc chính thì không thêm dòng theo dõi. N287-7: mọi người liên quan đứng trước người ngoài việc.
- Người ra lệnh chuyển lớp không có vai ở chi nhánh lớp đích: vẫn không tự thêm theo dõi việc Nhận thông tin (LOI4-4).

## Lỗi của PR đã tìm ra và sửa
- Dòng theo dõi do MÁY thêm (Nhận thông tin, GĐCN mặc định của việc tay) trước ghi nguồn `tay`, nên lọt luật mới "thêm tay thì không xét chi nhánh": GVCN lớp nguồn đã thôi vẫn mở được việc. Nay máy thêm ghi `head`, người ra lệnh / lưu ghi `tay` (N287-18, LOI4-4).
- Việc khung (Bước tiếp, Thi thật, Bổ sung hồ sơ, Bàn giao, Chốt lộ trình, Xếp lịch MT) và việc chính SOS giao cho người không có nhóm việc đó: trước không hiện ở Công việc. Nay `themKhungGiao` (mywork.ts) dựng riêng nhóm đó; `sosGiaoCho` đi cùng câu `giaoKhung` nên không thêm câu (N287-26).
- Người được giao không mở được panel: việc chính SOS, Thi thật, Vi phạm, tệp của Vi phạm bị trả lại. Đã mở đúng việc đó, không mở HV (N287-16, 27, 28).
- Dòng Vi phạm được giao thiếu hạn khi chỉ có vi phạm chờ quyết: dùng `hanXl` như dòng theo luật (N287-28).
- Người giao lại việc tay do người khác tạo không có việc ở "Đã giao" (N287-25); đổi người việc chính SOS (N287-24).
- Theo dõi do máy thêm theo vai, người đó đã chuyển chi nhánh: hết đọc tuyến, bình luận, hết chuông quá hạn (N287-19, 22).
- Head tutor có khối "Lớp của tôi" trống: bỏ.
- Còn lại: dòng cũ trong DB vẫn là `tay` (không migrate), người cũ ở việc đang mở còn thấy tới khi việc đóng.

## Phép cũ đổi kỳ vọng
- Trong danh sách kế hoạch: P0-01, GV1-16, QD-4, TUYEN0-12 (hết mọi vai mới mất việc); LPB1-2 (BPXL nhận được việc TVV); LPB1-6 xoá.
- `prGvChuaLop`, `prLoiBpxlHv`, `prN170` (phần ô chọn người): tham số `quyen` đã bỏ theo kế hoạch.
- Trường không có vai `tutor` riêng (chỉ `head_tutor`); `branch_admin` là vai đã bỏ.

## NGOÀI danh sách, đỏ vì chi nhánh / vai: CHỜ PTA, chưa đổi
- `prVanHanh` VH1-1, 7, 13, 14, 16, 17, AU-2111 P1-01 · `prHangMuc` VH1b-9 · `prCvTab` CVT-4 · `prN170` N164-2 (Kết quả họp chỉ giao GĐCN / CX cùng chi nhánh) · `prBandQuyDoi` "9 · Việc quản lý chi nhánh MB".
- Đề xuất: đổi theo N287 + câu F4 của kế hoạch (còn vai nơi khác thì giữ việc; khoá / xoá / hết mọi vai mới mất).

## Chờ PTA trả lời
1. Người từng giữ một bước, đã chuyển chi nhánh: vẫn đọc tuyến + bình luận (kế hoạch chấp nhận). Giữ hay siết?
2. Dòng theo dõi do máy thêm trước PR đang lưu nguồn 'tay': cần migrate mới phân biệt được. Để nguyên hay migrate?
3. Phép kiểm cũ ngoài danh sách kế hoạch, đỏ vì chi nhánh / vai, CHƯA đổi kỳ vọng: prVanHanh VH1-1, 7, 13, 14, 16, 17, AU-2111 P1-01 · prHangMuc VH1b-9 · prCvTab CVT-4 · prN170 N164-2.

## Gộp main
- Thử gộp khô 20/12: `origin/main` (0d157c27c) không xung đột; PR-75 (#3220) xung đột `giaoViec.ts`, `baoPhTvv.ts`; PR-78 (#3215) thêm `tuyen.ts`, `prGiaoViec.tests.ts`.
- PTA 20/12: check đầy đủ và mở PR sau khi PR-75 merge (PTA nhắn). Sẵn sàng check thì nhắn PTA một dòng kèm sha. PR-78 đã merge thì gộp luôn; chưa merge thì hỏi PTA thứ tự. PR-84 (N291) có thể chung `giaoViec.ts`, `mgmttasks.ts`.
- Gộp PR-78, git báo: `giaoViec.ts` hai chỗ (HV đổi chi nhánh: lấy câu UPDATE của PR-78 + `if (doiCn.length)` của PR-82; `viecTheoDoi`: giữ cột `t.nguon` + thêm `mp.student_id`); `tuyen.ts` lấy `buocMeeting` của PR-78; `baoPhTvv.ts` dòng import giữ cả hai; `prGiaoViec.tests.ts` giữ tên phép mới + dòng import `migratePrN282`.
- Gộp PR-78, git KHÔNG báo: trong `buocMeeting` đổi `theoDoiTayCua(p).has('meeting:…')` thành `theoDoiCon(p, t.cn, 'meeting:…')` (hàm cũ không còn).
- Sau gộp PR-78: thêm Meeting của lần xử lý vi phạm (`xu_ly_id`, không có `phoi_hop_id`) vào N287-17, và kiểm giao → Hoàn tác, theo dõi việc chính, dòng ở Công việc. PR-82 không thêm câu SQL nào JOIN cứng `sos_coordination_actions`.
