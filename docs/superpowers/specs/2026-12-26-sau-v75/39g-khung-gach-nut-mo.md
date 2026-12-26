# 39g · Khung hay gạch chân, nút mở rộng nổi lên (N506)

Chủ SP giao PTA tự quyết, không vẽ lại khung. Phần này THAY luật trỏ chuột ở `lan-6.md` mục 3, `lan-7.md` mục 2 và khối CSS cuối `thiet-ke/v75/khung.css`. Luật đứng: `DESIGN.md` T6, T7. Opus 5.6 · high (B: Sonnet 5.6 · xhigh). Không migrate, không đổi quyền, không đổi máy chủ.

**Xong là:** nhìn một chỗ bấm là biết bấm vào thì đi trang khác hay mở ngay tại chỗ; nút mở rộng nhìn như một nút nổi, giống nhau mọi màn.

## 1 · Luật T6: đi trang khác thì gạch chân, làm tại chỗ thì khung

| Chỗ bấm | Đứng yên | Trỏ chuột |
|---|---|---|
| **Sang trang khác:** tên HV, tên lớp, tên GV, "Xem tất cả ›", "Cả lớp ›" | chữ thường, không gạch | gạch chân 1 px liền, cách chữ 3 px, chữ màu nhấn; không khung, không nền |
| **Mở hoặc sửa tại chỗ:** con số đếm, điểm, "MT 3", hạn, người phụ trách, người viết báo cáo, ô chữ bấm là gõ | chữ, không gạch; điểm và số đếm đậm 600, màu nhấn | khung bo 6 px: viền 1 px màu nhấn nhạt, nền `--accent-soft`; không gạch chân; khung không đẩy chữ xê dịch |
| **Cả dòng bấm được**, mục menu, tab | như nay | dòng đổi nền. Chữ trong dòng không thêm gì, trừ tên đi trang khác theo hàng đầu bảng |
| **Nút thật, chip, ô nhập, ô chọn** | như nay | như nay |

- Không gạch chân nào lúc đứng yên, không gạch chấm: gồm `.dai-cs .so-bam`, `.so-lang`, `.hs-tu`, `.lt-gt-nut`, `.lt-ghi`, `.bc-nguoi`. Số nằm giữa câu nhận ra bằng màu nhấn và chữ 600.
- Một chỗ vừa là tên vừa mở panel tại chỗ (tên HV ở Công việc mở khung việc) thì theo việc nó làm: khung.
- Viền khi dùng bàn phím giữ như nay. Điện thoại không có trỏ: không đổi.

## 2 · Luật T7: nút mở rộng

Mọi mũi tên mở ra nội dung ngay bên dưới (hàng lớp, tháng, kỹ năng, đợt cũ, "SOS cũ · n", "Lớp đã học", khối gập) dùng MỘT thành phần ở `ui/HangNhom.tsx`.

- Ô vuông 26 px, bo 7 px, mũi tên nét 1.8 cỡ 14 px, màu `--text`. Hàng thấp dưới 36 px dùng cỡ 22 px.
- Hơi 3D (chủ SP 26/12, xem ảnh bản đầu: "để màu nó cùng với hàng luôn k cần nổi cộm lên vậy đâu, có khung rồi làm nó trông kiểu hơi 3d một tí là được rồi"): nền cùng màu hàng, viền `--nut-noi-vien`, một vệt sáng mảnh ở mép trên, mép dưới dày 2 px. Không nền xám pha từ màu chữ (T2).
- Trỏ: viền màu nhấn, bóng rộng hơn một chút. Bấm xuống: hết bóng. Đang mở: mũi tên quay xuống, viền màu nhấn nhạt, nền vẫn cùng màu hàng.
- Hàng mà cả hàng là nút: vẽ cùng dáng ở `<span aria-hidden>`, trỏ đâu trên hàng thì nút cũng sáng lên. Không lồng nút trong nút.
- Vùng bấm không nhỏ hơn hiện nay. `prefers-reduced-motion`: không xoay.
- KHÔNG áp cho: mũi tên của ô chọn, menu, bộ lọc xổ xuống; ‹ › sang HV hoặc lượt trước, sau; "›" cuối chữ dẫn sang trang.

## 3 · Tệp

| Tệp | Việc |
|---|---|
| `web/src/index.css` | luật T6, T7 đặt một chỗ, ngoài `@layer`, có tên khối; gỡ các luật gạch chân cũ (khoảng 35 dòng có `underline`) |
| `web/src/ui/HangNhom.tsx` | `MuiTenMo` (nút) và `MuiChev` dạng nổi (`noi`) cho hàng tự là nút |
| `cases/SkillBoard.tsx` `MuiTen`, `yThuc/NhanViPham.tsx` `MuiTenGap`, `fasttrack/MockDetailPage.tsx` `MuiMoDong`, `students/IntakePanel.tsx` `MuiTen` | gọi thành phần chung, bỏ bản riêng |
| 88 chỗ `hover:underline` trong `web/src/**/*.tsx` | chỗ đi trang khác: bỏ lớp riêng, để luật chung lo; chỗ tại chỗ: đổi sang lớp khung |

**Chạy cùng 39a-1, 39b-1:** KHÔNG sửa `web/src/modules/congViec/**`, `classes/ClassOverviewPage.tsx`, `classes/ThanhViecLop.tsx`, `yThuc/ClassYThucCard.tsx`, `students/DanhSachHvLop.tsx`, `cases/{CapNhatTuan,CasePanel,FormPa,TaiCho,QuickReport}.tsx`, `fasttrack/HopNhapDiemHop.tsx`, `yThuc/CaseSosControls.tsx`, `duyet/TheYeuCau.tsx`, `fasttrack/NhanXet.tsx`. Ở các tệp đó chỉ tác động qua CSS chung (`.mui-pa` thành dáng T7, `hover:underline` bị luật chung đè). Chỗ nào CSS không với tới thì ghi vào bàn giao, 39a-2 và 39b-2 sửa nốt. `MockDetailPage.tsx` 39b-1 cũng đụng: chỉ sửa đúng hàm `MuiMoDong`.

## 4 · Phép kiểm

- `kiem-*` hoặc phép đọc mã (theo mẫu các phép đọc CSS đang có): không còn `text-decoration: underline` lúc đứng yên; không còn `MuiTen` riêng ngoài `ui/HangNhom.tsx`.
- Phép kiểm cũ canh "số gạch chân" (SO-GON, DESIGN G6) đổi theo T6, ghi rõ phép nào đổi.
- Tự đo bằng trình duyệt ở 1440 và 1280, tối trước rồi sáng, cho Danh sách, Hồ sơ Lớp (bốn cách xem), Hồ sơ HV, Công việc, Test, Phân tích, Tổng quan, Quản trị: chữ không xê dịch khi trỏ, khung không bị cắt ở mép ô, nút mở tương phản viền ít nhất 3:1 với nền hàng.
- Chụp nút mở ở ba trạng thái (đứng, trỏ, đang mở) phóng to 3 lần, tối và sáng, gửi kèm bàn giao. Nhìn vào mà không thấy nó nổi hơn hàng thì chỉnh bóng và nền tới khi thấy.
