# Khớp / khác · PR vh3-chot-lo-trinh — N126 ⑭ Chốt lộ trình

Session `ra-van-hanh-3` (Opus 5.5 · high), 02/12/2026. Mockup: `thiet-ke/v25/anh/chot-lo-trinh-A1-1440-toi-mac-dinh.png` (thân + chân — v30 d19 ghi "Giữ v25") + `thiet-ke/v30` d19 (khối đầu gọn). Bảng lệch: `van-hanh.md` #38 #39 #49 #50. Xếp trên PR Bàn giao (#2545).

## 1. Truy vết khung → thành phần → ảnh

| Khung | Thành phần web | Kết quả |
|---|---|---|
| b6 dòng Chốt lộ trình: Lớp \| n HV, chi tiết trống | `index.css` `.cvA-v` (≤ 719 px khung): cột Lớp 112 px + khe 8 px; `mywork.ts` contextLabel chỉ còn "n HV chờ duyệt đề xuất" | KHỚP ("MB Pre FOU 03 · 4 HV" không dính, bỏ "Chưa chọn") |
| A1 / d19 đầu: "Chốt lộ trình · MB FOU 21 · 1/6 đã chốt · ⓘ ⋯ ✕" | `KhungPanel dau`: dòng phụ CHỈ "a/b HV đã chốt" (bỏ hạn lặp + link); ⋯ "Mở ở trang riêng" (`MenuDong`) | KHỚP |
| A1 lưới: dòng trong dải nhóm — ô Lớp mới / Tuần mờ, nhóm thành một khối | `.ck-g > .ck-g .ck-r :is(.ck-lop, .ck-tuan)` không viền tới khi rê / gõ | KHỚP |
| A1 ngoại lệ dưới tên: vạch màu + chữ nhỏ ("❙ Head cân nhắc") | `oTenEm`: bỏ nền chip | KHỚP |
| A1 chân "Khi chốt: … / ⚠ 1 em chờ chọn lớp · …" | thiếu đầu tiên có ⚠ + màu cảnh báo (vẫn bấm được để lọc) | KHỚP |
| A1 lọc "Chưa chốt · Còn bàn giao", Chọn tất cả, Lưu nháp, Chốt · n HV, thanh Áp | giữ | KHỚP |
| d19 vẽ MỘT ô gộp "Lên FT · MB FT 105" | GIỮ ba ô Bước tiếp · Lớp mới · Tuần (v25) | [XM] — bảng van-hanh #50 khuyến nghị giữ ba ô (đủ thao tác tuần + Ngay hôm nay); chờ PTA |
| Khối đầu Phụ trách / Hạn / Khẩn, "+ Thêm mô tả", Việc con, Nhật ký | khung chung | GIỮ → ra-khung-chung |

## 2. Thao tác trước → sau

| Thao tác | Trước | Sau |
|---|---|---|
| Mở trang riêng (Cuối khoá) | link ở dòng phụ | ⋯ → "Mở ở trang riêng" |
| Chọn lớp / tuần cho HV trong dải | ô viền | ô mờ, rê / bấm hiện viền — cùng ô, cùng thao tác |
| Lọc HV còn thiếu từ chân | link thường | link, cái đầu có ⚠ |
| Còn lại (Áp, Lưu nháp, Chốt, Bàn giao, Mở lớp mới, Huỷ quyết định) | — | không đổi |

Không mất thao tác.

## 3. Máy chủ
Chỉ `mywork.ts`: chữ chi tiết dòng Chốt lộ trình (không đổi số, quyền, câu SQL). **Tốc độ + compute:** không đổi request / câu.

## 4. Kiểm (N126)
① Intent: Head đọc nhóm như một khối, chỉ sửa ngoại lệ; chân nói ngay chỗ còn chặn. impeccable layout / polish theo A1.
② critique ≈ 29/40, không P0 — đã sửa P1 (dòng trái Chốt lộ trình không còn tầng 2 trống: một tầng như d19), P2 ("đang chấm" 13 px mờ). Còn (có từ trước PR): mũi tên ô Bước tiếp là của trình duyệt, khác ô Lớp mới. Audit: ⚠ aria-hidden, nút thiếu aria-pressed, ô mờ hiện khung khi focus, 375 không tràn. `impeccable detect`: chỉ báo viền trái nhóm (đúng mockup).
③ Playwright tự viết (`bam-chot.mjs`, scratchpad) — 14/14 ĐẠT: Head + Quản trị (dòng trái tách, không "Chưa chọn", panel thật, dòng phụ gọn, ⋯ có "Mở ở trang riêng", chân ⚠, giữ Lưu nháp / Chốt, ô Bước tiếp chọn được) · GVCN (không có việc Chốt lộ trình).
④ Ảnh: `docs/anh/vh3-chot-lo-trinh/`.
