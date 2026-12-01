# VH3 · Rà workflow Vận hành — PR A (dải hồ sơ HV · Huỷ quyết định · Bước tiếp HV Lưu trữ)

Bảng rà đủ 12 dòng: ghi chú PTA `vh3-ra-workflow-van-hanh.md`. PR này: #1 (câu chỉ đường — luật Lưu trữ 26/11 GIỮ, PTA chốt), #3, #4, #6, #7. Không đổi bố cục.

| # | Trước | Sau | Nguồn |
|---|---|---|---|
| 1 | Kết thúc / Tạm dừng → HV Lưu trữ → panel Bước tiếp chỉ "Đã chọn: …"; lỗi Hoàn tác bảo bấm "Đổi" không có | dòng "HV đang ở Lưu trữ — học lại: Quay lại học ở hồ sơ HV ›"; câu lỗi nêu cả hai đường | PTA 02/12 (luật cứng "luôn có đường sửa sai") |
| 3 | CX thấy "Huỷ quyết định" của lệnh cuối khoá Head ra → bấm 403 | nút theo `quyenLenh` (cùng điều kiện máy chủ) | lenhChuyen.ts `huyLenh` |
| 4 | Hộp Huỷ quyết định khoá tới khi gõ lý do | bấm được ngay; nhãn "Lý do huỷ (không bắt buộc)"; vẫn Hoàn tác | G4-08 chủ SP 11/11 |
| 6 | Head chỉ có nút "Bàn giao" ở dải hồ sơ HV khi đã quá hạn GVCN | có mọi lúc (làm thay) | N64 chủ SP 22/11, `quyenBanGiao` |
| 7 | Nút "Bàn giao môn" của GVBM mất khi GVCN xác nhận — đúng lúc việc GVBM bắt đầu | còn tới khi môn đã ghi / cùng GV | N78 · N80 |

Ảnh: `docs/anh/vh3-dai-ho-so/` (head-ban-giao, huy-khong-ly-do, buoc-tiep-luu-tru — 1440).

Thao tác: chỉ thêm đường (không bỏ thao tác nào).

Tốc độ + compute: không thêm câu (`cungGvTuPhanCong` dùng dữ liệu đã đọc; `quyenLenh` đọc quyền trong bộ nhớ + `coTheChotLoTrinh` chỉ khi lệnh cuối khoá của người khác).
