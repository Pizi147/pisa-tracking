# Kế hoạch code · Ảnh đại diện và khối đầu việc (N438, N441)

Khung chủ SP duyệt 24/12 22:10: `thiet-ke/v71/avatar.html` (cột "Đề xuất"). Lý do và bảng đổi: `thiet-ke.md`. Một phiên cloud, Opus 5.6, effort high (phương án B: Sonnet 5.6, high).

**Chỉ giao khi N434 đã vào main**: hai bên cùng sửa `KhoiGiaoViec.tsx` và `index.css`.

**Quy tắc duy nhất:** đang điền thì có khung, đang xem thì không. Chỉ đổi hình, không đổi thao tác, không đổi máy chủ.

## Việc 1 · Ảnh đại diện bỏ viền

- `web/src/index.css` `.anh-nguoi`: bỏ `border`; nền `--accent-soft`, chữ `--accent`. Cỡ 24, 28, 40, 72 giữ nguyên.
- Trên thanh đầu trang: nền trắng, chữ `#273c8f` ở cả hai nền sáng và tối. Trên dòng đang chọn (nền cũng là `--accent-soft`): nền `--surface`.
- `.nut-anh:hover .anh-nguoi` đang đổi màu viền: đổi thành `outline` 2 px `--accent`, vì viền không còn.
- Ảnh thật (thẻ `img`) phủ kín vòng, không lộ nền ở mép.

## Việc 2 · Khối đầu việc

Áp cho `.kgv:not(.vt-kgv)`; việc nháp `.vt-kgv` đang điền nên giữ khung.

- `.kgv .o-bam`, `.nut-khan` trong khối: bỏ viền và nền, cao 32, lề trong 8 px; rê chuột hiện nền nhạt; giữ ▾ và vòng focus. Không đổi `.o-bam` ở chỗ khác.
- "Khẩn cấp" đang bật vẫn nền đỏ, chữ đỏ, viền đỏ.
- Từ 640 px: cột Hạn cố định 256 px, nhãn Hạn 28 px. Thay các luật `max-content auto` của khoảng 640 đến 899 px đang làm cột Hạn đứng mỗi việc một chỗ.
- Giá trị thẳng một cột dù sửa được hay chỉ xem: lề âm 8 px đặt ở **ô chứa** (`.kgv-gt`), không đặt ở nút. Ô chỉ xem (`.o-bam.khoa`, chữ trơn) bù để tên bắt đầu cùng vị trí.
- Cụm Hạn không xuống dòng. Người theo dõi cách nhau 14 px (`.ds-nguoi`), ảnh cách tên 8 px.
- Cùng khối ở `CasePanel.tsx:612`, `CaseLo.tsx:188`, `KhoiPtHan.tsx` (Báo cáo PH, Nhập điểm): dùng chung lớp nên đổi theo, phải mở xem từng chỗ. Dòng đề nghị hạn `.kgv-dnd` giữ nguyên.
- Dưới 640 px và panel hẹp dưới 640 px giữ cách xếp như nay, ô bấm trên điện thoại vẫn cao 44.

## Việc 3 · Hộp Theo dõi và hộp chọn người

- Hộp Theo dõi (`KhoiGiaoViec.tsx`, hàm `chip` và khối `HopNho`): mỗi người một hàng cao 40, bốn cột ảnh 28 · tên · vai · ✕ 32; ✕ thẳng một cột. Chân hộp: "+ Thêm người" bên trái, "Đóng" bên phải. Không có quyền bỏ người đó thì để trống cột ✕.
- Giữ: tự bỏ mình, Hoàn tác, thêm người, bàn phím, Esc, nhãn đọc màn hình.
- Hộp chọn người dùng chung (`ChonNguoi`, tìm bằng `grep -rn "function ChonNguoi" web/src`): thêm ảnh 28 đầu dòng, vai cùng hàng sát phải. Dòng là nhóm hay lớp, không phải một người, thì không có ảnh và chữ vẫn thẳng cột với các dòng khác. Danh sách ảnh lấy từ `/anh-nguoi` đã tải sẵn, không gọi thêm.

## Việc 4 · Thanh đầu

`Header.tsx`: nút tài khoản bỏ khung và nền, giống nút ? và chuông; rê chuột hiện nền như hai nút kia; vẫn cao 36, vòng focus thấy rõ. Menu tài khoản, chuông, bình luận, hồ sơ cá nhân chỉ đổi theo Việc 1.

## Kiểm

- Phép kiểm mới: trong khối đầu việc, `.o-bam` không có viền; cột Hạn 256 px từ 640 px; việc nháp vẫn có viền.
- `prNenTypoMau`, `kiem-css`, `kiem-khuon-panel`, rồi `npm run check` đầy đủ.
- Đo bằng trình duyệt, ghi vào PR: mép trái của giá trị Phụ trách, Hạn, Theo dõi ở bảy loại việc (Nhập điểm, SOS, Trao đổi với PH, việc tay, việc con, việc đã xong, chỉ xem) lệch nhau 0 px; tên ba chữ không xuống dòng.
- Tương phản chữ trên nền ảnh ≥ 4,5 ở nền sáng và tối.
- Ảnh cặp trước / sau trên dữ liệu mẫu: panel việc 1440 và 1280, hộp Theo dõi, hộp chọn người, thanh đầu, chuông, panel Case, Báo cáo PH; sáng và tối. Ảnh để ngoài kho.
- `khop-khac.md`: từng dòng khung → web, có cột BỎ / GIỮ.

**Tốc độ + compute (K18):** 0 lượt gọi thêm, 0 câu SQL thêm.

## Lời giao

> Làm theo `docs/superpowers/specs/2026-12-24-avatar/ke-hoach.md`, khung `thiet-ke/v71/avatar.html` đã duyệt. Nhánh `claude/avatar-khoi-dau` từ `origin/main` mới nhất (N434 đã vào). Gọi skill `thiet-ke:thiet-ke` đầu tiên, đọc `CLAUDE.md` K10 đến K16 và `DESIGN.md`. Bốn việc, mỗi việc một commit. Xong thì gộp main, check đầy đủ, mở PR nháp, viết `ban-giao-avatar.md`. Không gộp, không deploy. Chỗ không rõ thì chọn cách ít đổi nhất và ghi "Chờ PTA".
