# v34 · Công việc — xem việc một người (N141) + Đã hoàn thành có tìm / lọc (N142) — ghi chú mockup

Đề bài: `docs/superpowers/specs/2026-12-06-ra-soat/00-de-bai-chu-sp.md` B1, B3, F06–F08, nghiệm thu T11–T14, T27, T31 · `plan.md` N141, N142 (cùng N85, N100, N105, N113, N135).
Model: Opus 5.5 · high. **Mockup là đề xuất chờ chủ SP duyệt, chưa là luật.** Chủ SP duyệt rồi mới code (session khác).

Mở: `python -m http.server 5480 --directory thiet-ke` → `http://localhost:5480/v34/cong-viec-tra-cuu.html` (liên kết sâu `#mk=b2`).
Dựng TRÊN khung v30 (`../v30/` — danh sách, khung panel, Tuyến, toast, lịch sử) như v33: `v34.js` chỉ thay đầu trang + thanh lọc + danh sách + thêm phần Đã hoàn thành
và lớp phủ panel việc đã xong; `v34.css` chỉ dùng token sẵn có (không màu mới). Vai thêm ở thanh điều khiển: **QT hệ thống**, **Lead TVV**, **Lead BPXL**.

## 1. Luồng (cách Intent `journey`)

Skill Intent chưa nạp trong session này (danh sách skill không có) — phân tích làm tay theo đúng khung Intent: việc phát sinh từ đâu · ai làm · cần gì để làm ngay · đầu ra · bước bỏ được · sửa sai.

**Luồng A — Head muốn biết GV Ninh còn gì chưa làm (N141, T14).**
Phát sinh: họp tuần, GV xin nghỉ, PH phàn nàn. Người làm: Head / GĐCN / QT (GV trong phạm vi); Lead TVV / Lead BPXL (đội mình).
Công việc → **Chọn GV** (hộp: tên + "n việc · m quá hạn" để biết nên xem ai trước) → bấm Ninh → tiêu đề "**Công việc của Bùi Thu Ninh**", danh sách = đúng "Của tôi" của Ninh (cả việc chưa gấp), tab đếm theo Ninh.
Đầu ra: thấy đủ việc + quá hạn của một người; mở việc để đọc hoặc làm theo quyền CỦA HEAD (nhật ký ghi "Vy mở việc · phụ trách vẫn là Ninh" — xem ≠ làm thay, không đăng nhập dưới tên Ninh).
Thoát: **Của tôi** hoặc ✕ cạnh tên (1 bấm). Sai người: bấm lại hộp chọn.
Bước bỏ: không trang "Hồ sơ GV" trung gian, không gõ URL `?nguoi=`.
Phân biệt: **Của GV** giữ nghĩa hiện nay (việc GẤP của MỌI GV — `viecGapCuaGv`): đầu trang ghi "Việc gấp · n việc", có cột Phụ trách, ⓘ nói rõ "muốn xem hết việc của một người: Chọn GV".

**Luồng B — GV cần sửa kết quả một việc đã xong 3 tuần trước (N142, T11, T13).**
Gõ tên HV / mã HV / lớp / tên việc vào ô tìm → phần đang làm lọc ngay; **Đã hoàn thành tự mở** khi đang tìm; tab ghi số KHỚP, tab không khớp mờ; nhóm đang xem không khớp → tự sang nhóm đầu có kết quả.
Bấm dòng → panel việc như thường + hàng "**Hoàn thành 18/11/2026 · Trần Ngọc Hà**" (+ "Phụ trách nay" khi đã đổi người) + Nhật ký mở sẵn (ai giao, ai làm, lần sửa sau khi xong trước → sau).
Sửa: bấm Kết quả / Ghi chú (bấm là sửa, N97) → lưu, nhật ký ghi người sửa. Mở lại: bấm nút **Hoàn thành** ở ô Trạng thái → "Đang làm" (N113), việc về phần đang làm, thông báo + **Hoàn tác**.
Không thấy vì quá khoảng ngày: ô trống nói đúng lý do ("… khớp “W4 OCT” từ 31/10/2026 đến 30/11/2026") + nút **Tìm mọi ngày · n việc**.

**Luồng C — việc chính SOS có việc con (T31).** Mở lại việc chính → CHỈ việc chính về "Đang làm"; thông báo "việc con giữ nguyên (1 xong · 1 đang làm)". Giữ id, nhật ký, lịch sử quá hạn; không sinh việc mới.

**Luồng D — Lead TVV xem TVV đội (T27).** Chọn TVV (chỉ Phan Mai, Đinh Thu Hoà) → mở việc → **chỉ xem** ("Chỉ xem · Phan Mai hoặc Head làm"); việc đã xong cũng chỉ xem, chân ghi ai sửa được. Link `?nguoi=` ngoài đội → màn chặn "không thuộc đội TVV của bạn" + **Về việc của tôi** (không trang trắng / 403).

## 2. Mục lục → thành phần → luật

| Mã | Khung | Thành phần | Luật / nguồn |
|---|---|---|---|
| a1, a7, a8, a12 | Hộp chọn người | nút "Chọn GV / Chọn người / Chọn TVV / Chọn BPXL" cạnh Của tôi · Của GV · Tất cả · ô tìm tên · nhóm theo loại nhân sự · số việc + quá hạn · rỗng "trong phạm vi của bạn" | N141 · Q02 · B1 |
| a2, a3, a5, a6, a10 | Xem một người | tiêu đề "Công việc của X" · nút chọn hiện tên + ✕ · không cột Phụ trách · Chờ duyệt ẩn · đang tải · "X không còn việc đang làm" | N141 · N85 |
| a4 | Của GV | "Việc gấp · n việc" + ⓘ, cột Phụ trách | F08 |
| a9, b11 | Lead chỉ xem | chân "Chỉ xem · … làm / sửa được" | Q02 · Q04 · T27 |
| a11 | Ngoài đội | màn chặn + lý do + Về việc của tôi | T27 |
| b1–b3 | Đã hoàn thành | cuối MỖI nhóm, gập = chưa tải · Ngày hoàn thành Từ – Đến (`ONgay`, ⓘ "theo ngày hoàn thành, không theo hạn") · mục con giữ · cột cuối = ngày xong · Xem thêm | N142 · B3 ①③⑥ · F06 |
| b4–b6 | Tìm / lọc chung | một ô tìm (tên, mã HV, lớp, tên việc) + Mọi lớp ▾ cho CẢ hai phần · đầu trang "Khớp: n đang làm · m đã hoàn thành" · không kết quả + Bỏ tìm và lọc · Tìm mọi ngày | B3 ②⑦ · F07 · T11 T12 |
| b7, b8 | Đang tải / lỗi | khung xương / "Chưa tải được… Thử lại" CHỈ ở phần đã xong | CLAUDE.md "trạng thái rõ" |
| b9, b10, b12 | Panel việc đã xong | hàng Hoàn thành · ngày · người làm (+ Phụ trách nay) · nội dung lúc xong · Nhật ký mở sẵn (sửa sau khi xong: trước → sau) · Hoàn thành bấm lại = mở lại | N142 · N100 · N113 · Q04b · F05 |
| c1–c5 | 375 | ô tìm + Lớp một hàng · hộp chọn hết bề ngang · hai ô ngày một hàng · panel toàn màn | N111 |
| d1, d2 | Sáng | cùng khung | — |

## 3. Thao tác TRƯỚC → SAU

| Việc | Trước (web 06/12) | Sau (v34) | Bấm / trang trước → sau |
|---|---|---|---|
| Head xem hết việc một GV | Tổng quan → số của GV → `?nguoi=` (hoặc gõ URL); Công việc không có lối vào | Công việc → Chọn GV → tên | 3 + đổi trang → 2, cùng trang |
| Thôi xem người đó | Back / sửa URL | Của tôi hoặc ✕ | ? → 1 |
| Lead TVV / Lead BPXL xem nhân viên đội | không có | Chọn TVV / Chọn BPXL → tên | — → 2 |
| Tìm việc đã xong > 7 ngày | không được (Vừa xong 7 ngày, không tìm) | ≤ 30 ngày: gõ tên / mã HV → Đã hoàn thành tự mở · cũ hơn: “Tìm trong Lưu trữ · n việc ›” (giữ chữ tìm) | không → gõ + 1 (cũ hơn: + 1 đổi trang) |
| Việc xong > 30 ngày | không được | Lưu trữ › Công việc (chân nhóm “n việc cũ hơn 30 ngày ở Lưu trữ ›”), có tìm · lớp · Từ – Đến | không → 1 đổi trang |
| Lọc một lớp cho cả đang làm + đã xong | không có lọc lớp ở Công việc | Mọi lớp ▾ → lớp | — → 2 |
| Mở lại / sửa việc đã xong | chỉ trong 7 ngày | mọi ngày (cả trong Lưu trữ), quyền Q04 + XM-2; nhật ký trước → sau | giữ (1 bấm) |
| Lead làm việc của người trong đội | không | mở việc → làm như người đó; nhật ký “làm thay” (XM-1) | — → 0 bấm thêm |

**Giữ (không mất):** Của tôi · Của GV · Tất cả · chip Khẩn cấp · bảng nhóm + Đang theo dõi + Chờ duyệt · + Task / + Giao việc · ô Chi nhánh (GĐCN) · Speaking CN khác · PA đang chạy · Lớp của tôi / HV của tôi (cột phải; ẩn khi đang xem người khác / đang tìm) · nút Hoàn thành bật / tắt + Hoàn tác · nháp theo việc · Tuyến.
**Bỏ:** mục "Vừa xong 7 ngày" cuối danh sách → thay bằng **Đã hoàn thành** (30 ngày, cùng chỗ) + **Lưu trữ › Công việc** cho việc cũ hơn. "Vừa xong 7 ngày" của tab Đang theo dõi (tuyến) KHÔNG đổi trong mockup này — xem [XM-8].

## 4. Khác hiện trạng / cần chủ SP quyết

- [XM-1] ✅ **Chủ SP 07/12: Lead TVV / Lead BPXL LÀM THAY được việc người trong đội** (a9, b11: nút làm việc bật, chân “Làm thay Phan Mai · nhật ký ghi tên bạn”, nhật ký “Ngô Thanh Tùng (Lead TVV) làm thay Phan Mai”; ngoài đội vẫn chặn — a11). Đề xuất cũ: chỉ xem. Q02 chỉ nói "xem"; T27 "quyền xem không tự thành quyền sửa". Nếu chủ SP muốn Lead làm thay (vd TVV nghỉ), cần luật riêng.
- [XM-2] ✅ **Chủ SP 07/12: CẢ phụ trách lúc xong LẪN phụ trách hiện nay sửa / mở lại được** (+ người giao, Head, GĐCN, QT); nhật ký ghi rõ ai sửa. b12 vẽ lại từ phía Hà (phụ trách nay): việc Ánh làm xong hiện trong Đã hoàn thành “Của tôi” của Hà, nút Hoàn thành bấm được. Câu hỏi cũ: Q04 ghi "người phụ trách" không rõ lúc nào. Mockup (b12): việc đã xong giữ người lúc đó (F05), người sửa được = người phụ trách lúc đó · người giao / bắt đầu tuyến · Head · GĐCN · QT; Hà (phụ trách mới) chỉ xem.
- [XM-3] ✅ Chủ SP 07/12: đồng ý theo đề xuất. **Tên "Của GV" giữ nguyên**, nghĩa = việc gấp mọi GV; đầu trang thêm chữ "Việc gấp ·" + ⓘ. Phương án khác: đổi nhãn thành "Việc gấp GV" (rõ hơn nhưng đổi tên một khái niệm đang dùng).
- [XM-4] ✅ Chủ SP 07/12: đồng ý theo đề xuất. **GĐCN chọn được cả Head** (đề xuất, Q02 chỉ nói "GV khác"); QT chọn mọi nhân sự (GV · TVV · BPXL · Quản lý). Admin (vận hành chi nhánh, Q05) KHÔNG có bộ chọn — không có trong Q02.
- [XM-5] ✅ **Chủ SP 07/12: Đã hoàn thành chỉ 30 ngày gần nhất; việc xong cũ hơn ở trang LƯU TRỮ** (xem mục 8) — Công việc bỏ ô khoảng ngày, chân nhóm có “n việc cũ hơn 30 ngày ở Lưu trữ ›”. Đề xuất cũ: **Mặc định khoảng ngày = 30 ngày gần nhất** (đề bài: "mặc định gần đây"). Đang tìm thì vẫn áp khoảng ngày; ô trống có "Tìm mọi ngày · n việc".
- [XM-6] ✅ Chủ SP 07/12: đồng ý theo đề xuất. **Việc có luồng sẵn (N105: chấm, Case mọi bước, lịch MT, bàn giao…) không có nút Hoàn thành** → không "mở lại" kiểu bật / tắt; đã xong thì mở panel của luồng đó ở trạng thái đã lưu và sửa theo luồng (sửa điểm, sửa Case). Mockup không vẽ riêng (dùng panel v30); PR code cần liệt kê từng loại.
- [XM-7] ✅ Chủ SP 07/12: đồng ý theo đề xuất. Đầu trang khi đang tìm / lọc: "**Khớp: n đang làm · m đã hoàn thành**" thay "n việc · m quá hạn" (để số đầu trang khớp số trên tab, G7).
- [XM-8] "Vừa xong 7 ngày" ở **Đang theo dõi** (tuyến) chưa đổi — đề bài B3 nói "mỗi đầu mục công việc"; đề xuất áp cùng khuôn ở PR code nếu chủ SP đồng ý.
- [XM-9] ✅ Chủ SP 07/12: áp cho MỌI việc chính. **Bỏ dòng việc con lồng cho MỌI việc chính, không riêng SOS.** N139 chỉ nói SOS; mockup áp chung vì N137 (việc con = bước thụt trong Tuyến) và chủ SP 06/12 chê dấu "–" cạnh việc con. Việc chính cũng ở danh sách → việc con chỉ là bước Tuyến; người chỉ giữ việc con thấy nó đứng riêng một dòng. Chủ SP chốt: áp chung (như mockup) hay chỉ SOS (việc giao tay giữ dòng lồng).
- Ghi chú dữ liệu: tên Lead BPXL, QT, TVV thứ hai, GVBM Grammar là tên demo thêm (không lấy từ bản chính).

## 5. Tốc độ + compute

| Đường | Trước | Sau | Ghi chú |
|---|---|---|---|
| Vào trang Công việc | `/my-work` + `/my-work/vua-xong` (7 ngày, mỗi lần vào) | `/my-work` (thêm `nguoi`) — **bỏ** gọi `vua-xong` khi vào | Đã hoàn thành gập = không gọi máy chủ → bớt 1 request mỗi lần vào trang |
| Chọn người | gõ URL `?nguoi=` (endpoint có sẵn `viecCuaNguoi`) | cùng endpoint, KHÔNG endpoint mới | máy chủ kiểm phạm vi (Head / GĐCN: GV trong CN; Lead: đội; ID ngoài → 403 có lý do) |
| Hộp chọn người | — | 1 request khi MỞ hộp: danh sách người + số việc mở / quá hạn (một câu GROUP BY người giữ), giữ trong phiên; gõ tên lọc trên máy | không gọi mỗi phím |
| Tìm / lọc lớp phần đang làm | — | lọc trên danh sách `/my-work` đã tải (0 request) | danh sách mở vốn tải đủ |
| Mở Đã hoàn thành / tìm / lớp | — | 1 request `/my-work/da-xong?nhom&q&lop&nguoi&sau=` (30 ngày cố định, thay `vua-xong`), 20 dòng / lượt, kèm số khớp theo nhóm + số khớp ở Lưu trữ (một câu GROUP BY `ngay_xong >= mốc`) | gõ tìm: debounce 300 ms, huỷ request cũ; phân trang keyset `(ngay_xong DESC, id DESC)` — có ORDER BY đủ khoá (memory "chỉ mục đổi thứ tự"); cần chỉ mục `(nguoi_giu, ngay_xong)` |
| Mở việc đã xong | — | panel sẵn có + nhật ký (1 request khi mở) | không tải nhật ký cho từng dòng |
| Lưu trữ › Công việc | — | cùng endpoint `da-xong?cu=1&tu&den&…` khi bấm tab (không tải khi vào Lưu trữ ở tab khác); số trên tab Công việc lấy từ câu đếm sẵn có của trang | không endpoint mới; cùng chỉ mục `(nguoi_giu, ngay_xong)` |

PR code: thêm trần câu + dòng cho `/my-work/da-xong` ở `server/src/tests/tocDoDuong.ts`; đo `/my-work` trước / sau (số request lúc vào trang phải giảm 1).

## 6. Critique (impeccable) + bấm thử + ảnh

⚠️ **DEGRADED: single-context** — session này không được tự mở agent con (lệnh session + luật hệ thống), nên A (đánh giá thiết kế) và B (máy dò) chạy tuần tự trong cùng ngữ cảnh: A chấm trước, rồi mới đọc kết quả máy dò.

| # | Heuristic | Điểm | Ghi chú |
|---|---|---|---|
| 1 | Trạng thái hệ thống | 3 | tiêu đề nói đang xem ai; tải / lỗi tách riêng phần đã xong; ô ngày ghi rõ "Ngày hoàn thành" |
| 2 | Khớp đời thật | 3 | chữ của nghề (Chọn GV, Đã hoàn thành, Phụ trách nay) |
| 3 | Quyền kiểm soát | 3 | ✕ / Của tôi thoát; Hoàn tác khi mở lại; Esc đóng hộp |
| 4 | Nhất quán | 3 | dùng lại dòng, đầu mục, ô ngày, panel v30; ✓ ở rãnh trái như v30 |
| 5 | Phòng lỗi | 3 | ngày sai viền đỏ, không lọc; ID ngoài đội chặn có lý do |
| 6 | Nhận ra hơn nhớ | 3 | số việc + quá hạn trong hộp chọn; tab ghi số khớp |
| 7 | Linh hoạt | 3 | tìm cả mã HV; tự sang nhóm có kết quả |
| 8 | Tối giản | 3 | Head có 7 điều khiển một hàng (≥ 4 lựa chọn — chấp nhận cho vai quản lý) |
| 9 | Sửa lỗi | 3 | "Tìm mọi ngày · n việc", "Bỏ tìm và lọc", Thử lại |
| 10 | Trợ giúp | 3 | ⓘ ở đầu trang (nghĩa Của GV / xem ≠ làm thay) và ở Ngày hoàn thành |
| | **Tổng** | **30 → 31 / 40** sau một vòng sửa | không P0 / P1 |

- Máy dò (`impeccable detect`, 15 phát hiện): **0 thuộc v34** — toàn bộ ở khung mục lục (màu / phông vỏ mockup) hoặc vạch 3 px đầu mục của khung v30 đã duyệt (DESIGN.md V18 / V21).
- Vòng sửa đã làm: hộp chọn hẹp (tên vỡ 4 dòng) → 380 px · ⓘ Ngày hoàn thành rơi xuống dòng → đặt cạnh nhãn · "bấm để tải" (chữ kỹ thuật) → khoảng ngày đang áp · số đầu trang khi tìm lệch số tab → "Khớp: …" · ô Ghi chú việc đã xong trống → điền nội dung lúc xong · 375 hai ô ngày vỡ hàng · nhãn "Hoàn thành" lặp mỗi mục con → một lần · tìm không khớp nhóm đang xem → tự sang nhóm có kết quả.
- Còn (P2–P3, để chủ SP xem): nút Hoàn thành "bấm lại = mở lại" chỉ có gợi ý khi rê chuột (dáng nút giữ N113) · việc đã xong vẫn hiện nút Khẩn cấp cho quản lý · mô tả mẫu SOS / Tình hình học là chữ chung của khung v30.
- **Bấm thử Playwright (15 / 15 đạt, không lỗi JS):** tìm tên trong hộp chọn · chọn Ninh → tiêu đề đổi, không cột Phụ trách · Của tôi → thôi xem · gõ tìm giữ chữ + con trỏ · Tìm mọi ngày → việc 28/10 · ô Từ 20/11 lọc đúng · ngày sai → viền lỗi · mở lại việc chính SOS: việc con giữ (1 xong · 1 đang làm), việc về phần đang làm · Lead TVV chỉ xem · ID ngoài đội chặn · lọc MB FT 102 không lẫn lớp ở phần đã xong.
- **Ảnh cả màn** `anh/` (tối, trừ d1 d2 sáng): a1 a2 a3 a4 a6 a7 a8 a9 a11 · b1 b2 b3 b4 b5 b6 b8 b9 b10 b11 b12 `-1440.png` · c1–c5 `-375.png` · d1 d2 `-1440.png` · e1–e5 `-1440.png` · e6 `-375.png`.

## 7. Rà luật 03/12 + chủ SP 06/12 (PTA chuyển lời)

Chủ SP 06/12: "đừng có để cái dấu gạch ngang cạnh công việc con, nhìn rất chướng mắt" (c1-375). Rà toàn mockup theo N126–N148 + DESIGN.md V23 — chỗ còn theo khung v30 cũ đã sửa:

| Luật | Trước (khung v30) | Sau (v34) |
|---|---|---|
| N139 | dòng việc con thụt dưới SOS, dấu "–"; chi tiết "MT2 W4 NOV · 1/4 việc con" | MỘT dòng SOS mỗi HV, chi tiết "MT2 W4 NOV · 1/4" (như web #2663); cả Đã hoàn thành ("MT1 W3 NOV · 1/2"), mọi phạm vi, số tab / tiêu đề / hộp chọn người cùng đếm theo dòng — xem [XM-9] |
| N126 ③ | nhãn bậc "WL 1", "Report 2" | WL1 · WL2 · RP2 (dòng, panel, Tuyến) |
| N136 | ô nhập nền gần nền panel, viền mờ | nền lõm + viền ≥ 3 : 1 (tối `#070d1c` / `#7a8cb3`, sáng `#f5f7fb` / `#6e7995`), focus viền nhấn 2 px; chữ bấm-là-sửa cùng dáng ô; chữ chỉ đọc không nền |
| N137 | việc đơn không có Tuyến; khối "Việc con" riêng; link "+ Thêm việc con" | MỌI việc (trừ lưới chấm, Case — N131) có Tuyến: "Giao việc / Tạo việc ✓ · Thực hiện", việc con = bước thụt; nút có viền "+ Việc con" hàng riêng sau Tuyến, trước Nhật ký; việc đã xong: "Xong dd/mm/yyyy" |
| N138 | bộ đếm "n / 200" | bỏ bộ đếm, ô tự giãn theo chữ |
| N147 | hộp đổi hạn có nút "Lưu hạn" | chọn / gõ ngày → Enter hoặc rời ô là lưu (một lần), ngày sai viền đỏ; Hoàn tác giữ |
| G7 | hộp chọn người đếm cả việc con (Hà 14) ≠ tiêu đề "Công việc của Hà" (13) | cùng một cách đếm (13 = 13) |

Đã đúng sẵn, không đổi: N135 thứ tự (Khẩn → hạn → lớp) · N127 nhãn Khẩn cạnh hạn · N148 chuông (đỏ khi có quá hạn).
Chưa vẽ (ngoài phạm vi màn này): N137 📎 / Liên kết trên thanh ô soạn — panel v30 không có khối Tệp ở các việc đã chụp.

- **Bấm thử thêm (7 / 7 đạt, không lỗi JS):** 28 khung không còn dòng lồng · không còn "WL 1" / "Report n" · chi tiết SOS "MT2 W4 NOV · 1/4" · panel việc đơn có Tuyến + nút Việc con · không bộ đếm chữ · không nút Lưu hạn · Enter lưu hạn ngay. Bộ 15 bước cũ chạy lại: 15 / 15.
- Ảnh: chụp lại cả 26 khung; c1–c5 chụp cả chiều cao (thấy phần Đã hoàn thành ở 375).

## 8. Quyết định chủ SP 07/12 — Lưu trữ › Công việc (XM-5) + Lead làm thay (XM-1) + phụ trách nay (XM-2)

**Lưu trữ › Công việc** (e1–e6) dùng khung trang Lưu trữ đang có (web `LuuTruPage`, mockup v21 ⑩): ‹ nguồn · **Lưu trữ** · ô tìm · tab Lớp đã kết thúc · Học viên đã lưu trữ · **Công việc** (mới) · Đã xoá.

- **Cách xếp (đề xuất):** bảng nhóm GIỐNG Công việc (Chấm bài · Case & PA · Ý thức & phối hợp · Hồ sơ & lộ trình · Vận hành, số khớp, nhóm trống mờ) → trong nhóm chia **mục = loại việc** (Mock Test · Speaking · Mô tả Case…) như Đã hoàn thành → **mới → cũ theo ngày hoàn thành**. Lý do: người tìm việc cũ nhớ LOẠI việc + HV hơn là tháng; cùng khuôn với Đã hoàn thành nên không phải học lại. Phương án khác (dải theo tháng) đã cân nhắc, bỏ vì trùng với ô Từ – Đến.
- **Lọc:** ô tìm (HV · mã HV · lớp · tên việc, dùng chung cho tab) · Mọi lớp · **Ngày hoàn thành Từ – Đến** (giữ ở Lưu trữ vì kho nhiều tháng; trống = mọi ngày trong Lưu trữ; ⓘ nói mốc “trước 31/10/2026”) · phạm vi **Của tôi · Tất cả** cho quản lý (bỏ Của GV: “việc gấp” vô nghĩa với việc đã xong) · đang xem một người: chip tên + ✕.
- **Vào / ra:** chân mỗi nhóm Đã hoàn thành “n việc cũ hơn 30 ngày ở Lưu trữ ›” (mang theo nhóm, chữ tìm, lớp, người đang xem) · Đã hoàn thành trống khi tìm → “Tìm trong Lưu trữ · n việc ›” · nút **‹ Công việc** về đúng nhóm, Đã hoàn thành mở sẵn. Thanh menu sáng “Học viên & Lớp” vì Lưu trữ nằm ở đó trên web.
- **Mở việc:** cùng panel việc đã xong như b9 (e3): Hoàn thành ngày · ai · Tuyến “Xong …” · nhật ký; sửa / mở lại theo quyền như trong Công việc (mở lại → việc về Công việc).
- **Trạng thái:** đang tải (khung xương) · lỗi + Thử lại · rỗng (“Chưa có việc nào hoàn thành hơn 30 ngày”) · không khớp (nói đủ chữ tìm / lớp / ngày + Bỏ tìm và lọc — e5). Xem thêm 20 / lượt (mockup 6).
- **375 (e6):** ô tìm cả hàng, tab cuộn ngang (mở ra thấy trọn tab trước + tab đang chọn), Lớp một hàng, nhãn + hai ô ngày một hàng, ô 44.
- [XM-10] Tab “Công việc” đặt thứ 3 (trước Đã xoá) và đếm theo phạm vi người xem. Cần chủ SP xác nhận vị trí tab + có cho TVV / BPXL / Lead vào Lưu trữ (N143 đã cho TVV / CX vào Lưu trữ theo quyền xem).

**XM-1 (a9, b11):** `suaDuoc` thêm: Lead TVV / Lead BPXL với việc của người trong đội (`DS_NG` đội) → làm được như người đó; chân panel “Làm thay Phan Mai · nhật ký ghi tên bạn”; nhật ký “Ngô Thanh Tùng (Lead TVV) làm thay Phan Mai”. ⓘ đầu trang “Công việc của Phan Mai” nói quyền mới. ID ngoài đội: vẫn chặn (a11).
**XM-2 (b12):** việc đã xong mà phụ trách đổi → phụ trách nay cũng sửa / mở lại được, và việc đó hiện ở Đã hoàn thành “Của tôi” của người phụ trách nay (không thì không tìm ra để sửa). ⓘ “Phụ trách nay” nói cả hai người sửa được.

- **Bấm thử (19 + 7 đạt, không lỗi JS):** thêm — Tìm trong Lưu trữ giữ chữ tìm · Lưu trữ Từ 01/10 lọc đúng · ngày sai viền lỗi · ‹ Công việc về đúng nhóm, Đã hoàn thành mở · Công việc không còn ô khoảng ngày · Lead: nút Hoàn thành bật + chân “Làm thay” · Lead mở lại việc xong của Mai, nhật ký “làm thay” · phụ trách nay thấy + mở lại việc cũ.
- Ảnh mới: e1–e5 `-1440.png`, e6 `-375.png`; chụp lại cả bộ (a, b, c, d) vì đổi Đã hoàn thành.
