# Hạng mục công việc hai tầng, thêm tay ở Quản trị (N427)

Mục tiêu: việc giao tay chỉ còn "hạng mục lớn · mục nhỏ"; Công việc xếp việc đó vào đúng mục nhỏ; Quản trị có tab Hạng mục để thêm mục nhỏ.

Trạng thái: chủ SP duyệt ① đến ⑥ ngày 24/12 (nguyên văn ở `plan.md` N427). Khung đã duyệt: `thiet-ke/v69/hang-muc.html`. Giao được ngay.

- Đọc trước: `grep -nE "^\| (N427|N226|N233|N62|N59|N128|N135) " plan.md`; khung v69 (hộp chọn trước / sau, Quản trị › Hạng mục hai trạng thái, Công việc › Vận hành trước / sau).
- Phiên: cloud, Opus 5.6 · effort high. Phương án B: Sonnet 5.6 · high. Nhánh `claude/hang-muc` từ main.
- Skill: `thiet-ke` loại B từ bước 5, `impeccable`, `unslop`, `karpathy-guidelines`, `ponytail lite`. Không gọi agent bấm thử (K13).

## Luật

| Hạng mục lớn | Mục nhỏ có sẵn, đúng thứ tự |
|---|---|
| Vận hành | Báo cáo PH · Học viên / Phụ huynh · Giáo trình · Giáo viên · Tutor · Khác |
| Ý thức & phối hợp | Vi phạm · Phối hợp SOS · Trao đổi với PH · Khác |
| Hồ sơ & lộ trình | Chuyển lớp · Lộ trình · Xét kỳ vọng sau lên FT · Thi thật · Bổ sung hồ sơ · Phân công · Khác |
| Chấm bài | Mock Test · Progress / Final · Checkpoint · Khác |
| Case & phương án | Mô tả Case · Phương án · Kết quả PA · Khác |

- Thứ tự trong một hạng mục lớn luôn là: có sẵn → tự thêm → Khác.
- Không thêm được hạng mục LỚN.
- Học viên / Phụ huynh, Giáo trình, Giáo viên, Tutor là bốn mục khởi đầu trong `task_groups` (có `khoa`): Quản trị ẩn, đổi tên được như hiện nay. Các mục còn lại trong bảng là mục của máy: không đổi tên, không ẩn.
- Tên trên màn chỉ một chữ: "Hạng mục". Bỏ "Loại việc" (nghĩa nhóm việc), "Nhóm", "Tự đặt", "Chính thống". Ô "Loại việc" trong kỳ / dài hạn ở form Sửa công việc là chuyện khác, giữ.
- Việc máy tự sinh không đổi mục. Tên và số đếm của 5 hạng mục lớn (tab Công việc, Tổng quan, chuông) không đổi.

## Dữ liệu: không cột mới, không migrate

- Mục nhỏ của máy = khoá `hang_muc` của việc như hiện nay. Thêm bốn khoá Khác vào `MUC_CV`: `khac-yt`, `khac-hs`, `khac-cham`, `khac-case`. Khác của Vận hành vẫn là `hang_muc` NULL và không nhóm.
- Mục tự thêm = một dòng `task_groups`, `hang_muc` = khoá Khác của hạng mục lớn (Vận hành: NULL). `nhomChoViec` (`mgmttasks.ts:279`) kiểm được nguyên.
- Dòng `task_groups` cũ có `hang_muc` là mục nhỏ (vd `vi-pham`, tạo theo N226): coi là mục tự thêm của hạng mục lớn chứa mục đó, dùng tiếp, không sửa dữ liệu.

## Tốc độ + compute (K18)

`/my-work` của GVCN đang chạm trần 51 câu: KHÔNG thêm câu nào (dòng việc tay đã có `nhomViec` và `hangMuc`). Tab Quản trị: `GET /mgmt-tasks/nhom?dem=1` thêm MỘT câu GROUP BY; không có `dem` thì như cũ. Hộp chọn vẫn một GET khi mở.

## Dễ vấp nhất

1. Việc ở mục tự thêm của Ý thức phải nằm ở tab Ý thức & phối hợp, không rơi về Vận hành (Việc 1).
2. Khoá `giao` biến mất khỏi `MUC_CV`: mọi chỗ so `'giao'` phải đổi, gồm cả nơi treo nút "Hạng mục…" (Việc 1, 3).
3. Chọn mục tự thêm phải gửi CẢ `hangMuc` và `groupId`; gửi thiếu một thì máy chủ báo "không thuộc hạng mục" (Việc 2).
4. Tổng quan, hồ sơ GV, chuông đếm theo hạng mục lớn: tổng số việc trước và sau phải bằng nhau (Việc 1).
5. Hai mục cùng tên "Khác" đứng cạnh nhau ở Lưu trữ (Việc 1).

## Việc 1 · Xếp việc tay vào đúng mục

Tệp: `shared/domain/tongQuan.ts:199–310`, `gopViec.ts:171–180`, `luuTru.ts`, `tongQuanVai.ts:32–39`, `web/src/modules/congViec/DanhSachViec.tsx:180–255`, `vuaXong.ts`.

- `MUC_CV`: bỏ `giao`; thêm bốn khoá Khác, mỗi khoá đứng cuối hạng mục lớn của nó. `MUC_CUA_LOAI.mgmt = 'khac'`. `HANG_MUC_CV` gồm bốn khoá mới, không gồm `khac`.
- `mucCuaViec`: việc có `nhomViec` → `nhom:<id>` (xét trước `hangMuc`). `tabCuaViec` / `nhomCuaViec`: có `nhomViec` thì theo hạng mục lớn của `hangMuc`, không có thì Vận hành.
- Một hàm `thuTuMuc(it)` cho cả `chiaMucTab` và chỗ xếp ở dòng 309: theo `MUC_CV`, mục `nhom:` đứng ngay trước Khác của hạng mục lớn đó, giữa các mục tự thêm theo `thuTu` rồi `id`. Nhãn mục = tên mục (qua `dich`).
- `chiaMucTab` nhận dòng của nhiều hạng mục lớn thì mục Khác ghi "Ý thức & phối hợp · Khác"; chỉ một hạng mục lớn thì ghi "Khác".
- Bỏ `xepViecDuocGiao`: trong mục xếp như mọi mục (`soSanhDongViec`).
- Dòng việc: đang chia theo loại thì thôi in lại tên mục ở dòng; đang chia theo hạn thì giữ tên mục trên dòng.
- Tổng quan (`loaiTq`): việc tay ở Khác hoặc mục tự thêm đếm chung một ô mang tên hạng mục lớn ("2 Vận hành"), không đẻ ô theo từng mục tự thêm.

Phép kiểm (tệp mới `server/src/tests/hangMuc2.tests.ts`, đăng ký ở `run.ts`):

- `HM-1`: bảng Luật ở trên là dữ liệu kiểm: mỗi hạng mục lớn ra đúng danh sách mục, đúng thứ tự, có chèn một mục tự thêm và một mục tự thêm của chi nhánh.
- `HM-2`: việc tay không hạng mục → Vận hành › Khác; có nhóm Giáo trình → mục Giáo trình; `khac-yt` + mục tự thêm → tab Ý thức & phối hợp, mục đó; mục đã ẩn → việc cũ vẫn ở mục đó.
- `HM-3`: cùng một người, tổng dòng mọi mục = số ở tab = số ở Tổng quan = số chuông, trước và sau khi thêm mục.
- `HM-4`: Lưu trữ có việc ở hai mục Khác → hai tiêu đề khác nhau.

## Việc 2 · Hộp chọn hai cột

Tệp: `web/src/modules/worklist/PanelViecNhap.tsx:313–365`, `NhomViec.tsx:14–72`, `MgmtTasksPage.tsx:102–107, 229, 463, 622`.

- `ChipHangMuc`: cột trái 5 hạng mục lớn (thứ tự `NHOM_HM`), mũi "›" ở mục đang chọn; cột phải mục nhỏ của nó, tiêu đề cột = tên hạng mục lớn. Bấm cột trái chỉ đổi cột phải; bấm mục nhỏ mới lưu và đóng. Chip ghi "Vận hành · Giáo trình".
- Mục của một chi nhánh: người thấy nhiều chi nhánh thì ghi thêm tên chi nhánh, chữ mờ.
- Form Sửa công việc dùng CÙNG hộp này; xoá `OHangMuc` và `OLocNhom` (không còn nơi gọi).
- Một hàm `tenNoi(hangMuc, tenNhom)` cho chip, đầu panel việc, lịch sử: luôn "hạng mục lớn · mục nhỏ". Lịch sử: một lần lưu đổi cả hai trường thì hiện một dòng "Đổi hạng mục: A → B".
- Bàn phím như cũ: Esc đóng và trả focus về chip; mọi mục Tab tới được.

Phép kiểm: `HM-5` (tạo và sửa việc ở mục có sẵn, mục tự thêm, Khác của cả 5 hạng mục lớn: lưu đúng `hang_muc` + `group_id`, đọc lại ra đúng chữ); `HM-6` (mục thuộc hạng mục khác, mục đã ẩn, mục của chi nhánh khác → máy chủ từ chối với câu dùng chữ "hạng mục").

## Việc 3 · Nút "Hạng mục…" ở Công việc › Vận hành

Tệp: `NhomViec.tsx:74–210`, `HoTroHocVienTab.tsx:862–864`, `DanhSachViec.tsx:152, 215, 250`.

- Chữ: "Hạng mục…", tiêu đề hộp "Hạng mục của Vận hành", "+ Thêm hạng mục", "Khác" luôn cuối. Quyền giữ nguyên: Head, CX thêm mục của chi nhánh mình.
- Hộp này chỉ liệt kê mục của Vận hành (`hangMuc` null); mục của hạng mục lớn khác sửa ở Quản trị.
- Nút treo bên phải tiêu đề của mục ĐẦU TIÊN đang hiện trong tab; không có mục nào thì giữ chỗ cũ ở cuối.
- Sửa mọi câu máy chủ trong `mgmttasks.ts:205–295` từ "nhóm" sang "hạng mục".

## Việc 4 · Quản trị › Hạng mục

Tệp: mới `web/src/modules/platform/HangMucAdmin.tsx`; `AdminPage.tsx:33–80`; `server/src/platform/nhatKyQuanTri.ts:14, 102`; `NhatKyChung.tsx:16`; `mgmttasks.ts:194–260`; `routes/index.ts:4030`.

- Tab `hang-muc` đứng sau "Hạn mặc định", có trong danh sách tab Quản lý xem.
- Theo khung: trái 5 hạng mục lớn kèm số mục; giữa bảng Tên · Dùng ở · Việc giao tay (đang mở) · nút; phải Nhật ký (`NhatKyMuc`).
- Bấm tên mục tự thêm để đổi ngay tại chỗ (Enter lưu, Esc bỏ) · ▲▼ · Ẩn / Hiện · "+ Thêm hạng mục" mở một dòng gõ ngay trong bảng, chọn "Mọi chi nhánh" hoặc một chi nhánh. Lưu ngay, có Hoàn tác; Hoàn tác của Thêm = Ẩn.
- Mục có sẵn: chữ "Có sẵn", không nút. Mục đã ẩn xuống dưới Khác, chữ mờ, nút "Hiện".
- Quản lý: chỉ xem, không nút (máy chủ chặn bằng quyền sẵn có, không chỉ giấu nút).
- Nhật ký: mục mới `hang-muc` đọc `entity_type = 'task_group'`: "Thêm Tủ sách vào Vận hành", "Ẩn …", "Đổi tên A → B".
- Trạng thái phải có: đang tải, lỗi (thử lại), chưa có mục tự thêm nào, tên trùng, tên trống, người khác vừa sửa.

Phép kiểm: `HM-7` (Quản trị thêm, đổi tên, ẩn, hiện, xếp ở cả 5 hạng mục lớn; Head và GV gọi thẳng đường ghi cho mục dùng chung → 403); `HM-8` (▲▼ chỉ đổi chỗ trong cùng hạng mục lớn và cùng phạm vi); `HM-9` (Nhật ký `hang-muc` có đủ bốn loại dòng, tab khác không lẫn); `HM-10` (`?dem=1` thêm đúng một câu, số khớp danh sách việc đang mở).

## Xong là gì

- Mọi phép `HM-…` đạt. Phép kiểm cũ trái luật mới: giữ mã, sửa ca, ghi lý do N427 (`prCvM1` V1, `prCvChung` CVC-6 và CVC-7, `prHangMuc` VH1b-2, phép nào gọi `xepViecDuocGiao`).
- Chữ EN mới ở `shared/i18n/en/hangMuc.ts`. Trang "?" của Quản trị và Công việc: sửa chữ "nhóm" thành "hạng mục" nếu có nhắc.
- Ảnh cả màn 1440 (thêm 1280 cho tab Quản trị), sáng + tối: hộp chọn 5 hạng mục lớn, Quản trị đủ trạng thái, Công việc › Vận hành và Ý thức, Lưu trữ, Tổng quan.
- `kiem.mjs --tu 1280 --bo 63,19`; `npm run check` đầy đủ sau khi gộp main, EXIT 0 và mọi kiem-*.
- Mô tả PR: bảng truy vết khung → thành phần → ảnh, bảng thao tác TRƯỚC → SAU, bảng K19, số đo tốc độ, "Để bấm thử cuối", chú thích `ponytail:`. `ban-giao-hang-muc.md` + `khop-khac.md` cùng thư mục. PR nháp, không tự gộp, ảnh không commit.
