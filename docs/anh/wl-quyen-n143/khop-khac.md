# N143 — Lưu trữ cho TVV / CX · Chọn nhiều + Chuyển lớp + Tạm dừng / Kết thúc cho Admin chi nhánh (F11, F12)

Nguồn: đề bài rà soát 06/12 (F11, F12, Q05) · `plan.md` N143 · PTA Plan chốt kiểu (B) · **chủ SP chốt 06/12: "Có, cho Admin"** — Admin vận hành
Tạm dừng / Kết thúc HV hàng loạt trong chi nhánh mình, cả lớp FT lẫn lớp thường. **Chủ SP 07/12:** lớp đích chi nhánh khác được (gợi ý cùng chi nhánh trước,
chi nhánh khác sau — mọi vai); Admin được Huỷ chuyển lớp, không được Xoá HV.

Không đổi bố cục: thêm / bớt nút theo mẫu sẵn có (link "Lưu trữ ›", nút "Chọn nhiều", thanh chọn nhiều, mục ⋯ dòng) — không cần mockup (plan.md 1.3b).
Ảnh `truoc-*.png` / `sau-*.png`: cả màn, 1440 tối + 375 sáng (đường dẫn ở mục Truy vết).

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
| Nút "Chọn nhiều" | GVCN · TVV | không | GIỮ không |
| Nút "Chọn nhiều" (lớp FT) | CX | không | có, CHỈ "Chuyển lớp…" (CX có `class.edit`, đã có Chuyển lớp ở ⋯ dòng); không Tạm dừng / Huỷ chuyển lớp hàng loạt (máy chủ `hangLoat` chặn — WIP cũ hiện Huỷ chuyển lớp cho CX là sai) |
| Thanh chọn nhiều › "Chuyển lớp…" (lớp FT) | Admin | — | có; ô lớp đích: chi nhánh mình trước, chi nhánh khác sau |
| Thanh chọn nhiều › "Tạm dừng / Kết thúc học" | Admin | — | có (FT + thường), hộp xem trước + Hoàn tác như Head |
| Thanh chọn nhiều › "Huỷ chuyển lớp" | Admin | — | có (chủ SP 07/12) |
| Thanh chọn nhiều › "Xoá" | Admin | — | KHÔNG (giữ `cycle.edit`, chủ SP 07/12) |
| ⋯ dòng HV › "Chuyển lớp…" | Admin | không | có (em đang học) |
| ⋯ dòng HV / ⋯ hồ sơ HV › "Tạm dừng / Kết thúc học" | Admin | không | có |
| ⋯ hồ sơ HV đang Tạm dừng › "Kết thúc học" | Admin | không | có (`profile.ts` `lopHocP7`, khớp máy chủ) |
| ⋯ › "Quay lại học" | Admin | không | GIỮ không |
| Huỷ quyết định chuyển lớp một em | Admin | không | ⋯ dòng › "Chuyển lớp…" → panel có sẵn nút "Huỷ quyết định" (không thêm mục ⋯ riêng) |
| ⋯ / mọi thao tác khác | mọi vai | — | GIỮ (không mất thao tác nào) |

## Truy vết

| Ý đề bài | Thành phần | Ảnh |
|---|---|---|
| F11 TVV / CX thấy Lưu trữ | `StudentsPage.tsx` `lkLuuTru` bỏ điều kiện `!laVai` | sau-hvl-menu-tvv-*, sau-hvl-menu-cx-* |
| F12 Chọn nhiều tách khỏi quyền lộ trình | `TabHocVienLop.tsx`: `coTheChon = coHangLoat ∥ coChuyen`, mỗi việc cờ riêng | sau-lop-ft-chon-{admin,head,cx}-* (trước: truoc-lop-ft-chon-*) |
| Admin chuyển lớp trong chi nhánh | `duocChuyenLop` ở `raLenh` / `suaLenh` / `huyLenh` / `quyenLenh` / route transfer / `xemChuyenLop` / `lopDichChoChuyen`; ⋯ dòng qua `mucQuanLyDong` (`chuyenLop?`) | sau-lop-ft-menu-admin-*, sau-lop-thuong-menu-admin-*, sau-panel-chuyen-admin-1440 |
| Admin Tạm dừng / Kết thúc (chủ SP chốt 06/12) | `students.ts`, `hangLoat.ts`, cờ `coTheTamDung` (`classes.ts`, `hocVienLop.ts`), `lopHocCua`, `lopHocP7`, `mucQuanLyDong` (`tamDung?`) | sau-lop-*-menu-admin-*, sau-panel-tamdung-admin-1440 |

Ảnh (không commit): `C:/Users/Admin/AppData/Local/Temp/claude/s/682644787344/scratchpad/anh/{truoc,sau}/` — tên `<truoc|sau>-<màn>-<vai>-<1440|375>.png`,
5 vai (admin, head, gvcn, tvv, cx) × 4 màn (⋯ dòng lớp FT, ⋯ dòng lớp thường, Học viên & Lớp, Chọn nhiều lớp FT) × 2 cỡ; 1440 tối, 375 sáng.
Bấm thử (Playwright tự viết, DB demo): Head / GVCN / TVV không đổi mục nào; Admin + Chuyển lớp…, Tạm dừng / Kết thúc học, Chọn nhiều; CX + Chọn nhiều (Chuyển lớp…).
0 lỗi API / console, phông Be Vietnam Pro nạp, không cuộn ngang ở 375. Panel Chuyển lớp + hộp Tạm dừng của Admin mở được.

## Kiểm (máy chủ)

`prAdminChuyenLop.tests.ts` ADCL-1…11 (ADCL-3 gọi thật `POST /students/:id/transfer`; ADCL-8: ⋯ dòng Admin qua `mucQuanLyDong` có Chuyển lớp + Tạm dừng / Kết thúc, không Quay lại học / Xoá; ADCL-9…11 rà PTA: Hoàn tác chuyển ngay, Admin chi nhánh khác 403, CX) ·
`prOv10b.tests.ts` OV10b-14 thêm `chuyenLop` / `tamDung`.

## Quyết định của session (báo PTA)

- (a) Huỷ chuyển lớp MỘT em: qua panel Chuyển lớp có sẵn ("Huỷ quyết định") — không thêm mục ⋯.
- (b) Thanh Chọn nhiều: "Tạm dừng / Kết thúc" + "Huỷ chuyển lớp" theo `coTheTamDung` (= luật máy chủ `hangLoat`); "Xoá" theo `canSuaLoTrinh`.
- (c) Hồ sơ em tạm dừng: Admin có "Kết thúc học" (`lopHocP7`).
- (d) `DanhSachHvLop.tsx` (đường "theo vai" TVV / CX) KHÔNG sửa: Admin không đi đường đó; sửa sẽ lan quyền sang CX.
- (e) Rà PTA: Admin Hoàn tác chuyển ngay MỘT em (toast panel Chuyển lớp) = `duocChuyenLop` ở lớp nguồn — trước đó đòi `class.edit` nên Admin nhận 403; Hoàn tác chốt cả lớp giữ `class.edit` + `coTheChotLoTrinh`.
- (f) CX: Chọn nhiều Tạm dừng / Kết thúc 403 (cờ `coTheTamDung` tắt). Tạm dừng / Kết thúc MỘT em ở hồ sơ CX VẪN làm được — luật cũ OV8b (TVV, chủ SP 13/10) + N52 (CX như TVV), không đổi trong PR này.
- Thấy ngoài phạm vi: panel Chuyển lớp còn ⓘ ở đầu (`KhungPanel`) — trái L15 (#2751); để PR dọn L15.

## Ghi chú

- Admin lớp thường có Chọn nhiều (chủ SP chốt 06/12) — bỏ [XM] cũ.
- Giả định: Hoàn tác Tạm dừng / Kết thúc (toast 10 s, hàng loạt) đi cùng quyền làm việc đó (luật "không khoá cứng").
