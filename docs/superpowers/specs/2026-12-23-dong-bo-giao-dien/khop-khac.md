# Giao diện mới · khớp / khác

Mockup: `thiet-ke/v57/ho-so-hv.html` (Hồ sơ HV), `thiet-ke/v60/dong-bo.html` (toàn web, thêm khi làm Bước 4). Ảnh ở `docs/anh/` hoặc thư mục tạm, không commit.

## A. Hồ sơ HV

### Truy vết khung → thành phần

| Khung mockup | Thành phần | Kết quả |
|---|---|---|
| Đầu trang, ‹ n/N ›, + Ghi tiến độ, + Task, ⋯ | `StudentDetailPage.tsx` | KHỚP |
| Hàng lộ trình | `hoSo/HangLoTrinh.tsx` | KHỚP |
| Thông tin chung | `DauHoSo.tsx` `DongThongTin` | KHỚP, trừ GVCN của lớp cũ (dưới) |
| Overall, Kỳ vọng, Thiếu nhiều nhất | `hoSo/DuongToiTarget.tsx` | KHỚP |
| Đường tới Target / mức đạt | `hoSo/DuongToiTarget.tsx` | KHỚP |
| Cần chú ý | `hoSo/CanChuY.tsx` | KHÁC biểu tượng (chủ SP chọn) |
| Nhận xét cuối (lộ trình cũ, HV đã kết thúc) | `hoSo/NhanXetCuoi.tsx` | KHỚP ở lớp thường; Fast Track không có |
| Điểm từng kỹ năng: Biểu đồ, Bảng, dòng đang đọc | `hoSo/DiemKyNang.tsx`, `BieuDoHaiDuong.tsx`, `oDiem.tsx` | KHỚP |
| Case | `CotCaseHv.tsx` | KHỚP |
| Tiến độ trên lớp | `TienDoTrenLop.tsx` | KHỚP |
| Hành trình | `hoSo/BangHanhTrinh.tsx` | KHỚP |
| Khung thi thật | `hoSo/KhungThiThat.tsx` | KHỚP, giữ thêm phần cũ (dưới) |
| Liên hệ | `hoSo/NutLienHe.tsx` | KHÁC nhãn (dưới) |
| Không vẽ trong mockup | Kết quả Final Test (`KetLuanKhoa.tsx`), bảng Kết quả Test của lớp thường, dải Sắp chuyển / Đã chuyển | GIỮ, đưa về cùng khung thẻ |

### Khác mockup

| Chỗ | Mockup | Web | Vì sao |
|---|---|---|---|
| Biểu tượng Cần chú ý | phao, tam giác, cờ | bộ của Công việc | chủ SP 23/12 |
| Liên hệ | có dòng Phụ huynh, "Báo PH gần nhất" | không có dòng Phụ huynh; "Trao đổi với PH" | chủ SP: chỉ thông tin HV; tên việc đang dùng trong app |
| Nhãn khi xem lộ trình cũ | "Đã xong" ở dòng thông tin | "Lộ trình cũ" cạnh tên HV, bỏ "Đã xong" | N401 ⑨, một nhãn |
| Lớp đã học | không có | phần gập ở cuối Hành trình | giữ thao tác cũ |
| "Chưa liên hệ được" | có | bỏ | N100 |
| Nhận xét cuối ở Fast Track | có ô | không có | chưa có chỗ lưu riêng cho lộ trình Fast Track |
| GVCN ở lộ trình cũ | có | không có | máy chủ chưa gửi GVCN của lớp cũ (chuyển PTA) |
| Case của lộ trình khác | – | lộ trình cũ chỉ hiện Case của chính nó; lộ trình hiện tại vẫn hiện Case còn mở mang từ lộ trình trước | đúng mockup `viecCua`; không để sót Case đang mở |
| Cỡ số trong khung thi thật | 24 / 28 / 36 | 26 | một cỡ cho mọi ô |
| Chọn môn học tiếp | bốn nút | năm nút (Writing 1, Writing 2 riêng) | đúng năm kỹ năng của app |

### Thao tác TRƯỚC → SAU

| Thao tác | TRƯỚC | SAU |
|---|---|---|
| Xem lộ trình cũ | khối "Các lộ trình", bấm dòng | hàng lộ trình ở đầu trang; "Về lộ trình hiện tại" ở hàng thông tin |
| Xem điểm Mock Test | bảng Mock Test riêng | Bảng trong Điểm từng kỹ năng và tab Hành trình; bấm số vẫn mở hộp chấm |
| Lượt cũ chỉ có một điểm Writing | W ở cả hai ô | giữ |
| Nhập / sửa điểm thi thật, Bước tiếp | ngăn bên phải | khung ngay trong trang. KET / PET và lớp thường vẫn dùng ngăn cũ |
| Lịch sử, Tuần dạy, Ghi chú, Ghi nhận theo tuần, Tạo việc, gia hạn, Huỷ hẹn, Quay lại học | có | giữ, trong khung thi thật |
| Hoàn tác Học tiếp có đổi lớp | có | giữ (chỉ khi chưa tải lại trang, như ghi ở "Chuyển PTA" 8) |
| Viết / sửa nhận xét cuối | cuối trang | cạnh Overall |
| Đổi ngày chuyển lớp | phải huỷ rồi quyết lại | nút Đổi ngày ở dải Sắp chuyển (N391) |
| Đạt / Không đạt kỳ vọng Final Test | có | giữ, đúng lộ trình có bài đó |
| Case | mở sẵn | gập, bấm để mở |
| Ý thức trong Hành trình | từng lần vi phạm | gom theo lần xử lý |
| Chọn giai đoạn, trục tuần, xem gọn | có | bỏ (hàng lộ trình thay) |
| Gọi SĐT | bấm để gọi | bấm để chép |
| Hàng TVV trong Liên hệ | có | bỏ (đã có ở thông tin chung) |
| Tuần gốc của Mock Test bị dời | có | bỏ (N383) |
| Tab Ý thức & Phối hợp: lọc nhóm, "n lần", bung Tuyến, Khôi phục, thu hồi, Sửa / Rút tình hình, mức SOS, Hỏi tình hình | có | giữ; tình hình đang mở và lịch sử gộp một thẻ |

Chữ đổi: "Lộ trình & lớp" → "Hành trình"; "Thôi" → "Huỷ thay đổi"; "Người làm" → "Người thực hiện".

### Máy kiểm

`kiem.mjs --tu 1280 --bo 63,19` trên sáu tệp phần 8: 4 "phải sửa", đều báo nhầm: viền bàn phím (26a × 3) khai chung ở `index.css`; `CanChuY.tsx:74` là lớp bọc chặn bấm lan, nút thật ở trong.

## B. Đồng bộ toàn web (Bước 4)

### Số đo trước → sau

Đo 8 vai (gv, gvcn, head, tvv, cx, dp, gdcn, qt) bằng `cong-cu/do.mjs`, 1440. Chưa đo `ltvv`, `vp`.

| Đo | TRƯỚC | SAU |
|---|---|---|
| Bo góc nút | 4 · 6 · 6,4 · 8 · tròn | 4 · 8 · tròn (nút chữ không bo) |
| Chiều cao nút | 26,3 · 28,2 · 28,8 · 29,5 · 30 · 32 · 36 · 37,4 | 28 · 32 · 36; lẻ còn tên GV ở Phân công (21) và tiêu đề sắp xếp ở Phân tích (20,9 / 21,8), vốn là chữ bấm được |
| Panel việc, 6 vai | – | 0 khác, trừ `bao-ph` (tvv) và `meeting_ket_qua` (cx) do đề xuất 2, 3 |
| js chính | 478,58 KB | 482,30 KB (+0,8 %) |
| css | 399,96 KB (gzip 70,58) | 438,38 KB (gzip 77,78), **+9,6 %, vượt trần 3 %** |

Phần css tăng là lớp `.hs-` của Hồ sơ HV mới (khoảng 40 KB); chỗ khác cộng lại giảm. Không tách tệp vì dễ đổi thứ tự ghi đè.

### Truy vết

| Mẫu v60 | Chỗ dùng | Kết quả |
|---|---|---|
| Bo góc, nút, rê chuột, viền bàn phím, hộp cạnh nút, dòng đang mở, đầu bảng, dải số | `web/src/index.css`, mọi màn | KHỚP |
| Hộp cạnh nút | Gia hạn, S Ex, Thêm / Sửa tutor, Xuất số buổi | KHỚP |
| Panel | Gộp tên gõ tay | KHỚP |
| Ô chi nhánh, nơi dạy, đợt test một dáng | HV & Lớp, Tutor, Test | KHỚP |
| Ô chưa có điểm ghi "–" | lịch Test, cả ô nhập được lẫn ô chỉ xem, cột W | KHỚP; sau đó chủ SP 24/12 đổi thành ô trống (N410) |
| Đề xuất 2: điểm thành từng ô | panel việc | KHỚP |
| Đề xuất 3: nhận xét GV hai cột | panel việc | KHỚP |

### Khác mockup hoặc tự chọn

| Chỗ | Web | Vì sao |
|---|---|---|
| Mọi `[data-pn]`, kể cả panel form lớp / HV | giữ hình cũ | chủ SP: panel giữ nguyên; hộp mở từ panel theo kiểu mới |
| Đề xuất 2 | chỉ áp khi dòng đúng mẫu máy ghi | người đã sửa chữ, hoặc bản dịch, thì giữ nguyên chữ |
| "đạt kỳ vọng" trong ô điểm | "Đạt" | chật ô |
| Ô trống trong panel | để trống như cũ | panel giữ nguyên |
| Kế hoạch Test | không thêm "2/4" | không thuộc việc hình |
| Vạch trái đầu nhóm bảng quyền | giữ | đánh dấu nhóm, không phải dòng đang chọn |
| Tutor, danh bạ trống | hai cặp nút "Tải danh sách / Thêm tutor" | theo mockup |

### Thao tác TRƯỚC → SAU

| Thao tác | TRƯỚC | SAU |
|---|---|---|
| Gia hạn, S Ex, Thêm / Sửa tutor, Xuất số buổi | hộp giữa màn | hộp cạnh nút |
| Gộp tên gõ tay | hộp giữa màn | panel 720 |
| Chọn chi nhánh ở HV & Lớp | ô gõ để tìm | menu chọn, **bỏ gõ tìm** |
| Còn lại | – | giữ |

### Phép kiểm đã nới

`prFormPaGon` FPG-4 (tên lớp bo góc) · `prSang` S3 (biến bo góc không phải màu) · `suaLoiNong` N1 (7) (Gộp tên không có ô bắt buộc).

### Máy kiểm

`kiem.mjs` trên hai tệp của 4.3: 4 "phải sửa", đều báo nhầm hoặc có từ trước (viền bàn phím khai ở `index.css`; dấu `⚠` và chỗ bấm có sẵn).

## C. Kéo main 24/12

| Màn | Sau khi kéo |
|---|---|
| Hồ sơ HV, Cần chú ý và khung thi thật | hạn có giờ (N394), cùng dòng với ngày |
| Hồ sơ HV, khung thi thật | nút Đổi mở lại đủ ô sau Học tiếp; ô không gõ giữ số đang hiện |
| Ý thức HV, Ý thức lớp, Phối hợp SOS | thao tác mới của main (Chỉ ghi nhận, Xử lý, đưa vào lần đang có, Hoàn tác), hình của nhánh |
| Hộp chuông, tin góc màn (Đợt 23) | bo góc 12 theo `DESIGN.md`, mockup v64 vẽ 14 |
| Hồ sơ HV, nút Ghi chú (N412, mockup v66; thay dòng Ghi chú của N407 ⑤) | cạnh Liên hệ, trống thì "+ Ghi chú". Bấm mở hộp gõ được ngay; Lưu xong hộp còn mở, có Hoàn tác; chữ chưa lưu thì bấm ngoài hay Esc không đóng. Chỉ TVV, Lead TVV ở chi nhánh của HV thấy và sửa; máy chủ không gửi Ghi chú cho vai khác, cả trong Lịch sử |
| Dòng vi phạm đang mở (N412): Trao đổi với PH, Xử lý vi phạm, Sửa vi phạm | mô tả ngay dưới tên lỗi, cùng mép trái, bỏ nhãn "Mô tả" và hàng ngày · người lặp lại; giờ ghi hiện khi rê vào ngày |
| Panel việc SOS, bảng điểm (chủ SP 24/12: "phần ovr cần rõ hơn là thiếu bao nhiêu điểm so với kỳ vọng lúc đó") | ô Overall ghi điểm, số thiếu và "Kỳ vọng x" của chính lượt thi; số lấy từ bước "Máy báo SOS" của Tuyến đã tải, không thêm request, không sửa máy chủ. Chữ Mô tả ghi điểm khác điểm của lượt thì không ghi phần thiếu |
| Khối đầu panel việc (N413, chủ SP 24/12) | hàng 1 Phụ trách · Hạn · Khẩn cấp, hàng 2 Theo dõi cả bề ngang, bốn người rồi "+n". Áp cho mọi khối có Theo dõi, kể cả Case và việc chấm; đề nghị hạn ở hàng cuối. Panel hẹp dưới 640 vẫn hai người; việc nháp "+ Giao việc" giữ cách xếp v39 |
| Lịch sử vi phạm, dòng đã xoá (Đợt 25a, N406 ②) | dòng mẫu mới: ngày · tên nhạt · "Đã xoá dd/mm/yy" + Khôi phục · người xoá; đứng theo ngày, không tính vào "n lần". Máy chủ không gửi mô tả nên không có dòng mô tả |
| Lịch sử Case, kết quả đang chờ Head duyệt xoá (Đợt 25a, N408 ②) | dải "Chờ Head duyệt xoá kết quả" xuống hàng riêng; trước đó ép chữ bên cạnh thành cột hẹp và đè lên |
| Chờ duyệt, cột "ngày gửi + lý do" | cột HV · việc · ngày gửi · người gửi chia 6 · 6 · 6 · 4 (trước 8 · 6 · 4 · 4): lý do còn hai dòng chữ ở 1440 và 1280; hạn và hai nút không xê dịch; danh sách Đã xử lý không dòng nào cao lên |
| Khối Lịch sử của Case (N421) | mockup `thiet-ke/v67/lich-su-case.html` ①, chủ SP chọn 24/12 "Gom theo phương án". Trước → sau: danh sách phẳng, mỗi lần ghi 6–8 dòng → tên PA + mô tả một dòng, mỗi kỳ một dòng, mốc ngang tầng tên PA. GIỮ: Rút lại, Xoá kết quả (cả khi chờ Head, N420), Sửa, Dịch, Sửa xem lại, link bài, chip SOS, người dạy, còn tồn, ghi chú quyết định, điểm tự chấm, từng buổi tutor. BỎ: chữ "Giữ nguyên", nhận xét từng buổi khi trùng nhận xét chung, tên tutor khi trùng tên người ghi. "Kết quả đã ghi" của PA Tutor dùng cùng kiểu dòng, lần gần nhất mở sẵn |
| Lịch sử vi phạm bấm ra tuyến (N423) | Hồ sơ HV, dòng đã xử lý: trước chỉ chữ vi phạm và bậc mở được → nay bấm đâu trên dòng cũng mở lần xử lý có Tuyến, gồm tên người và rê chuột sáng cả dòng. Hồ sơ lớp: ô Vi phạm từ chữ trơn → nút mở lần xử lý. Cả hai nơi (chủ SP 24/12): bậc là badge bấm được, cột Vi phạm không gạch dưới, rê chuột thì đổi màu chữ; hồ sơ lớp bỏ ngày cạnh bậc vì trùng cột Ngày. GIỮ: nút Khôi phục và bôi chữ để chép không mở; vi phạm lẻ vẫn mở hộp chi tiết |
| Mã lớp và tên HV ở Công việc (N415) | Trước cùng độ đậm 600 → nay mã lớp chữ thường màu phụ, tên HV đậm 700 (trong nhóm xổ ra 600). HV của tôi: dòng lớp nền xanh nhạt, tên HV thụt 12 px. Lưu trữ giữ mã lớp đậm đầu nhóm (N366). Không đổi thao tác. |
| Dòng "n HV" xổ ra (N409, chủ SP 24/12) | Trước tên từng HV thụt 16 px → nay thẳng hàng ngay dưới "n HV", mọi bề ngang (việc con SOS có gạch nối vẫn thụt). Bậc vi phạm cả nhóm giống nhau: chỉ ghi ở dòng "n HV", dòng từng HV không lặp, nên tên HV không bị cắt; bậc khác nhau vẫn ở dòng từng HV. Bậc chưa chốt ở dòng "n HV" viền đứt như dòng một HV (trước vẽ nền vàng như bậc đang có). Không đổi cách gộp, không đổi thao tác. |
| Tên trang Công việc không bị cắt | Lỗi có sẵn trên main (đo 24/12: 1280, GV nhiều chi nhánh, không mở panel, cột 603 px: "Công việc" thiếu 59 px, còn "C…"). Nay cột ≤ 684 px mà có số việc hoặc tiêu đề là tên người thì ô chi nhánh xuống hàng hai; hụt nữa thì hai nút tự xuống hàng, tên trang không co. 1366, 1440 không mở panel vẫn một hàng; người không có ô chi nhánh không đổi. Không đổi thao tác. |
| Cột mục: tên không dính số | Lỗi có sẵn trên main (Quản trị xem Tất cả: "Case & phương án" đè lên 1790, chồng 2 px). Nay mục có số từ bốn chữ số thì tên dài xuống dòng như lúc mở panel; bề rộng cột và các mục khác không đổi. |
| Đầu trang Công việc khi mở panel (Đợt 25c gộp với nhánh) | tên trang luôn đủ chữ, cột mục mở hay thu, từ 1280. Không đủ chỗ thì ô chi nhánh xuống hàng hai; người không có ô chi nhánh giữ một hàng |
| Công việc mỗi HV một dòng, hộp báo giao việc, Cuối khoá có Hoàn tác | của main; góc bo và khung chờ về hệ chung |

**BỎ có chủ ý:** hộp xác nhận PA hàng loạt (`LoXacNhan`, main đã bỏ ở Đợt 16b), css `.chv-day-*`, `.lo-kn`, dòng hạn trong `DauHoSo` cũ (đã có ở Cần chú ý). Mọi thao tác khác giữ.

**Phép kiểm đã nới:** `prNenTypoMau` K-CHU-1 cho mô tả vi phạm (`.vp-mo`) cỡ 15 theo mockup v66.

### Máy kiểm sau khi kéo main (24/12)

`kiem.mjs` trên mọi tệp web của nhánh: 116 "phải sửa" (42 mục của N412 nằm trong đó). Chạy cùng lệnh trên bản chính: 126. So từng chỗ: 108 có sẵn ở bản chính, 8 của nhánh.

**8 mục của nhánh**

| Chỗ | Kết quả |
|---|---|
| Nút lùi / tới ở Hồ sơ HV lúc bị khoá (`.hs-lui`) | sửa: con trỏ thành dấu cấm như nút khác |
| Hai hình ở `BieuTuong.tsx` | báo nhầm: hàm `khung()` đã khai `aria-hidden` |
| Ô điểm Hồ sơ HV (`.hs-tk-o`) | báo nhầm: viền bàn phím chung ở `:focus-visible` vẫn có |
| `.hs-g-chuyen` viền 9 px | báo nhầm: hình tam giác vẽ bằng viền |
| `CanChuY`, `DongViPham`, `DongYtHv` chỗ bấm không phải nút | báo nhầm: thẻ bọc chặn sự kiện; ngày bấm được là phụ, tên lỗi cạnh đó là nút thật; dòng đã có `role`, `tabIndex`, Enter và Space |

**108 mục có sẵn, theo nhóm (giữ)**

| Nhóm | Số | Lý do |
|---|---|---|
| Dấu ⚠, ↔, ☑, 🔒 trong chữ | 35 | cách ghi chung cả app, luôn có chữ đi kèm |
| Sọc trái 2–3 px | 18 | đánh dấu dòng đang chọn, đang mở, lời trích |
| Hình thiếu `aria-hidden` | 15 | báo nhầm, như trên |
| Mất viền focus trên cùng dòng | 14 | hộp chỉ nhận focus bằng code (`tabIndex={-1}`) |
| Khoá chỉ bằng độ mờ, focus chỉ bằng viền | 12 | nút có `disabled` thật; viền bàn phím chung hoặc vòng sáng ở luật khác |
| Chỗ bấm không phải nút | 6 | nền mờ đóng hộp, dòng có nút thật bên trong, ô đã có Enter và Space |
| `overflow-x`, `100vw` | 4 | khoá cuộn khi panel mở; hộp nổi đã trừ lề |
| Lẻ: `left` ở công tắc, hai `sticky`, giãn chữ, phông biểu tượng | 4 | công tắc 16 px; các `sticky` ở màn khác nhau; phông chỉ cho ký hiệu |
