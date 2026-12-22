# Đợt 11 · Tuyến Case khi MT mới còn SOS, và gộp việc Case (N331, N332)

Trạng thái: **ĐỀ XUẤT, chờ chủ SP duyệt**. Chưa có mockup, chưa code. Hiện trạng và số đếm: `hien-trang.md`.
Bản 2 (22/12 đêm): thêm phần SOS đổi mức, bỏ hẳn dùng chung giữa các kỹ năng.

## Vì sao
GV phải biết mỗi lần HV trượt lại và tự quyết PA đi tiếp thế nào. Hiện 104 / 197 lần (từ 11/11) MT mới còn SOS mà GV không được hỏi, và không chỗ nào có "Thay".

## Một việc "Chọn PA" cho mọi MT có SOS mà Case còn PA đang chạy
PA từ đâu cũng vậy: quy chế MT cũ, GV tự thêm, Case tự tạo.

| Lựa chọn | PA đang chạy | PA quy chế mới | Head |
|---|---|---|---|
| Chạy thêm PA quy chế | chạy tiếp; đã hết mốc thì kéo tới mốc của quy chế mới | thêm | không |
| Thay bằng PA quy chế | khép "Được thay"; đã tới mốc thì vẫn ghi Kết quả cuối như nay, chưa tới mốc thì không bắt ghi | thêm | không |
| Giữ PA đang chạy | chạy tiếp; đã hết mốc thì kéo tới mốc của quy chế mới | không thêm | duyệt chỉ khi PA giữ khác loại quy chế; Head không trả lời trong 3 ngày thì theo GV (N334) |

Chưa chọn: PA đang chạy vẫn chạy, việc vẫn mở. Chọn rồi vẫn Hoàn tác được (N151).

## SOS đổi mức
Mức SOS là của CẢ lượt MT (số kỹ năng dưới kỳ vọng), không phải của riêng kỹ năng. Quy chế đang cài (Quản trị › Case & SOS):

| | SOS 1 | SOS 2 | SOS 3 |
|---|---|---|---|
| MT1 | Tự học 1 tháng · trao đổi HV, PH | Tự học 1 tháng · PH | Tutor đến MT2 · PH, GVCN gặp HV |
| MT2 | Tự học 1 tháng · HV, PH | Tự học 1 tháng · PH, GVCN gặp HV | Tutor đến MT3 · PH, GVCN gặp HV, CX/GĐCN họp HV |
| MT3 trở đi, lộ trình RF | Tutor đến lúc thi · HV, PH | Tutor đến lúc thi · PH, GVCN gặp HV | Tutor đến lúc thi · PH, GVCN gặp HV, CX/GĐCN họp HV / PH |

Suy ra: PA đổi loại chỉ ở MT1 và MT2. Từ MT3, mức nào cũng là Tutor đến lúc thi, đổi mức chỉ đổi việc trao đổi và họp.

### Chọn sẵn gì
Theo PA cũ so với PA quy chế mới, không theo mức tăng hay giảm. Số lần: mọi lần trượt lại trên bản chép (413).

| PA cũ → PA quy chế của MT mới | Hay gặp khi | Số lần | Chọn sẵn |
|---|---|---|---|
| Tự học → Tutor | mức tăng lên 3, hoặc sang MT3 | 123 | Thay |
| Tutor đến MT này → Tutor tới mốc mới | vẫn SOS 3, hoặc sang MT3 | 124 | Thay (nội dung mới theo bài mới) |
| Tutor đến lúc thi → Tutor đến lúc thi | từ MT3, mức nào cũng vậy | 145 | Giữ |
| Tự học → Tự học | vẫn SOS 1, 2 ở MT2 | 15 | Thay |
| Tutor → Tự học | MT2 giảm từ 3 còn 1, 2 | 6 | Thay |
| PA GV tự thêm, khác loại quy chế | | | Chạy thêm |
| PA GV tự thêm, cùng loại quy chế | | | Giữ |

### Chỗ dễ kỳ quặc
| # | Tình huống | Hôm nay | Đề xuất |
|---|---|---|---|
| A | Mức tăng do kỹ năng KHÁC trượt thêm; Writing không tệ hơn mà PA nặng lên | GV không thấy lý do | panel ghi "MT1 SOS 1 → MT2 SOS 3 · thêm Listening, Reading" và band cũ → mới của chính kỹ năng này |
| B | Mức giảm mà PA nặng lên (MT2 SOS 2 → MT3 SOS 1: Tự học → Tutor) | GV không thấy lý do | cùng dòng trên, ghi "Quy chế từ MT3: Tutor đến lúc thi" |
| C | Mức giảm, GV muốn giữ Tutor (nặng hơn quy chế) | Head duyệt | giữ như nay |
| D | Từ MT3, đổi mức nhưng PA quy chế y hệt | không hỏi | vẫn hỏi, chọn sẵn Giữ; Chạy thêm / Thay là một Tutor nội dung khác; không ghi "PA quy chế mới" |
| E | Sửa điểm cùng MT sau khi GV đã chọn, quy chế nặng lên (Tự học → Tutor) | không ai biết; 10 lần từ 11/11 | hỏi lại |
| F | Như E nhưng nhẹ đi, hoặc cùng loại | giữ nguyên | giữ nguyên, không hỏi lại |
| G | MT trước GV chưa chọn thì MT mới về | một PA chờ, đi theo MT mới, nhưng hạn vẫn là hạn cũ (26 Case, 10 đã quá hạn) | một việc theo MT mới, hạn tính từ MT mới; lần trễ cũ còn trong lịch sử |
| H | MT mới vẫn SOS, việc họp / gọi PH của MT cũ chưa làm | hai bộ việc cùng mở (5 HV; 4 HV bị gọi PH hai lần) | việc MT cũ chưa làm tự đóng "Thay bởi MTn"; họp đã xếp lịch thì giữ |
| I | MT mới hết SOS, việc họp / gọi PH của MT cũ còn mở | vẫn mở (10 HV, 18 việc) | như H |
| J | Nhảy số MT (MT2 huỷ, thi MT3) | theo hàng MT3 | như nay |
| K | Quản trị đổi quy chế giữa hai MT | mỗi lượt theo bản lúc lượt đó chốt | như nay |

H, I sửa N86 ("việc con giữ nguyên") riêng cho việc Phối hợp SOS chưa làm: cần chủ SP đồng ý.

## Các trường hợp khác
| # | Trường hợp | Đề xuất |
|---|---|---|
| 1 | Từ 2 PA đang chạy | chọn Thay thì tick PA nào bị thay; PA hết mốc tick sẵn |
| 2 | Đủ 3 PA (N157) | Chạy thêm mờ kèm lý do; Thay, Giữ vẫn chọn được |
| 3 | HV có hai Case cùng kỹ năng đang mở | hỏi MỘT lần, hiện PA của cả hai Case |
| 4 | HV SOS nhiều kỹ năng | mỗi kỹ năng một việc (N332) |
| 5 | PA cũ đang chờ Head duyệt | lựa chọn mới thay yêu cầu cũ; yêu cầu cũ tự rút |
| 6 | Case không còn PA chạy | không hỏi ba ô, vào thẳng Xác nhận PA quy chế như nay |
| 7 | MT mới hết SOS ở kỹ năng đó | như nay: PA sang Kết quả cuối |
| 8 | Case đã đóng rồi SOS lại | như nay: Case mới nối Case cũ |
| 9 | Vắng, kỹ năng bị huỷ | không hỏi (không có điểm) |
| 10 | Lộ trình mới | như nay: Case cũ tự đóng (N182) |

Cần kiểm lúc viết kế hoạch code: sửa điểm làm mất SOS khi GV chưa chọn / đã chọn · HV chuyển lớp giữa chừng (việc sang GV lớp mới) · HV KCK chuyển thành SOS.

## Gộp việc Case (N332)
Khoá gộp: loại việc + kỹ năng + lớp + lượt MT + loại PA (Kết quả PA thêm hạn). Chỉ gộp nhiều HV; không bao giờ gộp hai kỹ năng.
- Dòng "n HV" ở Công việc, Nhắc việc, hồ sơ lớp, panel nhóm, khối "PA đang chạy": theo khoá trên.
- "Xác nhận cả · n HV": chỉ HV cùng khoá; máy chủ cũng kiểm.
- "Dùng chung cho {kỹ năng}" ở Mô tả Case: **BỎ HẲN** (chủ SP 22/12), kể cả đường máy chủ. Mô tả đã chép từ trước giữ nguyên.
- PA Bổ trợ chung nhiều môn (FOU, sau Progress): hiện ghi một kết quả, máy chép sang mọi môn → **tách**: mỗi môn nội dung và kết quả riêng, một buổi vẫn dạy được nhiều môn. Bản chép: 10 nhóm, không nhóm nào còn mở.
- Không thuộc Case nên giữ như nay: Phối hợp SOS, Trao đổi với PH.

Hệ quả phải báo: GV thấy nhiều dòng hơn (Kết quả PA toàn web 249 → 316 dòng trên bản chép).

## Bước kế
Chủ SP duyệt → mockup màn Chọn PA (K10) → duyệt → kế hoạch code Đợt 11, sau Đợt 10.
