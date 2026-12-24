# Bàn giao · Hạng mục công việc hai tầng (N427)

Viết 24/12/2026. Nhánh `claude/hang-muc`, năm commit code (việc 1 đến 4, chỉnh cột) cộng tệp này. Kế hoạch: `ke-hoach.md` cùng thư mục. Khớp khung: `khop-khac.md`. Số PR, sha, kết quả check nằm ở mô tả PR. **Chờ chủ SP duyệt ảnh, chưa gộp.**

## Đã làm

| Việc | Kết quả |
|---|---|
| 1 | Việc giao tay nằm ở đúng mục nhỏ; bỏ mục "Việc được giao"; bốn hạng mục lớn kia có thêm "Khác" |
| 2 | Giao việc và Sửa công việc dùng chung hộp hai cột; lịch sử một dòng "Đổi hạng mục: A → B" |
| 3 | Nút và hộp "Hạng mục…" ở Vận hành; mọi câu báo của máy chủ dùng chữ "hạng mục" |
| 4 | Quản trị › Hạng mục: thêm, đổi tên, ▲▼, ẩn, hiện, nhật ký; Quản lý chỉ xem |

Không cột mới, không migrate, không sửa dữ liệu cũ.

## Số đo

- 36 tài khoản trên dữ liệu mẫu, bản cũ và bản mới: 0 con số khác nhau ở tab Công việc, Tổng quan, hồ sơ GV, chuông.
- Có việc ở mục tự thêm của Ý thức: số chuyển từ Vận hành sang Ý thức & phối hợp, tổng không đổi. Đây là chủ đích của Việc 1.
- `/my-work`: số câu trước và sau bằng nhau ở mọi vai (GVCN 51 / 51, đúng trần). Bảng đủ vai ở mô tả PR.

## Sửa kèm

- Hộp "Nhóm…" cũ luôn ghi "0 việc". Nay ghi số việc giao tay đang mở.
- ▲▼ bỏ qua mục đã ẩn. Trước đây có lúc bấm mà thứ tự nhìn thấy không đổi.
- Trùng tên so cả chữ có dấu và cả tên mục có sẵn.

## Chỗ tự quyết, cần PTA hoặc chủ SP nhìn

- Số ở bảng Quản trị canh phải theo khung v69; bảng chung của app căn giữa.
- Mục tự thêm luôn đứng sau bốn mục khởi đầu; ▲▼ không cho hai lớp đổi chỗ.
- Số "Việc giao tay" ở tab Quản trị tính theo phạm vi người xem: Head chỉ thấy việc của chi nhánh mình, và không thấy mục riêng của chi nhánh khác.
- `prCvM1`, `prCvChung`, `prHangMuc`, `prDot25d`, `prCvTab` có ca đổi theo luật mới, giữ mã, ghi lý do N427 tại chỗ.

## Để bấm thử cuối

| Vai | Bấm | Phải thấy |
|---|---|---|
| Quản trị | Giao việc: chip hạng mục, Ý thức & phối hợp, rồi Khác | Chip ghi "Ý thức & phối hợp · Khác"; người nhận thấy việc ở tab đó |
| Quản trị | Sửa công việc: đổi sang Giáo trình, xem lịch sử | Một dòng "Đổi hạng mục: … → Vận hành · Giáo trình" |
| Quản trị | Hạng mục: thêm một mục cho Case & phương án, Hoàn tác | Mục vừa thêm về dưới Khác, chữ mờ; Nhật ký có hai dòng |
| Quản trị (hai cửa sổ) | Cùng đổi tên một mục | Người sau thấy "vừa được người khác sửa", chữ đang gõ còn nguyên |
| Quản trị | Ẩn một mục đang có việc | Việc cũ vẫn ở mục đó; hộp chọn không còn mục này |
| Head, CX | Công việc › Vận hành: nút "Hạng mục…", thêm mục chi nhánh | Mục dùng được ngay ở chi nhánh; mục dùng chung không có nút |
| Head | Cấu hình hệ thống › Hạng mục | Chỉ xem, không nút |
| GV | Công việc › Vận hành, Ý thức; Lưu trữ › Công việc | Việc ở đúng mục nhỏ; số ở tab bằng số dòng |
| Mọi vai | Hộp chọn bằng bàn phím: Tab, Enter, Esc | Tới được mọi mục; Esc đóng và về lại chip |

## PTA thử trên bản chép

1. So tổng số việc trước và sau theo từng người: tab Công việc, Tổng quan, hồ sơ GV, chuông. Phải bằng nhau. Riêng việc ở mục tự thêm của Ý thức, Hồ sơ, Chấm bài, Case rời Vận hành về đúng tab.
2. Xem `task_groups` có mục tự thêm nào `thu_tu` nhỏ hơn bốn mục khởi đầu không. Có thì thứ tự hiện ra theo `thu_tu`, và ▲▼ không đưa mục đó qua được mục khởi đầu.
3. Xem có hai mục trùng tên trong cùng hạng mục lớn không (cũ chỉ so trong cùng `hang_muc`). Mục cũ vẫn chạy; đổi tên hay thêm mới thì bị chặn trùng.
4. Đo lại `/my-work` của GVCN nhiều việc nhất.

## Chưa làm, để sau

- Bố cục phần B (cùng `DanhSachViec.tsx`) làm sau, đúng như lời giao.
- Hai dòng việc bấm bằng `div` (`DanhSachViec.tsx`) và ký tự "⚠" ở hộp Hạng mục: máy kiểm báo, có từ trước, không đụng.
- Plugin `thiet-ke`: tệp khởi chạy impeccable xuống dòng kiểu Windows, nên `kiem.mjs` trên Linux báo "KHÔNG KIỂM ĐƯỢC". Lượt này chạy từ bản chép đã đổi xuống dòng.
