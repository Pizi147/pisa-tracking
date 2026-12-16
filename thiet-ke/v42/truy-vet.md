# v42 · N246 — Tab Ý thức hồ sơ lớp (Vi phạm / Nhắc nhở · Tình hình học tập) + panel việc "Vi phạm · {em}" — truy vết

Nguồn: `docs/superpowers/specs/2026-12-17-vi-pham-ghi-nhan-design.md` mục 4–5 · `plan.md` N246. Model: Opus 5.5 · high.
**Chủ SP DUYỆT 16/12** ("Đồng ý hết" với đề xuất PTA) — được code (PR-34 web; PR-33 máy chủ chạy song song). Theo cả N250 (hộp nhỏ dưới nút) + N251 (việc xong vẫn đủ panel) chủ SP 16/12.

Mở: `python -m http.server 8742 --directory thiet-ke` → `http://localhost:8742/v42/v42.html?k=a1` (`&mau=sang` nền sáng, `&chup=1` ẩn dải chú thích vàng).
22 khung: a1–a9 + ma1–ma2 · b1–b5 + mb1 · c1–c3 + mc1–mc2. 1440 tối, 375 tối + sáng (mở ở cửa sổ rộng 375).
Hôm nay thứ Ba 15/12/26 (W3 DEC), lớp MB FT 101, **tên giả**.

**Nền = web thật** (main ea0f7d0b7, chụp từ dev server trên bản chép DB, đã đổi tên giả): `nen-web.css` (CSS app) + `v42-nen.js` (vỏ app, đầu hồ sơ lớp,
panel Xác nhận xử lý, trang Công việc). Phần mới vẽ bằng lớp `v42-*` trong `v42.css`, chỉ dùng token web. Dải vàng góc trái = chú thích, không lên web.

## 0. Nhìn từ từng vai (Intent — trước khi vẽ)

| Vai | Mở tab để | Cần thấy trước | Làm được | Không cần |
|---|---|---|---|---|
| GVCN | quyết vi phạm mới của lớp mình | em nào chờ mình quyết, hạn nào gần, em nào đã đủ 3 / 2 tuần | Chỉ ghi nhận · Xử lý ngay trên dòng; + Vi phạm / Nhắc nhở; ⋯ (Xác nhận / sửa cấp bậc, Chọn nhiều) | đếm "n / 3" ở mọi em; dòng "Nhắc nhở · Không cần làm gì" |
| GV bộ môn | ghi vi phạm, xem em đã được xử lý chưa | GVCN đã quyết chưa (nhóm "Chờ GVCN quyết") | + Vi phạm / Nhắc nhở · Báo tình hình · Sửa / Rút lượt của mình | nút quyết, bộ lọc "Việc của tôi" |
| TVV | biết em nào đang tới bước mình, trả lời / hỏi tình hình | nhóm đầu "Chờ bạn trao đổi với PH" (nhãn Bạn); lượt chờ mình báo PH | Hỏi tình hình · Ghi kết quả báo PH | nút vi phạm |
| Admin | xem | đủ hai tab | không nút nào | mọi nút |

Quyết định cấu trúc: một tab = ba nhóm theo VIỆC (chờ quyết → đang xử lý → còn lại), không theo trạng thái dữ liệu; nhóm rỗng không vẽ (U5).

## 1. Truy vết đặc tả → khung → thành phần

| Đặc tả | Khung | Thành phần |
|---|---|---|
| 5 · Hai tab con "Vi phạm / Nhắc nhở" · "Tình hình học tập"; bỏ "Phối hợp" / "Phối hợp SOS" | mọi a, b | tab con dáng `HangTab` web, 375 giữ đủ tên (cuộn ngang); tab lớn đổi "Ý thức & Phối hợp" → "Ý thức" |
| 5 · Đầu bảng: em chờ quyết, hạn gần trước; tên · "n vi phạm chờ quyết" · hạn · Chỉ ghi nhận / Xử lý theo vai | a1, a2–a4, ma1 | nhóm "Chờ bạn quyết" (GVCN) / "Chờ GVCN quyết" (vai khác); dòng `.v42-dong-cho`; hạn dd/mm/yy đỏ + ⚠ quá hạn, vàng ≤ 2 ngày; nhãn "n vi phạm chờ quyết · m đã ghi nhận trong 2 tuần" |
| 5 · Bấm dòng mở đúng panel việc của Công việc tại chỗ | a1 → c2 | dòng `role="button"`; c2 = panel mở trên tab lớp, không panel lồng |
| 4.3 · Đủ 3 / 2 tuần → "Chỉ ghi nhận" ẩn, lý do tại chỗ "3 vi phạm trong 2 tuần — phải xử lý" | a1 (Khôi), c2, mc2 | câu đỏ dưới danh sách vi phạm; ở panel câu thay đúng chỗ nút |
| 5 · "Thêm 1 vi phạm trong 2 tuần → phải xử lý" chỉ ở em thiếu ≤ 1; bỏ đếm "n / 3" ở mọi em | a1 (Gia Hân), c1 | câu vàng |
| 4.3 · Vi phạm "Đã ghi nhận" vẫn đếm vào cửa sổ 3 và đưa được vào lần xử lý sau | a1, c1, c2 | dòng mờ "· ✓ Đã ghi nhận" trong danh sách em; ở panel có ô tích |
| 5 · Dưới: các em khác gọn, không cột Hạn, không "Bước đang làm" khi không có việc | a1, a6, ma1 | nhóm "Các HV khác", một dòng / em: tên · bậc · lần gần nhất · kết quả · Lịch sử n; em chưa có gì: "Chưa có vi phạm" |
| 5 · Lịch sử 4 cột Ngày · Vi phạm · Kết quả · Trao đổi với PH; đủ kiểu Kết quả | a8, ma2 | `table.v42-ls`: "○ Chờ GVCN quyết · hạn 19/12/26" · "Chỉ nhắc nhở" · "✓ Đã ghi nhận · Trần Thu Hà · 09/12" · "RP2 · 21/11" · "Không xử lý" · "Đã thu hồi"; 375 thành thẻ từng dòng |
| 5 · Bấm "Report 1 · 14/09" (mockup ghi "RP1 · 14/09") mở lần xử lý (tuyến, N238) | a8 | link, không "›" (mở tại chỗ, Luật V5) |
| 4.2 · Chỉ ghi nhận một bấm + toast Hoàn tác; vi phạm → "Đã ghi nhận · {người} · {ngày}", việc xong | a6, c3 | toast đúng `Toast.tsx`; em xuống "Các HV khác"; số tab 3 → 2 |
| 4.2 · Xử lý = panel Xác nhận xử lý như nay (cả cụm, bỏ tích được) | c1, c2, mc1, mc2 | khung `XacNhanXuLyPanel` thật: Bậc xử lý, Ngày, Người thực hiện, Ghi chú, Tệp, Bình luận, Nhật ký |
| N251 · panel việc một khung: Phụ trách · Hạn · Theo dõi + phần đặc thù + Tuyến + Bình luận + Nhật ký; xong vẫn nguyên, sửa + Hoàn tác được | c1, c2, c3 (`-cuoi`) | khối Tuyến đúng `KhoiTuyen.tsx`: ● GVCN quyết (Bạn, hạn) · ○ Head duyệt · ○ TVV trao đổi với PH; c3: ✓ GVCN quyết "Đã ghi nhận" · × hai bước "không cần"; c3 GIỮ ô tích + form xử lý, chân Đóng · Bỏ ghi nhận · Việc tiếp › |
| N250 · hộp nhỏ mở ngay dưới nút đã bấm | a9 | menu ⋯ neo dưới nút: Xác nhận / sửa cấp bậc · Chọn nhiều |
| 4.1 · Một em một việc "Vi phạm · {em}", hạn 5 ngày từ vi phạm chờ sớm nhất | c1 (nền Công việc), c2 | tiêu đề panel "Vi phạm · {em}"; khối Hạn có hạn thật; nền Công việc có nhóm "Vi phạm" 3 dòng |
| 5 · Lượt Báo / Hỏi tình hình theo em, lượt chờ người xem lên đầu | b1, b2, b3, mb1 | nhóm "Chờ bạn trả lời" (GVCN) / "Chờ bạn báo PH" (TVV); "Các lượt khác" |
| 5 · Mỗi lần lên SOS một dòng "SOS · MT · đang ở {bước} · {người}" (xong: "xong {ngày}"), bấm mở tuyến | b1–b4 | nhãn `SOS 2 · MT2` + "đang ở Meeting · Phan Quốc Bảo" + "Mở tuyến" (cả khi xong — một lối vào tuyến). Số dòng SOS đang mở = SOS 4 đầu trang (SOS 1 · 1 em, SOS 2 · 3 em) = Phối hợp SOS ở Công việc |
| 5 · Báo tình hình / Hỏi tình hình ở tab này, không ở thanh chung | a*, b* | thanh tab Vi phạm không còn "Báo tình hình"; tab Tình hình: GVCN, GVBM "Báo tình hình", TVV "Hỏi tình hình" |
| 5 · Nút theo vai: GVCN · GVBM · TVV · Admin (không nút) | a1–a4, b1–b4 | bảng mục 0 |
| U5 · không khối rỗng | a5, a7, b5 | nhóm rỗng không vẽ; lớp rỗng = một câu, không ô Tìm HV; "Việc của tôi" chỉ hiện khi người xem có việc |
| Cùng số cùng nguồn | a1–a4, b1–b4 | số "Việc cần làm" = số tab lớn "Ý thức" = tab Vi phạm + tab Tình hình của người xem (GVCN 3 + 1 = 4; TVV 1 + 1 = 2; GVBM / Admin không số). TVV: dòng Lê Hoàng Nam bước "TVV trao đổi với PH" có nhãn **Bạn** + viền, tính vào số |
| Lịch sử một chỗ | mọi a | ≥ 640: dưới tên em ở MỌI nhóm; 375: cuối thẻ |

## 2. Thao tác TRƯỚC → SAU

| Chỗ | Trước (web ea0f7d0b7) | Sau |
|---|---|---|
| Tab lớn hồ sơ lớp | "Ý thức & Phối hợp" | "Ý thức" (số = việc Ý thức của người xem ở lớp) |
| Tab con | "Tình hình học tập / Ý thức" · "Phối hợp SOS" | "Vi phạm / Nhắc nhở" · "Tình hình học tập". Việc Phối hợp SOS vẫn ở Công việc + tuyến SOS; lối vào tuyến SOS từ dòng SOS ở tab Tình hình |
| Lọc | Tất cả · Việc của tôi 0 (luôn hiện) | chỉ hiện khi người xem có việc ở tab (U5) |
| Thanh tab Vi phạm | Báo tình hình · + Vi phạm / Nhắc nhở · ⋯ | + Vi phạm / Nhắc nhở · ⋯ (GVCN); "Báo tình hình" sang tab Tình hình |
| ⋯ | Xác nhận / sửa cấp bậc · Chọn nhiều | GIỮ |
| Dòng em | "Chưa xong" (Vấn đề · Đã xử lý · Bước đang làm · Hạn) + "Trong 2 tuần n / 3" + dòng "Nhắc nhở · Không cần làm gì" | ba nhóm: Chờ quyết (Chỉ ghi nhận · Xử lý) · Đang xử lý (GIỮ cột cũ) · Các HV khác (một dòng) |
| Xử lý vi phạm | panel "Xử lý · {em}" từ nút Xử lý | GIỮ panel, tên "Vi phạm · {em}", thêm "Chỉ ghi nhận · n vi phạm" ở chân |
| Lịch sử em | nút "Lịch sử · n" mở danh sách | GIỮ nút; nội dung thành bảng 4 cột |
| Tình hình | dòng trộn trong tab Ý thức; Ghi kết quả · Ghi kết quả báo PH · Sửa · Rút · Hoàn tác | GIỮ mọi nút, chữ nút; sang tab riêng, chờ mình lên đầu |

Không mất thao tác nào.

## 3. Quyết định của mockup (KHÁC / đề xuất — chủ SP xem)

- **Nhóm "Đang xử lý"** (em có lần xử lý đang đi, không có việc chờ quyết): đặc tả chỉ nói "chờ quyết" và "các em khác". Giữ nhóm riêng vì GVCN / TVV cần thấy bước đang làm + hạn (dữ liệu sẵn có, GIỮ cột web cũ). Bỏ thì các em này về "Các HV khác" và mất dòng bước.
- **Panel ca bắt buộc**: ba vi phạm làm nên ngưỡng tích sẵn (kể cả vi phạm đã ghi nhận 03/12). Ca thường: vi phạm đã ghi nhận chưa tích, tích được.
- **Sau "Chỉ ghi nhận" trong panel (N251)**: cùng panel, cùng nội dung + dòng "✓ Đã ghi nhận · người · ngày"; ô tích + form xử lý vẫn còn (tích → nút "Lưu xử lý · n" hiện ở chân); chân Đóng · **Bỏ ghi nhận** (= Hoàn tác về chưa xong) · Việc tiếp ›. Bấm ở dòng tab lớp thì không mở panel, chỉ toast Hoàn tác.
- **Tuyến việc vi phạm** 3 bước GVCN quyết → Head duyệt → TVV trao đổi với PH (cùng chuỗi chấm cột "Bước đang làm"); bước sau chỉ ○ tới khi GVCN quyết (N78). Bước nào bỏ khi bậc thấp (RP không cần Head?) do máy chủ PR-33 dựng — mockup không suy.
- **Mục panel** "Chờ xử lý" → "Chờ quyết" (một khái niệm một tên với tab + việc).
- **Đầu trang hồ sơ lớp** (Nhập điểm, + Task, ⋯, "Việc cần làm") GIỮ web, không thuộc phạm vi; "Việc cần làm" chỉ đổi số.

## 4. [XM] / để sau

- [XM] Panel TVV / GVBM mở việc "Vi phạm · {em}" (người theo dõi): chỉ đọc, đủ mọi bước (N251) — không vẽ khung riêng; PR-34 rà theo ma trận vai.
- [XM] Web hiện: khi panel mở, toast về góc trái dưới và bị nút "Nhắc việc" đè (ảnh c3). Mockup nhích toast sang phải nút đó — sửa cùng PR-34 hay PR riêng?
- Lead TVV / Head / GĐCN / QT: nút như GVCN theo quyền máy chủ (đặc tả mục 5) — không vẽ khung riêng.

## 5. Critique (impeccable, hai vòng — A, B sub-agent riêng)

- Vòng 1: 27/40. P1 số SOS không cùng nguồn; P2 việc TVV chìm, Lịch sử hai chỗ, "chờ quyết" lẫn đã ghi nhận, thiếu ảnh ⋯; P3 ngày, tên tab 375, "›", ô tìm khi rỗng, cột Admin. Detector: 24 phát hiện, đều ở nền web (`nen-web.css`), phần mới sạch; 2 vùng bấm < 44 px ở 375 (Sửa · Rút, chân panel) — đã sửa. Tất cả đã sửa.
- Vòng 2: **29/40, không P0 / P1** (A kiểm lại đủ lỗi vòng 1 đã sửa). Đã sửa thêm: a6 / c3 số "Công việc" thanh trên 7 → 6 và nút Nhắc việc 5 → 4 (cùng nguồn với tab); a5 đủ 9 HV (3 em đã quyết về "Các HV khác"); c3 bỏ câu "Đã ghi nhận" lặp trong Mô tả.
- **PTA chốt (16/12, sáng mai chủ SP vẫn đổi được)** — đã sửa + chụp lại:
  1. Kết quả lần xử lý ghi **"RP2 · 28/11"** (cả "Các HV khác", bảng Lịch sử, "WL2 · 15/12"), không "Report 2" — một khái niệm một tên với nhãn bậc. Đặc tả mục 5 ("Report 1 · 14/09") cần sửa theo. Riêng ghi chú máy tự điền trong form ("Report 3 · BTVN — Nộp thiếu") là chữ web hiện có, PR-34 đổi cùng nếu chủ SP đồng ý.
  2. TVV: nhóm có việc của người xem lên đầu — **"Chờ bạn trao đổi với PH"** (a3), rồi Chờ GVCN quyết · Đang xử lý · Các HV khác; như "Chờ bạn quyết" của GVCN.
  3. Số trên tiêu đề = số dòng: c3 "Vi phạm 2" (1 vừa ghi nhận + 1 đã ghi nhận trước). Ca chưa quyết giữ "Chờ quyết n" = số dòng chờ, vi phạm đã ghi nhận nằm dưới dòng tách "Đã ghi nhận"; "Đưa vào xử lý k / tổng" đếm cả hai. Đã soát số ở 22 khung (tab, nhóm "n HV", bộ lọc, Việc cần làm, thanh trên, nút Nhắc việc).
  4. Ngày **dd/mm/yy** ở mọi chỗ trong panel: vi phạm "14/12/26", ô Ngày "15/12/26" (gợi ý "dd/mm/yy"), Hạn "19/12/26". Còn "dd/mm/2026" chỉ ở tooltip của nền web ngoài phạm vi (khai giảng, hạn việc khác).
- Giữ, không sửa:
  - c3 vẫn mở form Bậc xử lý (N251: việc xong vẫn đủ nội dung, sửa được) — gợi ý thu form tới khi tích để PR-34 cân nhắc.

- **Chủ SP duyệt 16/12, sửa thêm:** bỏ nút "?" nổi bên trái panel (`nut-hd-noi`) ở mọi khung có panel — trợ giúp chỉ có "?" đầu trang (PR-34 bỏ cả trên web); dòng tách trong panel rút còn "Đã ghi nhận" (K6). Quá hạn = chữ đỏ + ⚠ trước ngày, không "Quá hạn n ngày" (so-tay B27) — mockup đã đúng.

## 6. Ảnh (không commit)

`C:\Users\Admin\AppData\Local\Temp\claude\s\367212592539\scratchpad\anh-v42\` — `<khung>-1440.png` (tối), `<khung>-375-toi.png` (tối) + `<khung>-375.png` (sáng), panel thêm `-cuoi.png` (cuộn tới Tuyến).
