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
| Phụ trách / Hạn việc đã xong: sửa như lúc đang làm (chủ SP 09/12 chiều "bấm chỗ nào sửa chỗ đấy, đúng người là được") — việc vẫn xong, chuông "A đã sửa hạn / đổi phụ trách: X"; việc đã bỏ / Vận hành đã dừng vẫn chặn; quyền giữ nguyên (đổi người chỉ người quản lý) | `giaoViec.ts` `conSua` (dùng cho `coTheSuaHan` · `doiPhuTrach` · `suaHan` · `doiDuoc`) · `baoPhTvv.ts` · `phoiHop.ts` · `sosCha.ts` · `mgmttasks.ts` (`canDoiNguoi` / `canSuaHan` chỉ chặn `stopped`) |
| Dòng "Trao đổi với PH" đã xong mang `viecId` | `viecDaXong.ts` (bấm dòng → panel tại chỗ, trước sang hồ sơ HV) |

## Web — thao tác TRƯỚC → SAU

| Trước | Sau | Lý do |
|---|---|---|
| Bấm lại Hoàn thành: toast "Đã mở lại việc", title "Bấm để mở lại việc" | toast "Bỏ hoàn thành · <việc> · Hoàn tác", title "Bấm để bỏ hoàn thành" | chủ SP: không có "Mở lại" |
| Bỏ hoàn thành: hạn cũ (có thể đã qua) | hạn mới hiện ngay trên khối (vd 10/09 → 17/09) | luật hạn +3 |
| Bỏ hoàn thành việc mở từ "Đã hoàn thành": đầu panel vẫn ghi "Hoàn thành 12/09/26" | dòng đó mất ngay | trạng thái rõ |
| Việc đã xong: Theo dõi khoá | Theo dõi ▾ thêm / bỏ được (✕ từng người, "+ Thêm người") — cả việc giao tay | sửa tại chỗ |
| Việc đã xong: Phụ trách / Hạn khoá (chữ mờ) | Phụ trách ▾ mở hộp đổi người · Hạn bấm-là-sửa + "Đã lưu · Hoàn tác" — cả việc giao tay | chủ SP 09/12 chiều |
| Việc chính SOS đã xong: Mô tả việc chính khoá (panel Công việc + khối Việc chính ở Ý thức) | bấm là sửa (cùng ô) | sửa tại chỗ |
| Dòng "Trao đổi với PH" đã xong: bấm → sang hồ sơ HV | mở panel tại chỗ | xử lý tại chỗ |
| Bấm chuông giao việc (`/cong-viec?theo-doi=loai:id`): vào trang Công việc, KHÔNG mở việc (trang bỏ qua tham số) | vào tab Đang theo dõi + mở panel đúng việc (cả dòng "Vừa xong 7 ngày") | chuông "A đã sửa…" phải dẫn tới việc |

Không mất thao tác.

## [XM] đã làm trong PR này (PTA: "làm được luôn thì làm")

| [XM] cũ | Đã làm | Chỗ |
|---|---|---|
| A2: Bàn giao / Meeting / Đã thực hiện đã xong có chế độ "Sửa" riêng | sửa THẲNG ô: "Lưu" chỉ hiện khi đã đổi (Bàn giao: thêm tự lưu khi rời ô) + toast "Đã lưu · Hoàn tác" về đúng bản trước | `BanGiaoPanel.tsx` · `PanelMeeting.tsx` (cả panel kiểu mới: ô Ngày giờ họp của phần đã xong) · `DaThucHienPanel.tsx` (PATCH `/discipline-measures/:id`) |
| Việc chính SOS đã xong không có trong "Đã hoàn thành" | có (việc chính tôi bấm Hoàn thành) | `viecDaXong.ts` `viecXongCua` mục 4 |
| Link thẳng `?viec=<khoá>` tới việc đã xong (chuông, F5) báo "đã xong hoặc không còn" | tra MỘT việc đã xong theo khoá (`/my-work/da-xong?khoa=`, 1 request, chỉ khi thiếu) rồi mở panel, danh sách sang đúng nhóm | `HoTroHocVienTab.tsx` · `viecDaXong.ts` `LocDaXong.khoa` · `routes/index.ts` |
| Link chuông `theo-doi=loai:id` tới việc không có trong Đang theo dõi (tuyến đã xong / người giữ việc không theo dõi) | mở thẳng panel việc | `TabTheoDoi.tsx` `onThieu` · `HoTroHocVienTab.tsx` `moTheoDoiThieu` |
| Dòng Meeting đã xong (Đã hoàn thành) bấm → sang hồ sơ HV | mở panel Meeting tại chỗ (dòng mang `phoiHopId`, cùng câu) | `viecDaXong.ts` |

### Thao tác TRƯỚC → SAU (thêm)

| Trước | Sau | Lý do |
|---|---|---|
| Bàn giao đã xác nhận: nút "Sửa" → ô mở → "Lưu" / "Huỷ thay đổi" | ô nhận xét sửa ngay; rời ô tự lưu, "Lưu" khi đã đổi; Hoàn tác | chủ SP 09/12; không nút Huỷ (07/12) |
| Meeting đã xong: "Sửa" → ô → "Hoàn thành" / "Huỷ sửa"; panel kiểu mới không sửa được ngày giờ họp | ô Ngày giờ · Kết quả hiện sẵn, "Lưu" khi đổi + Hoàn tác | như trên |
| Đã thực hiện đã xong: ngày / người / mô tả chỉ đọc | ô hiện sẵn (người có quyền), "Lưu" khi đổi + Hoàn tác; không quyền thì chỉ đọc | như trên |
| Khối Phụ trách · Theo dõi · Hạn ở panel hẹp (cửa sổ ~1024): tên Phụ trách đè nhãn Theo dõi | panel < 720 px: mỗi cụm một hàng (như 375); tên dài xuống dòng trong khung | chủ SP 09/12 (ảnh) — `index.css` `@container pn` |

Không mất thao tác ("Mở lại" phiếu Bàn giao giữ).

## [XM] / để sau

- Sửa phần Meeting đã xong qua `/xong` ghi lại `xong_luc` = lúc sửa (có từ trước, "Sửa" cũ cũng vậy) → ngày Hoàn thành trên dòng đổi theo lần sửa. Cần đường sửa riêng ở máy chủ — PR sau.

## Tốc độ + compute

Bỏ hoàn thành `TRAN_HOAN_THANH.moLai` 38 → 27 = đo (main đo 23 — chú thích trần cũ ghi 18 là sai): +4 câu chuông người theo dõi (3 câu đọc người nhận: hành trình, cấu hình, `viec_theo_doi` + 1 câu ghi lô `notifyLo`, không theo số người); hạn chỉ đọc lại khi vừa dời. Mục tiêu PTA ≤ 22 thấp hơn cả main — không đạt mà không bỏ chuông (luật chủ SP).
Sửa Hạn / Phụ trách việc đã xong: bằng việc đang làm (không thêm câu, chuông thay cho chuông giao / hạn thường).
Web: không thêm request (hạn mới lấy từ khối máy chủ trả về; link chuông dùng danh sách Đang theo dõi đã tải).
`/my-work/da-xong`: +1 câu (việc chính `viec_sos_cha.xong_boi = tôi`), trần `tocDoDuong.ts` còn đủ. Link thẳng tới việc đã xong: +1 request `da-xong?khoa=` CHỈ khi việc không có trong danh sách đã tải.

## Phép kiểm

`server/src/tests/prSuaViecXong.tests.ts` SVX-1 … SVX-7 (việc chính đã xong + `khoa=` + Meeting mang `phoiHopId`; bỏ hoàn thành hạn qua / còn, chuông gộp 30 phút, việc tay, Theo dõi · Hạn · Phụ trách việc đã xong + việc đã bỏ 400, `viecId` dòng đã xong). Sửa theo luật mới: `prHangMuc` R2-C13 (Hạn việc đã xong mở, đã bỏ chặn) · `prN167Quyen` N167-7 (người giao sửa hạn: đã xong 200, đã dừng 400).

## Bấm thử (DB demo cục bộ, ảnh scratchpad `anh-svx\`, không commit)

- TVV Vũ Hồng Nhung (30) · `bao-ph:42` đã xong, hạn 10/09: Theo dõi ▾ mở (✕ + "+ Thêm người") → bấm Hoàn thành → "Đang làm", hạn 17/09, toast "Bỏ hoàn thành · Trao đổi với PH · Hoàn tác", DB `han_chon = 2026-09-17`, chuông cho GVCN (32) + Head (5): "Vũ Hồng Nhung đã bỏ hoàn thành · …". Ảnh `svx-truoc-1440` · `svx-theodoi-1440` · `svx-sau-1440`.
- GVCN Lê Minh Khoa (8) · `sos_cha:143`: Hoàn thành → ô Mô tả việc chính vẫn bấm-là-sửa (1440 + 375), lưu → chuông 6 người "đã sửa mô tả". Ảnh `svx-sos-1440` · `svx-sos-375`.
- TVV (30) · `bao-ph:42` đã xong: Hạn bấm → ô ngày, gõ 20/12/2026 → "✓ Đã lưu · Hoàn tác", việc vẫn "Hoàn thành", DB `trang_thai = xong`, chuông Head (5) + GVCN (32) "Vũ Hồng Nhung đã sửa hạn · …"; Phụ trách ▾ mở hộp "Đổi người phụ trách" (1440 + 375; hạn trả về 10/09). Ảnh `svx-pt-*`. QT (1) · Vận hành #12 đã xong: `canDoiNguoi` + `canSuaHan` true.
- GVCN Mạc Thùy Linh (32): `/cong-viec?theo-doi=bao_ph:39` (đang làm) và `bao_ph:41` (đã xong) → tab Đang theo dõi + panel đúng việc.
- XM (bấm thử 09/12): GVCN (8) `?viec=sos_cha:143` đã xong → mở panel; `tt=da` có dòng "MT1 · SOS". QT (1) `?theo-doi=da_thuc_hien:22` → panel Đã thực hiện, ô Mô tả sửa → Lưu → Hoàn tác trả đúng chữ. BPXL (33) `?viec=meeting_xep_lich:7` đã xong → panel, đổi giờ 09:00 → 10:30 → Lưu → Hoàn tác về 09:00. QT (1) Bàn giao lệnh 10 đã xác nhận: không nút "Sửa", gõ → "Lưu" → Hoàn tác khớp bản cũ. Khối đầu panel đo 1024 / 1280 / 1440 / 375: không chữ tràn / đè. Ảnh `kgv-*` · `bg-*`.
