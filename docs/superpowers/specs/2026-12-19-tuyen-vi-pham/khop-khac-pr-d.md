# PR-D · Vi phạm đang chờ + hồ sơ HV hai tab (N280 ④, N289): khớp / khác

Mockup đã duyệt: `thiet-ke/v44/` khung D1–D6 (1440, tối). Kế hoạch: `ke-hoach-pr-d.md`. Mức bấm thử ① ĐỦ. Không migrate.

## 1. Truy vết khung → thành phần

Ảnh cặp mockup | web: `cap-1440/<khung>-*.png` ở scratchpad (K14, không commit).

| Khung | Phần | Tệp | Kết quả |
|---|---|---|---|
| D1 D3 D4 | Hai tab con "Vi phạm / Nhắc nhở · n", "Tình hình học tập · n" | `StudentYThucSection.tsx` | KHỚP |
| D1 D4 | Vi phạm đang chờ: nhãn nhóm · n, Đã xử lý, Bước đang làm + "+n bước", Hạn | `DongYt31.tsx`, `StudentYThucSection.tsx` | KHỚP |
| D1 D3 D4 | Lịch sử vi phạm 4 cột, lọc Tất cả / Vi phạm / Nhắc nhở + nhóm | `BangLs31` | KHỚP |
| D2 | Tình hình đang mở (nút Hỏi / Báo ở đầu thẻ) · Phối hợp SOS · Lịch sử tình hình | `StudentYThucSection.tsx` | KHỚP |
| D3 | "Không có vi phạm đang chờ"; "+ Vi phạm / Nhắc nhở" của Head là nút phụ | như trên | KHỚP |
| D5 | BPXL một tab "Phối hợp SOS" | `PhoiHopHocVien` | KHỚP (giữ) |
| D6 | Chờ bạn quyết · Vi phạm đang chờ · n HV · Các HV khác; bậc cạnh tên; "Lịch sử · n ›" | `ClassYThucCard.tsx`, `NhomYThucLop.tsx` | KHỚP |
| D1–D6 | Thẻ điểm: số trắng, đỏ chỉ ở phần lệch, bỏ ✗ (giữ tên đọc màn "Dưới kỳ vọng") | `ODiem.tsx`, `HanhTrinhKyNang.tsx` | KHỚP |
| D4 D5 | "Việc cần làm": lý do cạnh tên, dòng 44 px | `DauHoSo.tsx` | KHỚP |
| D1 D6 | "+ Task" cao bằng nút cạnh | `NutTask.tsx` | KHỚP |
| D1 | Dòng "Chờ duyệt thu hồi", "Rút yêu cầu thu hồi" | – | BỎ (N125, N291 ①) |
| mọi khung | "còn n ngày" cạnh hạn | – | BỎ (N292) |

## 2. Khác khung, có lý do

| Chỗ | Khung | Web | Vì sao |
|---|---|---|---|
| Dưới tên người ở cột Đã xử lý | không vẽ | "TVV chưa báo PH" | GIỮ theo PTA, chờ chủ SP quyết |
| Nút ˅ ở dòng ghi nhận / nhắc nhở | có | không | dòng này không có Tuyến để bung |
| Tên vi phạm ở hồ sơ lớp | không gạch chân | gạch chân mờ | bấm được (mô tả + tệp), cùng kiểu hồ sơ HV |
| Lượt SOS nhiều bước cùng lúc | "2 bước cùng lúc +1 bước" | bước đầu + người + hạn + "+n bước" | đề bài mục 6; bản cũ mất người và hạn |
| Nhãn nhóm cho lần chỉ còn họp / Head đã duyệt | không vẽ | "Chờ họp", "Head đã duyệt" | theo việc còn lại (PTA 20/12) |
| Hồ sơ lớp của TVV | chỉ vẽ GVCN | nhóm đầu "Chờ bạn trao đổi với PH" | PTA chốt câu 1 |
| Thẻ điểm đạt | không vẽ | vẫn ✓ + màu | khung chỉ đổi phần dưới kỳ vọng |
| Cùng một môn lặp trong một vi phạm | – | gộp một chip | tránh "L L" |
| Dòng tình hình | một dòng | nội dung dài + "Xem đủ", Sửa · Rút | giữ thao tác cũ |

## 3. Thao tác TRƯỚC → SAU

| Thao tác | Trước | Sau |
|---|---|---|
| Xem ghi nhận / nhắc nhở mới | Lịch sử | Vi phạm đang chờ tới hết ngày 30, rồi Lịch sử |
| Xem lần chờ TVV báo PH | hiện hai nơi | chỉ ở đang chờ |
| Xem lần TVV đã báo, họp chưa xong | Lịch sử | đang chờ "Chờ họp" |
| Hỏi / Báo tình hình ở hồ sơ HV | trong ô Cấp bậc | đầu thẻ "Tình hình đang mở" |
| Lọc "Tình hình" ở Lịch sử | có | bảng riêng "Lịch sử tình hình" |
| Phối hợp SOS của HV | tab con riêng | trong tab "Tình hình học tập" |
| Link chuông / việc cũ `sub=phoi-hop` | tab Phối hợp SOS | tab "Tình hình học tập" |
| Hồ sơ lớp: cột "Đã xử lý" | cột riêng | bỏ theo D6; bậc đề xuất / thu hồi là dòng phụ, bấm dòng mở lần xử lý |
| Hồ sơ lớp: Tuyến của lần | bung tại dòng | trong panel lần xử lý |
| Số trên tab con | việc của người xem | số dòng đang chờ (HV) / số HV (lớp), màu theo hạn |
| Chỉ ghi nhận, Xử lý, Duyệt, Từ chối, Rút đề xuất, Thu hồi, Khôi phục, Sửa, Rút, Dừng, + Tệp, Hoàn tác, lọc nhóm | có | giữ |

## 4. Tốc độ + compute

- Không thêm request khi mở màn.
- Hồ sơ HV: số câu không đổi (24 → 24 trên bản chép).
- Hồ sơ lớp: +2 câu cố định (lượt SOS còn mở của lớp, tuyến các lượt đó một lô), không theo số HV. Lớp 12: 23 → 25; lớp 94: 26 → 27; thời gian 15–16 ms như cũ. Trần `/classes/3/y-thuc` +2 ở `tocDoDuong.ts`; phép nhân dữ liệu ×3 đạt.
- Trần 150 dòng của hồ sơ lớp chỉ cắt phần Lịch sử; dòng đang chờ luôn gửi đủ.

## 5. Đối chiếu dữ liệu (bản chép, không dữ liệu thật trong repo)

307 HV · 1 031 dòng · 53 lớp: mỗi vi phạm đúng một nơi, tổng dòng trước = sau, hồ sơ HV khớp hồ sơ lớp: 0 lệch.

## 6. Rà giao diện

- `do-khung` (dữ liệu demo): hồ sơ HV và hồ sơ lớp ở 1440, 1280, tối + sáng: không lỗi. 375 (đã bỏ theo chủ SP 16/12): tên vi phạm rất dài cắt "…", rê chuột đọc đủ.
- Đã sửa khi đo: tên vi phạm dài ở hồ sơ lớp tràn sang cột Hạn; chip "Đã rút" giãn hết cột; tên ở Lịch sử cao 19 px → 24 px.
- impeccable audit 18/20: tương phản ≥ 4,5 ở bốn màn, tối + sáng; bộ dò chỉ nhắc cỡ chữ 16 / 26, đúng thang khung.
- unslop: không thấy dấu hiệu mới trong phạm vi PR. Ba ý ngoài khung chờ chủ SP xem: `thiet-ke/v44/truy-vet.md` mục 6.
