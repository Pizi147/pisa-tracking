# RÀ LUỒNG 30/11 — Công việc (danh sách ↔ panel) + lối vào phụ + quét toàn web

Giao bởi PTA Plan trước khi soạn đề bài mockup overhaul Công việc. **Chỉ rà + bằng chứng, không sửa mã, không đổi luật.**
Mã: `origin/main` bf0db88fc. Máy: demo seed nguyên (ngày demo 14/09/2026), `raluong.localhost:5150` (API 4150), Edge qua Playwright, phông Be Vietnam Pro đã kiểm (`document.fonts.check` = true) trước khi chụp.
Model phiên: Sonnet 5.5. Skill UI: **không gọi** `impeccable critique` / `ui-ux-pro-max` — việc này là bấm thử hành vi trên demo, không chấm thiết kế; chấm thiết kế làm ở vòng mockup.

## 0. Cách làm và giới hạn (nói thật)

- **Bấm thật trên demo**, không chỉ đọc mã: đăng nhập từng vai, mở đường dẫn, bấm tab / dòng / nút, đo URL + tiêu đề panel + console + mạng.
  Quét 43 đường × 6 vai ở 1440 (GVCN, Head tutor, QL, TVV, CX, Admin) + 3 vai ở 375 (GVCN, TVV, Admin). Ảnh ở `docs/anh/2026-11-30-ra-luong/` (9 ảnh bằng chứng).
- **Quét máy:** 0 màn lỗi (không có "Trang gặp lỗi khi hiển thị"), 0 lỗi JS, 0 tràn ngang ở 375. Chỉ có 403 / 404 có chủ đích trên trang ngoài phạm vi (xem C-2).
- **Chưa kiểm được / không có dữ liệu** (ghi rõ, đừng coi là "đạt"): đổi chi nhánh khi panel mở (seed không có GV có việc ở > 1 chi nhánh) · bàn phím ảo che ô lỗi trên 375 (trình duyệt tự động không giả lập được) ·
  Chờ duyệt "cùng tuyến cùng bước / lịch sử" từng loại · vai Lead TVV và GĐCN riêng (demo chỉ có `consultant`, `cx`) · lọc kỳ / lớp / chi nhánh + xuất của Phân tích, Tutor · lỗi tải / lưu thật của Quản trị ·
  hướng dẫn cũ từng đường · đổi vai (Đổi tài khoản demo) khi panel mở · `beforeunload` (cần cử chỉ người dùng thật).
- Bấm thử có ghi dữ liệu vào DB demo cục bộ (một nhận xét bàn giao). Không động tới bản chính.

## 1. Top 10 (nặng nhất trước)

| # | Mã | Mức | Một dòng | Tái hiện |
|---|---|---|---|---|
| 1 | A-1 | sai người / sai bước | Đổi tab (Chấm điểm / Case / …) **không đóng panel**: panel "Bàn giao · MB FOU 23" nằm dưới tab Chấm điểm, việc đó không có trong danh sách | ĐÃ |
| 2 | B-3 | chặn thao tác hợp lệ | Panel Bàn giao: nút "GVCN xác nhận bàn giao" khoá khi chưa có nhận xét, **lý do chỉ ở `title`** — trên 375 / bàn phím không thấy; thông báo "Cần ít nhất 15 ký tự" không bao giờ hiện khi ô trống | ĐÃ |
| 3 | A-2 | sai số liệu | Nhóm ghi "**0 việc**" nhưng có 11 dòng; tab ghi 7; tổng dòng làm thay 35 — ba số cho một thứ | ĐÃ |
| 4 | B-2 | sai việc (không biết lớp nào) | Link cũ `/nhap-diem/:id?kind=…` và `/test/diem-lop?lop=` mở panel "Nhập điểm · " **không có tên lớp** (tên lớp chỉ đến từ tham số `ma=` của link mới) | ĐÃ |
| 5 | A-3 | bố cục | "Đang theo dõi" rỗng vẫn vẽ hộp nét đứt "Chọn một việc ở danh sách" chiếm ~½ màn | ĐÃ |
| 6 | C-1 | lỗi màn hình (chẩn đoán) | Màn lỗi `E-MX35A33K` (ảnh chủ SP, Học viên & Lớp) **không tái hiện** trên demo; mã chỉ là giờ (10:48:14 UTC 30/11), không mang tên lỗi, chỉ ghi ở console máy chủ SP | KHÔNG |
| 7 | A-4 | sai bước | Bấm "Của tôi" khi panel đang mở → panel biến im lặng, URL còn `viec=`; bấm lại "Tất cả" panel hiện lại | ĐÃ |
| 8 | B-1 | sai việc | `/test/cham?lop=&tuan=&hv=` bỏ **mọi tham số**, rồi (Admin) rơi vào "Chờ bạn duyệt" chứ không phải Chấm điểm | ĐÃ |
| 9 | A-5 | bố cục | Link `?viec=` tới việc đã xong: tab Chấm điểm báo "đã xong hoặc đã đổi", tab Chờ duyệt im lặng, tab Đang theo dõi nói "Chọn một việc" | ĐÃ |
| 10 | D-1 | bố cục | ⓘ chỉ mở khi bấm / Enter / chạm; **rê chuột và focus không mở** (Tutor: ⓘ ẩn hẳn ở 375) | ĐÃ |

## 2. Bảng phát hiện

Cột: mã · màn / đầu việc · vai · thao tác · hiện trạng + bằng chứng · mức · đề xuất sửa · tiêu chí đạt · tái hiện.

### A. Danh sách ↔ panel Công việc

| Mã | Màn · vai · thao tác | Hiện trạng + bằng chứng | Mức | Đề xuất | Tiêu chí đạt | TH |
|---|---|---|---|---|---|---|
| A-1 | Công việc "Tất cả" · Admin · mở `?viec=ban_giao:25` rồi bấm tab Chấm điểm (và Case → Chấm Speaking) | URL thành `…viec=ban_giao%3A25&nhom=cham-diem`, panel vẫn "Bàn giao · MB FOU 23", còn dải vàng "làm thay". Mở việc Case rồi sang Chấm Speaking: panel Case vẫn đứng. Ảnh `A1-1-mo-ban-giao.png` → `A1-2-doi-tab-cham-diem.png`, `A6-panel-case-duoi-tab-cham-speaking.png`. Mã: `HoTroHocVienTab.tsx:737` (đổi tab chỉ `set('nhom')`, không xoá `viec`) + `:336` (`chon` còn tìm việc ở `dsGoc` — cả danh sách gốc — nên tab nào cũng "thấy" việc). Chọn dòng MỚI thì **đổi đúng panel** (đo: `viec=score:8|mock|p40|u11`, tiêu đề "Nhập điểm Listening, Reading, Writing Task 2") — lỗi nằm ở đổi tab, không ở chọn dòng | sai người / sai bước (xác nhận bàn giao khi tưởng đang chấm điểm) | Đổi tab / nhóm / vai / bộ lọc → xoá `viec`, `panel`, `lc`, `ln`; chỉ giữ khi việc đang mở **vẫn nằm trong tab đích**. Nháp không mất (đã tự lưu khi rời ô, A-6). Bỏ fallback `dsGoc` cho `chon` trừ việc vừa xong / vừa giao đi (đã có `giu`, `giaoDi`) | Đổi tab → URL không còn `viec`; panel đóng (hoặc "Chọn một việc") trừ khi việc thuộc tab đích; Back 1 lần về đúng tab trước | ĐÃ |
| A-2 | Công việc › Case học thuật · Admin "Tất cả" | Sáu nhóm "**0 việc** · n làm thay" (Mô tả Case 0 · 11 làm thay; Xác nhận Case 0 · 5; Thêm PA 0 · 7; Xác nhận PA 0 · 3; Ghi Mini Test 0 · 4; Ghi KQ PA 0 · 5) nhưng đủ dòng bên dưới; badge tab "Case học thuật **7**". Ảnh `A6-case-0-viec-lam-thay-1440.png`. Mã: `DanhSachViec.tsx:166-176` (`n` bỏ dòng làm thay). Ý thức: "Xử lý vi phạm 0 việc · 2 làm thay" | sai số liệu (cùng một đối tượng, 3 số) | Số ở đầu nhóm = số dòng đang hiện; "của bạn / làm thay" là nhãn phụ, không thay số | Chip nhóm = số dòng; tab badge ≥ tổng chip nhóm của cùng người xem | ĐÃ |
| A-3 | Công việc › Đang theo dõi · Admin | Rỗng ("Chưa theo dõi tuyến nào") nhưng vẫn có khung nét đứt "Chọn một việc ở danh sách." cao ~320 px (⅓ màn). Ảnh `A5-dang-theo-doi-1440.png`. Mã: `HoTroHocVienTab.tsx:848-853` | bố cục | Danh sách rỗng → không vẽ khung chờ; khung chỉ hiện khi có ≥ 1 dòng chọn được | Rỗng: 0 khung chờ | ĐÃ |
| A-4 | Công việc · Admin · panel `ban_giao:25` đang mở, bấm "Của tôi" | Panel biến, URL còn `nguoi=toi&viec=ban_giao%3A25&nhom=van-hanh`, danh sách ghi "Không có việc quản lý nào của bạn", không giải thích việc đang mở đi đâu. Bấm "Tất cả" → panel lại hiện. Ảnh `A2-2-cua-toi-khi-panel-mo.png` | sai bước | Cùng sửa A-1 (đổi vai xoá `viec`); hoặc giữ việc và nói "việc này thuộc bộ lọc khác" | Đổi vai → URL sạch `viec`; không còn trạng thái "URL có viec mà panel mất" | ĐÃ |
| A-5 | Công việc · mọi vai · link `?viec=` tới việc đã xong / đổi | Tab Chấm điểm: báo "Việc này đã xong hoặc đã đổi — chọn việc khác" ✓. Tab Chờ duyệt (`nhom=duyet&viec=cause:99999`): **không báo gì**, panel trống. Tab Đang theo dõi (`viec=bao-ph:1`): nói "Chọn một việc ở danh sách" (không nói việc đã xong). Mã `:848` loại `tab !== 'duyet'` | bố cục | Một câu chung cho mọi tab + nút "Về danh sách"; bỏ `viec` khỏi URL sau khi báo | Mọi tab: link việc đã xong → cùng một câu | ĐÃ |
| A-6 | Panel Bàn giao · gõ nhận xét rồi: bấm dòng khác / đổi tab / "Của tôi"; lưu lỗi 500 | **Không mất chữ.** Nhận xét tự lưu nháp khi rời ô (`PUT /nhan-xet-nhap`); mở lại thấy đủ. Lưu 500: ô giữ nguyên chữ, toast "Lỗi máy chủ giả lập ✕". Có chặn rời chung (`chanRoiNhap.tsx`, `KhungPanel.tsx`). `beforeunload`: chưa kiểm (cần cử chỉ thật) | — | Không cần sửa. Chỉ: toast lỗi hiện nguyên câu máy chủ (xem C-2) | — | KHÔNG |
| A-7 | Back · hồ sơ HV từ panel | Từ panel Case bấm link HV → `/hoc-vien/46` → Back về đúng `…nhom=cham-cheo&viec=ghi_nhan_xet%3A34` + panel ✓. 375: mở dòng (cuộn 397 px) → Back / Đóng → cuộn vẫn 397 ✓ (cuộn nằm ở `<main>`, không ở `window`). Mở panel là 1 bước lịch sử, chọn dòng khác `replace` (đúng thiết kế); vào trực tiếp bằng link thì Back ra khỏi trang | — | Không cần sửa | — | KHÔNG |
| A-8 | Phản hồi đến chậm (API `/my-work` +4 s) · Admin đổi "Của GV" | Danh sách đổi ngay (QL lọc tại máy, không chờ máy chủ), không thấy số cũ / mới lẫn. "Của tôi" của GV (gọi lại API) chưa thử | — | — | — | KHÔNG (một phần) |
| A-9 | Đổi chi nhánh khi panel mở | Chưa kiểm: seed không có GV có việc ở > 1 chi nhánh (`cn=` chỉ hiện khi đó, `HoTroHocVienTab.tsx:163`) | ? | Thêm một GV 2 chi nhánh có việc ở cả hai vào seed trước khi soạn mockup | — | CHƯA |

### B. Lối vào phụ

| Mã | Màn · vai · thao tác | Hiện trạng + bằng chứng | Mức | Đề xuất | Tiêu chí đạt | TH |
|---|---|---|---|---|---|---|
| B-1 | `TestPage.tsx:29` · `/test/cham?lop=8&tuan=2&hv=5` | → `/cong-viec?nhom=duyet` (Admin) / `?nhom=cham-diem` (GV): **mọi tham số bị bỏ**, Admin còn rơi sang "Chờ bạn duyệt" vì Admin không có tab Chấm điểm ở "Của tôi". Không có chỗ nào trong app còn tạo link `/test/cham` (grep sạch) — chỉ bookmark / Hướng dẫn cũ. Mã `shared/domain/dieuHuong.ts:131` (`DUONG_CHAM_CU` hằng số) | sai việc (nhẹ) | Chuyển `lop`/`hv`/`tuan` sang `nguoi=`/`lop=` của Công việc, hoặc `/test/lich?classId=` (Lịch tuần là nơi chấm); nếu không dùng nữa thì xoá luật | Link cũ có `lop=` → mở đúng lớp | ĐÃ |
| B-2 | Link cũ `/nhap-diem/3?kind=progress|final`, `/test/diem-lop?lop=3` · Admin | Panel mở **"Nhập điểm · "** (trống) + "Hồ sơ lớp"; chỉ có `&ma=MB%20FT%20101` (link mới từ `canCham.ts:245`) mới ra "Nhập điểm · MB FT 101". `duongNhapDiemCu` (`dieuHuong.ts:148-163`) không biết mã lớp nên không thêm `ma`. Ảnh `T1-nhap-diem-lop-3.png`. Hậu quả: GV mở từ thông báo cũ không biết đang chấm lớp nào | sai việc | Panel lấy tên lớp từ dữ liệu lớp (đã tải để vẽ bảng), không từ `ma=` | Mọi đường vào panel → tiêu đề có tên lớp | ĐÃ |
| B-3 | Panel Bàn giao (`BanGiaoPanel.tsx:210-214`) · Admin làm thay, 375 + 1440 · `ban_giao:22` | Nút khoá khi `canNx && !nhap.trim()`; lý do ở `title="Viết nhận xét chung trước khi xác nhận"`: không thấy trên chạm, không đọc bằng bàn phím (không `aria-describedby`). Chữ cạnh ô chỉ "(bắt buộc)". Thông báo "Cần ít nhất 15 ký tự" + chip "Tới em còn thiếu" (`:220,:303`) bật bằng `daBam` — đặt khi **bấm** xác nhận, mà nút đang khoá → ô trống thì không bao giờ hiện; gõ 1–14 ký tự thì nút mở và bấm mới thấy lỗi (hai trạng thái không nhất quán). Ở 375 ô nhận xét nằm dưới danh sách HV (phải cuộn qua 5 HV) và chân panel chỉ có "Môn còn trống sẽ ghi…" + nút xám. Ảnh `B2-ban-giao-khoa-375.png` | chặn thao tác hợp lệ (không nói vì sao) | Nút luôn bấm được; thiếu thì cuộn tới ô + viền đỏ + "Cần ít nhất 15 ký tự" (cùng đường khi 0 và 1–14 ký tự); hoặc để nút khoá nhưng ghi lý do ngay dưới nút | 375: người chưa gõ nhận xét thấy lý do mà không cần rê chuột; bấm nút đưa focus vào ô | ĐÃ |
| B-4 | `/nhap-diem/999` (lớp không có) | → `/test/lich?classId=999`: chip "Lớp: #999 ✕", "Tuần W3 SEP không có Test." — không nói lớp không tồn tại / ngoài quyền | bố cục | Lớp không tồn tại → "Không tìm thấy lớp" | — | ĐÃ |
| B-5 | `/test/diem-lop?lop=8` · QL / TVV khác chi nhánh | `GET /classes/8/diem-theo-luot` 403 ngầm; trang về Lịch Test, **không báo** vì sao panel không mở | bố cục | Nêu "lớp ngoài phạm vi bạn được xem" | — | ĐÃ |

### C. Quét toàn web (route thật `App.tsx`)

| Mã | Màn · vai · thao tác | Hiện trạng + bằng chứng | Mức | Đề xuất | Tiêu chí đạt | TH |
|---|---|---|---|---|---|---|
| C-1 | Màn lỗi `E-MX35A33K` · Học viên & Lớp (ảnh chủ SP, bản chính) | Không tái hiện: 43 đường × 6 vai (1440) + 3 vai (375), kể cả `/hoc-vien`, lớp, HV, Case, Lưu trữ → 0 màn lỗi, 0 lỗi JS. Mã chỉ là `Date.now()` hệ 36 = **30/11/2026 10:48:14 UTC (17:48 VN)** (`App.tsx:38`), không chứa lỗi nào; chi tiết chỉ ở console `[PISA] lỗi giao diện E-…` của máy chủ SP (`:40`). Cần dữ liệu thật hoặc console của chủ SP | lỗi màn hình (không chẩn đoán được) | (1) Xin chủ SP dán dòng `[PISA] lỗi giao diện E-MX35A33K` ở console. (2) Mã lỗi = băm `error.message` + gửi một dòng nhật ký lên máy chủ (mã + tệp + giờ) để đối chiếu mà không cần console | Chủ SP gửi ảnh màn lỗi → tra được nguyên nhân từ mã | KHÔNG |
| C-2 | Trang ngoài phạm vi · GVCN / QL / TVV / CX | Trang gọi API rồi mới báo "Không có quyền" nên console đỏ 403 (vd GVCN `/hoc-vien/40`: 3 lần 403; QL `/hoc-vien/lop/8`: 3 lần). Câu báo đúng ("Học viên này nằm ngoài phạm vi bạn được xem", "Không có quyền · Trang này dành cho …"). Toast lưu lỗi in nguyên câu máy chủ | compute (nhẹ) / bố cục | Chặn ở web trước khi gọi khi `nav` đã biết không có quyền; toast lỗi dùng câu thân thiện + mã | — | ĐÃ |
| C-3 | `/cong-viec` · Head tutor (id 25 `head_tutor`) | "Không có quyền — Trang này dành cho: Giáo viên, **Head**, Admin, TVV, CX và BPXL" trong khi người xem là Head tutor. Tài khoản demo chỉ có vai `head_tutor`, không có vai GV (N43 nói Head xem như GV) → nhãn "Head" và vai thật lệch | bố cục / [XM] | Nói rõ tên vai (Head tutor ≠ Head) hoặc cho Head tutor vào Công việc như GV | — | ĐÃ |
| C-4 | Link cũ · GVCN · `?nhom=duyet`, `/cong-viec/van-hanh|bao-cao|cho-duyet`, `?nhom=ban-giao|bao-ph` | Lặng lẽ rơi về `?nhom=cham-diem`, không nói tab / quyền đã đổi (bước đã kết thúc / không có) | bố cục | Một dòng "Mục này đã gộp vào …" | — | ĐÃ |
| C-5 | Hồ sơ GV `/giao-vien/7` · Admin | "Việc của Hà ›" → `/cong-viec?nguoi=7&khung=tat-ca`, tiêu đề đúng người; Back về hồ sơ ✓. Còn: "Bàn giao 0/5 em" mở **hồ sơ lớp** `/hoc-vien/lop/22?viec=ban-giao`, không mở panel Bàn giao ở Công việc — hai nơi cho một việc | bố cục / [XM] | Chốt MỘT nơi làm việc Bàn giao (Công việc) | — | KHÔNG (số / link đúng người) |
| C-6 | Tìm nhanh (Ctrl K) · Admin | Gõ "Hà" → HV có "Khánh" (khớp ha trong "Khánh") xếp trước GV tên Hà. Esc đóng, focus về ô tìm ✓ | bố cục (nhẹ) | Xếp khớp đầu từ trước khớp giữa chữ | — | ĐÃ |
| C-7 | Chuông · Admin | Hộp chuông chỉ 2 dòng ("Công việc", "Chờ bạn duyệt 12 yêu cầu · 2 quá hạn"); API thông báo không trả `href`. Click-through từng loại: chưa kiểm | ? | — | — | CHƯA |
| C-8 | Test › nhập điểm lớp · nháp khi chuyển HV / MT; dòng đang sửa rõ bài nào | Chưa kiểm được hết (ô điểm tự lưu khi rời ô; chưa đo chuyển MT khi đang gõ). Panel có tiêu đề lớp khi mở bằng `ma=` (xem B-2) | ? | Rà riêng cùng PR sửa panel lớp | — | CHƯA |

### D. Tooltip ⓘ và 375

| Mã | Màn · vai · thao tác | Hiện trạng + bằng chứng | Mức | Đề xuất | Tiêu chí đạt | TH |
|---|---|---|---|---|---|---|
| D-1 | `NutLuat.tsx` / `NoiTren.tsx` · 8 màn × 1440 + 375 | Hộp ⓘ **mở chỉ khi bấm / Enter / chạm**; rê chuột và focus **không mở** (9 ⓘ trên 8 màn, thử ở cả 1440 và 375). Khi đã mở: nằm trọn khung nhìn (kể cả ⓘ ở mép phải đầu panel Bàn giao), tự lật hướng, không bị cắt, Esc đóng và trả focus về nút ✓ (`NoiTren.tsx` kẹp 8 px, lật trên / dưới, `maxHeight` + cuộn trong) | bố cục (không phải lỗi) | Nếu muốn rê / focus: thêm sau, không bắt buộc (chạm không có hover) | — | ĐÃ (rê / focus) · KHÔNG (cắt, Esc) |
| D-2 | Tutor · ⓘ trên 375 | `max-sm:hidden` → điện thoại không đọc được luật của Tutor | bố cục | Hiện ⓘ ở 375 (có chỗ trong tiêu đề) | Tutor 375 mở được ⓘ | ĐÃ |
| D-3 | 375 · Công việc | Chi tiết chiếm trọn màn (`pw=375`) ✓; Back / Đóng giữ vị trí cuộn ✓ (`D2-375-panel-chiem-man.png`). Bàn phím ảo che ô lỗi: **chưa kiểm** (có `scrollIntoView` ở `BanGiaoPanel`, `CasePanel`, `LuoiChamLop`) | — | Kiểm trên máy thật khi PR giao diện | — | CHƯA |

### E. Chữ "em" hệ thống dùng chỉ HV (phạm vi cho PR đổi "HV")

Mọi màn đã đi qua, chữ "em" gặp trong:

| Màn | Ví dụ thật |
|---|---|
| Tổng quan | "Em SOS cần chú ý", "Em SOS 2–3", "13 em" |
| Công việc (mọi tab) | cột "4 em", "5 em ▾" (dòng gộp), "Học viên · 5 em" (panel Bàn giao: tiêu đề "Học viên", số "em"), "5 em · 0/5 đã xác nhận" |
| Panel Bàn giao | "Bàn giao 0/5 em", "Em chưa có Target" (GVCN), dòng khay |
| Test › Lịch tuần / Điểm theo lớp / Kế hoạch | "Progress Test · 3 em", "Chưa đủ lịch MT · 7 em", "Vắng · 1 em" |
| Hồ sơ HV | "Em làm hết bài n" |
| Hồ sơ GV | "Em đang bổ trợ", "Bàn giao P · 0/1 em" |
| Phân tích | "1/1 em", "Em thi", "chưa em nào có KQ" |
| Yêu cầu của tôi / Chờ duyệt | "Đề xuất sửa · Em chuyển lịch…", câu lý do dùng "em" của người viết |
| Hướng dẫn | 51–55 chỗ ("xem em còn trống", "em vắng gõ -", "Mở hồ sơ em…") |

Phạm vi mã (đếm chuỗi chữ có "em", gồm cả test): `web/src` ~575 · `shared/huongDan` ~282 · `shared/domain` ~104 · `server/src` ~2 535 (tin nhắn, tiêu đề việc, email, phép kiểm) · **từ điển `shared/i18n/en*.ts` ~853**.
**Lưu ý cho PR:** khoá từ điển tiếng Anh **chính là chuỗi tiếng Việt** (`t()` có kiểu `keyof typeof EN`, `en.ts:2-3`) → đổi "em" → "HV" ở web phải đổi cả khoá trong `shared/i18n/en/*.ts`, nếu không `tsc` báo thiếu bản Anh. Chữ "em" lẫn trong câu người viết (lý do, nhận xét PH) là nội dung, không đổi.
Cẩn thận lẫn: biến mã `em` (nhiều trong `BanGiaoPanel`, v.v.) không phải chữ trên màn.

## 3. Việc làm tiếp cho PTA Plan (gợi ý thứ tự đề bài mockup)

1. A-1 + A-4 là một luật ("đổi tab / vai / lọc đóng panel, trừ khi việc vẫn thuộc nơi đích") — nên chốt thành luật trước khi vẽ mockup, vì mockup panel phải vẽ trạng thái "chưa chọn việc".
2. A-2 (nhóm "0 việc") và A-5 (báo việc đã xong) là hai trạng thái cần mockup; A-3 là dòng chữ + bỏ khung.
3. B-3: mockup chân panel Bàn giao cần nút + lý do chung dòng (375).
4. C-1: xin console của chủ SP — không thể tự tái hiện.
