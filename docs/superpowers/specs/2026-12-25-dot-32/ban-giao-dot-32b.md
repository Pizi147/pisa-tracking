# Bàn giao · Đợt 32b: người viết Báo cáo PH theo cột, theo HV (N459, N463 ③)

Nhánh `claude/dot-32b-nguoi-viet-bc`. Có migrate. Khung `thiet-ke/v73/`; khớp / khác ở `khop-khac-32b.md`.

## Đã làm
- **Luật một ô:** đổi riêng HV → đổi của cột → luật N359 / N368 / N388. Một hàm `nguoiVietO` ở `shared/domain/baoCaoPh.ts`; quyền viết, Công việc, Theo dõi, Phân tích GV, xuất tệp đều hỏi hàm này.
- **Dữ liệu:** bảng `bao_cao_ph_nguoi`; `migrate/prDot32b.ts` chuyển ghi đè `bc_ph` cũ sang từng cột, khép ghi đè cũ, giữ lịch sử, không gửi tin, chạy lại không đổi gì.
- **Máy chủ:** `classes/nguoiVietBc.ts`: danh sách chọn, đổi, về mặc định, Hoàn tác, 409 khi người khác vừa đổi. Người đổi được: Head, GĐCN, Admin chi nhánh, Quản trị.
- **Tin ở chuông:** mỗi (người, lớp, đợt) một tin; chưa đọc thì sửa hoặc gỡ, đã đọc thì gửi tin rút việc. Người bấm không nhận tin của mình.
- **Giao diện:** `NguoiVietBc.tsx` dùng ở đầu cột và trong panel viết.
- **Phép kiểm:** `prDot32b.tests.ts`, D32b-1 đến D32b-14.

## Lệnh so người viết trước / sau migrate (PTA chạy trên bản chép)
```bash
npm run build:server
node scripts/so-nguoi-viet-bc.mjs <tệp .sqlite CHƯA migrate>
```
Tệp gốc chỉ đọc, lệnh tự chép ra thư mục tạm. Thoát 0: khớp, hoặc chỉ lệch ở cột có hai GV ([XM] 1, liệt kê riêng). Thoát 1: lệch khác. Thoát 2: tệp sai hoặc đã migrate.
Mới thử trên dữ liệu mẫu thêm 3 ghi đè cũ: 677 cột, 3629 ô, khớp hết. CHƯA chạy trên `mig.sqlite`.

## [XM]
1. Hai GV cùng một cột, trước đây chỉ một người được thay: sau migrate người thay giữ cả cột (kế hoạch mục 6), GV kia thôi giữ. Hai người đều đã được thay: lần giao sau thắng.
2. Ghi đè cũ mà người được giao đã nghỉ việc: khép lại, cột về theo luật.
3. Tên GV in trên tệp xuất giữ như cũ, theo luật, không theo người viết mới. Có đổi không?
4. Nút trong đầu cột trái luật "không điều khiển trong tiêu đề bảng" (K4); làm theo khung đã duyệt.
5. Màn thấp: khi tìm "Người khác…", hộp nằm cạnh trái tên, không ngay dưới.
6. Bản tiếng Anh: tab "Báo cáo tháng/tuần" và cột "Chung" chưa dịch, có từ trước.

## Để bấm thử cuối
1. Head: tab Báo cáo tháng/tuần của lớp Fast Track, bấm tên ở cột L, chọn GV khác. Chỉ cột L đổi; bấm Hoàn tác thì về như cũ.
2. GV mới: chuông có "Việc mới · Báo cáo PH L · …", bấm ra đúng dòng việc; viết được cột L. GV cũ: chuông có "Việc chuyển sang …", cột L chỉ xem.
3. Head: mở một ô W1, đổi "Người viết cho" HV đó. Tên người mới hiện dưới dấu của HV; HV khác không đổi.
4. Head: đổi liền ba cột cho cùng một GV. GV đó chỉ có một tin, ghi đủ ba cột.
5. Head: gõ dở nhận xét rồi đổi người. Chữ còn nguyên.
6. Head: đổi người ở dòng Công việc. Hộp ghi đúng các cột sẽ đổi.
7. Hai Head mở cùng một hộp, cùng đổi: người sau thấy câu báo vừa có người đổi.
8. Admin chi nhánh: Theo dõi Báo cáo PH, mở lớp, đổi người, quay lại: danh sách ghi tên mới.
