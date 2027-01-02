# Đợt 91 · Cột chia theo chữ thật, mỗi thông tin ghi một lần (N627, N628)

02/01/2027. Sửa giao diện nhỏ, không màn mới, không đổi thứ tự cột hay mục, không migrate, không đổi quyền hay hạn. N626: việc giao diện theo luật thì làm, không chờ duyệt mẫu. Luật áp dụng: B5, B17 đến B22, B31, B45, B46, C14, C15, N55, N524, N585.

**Chỉ bắt đầu khi Đợt 90 đã vào main** (90b sửa `PanelBaoPhNhieu.tsx`, `PanelViec.tsx`). Hai phiên, hai nhánh, không chung tệp; 91b gộp nhánh 91a, một lượt `npm run check`, một PR.

| Phần | Việc | Tệp được sửa |
|---|---|---|
| **91a** | Cột bị bóp cạnh cột thừa chỗ; phép đo | `web/src/index.css`, `VietBc.tsx`, `CotViecLop.tsx`, `SapThiSos.tsx`, `TongQuanVai.tsx`, `HoSoGiaoVienPage.tsx`, `DaiChuyenLop.tsx`, `BaNhom.tsx`, `CotNhom.tsx`, `PhanTichLopTab.tsx`, `BangMockTest.tsx`, `scripts/do-thang-cot.mjs` |
| **91b** | Chữ lặp | `PanelChamSpeaking.tsx`, `DanhSachViec.tsx`, `TabTheoDoi.tsx`, `PanelGvTre.tsx`, `PanelBaoPhNhieu.tsx`, `KhoiEmBaoPh.tsx`, `PanelBaoPhTvv.tsx`, `PanelTheoDoiBc.tsx`, `PanelNhapDiemTuan.tsx`, `PanelNhanTin.tsx`, `SapToi.tsx`, `CaseLo.tsx`, `PanelSauThi.tsx`, `ChuyenLopPanel.tsx`, `BanGiaoPanel.tsx`, `TabBaoCaoPh.tsx`, `DauTrangLop.tsx`, `XuLyDaXong.tsx`, `NganCase.tsx`, `KhoiTuyen.tsx`, câu Anh |

Cần sửa tệp của phần kia hoặc tệp ngoài bảng thì nhắn PTA Plan. Model: Opus bản mới nhất · high (phương án B: Sonnet bản mới nhất · high). Tốc độ + compute: không thêm câu SQL, không thêm request.

Các danh sách dưới đây rà bằng đọc mã ở `db38aa4a7`, **chưa mở màn**. Mỗi mục: mở màn trên bản chép, thấy đúng thì sửa, không thấy thì ghi "không có thật" vào bàn giao. Gặp chỗ cùng kiểu chưa có trong danh sách thì thêm vào.

## 91a · Cột

### Nguyên nhân (đã tính khớp ảnh chủ SP)
`index.css` `.cv-trang .cvA.co-pt`: Phụ trách 168 px, Hạn 124 px đặt cứng; HV `minmax(0, 1fr)`, Việc `minmax(0, 1.35fr)` gánh hết phần thiếu. Danh sách rộng khoảng 670 px (màn khoảng 1650 đang mở panel) thì HV còn 91, Việc còn 122, trong khi tên người đã rút hai chữ chỉ cần 55 đến 65 và ngày hạn khoảng 55. Dưới 641 px danh sách đã chuyển hai tầng nên 1280 và 1440 mở panel không dính.

### 1. Danh sách Công việc và Đang theo dõi
- Lớp, Phụ trách, Hạn rộng đúng bằng chữ dài nhất đang hiện, có trần (gợi ý `fit-content(...)`, `max-content`; hàng là subgrid nên cột tự tính theo mọi dòng). HV đủ tên rút gọn + nhãn S, bậc, dấu nháp. Việc nhận phần còn lại.
- Không mở panel (tên đủ, có cột phải, `co-ben`, 1280 đến 1440): cùng cách. Tên HV hết chỗ thật thì xuống dòng, không "…" (N55).
- Áp cho cả lưới không có cột Phụ trách (GV, TVV), Yêu cầu của tôi, Lưu trữ. Gỡ các quy tắc `:has(.sos-dem…)` và `co-ben` nếu cách mới đã lo được: ít quy tắc hơn, không chồng thêm.
- Nhãn Khẩn, giờ hạn, "Đã duyệt dd/mm/yy", người giữ hai đến ba tên, dòng "Thiếu 8 / 12 lớp", nhóm "n lớp" vẫn đúng. Mở hay gập một nhóm, cột không nhảy quá 8 px: cần thì đặt sàn cho cột.
- Đạt: ở mọi bề ngang dưới, 0 tên HV bị cắt; tên việc chỉ bị cắt khi Phụ trách và Hạn không còn thừa quá 24 px.

### 2. Cùng kiểu ở nơi khác
| Màn | Chỗ | Sửa |
|---|---|---|
| Viết Báo cáo PH, danh sách HV bên trái | `.bbc-ds` | "Thiếu nhận xét" chiếm 95 px, tên còn khoảng 71 px. Chữ này xuống dòng hai dưới tên, tên đủ chữ |
| Trao đổi với PH nhiều HV | `.lo-dong`, `.lo-tieu` | Cột tên tối đa 160 / 190 px cạnh cột Kết quả thừa khoảng 300 px: cột tên vừa đúng tên |
| Hồ sơ HV, hộp Phương án | `.hs-pa` | Cột người 124 px: vừa đúng tên |
| Hồ sơ lớp, cột Công việc | `.lcv-hv`, `.lcv-ai` | Tên HV giữ trước, người phụ trách co trước (rút hai chữ bằng `TenGon`) |
| Phân tích, Sắp thi · SOS | `SapThiSos.tsx` | Cột TVV và Lớp lấy chỗ thừa của cột SOS |
| Tổng quan, Điểm chưa đủ | `TongQuanVai.tsx` | Cột Người lấy chỗ thừa của cột Lớp |
| Hồ sơ GV, bảng Lớp | `HoSoGiaoVienPage.tsx` | Cột GVCN lấy chỗ thừa của ba cột số |
| Hồ sơ lớp, bảng Mock Test | `BangMockTest.tsx` | Điểm Overall tạm đang ba dòng ("3.0", "3/4", "kỹ năng") nên hàng cao hơn hàng khác. Cho "3/4 kỹ năng" nằm một dòng ở 1440 và 1280, lấy chỗ thừa của cột khác, không tràn ngang |
| Dải chuyển lớp, cột nhóm, Phân tích lớp | `.sap-chuyen`, `.nhom-cot`, `.knl-ds` | Xem ở 1280; bị cắt thật mới sửa |

Cột số vẫn bằng nhau, cột cuối sát mép phải (K9).

### 3. Phép đo để không lọt nữa
`kiem-ten-hv.mjs` không thấy `text-overflow` viết trong CSS; `do-thang-cot.mjs`, `do-khung.mjs` không mở panel, không đo màn trên 1440 và tha chữ cắt có `title`. Thêm vào `do-thang-cot.mjs`, không viết script mới: cảnh Công việc có mở panel; bề ngang 1280, 1440, 1536, 1650, 1920; tên HV bị cắt là lỗi kể cả có `title`; báo khi một cột bị cắt mà cột bên cạnh thừa quá 24 px. Chạy trước khi sửa để có số đỏ, chạy lại sau khi sửa.

## 91b · Chữ lặp

Luật: trong một dòng, mỗi thông tin một lần. Mọi dòng giống nhau thì ghi ở đầu panel hoặc dòng nhóm, dòng dưới không ghi lại. Dòng nào khác thì dòng đó ghi. Câu kiểm trước khi bỏ: người mở màn có mất thông tin hay lối bấm nào không; có thì giữ.

### 4. Panel Chấm Speaking (ảnh chủ SP)
- `phu: nayO(r)` bỏ khỏi cả hai lưới: `LuoiFT` đã tự vẽ `row.lopNay` (N475).
- `nhieuTuan` đang đếm cả bài đã có điểm, nên bài chờ cùng một tuần vẫn bị ghi lại "MT0 · W5 DEC" dưới từng tên. Tính riêng cho bài chờ và cho "Đã có điểm".
- Mọi HV chờ cùng sang một lớp: đầu panel ghi "BC BE 30 · MT0 W5 DEC · nay ở BC FT 63" (`lopNayChung` đã có, danh sách bên trái đang dùng), dưới tên không ghi. Khác lớp thì ghi ở từng HV.
- Ca trong ảnh ra: đầu panel một dòng như trên, dưới hai tên không còn dòng phụ.
- "GV chấm: {tên}" ở "Đã có điểm": mọi bài cùng người thì ghi một lần cạnh "Đã có điểm · n bài".
- Phép kiểm đỏ trước: cùng lớp mới, khác lớp mới, hai tuần, hai lượt, một HV vắng.

### 5. Dòng nhóm đã bung
- Đang theo dõi (`TabTheoDoi.tsx`): tên việc, người phụ trách của nhóm lặp ở mọi HV. Công việc (`DanhSachViec.tsx`): chip kỹ năng, Phụ trách, hạn lặp. Dòng con chỉ ghi phần khác dòng nhóm, dùng cơ chế `cha` đang có. Hạn của dòng con **giữ**, vì hạn là thứ tìm nhanh và có màu quá hạn.
- Ô đổi người phụ trách (▾) ở dòng con vẫn phải bấm được: nơi nào đổi được thì giữ tên.

### 6. Trong một panel
| Màn | Nay lặp | Còn |
|---|---|---|
| GV chấm trễ | "hạn 12/12" và chip "12/12/26"; chi tiết lặp hạn ở dòng phụ | chip hạn |
| Trao đổi với PH nhiều HV | số HV ở tiêu đề, đầu mục, "0/5 HV xong", chân "Còn 5 HV" | tiêu đề và "0/5 HV xong". Nút "Hoàn thành n HV" giữ |
| Trao đổi với PH nhiều HV, thân một HV | tên HV, "✓ Đã báo 12/12" và kết quả đã có ở dòng ngay trên | dòng HV |
| Trao đổi với PH, Chuyển lớp | dòng phụ "MB BE 09 · … MB BE 08 → MB BE 09"; một HV: "Chuyển lớp · từ …" rồi khối "Chuyển lớp" | lớp cũ → lớp mới một lần |
| Theo dõi Báo cáo PH | hạn ở khối đầu và dưới mọi cột phần; "12 lớp", "đủ 12 lớp", "12/12" | hạn khối đầu (cột khác hạn mới ghi), "Thiếu 5/12" |
| Nhập điểm nhiều lớp | tuần ở tiêu đề và mọi khối; "Môn của bạn" giống nhau ở mọi khối | tiêu đề; khối chỉ ghi phần khác |
| Nhận thông tin | tuần hiệu lực ở đầu và mọi dòng; "5 HV" hai lần | một nơi |
| Chuyển lớp nhiều HV | cột "Đang ở" trùng lớp ở tiêu đề | chỉ hiện cột khi có HV ở lớp khác |
| Viết Báo cáo PH | "Phụ trách Lan" và "Lan viết"; màn xong phần mình lặp tiêu đề | một nơi. Nút đổi người viết giữ |
| Xử lý vi phạm đã xong | bậc, ngày ở đầu panel và thân; "Chờ Head duyệt" hai lần | đầu panel |
| Ngăn Case | "MT2", chip S ở đầu và dòng SOS dưới | dòng SOS chỉ còn phần đầu chưa nói; lối mở SOS giữ |
| Tuyến SOS | dải "Chờ Head duyệt bỏ: …" và từng bước cũng ghi | dải giữ nút; bước chỉ ghi lý do |
| Bàn giao, Case nhiều HV | "5 HV" ở tiêu đề, dòng phụ "2/5", đầu nhóm | tiêu đề và dòng tiến độ |
| Báo cáo PH sắp mở | ngày mở ở tiêu đề và mọi lớp | tiêu đề; lớp khác ngày mới ghi |
| Hồ sơ lớp, Thiếu điểm | "Thiếu điểm 5 HV · MT2 · 5 HV" | một số khi chỉ thiếu một đợt |
| Sau thi | Target ở đầu và chi tiết; chân "Đã chọn: Học tiếp" khi nút đang sáng | một nơi |

**Không làm** (PTA quyết): bản điện thoại (mọi vai dùng máy tính) · "MT2 ›" ở Điểm theo lớp (lối mở phiếu) · đầu trang phiếu MT · chân "Nháp · chưa giao" · dải "Đã chuyển" trên hồ sơ HV (hết sau 14 ngày, dòng dưới là lối mở phiếu).

## Kiểm
- Lúc làm: phép kiểm của tệp vừa sửa, `tsc`, `kiem.mjs --tu 1280 --bo 63,19` trên tệp vừa sửa.
- Ảnh trước và sau, cả màn: Công việc của Head có mở panel ở 1650 và 1920, không mở ở 1280 và 1440; của GV Speaking mở Chấm Speaking; Viết Báo cáo PH; Trao đổi với PH nhiều HV; mỗi panel ở mục 6 một cặp. Ảnh ở scratchpad, không commit.
- Bàn giao `ban-giao-91a.md`, `ban-giao-91b.md`: bảng mục | có thật không | đã sửa gì | ảnh; "Để bấm thử cuối".
