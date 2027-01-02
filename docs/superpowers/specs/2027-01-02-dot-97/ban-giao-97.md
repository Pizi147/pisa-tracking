# Bàn giao Đợt 97 · Nhân bản việc giao tay (N639)

Nhánh `claude/dot-97-nhan-ban`. Kế hoạch: `ke-hoach.md` cùng thư mục. Không migrate, không đổi quyền, không deploy.

## Đã làm
1. **Máy chủ.** `GET /mgmt-tasks/:id/nhan-ban` (`nhanBanMgmt`) trả đủ bản nháp: việc chính, từng việc con, người theo dõi, hạn, giờ, Khẩn, lặp, Liên quan, tệp. Việc con gộp nhận thêm `tepTu`; tệp của cả lần giao đọc và kiểm quyền một lần. Chép tệp giữ ô của ảnh, bỏ tệp Kết quả. Cờ `viewer.canNhanBan`.
2. **Màn hình.** ⋯ của khung việc giao tay có **Nhân bản**. Bấm vào thì khung đổi thành nháp tại chỗ (dùng lại `FormNhap`), điền sẵn mọi ô. Đóng nháp về việc gốc, chưa sửa gì thì không hỏi. Giao xong mở việc mới; Hoàn tác về lại việc gốc. Nhân bản một việc con ra việc con mới của cùng việc chính.
3. **Hướng dẫn.** Thẻ "Giao việc" (dùng chung cho "?" và Manual của mọi vai) thêm một câu, có bản tiếng Anh.

Phép kiểm: `server/src/tests/prDot97.tests.ts` (D97-1 … D97-13), trần `TRAN_NHAN_BAN` ở `tocDoDuong.ts`.

## Khác kế hoạch, hoặc kế hoạch chưa nói
- Việc tay không còn mục "Dừng việc…" (N273 c15), nên Nhân bản đứng sau "Sửa nội dung", trước "Xoá việc".
- **Tệp Kết quả** = tệp ở ô Kết quả, hoặc tệp không thuộc ô nào do người khác người giao đính (cùng luật N573 `TEP_MO_TA_VH`).
- **Đang theo dõi** = người còn theo dõi lúc bấm. Ai đã tự bỏ theo dõi, kể cả người giao gốc, thì không thêm lại.
- Lớp, HV, Loại việc không còn gắn được (HV rời lớp, khác chi nhánh, loại đã ẩn) và người ngoài hệ thống: bỏ ra, nháp nói "Bỏ {tên}: không gắn lại được".
- Lặp: nhân bản một bản kỳ thì lấy lịch của chuỗi; chuỗi đã Dừng lặp thì không lặp. Bản kỳ của việc con lặp không chép thêm. Việc cháu cũ thành việc con.
- Trên 20 việc con: nháp hiện đủ và nói cần bỏ bớt mấy việc; máy chủ không nhận nếu vẫn quá 20.
- Người phụ trách việc con đã nghỉ: ô hiện người phụ trách việc chính (N273 c16). Nhân bản riêng một việc con thì phải chọn lại người.
- Admin chỉ xem được việc đã xong của chi nhánh (N539 ⑯) cũng có mục Nhân bản, vì N639 cho mọi người xem được việc. Phép kiểm 62d-1h sửa theo: nút duy nhất là Nhân bản, mọi đường ghi vào việc đó vẫn 403.
- Thẻ hướng dẫn chỉ được 3 bước, nên câu Nhân bản gộp vào bước "Bấm Giao việc".
- Case làm căn cứ không chép.
- Ảnh trong Mô tả của việc con hiện ở danh sách tệp của nháp (nháp việc con vốn chưa có hàng ảnh); giao xong ảnh về đúng Mô tả.
- Hoàn tác về đúng việc gốc: `moBuoc` ở `HoTroHocVienTab.tsx` so với việc đang mở lúc bấm, không phải lúc vẽ.
- `taiLaiManh.ts`: thêm `globalThis.window?.`, vì `kiem-khuon-panel` nạp khung việc ngoài trình duyệt.

## Còn nghi
- Việc lặp có hạn đã qua: bản nhân bản giữ hạn cũ, nhưng các bản kỳ sau không sinh ra đã quá hạn (`taoViecLap` kẹp khoảng hạn từ 0). Kẹp này áp cho mọi chuỗi lặp, kể cả chuỗi cũ có hạn bị dời về trước ngày của kỳ.
- Người chỉ xem được việc nhờ danh sách Đã xong (Admin) hỏi quyền từng việc con, nên số câu tăng theo số việc con. Ca hiếm, để nguyên.
- Nhân bản nhiều lần thì tên thành "… (bản sao) (bản sao)".

## Câu hỏi cho chủ SP
1. Hạn các kỳ sau của việc lặp nhân bản khi hạn đã qua: để nguyên, Đợt 98 (N640) cho đặt thẳng hạn sau bao nhiêu giờ, ngày.
2. Ai được nhân bản: chủ SP đã trả lời 02/01, mọi người mở được việc (N639, phần Rõ thêm).

## Sửa thêm sau khi PR #3792 vào main
- Người mở được một việc con mà không thêm được việc con ở việc chính (ví dụ chỉ theo dõi) trước đây không có mục Nhân bản. Nay có; bản nhân bản là **một việc riêng**, không chen vào việc chính. Ai thêm được thì vẫn ra việc con mới như cũ. Thay mục 8 của kế hoạch.
- Việc riêng đó lấy hạng mục theo Loại việc; trước đó giao ra bị từ chối.
- Người chỉ thấy một bước trong Tuyến (đọc đủ, không ghi) cũng có nút; N220-2, CC-8, SOSC-RC12 sửa theo: nút duy nhất là Nhân bản, mọi đường ghi vẫn 403.
- Phép kiểm D97-9: GV, TVV, BPXL, Admin, CX nhân bản, đổi tên và hạn, giao, rồi sửa tiếp tên, hạn, người phụ trách.

## Để bấm thử cuối
- **Người giao / Head:** việc có 3 việc con, tệp, ảnh trong Mô tả → ⋯ › Nhân bản → Giao việc; so từng ô với việc gốc. Hoàn tác, mở lại tệp của việc gốc.
- Gỡ ảnh và tệp trong nháp rồi giao: bản mới không có, việc gốc còn đủ.
- **Người phụ trách, người chỉ theo dõi:** có mục Nhân bản cả khi việc đã xong. Người chỉ theo dõi một việc con: nhân bản việc con đó ra một việc riêng.
- **Việc con của việc máy sinh** (Xử lý vi phạm, SOS, Chuyển lớp): nhân bản, rồi "Quay lại việc chính" thấy việc con mới trong Tuyến.
- Mở từ Công việc, Đang theo dõi, chuông, hồ sơ HV, Tổng quan: giao xong và Hoàn tác đều ở đúng chỗ.
- Người nhận có đúng một tin "Việc mới" cho một lần giao.
- Giao diện tiếng Anh: mục "Duplicate" và dòng báo ở đầu nháp.

Đã tự bấm lúc code (Head, TVV chỉ theo dõi): menu, nháp, giao, Hoàn tác, đóng khi chưa sửa và khi sửa dở, mất mạng rồi Thử lại (ra một việc), hạn đã qua, mở từ Đang theo dõi, nhân bản việc con.

## Tốc độ
Mở nháp 11 câu, 1 hay 20 việc con đều 11 (13 · 70 dòng). Giao 3 việc con kèm tệp 67 câu; giao gộp không tệp vẫn 45 câu như trước. Mở khung việc không thêm request.

## Check
`npm run check` đầy đủ trên `2c39f0d` (đã gộp Đợt 95): CHECK ĐẠT, EXIT 0, mọi bước kiem-* xong, 12394 phép kiểm và 100 phép đo tốc độ đều đạt. Bước sqld bỏ qua vì máy không có sqld. Chạy bằng Node 24. Sau đó gộp thêm Đợt 99 (vướng một chỗ ở danh sách phép kiểm `run.ts`, chung `index.css`): dựng, `tsc`, mọi `kiem-*`, 6 bộ kiểm liên quan (491) và 100 phép đo tốc độ đều đạt; CHƯA chạy lại check đầy đủ trên bản gộp này.

Lượt đầu đỏ 4 câu (chữ "máy", bản Anh của câu lỗi, thẻ hướng dẫn quá 3 bước, 62d-1h), đã sửa; hai lượt đầy đủ sau đó đều đạt.

**Phần sửa thêm:** `npm run check` đầy đủ trên `fa22d71` (main tới #3796): CHECK ĐẠT, EXIT 0, mọi bước kiem-* xong, 12435 phép kiểm và 100 phép đo tốc độ đều đạt; sqld bỏ qua. Lượt trước đỏ 3 câu (N220-2, CC-8, SOSC-RC12), đã sửa như ghi ở trên.
