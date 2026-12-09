# v36 · Khung tab nhóm trang Công việc — ghi chú

Mockup: `khung-tab-cong-viec.html` (dùng lại token + khung v23 → v35, phông Be Vietnam Pro, chữ số Inter). Chỉ đổi **hàng tab nhóm** và **hàng lọc ngay dưới**;
đầu trang ("Công việc · n việc đang làm · m quá hạn" + "+ Giao việc"), danh sách, panel giữ như v35. Chủ SP chọn **A** hoặc **B** trước khi code.

> **CHỐT (chủ SP 09/12, N181):** "Chọn A nhưng đang theo dõi và chờ duyệt thì giống B" → 5 nhóm việc kiểu **A** (gạch chân);
> Đang theo dõi · Chờ duyệt kiểu **viên bo tròn của B**, ở đúng vị trí của A (sát phải; khung < 560 lên dòng đếm việc). Kiểu B cho cả 5 nhóm **không chọn**, mockup không vẽ nữa.
> Viên chỗ xem: ≥ 1200 không viền, chữ 13 / 500 nhạt + biểu tượng, chọn = nền accent đặc chữ 700 · < 1200 viền `--line` mảnh, bỏ biểu tượng · 375 cao 44. Các mục dưới giữ để truy vết.

## 1. Lời chủ SP (09/12, nguyên văn)

- "tôi cần bạn sửa lại giao diện của các nút hạng mục trên này, hơi xấu quá, dùng skills phù hợp và sáng tạo lên nào"
- "ý không hẳn là phần đáy, ý tôi là nó xấu cả hết cả khung ấy, bố cục cũng hơi buồn cười?"
- "Nếu có làm mockup thì không nên làm C nhé" (C = thẻ số to — không vẽ).

## 2. Vì sao bản hiện nay xấu (PTA chẩn đoán, đã soi code)

| Chỗ | Hiện nay (`BangNhom.tsx`, `.cv-nhom-*` ở `index.css`) | Hệ quả |
|---|---|---|
| Xếp loại | 5 nhóm việc và 2 chỗ xem (Đang theo dõi · Chờ duyệt) là 7 ô đều nhau trong một hộp viền | Hai loại khác nhau trông như một; mắt không biết đâu là việc phải làm |
| 1440 | Ô chia đều 1/7 bề ngang, tên trái · số phải (`justify-content: space-between`) | Số bị đẩy xa chữ; gạch chọn 3 px chạy hết ô, không theo chữ |
| Hẹp (375, cột trái khi panel mở) | Bẻ 4 + 3 ô, tên 2 dòng; cặp xem chia đôi phần còn lại | Ô Đang theo dõi rộng trống; hộp kẻ lưới trông như bảng tính |
| Hàng lọc dưới | Nền xám lạ dưới chữ ở bề rộng hẹp | Xem mục 7 |

## 3. Bố cục chung A + B (Intent · organize)

Hai loại mục, hai vai: **5 nhóm việc** = cách chia việc phải làm (loại trừ nhau, đủ mọi việc) → chính, đứng trái. **2 chỗ xem** = lát cắt ngang
(việc người khác làm mà tôi theo dõi · yêu cầu chờ tôi duyệt) → phụ, đứng mép phải, nhẹ hơn. Một `tablist` chung (← → Home End đi hết 7 mục); khung < 560: cặp xem ở đầu trang là `tablist` thứ hai, cùng điều khiển danh sách.

- **1440:** 5 nhóm bên trái, **số sát chữ** (cách 6 px), không hộp bao, không vạch ngăn ô. Đang theo dõi · Chờ duyệt sát mép phải, chữ 13 / 500 màu nhạt + biểu tượng nét (mắt · ô ✓).
- **Mọi bề rộng: khung tab TỐI ĐA 2 HÀNG, kể cả Đang theo dõi + Chờ duyệt** (chủ SP 09/12, xem v36 bản 1: "Tôi không muốn thành 3 hàng đâu, nhìn khó chịu lắm").
  Không rút gọn tên, không trượt ngang. Đã đo từng bề rộng khung (A và B, 391 → 1392 px): 1 hàng ở ≥ 976 (A) / ≥ 1100 (B), còn lại đúng 2 hàng, không tràn.
- **Khung 560 – 1199 px** (768, 1024, cột trái rộng khi panel mở): nhóm việc xuống hàng theo độ dài chữ, tên một dòng; cặp xem nối cuối hàng chót, sát phải, vạch mảnh ngăn.
- **Khung < 560 px** (375, cột trái 40 % khi panel mở): đo thấy 5 nhóm + 2 chỗ xem không thể vừa 2 hàng mà giữ đủ tên ("Chấm bài · Case · Ý thức" một dòng cần 421 px > 363).
  Nên: **5 nhóm = lưới đều 3 + 2** (hàng 2 chia đôi, không ô trống), tên dài bẻ sau "&" thành 2 dòng ("Case & / phương án 3"), số luôn dính chữ cuối;
  **Đang theo dõi · Chờ duyệt lên dòng đếm việc ở đầu trang, sát phải** (dưới "+ Giao việc"; vẫn chữ + số; vẫn là tab điều khiển cùng danh sách, ← → trong cặp).
  Dòng đếm xếp 2 dòng ("14 việc đang làm" / "2 quá hạn") để cặp xem đứng cùng hàng. Thiếu chỗ (số rất lớn) thì dòng đếm tự xuống dòng, cặp xem không bị cắt.
- Số: số việc trắng · **quá hạn: đỏ, đậm 700** · 0 việc: "–" mờ (tên nhóm vẫn sáng, vẫn bấm được — N101 mọi nhóm luôn thấy). Đang theo dõi không số (tải khi mở, như cũ).

## 4. Hai kiểu hình ảnh (impeccable)

| | **A · gạch chân** | **B · viên bo tròn** |
|---|---|---|
| Nhóm việc | Chữ 14 / 600, không nền; hàng nằm trên **đường mảnh 1 px** `--line` suốt bề ngang | Viên cao 40 (375: 44), viền `--line-strong`, nền `--surface`, chữ 14 / 600 trắng |
| Đang chọn | Chữ sáng + **gạch accent 3 px đúng bề rộng chữ + số**, đè lên đường mảnh | **Nền accent đặc**, chữ đậm 700 màu mực tối; số quá hạn vẫn đỏ: chip nhỏ nền `--bad-nen` chữ `--bad` (cặp màu "quá hạn" sẵn có, như `.chip.qua`) |
| Chỗ xem | Chữ 13 / 500 nhạt + biểu tượng; chọn = cùng gạch chân | Không viền, chữ 13 / 500 nhạt + biểu tượng (hẹp: bỏ biểu tượng để nối cuối hàng); chọn = cùng nền accent |
| Hẹp bẻ hàng | **Mỗi hàng có đường mảnh riêng** (nền lặp 44 px; < 560: 52 px, chữ giữa ô) → gạch chọn luôn nằm trên đường của hàng mình, không lơ lửng | Viên chảy theo dòng, cách 8 px dọc · 6 px ngang |
| Khác hàng lọc | Tab không khung · hàng lọc là khối đoạn có khung → không lẫn | Viên 40 px tròn hẳn, chữ 600, chọn = nền đặc · hàng lọc 36 px góc 8, chữ 13 / 500, chọn = viền accent mảnh → **viên to + đậm hơn** |
| Mạnh | Nhẹ, quen (tab trang), ít chiếm chỗ, hợp bảng / danh sách bên dưới | Rõ đang ở đâu từ xa, vùng bấm hiển hiện; hợp màn chạm |
| Yếu | Nhóm đang chọn kém nổi hơn B khi nhìn lướt; ở 375 cặp xem chỉ là chữ (gạch chân khi chọn) | Nặng hơn; khung tab 375 cao 110 px (A 104 px); nền accent đặc là điểm màu mạnh nhất trang |

PTA nghiêng **A** (nhẹ, hợp luật 60-30-10: nền accent đặc của B tranh với nút "+ Giao việc"); chủ SP chọn.
Trạng thái không chỉ bằng màu: đang chọn = gạch 3 px (A) / nền đặc + chữ đậm (B); quá hạn = số đỏ + đậm 700 + `title`/`aria-label` "n quá hạn"
(luật V22: hạn chỉ bằng màu chữ, không ⚠); 0 việc = ký tự "–".

## 5. Trạng thái đã vẽ

Mỗi kiểu: 1440 có quá hạn (đang ở Ý thức) · 1440 nhóm 0 việc (đang ở Đang theo dõi, Chờ duyệt 0) · 1440 panel mở (cột trái 40 %) · 1440 tải lỗi
(đầu trang đỏ "Chưa tải được số việc", số trên nhóm và "Của GV" ẩn, nhóm vẫn bấm được, danh sách có nút Thử lại) · 375 hai trạng thái đầu. Nền tối.
Hẹp: vạch mảnh trước cặp chỗ xem để không đọc lẫn với "Vận hành". "Của GV n" (đỏ) là số việc quá hạn của GV — khác số trên nhóm, giữ như web (`soGvQuaHan`).
Bấm thử trong mockup: bấm nhóm → danh sách đổi; ← → Home End chuyển nhóm; nhóm 0 việc → "Không có việc … đang chờ bạn."

## 6. Bảng thao tác TRƯỚC → SAU (không mất thao tác nào)

| Thao tác | Trước (web) | Sau (A / B) |
|---|---|---|
| Bấm nhóm → đổi danh sách bên dưới | Có | Có, giữ nguyên (`onChange` cũ, `nhom=` trên URL) |
| Bàn phím ← → Home End trong tablist | Có (`phimHangTab`) | Có, cùng hàm, đi hết 7 mục |
| Số việc từng nhóm (cùng nguồn đầu trang) | Có, số bên phải ô | Có, **sát sau tên** (N114 "chữ trái số phải" giữ: số vẫn ở bên phải chữ) |
| Số đỏ khi có việc quá hạn | Có | Có + đậm 700 + "n quá hạn" ở `title` / `aria-label` |
| Nhóm 0 việc vẫn thấy, vẫn bấm | Có ("–") | Có ("–" mờ, tên giữ sáng) |
| Đang theo dõi · Chờ duyệt ở cuối | Hai ô cuối, chia đôi phần còn lại | Cuối hàng, **sát mép phải**, nhẹ hơn · khung < 560: lên dòng đếm việc ở đầu trang, sát phải (vẫn bấm được, vẫn có số) |
| Không trượt ngang, không nút "Thêm" | Có | Có |
| Ô mờ khi đang tìm mà nhóm không khớp (N142, `mo`) | Có | Có (`.mo36`: tên mờ, vẫn bấm) |
| Chip Khẩn cấp lọc xuyên nhóm (không ô nào chọn, ô đầu nhận Tab) | Có | Có, giữ logic `dau` |
| Của tôi · Của GV · Tất cả · Chi nhánh | Có (khối đoạn + ô chọn) | Có, cùng vị trí ngay dưới; 375 đoạn rộng hết hàng, Chi nhánh + Tìm một hàng; hết nền xám |

## 7. Lỗi nền xám dưới chữ hàng lọc (bề rộng hẹp)

- **Nguyên nhân khả năng cao (soi code, chưa thử trên web):** `BoLocDoan` bọc khối đoạn trong `<div className="inline-flex max-w-full sm:overflow-x-auto">`
  (`web/src/ui/ui.tsx:567`). Khi khối đoạn rộng hơn chỗ có (cột trái hẹp, hộp "Lọc" 360 px — nhất là Chi nhánh dạng đoạn của GV nhiều chi nhánh), khung này
  hiện **thanh cuộn ngang**; thanh cuộn được tô ở `index.css:216–218` (`::-webkit-scrollbar` cao 10 px, con trượt `--cuon` = xanh xám 20 %, `index.css:115`)
  → trông như một dải nền xám ngay dưới chữ. Session code: kiểm bằng DevTools (dải kéo được = thanh cuộn) trước khi sửa.
- **Sửa (mockup đã làm):** hàng lọc không có khung cuộn ngang. Hẹp: khối đoạn rộng hết hàng, các nút chia đều; Chi nhánh là ô chọn. Trên web: bỏ
  `sm:overflow-x-auto` ở chỗ này (cho khối đoạn xuống dòng như nhánh `max-sm`, hoặc `overflow: visible`), không đụng `::-webkit-scrollbar` chung.

## 8. Luật: giữ / đổi — [XM] cần chủ SP chốt khi duyệt

| Luật | Ở v36 |
|---|---|
| N101: mọi nhóm luôn thấy, không trượt ngang, không nút "Thêm", hẹp tự xuống hàng | Giữ |
| N114: chữ trái · số phải ở mọi bề rộng; không số trên chữ dưới | Giữ (số sau chữ, sát) |
| N114: tên tối đa 2 dòng | Giữ: 1 dòng ở khung ≥ 560; < 560 tên dài 2 dòng, bẻ sau "&" |
| **[XM] N114:** "cột co theo chữ, ô cuối kéo hết hàng (không ô trống); Đang theo dõi + Chờ duyệt **chia đôi phần còn lại** của hàng" | **Đổi**: không còn ô / cột; cặp xem sát mép phải, co theo chữ. Chủ SP duyệt v36 = thay câu này của N114 |
| Đang theo dõi + Chờ duyệt ở cuối | Giữ |
| Số đỏ khi quá hạn | Giữ |

## 9. Cách làm trên web (khi chủ SP chọn)

- Sửa `web/src/modules/congViec/BangNhom.tsx` + khối CSS `.cv-nhom-*` ở `web/src/index.css` (khoảng dòng 2559–2580 và 2761–2774: bỏ lưới ô, `--n`, `--n2`,
  `--sx`, `--dg`, `con()` / `du()`), thêm `.cv-nhom-xem` sát phải + biểu tượng. **Không đổi API, không đổi `HoTroHocVienTab.tsx`** (props `nhom` / `xem` / `value` /
  `onChange` / `mo` giữ). Hàng lọc: bỏ `sm:overflow-x-auto` của `BoLocDoan` (mục 7) — kiểm các trang khác dùng `BoLocDoan` không bị tràn.
- Rất hẹp: render cặp xem ở cả hàng nhóm lẫn đầu trang, CSS container query chọn bản hiện (bản ẩn `display:none` → ngoài cây trợ năng); chọn ở bản này đồng bộ bản kia.
  Mốc: < 560 px lưới 3 + 2 + xem lên đầu trang · < 1200 px xuống hàng · ≥ 1200 một hàng. Ô tab đang chọn bị ẩn thì ô đầu nhìn thấy nhận phím Tab.
- Tốc độ + compute: không request mới, không câu SQL mới (chỉ CSS + một component).
- Một màn một PR, ảnh cặp mockup | web 1440 · 1280 panel mở · 375, cổng ≥ 90 % KHỚP.

## 10. Rà (impeccable critique + audit)

**Critique** (agent sonnet, ảnh 1440 / panel / 375 / lỗi):

| Vòng | A | B | Đã sửa sau vòng |
|---|---|---|---|
| 1 | 29 | 28 | P1 B 375 chỗ xem như chữ thường → viền mảnh; P1 B viên lẫn hàng lọc → cách 18 px; P1 tabpanel chưa nối tab → `id` / `aria-controls` / `aria-labelledby`; P2 hẹp lẫn "Vận hành" với chỗ xem → vạch mảnh; P2 số đỏ trên viên chọn → chip `--bad-nen`; P3 thiếu trạng thái lỗi → thêm |
| 2 | 31 | 30 | P1 vạch mới đẩy cặp xem thành hàng 4 ở 375 → vạch đặt ngoài hộp, nay 3 hàng (đo: A 132 px, B 148 px); P2 lỗi đầu trang chữ mờ → chữ đỏ + "bấm Thử lại bên dưới"; "Của GV 3" khi lỗi → ẩn |

| 3 (sau lời chủ SP "không 3 hàng") | — | — | Tối đa 2 hàng ở mọi bề rộng (mục 3); tự rà bằng ảnh + đo, không chạy lại critique (đã hết 2 vòng) |

Sau vòng 2: không còn P0 / P1 (cổng: chạm 30 → tối đa 2 vòng, rồi chỉ cần không P0 / P1). Critique khuyên **A**.

**Audit** (tự chấm, 0–4): truy cập 4 (tablist + tabpanel nối đủ, ← → Home End, trạng thái không chỉ bằng màu, `aria-label` "n quá hạn", vùng bấm ≥ 44 ở 375 — đo máy, không chữ < 12) ·
hiệu năng 4 (chỉ CSS, không request mới) · hẹp / 375 4 (không trượt ngang, tối đa 2 hàng mọi bề rộng — đo 391 → 1392 px) · theme 3 (chỉ token v23 / v35; vẽ nền tối, chưa chụp nền sáng) ·
chống mẫu xấu 4. Tổng 19 / 20.

**Detector (báo nhầm, không sửa):** 5 "side-tab" = viền trái `.ds-dau` / panel kế thừa v23 / v30, không thuộc v36 · màu vàng = hộp ghi chú ngoài giao diện ·
phông Inter = chữ số lấy từ Inter (CLAUDE.md) · bo góc 3 / 6 px và nền lặp (đường của từng hàng A khi hẹp) = chức năng, không trang trí.
