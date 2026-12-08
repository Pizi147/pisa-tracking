# v35 · Trao đổi với PH theo lô (N171 việc 2) — ghi chú mockup

Đề bài: `plan.md` N171 (chủ SP 08/12 tối: "panel trao đổi với PH theo lô khó dùng — theo khung SOS"). Model: Opus 5.5 · high.
**Chủ SP ĐÃ DUYỆT 08/12 (plan.md N171 ⑫).** Duyệt rồi mới code (`web/src/modules/congViec/PanelBaoPhNhieu.tsx` + `PanelBaoPhTvv.tsx nhung`, một màn một PR, sau bộ A).

Mở: `python -m http.server 5480 --directory thiet-ke` → `http://localhost:5480/v35/bao-ph-lo.html#mk=p1`.
Dựng TRÊN khung v30 + v34 + v35 (danh sách, panel, toast, Nhật ký). `v35-bao-ph-lo.js` chỉ ghi đè `PN['bao-ph-lo']` + `khungPanel`; CSS ở cuối `v35.css` (mục `N171 · Trao đổi với PH theo lô`), chỉ token sẵn có.

## 1. Luồng (Intent `journey`)

Người làm: TVV (phụ trách lô). Người xem: GVCN / GV theo dõi (chỉ đọc). Đầu ra: mỗi em có "đã báo PH" + nội dung PH nói gì, hẹn gì.

1. Mở việc lô từ Công việc → tiêu đề nói rõ việc: **Gọi PH báo kết quả Progress · 3 HV** / **Báo PH chuyển lớp · MB FOU 23 → MB BE 05 · 5 HV**.
2. Đầu panel MỘT lần cho cả lô: **n/N đã báo** · Phụ trách · Hạn · Theo dõi (thay ô Hoàn thành chung).
3. Danh sách em: mỗi em một dòng gọn — dấu ○ chưa / vòng nét đứt nháp / ✓ xong (dấu + chữ, không chỉ màu) · tên · "n/4 môn đạt" · chip môn không đạt (Chuyển lớp: tuần vào lớp mới, tuần khác lô thì tô vàng). Em chưa xong đầu tiên mở sẵn.
4. Mở dòng em: khối **Mô tả · Kết quả Progress · tên em** theo khung mô tả SOS (`MO_TA_SOS` v30 / `moTaSosTuDong` N156 — chủ SP 08/12 tối: "bắt chước khung SOS… format mô tả sạch đẹp rõ ràng, không gộp hết vào"):
   câu đầu "**Em** chưa đạt kỳ vọng sau **Progress · W4 NOV**." rồi mỗi mục một dòng, nhãn đậm (theo dữ liệu thật lớp thường — PTA 08/12): **Thực trạng** "n/4 môn đạt · Không đạt L R W S" (% từng môn / mức cần, chữ mờ) · **Kỹ năng gặp khó** (khi có) ·
   **Nhận xét / nguyên nhân của GV** (gạch con theo môn, mỗi mục gập 2 dòng, "Xem thêm" mở hết; mỗi nhận xét — mọi kỹ năng — có nút **Dịch** như `ChuDich` sẵn có, nguồn `assessment_scores` + `kyNang`; đã dịch: bản tiếng Việt tại chỗ + "Xem bản gốc" — N171 ⑧) · **Phương án hỗ trợ** (Case / PA, tiến độ) · **Lưu ý** "Có nguy cơ — nếu Final <tuần> dưới <ngưỡng> %, gợi ý học lại <trình độ>" (tự động, khi có — XM-4). Không có khối Phụ huynh (N171 ⑩). Dòng gọn của em: "n/4 môn đạt" + chip môn không đạt.
   Chuyển lớp: **Thực trạng** (Final %) · **Lớp mới** · **Vào lớp** (tuần + ngày, tuần khác lô tô vàng + lý do) · **GVCN lớp mới** (bỏ Lịch học — N171 ⑨).
   Ô **Kết quả trao đổi với PH · tên em**: rời ô là lưu (Nháp → Đang lưu… → ✓ Đã lưu), không nút Huỷ. **Ngày gọi** (ONgay, mặc định hôm nay).
5. **Xong · đã báo PH**: tắt khi ô trống, lý do ngay cạnh nút ("Ghi kết quả rồi bấm Xong"; lỗi lưu: "Lưu được rồi mới Xong"). Bấm → toast "Đã báo PH · tên · Hoàn tác", em chưa xong kế tiếp tự mở.
6. Em đã xong: dòng gọn ✓ + "Đã báo dd/mm · nội dung"; mở ra vẫn sửa được ô (lưu ngay) + **Mở lại** (về chưa xong).
7. Đủ cả lô: chân "✓ Đã báo cả lô" + **Việc tiếp ›**; ô đầu panel ✓ 3/3.
8. **Việc lẻ một HV** (`PanelBaoPhTvv`, N171 ⑪): cùng khung, KHÔNG danh sách em — đầu panel ô Trạng thái "○ Chưa báo / ✓ Đã báo PH" + Phụ trách · Hạn · Theo dõi; thân = khối Mô tả + Kết quả + Ngày gọi + Xong (+ Bỏ việc… / Mở lại); dưới là Tuyến + Việc con + Nhật ký của riêng em (khung chung). Mở từ Công việc (việc lẻ) hoặc link **Tuyến · Nhật ký ›** trong lô; khi mở từ lô, nút ‹ = về lô, đúng em đang mở. Dòng phụ theo tuần vào của riêng em.
- Lỗi lưu: ô viền đỏ, "Chưa lưu được · chữ còn nguyên · Thử lại", Xong tắt. Không mất chữ.
- Chỉ đọc (GVCN): cùng bố cục, ô kết quả là khối chữ, không Xong / Mở lại / Bỏ việc; chân "Chỉ xem · người phụ trách hoặc Head làm".
- 375: dòng em 2 tầng (tên / điểm + chip), nhãn tóm tắt trên giá trị, nút Xong cả bề ngang ≥ 44 px.

- **⑫ Dấu tròn = Xong (chủ SP 08/12, không vẽ lại):** bấm dấu ○ cạnh tên em (lô) / ở ô Trạng thái đầu việc (lẻ) = **Xong · đã báo PH**. Cùng điều kiện với nút Xong: ô Kết quả trống (hoặc chưa lưu được) thì không xong, hiện lý do tại dấu ("Ghi kết quả rồi bấm Xong"); cùng toast "Đã báo PH · tên · Hoàn tác". Bấm ✓ = **Mở lại**. Dấu là nút có nhãn đọc được (aria-label "Xong · đã báo PH · tên" / "Mở lại · tên"), vùng bấm ≥ 44 px ở 375.

## 2. Bảng ý → chỗ vẽ

| Ý | Chỗ vẽ |
|---|---|
| Tiêu đề nói rõ việc, không "Trao đổi với PH · Kết quả Progress" | p1 · c1 (tiêu đề panel) |
| Phụ trách / Hạn / Theo dõi một lần cho lô | p1 (khối đầu) |
| Mỗi em một dòng gọn, trạng thái bằng dấu | p1 · p4 · p6 |
| Mô tả theo khung SOS: câu đầu + mục nhãn đậm, mỗi mục một dòng; đủ để gọi PH | p1 · c2 · k2 |
| Nhận xét GV dài gập theo môn | p1 · p3 (Xem thêm / Thu gọn) |
| ⑧ Nút Dịch cạnh từng nhận xét, trạng thái đã dịch + Xem bản gốc | p1 · p8 |
| ⑨ Chuyển lớp không có Lịch học | c2 · l3 |
| ⑩ Không khối Phụ huynh ở mọi trạng thái | mọi ảnh |
| ⑪ Việc lẻ một HV: Mô tả + Kết quả + Ngày gọi + Xong, không danh sách; Tuyến · Nhật ký › mở đúng panel này | l1 · l2 · l3 |
| ⑫ Bấm ○ = Xong, bấm ✓ = Mở lại (cùng điều kiện, cùng Hoàn tác) | không vẽ lại — p1 / l1 (dấu ○), p4 / l2 (dấu ✓) |
| Ô kết quả riêng từng em, lưu ngay, nháp / đã lưu / lỗi | p2 · p5 · p7 |
| Xong từng em + Hoàn tác, em kế tiếp tự mở | p4 · k3 |
| Mở lại em đã xong | p7 |
| Đủ lô → Việc tiếp | p6 |
| Chuyển lớp: lớp mới, tuần vào khác lô, tên dài | c1 · c2 · k4 |
| Người xem chỉ đọc | r1 |
| 1280 · 375 · sáng | k1 · k2 – k4 · k5 |

## 3. Thao tác TRƯỚC → SAU

| Trước (web hiện tại) | Sau (mockup) | Lý do |
|---|---|---|
| Bảng em có tiêu đề cột Học viên · Tuyến · Máy điền sẵn; nút **Ghi / Đóng** từng dòng | Bấm cả dòng em để mở / gập (chevron) | Một kiểu mở, bớt nút (L-một danh sách một kiểu mở) |
| Nhận xét GV tiếng Anh chỉ đọc gốc | Nút **Dịch** / **Xem bản gốc** cạnh từng nhận xét (ChuDich) | N171 ⑧ |
| Phụ huynh (tên, số) trong khay em | Bỏ | N171 ⑩ (chủ SP 08/12) |
| Khay em: Phụ trách · Hạn · Theo dõi lặp cho từng em | Một lần ở đầu panel cho cả lô | Lặp N lần, khó đọc (N171) |
| Khay em: Tuyến (chuỗi chấm) + Việc con của em | Link **Tuyến · Nhật ký ›** mở panel việc lẻ của riêng em (l1: Mô tả + Kết quả + Xong, Tuyến, + Việc con, Nhật ký; ‹ về lô) | Giữ tính năng, bớt dày trong lô (N171 ⑪) |
| Việc lẻ một HV (PanelBaoPhTvv): khung việc + ô Nội dung | Cùng khung lô, bỏ danh sách: Mô tả SOS + Kết quả + Ngày gọi + Xong | Một kiểu cho lô và lẻ (N171 ⑪) |
| "Máy điền sẵn" + "Mô tả việc chính" lặp một khối chữ dài gộp | Một khối **Mô tả** theo khung SOS: câu đầu + Thực trạng (n/4 môn đạt · Không đạt …) · Kỹ năng gặp khó · Nhận xét GV · Phương án hỗ trợ · Lưu ý học lại, mỗi mục một dòng | Chủ SP 08/12 tối: sạch, rõ, đủ để gọi PH |
| Radio Kết quả "Đã báo PH" + Nội dung + Ngày + nút Lưu | Ô Kết quả (lưu khi rời ô) + Ngày gọi + nút **Xong · đã báo PH** | Một nút làm đúng việc; không mất chữ |
| ⋯ › Bỏ việc… (lý do) | Link **Bỏ việc…** ở hàng cuối của em → hộp lý do như cũ | Giữ; không ⋯ một mục (luật Case – PA bấm thẳng) |
| Em lưu xong rời danh sách ở lần tải sau | Em ở lại với ✓, có **Mở lại** + Hoàn tác | Thấy tiến độ cả lô; có đường sửa sai |
| ⓘ cạnh ✕ ("Mỗi HV một việc…") | Bỏ | L15: không ⓘ trong panel |
| Việc tiếp › ở chân | Giữ (hiện khi đủ lô) | — |
| ⋯ đầu panel | Giữ: Sửa nội dung · Lịch sử | — |
| Trả lại cả lần xử lý / trả lại từng vi phạm (chỉ nguồn vi phạm) | Không đổi — lô vi phạm không vẽ ở đây, giữ như web | Ngoài phạm vi N171 (lô Progress / Chuyển lớp) |

## 4. Xung đột [XM]

- **[XM-1] Chốt (PTA 08/12):** đổi Phụ trách / Hạn ở đầu lô áp cho mọi em CHƯA xong (em đã xong giữ nguyên). Hạn từng em khác nhau → ô Hạn hiện hạn sớm nhất + "· n em khác".
- **[XM-2] Chốt (PTA 08/12):** không nút Hoàn thành chung; đủ ✓ cả lô là xong (ô "n/N đã báo" thay chỗ Hoàn thành). Mỗi em vẫn là một việc trên máy chủ (không đổi API).
- **[XM-3] Chốt (PTA 08/12):** lớp thường mô tả theo dữ liệu thật (môn đạt / không đạt, % từng môn). Dùng lại CÁCH TRÌNH BÀY của `moTaSosTuDong` (câu đầu + danh sách nhãn đậm, `chuDinhDang`), điểm lấy từ `evaluateRegular`; không viết hàm định dạng mới.
- **[XM-4] Chốt (PTA 08/12):** "Lưu ý" học lại tính TỰ ĐỘNG, GVCN không ghi. Nguồn: ngưỡng "Học lại dưới" (`hocLai`, `KyVongNguongAdmin.tsx`; bảng mốc `final5059HocLai` / `finalDuoi50`). Câu: "Có nguy cơ — nếu Final <tuần> dưới <ngưỡng hocLai> %, gợi ý học lại <trình độ>" — số lấy từ cấu hình, KHÔNG viết cứng (mockup ghi 50 % là số demo). Em không có Final sắp tới hoặc không có ngưỡng → bỏ dòng. "Kỹ năng gặp khó" chỉ hiện khi có.

## 5. Rà (impeccable critique, 08/12)

Nielsen 30/40, không P0. Detector: 16 phát hiện, chỉ `.lo-hv.mo > .lo-dong` (sọc trái) thuộc panel lô — cùng kiểu dòng đang chọn của khung v30, giữ cho nhất quán; còn lại là khung chung / ghi chú mockup.
Đã sửa sau rà: dấu ○ rõ hơn, số "Còn n HV" đậm, Xong tắt không còn trông như bật, chữ / link đủ tương phản, ẩn khối Tuyến chung (v34 N137) trong lô, ô "n/N đã báo" cả khi chỉ đọc, thêm Ngày gọi + Bỏ việc… (giữ thao tác cũ).
Không sửa (lý do): toast góc trái = toast chung mọi panel; số PH che là dữ liệu demo (web hiện số thật); khối đầu panel dọc ở 375 = khung chung v30.
