# Rà soát prompt CRM 18/12: luồng công việc, giao diện, dịch. Kế hoạch

- Nguồn: prompt chủ SP `D:\Download\Claude stuff\Pisa tracking web\Prompt-Claude-CRM-PISA.md` (mục 1–9), kèm 11 ảnh web thật. Luật ở `plan.md` 1.6, dòng N278.
- Cách rà: 4 agent đọc mã song song trên main `27b51eaa6` (bản đã deploy 18/12), mỗi agent một nhóm mục. PTA mở lại mã để kiểm từng nguyên nhân chính. Có đếm số dòng trên bản chép DB 18/12 01:50; bản chép đã xoá sau khi đếm.
- Chưa sửa mã, chưa đổi dữ liệu.
- Ký hiệu: **[ĐÃ KIỂM]** = thấy trong mã (file:dòng). **[GIẢ THIẾT]** = chưa chắc, có cách xác nhận đi kèm.

## Chủ SP chốt 18/12 tối (thắng mọi chỗ bên dưới)

- Q1–Q5: "Còn lại ok", theo khuyến nghị ở mục 2:
  - Q1: Head duyệt xong thì chỉ sinh việc TVV, áp cho mọi cách xử lý.
  - Q2: Trả lại được cả khi Báo PH đã xong.
  - Q3: dịch là "em".
  - Q4: áp cho cả nhận xét Test.
  - Q5: theo N142.
- Q6, nguyên văn: "6 không cần, tôi nghĩ đơn giản thôi không quá phức tạp". Từ đó:
  - **Bỏ mockup v44 và PR-71.** PR-65 làm thêm bản đơn giản:
    - ô tìm cố định khoảng 200 px, không giãn 420 px;
    - focus hoặc đang có chữ thì rộng khoảng 280 px;
    - Lưu trữ › sát mép phải hàng lọc.
  - Không co dần, không kính lúp, không đổi tab.
- Giao việc:
  - PR-65, 66, 68, 69: session trên máy này.
  - PR-67: cloud, tài khoản khác (`prompt-pr67-cloud.md`).
  - PR-70: mở khi PR-68 và PR-69 đã merge.
- Thêm 18/12 tối, nguyên văn: "tôi muốn sort danh sách HV trong HS lớp theo ngày thi nữa nhé" → **PR-72**:
  - hồ sơ lớp › bảng Học viên (`web/src/modules/classes/BangHoSoLop.tsx`): cột Ngày thi bấm để sắp xếp như cột điểm (`useXepCot`, `giaTri`);
  - thứ tự tăng: thi sớm nhất trước (đã chốt theo ngày, dự kiến theo tháng); Đã thi và chưa có lịch nằm cuối; HV lưu trữ vẫn cuối;
  - mức ② gọn, không mockup, không thêm request.
- Thêm 18/12 tối, PR-70 (chủ SP xem ảnh việc "GVCN thực hiện xử lý" sau Head duyệt): "head duyệt rồi thì việc TVV thôi là xong và có đủ mô tả là ok" và "không cần duyệt thì đừng thêm phần duyệt vào đấy nhé". Từ đó:
  - Cần duyệt: tuyến GV ghi → GVCN xử lý → Head duyệt → TVV trao đổi với PH. Head duyệt = lần xử lý xong ngay; KHÔNG còn việc "GVCN thực hiện xử lý", KHÔNG còn khối Kết quả Đã thực hiện / Chưa thực hiện, KHÔNG còn nhóm "Cùng lúc · 2 bước".
  - Không cần duyệt (cách mặc định): tuyến GV ghi → GVCN xử lý → TVV trao đổi với PH. KHÔNG có bước Head duyệt ở bất kỳ đâu (tuyến, bước xem trước ○, Mô tả, chuông, Chờ duyệt). Mã hiện chỉ vẽ bước duyệt khi có đề xuất khác mặc định (`tuyen.ts:298-304`) — giữ đúng như vậy, có phép kiểm.
  - Thêm vào PR-70 (sót sau PR-73): `docs/cam-nang/sinh.mjs:143, 285` câu "Bốn việc quá hạn còn gửi thẻ Báo Head" → theo `LUAT_QUA_HAN`, sinh lại HTML; `server/src/yThuc/xuLy.ts:1570` lỗi "…để gửi Head duyệt" → N125 áp ngay.

---

## 0. Tóm tắt

| Mục | Hiện tượng | Nguyên nhân | Đề xuất | PR |
|---|---|---|---|---|
| 1 | Việc Phối hợp SOS đã xong không có ở Đã hoàn thành | Bước của GV bị khép "theo việc chính" (`removed`), mà Đã hoàn thành chỉ lấy `done` | Đã hoàn thành nhận cả bước khép theo việc chính; panel coi là đã xong | PR-68 |
| 1 | Panel Trao đổi với PH (SOS) khác khung, Mô tả ngắn | Panel lô ẩn khối "Mô tả việc chính" (`anChu`); Mô tả lô chỉ 2 dòng | Vẫn hiện Mô tả việc chính như việc con khác | PR-68 |
| 2 | Bộ lọc tự gom vào "Lọc · 1" | Đo bề rộng một lần rồi kẹt ở dạng gọn; "Của GV" làm hàng dài thêm | Đo lại mỗi khi nội dung hàng đổi | PR-65 |
| 2 | Bấm ô tìm tên thì hộp Lọc đóng | Hộp chọn người vẽ ngoài trang, bị coi là "bấm ra ngoài" | Dùng cơ chế "trong cây" có sẵn; Esc đóng từng lớp | PR-65 |
| 3 | Khu tab + tìm + lọc + Lưu trữ chật khi mở panel | Ô tìm giãn 420 px, tab 5 tên cần ≈ 690 px | Ô tìm co dần tới kính lúp; Lưu trữ sát mép phải. Cần mockup v44 | v44 → PR-71 |
| 4.1 | Chip "L · R" vỡ hai dòng | Cột chip cố định 28 px, chip cho xuống dòng | Chip không xuống dòng, cột theo chip dài nhất | PR-69 |
| 4.1 | TVV không Trả lại (ảnh 7) | Đúng luật N61: Báo PH đã xong thì không trả lại | Cho Trả lại cả khi đã xong (sửa N61). **Chờ chủ SP (Q2)** | PR-70 |
| 4.1 | Việc con đã xong không mở được | Bước "Thực hiện xử lý" đã xong không mang mã việc | Bước đã xong vẫn bấm mở được | PR-69 |
| 4.2 | TVV không thấy mô tả mới của GVCN | Mô tả việc con là câu máy lập sẵn; ghi chú / lý do GVCN không đi xuống | Thứ tự: mô tả GVCN sửa › lý do / ghi chú GVCN › câu lập sẵn | PR-70 |
| 4.3 | Head duyệt xong sinh hai việc | Mọi lần đã duyệt sinh việc "Thực hiện xử lý" cho GVCN, song song việc TVV | Duyệt xong chỉ sinh việc TVV; TVV xong thì hết. **Chờ chủ SP (Q1)** | PR-70 |
| 4.4 | QT không Bỏ hoàn thành | Không thiếu quyền. Panel việc chính đã xong không có Mở lại, bước con thì không mở được | Sửa cùng ý "việc con mở được"; quyền theo N142 | PR-69 |
| 5 | Rà mọi tuyến | Đã rà theo mã tuyến SOS và Vi phạm. Các tuyến khác đã rà ở N270 / N273 | Sau PR-68 → 70: agent bấm thử cả ma trận | Rà H |
| 6 | Không dịch được ở khối Case của panel SOS | Khối in chữ thường; dữ liệu thiếu mã nguồn để dịch | Thêm mã nguồn vào câu SQL sẵn có, gắn nút Dịch tại chỗ | PR-66 |
| 7 | Bấm Dịch thì mở ô sửa | Nút Dịch nằm trong ô "bấm chữ là sửa", không chặn cú bấm | Nút Dịch / Xem bản gốc chặn cú bấm (sửa ở thành phần dùng chung) | PR-66 |
| 8 | Giọng dịch Báo cáo PH khô | Một lời dặn chung cho mọi chỗ dịch | Lời dặn riêng cho Báo cáo PH. **Chờ chủ SP (Q3, Q4)** | PR-67 |

---

## 1. Kết quả rà từng mục

### Mục 1: việc Phối hợp SOS đã xong không tìm lại được; panel và Mô tả

**1a. Vì sao không có ở Đã hoàn thành mà hồ sơ HV vẫn có**

- [ĐÃ KIỂM] Bấm Hoàn thành ở việc chính SOS thì máy khép luôn các bước của chính người bấm. Lệnh ghi `status = 'removed'` và `remove_reason_code = 'system_theo_cha'` (`server/src/yThuc/sosCha.ts:334-337`, theo N269 ①, deploy 18/12 02:29).
- [ĐÃ KIỂM] Đã hoàn thành chỉ lấy bước Phối hợp SOS có `x.status = 'done'` (`server/src/phanTich/viecDaXong.ts:218`). Bước khép theo việc chính vì thế không bao giờ vào Đã hoàn thành, và cũng không vào Lưu trữ (cùng một hàm).
- [ĐÃ KIỂM] Hồ sơ HV dựng tuyến từ dữ liệu của lượt Mock, không lọc theo người giữ, nên vẫn hiện ✓ "theo việc chính" (`tuyen.ts:458, 490`).
- [ĐÃ KIỂM] Việc chính chỉ vào Đã hoàn thành của người đã bấm (`viec_sos_cha.xong_boi`, `viecDaXong.ts:551-562`). Việc chính tự xong, việc "Thay bởi MTn" hoặc việc đã Mở lại có `xong_boi` rỗng, nên không có trong Đã hoàn thành của ai.
- [ĐÃ KIỂM] Bản chép DB 18/12 01:50 chưa có dòng `system_theo_cha` nào, vì đoạn mã này mới deploy lúc 02:29. Vậy lỗi chỉ xuất hiện từ 18/12. Trên bản chép có 5 việc chính đã xong mà `xong_boi` rỗng.
- [GIẢ THIẾT] Ảnh 1 không có tab Ý thức, tức dòng việc chính cũng không về. Có hai khả năng. Một: người bấm Hoàn thành việc chính không phải GV đó (ví dụ QT bấm). Hai: việc chính đã bị Mở lại. Cách sửa dưới đây đúng cho cả hai khả năng. Session code xác nhận trên bản chép DB mới (sau lần deploy sau).

**Sửa (PR-68)**
- Đã hoàn thành, mục Phối hợp SOS: nhận cả dòng `removed` + `system_theo_cha`. Ngày xong lấy `removed_at`. Hiện cho người phụ trách bước (`phu_trach_id`, rỗng thì GVCN) và cho cả người đã bấm. Giữ khoá `phoi-hop-giao-xong:`.
- Đã hoàn thành, mục việc chính SOS: người nhận = `xong_boi`, rỗng thì người phụ trách việc chính, rỗng nữa thì GVCN.
- Lỗi kèm theo:
  - [ĐÃ KIỂM] Mở bước "theo việc chính" thì panel hiện như chưa xong (`giaoViec.ts:1517`).
  - [ĐÃ KIỂM] Bấm Hoàn thành ở đó thì báo sai "do hệ thống bỏ theo điểm" (`phoiHop.ts:1037-1038`).
  - Sửa: coi `system_theo_cha` là đã xong. Mở lại thì về `pending`.
  - Luật: K5, K8, N251.

**1b. Panel ở ảnh 2–3**
- [ĐÃ KIỂM] Đó là `PanelBaoPhTvv`, nhánh "lô" (`PanelBaoPhTvv.tsx:184`). Nhánh này gọi `KhoiGiaoViec` với `anChu` (dòng 372). Cờ `anChu` tắt cả khối "Mô tả việc chính" lẫn ba khối chữ (`KhoiGiaoViec.tsx:411, 437`).
- Hệ quả: trong cùng một tuyến SOS, việc con của GVCN (`PanelPhoiHop`, khung đủ) và việc con của TVV có hai kiểu panel.
- [ĐÃ KIỂM] Máy chủ đã trả sẵn `viecChinh.moTa` cho việc này (`giaoViec.ts:1685`), chỉ có web giấu đi.

**1c. Mô tả thiếu gì**
- [ĐÃ KIỂM] Mô tả lô Mock (`phoiHop.ts:1212-1222`) chỉ có: câu "chưa đạt kỳ vọng sau MT2 · W…", dòng Overall và dòng Kỹ năng trượt.
- So với mô tả việc chính (`moTaSosTuDong`, `phoiHop.ts:481-525`), còn thiếu:
  - mức SOS;
  - từng kỹ năng thiếu bao nhiêu so với kỳ vọng;
  - Kỳ vọng tiếp theo;
  - dòng việc theo vai;
  - bản GVCN đã sửa.
- Sửa (PR-68): ở nhánh lô vẫn vẽ "Mô tả việc chính" như mọi việc con (N91, N100). Mô tả của lô giữ vai "Mô tả việc con". Không chép chữ việc chính vào lô, để không lặp và không mất bản GVCN đã sửa.

**1d. Panel cũ / panel theo đường mở** ([ĐÃ KIỂM], chi tiết ở mục 3 cuối tệp)
- Mọi đường mở (Công việc, Đã hoàn thành, Lưu trữ, Đang theo dõi, hồ sơ HV, chuông, bước trong Tuyến) đều dẫn về cùng một bộ panel theo loại việc.
- Còn hai chỗ lệch:
  - (1) Nhánh lô của Trao đổi với PH, như 1b.
  - (2) Bước người xem không có quyền làm thì mở `PanelXemViec`, một khung chỉ đọc riêng. Trong khi đó `PanelBaoPhTvv` chỉ xem lại dùng chính panel của việc. Đây là hai kiểu "chỉ xem".
- Sửa (PR-68, phần 2): khi code, đối chiếu `PanelXemViec` với khung chuẩn. Nếu khác khung thì đổi sang panel thật ở chế độ chỉ đọc (N251, N269 ③). Nếu phần này lớn hơn dự kiến thì tách PR riêng và báo PTA.

**1e. Tuyến Ý thức có cùng lỗi không**
- [ĐÃ KIỂM] Không dính lỗi 1a (`system_theo_cha` chỉ có ở SOS). Xử lý vi phạm đã xong vào Đã hoàn thành qua `yt-xong:` → `XuLyDaXong`, có đủ Tuyến.
- Lỗi thật của tuyến Ý thức là ở mục 4: bước con đã xong không mở được.

### Mục 2: bộ lọc biến mất, không chọn được người (ảnh 4)

- [ĐÃ KIỂM] Hàng lọc tự gọn thành "Lọc · n" khi bị tràn (N175 ①, `HoTroHocVienTab.tsx:916-924`).
  - Máy ghi bề rộng cần (`canDu`) MỘT lần lúc gọn, sau đó không đo lại.
  - Hàng chỉ bung lại khi khung rộng hơn con số cũ.
- [ĐÃ KIỂM] Chủ SP nghi đúng. "Của GV" làm hàng dài thêm khoảng 150 px vì hai thứ chỉ hiện ngoài "Của tôi" (`:819`, `:903`):
  - số quá hạn trên nút ("Của GV 60");
  - chip "Khẩn cấp n".
- Vì thế lỗi xảy ra theo trình tự: bấm "Của GV" → hàng gọn → quay về "Của tôi", sang tab khác hoặc đóng panel → hàng vẫn gọn. Phạm vi được nhớ, nên lần sau mở trang hàng gọn ngay.
- [GIẢ THIẾT, đo trên ảnh] Màn chủ SP khoảng 1536 px CSS. Hàng đủ của QT cần khoảng 1485 px, nên lúc gọn lúc không.
- [ĐÃ KIỂM] Hộp Lọc đóng khi "bấm ra ngoài" (`useBamNgoai`, `:936`). Có hai lý do:
  - Dòng đó bỏ mất giá trị trả về (`onMouseDownCapture`, cơ chế V3B-09 cho hộp con vẽ ngoài trang).
  - Hộp "Chọn người" (`HopNeo`) vẽ qua portal và không có `data-noi-tren`.
- Hệ quả: bấm ô Tìm tên, hay bấm một tên, đều bị coi là bấm ngoài, nên đóng cả hộp Lọc. Chỉ chọn được bằng bàn phím.
- [ĐÃ KIỂM] Thêm một lỗi: Esc trong "Chọn người" đóng luôn hộp Lọc.
- Khi hàng lọc đầy đủ (không gọn) thì Chọn người không lỗi.
- **Sửa (PR-65):**
  - Mỗi khi nội dung hàng đổi (phạm vi, chip Khẩn, số, tab, Trạng thái, lớp, người xem): xoá `canDu` và thử lại dạng đủ trong `useLayoutEffect` (đo trước khi vẽ, không nháy).
  - Rải `{...quaLoc}` vào hộp Lọc.
  - Esc của hộp Lọc bỏ qua khi focus đang ở hộp con.
  - Không đổi bố cục, không cần mockup.

### Mục 3: bố trí ô tìm, bộ lọc, Lưu trữ (ảnh 5)

- [ĐÃ KIỂM] Tab xuống 2 hàng khi panel mở là đúng luật N101 / N181 ("tối đa 2 hàng"): 5 tên tab đủ cần khoảng 690 px, còn cột trái lúc panel mở chỉ khoảng 460–565 px. Chỗ phí là ô tìm giãn tới 420 px (`:1001`) mà để trống.
- [ĐÃ KIỂM] Lưu trữ › đã luôn có ở hàng lọc (N274), trừ tab Đang theo dõi và Chờ duyệt (`:1018`).
- **Phương án**

| | Làm gì | Được | Mất |
|---|---|---|---|
| A. Luôn kính lúp | Mặc định chỉ có nút kính lúp; bấm thì mở ô khoảng 280 px tại chỗ | Head / QT ở 1440 thấy đủ bộ lọc | GV / TVV thừa chỗ mà vẫn phải bấm thêm một lần (trái K4) |
| **B. Ô tìm co dần (khuyến nghị)** | Thiếu chỗ thì nhường theo thứ tự: ô tìm 420 → 240 → kính lúp (bấm mới mở ô, có chữ thì giữ mở), rồi mới gom "Lọc · n". Lưu trữ › sát mép phải hàng lọc, có ở MỌI tab kể cả Đang theo dõi / Chờ duyệt (N274 "luôn có") | GV / TVV giữ như nay. Head / QT / Lead màn rộng thấy đủ bộ lọc. Panel mở thì gọn thành kính lúp · Lọc · n · Lưu trữ ›, hết ô dài bỏ trống | Thêm một bậc đo. Tab vẫn 2 hàng khi panel mở (giữ N101 / N181) |
| C. Panel mở thì gọn hẳn | Tab đổi tên ngắn để vừa một hàng; Đang theo dõi · Chờ duyệt · Lưu trữ lên dòng đếm | Gọn nhất | Một nhóm hai tên (trái K6); phải sửa N181; 1280 vẫn có thể 2 hàng |

- Lưu trữ không cho vào hộp Lọc, vì như vậy là bị ẩn, trái N274.
- Đổi bố cục nên theo K10 phải có **mockup v44** chủ SP duyệt trước khi code (Q6).
  - Nền: `thiet-ke/v35/cong-viec.html` + `thiet-ke/v36/khung-tab-cong-viec.html`, 1440, nền tối.
  - Các khung cần vẽ:
    - Head / QT màn rộng, Của tôi và Của GV;
    - panel đang mở;
    - hộp Lọc với Chọn người đang mở;
    - đang tìm (kính lúp mở ô);
    - GV, TVV, Lead TVV.

### Mục 4: xử lý vi phạm GVCN → TVV (ảnh 6–9)

**4.1a. Chip "L · R" vỡ** [ĐÃ KIỂM]
- Dòng vi phạm `DongVp` để cột chip cố định 28 px (`web/src/modules/yThuc/TraLai.tsx:257`).
- `ChipMon` (`BangLan.tsx:33`) không có `whitespace-nowrap`, nên từ hai môn trở lên là xuống dòng và tràn.
- Lỗi hiện ở panel Thực hiện xử lý và Trao đổi với PH (vi phạm).
- Sửa (PR-69):
  - Thêm `whitespace-nowrap` cho `ChipMon` (một chỗ, mọi nơi dùng đều được).
  - `DsViPhamBaoPh` đặt bề rộng cột chip theo chip dài nhất trong danh sách, để tên vi phạm vẫn thẳng cột (K9).

**4.1b. TVV không Trả lại** [ĐÃ KIỂM, đúng luật hiện hành]
- Ảnh 7 là việc Báo PH đã xong (Kết quả 15/12, Tuyến 5/5).
- Nút Trả lại chỉ hiện khi việc còn mở (`baoPhTvv.ts:616`, `PanelBaoPhTvv.tsx:241`), máy chủ cũng chặn (`traLai.ts:166-173`). Đúng N61: "Báo PH đã xong thì không trả lại".
- Hiện TVV làm được bằng 2 bước: bấm Hoàn thành để mở lại, rồi Trả lại.
- **Đề xuất (Q2):** Báo PH đã xong vẫn có nút Trả lại.
  - Bấm Trả lại thì Báo PH tự mở lại sang "Chờ GVCN sửa", hạn tạm dừng như hiện nay.
  - Nếu việc chính đã tự xong theo TVV (N204 ⑤) thì mở lại luôn (có sẵn `moLaiTheoBaoPh`, `xuLy.ts:508`).
  - Có Hoàn tác (K5). Sửa N61.
  - Làm trong PR-70.

**4.1c. Việc con đã xong không mở lại được** [ĐÃ KIỂM]
- Bước "Thực hiện xử lý" lúc đang làm có mã việc (`server/src/yThuc/tuyen.ts:307-308`). Lúc đã xong thì không có (`:310-311`).
- Web chỉ cho bấm bước có mã việc (`viecCuaBuoc.ts:49`, `KhoiTuyen.tsx:160`). Ảnh 9: dòng "GVCN thực hiện xử lý" không gạch chân.
- Sửa (PR-69): bước đã xong vẫn mang `viec: { loai: 'da_thuc_hien', id }`. Panel `DaThucHienPanel` đã có sẵn chỗ mở lại.
- Rà các bước còn lại của tuyến vi phạm (GV ghi, GVCN xử lý, Head duyệt, Trả lại): bước nào là việc thật thì phải mở được, bước chỉ là mốc thì giữ ⌄ xem tại chỗ (N238, N251 ②).

**4.2. Mô tả TVV cần thấy** [ĐÃ KIỂM một phần]
- Mô tả việc con là câu máy lập sẵn `moTaViPham(...)` (`giaoViec.ts:1676`, thân hàm ở `baoPhTvv.ts:519`). Câu này kể lại từng vi phạm theo mô tả của GV ghi.
- "Ghi chú GVCN" (`m.note`) chỉ thêm vào việc Thực hiện xử lý. Với Báo PH thì truyền `null`.
- Mô tả GVCN tự sửa ở việc chính Xử lý không đi xuống việc con.
- [GIẢ THIẾT] Mô tả sửa tay của việc chính lưu theo khung Xử lý của lần đó. Session code tra bảng mô tả việc để chắc.
- **Sửa (PR-70):** Mô tả việc con (Trao đổi với PH và, nếu còn, Thực hiện xử lý) lấy theo thứ tự:
  - (1) mô tả GVCN đã sửa ở việc chính;
  - (2) nếu không có thì lý do / ghi chú GVCN, kể cả ô "Lý do không nâng bậc";
  - (3) nếu cũng không có thì câu lập sẵn như cũ.
- Có (1) hoặc (2) thì Mô tả đứng đầu kèm dòng kết quả xử lý mới nhất (bậc, Không nâng / Vượt bậc). Danh sách vi phạm đã xử lý vẫn ở ngay dưới, nên TVV thấy cả hai cùng lúc. Bỏ các dòng mô tả vi phạm lặp trong khối Mô tả (K6).
- Chi phí: thêm một câu đọc, chỉ khi mở panel.

**4.3. Vì sao Head duyệt xong sinh hai việc** [ĐÃ KIỂM]
- Mọi lần xử lý ở trạng thái `da_duyet` đều thành việc "Thực hiện xử lý" của GVCN (`mywork.ts:2190, 2244`).
- Cùng lúc, Trao đổi với PH sinh khi chốt (N1). Tuyến vẽ hai bước "Cùng lúc" (`tuyen.ts:372`).
- Gốc: Rulebook:739 đặt bước "Đã thực hiện" cho WL3 / Meeting CX / Đình chỉ / Khác, tức những việc phải làm thật ngoài đời. Sau đó N1 mở rộng cho Không nâng / Vượt bậc. Với hai kiểu này GVCN không còn gì phải làm, nên bước đó là thừa (K3).
- [ĐÃ KIỂM] 6 việc còn treo ở ảnh 9: lần TVV báo PH 15/12 xảy ra trước khi bản có N204 ⑤ (TVV xong thì việc chính tự xong) lên web, và không có bước nào bù lại. Bản chép DB 18/12 01:50 còn 12 lần xử lý ở `da_duyet`.
- **Sửa theo luồng chủ SP muốn (PR-70, chờ Q1):**

| Trường hợp | Sau bước GVCN | Khi nào xong |
|---|---|---|
| Không cần duyệt | Chỉ sinh Trao đổi với PH cho TVV | TVV Hoàn thành → cả tuyến xong |
| Cần duyệt | Head duyệt → lần xử lý chuyển `done` ngay, chỉ sinh Trao đổi với PH cho TVV. Không còn việc "Thực hiện xử lý" | TVV Hoàn thành → cả tuyến xong |

- Bậc cập nhật lúc Head duyệt. Ngày thực hiện = ngày duyệt; GVCN cần ghi ngày khác thì sửa ở panel Xử lý.
- Mô tả tới TVV theo kết quả mới nhất, như 4.2.
- Bù dữ liệu: lần `da_duyet` mà Báo PH đã xong thì chuyển `done`; lần `da_duyet` chưa báo PH thì bỏ việc Thực hiện xử lý, giữ việc TVV. Thử trên bản chép `mig.sqlite` (K22).
- Luật phải sửa: N1, N204 ⑤, Rulebook:739, N105 (bỏ "Đã thực hiện xử lý" khỏi danh sách nút Hoàn thành), N92 (sổ nghĩa vụ bỏ `yt_thuc_hien`).

**4.4. QT không Bỏ hoàn thành** [ĐÃ KIỂM mã; GIẢ THIẾT về đúng dòng chủ SP đã bấm]
- Không thiếu quyền: QT có `discipline.manage`, qua được `coTheHoanThanhTheoVai` (`giaoViec.ts:1538-1549`) và `quyenSuaXuLyGoc` (`xuLy.ts:1205`).
- Lỗi là không có đường quay lại việc vừa hoàn thành:
  - Dòng đã xong mở panel việc chính "Xử lý · HV" (`XuLyDaXong`). Panel này không có Hoàn thành / Mở lại vì `LOAI_HOAN_THANH` không gồm `xu_ly` (`giaoViec.ts:1514`), chỉ có "Thu hồi…".
  - Bước con đã xong thì không bấm được (4.1c).
- Sửa (PR-69): cùng 4.1c, bước con mở được và có Mở lại.
- Quyền: chủ SP muốn QT mọi việc, Head / GĐCN việc trong chi nhánh, trưởng nhóm việc trong đội. Điều này đã khớp N142 + N141, không cần luật mới.
  - "Trưởng nhóm" hiểu là Lead TVV cho việc của TVV, Lead BPXL cho việc của BPXL.
  - Việc của GVCN / GV thì Head / GĐCN. (Q5)
- Rà mọi loại việc có Hoàn thành: người có quyền phải thấy Mở lại ở mọi đường mở (danh sách, Đã hoàn thành, Lưu trữ, Tuyến).

### Mục 5: rà toàn bộ tuyến

- Đã rà theo mã: tuyến SOS và tuyến Vi phạm. Bảng ma trận ở mục 3 cuối tệp.
- Các tuyến còn lại (Chuyển lớp / Bàn giao, Tình hình học tập, Báo PH kết quả Test, Case / PA, việc tay) vừa được rà và chốt ở N270 / N273 (18/12, PR-52 → 64). Lần này không thấy dấu hiệu lỗi mới.
- Giới hạn còn lại [ĐÃ KIỂM]:
  - Đã hoàn thành chỉ tính cho người giữ việc. Head / QT làm thay thì việc nằm ở Đã hoàn thành của người giữ, không ở của người làm thay. Leader xem "Tất cả" (N274) thì thấy.
  - GV bộ môn ghi vi phạm không phải là việc, nên chỉ thấy ở Đang theo dõi ≤ 7 ngày hoặc hồ sơ HV.
  - Cả hai đúng luật hiện hành, không đề xuất đổi.
- **Rà H**: sau khi PR-68, 69, 70 merge, chạy skill `nguoi-dung-bam-thu` (agent Opus 5.5) bấm cả ma trận: tuyến × vai (GV, GVCN, TVV, Lead TVV, BPXL, Head, GĐCN, CX, QT) × trạng thái (đang làm / xong / mở lại / đã thu hồi) × chỗ mở (Công việc, Đã hoàn thành, Lưu trữ, Đang theo dõi, hồ sơ HV, chuông, bước Tuyến).
- Mỗi ô của ma trận trả lời bốn câu của mục 5:
  - tìm lại được bằng bộ lọc không;
  - panel nào hiện, có đúng không;
  - mở được việc con không;
  - ai làm tiếp, và có việc thừa không.
- Báo cáo về PTA; lỗi hiển nhiên thì giao sửa, còn lại gửi chủ SP.

### Mục 6: dịch tại khối Case & phương án (ảnh 10)

- [ĐÃ KIỂM] Khối ở ảnh 10 là `KhoiCasePa`, có ở panel việc chính SOS và ở Tuyến.
  - Mô tả in bằng chữ thường (`KhoiCasePa.tsx:76`). Việc tiếp là chữ ghép (`:79`).
  - Không có nút Dịch vì dữ liệu không mang mã nguồn: `CASE_LUOT_JSON` (`sosCha.ts:126-141`) không trả id `case_issues`, còn `ViecTiepNguoi` (`caseLop.ts:50-54`) làm rơi `paId`.
- Hai nguồn dịch `case_issues/observation` và `case_interventions/description` đã có sẵn ở `NGUON_DICH` (`dich.ts:95, 109`). Không cần đổi máy chủ dịch.
- Lưu ý cho chủ SP: chữ tiếng Anh ở dòng "Việc tiếp" là Nội dung PA. Tên việc được ghép thành "Kết quả PA {nội dung PA}" (`cases.ts:671`).
- Lỗi phụ [ĐÃ KIỂM trong mã]: `.split(': ')[0]` cắt mất phần sau nếu nội dung PA có dấu ": ".
- **Sửa (PR-66):**
  - Máy chủ: thêm `mtId` và `paId`, `paMoTa` vào câu SQL sẵn có. Không thêm request.
  - Web: Mô tả và phần nội dung PA trong Việc tiếp dùng `ChuDich`. Bản dịch thay chữ tại chỗ kèm "Xem bản gốc", giống ảnh 11. Chữ đã là tiếng Việt thì không có nút.
  - Dòng Việc tiếp ở hồ sơ HV (`PanelMotEm.tsx:251`) đổi theo.
  - Bỏ `.split`.
  - Chỉ thêm nút theo mẫu sẵn có, không cần mockup.

### Mục 7: bấm Dịch thì mở ô sửa (ảnh 11)

- [ĐÃ KIỂM] `GiaTriSua` (`TaiCho.tsx:41-49`) là một nút bọc cả đoạn chữ (N97 "bấm chữ là sửa"). `CasePanel.tsx` đặt `ChuDich` bên trong nút này ở 3 chỗ:
  - Mô tả Case (`:816`);
  - Nội dung PA (`:1136`);
  - dòng Kết quả PA (`:1171-1173`).
- Nút Dịch / Xem bản gốc (`ChuDich.tsx:75, 145`) không chặn cú bấm, nên cú bấm đi lên nút bọc ngoài và mở ô sửa.
- Các chỗ khác (hộp chấm MT, Mô tả / Kết quả việc, Tiến độ, bình luận, Báo cáo PH, Bàn giao, vi phạm) không lỗi.
- **Sửa (PR-66):**
  - Hai nút trong `ChuDich` gọi `e.stopPropagation()`, như link trong chữ đã làm ở `ChuDinhDang.tsx:20, 33`. Sửa một chỗ, hết cả 3 nơi.
  - Bấm Dịch → xem bản dịch tại chỗ. Bấm vào chữ → vẫn mở sửa (giữ N97).
  - Ghi `ponytail:`: nút lồng trong nút. Khi cần nâng cấp thì đổi `GiaTriSua kieu='chu'` thành `div role=button`.

### Mục 8: giọng dịch Báo cáo PH

- [ĐÃ KIỂM] Mọi chỗ dịch dùng chung một lời dặn ("Translate the teacher's note…", `dich.ts:229-236, 260-262, 277-279`), không phân ngữ cảnh.
  - Báo cáo PH đi hai đường: xem trên web (`TabBaoCaoPh.tsx:1016` → `dich()`) và xuất tệp N232 (`xuatBaoCaoPh.ts:197-203` → `dichLo`). Cả hai dùng cùng lời dặn đó.
- **Sửa (PR-67):**
  - Thêm ngữ cảnh "báo cáo PH", chỉ áp cho bảng `bao_cao_ph` và đường xuất, đích tiếng Việt.
  - Khoá bản nhớ chỉ thêm dấu ngữ cảnh cho chỗ này. Không tăng `PHIEN_BAN`, nên các chỗ dịch khác giữ bản nhớ.
  - Báo cáo PH được dịch lại một lần, vào lần mở hoặc lần xuất kế tiếp. Vẫn trong trần 300 lượt / ngày.
- Lời dặn nháp (tiếng Anh, chủ SP duyệt qua bảng ví dụ):
  > The note is a teacher's comment in a student's progress report that the parents will read. Translate it into natural, professional Vietnamese, as a caring Vietnamese teacher would write it. Keep the teacher's exact meaning and every point, including weaknesses; do not add, drop, soften or exaggerate anything. Tone: warm and moderately encouraging; never stiff or word-for-word, never over-praising. When the teacher speaks to the student directly (you, imperatives), address the student as "em", e.g. "Em hãy thử…", "Lần tới, em có thể…".
- Ví dụ mong muốn:
  - "Try to speak more slowly and check your verb tenses. Next time, you can prepare key vocabulary before class." → "Em hãy thử nói chậm lại một chút và chú ý chia đúng thì của động từ. Lần tới, em có thể chuẩn bị sẵn các từ vựng chính trước buổi học."
  - "Excellent progress in Reading! However, Writing Task 2 is still weak: ideas are not well developed." → "Em tiến bộ rất rõ ở Reading. Tuy vậy, Writing Task 2 vẫn còn hạn chế: các ý chưa được triển khai đầy đủ."
- Trước khi merge, session code dịch thật bộ 8 câu mẫu (khen, chê, câu ra lệnh, ngôi thứ ba, có tên HV) bằng một lượt API, ngoài check. Gửi chủ SP bảng: gốc | bản cũ | bản mới.

---

## 2. Câu chủ SP cần chốt (hỏi gộp một lần)

| # | Câu | PTA khuyến nghị | Chặn PR |
|---|---|---|---|
| Q1 | Head duyệt xong chỉ sinh việc TVV. Áp cho cả WL3 / Đình chỉ / Khác (những cách phải làm thật ngoài đời) không? | **Áp cho mọi cách.** TVV báo PH là xác nhận đã làm; bậc cập nhật lúc duyệt; GVCN cần ghi ngày khác thì sửa ở panel Xử lý. Meeting CX/GĐCN đã có tuyến Meeting riêng | PR-70 |
| Q2 | TVV Trả lại được cả khi Báo PH đã xong (sửa N61)? | **Có.** Bấm Trả lại thì Báo PH mở lại, chờ GVCN sửa, có Hoàn tác | PR-70 |
| Q3 | Câu ngôi thứ ba ("The student…") trong Báo cáo PH dịch là "em", "con" hay "học viên"? | **"em"**, cùng cách xưng với câu GV nói thẳng với HV | PR-67 |
| Q4 | Giọng mới áp luôn cho nhận xét Test trong việc Trao đổi với PH của TVV? | **Có**, vì cũng là nhận xét GV gửi PH | PR-67 |
| Q5 | "Trưởng nhóm" được Bỏ hoàn thành = Lead TVV (việc TVV), Lead BPXL (việc BPXL); việc GV / GVCN thì Head / GĐCN? | **Đúng như vậy** (N142 sẵn có) | PR-69 |
| Q6 | Bố cục khu tab + tìm + lọc: chọn phương án B (ô tìm co dần tới kính lúp, Lưu trữ sát mép phải, có ở mọi tab) để vẽ mockup v44? | **Chọn B** | v44 |

---

## 3. Thứ tự làm

- Mỗi PR: Opus 5.5 · high (phương án B: Sonnet 5.5 · high).
- Skill: `karpathy-guidelines` + `ponytail` (full; `lite` nếu có giao diện). PR có giao diện thêm impeccable `critique` + `audit` trước khi mở PR.
- Check đầy đủ sau khi gộp origin/main. Ban ngày 1 check cả máy (K20).

**Đợt 1: làm ngay, không chờ câu hỏi. Năm session song song, không trùng tệp:**

| PR | Nội dung | Tệp chính | Mức bấm thử (K13) | Tốc độ + compute (K18) |
|---|---|---|---|---|
| PR-65 | Bộ lọc kẹt dạng gọn + Chọn người trong hộp Lọc + Esc từng lớp (mục 2) | `HoTroHocVienTab.tsx`, `scripts/kiem-hop-neo.mjs` | ② gọn: QT / Head / GĐCN / Lead TVV / Lead BPXL ở 1280, 1440, 1536 | Chỉ giao diện, không thêm request |
| PR-66 | Dịch tại khối Case & phương án + nút Dịch không mở sửa (mục 6, 7) | `ChuDich.tsx`, `KhoiCasePa.tsx`, `sosCha.ts`, `caseLop.ts`, `PanelMotEm.tsx` | ① đủ (panel việc + Tuyến): GV, GVCN, Head, TVV, QT | Thêm cột trong câu SQL sẵn có; số câu đường panel SOS không tăng (`tocDoDuong.ts`) |
| PR-68 | Việc khép theo việc chính vào Đã hoàn thành + panel coi là xong + Trao đổi với PH (SOS) có Mô tả việc chính + rà `PanelXemViec` (mục 1) | `viecDaXong.ts`, `giaoViec.ts`, `phoiHop.ts`, `PanelBaoPhTvv.tsx`, `KhoiGiaoViec.tsx`, `PanelXemViec.tsx` | ① đủ + `nguoi-dung-bam-thu`; K19 bảng câu hỏi; K22 thử trên bản chép DB | `/my-work/da-xong` đường gọi nhiều: số câu SQL trước / sau, điều kiện thêm trong cùng câu, không thêm câu |
| PR-69 | Chip môn không vỡ + bước tuyến vi phạm đã xong mở được + Mở lại / Bỏ hoàn thành theo quyền N142 (mục 4.1a, 4.1c, 4.4) | `BangLan.tsx`, `TraLai.tsx`, `tuyen.ts`, `XuLyDaXong.tsx` | ① đủ + `nguoi-dung-bam-thu`; K19 | Thêm trường trong tuyến đã dựng, không thêm câu |
| v44 | Mockup khu tab + tìm + lọc + Lưu trữ (mục 3), sau khi chủ SP chốt Q6 | `thiet-ke/v44/` | Ảnh mockup cho chủ SP duyệt | — |

**Đợt 2: sau khi chủ SP trả lời Q1–Q5:**

| PR | Nội dung | Phụ thuộc | Mức bấm thử | Tốc độ + compute |
|---|---|---|---|---|
| PR-67 | Giọng dịch Báo cáo PH (mục 8) | Q3, Q4. Không trùng tệp, làm song song đợt 1 được ngay khi có trả lời | ③ không bấm: phép kiểm lời dặn với fetch giả + bảng 8 câu mẫu chủ SP duyệt | Không thêm request; dịch lại Báo cáo PH một lần (chi phí API) |
| PR-70 | Luồng vi phạm sau duyệt chỉ sinh việc TVV + Mô tả GVCN mới nhất xuống việc con + TVV Trả lại khi đã xong + bù dữ liệu (mục 4.1b, 4.2, 4.3) | Q1, Q2. Xếp chồng sau PR-68 (`giaoViec.ts`) và PR-69 (`tuyen.ts`) | ① đủ: ma trận kiểu xử lý (không duyệt / Không nâng / Vượt / WL3 / Meeting CX) × vai (GVCN, Head, TVV, QT) + `nguoi-dung-bam-thu`; K19; K22 | Bớt việc trong `/my-work` (số trước / sau); thêm 1 câu đọc khi mở panel; migrate bù một lần |
| PR-71 | Code bố cục theo mockup v44 (mục 3) | v44 duyệt; sau PR-65 (cùng `HoTroHocVienTab.tsx`) | ① đủ (trang Công việc, mọi vai) + ảnh cặp mockup / web (K12) | Chỉ giao diện |
| Rà H | Agent bấm thử cả ma trận tuyến (mục 5) | Sau PR-68, 69, 70 merge | `nguoi-dung-bam-thu` | — |

---

## 4. Cách kiểm theo tình huống

| Mục | Tình huống | Đạt khi |
|---|---|---|
| 1 | GVCN bấm Hoàn thành việc chính SOS khi bước GVCN meeting còn mở | Đã hoàn thành của GVCN có cả việc chính lẫn bước meeting; mở bước thì panel hiện đã xong, Mở lại được |
| 1 | QT bấm Hoàn thành việc chính thay GVCN | GVCN (người phụ trách) vẫn thấy cả hai dòng ở Đã hoàn thành của mình |
| 1 | Việc chính tự xong / Mở lại việc chính | GVCN phụ trách thấy việc chính ở Đã hoàn thành khi xong; Mở lại thì về Chưa hoàn thành; bước con đã xong vẫn ở Đã hoàn thành |
| 1 | TVV, GVCN, Head mở Trao đổi với PH của lượt SOS từ Công việc, hồ sơ HV, bước Tuyến | Cùng một panel, có Mô tả việc chính đủ (mức SOS, kỹ năng, Kỳ vọng tiếp theo, bản GVCN sửa); người không xem điểm thì không có dòng Overall |
| 2 | QT ở 1536: Của tôi → Của GV → Của tôi; mở rồi đóng panel; đổi tab có / không có Khẩn | Hàng lọc bung lại khi đủ chỗ |
| 2 | Trong hộp Lọc: Chọn người → bấm ô Tìm tên, gõ, bấm một tên | Hộp Lọc còn mở, danh sách đổi đúng người; Esc lần 1 đóng Chọn người, lần 2 đóng hộp Lọc |
| 4.1 | GV ghi vi phạm 2 môn và 3 môn; mở bằng GVCN, TVV ở 1440 / 1280 | Chip một dòng, tên vi phạm thẳng cột |
| 4.1 / 4.4 | QT, Head, GĐCN, GVCN mở bước "Thực hiện xử lý" đã xong trong Tuyến | Bấm mở được, có Mở lại theo quyền; vai khác chi nhánh bị chặn; TVV chỉ xem |
| 4.2 | GVCN ghi lý do Không nâng bậc, rồi sửa Mô tả việc chính | TVV thấy chữ GVCN mới nhất + dòng kết quả (RP2 · Không nâng bậc) + danh sách vi phạm đã xử lý |
| 4.3 | Không duyệt / Không nâng / Vượt / WL3 qua Head duyệt | Đúng 1 việc mới cho TVV; TVV Hoàn thành → Tuyến "Xong n/n", việc chính xong; không còn "Thực hiện xử lý" |
| 4.1b | TVV bấm Trả lại trên Báo PH đã xong | Báo PH mở lại, GVCN nhận việc sửa; Hoàn tác về như cũ |
| 6 | Panel SOS › mở dòng kỹ năng có chữ Anh › Dịch | Bản dịch tại chỗ, dòng không gập, có Xem bản gốc; chữ tiếng Việt thì không có nút |
| 7 | Panel Case: bấm Dịch ở Mô tả, Nội dung PA, Kết quả | Hiện bản dịch, ô sửa không mở; bấm vào chữ thì mở sửa |
| 8 | Bộ 8 câu mẫu | Chủ SP đọc bảng gốc / cũ / mới và duyệt |

**Ma trận đường mở → panel** [ĐÃ KIỂM theo mã, chưa bấm]

| Tuyến · vai | Tìm lại ở Đã hoàn thành / Lưu trữ | Panel | Mở bước |
|---|---|---|---|
| SOS · GVCN việc con tự bấm xong | Có | PanelPhoiHop | Có |
| SOS · GVCN việc con **khép theo việc chính** | **Không** → PR-68 | PanelPhoiHop hiện "chưa xong" → PR-68 | Chỉ từ hồ sơ HV / Đang theo dõi |
| SOS · việc chính, người tự bấm | Có | PanelViecChinhSos | Có |
| SOS · việc chính tự xong / thay MTn | **Không** → PR-68 | — | Chỉ từ hồ sơ HV |
| SOS · TVV Trao đổi với PH | TVV có | PanelBaoPhTvv lô, **thiếu Mô tả việc chính** → PR-68 | Có |
| SOS · Meeting (BPXL, GĐCN / CX) | Người giữ có | PanelMeeting | Có |
| Vi phạm · GVCN xử lý | Có | XuLyDaXong (không có Mở lại) | Có |
| Vi phạm · Thực hiện xử lý đã xong | Người giữ có | DaThucHienPanel | **Không** từ Tuyến → PR-69 |
| Vi phạm · TVV báo PH | TVV có | PanelBaoPhTvv | Có |
| Vi phạm · GV bộ môn ghi | Không (không phải việc) | Bước chỉ đọc | Có, chỉ đọc |
| Bước không có quyền làm | — | PanelXemViec (khung riêng) → PR-68 rà | Có, chỉ đọc |
