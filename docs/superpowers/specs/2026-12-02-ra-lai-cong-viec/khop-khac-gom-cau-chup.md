# Gom câu SQL lần lưu có chụp Hoàn tác (việc 3 sau đêm 03/12 — nợ #2593)

Không đổi giao diện, không đổi luật, không mất thao tác. Hoàn tác trả y nguyên (HT-3c so cả DB trước / sau).

Cách gom (server/src/platform/ghiDao.ts):
- `chupQuanh` (mới, dùng chung cho `chayCoChup` và `chuyenNgayCoHoanTac`): rowid "trước" / "sau" của mọi nhóm `them` / `ca` đọc GỘP — MỘT câu UNION ALL mỗi lần
  (trước: hai câu mỗi nhóm, ~30 nhóm); nhóm `ca` lấy rowid "trước" từ lần đọc nguyên dòng đã có (không đọc lại).
- `chotBo`: bỏ dòng sửa không đổi + chụp "sau" trong MỘT lần đọc mỗi mục (trước: `boKhongDoi` đọc rồi `chot` đọc lại). Chỉ dùng ở nơi lưu ngay sau đó
  (`chayCoChup`, `chuyenNgayCoHoanTac`); nơi khác giữ `boKhongDoi` + `chot` như cũ.

Số đo (câu SQL một lời gọi, cùng dữ liệu phép kiểm):

| Đường | Trước | Sau |
|---|---|---|
| Lộ trình mới · Lớp khác · Ngay (M13-6) | 227 | 167 — trần 260 → 185 |
| Chuyển lớp ngay có chụp (CLSS-6) | 194 câu · 527 dòng | 136 câu · 472 dòng |
| Chốt cả lớp Cuối khoá "Ngay hôm nay" (prCuoiKhoa) | 224 · 227 | 168 · 169 |
| Hoàn tác (đọc + đảo) | không đổi | không đổi |

Đường dùng `chayCoChup` khác (xếp lịch lô `xepCoHoanTac`, Kỳ vọng `voiHoanTacKyVong`, Học tiếp đổi lớp) cũng bớt câu theo cùng cách.

Logic máy chủ (chống mất dữ liệu — bản chụp Hoàn tác) → PTA `/code-review high`.
