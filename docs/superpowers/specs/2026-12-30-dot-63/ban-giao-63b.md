# Bàn giao Đợt 63b · Quyền xem, Công việc, trang lớp cũ

Nhánh `claude/dot-63b`. Mười ý ở `ke-hoach.md`: chín ý đã sửa, ý 9 để nguyên vì trái luật cũ (xem dưới). Không migrate, không mở PR, chưa chạy `npm run check` đầy đủ.

## Trước, sau

| Ý | Vai | Trước | Sau | Sửa ở |
|---|---|---|---|---|
| 1 Lớp cũ kẹt | GV cũ | Chỉ còn bài quá 30 ngày mà lớp vẫn ở "Lớp từng dạy" | Lớp rời mục. Còn bài là việc chấm ở Công việc (kể cả bài dời hạn) thì lớp còn | `worklist/scoreDebt.ts` `conBaiCham` hỏi `scoreDebtCells` |
| 2 Chuyển bài quá 30 ngày | Head, GĐCN, Quản trị | "Nhóm bài này đã chấm xong" dù chưa có điểm | Chuyển được, Hoàn tác được. Đủ điểm mới báo câu đó | `worklist/doiNguoiCham.ts` |
| | GV cũ, GV đang dạy | Không chuyển được | 403, có câu nói rõ ai đổi được | |
| 3 Xác nhận cấp bậc đã xong | Admin | Đủ nút, Lưu, bấm mới bị từ chối | Bậc, ngày, ghi chú; không nút ghi | `KhaiBacPanel.tsx`, `KhaiBacLoPanel.tsx`, cờ ở `yThuc/lo.ts` |
| | Head | Sửa được | Như cũ | |
| 4 Hộp "Chọn BPXL" | Lead BPXL | Thiếu việc giao tay | Số ở hộp = số việc khi chọn người đó | `routes/index.ts` `/my-work/nguoi-chon` |
| 5 Lớp đã kết thúc | Mọi vai xem được lớp | "Lớp chưa có học viên" | HV từng học, vi phạm, tình hình, SOS của lớp đó; chuyện ở lớp mới không hiện; không nút ghi | `yThuc/board.ts`, `yThuc/phoiHop.ts`, `ClassYThucCard.tsx` |
| 6 Bấm số SOS | BPXL, Admin | Lọc xong, lớp vẫn gập | Lớp vừa bấm mở sẵn. Mặc định gập (N506 ③) không đổi | `StudentsPage.tsx` |
| 7 Chọn TVV tại dòng | Lead TVV | Dòng nhảy xuống sau khi chọn | Dòng giữ chỗ tới khi tải lại trang | `ClassYThucCard.tsx`, `TangViPham.tsx` |
| 8 Đổi người chấm W1, W2 | Head, GV lúc thi | Chọn một bài là hộp đóng | Hộp ở lại tới khi các bài cùng về một người. Danh sách đọc lại lúc hộp đóng | `ODoiCham.tsx` |
| 10 Tin huỷ lịch đổi GV | Người từng nhận tin | "Dừng hẳn" | "Đã huỷ" | `worklist/tuyenChinh.ts`, `shared/domain/tinChuong.ts` |
| 10 Link ngoài phạm vi | Mọi vai | Mỗi loại việc một câu | "Việc này ngoài phạm vi của bạn.", mã 403 và 404 giữ nguyên. Việc không có thật vẫn "Không tìm thấy việc." | `moViec.ts`, `yThuc/tuyen.ts`, `mgmttasks.ts`, `binhLuan.ts` |

## Ý 9 không sửa

Luật chủ SP 22/11, ý 7 (`2026-11-22-nhe-hon-design.md`): số trên nút "Của GV" là số việc quá hạn. Nút "Tất cả" không có số. Đầu trang đã đếm việc đã xong theo mục (N322): Admin thấy 880 ở "Tất cả", 843 ở "Của GV". Muốn đổi số trên nút thì cần chủ SP quyết.

## Rà panel khác của Admin ở Đã xong (ý 3)

- Chấm bài, SOS, việc tay, Trao đổi với PH, Bàn giao, Vi phạm, Nhận tin, họp, Phối hợp: chỉ còn nút xem.
- Bước tiếp, Thi thật: Admin còn nút. Máy chủ trả cờ cho chọn, và N224 cho Admin xử lý HV lưu trữ, nên để nguyên.
- Đã thử ở Bước tiếp: Admin bấm Hoàn tác thì được, nhưng HV rời lưu trữ nên Admin không chọn lại được, TVV mới chọn được.

## Phép kiểm

- Mới: `prDot63b.tests.ts` (63b-1 tới 63b-10). Đỏ trên mã cũ trước khi sửa: 63b-1, 2, 3, 4, 5, 10 và 62e-21b. 63b-5b giữ quyền ghi nên vốn đạt. 63b-6, 7, 8 chỉ soi mã web, hành vi thử bằng trình duyệt.
- Phép cũ đổi theo luật mới: 62d-7a, 7b4 (dời hạn để bài còn là việc), 62e-21b ("Đã huỷ"), N251c-8, prRa04, congViec (câu mới), YT-a (chỉ lấy lớp chưa kết thúc).
- Đã chạy, không còn phép nào đỏ: các tệp kế hoạch nêu, tệp nhắc tới hàm đã đổi, mọi tệp dùng trần `tocDoDuong` (trần không nâng). `tsc` web, `build:server` sạch; chín `kiem-*` của `check` đạt.

## Chỗ còn lại

- Ý 2: khối "Bài quá 30 ngày" chưa có ô đổi người. Head đổi được ở máy chủ và ở dòng việc còn hiện, chưa có chỗ bấm ngay tại khối đó. Thêm ô là đổi bố cục.
- Ý 4: `ponytail:` dựng việc một lần cho mỗi BPXL (6 người: 146 ms). Đội lớn thì gom một lượt.

## Để bấm thử cuối

- GV cũ: lớp chỉ còn bài quá 30 ngày thì không còn ở "Lớp từng dạy".
- Head: đổi người chấm một nhóm bài quá 30 ngày; GV mới bấm tin thì tới đúng chỗ chấm.
- Admin: Xác nhận cấp bậc theo cả lớp (panel nhiều HV) ở dạng chỉ đọc.
- Lead TVV: chọn TVV ở dòng khi việc đang của Lead, rồi Hoàn tác.
- Head: chuyển W1, để hộp mở rồi bấm ✕ của panel; danh sách phải bớt W1.
