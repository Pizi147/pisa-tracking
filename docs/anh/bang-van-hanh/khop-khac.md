# PR-C · Bảng vận hành (Phân tích) + N123 xếp tên Việt · khớp / khác

Mockup đã duyệt: `thiet-ke/v32/bang-van-hanh.html` (#2490) + `bang-van-hanh-ghi-chu.md`. Luật: N122 (khung như tab khác, mặc định tháng hiện tại · Ngày trễ TB CHỈ số TB · mở N92 · vai = vai người giữ lúc hạn) · N123 · N92 · N88.
Spec: `docs/superpowers/specs/2026-12-02-tuyen-qua-han-design.md` mục 6, 8, 10 (C).
Ảnh cặp (trái mockup · phải web, toàn trang): `docs/anh/bang-van-hanh/<khung>-<1440|375>-<toi|sang>.png`. Dữ liệu web = bộ demo (ngày demo 14/09 → khung mặc định W1 SEP – W4 SEP; mockup 28/11 → W1 NOV – W4 NOV).

## 1. Truy vết khung → thành phần → ảnh

| Khung mockup | Thành phần web | Ảnh | Đánh giá |
|---|---|---|---|
| A1 mặc định (A–Z kiểu Việt, Mọi vai) | `BangVanHanh` · `DaiChiSo` · `DauThe` · `Bang` (`xep`, `deu`) · hàng chân Chưa có người giữ | a1-1440-toi / sang | KHỚP |
| A1b xếp theo Trễ ▼ | `NutXep` trong tiêu đề (`Bang` `xep`) · `useXepCot` | a1b-1440-toi / sang | KHỚP |
| A2 ▸ tách theo vai | nút ▸ + hàng con `hang-con` "└ GVCN" | a2-1440-toi / sang | KHỚP |
| A3 / A4 panel người · tab Trễ / Đã xong | `PanelVanHanh` (`KhungPanel so720` + `HangTab` + `BangSoPanel nhom`) | a3-1440-toi / sang | KHỚP (đầu panel 2 dòng — xem KHÁC-2) |
| A5 panel Đang quá hạn (từ dải số) | `PanelVanHanh` `nguoi = null`, nhóm theo người, cuối Chưa có người giữ | a5-1440-toi / sang | KHỚP |
| A6 / A7 Mọi vai · lọc GVCN | `OChon` (ô chọn thường) — lọc ở trình duyệt | (không ảnh: ô chọn gốc của trình duyệt) | KHỚP thao tác; dáng ô = ô chọn thường đã duyệt |
| A8 đổi khoảng tuần | `BoChonThoiGian` chung (N122 ①) | a1 (hàng lọc) | KHỚP |
| A9 ⓘ Cách tính | `DauThe cachTinh` — dải ⓘ chung của Phân tích (6 dòng, chữ mockup) | a9-1440-toi / sang | KHÁC-1 |
| A10 – A13 tải / rỗng / lỗi | `Skeleton` · `RongDau` + Xem Toàn bộ / Mọi vai · `ErrorState` (lý do + Thử lại, bộ lọc giữ) | — | KHỚP nội dung, dáng = mẫu chung Phân tích |
| B1 375 thẻ + hàng nút xếp | `theRieng` + hàng `NutXep` 4 cột | b1-375-toi / sang | KHỚP |
| B2 375 panel người | danh sách `li` (việc › · trễ · HV · lớp · hạn / xong) | b2-375-toi / sang | KHỚP |

Tự đánh giá: 10 / 11 khung KHỚP, 1 KHÁC có lý do → **≥ 90 % KHỚP**.

## 2. KHÁC (có lý do) · BỎ · GIỮ

| # | Chỗ | Mockup | Web | Lý do |
|---|---|---|---|---|
| KHÁC-1 | ⓘ Cách tính | hộp neo dưới ⓘ | dải ⓘ trong đầu thẻ (đẩy bảng xuống, ✕, Esc) | MỘT kiểu ⓘ cho mọi bảng Phân tích (GD-12a ⑨ B5, `DauThe`); chữ 6 dòng giữ nguyên mockup |
| KHÁC-2 | Đầu panel người | một dòng: tên · vai · khung · chi nhánh | dòng 1 tên, dòng 2 vai · khung · chi nhánh | `KhungPanel so720` chung (mọi panel số Phân tích) |
| KHÁC-3 | Tên người là link | mọi tên | chỉ người có vai GV → hồ sơ GV; TVV / BPXL / CX / Head chữ đậm | hồ sơ GV chỉ mở cho tài khoản có vai giáo viên (`giaoVien/phamVi.ts`, PR-S5F-b) — link sẽ 404 |
| KHÁC-4 | Ô "Tìm người…" | ô gõ có kính lúp | ô chọn có tìm (`ChonLoc`, như "Tìm GV" tab Giáo viên); 375 ẩn như mockup | cùng thành phần tab Giáo viên (GD-12a ⑨ L3) |
| BỎ (N122) | Ngày trễ TB | "n ngày / n lần" dưới số; thẻ Trễ "TB n ngày / lần" | chỉ số TB; thẻ Trễ "n người · TB n ngày" | chủ SP 02/12 khi duyệt #2490 |
| GIỮ | Chọn chi nhánh đầu trang, "Dữ liệu đến" | có | như các tab Phân tích hiện có (tài khoản một chi nhánh không có ô) | không đổi phần khung chung |

## 3. Bảng thao tác TRƯỚC → SAU

| Màn | Trước | Sau |
|---|---|---|
| Phân tích | 5 tab | + tab **Bảng vận hành** (cuối, ai thấy như tab Giáo viên) |
| Bảng vận hành | — | lọc vai · tìm người · đổi khung (chung) · bấm số → panel (3 tab) · "›" sang việc · ▸ tách vai · bấm tiêu đề để xếp · Xuất Excel (cùng cột, cùng khung) |
| Phân tích › Giáo viên | xếp theo họ (chuỗi đầy đủ), tiêu đề chỉ chữ | mặc định A–Z kiểu Việt; **bấm tiêu đề cột để xếp** (▲▼, `aria-sort`); mọi thao tác cũ giữ (Tìm GV, panel số, Xuất Excel, phân trang, ▸ chi nhánh) |
| Danh sách khác (N123) | xếp theo chuỗi họ tên | tên → tên đệm → họ — mục 4 |

Không mất thao tác nào.

## 4. N123 — danh sách đổi sang `soTenViet` (`shared/domain/tenViet.ts`)

Máy chủ: danh sách HV hồ sơ lớp (`classes.ts` `hocVienCuaLop` — đang học trước, Lưu trữ sau) · bảng Phân tích GV + tổng mọi chi nhánh (`phanTich/giaoVien.ts`) · bảng GV chi nhánh (`giaoVien/hoSo.ts`) · Bàn giao GV (`banGiaoGv.ts`) · phân công GV (`phanCongGv.ts`) · sửa cả lớp (`suaCaLop.ts`) · xuất danh sách lớp (`xuatDanhSach.ts`, sau mã lớp) · HV SOS lớp (`hocVienSos.ts`, sau mức SOS) · lộ trình tiếp (`loTrinhTiep.ts`) · Lưu trữ (`luuTru.ts`) · kỳ vọng lớp thường (`kyVong.ts`) · Sắp thi SOS (`sapThiSos.ts`) · tìm người (`timNguoi.ts`) · người của lớp (`students.ts`) · tutor (`tutors/trang.ts`) · HV của tôi (`hvCuaToi.ts`) · bảng Ý thức + lô (`yThuc/board.ts`, `lo.ts`) · Phối hợp SOS (`phoiHop.ts`) · Cần chấm (`cham/canCham.ts`).
Web: panel Chưa làm (Phân tích GV) · HV của tôi · Học viên & Lớp (sau nhóm) · xếp lịch MT (hai màn, sau mã lớp) · HV trước / sau trong hồ sơ HV (cùng thứ tự danh sách lớp) · Tutor · bảng Phối hợp · gộp việc (`gopViec.ts`, khoá cuối).
Không đổi: thứ tự theo hạn / mức / số trước rồi mới tên ở các danh sách trên — tên chỉ là khoá phụ.
