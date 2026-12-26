# Bàn giao phần 39g: khung hay gạch chân, nút mở rộng nổi lên

Nhánh `claude/dot-39g-khung-nut-mo`, tách từ `origin/main` 2f99dd0, đã gộp main tới 53094ac (Đợt 47a). Luật: `DESIGN.md` T6, T7; `plan.md` N506 ý 1, 2. Đặc tả: `39g-khung-gach-nut-mo.md`. Không migrate, không đổi quyền, không đổi máy chủ.

## Đã làm
| Luật | Kết quả |
|---|---|
| T6 đứng yên | Không còn gạch chân, gạch chấm nào. Số đếm chữ 600 màu nhấn, số lớn 700, số xấu vẫn đỏ. Link trong ghi chú người dùng gõ: màu nhấn 600. |
| T6 trỏ chuột | `<a>` sang trang khác: gạch chân 1 px cách chữ 3 px, chữ màu nhấn. `<button>` mở hoặc sửa tại chỗ: khung nền `--accent-soft`, viền 1 px `--accent-line`. Khung vẽ bằng bóng nên chữ không xê dịch. Cả dòng là nút: đổi nền dòng. |
| T7 | Một thành phần ở `ui/HangNhom.tsx`: `MuiTenMo` (nút) và `MuiChev noi` (hàng tự là nút). Cỡ 26 px, hàng thấp `nho` 22 px. Khoảng 30 tệp bỏ mũi tên tự vẽ. `.mui-pa`, `.lsc-mui` cùng dáng qua CSS. |

- Luật nằm ở hai khối cuối `web/src/index.css`, ngoài `@layer`: "T6 · TRỎ VÀO CHỮ" và "T7 · NÚT MỞ RỘNG". Chỗ mới: link thêm lớp `di-trang`, nút chữ thêm lớp `tai-cho`; đã có `link`, `link-nho`, `ten-ho-so`, `so-bam` thì không cần.
- Token mới `--nut-noi-vien`, `--nut-noi-bong`, `--nut-noi-bong-tro`, có ở cả tối và sáng.
- **Chủ SP xem ảnh bản đầu, 26/12:** "để màu nó cùng với hàng luôn k cần nổi cộm lên vậy đâu, có khung rồi làm nó trông kiểu hơi 3d một tí là được rồi". Đã sửa: nền nút trong suốt nên luôn cùng màu hàng, giữ khung, mép trên sáng nhẹ, mép dưới dày 2 px. Đang mở: mũi quay xuống, viền màu nhấn nhạt, không đổ nền. **PTA sửa T7 trong `DESIGN.md` và N506 theo lời này** ("nền sáng hơn hàng một bậc", "đang mở nền `--accent-soft`" không còn đúng).
- Phép kiểm mới `prDot39g.tests.ts`, sáu ca D39g-1 đến D39g-6: đỏ cả sáu trước khi sửa, nay xanh.

## Phép kiểm cũ đã đổi
| Phép | Trước | Nay |
|---|---|---|
| `prNoiThi` N121 (3) | ghi chú lịch thi phải có gạch chấm | đứng yên không gạch, trỏ hiện khung (T6) |
| `thanhPhanChung` GD-18 | bốn tệp phải có `<MuiChev` | nhận cả `<MuiTenMo` (thành phần chung có `MuiChev` bên trong) |
| `prS3Chu` S3 (9) Q10 | vùng chạm 44 px viết bằng lớp ở `HangNhom.tsx` | đọc luật vùng chạm ở khối T7 của `index.css` (26 + 18, 22 + 22) |
| `prUiHoSoLop` TEN-HV-LINK | nút mở viết thẳng trong `TenEm` | nút mở là `<MuiTenMo>`, vẫn không bọc tên |

## CSS chung không với tới
39a-2 và 39b-2 sửa nốt, xong tệp nào thì gỡ tệp đó khỏi `CHO_39A2_39B2` trong `prDot39g.tests.ts`.

| Tệp | Còn lại |
|---|---|
| `congViec/DanhSachViec.tsx` (≈ dòng 295), `KhoiCasePa` (`.chev`), `PanelBaoPhNhieu` (`.lo-chev`), `PanelTheoDoiBc` (`.mui` ▾), `HvCuaToi.tsx:122` | mũi mở tự vẽ, chưa nổi |
| `congViec/PanelChamSpeaking.tsx:131` | hộp bọc tự xoay; CSS đã chặn, đổi sang `<MuiChev noi nho mo={false} />` rồi bỏ hộp |
| `cases/FormPa.tsx:27` (› xoay), `students/DanhSachHvLop.tsx:178` (▴ ▾), `cases/CasePanel.tsx:377` (▴ ▾) | mũi mở là ký tự |
| `classes/ClassOverviewPage.tsx` | còn import `MuiTen` từ `SkillBoard`; đổi sang `MuiChev noi` rồi xoá `MuiTen` |
| `hover:underline` còn 13 chỗ ở `congViec/**`, `ClassYThucCard`, `CaseSosControls`, `TheYeuCau`, `DanhSachHvLop`; 3 chỗ ở `MockDetailPage` | nhìn đã đúng T6 vì CSS chung đè; chỉ còn dọn lớp |
| `yThuc/ClassYThucCard.tsx` ô Vi phạm (`NUT_LS`), tên `HvCuaToi` không lớp | trỏ chỉ đổi màu chữ hoặc không đổi, cần `tai-cho` / `di-trang` |

## [XM] cho PTA
1. **Viền nút mở.** Đặc tả ghi `--line-strong` và cũng đòi tương phản 3:1; `--line-strong` chỉ 1,7:1. Dùng token riêng `--nut-noi-vien`, đo được 3,13 đến 4,01:1 (tối), 3,13 đến 3,45:1 (sáng). Viền khi đang mở là 60 % màu nhấn.
2. **Số bấm sang trang khác** (`SoDen`, `DaiChiSo` có "›") theo việc nó làm: gạch chân, không khung.
3. **Chip và số trong chip** (SOS 1 / 2 / 3) giữ như cũ, theo dòng "Nút thật, chip" của đặc tả.
4. **Ngày hôm nay trong lịch nhỏ** trước là gạch chân; nay chữ đậm màu nhấn.
5. **"KCK"** bỏ gạch chấm; giải thích vẫn hiện khi trỏ.
6. **Ô chọn GV chấm** (`GvCham`) là ô chọn nên mũi không nổi, đúng phần "không áp cho".
7. Mũi ở cuối tin chuông (`HopChuong` `.tbc-xuong`) giữ như cũ: nó nằm cuối câu và cả tin là nút. Đóng khung thì mũi rơi xuống dòng riêng.
8. Repo không có skill `thiet-ke` và Intent, nên đi impeccable rồi unslop (K15).

## Tốc độ + compute
Chỉ đổi CSS và tên lớp: không thêm request, không thêm câu SQL.

## Đã đo trên app
Dữ liệu mẫu, năm vai, 16 đường dẫn kèm các tab, ở 1440 và 1280, tối rồi sáng: chữ không xê dịch khi trỏ, khung không bị cắt ở mép ô, không link nào có khung, không nút nào gạch chân, không lỗi trang. Viền nút so với nền hàng thấp nhất 3,13:1.
Ảnh nằm ở máy cloud của phiên, không commit. impeccable `detect`: chỉ báo các vạch viền trái có sẵn, không có mục nào ở khối T6, T7.

## Để bấm thử cuối
- GVCN, Danh sách: trỏ tên lớp (gạch chân), số SOS (khung, không lấn chip), bấm nút mở rồi thu.
- GVCN, Hồ sơ Lớp: bốn cách xem; nút mở cạnh tên HV, dòng GVCN và môn, "Chưa ai nhận ▾".
- GVCN, Hồ sơ HV: "WL1 ›", "Liên hệ", "Ghi chú", tháng và đợt cũ; tab Ý thức, bấm tên vi phạm.
- TVV, Công việc: mũi mở ở danh sách việc CHƯA đổi (chờ 39a-2); trong khung việc, nút PA và Lịch sử của Case đã đổi.
- Head, Phân tích: xếp cột, bấm số, mở hàng tách chi nhánh. Quản trị: Quyền theo vai, "5 tài khoản ›", "Xem tất cả ›".
- Điện thoại 375: nút mở cỡ nhỏ có vùng chạm 44 px, không đè nút bên cạnh.

## Check
`npm run check` trên commit `d4ef4f5` (đã gộp main 53094ac): EXIT 0, `CHECK ĐẠT` (620 s), `TẤT CẢ 9760 KIỂM TRA ĐỀU ĐẠT`, mọi bước `kiem-*` và `tsc web` đạt. Sau đó chỉ thêm tệp bàn giao này.
Bước `sqld` bỏ qua vì máy cloud không có `sqld` (các ca Hrana chưa chạy).
