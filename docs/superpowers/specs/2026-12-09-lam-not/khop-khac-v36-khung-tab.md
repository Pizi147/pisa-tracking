# Khớp / khác — khung tab nhóm Công việc v36 (N181)

Mockup: `thiet-ke/v36/khung-tab-cong-viec.html` (#2821, phương án chốt: A gạch chân + chỗ xem dạng viên). Một màn: Công việc (cùng `BangNhom` ở Lưu trữ › Công việc).

## Truy vết khung → thành phần → ảnh

| Khung mockup | Thành phần web | Ảnh cặp (scratchpad, không commit) | |
|---|---|---|---|
| 5 nhóm gạch chân, số sát chữ, gạch 3 px accent | `BangNhom` `.cv-nhom-bang` / `.cv-nhom-o` | cap-1440, cap-1440-head | KHỚP |
| Đang theo dõi · Chờ duyệt dạng viên sát phải, ≥ 1200 không viền + biểu tượng, chọn = nền accent | `CapXem` `.cv-nhom-xem` | cap-1440, cap-1440-head | KHỚP |
| 560–1199: xuống hàng, đường mảnh mỗi hàng, viên có viền, bỏ biểu tượng | `@container (max-width: 1199px)` | ql-900, ql-640, gv-768 | KHỚP (xem "Khác" 1) |
| < 560: lưới 3 + 2, tên xuống dòng sau "&", cặp viên lên dòng đếm việc | `--cot` / `--s1` / `--s2` + `CapXem dau` trong `.cv-dau` (`.cv-cot`) | cap-1440-panel, cap-375-gv, cap-375-head | KHỚP (xem "Khác" 2) |
| Dòng đếm < 560: "n việc đang làm" / "m quá hạn" hai dòng | `.cv-dem-cham` ẩn, `.cv-dem-qua` block | cap-375-gv | KHỚP |
| Hàng lọc không nền xám | `BoLocDoan` bỏ `sm:overflow-x-auto` | ql-1440 | KHỚP |
| Tải lỗi (mockup `loi`) | không đổi — trạng thái lỗi cũ của trang | — | GIỮ |

Số đo (mockup → web, 1440 / 375): ô nhóm cao 44 / 52 · lề 10 / 4 · chữ 14 / 600 · số cách 6 · gạch 3 px · viên cao 40 / 44, chữ 13 / 500, khoảng 4 — lệch 0 px.
Riêng 375: lề viên 9 → 7, khoảng 6 → 4 (Khác 2).

## Khác (có lý do)

1. **560–1199, viên sát mép nội dung** (`margin-right: 10px`, mockup −4): mockup chưa vẽ bề rộng này; giữ −4 thì viên có viền lố mép phải 14 px (thấy ở 768).
2. **< 560, viên lề 7 px, cách nhau 4** (mockup 9 · 6): khi số có hai chữ số ("Chờ duyệt 10"), "24 việc đang làm" bị gãy ba dòng. Đo: cần 117 px, trước 105 → nay 119.
3. **Hai tablist** (Nhóm việc · Chỗ xem) thay vì một: ← → không nhảy từ Vận hành sang Đang theo dõi. Lý do: chỗ xem đổi vị trí theo bề rộng (hàng nhóm / đầu trang), tách ra thì mỗi tablist luôn có đúng một điểm dừng Tab, không cần đo bề rộng bằng JS.
4. **`HoTroHocVienTab.tsx` có sửa nhỏ** (prompt ghi "không đổi"): N181 yêu cầu cặp xem lên dòng đếm khi < 560. Chỉ thêm class (`cv-cot`, `cv-dau`, `cv-dem`, `cv-dem-cham`, `cv-dem-qua`, `cv-dau-tao`) và một `<CapXem dau>`, không đổi API, luồng hay dữ liệu.
5. Lưu trữ › Công việc dùng chung `BangNhom` nên cũng đổi sang gạch chân, ngay dưới hàng tab trang (cũng gạch chân). Hai hàng gạch chân liền nhau thì đọc vẫn rõ (ảnh luutru-1440 / 375); chưa sửa thêm.

## Thao tác TRƯỚC → SAU

| Thao tác | Trước | Sau |
|---|---|---|
| Đổi nhóm việc | bấm ô | bấm tab (gạch chân) — như cũ |
| Mở Đang theo dõi / Chờ duyệt | bấm ô cuối hàng | bấm viên sát phải; < 560 viên ở dòng đếm việc |
| Bàn phím | ← → Home End qua cả 7 ô | ← → Home End trong 5 nhóm; ← → trong cặp chỗ xem (Khác 3) |
| Số trên nhóm, đỏ khi quá hạn, "–" khi 0, ô mờ khi tìm không khớp | có | có (viên đang chọn: số quá hạn thành chip đỏ) |
| Chip Khẩn cấp bỏ chọn mọi nhóm | có | có |
| Hàng lọc Của tôi · Của GV · Tất cả | có, nền xám ở bề rộng hẹp | có, hết nền xám |

Không mất thao tác nào.

## Kiểm

- `tsc -p tsconfig.web.json` đạt.
- Bấm thử Playwright GV · Head · QT × 1440 / 375: bấm Đang theo dõi, Chờ duyệt, ← Enter End, mỗi tablist đúng một điểm dừng Tab, console sạch.
- `BoLocDoan` không tràn: 14 đường × 3 vai × 640 / 768 / 1024 / 1280 (168 trang), 0 tràn.
- Tốc độ + compute: không request mới, không câu SQL mới; `nhomXem` tính một lần, dùng cho cả hai chỗ.
