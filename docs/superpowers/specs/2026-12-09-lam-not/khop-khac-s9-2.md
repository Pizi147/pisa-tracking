# Khớp / khác — S9 PR 2 (`claude/s9-gon-panel`) · gọn panel việc (1440 / 1280)

Ảnh (scratchpad, không commit): `truoc-*` / `sau-*` × `head-chuyen-lop` · `head-panel-chuyen-lop` · `gv-panel-viec-chung` · `gv-panel-thuc-hien` · `gvbm-case-pa` × 1440 / 1280 (cả màn: danh sách + panel).

**Chủ SP duyệt ảnh cặp 09/12: "Đạt"** (qua PTA).

## Thao tác trước → sau
| Chỗ | Trước | Sau |
|---|---|---|
| Panel việc giao tay có HV (vd Chuyển lớp · HV) — dòng Liên quan | "Lớp · tên HV" (tên đã ở tiêu đề) | chỉ phần chưa có ở tiêu đề (lớp; HV khác) |
| Mô tả việc chính Chuyển lớp (máy tạo từ lệnh) — dòng đầu | "**HV** · A → B" | "**A → B**" (HV đã ở tiêu đề) — việc tạo mới; việc cũ giữ chữ đã lưu |
| Nút tiến độ "Đang làm" / "Chưa bắt đầu" (khối Phụ trách) | viên viền mảnh, không nền — trông như nhãn | nền `--surface-2`, viền 1.5 px, rê đổi nền + viền nhấn — dáng nút (cùng `.nut-ht`) |
| Hộp Lọc (danh sách thu hẹp khi panel mở, `role=dialog`) | mở không chuyển focus | mở → focus điều khiển đầu trong hộp; Esc đóng + focus về nút Lọc |
| Lưới dòng Công việc (mọi tab, mọi vai) | cột Lớp 3fr · HV 5fr · Chi tiết 5fr | Lớp 2fr · HV 4fr · Chi tiết 7fr (có cột Phụ trách: 2 · 4 · 6 · 4) — cột mã lớp vừa chữ, Chi tiết rộng thêm (NH9) |
| Dòng việc chính Chuyển lớp (Head, Hồ sơ & lộ trình) — ô Chi tiết | trống | "→ {lớp đích} · từ {tuần}" (mockup v30 b6) — máy chủ MỘT câu gộp cho cả danh sách (`chiTietChuyenLop`, chỉ khi có dòng hạng mục chuyen-lop); việc tay cùng hạng mục không đổi |
| Dòng PA (Case & phương án, GVBM 1280 + cột Lớp của tôi) | "Thêm PA · Case … · Pronun…" | đủ chữ "Thêm PA · Case tự tạo · Pronunciation" |

Không mất thao tác nào.

## Kiểm
- Đo chữ cắt ô dòng việc (`.cvA-ct / -ai / -lop / -pt` và con): 5 vai (Head, GVCN, GV, GĐCN, QT) × 1440 / 1280 × mọi tab × Của tôi / Tất cả → 0 ô cắt.
- Bấm thử Playwright (GV 9 · GVCN 7 · Head 2 · GĐCN 34 · QT 1 × 1440 / 1280): mở panel từ dòng đầu, mở Lọc → focus trong hộp, Esc → focus về Lọc, không lỗi trang → đạt hết.

## KHÁC / không đổi
- Ô Mô tả "viền sáng hơn ô Kết quả": ô Mô tả CHỈ ĐỌC đã là khung mảnh `--line` (tối hơn ô nhập). Chỗ critique thấy sáng là Mô tả người xem SỬA ĐƯỢC (GVCN ở Thực hiện xử lý, Head ở việc mình giao) — dáng ô nhập theo N136 + N97, cùng dáng ô Kết quả. Giữ theo luật; muốn Mô tả đã có chữ dịu hơn ô trống thì là đổi N136 → hỏi chủ SP.
- Tiêu đề panel vẫn có tên HV (đầu panel cần biết việc của ai); danh sách bên trái có tên ở ô HV — còn 2 lần trong cả màn (trước 4).
- Lưới cột đổi tỉ lệ so mockup v30 (`.lg5` 3 · 5 · 5): theo critique NH9 (cột Lớp thừa) + CV-CT-CAT; hình ảnh còn lại giữ.
