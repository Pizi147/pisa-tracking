# Bàn giao 65a · câu 3, 5, 6, 7, 8, 9, 17 (N560)

Nhánh `claude/dot-65a-7788e3`, nền `a2c284677`. Mỗi câu một commit. Chưa chạy `npm run check`, chưa mở PR.

## Cần PTA quyết
1. **Câu 6, thêm một hộp hỏi.** Đổi GV thành "Chưa có": trước đây lưu thẳng; nay nếu GV cũ còn giữ Case thì hộp Lưu phân công mở để nói số Case. Không còn Case thì vẫn lưu thẳng. Đề xuất giữ, vì đây là chỗ duy nhất Head thấy được con số trước khi lưu.
2. **Câu 5, phần chưa phủ.** Việc theo luật khác mà giao cho BPXL (ví dụ Trao đổi với PH) vẫn chỉ hiện khi chọn từng người, không vào "Của BPXL". Đề xuất đếm trên bản chép dữ liệu thật rồi mới quyết có cần thêm không.

## TRƯỚC → SAU
| Câu | TRƯỚC | SAU |
|---|---|---|
| 3 | Xong "Nhận thông tin" thì cả người theo dõi tự động cũng có tin | Chỉ người giao và người tự bấm Theo dõi có tin; người tự làm việc mình giao thì không |
| 5 | "Của BPXL" của Lead BPXL thiếu việc giao tay của đội; tổng lệch với khi chọn từng người | Có đủ việc giao tay; "Tất cả" bằng tổng từng người |
| 6 | Đổi GV thành "Chưa có": không nói Case nào ở lại | Hộp Lưu phân công ghi "9 Case vẫn ở …"; Case vẫn ở GV cũ như luật đang có |
| 7 | "Xin hỗ trợ (từ) Head", "Đã xin Head hỗ trợ", tin "Duyệt xin ý kiến" | Một tên "Xin ý kiến" (Anh: "Ask Head") ở nút, thẻ, tin, lịch sử, câu lỗi, Hướng dẫn. Tin của Head: "Việc mới · Xin ý kiến · …". Khoá dữ liệu giữ nguyên, tin cũ đã gửi giữ chữ cũ |
| 8 | Head từ chối xin Chốt Case: GV gõ lại từ đầu | Khối Chốt Case có dòng "… từ chối: lý do"; bấm Chốt Case có sẵn kết quả, kết luận, điểm đã gửi. Từ lúc gửi mà có kết quả PA, điểm mới hoặc Case đã đổi thì chỉ còn lý do. Ngày chốt mặc định hôm nay |
| 9 | Hai form cùng mở: nút ở chân khung luôn thuộc form mở sau cùng | Nút ở chân theo form vừa bấm, vừa gõ; hai form thì nút ghi "Lưu kết quả"; "Thêm PA" cũng xuống chân; hàng nút của form kia nằm yên trong form, không chồng lên chân |
| 17 | "Bài quá 30 ngày" chỉ ghi tên GV | Head, GĐCN, Quản trị bấm tên là đổi GV lúc thi / GV đang dạy, có Hoàn tác. Vai khác vẫn chỉ thấy tên |

Thao tác cũ: giữ hết, không bỏ nút nào.

## Giữ như cũ, để biết
- Câu 3: việc chính Chuyển lớp tự xong theo N539 ㉑; Đổi GV tự xong vẫn báo người theo dõi; người giao tự tay đóng việc chính thì tin như N478.
- Câu 5: số trên nút "Của BPXL" là số quá hạn; mục "Của …" chỉ hiện quá hạn và sắp đến (luật 22/11). Hai số khớp ở phần quá hạn.
- Câu 6: không đụng `cases/owner.ts`.

## Tệp đã sửa
- 3: `worklist/giaoViec.ts`, `worklist/tuyenChinh.ts`
- 5: `worklist/giaoViec.ts`, `worklist/mywork.ts`
- 6: `classes/phanCongGv.ts`, `shared/domain/phanCongGv.ts`, `HopLuuPhanCong.tsx`, `TeacherAssignPanel.tsx`, `GocPhanCongGv.tsx`
- 7: `cases/cases.ts`, `duyet/yeuCau.ts`, `platform/audit.ts`, `shared/domain/{cases,quyCheCase}.ts`, `shared/huongDan/{gv,ql}.ts`, `DongXinYKien.tsx`, `YeuCauCuaToi.tsx`, bản Anh
- 8: `cases/cases.ts`, `CasePanel.tsx`, `ThaoTacCase.tsx`
- 9: `ui/KhungPanel.tsx`, `CapNhatTuan.tsx`, `ThaoTacCase.tsx`
- 17: `cham/baiQuaHan30.ts`, `shared/domain/thieuDiem.ts`, `PanelQuaHan30.tsx`, `ODoiCham.tsx`, `index.css`

Dễ xung đột khi gộp với phần khác của Đợt 65: `run.ts` (dòng đăng ký ở cuối), `i18n/en.ts` (dòng `EN`), `mywork.ts`, `cases.ts`.

## Phép kiểm
`prDot65a.tests.ts`: 3a, 3b, 5, 6, 7, 8, 9, 17; từng câu đã thấy đỏ trước khi sửa. Sửa chữ mong đợi theo câu 7 ở `panelUx3`, `prDot37d`, `prDot49b`. Các tệp phép kiểm liên quan đều đạt; `tsc` máy chủ và web sạch. Câu 9 kiểm bằng cách đọc mã web, phần chạy thật là bấm trên máy.

Máy kiểm giao diện trên các tệp web đã sửa còn báo: dấu "⚠" làm biểu tượng, viền khi dùng bàn phím, `div` có `onClick`, `autofocus`. Đều là chỗ có từ trước, không sửa trong đợt này.

Tốc độ: không thêm lượt mạng ở `/my-work`, chuông, Tổng quan; trần `tocDoDuong.ts` không đổi. Câu 6 thêm một lời gọi xem trước khi có ô thành "Chưa có".

## K19
| Mã | Trả lời | Phép kiểm |
|---|---|---|
| A4 | Không sinh việc mới; tin "Xin ý kiến" gửi lại không ra tin thứ hai | D49b-5 |
| C3 | "Tất cả" của Lead BPXL bằng tổng từng người | 65a-5 |
| D1 | Tin "Xin ý kiến" mở đúng thẻ như trước | D49b-5 |
| E1, E5 | Đổi người chấm ở "Bài quá 30 ngày" có Hoàn tác, trả đúng người cũ | 65a-17; đã bấm đổi, chưa bấm Hoàn tác trên màn |
| F3 | Đổi người chấm: Head, GĐCN, Quản trị; nội dung bị từ chối: chỉ người chốt được Case | 65a-17, 65a-8 |
| G2 | Case đã đổi từ lúc gửi thì không điền nội dung cũ | 65a-8 |
| H1 | Số Case ở hộp Lưu phân công bằng số Case GV cũ còn giữ | 65a-6 |
| D3, D4 | Gõ form trên, bấm Lưu nháp ở chân: lưu đúng PA đó, màn không nhảy, không cắt nút | Đã bấm, tối: hai form 1440; form PA mới và form kết quả 1280 |

Đã mở trên dữ liệu mẫu, giao diện tối. 1440: Case có dòng Head từ chối, form Chốt Case điền sẵn, hai form kết quả. 1280: PA mới cùng form kết quả, nút "Xin ý kiến", Bài quá 30 ngày, hộp Lưu phân công.

## Để bấm thử cuối
- Lead BPXL: Công việc › "Của BPXL", so số với từng người (chưa mở trên màn).
- GV: gửi Xin ý kiến; Head: chuông, thẻ, Trả lời; GV: dòng "Đã xin ý kiến Head …".
- GV: Head từ chối Chốt Case, gửi lại; và ca đã có kết quả PA mới sau lúc gửi.
- Head: Bài quá 30 ngày, bấm Hoàn tác sau khi đổi; tên GV dài.
- Head: đổi GV thành "Chưa có" rồi Lưu, ở cả Thông tin lớp và góc Phân công GV của Danh sách học sinh.
- GVCN, BPXL xong Nhận thông tin: người giao có một tin.

## Để sau
- Lead BPXL kiêm vai khác: `lamThay` ở nhánh chính của `mywork.ts` dùng người xem đã bỏ vai BPXL, có từ trước.
