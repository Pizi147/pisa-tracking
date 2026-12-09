# SVX · Sửa việc đã xong (A1: máy chủ + mở ô nhỏ) — khớp / khác

Luật: `plan.md` dòng 442 — "SỬA (chủ SP 09/12 trưa)": không có "Mở lại" riêng; bấm lại Hoàn thành = bỏ hoàn thành (hạn giữ, đã qua → hôm nay + 3);
việc đã xong sửa tại chỗ, đúng người; mỗi lần sửa → chuông người theo dõi + người giữ việc "A đã sửa … · việc"; PTA chốt gộp 30 phút.
Mockup: không đổi bố cục (đổi hành vi + mở ô sẵn có) — không cần ảnh cặp mockup | web (plan.md 1.3b).

## Máy chủ

| Việc | Chỗ |
|---|---|
| Bỏ hoàn thành: hạn đã qua → hôm nay + 3 (cột hạn + lịch sử hạn); hạn còn thì giữ | `giaoViec.ts` `hanKhiBoXong` · `hoanThanh.ts` `phanDoi` (trả `han` / `hanChon` cho panel) · `mgmttasks.ts` · `buocTiep.ts` |
| Chuông "A đã sửa <mục> · <việc>" khi sửa việc đã xong / bỏ hoàn thành — người theo dõi + người giữ việc, trừ người sửa | `giaoViec.ts` `baoSuaXong` · `sosCha.ts` `baoSuaCha` · `banGiao.ts` · `thiThat.ts` (sửa KQ thi thật đã có) |
| Gộp: cùng người, cùng việc, cùng khung 30 phút → MỘT chuông (cập nhật chữ + về chưa đọc) | `audit.ts`: khoá `gv:*:sua:*` trùng → `created_at` mới, `read_at = NULL` |
| Theo dõi việc đã xong: thêm / bỏ được | `themTheoDoi` bỏ chặn `!v.mo`; cờ `coTheSuaTheoDoi` không còn theo `v.mo` |
| Dòng "Trao đổi với PH" đã xong mang `viecId` | `viecDaXong.ts` (bấm dòng → panel tại chỗ, trước sang hồ sơ HV) |

## Web — thao tác TRƯỚC → SAU

| Trước | Sau | Lý do |
|---|---|---|
| Bấm lại Hoàn thành: toast "Đã mở lại việc", title "Bấm để mở lại việc" | toast "Bỏ hoàn thành · <việc> · Hoàn tác", title "Bấm để bỏ hoàn thành" | chủ SP: không có "Mở lại" |
| Bỏ hoàn thành: hạn cũ (có thể đã qua) | hạn mới hiện ngay trên khối (vd 10/09 → 17/09) | luật hạn +3 |
| Bỏ hoàn thành việc mở từ "Đã hoàn thành": đầu panel vẫn ghi "Hoàn thành 12/09/26" | dòng đó mất ngay | trạng thái rõ |
| Việc đã xong: Theo dõi khoá | Theo dõi ▾ thêm / bỏ được (✕ từng người, "+ Thêm người") — cả việc giao tay | sửa tại chỗ |
| Việc chính SOS đã xong: Mô tả việc chính khoá (panel Công việc + khối Việc chính ở Ý thức) | bấm là sửa (cùng ô) | sửa tại chỗ |
| Dòng "Trao đổi với PH" đã xong: bấm → sang hồ sơ HV | mở panel tại chỗ | xử lý tại chỗ |
| Bấm chuông giao việc (`/cong-viec?theo-doi=loai:id`): vào trang Công việc, KHÔNG mở việc (trang bỏ qua tham số) | vào tab Đang theo dõi + mở panel đúng việc (cả dòng "Vừa xong 7 ngày") | chuông "A đã sửa…" phải dẫn tới việc |

Không mất thao tác. Phụ trách / Hạn của việc đã xong vẫn khoá (PTA: việc giữ ở người đã làm; hạn của việc đã xong không có nghĩa — muốn đổi thì bỏ hoàn thành).

## [XM] / để sau

- [XM] A2 (PR sau): Bàn giao GVCN sửa thẳng ô nhận xét khi đã xong, Meeting, Đã thực hiện — panel đang có chế độ "Sửa / Mở lại" riêng.
- [XM] Việc chính SOS đã xong KHÔNG có trong danh sách "Đã hoàn thành" (có từ trước) → chuông `sos_cha` (`/cong-viec?viec=sos_cha:N`) của việc chính đã xong báo "Việc này đã xong hoặc không còn".
- [XM] Link chuông tới việc nằm trong TUYẾN đã xong (vd Trao đổi với PH · Vi phạm, gộp vào tuyến Vi phạm) chưa mở panel; người giữ việc không theo dõi bấm `theo-doi=` chỉ vào tab Đang theo dõi.
- [XM] Link thẳng `?viec=<khoá>&tt=da` tới việc đã xong (F5 khi đang mở) báo "Việc này đã xong hoặc không còn": tra việc đang mở chưa xét danh sách đã xong 30 ngày (chỉ có khi bấm dòng).

## Tốc độ + compute

Mở lại / bỏ hoàn thành `TRAN_HOAN_THANH.moLai` 28 → 38 câu (đo 28, trước 18: +đọc hạn, +ghi lịch sử hạn, +chuông lô). Chuông: một câu ghi lô (`notifyLo`), không theo số người.
Web: không thêm request (hạn mới lấy từ khối máy chủ trả về; link chuông dùng danh sách Đang theo dõi đã tải).

## Phép kiểm

`server/src/tests/prSuaViecXong.tests.ts` SVX-1 … SVX-6 (bỏ hoàn thành hạn qua / còn, chuông gộp 30 phút, việc tay, Theo dõi việc đã xong, `viecId` dòng đã xong).

## Bấm thử (DB demo cục bộ, ảnh scratchpad `anh-svx\`, không commit)

- TVV Vũ Hồng Nhung (30) · `bao-ph:42` đã xong, hạn 10/09: Theo dõi ▾ mở (✕ + "+ Thêm người") → bấm Hoàn thành → "Đang làm", hạn 17/09, toast "Bỏ hoàn thành · Trao đổi với PH · Hoàn tác", DB `han_chon = 2026-09-17`, chuông cho GVCN (32) + Head (5): "Vũ Hồng Nhung đã bỏ hoàn thành · …". Ảnh `svx-truoc-1440` · `svx-theodoi-1440` · `svx-sau-1440`.
- GVCN Lê Minh Khoa (8) · `sos_cha:143`: Hoàn thành → ô Mô tả việc chính vẫn bấm-là-sửa (1440 + 375), lưu → chuông 6 người "đã sửa mô tả". Ảnh `svx-sos-1440` · `svx-sos-375`.
- GVCN Mạc Thùy Linh (32): `/cong-viec?theo-doi=bao_ph:39` (đang làm) và `bao_ph:41` (đã xong) → tab Đang theo dõi + panel đúng việc.
