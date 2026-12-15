# v41 · Panel việc trong tuyến (N245) — truy vết

Mockup: `thiet-ke/v41/tuyen-viec.html?k=<id>` (`v41-khung.js`, khung chung ở `v41-chung.js`, CSS `v41.css` trên nền v23 + nhắc việc 12/12).
Đề bài: `plan.md` N245 (+ N240 Bàn giao bước con, N150 L06 / L16, N238 việc đã xong, N242, N243 lô TĐ PH một lối vào tuyến), `DESIGN.md` "Luật V5".
Ảnh duyệt (KHÔNG commit, luật 08/12): `<id>-1440.png` (màn đầu 1440×900), `<id>-1440-dai.png` (trọn panel), `<id>-375.png`, `<id>-375-dai.png` — tối.

## Trả lời 4 câu của đề bài

| Câu | Trả lời trên mockup | Khung |
|---|---|---|
| 1. Trong 3 giây thấy việc của tôi + nút để xong, nút thấy không cuộn | Khối đầu "Việc của tôi" ngay dưới tiêu đề: **Việc cần làm** một câu máy điền (nêu cả cách xong) → nút **○ Hoàn thành** viền xanh (đọc là nút, không còn là nhãn trạng thái xám) HOẶC dải tiến độ "2 / 4 HV · tự xong khi đủ" khi việc tự xong → Phụ trách · Theo dõi · Hạn. 1440: khối đầu ở y ≈ 140–270; 375: nút 44 px ở y ≈ 200. Nút làm việc theo từng em (Xác nhận bàn giao · tên, Xong · tên) nằm ngay dòng em đang mở. | mọi khung |
| 2. MỘT khối tuyến, "việc này" khác hẳn, mọi tuyến | Một khối **Tuyến việc** duy nhất, sau phần làm. "Việc này": vạch trái + nền nhấn + dấu vòng-trong-vòng 22 px + chip chữ **Việc này** + tên đậm không link + `aria-current="step"` — khác bằng hình + chữ, không chỉ màu. Bước người khác đang làm: vòng viền + chấm nhỏ, chữ thường, tên là link. Bước của tôi ở chỗ khác: **Bạn** đậm. Cùng khung ở Vi phạm (C1) và SOS (C2). | a1–a6, c1, c2 |
| 3. Bảng em chỉ cột bước cần; tiến độ ở khối tuyến | Bỏ cột chấm Tuyến + tuyến lồng theo từng em. BPXL: Học viên · Vào tuần · Lịch đã xếp. GVBM: Học viên · Nhận xét R. TVV: dấu · Học viên · PH · Kết quả. GVCN: danh sách em + phiếu em đang mở. Tiến độ lô (2/5 việc con xong, 2/3 HV, 0/1 HV) nằm ở cột số của khối tuyến. | a2–a6 |
| 4. Gộp chỉ khi rõ | Gộp: hai lớp đích cùng lô, cùng BPXL → một việc, nhóm theo lớp đích (A6). Tách: khác BPXL hoặc khác lô. Bàn giao gộp bước con L/R/W/S vào MỘT việc con có cha rõ; bước con chỉ bung trong panel nhánh Bàn giao, panel khác chỉ thấy "GVCN bàn giao · 2/5 việc con xong". BPXL trùng người → một bước Nhận thông tin. | a2, a3, a6, b2 |

## Theo PR-20b (PTA Plan 17/12) — khớp để PR-28 code

| Điểm | Trên mockup |
|---|---|
| Có bàn giao môn → MỘT bước cha **GVCN bàn giao**, chi tiết "x/y việc con xong"; bước con **GVCN bàn giao chung** + từng môn | `buocCL`: bước cha "GVCN bàn giao · 2/5 việc con xong" (xong: 5/5); con: GVCN bàn giao chung, Bàn giao môn L/R/W/S. Tên panel + dòng danh sách cùng tên "GVCN bàn giao · 4 HV" |
| BPXL trùng người → một bước | A6: hai lớp đích, một bước Nhận thông tin |
| "Cùng lúc · n bước" không đếm bước con; bước con thụt thêm một bậc (lớp `.chau`) | "Cùng lúc · 4 bước" (Vi phạm 2 bước, SOS 4 bước); `li.tb.chau` thụt một bậc, nhánh nối vào bước cha; số "x / 6 bước xong" cũng không đếm bước con |
| Không thêm khối / cột | Không thêm |
| Panel Bàn giao đã xong có "Quay lại việc chính" | Khung B2 (1440) + m10 (375) |

## Bảng truy vết khung → thành phần → lý do

| Khung | Thành phần | Lý do / nguồn |
|---|---|---|
| Chung · đầu panel | Việc con: hàng riêng trên cùng "‹ Quay lại việc chính" + ⋯ ✕; dưới là tên việc (tiêu đề) + meta (tuyến · lớp · vai). Việc chính: tiêu đề + meta + ⋯ ✕ một hàng | N150 L16, luật "Quay lại việc chính" (ma trận panel 17/12); tiêu đề không bị nút đè |
| Chung · khối Việc của tôi | Việc cần làm (câu máy điền) · ○ Hoàn thành / tiến độ tự xong · Phụ trách ▾ · Theo dõi · Hạn ▾ | Câu 1; khung việc một kiểu (01/12): Hoàn thành bật / tắt |
| Chung · nội dung làm | Bảng em theo vai, chỉ cột bước cần | Câu 3 |
| Chung · khối Tuyến việc | Một khối, dòng "Cùng lúc · n bước" (không đếm bước con), cột: dấu · bước · người (vai) · chi tiết / tiến độ · ngày | Câu 2; chép `.tn / .tb` của web, chỉ đổi phần "việc này" |
| Chung · Bình luận · Nhật ký | Hai dòng gập, có số; Nhật ký gom Người giao · Theo dõi · Lịch sử | Giữ thao tác cũ, không khối rỗng (N238) |
| Chung · chân | Đóng · Việc tiếp › | Giữ như web |
| A1 Head · việc chính | Không nút Hoàn thành; "0 / 4 việc xong · tự xong khi đủ"; HV một dòng tên; tuyến không có "Việc này" (đang ở việc chính); bước Head tự làm (TĐ PH 1 HV) = **Bạn** + link | Việc chính tự xong theo việc con (L06) |
| A2 GVCN · Bàn giao | Danh sách em trái (✓ / ○, môn đã có "L W · 2/4 môn") + phiếu em đang mở: Tình hình chung (nháp tự lưu) · Lưu ý cho GVCN mới · **Phần môn (GVBM ghi)** · nút "Xác nhận bàn giao · tên HV" · "còn …"; tuyến bung bước con | N240; mẫu F giữ; nút theo em ở đúng chỗ đang làm |
| A3 GVBM · Bàn giao môn R | Bảng Học viên · Nhận xét Reading (tự lưu khi rời ô); tự xong khi đủ; "Quay lại việc chính" về Bàn giao (cha trực tiếp) | N240 |
| A4 TVV · lô TĐ PH | ✓ / ○ · Học viên · PH (SĐT che) · Kết quả; lý do chung lên câu Việc cần làm; em chưa xong mở sẵn ô Kết quả + "Xong · tên"; bỏ "Tuyến · Nhật ký ›" từng dòng | N171, N243 (một lối vào tuyến), `PanelBaoPhNhieu` tự xong khi đủ HV |
| A5 BPXL · một lớp | "Từ lớp" lên meta; Học viên · Vào tuần · Lịch đã xếp; lịch "đi theo HV" xanh / "ở lại lớp cũ, cần xếp" vàng + chữ + nút "Xếp lịch ›" | Ảnh chủ SP chê; trạng thái không chỉ bằng màu; RC01; critique P1 |
| A7 GVCN mở xem bước TVV | "‹ Quay lại" + "Chỉ xem", chỉ đọc, tuyến "Việc này" ở bước đang xem | RC02, N152 |
| A6 BPXL · hai lớp | Một việc, nhóm theo lớp đích (MB BE 05 · 4 HV / MB BE 09 · 2 HV) | Câu 4 |
| B2 GVCN bàn giao đã xong | Vẫn có "‹ Quay lại việc chính"; "4 / 4 HV đã xác nhận · đủ HV, đủ môn" + dải Đã hoàn thành; phiếu chỉ đọc, bấm ô để sửa; tuyến bước cha 5/5 việc con xong = Việc này | PR-20b (dữ liệu `khung`), N238 |
| B1 đã xong | Nút bật (xanh đặc ✓) + dải "Đã hoàn thành · người · giờ" + tuyến đủ 6/6 | N238 |
| C1 Vi phạm · C2 SOS | Cùng khung: khối đầu · ô Kết quả · Tuyến (Xử lý vi phạm → Head duyệt → cùng lúc …; Lên SOS 3 → cùng lúc 4 việc) | Câu 2 "mọi tuyến" |
| m1–m9 (375) | Panel toàn màn; tuyến hai dòng (tên + chip / người · vai · chi tiết · ngày); bảng em thành thẻ; GVCN: em thành hàng chạm cuộn ngang trên phiếu; nút 44 px | Đọc được ở 375 |
| BỎ | Tuyến lô ở đầu panel; cột chấm Tuyến trong bảng em; tuyến thứ hai khi mở em ("Xong 2/5"); nhãn "○ Đang làm" xám; cột "Từ lớp" BPXL; link "Tuyến · Nhật ký ›" từng dòng lô TĐ PH | Chủ SP 17/12 chê rối / lặp |

## Thao tác TRƯỚC → SAU

| Thao tác | Trước (web) | Sau (mockup) |
|---|---|---|
| Xong việc thường | Nút "○ Đang làm" xám ở khối đầu, đọc như trạng thái | "○ Hoàn thành" viền xanh cùng chỗ; bấm lại để tắt (Hoàn tác) — không mất thao tác |
| Xong việc lô (TĐ PH, GVBM, GVCN) | Theo từng em; tự xong khi đủ | Giữ: "Xong · tên" / tự lưu / "Xác nhận bàn giao · tên"; tự xong khi đủ |
| Xem tuyến | Tuyến lô đầu panel + tuyến từng em khi mở em | Một khối Tuyến; bước là link mở panel bước đó |
| Xem tiến độ từng em trong tuyến | Cột chấm Tuyến trong bảng em | Bỏ: tiến độ lô ở khối tuyến; trạng thái em ở dấu ✓ / ○ đầu dòng bảng em (lý do: lặp, chủ SP chê) |
| Mở tuyến / nhật ký từ dòng em (lô TĐ PH) | Link "Tuyến · Nhật ký ›" từng dòng | Bỏ link từng dòng — một lối vào tuyến (N243); nhật ký ở dòng gập Nhật ký |
| Quay lại việc chính | Có | Giữ, hàng riêng trên cùng; GVBM về Bàn giao (cha trực tiếp) |
| Đổi Phụ trách · Hạn · Theo dõi | Có | Giữ trong khối đầu |
| ⋯ · ✕ · Đóng · Việc tiếp › | Có | Giữ |
| Bình luận | Có | Giữ, dòng gập |
| Mở hồ sơ HV | Tên là link | Giữ |

Không mất thao tác nào ngoài hai dòng BỎ có lý do ở trên.

## Rà UX Công việc (PR #3032, `01-loi.md`) — giao cho v41

| Mã | Lỗi web | Trên mockup v41 |
|---|---|---|
| RC01 | BPXL Nhận thông tin: 2 khối tuyến, cột "Tuyến" 13 nút, 7 bước cùng "Đang ở bước này", bước BPXL lặp theo lớp đích, số HV lệch 13/14/10 | A5, A6, m5, m6: MỘT khối tuyến; không cột Tuyến, không tuyến từng em; chỉ bước Nhận thông tin = "Việc này · Bạn"; hai lớp đích cùng BPXL = một bước (A6). Số HV một nguồn: lô 6 HV thì tiêu đề, Quyết định, bảng, danh sách đều 6 (TVV 2/3, Head 0/1 là số HV của chính bước đó). Bảng em: Học viên · Vào tuần · Lịch đã xếp — lớp đích là dòng nhóm (A6); "Lịch đã xếp" GIỮ vì là chỗ làm việc (HV nào còn bài ở lớp cũ → nút "Xếp lịch ›"), mỗi dòng khác nhau |
| RC06 | Mọi bước đang mở đều "Đang ở bước này"; việc chính / việc đã xong không có "việc này" | `dongBuoc` một chỗ cho mọi tuyến (Chuyển lớp, Bàn giao, Vi phạm C1, SOS C2): chỉ bước của việc đang mở = chip "Việc này" + vạch trái + nền + dấu vòng-trong-vòng + `aria-current`, không bấm được; bước người khác đang làm = tên người (dấu ○ có chữ đọc "Đang làm"); xong = ✓ + ngày; chưa tới = vòng nét đứt. Việc đã xong (B1, B2): vẫn chip "Việc này", dấu ✓. Việc chính (A1): không bước nào là chính việc đang mở → không chip; bước của người mở = "**Bạn**" đậm + link (RC06 "nếu có") [XM 7] |
| RC02 | Bấm bước "TVV trao đổi với PH" trong tuyến Chuyển lớp → panel đóng, rơi về danh sách | A7 + m11: mở việc đó tại chỗ, chỉ đọc (N152): "‹ Quay lại" về GVCN bàn giao + chip "Chỉ xem"; không nút làm, không ô gõ, không SĐT PH; tuyến đánh "Việc này" ở bước đang xem (không ghi "Bạn"), bước của mình "Bạn" + link về. Không quyền xem → tên bước là chữ, không đóng panel |

## [XM] — cần PTA Plan / chủ SP chốt

1. **[XM] Nội dung làm đặt TRƯỚC tuyến** — web nay tuyến đứng trước bảng (N137). Đổi để việc của tôi + chỗ làm lên trên, tuyến là ngữ cảnh.
2. **[XM] Nhãn nút "○ Hoàn thành"** thay "○ Đang làm" (KhoiGiaoViec.tsx ~d.331-341). Chỉ đổi chữ + viền; hành vi bật / tắt giữ.
3. **[XM] GVBM "Quay lại việc chính" về Bàn giao** (cha trực tiếp), không về Chuyển lớp.
4. **[XM] Phiếu GVCN thêm "Phần môn (GVBM ghi)"** chỉ xem, có ✓ theo môn — để GVCN biết còn thiếu môn nào trước khi xác nhận.
5. **[XM] BPXL gộp hai lớp đích** chỉ khi cùng lô + cùng BPXL; khác thì tách (A6).
6. **[XM] Chip "Việc này" + vạch / nền chỉ ở panel**; danh sách Công việc không đổi.
7. **[XM] RC06 ở việc chính:** không chip "Việc này" (xem RC06 trên). Nếu PTA muốn đánh dấu bước của người mở bằng chip thì bước đó mất link mở việc.
8. **[XM] Ba động từ làm xong** giữ theo web: "Hoàn thành" (công tắc việc), "Xác nhận bàn giao · tên" (phiếu từng HV, mẫu F), "Xong · tên" (dòng HV lô TĐ PH, tự sang HV kế). Critique hỏi có nên một động từ — để chủ SP quyết.
9. **[XM] Nhắc cạnh Hoàn thành** ("còn 1 bài cần xếp", "chưa ghi Kết quả") chỉ nhắc, không khoá (luật không khoá cứng).

## Phương án đã loại

- Dải "Bạn đang ở bước …" riêng trên tuyến: lặp với chip, thêm một khối.
- Làm mờ các bước khác: bước người khác đang làm vẫn cần đọc được (ai, hạn).
- Đặt nút Hoàn thành ở chân panel: xa câu Việc cần làm, dễ lẫn với Đóng · Việc tiếp. (Ngoại lệ 375 GVCN: nút "Xác nhận · tên HV" của phiếu xuống chân thay "Việc tiếp", vì phiếu dài đẩy nút khỏi màn đầu — critique P1.)
- A1 đánh chip "Việc này" vào bước của Head: bước đó là việc khác, bấm được; "Việc này" thì không bấm được → mâu thuẫn. Giữ "Bạn" + link.
- Khối đầu dính khi cuộn: chiếm chỗ ở 375; khối đầu đã ở màn đầu.

## Rà impeccable critique

Method: dual-agent (A: rà thiết kế 10 heuristic · B: detector CLI + chèn detect.js trên trình duyệt + kiểm máy).

| Vòng | Điểm | P0 | P1 | Ghi chú |
|---|---|---|---|---|
| 1 (agent A, độc lập) | 24/40 | 0 | 4 | Hai, ba bộ đếm một việc · BPXL không có chỗ xếp lịch · B1 đã xong vẫn báo chờ · m2 nút Xác nhận dưới nếp gấp |
| 2 (tự chấm sau sửa, không phải agent độc lập) | 31/40 | 0 | 0 | Đã qua mốc 30 → theo cổng dự án: chỉ cần không P0/P1 |

Đã sửa sau vòng 1:
- **P1 bộ đếm:** mỗi việc một bộ đếm, cùng số với tuyến. A2 "2 / 5 việc con xong · còn: chung 2 HV · môn R, S"; A1 "0 / 4 việc con xong" = đầu tuyến "0 / 4 việc xong" (đầu tuyến không đếm Quyết định, bước Hệ thống, bước con).
- **P1 BPXL:** nút "Xếp lịch ›" ở dòng HV còn bài ở lớp cũ; nhắc "còn 1 bài cần xếp" cạnh Hoàn thành; đã xong → "đã xếp lại ở lớp mới", câu Việc cần làm thì quá khứ.
- **P1 B1/B2:** dòng danh sách ✓ + ngày xong, số việc đang làm và số tab giảm 1; khung B ghi "hôm nay 15/09/26".
- **P1 m2:** dải HV tự cuộn tới em đang chọn; nút "Xác nhận · tên HV" ở chân panel; "sau em này còn …" dưới nút.
- **P2 A6:** danh sách một dòng "MB BE 05, 09 · 6 HV · từ MB FOU 25"; tuyến 6 HV.
- Nhỏ: dòng Việc này ghi "Bạn" như các dòng khác của mình · dấu trạng thái `role="img"` · Phụ trách / Hạn ▾ là button · hạn gần ghi chữ "còn 2 ngày" · GVBM "Đang gõ" + trạng thái "Chưa lưu được · Thử lại" (H9) · C1/C2 nhắc "chưa ghi Kết quả" · SOS "CX ghi kết quả họp" sau "Xếp lịch họp" · A4 dòng đang mở bỏ "—" · danh sách GVCN bỏ dòng "Bàn giao môn S" (không phải việc của GVCN) · 375 cả dòng bước là vùng bấm (link 18 px).

Detector (agent B, 15 phát hiện): side-tab ×4 + `li.tb.nay` = vạch trái đang chọn đã khoá (DESIGN.md "không phải side-tab trang trí"); phông "vietnam pro" / Inter, bo 6 px = có trong DESIGN.md; 6 màu = khung trình bày mockup (`v41.css` d.9–19) → dương tính giả. Còn lại P3: h3 14 px = chữ thân (theo web).

Questions skipped: session con chạy theo cổng chất lượng dự án (≥ 35 hoặc qua 30 thì không P0/P1), tự sửa, câu hỏi nghiệp vụ ghi ở [XM].
