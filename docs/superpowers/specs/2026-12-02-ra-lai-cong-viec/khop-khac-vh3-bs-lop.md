# VH3 · Bổ sung hồ sơ gộp theo lớp (#40, mockup v30 d26)

Ảnh: `docs/anh/vh3-bs-lop/` — `cap-1440.png` (mockup d26 | web TVV), `web-1280.png`, `web-375.png`, `qt-tat-ca-1440.png`.

## Truy vết khung → thành phần → ảnh

| Khung d26 | Thành phần | Kết quả |
|---|---|---|
| Dòng "MB FT 102 · 3 HV · Email · Target" | `viecTvv.ts` gộp theo (người giữ × lớp), khoá `bo-sung-ho-so:{người}:{lớp}`; `viecHocVien.ts` cùng khoá; `DanhSachViec` dòng phụ chỉ tên trường | KHỚP |
| Đầu panel "Bổ sung hồ sơ · 3 HV" + "MB FT 102 · Email · Target" | `StudentManagePanel` chế độ `chiThieu` dùng `dau.dong2` (cỡ chữ + thẳng mép tiêu đề như mọi panel việc) thay `ngCanh` 12 px lệch trái | KHỚP |
| Danh sách HV trái, trường thiếu căn phải | `DsEmBanGiao` thêm `nhanPhai` | KHỚP |
| Phụ trách · Theo dõi · Hạn | khối khung chung (giữ) | KHỚP |
| Chân "Bỏ qua ›" (viền) · "Lưu · HV tiếp ›" | `Bỏ qua ›` đổi `btn-ghost` → `btn` | KHỚP |
| Đầu nhóm "1 việc · 3 HV" | đầu nhóm chung của mọi nhóm Công việc (vùng khung chung) | KHÁC — [XM] để PR khung chung |
| — | "+ Thêm mô tả", "Việc con", "Thông tin khác", nút "Đóng" | GIỮ (tính năng V4 / khung chung) |

## Thao tác trước → sau

| Trước | Sau |
|---|---|
| Một dòng mỗi người giữ, gộp HV nhiều lớp ("n lớp") | Một dòng mỗi (người giữ × lớp) |
| Dòng phụ "Email 2 · Target 1" | "Email · Target" (số HV ở cột HV) |
| Mở panel, sửa, Lưu · HV tiếp, Bỏ qua | Giữ nguyên |

Không mất thao tác nào.

## Tốc độ + compute

Không thêm câu / request: gộp trên các dòng `SQL_HO_SO_TVV` đã đọc (đổi khoá Map). `tocDo` 93 đạt; 3 mã băm JSON QL / QT đổi có ghi "Trước".
