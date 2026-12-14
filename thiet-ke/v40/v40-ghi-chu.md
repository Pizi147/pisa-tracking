# v40 · N234 + N235 — Bảng vận hành · Admin theo dõi Báo cáo PH · Chuông — ghi chú mockup

Nguồn: `docs/superpowers/specs/2026-12-16-n234-bao-cao-ph-chuong/01-thiet-ke.md` mục 5–9 (#2961). Model: Opus 5.5 · high.
**Chờ chủ SP duyệt** — duyệt rồi mới code.

Mở: `python -m http.server 8740 --directory thiet-ke` → `http://localhost:8740/v40/v40.html?k=a1` (`&mau=sang` cho nền sáng).
34 khung: a1–a11 + ma1–ma3 · b1–b7 + mb1–mb3 · c1–c7 + mc1–mc3. Hôm nay thứ Hai 04/01/27 (W1 JAN), chi nhánh Monbay, tên giả.
Nền: a dựng lại form `BangVanHanh.tsx` + v32 `bang-van-hanh.html`; b, c dựng trên `2026-12-12-nhac-viec` (trang Công việc, hộp chuông) + `v23.css`.
`v40.css` chỉ dùng token sẵn có. Nền vàng ở cột trái = chú thích, không lên web.

## 1. Truy vết đặc tả → khung → thành phần

| Đặc tả | Khung | Thành phần |
|---|---|---|
| 5 · Mỗi người một dòng, giữ ▸ tách vai, lọc vai, tìm, chi nhánh, khoảng tuần, Xuất, hàng chân "Chưa có người giữ" | a1, a2, a7, ma1 | bảng `.bc`, hàng lọc, `tfoot` |
| 5 (sửa 16/12) · **Mọi số theo khung đang lọc**: 5 cột nhóm (chưa làm, quá hạn đỏ trong ngoặc) + Chưa làm · Quá hạn · % quá hạn | a1, a5 | `thead` 2 tầng: "Chưa làm (quá hạn)" trên 5 nhóm · "Trong khung" trên 3 cột; không còn chữ "Hôm nay", bỏ chữ "việc" dưới Chưa làm / Quá hạn |
| 5 · % quá hạn = (muộn + đang quá hạn) ÷ tới hạn trong khung; không có → "—" | a1, a5, a6 | ô % + dòng phụ "trễ / tới hạn" |
| 5 · Dải số "Chưa làm · trong khung" · "Quá hạn · trong khung" · "% quá hạn · trong khung" | a1, a4 | 3 thẻ `.o-kpi`; bấm Quá hạn → panel "Quá hạn · trong khung" (a4) |
| 5 · Bấm ô số → panel việc lọc theo nhóm (giữ panel hiện có) | a3, ma2 | panel 720 / toàn màn, tab Chưa làm · Quá hạn · Trễ · Đã xong, ô Nhóm |
| 5 · Rỗng / tải / lỗi | a8–a11, ma3 | khung xương, câu rỗng, thẻ lỗi + Thử lại |
| 6 (sửa 16/12) · Việc THEO DÕI: một dòng = một đợt + một hạn; dòng: số lớp · tên đợt · "n lớp thiếu" + tối đa 3 mã lớp, "+k lớp" · hạn | b1, b7, mb1 | `.w-dong.ad` / `.w-the.ad`; mẫu "+2 lớp" ở Báo cáo tháng (5 lớp thiếu) |
| 3 (sửa 16/12) · Báo cáo FT = tháng / tuần: đợt "Báo cáo tháng · Tháng 12"; đợt QL thêm cho vài lớp FT = "Báo cáo tuần · W3 DEC" — việc riêng | b1, mb1, c2, mc2 | dòng đợt `w3` (2 lớp, thiếu MB FT 113) + tin sáng riêng |
| 6 (sửa 16/12) · Hạn = hạn chung của đợt (tháng: ngày 30 → 30/12/26), không "dời từ"; qua hạn → đỏ nhưng không tính vào "n quá hạn" đầu trang; lớp có hạn sửa riêng → dòng riêng; lớp thường hạn dòng = ngày muộn nhất nhóm | b1, b2, b4, mb1 | hạn đỏ "● 30/12/26"; dòng `w3s` "Báo cáo tuần · W3 DEC · 1 lớp" hạn 08/01/27 + "hạn sửa riêng" |
| 6 · Panel đợt: "13 / 18 lớp đủ · 5 lớp thiếu" (một hạn ở đầu, bỏ "Hạn GV"), lớp thiếu trước, thanh "đủ n / m phần", phần thiếu + người giữ + thiếu k HV + quá n ngày | b2, b4, mb2 | `.tien`, `.ds-lop`, `.lop-d` |
| 6 · Bấm lớp → đổi nội dung CÙNG panel, "‹ tên đợt" quay lại; "Mở tab Báo cáo ›" | b3, mb3 | bảng phần × HV (`table.mt`), nút quay ở đầu panel |
| 6 · Tự xong khi đủ hết; một tin khi xong | b5, c6 (tin 28/12) | thẻ `.bao-xong`, dòng gạch ngang ở Đã hoàn thành |
| 6 · Tin sáng mỗi đợt mỗi ngày | b6, c2, mc2 | tin "Báo cáo tháng · Tháng 12: 5 lớp chưa đủ" + 3 mã + "+2 lớp" |
| 7 · Số "(n)" ở tab trình duyệt + chấm chuông = tin mới từ lần mở trước; mở → 0 | c1 → c2, mc1 → mc2 | thanh tab giả `.tab-tr` |
| 7 · Tin chưa đọc nền sáng + chấm tới khi bấm / "Đã xem hết" | c2, c7 | `.tb-dong.moi` |
| 7 · 3 tab Tất cả · Đang theo dõi · Đã đánh dấu; "Xem tất cả" cùng 3 tab | c2–c6, mc2 | `.tb-tab` |
| 7 · Nút đánh dấu (bookmark, aria-label + title "Đánh dấu"; bấm lại bỏ) | c2–c4 | `.dd[aria-pressed]` |
| 7 · Hộp ~480 (1440), toàn màn (375) | c2, mc2 | `.tb-hop` |
| 8 · Đã đánh dấu rỗng | c5, mc3 | câu rỗng + gợi ý icon |

BỎ: Phân tích › Giáo viên (về bảng cũ, không vẽ), đổi tên báo cáo (chỉ chữ), tin rời `bc_ph_du` (đặc tả bỏ).
GIỮ: mọi thao tác cũ của Bảng vận hành, panel số, trang Công việc, hộp chuông (bảng 2).

## 2. Thao tác TRƯỚC → SAU

| Chỗ | Trước | Sau |
|---|---|---|
| Bảng vận hành · cột | Chưa làm, Quá hạn, Trễ, Xong… theo người | 5 nhóm việc (số + quá hạn trong ngoặc) + Chưa làm · Quá hạn · % quá hạn — mọi số theo khung đang lọc |
| Bảng vận hành · bấm ô số | panel việc của người | như cũ, thêm ô **Nhóm** đã chọn sẵn nhóm của ô (đổi được, "Mọi nhóm" bỏ lọc) |
| Bảng vận hành · ▸ tách vai, lọc vai, tìm, chi nhánh, khoảng tuần, Xuất, chân "Chưa có người giữ", xếp cột | có | giữ nguyên |
| Admin · Công việc | việc Head quá hạn (N231 ③) + tin rời "lớp X đủ" | MỘT việc theo dõi mỗi đợt (mỗi hạn) trong tab Báo cáo PH, hạn chung của đợt, không tính vào số quá hạn đầu trang; tin rời bỏ, thay bằng tin sáng + một tin khi xong |
| Admin · Hoàn thành việc | bấm Hoàn thành | **không có nút**: việc tự xong khi đủ lớp, tự mở lại khi lớp thiếu lại |
| Chuông · số | chấm số = tin chưa đọc | chấm + "(n)" tab trình duyệt = tin mới từ lần mở trước; mở chuông → 0. Tin chưa đọc vẫn nền sáng |
| Chuông · lọc | không tab | 3 tab; mỗi tin thêm nút đánh dấu; tin đã đánh dấu không bị dọn |
| Chuông · "Đã xem hết", ✓ từng tin, "Xem tất cả", bấm tin mở việc | có | giữ nguyên |

Không mất thao tác nào.

## 3. [XM] — PTA chốt 16/12

| XM | PTA chốt |
|---|---|
| A1 ⓘ đầu thẻ | giữ ⓘ như web |
| A2 "Chưa làm" | chủ SP 16/12 thay: mọi số theo khung đang lọc (xem đề bài A2 mới) |
| A3 khung mặc định | giữ N122 (tháng hiện tại), không đổi luật; mockup để khung mẫu W1 DEC – W1 JAN |
| B1 tab Tất cả Admin | giữ việc GV |
| B2 lớp thường | gom theo tuần hạn |
| B3 panel đợt không ⋯ / Hoàn thành | nhận |
| B4 tiêu đề cột | "Việc" chỉ ở tab Báo cáo PH; tab khác giữ "HV" (đã sửa) |
| C1 tin vào Đang theo dõi | nhận |
| C2 số chưa đọc chỉ ở tab Đang theo dõi | nhận |

Chủ SP 16/12 (sau khi xem ảnh): Bảng vận hành mọi số theo khung; việc Admin là việc theo dõi (hạn chung đợt, không tính quá hạn đầu trang, hạn sửa riêng → dòng riêng, tối đa 3 mã lớp + "+k lớp", bỏ chữ "còn").

Sửa nhỏ cùng đợt: panel mở → hàng tab Công việc giữ một dòng (thu khoảng cách, hẹp thì cuộn ngang); tên đợt cùng vị trí mọi dòng.

Đề bài gốc của từng [XM]:

1. **[XM-A1] ⓘ ở đầu thẻ Bảng vận hành** (a6): L15 (07/12) "trợ giúp = nút ? đầu trang, không ⓘ trong panel". Đây là thẻ trang Phân tích (không phải panel), giữ như web. Muốn dời vào "?" thì PTA chốt.
2. **[XM-A2] Định nghĩa "Chưa làm"** (chủ SP 16/12): mọi số theo **khung đang lọc** — Chưa làm = việc hạn trong khung chưa xong + việc quá hạn từ trước khung còn mở (như DK_SQL web nay); "Quá hạn" là phần đã qua hạn của số đó. Bảng không còn chữ "Hôm nay".
3. **[XM-A3] Khung mặc định**: N122 mặc định tháng hiện tại → ngày 04/01 khung gần rỗng nên % "—" hàng loạt. Mockup dùng W1 DEC – W1 JAN để có số. Đề xuất: mặc định 4 tuần gần nhất.
4. **[XM-B1] Tab "Tất cả" của Admin** (b7) có còn việc của GV (điểm, lịch thi…) như nay không — mockup giữ (Admin vẫn có việc Điểm, Lịch thi của chính mình).
5. **[XM-B2] Lớp thường gom theo tuần hạn** (đặc tả 9, chọn mặc định): "Báo cáo Progress · W2 JAN · 4 lớp". Theo tháng sẽ ít dòng hơn nhưng hạn lệch tới 3 tuần → không đúng hạn.
6. **[XM-B3] Panel đợt không có ⋯, không có Hoàn thành** (việc tự xong). Nếu Admin cần "bỏ qua đợt này" thì đó là "Không cần báo cáo đợt này" ở tab Báo cáo (đã có), không thêm nút.
7. **[XM-B4] Tiêu đề cột trang Công việc của Admin**: cột 2 "HV" → "Việc" (dòng đợt không có HV).
8. **[XM-C1] Tin vào "Đang theo dõi"**: chọn theo việc mình **đã giao hoặc đang theo dõi**: bình luận, đã xong, đổi hạn, đề nghị hạn, được duyệt của việc đó. Còn ở "Tất cả": việc mới giao cho mình, nhắc tên, tin sáng Báo cáo PH, SOS… Chỗ gửi chưa chắc (vd "Được duyệt" khi mình là người xin) → để "Tất cả".
9. **[XM-C2] Chỉ tab "Đang theo dõi" mang số chưa đọc** (Tất cả trùng số chuông; Đã đánh dấu không cần).

## 4. Tốc độ + compute (theo đặc tả, mockup không đổi)
- a: cùng MỘT GET `/phan-tich/van-hanh`; chia nhóm bằng `mucCuaViec` trên dữ liệu đã đọc.
- b: việc đợt tính từ sổ nghĩa vụ + `lopDuBaoCaoPh` theo lô; chi tiết lớp nạp khi bấm; tin sáng chạy trong lượt đêm sẵn có.
- c: số chuông trong `/my-work`; đánh dấu = một cột trên `notifications`; mở chuông = một câu ghi `chuong_xem_luc`.

## 5. Critique + audit

- Critique impeccable (A thiết kế + B detector / đo): **28/40, không P0 / P1 còn lại** (A chấm 26 trước sửa).
- Đã sửa: nhóm "Đủ" trong panel đợt gập sẵn; 375 hiện "thiếu k HV"; link chữ ở 375 vùng bấm 44; hạn trong panel ghi dd/mm/yy.
- Không đổi (theo luật web): ô số xanh = bấm được, 0 xám; dấu viền trái dòng đang chọn; đỏ cho quá hạn; mã phần S / W / R.
- Thấp điểm còn lại: h7 không có "nhắc tất cả" (luật không thêm nút) · h10 ⓘ đầu thẻ = [XM-A1].
- Audit: 0 tràn ngang ở 34 khung, 0 chữ nhỏ dưới tương phản 4,5, chữ < 11 px chỉ có mũi xếp ▲▼, vùng bấm 375 ≥ 44 (đo cả `::after`).
