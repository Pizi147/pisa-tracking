# PR-TB3 B1 (N209 4.1–4.2) — nút Nhắc việc + hộp + pop-up · khớp / khác

Nguồn: `../2026-12-11-thong-bao-nhac-viec-design.md` mục 4.1–4.2 · mockup `thiet-ke/2026-12-12-nhac-viec/` (chủ SP duyệt 12/12, sửa 13/12) khung ① ② ③ ④ ⑦ ⑧ ⑨.
Phần chuông mới + "Xem tất cả" (N211) + tab "(n)" = PR B2 riêng (nối sau).

## Truy vết khung → thành phần → ảnh

Ảnh cặp mockup | web (không commit, PTA gom vào trang ảnh): `cap-1440-popup` · `cap-1440-hop` · `cap-1440-panel` · `cap-1440-head-hop` · `cap-375-popup` · `cap-375-hop` · `cap-375-panel` · `cap-375-cuoi`.

| Khung | Thành phần web | Ảnh | KHỚP / KHÁC |
|---|---|---|---|
| ① nút nghỉ + pop-up 1 tin | `.nv-nut` (52 px, mép 20, số đỏ khi có Muộn), `.pu` trên nút 12 px, 6 s + vạch đếm, rê / focus giữ, ✕ | cap-1440-popup | KHỚP |
| ② hộp 3 tab | `.nv-hop` 440, mở ở tab đầu có việc; dòng tên · hạn dd/mm/yy / HV · lớp · chip kỹ năng · nhãn Khẩn / Bị trả lại | cap-1440-hop | KHỚP — tab dùng `HangTab` chung (số trong chip vàng / đỏ như tab Công việc, mockup chip xám); "Quan trọng" 0 việc không hiện số |
| ② Head: Chờ bạn duyệt (N210) | dòng "Chờ bạn duyệt" từ `/yeu-cau/dem` đứng đầu tab Hôm nay / Muộn → link `/cong-viec?nhom=duyet` | cap-1440-head-hop | KHỚP |
| ③ bấm dòng → panel tại chỗ | `PanelViec` (cùng panel Công việc) mở bên phải, hộp ở trái vẫn mở, dòng đang làm có vạch; lưu xong "✓ Xong" (chữ chuẩn S3) | cap-1440-panel | KHỚP |
| ④ nhiều tin → một ô | ≥ 2 tin mới cùng lượt → "n tin mới" + tóm theo loại; bấm → mở chuông | cap-1440-popup | KHỚP (seed có 6 tin → "5+") |
| ⑦ 0 việc | nút không số, hộp "Không còn việc gấp" | (bấm thử QT, TVV, BPXL) | KHỚP |
| ⑨ 375 | nút 56, mép 12, trên thanh dưới; hộp = tấm đáy ≤ 86 %, nút ẩn khi mở; panel toàn màn → hộp + nút ẩn, đóng panel hộp hiện lại; pop-up hai mép 12 | cap-375-* | KHỚP |
| ⑨ 375 lớp phủ (PTA rà 14/12) | `.nv-phu` tối 60 % dưới tấm đáy, thanh đầu vẫn sáng như mockup; bấm lớp phủ = đóng hộp; nền (`main`) không cuộn khi tấm đáy mở | cap-375-hop | KHỚP |
| ⑨ 375 hàng tab Công việc (PTA rà 14/12, lỗi có từ trước) | `BangNhom` < 560: bỏ lưới 3 + 2 (gãy "Case & / phương án"); tab xuống hàng tự nhiên, dàn đều → 2 + 2 + 1, mỗi tab một dòng, một đường kẻ dưới cả khối; ≥ 560 không đổi (đã soát 1440). Trang Lưu trữ dùng chung `BangNhom` cũng theo | cap-375-popup | KHỚP |
| Đệm đáy | `main[data-nv]` pb 88 (≥ 768) / 145 (< 768); chân lưu dính 375 lùi theo | cap-375-cuoi | KHỚP |
| BỎ | — | | không bỏ gì |

## Thao tác TRƯỚC → SAU

| Thao tác | Trước | Sau |
|---|---|---|
| Xem việc gấp của mình | mở trang Công việc / chuông | + nút Nhắc việc ở MỌI trang (vai có khu Công việc) |
| Làm một việc gấp | Công việc → tìm dòng → panel | nút → dòng → panel tại chỗ (không đổi trang) |
| Biết tin mới | mở chuông | + pop-up 6 s trên nút; bấm → mở tin / mở chuông |
| Chuông, Công việc, badge | như cũ | như cũ (B2 đổi chuông) |
| Bấm việc không làm tại chỗ (Nhận Case, Báo cáo PH quá hạn, Thiếu dữ liệu…) — từ Nhắc việc, link tin `?viec=` | Công việc báo sai "Việc này đã xong hoặc không còn." (+1 request tra Đã xong) | mở thẳng trang của việc (`href`), cùng luật dòng ở Công việc (`duongDoiTrang`) — PTA rà 14/12 |

## Khác / ghi chú

- Tên dòng: tên ngắn theo nhóm ở Công việc ("Xử lý", "Tình hình học") → tên loại đầy đủ của chuông ("Xử lý vi phạm") vì hộp không có tiêu đề nhóm; mã lớp lặp trong tên / chỗ HV ("Chốt lộ trình · MB FOU 24 / Lớp MB FOU 24") được gọt.
- Panel việc phủ chỗ hộp ở < 1280 → hộp ẩn khi panel mở, hiện lại khi đóng (cùng tab).
- i18n: khoá `'Nhắc việc'` (nhật ký Sổ quản trị) đổi EN 'Send reminder' → 'Task reminders' vì trùng khoá với tên nút; nhật ký cũ vẫn đọc hợp.
- Intent skill: không có trong môi trường → bỏ bước Intent.

## Tốc độ + compute

- **0 request thêm**: nút / hộp / pop-up dùng bản `/my-work` App đã tải cho badge + `/yeu-cau/dem` sẵn có. `NhacViec` không gọi API khi tải; bấm thử GV trang đầu đo 3 GET (`/demo/session`, `/my-work` ×2), đều của App / trang, không cái nào từ Nhắc việc. Bấm dòng chỉ tải dữ liệu panel (như mở ở Công việc).
- `/my-work` (và "Của tôi" kèm Tổng quan) +1 câu: tin chuông chưa đọc ≤ 6 dòng (`tinChuaDoc`, chỉ mục user_id). Trần: GVCN / GVCN_THUONG /my-work 45 → 46; BPXL /my-work dòng 64 → 70 (đo 69).
- Mảnh `NhacViec` nạp lười khi mạng yên (sau trang đang mở) — gói đầu không lớn thêm.

## Phép kiểm

- `TB3-1` chia 3 tab, số việc khác nhau, bỏ việc người khác + chấm chéo, thứ tự hạn.
- `TB3-1b` Nhắc việc + Công việc: việc không làm tại chỗ đi `href` (không `/cong-viec?viec=`); `?viec=` tới việc như vậy đổi trang, không tra Đã xong / báo mất; seed: mọi dòng Nhận Case · Báo cáo PH quá hạn có trang.
- `TB3-2` `tinChuaDoc` = tin chuông chưa đọc (bỏ tin việc, tin đã đọc), cùng thứ tự chuông, ≤ 6 dòng.
