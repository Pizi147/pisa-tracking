# Tên việc ở cột Việc: rà 26/12 (N493 mục 3)

**1 · Quy tắc**
- Cột Việc = tên việc (1–4 từ, chữ thường) + **đầu việc chính in đậm** + tối đa một mẩu nhạt; ô kỹ năng [L R W S] và nhãn S1–S3, RP / WL cạnh tên HV giữ nguyên, chữ không lặp lại chúng.
- Mẩu nhạt chỉ để phân biệt hai dòng giống nhau: từ lớp nào, MT mấy, bậc nào, tuần của bài Test. Không ghi tuần vào lớp. Dòng "n HV" chỉ ghi phần mọi HV giống nhau, phần khác ở dòng từng HV khi mở ra.
- Chia theo hạn thì ghi đủ. Chia theo hạng mục thì bỏ đúng phần đầu mục đã nói, giữ phần kia (mục Chuyển lớp: "Trao đổi với PH từ MB FT 103"; mục Trao đổi với PH: "**Vi phạm** WL3"). Danh sách hẹp: bỏ mẩu nhạt, không bao giờ bỏ chữ đậm.

**2 · Bảng.** ⚠ = nay khó hiểu. "Nay ghi" đọc từ web demo ở Mọi việc; dòng có (vẽ thử) là loại demo không có, chèn dòng giả vào trình duyệt để xem chữ. Tệp: DSV = `web/src/modules/congViec/DanhSachViec.tsx`, MW = `server/src/worklist/mywork.ts`, GIAO = `server/src/worklist/giaoViec.ts`, TD = `web/src/modules/congViec/TabTheoDoi.tsx`, TQ = `shared/domain/tongQuan.ts`.

| Tên việc | Vai giữ | Đầu việc chính | Nay ghi | Đề xuất (một HV) | Đề xuất (n HV) | Danh sách hẹp | Chỗ quyết chữ |
|---|---|---|---|---|---|---|---|
| ⚠ Trao đổi với PH | TVV (HV chưa có TVV: Lead TVV) | Chuyển lớp | "Trao đổi với PH Từ MB FT 103"; 3 HV: "Trao đổi với PH vào W4 SEP" | Trao đổi với PH **Chuyển lớp** từ MB FT 103 (học lại: "học lại từ …") | như một HV nếu cùng lớp cũ; khác lớp cũ thì không mẩu | Trao đổi với PH **Chuyển lớp** | DSV:655-656, 713; `gopViec.ts`:114 |
| Trao đổi với PH | TVV | Vi phạm | "Vi phạm · WL3" | Trao đổi với PH **Vi phạm** WL3 (thêm "bổ sung", "đã thu hồi" khi có) | như trên nếu cùng bậc | Trao đổi với PH **Vi phạm** | `baoPhTvv.ts`:30 (shared) |
| ⚠ Trao đổi với PH | TVV | SOS | "MT2 · Phối hợp SOS" (đảo thứ tự) | Trao đổi với PH **SOS** MT2 | MT2 nếu cùng lượt | Trao đổi với PH **SOS** | DSV:555-570; `baoPhTvv.ts`:31 |
| Trao đổi với PH | TVV | Kết quả Final / Progress | "Kết quả Final"; "Kết quả Final · Chuyển lớp" | Trao đổi với PH **Kết quả Final** (gộp: "kèm chuyển lớp") | như trên | Trao đổi với PH **Kết quả Final** | `baoPhTvv.ts`:34 |
| Trao đổi với PH | TVV | Sau họp, Tình hình học, Nhắc nhở | "Meeting CX/GĐCN", "Tình hình học tập", "Nhắc nhở" (vẽ thử) | Trao đổi với PH **Kết quả họp** / **Tình hình học** / **Nhắc nhở** | như trên | giữ chữ đậm | `server/src/yThuc/baoPhTvv.ts`:1370-1420 |
| ⚠ Trao đổi với PH | TVV | Kết thúc học, Kết luận FT (việc tay máy tạo) | "Chuyển lớp Trao đổi với PH · {HV}" (sai lý do, lặp tên HV); "Trao đổi với PH kết luận FT · {HV}" (vẽ thử) | Trao đổi với PH **Kết thúc học** / **Kết luận FT** | mỗi HV một việc | giữ chữ đậm | DSV:616, 710; `tuyenChinh.ts`:47 |
| Trao đổi với PH | TVV | một HV nhiều nội dung cùng loại | "2 nội dung · Vi phạm · mới" (vẽ thử) | Trao đổi với PH **Vi phạm** 2 nội dung · mới | không gộp | giữ chữ đậm | DSV:613 |
| ⚠ Gán TVV | Head | như Trao đổi với PH | "Gán TVV vào W3 SEP"; "Gán TVV Lên lớp từ MB FOU 25" | Gán TVV **Chuyển lớp** từ MB FOU 25; Gán TVV **Kết quả Final** | như trên nếu giống hết | Gán TVV **Chuyển lớp** | TQ:289; DSV:656 |
| ⚠ Nhận thông tin | BPXL (không có: Head) | Chuyển lớp | BPXL thấy "Chuyển lớp W4 SEP"; CX, GĐCN thấy "Nhận thông tin W4 SEP" (cùng một việc) | Nhận thông tin **Chuyển lớp** từ MB FT 103 | như trên; nhiều lớp cũ thì "từ 2 lớp" | Nhận thông tin **Chuyển lớp** | GIAO:2870-2883; DSV:555, 713; MW:1092 |
| ⚠ Nhận thông tin | BPXL | Đổi GV | BPXL "Chuyển lớp W3 SEP · Đổi GV"; vai khác "Nhận thông tin W3 SEP · Đổi GV · Writing, Speaking" (vẽ thử) | Nhận thông tin **Đổi GV** [W S] | như trên (cả lớp) | Nhận thông tin **Đổi GV** | GIAO:2870-2883; TQ:239 |
| ⚠ Nhận thông tin | GVCN, BPXL | HV mới, Lớp mới, Lộ trình mới, Quay lại học, Tạm dừng | "Phân công Nhận thông tin", "Lộ trình Nhận thông tin", "Chuyển lớp Nhận thông tin" (HV quay lại, tạm dừng cũng ghi "Chuyển lớp") (vẽ thử) | Nhận thông tin **HV mới** / **Lộ trình mới** / **Quay lại học** / **Tạm dừng** | Nhận thông tin **HV mới**; lớp mới: ô HV "Cả lớp", Nhận thông tin **Lớp mới** | giữ chữ đậm | DSV:616, 710; `tuyenChinh.ts`:47; lý do có sẵn ở GIAO:2776 |
| ⚠ Xếp lịch họp | BPXL (không có: TVV, Head) | Vi phạm, SOS | BPXL "Vi phạm Xếp lịch họp", "Phối hợp SOS MT2 · Xếp lịch họp"; CX thấy trơn "Xếp lịch họp" | Xếp lịch họp với PH **Vi phạm** (không ghi bậc, N298 ⑤); Xếp lịch họp với HV **SOS** MT2 (N509) | như trên nếu cùng lượt | nay chỉ còn "Vi phạm", mất tên việc → Xếp lịch họp **Vi phạm** | MW:1092; GIAO:2939-2955; DSV:710 |
| ⚠ Kết quả họp | GĐCN (không có: CX, Head) | Vi phạm, SOS | "Kết quả họp"; "Kết quả họp MT2"; cạnh tên HV có nhãn "Meeting CX/GĐCN" | Kết quả họp với PH **Vi phạm**; Kết quả họp với HV **SOS** MT2 (N509); bỏ nhãn "Meeting CX/GĐCN" | như trên nếu cùng lượt | Kết quả họp **SOS** | GIAO:2939-2955; TQ:281 |
| ⚠ Bàn giao | GVCN, GV | Chuyển lớp, Đổi GV | "Bàn giao → MB BE 09"; đổi GV: "Bàn giao W, S · cho {GV mới}" (vẽ thử) | Bàn giao **Chuyển lớp** → MB BE 09; Bàn giao **Đổi GV** → {GV mới} [W S] | như trên; nhiều lớp mới thì không mẩu | Bàn giao **Đổi GV** | DSV:626-631; MW:1669-1698 |
| ⚠ Nhập điểm | GV, GVCN | MT n, Progress, Final, Checkpoint, MT cũ | "Mock Test MT1 W1 JUL [L R]"; "Progress W3 AUG [R]" (giống hệt dòng Mô tả Case); "MT cũ" | Nhập điểm **MT1** W1 JUL [L R]; Nhập điểm **Progress** W3 AUG [R]; Nhập điểm **MT cũ** | như trên | Nhập điểm **Progress** [R] | DSV:603, 710 |
| ⚠ Mô tả Case | GVCN, GV | MT n, Progress, Final, Case tự tạo | "Mô tả Case MT2 W3 AUG [L]"; bài lớp thường chỉ "Progress W2 SEP [L]"; tự tạo chỉ "Case tự tạo [R]" (vẽ thử) | Mô tả Case **MT2** W3 AUG [L]; Mô tả Case **Progress** W2 SEP [L]; Mô tả Case **Case tự tạo** [R] | như trên | Mô tả Case **Progress** [L] | DSV:710; MW:1160 |
| Thêm PA, Xác nhận PA, Chọn PA | GVCN, GV | như Mô tả Case | "**Thêm PA** **Progress** W3 AUG [R]" (cả hai cùng đậm) | Thêm PA **Progress** W3 AUG [R]; Thêm PA **Case tự tạo** [S] | như trên | Thêm PA **Progress** [R] | DSV:707 |
| Kết quả PA | GVCN, GV | MT n, Bổ trợ miễn phí, Case tự tạo | "Kết quả PA MT2 W1 SEP [R]"; "Kết quả PA Bổ trợ miễn phí [W S]" | Kết quả PA **MT2** W1 SEP [R]; Kết quả PA **Bổ trợ miễn phí** [W S] | như trên | Kết quả PA **MT2** [R] | DSV:710; MW:1560, 2010 |
| Phối hợp SOS, Chọn bước SOS | GVCN | MT n | "Phối hợp SOS MT2 W1 SEP · 0/2"; "Chọn bước SOS" | Phối hợp SOS **MT2** 0/2; Chọn bước SOS **MT2** | Chọn bước SOS (MT2 nếu cùng lượt) | Phối hợp SOS **MT2** 0/2 | DSV:694-707; MW:1977 |
| Việc con SOS đứng riêng | người được giao | SOS | "Trao đổi ngắn với HV" (vẽ thử), không nói SOS | Trao đổi ngắn với HV **SOS** MT2 | như trên | giữ **SOS** | GIAO:2916-2923 (chưa trả MT của lượt) |
| Xử lý, Ghi nhận / Xử lý | GVCN | Vi phạm | "Xử lý vi phạm GV ghi 3 vi phạm"; "Ghi nhận / Xử lý GV ghi 1 vi phạm" | Xử lý **3 vi phạm**; Ghi nhận / Xử lý **1 vi phạm** | Xử lý **Vi phạm** | Xử lý **3 vi phạm** | MW:2431-2436; DSV:633 |
| Xác nhận cấp bậc | GVCN | HV cũ | "Xác nhận cấp bậc vi phạm HV cũ" (dài) | Xác nhận cấp bậc **HV cũ** | như trên | như trên | TQ:282 |
| ⚠ Xếp lịch, Xếp lại, Nhập dự kiến thi | Head (giao được BPXL) | MT n, trùng tuần, vắng | "Lịch MT Xếp lịch MT1" (nói hai lần); 7 HV: "Lịch MT" | Xếp lịch **MT1**; Xếp lại **MT trùng tuần** MT1, 2; Xếp lại **MT vắng** MT2 [R]; Nhập dự kiến thi | Xếp lịch **MT3**; khác lượt: Xếp lịch **MT** | Xếp lịch **MT1** | DSV:710; `thieuMt.ts`:45; `mocQuyChe.ts`:60; MW:2177, 2192 |
| ⚠ Nhập KQ, Chọn bước tiếp | TVV | Thi thật | hai việc khác nhau cùng ghi "Thi thật 05/09/26" và "Thi thật 12/09/26 · Overall 7.0" | Nhập KQ **Thi thật** 05/09/26; Chọn bước tiếp **Thi thật** Overall 7.0 | Nhập KQ **Thi thật** | Chọn bước tiếp **Thi thật** | DSV:606-611 |
| ⚠ Chốt lộ trình | Head | (không trùng tên) | "Lộ trình" (đầu panel lại ghi "Chốt lộ trình"); "Lộ trình Chờ duyệt đề xuất" | việc cả lớp | Chốt lộ trình; có đề xuất: "1 chờ duyệt" | Chốt lộ trình | DSV:710; TQ:219; MW:1641 |
| Xét kỳ vọng | Head | Sau lên FT | "Xét kỳ vọng sau lên FT lên MB FT 105" (vẽ thử) | việc cả lớp | Xét kỳ vọng **Sau lên FT** MB FT 105 | Xét kỳ vọng **Sau lên FT** | MW:2453-2459 |
| ⚠ Phân công | Head | GV môn nào thiếu | "Phân công MT2" (mất tên môn) (vẽ thử) | Phân công **GV Reading** Case MT2; Phân công **GVCN** | như trên | Phân công **GV Reading** | DSV:713 (bỏ nhầm vì trùng tên mục); MW:2316 |
| ⚠ Báo cáo PH, Báo cáo PH quá hạn | GV, GVCN; quá hạn: Head | Progress, Final, tháng | cả hai: "Báo cáo PH W2 SEP · Progress"; CX thấy "W2 SEP · Viết · Progress" | việc cả lớp | Báo cáo PH **Progress** W2 SEP; Head: Báo cáo PH quá hạn **Progress** W2 SEP | Báo cáo PH **Progress** | `congViec.ts`:480 (`mauBaoCaoPh`); MW:2059, 2073 |
| Theo dõi báo cáo | Admin | Progress, Final, tháng | "Theo dõi Báo cáo Progress · W2 SEP" | việc nhiều lớp | Theo dõi báo cáo **Progress** W2 SEP | Theo dõi báo cáo **Progress** | DSV:814 |
| ⚠ Đang theo dõi: tuyến | mọi vai | Vi phạm, Phối hợp SOS, Chuyển lớp, Đổi GV | chỉ "Vi phạm", "Phối hợp SOS", "Chuyển lớp"; một lần chuyển lớp ra hai dòng (dòng tuyến và dòng "Chuyển lớp · MB FOU 22 → MB BE 09 · 4 HV") | **Vi phạm** WL3; **Phối hợp SOS** MT2; **Chuyển lớp** → MB BE 09 | **Chuyển lớp** → MB BE 09, một dòng | giữ chữ đậm | TD:55, 154-160; `server/src/yThuc/tuyen.ts`:294, 521, 777, 820 |
| ⚠ Đang theo dõi: việc lẻ | mọi vai | như danh sách | Nhận thông tin: ô HV ghi "Chuyển lớp", ô Việc trống; báo PH có hai cách gọi: "Trao đổi với PH về kết quả Test" và "Trao đổi với PH · Kết quả Progress" | dùng đúng chữ của danh sách | ô HV "n HV" | như danh sách | TD:160; GIAO:3237; `tuyen.ts`:521 |

**3 · Không đổi:** Nhận Case (một HV: "từ {GV cũ}") · Tình hình học · Sửa vi phạm (tên vi phạm hoặc bậc) · Thực hiện xử lý · Bổ sung hồ sơ (thiếu gì) · MT sau ngày thi · Chấm Speaking chung · Duyệt hạn · việc giao tay (tên người gõ + tên mục nhạt; tên người dùng tự đặt lại luôn thắng, N167).

**4 · Bốn lỗi gốc, sửa một chỗ là hết phần lớn bảng**
- DSV:713 bỏ mẩu trùng tên mục kể cả khi đầu mục là khoảng hạn → mất chữ "Chuyển lớp", chỉ còn "vào W4 SEP", "Từ MB FT 103"; Phân công mất tên môn.
- MW:1092 `chiGiao` (người chỉ có việc được giao, như BPXL) không gắn tên ngắn như MW:2586 → BPXL đọc chữ khác CX, GĐCN cho cùng một việc.
- DSV:710 không ghi tên việc khi lượt là Progress / Final / Checkpoint hoặc Case tự tạo → Nhập điểm và Mô tả Case giống hệt nhau.
- `tuyenChinh.ts`:47 cho Quay lại học, Tạm dừng, Kết thúc học vào mục Chuyển lớp, dòng lấy tên mục làm lý do → sai lý do. Mục giữ, lý do lấy từ tên việc chính.
- Đề xuất: một hàm trả (tên việc, đầu việc, mẩu nhạt) cạnh `tenNganViec` (TQ:289), mọi chỗ ở mục 5 cùng gọi. Khoá gộp "n HV" (`gopViec.ts`:283) đọc tên việc nên Xếp lịch và Nhập dự kiến thi tự tách dòng. Nhận thông tin cần thêm lớp cũ vào câu đọc (GIAO:2686), không thêm câu.

**5 · Chỗ khác phải đổi cùng chữ** (đầu panel đã mở xem; phần còn lại đọc mã)
- **Đầu panel:** báo PH Chuyển lớp ghi "Vào W4 SEP" (`PanelBaoPhTvv.tsx`:217) → "**Chuyển lớp** từ …"; báo PH Kết quả Final và Xếp lịch họp vi phạm chưa ghi lý do nào; Nhận thông tin "BPXL nhận thông tin · … · vào W4 SEP" (`PanelNhanTin.tsx`:52-65), tuần vào đã có ở bảng HV; nhiều HV: `PanelBaoPhNhieu.tsx`:98; "Lịch MT" → "Xếp lịch"; "Vi phạm bị trả lại" → "Sửa vi phạm" (cùng tên danh sách).
- **Chuông, hộp báo giao việc:** `viecSeGiao.ts`:12, `tinLuotChuyen.ts`:23, `lienPhongBan.ts`:578, `phanCongGv.ts`:422.
- **Nhắc việc:** tên nhóm ở `chuong.ts`:17, 120-124; Nhận thông tin, Xếp lịch họp, Kết quả họp, Bàn giao phải tách nhóm theo đầu việc.
- **Thư nhắc:** `server/src/ops/thuNhacViec.ts`:47, nay "Trao đổi với PH", "Nhận thông tin", "Xếp lịch họp" không có lý do.
- **Tuyến:** giữ tên bước có vai (`tenBuoc.ts`:9, N109 ⑦), không thêm lý do vì đầu tuyến đã nói.
- **Khác:** nút "Tiếp: …" và "Quay lại" (`tenBoEm`, DSV), bản tiếng Anh `shared/i18n/en`, hướng dẫn, phép kiểm `prCvM1`, `prDot16c`, `prDot13`, `prDot24a`, `prDot24c`, `hanBpxl`.

**6 · PTA chọn theo khuyến nghị 26/12 (vẽ vào mockup, chủ SP xem lại khi duyệt; hai ý đầu sửa N401 ⑧ và N358)**
- Sửa N401 ⑧: chuông, hộp báo ghi "Nhận thông tin · Chuyển lớp" thay cho "Chuyển lớp" trơn, để cùng tên với danh sách.
- Đang theo dõi thêm một mẩu (bậc, MT, lớp mới). N358 chỉ cho tên việc chính; không thêm thì hai dòng "Vi phạm" của một HV không phân biệt được.
- Báo PH Chuyển lớp: bỏ tuần khỏi khoá gộp (`gopViec.ts`:153). Nay cùng lớp mới mà khác tuần vào thì ra hai dòng; bỏ chữ tuần là hai dòng giống nhau. Panel nhiều HV đã ghi riêng tuần của HV khác tuần.
- Đang theo dõi: một lần chuyển lớp chỉ giữ dòng tuyến, bỏ dòng việc chính trùng.
