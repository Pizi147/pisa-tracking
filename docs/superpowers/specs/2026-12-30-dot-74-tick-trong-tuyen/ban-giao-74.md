# Bàn giao Đợt 74 · Bấm ô tròn trong Tuyến (N574) + phân biệt hai việc Trao đổi với PH

Nhánh `claude/dot-74-tick-trong-tuyen-070a53`, gốc `9701df834`. Không mở PR. Chưa chạy `npm run check` đầy đủ (PTA chạy khi ghép với Đợt 71k). Không chạm tệp nào Đợt 71k đang sửa.

## Trước và sau, theo cái thấy trên màn

| Chỗ | Trước | Sau |
|---|---|---|
| Ô tròn của bước | chỉ để nhìn | người bấm được Hoàn thành ở khung của việc đó thì bấm thẳng vào ô: xong, bấm lại là mở lại |
| Hình ô bấm được | như mọi ô | viền sáng hơn; rê vào hiện ✓ mờ, con trỏ tay; Tab tới có viền; tên đọc màn "Hoàn thành {việc}" / "Mở lại {việc}" |
| Bước thiếu Kết quả bắt buộc | phải mở khung | ô Kết quả mở ngay dưới dòng, chữ tự lưu, nút Hoàn thành; để trống thì báo "Ghi Kết quả trước khi Hoàn thành." |
| Sau khi bấm | | "Hoàn thành · {việc} · Hoàn tác"; Tuyến, "Xong x/y", dòng trong danh sách và số ở menu đổi ngay |
| Bước của việc đang mở | nút ở đầu khung | thêm ô tròn, làm y như nút đó, hai chỗ luôn khớp |
| Danh sách: một HV có hai việc Trao đổi với PH cùng nguồn | hai dòng giống hệt | mỗi dòng thêm mấy chữ đầu của nội dung, hoặc tên vi phạm; vẫn trùng thì kèm ngày |

## Loại bước × ai bấm được

Máy chủ tính bằng chính phép kiểm của nút Hoàn thành (`coTheHoanThanh`, `coTheXongVh`), gửi kèm từng bước (`ht`). Web chỉ đọc cờ.

| Bước | Ai bấm được | Cần Kết quả | Bấm lại để mở | Kéo theo |
|---|---|---|---|---|
| Việc con giao tay | người nhận, người giữ việc chính, Head, Quản trị, CX, Lead BPXL làm thay | không | được | việc con cuối xong thì việc chính tự xong, hộp hỏi "Để mở / Hoàn thành" như cũ |
| Trao đổi với PH | người phụ trách, TVV của HV, TVV cùng chi nhánh, Head, Quản trị | có | được | đóng yêu cầu GV sửa đang chờ; tin "Có kết quả" |
| Phối hợp SOS | người phụ trách (cả người giữ lúc đến hạn), GVCN, Head, Quản trị | có, đủ độ dài theo loại | được | như nút ở khung |
| Xếp lịch họp | người phụ trách, Head, Quản trị, CX, Lead BPXL | không | được, trừ khi đã tự xong theo Kết quả họp (N67) | |
| Kết quả họp | người phụ trách, Head, Quản trị, CX, TVV của HV hoặc cùng chi nhánh | có | được | Xếp lịch họp tự xong |
| Tình hình học tập | GVCN hoặc người phụ trách, Head, Quản trị | có | được | như nút ở khung |
| Nhận thông tin | người phụ trách, Lead BPXL, Head, Quản trị, CX | không | được | |

Thêm cho mọi loại: người phụ trách lúc xong vẫn mở lại được sau khi việc đổi người.

**Ô chỉ để xem:** bước chưa sinh việc, đã bỏ, chờ duyệt bỏ; bước gộp nhiều HV (N374); bước làm bằng thao tác riêng (N105); GVCN chọn bước SOS; Head chỉ gán TVV; dòng cũ "Chưa liên hệ được"; việc của lần xử lý đã thu hồi; Xếp lịch họp đã tự xong; thẻ Chờ duyệt; lúc đang chọn bước. Người chỉ theo dõi, GV bộ môn, Head chi nhánh khác: không có ô bấm.

## PTA cần biết
1. **Panel Case và Bàn giao cũng bấm được.** Kế hoạch có nêu hai nơi này là chỗ Tuyến hiện ra nhưng không xếp vào nhóm "cho bấm" hay "chỉ xem". Tôi để bấm được vì cùng một khối và cùng quyền. Muốn chỉ xem thì thêm `chiXem` ở hai chỗ gọi.
2. **Khung có ô trạng thái riêng từng HV** (bảng Phối hợp): ô tròn của bước đi đường chung, không đi qua ô trạng thái đó. Kết quả ghi như nhau.
3. **Hai dòng Trao đổi với PH:** ca thật là hai việc "Tình hình học" cùng người gửi, cùng ngày, cùng hạn, nên nguồn và bậc không phân biệt được; phải lấy chữ trong nội dung, bắt đầu từ chỗ hai nội dung khác nhau, tối đa 40 ký tự. Chỉ hiện khi một HV có từ hai việc cùng nguồn. Không gộp (N572), dòng "n HV" giữ nguyên (N409).
4. Một lần bấm ở trang Công việc tải lại danh sách một lần để dòng và số ở menu đúng ngay, theo cách làm việc khác trong khung (N552).

## Câu hỏi logic (K19)

| Câu | Trả lời | Phép kiểm |
|---|---|---|
| B4 · việc chính và việc con | độc lập như cũ; xong việc con cuối thì việc chính tự xong, có hộp hỏi để mở lại | bấm thử, ảnh `sau-viec-chinh-tu-xong-1440` |
| C1, C3 · hai dòng của một HV | không gộp, số không đổi, chỉ thêm chữ | D74-12 |
| D3 · lưu xong khung còn mở, con trỏ | khung giữ, con trỏ ở lại ô vừa bấm | bấm thử |
| D5, E3 · mở lại việc đã xong | bấm lại ô tròn. Không chặn theo số ngày, việc xong quá 30 ngày vẫn mở lại được như ở khung | D74-2, D74-4 |
| E1, E5 · Hoàn tác | toast Hoàn tác; việc con chưa bắt đầu về đúng chưa bắt đầu, không thành Đang làm; Hoàn tác "Mở lại" của Trao đổi với PH giữ ngày báo cũ | D74-10, bấm thử |
| E4 · bấm hộ, nhật ký ghi ai | ghi tên người bấm, cùng đường với nút Hoàn thành nên giống nút đó | D74-5 (một dòng lịch sử) |
| E4 · hai người cùng bấm, bấm đôi | việc giao tay: người sau nhận 409 và tải lại; việc khác: "Việc đã xong từ trước"; không ghi hai lần | D74-2, D74-5, bấm đôi thật trên màn |
| F1, F3 · ô hiện có khớp quyền không | khớp ở mọi vai và mọi tuyến của dữ liệu mẫu; gọi thẳng đường ghi vẫn bị kiểm quyền như cũ | D74-1, D74-3 |
| Bước đang chờ GV sửa | bấm được như ở khung; xong thì yêu cầu sửa tự đóng theo luật cũ | cùng đường ghi, không thử riêng |
| HV đã chuyển lớp hoặc nghỉ | quyền theo việc và theo HV như ở khung, không thêm chặn | cùng phép kiểm quyền, không thử riêng |
| G4 · lần xử lý đã thu hồi | ô chỉ để xem | D74-8 |
| H1, H3 · số ở menu | đổi ngay, không tải lại trang | bấm thử |
| U5, U20 · biết chỗ nào bấm được | viền sáng hơn và ✓ mờ khi rê; ô chỉ xem giữ như cũ | ảnh `sau-re-1440` |

## Tốc độ
- Mở khung: không thêm request, không thêm câu theo số bước. Dữ liệu quyền đi cùng câu việc con sẵn có của từng nơi đọc.
- Đọc một Tuyến (D74-9): trước 8/8/7 câu, sau 8/10/7 (người nhận / TVV / Quản trị); 1 việc con hay 7 việc con như nhau. TVV thêm 2 câu cố định.
- Danh sách Công việc: thêm một câu, chỉ khi một HV có từ hai việc Trao đổi với PH cùng nguồn.
- Bấm một việc giao tay: một request ghi, rồi tải lại Tuyến, khung và danh sách, mỗi thứ một lần. Trao đổi với PH ở ô Kết quả: thêm một request lưu chữ, như ở khung.
- `tocDo.run` đạt đủ 99 mục, không nới trần nào.

## Đã kiểm
- `prDot74` 13 ca đạt. Thấy đỏ trước khi có mã: D74-1 đến 8, 10, 11, 12. D74-13 viết cùng lúc sửa, trả dòng cũ thì đỏ. D74-9 là ca đo. 92 tệp phép kiểm liên quan trên mã cuối: 2.096 ca đạt, 0 lỗi. `tsc` máy chủ và web, `tocDo.run` đạt.
- **Lỗi tự bắt được, đã sửa:** Tuyến của lớp (Chuyển lớp nhiều HV, Đổi GV) không gắn HV nào nên khối Tuyến vỡ màn. Kiểu dữ liệu ở web ghi sai là luôn có HV; đã sửa cả kiểu, thêm D74-13, mở lại ba khung Chuyển lớp vai Head.
- Bấm thật ở khung việc, vai TVV: chuột, bấm đôi, bàn phím, Hoàn tác, ô Kết quả để trống rồi gõ, việc con cuối làm việc chính tự xong.
- Bản chép dữ liệu thật (chỉ đọc): không còn cặp dòng Trao đổi với PH nào giống hệt nhau.
- `kiem.mjs`: 5 mục "phải sửa" đều có sẵn (3 dòng bấm bằng `div` ở danh sách, dấu ⚠, viền focus viết ở CSS chung), không mục nào ở phần mới.
- Ảnh trước / sau 1440 và 1280 ở scratchpad của phiên, không commit.

## Chú thích `ponytail:`
Không có.

## Để bấm thử cuối
- Bấm ô tròn việc con ở hồ sơ HV, Đang theo dõi, panel Case, Bàn giao. Tôi mới bấm ở khung việc trang Công việc, vai TVV.
- Vai GVCN: tình hình học tập và Phối hợp SOS, mở ô Kết quả, gõ rồi Hoàn thành, Hoàn tác.
- Bước Kết quả họp: xong thì Xếp lịch họp tự xong và ô thành chỉ xem; mở lại thì bấm được lại.
- Người chỉ theo dõi và thẻ Chờ duyệt: ô không bấm được.
- Mở lại một việc Trao đổi với PH đã xong từ tuần trước rồi bấm Hoàn tác: ngày báo cũ giữ nguyên.
- Mất mạng lúc bấm: báo lỗi, ô không đổi.
- Một HV có hai việc Trao đổi với PH cùng nguồn: hai dòng đọc khác nhau, mở ra đúng việc.

## Sửa thêm 31/12 (commit riêng trên nhánh `claude/dot-71f-cong-viec`)
Bàn giao trên ghi "92 tệp liên quan, 0 lỗi" nhưng danh sách đó sót hai tệp đang đỏ vì Đợt 74. Chạy rộng hơn ở 71g mới thấy; trên mã trước Đợt 74 cả hai xanh.
- `prDot28b1` HT-1: bấm Hoàn thành, Mở lại ở Hỏi tình hình và Nhắn tin tốn thêm một lượt đọc (33 > 32, 23 > 22). Nay quyền ô tròn đi cùng câu đọc việc chính, lớp của HV đi cùng câu quyền; về đúng trần cũ, không nới trần.
- `fixDtlOmt` DTL1: phép quét không đọc được câu gộp vì chữ FROM nằm trong hàm ghép. Đưa FROM ra câu; câu chạy như cũ.

## Sửa sau rà mã (31/12)
Bảy lỗi PTA rà đều đúng, đã sửa cả bảy.

| Lỗi | Trước | Sau | Kiểm |
|---|---|---|---|
| P2-1 · Lead TVV giữ việc của HV chưa có TVV | khung có nút Hoàn thành, ô tròn chỉ để xem | bấm được; Head chỉ gán TVV thì vẫn chỉ để xem | D74-14; D74-1 trừ theo đúng cờ của khung |
| P2-2 · Kết quả ngắn hơn mức tối thiểu | bấm Hoàn thành, không báo gì | câu của máy chủ hiện ngay dưới ô | bấm thử (máy chủ giả trả 400) |
| P2-3 · đang gõ mà mất mạng hoặc quá dài | bấm lại ô tròn hay mở bước khác là mất chữ | chờ lưu xong mới đóng; chưa lưu được thì ô ở lại, ghi "Chưa lưu · Thử lại" | D74-15; ngắt mạng thật, có mạng lại thì lưu rồi mở bước kia |
| P2-4 · Đang theo dõi, bước mở từ khung Chuyển lớp | ô việc con đứng yên, bấm nữa thì 409 | đổi ngay, bấm lại được, kể cả việc Nhận thông tin chung nhiều lô | D74-16; bấm thử tài khoản BPXL, hai khung |
| P3-1 · lưu xong ô dựng lại | mất "✓ Đã lưu · Hoàn tác", giật con trỏ | giữ nguyên | bấm thử |
| P3-2 · bước của việc đang mở | dòng cũ "Chưa liên hệ được" và bước gộp nhiều HV bấm được | chỉ để xem | D74-17 |
| P3-3 · bước họp | dòng Công việc biến mất ngay | đứng lại với ✓ như việc khác | D74-17 (khoá dòng); chưa xem trên màn |

Tốc độ: chỉ khi việc chung nhiều lô mở từ khung khác với khung máy chủ chọn mới thêm một request đọc khung. Còn lại không thêm request, không thêm câu theo số bước.

Đã kiểm: 279 tệp phép kiểm liên quan: 7.844 ca đạt. 18 ca đỏ (`sosV3` 3, `keHoachTest` 1, `prSos` 1, `prYt4` 9, `prOv12c` 2, `prOv13a` 2) là các ca đã đỏ khi chạy lẻ nhóm ở mã trước Đợt 74. `tocDo.run` 99 mục đạt, không nới trần. `tsc` hai phía đạt. Máy kiểm giao diện bằng đúng bản trước.
