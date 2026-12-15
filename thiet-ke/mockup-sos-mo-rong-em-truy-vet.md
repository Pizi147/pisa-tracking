# Đang SOS · mở rộng một em — truy vết mockup (17/12)

Mockup: `thiet-ke/mockup-sos-mo-rong-em-2026-12-17.html` (nền tối, 1440 + 375). Thiết kế: `docs/superpowers/specs/2026-12-17-sos-mo-rong-em-design.md`.
Nền trang = ảnh web 15/12 (Học viên & Lớp › Đang SOS, `BangSosGon`). Phần mới = vùng mở dưới hàng, cùng khung `MoRongEm` của hồ sơ lớp
(nền `surface-2` dưới hàng, khối "Kỹ năng" vạch nhấn 3 px, 5 thẻ, tóm tắt kỹ năng), bỏ khối "Điểm theo lượt". Người xem ở mọi khung: GVCN Nhung, ngày 17/12/26.

Ảnh (không commit): scratchpad `anh/` — `a-1440 … g-1440`, `a-375`, `b-375`, `e-375`.

## Truy vết "Đã quyết" → thành phần

| Mục | Đã quyết | Thành phần trong mockup | Khung |
|---|---|---|---|
| 1 | Tên = link hồ sơ · ▾ cạnh tên = mở / đóng · bấm phần trống của hàng = mở / đóng | `.ten-hv` (link) + `.mo-ct` (▾, `aria-expanded`, xoay 180° khi mở, viền nhấn) · hàng `.bs-hang` con trỏ bấm, hàng mở = `.dang-mo` (nền nhấn + vạch trái 3 px như web) | a, mọi khung |
| 1 | Ô "n Case · n PA" cũng mở rộng (thay mở panel) · một em mở một lúc | `.link-btn` có `aria-expanded` / `aria-controls` trỏ cùng vùng `#mo-a` · mỗi khung chỉ một hàng `.dang-mo` | a |
| 2 | 5 thẻ FT: L R W1 W2 S | `.the-kn` 5 cột: Listening · Reading · Writing 1 · Writing 2 · Speaking | a–f |
| 2 | Tên kỹ năng đỏ khi NGƯỜI XEM có việc quá hạn ở kỹ năng đó | `.kn.qua` (chữ `--bad`, tên đọc màn "· quá hạn") — L ở (a); (b) hàng "Quá hạn" nhưng R không đỏ vì quá hạn của GV khác | a, b |
| 2 | "trước → mới" có ✗ theo kỳ vọng | `.s`: số trước mờ + "→" + số mới (`✗` + đỏ khi dưới kỳ vọng) | a–f |
| 2 | Dòng Case: "n Case · n PA" / "Chưa có PA" / "Không Case" | `.c` — cả ba dạng; "Chưa có PA" đỏ (việc cần xử lý, có chữ) | a, b, d |
| 2 | Lớp thường: thẻ theo môn của lớp | (g) 3 thẻ L+S · R+W · Grammar, điểm "✓ / ✗ 14/20", khối tên "Môn" | g |
| 3 | Chọn sẵn: việc tiếp quá hạn → kỹ năng SOS đầu tiên có Case → kỹ năng SOS đầu tiên; không mở ra trống | (a) L chọn sẵn vì việc quá hạn · (f) R chọn sẵn = kỹ năng SOS đầu có Case · mọi khung mở ra đều có chi tiết | a, f |
| 4 | Chi tiết chỉ chữ: tên · phụ trách · Hồ sơ HV › · Xem chi tiết; Điểm / Case / PA / Tiếp / Kết quả PA | `.ct-dau` (h4 + `.tag` phụ trách + 2 nút mép phải, như `TomTatKn`) · `dl.dl` nhãn mờ 12 \| giá trị 14 | a–g |
| 4 | Nhiều Case cùng kỹ năng: mỗi Case một khối, Case đang chạy trước | `.cac-case`: 1440 hai khối cạnh nhau (vạch dọc giữa), 375 xếp dọc; nhãn "Case 1/2 · 2/2"; Case xong ghi "· đã xong", PA "xong", Kết quả PA màu theo kết quả | b |
| 4 | "Xem chi tiết" mở panel một em với Case đó mở sẵn | nút chính `.nut-chinh` "Xem chi tiết" (ghi chú khung b: Case đang chạy) | a, b, d–g |
| 4 | Kỹ năng không Case: "Không có Case" + Hồ sơ HV › (+ "+ Case" theo quyền) | (c) Writing 1: "Không có Case", "Hồ sơ HV ›" thành nút chính, "+ Case" nút thường, không phụ trách | c |
| 5 | Mã tuần; ngày chỉ cho hạn cụ thể `dd/mm/yy` | "mở W3 OCT", "W1 DEC" · hạn "10/12/26", "19/12/26" | mọi khung |
| 6 | Case / PA từ `DongSos.cases` (0 request); điểm từ `GET /hoc-vien-lop/em/:id` | (e) Case hiện ngay khi điểm còn tải / lỗi | e |
| 7 | Đang tải điểm: chỉ dòng Điểm chờ, Case hiện ngay | (e) trên: thanh mờ ở số thẻ + dòng Điểm (`aria-busy`, "Đang tải điểm" cho trình đọc màn) | e |
| 7 | Lỗi tải điểm: "Chưa tải được điểm · Thử lại", Case vẫn dùng được | (e) dưới + 375 (e): số thẻ "–", dòng Điểm đỏ + nút "Thử lại" (`role=alert`) | e |
| 7 | Chỉ 1 lượt → một số, không "→" | (f) thẻ một số, dòng Điểm "MT1 ✗ 4.0 · kỳ vọng 5.0" | f |
| 7 | 375: thẻ chỉ số, chi tiết một cột, nút cao 44 px | 375 (a)(b)(e): thẻ L R W1 W2 S chỉ số, nút Hồ sơ HV › / Xem chi tiết chia đôi cao 44, ▾ 44 px | 375 |
| Không làm | Không đổi mở rộng hồ sơ lớp · không thao tác ghi trong vùng · không biểu đồ | vùng chỉ có link / nút mở (Hồ sơ HV ›, Xem chi tiết, + Case mở hộp sẵn có, Thử lại) | — |

## Thao tác TRƯỚC → SAU

| Thao tác | Trước | Sau |
|---|---|---|
| Bấm tên em | mở hồ sơ | giữ |
| Bấm "n Case · n PA" | mở panel một em | mở / đóng vùng dưới hàng (panel vẫn mở được bằng "Xem chi tiết", có Case mở sẵn) |
| ▾ cạnh tên, bấm chỗ trống hàng | — | mở / đóng vùng dưới hàng |
| Việc cần làm (cột) | mở việc | giữ |

## Critique (impeccable)

Bộ dò `impeccable detect`: 52 cảnh báo, đều nhận là **dương tính giả** có lý do — màu / bo / phông nằm ngoài khung DESIGN.md nhưng là token v23 đã duyệt (`--o-nen`, `--bad-nen`, SOS…), Inter cho chữ số (CLAUDE.md), chip / tag cao 22 "đệm chật" là mẫu v23, vạch trái 3 px = `.dang-mo` của web, phần chú thích mockup (nền vàng) không lên web.

| # | Tiêu chí Nielsen | Điểm | Ghi chú |
|---|---|---|---|
| 1 | Hiện trạng thái | 3 | hàng mở, thẻ chọn, đang tải, lỗi đều rõ |
| 2 | Khớp đời thực | 4 | Case / PA / Tiếp / mã tuần đúng từ của trung tâm |
| 3 | Kiểm soát | 3 | ba đường mở / đóng, một em một lúc |
| 4 | Nhất quán | 4 | cùng khung, cùng nút với hồ sơ lớp |
| 5 | Phòng lỗi | 3 | vùng chỉ đọc, ghi qua panel |
| 6 | Nhận ra hơn nhớ | 4 | mở ra thấy ngay Case / PA / việc kế, không bấm thêm |
| 7 | Linh hoạt | 3 | ▾ dùng Tab + Enter; chưa có phím đóng nhanh |
| 8 | Tối giản | 3 | 1440 một Case: nửa phải chi tiết trống (giữ để nút cùng chỗ hồ sơ lớp) |
| 9 | Sửa lỗi | 3 | lỗi tải điểm chỉ ở dòng Điểm + Thử lại |
| 10 | Trợ giúp | 3 | không cần chữ giải thích; nhãn đủ |
| | **Tổng** | **33/40** | không P0 / P1 |

Vấn đề còn lại (P2–P3): khoảng trống bên phải khi một Case (P2) · dòng "Kết quả PA · Chưa có" có thể là nhiễu (P3) · chú thích h1 → h3 khi đọc màn (P3, như web).

## [XM] cần PTA Plan / chủ SP chốt

- **[XM-1] Chữ "quá hạn" ở dòng Tiếp:** thiết kế ghi "quá hạn 10/12/26"; luật NH4 / V22 (DESIGN.md) chỉ tô màu chữ, không chữ "quá hạn". Mockup theo thiết kế (mới hơn). Chọn: giữ chữ hay chỉ "hạn 10/12/26" đỏ?
- **[XM-2] Phụ trách Case:** `CaseTomTat` (danh sách SOS) chưa có tên phụ trách — cần thêm `ownerName` ở `hocVienSos.ts` (cùng câu, không thêm request).
- **[XM-3] Writing 1 / Writing 2:** Case Writing gắn W1, W2 hay cả hai thẻ? Mockup gắn theo Case (W1). Cần luật như `caseKn` của hồ sơ lớp.
- **[XM-4] Case không gắn kỹ năng** (`kyNang = null`): hồ sơ lớp thường có thẻ "Chung"; FT chưa có chỗ. Đề xuất: thẻ "Chung" cuối hàng như `MoRongThuong`.
- **[XM-5] 1 lượt điểm:** hồ sơ lớp dùng "Đầu vào → MT1" khi < 3 lượt. Thiết kế nói "một số, không →". Mockup theo thiết kế; có muốn "Đầu vào → MT1" cho khớp hồ sơ lớp?
- **[XM-6] Kết quả PA chưa có:** hiện "Chưa có" (như "–" ở hồ sơ lớp) hay ẩn dòng? Mockup hiện; Case chưa có PA thì ẩn.
- **[XM-7] PR-18 (Đang SOS xếp theo lớp)** sẽ thêm hàng lớp trên các em; vùng mở rộng không đổi, chỉ thụt theo hàng em.
- **[XM-8] Lớp thường không có Overall:** cột Overall / kỳ vọng ghi "—"; chip SOS lớp thường lấy mức từ `ChipSos thuong` (mockup vẽ viền vàng, không số mức).

## Chốt (chủ SP duyệt 17/12 đêm — "ok duyệt, nhớ là xếp HV theo thứ tự lớp đấy nhé")

| XM | Chốt |
|---|---|
| XM-1 | Theo luật NH4 / V22: chữ "hạn 10/12/26" tô đỏ, KHÔNG chữ "quá hạn" (hàng đã có nhãn "Quá hạn"; `sr-only` vẫn đọc "quá hạn"). Code sửa so với mockup. |
| XM-2 | Thêm `ownerName` vào `CaseTomTat` trong cùng câu ở `hocVienSos.ts`, không thêm request. |
| XM-3 | Dùng lại luật `caseKn` của hồ sơ lớp (một hàm), không viết luật mới. |
| XM-4 | Thẻ "Chung" cuối hàng như `MoRongThuong`. |
| XM-5 | "Đầu vào → MT1" khi < 3 lượt, khớp hồ sơ lớp (một khái niệm một kiểu). Code sửa so với mockup. |
| XM-6 | Theo mockup: có PA chưa kết quả → "Chưa có"; Case chưa có PA → ẩn dòng. |
| XM-7 | **Chủ SP 17/12: HV xếp theo thứ tự lớp** (hàng lớp như PR-18 #2998 đã làm); vùng mở rộng thụt theo hàng em, không đổi thứ tự. |
| XM-8 | Theo mockup: lớp thường Overall / kỳ vọng "—", chip SOS từ `ChipSos thuong`. |
