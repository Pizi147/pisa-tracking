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

Phép đối chiếu này chạy ở máy chủ nên chưa thấy một chỗ lặp trên màn: vi phạm đã ghi nhận đi kèm HV "Phải xử lý" hiện ở cả "Chờ bạn quyết" lẫn "Vi phạm đang chờ". Đã sửa ở `ClassYThucCard.tsx`, có phép kiểm (YT4 11).

## 6. Rà giao diện

- `do-khung` (dữ liệu demo): hồ sơ HV và hồ sơ lớp ở 1440, 1280, tối + sáng: không lỗi. 375 (đã bỏ theo chủ SP 16/12): tên vi phạm rất dài cắt "…", rê chuột đọc đủ.
- Đã sửa khi đo: tên vi phạm dài ở hồ sơ lớp tràn sang cột Hạn; chip "Đã rút" giãn hết cột; tên ở Lịch sử cao 19 px → 24 px.
- impeccable audit 18/20: tương phản ≥ 4,5 ở bốn màn, tối + sáng; bộ dò chỉ nhắc cỡ chữ 16 / 26, đúng thang khung.
- impeccable critique (người chấm độc lập, trên ảnh tĩnh) 27/40, không có P0. Đã sửa: cột hẹp ở 1280 làm mất chip môn (nay chỉ cắt tên); hạn và mũi tên ở Phối hợp SOS lệch 4 px so với bảng trên (nay 0). Còn lại ở mục 8.
- unslop: không thấy dấu hiệu mới trong phạm vi PR. Ba ý ngoài khung chờ chủ SP xem: `thiet-ke/v44/truy-vet.md` mục 6.

## 7. Bấm thử mức ① (bản chép, 20/12)

Agent `nguoi-dung-bam-thu` (Opus 5.5), 48 dòng: 21 ổn · 12 khó · 2 thừa · 6 thiếu · 7 lỗi. Đã sửa rồi bấm lại:

| Lỗi | Nay |
|---|---|
| Việc họp mở từ "Việc cần làm" của hồ sơ HV vào nhầm panel Phối hợp SOS cả lớp | vào đúng panel Meeting, cả họp vi phạm (BPXL, GĐCN) lẫn họp SOS (BPXL) |
| Head duyệt / từ chối ở hồ sơ HV, bảng bên dưới không đổi | đổi ngay (thử từ chối thu hồi, duyệt sửa cấp bậc) |
| Một vi phạm hiện hai nơi ở hồ sơ lớp | một nơi |
| Lần chốt lúc 0h–7h ghi lùi một ngày | theo giờ Việt Nam, có phép kiểm |
| Ngày và tên trong ô Vi phạm thụt lệch | thẳng hàng; ngày chỉ bỏ khi mọi vi phạm cùng ngày cột Ngày |
| Tên vi phạm ở đang chờ chỉ có nhóm | đủ "nhóm — tên" như D1 |
| "0 lượt"; "Mở tuyến" lơ lửng giữa cột | bỏ; sát mép phải |

Bấm thêm: QL chi nhánh 4 xem lớp, "Chọn nhiều" (tích 2 HV, thanh đếm đúng; chưa bấm nút ghi cuối).
Chưa bấm: nút tròn "Nhắc việc" (PR không đụng), giao diện sáng theo từng vai (chỉ đo bằng `do-khung`).

### Sau khi gộp main có PR-82, PR-84 (20/12)

- 18 màn × 1440 và 1280 chụp lại: giống bản trước gộp từng điểm ảnh.
- Việc họp vi phạm mở từ hồ sơ HV: BPXL "Xếp lịch họp", GĐCN "ghi kết quả họp"; họp SOS: BPXL. GVCN, TVV, Head thấy đủ hai tab con.
- Giao việc họp cho GV chi nhánh khác (N287): mở được đúng việc đó từ Công việc; hồ sơ HV, tab Ý thức của HV và lớp, hai việc họp khác đều 403.

## 8. [XM] chờ PTA / chủ SP

- Cột "Đã xử lý" ghi chip bậc + người ngay khi còn chờ Head: đúng khung, dễ hiểu nhầm là đã chốt.
- "Chỉ ghi nhận" bấm nhầm, hết Hoàn tác thì không đổi sang Xử lý được.
- GVCN tự ghi vi phạm cho HV "Phải xử lý": không có đường xử lý ngay.
- Lý do Head từ chối không hiện trong việc (N279 ý 5).
- Việc báo PH quá hạn > 30 ngày treo đỏ ở hồ sơ nhưng đã ẩn khỏi Công việc, không ai kết thúc được.
- Một việc ghi nhiều tên người làm (dòng Tuyến, danh sách).
- Lead TVV, CX có quyền xử lý vi phạm hay không; sửa cấp bậc thì không.
- Chữ "chưa báo PH" trong dòng bảng hồ sơ: PTA giữ, chờ chủ SP.
- TVV ở hồ sơ lớp: "Việc của tôi 1" nhưng "Chờ bạn trao đổi với PH 2 HV". Có từ trước PR, cùng gốc với việc báo PH quá hạn > 30 ngày bị ẩn khỏi Công việc; quyết luật đó thì sửa cả hai.
- Ý của critique, chưa làm: hồ sơ lớp tab Tình hình không ghi hạn ở dòng SOS; "GVCN meeting với HV" ở Việc cần làm thiếu dòng phụ; ba kiểu trạng thái rỗng; nhóm "Vi phạm đang chờ" có khi toàn nhắc nhở / ghi nhận, không ai phải làm gì.
