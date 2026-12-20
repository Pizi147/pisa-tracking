# PR-D · Vi phạm đang chờ + hồ sơ HV hai tab (N280 ④.1 ④.2, N289): kế hoạch

Viết 20/12/26 từ `origin/main` `0d157c27c`, đọc thêm nhánh PR-78 `621b96403` (chưa merge). **Chưa sửa code.** Soát lại sau khi PR-78 merge. Mockup `thiet-ke/v44/` D1–D6. Mức bấm thử ① đủ. Không migrate.

## 1. Luật "đang chờ": một hàm, hai màn dùng chung
Hàm thuần `viPhamDangCho(dong, homNay)` trong `shared/domain/yThuc.ts`. Máy chủ (`board.ts` › `dongThoiGian`) gắn cờ `dangCho` lên từng dòng; web chỉ đọc cờ. `laDongLs` = dòng kết thúc mà không có cờ, nên `soLs`, hồ sơ HV, hồ sơ lớp luôn khớp.

| Dòng | Đang chờ tới khi |
|---|---|
| Vi phạm chờ GVCN quyết | GVCN quyết |
| Đã ghi nhận · nhắc nhở · GVCN tự ghi, chưa vào lần xử lý | vào lần xử lý, hoặc quá 30 ngày từ ngày vi phạm (ngày 30 còn chờ, ngày 31 vào Lịch sử) |
| Lần chờ Head duyệt | Head trả lời hoặc GVCN rút |
| Lần đã chốt | TVV báo PH có kết quả **và** mọi phần Meeting của lần đó xong; không có việc nào / việc bị bỏ → Lịch sử ngay |
| Đã rút · Dừng · Không xử lý · lộ trình cũ · đã thu hồi (hết việc "Báo lại PH") | vào thẳng Lịch sử |

Vi phạm đã nằm trong một lần xử lý thì chỉ hiện trong dòng của lần đó. Không đổi N184, cách tính bậc, câu "3 vi phạm / 2 tuần" ở hồ sơ lớp.

## 2. Khung → thành phần → tệp
| Khung | Thành phần | Tệp | |
|---|---|---|---|
| D1 D3 D4 | Tab "Vi phạm / Nhắc nhở": Cấp bậc · Vi phạm đang chờ (nhóm Chưa xử lý / Chờ Head duyệt / Chờ báo PH / Chờ báo PH, họp / Đã ghi nhận / Nhắc nhở) · Lịch sử | `StudentYThucSection.tsx`, `DongYt31.tsx` | SỬA |
| D2 | Tab "Tình hình học tập": Tình hình đang mở (nút Hỏi / Báo ở đầu thẻ) · Phối hợp SOS · Lịch sử tình hình | `StudentYThucSection.tsx` (`KhoiPhoiHop` giữ ruột) | SỬA |
| D3 | Rỗng: "Không có vi phạm đang chờ" | như trên | MỚI |
| D5 | BPXL: một tab "Phối hợp SOS"; việc "Xếp lịch họp" ở "Việc cần làm" | `PhoiHopHocVien` (không gọi `/y-thuc`), `viecHocVien.ts` | GIỮ + soát |
| D6 | Lớp: "Chờ bạn quyết" · **"Vi phạm đang chờ · n HV"** (một HV một dòng, gom nhiều nhóm) · "Các HV khác" | `ClassYThucCard.tsx`, `NhomYThucLop.tsx` | SỬA |
| D1–D6 | Cột "Vấn đề" → "Vi phạm"; số tab = số dòng đang chờ (lớp: số HV), vàng khi gần hạn; tên mở được gạch chân mờ | `DongYt31.tsx`, `BangLan.tsx` `TabNho` | SỬA |
| D1–D4 | Thẻ điểm: số trắng, đỏ chỉ ở phần lệch, bỏ ✗, giữ `aria-label` "Dưới kỳ vọng" | `ui/KhuonViec.tsx:305` `DiemKq` (dùng chung, sửa một chỗ, xem lại mọi màn dùng nó) + `HanhTrinhKyNang.tsx:254,397,423` | SỬA |
| D6 | Bậc cạnh tên; "Lịch sử · n ›" là chữ bấm được | `ClassYThucCard.tsx` `hvEm` / `NutLichSuGap` | SỬA |
| D4 D5 | "Việc cần làm": lý do cạnh tên, dòng 44 px (nay 56) | `DauHoSo.tsx` `DongViecHs` | SỬA |
| D1 D6 | "+ Task" cao bằng nút cạnh (nay 30 / 34 px) | `NutTask.tsx:104–112` | SỬA |
| D1 | Dòng "Chờ duyệt thu hồi" | – | BỎ (N291 ①) |
| – | Duyệt / Từ chối của Head, Rút đề xuất, Khôi phục, lọc nhóm vi phạm, mờ + mã lớp cũ, Dừng, + Tệp | – | GIỮ |

## 3. Thao tác TRƯỚC → SAU
| Thao tác | Trước | Sau |
|---|---|---|
| Xem vi phạm vừa ghi nhận / nhắc nhở | Lịch sử | Vi phạm đang chờ, tới 30 ngày |
| Xem lần chờ TVV báo PH | Hiện ở cả hai nơi | Chỉ ở đang chờ |
| Hỏi / Báo tình hình ở hồ sơ HV | Nút trong ô Cấp bậc | Nút đầu thẻ "Tình hình đang mở", tab 2 |
| Lọc "Tình hình" ở Lịch sử | Có | Bảng riêng "Lịch sử tình hình" |
| Mở Phối hợp SOS của HV | Tab con riêng | Tab "Tình hình học tập" |
| Chuông / việc cũ có `sub=phoi-hop` | Mở tab Phối hợp SOS | Mở tab 2 (giữ nguyên link máy chủ, sửa ở chỗ đọc như hồ sơ lớp) |
| Sửa, rút, thu hồi, khôi phục, Hoàn tác | Có | Giữ nguyên |

## 4. Máy chủ, tốc độ + compute
- Cờ tính từ dữ liệu dòng đã có, 0 câu. Meeting: một `EXISTS` trên `meeting_phan(xu_ly_id)` (đã có chỉ mục) trong câu sẵn có → 0 câu thêm, không N+1. Trần ở `tocDoDuong.ts` giữ nguyên; ghi số đo trước / sau.
- `bangYThucLop` cắt 150 dòng: dòng đang chờ luôn gửi đủ, chỉ cắt phần Lịch sử.
- `chuoiYThucLop` nay chỉ lấy tuyến khi việc báo PH còn mở → thêm lần còn cờ (TVV xong, họp chưa xong), không thì mất "Bước đang làm".

## 5. Phép kiểm
Mới: hàm luật (29 / 30 / 31 ngày; đủ hàng ở mục 1; Meeting xong trước / sau TVV; lần cũ không có Meeting) · mỗi vi phạm đúng một nơi · tổng dòng trước = sau trên bản chép `mig.sqlite` · số tab HV = số dòng, lớp = số HV · lớp > 150 dòng vẫn đủ dòng đang chờ · BPXL không nhận vi phạm từ máy chủ · `sub=phoi-hop` và `sub=tinh-hinh` mở tab 2 · trần tốc độ.
Cũ phải sửa theo: `prYt4` (hai tab con, lọc tình hình), `prP1YThuc` (`laDongLs`). Rà: `prN170`, `prVaiA`, `prTinhHinh`, `prDonB`, `panelUx3`, `prUxfB`, `prEn`, `prN205`, `prN235`.
Kèm: hướng dẫn `gv.ts` / `ql.ts` / `tvv.ts` + chữ Anh · bảng K19 · bấm thử GVCN, GVBM, TVV, Head, QL, BPXL, CX, QT rồi agent `nguoi-dung-bam-thu` · ảnh cặp 1440 / 1280.

## 6. Phụ thuộc PR-78
- Cần cột `meeting_phan.xu_ly_id` và hai bước Meeting trong `tuyen.ts` để biết "họp xong chưa" và hiện "+n bước".
- Cùng sửa `ClassYThucCard.tsx` (`laTh` bỏ việc có `xuLyId`), `tuyen.ts`, `tocDoDuong.ts` → chờ merge rồi mới sửa.
- `viecHocVien.ts`: việc Meeting của vi phạm nay trỏ `sub=phoi-hop`; soát để người xem được Ý thức mở tab 1, BPXL vẫn ở tab Phối hợp SOS.
- PR-C song song: PR-D không đụng `PanelBaoPhTvv`, `PanelMeeting`, `KhoiGiaoViec`, chân panel, "Đang theo dõi".

## 7. PTA đã chốt 20/12 (cả 4 câu theo đề xuất)
1. Hồ sơ lớp có nhóm riêng "Chờ bạn …" của TVV, D6 chỉ vẽ GVCN. Chốt: **giữ nhóm này ở đầu** cho TVV; HV đã ở đó không lặp ở "Vi phạm đang chờ".
2. Lần đang xin thu hồi (dữ liệu có sẵn). Chốt: **vẫn ở đang chờ, nhãn theo việc còn lại**, không nhãn "Chờ duyệt thu hồi"; khay Duyệt của Head giữ nguyên.
3. Lần đã thu hồi nhưng TVV còn việc "Báo lại PH". Chốt: **ở đang chờ tới khi báo xong**, như nay.
4. Dữ liệu cũ "Head đã duyệt, chưa Đã thực hiện". Chốt: **ở đang chờ**.

N292: không ghi "còn n ngày" cạnh hạn; cột Hạn = ngày + màu.
