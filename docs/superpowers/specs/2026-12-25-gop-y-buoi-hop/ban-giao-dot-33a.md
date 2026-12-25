# Bàn giao · Đợt 33a: sáu việc nhỏ và gỡ quản lý Tutor (N468 ①, N471, N472, N473)

Nhánh `claude/dot-33a-viec-nho-tutor`. **Có migrate.** Kế hoạch: `ke-hoach.md` mục 33a. Phép kiểm: `server/src/tests/prDot33a.tests.ts`, 33A-1 đến 33A-11.

## Đã làm
- **a1 Hồ sơ HV:** bỏ dòng "W3 AUG · 5.5 · Mock Test 2 · -0.5 so với kỳ vọng" dưới biểu đồ. Còn nhận xét, "Mở phiếu Test", "Bài lớp mới nhất"; Overall còn kết quả và lời lần đó.
- **a2 Cần chú ý:** GV dạy lớp của HV thấy việc "Trao đổi với PH" của TVV, mở được panel, chỉ xem. Ghi chú riêng của TVV không có trong dữ liệu gửi cho GV.
- **a3 Trang Test:** máy chủ chọn tuần và phạm vi (`macDinhTest`, `server/src/cham/canCham.ts`). GV chỉ dạy L R W mở ra tuần trước, lớp mình dạy; GV Speaking mở ra tuần này, mọi lớp được chấm; vai khác như cũ. Mặc định cả Fast Track lẫn lớp thường.
- **a4 Tutor:** gỡ menu, trang, API trang, vai Head tutor, hai quyền `tutor.view` và `tutor.manage`. Link `/tutor…` cũ về trang đầu của vai. Giữ ô Người dạy (`/tutors/chon`), loại PA Tutor, bảng `tutors`, buổi đã ghi, nhãn nhật ký.
- **a5 Tên trang:** "Học viên & Lớp" thành "Danh sách học sinh"; nhãn ngắn "Học sinh"; tiếng Anh "Student list". Đường dẫn `/hoc-vien` giữ. Sinh lại sổ tay GV, TVV, HEAD.
- **a6 Form Xử lý:** nút đang chọn ở "Vượt bậc", "Ngoài thang" đọc được chữ. Nút thang bậc và thanh soạn chữ giữ như cũ.

## Migrate (`server/src/migrate/prDot33a.ts`): PTA thử trên bản chép
Trên cloud không có `mig.sqlite`, mới thử trên DB demo:
- Còn tài khoản giữ vai Head tutor: dừng, nêu mã và tên, mọi bảng giữ nguyên.
- Không còn ai giữ: `permissions` 37 → 35, `role_permissions` 170 → 162, vai Head tutor bị xoá, hoặc thành `retired` nếu còn dòng giữ vai đã kết thúc. Bảng khác không đổi. Lần hai không đổi thêm.
- **DB demo cũ** có tài khoản Head tutor (id 25) nên migrate sẽ dừng: đổi vai tài khoản đó, hoặc dựng lại seed.

## [XM]
1. **a2, kế hoạch ghi chưa đúng.** Máy chủ thường trả 0 dòng cho GV, không phải "đã trả đủ". Đã sửa ở máy chủ, thêm 1 câu SQL khi GV mở Hồ sơ HV.
2. **a3, ô "Quá hạn" của GV Speaking.** Mở mặc định mọi lớp nên dải "Của bạn" ghi "Quá hạn 56" (tính mọi lớp), còn nhóm bên dưới ghi "2 lớp · 3 bài" (phần của mình). Trước đây chỉ thấy khi bấm "Mọi lớp". Đề xuất: ô này luôn đếm phần của mình; làm cùng khung v74.
3. **a3, vai kế hoạch không nhắc.** Giữ như cũ cho: tài khoản kiêm vai, GVCN không dạy môn nào, GV dạy S lớp thường nhưng không phải GV Speaking, link có `classId`. Bộ chọn tuần vốn đã gửi mã tuần thật, không phải sửa. Menu Test không có số.
4. **a4, Thùng rác.** Khôi phục tutor và nhận xét cũ nay thuộc Quản trị; Head chỉ khôi phục tutor mình đã xoá. Tìm bằng SĐT đủ số ở ô Người dạy chỉ còn Quản trị.
5. **a4, demo.** Id người dùng demo sau 25 lùi 1. Phép kiểm TD4-a chụp lại 4 băm vì lý do này; `scripts/do-khung.mjs`, `scripts/do-thang-cot.mjs` đã sửa theo. CVM1-7 đổi id theo, số việc từng người không đổi.
6. **a5, chữ còn lại.** Tên nhóm "Học viên & lớp" trong nút "?" là tên nhóm việc nên giữ. Ảnh trong sổ tay còn menu tên cũ, cần chụp lại sau khi lên web. Phép S3 (6) cấm chữ "Học sinh": chừa đúng nhãn ngắn trên thanh menu dưới theo N473.
7. **`DESIGN.md:219` (G11)** còn "Học viên & Lớp" và "Tutor" trong thứ tự menu: chỉ PTA sửa (K15).
8. **Máy kiểm giao diện:** impeccable không chạy được trên cloud, vì tệp khởi động xuống dòng kiểu Windows. Hallmark và 21st chạy được, không thêm lỗi nào so với main.

9. **Phép kiểm cũ đã đổi:** khung, OV15e-3, PR-Z2 (menu và khoá không còn Tutor) · DEPLOY-2g (thêm một bước migrate ở đầu, 91 → 92) · N71 (gọi đúng "Tuần này", vì GV L R W nay mặc định tuần trước) · bỏ phép B2 của SUA-LOI-01 (chỉ soi trang Tutor đã gỡ).

## Để bấm thử cuối
1. GV Chủ nhiệm: mở Hồ sơ HV có TVV đang giữ việc Trao đổi với PH. Cần chú ý có dòng đó, bấm "Xem" mở panel, không có nút ghi kết quả.
2. GV chỉ dạy L R W: bấm Test, ra tuần trước. Bấm "Tuần này" thì ở lại tuần này, tải lại trang vẫn vậy.
3. GV Speaking: bấm Test, ra tuần này, "Mọi lớp" đang chọn. Chuyển "Lớp tôi dạy" được.
4. Từ chuông hoặc một việc chấm, bấm link sang Test: ra đúng lớp, đúng tuần của việc.
5. Head: menu không còn Tutor; gõ `/tutor` ra Tổng quan. Ghi kết quả một PA Tutor, chọn được người dạy là tutor, lưu, Hoàn tác.
6. Quản trị: Đã xoá có tutor cũ thì khôi phục được; tab Quyền & nhật ký không còn Head tutor.
7. GVCN: mở Xử lý, chọn "Vượt bậc" rồi "Ngoài thang", cả sáng và tối: nút đang chọn đọc rõ chữ.
8. Mọi vai: menu, nút Quay lại, tiêu đề tab trình duyệt ghi "Danh sách học sinh"; đổi sang tiếng Anh ghi "Student list".
