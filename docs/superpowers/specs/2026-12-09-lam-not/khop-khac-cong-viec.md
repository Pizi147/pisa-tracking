# khop-khac — S4 Công việc v35 (bộ A: a1–a9 · b1–b2 · g1–g2)

Mockup: `thiet-ke/v35/cong-viec.html` + `cong-viec-ghi-chu.md`. Ảnh cặp mockup | web KHÔNG commit (scratchpad, gửi PTA đường dẫn).
Phạm vi: danh sách Công việc (đầu trang, hàng lọc, dòng, mục, cụm). KHÔNG làm: panel (L13–L18, L05, XM-2 mở lại — PR panel), Lưu trữ (f0–f4), tuyến (S3), vi phạm (S2), N160 (S9).

## Truy vết khung → thành phần → ảnh

| Khung | Thành phần web | Ảnh (mk / web) | KHỚP |
|---|---|---|---|
| a1 GV mặc định | `?` đầu trang (NutLuat), hàng lọc Tìm · Lớp · Chưa hoàn thành / Đã hoàn thành / Tất cả, bỏ phần "Đã hoàn thành" gập (v34) | a1 / a1-sau, a1-sang | KHỚP |
| a2 Tất cả · xong ≤ 7 ngày cuối mục | `DanhSachViec` dòng xong cuối mục nền xanh + ✓ + ngày xong ở cột Hạn; chip mục "n việc · m xong" | a2 / a2-sau | KHỚP |
| a3 Đã hoàn thành | đầu trang "n việc đã hoàn thành · 30 ngày", cột "Hoàn thành", cụm "Hoàn thành hơn 1 tuần" mở sẵn; Case đã xong ghi lượt · tuần · kỹ năng (XM-A3); Kết quả PA đã xong ghi loại PA (đậm) · kỳ · kỹ năng | a3 / a3-sau | KHỚP |
| a4 Tìm · có việc xong khớp | "+ n việc đã hoàn thành khớp · Xem" → Tất cả; ô nhóm khác còn việc khớp | a4 / a4-sau | KHỚP (KHÁC b) |
| a5 Nút ? | hộp trợ giúp đầu trang (Khẩn · ✓ xanh · nháp · cụm · Của GV) | a5 / a5-sau | KHỚP |
| a6 Head full màn | Lớp · HV · Chi tiết · Phụ trách · Hạn | a6 / a6-sau | KHỚP |
| a7 Head nửa màn | panel mở: hàng lọc chỉ Tìm + "Lọc · n"; đầu trang một dòng | a7 / a7-sau | KHỚP (panel ngoài phạm vi) |
| a8 Hộp Lọc mở | Phạm vi · GV · Lớp · Trạng thái · số khớp · Bỏ lọc trong một hộp | a8 / a8-head | KHỚP |
| a9 Head 1280 | 1280 gọn như nửa màn (Lọc · n) | a9 / a9-sau, a9-sang | KHỚP |
| b1 Bấm Hoàn thành | dòng xuống cuối mục, nền xanh + ✓, panel giữ mở; Hoàn tác ở thông báo panel | b1 / b1-sau, b1-sau-hoantac | KHỚP (KHÁC h, i) — rà PTA 08/12 sửa 3 điểm, ghi (h) |
| b2 Cụm hơn 1 tuần | chia mục, mới trước; dòng vi phạm đã xong ghi "Xử lý" | b2 / b2-sau | KHỚP (KHÁC b) |
| g1 375 | tab 2 dòng, Tìm + Lọc, dòng hẹp `'lop ai hn' '. ct ct'` | g1 / g1-sau, g1-sang | KHỚP (KHÁC j, l) |
| g2 375 hộp Lọc | hộp Lọc dưới hàng, đủ bộ lọc | g2 / g2-sau | KHỚP |

Ước KHỚP: 13/13 khung đạt; chi tiết lệch ở bảng KHÁC.

## Thao tác TRƯỚC → SAU

| Thao tác | Trước (main) | Sau | Lý do |
|---|---|---|---|
| Xem việc đã xong 30 ngày | mục gập "Đã hoàn thành" dưới danh sách | lọc Trạng thái (Chưa hoàn thành mặc định · Đã hoàn thành · Tất cả); ≤ 7 ngày cuối mục, 8–30 ngày cụm cuối trang | L21 / L22 |
| Giải thích | ⓘ đầu trang | nút ? đầu trang | L15 |
| Lọc khi panel mở / 1280 / 375 | một số bộ lọc ẩn | "Lọc · n" gom đủ: Phạm vi · GV · Lớp · Trạng thái · Bỏ lọc | L19 |
| Bấm Hoàn thành | dòng ở chỗ cũ + dải "✓ Đã lưu · Hoàn tác" trên dòng | dòng xuống cuối mục, nền xanh + ✓; Hoàn tác ở thông báo panel | L20 (b1) |
| Tìm khi có việc xong khớp | phải mở mục gập | "+ n việc đã hoàn thành khớp · Xem" | a4 |
| Tìm, Lớp, Khẩn, Phạm vi, Chọn GV, Chi nhánh, + Task / + Giao việc, Hoàn tác, PA đang chạy, Yêu cầu của tôi | có | GIỮ (PA đang chạy ẩn khi lọc Đã hoàn thành / đang tìm; Yêu cầu của tôi ẩn khi tìm) | không mất thao tác |

## KHÁC / [XM] (chờ PTA)

- **(a) PTA chốt 08/12: GIỮ** Trạng thái Đã hoàn thành / Tất cả chỉ khi xem MỘT người (Của tôi, hoặc Head chọn một GV — `?nguoi=` → máy chủ `gvDangXem`, 0 câu thêm). Không làm cho "Tất cả" / "Của GV" (luật "Toàn bộ chỉ ở Phân tích" + compute).
- **(b) KHÁC** Bỏ link "n việc cũ hơn 30 ngày ở Lưu trữ ›" / "Tìm trong Lưu trữ ›": chưa có Lưu trữ Công việc gộp (f0–f4) → PR Lưu trữ.
- **(c) ponytail** Số ở cụm "Hoàn thành hơn 1 tuần" là ước lượng khi còn lượt sau (CumXong) — đúng khi tải hết.
- **(d) KHÁC** Đang tìm: số trên ô nhóm chỉ đếm việc đang làm (việc xong khớp ở dòng "+ n …").
- **(e)** Đầu trang: "Khớp:" khi có bộ lọc khác mặc định / đang tìm; "Việc gấp ·" ở Của GV (v34 a7/a8). Panel mở: ghi chú "chưa gồm Speaking chấm chung" ẩn (vẫn ở `title`) để đầu trang một dòng như mockup.
- **(f)** Mục gập v34 "Đã hoàn thành" bỏ (XM-A2 theo kế hoạch S4: 3 trạng thái).
- **(g)** 375: nhãn hộp Lọc ẩn (sr-only). L15 ⓘ trong panel → PR panel.
- **(h) KHÁC** Bỏ dải "✓ Đã lưu · Hoàn tác" trên dòng (VIEC-XONG-AN 21/11) theo L20 / b1 mới hơn; Hoàn tác còn ở thông báo.
  Rà PTA 08/12 (b1 lệch hình ảnh) — đã sửa trong PR này:
  1. Dòng vừa Hoàn thành mà đang mở panel: nền "đang chọn" (accent-soft) phủ lên nền xanh → web đo (25, 43, 70), mockup (30, 50, 43) = `--ok-bg`. Nay `.cvA-o-lai.dang-chon` bỏ lớp accent, giữ vạch trái đang chọn (mockup cũng giữ vạch này). Đo lại 1440 / 1280 / 375 (ảnh `b1-<rộng>.png` + `-dong` / `-nut` / `-toast`): nền (30, 50, 43), nút viền + chữ + vòng (148, 209, 174) = `--ok`.
  2. Nút Hoàn thành đã bật: kiểu rê chuột (0,3,0) đè màu bật (0,2,0) nên ảnh chụp ngay sau bấm thấy viền xám. Nay viền + chữ `--ok`, ✓ trong vòng tròn đặc `--ok` như mockup v30 `.nut-ht[aria-pressed]`; rê chuột chỉ thêm nền `--ok-bg`.
  3. Thông báo: "✓ Hoàn thành · {tên việc, bỏ phần ' · HV'} · Hoàn tác (n)" — một dòng ở 1440 / 1280; 375 xuống hai dòng, đè tạm dòng cuối danh sách (mockup `.dt .toast` cũng vậy), góc trái dưới trên cột danh sách (≥ 1024 px, chỉ trang Công việc); 375 giữ chỗ cũ trên thanh dưới. GIỮ đếm lùi "(n)" + ✕ (luật toast chung PR-N1 C1, TOAST-GON 21/11) — mockup không vẽ.
- **(i)** b1: bước Tuyến chưa đổi ✓ khi Hoàn thành → S3 / PR panel.
- **(j) PTA chốt 08/12: theo mockup v35** — BỎ lưới hẹp N126 ⑪ (03/12) `'lop ai ai' 'ct ct hn'` · GIỮ lưới container mockup `'lop ai hn' '. ct ct'` (có Phụ trách `'lop ai hn' '. ct pt'`); dòng con `.cvA-con`, `cvA-1t` GIỮ cũ. Đã kiểm 375 (g1-sau, g1-sang) + 1280 (a9-sau, a9-sang): mã tuần và hạn một dòng.
- **(k) follow-up** "Mở lại việc đã xong: hạn cũ, đã qua thì hôm nay + 3 ngày" (chủ SP 08/12) — thuộc PR panel / XM-2, không ở PR này.
- **(l) KHÁC** Nút Lọc 375 ghi "Lọc · 1" (mockup "Lọc · Đã hoàn thành") — cùng kiểu đếm với nửa màn, không tràn.
- **(m) KHÁC** a7: ô nhóm nửa màn xuống 2 dòng chữ (mockup cắt chữ "Hồ sơ & lộ t…") — giữ đọc đủ.
- Ghi nhận (không do PR này): Head "Của tôi" nhóm Chốt lộ trình nhiều dòng trống Chi tiết (a9-sang) — có từ trước.

## Sửa sau góp ý ảnh (chủ SP 08/12 — plan.md N175)
- **① Thanh lọc theo chỗ thật:** bỏ mốc 1400 px / "panel mở là gọn". Hàng đủ: ô tìm co giãn 240 – 420 px, các lọc giữ đủ chữ (không co). Chỉ gộp "Lọc · n" khi hàng đủ không vừa bề rộng THẬT của khung (ResizeObserver trên hàng lọc); khung rộng ra đủ thì mở lại. 375 luôn gọn.
- **② Nền xanh chỉ dòng vừa bấm xong trong phiên** (`phien` của `DanhSachViec`). Việc xong từ trước (Đã hoàn thành, cụm 8 – 30 ngày, tải lại trang): nền thường, chỉ ✓ + ngày màu `--ok`.
- **③ "Phạm vi"** chỉ hiện với vai xem được việc người khác (QL, Head, Lead…) — đúng luật, GIỮ.

## Sửa sau góp ý ảnh lần 2 (chủ SP 08/12 — plan.md N176)
- **① Dòng việc đã xong mờ một tông** (mục cuối + dòng vừa xong): class `cvA-dx`; tên HV / mã / người / tên việc về `--text-faint` (token "mờ nhất được phép"; chủ SP duyệt 08/12 "rõ hơn 1 tí nữa" → bỏ nấc `--text-dim`). Không opacity cả dòng — ✓ + ngày xanh giữ nguyên. Tương phản: tối 5,94 (nền xanh) / 7,5; sáng 4,8 (nền xanh) / 5,47 — đều ≥ 4,5.
- **② Hạn dd/mm/yy trong cả trang + panel Công việc:** `ngayNgan` (shared/domain/display.ts) + ngữ cảnh `HanNgan` (web/src/ui/hanNgan.ts) bọc mọi tab Công việc; `ChipHan`, `QuaHan`, `DongHan`, cột Hạn, Đang theo dõi, Giao việc, panel Phối hợp / Meeting / Báo PH TVV / Sau thi, hàng Chờ duyệt + Yêu cầu của tôi dùng `useNgayHan()`. Ngoài Công việc (Tổng quan, hồ sơ…) giữ dd/mm/yyyy. Ô nhập ngày `ONgay` giữ nguyên.
  - Không đổi: dòng lịch sử "Sửa hạn a → b" trong panel (nhật ký, hàm thường ngoài React) — giữ dd/mm/yyyy như mọi nhật ký.
- Thao tác TRƯỚC → SAU: không đổi thao tác nào (chỉ đổi màu chữ và dạng ngày).
- Ảnh: u2-1440, u2-1440-duyet, u1-1440, u2-375, u7-1440-tat (dòng xong).

## Tốc độ + compute (dev, vai GVCN 7)
- Tải trang mặc định: 2 × `/my-work` (như trước). Lọc Đã hoàn thành / Tất cả: + 1 `/my-work/da-xong` (12–29 ms), chỉ khi chọn; tìm: + 1 da-xong (như trước).
- `viecDaXong`: 0 câu thêm (thêm cột + subquery `report_periods` theo khoá chính trong cùng câu; Kết quả PA thêm `cycle_no`, `kind` cùng câu). Trần `tocDoDuong.ts` giữ.

## Rà impeccable (critique + audit, 08/12, sau rebase lên #2766)
- **Critique** (hai agent riêng: A chấm thiết kế, B chạy bộ dò): Nielsen **29/40**. Không có P0. Không có P1 nào do PR này gây ra.
  - P1 "ⓘ trong panel" (L15): nằm ở khung panel, đã ghi (g) → để PR panel.
  - P1 "số trên ô nhóm thành '–' khi đang tìm": luật N142 b4 (mockup v34), có từ trước, không đổi ở PR này.
- **Bộ dò** (`detect` trên congViec): 6 phát hiện mức advisory, đều là `design-system-font-size` 16 / 20 px. Không dòng nào nằm trong diff. Báo nhầm vì DESIGN.md chưa ghi thang cỡ chữ (việc của planning).
- **P2 ghi nhận, không sửa:**
  - Cột "Hạn" ở Tất cả có cả ngày xong. Mockup v34 / v35 cũng vậy, đã có ✓ phân biệt.
  - 375: chip S1 xuống dưới tên và mã lớp dài xuống 2 dòng trong cột 84 px. Mockup g1 cũng vậy.
  - 375: chữ mẫu ô Tìm bị cắt. Ô dùng chữ 16 px để iOS không tự phóng to.
  - Thứ tự hàng lọc khác nhau theo vai. Theo mockup a1 / a6.
  - "+ Task" và "+ Giao việc": tên nút có từ trước.
- **Audit** (đọc diff), 16/20:
  - A11y 3: nút "?" có aria-label, cao 44 px ở 375; ô Lọc là role=dialog; dấu ✓ đi kèm chữ.
  - Hiệu năng 4: thêm 0 request, 0 câu (xem mục Tốc độ).
  - Responsive 3: 375 hai tầng, nút ≥ 44 px.
  - Theming 3: màu theo token `--ok` / `--ok-bg-rgb`; cỡ chữ px theo mẫu nhà.
  - Toàn vẹn 3.
