# v31 · Hồ sơ lớp + hồ sơ HV đồng bộ với panel việc v30 — ghi chú mockup

**CHỦ SP DUYỆT 02/12** ("Duyệt cả": Q1 Có · Q2 Có · Q4 Gộp; Q3 "Khối Tệp riêng"). Model: Fable 5.2 · high. Skill: `frontend-ui-engineering` khi dựng (chủ SP 02/12: bỏ `ui-ux-pro-max`); impeccable chỉ dùng cho `critique` ở bước rà cuối.
Nền đã đọc: luật N84–N114 (`plan.md` 1.6), mockup v30 + `cong-viec-ghi-chu.md`, mockup đã duyệt v21 (hồ sơ lớp / HV), v26 (Học thuật), v27 T10 (Tuyến ở hồ sơ), cùng mã web thật: `ClassOverviewPage`, `ClassYThucCard`, `StudentYThucSection`, `BangPhoiHop`, `StudentDetailPage`, `CotCaseHv`, `ThanhViecLop`, `DauHoSo`, `KhungPanel`.

## 1. Tệp và cách xem

| Tệp | Nội dung |
|---|---|
| `dong-bo.html` | Vỏ mockup: mục lục + ghi chú vàng (NGOÀI giao diện, có **ảnh chữ hiện trạng web**, đề xuất, lý do, số bước) bên trái, khung web bên phải. |
| `v31.js` | Chỉ thêm trang hồ sơ lớp / hồ sơ HV. Chạy sau `../v30/v30.js` nên **dùng lại nguyên** khung panel (`khungPanel`), khối Tuyến (`khoiTuyen`), thân Case (`PN.case`), dữ liệu, lịch sử Back của v30. |
| `v31.css` | Phần thêm (dòng tuyến, dải bậc, dải Việc cần làm). Không màu / phông / cỡ chữ mới. |

Mở: `python -m http.server 5480 --directory thiet-ke` → `http://localhost:5480/v31/dong-bo.html`, liên kết sâu `#mk=a1`.
Điều khiển ngoài khung: Vai (thêm **GVBM** · Lê Minh Khoa) · Khung 1440 / 1280 / 375 · Màu Tối / Sáng · Panel 60 % / 720 px. Hôm nay trong mockup: 30/11/2026 (W1 DEC), lớp MB FT 101.
Dòng vàng "Mockup: …" phía trên khung = việc ngoài phạm vi vẽ (mở hồ sơ, mở form cũ) — không phải chữ trên web.

## 2. Mục lục

| Nhóm | Mã | Nội dung |
|---|---|---|
| A · Hồ sơ lớp › Ý thức & Phối hợp (**giữ khung cũ, đồng bộ phần làm việc**) | a1–a18 | GVCN danh sách HV · bung tuyến + vi phạm · panel 60 % Xử lý · tab con Phối hợp SOS + panel việc chính · Head duyệt / từ chối / đã duyệt · TVV · GVBM · lịch sử vi phạm một HV · tìm không khớp · Việc của tôi · rỗng · đang tải · lỗi tải · 375 · 375 panel · 1280 Head · trả lời tình hình mở panel · đầu panel N113 |
| B · Hồ sơ HV › Ý thức & Phối hợp (**giữ khung cũ, đồng bộ phần làm việc**) | b1–b6 | GVCN cấp bậc + Đang chờ + Phối hợp SOS + Lịch sử · bung WL 2 + lượt SOS cũ · TVV SOS 3 · TVV mở Trao đổi với PH · BPXL chỉ Phối hợp SOS · 375 |
| C · Hồ sơ HV › Học thuật › Case & PA (**đổi cách mở**) | c1–c5 | danh sách Case · mở Case Listening (tab kỹ năng) · Case của GV khác chỉ xem · 375 panel · 375 danh sách |
| D · Dùng lại, không đổi cấu trúc | d1–d2 | dải Việc cần làm ở hồ sơ lớp / HV mở panel 60 % — session code làm luôn, không cần duyệt riêng |

Ảnh: `anh/{mã}-{toi|sang}.png` — 37 mục × Tối / Sáng (khung web, không vỏ). Soát máy mọi ảnh: 0 lỗi JS · 0 phần tử tràn khung · 0 chữ < 11 px · 375: vùng bấm ≥ 44.

## 2b. Đối chiếu kiểm kê `docs/superpowers/plans/2026-12-02-dong-bo-ngoai-cong-viec.md` (#2419) — phần (b)

| Kiểm kê | Nội dung | Ở v31 |
|---|---|---|
| #11 | Đầu panel N113 khi panel mở thẳng từ hồ sơ | Mọi bước mở từ hồ sơ đi qua khung panel việc → luôn có Trạng thái · Phụ trách · Theo dõi / Hạn + Khẩn cấp: a3, a4, **a17**, a15, b4, c2 |
| #12 | Phối hợp SOS ở hồ sơ HV → MỘT dòng SOS + khối Tuyến | ĐX2: b1, b3, b5, b6 (lượt cũ trong Lịch sử: b2) |
| #13 | Phối hợp ở hồ sơ lớp → mỗi HV một dòng SOS, bỏ lô (N91) | ĐX1: a1, a4, a13 — không còn lô "Xác nhận" của lớp |
| #14 | Ghi kết quả Tình hình mở panel thay hộp; hộp HỎI giữ hộp nhỏ | ĐX1: **a16** (GVCN trả lời → panel `tinh-hinh`); "Hỏi tình hình" / "Báo tình hình" vẫn mở hộp nhỏ cũ |
| #15 | Phân công ở hồ sơ lớp | **GIỮ** (N108 ⑧) — ⋯ hồ sơ lớp, không vẽ lại |

## 2c. Chủ SP 02/12 (nguyên văn) — đã vẽ lại ĐX1, ĐX2

> "Đừng để nó khác giao diện cũ quá, hãy xem lại giao diện cũ nhé, tôi vẫn muốn nó theo danh sách học sinh, cái nào cần làm thì đẩy lên đầu, xem được lịch sử vi phạm của học sinh rõ ràng nhé, tất nhiên panel hiện lên là ok nhưng cần respect những ý đồ cốt lõi ban đầu mà tôi mong muốn"

Bản đầu (một danh sách ba mục, mỗi dòng một tuyến) đã BỎ. Nay: giữ hai tab con, lọc Tất cả / Việc của tôi, mỗi HV một khối, HV còn việc lên đầu, cột Học viên · Vấn đề · Đã xử lý · Bước đang làm, lịch sử vi phạm trong khối HV. Chỉ đổi chỗ làm việc: tên bước mở panel việc 60 % (cùng Công việc), Tuyến bung tại dòng, Phối hợp SOS thành dòng SOS · HV (N91).

## 2d. Chủ SP 02/12 lượt 3 (nguyên văn) — đã làm

> "1. những chỗ ở hồ sơ HV thì cũng cần giữ như cũ ở trang học thuật và k bị thiên về công việc quá mức.
> 2. Vẫn cần phân loại các trường thông tin ở phần bảng trong hồ sơ lớp 1 cách rõ ràng hơn, và tôi vẫn cần chức năng hiển thị các vi phạm trong đợt xử lý, vi phạm chưa xử lý và khi hover/ bấm vào vẫn hiện ra mô tả cụ thể và tệp đính kèm
> 3. Khi xử lý 1 lần vi phạm dù lên bậc hay không thì khi ghi cũng cần gộp lại các file/ tệp đính kèm của các vi phạm trong đợt xử lý vào trong phần mô tả? (hay gì đó tương tự của xử lý). Và có thể đính kèm file thêm cho phần xử lý nhé."

| # | Đã làm | Xem |
|---|---|---|
| 1 | Học thuật quay về khung v26 phương án A: Tiến độ trên lớp (5 ô) + Case & phương án (kỹ năng · tên + SOS · trạng thái PA · PA · người · hạn · "n Case đã đóng"). Case mở **ngay dưới dòng** như web (không panel); chỉ nội dung mở là thân Case dùng chung. Bỏ chuỗi chấm chặng / "Bạn" đậm / gạch chân kiểu Công việc. | c1–c5 |
| 2 | Ô Vấn đề chia hai nhóm có nhãn: **Trong đợt xử lý · n** và **Chưa xử lý · n** (chữ vàng); mỗi vi phạm một dòng: ngày · loại · ô môn (L R W S G) · 📎 nếu có tệp. **Rê / chạm / Tab** → hộp: loại · môn · ngày · người ghi · mô tả · tệp + Sửa · Xoá; bấm để ghim, Esc đóng. Cột Đã xử lý nhãn GVCN / TVV thẳng cột. | a1, a2b |
| 3 | Panel Xử lý: khối **Vi phạm trong đợt** (mô tả + tệp từng vi phạm) · Bậc · Ngày · Người thực hiện · **Mô tả lập sẵn** từ các vi phạm (sửa được) · **Tệp đính kèm**: "Từ vi phạm · n" tự gộp (bỏ được ✕) + **Thêm tệp**. Áp cho mọi bậc (kế tiếp / nâng / không nâng). | a3, a14 |

**[Chờ máy chủ]** ý 3 là yêu cầu mới về dữ liệu: lần xử lý giữ danh sách tệp (gộp từ vi phạm, bỏ / thêm được) — PTA ghi luật + PR logic; TVV đọc cùng tệp khi trao đổi với PH.

## 3. Đề xuất

### ĐX1 · Hồ sơ lớp › Ý thức & Phối hợp (a1–a18)

**Hiện trạng (ảnh chữ, đọc từ mã):**

```
[Tình hình học tập / Ý thức] [Phối hợp SOS 2]   ← 2 tab con
(Tất cả · 6)(Việc của tôi · 3) [Tìm HV]   Báo tình hình  + Vi phạm / Nhắc nhở  ⋯
Học viên    │ Vấn đề         │ Đã xử lý ⓘ      │ Bước đang làm
Chưa xong · 4 HV — mỗi HV một khối, mỗi lần một dòng, nút đúng vai
  (Xử lý · Xác nhận xử lý · Duyệt · Đánh dấu đã thực hiện · Ghi kết quả báo PH)
Các HV khác: ✓ Chưa có vi phạm · Lịch sử · n (gập từng HV)
— tab con Phối hợp SOS — bảng ① HV → ② Đã làm → ③ Kết quả;
  form Ngày · Nội dung · Tệp · Người thực hiện NGAY TẠI DÒNG; "+ Thêm việc" trên dải lượt.
Mỗi nút mở panel riêng 720 px (XacNhanXuLy, DaThucHien, PanelBaoPhTvv, PanelDuyet…):
  không khối Phụ trách · Hạn · Theo dõi, không "Việc tiếp".
```

**Đề xuất — GIỮ khung cũ, chỉ đồng bộ phần làm việc:**
- Giữ: hai tab con · Tất cả / Việc của tôi · Tìm HV · Báo / Hỏi tình hình · + Vi phạm / Nhắc nhở · ⋯ (cấp bậc, Chọn nhiều) · **mỗi HV một khối** · nhóm **Chưa xong** lên đầu (khẩn → quá hạn → việc của bạn → chờ người khác) rồi **Các HV khác** · cột Học viên · Vấn đề · Đã xử lý (GVCN / TVV) · Bước đang làm.
- Đổi cột **Bước đang làm**: chuỗi chấm tuyến + **tên bước** gạch chân (bấm → panel việc 60 %, đúng panel Công việc: Trạng thái · Phụ trách · Hạn + Khẩn · Theo dõi — N113) + người ("Bạn" đậm) + hạn (nhãn Khẩn đỏ cạnh hạn). Bấm phần còn lại của dòng → **khối Tuyến bung ngay dưới** (cùng `khoiTuyen` của Công việc). Head: Từ chối (ô lý do) · Duyệt (→ "✓ Đã duyệt · Hoàn tác") ngay đầu khay.
- **Lịch sử vi phạm** của HV: "Lịch sử · n" ở khối HV mở bảng **Ngày · Vi phạm · Đã xử lý (nhãn bậc) · Báo PH ✓** ngay trong khối, Lộ trình | Cả lịch sử.
- Tab con **Phối hợp SOS**: mỗi HV một dòng SOS (lượt, chuỗi chấm, Đang ở … · người, hạn) + Tuyến bung; bỏ form tại dòng và lô Xác nhận (N91, kiểm kê #13).

**Lý do:** chủ SP 02/12 — giữ danh sách theo HV, việc cần làm lên đầu, lịch sử rõ. Phần đổi chỉ là chỗ cùng một việc đang có hai khung: nút trên dòng mở panel riêng 720 px (không Phụ trách · Hạn · Theo dõi) → nay đúng panel Công việc; tuyến vi phạm trước chỉ xem ở hồ sơ HV → nay bung tại dòng.

**Số bước · đổi trang:** GVCN xử lý vi phạm 2 → 2 bấm · Head duyệt 2 → 2 · TVV ghi trao đổi PH (SOS) 3 → 2 · xem lịch sử một HV 1 → 1 · xem tuyến một lần xử lý: đổi trang → 1 bấm tại chỗ · đổi trang 0.

### ĐX2 · Hồ sơ HV › Ý thức & Phối hợp (b1–b6)

**Hiện trạng:**

```
┌ Thang 7 ô ───────────┐ ┌ Đang chờ · 2 việc ─────────────────────┐
│ Xác nhận / Sửa cấp bậc│ │ Ngày │ Vấn đề │ Đã xử lý │ Bước đang làm │
│ Hỏi · Báo tình hình   │ └─────────────────────────────────────────┘
│ + Vi phạm / Nhắc nhở  │
Phối hợp SOS · n việc [+ Thêm việc] (form tại dòng, "Học thuật ›")
Vi phạm · 1 lần xử lý — DongTuyenHs: tên · chấm · Đang ở … · hạn · ˅
Lịch sử · n (gập) [Tất cả|Vi phạm|Nhắc nhở|Tình hình] · phạm vi · Mọi nhóm
→ một vi phạm đang chờ hiện ở HAI khối (Đang chờ + Vi phạm).
```

**Đề xuất — GIỮ khung cũ:** trái khối **Cấp bậc** (Đã tới · Bậc kế · thang 7 mốc: đã tới nền đặc, WL đỏ khi đã tới, bậc kế nét đứt) + Báo / Hỏi tình hình · + Vi phạm / Nhắc nhở · Sửa cấp bậc; phải **Đang chờ** (Ngày · Vấn đề · Đã xử lý · Bước đang làm — CÙNG dòng với hồ sơ lớp). Dưới: **Phối hợp SOS** = dòng SOS · lượt + Tuyến (kiểm kê #12), "Hiện lượt đã xong"; **Lịch sử vi phạm** luôn thấy, cùng bảng với hồ sơ lớp. BPXL: tab "Phối hợp SOS" chỉ có phần đó (như web).

**Lý do:** giữ ý đồ cũ; khối "Vi phạm · n lần xử lý" gộp vào Đang chờ vì mỗi dòng Đang chờ đã bung được Tuyến — hết một vi phạm hiện ở hai nơi.

**Số bước:** GVCN đánh dấu đã thực hiện 2 → 2 · TVV ghi trao đổi PH (SOS) 3 → 2 · xem lịch sử vi phạm 1 → 0 (luôn thấy) · đổi trang 0.

### ĐX3 · Hồ sơ HV › Học thuật (c1–c5) — GIỮ như cũ (chủ SP 02/12 lượt 3)

Giữ khung v26 phương án A và cách mở Case ngay dưới dòng như web. Chỉ đồng bộ NỘI DUNG khi mở: cùng thân Case như Công việc (① Case → ② Phương án → ③ Kết luận), một HV. Số bước, đổi trang: không đổi.

### D · Dùng lại (không cần duyệt riêng — session code làm luôn)
- Hồ sơ lớp: dải "Việc cần làm · n việc · m quá hạn" + chip (Case · Ý thức · Vận hành · Hồ sơ & lộ trình) → mở **panel việc 60 %** thân v30 (trước: PanelViec 720 px). Giữ "i / n" + "Việc tiếp ›" của web.
- Hồ sơ HV: danh sách "Việc cần làm" → panel 60 % (thêm "i / n" như hồ sơ lớp).
- Báo cáo PH: viết từ tab Báo cáo PH mở **cùng panel Báo cáo PH 60 %** của Công việc (v30 d14 / d15) thay `PanelVietBc` 960 px. Bảng ✓ / nháp / – của tab giữ.

## 4. Thao tác TRƯỚC → SAU

| # | Trước (web) | Sau (v31) | Mất? |
|---|---|---|---|
| 1 | Hai tab con "Tình hình học tập / Ý thức" · "Phối hợp SOS" | Giữ (375: nhãn ngắn "Tình hình / Ý thức" như web) | Không |
| 2 | Chip "Tất cả · n" / "Việc của tôi · n" | Giữ | Không |
| 3 | Tìm HV | Giữ | Không |
| 4 | Báo tình hình / Hỏi tình hình | Giữ (375: vào ⋯ như web A2) | Không |
| 5 | + Vi phạm / Nhắc nhở | Giữ | Không |
| 6 | ⋯ Xác nhận / sửa cấp bậc · Chọn nhiều | Giữ (thanh "Xác nhận xử lý · n" / "Xác nhận cấp bậc · n" — chưa vẽ) | Không |
| 7 | Nút "Xử lý" / "Xác nhận xử lý" | Tên bước "Xử lý" ở cột Bước đang làm → panel việc 60 % | Không |
| 8 | "Đánh dấu đã thực hiện" | "Thực hiện xử lý" → panel | Không |
| 9 | Duyệt · Từ chối… · Duyệt thu hồi (PanelDuyet) | Đầu khay tuyến: Từ chối (ô lý do) · Duyệt → "✓ Đã duyệt · Hoàn tác"; Duyệt thu hồi dùng cùng khay ở tuyến có bước "Xin thu hồi" | Không |
| 10 | "Ghi kết quả báo PH" (TVV) | "Trao đổi với PH" → panel | Không |
| 11 | Badge lần xử lý → XemXuLyPanel (Thu hồi… ở đó) | Bước "GVCN xử lý" bung xem nội dung; bấm tên → panel việc đã xong, ⋯ › Thu hồi | Không — [XM-3] |
| 12 | Bấm tên vi phạm → chi tiết dưới dòng (Sửa · Xoá); rê → hộp thông tin | Mỗi vi phạm một dòng trong ô Vấn đề (Trong đợt / Chưa xử lý); rê / bấm → mô tả + tệp + Sửa · Xoá (a2b) | Không |
| 13 | Chip bậc → popover thang + Khai bậc | Giữ (chip bấm được; popover cũ) | Không |
| 14 | Tên HV → hồ sơ HV | Giữ | Không |
| 15 | "Lịch sử · n" gập TỪNG HV (Lộ trình / Cả lịch sử) | Giữ chỗ; bày thành bảng Ngày · Vi phạm · Đã xử lý · Báo PH ✓ | Không |
| 16 | Nhóm "Chưa xong" / "Các HV khác" + dòng ✓ | Giữ | Không |
| 17 | Phối hợp: "Xem việc ▸" / "Xem tuyến" | Bấm dòng bung Tuyến | Không |
| 18 | Phối hợp: "+ Thêm việc" trên dải lượt | "+ Thêm việc con" trong panel SOS việc chính (N91) | Không (đổi chỗ) |
| 19 | Phối hợp: Xác nhận / Sửa / Ghi kết quả — form tại dòng (Ngày · Nội dung · Tệp · Người thực hiện) | Panel việc con: Mô tả / Kết quả + Hoàn thành (N100, N105) | Không — [XM-4] Tệp |
| 20 | Phối hợp ⋯: Bỏ việc… · Đưa lại Cần xử lý · Khôi phục | ⋯ › Bỏ việc · bấm lại Hoàn thành = mở lại · Khôi phục từ lượt đã xong | Không |
| 21 | "Hiện cả lượt đã xong" | Giữ | Không |
| 22 | Overall / Trượt trên dải lượt; lô Xác nhận cả lớp | Mô tả việc chính SOS (N103); bỏ lô (N91, kiểm kê #13) | **Bỏ lô có lý do** (luật N91) |
| 23 | Panel riêng 720 px | Panel việc 60 % (N101) | Đổi |
| 24 | Hồ sơ HV: khối "Đang chờ" | Giữ, cùng dòng với hồ sơ lớp | Không |
| 25 | Hồ sơ HV: thang 7 ô + Xác nhận / Sửa cấp bậc | Giữ (khối Cấp bậc bên trái) | Không |
| 26 | Hồ sơ HV: khối "Vi phạm · n lần xử lý" (DongTuyenHs) | Gộp vào Đang chờ (dòng bung Tuyến) + Lịch sử | Không — gộp chỗ trùng |
| 27 | Hồ sơ HV: "Học thuật ›" trên lượt SOS; Lịch sử (loại · phạm vi · Mọi nhóm) | Giữ (Học thuật ›, lọc loại, Mọi nhóm chưa vẽ — [XM-5]) | Không |
| 28 | Case: dòng → NganCase trong cột | Giữ mở trong cột; nội dung = thân Case dùng chung | Không |
| 29 | Case: + Case · đổi kỹ năng Overall / L / R / W / S | Giữ | Không |

## 5. [XM] — chỗ cần PTA / chủ SP (không tự bỏ)

| # | Chỗ | Vẽ thế nào | Cần |
|---|---|---|---|
| XM-2 | Sửa · Xoá vi phạm | Đã vẽ (a2b): trong hộp mô tả của từng vi phạm | — |
| XM-3 | Thu hồi lần xử lý | Chưa vẽ ⋯ › Thu hồi ở panel việc đã xong | PTA xác nhận chỗ |
| XM-4 | Tệp ở việc con Phối hợp | Panel v30 có Mô tả / Kết quả có định dạng; chưa thấy nút đính tệp | PTA: giữ "+ Tệp" ở Kết quả |
| XM-5 | "Học thuật ›" ở lượt SOS hồ sơ HV | Chưa vẽ; tab Học thuật ngay cạnh | Giữ hay bỏ |
| XM-7 | Tên việc "Tình hình học" (v30) | Vẽ "Trả lời tình hình" ở hồ sơ | PTA đổi luôn ở Công việc cho một tên |
| XM-6 | BPXL ở hồ sơ lớp | Không có tab Ý thức như web (chỉ thấy ở hồ sơ HV) | Giữ |

## 6. Câu hỏi cho chủ SP (gom 4 câu, mỗi câu có khuyến nghị)

| # | Câu hỏi | Khuyến nghị |
|---|---|---|
| Q1 | Tab Ý thức & Phối hợp (hồ sơ lớp + HV): giữ khung cũ theo HV như bản này, chỉ đổi cột Bước đang làm (tên bước mở panel 60 %, Tuyến bung tại dòng) và lịch sử thành bảng rõ? | **Có** — đúng ý chủ SP 02/12, một panel cho cả web. |
| Q2 | Tab con Phối hợp SOS: mỗi HV một dòng SOS + Tuyến, bỏ form tại dòng và lô Xác nhận (N91)? | **Có** — Phối hợp nay là việc chính + việc con; ghi ở panel như Công việc. |
| Q3 | Tệp của các vi phạm trong đợt khi ghi xử lý: gộp vào **khối Tệp đính kèm** của lần xử lý (tự gộp, bỏ được, thêm được) và Mô tả lập sẵn bằng chữ — hay chèn thẳng tên tệp vào Mô tả? | **Khối Tệp riêng** — tệp mở / tải được, mô tả vẫn gọn; TVV thấy đủ khi trao đổi với PH. |
| Q4 | Hồ sơ HV: gộp khối "Vi phạm · n lần xử lý" vào Đang chờ + Lịch sử (hết trùng)? | **Gộp** — mỗi dòng Đang chờ bung được Tuyến; lần đã xong nằm ở Lịch sử. |

**Tôi đã tự quyết** (đủ tự tin, theo luật đã chốt): panel 60 % trên hồ sơ (N101 — một khung panel); tên việc "Trả lời tình hình" thay "Tình hình học" ([XM-7], danh từ đọc như trạng thái — đề nghị PTA đổi cả Công việc); tên bước ngắn trên dòng giống tên việc ở Công việc (N112), vai chỉ ghi trong Tuyến (chủ SP 01/12); Khẩn = nhãn đỏ cạnh hạn (N102 / N105); không ⚡ trên dòng; "HV" không "em" (N89); BPXL không xem nội dung Trao đổi với PH (N63 ⑤); 375 "Báo tình hình" vào ⋯ như web.

## 7. Cho session code (khi chủ SP duyệt)

- Giữ `ClassYThucCard` / `StudentYThucSection` / `BangLan` (khối HV, cột). Đổi ô **Bước đang làm** (`DongLan`): chuỗi chấm + tên bước là nút mở `PanelViec` (khung v30) + người + hạn; thân dòng bung `TuyenTaiHs`. Lịch sử: bảng 4 cột dùng chung hồ sơ lớp / HV. Phối hợp: dòng SOS dùng `DongTuyenHs`.
- Mọi bước mở qua **`PanelViec`** (khung v30) — không gọi thẳng `usePanelYThuc` / `PanelBaoPhTvv` / `PanelDuyetXuLy` từ hồ sơ nữa; `BangPhoiHopHoSo` (form tại dòng) bỏ khi xong.
- Case ở hồ sơ HV: `CotCaseHv` mở `PanelViec` / thân Case một HV (không `KhungTrongCot`).
- **Tốc độ + compute:** danh sách cần tóm tắt tuyến (`TomTuyen`: chuỗi chấm + bước đang ở + hạn) trả CÙNG lời gọi danh sách Ý thức của lớp / HV (Phối hợp đã có `chuoiTuyen`) — không gọi `/tuyen/:loai/:khoa` cho từng dòng; khối Tuyến vẫn tải khi bung (như nay). Bỏ tab con → gộp hai lời gọi (`/y-thuc` lớp + `/phoi-hop-sos`) thành một lần tải khi mở tab (hoặc giữ hai lời gọi song song, đo trước / sau). Thêm trần câu ở `server/src/tests/tocDoDuong.ts`.
- Lệnh skill cho session code: `/ponytail lite`, `frontend-ui-engineering` khi code component, impeccable `audit` + `web-design-guidelines` trước PR.

## 8. Critique (impeccable `critique`, agent độc lập chỉ đọc ảnh — rà cuối)

| Vòng | Bản | Điểm | P0 / P1 | Đã sửa |
|---|---|---|---|---|
| 1 | một danh sách ba mục (bản đầu) | 28/40 | 0 / 3 | tên bước lệch dòng ↔ Tuyến ↔ panel · ˅ ở dòng Case khác nghĩa · Duyệt thu hồi / Từ chối / sau Duyệt chưa vẽ — sửa hết + 8 P2 |
| — | chủ SP 02/12: giữ khung theo HV | — | — | vẽ lại ĐX1, ĐX2 (mục 2c) |
| 2 | khung theo HV | 31/40 | 0 / 1 | "Đang chờ 0 việc" trái dòng SOS Khẩn → "Ý thức đang chờ" + dòng rỗng nhỏ; 7 P2 (tên panel, i / n · Việc tiếp, thang WL, Phối hợp SOS một hình dạng, "lượt", dòng bung, 375) |
| 3 | xác nhận (trước lượt 3 của chủ SP) | **33/40** | **0 / 0** | 2 P2 nhỏ ở 375 (lề bảng lịch sử, vùng bấm nút nhỏ) + 1 P3 (màu chữ dòng bung) — đã sửa, tự kiểm bằng ảnh |

| 4 | sau lượt 3 của chủ SP (mục 2d) | **32/40** | **0 / 0** | 5 P2 đã sửa: ảnh khối Tệp (a3c, a14b) · ✕ trong hộp vi phạm + ảnh 375 (a2c) · Mô tả lập sẵn giữ nguyên chữ hoa · dòng Case "Chờ KQ cuối" · một chỗ Hoàn thành Case (ô tick "Lưu xong thì hoàn thành Case", Kết luận không thêm nút) |

Cổng: ≥ 30, không P0 / P1 → PR mở. Còn ghi cho session code (P3, của thành phần v30 dùng chung): thẻ PA ghi trạng thái bằng chữ ("đang thực hiện") — N98; khi panel mở, nút Nhập điểm / + Task ở đầu hồ sơ xuống hàng hai.
Soát máy mọi ảnh: 0 lỗi JS · 0 tràn khung · 0 chữ < 11 px · 375 vùng bấm ≥ 44.
