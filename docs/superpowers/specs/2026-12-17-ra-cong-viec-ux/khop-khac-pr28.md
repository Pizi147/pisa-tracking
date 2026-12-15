# PR-28 · Tuyến Chuyển lớp + panel việc trong tuyến (mockup v41) — khớp / khác

Nguồn: `thiet-ke/v41/` (chủ SP duyệt #3034, N247 ①–⑨), N240, N245, rà UX `01-loi.md` RC01 · RC02 · RC06.
Ảnh trước / sau (KHÔNG commit, luật 08/12) ở scratchpad session: `anh-truoc/`, `anh-sau/` — bpxl-nt18, gvcn-bg33, gvbm-bgm33, tvv-lo, head-khung14,
head-bg33, gvcn-rc02 (1440 + `-dai`), 375: bpxl-nt18, gvcn-bg33, gvbm-bgm33, tvv-lo. Thử trên BẢN CHÉP `mig.sqlite` đã migrate bằng code nhánh này.

## Máy chủ (commit 4472cfb90)

| Mã | Sửa | Kiểm |
|---|---|---|
| N240 / v41 ⑤ | Một lô sang hai lớp đích cùng BPXL → MỘT việc Nhận thông tin (dòng + panel ghi các lớp đích). Gộp chỉ trong cùng một lượt ghi, chỉ khi trùng người. Việc cũ không gộp lại ở migrate (`prN240` chỉ thêm cột) | LPB-20 |
| RC01 | Panel Nhận thông tin dùng tuyến LÔ (`khungChinh`), không gửi thêm tuyến từng em | LPB-20; route `/giao-viec/nhan_tin/:id` chỉ gửi `tuyen` khi Đổi GV hoặc không có khung |
| A17 | Tuyến một em có "GVCN bàn giao" (x/y) + con "GVCN bàn giao chung" + "Bàn giao môn" của em, như tuyến lô; chỉ tính ở tuyến mở đơn (danh sách nhiều tuyến không thêm câu) | LPB-22 |
| A3 | Việc TVV mở lại (khôi phục lệnh) khi hạn gốc đã qua → hạn = max(hạn gốc, Chủ nhật từ hôm nay), không đỏ ngay | LPB-21 |

## Web

| Mã | Sửa | Kiểm (ảnh) |
|---|---|---|
| RC06 / v41 "Việc này" | `KhoiTuyen`: bước của việc đang mở = viền trái + nền nhấn + vòng-trong-vòng + chip **Việc này** + tên đậm không link + `aria-current="step"`; bước khác đang làm = vòng viền + chấm, chữ thường "Đang làm". Bỏ "Đang ở bước này" ở mọi bước. Bước con chỉ bung khi việc đang mở thuộc nhánh đó | bpxl-nt18 (chip ở BPXL), gvcn-bg33 (chip ở GVCN bàn giao), gvcn-rc02 (chip ở bước đang xem) |
| RC01 / v41 A5 | Panel Nhận thông tin: bỏ chuỗi chấm + cột Tuyến + tuyến thứ hai; meta "Chuyển lớp · từ {lớp} · n HV · vào W…"; bảng Học viên · Vào tuần · Lịch đã xếp (đi theo HV xanh, ở lại vàng + chữ, huỷ đỏ); nhiều lớp đích → nhóm theo lớp đích; MỘT khối tuyến lô cuối panel | bpxl-nt18 1440 / 375 |
| v41 ① | Phần cần làm (bảng em) đặt TRƯỚC tuyến / việc con | bpxl-nt18 |
| v41 ② | Nút "○ Đang làm" → "○ Hoàn thành" viền + chữ xanh (chỉ chữ + viền, cùng chỗ, bấm lại = tắt); nhãn tĩnh không quyền "Hoàn thành" / "Chưa hoàn thành" | bpxl-nt18, head-khung14 |
| v41 A4 / N243 | Lô Trao đổi với PH có tuyến lô (Chuyển lớp) → MỘT khối Tuyến sau bảng HV, bỏ "Tuyến ›" từng dòng. Lô không khung giữ "Tuyến ›" (N243 ②) | tvv-lo 1440 / 375 |
| RC02 / v41 A7 | Bấm bước "TVV trao đổi với PH" trong tuyến lô (Bàn giao GVCN) không còn đóng panel: dòng dựng từ bước (`bao-ph:{id}`, không HV) được mở tại chỗ (`lamTaiCho`), panel tự đọc HV của việc; GVCN thấy chỉ xem ("Chỉ xem · … làm"), bước đang xem = Việc này | gvcn-rc02 |
| v41 ③ | GVBM "‹ Quay lại việc chính" về Bàn giao (cha trực tiếp) — đã đúng sẵn, bấm thử xác nhận | gvbm-ve (URL `viec=ban_giao:33`) |
| v41 ⑦ | Mở việc Bàn giao: bước "GVCN bàn giao" gắn chip Việc này, không link tự mở lại | gvcn-bg33 |

## Bảng truy vết khung → thành phần → ảnh

| Khung v41 | Thành phần | Web | Ảnh |
|---|---|---|---|
| A1 Head · việc chính | Tuyến một khối, bước Head = Bạn + link | KHỚP (không chip vì đang ở việc chính — mockup cũng không) | head-khung14 |
| A2 GVCN · Bàn giao | Danh sách em + phiếu; tuyến bung bước con, cha = Việc này | KHỚP phần tuyến; phiếu giữ mẫu F | gvcn-bg33 |
| A2 · Phần môn (GVBM ghi) | ✓ môn đã ghi / nét đứt chưa ghi + tên GVBM | KHỚP (PTA chốt [XM④]): nhãn "Phần môn (GVBM ghi)", ô môn viền liền + ✓ khi đã ghi / nét đứt khi chưa; GIỮ ô ghi hộ + "chưa ghi · ngày" | gvcn-bg33 |
| A3 GVBM · Bàn giao môn | Quay lại việc chính về Bàn giao | KHỚP | gvbm-bgm33, gvbm-ve |
| A4 TVV · lô | Một khối tuyến sau bảng HV, bỏ Tuyến › từng dòng | KHỚP | tvv-lo |
| A5 BPXL · một lớp | Meta từ lớp; 3 cột; lịch có màu + chữ | KHÁC theo N249 (chủ SP 16/12, mới hơn mockup): khối "GV lớp mới" (GVCN rồi từng môn, "môn · tên") + bảng Học viên · Vào tuần (hai cột cả 375); BỎ cột "Lịch đã xếp", chữ "đi theo HV / ở lại lớp cũ / huỷ", "Xếp lịch ›", "còn n bài cần xếp" | bpxl-nt18 |
| A6 BPXL · hai lớp | Một việc, nhóm theo lớp đích (GV lớp mới cũng chia theo lớp đích — N249) | KHỚP (máy chủ LPB-20; bản chép chưa có ca hai lớp để chụp — nhóm vẽ khi >1 lớp đích) | — |
| A7 GVCN xem bước TVV | Mở tại chỗ, chỉ đọc, cả lô x/n; mỗi dòng ✓/○ · tên · Kết quả | KHỚP (PTA chốt [XM-A7] + PTA 16/12): mở CẢ LÔ, đầu "0/10 HV xong" (cùng chữ bước Tuyến); mỗi dòng ○/✓ · tên (mã HV dưới) · Kết quả ngắn ("—" khi TVV chưa ghi), mở dòng mới thấy Mô tả đủ; người chỉ xem không tự mở dòng nào (người ghi được vẫn mở sẵn dòng đầu còn mở); GIỮ "‹ Quay lại việc chính" (L16). KHÁC nhỏ: không hàng tiêu đề cột (danh sách lô sẵn có, một danh sách một kiểu) | gvcn-rc02 |
| Tiêu đề panel (RC08) | Tên bước + số HV | KHỚP (PTA 16/12: TRÙNG tên bước Tuyến, MỘT hàm `tenBuocTuyen` ở `shared/domain/tenBuoc.ts` cho máy chủ + web): "GVCN bàn giao · 15 HV" · "GVBM bàn giao môn L · 14 HV" · "TVV trao đổi với PH · 10 HV" · "BPXL nhận thông tin · CP FT 150 · 13 HV"; lớp / tuần xuống dòng phụ "Chuyển lớp · …" | a2, a3, a5, a7 |
| Chung · khối "Việc cần làm" | Câu máy điền đầu panel | GIỮ khối Mô tả / Kết quả (PR-20b); PTA chốt để PR-37 [XM-VCL] | pr28-a5 |
| A5 · mã HV dưới tên | HV2561… | KHỚP (PTA chốt): mã HV dưới tên, cùng lượt đọc (không thêm câu) | pr28-a5 |
| BỎ | Tuyến lô đầu panel · cột chấm Tuyến · tuyến thứ hai từng em · "○ Đang làm" xám · "Đang ở bước này" | Đã bỏ | bpxl-nt18 |

## Thao tác TRƯỚC → SAU

| Thao tác | Trước | Sau |
|---|---|---|
| Hoàn thành việc thường | "○ Đang làm" xám | "○ Hoàn thành" viền xanh, cùng chỗ, bấm lại = tắt (không mất thao tác) |
| Xem tuyến từ panel Nhận thông tin | Tuyến lô đầu + cột Tuyến từng em mở tuyến thứ hai | Một khối tuyến lô cuối panel; bước là link (lý do bỏ cột: lặp, RC01) |
| Mở tuyến từ dòng em lô TĐ PH (có khung) | "Tuyến ›" từng dòng | Khối tuyến lô trong panel (N243 một lối vào) |
| Bấm bước TVV trong tuyến Bàn giao | Panel đóng, rơi về danh sách | Mở panel cả lô chỉ xem tại chỗ; "‹ Quay lại việc chính" về Bàn giao |
| BPXL đọc lịch Test đã xếp của từng HV | Cột "Lịch đã xếp" | Bỏ (N249 — chủ SP: BPXL chỉ cần GV lớp mới + HV vào khi nào); xem lịch ở trang lớp như cũ |
| BPXL biết GV lớp mới | Không có trong panel | Khối "GV lớp mới" |
| Quay lại việc chính · Phụ trách · Hạn · Theo dõi · ⋯ · ✕ · Việc tiếp | Có | Giữ |

## [XM] — PTA đã chốt (16/12)

- **[XM-A7]** LÀM: bước TVV từ tuyến lô mở cả lô (`viecCuaBuoc` dựng dòng lô từ `cung`; tên + mã HV từ GET `/y-thuc/bao-ph-lo` sẵn có, không thêm câu); GIỮ "Quay lại việc chính" (L16). Phép kiểm TB-12, LPB-23.
- **RC08** LÀM: tiêu đề panel = tên bước Tuyến (cùng hàm `tenBuocTuyen` + tên gốc `BUOC_CL`, tuyến.ts dùng lại) + số HV. Phép kiểm TB-13.
- **A7 (PTA 16/12)** LÀM: kết quả đọc ngay trên dòng + "x/n HV xong". Phép kiểm TB-15.
- **N251** (chủ SP 16/12, một khung panel): Nhận thông tin tự đóng (mọi HV huỷ / rời) trước trả bảng rỗng ("Không còn HV nào") vì máy chủ lọc dòng đã rời → nay việc đóng vẫn trả đủ HV (mờ, "đã huỷ chuyển" / "đã đổi lớp chuyển đến") + GV lớp mới của lớp của việc, dòng trạng thái "Việc đã đóng · lý do" giữ; việc đã xác nhận vẫn đủ nội dung, bấm Hoàn thành lại → chưa xong. Phép kiểm LPB-25 (cả hai ca), TB-15.
- **[XM-A5]** LÀM mã HV (LPB-23); "Xếp lịch ›" + "còn n bài cần xếp" BỎ hẳn theo N249 (cùng cột lịch).
- **N249** (chủ SP 16/12): panel Nhận thông tin = GV lớp mới + Học viên · Vào tuần. Phép kiểm LPB-24 (thứ tự GVCN · môn, lớp đích), LPB2a-1 (HTTP: không `lichMock`, có `gvLopMoi`), TB-14 (bố cục).
- **[XM④]** LÀM ✓ / nét đứt Phần môn (ảnh a2 / m2).
- **[XM-VCL]** khối "Việc cần làm" → PR-37.
- Follow-up A3 (không trong PR): `classes/schedule.ts:780` dời Final tính lại hạn bàn giao từ ngày ra lệnh cũ; `lenhChuyen.ts:232` COALESCE giữ `han_gvcn` cũ.

## Câu hỏi logic (`docs/pta/cau-hoi-logic.md`)

| Mã | Trả lời | Phép kiểm |
|---|---|---|
| B (tuyến bấm được) | Mọi bước có việc mở được panel tại chỗ; bước lô không HV (`bao-ph:`) nay mở được | bấm thử gvcn-rc02 |
| C (gộp) | Gộp Nhận thông tin chỉ khi cùng lô + cùng BPXL, trong một lượt ghi | LPB-20 |
| D (đã xong) | Không đổi | prRa20b |
| E (hạn) | Mở lại không đỏ ngay | LPB-21 |
| H1 (một nguồn số) | Số HV / bước lấy từ tuyến lô (một hàm), panel không tính thêm tuyến từng em | LPB-20, LPB-22 |
| H1b (đếm theo bước, PTA 16/12) | "Xong x/y" của tuyến đếm bước người dùng thấy: bước con gập trong dải cùng lúc (Bàn giao chung, từng môn) không tính. Cùng một hàm `demBuoc` cho đầu khối Tuyến và số SOS (K2-08). Ví dụ lô CP BE 73: trước "Xong 2/10", nay "Xong 2/7" | LPB-26, ảnh a5 / a7 |
| Bảng Nhận thông tin (PTA 16/12) | Cột thứ hai của bảng GV lớp mới và bảng Học viên chung một mốc: 40 % ở 1440, 50 % ở 375 để tên HV không xuống dòng | TB-14, ảnh a5 / m5 |
| Bảng HV a7 (PTA 16/12) | Thêm hàng tiêu đề chữ "Học viên · Kết quả" như mockup a7 (chỉ chữ, không điều khiển); thẳng cột với dòng HV; 375 ẩn như mockup | TB-15, ảnh a7 / m7 |
| U (từng vai) | BPXL thấy việc mình + 3 cột cần; GVCN / GVBM / TVV / Head một khối tuyến, "Việc này" rõ bằng chữ + hình | ảnh trên |

## Tốc độ + compute

- `/giao-viec/nhan_tin/:id` chuyển lớp có khung: bỏ tính tuyến từng em (panel đã GET `/tuyen` lô một lần) → bớt một lượt tính tuyến mỗi lần mở.
- A17 chỉ ở tuyến mở đơn; danh sách nhiều tuyến không thêm câu (LPB-22).
- N251 · việc Nhận thông tin đã đóng: cùng số câu (bỏ điều kiện lọc dòng, không thêm câu).
- N249 · GET `/giao-viec/nhan_tin/:id` (LPB-13, 8 HV): trước 13 câu · ~1,3 ms → sau 14 câu · ~1,35 ms khi phép kiểm tắt nhớ. Câu thêm là bảng phân công (`phanCongDangHoatDong`), chạy thật được nhớ theo tiến trình nên thường 0 câu. Bỏ câu con đọc lượt Test mỗi HV (nhẹ hơn khi lô đông).

## critique + audit (impeccable, gọn) · ponytail-review

- Detector (`impeccable detect`) trên KhoiTuyen / PanelNhanTin / PanelBaoPhNhieu / KhoiGiaoViec: 0 phát hiện.
- Heuristic (ước 32/40): trạng thái hệ thống rõ hơn (Việc này = hình + chữ + `aria-current`, bước khác "Đang làm"); nhất quán (một khối tuyến mọi panel); sửa sai (Hoàn thành bật / tắt, RC02 không còn mất việc đang làm).
- Audit: trạng thái lịch có chữ đi kèm màu; nút 375 cao 44 px; chip "Việc này" đủ tương phản (chữ nền tối trên accent); không panel lồng panel.
- Còn: P2 dòng "Vào W4 DEC" lặp ở 375 khi cả lô cùng tuần (giống mockup, giữ).
- `/ponytail-review`: không có gì cắt. Không thêm chú thích `ponytail:` ở web; máy chủ có 2 (gộp N240 chỉ trong một lượt ghi; A17 chỉ ở tuyến mở đơn).
