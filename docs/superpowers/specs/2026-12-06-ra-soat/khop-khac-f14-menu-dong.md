# F14 — menu ⋯ dòng HV = menu ⋯ hồ sơ HV (N148, đề bài E3, nghiệm thu T18)

Nguồn quy tắc: `mucQuanLyHocVien` (shared/domain/quanLyHocVien.ts) — hồ sơ HV gọi thẳng; dòng HV gọi qua `mucQuanLyDong`
(dựng đầu vào từ cờ quyền LỚP đã có trong bảng, 0 request thêm). Menu dòng = việc hằng ngày (`mucMenuDongHocVien`) │ vạch │ việc quản lý.

## Bảng thao tác TRƯỚC → SAU (⋯ dòng HV, hồ sơ lớp)

| Vai · HV | Trước | Sau | Ghi chú |
|---|---|---|---|
| QL · đang học, FT | Case · Vi phạm · Tình hình · Xác nhận xử lý · Nhập điểm · Ghi KQ thi · Sửa thông tin · Chuyển lớp… | Case · Vi phạm · Tình hình · Xác nhận xử lý · Nhập điểm │ Sửa thông tin · Chuyển lớp… · **Tạm dừng / Kết thúc học** │ **Lịch MT** · **Kết quả thi thật** · **Lịch sử** │ **Xoá học viên** | Ghi KQ thi → "Kết quả thi thật" (cùng panel Sau thi, không lặp) |
| QL · đang học, lớp thường | … · Sửa thông tin · Cuối khoá… · Chuyển lớp… | … │ Sửa thông tin · Chuyển lớp… · **Tạm dừng / Kết thúc học** │ Cuối khoá… · **Lịch sử** │ **Xoá** | thứ tự như hồ sơ |
| GVCN | … · Sửa thông tin · Đề xuất chuyển lớp… | … │ Sửa thông tin · **Tạm dừng / Kết thúc học** │ (FT: **Lịch MT**) · Đề xuất chuyển lớp… · (FT: **Kết quả thi thật**) · **Lịch sử** | |
| GVBM | Case · Vi phạm · Tình hình · Nhập điểm | … │ **Đề xuất sửa thông tin…** | như hồ sơ |
| QL · em đã kết thúc | Quay lại học (HocLaiPanel) | Sửa thông tin · (FT: Lịch MT · Kết quả thi thật) · Quay lại học · Lịch sử · Xoá | Quay lại học = đường `QuayLaiTuMenu` của hồ sơ (cùng endpoint) |
| TVV / CX | + Task Hỏi tình hình · Sửa thông tin · Tạm dừng / Kết thúc · (FT) Kết quả thi thật · Mở hồ sơ | như trước + **Lịch sử** | hồ sơ của vai có Lịch sử |
| Admin | Sửa thông tin · Ghi KQ thi · Mở hồ sơ | Sửa thông tin · (FT) **Kết quả thi thật** · **Lịch sử** · Mở hồ sơ | hồ sơ Admin có Kết quả thi thật (`laAdminCua`) |

Không mất thao tác nào. **Không có ở dòng:** "Bước tiếp…" — chỉ hiện ở hồ sơ khi em ĐÃ chọn bước tiếp (dữ liệu từng em, bảng không có);
dòng có "Ghi KQ thi thật" / "Kết quả thi thật" dẫn tới Chọn bước tiếp. [XM] nếu chủ SP muốn có ở dòng thì máy chủ thêm cờ vào roster.

## Mở tại chỗ
Mục quản lý mở panel của hồ sơ (`SuaThongTinMotEm` → `StudentManagePanel` / `StudentPlanPanel` cho Lịch MT), đọc `/students/:id` khi mở (một GET, chỉ khi bấm).
Chuyển lớp / Đề xuất chuyển lớp / Cuối khoá giữ đường cũ (không GET hồ sơ). Đóng panel: bảng giữ bộ lọc (`?loc=`) và vị trí.

## Tốc độ + compute
0 request, 0 câu thêm khi vẽ bảng; chỉ thêm một GET `/students/:id` khi bấm mục quản lý mới (như Sửa thông tin đã làm).
