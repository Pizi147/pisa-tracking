# v39 · Việc tay (N226 · overhaul phần A) — ghi chú mockup

Nguồn: `docs/superpowers/specs/2026-12-15-overhaul-viec-tay/01-thiet-ke.md` (chủ SP duyệt 15/12, #2938) — luật L-VT1..6 (mục 5), thiết kế 6.1–6.9, tốc độ (7), PTA tự chốt (8).
Model: Opus 5.5 · high. **Chờ chủ SP duyệt** — duyệt rồi mới code.

Mở: `python -m http.server 5491 --directory thiet-ke` → `http://localhost:5491/v39/viec-tay.html#mk=a2`.
Dựng TRÊN khung v30 → v34 → v35 → v38 (danh sách Công việc, panel việc tay, toast, ô nổi, bình luận N220). `v39-viec-tay.js` chỉ thay thân panel việc tay
(`khungPanel`), thêm "+ Giao việc" ở đầu trang (`veCongViec`); `v39.css` chỉ dùng token sẵn có. Dữ liệu demo, hôm nay thứ Hai 30/11/2026.

## 1. Luồng (Intent `journey` — làm tay, skill Intent không có trên máy)

- **Đầu ra:** người nhận có một việc đủ thông tin (tên, hạn, mô tả, tệp, việc con) trong Công việc + một chuông; người giao theo dõi được tới khi xong.
- **Phát sinh từ đâu:** bất kỳ ai cần nhờ người khác làm một việc không do luật sinh (vd Head nhờ BPXL kiểm phòng trước ca tối, GV nhờ CX gửi lịch thi).
- **Ai làm / ai chốt / ai cần biết:** MỌI vai tạo + giao (L-VT1) · người nhận làm, bấm Hoàn thành · người giao (= người tạo, cố định) duyệt đề nghị hạn ·
  người theo dõi + Head / GĐCN trong phạm vi xem (L-VT3).
- **Các bước (đủ ba ô là giao được):** "+ Giao việc" → panel nháp mở tại chỗ → gõ **Tên** (ô tiêu đề) · chọn **Phụ trách** · gõ **Hạn** (ô gõ + lịch) → **Giao việc**.
  Mọi khối khác tuỳ chọn, cùng thứ tự như panel đã giao. Giao = 1 request (việc + việc con + theo dõi trong một giao dịch).
- **Sau khi giao:** panel chuyển sang đã giao **tại chỗ** + toast Hoàn tác. Sửa = bấm thẳng vào ô (tên, mô tả, chip, Hạn, Phụ trách…), lưu ngay — không màn "Sửa nội dung".
- **Sửa sai:** Hoàn tác (toast) · ⋯ › Xoá việc (giao nhầm) · ⋯ › Dừng việc… (Lý do + Dừng hẳn) · người làm muốn đổi hạn → Đề nghị hạn mới → người giao Duyệt / Từ chối trong khối Hạn.
- **Không mất chữ:** nháp không gửi gì tới khi bấm Giao việc; mạng lỗi → chân đỏ "Mất kết nối, chưa giao · chữ đang gõ còn nguyên" (375 bỏ vế sau cho vừa một dòng) + Thử lại; đóng nháp đã gõ → hộp hỏi chưa lưu sẵn có (`daSua`).
- **Bỏ (không thêm):** Trong kỳ / Dài hạn, ô Chi nhánh / "Toàn hệ thống", màn Sửa nội dung, "Thêm việc con" + "Thêm mô tả" trong ⋯, ba chip trong hộp Dừng, ô Tệp riêng, hai ô Lớp + HV, "Chưa giao".

## 2. Chỗ đặt + hình

- **"+ Giao việc"** ở đầu trang Công việc, MỌI vai. 1440: GV / TVV giữ "+ Task" là nút chính, "+ Giao việc" (viền) đứng cạnh — thứ tự như web (`HoTroHocVienTab.tsx`); vai khác: "+ Giao việc" là nút chính. 375: "+ Giao việc" ở đầu trang, "+ Task" giữ nút nổi như web (`NutTask noi="noi"`), ẩn khi panel mở (PTA chốt XM-5).
- **Panel nháp = panel việc tay** (rộng như nay, 60 % / 720 px). Đầu: ô Tên nhiều dòng tự cao như web (chữ 18 đậm, tên dài xuống dòng, không bị cắt khi gõ), dòng nhỏ vàng "Việc mới · chưa giao". Không ⋯ khi nháp (chưa có gì để Nhân bản / Dừng).
- **Khối đầu** = `kgv3` của web: Phụ trách * · Theo dõi / Hạn * · Khẩn cấp. Đã giao thêm cột Trạng thái (Đang làm) bên trái. Dấu * đỏ chỉ ở nháp. Người theo dõi tự có người giao ("Bạn").
- **Thân** (vạch chia giữa khối như v38): chip **Hạng mục · Loại việc** (dính với Mô tả) → **Mô tả** (📎 trên thanh định dạng, chip tệp dưới ô; trống = một dòng mờ "Thêm mô tả…")
  → hàng 2 cột **Liên quan** (một ô token: mã lớp hoặc tên HV) | **Lặp lại** (Không lặp / Hằng ngày / Hằng tuần / Hằng tháng + hàng thứ T2…CN + dòng "Hạn mỗi lần: tới T3 · đã cắt trước lần lặp kế (T4)")
  → [đã giao: **Kết quả / ghi chú**] → **Việc con** (nháp) / **Tuyến** (đã giao: Giao việc ✓ · Thực hiện + việc con thụt dưới) → [đã giao: Bình luận N220 · Nhật ký gập].
- **Việc con dòng nhanh:** [dấu ✓ khi đã giao] Mô tả · Người làm · Hạn · Theo dõi · **Mở rộng** · ✕ (nháp). "+ Việc con" dưới danh sách. Mở rộng → cùng panel, "‹ Quay lại việc chính" + tên việc chính.
- **Chân:** nháp thiếu → "Còn thiếu: Tên · Phụ trách · Hạn" + Giao việc mờ (`aria-disabled`, bấm vẫn được → báo lỗi ô) · nháp đủ → "Nháp · kèm 2 việc con" (một dòng cả ở 375) · đã giao → "✓ Đã giao / Đã lưu 15:40" + Đóng.
- **Đề nghị hạn:** người làm bấm Hạn ("01/12/26 │ Đề nghị hạn mới") → hộp nhỏ: Hạn mới (ô gõ + lịch) · Lý do · Gửi đề nghị. Sau gửi: dòng vàng hết bề ngang khối đầu "Đã đề nghị … chờ Vy duyệt · Rút".
  Người giao: dòng vàng ngay dưới Hạn — ai · hạn mới · (đang …) · lý do · **Từ chối** / **Duyệt**.
- **375:** khối đầu như web 375 (hai cột chia đều, ô chọn rộng hết cột, tên một dòng cắt "…"): hàng Trạng thái | Khẩn, rồi Phụ trách | Theo dõi, rồi Hạn (nháp: Hạn | Khẩn), Duyệt / Từ chối hàng riêng cao 44, việc con dòng nhanh xếp 3 hàng (mô tả + ✕ · người + hạn · theo dõi + Mở rộng), ô chọn hạng mục xếp trên – dưới, vùng bấm ≥ 40–44 px.

## 3. Bảng ý → trạng thái (mk)

| Ý (đề bài / bản thiết kế) | 1440 | 375 |
|---|---|---|
| Trang Công việc có "+ Giao việc" (mọi vai; GV cạnh "+ Task") | a0 (đổi vai ở thanh trên) | e0 |
| (1) Nháp trống | a1 | e1 |
| (2) Nháp đủ: chip HM · LV, Theo dõi, Mô tả 📎, Liên quan một ô, Hằng tuần T2 · T4 · T6 hạn "tới T3", Khẩn, 2 việc con dòng nhanh | a2 | e2 |
| (3) Việc con Mở rộng cùng panel + "‹ Quay lại việc chính" | a3 | e3 |
| (4) Đã giao · góc người giao: sửa tại chỗ, toast Hoàn tác, không Thêm việc con / Thêm mô tả trong ⋯ | b1 · b2 (⋯: Nhân bản · Dừng việc… · Xoá việc) | e4 |
| (5) Người làm: Hạn = "Đề nghị hạn mới" · đã gửi chờ duyệt · người giao Duyệt / Từ chối ở khối Hạn | c1 · c2 · c3 | e5 · e6 |
| (6) Đổi chip (hạng mục rồi loại việc) + toast Hoàn tác · việc máy sinh chip chỉ đọc | d1 · d2 · d3 | e7 |
| (7) Nhân bản = nháp "(bản sao)" | b3 | — |
| (8) Hộp Dừng việc chỉ Lý do + Dừng hẳn | b4 | e8 |
| (9) Lỗi thiếu ô (viền đỏ + chữ dưới ô + chân "Còn thiếu") · mạng lỗi khi Giao việc (chữ còn nguyên, Thử lại) | a4 · a5 | e9 |

Luật giao diện đã soát: không ⓘ trong panel (trợ giúp = "?" đầu trang) · ô ngày = ô gõ dd/mm/yy + nút lịch · hạn dd/mm/yy · trạng thái không chỉ bằng màu (✓ + gạch ngang việc con xong, chữ "Còn thiếu", viền + chữ lỗi) ·
không panel lồng panel (Mở rộng thay thân, hộp Dừng nằm trong panel) · ✕ / ⋯ dùng `.vuong` 36 px (375: 44 px) như panel sẵn có · một việc một kiểu mở.

## 4. Thao tác TRƯỚC → SAU

| Thao tác | Trước (web hiện nay) | Sau (mockup) | Lý do |
|---|---|---|---|
| Tạo việc tay | Form "Giao việc" riêng (CreateTask), chỉ Head / QT / CX | "+ Giao việc" mọi vai → panel nháp | L-VT1, 6.2 |
| Chọn chi nhánh | Ô Chi nhánh + "Toàn hệ thống" | Máy lấy theo người nhận | 6.2, 6.8 |
| Trong kỳ / Dài hạn | Chip ở form + đầu panel | Bỏ | 6.1 |
| Lớp / HV liên quan | Hai ô | Một ô Liên quan | 6.8 |
| Đính tệp | Ô Tệp riêng | 📎 trên thanh định dạng Mô tả | 6.8 |
| Thêm việc con | ⋯ › Thêm việc con + "+ Việc con" | Chỉ "+ Việc con"; dòng nhanh có Theo dõi + Mở rộng | 6.3, 6.8 |
| Thêm mô tả | ⋯ › Thêm mô tả | Ô Mô tả luôn hiện, trống = dòng mờ | 6.8 |
| Sửa nội dung | ⋯ › Sửa nội dung (màn riêng) | Bấm thẳng vào ô | 6.8 |
| Đổi hạn (người làm) | Đề nghị → Head duyệt | Đề nghị → **người giao** duyệt ngay ở khối Hạn | L-VT2 |
| Đổi Hạng mục · Loại việc | Không có | Bấm chip (người giao + quản lý) | L-VT6, 6.6 |
| Nhân bản | Không có | ⋯ › Nhân bản → nháp "(bản sao)" | L-VT6, 6.5 |
| Lặp | Hằng tuần / tháng | + Hằng ngày (= tích đủ 7 thứ), nhiều thứ, hạn tự cắt chuỗi dày | L-VT5, 6.4 |
| Dừng việc | Hộp có 3 chip trạng thái | Lý do + Dừng hẳn | 6.8 |
| Khẩn · Theo dõi · Hoàn tác · Xoá · Bình luận · Tuyến · Nhật ký | Có | GIỮ nguyên | 6.8 "Giữ" |

Không mất thao tác nào ngoài danh sách "Bỏ" của bản thiết kế (6.8).

## 5. [XM] — PTA Plan đã chốt 15/12 (XM-1 giữ "Phụ trách"; XM-5 theo web: 375 "+ Task" nút nổi; còn lại đồng ý như mockup)

- **XM-1 · Nhãn "Phụ trách" thay "Người nhận":** bản thiết kế viết "Người nhận"; khối đầu web (kgv3) đang gọi "Phụ trách". Mockup giữ "Phụ trách" (một khái niệm một tên). Đổi cả web sang "Người nhận" thì báo.
- **XM-2 · Việc con nằm trong Tuyến (đã giao):** web hiện vẽ bước Tuyến + danh sách việc con riêng. Mockup gộp: Tuyến = Giao việc ✓ · Thực hiện, việc con dòng nhanh thụt dưới Thực hiện — tránh vẽ hai lần.
- **XM-3 · Nháp không có Kết quả / Bình luận / Nhật ký:** "đủ các khối như panel đã giao" (6.2) — ba khối này chỉ có nghĩa khi việc đã tồn tại; nháp ẩn, còn lại cùng thứ tự.
- **XM-4 · Không nút Huỷ ở chân nháp:** ✕ ở đầu panel là lối ra (hỏi `daSua` khi đã gõ) — theo luật "không nút Huỷ sửa" (07/12).
- **XM-5 · 375 "+ Task":** PTA chốt theo web — "+ Task" nút nổi, "+ Giao việc" ở đầu trang (e0).
- **XM-6 · "+ Giao việc" ở bảng Vận hành** (6.2): cùng nút, cùng hành vi — không vẽ thêm trạng thái.
- **XM-7 · Theo dõi với người làm:** 6.7 chỉ cho người giao + quản lý sửa theo dõi → người làm thấy chữ, không bấm (c1). Nếu muốn người làm tự thêm người theo dõi thì báo.

## 6. Critique + audit (impeccable, làm tay theo `critique.md` / `audit.md`)

**Critique (Nielsen 10 × 4 = 40):** 36 / 40.
- Thấy trạng thái 4 · khớp đời thực 4 · kiểm soát + tự do 4 (Hoàn tác, Rút, Không dừng) · nhất quán 4 (cùng panel nháp / đã giao) · phòng lỗi 4 (còn thiếu + ô đỏ, hạn tự cắt) ·
  nhận ra hơn nhớ 3 (chip hạng mục cần mở mới thấy danh sách) · linh hoạt 3 (chưa vẽ phím tắt Ctrl + Enter = Giao việc) · tối giản 4 · sửa lỗi 3 (mạng lỗi chữ dài ở 375 xuống 3 dòng) · trợ giúp 3 ("?" đầu trang, không ⓘ).
- P0 / P1: không. P2 (đã sửa sau rà PTA): ô Tên thành ô nhiều dòng tự cao. P3: ô chọn hạng mục mở lệch sang trái khi chip ở mép.

**Audit (a11y · responsive · hiệu năng · theme · anti-pattern, mỗi mục 0–4 = 20):** 18 / 20.
- a11y 4: nhãn `aria-label` cho ô ngày / nút người / ✕ việc con, `aria-required` + `aria-invalid` + `aria-describedby` ô lỗi, `role=alert` chân lỗi, `alertdialog` hộp Dừng, `aria-pressed` Khẩn / thứ lặp / dấu việc con, `aria-disabled` Giao việc (vẫn bấm được để báo lỗi).
- responsive 4: 1440 + 375 đủ trạng thái, vùng bấm 375 ≥ 40–44 px. hiệu năng 4: 0 request tới khi Giao việc (mục 7). theme 3: chỉ vẽ tối (khung đề bài); sáng dùng token, chưa soát ảnh.
  anti-pattern 3: `detect` chỉ ra sọc trái 3 px + bóng màu + sọc chéo — đều THỪA HƯỞNG từ v30–v38 (`.dong.chon`, `.bl-dong.to`…), không thêm mới; bo góc 6 px ở v39.css trùng `.o-bam` sẵn có.

**`impeccable detect --json`** (một lần): 20 mục — 6 side-tab, 1 dark-glow, 1 stripes, 7 màu / 2 phông ngoài DESIGN.md (khung mục lục mockup + Be Vietnam Pro chưa khai trong DESIGN.md), 3 radius 6 px. Không mục nào do v39 thêm.
