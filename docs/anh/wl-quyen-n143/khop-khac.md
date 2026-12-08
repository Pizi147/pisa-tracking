# N143 — Lưu trữ cho TVV / CX · Chọn nhiều + Chuyển lớp + Tạm dừng / Kết thúc cho Admin chi nhánh (F11, F12)

Nguồn: đề bài rà soát 06/12 (F11, F12, Q05) · `plan.md` N143 · PTA Plan chốt kiểu (B) · **chủ SP chốt 06/12: "Có, cho Admin"** — Admin vận hành
Tạm dừng / Kết thúc HV hàng loạt trong chi nhánh mình, cả lớp FT lẫn lớp thường. **Chủ SP 07/12:** lớp đích chi nhánh khác được (gợi ý cùng chi nhánh trước,
chi nhánh khác sau — mọi vai); Admin được Huỷ chuyển lớp, không được Xoá HV.

Không đổi bố cục: thêm / bớt nút theo mẫu sẵn có (link "Lưu trữ ›", nút "Chọn nhiều", thanh chọn nhiều, mục ⋯ dòng) — không cần mockup (plan.md 1.3b).
Ảnh `sau-*.png`: cả màn, 1440 + 375 tối.

## Quyền (máy chủ — một nơi mỗi việc)

| Việc | Ai được | Hàm |
|---|---|---|
| Chuyển lớp (ra / sửa / huỷ / khôi phục quyết định; route `/students/:id/transfer`; xem trước; ô lớp đích) | `class.edit` ở lớp nguồn **hoặc Admin phủ chi nhánh lớp nguồn** (HV thuộc chi nhánh Admin); lớp đích mọi chi nhánh, cùng chi nhánh xếp trước | `duocChuyenLop` (`quyenChuyenLop.ts`), `danhSachLopDich` ORDER BY |
| Chốt lộ trình / Cuối khoá / quyền Head ở bàn giao | như cũ (`coTheChotLoTrinh`, `coTheRaLenh`) — Admin KHÔNG | — |
| Tạm dừng / Kết thúc học + Hoàn tác hai việc đó (một em + hàng loạt) | như cũ **+ Admin phủ chi nhánh của em** | `setStudentStatus` (trừ `active`), `ketThucSangTamDung`, `hoanTacTamDung`, `hoanTacKetThuc`, `hangLoat.ts` `coQuyenViec` |
| Quay lại học | như cũ — Admin KHÔNG | `setStudentStatus(active)` |
| Huỷ chuyển lớp + Khôi phục (hàng loạt) | như cũ **+ Admin phủ chi nhánh của em** (trừ quyết định Head chốt lộ trình — `khoaLenhNguoiKhac`) | `hangLoat.ts` `VIEC_ADMIN`, `quyenLenh` |
| Xoá · Lưu trữ · Học lại (hàng loạt) | như cũ (`cycle.edit`) | `coQuyenViec` |
| Lưu trữ (trang) | mọi vai xem HV; danh sách lọc theo quyền xem | `luuTru.ts` (không đổi) |

Không cấp `cycle.edit` / `class.edit` / `student.edit` cho Admin. Quản trị hệ thống giữ quyền tối đa (Q05).

## Thao tác TRƯỚC → SAU

| Thao tác | Vai | Trước | Sau |
|---|---|---|---|
| Link "Lưu trữ ›" đầu trang Học viên & Lớp | TVV · CX | ẩn (theo tên vai) | hiện; trang Lưu trữ lọc theo quyền xem |
| Link "Lưu trữ ›" | GVCN · Admin · Head · QT | hiện | GIỮ |
| Nút "Chọn nhiều" (tab Học viên của lớp) | Admin chi nhánh | không có | có (lớp FT + lớp thường) |
| Nút "Chọn nhiều" | Head · QT | có | GIỮ |
| Nút "Chọn nhiều" | GVCN · TVV · CX | không | GIỮ không (CX: có ở lớp FT nếu chuyển lớp được — `class.edit`) |
| Thanh chọn nhiều › "Chuyển lớp…" (lớp FT) | Admin | — | có; ô lớp đích: chi nhánh mình trước, chi nhánh khác sau |
| Thanh chọn nhiều › "Tạm dừng / Kết thúc học" | Admin | — | có (FT + thường), hộp xem trước + Hoàn tác như Head |
| Thanh chọn nhiều › "Huỷ chuyển lớp" | Admin | — | có (chủ SP 07/12) |
| Thanh chọn nhiều › "Xoá" | Admin | — | KHÔNG (giữ `cycle.edit`, chủ SP 07/12) |
| ⋯ dòng HV › "Chuyển lớp…" | Admin | không | có (em đang học) |
| ⋯ dòng HV / ⋯ hồ sơ HV › "Tạm dừng / Kết thúc học" | Admin | không | có |
| ⋯ › "Quay lại học" | Admin | không | GIỮ không |
| ⋯ / mọi thao tác khác | mọi vai | — | GIỮ (không mất thao tác nào) |

## Truy vết

| Ý đề bài | Thành phần | Ảnh |
|---|---|---|
| F11 TVV / CX thấy Lưu trữ | `StudentsPage.tsx` `lkLuuTru` bỏ điều kiện `!laVai` | sau-luutru-tvv-*, sau-luutru-cx-* |
| F12 Chọn nhiều tách khỏi quyền lộ trình | `TabHocVienLop.tsx`: `coTheChon = coQuanLy ∥ coChuyen ∥ coTamDung`, mỗi việc cờ riêng | sau-chonnhieu-admin-ft-*, sau-chonnhieu-admin-thuong-* |
| Admin chuyển lớp trong chi nhánh | `duocChuyenLop` ở `raLenh` / `suaLenh` / `huyLenh` / `quyenLenh` / route transfer / `xemChuyenLop` / `lopDichChoChuyen` | sau-chuyenlop-admin-* |
| Admin Tạm dừng / Kết thúc (chủ SP chốt 06/12) | `students.ts`, `hangLoat.ts`, cờ `coTheTamDung` (`classes.ts`), `lopHocCua` | sau-tamdung-admin-* |

## Ghi chú

- Admin lớp thường có Chọn nhiều (chủ SP chốt 06/12) — bỏ [XM] cũ.
- Giả định: Hoàn tác Tạm dừng / Kết thúc (toast 10 s, hàng loạt) đi cùng quyền làm việc đó (luật "không khoá cứng").
