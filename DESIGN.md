---
name: PISA Tracking
description: Bàn làm việc của giáo viên — theo dõi Test, điểm, Case cho trung tâm IELTS
colors:
  bg: "#050a16"
  surface: "#111c33"
  surface-2: "#172440"
  line: "#22324f"
  line-strong: "#33496f"
  text: "#e7edf7"
  accent: "#9cbde7"
  accent-strong: "#bdd3ef"
  hong: "#f57aae"
  dieu-huong-nen: "#0a1a3a"
  ok: "rgb(148 209 174)"
  bad: "rgb(232 154 140)"
  late: "rgb(232 154 140)"
  soon: "rgb(228 199 132)"
  doing: "rgb(156 189 231)"
  done: "rgb(158 172 200)"
  muted: "rgb(186 198 222)"
  text-dim: "rgb(186 198 222)"
  text-faint: "rgb(158 172 200)"
  sos1: "rgb(204 185 109)"
  sos2: "rgb(154 102 51)"
  sos2-nen: "#5a320f"
  sos3: "rgb(213 123 113)"
  sos3-nen: "#a33d2d"
  da-thi-bg: "rgb(22 35 46)"
  light-bg: "#f3f5f9"
  light-surface: "#ffffff"
  light-surface-2: "#f2f4f9"
  light-text: "#141a2b"
  light-accent: "#273c8f"
  light-hong: "#f25a98"
typography:
  body:
    fontFamily: "'Be Vietnam Pro', system-ui, 'Segoe UI', Roboto, sans-serif"
    fontSize: "15px"
    fontWeight: 400
  label:
    fontFamily: "'Be Vietnam Pro', system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 500
  table-head:
    fontFamily: "'Be Vietnam Pro', system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 600
  table-cell:
    fontFamily: "'Be Vietnam Pro', system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
  page-title:
    fontFamily: "'Be Vietnam Pro', system-ui, sans-serif"
    fontSize: "22px"
    fontWeight: 700
  group-row:
    fontFamily: "'Be Vietnam Pro', system-ui, sans-serif"
    fontSize: "12.5px"
    fontWeight: 800
  work-object:
    fontFamily: "'Be Vietnam Pro', system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 700
  chip:
    fontFamily: "'Be Vietnam Pro', system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 600
    lineHeight: "22px"
  dense-cell:
    fontFamily: "'Be Vietnam Pro', system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
  block-title:
    fontFamily: "'Be Vietnam Pro', system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 700
  big-number:
    fontFamily: "'Be Vietnam Pro', system-ui, sans-serif"
    fontSize: "28px"
    fontWeight: 700
  stat-xl:
    fontFamily: "'Be Vietnam Pro', system-ui, sans-serif"
    fontSize: "40px"
    fontWeight: 700
  stat-2xl:
    fontFamily: "'Be Vietnam Pro', system-ui, sans-serif"
    fontSize: "48px"
    fontWeight: 700
  scale:
    note: "Thang chữ V5 (G13, tailwind fontSize): 12 · 13 · 14 · 15 · 17 · 22 · 28 px — 14 lưới dày, 17 tiêu đề khối / panel, 28 số lớn đều trong thang"
rounded:
  note: "Bán kính trong thang: 2 px badge lịch thi · 3–4 px chip / ô sửa · 6 px ô nhập nhỏ · 8 px nút / ô · 9–12 px thẻ / panel · pill; vạch trái 3–4 px = đang chọn / hàng nhóm (G14), không phải side-tab trang trí"
  chip-square: "0.25rem"
  field: "0.5rem"
  card: "0.75rem"
  pill: "9999px"
spacing:
  btn: "0.45rem 0.85rem"
  btn-sm: "0.25rem 0.6rem"
  field: "0.45rem 0.6rem"
components:
  button:
    backgroundColor: "{colors.surface-2}"
    textColor: "{colors.text}"
    rounded: "{rounded.field}"
    padding: "{spacing.btn}"
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "#060c1a"
    rounded: "{rounded.field}"
    padding: "{spacing.btn}"
  field:
    backgroundColor: "#070d1c"
    borderColor: "#7a8cb3"
    textColor: "{colors.text}"
    rounded: "{rounded.field}"
    padding: "{spacing.field}"
  card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.card}"
  chip-tron:
    rounded: "{rounded.pill}"
    typography: "{typography.chip}"
    height: "22px"
  chip-vuong:
    rounded: "{rounded.chip-square}"
    typography: "{typography.chip}"
    height: "22px"
---

# Design System: PISA Tracking

> Bản ghi hệ giao diện **đang có** (nguồn: `web/src/index.css`, `web/src/ui/`), không phải thiết kế mới. Token gốc nằm trong
> `index.css` — khi lệch, `index.css` đúng. Đổi phông, bảng màu, bố cục phải qua kế hoạch PR + mockup duyệt (CLAUDE.md).
> **Thứ tự đọc (22/12):** "Luật V6" (chỉ màn Công việc, mới nhất) → "Luật NHẸ HƠN" → "Luật V5" → "Luật 21/10" → phần mô tả bên dưới. Bảng mẫu sống: `/dev/thanh-phan`
> (`web/src/modules/dev/BangMauV5.tsx`, theo `thiet-ke/v5/bang-mau.html`).

## Luật PHÂN TẦNG (N496, chủ SP 26/12; áp mọi màn, thắng các luật nền bên dưới khi khác)

Mẫu: Phân tích › Kỹ năng và phương án, mở một kỹ năng.

| # | Luật |
|---|---|
| T1 | **Ba nền:** trang `--bg` · tầng cha `--tang-cha` (= `--surface`: thẻ, thanh đầu lớp / tháng, đầu cột, hàng cha dù đang mở) · tầng con `--tang-con` (`color-mix(in srgb, var(--bg) 55%, var(--surface))`, lõm tối hơn cha) |
| T2 | **Không nền xám:** cấm pha `--text` vào nền; không dùng `--surface-2`, `--surface-3` cho dải rộng. Cha khác con bằng nền con, chữ đậm, đường kẻ |
| T3 | **Trường thông tin:** chỗ mở ra có nhãn cột nhỏ nhạt trên giá trị; thông tin khác loại thành khối riêng cạnh nhau; chính đậm, phụ nhạt; số thẳng cột; tối đa ba màu nhấn |
| T4 | **Chỗ bấm:** cả dòng hoặc một nút; không rải nhiều chữ cùng mở một nơi |
| T5 | **Chờ người khác làm thì không vàng** (N501): "chờ Hà", "Còn chờ…", "Chưa có TVV" là chữ mờ. Vàng chỉ cho hạn sắp tới, SOS 1, việc cần xử lý, "Không tiến bộ", trạng thái Case |
| T6 | **Trỏ vào chữ** (N506, thay N501): sang trang khác (tên HV, tên lớp, tên GV, "Xem tất cả ›") = gạch chân 1 px; mở hoặc sửa tại chỗ (số đếm, điểm, MT, hạn, người phụ trách) = khung bo 6 px nền `--accent-soft`, không gạch; cả dòng bấm được = đổi nền dòng. Đứng yên không gạch chân, không gạch chấm. Thắng G6 và SO-GON |
| T7 | **Nút mở rộng** (N506): mũi tên mở nội dung bên dưới là một nút vuông 26 px phẳng (N515, thay "hơi 3D" của N511: nền CÙNG màu hàng, khung `--nut-noi-vien`, bóng đổ 1 px rất nhẹ, không bóng trong); đang mở thì mũi quay xuống, viền màu nhấn nhạt, nền vẫn cùng màu hàng. Một thành phần ở `ui/HangNhom.tsx`. Không áp cho ô chọn, menu, ‹ › trước sau |

## Luật BỐN BƯỚC của Case (N521, chủ SP 27/12; mẫu `thiet-ke/v77/case-mot-tuyen.html`, thắng khung v75 `a-noi`)

- Thân Case luôn bốn bước: Case → Phương án → Kết quả → Chốt Case. Xử lý phần nào thì hiện ở đúng bước đó, không bảng riêng phía trên.
- Bước đang làm: vòng số tô đặc, mở sẵn. Bước xong: ✓, còn một dòng, bấm để xem. Bước chưa tới: vòng nét đứt, chữ phụ nói chờ gì.
- Mỗi PA một dòng ở Phương án, một dòng ở Kết quả; form mở ngay dưới dòng đó.

## Luật V6 · Công việc ba cột (N337, N338, N341 — chủ SP duyệt 22/12, mockup `thiet-ke/v54/cong-viec-vuot-khung.html`; mới nhất, chỉ áp cho màn Công việc)

THAY N181, N322 (hàng nhóm gạch chân, cặp nút Đang theo dõi / Chờ duyệt, chip Khẩn cấp, chữ Lưu trữ trên hàng lọc).

| # | Luật |
|---|---|
| CV1 | **Ba cột:** cột mục · danh sách (đầu trang + hàng lọc nằm trong cột này) · khung phải (Lớp của tôi / HV của tôi, hoặc khung việc). Từ 1024 px; hẹp hơn thì cột mục thành một hàng ngang cuộn được trên đầu danh sách |
| CV2 | **Bề ngang (px):** cột mục **216**, thu gọn **76**; khung việc **720** ở mọi màn (N495 ⑥; cửa sổ dưới 1200 thì 60 % bề ngang); khung Lớp của tôi / HV của tôi **480** (từ 1440), **420** (dưới 1440). Dưới 1440 đang mở việc mà mở rộng cột: cột **160**, nhãn được xuống hai dòng |
| CV3 | **Cột mục (`CotMuc`):** ba cụm cách một vạch mảnh: Mọi việc · Khẩn cấp ; các nhóm việc ; Đang theo dõi · Chờ duyệt · Yêu cầu của tôi · Lưu trữ ›. Mỗi mục: hình nét của app + nhãn + số. Số 0 thì ẩn. Màu số theo việc gấp nhất của mục (N349): có quá hạn → đỏ; không thì có việc hạn trong 3 ngày (hôm nay và hai ngày tới) → vàng; còn lại màu thường. Mọi việc luôn màu thường. Thu gọn: hình + số (trên 99 ghi 99+), tên hiện khi rê chuột hoặc Tab tới. Đang tìm: nhóm không khớp mờ đi, vẫn bấm được |
| CV4 | **Mọi việc chia theo hạn (`chiaMucHan`):** Quá hạn · Hôm nay · Tuần này · Tuần sau · Sau đó · Chưa có hạn; mục rỗng ẩn; Tuần sau, Sau đó gập sẵn. Màu đầu mục (N349): Quá hạn đỏ, Hôm nay vàng, cả chữ và số; mục khác không có quá hạn mà có việc hạn trong 3 ngày thì chỉ số vàng, kể cả khi đang gập. Trong một nhóm: chia theo loại việc như cũ (NH7) |
| CV5 | **Danh sách gọn (N352, sửa N524 ①):** khung việc đang mở thì tên HV, người phụ trách luôn rút hai chữ, tên đệm + tên gọi, dù danh sách rộng hay hẹp; tên đệm Thị / Văn thì họ + tên gọi; tên nước ngoài = tên gọi (`tenGon`). Danh sách hẹp (≤ 560 px) thì dòng dưới: tên việc · lượt · kỹ năng; giữ thêm tiến độ việc con, số nội dung, lý do Trao đổi với PH. Tên đủ ở `title` và khung việc |

| Lúc (N338) | Cột mục |
|---|---|
| Không mở việc | Theo lựa chọn đã nhớ của người này; chưa chọn thì mở rộng |
| Vừa mở một việc (kể cả bằng link) | Tự thu gọn, không ghi nhớ |
| Đang mở việc, bấm Mở rộng | Mở rộng; bấm sang việc khác vẫn mở rộng |
| Đóng việc | Về lựa chọn đã nhớ |

Thu gọn / mở rộng không dựng lại khung việc: chữ đang gõ còn nguyên.

## Luật NHẸ HƠN (chủ SP 22/11 — đặc tả `docs/superpowers/specs/2026-11-22-nhe-hon-design.md`, mockup `thiet-ke/v23/`; mới nhất, thắng Luật V5 / 21/10 khi khác)

| # | Luật | Nguồn |
|---|---|---|
| NH1 | **60-30-10:** 60 % nền trung tính · 30 % bề mặt thẻ / bảng + chữ phụ · 10 % màu nhấn, chỉ cho nút chính của việc và trạng thái cần xử lý (quá hạn, chưa đạt, SOS 2–3). Mỗi dòng tối đa **một** điểm màu nổi | đặc tả mục 1 |
| NH2 | **Thang chữ 12 · 13 · 14 · 16 · 20 · 26** (thay 12 · 13 · 14 · 15 · 17 · 22 · 28; `tailwind.config.js`): chữ thường **14**, bảng / lưới điểm 13–14, tiêu đề khối / panel 16, tiêu đề trang 20, số lớn 26. **Ngoại lệ: trang Hồ sơ HV (lớp `.hs-`) có thêm 15 · 18 · 21 · 52** theo mockup v57 chủ SP duyệt 23/12 (N373); không dùng bốn cỡ này ở trang khác. Vùng bấm ở 375 ≥ 44 px | đặc tả mục 1; #1995 |
| NH3 | **Badge tính chất giữ, gom một kiểu** (SOS, Đạt / Chưa đạt, kỹ năng L R W S, mã tuần): mặc định viền mảnh, không nền; chỉ SOS 2–3 và "quá hạn" có nền màu. Dòng việc tối đa **2 chip** | đặc tả mục 1 |
| NH4 | **Luật hạn (mọi màn):** ngày luôn **dd/mm/yy** (K7); màu chữ thường (còn xa) · vàng (hôm nay → còn ≤ 2 ngày) · đỏ (quá hạn); **chỉ tô màu CHỮ — không nền / viền / badge, không chữ "quá hạn n ngày", không chú thích màu ở bất kỳ đâu (chủ SP 24/11, thay bản 22/11)**; số đếm "m quá hạn" ở đầu nhóm giữ. Mã tuần giữ cho tuần thi / tuần học. Một hàm `mucHan` / `<Han>` | chủ SP 22/11; thay V8 (hạn `28/10`) |
| NH5 | **Chữ phụ:** bỏ hàng "Quy chế …" ở chân panel và câu giải thích lặp — luật vào ⓘ. Dòng phụ dưới tên việc chỉ giữ thông tin phân biệt (em / lớp / tuần / số bài). Đầu trang Công việc chỉ "n việc · m quá hạn" | đặc tả mục 1, 3 |
| NH6 | **Luật bảng chung:** cột tên đủ rộng, tên HV không cắt (N55) · cột số / điểm hẹp và đều · cột kết quả co theo nội dung · không điều khiển trong tiêu đề bảng · mã tuần một dòng (Lịch Test, hồ sơ lớp, Phân tích, lưới điểm) | đặc tả mục 1 |
| NH7 | **Công việc mọi vai chia theo loại việc**, đầu mục mỗi loại tách bạch (tiêu đề nhóm + số việc · quá hạn). Nút phạm vi Của tôi / Của GV / Tất cả ở hàng riêng. Làm thay = mở là làm, không nút / hộp trung gian (N64) | đặc tả mục 3; N64 |
| NH8 | **Panel việc:** khối Phụ trách · Hạn · Theo dõi ở phần trên, không thanh cố định riêng; Phụ trách = ảnh kèm tên; Theo dõi = chỉ ảnh, chật thì "+n", bấm hàng mở hộp đủ tên ngay dưới (N570 ④) | đặc tả mục 6, N570 |
| NH9 | **Luật cột (mọi bảng / lưới, chủ SP 24/11):** cột chia cân hết bề ngang — cột tên co giãn, các cột số / ô nhập rộng BẰNG NHAU, cột cuối căn sát mép phải; không dồn cột về trái rồi thừa khoảng ở cột cuối; bảng ít cột thì thu khung bảng. Số trong bảng là số trơn tô màu (không đơn vị, không badge). **Sửa 24/11 (chủ SP, mới nhất):** cột SỐ mặc định căn GIỮA (đầu cột căn theo); mọi ô trong một dòng thẳng TÂM dọc (`.bang td` `vertical-align: middle`, thay "chung đường cơ sở" của BANG-0, #2143); căn phải / trái chỉ khi rõ ràng hợp hơn (hạn ngày ở cột cuối sát mép, cột chữ). Màu số theo nghĩa giữ (Vượt xanh lá · Đạt xanh dương · Chưa đạt đỏ). Ngoại lệ: số ở cột SOS 1 / 2 / 3 của bảng SOS giữ ô viền | `thiet-ke/v24/cong-viec-gon-ghi-chu.md` mục 2 |
| NH10 | **Dòng việc khuôn A (Công việc, mọi tab + vai):** mỗi dòng một lớp, 4 cột lớp · ai · bài / chi tiết · hạn (tỷ lệ 4 · 5 · 4 + hạn sát phải), không cột nút; nhiều em mở tại chỗ, một em / "n em" không mũi tên mở panel; tên nhóm là tên việc; chưa mở panel thì danh sách rộng hết, ≤ ~560 px thì dòng hai tầng. **Panel việc: MỘT khung 720 px**, lưới nhiều cột cuộn ngang trong lưới. **Chờ duyệt:** mở tại dòng, Từ chối · Duyệt trên dòng, không hình tròn đầu dòng | mockup `thiet-ke/v24/` (#2049, chủ SP duyệt 24/11) |

## Luật V5 (22–24/10 — mockup `thiet-ke/v5/` #507–#510 + `docs/superpowers/specs/2026-10-22-overhaul-v5/` `04`, `10`; đã vào mã #528–#561)

| # | Luật | Nguồn |
|---|---|---|
| V1 | **Nâng cấp, không chép mockup:** giữ mọi thao tác V4 (Nhập điểm, + Case, ⋯, Xuất, Dán Excel ở thêm HV — 13/11 bỏ dán điểm…), sửa đồng bộ cả phần mockup không vẽ (panel, hộp, popover, chân lưu, rỗng / lỗi); xung đột → [XM] | `10` mục 8; CLAUDE.md |
| V2 | **Màu PISA từ logo:** xanh `#273C8F` (cấu trúc: thanh điều hướng `--dieu-huong-*`, nút chính sáng) · hồng `--hong` chỉ để **nhận diện** (logo, chữ khớp khi tìm) — hồng KHÔNG mang nghĩa lỗi / SOS. Ở Hồ sơ HV, hồng `--mt` là màu dữ liệu Mock Test, xanh `--lop` là màu bài trên lớp (N354, N362). Tối: xanh bớt ngả tím, nền `#050a16` (P3) | `04` M19; `10` P3 |
| V3 | **Logo:** chữ "PISA" hồng đậm + "TRACKING" mảnh giãn chữ, không ảnh logo trung tâm; "TRACKING" trắng cả ở chế độ sáng vì thanh vẫn nền xanh (chữ đen 2,1 : 1 — [XM] #545) | `10` mục 8; #545 |
| V4 | **Bốn nhóm badge, một cỡ** (cao 22, chữ 12 / 600, `ui/Nhan.tsx`): ① kết quả học tập `NhanKq` — góc 4 px, viền 1 px màu nghĩa, ✓ ✗ – đứng đầu · ② lịch thi `NhanLich` — nền xanh lơ đặc, góc 2 px ("Đã thi · chờ KQ" không nhầm Đạt) · ③ tiến độ xử lý `Nhan` — viên tròn nền xám + chấm màu; sắp hạn / quá hạn nền nhạt + ⚠ · ④ mức SOS `ChipSos` / `lopSos` | `04` M12 (C23); #528 NEN-V5 |
| V5 | **SOS 1 · 2 · 3 = rỗng · nền vừa · đặc (MAU-MUC, chủ SP 28/10 — thay P6):** mức tách bằng ĐỘ ĐẶC nền trước, màu (vàng → cam → đỏ, không hồng) sau; mọi chip SOS, ô đếm hàng lớp, làn Case biểu đồ D đi qua một chỗ (`lopSos` / `MAU_THANH_SOS`). SOS 1 viền mảnh vàng trên nền thẻ · SOS 2 nền cam vừa `--sos2-nen` + viền 1 px · SOS 3 nền đỏ đặc `--sos3-nen` chữ trắng; cùng viền 1 px, chữ 600. Nền hai mức liền nhau cách ΔL ≥ 0,10, chữ / nền chip ≥ 4,5 (đo `thiet-ke/v7/kiem-mau-muc.py`, kể cả giả lập deutan / protan). Tạm = giữ nền của mức + viền đứt + chữ "tạm". Rê chuột chip có nền: sáng lên, không đổi nền | `thiet-ke/v7/mau-muc.html`; P6 cũ |
| V6 | **Ít chữ (P1):** không câu giải thích luật / cách tính trên màn chính → dấu **"?"** (`NutLuat`) hoặc ⓘ; chú thích trong mockup không lên web | `10` P1 |
| V7 | **Phân cấp (P2):** nhãn nhỏ xám / giá trị đậm (`NhanGt`, dòng thông tin đầu hồ sơ), chính trước phụ, dữ liệu tách thao tác; không lạm dụng badge | `10` P2 |
| V8 | **Hạn = ngày thật** `hạn 28/10` (P7), không thứ, không "tuần này / tuần sau"; tháng thi dự kiến luôn kèm năm `Dự kiến 02/2027` (P5); "Thi tháng này" thay "Thi tuần này" (P4) | `10` P4, P5, P7 |
| V9 | **Thời gian tự do (P9):** Từ tuần → Đến tuần; Phân tích thêm **Toàn bộ** · **Chọn khoảng tuần**, không trần 52 tuần (#558); hồ sơ GV mặc định 4 tuần; ô chọn một tuần `‹ W3 SEP ›` + **Tuần này** (#560) | `10` P9 |
| V10 | **Trang đầu mọi vai = Tổng quan tình hình** (3–4 chỉ số + khối theo vai + cột "Chờ bạn duyệt" / **Điều hướng**), không form làm việc; việc làm ở **Công việc** (GV, TVV có Công việc riêng, Admin, QL). Thay G3 | `04` M1, M2 (C04, C05); #551 |
| V11 | **Số → panel giải thích đúng số (bản M6, chủ SP 27/10 — thay C22 "chỉ đọc"):** tên, phạm vi, ngày dữ liệu, tổng + đơn vị, danh sách đúng tập tạo ra số, Cách tính. Dòng mà người xem **có quyền làm** → bấm mở việc ngay trong CÙNG panel (view kế, ‹ về đúng dòng; máy chủ `kemViec`); không có quyền → **một câu "ai làm được"** (`chuAiLamDuoc`), không 403 trống. Báo cáo / Phân tích giữ chỉ đọc (G8). Một panel một lúc, không panel chồng panel. Số theo **lượt của từng HV** (P8). Pilot 6b-2: ô "Case chưa chốt PA" — 6 nhóm phân rã máy chủ (rỗng không vẽ, quá hạn lên đầu nhóm), dòng → view Case (khối Case A) | `04` M3; `10` P8; M6 #605 (Q3, Q4)
| V12 | **Sau lưu (bản 26/10, chủ SP 26/10 — thiết kế deploy-ux 4.1):** ① **Lưu** chờ máy chủ → ở lại, "✓ Đã lưu" (**luôn màu xanh** — chủ SP 14/11, thay K-HTT-3 xám), nút chính thành **Bài tiếp ›** (không gửi lại) · ② **Lưu · bài tiếp ›** (chấm) / **Lưu · việc tiếp ›** (panel việc) chỉ chuyển khi máy chủ đã nhận; lỗi → ở lại, giữ chữ, focus ô sai (lỗi máy chủ: ô điểm đầu) · ③ không đổi gì: bài xong → chuyển ngay, không gọi máy chủ; ô trống → ở lại, nhắc "Ô còn trống — nhập điểm hoặc Vắng" · ④ **Vắng** ghi "-" rồi chuyển, toast Hoàn tác · ⑤ bài kế = bài CÒN THIẾU của người xem (`baiKeTiep`, ảnh chụp thứ tự lúc mở): cùng kỹ năng phía sau → vòng lên → kỹ năng khác theo cột · ⑥ chân hộp "Tiếp: Reading · Minh Anh" · ⑦ hết: "Đã xong phần của bạn · {lớp · lượt}: đã lưu n bài" + **Lớp tiếp: {mã} ›** / **Việc tiếp ›** / Đóng — không bao giờ "cả lớp xong"; trang một em: bài trong lượt → **Lưu · em tiếp ›** (danh sách nguồn) → "‹ Về {nguồn}" · ⑧ Enter = nút chính, Enter trên nút = nút đó, nhận xét Ctrl / Cmd + Enter, bỏ qua khi gõ IME · ⑨ chống bấm đôi bằng ref, "Đang lưu…" chỉ ở nút đã bấm · hộp một trường đóng sau lưu: **Lưu · đóng** · ô gõ trực tiếp lớp thường: Enter xuống hàng, bỏ qua ô chỉ đọc · không tự chuyển theo giờ | `04` M16; R1-LUU-TIEP |
| V13 | **Đơn vị luôn ghi** (việc / bài / HV / lượt / Case). **S11 (chủ SP 05/11 duyệt `thiet-ke/v12/cong-viec.html`, thay bản #886): một DÒNG việc = 1** — dòng gộp "Cả lớp" = 1, không nhân kỹ năng × em; mọi số việc (badge, Công việc, Tổng quan, hồ sơ GV / lớp) cùng một hàm `demDongViec`. Badge Công việc = dòng **của người xem cần làm ngay** (quá hạn + hạn hôm nay; 0 → không số; có quá hạn → đỏ) = ô "Của tôi"; "Của GV" / "Tất cả" không số; đầu trang không "n việc · n HV · n bài"; số bài / em chỉ ở thẻ phụ của dòng. **Chuông (chủ SP 11/11 "Dùng số chung", mockup `thiet-ke/2026-11-11-chuong-v2/`): số = badge Công việc** (việc cần làm ngay, cùng `demDongViec`; có quá hạn → dáng đỏ như badge); hộp chuông: Việc cần làm theo loại (đầu khối "⚠ n quá hạn · m hôm nay · k việc" = Công việc) + Cập nhật (tin một chiều, không vào số) | `04` M15; #560 (nợ #528); v12 S11; CHUONG-V2 |
| V14 | **Tìm kiếm thanh trên:** `/` hoặc `Ctrl K`; nhóm Học viên · Lớp · GV, chỉ trong phạm vi quyền máy chủ; chữ khớp tô hồng | #560 k1 |
| V15 | **Ô MT thiếu nhận xét:** chỉ MT mới nhất của em, ô **viền vàng** + nhắc ở tooltip / tên đọc màn — không chữ dưới ô, không chặn lưu (LUAT-NX-MT, N8) | `10` mục 7; #549, #560 |
| V16 | **Tiêu đề trang 22 / 700** (`text-xl` = 22 trong thang Tailwind; mockup `.h-trang`). Còn lệch 17 px (`text-lg`) ở 11 trang — CHAM-LAI sửa (`plan.md` mục 4) | `04` mục 2.2; mockup V5 |
| V18 | **Công việc ba tầng** (CONG-VIEC-2, chủ SP duyệt mockup `thiet-ke/v7/cong-viec-2.html` #621): ① **nhóm việc** — thẻ riêng, dải `--surface-2` + vạch trái 3 px **một màu nhấn** (xám = bài chấm chéo, không phải việc của bạn) + biểu tượng nét, 15 / 700, chip đếm vuông có đơn vị, dính khi cuộn (`DaiNhom`, dùng cả cho Chờ bạn duyệt / Việc quản lý) · ② **học viên** — vòng tròn chữ đầu 28 px + tên **15 / 600** (link hồ sơ) · lớp 13 · SOS **một lần**; em một việc vẫn có khối; khối cách khối kẻ bậc 1 `--o-nhap-vien` hết bề ngang, hai việc của cùng em kẻ bậc 2 `--line` từ chữ tên việc (v12 S12) · **lớp / nhóm em** — ô vuông biểu tượng, chính dòng là việc; dòng gộp ô chồng có số: "n em ▾" mở khay em, hoặc làm cả dòng (`moCaDong`) · ③ **việc** — thụt dưới tên + nét cây 1 px, tên **15 / 500** không lặp tên em, phụ 13, **hạn cột cố định 136 px** (`ChipHan`) + nút 112 px; "›" = việc đổi trang · "việc tiếp" đi hết nhóm (sau → vòng lên), hết nhóm → thẻ "Hết việc {nhóm} của bạn" + "Còn: {nhóm} · n việc" + Việc tiếp › · 375: chạm cả dòng, hạn dưới tên, ẩn nút (trừ "n em ▾", Gia hạn) | D5 / D5b sửa tối 27/10 |
| V19 | **Luật Quay lại (M6, chủ SP 27/10 Q2):** ‹ = lùi một view · Back trình duyệt / vuốt Back điện thoại = cũng lùi một view (mỗi view sâu = một mục lịch sử `?panel=`); ở view gốc thì đóng panel; mở từ link sâu (thông báo, tab mới) → thay URL bằng view cha, không rời app · ✕ / Esc / bấm nền = đóng cả panel về URL trước khi mở (còn chữ chưa gửi thì hỏi MỘT lần) · link (tên / mã / "Hồ sơ") = đổi trang, Back về đúng view · nháp theo người + Case + view · **một chuỗi view một bề rộng** (720 ở 1440 cho chuỗi Case, toàn màn ở 375 — `XemCha.rong`) | M6 khu "Quay lại"; 6b-1 #618, 6b-2
| V20 | **Sau lưu trong chuỗi Case (Q1):** form mở TỪ view Case (Thêm PA, Ghi kết quả) lưu xong **tự về Case**, thẻ PA vừa đổi viền nhấn + "✓ Đã thêm PA · Hoàn tác" (10 giây, đường đảo máy chủ); form mở thẳng (Công việc, link) giữ "✓ Đã lưu · Việc tiếp ›" (V12). Danh sách số: **"Case tiếp ›"** = Case kế bạn làm được, chưa xử lý, theo thứ tự danh sách (Q7), thay view — ‹ vẫn về danh sách; hết → "Hết Case chờ trong danh sách". Hộp điểm giữ V12 | M6 Q1, Q7
| V21 | **Luật chữ đầu mục (M6 vòng 2, chủ SP 27/10):** Đầu nhóm danh sách = dải nền `surface-2` rộng hết panel, chữ 15 / 700 `--text`, vạch trái 3 px **theo bước** (token sẵn có: trống PA `bad` · chờ nhận xét `soon` · chờ xác nhận PA `doing` · chờ duyệt đổi `hong` · PA xong `ok` · không theo dõi `text-faint`; màu luôn kèm tên nhóm), chip đếm vuông (Case còn chờ; hết → ✓), dính khi cuộn · Đầu mục view Case (Case · Phương án · Kết luận · Lịch sử · Bằng chứng — `DauMuc`) 15 / 700, vạch 3 × 18 px `--accent`, đường kẻ + khoảng trên 22 px, chip đếm vuông · Tên dòng 15 / 500 · Tên thẻ PA 15 / 600 · Nhãn 13 / 500 `text-dim` (cột 7.5rem; 375 nằm trên giá trị) · Giá trị 15 (điểm là giá trị chính: màu kết quả + ✓ / ✗) · Phụ 13 · Tiêu đề panel 17. **Đổi tên:** "Vấn đề" → **"Case"**; "Ghi nhận" → **"Mô tả"** (mô tả Case — N8) | mockup M6 "Vòng 2 · chữ"; 6b-2
| V22 | **[N308 — chủ SP 21/12: bỏ ⚠ và vòng "sắp" đã thêm ngày 16/12; hạn chỉ còn ngày dd/mm/yy tô màu, ở mọi màn; khối Tuyến không có chữ "hạn" trước ngày]** **Hạn chỉ bằng MÀU, không biểu tượng (chủ SP 14/11, thay ⚠ ở mọi badge / chip / số hạn):** badge, chip việc, số quá hạn / chưa tới hạn, chữ hạn trong dòng việc, đầu mục ("1 quá hạn"), badge tab, ô số bảng: **đỏ = quá hạn · vàng = gần tới hạn · thường = chưa tới**; KHÔNG ⚠ hay biểu tượng nào kèm. Chữ ("Quá hạn 1 ngày", "hạn hôm nay") vẫn nói nghĩa nên không chỉ dựa vào màu. ⚠ chỉ còn cho cảnh báo không phải hạn (lỗi, chặn, xác nhận) | chủ SP 14/11 |
| V23 | **Luật 03/12 (chủ SP, `plan.md` 1.6):** N136 ô nhập rõ, khác chữ chỉ đọc · N137 việc đơn = Mô tả hỏi → Kết quả trả lời, Tuyến ở mọi việc, việc con = bước Tuyến · N138 không giới hạn chữ Mô tả / Kết quả · N139 một HV SOS một dòng — chi tiết ở mục **Components** (Ô nhập, Chữ bấm là sửa, Ô soạn, Panel việc, Dòng SOS) | N136–N139; #2633 #2645 #2641 #2655 #2663 |

## Luật 21/10 (overhaul — chủ SP duyệt #486; thắng phần mô tả bên dưới khi khác)

Nguồn: `docs/superpowers/specs/2026-10-20-ke-hoach-overhaul/` — `02` quyết định, `04` hệ thiết kế (chi tiết từng thành phần), `05` workflow.
Phần bên dưới mục này là **bản ghi mã hiện tại**; dòng ghi "→ Luật 21/10" sẽ đổi ở PR nền (NEN-TYPO-MAU, NEN-BANG, NEN-SO-PANEL, NEN-TUAN — `07` mục 6).

| # | Luật | Nguồn |
|---|---|---|
| G1 | **Khung mockup đã duyệt thắng** file này và luật giao diện cũ hơn ngày duyệt (trừ nghiệp vụ, quyền, chống mất dữ liệu) | 02 mục 2.3 (9.1-1); 04 mục 1.8 |
| G2 | **Thi** = kỳ thi thật (IELTS…) · **Test** = MT, Progress, Final, Mini…; gọi chung "Test". Chữ trạng thái Test theo bảng thuật ngữ Rulebook ("Đã làm bài", "Vắng", "Đã huỷ · vắng 2 lần", nút "Bỏ khỏi đợt") | 02 mục 2.5 (V2 I.5), 4.7 A8 |
| G3 | ~~Việc của tôi ở trang đầu vai; TVV không thêm mục Công việc~~ → **thay bằng V10** (trang đầu = Tổng quan tình hình, việc ở Công việc, TVV có Công việc) | 02 mục 2.9 (Q-A1 ①); V5 `04` M1, M2 |
| G4 | **Một danh sách một kiểu mở:** danh sách có khung phải → mọi dòng mở ở khung phải; bảng rộng không khung phải → mở dưới hàng; danh sách hẹp không mở rộng tại dòng; mở cái mới thay cái cũ, không panel chồng | 04 mục 9.2; 02 4.7 C5, A12, A14 |
| G5 | **Thang làm tại chỗ 0–5**, chọn bậc thấp nhất đủ dùng: 0 chỉ xem · 1 một bấm + Hoàn tác 10 s · 2 hộp neo / mở dưới hàng · 3 khung chi tiết phải (375 toàn màn + "‹ Quay lại") · 4 panel rộng · 5 trang riêng (xem hồ sơ, cần không gian lớn); modal chỉ để xác nhận hậu quả lớn | 04 mục 9.2; 02 4.1 (10.7-6) |
| G6 | **Một nghĩa một dáng:** ô số (`OSo`) = mở tại chỗ / panel · chữ + "›" = đổi trang (không "›" trong nút) · tên em / mã lớp / chip lượt = link mở hồ sơ, **không ký hiệu "↗"** (chủ SP 28/10 — rê = màu nhấn + gạch chân, focus-visible rõ; nơi tên nằm trong nút mở thì link chữ "Hồ sơ" cuối dòng) · trợ giúp = nút **"?"** đầu trang; **không ⓘ trong panel** ("?" trong panel chỉ khi panel che đầu trang / popup — L15, chủ SP 07/12, thay "ⓘ = giải thích") · bỏ gạch chấm chấm dưới chỉ số · số 0 không bấm · **số bấm được không gạch chân** (chủ SP 05/11, luật mật độ M1 + M10 — toàn web, một chỗ: `LOP_OSO` mang lớp `so-bam`, luật ở `index.css`): màu nhấn, đậm; gạch chân chỉ khi rê / focus-visible; số nằm giữa câu ở dòng phụ chữ nhỏ (`.text-xs`) GIỮ gạch (WCAG 1.4.1); trong ô bảng / dòng phụ chữ 500, quá hạn đỏ vẫn đậm | 04 mục 8; 02 2.5 (V3 II.1.1, II.1.3); `2026-11-05-mat-do-thong-tin/de-xuat.md` M1, M10 |
| G7 | **Số trên trang = số dòng panel** (cùng hàm, đúng tập tạo nên con số); một phạm vi số cho cả trang | 04 mục 1.6, 9.3; 02 2.3 (9.1-4) |
| G8 | **Báo cáo thuần:** báo cáo / Phân tích không lồng việc, không cột quá hạn; chỉ bảng theo dõi việc mới có quá hạn | 02 2.5 (V3 II.3) |
| G9 | **Cấm điều khiển trong tiêu đề bảng** (`th` không chứa ô nhập / nút / select); công cụ bảng ở một hàng ngoài khung; căn tiêu đề = căn ô theo kiểu cột (`Bang`) | 04 mục 6.2–6.3; 02 2.5 (V2 I.7, V3 I.3) |
| G10 | **Thời gian:** bộ lọc chỉ Từ tuần – Đến tuần (`Khoảng tuần`); **"Toàn bộ" chỉ ở 6 tab Phân tích**; thi thật giữ tháng / ngày; không hàng nút / chip "Tuần này · Tuần trước", "Ngay hôm nay · W4 SEP" (V5: khoảng tự do, không trần — V9; ô một tuần có nút **Tuần này** cạnh ‹ › — #560) | 02 2.5 (V2 I.1, V3 II.5), 4.7 B12, B13 (X-06) |
| G11 | Thứ tự menu: Tổng quan → Danh sách Học Viên → Test → Công việc → Phân tích (N472, N473: bỏ Tutor, đổi tên trang) | 02 2.4 (V1 I.2) |
| G12 | Màu kết quả tô **chính con số điểm** (✓ / ✗ trước số), mọi chỗ có điểm; không % trong ô ("✗ 17/25") | 02 2.4 (V1 I.3), 4.7 A6 |
| G13 | Thang chữ **12 · 13 · 14 · 15 · 17 · 22 · 28** (ô bảng / ô nhập 15, lưới điểm 14, nhãn 13, tối thiểu 12 — **ngoại lệ duy nhất: tên TVV dưới tên HV ở bảng em hồ sơ lớp 11 px, chữ phụ mờ — chủ SP 30/10**); không in hoa | 02 4.7 A4; 04 mục 2.2 |
| G14 | **Đang chọn** = nền nhấn nhạt + vạch trái 3 px, khác hẳn vòng focus 2 px; vạch trái hàng nhóm màu trung tính — **trừ dải nhóm danh sách theo bước** (V21: vạch theo bước, chủ SP 27/10 — màu luôn kèm tên nhóm) | 02 4.7 A11; 04 mục 6.3; M6 vòng 2

## Overview

**Creative North Star: "Bàn làm việc của giáo viên"**

Gọn, rõ, yên tĩnh. Người dùng mở PISA để làm việc — nhập điểm, xếp lịch, xử lý Case — nên màn nào cũng phải cho thấy ngay
việc còn thiếu và làm được tại chỗ. Mật độ cao kiểu bảng dữ liệu, nhưng cột hàng thẳng, không dồn chữ. Màu không dùng để
trang trí: màu chỉ báo **trạng thái**. Giao diện mặc định **theo máy** (`prefers-color-scheme`), chọn Sáng / Tối trong menu tài khoản; chế độ sáng
`:root[data-theme="light"]` cùng bộ token.

**Key Characteristics:**
- Bảng và danh sách là chính; hàng nhóm (lớp) đậm có vạch trái, hàng con nhạt hơn.
- Một màu nhấn xanh (`accent`) cho hành động chính và mục đang chọn.
- Trạng thái bằng chip nhỏ có màu + chữ.
- Thời gian ghi bằng mã tuần `W2 OCT`; con số dùng chữ số Inter, `tabular-nums`.
- Thao tác phụ gom vào menu ⋯; sửa trong hộp / panel nổi, không chuyển trang.

## Colors

Nền xanh than tối, một màu nhấn xanh pastel, và một bộ màu trạng thái cố định. **V5 (NEN-V5 #528):** giá trị theo `thiet-ke/v5/v5-nen.css` (màu PISA từ logo — V2),
tên biến cũ giữ nguyên; bốn nhóm badge thay "5 nghĩa" dưới (V4, V5). Đo tương phản: `thiet-ke/v5/kiem-tuong-phan.py`, phép kiểm `nenGiaoDien.tests.ts`.

- **Nền / bề mặt**: `bg` → `surface` (thẻ, panel) → `surface-2` (nút, ô phụ). Vạch kẻ `--line` mảnh, `--line-strong` khi cần rõ.
- **Nền tách lớp** (OV-15a, chủ SP 19/10): trang tối hơn (`bg`), thẻ / bảng sáng hơn một bậc (`surface`), viền rõ hơn (`--line` 0.18, `--line-strong` 0.32).
- **Nhấn** (`accent`, sáng `#1d5fbf`): nút chính, focus ô nhập, **đang chọn = viền khung 2 px quanh cả hàng** (`row-active`), không tô nền; thắng mọi nền. → Luật 21/10 G14.
- **5 nghĩa — dáng / ký hiệu mang nghĩa, màu chỉ phụ** (mockup OV-14 1 §1a; → **V5 thay bằng bốn nhóm badge V4–V5**, dòng 2 "chip SOS chỉ viền" và tím / magenta đã bỏ; quá hạn nay cùng màu lỗi `bad`, luôn kèm ⚠):
  1. Nhấn — đang chọn, nút chính, focus.
  2. Kết quả — chỉ trong ô điểm và chip SOS: ✓ xanh lá vượt kỳ vọng · ✓ xanh dương (`doing`) bằng · ✗ đỏ (`bad`) dưới (SVG nét trơn, không vòng tròn);
     "Chưa đủ điểm" chỉ chữ. Chip SOS chỉ VIỀN (`--sosN-rgb`) + chữ (`--sosN-chu-rgb`), không nền: vàng 1 px · cam 1,5 px · đỏ 2,5 px + viền đôi; tạm = viền đứt.
  3. Đã thi — nền cả hàng `--da-thi-bg-rgb` + vạch trái 3 px `ok` + chip "Đã thi · chờ KQ" / "Có KQ · chờ bước tiếp". Nền hàng CHỈ cho nghĩa này.
  4. Hạn — chỉ chữ: quá hạn đỏ `late`, không ⚠ (N308; không chip, không nền, không tô hàng); sắp hạn / hôm nay vàng `soon`. Hạn ghi ngày `hạn 18/09`, không thứ.
  5. Trung tính `muted` — mọi trạng thái khác (chờ duyệt, chờ chấm, Chưa chốt PA…). Đã bỏ tím `wait` và teal `chon-*` (OV-15a).
- Đạt = `ok`; `bad` còn cho thao tác nguy hiểm.
- **Giảm độ rực (D4 MAU-WEB, chủ SP 27/10 — "giữ tông, giảm độ rực"):** nền, mặt, viền, chữ, thanh điều hướng, xanh logo, hồng logo GIỮ; mọi màu nghĩa giảm chroma OKLCH, giữ độ sáng — trạng thái / SOS / lịch / kết quả × 0,65 (sáng: đỏ lỗi, quá hạn, SOS 3 × 0,8), nhấn tối × 0,8, chữ hồng × 0,85. Đỏ chữ tối (lỗi / quá hạn / ✗ dưới) `#e89a8c` hơi ngả cam để ✓ vượt ↔ ✗ dưới vẫn tách khi mù màu đỏ–lục (deutan ΔE 14 ≥ 10, K-MAU-2). Màu mới không được rực hơn mức này. Nút chính ở tối: nền `--nut-chinh-nen` xanh thẫm + viền `--nut-chinh-vien`, không tô kín `--accent` (sáng giữ tô xanh logo). Bảng so sánh + đo: `thiet-ke/v7/bang-mau-moi.html`, `kiem-tuong-phan-mau-moi.py`.
- Chữ phụ: `text-dim` (quan trọng), `text-faint` (nhỏ) — cả hai ≥ 4,5:1 (chủ SP 30/10, khớp phép kiểm) trên `bg`, `surface`, `surface-2` ở sáng lẫn tối (`prOv15a`).

## Typography

- **Be Vietnam Pro** cho mọi chữ; **chữ số lấy từ Inter** (khai báo `@font-face` cùng tên, `unicode-range` 0–9) để số thẳng hàng.
- **Thang 12 · 13 · 14 · 16 · 20 · 26** (NHẸ HƠN NH2, thay NEN-TYPO-MAU #497; `tailwind.config.js` đặt `fontSize`, không extend): `xs` 12 badge / dòng phụ · 13 (`text-[13px]`) đầu cột,
  nhãn, `btn-sm` · `sm` 14 lưới dày, giá trị panel · `base` 14 chữ thường, ô bảng, nút · `lg` 16 tiêu đề khối / panel · `xl` 20 tiêu đề trang · `2xl` 26 số lớn.
  Ô nhập ở 375 = 16 (Safari không tự phóng to). Đầu cột **không in hoa**. Line-height Việt ≥ 1,45 (nhiều dòng), tiêu đề ≥ 1,3.
- Hàng nhóm đậm, hàng con nhạt hơn (cỡ theo thang trên).
- **Độ đậm (MAU-WEB-2 D10, 27/10):** chữ thường 400 · nhãn (ô form, trường panel, nút phụ `btn-sm`, tab / chip lọc / nút đoạn KHÔNG chọn) 500 ·
  mục đang chọn, nút chính, tên đầu dòng (`.ten-ho-so`), đầu cột, badge 600 · tiêu đề trang / khối, số chính (`OSo`), tên lớp hàng nhóm 700 · không dùng 800 (trừ logo).
  **Nút việc ở dòng Công việc / Chờ bạn duyệt** (Nhập điểm, Nhập hộ, Làm thay, Chấm, Duyệt, Trả lời…, Gia hạn, Bỏ qua — cột nút) **600** như mockup v12 `.nut`
  (PTA chốt 05/11 #934, [XM] K1); nút `btn-sm` màn khác giữ 500 tới PR màn đó.
  Ô hàng nhóm ghi `font-normal` thì giữ chữ thường (`.hang-lon > :where(td)`).
- **Số căn giữa** + `tabular-nums` (`td.tabular-nums`, đầu cột số); tên / chữ dài căn trái (C06).
- Đối tượng trong khối **Cần làm** của panel v3 (tên PA, mức kỷ luật, loại meeting): **15 px đậm 700** (OV-12e, chủ SP 14/10).
- **Không chữ < 11 px** ở bất kỳ đâu (→ Luật 21/10 G13: tối thiểu 12 (trừ .tvv, G13)).
- Số liệu, điểm, mã tuần: `tabular-nums`.

## Layout

- Chỉ `<main>` cuộn (một thanh cuộn); không cắt chữ, nút không tràn (PR-KHUNG).
- Kiểm ở **375** và **1440**, cả sáng và tối.
- Bảng tra cứu dài (nhiều hàng số ngắn, vd Quản trị › Bảng quy đổi band 41 hàng): `Bang chat` — hàng 32 px ở ≥ 640 px (đệm dọc 4 px), < 640 px giữ 44 px (vùng chạm); căn theo kiểu cột như mọi bảng (BAND-QUY-DOI, PTA 28/10).
- Bảng rộng: `.table-scroll` cuộn ngang trong bảng, trang không trượt ngang. Điện thoại (< 640 px): bảng chuyển thành thẻ, mỗi em một thẻ.
- Trên điện thoại: nút và ô nhập cao tối thiểu 44 px (`max-sm:min-h-[44px]`); máy tính 40 px.
- Thao tác: menu ⋯ ở đầu dòng / đầu hộp; hộp nổi neo vào chỗ bấm (`HopKyNang`, `HopThaoTacMt`); panel trượt (`KhungPanel`) cho form dài.

## Elevation & Depth

Phẳng, phân lớp bằng tông nền (`bg` → `surface` → `surface-2`) và viền mảnh, không đổ bóng trang trí. Bóng chỉ dùng cho vạch
trái (inset) của hàng nhóm / hàng chọn và vòng focus `0 0 0 3px var(--accent-soft)`.

## Shapes

- Bo góc theo "Luật đồng bộ (v60)" ngay dưới: 4 · 8 · 12 · tròn; ô sửa trong lưới điểm `.o-sua` giữ 0.375rem.
- Hai họ chip, cùng cỡ chữ 12 / 600, cao 22 px (NEN-V5): **chip tròn** (`CHIP_TRON`, bo tròn) cho tiến độ xử lý; **chip vuông** (`CHIP_VUONG`, bo 4 px, có viền) cho kết quả / mã (kỹ năng, tuần, điểm). Chip SOS `CHIP_SOS` cùng cỡ.
- Nút lọc nhanh dạng viên (rounded-full, cao 32 px).

## Quy ước chung (N589)

Chủ SP duyệt 31/12/2026, mẫu `thiet-ke/v80/quy-uoc.html`. Mới nhất, áp mọi màn, thắng các dòng khác về cùng điều (T5 về RP, V4 và V21 về số đếm, chip SOS, NH4 về chữ "quá hạn"). Đưa vào mã ở Đợt 78.

- **Mục đang chọn**: viền 1 px `--accent` đủ bốn cạnh, chữ đậm; chỗ chọn được nhiều mục thêm ✓. Bỏ gạch dưới, ô xám, tô đặc ở công tắc hai, ba mục (tab trang giữ gạch dưới).
- **Mở thêm dòng**: "Xem thêm n" + mũi tên, mở tại chỗ, bấm nữa thì thu. Sang trang khác: "Xem tất cả ›".
- **Số cạnh tiêu đề** (N590): mỗi số một viên tròn nhỏ, cao 18, nền `--surface-3`, không viền, chữ 12 / 600. Viên đỏ chỉ cho việc quá hạn.
- **Bậc vi phạm**: RP vàng, WL đỏ, chip vuông như Danh sách. Nét đứt CHỈ nghĩa "dự kiến, Head chưa duyệt"; đang xử lý dùng chip tròn có chấm.
- **SOS của một HV**: S1 · S2 · S3 ngay sau tên, kỹ năng là ô riêng, chỉ ở chỗ cần.
- **Số HV theo mức SOS**: "7 HV S3 1 S2 2 S1 4", mức nặng trước, số ngoài nhãn.
- **Case chưa chốt**: "Đang mở", viền tròn 1 px `--accent`, chữ `--accent`, không nền, không chấm, cao 22. PA đang làm: "Đang chạy".
- **Việc**: Chưa xong · Quá hạn (còn mở, qua hạn, đỏ) · Làm muộn (xong sau hạn). Không "Chưa làm", "Muộn", "Trễ n ngày".
- **Thời gian**: ngày 28/12/26 luôn có năm · tuần W5 DEC · tháng 01/2027.
- **Số** (N590): 67 % (có khoảng cách), 4/7 (viết liền); đứng cạnh nhau thì ngăn bằng dấu chấm giữa: 57 % · 4/7. Màu chữ theo mức CHỈ ở chỗ có mốc sẵn: điểm HV lớp thường (xanh từ "Đạt từ" của lớp, chữ thường ở giữa, đỏ dưới "Học lại dưới"; lấy từ cấu hình, không viết số cứng; N594: mức giữa không vàng, nhãn và thẻ điểm ở mức này dáng trung tính) · tiến độ việc (đủ = xanh, qua hạn chưa đủ = đỏ, còn hạn = thường) · Phân tích lớp (dưới một nửa HV đạt = đỏ). Không tô số của từng GV, số chỉ để xem; band Fast Track giữ màu theo Target.
- **Ô chưa có số**: "–" mờ (N314). Ô nhập điểm để trống (N410). Tệp Excel xuất ra giữ "—".
- **Số bấm vào sửa được trong biểu đồ** (Target ở Hồ sơ HV, 77b): gạch chấm dưới số, ngoại lệ duy nhất của kiểu gạch chấm.

## Luật đồng bộ (v60)

Chủ SP duyệt 23/12/2026 (N372, N375), mockup `thiet-ke/v60/dong-bo.html` phương án ②. Áp cho mọi màn, hộp, menu. **Không áp trong panel** (`[data-pn]`): panel công việc giữ nguyên hình cũ, chỉ thêm điểm năm ô và nhận xét hai cột. Mục này thay các dòng cũ hơn về cùng điều.

- **Bo góc**: thấp hơn 28 px → 4 · từ 28 px → 8 · khung chứa, hộp, menu → 12 · chip lọc, số đếm, ảnh đại diện → tròn. Vạch và chấm dữ liệu trong biểu đồ không tính. Dùng `rounded` · `rounded-lg` · `rounded-khung` / `rounded-xl` · `rounded-full`; trong CSS dùng biến `--bo-*`. Thay "`btn-sm` 0.4rem" và 14 cỡ lẻ.
- **Nút**: cao 36, chữ 14 (`.btn`) · cao 32, chữ 13 (`.btn-sm`, `.nut-nho`, `.nut-them`, `.nut-xoa`, `.nut-ve`, `.nut-mui`) · cao 28 trong ô bảng. Chữ 500, nút chính 600. Không tự đặt chiều cao khác. Thay "máy tính 40 px".
- **Rê chuột**: nút đổi nền và viền · link, số bấm được gạch chân · dòng và mục menu đổi nền · ô nhập viền nhấn · chip lọc như nút.
- **Viền bàn phím**: 2 px màu nhấn, cách ô 2 px; khung cắt mép thì vẽ vào trong. Không vòng sáng riêng. Thay "vòng focus `0 0 0 3px`" (lưới điểm giữ cách riêng, N136).
- **Hộp cạnh nút và menu**: nền `surface`, viền `--line-strong`, bo 12, bóng `--bong-noi`.
- **Hộp hỏi giữa màn**: tên 16 đậm, ✕ `NUT_DONG` 36 cách mép 8, hai nút dồn phải, nút chính ngoài cùng và ghi đúng việc. Chỉ cho hậu quả lớn hoặc dễ mất chữ.
- **Đang chọn, đang mở**: nền `--accent-soft` + viền 1 px `--accent` đủ bốn cạnh. Bỏ vạch trái 3 px (thay HTT-6).
- **Đầu bảng**: nền `surface-2`, vạch dưới `--line-strong`; giữa hai cụm cột có vạch dọc.
- **Ảnh đại diện**: `AnhNguoi`, tròn: 24 trong dòng · 28 ở thanh trên và bình luận · 40 ở menu tài khoản · 72 ở hồ sơ cá nhân. Không viền: nền `--accent-soft`, chữ `--accent`; trên thanh đầu nền trắng chữ xanh; trên dòng đang chọn nền `--surface` (N438, khung v71).
- **Ô trong panel việc**: đang điền thì có khung, đang xem thì không; ô sửa được hiện nền nhạt khi rê chuột, giữ ▾. Mọi ô cao 32, cột Hạn cố định để các việc thẳng nhau (N438).
- **Dải số** `.dai-cs`: số 20 / 28 đậm, nhãn nhạt ngay cạnh.
- **Màu dữ liệu** hồng Mock Test, xanh trên lớp và ô nền đỏ dưới kỳ vọng: chỉ ở Hồ sơ HV.

## Components

- **Nút** `.btn`: nền `surface-2`, viền mảnh; hover đổi nền + viền nhấn. `.btn-primary` nền nhấn, chữ tối. `.btn-danger` chữ `bad`. `.btn-ghost` trong suốt. Tắt = mờ 45 %.
- **Ô nhập** (N136 — `.field`, `.oc`, `.sd`, `.vb-soan-o`, `.tt-o`, `OSuaTaiCho`; token ở `index.css`, không vá từng màn):
  khi dùng: mọi chỗ gõ / chọn (chữ, ngày `ONgay`, số, chọn, ô soạn B·I·U) ·
  cấu trúc: nền "lõm" `--o-nhap-nen` (tối `#070d1c` · sáng `#f5f7fb`, khác nền thẻ) + viền `--o-nhap-vien` (tối `#7a8cb3` · sáng `#6e7995`, ≥ 3 : 1 với nền khung chứa), nhãn ngay trên ô, chữ gợi ý `--o-nhap-goi-y` (mờ hơn chữ đã gõ) ·
  trạng thái: focus = viền nhấn 2 px (viền + bóng 1 px `--accent`, không đổi cỡ, cả khi bấm chuột) · tắt `--o-nhap-tat` + mờ · lỗi `aria-invalid` viền đỏ, bắt buộc `*` ·
  cấm: ô nền trùng nền thẻ, viền `--line` / `--line-strong` cho ô nhập, gợi ý bằng `--text-faint`.
- **Chữ bấm là sửa** (N97 + N136 — `.sd` Case / PA, `.vb-nd.bam` Mô tả / Kết quả, `OSuaTaiCho`): cùng dáng ô nhập (nền lõm + viền rõ), ✎ / ▾ như cũ; rê / focus viền nhấn; trống = chữ gợi ý ("Ghi kết quả…").
  **Chữ chỉ đọc** (`.vb-nd` không bấm, `.can-cu`, thông tin máy điền): khung mảnh `--line` hoặc không khung, KHÔNG nền — không được trông như ô. Cấm gạch chân để báo "sửa được".
- **Ô soạn** (`OSoan` / `OChu`, `ui/ChuDinhDang.tsx`, `congViec/KhoiGiaoViec.tsx`): thanh B · I · U · • · 🔗 dưới ô; nơi dùng thêm nút qua `thanhThem` (📎 đính tệp của panel việc).
  Không trần số ký tự, không bộ đếm "n / 200" ở Mô tả / Kết quả / ghi chú / Case / PA (N138 — máy chủ chỉ giữ trần kỹ thuật `TRAN_CHU_DAI` 10 000, báo tại ô; độ dài tối thiểu luật cũ giữ).
  Ô tự giãn theo chữ (`OSoan` contenteditable; textarea trong panel / `.o-mo` `field-sizing: content`), không thanh cuộn nhỏ trong ô.
- **Ô sửa trong lưới điểm** `.o-sua`: viền xanh nhạt, focus vòng nhấn. N136 KHÔNG áp (lưới dày, token `--o-sua-*` riêng).
- **Panel việc** (N137 — mọi việc, cả việc đơn và việc con SOS): khung đầu (Hoàn thành · Phụ trách = đúng người làm · Hạn · Theo dõi) → **Mô tả** = câu hỏi / yêu cầu của người giao (khối chữ; người làm chỉ đọc; chưa có → ⋯ "Thêm mô tả", không link "+ Thêm mô tả") → **Kết quả** = trả lời →
  **Tuyến** (`KhoiTuyen`; việc không có tuyến máy chủ → `tuyenViecDon`: "Giao việc / Tạo việc ✓ · Thực hiện ●"; bước tạo việc ✓ ngay từ đầu) → nút **"+ Việc con"** (`btn btn-sm`, có viền, hàng riêng sau Tuyến, trước Nhật ký; ⋯ vẫn có mục này).
  Việc con = **bước thụt dưới bước của việc cha trong Tuyến** (`gopViecCon`: tên · người · hạn · trạng thái, bấm tên mở panel việc con; "Xong a/b" đếm cả việc con).
  Tệp: 📎 trên thanh ô soạn Mô tả / Kết quả, tệp đã đính = chip ngay dưới ô (`BangChung kieu="chip"`, ✕ gỡ + Hoàn tác). Cấm: khối "Việc con" riêng, tiêu đề "Tệp", dòng "+ Tệp · + Liên kết" trong panel việc (khối Tệp cũ chỉ còn ở Case / vi phạm / biện pháp / báo cáo).
- **Dòng SOS ở Công việc** (N139): một HV × lượt SOS = MỘT dòng, không dòng việc con lồng dưới. Người giữ việc chính: dòng SOS, ô chi tiết "MTn · W… · a/b", bấm mở việc chính (việc con của mình là bước Tuyến); người chỉ giữ việc con: một dòng việc của mình đứng riêng. Của GV / Tất cả: một dòng mỗi HV, Phụ trách = người giữ việc chính; đếm / badge / chuông theo dòng (`donViDem`).
- **Ba ô chọn** (N331, `KhoiChonPa`, mockup `thiet-ke/v53/chon-pa.html`): khi dùng: 2–3 lựa chọn loại trừ nhau, mỗi lựa chọn đổi hẳn phần nhập bên dưới · cấu trúc: hàng 3 cột bằng nhau, mỗi ô = radio thật + tên đậm 14 px + hệ quả 13 px, cao từ 64 px, bo 10 px; ô chọn sẵn theo quy chế ·
  trạng thái: đang chọn = viền nhấn + nền `--accent-soft` · tắt = chữ mờ, dòng phụ nêu lý do ("Đã đủ 3 PA") · focus viền nhấn · nhiều HV: `LuaChonRadio` trong bảng, mỗi HV một dòng ·
  cấm: nút giả radio, quá 3 ô, giải thích dài dưới ô.
- **Hàng nhóm / con** (`.hang-lon`, `.hang-con`, `.khoi-nhom-*`): nhóm đậm có vạch trái 3 px màu nhấn, khi thu gọn vạch xám (→ Luật 21/10 G14: vạch trung tính).
- **Chip trạng thái** (`Nhan`): màu theo bảng trạng thái, chữ luôn có nghĩa khi bỏ màu. Tone `late` = chữ đỏ, không ⚠ (N308), không chip.
- **Chip SOS** (`ChipSos`, MỘT component mọi màn; dáng V5 ở `lopSos` — V5): "SOS 2 · R, W" / "SOS 3 tạm"; bấm chip = hộp "Vì sao SOS n" (tiêu đề → kết luận đậm → số → việc), không nút `?` cạnh (nút giải thích khác: ⓘ — G6).
- **V5 thêm:** `KhungPanel` (khung panel chung NEN-PANEL: dòng loại, hộp "Bỏ chữ đang gõ?", nháp theo việc, chân lưu thống nhất, 375 toàn màn + bàn phím) ·
  `Bang` (một mẫu bảng, kiểu cột, thẻ ở 375) · `OSo` (ô số mở panel chỉ đọc) · `ChiSo` / `DaiChiSo` (dải chỉ số Tổng quan) · `NhanGt` (nhãn / giá trị) ·
  `LichNho` (chọn tuần theo tháng) · `SaveState` + `KhoiXungDot` ("Bản đã lưu / Bạn đang sửa") · `LichSuThayDoi` (lịch sử trước → sau).
- **Ký hiệu điểm** (`DauKetQua` ✓ / ✗, `MuiTenKyVong` ▲ / ▼ chỉ ở hộp điểm lẻ không có cột kỳ vọng); xu hướng ở Hành trình bằng chữ "Tăng 0.5 / Giảm 0.5 / Không đổi".
- **Thẻ** `.card`: nền `surface`, viền `--line`, bo 0.75rem.
- **Đang tải**: `.skel` shimmer theo khung của nội dung.
- **Toast** báo kết quả lưu; lỗi máy chủ hiện ngay trong hộp/panel (`role="alert"`).

## Do's and Don'ts

**Do**
- Dùng token CSS (`var(--…)`) và lớp sẵn có (`btn`, `field`, `card`, `CHIP_*`, `KhungPanel`, `Menu`); thêm biến thể vào chỗ chung, không rải giá trị.
- Ghi tuần bằng `W2 OCT`; chữ nhãn 1–3 từ.
- Giữ cùng chữ cho cùng thao tác ở mọi màn (`CHU_THAO_TAC`, `CHU_MUC_HOP`).
- Làm thao tác tại chỗ (hộp, panel, ⋯) thay vì chuyển trang.

**Don't**
- Không đổi phông, bảng màu, bố cục đã khoá khi kế hoạch PR không ghi rõ và màn không có mockup mới đã duyệt.
- Không dùng màu trạng thái để trang trí; không dùng màu nhấn cho thông tin thường.
- Không chữ < 12 px (trừ .tvv, G13); không câu giải thích dưới nút/ô.
- Không hàng nút "Hôm nay · Hôm qua · 2 ngày trước" cho ô ngày.
- Không gradient, glassmorphism, đổ bóng lớn, minh hoạ trang trí.
