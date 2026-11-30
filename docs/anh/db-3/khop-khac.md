# ĐB-3 · Đồng bộ ngoài Công việc — Lịch Test + Chờ duyệt

Kiểm kê: `docs/superpowers/plans/2026-12-02-dong-bo-ngoai-cong-viec.md` (#3 lưới điểm, #6 khối Tuyến). Mockup: `thiet-ke/v30/cong-viec.html` d2 (`.hoi-o`), c4 (Chờ duyệt "giữ v24").
N115: không đổi bố cục trang — chỉ phần làm việc. Ảnh (không commit): scratchpad session `cv4/` — `db3-*`.

## 1. Soi từng chỗ

| Chỗ | Thành phần | Sau CV-2 / CV-4 / CV-6 | Làm ở PR này |
|---|---|---|---|
| Test › Lịch Test tuần — lưới FT nhúng | `LuoiNhung` → `LuoiChamLop` / `LuoiFT` (ngoài panel) | Hộp nhập neo ô: chấm trùng hỏi trong hộp (CV-4) ✓ · HV thiếu lên trước + gập "Đã có điểm" chỉ trong panel (giữ bố cục trang) | — |
| Test › Lịch Test tuần — lưới lớp thường (ô gõ thẳng "26 / 50") | `LuoiThuong` `DongThuong` | Chấm trùng vẫn hỏi bằng HỘP GIỮA MÀN | **SỬA**: hỏi tại hàng — hàng vàng "Đã chấm bởi … lúc …: 31/50 — ghi đè…?" · Giữ điểm / Ghi đè ngay dưới HV (mockup d2) |
| Panel Nhập điểm lớp thường (Công việc) · Điểm theo lớp · hồ sơ lớp | cùng `LuoiThuong` | như trên | tự có từ sửa trên |
| Chờ duyệt (tab Công việc) | `TheYeuCau` + `KhoiTuyen` | Khối Tuyến CV-2 (bước bung tại chỗ) ✓ · thẻ giữ khuôn v24 (mockup c4) | — |
| 375 Lịch Test | `MotKyNang` (một kỹ năng một lúc) | hỏi hộp chung (màn hẹp không có hàng dưới) | GIỮ |

## 2. Thành phần dùng chung mới
- `ui/HangHoiO.tsx`: `useHoiTaiCho()` (giữ câu hỏi 409 `canXacNhan` tại chỗ — đưa vào `api.put(…, { hoi })`) + `HangHoiO` (hàng `<tr>` vàng `--os-vang-*`). Focus "Giữ điểm" (an toàn), Esc = Giữ.
- `HopNhapDiemHop` (CV-4) đổi sang `useHoiTaiCho` — một chỗ giữ câu hỏi.

## 3. Thao tác TRƯỚC → SAU

| # | Trước | Sau | Mất? |
|---|---|---|---|
| 1 | Lưới lớp thường: chấm trùng → hộp "Xác nhận" giữa màn | Hàng vàng ngay dưới HV · Giữ điểm / Ghi đè | Không |
| 2 | Mọi thao tác khác của Lịch Test / Chờ duyệt | Giữ | Không |

## 4. Bấm thử
- Hai tài khoản: Head nhập 31/50 cho Vũ Đức Anh (MB Pre FOU 03 Final) → GV gõ 35 rời hàng → hàng hỏi hiện; "Ghi đè" → người nhập đổi sang GV, hàng đóng; "Giữ điểm" → ô về điểm của Head.
- `/cong-viec?viec=…` + F5 (việc chấm, Chờ duyệt `?nhom=duyet`) mở đúng, không lỗi.

## 5. Tốc độ + compute
0 request mới (cùng PUT, hỏi tại chỗ thay hộp). `/my-work` không đổi.
