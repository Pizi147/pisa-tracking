# v35 · Công việc — lọc gọn · hoàn thành tại chỗ · Lưu trữ gộp (S4) — ghi chú mockup

Đề bài: `docs/superpowers/specs/2026-12-09-lam-not/00-ke-hoach.md` S4 · `docs/chuyen-giao-lms/luat-cong-viec.md` L05 · L10 · L13 – L24 · L30 – L32 · `plan.md` XM-2 · N157.
Model: Opus 5.5 · high. **Mockup là đề xuất chờ chủ SP duyệt, chưa là luật.** Duyệt rồi mới code (session `cong-viec-ui`, một màn một PR).

Mở: `python -m http.server 5480 --directory thiet-ke` → `http://localhost:5480/v35/cong-viec.html` (liên kết sâu `#mk=a7`).
Dựng TRÊN khung v30 + v34 đã duyệt (danh sách, panel, Tuyến, Lưu trữ, toast). `v35-cong-viec.js` chỉ ghi đè phần đổi; `v35.css` chỉ dùng token sẵn có.
Panel vi phạm (S2) ở trang riêng `vi-pham.html` — không nạp ở đây.

## 1. Luồng (Intent `journey`)

**A — Đọc và lọc danh sách (L19 · L19a · L10 · L21).**
Đầu trang: **Công việc ?** · số đang làm · quá hạn. Nút **?** (L15) mở hộp trợ giúp ngắn; trong panel không còn ⓘ.
Full màn: Tìm · Lớp · Khẩn · **Trạng thái** (Chưa hoàn thành mặc định · Đã hoàn thành · Tất cả) — Head thêm Phạm vi / Chọn GV như v34.
Panel mở, 1280, 375: hàng lọc còn **Tìm + Lọc · n** (n = số bộ lọc khác mặc định). Bấm → hộp Lọc có đủ bộ lọc như full màn + **Bỏ lọc**. Không cuộn ngang (L08).
Thứ tự cột giữ ở mọi dòng: Lớp · HV · Chi tiết · (Phụ trách) · Hạn / Hoàn thành.
Số trên tab và đầu trang theo bộ lọc; "đang làm" không bao giờ tính việc đã xong.
Tìm ở Chưa hoàn thành mà có việc xong khớp → cuối danh sách: **+ n việc đã hoàn thành khớp · Xem** (sang Tất cả). Không khớp trong 30 ngày → **Tìm trong Lưu trữ ›**.

**B — Hoàn thành tại chỗ (L20 · L22 · L23).**
Bấm **Hoàn thành** → panel giữ mở, đọc được kết quả. Dòng giữ chữ, nền xanh nhạt, ✓ + ngày xong ở cột hạn, xuống cuối đúng mục — kể cả khi đang lọc Chưa hoàn thành, tới khi đổi bộ lọc.
Bấm lại Hoàn thành = mở lại (như v30).
Việc xong ≤ 7 ngày: cuối mục (lọc Tất cả / Đã hoàn thành). Xong 8 – 30 ngày: cụm **Hoàn thành hơn 1 tuần** cuối trang, chia mục, mới trước, Xem thêm theo lượt. Hơn 30 ngày: Lưu trữ (giữ v34 N142).

**C — Panel (L13 – L18 · L05 · N157).**
Việc con: khối **Mô tả việc chính** nền + viền mở sẵn trên cùng (L13); nút **Quay lại việc chính** ở đầu panel (L16) thay dòng chữ; việc con không có "+ Việc con". Ở 375 nút ‹ đầu panel cũng về việc chính.
SOS: tiêu đề = chip **SOS 3** + "MT2 – Nguyễn Minh An" (L17).
Tuyến: bỏ tên tuyến lặp + câu điều kiện ("Trao đổi gia đình", "Meeting CX / GĐCN", "W4 NOV · MT2 ·"), bước chỉ ghi điều mới; bấm ˅ xem chi tiết (L14 · L18). Ở 375 dòng phụ cũng gọn.
⋯ cùng chỗ, cùng mục ở mọi loại việc: **Sửa nội dung · Xoá việc · Lịch sử** (L05). Hạn / phụ trách / theo dõi / **Khẩn cấp** ở hàng đầu panel như cũ — Mini Test có Khẩn.
Case: **Thêm PA** không đóng PA cũ; "n / 3 PA đang chạy"; đủ 3 → nút tắt + "Đủ 3 PA đang chạy · khép một PA để thêm" ngay cạnh (N157).
Bàn giao: ✕ từng môn → "Đã xoá môn … · Hoàn tác" (không xoá cả việc).

**D — Mở lại việc đã xong (XM-2).** 5 khung không có nút Hoàn thành (Mô tả Case · Kết quả PA · Mini Test · Bàn giao · Thi thật / Bước tiếp): hàng "Hoàn thành dd/mm · người" thêm **Mở lại**.
Người phụ trách lúc xong mở lại được dù HV nay do người khác phụ trách (hàng ghi "Phụ trách nay"). Mở lại → về danh sách đang làm + "Đã mở lại · … · Hoàn tác".

**E — Chuyển lớp · Đổi GV · HV mới (L30 – L32).** Việc chính có mô tả dạng **lưới** (HV, chuyển, ngày vào lớp mới, lý do…).
Chuyển lớp (chỉ khi tích Cần bàn giao): GV bàn giao · BPXL cập nhật xếp lịch · TVV báo HV. Đổi GV: GV bàn giao · BPXL (không việc TVV). HV mới (TVV thêm HV): GVCN · BPXL nhận thông tin.
Người làm việc con đọc đủ thông tin ở khối Mô tả việc chính, không phải mở việc chính.

**F — Lưu trữ gộp (L24).** Trong mỗi mục gộp theo cách người dùng nhớ việc: Chấm bài theo đợt MT · Case / PA theo HV rồi kỹ năng · Vi phạm, Trao đổi với PH theo HV · SOS theo HV rồi MT# · Hồ sơ theo lớp rồi ngày · Vận hành theo tháng. Ô **Tìm trong Lưu trữ…**.

## 2. Bảng ý → chỗ vẽ (tự rà từng ý S4)

| Ý (S4 / luật) | Chỗ vẽ (mục lục) | Đạt |
|---|---|---|
| L19 lọc gọn full + nửa màn | a1, a6 (full) · a7 – a9 (nửa màn, 1280) · g1 – g2 (375) | ✓ |
| L19a / L10 thứ tự trường cố định | mọi danh sách: Lớp · HV · Chi tiết · (Phụ trách) · Hạn | ✓ |
| L21 Chưa hoàn thành · Đã hoàn thành · Tất cả | a1 – a3, a8 | ✓ (xem XM-A2) |
| L20 hoàn thành tại chỗ, nền xanh + ✓ cuối mục | b1, a2, g4, h1 | ✓ |
| L22 cụm hơn 1 tuần chia mục | b2, a3, d1 | ✓ |
| L23 / XM-10 hơn 30 ngày → Lưu trữ + Tìm trong Lưu trữ | a4 (gợi ý), b2 (nút Lưu trữ ›), f0 – f4 | ✓ |
| L24 Lưu trữ gộp | f0 – f4, g5 | ✓ |
| L13 mô tả việc chính nổi | c2, c3, e2, e5, g3, h2 | ✓ |
| L14 / L18 Tuyến chỉ điều mới, ˅ xem chi tiết | c1, c2, g3 | ✓ |
| L15 bỏ ⓘ, ? đầu trang | a5 + mọi panel | ✓ |
| L16 Quay lại việc chính | c2, c3, e2, g3 | ✓ |
| L17 tiêu đề SOS | c1 | ✓ |
| L05 ⋯ một kiểu | c4 (mọi panel) | ✓ |
| Khẩn cho Mini Test | c5 | ✓ |
| Bàn giao xoá từng môn | c7 | ✓ |
| N157 ≤ 3 PA song song | c6 (đủ 3), a7 / c4 ("n / 3") | ✓ |
| XM-2 5 khung mở lại | d1 – d6 | ✓ (xem XM-A1) |
| L30 – L32 tuyến Chuyển lớp · Đổi GV · HV mới | e1 – e5, h3 | ✓ |
| Tab 375 xuống 2 dòng | g1 | ✓ |
| Sáng | h1 – h3 | ✓ |

## 3. Thao tác TRƯỚC → SAU

| Thao tác | Trước (v34 / web) | Sau (v35) |
|---|---|---|
| Xem việc đã xong 30 ngày | phần "Đã hoàn thành" gập dưới danh sách | lọc Trạng thái; ≤ 7 ngày cuối mục, 8 – 30 ngày cụm cuối trang |
| Lọc khi panel mở | một số bộ lọc ẩn | Lọc · n gom đủ bộ lọc, cùng hành vi |
| Giải thích | ⓘ rải trong panel / đầu trang | một nút ? đầu trang |
| Bấm Hoàn thành | dòng ở chỗ cũ, chữ mờ + ✓ | dòng xuống cuối mục, giữ chữ, nền xanh nhạt + ✓ + ngày xong, panel giữ mở |
| Về việc chính | dòng chữ "Việc chính ›" | nút Quay lại việc chính |
| ⋯ | mục khác nhau theo loại việc | Sửa nội dung · Xoá việc · Lịch sử ở mọi việc |
| Thêm PA thứ 4 | được | nút tắt + lý do ngay cạnh |
| Bàn giao bớt môn | không có (chỉ xoá cả việc) | ✕ từng môn + Hoàn tác |
| Mở lại 5 khung đã xong | không có | Mở lại ở hàng Hoàn thành |
| Chuyển lớp / Đổi GV / HV mới | việc rời từng người | một tuyến, việc con đọc đủ thông tin từ việc chính |

Không bỏ thao tác cũ nào: Tìm, Lớp, Khẩn, Phạm vi, Chọn GV, Chi nhánh, + Task / + Giao việc, Hoàn tác, Xuất… giữ nguyên chỗ.

## 4. Xung đột [XM] — chờ PTA / chủ SP

- **XM-A1** Mở lại việc đã xong khi HV nay do người khác phụ trách: mockup cho việc **về người mở lại** (phụ trách lúc xong); **phụ trách nay tự vào Theo dõi** (thông báo ghi rõ). Hạn sau khi mở lại: chờ chủ SP chốt.
- **XM-A2** L21: bảng luật ghi "Tracking giữ v34" (phần Đã hoàn thành gập), còn kế hoạch S4 ghi 3 bộ lọc trạng thái. Mockup theo S4; ở Chưa hoàn thành không còn phần Đã hoàn thành gập.
- **XM-A3** Việc Mô tả Case đã xong ở v34 hiện ô mô tả trống (lỗ hổng mockup cũ). v35 hiện nội dung đã ghi.

## 5. N160 · SOS: GVCN chọn phối hợp (mục I)

- Máy chỉ tạo **việc chính SOS + bước "GVCN chọn phối hợp"**. Ba phương án tích sẵn: Trao đổi ngắn với HV (GVCN) · Trao đổi với PH (TVV) · Meeting CX / GĐCN (BPXL xếp lịch → CX ghi kết quả).
- Bỏ tích: chữ gạch + "bỏ"; bước trong Tuyến mờ + ✕. Nút ghi số việc sẽ tạo: "Xác nhận · tạo n việc con". **Xác nhận** mới tạo việc con (Hoàn tác ở thông báo).
- Bỏ hết: "Xác nhận · không phối hợp" = xong việc SOS luôn.
- Trước khi xác nhận: chưa có nút Hoàn thành, chưa có "+ Việc con", chưa có ô Kết quả. Sau khi xác nhận: danh sách đã chọn + "Thêm phương án" (chỉ thêm phương án đã bỏ; bỏ việc con thì làm ở chính việc con) + Kết quả + Hoàn thành như việc chính SOS cũ.
- Người theo dõi (TVV) chỉ đọc: thấy phương án đang tích, ghi "GVCN chưa xác nhận phối hợp".

## 6. Sửa sau khi rà (critique + Intent)

| Rà | Sửa |
|---|---|
| P0 việc đã xong / mở lại mất nội dung (d1–d6) | panel đọc lại chữ đã ghi; Kết quả PA, Mini Test có PA + kết quả; Bàn giao đã xong có 5 HV |
| Lý do chặn Hoàn thành Case sai | "còn n PA chưa khép" |
| b1 Tuyến không đổi khi Hoàn thành | bước thành ✓ + ngày xong; đầu Tuyến đếm lại; thông báo "✓ Hoàn thành · … · Hoàn tác" |
| a4 tab rỗng có nút "Bỏ tìm và lọc" | nút "n việc ở <tab> ›" + dòng việc đã xong / Lưu trữ khớp ngay dưới |
| e2 việc con GV bàn giao thiếu khung | dùng khung Bàn giao (1 HV, có Tuyến) |
| Số tab đổi theo Trạng thái | tab luôn đếm việc đang làm; đầu trang có lọc ghi "Khớp:" |
| e1 TVV báo HV sinh sớm | ○ chờ BPXL xếp lịch xong (N78) |
| c7 / e5 trùng tuyến Đổi GV | bỏ h1c, y10b; y10a = "Cập nhật xếp lịch" |
| ⋯ › Lịch sử | chỉ mở + cuộn tới Nhật ký (giữ L05, không thêm màn) |

## 7. Dữ liệu thêm (chỉ để vẽ)

XM-2: `x2-k1 / x2-k3 / x2-mt / x2-bg / x2-t1` · N157: `k7p` (3 PA) · tuyến S3: `s3-cl*`, `s3-dg*`, `s3-hv*` · Lưu trữ: `l-*` (xong 30 + ngày) · N160: `sos9`.
