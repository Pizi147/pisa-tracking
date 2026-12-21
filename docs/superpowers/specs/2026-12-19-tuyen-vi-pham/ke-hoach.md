# Đợt "Tuyến gọn + Vi phạm" — kế hoạch (PTA Plan 19/12)

Nguồn: chủ SP 19/12 (6 ảnh + 4 ý, nguyên văn ở cuối) + 4 câu trả lời cùng ngày + 7 ý PR-70 đã chốt (`../2026-12-19-ra-h/chu-sp-chot-19-12.md`).
Trạng thái: **kế hoạch, chưa có mockup, chưa có PR.** Session planning mới làm tiếp (prompt bàn giao ở `ban-giao.md`).

## 0. Ghi vào `plan.md` 1.6 (session planning mới ghi, K28)
- **N279** — 7 ý "Cần thiết" PR-70 (bảng ở `../2026-12-19-ra-h/chu-sp-chot-19-12.md`).
- **N280** — đợt này, ①–⑥ dưới đây. **Sửa luật cũ:** N223 ① (một em một việc mọi nguồn → chỉ gộp cùng loại) · N246 phần "mọi `da_ghi_nhan` / nhắc nhở ở Lịch sử" (→ ở Vi phạm đang chờ) · N243 (lối vào tuyến một chỗ — nay chốt chỗ) · panel Meeting v22 G8b "hiện cả hai phần Meeting" trong việc TVV (→ bỏ).
- Số N có thể lệch nếu plan.md trên máy Phong đã có N279: tra `grep -n "^| N2[78]" plan.md` trước khi ghi.

## 1. Chủ SP chốt (19/12)
| # | Chốt | Ghi chú PTA |
|---|---|---|
| ① | Panel Trao đổi với PH: **một nút "Tuyến ›" một chỗ** — góc phải đầu thẻ nội dung, cạnh Hạn (ảnh 1 gạch đỏ). | Nay có ở đầu thẻ (`PanelBaoPhTvv.tsx:91`) VÀ hàng cuối thẻ lô cạnh "Đề nghị bỏ…" (`KhoiEmBaoPh.tsx:262`, ảnh 2). Bỏ hàng cuối, lô đưa lên đầu thẻ. |
| ② | **Chỉ gộp khi cùng MỘT LOẠI VIỆC.** | Thay N223 ①. "Loại" = tên nguồn trên thẻ (N223 ⑧): Vi phạm · Tình hình học tập · Phối hợp SOS · Meeting CX/GĐCN · Kết quả Test (MTn / Progress / Final) · Chuyển lớp — PTA đề xuất, chủ SP chưa duyệt danh sách. Áp cả gộp dòng ở danh sách (dòng "CP FT 139 · 2 HV · MT5 · Phối hợp SOS" là sai). Việc đã gộp đang mở: chủ SP chọn **giữ tới khi xong** — xem [XM-1]. |
| ③ | **Panel việc con: việc con nào ra việc con nấy; thông tin chung ở việc chính** (vd SOS). Ảnh 3+4 rối. | Nay việc TVV "Trao đổi với PH · Meeting" vẽ cả khối Xếp lịch họp (BPXL) + GĐCN/CX ghi kết quả họp (sửa được) + Case & phương án + Tuyến + "Kết quả: Đã báo PH" (`PanelBaoPhTvv.tsx` `PhanMeeting`, `PanelViec.tsx:655`). |
| ④.1 | Đổi "Ý thức đang chờ" → **"Vi phạm đang chờ"**: mọi vi phạm, kể cả đã ghi nhận, kể cả **nhắc nhở**; **xử lý xong mới vào Lịch sử**. | Nay `da_ghi_nhan` (Chỉ ghi nhận / GVCN tự ghi / nhắc nhở) vào thẳng Lịch sử (`StudentYThucSection.tsx:184`, N246). |
| ④.1a | Ghi nhận / nhắc nhở chưa vào lần xử lý nào: ở đang chờ **tới khi vào một lần xử lý; quá 30 ngày thì tự vào Lịch sử**. | Theo khuyến nghị. |
| ④.1b | Lần xử lý "xong" = **TVV đã báo PH có kết quả** (lời chủ SP: "phải có kết quả cuối từ TVV xem gia đình họ nói gì thì mới là xong"). | PTA tự chốt: lần không sinh việc báo PH (vd Không xử lý, việc báo PH bị bỏ có duyệt) → xong khi chốt / khi việc bị bỏ. Session mới kiểm lại với chủ SP nếu có ca khác. |
| ④.2 | **Hồ sơ HV tách như hồ sơ lớp:** một bên Ý thức / vi phạm, một bên Tình hình học tập / SOS. | Hồ sơ lớp: "Vi phạm / Nhắc nhở" · "Tình hình học tập" (SOS gộp vào, N246) — `ClassYThucCard.tsx:483`. Hồ sơ HV nay: "Tình hình học tập / Ý thức" · "Phối hợp SOS" (`StudentYThucSection.tsx:274`). → dùng đúng hai tên của hồ sơ lớp (K6). |
| ④.3 | **Chỉ GVCN:** ghi vi phạm có lựa chọn **xử lý luôn** → chuyển sang panel xử lý **ngay tại chỗ, không đổi trang**, gộp vi phạm vừa ghi với vi phạm đang chờ. | Chỉ khi ghi **1 HV** (chủ SP chọn). Ghi nhiều HV: không nút này. |
| ④.4 | Ảnh 6: bấm dòng Lịch sử ở hồ sơ HV phải mở **panel việc xử lý vi phạm** (đồng bộ); **bỏ "Chưa thực hiện" / "Đã thực hiện"** ("khó hiểu, thừa thãi"). | Nay mở `XemXuLyPanel` (khung riêng: "Đã thực hiện · Sửa · Ngày / Người thực hiện", nút "Chưa thực hiện") — `StudentYThucSection.tsx` `xemXl` → `panelYThuc.tsx:67`. Panel việc đã xong cùng khung có sẵn: `XuLyDaXong.tsx` (N238). |

## 2. Thiết kế (cách làm — PTA đề xuất, mockup sẽ cho chủ SP duyệt)

**① Tuyến một chỗ.** Đầu thẻ nội dung, phải, sau Hạn, ở mọi panel Trao đổi với PH (lẻ, lô, đã xong). Thẻ lô bỏ "Tuyến ›" hàng cuối (giữ "Đề nghị bỏ…"). Bản hẹp (`nd-lk-hep`) giữ một chỗ tương ứng. Không mockup (đổi chỗ theo mẫu sẵn có, K10).

**② Gộp cùng loại.** Gộp ở máy chủ là gộp LÚC ĐỌC (`baoPhTvv.ts:936`, "gom các dòng `bao-ph:` cùng em + cùng người giữ thành MỘT dòng lúc đọc") → đổi khoá gộp thành (em, người giữ, **loại**). Hạn = hạn sớm nhất trong loại. Nội dung mới cùng loại tới khi việc mở → vẫn cộng vào (giữ N223 phần còn lại: không chuông, "mới"). Khác loại → việc riêng, dòng riêng, chuông như việc mới (N279 ①). Danh sách: dòng nhóm (nhiều HV) chỉ một loại. Không mockup.
- Cách khác đã bỏ: tách ở bảng dữ liệu (thêm cột / bảng) — không cần, gộp vốn lúc đọc.

**③ Panel việc con gọn.** Một khung N251 cho mọi việc con, mọi tuyến (SOS, vi phạm, Test):
- Đầu: tên việc con · HV · lớp · "‹ Quay lại việc chính" (K8, thay "‹ Về việc").
- Khối việc: Hoàn thành · Phụ trách · Hạn · Theo dõi — của RIÊNG việc con.
- Phần riêng của bước (TVV: ô kết quả gọi PH + ngày gọi). Thông tin bước khác mà bước này cần để làm (vd lịch họp BPXL đã xếp) → **một dòng chỉ đọc**, không khối sửa được.
- Tuyến (bấm bước = mở việc con đó, N126 ①) · Bình luận · Nhật ký.
- BỎ khỏi việc con: khối sửa của bước khác (Xếp lịch họp, GĐCN/CX ghi kết quả họp), Case & phương án, mô tả chung SOS (overall, kỹ năng) → chỉ ở việc chính. Bỏ nút "Kết quả: Đã báo PH" trùng nút Hoàn thành (chọn một, mockup quyết).
- Cách khác đã bỏ: giữ khối bước khác nhưng gập lại — trái lời chủ SP.
- **Cần mockup** (K10): việc chính SOS + 3 việc con (TVV, BPXL, GĐCN/CX) + việc con vi phạm (TVV) · mở / đã xong / người chỉ xem.

**④.1 Vi phạm đang chờ** (tab 1 hồ sơ HV, và tab "Vi phạm / Nhắc nhở" hồ sơ lớp — cùng luật, `DongYt31` dùng chung):
- Có: vi phạm chờ GVCN · đã ghi nhận / nhắc nhở / GVCN tự ghi chưa vào lần xử lý (≤ 30 ngày) · lần xử lý đang đi (chờ Head, chờ TVV báo PH, xin thu hồi).
- Rời sang Lịch sử: lần xử lý có kết quả TVV báo PH (hoặc ca ④.1b) · ghi nhận / nhắc nhở quá 30 ngày chưa vào lần nào.
- Tình hình học tập chuyển sang tab 2 (④.2), không còn ở đây.
- Luật 3 vi phạm / 2 tuần, đếm ở máy chủ: không đổi.
- Cụm "Xử lý vi phạm" (N158): vi phạm chờ GVCN tích sẵn; đã ghi nhận / nhắc nhở hiện trong cụm, bỏ tích sẵn, tích được — PTA đề xuất.

**④.2 Hồ sơ HV hai tab con, như hồ sơ lớp:** "Vi phạm / Nhắc nhở" (Cấp bậc + "+ Vi phạm / Nhắc nhở" + Vi phạm đang chờ + Lịch sử vi phạm, lọc Vi phạm / Nhắc nhở) · "Tình hình học tập" (Hỏi / Báo tình hình + tình hình đang mở + SOS / Phối hợp + lịch sử tình hình). Vai không xem Ý thức (N63 ⑤) giữ tab "Phối hợp SOS". Đường dẫn cũ (`phoi-hop`, `y-thuc` — vd `ClassYThucCard` `tenLink(..., 'phoi-hop')`, chuông) đổi theo, không link chết. **Cần mockup** (gộp với ④.1).

**④.3 GVCN "Lưu và xử lý".** Panel ghi vi phạm (`RecordViolationPanel`), khi người ghi là GVCN của HV (quyền máy chủ), ghi 1 HV, mục "Vi phạm" (không phải "Chỉ nhắc nhở"): chân panel "Lưu" · "Lưu và xử lý". Bấm → lưu (toast Hoàn tác, K5) → CÙNG panel đổi nội dung sang panel Xử lý vi phạm (`XacNhanXuLyPanel`), cụm = vi phạm vừa ghi (tích sẵn) + vi phạm đang chờ (④.1). Không panel lồng panel (K4), không đổi trang. Sau đó như thường: chọn bậc → Head duyệt nếu cần → TVV. Bấm "Lưu" thường: như nay (GVCN tự ghi → không việc, nằm ở Vi phạm đang chờ). **Cần mockup.**

**④.4 Một panel cho lần xử lý.** Mọi lối mở một lần xử lý (Lịch sử hồ sơ HV / lớp, Đang theo dõi, chuông, Tuyến) → **panel việc Xử lý vi phạm** (khung `XuLyDaXong`, N238 / N251). `XemXuLyPanel` thôi là lối vào riêng; các thao tác chỉ nó có (Sửa vi phạm, Thu hồi… / Rút yêu cầu thu hồi, Rút đề xuất, Sửa mô tả, + Tệp / + Liên kết) chuyển vào panel việc, theo quyền máy chủ sẵn có. **Bỏ** khối "Đã thực hiện" (Sửa ngày / người thực hiện) và nút "Chưa thực hiện" (PR-69 4.4 "Mở lại" ở hồ sơ). Lần cũ có ngày / người thực hiện: giữ dữ liệu, hiện ở Nhật ký. Loại cũ `da_thuc_hien` / `yt_thuc_hien`: vẫn đọc được (danh sách "Cố ý GIỮ" của PR-70), dọn ở việc để sau.
- Cách khác đã bỏ: giữ `XemXuLyPanel`, chỉ vẽ lại cho giống — hai khung song song, trái N251, lại lệch lần sau.
- **Cần mockup** (panel việc xử lý vi phạm đã xong / chờ Head / chờ TVV, mở từ hồ sơ HV).

## 3. Chia PR (đề xuất; session planning mới chốt + viết prompt)
| PR | Nội dung | Mockup | Bấm thử (K13) | Tốc độ + compute |
|---|---|---|---|---|
| A | ① Tuyến một chỗ + ② gộp cùng loại (máy chủ đọc + danh sách) | không | ① ĐỦ (sinh việc, Công việc, chuông) | `/my-work` TVV đo trước / sau; khoá gộp thêm một cột, không thêm câu |
| B | N279: 7 ý PR-70 (chuông TVV / Head, người theo dõi báo PH, một tin một sự việc, lý do từ chối trong panel, Chờ GVCN sửa ở Đang theo dõi, Hoàn tác Huỷ quyết định) — gộp Ngoài luồng PR-70 ý 2, 3 (`yeuCau.ts:165`, ~898) | không | ① ĐỦ | chuông: không thêm câu mỗi lần đọc; người theo dõi lọc ở máy chủ |
| C | ③ panel việc con gọn | có | ① ĐỦ (panel việc: loại × vị trí × trạng thái × vai) | việc con không tải Case & PA → bớt request |
| D | ④.1 + ④.2 hồ sơ HV hai tab + Vi phạm đang chờ (cả hồ sơ lớp) | có | ① ĐỦ (sự kiện HV, Ý thức) | đang chờ / lịch sử tính ở máy chủ, một câu |
| E | ④.4 một panel cho lần xử lý, bỏ Đã / Chưa thực hiện | có | ① ĐỦ | không thêm request khi mở |
| F | ④.3 GVCN Lưu và xử lý | có | ① ĐỦ | lưu + mở cụm: không tải lại cả hồ sơ |

Thứ tự đề xuất: A, B (không cần mockup, chạy ngay sau Rà H) → một bộ mockup C + D + E + F (1440 tối, `thiet-ke/`) → chủ SP duyệt → C, D, E, F (D trước E, F vì E, F dùng Vi phạm đang chờ). Mỗi PR có bảng K19, K22 thử trên bản chép `mig.sqlite` (A, D, E đụng trạng thái / lịch sử).

## 4. [XM] cho session mới hỏi chủ SP (gộp một lần, mỗi ý một khuyến nghị)
- **XM-1** ② việc đã gộp đang mở: chủ SP chọn "giữ tới khi xong" khi PTA tưởng phải chuyển dữ liệu. Thực tế gộp là lúc đọc → **tách ngay không cần chuyển dữ liệu, ít code hơn "giữ"** (giữ phải viết thêm nhánh cho việc cũ). Khuyến nghị: tách ngay. *(PTA Plan đã nêu với chủ SP 19/12 — xem câu trả lời trong chat; nếu chưa có thì hỏi.)*
- **XM-2** ② danh sách "loại" ở mục 1 — Meeting CX/GĐCN và Phối hợp SOS cùng tuyến SOS: gộp hay tách? Khuyến nghị: tách (đúng tên nguồn, chủ SP nói "cùng MỘT LOẠI").
- **XM-3** ③ TVV xong việc Meeting: giữ nút Hoàn thành hay nút "Đã báo PH"? Khuyến nghị: một nút "Xong · đã báo PH" như việc Trao đổi với PH khác (ảnh 2), bỏ ô Hoàn thành trùng.

**Chủ SP trả lời 19/12 (session PTA Plan mới):** XM-1 **Tách ngay** · XM-2 **Để riêng** — "rõ là 2 người làm khác nhau mà? Chỉ gộp khi cùng một loại việc và cùng người phụ trách làm thôi" · XM-3 "Chỉ cần có phần kết quả được ghi bên dưới và ô hoàn thành để bấm vào hoàn thành thôi, làm đồng bộ đi xem nào, giống base.vn nữa" → bỏ nút "Kết quả: Đã báo PH" / "Xong · đã báo PH" ở MỌI việc Trao đổi với PH; ô kết quả + ô Hoàn thành như việc khác (mockup C vẽ, áp cả PR-A nếu chạm panel). Đã ghi N280.

## 5. Liên quan
- Rà H (`../2026-12-19-ra-h/prompt.md`) đang / sẽ chạy trên main; lỗi Rà H trùng mục này → gom vào PR tương ứng, không PR riêng.
- Việc để sau: dọn tên loại cũ `da_thuc_hien` / `yt_thuc_hien` / `da_duyet` (PR-70 "Cố ý GIỮ") — sau PR-E.

## 6. Nguyên văn chủ SP 19/12
"1. Ảnh 1+2 Thống nhất 1 nút tuyến ở khu vực này thôi tôi thấy đang có nhiều nút tuyển ở chỗ khác nhau. 2. Đừng nên gộp quá nhiều công việc có tính chất khác nhau vào nhé, tốt nhất chỉ gộp khi nó cùng MỘT LOẠI VIỆC thôi 3. Ảnh 3+4 (2 ảnh nối tiếp nhau cùng 1 panel): Giao diện này rất rối, tôi biết nó cùng một tuyến, nhưng công việc con nào ra công việc con nấy và thông tin chung đều là ở việc chính (ví dụ trong trường hợp này sẽ là Thông tin về việc học sinh bị SOS), thế thôi. 4. Ngoài ra, tôi muốn sửa 1 số thứ về vi phạm: 1. Tất cả các vi phạm kể cả đã ghi nhận rồi thì cũng hiện lên phần 'vi phạm đang chờ' (đổi từ ý thức đang chờ), kể cả nhắc nhở cũng ở đây, nếu như xử lý xong thì mới vào lịch sử 2. Ở HS HV cũng cần phải chia ra 1 bên là ý thức/ vi phạm và tình hình học tập/ SOS như ở HS Lớp 3. Chỉ cho GVCN: Khi ghi vi phạm, họ có quyền lựa chọn xử lý luôn và sẽ chuyển tiếp sang 1 panel mới ở ngay đó (không chuyển trang) sang phần xử lý vi phạm như bình thường và có thể gộp vi phạm họ mới ghi cùng với danh sách vi phạm đang có. Hiểu chứ? 4. Ảnh 6: Đây lại là 1 điểm thiếu nhất quán, đáng nhẽ phải hiện lên panel công việc xử lý vi phạm chứ, cho đồng bộ đúng không? và tôi không hiểu phần 'chưa thực hiện' để làm gì, như trước tôi đã nói, cái phần chưa thực hiện đã thực hiện trong công việc xử lý vi phạm rất là khó hiểu và thừa thãi"

Trả lời 19/12: ④.1a "Tới khi xử lý; quá 30 ngày" · ④.1b "Sao TVV báo PH xong lại lâu hơn được, quy trình đúng là phải như vậy mà? Báo cho TVV xong thì phải có kết quả cuối từ TVV xem gia đình họ nói gì thì mới là xong vấn đề chứ" · ② việc cũ "Giữ tới khi xong" · ④.3 "Chỉ khi ghi 1 HV".
Ảnh (6 ảnh chủ SP gửi trong chat PTA Plan 19/12) không lưu vào repo (K14); session mới xin lại chủ SP nếu cần.
