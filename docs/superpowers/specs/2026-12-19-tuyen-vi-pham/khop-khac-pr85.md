# Khớp / khác · PR-85: nhãn trạng thái (N292), danh sách việc một kiểu dòng (N307), hạn chỉ bằng màu (N308)

Nguồn: `ke-hoach-pr85.md`. Luật: N292, N295 ⑭, N298 ⑦, N305 ⑤, N307, N308, N310 · K4, K6, K8, K9, K11, K15, K18. Mockup: `thiet-ke/v45/danh-sach-viec-*.html`. Không migrate.

## Thao tác TRƯỚC → SAU

| Chỗ | TRƯỚC | SAU | Phép kiểm |
|---|---|---|---|
| Danh sách Công việc | Nhiều kiểu dòng (chấm báo cáo, `.td-A`, dòng riêng theo loại) | Một kiểu dòng Lớp · HV · Việc · (Phụ trách) · Hạn, một tiêu đề cột dính đầu | prNhanTrangThai ① |
| Đang theo dõi | Không tiêu đề cột | Cùng kiểu dòng + tiêu đề cột có "Phụ trách"; khung hẹp ẩn tiêu đề như Công việc | ảnh |
| Một lần xử lý vi phạm sinh nhiều việc | Mỗi việc một dòng | Một dòng tuyến (N298 ⑦); hai lần = hai dòng | prNhanTrangThai ③ |
| Dòng theo dõi báo cáo | "0 / 1 lớp đủ" + vạch | "Thiếu n / N lớp" + mã lớp (quá ba mã thì "+n") | prNhanTrangThai ② |
| Nút trạng thái việc | Vòng / nút riêng mỗi panel | Một thành phần `TrangThaiViec`: "Chưa hoàn thành" / "Hoàn thành" (+ "· n nội dung"); bấm vẫn đổi, vẫn Hoàn tác | prNhanTrangThai ⑤, kiem-khuon-panel |
| Hạn | ⚠, vòng tròn, "còn / quá n ngày" | Chỉ ngày tô màu (đỏ quá hạn, vàng sắp tới); chữ ẩn "quá hạn" / "sắp tới hạn" cho trình đọc màn | prNhanTrangThai ④, thanhPhanChung B27 |
| Sửa điểm (chấm điểm) | "còn n ngày sửa" | "Sửa được tới {dd/mm/yy}" | chamDiem |
| Bảng Vận hành | "quá n ngày" | Ngày tô màu; chưa tới hạn ghi "Chưa tới hạn" | prNhanTrangThai ④ |
| Trả lại vi phạm | "Chờ GV sửa" | "Chờ GVCN sửa" khi người sửa là GVCN của HV, còn lại "Chờ GV sửa" (N295 ⑭) | prNhanTrangThai ⑥ |
| Hộp chờ duyệt, thẻ đã xử lý | Không biết kết quả | "Đã duyệt" / "Đã từ chối" + người, ngày (N305 ⑤) | prDuyet |
| Đai chuyển lớp "Sắp nhận" | "Sắp nhận n HV" | ≤ 3 HV: ghi tên, bấm mở hồ sơ (người có quyền) | ảnh |
| Bảng Ý thức của lớp | "đã / chưa báo PH" | GIỮ (N310); chỉ bỏ "○" trước "Chờ GVCN quyết", ngày tô màu | ClassYThucCard |
| Mọi thao tác cũ | — | GIỮ: mở panel, Hoàn thành / Hoàn tác, sửa hạn (N298 ⑧), "n HV ▾", Xem thêm, Lưu trữ ›, lọc, tìm, + Task, + Giao việc, Đang theo dõi | kiem-hop-neo, bấm màn |

## Khung → thành phần → ảnh (K12)

| Khung | Thành phần | Ảnh (scratchpad `anh85`) | |
|---|---|---|---|
| v45 dòng rộng | `DanhSachViec`, `.cvA`, `.cv-cot-dau` | `1440-*-can-lam`, `1440-head-theo-doi` | KHỚP |
| v45 sáng hẹp (cạnh panel) | `.cvA` < 720 px hai tầng | `1440-*-can-lam-panel`, `*-theo-doi-panel` | KHỚP |
| v45 ⚠ + vòng ở cột hạn | — | — | BỎ (N308 mới hơn mockup) |
| ① BangHoSoLop | ngày không chip, ⋯ không khung | `*-lop` | KHỚP |
| ③ PanelTheoDoiBc | "Thiếu n / N lớp" | — | KHỚP |
| ④ ChuyenLopPanel | bỏ câu bàn giao lặp | — | KHỚP |
| ⑤ Mô tả HV bỏ phần lặp đầu panel | `MoTaEmBaoPh` (`boLap`), `moTaLapDauPanel` | `1440-tvv-khung5-nhom-chuyen-lop`, `cap-khung5-mo-ta` | KHỚP — BỎ tên đầu ô, câu "HV chuyển A → B.", dòng "Lớp mới" khi đầu panel nhóm ghi "Chuyển lớp · A → B"; GIỮ: SOS / Test (kết quả, lượt), "đạt Final" không có dòng Thực trạng, nhóm nhiều lớp cũ / trộn nguồn (prNhanTrangThai K5) |
| ⑥ KetLuanKhoa | bốn ô có nhãn | — | KHỚP |

## Ảnh cặp mockup | web (1440, tối; scratchpad `anh85`)
- `cap-v45-1-truoc-sau` (v45 khung 1 ↔ GVCN Cần làm), `cap-v45-3-rong` (v45 khung 3 ↔ Head Cần làm), `cap-khung5-mo-ta` (unslop 20/12 khung 5 ↔ panel nhóm Chuyển lớp).
- Bản sáng (`danh-sach-viec-2-sang-hep`): BỎ (PTA 21/12).
