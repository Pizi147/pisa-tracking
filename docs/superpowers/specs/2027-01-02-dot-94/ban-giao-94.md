# Bàn giao Đợt 94 · Học Tutor và Kèm 1-1 với GV là hai phương án (N633, N634)

02/01/2027 · nhánh `claude/dot-94-e44da7`, cắt từ `62ab43614`. Chặng 1 xong, chờ PTA xếp lượt check. Chưa push, chưa PR.

## Đã làm
1. `tutor` tên lại "Học Tutor", chỗ hẹp "Tutor"; PA quy chế "Tutor · đến MT{x}", "Tutor · đến lúc thi". Bỏ cảnh báo tên ở `kiemSauInit.ts`.
2. Loại mới `kem_gv` "Kèm 1-1 với GV": GV tự làm, có người dạy, đếm số buổi, đi đường chung, không có nhánh riêng, không mốc nào sinh.
3. `gopPhuongAn` (`shared/domain/cauHinhCaseSos.ts`): bản Phương án cũ thiếu `kem_gv` thì đọc ra có, ngay sau `tutor`; không sửa dòng đã lưu. Trang mở từ trước gửi lên cũng qua hàm này.
4. Thay PA hiện đủ loại, chọn lại loại đang chạy được. Đề xuất PA khác: loại đang chạy mờ, ghi "đang chạy". PA chưa xác nhận thì chỉ mờ, vì chưa chạy.
5. Chờ duyệt: chip "Tutor" và "Kèm 1-1" riêng. Phân tích: hai dòng riêng.
6. Từ điển Anh và Hướng dẫn GV, QL. Ví dụ ở ô Tên phương án của "Khác" đổi từ "Học kèm 1-1 với GV" sang "Câu lạc bộ nói", vì câu cũ trùng loại mới.

Dọn kèm: xoá hằng `LOAI_PA_DOI` không nơi nào dùng; `gocMa` ở `BangDanhSach.tsx` đọc từ cấu hình gốc.

## Kiểm
- `prDot94` 8 phép: đỏ cả 8 trên mã cũ, nay đạt. `pr39cPhanTich` thêm KP-4b. Phép cũ chỉ trả chữ; 35B-8 đổi thành "không còn cảnh báo".
- `tocDo` 99 / 99. Chụp lại 7 băm Công việc: thay ngược hai chữ tên PA thì cả 11 băm trùng ảnh cũ.
- Tốc độ + compute: không thêm request, không thêm câu SQL.
- Bản chép 01/01: 1.527 PA `tutor`, số theo trạng thái không đổi (312 huỷ, 339 xong, 121 dự kiến, 755 đang chạy).
- `kiem.mjs`: 21 chỗ "phải sửa" đều ở dòng có từ trước (dấu ⚠, viền focus), không chỗ nào ở dòng đợt này sửa.
- Chưa chạy được ở worktree: `kiem-tran-chu`, `kiem-o-soan`, `kiem-chong-cat` (thiếu gói playwright). Lượt check đầy đủ phải chạy được ba tệp này.

## K19
| Mã | Trả lời | Phép kiểm |
|---|---|---|
| A4 | Thay PA cùng loại không sinh trùng, không bị gộp: PA cũ khép, PA mới chạy | 94-4 |
| E5, G3 | Hoàn tác Thay PA trả Case về đúng như cũ | 94-4 |
| F3 | Đề xuất đổi sang chính nó: web mờ, máy chủ 400 | 94-5, 94-7, 94-8 |
| C3, H1 | Phân tích: hai loại hai dòng, số mở ra đúng | KP-4b |
| I1 | Không migrate; dòng cấu hình đã lưu không đổi | 94-6 |
| D4 | 1440: dãy bảy loại xuống hai dòng, không tràn. Chưa chụp 1280 | ảnh 2, 3, 4 |

## Điều chưa chắc
- PA GV tự tạo từ bản lên 02/01 lúc ô còn ghi "Kèm 1-1 với GV" sẽ hiện "Học Tutor".
- PA quy chế tạo trong khoảng đó đã lưu Nội dung "Kèm 1-1 · đến …". Tên việc hiện "Tutor", nhưng chữ Nội dung trong Case vẫn như đã lưu (không migrate).

## Để bấm thử cuối
- GV: Thêm PA "Kèm 1-1 với GV", ghi kết quả có số buổi và người dạy, rồi Thay PA sang "Học Tutor", Hoàn tác.
- GV: PA quy chế Học Tutor › Điều chỉnh › Thay PA: ô Học Tutor mờ; chọn Kèm 1-1 với GV, gửi Head. Head mở Chờ duyệt thấy đúng tên.
- Quản trị › Case & SOS › Phương án: đổi tên, ẩn "Kèm 1-1 với GV", Hoàn tác.
- Case nhiều HV và form Xác nhận PA ở 1280: bảy ô không tràn.
