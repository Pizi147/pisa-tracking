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

---

# PR-TB3 B2 (N209 4.2 · N211) — chuông chỉ tin + "Xem tất cả" + "(n)" trên tab · khớp / khác

Nguồn: đặc tả mục 4.2 · mockup `thiet-ke/2026-12-12-nhac-viec/` khung ⑤ ⑥ ⑦ (g2) ⑧ (cTai · cLoi · cHt) ⑨ (m5–m7). Xếp chồng trên B1.

## Truy vết khung → thành phần → ảnh

Ảnh cặp (không commit): mockup `mk-e` · `mk-f` · `mk-cHt` · `mk-m5/m6` | web `b2-1440-gon` · `b2-1440-tatca` · `b2-1440-tatca-cuon` · `b2-1440-u9-*` · `b2-1280-u9-*` · `b2-375-*`.

| Khung | Thành phần web | Ảnh | KHỚP / KHÁC |
|---|---|---|---|
| ⑤ hộp chuông gọn | `HopChuong` `.tbc-hop` 440, neo thanh trên mép phải 64 px, cách 6 px; đầu "Thông báo (n)" · Đã xem hết · ✕; một danh sách nhóm ngày (Hôm nay · dd/mm · Hôm qua · dd/mm · Tuần này · Trước đó); bản gọn 6 dòng + chân "+n tin cũ · Xem tất cả ›" | b2-1440-gon | KHỚP |
| ⑤ dòng tin | lưới chấm \| thân 3 hàng (nhãn loại có biểu tượng + ai · giờ / tên việc + chip kỹ năng / HV · lớp · hạn) \| ✓; giờ cột riêng, không đè chữ (đo: giờ cách mép phải 42 px mọi dòng, tên không tràn) | b2-1440-gon | KHỚP — hạn "hạn dd/mm" chữ mờ (mockup dd/mm/yy màu theo mức hạn) [XM] |
| ⑥ Xem tất cả (N211) | cùng hộp, rộng 480, cao hết màn; ‹ quay về bản gọn (focus về nút ‹); đầu nhóm ngày dính khi cuộn | b2-1440-tatca · -cuon | KHỚP |
| ⑦ 0 tin (g2) | "Chưa có thông báo" giữa hộp, không chân | (bấm thử QT) | KHỚP |
| ⑧ đang tải / lỗi | khung xương 6 dòng · `LoiTaiNho` + Thử lại (component chung) | — | KHỚP |
| ⑧ Đã xem hết (cHt) | mọi tin đang thấy hết chấm (một lệnh), "Đã xem hết n tin · Hoàn tác" 10 s | — | KHÁC [XM] — Hoàn tác ở toast chung (như mọi Hoàn tác khác của web), mockup đặt dải trong đầu hộp |
| tin gom | vi phạm mới cùng lớp / tin vắng nhiều HV gom một dòng, nút ⌄ mở danh sách con tại chỗ | (dữ liệu demo GV 7 / 9 không có nhóm gom) | GIỮ (cách gom cũ) |
| ⑨ 375 | toàn màn dưới thanh trên (52), số đầu ẩn (đã ở chuông), dòng cao ≥ 44 | b2-375-gon · -tatca | KHỚP |
| Chuông | chấm số = số tin CHƯA ĐỌC (một màu), không còn đếm việc | b2-1440-gon | KHỚP |
| Tab trình duyệt | "(n) Trang · PISA Tracking", n = tin chưa đọc; bản in bỏ "(n)" | `title` đo: "(32) Công việc · PISA Tracking" | KHỚP |
| BỎ | khối "Việc cần làm" (5 nhóm + số việc) trong hộp chuông | | đặc tả 4.2: việc ở Nhắc việc (B1) + Công việc |

## Thao tác TRƯỚC → SAU

| Thao tác | Trước | Sau |
|---|---|---|
| Xem việc của mình từ chuông | khối "Việc cần làm" 5 nhóm → bấm nhóm sang Công việc | nút Nhắc việc (B1) + trang Công việc — đặc tả 4.2 bỏ khối việc ở chuông |
| Xem tin | tab Cập nhật trong hộp | một danh sách tin, nhóm ngày |
| Xem tin cũ | cuộn hộp (≤ 50) | "Xem tất cả ›" → hộp cao hết màn, cùng 50 tin đã tải; ‹ quay lại |
| Đánh dấu đã đọc | ✓ từng tin · Đã xem hết | như cũ + Hoàn tác sau Đã xem hết |
| Mở tin | bấm dòng → trang / panel | như cũ |
| Biết số tin mới khi ở tab khác | — | "(n)" đầu tiêu đề tab |
| Bật thông báo đẩy | gợi ý ở chân hộp | như cũ (`GoiYDay`) |
| Tin "dang_ky" / "schedule_move" | dòng việc trong khối Việc cần làm | dòng tin thường (bấm → trang duyệt) |
| Bấm tin giao việc / Khẩn / "Việc về lại bạn" (người PHỤ TRÁCH) | `?theo-doi=` → tab Đang theo dõi | `?viec=<khoá dòng>` → panel việc của mình (`duongTinViec`; Meeting / việc khung vẫn `?theo-doi=`, trang tự mở việc) — PTA rà 14/12 |
| Bấm tin "Việc quá hạn ≥ 7 ngày" | `?tab=theo-doi` (trang không đọc `tab`) | `?theo-doi=loai:id` → Đang theo dõi, mở đúng dòng — PTA rà 14/12 |

## Khác / ghi chú

- [XM] Hạn trong dòng tin: "hạn dd/mm" chữ mờ (hàm cũ `truongTin` lấy từ nội dung tin), mockup dd/mm/yy màu theo mức hạn. Tin chỉ là thông báo lúc gửi — hạn thật xem ở Nhắc việc; muốn tô màu theo hạn cần thêm ngày hạn vào dữ liệu tin → hỏi PTA.
- [XM] "Đã xem hết" → Hoàn tác qua toast chung, không dải trong hộp: cùng chỗ, cùng 10 s với mọi Hoàn tác của web; dải riêng trong hộp = kiểu phản hồi thứ hai.
- [XM] Lớp CSS tiền tố `tbc-` (mockup `tb-`): `.tb-*` đã dùng cho dòng thời gian trang HV.
- `gomViecTheoTab` / `gomViecChuong` còn ở `shared/domain/chuong.ts` (phép kiểm đối chiếu cũ dùng), web không còn gọi.
- "Ghi nhận dd/mm/yyyy hh:mm" ở cột giờ: hàm cũ `thoiGianThongBao` cho tin ghi sau ngày demo (chỉ bản demo, ngày demo ≠ ngày thật).
- Bỏ `localStorage` "mới" của khối việc và lượt tải lại `/my-work` khi mở chuông.
- Intent skill: không có trong môi trường → bỏ bước Intent.

## Tốc độ + compute

- Mở chuông: trước GET `/notifications` + tải lại `/my-work` (khối Việc cần làm) → sau chỉ GET `/notifications` (+ `/push/khoa` sẵn có). Bấm thử đo: `GET /api/push/khoa | GET /api/notifications`.
- Số chuông + "(n)": `tinMoi.n` trong `/my-work` App đã tải — 0 request thêm. `tinChuaDoc` vẫn MỘT câu (đếm bằng `COUNT(*) OVER ()` trước khi cắt 5 dòng); đọc mọi dòng chưa đọc của người đó (chỉ mục user_id) thay vì ≤ 6.
- `thongBaoCua` bỏ biểu thức xếp tin việc (ORDER BY gọn hơn).
- Mảnh `HopChuong` vẫn nạp lười khi bấm chuông; bản mới ngắn hơn (408 → ~270 dòng).

## Phép kiểm

- `TB3 B2 link tin việc`: `khoaDongGiao` đảo `KHOA_GIAO` (8 loại), `duongTinViec` phụ trách / theo dõi, luồng thật bật Khẩn việc Trao đổi với PH → tin người phụ trách `?viec=bao-ph:<id>`; quá hạn ≥ 7 ngày `theo-doi=loai:id`.
- `CHUONG-V2-5` viết lại theo hộp chỉ tin; `TB3 B2 (n)` tiêu đề tab + bản in; `truongTin` tách trường tin; `TB3-2` `tinChuaDoc.n` = số tin chưa đọc thật.
- Bấm thử `scratchpad/pw/bam-chuong.mjs` (GV 7, 9 · 1440 / 1280 / 375): gọn 6 dòng → Xem tất cả → cuộn → mở gom → ‹ → Esc; 0 lỗi console; không bấm ✓ / Đã xem hết (không ghi DB).
