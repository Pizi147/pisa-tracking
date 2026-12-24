# Chỉnh bố cục sau khi rà giao diện mới (N428, N429, N431)

Mục tiêu: sửa các chỗ lệch hàng, thừa chữ, khó phân biệt mà lượt rà bằng Fable 5.2 tìm ra; mọi ô chọn chi nhánh một dáng; thông báo góc màn gọn lại.

Trạng thái: **chủ SP duyệt hết ảnh trước / sau 24/12 chiều.** Phần A giao ngay; phần B chờ PR Hạng mục (N427) vào main.

- Đọc trước: `grep -nE "^\| (N428|N429|N431|N328|N397|N415) " plan.md`; `DESIGN.md` mục "Luật V6" và "Luật đồng bộ v60".
- Hai phiên, hai PR, chạy cùng lúc được (chỉ chung `index.css`, khác khối):
  - **A · Tổng quan, Phân tích, Quản trị, Tutor, Lịch Test, ô chi nhánh.** Nhánh `claude/bo-cuc-a`.
  - **B · Công việc, hồ sơ lớp, hồ sơ HV, Case, thông báo.** Nhánh `claude/bo-cuc-b`. Mở sau khi PR Hạng mục (N427) vào main, vì cùng `DanhSachViec.tsx`.
- Mỗi phiên: cloud, Opus 5.6 · effort high. Phương án B: Sonnet 5.6 · high.
- Skill: `thiet-ke` loại A, `impeccable layout`, `unslop`, `karpathy-guidelines`, `ponytail lite`. Không gọi agent bấm thử (K13).

## Luật chung

- Chỉ đổi hình và chữ do máy viết. Không đổi số, thứ tự việc, quyền, thao tác. Mọi thao tác cũ còn nguyên (K11).
- Chữ người dùng gõ vốn dài (nhận xét, ghi chú, mô tả): giữ; chỗ chật thì cắt "…" và bấm xem thêm.
- Sửa ở thành phần dùng chung khi lỗi nằm ở đó; xem lại mọi màn đang dùng thành phần ấy.
- Màn đã ổn, không đụng: Hồ sơ HV Fast Track, Lưu trữ, Hạn mặc định, Phân tích › Chi nhánh.

**Tốc độ + compute (K18):** không thêm request, không thêm câu SQL ở cả hai phần.

## Phần A

### A1 · Ô chi nhánh một dáng (N431)

Mẫu: `OChiNhanh` / `OMenuChon` / `BranchFilter` ở `web/src/ui/Filters.tsx:~243–300`.

- Ghim màu accent cả khi xem tất cả: `.o-cn .o-cn-ic { color: var(--accent) }`; đang chọn một chi nhánh giữ viền + nền accent (`index.css:3160–3167`).
- Đổi sang ô này: `AccountsAdmin.tsx:154` (giá trị theo `code`, có "Toàn hệ thống"), `DaXoaAdmin.tsx:172, 189`, `MeetingPage.tsx:155–166` (có mục Tutor), `ChamSpeakingMuc.tsx:113–116`; `StudentsPage.tsx:415` thêm viền accent khi đang chọn.
- Ô trong biểu mẫu là ô nhập, giữ: `ClassCreatePanel.tsx:205`, `LuoiTaoLop.tsx:310`, `NganXuatMt.tsx:179`, `WelcomePage.tsx:390`, `HopTutor.tsx:92`.
- Giá trị lọc trên địa chỉ trang và chi nhánh mặc định giữ nguyên. Còn ô lọc chi nhánh nào sót thì đổi luôn và ghi vào mô tả PR.

### A2 · Tổng quan

`TongQuanVai.tsx:72, 145, 207, ~428, 439, 472`, `OverviewPage.tsx:63`.

- Cột phải xếp chồng riêng: "Chờ duyệt" cao theo nội dung, "Tình hình" lên ngay dưới, không để trống. Khe 16 px ở mọi hàng. Thứ tự ở màn hẹp giữ bằng `order`.
- Dòng dưới tiêu đề chỉ "W4 DEC". Bốn cột số cùng cỡ 14 / 600.
- 1280: dòng phụ một dòng có "…"; cụm loại việc không xuống dòng; "+n" luôn thấy đủ (hiện bị cắt).

### A3 · Phân tích

- Giáo viên (`PhanTichGiaoVien.tsx:~119, 145`): dành sẵn 26 px cho "›" ở mọi dòng, kể cả tiêu đề và "Chưa phân công"; số % cùng cỡ.
- Ý thức (`YThucPhoiHop.tsx:98, 101, 277`): ô GVCN thẳng tiêu đề; "7/8" thì số 7 đứng đúng trục cột, "/8" mờ, không đậm. Có dòng "12 / 7" HV vi phạm nhiều hơn sĩ số: xem công thức, sai thì sửa kèm phép kiểm, đúng (HV đã rời lớp) thì ghi lý do vào mô tả PR.
- Thi thật (`KetQuaThi.tsx:121, 135, 152`, `SapThiSos.tsx`): "Sắp thi" xuống dưới "Từng kỹ năng" để lấp cột trái, hàng trên hai cột `1fr 440px`; dòng phụ "trừ KCK · 2 GV / kỹ năng"; ngày thi dd/mm/yy (K7).

### A4 · Quản trị, Tutor, Lịch Test

- Tài khoản (`AccountsAdmin.tsx:394–397`): cùng vai nhiều chi nhánh gộp "Giáo viên · Monbay, Bãi Cháy, Uông Bí"; "Chấm S" thẳng một cột riêng; "Chưa có vai trò 1" lên cuối hàng lọc.
- Đã xoá (`DaXoaAdmin.tsx:67–75`): Loại 110 · Mục co giãn · Người xoá 180 · Lúc xoá 170 · Giữ đến 120 · nút 120; tên HV chữ thường.
- Tutor (`TutorPage.tsx:263–267`): bỏ hai nút lặp trong dải; bảng có dòng thì dải ghi "1 người dạy".
- Lịch Test (`LichTestTab.tsx`): bốn cột kỹ năng bằng nhau (tên 20 %, còn lại 16 %); dòng chưa có điểm ghi "—" mờ thay "Chưa nhập điểm".

## Phần B

### B1 · Thông báo góc màn và chuông (N429)

`HopChuong.tsx:50–80`, `index.css:178, ~4051, 4134`.

- Tách mẩu ở cả " — " (dấu đi theo mẩu trước) để tin còn hai dòng.
- Bóng sáng `0 12px 32px -8px rgb(17 26 66 / .22), 0 2px 6px rgb(17 26 66 / .10)`; bản tối nền `var(--surface-2)`.
- Tin SOS: phần mức SOS màu đỏ, đậm 600, cả ở chuông và tin góc màn. Nhiều tin cùng hiện thì mã lớp đứng sau dòng nhỏ: "SOS 3 · BC FT 60", "Việc mới · BC FT 59".

### B2 · Công việc

- Dòng "Trao đổi với PH" của TVV (`index.css:2956–2959`): lý do màu `var(--text)` 500, tên việc màu mờ. Tiêu đề khối "Chuyển lớp · máy điền sẵn" → "Chuyển lớp" (`PanelBaoPhTvv.tsx:141`).
- BPXL (`server/src/classes/intake.ts:~790, 987`): "BPXL nhận thông tin · [HV]" → "Nhận thông tin", vẽ như tên việc; HV đã có cột riêng. Không có cột phải thì cột HV hẹp lại (`index.css:3012`).
- Vận hành (`DanhSachViec.tsx:~569`): "W2 DEC · Viết Báo cáo PH · Báo cáo Final" → "W2 DEC · Viết · Final"; "Final · PH quá hạn" đổi sang "Final · báo cáo quá hạn"; cột Hạn dòng có và không có "›" thẳng nhau.
- Lớp của tôi (`LopCuaToi.tsx`, `index.css:3096–3104`): dùng bố cục 1280 sẵn có (Dạy trên, Test dưới, chung cột) cho mọi khung từ 360 px; chip hai cột bằng nhau 92 px, nhãn trái số phải; một chip thì nằm cột phải; khung 360–419 px chip một cột.

### B3 · Hồ sơ lớp, Ý thức lớp

- `BangHoSoLop.tsx:~167, 214`: ẩn "mới vào W4 DEC" khi cả lớp vào cùng tuần. Tiêu đề cột "Học viên" đang lệch 3–4 px (`ui/Bang.tsx:18`).
- `NhomYThucLop.tsx:44–45, 89`, `BangLan.tsx:36, 291`: cột tên 200 → 260 px; ẩn "1 vi phạm chờ xử lý" khi chỉ có một.

### B4 · Case, hồ sơ HV lớp thường

- `CasePanel.tsx:1066–1072`, `index.css:3660`: dòng phụ thẻ PA còn "Theo quy chế · W1 NOV → W2 DEC · [GV]", bỏ tuần lặp (Kết quả khác tuần cuối thì giữ) và chữ "người dạy"; bảng thử nghiệm cột 2 `8fr`, cột 4 `2fr`, đo lại ở 1280; khoảng nhãn khối Kết luận 12 px.
- `NganTongKet.tsx:~359`: thẻ Cuối khoá một hàng, chip hướng và nút "Cuối khoá ›" bên phải.
- `StudentDetailPage.tsx:599, 731–734`: câu Target đổi rút còn "Target đổi W2 DEC: — → 5.5 (lý do)"; tiêu đề bảng Case và Kết quả Test cùng kiểu. "Dự kiến thi" một nhãn, một chỗ (`DauHoSo.tsx:92`).

### B5 · Hai chỗ chữ sót của Đợt 27 (thêm 24/12 20:02)

Đợt 27 đã vào main 24/12 20:00 (#3439, `4c1a4e3d2`), gộp main vào rồi mới làm.

- Lịch sử Case (`server/src/cases/cases.ts`, `tuanMoc`): chỉ trả `tuanGoc` khi tuần gốc SỚM hơn `tuanThi`. Đang ghi cả khi muộn hơn: "W5 OCT (gốc W3 NOV)", 53 / 94 dòng có tuần gốc trên bản chép. Thêm một ca phép kiểm gốc muộn hơn tuần thi thì không ghi.
- Tiêu đề "Bỏ {n} nội dung · chọn lý do" (`KhoiEmBaoPh.tsx:273`, `PanelBaoPhTvv.tsx:308`, `shared/i18n/en/n223.ts`) → "Bỏ {n} nội dung" / "Drop {n} items": lý do nay tự gõ.

## Để sau Đợt 26

Kế hoạch Test (`LopKeHoach.tsx:62`): lớp thiếu GVCN ghi "Chưa có GVCN", cột thẳng như HV & Lớp. Đợt 26 đang sửa tệp này; đưa vào Đợt 27.

## Xong là gì (mỗi PR)

- Ảnh cặp trước | sau cả màn 1440 cho từng mục (thêm 1280 cho Tổng quan, Lớp của tôi, Case, Tài khoản), sáng; bản tối cho thông báo và Tổng quan.
- Đo máy: cột thẳng tiêu đề lệch ≤ 1 px, không chữ tràn, không cuộn ngang ở 1280.
- Phép kiểm cho phần đổi chữ do máy chủ viết (B2, tin gộp B1) và công thức nếu sửa (A3). `kiem.mjs --tu 1280 --bo 63,19`. `npm run check` đầy đủ sau khi gộp main, EXIT 0 và mọi kiem-*.
- Mô tả PR: bảng mục → tệp → ảnh, "Để bấm thử cuối", chú thích `ponytail:`. `ban-giao-bo-cuc-a.md` / `-b.md` cùng thư mục. PR nháp, không tự gộp, ảnh không commit.
