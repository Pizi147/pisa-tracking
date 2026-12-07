# Bàn giao — Điểm đầu vào: Grammar + W1 / W2 (C2 · F09 · N144)

Session code `diem-dau-vao` (Opus 5.5 · high). Trạng thái (07/12 khuya): **PR1 = #2698 nháp (máy chủ + migrate). PR2 = #2699 nháp (xếp chồng trên PR1, giao diện + Xuất Excel). Ảnh cặp xong (`docs/anh/diem-dau-vao/`, 29 ảnh, bảng ở khop-khac). Check ở đỉnh #2699 (tính cả #2698): EXIT 0 (xem dòng cuối). Chờ chủ SP duyệt ảnh cặp; khi merge đổi đích PR2 sang main.**

## Hiện trạng đã kiểm (07/12, main 77c6948)

- Đầu vào ghi ở `learning_cycles`: `baseline_score` (Overall) + `baseline_listening/reading/writing/speaking` (REAL band) hoặc
  `baseline_attempt_id` (MT0 / MT liên kết). W chỉ một cột gộp.
- **Lớp thường hiện KHÔNG có điểm đầu vào**, chặn ở mọi đường: `students.ts` updateStudent ("Lớp thường không có điểm đầu vào."),
  `intake.ts:312` (bỏ qua cột), `suaCaLop.ts:195`, form `StudentManagePanel.tsx:307` (`coDauVao = !cycle.ratio`), `classes.ts:681` (`dauVao` null cho lớp thường).
- MT0 liên kết: `profile.ts:666` trả `bands` = band gộp của lượt (W gộp), dù lượt có sẵn ô `writing1` / `writing2` (`scoresOf`).
- Hồ sơ lớp FT (`BangHoSoLop.tsx:343`) đã lấy "lượt mới nhất + 2 lượt trước; thiếu thì Đầu vào" — tức 3 mốc tính cả đầu vào; MT0 liên kết
  thì `dauVao` null và MT0 nằm trong lượt (không đếm trùng). Dòng Đầu vào gộp ô W1 · W2 (colSpan 2).
- Nơi đọc / ghi đầu vào: `students.ts` (Sửa thông tin), `intake.ts` (Thêm HV + Dán Excel), `suaCaLop.ts` (Sửa cả lớp — chỉ Overall),
  `classes.ts` (bảng lớp), `profile.ts` (hồ sơ HV + đường đi kỹ năng), `loTrinh/banChup.ts` + bảng `ban_chup_lo_trinh` (lịch sử khi đóng lộ trình),
  `tongKet.ts` / `NganTongKet.tsx` (tổng kết), `lichSuSua.ts` (nhãn nhật ký), `luatLoTrinh.ts` / `buocTiep.ts` (chép sang lộ trình mới).

## Thiết kế

### Dữ liệu (migrate, chỉ THÊM cột — không đổi dòng cũ)
- `learning_cycles`: `baseline_writing1 REAL`, `baseline_writing2 REAL`, `baseline_grammar TEXT`.
- `ban_chup_lo_trinh`: `dau_vao_w1 REAL`, `dau_vao_w2 REAL`, `dau_vao_grammar TEXT` (lịch sử giữ đủ).
- `baseline_writing` GIỮ nghĩa "band W": nhập W1 + W2 → máy chủ tính W = `writingBand(w1, w2)` (công thức 1:2 sẵn có) và ghi vào đây, để
  Overall / chart / SOS cũ đọc như trước. Dữ liệu cũ chỉ có W: W1 / W2 để trống, **không tự chia**; giao diện ghi "W 6.0 (gộp)".
- Đếm dòng trước / sau trên bản chép thật (`mig.sqlite`): số dòng `learning_cycles`, `ban_chup_lo_trinh`, số dòng có `baseline_writing` khác null — phải bằng nhau.

### Grammar
- Chuỗi tự do, trim, 1 dòng, tối đa 20 ký tự (vd `35/50`, `70%`); trống = xoá. Không quy band, không vào Overall / SOS / chart band / Phân tích.
- Ghi bằng khoá riêng `dauVaoGrammar` trong `PATCH /students/:id` — KHÔNG gỡ liên kết MT0 (ghi Overall / band tay hiện đặt `baseline_attempt_id = NULL`).
- Nhật ký: `lichSuSua.ts` thêm `baseline_writing1` "Đầu vào W1", `baseline_writing2` "Đầu vào W2", `baseline_grammar` "Đầu vào Grammar" (kiểu chữ).

### API
- `PATCH /students/:id` `dauVao`: nhận thêm `writing1`, `writing2` (band 0–9 bước 0.5); `writing` cũ vẫn nhận (đường cũ / Excel). Đủ L R S + (W1 W2 hoặc W) → Overall tự tính.
- Intake (Thêm HV + Dán Excel): thêm cột `entryWriting1`, `entryWriting2`, `entryGrammar`; cột W cũ giữ (mẫu Excel cũ vẫn dán được).
- `GET` hồ sơ HV (`profile.ts` baseline) + `/roster` lớp (`dauVao`): thêm `writing1`, `writing2`, `grammar`. MT0 liên kết: W1 / W2 lấy từ ô điểm
  `writing1` / `writing2` của lượt (đã nạp sẵn — không thêm câu SQL).
- Sửa cả lớp (`suaCaLop`) chỉ có ô Overall: GIỮ như cũ trong PR này (không đổi bố cục lưới) — ghi vào báo cáo.

### Màn (PR 2 — giao diện, sau khi PR 1 merge)
- Sửa thông tin + Thêm HV: ô W thay bằng W1 · W2 + ô Grammar (chữ) — "thêm ô theo mẫu sẵn có", không cần mockup.
- Hồ sơ lớp FT (`BangHoSoLop`): dòng Đầu vào tách W1 / W2 khi có; chỉ W gộp thì giữ ô gộp như hiện nay. Grammar FT: không vào chỗ W.
- Hồ sơ HV: dòng / chip đầu vào tách W1 / W2; Grammar hiện cạnh (FT) / ở chỗ W (lớp thường). Hồ sơ HV hiện đủ, MT0 liên kết không lặp.
- `NganTongKet` + xuất: thêm W1 / W2 / Grammar theo cột sẵn có.

### Tốc độ + compute
- Không câu mới: thêm cột vào SELECT đang có (`classes.ts:281`, `profile.ts`, intake INSERT). Đo `/roster`, hồ sơ HV, PATCH trước / sau bằng `tocDoDuong.ts`.

### Chia PR
1. Máy chủ + migrate + phép kiểm (Grammar, W1/W2 → W, dữ liệu W cũ giữ nguyên, MT0 trả W1/W2, Grammar không gỡ MT0, lịch sử bản chụp) — ghi lệnh deploy.
2. Giao diện (ô form, hồ sơ lớp FT, hồ sơ HV, tổng kết) — ảnh cả màn 1440 + 375 trước | sau.

## Quyết định PTA Plan (07/12)

- **XM-1:** lớp thường CÓ đầu vào L · R · Grammar · S (L R S band tuỳ chọn, + Overall tuỳ chọn; không W / W1 / W2 — cột W Excel bỏ qua có lưu ý; chỉ Grammar vẫn lưu).
  Mở chặn ở mọi đường (updateStudent, intake, suaCaLop, form, roster). Dòng Đầu vào ở `BangDiemLopThuong` = thêm dòng theo mẫu sẵn có, KHÔNG cần mockup — PR2, duyệt qua ảnh cặp.
- **XM-2:** form chỉ W1 · W2; W gộp cũ hiện "W 6.0 (gộp)" + hai ô trống; đủ W1 + W2 thì máy chủ tính W bằng chung `writingBand` của MT.
  Excel: giữ cột W (gộp) VÀ thêm cột W1, W2, Grammar (nhập hàng loạt + xuất); có W1 + W2 thì cột W cùng dòng bỏ qua có lưu ý.

## Tiến độ PR1
- Migrate `server/src/migrate/prDauVao.ts`: bản chép mig.sqlite (02/12) — learning_cycles 1109 → 1109, baseline_writing khác null 232 → 232 (tổng 1132,5 giữ), ban_chup_lo_trinh 262 → 262; chạy lần 2 không làm gì.
- Phép kiểm mới `prDauVao.tests.ts` (DV-0…7); sửa phép kiểm luật cũ: prSl SL-1, prOv3a OV3a-3, prNhap NHAP (3), prNt NT-1, run.ts [12.1].
- Lớp thường dán cột Overall → bỏ qua có lưu ý (lưới lớp thường không có ô Overall).

## Tiến độ PR2 (giao diện, nhánh chồng `claude/diem-dau-vao-pr2`)
- Lưới Thêm HV: FT Overall · L · R · W1 · W2 · W · S · Grammar; lớp thường L · R · Grammar · S. Dán KHÔNG tiêu đề giữ thứ tự 12 cột cũ,
  W1 · W2 · Grammar nối sau Tuần bắt đầu (file cũ không lệch cột, không báo thiếu).
- Sửa thông tin: FT L R W1 W2 S (+ Overall khi thiếu) + Grammar, "W x (gộp)" khi chỉ có W cũ; lớp thường L R Grammar S. Grammar gửi `dauVaoGrammar`.
- Hồ sơ lớp FT (`BangHoSoLop`): dòng Đầu vào tách W1 / W2 khi có. Bảng lớp thường (`BangDiemLopThuong`): dòng Đầu vào, Grammar ở cột W (FOU: G+V).
  Ngăn Tổng kết: W1 / W2 + Grammar; lớp thường "L · R · Grammar · S".
- Xuất Excel (chủ SP 07/12 "có đủ hết"): danh sách HV có cột chọn "Điểm đầu vào" = 8 cột OVR · L · R · W1 · W2 · W · S · Grammar, có trong mẫu Kết quả Test; MT0 liên kết lấy điểm lượt. Đặt ở PR2 (không cần migrate; PR1 đang chờ check). Phép kiểm DV-8, F15-7 sửa; nhóm prDauVao,prOv15f,prNhap,prNt,prSl 457/457 đạt.
- Ảnh cặp: lưới FT 1440 đã vừa (16cc53f0b), nhãn Xuất danh sách một dòng (d38aa2c2a). Check lần 1 EXIT 1 (SL-6 bề rộng, PR-DH 6 fmtBand, UX3 placeholder) → sửa ở commit kế; check lần 2: chỉ kiem-band (toFixed ≠ fmtBand, N53) → 7ed2b5d96 trả fmtBand, PR-DH (6) chỉ cấm kỳ vọng. **Check lần 3 ở 7ed2b5d96: EXIT 0, 6726 phép đạt, tốc độ 93 đạt, kiem-* đều ok (SQLD bỏ qua — không có sqld trên máy). Một check tính cả #2698 (PR2 chứa PR1).**

## N153 ⑤ (08/12, commit 1e4237c70 trên pr2)
- Sửa cả lớp lớp thường: ô Đầu vào L / R / Grammar / S. Dòng Thi thật hồ sơ HV: từng ô L · R · W · S · OVR.
- FT / lớp thường KHÔNG tráo — chỉ đổi nhãn ảnh. Môn học lớp thường: [XM] chờ PTA.
- Kiểm: prSl 396 · prDauVao + prDh + prSvLoTrinh 432 đạt; typecheck sạch. Chưa check đầy đủ.

## N155 (08/12, nhánh `claude/n155-mon-lop-thuong`, xếp chồng trên pr2)
- Lớp thường chọn môn = môn chương trình ở Sửa 1 HV, Sửa cả lớp, đầu hồ sơ; bỏ môn hệ quả như FT. Chi tiết + [XM] ở khop-khac mục N155.
- Thêm HV ô Môn cả lô; bài đã chấm môn bỏ ra khỏi kết quả + SOS; bàn giao lọc môn (fe607a1bb). Kiểm: prMonDangKy (+ MDK-N155b), prSl, prDauVao, prSvLoTrinh đạt; typecheck sạch. Chạy lẻ keHoachTest đỏ 5 phép thiếu seed (không liên quan). Chưa check đầy đủ.

## Chủ SP duyệt 08/12 trừ 2 điểm (pr2 d0660f532 → 251ad29c8, merge lên n155)
- Tổng kết HV FT: hàng cuối = Thi thật so đầu vào (bỏ MT cuối). Cân đối cột: bảng MT, Thêm HV (tổng 1396), Môn lớp thường Sửa cả lớp.
- Rà ảnh can-doi 08/12 (PTA): Tổng kết lớp bỏ MT cuối; thẻ Thi thật một hàng; lề bảng lớp thường; ô band đủ 6.5, tiêu đề lưới Thêm HV không tràn; Case "Reading". Kiểm: prMonDangKy + prSl + prDauVao + prSvLoTrinh 472 đạt; typecheck sạch. Ảnh: docs/anh/diem-dau-vao/can-doi (không commit).
