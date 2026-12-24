# Đợt 25d · Công việc: chung dòng "n HV", làm riêng từng HV

Mục tiêu: cùng lớp, cùng loại việc thì danh sách Công việc có một dòng "n HV". Bấm dòng thì xổ ra tên từng HV ngay tại chỗ, bấm HV nào mở việc của HV đó.

Trạng thái: chủ SP ĐÃ DUYỆT cách làm (N409, 24/12 "đúng rồi nhé, như bạn đề xuất, viết plan đi"). Đã mở phiên cloud 24/12 sau khi 25c vào main (`5feed20a8`), vì cùng sửa `DanhSachViec.tsx` và `HoTroHocVienTab.tsx`.

- Phiên: `dot-25d`, cloud, Opus 5.6 · high. Phương án B: Sonnet 5.6 · high. Nhánh `claude/dot-25d-chung-dong` từ main.
- Skill: `karpathy-guidelines`, `ponytail` (lite), `thiet-ke` loại A. Không cần mockup (K10): mẫu dòng xổ (`DongA`, `DongCon`, `.cvA-con`) đang có. Không gọi agent bấm thử.
- Đọc trước: N374, N409, N403 trong `plan.md`; Luật chung ở `ke-hoach.md` cùng thư mục.

## Hiện nay sai, cần đúng

| | Hiện nay | Cần đúng |
|---|---|---|
| Danh sách | Lớp có 7 HV cần trao đổi với PH về vi phạm: 7 dòng cùng mã lớp, cùng tên việc | Một dòng: mã lớp · 7 HV · Trao đổi với PH · Vi phạm · hạn sớm nhất |
| Bấm dòng | Mở panel | Xổ tên 7 HV ngay dưới dòng, không mở panel. Bấm lần nữa thì gập |
| Bấm một HV | (không có) | Mở đúng panel một HV như hôm nay, lưu riêng |

Đo trên bản chép 24/12 (74 người có việc, "Của tôi"): 1.622 dòng còn 1.441. Bốn người giảm nhiều nhất: 63 → 35, 47 → 27, 34 → 18, 29 → 18. Nhóm lớn nhất 8 HV.

## Luật chung dòng

Chung dòng khi giống nhau cả sáu điều: lớp · loại việc (`group`) · lý do · người phụ trách · khoảng hạn · có hay không "Khẩn".

- **Lý do:** `loaiBaoPh` (Vi phạm, SOS, Test, Tình hình học tập, Meeting…) cộng `ten`. Việc Meeting (`meeting_xep_lich`, `meeting_ket_qua`) không có `loaiBaoPh`: `phu` bắt đầu bằng "MT" là SOS, còn lại là vi phạm. Khác MT hay khác bậc trong cùng lý do vẫn chung dòng, phần khác nhau ghi ở dòng từng HV.
- **Khoảng hạn:** đúng mục đang chia ở "Mọi việc" (Quá hạn, Hôm nay, Tuần này…). Trong tab theo loại việc không có mục hạn, vẫn dùng đúng khoảng đó làm khoá. Dùng lại hàm chia của `chiaMucHan`, không viết hàm thứ hai.
- **Đứng riêng như hôm nay:** Case và Nhập điểm (đã có cách gộp riêng, N332), Chuyển lớp, việc chính SOS đã lồng sẵn việc con (`sos_cha:`), việc giao tay (`mgmt`), việc không gắn một HV hoặc không gắn lớp, dòng đã có `con`.
- Loại việc mới thêm sau này mặc định được chung dòng.
- Còn một việc thì là dòng thường. Một HV có hai việc trong nhóm: "1 HV · 2 việc", theo chữ `gopViecTheoLop` đang dùng.

**Không đổi:** cách sinh và đóng việc, quyền, hạn, chuông, thư nhắc, khoá việc, `/my-work`, mọi con số (tab, đầu mục, badge, chuông: "3 HV" vẫn là 3 việc). Không ô hay nút nào làm cho nhiều HV một lần. `gopDuoc`, `khoaGopCua` để nguyên, chỉ sửa chú thích "mỗi HV một dòng".

## Việc 1 · Hàm gộp để hiện

`shared/domain/gopViec.ts`: thêm `gopDeHien(items, nhan, homNay)`, nhận các dòng ĐÃ xếp thứ tự của một mục, trả về cùng danh sách với dòng nhóm đứng ở chỗ việc đầu tiên của nhóm.

- Tách phần dựng dòng của `gopViecTheoLop` thành hàm riêng rồi dùng cho cả hai, không chép.
- Dòng nhóm có `key` bắt đầu `hien:` cộng sáu điều ở trên, và `gopHien: true`. `con` giữ nguyên thứ tự đang xếp.

Phép kiểm (`server/src/tests/prDot25d.tests.ts`, viết trước, thấy đỏ):
- Bảng: từng loại việc, hai HV cùng cả sáu điều thì chung; đổi từng điều một thì tách.
- Mọi việc đi vào có mặt đúng một lần ở đầu ra; `demDongViec` và `donViDem` trước và sau bằng nhau trên seed, cho mọi vai.
- Case, Nhập điểm, Chuyển lớp, `sos_cha:`, `mgmt`: dòng ra giống hệt dòng vào.

## Việc 2 · Gắn vào danh sách

`web/src/modules/congViec/HoTroHocVienTab.tsx`, `lamTaiCho.ts`.

- Gộp ở cuối `mucTheoTab`, sau khi đã xếp thứ tự (cả hai chỗ trả về). Số đếm (`demMuc`, `badgeTab`) vẫn tính từ việc chưa gộp.
- `moCaDong` trả `false` cho dòng `gopHien`. Không sửa thì nhóm Trao đổi với PH mở nhầm panel nhiều HV của Chuyển lớp.
- "Việc tiếp ›" (`thuTu` đã trải `con`): đi hết từng HV trong nhóm rồi mới sang dòng sau. Giữ đúng cách của c6.
- Việc vừa xong đứng lại trong nhóm, ở cuối nhóm, nền xanh như nay; số ở dòng nhóm chỉ đếm HV chưa xong. Cả nhóm xong thì thành các dòng xong bình thường ở cuối mục. Danh sách không nhảy.
- Ô tìm, lọc lớp: gộp sau khi lọc, nên "n HV" là số HV khớp; đang tìm thì nhóm xổ sẵn.

Phép kiểm: thứ tự "Việc tiếp" qua nhóm 3 HV rồi sang dòng sau; xong HV giữa thì HV đó ở cuối nhóm, số còn 2; xong cả ba thì không còn dòng nhóm.

## Việc 3 · Dòng nhóm trên màn

`web/src/modules/congViec/DanhSachViec.tsx`.

- Ô Việc của dòng nhóm chỉ ghi phần mọi HV đều giống (tên việc, lý do); MT, bậc, số vi phạm khác nhau thì ghi ở dòng từng HV. Sửa chỗ `chiTiet` đang coi mọi dòng `bao_ph_yt` gộp là Chuyển lớp.
- Hạn = hạn sớm nhất, màu theo việc gấp nhất. Cột Phụ trách giữ tên người đó.
- Mở việc từ chuông, từ địa chỉ `?viec=`, từ "Việc tiếp": nhóm chứa việc đó tự xổ, dòng HV đang mở được tô. Người dùng gập lại thì để yên tới khi đổi việc.
- Đổi tab, đóng panel, lưu một việc: nhóm đang xổ vẫn xổ. Tải lại trang thì gập, trừ nhóm có việc đang mở.
- "Xem thêm" đếm một nhóm là một dòng.
- Bàn phím: nút tên dòng nhóm có `aria-expanded`, Enter để xổ, Tab vào từng HV.

## Không làm

- Việc đã xong (lọc Đã hoàn thành, mục đã xong ở "Tất cả"), Đang theo dõi, Lưu trữ, danh sách việc ở hồ sơ lớp và hồ sơ HV: giữ từng dòng.
- Khung Nhắc việc và thư nhắc: không đổi.

## Kiểm và nộp

- Tốc độ + compute: 0 request, 0 câu SQL thêm. Gộp một lượt qua danh sách; đo thời gian vẽ "Tất cả" của Quản trị trước và sau, không chậm hơn.
- Bảng U và mã câu [M] theo K19: Công việc, chuông (link), quyền (người ngoài phạm vi vẫn 403).
- Sửa các script đọc dòng Công việc: `scripts/bam-thu-cong-viec.mjs`, `scripts/do-khung.mjs`, `scripts/kiem-khuon-panel.mjs`.
- `kiem.mjs --tu 1280 --bo 63,19` trên tệp vừa sửa.
- `npm run check` đầy đủ trên cloud sau khi kéo main, EXIT 0.
- Ảnh trước và sau, cả màn 1440, thêm 1280, sáng và tối, dữ liệu seed: TVV, GVCN, Head "Tất cả"; nhóm gập, nhóm xổ có HV đang mở, nhóm có HV vừa xong, đang tìm.
- PTA chạy thử trên bản chép thật ở máy: số việc mỗi người trước = sau, số dòng khớp phép đo trên.
- Bàn giao `ban-giao-dot-25d.md`, có "Để bấm thử cuối". Một PR, chờ chủ SP duyệt ảnh.
