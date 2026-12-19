# v44 · Tuyến gọn + Vi phạm (N280 ③ ④, N282, N283) — truy vết, thao tác, [XM]

Mockup: `thiet-ke/v44/v44.html` (mục lục, thanh chọn phần C · D · E · F) · `khung.html?k=<mã>` (một khung 1440 tối).
Tệp: `khuon.js` (thân trang web thật, main f052b17ef, chụp trên bản chép `mig.sqlite` 19/12/26, tên giả) · `web-nen.css` (CSS web) · `v44.css` + `v44.js` (phần đổi).
Nguồn: `docs/superpowers/specs/2026-12-19-tuyen-vi-pham/ke-hoach.md` mục 1 ③ ④, 2 ③ ④.1–④.4, 4 (XM-1..3 chủ SP trả lời 19/12) · plan.md N280, N279, N278 ④, N273 c4, N267, N251, N246, N238, N158, N126, N63 ⑤.
Hôm nay (demo): thứ Bảy 19/12/26 · W3 DEC. Ảnh duyệt ở scratchpad, KHÔNG commit (K14).

## 1. Nhìn từ từng vai (Intent — trước khi vẽ)

| Vai | Mở để | Cần thấy | Nay thừa / thiếu | Trên mockup |
|---|---|---|---|---|
| TVV (việc con "Trao đổi với PH · Meeting") | Gọi PH báo kết quả / lịch họp, ghi PH nói gì, xong | Lịch họp đã xếp (để báo PH) · ô Kết quả · ô Hoàn thành | Thừa: khối Xếp lịch họp, khối GĐCN/CX ghi kết quả (sửa được), Case & phương án, nút "Kết quả · Đã báo PH" trùng Hoàn thành | C2: khối việc riêng có ô Hoàn thành; MỘT dòng chỉ đọc "Lịch họp"; Kết quả + Ngày gọi; Tuyến; Bình luận; Nhật ký |
| BPXL (việc con "Xếp lịch họp") | Chốt ngày giờ họp | Ngày giờ · ghi chú · Hoàn thành | Nay chung panel với bước khác | C3: chỉ phần xếp lịch; không thấy Ý thức / Case (N63 ⑤) |
| GĐCN / CX (việc con "Ghi kết quả họp") | Ghi kết quả họp, xong | Lịch họp (chỉ đọc) · ô Kết quả · Hoàn thành | — | C4 (đã xong): kết quả vẫn sửa, ✓ Hoàn thành bỏ được (K5, N251) |
| GVCN (việc chính SOS) | Nắm cả ca SOS, giao / theo dõi từng bước | Mô tả SOS, Case & PA, Tuyến đủ bước | Không đổi — đây là chỗ "thông tin chung" | C1: giữ khung web, Tuyến bấm từng bước mở việc con (N126 ①) |
| Người trong tuyến mở việc con người khác | Xem bước đó tới đâu | Đủ nội dung, chỉ đọc (N267) | — | C5: GVCN mở việc TVV đã xong: chỉ đọc + "Chỉ xem · …" ở chân |
| TVV (việc con vi phạm) | Báo PH đúng nội dung GVCN đã xử lý | Mô tả GVCN mới nhất + vi phạm đã xử lý (N278 ④) | Thừa: khối sửa của GVCN | C6: một khối chỉ đọc "Nội dung báo PH" (vi phạm + mô tả GVCN) + Kết quả + Hoàn thành |
| GVCN (hồ sơ HV) | Biết em còn gì chưa xong về vi phạm, xử lý | Mọi vi phạm chưa xong ở một chỗ; lịch sử riêng | Nay đã ghi nhận / nhắc nhở rơi thẳng Lịch sử → mất dấu; Tình hình học tập lẫn chung | D1–D2: hai tab con như hồ sơ lớp; "Vi phạm đang chờ" gồm cả ghi nhận / nhắc nhở / lần đang đi |
| Head | Theo dõi, duyệt | Như GVCN (không nút Ghi nhận / Xử lý của GVCN) | — | D3 (không có gì đang chờ) |
| TVV (hồ sơ HV) | Biết việc báo PH của mình | Lần xử lý đang chờ mình | — | D4: "Hỏi tình hình" ở tab Tình hình học tập; ở đang chờ dòng "Chờ bạn báo PH" |
| BPXL (hồ sơ HV) | Xếp lịch họp | Chỉ Phối hợp SOS (N63 ⑤) | — | D5: giữ một tab "Phối hợp SOS" |
| GVCN (hồ sơ lớp) | Quyết vi phạm cả lớp | Chờ bạn quyết · HV còn vi phạm đang chờ · HV khác | Nay "Các HV khác" trộn đã ghi nhận lẫn xong | D6 |
| GVCN (bấm dòng Lịch sử) | Xem lại / sửa một lần xử lý | Cùng panel việc lúc làm (N238 / N251) | Nay `XemXuLyPanel` khung khác, "Đã thực hiện · Sửa", "Chưa thực hiện" khó hiểu | E1–E4 |
| GVCN ghi vi phạm 1 HV | Ghi xong xử lý luôn | Nút "Lưu và xử lý" ngay chân | Nay phải đóng, tìm lại HV, mở Xử lý | F1 → F5 cùng panel |

## 2. Bảng truy vết: ý → khung → thành phần (BỎ / GIỮ)

| Ý (ke-hoach / N280) | Khung | Thành phần trong mockup |
|---|---|---|
| ③ việc con nào ra việc con nấy | C2, C3, C4, C6 | Đầu: "‹ Quay lại việc chính" · tên việc con · HV · lớp (GIỮ khung web) |
| ③ khối việc của RIÊNG việc con | C2–C7 | `kgv co-ht`: ô **Hoàn thành** · Phụ trách · Hạn (+ Khẩn cấp) · Theo dõi — một hàng, như việc tay |
| ③ phần riêng của bước | C2 / C6 (TVV) · C3 (BPXL) · C4 (GĐCN/CX) | TVV: Kết quả (ô soạn, bắt buộc như nay) + Ngày gọi (`ONgay`) · BPXL: Ngày họp + Giờ + Ghi chú · GĐCN/CX: Kết quả họp |
| ③ thông tin bước khác cần để làm = MỘT dòng chỉ đọc | C2, C4, C5, C7 (C7: "Chưa xếp") | `Lịch họp · T4 23/12/26 18:00 · Phòng 2 · Họp với Hoàng Lan Anh` (một dòng, không sửa; "Phòng 2" là nguyên Ghi chú BPXL gõ). SOS thêm một dòng `MT4 · Overall · kỳ vọng · lệch từng kỹ năng · SOS 3` để TVV có số đọc cho PH mà không phải quay lại việc chính |
| ③ các lúc khác của việc con | C8, C9, C10, C11 | C8: bấm Hoàn thành khi Kết quả trống → câu chặn dưới nút + ô viền đỏ (web có sẵn; rút "Ghi Kết quả trước khi Hoàn thành." còn **"Thiếu Kết quả"** để cột khối việc không giãn) · C9: vừa xong, ngày xong cạnh ✓, toast Hoàn tác, "Việc tiếp ›" · C10: lần xử lý đang xin thu hồi → dòng vàng `Thu hồi · Chờ Head duyệt` + lý do · C11: **ĐỀ XUẤT** của [XM] 8, chưa phải luật |
| ③ BỎ khỏi việc con | C2 | BỎ: khối "Xếp lịch họp" · khối "GĐCN/CX ghi kết quả họp" (sửa được) · "Case & phương án" · Mô tả SOS chung · nút "Kết quả · Đã báo PH" |
| XM-3 chỉ ô kết quả + ô Hoàn thành | C2, C4, C6 | Chân: Đóng · Lưu · Lưu · việc tiếp › (GIỮ). Xong = bấm ô Hoàn thành (base.vn) → "✓ Hoàn thành · ngày · người" + Hoàn tác (K5). Không còn "Đã báo PH" |
| ③ Tuyến · Bình luận · Nhật ký | C1–C7 | GIỮ khung web; bước của panel đang mở có chip "Việc này"; bước khác bấm được mở việc con (N126 ①); "Cùng lúc · 4 bước" (N273 c4) |
| ③ người chỉ xem | C5 | Mọi ô chỉ đọc, ô Hoàn thành chỉ hiện trạng thái; chân "Chỉ xem · {người}, Head hoặc QT làm" (mẫu web) |
| ③ việc chính SOS giữ thông tin chung | C1 | GIỮ: Mô tả việc chính · Case & phương án · Tuyến · Việc con · Bình luận · Nhật ký |
| ④.2 hồ sơ HV hai tab con như hồ sơ lớp | D1, D2 | Tab con "Vi phạm / Nhắc nhở" · "Tình hình học tập" (đúng tên hồ sơ lớp, K6). BỎ tab con "Phối hợp SOS" (vào tab 2) |
| ④.2 tab 1 | D1, D3, D4 | Cấp bậc (+ Sửa cấp bậc theo quyền) · "+ Vi phạm / Nhắc nhở" · **Vi phạm đang chờ** · Lịch sử vi phạm (lọc Tất cả · Vi phạm · Nhắc nhở; BỎ lọc "Tình hình") |
| ④.2 tab 2 | D2 | "Hỏi tình hình" / "Báo tình hình" (theo quyền) · Tình hình đang mở · SOS / Phối hợp (khung web Phối hợp SOS) · Lịch sử tình hình |
| ④.1 Vi phạm đang chờ có gì | D1 | Dòng: chờ GVCN quyết · đã ghi nhận (≤ 30 ngày, chưa vào lần) · nhắc nhở · GVCN tự ghi · lần xử lý đang đi (chờ Head / chờ TVV báo PH / xin thu hồi). Cột giữ: Ngày · Vấn đề · Đã xử lý · Bước đang làm · Hạn |
| ④.1a quá 30 ngày → Lịch sử | D1 | Dòng ghi nhận cũ 10/11 nằm ở Lịch sử, kết quả "Đã ghi nhận" (mờ) |
| ④.1b xong = TVV báo PH có kết quả | D1, E1 | Lần 26/11 ở Lịch sử có ✓ Trao đổi với PH 27/11; lần 15/12 (chờ TVV) vẫn ở đang chờ |
| ④.1 hồ sơ lớp cùng luật | D6 | "Chờ bạn quyết" (GIỮ) · **"Vi phạm đang chờ"** (HV còn ghi nhận / nhắc nhở / lần đang đi) · "Các HV khác" (chỉ Lịch sử) |
| N63 ⑤ vai không xem Ý thức | D5 | BPXL: một tab "Phối hợp SOS" như nay + "Việc cần làm · Xếp lịch họp" (khối web, N282); không lộ vi phạm |
| ④.4 bấm dòng Lịch sử / đang chờ → panel việc Xử lý vi phạm | E1 đã xong · E2 chờ Head · E3 chờ báo PH và họp · E4 đang xin thu hồi · E5 chỉ xem | Khung `XuLyDaXong` (KhungPanel "Xử lý · {HV}" · khối việc · Mô tả · khối vi phạm · Tệp · Tuyến · Việc con · Bình luận · Nhật ký) |
| ④.4 khối việc của "Xử lý vi phạm" | E1, E3–E5 | Dòng trạng thái "✓ Hoàn thành" chỉ là CHỮ, không bấm: loại việc này có luồng riêng (N105, `LOAI_HOAN_THANH`), muốn làm lại thì Thu hồi…. E2 chưa xong: không có dòng này, như web |
| ④.4 chuyển thao tác của XemXuLyPanel | E1–E4 | Sửa vi phạm (từng dòng, "Sửa" khi rê) · Thu hồi… / Rút yêu cầu thu hồi · Rút đề xuất · Sửa mô tả (bấm thẳng ô Mô tả, K4) · + Tệp / + Liên kết — theo quyền máy chủ |
| ④.4 BỎ Đã / Chưa thực hiện | E1 | BỎ khối "Đã thực hiện · Sửa · Ngày thực hiện · Người thực hiện" và nút "Chưa thực hiện". Dữ liệu cũ → Nhật ký "Đã thực hiện · 26/11/26 · Trần Thu Hà" |
| ④.3 Lưu và xử lý (GVCN, 1 HV, Vi phạm) | F1 | Chân: Đóng · **Lưu và xử lý** · Lưu vi phạm (chính) |
| ④.3 không nút khi nhiều HV / GV khác / Chỉ nhắc nhở | F2, F3, F4 | Chân như nay: Đóng · Lưu vi phạm (Lưu nhắc nhở) |
| ④.3 cùng panel đổi sang Xử lý | F5 | Toast "Đã lưu vi phạm · Hoàn tác"; panel đổi nội dung → Xử lý vi phạm: vi phạm vừa ghi (tích sẵn, chip "Vừa ghi") + chờ quyết (tích sẵn) + đã ghi nhận / nhắc nhở (bỏ tích, tích được). Không lồng panel, không đổi trang |

| N282 lần xử lý có Meeting | C7, C10, E3, E4, D1, D4, D6 | Tuyến 5 bước: GV ghi · Ghi nhận / Xử lý · **Cùng lúc · 3 bước**: TVV trao đổi với PH, BPXL xếp lịch họp, GĐCN/CX ghi kết quả họp. Không thứ tự: C7 TVV làm được khi lịch họp "Chưa xếp". E4, C10 thêm bước "Thu hồi · Head duyệt" như web (`tuyen.ts`). Ở danh sách đang chờ: bước đang làm + "+2 bước" |
| N283 "+ Việc con" mọi trạng thái | C1–C7, E1–E4 | Nút ngay dưới Tuyến, trước Bình luận; có cả ở việc đã xong (C4, C5, E1). E5 KHÔNG có: GV bộ môn không phụ trách, không quản lý (N283, quyền máy chủ) |
| TVV nói gì với PH, xem ngay ở lần xử lý | E1 | Bước "TVV trao đổi với PH" đã xong có nút xổ, mở ra dòng Kết quả (kiểu `li.nd` web) |
| Nhãn dòng đang chờ nói đang chờ gì | D1, D3, D4, D6 | "Đã xử lý" → "Chờ báo PH" / "Chờ báo PH, họp" / "Chờ Head duyệt" / "Chờ duyệt thu hồi"; cột "Vấn đề" → "Vi phạm" (một tên ở hồ sơ HV và lớp, K6) |
| Số trên tab con | D1–D4, D6 | Số = số dòng đang chờ (hồ sơ lớp: số HV, mỗi HV tính một lần); vàng khi có dòng gần hạn |

**GIỮ nguyên mọi phần trang không vẽ lại:** thanh điều hướng, đầu hồ sơ HV (ô điểm, Việc cần làm), danh sách Công việc bên trái, đầu hồ sơ lớp.

## 3. Bảng thao tác TRƯỚC → SAU (K11)

| Thao tác | Trước | Sau |
|---|---|---|
| TVV xong việc Meeting / báo PH | Chọn "Kết quả · Đã báo PH" + Lưu (ô Hoàn thành riêng ở khối "Trao đổi với PH") | Ghi Kết quả → bấm ô **Hoàn thành** (một chỗ). Hoàn tác tại ô |
| TVV xem lịch họp | Khối Xếp lịch họp đầy đủ (sửa được nếu có quyền) | Một dòng chỉ đọc; muốn sửa → bấm bước "BPXL xếp lịch họp" ở Tuyến |
| GĐCN/CX ghi kết quả họp từ việc TVV | Sửa được ngay trong panel TVV | Chỉ ở việc con của GĐCN/CX (bấm bước ở Tuyến) |
| Xem Case & PA từ việc con | Khối gập trong việc con | "‹ Quay lại việc chính" → Case & PA ở việc chính |
| Mở tab Phối hợp SOS của HV | Tab con "Phối hợp SOS" | Tab con "Tình hình học tập" (mục SOS / Phối hợp); link cũ `sub=phoi-hop` mở tab này |
| Báo / Hỏi tình hình ở hồ sơ HV | Nút trong ô Cấp bậc (tab Ý thức) | Nút đầu tab "Tình hình học tập" |
| Xem đã ghi nhận / nhắc nhở gần đây | Lịch sử | Vi phạm đang chờ (≤ 30 ngày, tới khi vào lần xử lý) |
| Bấm dòng Lịch sử | `XemXuLyPanel` | Panel việc Xử lý vi phạm (cùng khung lúc làm) |
| Sửa ngày / người thực hiện | "Đã thực hiện · Sửa" | BỎ (chủ SP); dữ liệu cũ ở Nhật ký |
| "Chưa thực hiện" | Nút ở hồ sơ / panel | BỎ (chủ SP) |
| Sửa vi phạm / Thu hồi… / Rút đề xuất / Tệp từ lần xử lý | `XemXuLyPanel` | Panel việc Xử lý vi phạm, cùng quyền |
| GVCN ghi rồi xử lý | Lưu → đóng → bấm "Xử lý" ở hồ sơ | "Lưu và xử lý" → cùng panel |
| Lọc "Tình hình" ở Lịch sử vi phạm | Có | Chuyển sang Lịch sử tình hình (tab 2) |

Không mất thao tác nào ngoài hai thao tác chủ SP bảo bỏ (Đã / Chưa thực hiện).

## 4. [XM] cho chủ SP (mỗi câu một khuyến nghị)

1. **Nút "Tuyến ›" (PR-75) trong việc con đã có khối Tuyến** — khuyến nghị: **không hiện** ở việc con một nội dung (đã có khối Tuyến ngay dưới, hai lối vào cùng chỗ là thừa — K4); "Tuyến ›" chỉ ở thẻ nội dung của việc gộp nhiều nội dung / nhiều HV.
2. **Form Xử lý còn "Ngày *" + "Người thực hiện *"** (F5) — khuyến nghị: **bỏ luôn**, ngày = ngày lưu, người = người lưu (chủ SP đã nói Đã / Chưa thực hiện thừa). Mockup vẽ GIỮ như web vì chưa có lời chủ SP.
3. **Nút chính ở chân panel ghi vi phạm của GVCN** — khuyến nghị: "Lưu vi phạm" vẫn là nút chính (giữ thói quen cũ, ít bấm nhầm), "Lưu và xử lý" nút thường bên trái.
4. **Đã ghi nhận / nhắc nhở trong cụm Xử lý** — khuyến nghị (ke-hoach ④.1, PTA đề xuất): hiện trong cụm, **không tích sẵn**, tích được; vi phạm chờ quyết + vi phạm vừa ghi tích sẵn.
5. **TVV việc con vi phạm cần nội dung GVCN (N278 ④)** — khuyến nghị: giữ một khối chỉ đọc gọn "Nội dung báo PH" (vi phạm + mô tả GVCN) vì đây là thứ TVV phải đọc cho PH, không phải khối sửa của bước khác.
6. **Tên ô chữ GVCN viết ở form Xử lý** (F5, nay "Ghi chú xử lý") — chữ này chính là thứ TVV đọc cho PH — khuyến nghị: đổi thành **"Mô tả cho TVV"** (mockup đã vẽ vậy).
7. **GVCN đang xin thu hồi lần xử lý, việc của TVV / BPXL / GĐCN/CX có tạm dừng không?** (C10) — khuyến nghị: **không khoá**, chỉ hiện dòng vàng "Chờ Head duyệt thu hồi" để người làm tự chờ (K3, K5).
8. **Ghi Kết quả rồi bấm "Lưu · việc tiếp" mà quên ô Hoàn thành** — khuyến nghị: vẫn lưu, sang việc tiếp, toast "Đã lưu, chưa hoàn thành · {HV}" có nút **Hoàn thành** (không tự tích hộ, không chặn). Vẽ ở C11.

## 5. Ghi cho PTA / session code

- **Khung thêm so với đề bài:** C7 (việc con vi phạm có Meeting, N282), E5 (người chỉ xem lần xử lý), C8 · C9 · C10 (thiếu Kết quả, vừa xong, đang xin thu hồi), C11 (đề xuất của [XM] 8).
- **Góp ý nền web, KHÔNG sửa trong v44:** dòng danh sách `role="button"` chứa nút con; thang cấp bậc `<ol role="img">`; nút Đóng ở chân panel lúc trái lúc phải (người xem / người làm); `.tn-ds > li.nd` dính viền của lớp `.nd` khối Nội dung (v44.css đã gỡ, PR-79 nên gỡ trong index.css).
- **C5 "+ Việc con" cho GVCN** đang xem việc của TVV: vẽ theo đề bài "mọi khung C", hiểu là GVCN giữ việc chính của tuyến. Quyền máy chủ nay (`giaoViec.ts` `quanViecCon`) chỉ cho người phụ trách CHÍNH việc đó + người quản lý. PTA chốt ở PR-79: mở thêm cho người giữ việc chính, hay bỏ nút ở C5.
- **"Xong" của lần xử lý có Meeting** = báo PH và họp đều xong (N282). E3 nằm ở "Vi phạm đang chờ" dù phần của GVCN đã "✓ Hoàn thành".
- Dữ liệu trong khung là giả, không lấy từ HV thật.
- **Tên mở được panel việc** ở Lịch sử vi phạm / Lịch sử tình hình: gạch chân mờ sẵn (`.mo-lan`), không đợi rê.
- **Lý do xin thu hồi** hiện ngay cạnh "Chờ Head duyệt thu hồi" (E4, C10): người làm việc con biết có nên gọi PH hay chờ.
- **Góp ý chưa vẽ, PTA cân nhắc:** "Vi phạm đang chờ" gồm cả ghi nhận / nhắc nhở (N280 ④.1 đã chốt, giữ) · D6 cột Hạn đứng trước Bước đang làm theo bảng "Chờ bạn quyết" ngay trên · D2 "2 bước cùng lúc +1 bước" là chữ của web · F5 ô Mô tả là câu máy ghi, "Để trống: máy ghi Report 5…" thì TVV nhận câu trống nội dung · chỗ đính tệp có ba tên (Tệp đính kèm / Tệp hoặc liên kết / Thêm) · chip môn W2 đứng cạnh tuần W3 DEC dễ đọc nhầm · GV bộ môn vẫn thấy "Sửa cấp bậc".
- **Người chấm nêu thêm, để PTA / PR sau:** E3–E5 "✓ Hoàn thành · còn 3 việc con" (chữ web) dễ hiểu là xong hết · cột Ngày ở D1 là ngày của lần xử lý, không phải ngày vi phạm (ngày vi phạm ghi ngay cạnh tên) · tiêu đề panel của việc con và của lần xử lý xếp khác thứ tự (theo web) · khung lưu hỏng không vẽ, giữ như web.
- Màn Head duyệt đề xuất / thu hồi không đổi nên không vẽ.

## 6. Soát unslop (polish, sau impeccable)

- Không có: màu chuyển, quầng sáng, emoji, chữ hoa giãn, chuyển động thừa, câu quảng cáo.
- Đã sửa: khoảng cách và chiều cao lẻ (39,6 / 34 px → 40 / 36) · cột nhãn các dòng chỉ đọc rộng bằng nhau (64 px) nên giá trị thẳng một cột · dòng chỉ đọc liền nhau cách 8 px, mục cách 16 px · ô Hoàn thành không dính mép khối khi có ngày bên dưới · số việc ở tiêu đề, tab và thanh điều hướng khớp nhau.
- **Chủ SP duyệt 20/12 cả ba đề xuất + "sửa những chỗ tương tự nữa"**, đã áp vào v44 (`gon()` trong `v44.js`, cuối `v44.css`; thư mục `v44-de-xuat` đã gộp nên bỏ):

| Ý duyệt | Chỗ đề xuất | Chỗ tương tự sửa thêm |
|---|---|---|
| Điểm màu trắng, đỏ chỉ ở phần lệch, bỏ ✗ | 6 thẻ điểm hồ sơ HV (D1–D5, nền E / F) | Không còn chỗ nào khác trong 27 khung |
| Hộp nhỏ thành chữ, dòng thấp lại | Hồ sơ lớp: bậc cạnh tên, "Lịch sử · n ›" là chữ bấm được (D6) | "Việc cần làm" ở hồ sơ HV: lý do là chữ cạnh tên việc, dòng 56 → 44 px (D1, D2, D4, D5) |
| Nút cùng hàng cùng kiểu | "Đang theo dõi" (C) | "+ Task" cao bằng nút bên cạnh (C, D6, F2) · mọi nút chân panel cao 36 · Nhóm và Môn cùng kiểu ô chọn, cao 32, bo 8 · thẻ HV đã chọn và "+ Học viên" bo 8 (F) |

- Giữ nguyên: ô "Hoàn thành" bo tròn, vì là ô trạng thái dùng chung mọi panel việc, không phải nút trong hàng.
- **Cho PR code:** thẻ điểm, "Việc cần làm", "+ Task", "Đang theo dõi", chân panel là thành phần dùng chung, sửa một chỗ thì mọi màn dùng nó đổi theo. Không bớt thao tác nào. Trình đọc màn hình vẫn đọc "Dưới kỳ vọng" (giữ `aria-label`).

## 7. Điểm

- impeccable critique: 27 → 28 → **30/40** (người chấm riêng, 3 vòng), không P0; còn 1 P1 = [XM] 8. **Chưa đạt mốc 35**: phần trừ còn lại nằm ở nền web và các câu [XM] 2, 6, 7, 8.
- impeccable audit: **17/20**, không P0 / P1 của phần v44. Tương phản ≥ 4,5:1.
