# Rà Công việc theo UX — bảng lỗi (17/12, session rà, Opus 5.5 high)

Phạm vi: panel việc + khối Tuyến ở trang Công việc, đi từ vai: **GVCN → TVV → BPXL → Head**, sau đó GV, GĐCN / CX, Lead TVV, QT.
Thước đo:
- nhóm câu **U1–U8**, **B2**, **C2**, **D2**, **D5**, **D6** trong `docs/pta/cau-hoi-logic.md`;
- `DESIGN.md` (NH1–NH10, V5, V23);
- CLAUDE.md, mục "Nguyên tắc workflow + UX";
- `plan.md` N238–N245.

Session này chỉ rà, không sửa code.

## Cách rà

**Hai bản dữ liệu**
- **Bản chép thật:** `mig.sqlite` 11/12, đã chạy migrate, ngày máy là 15/12. Có 121 ô ma trận; ảnh nằm ở thư mục `anh/`, đặt tên `NNN-vai-loại-vị trí-trạng thái`.
- **Bản seed demo:** ngày 14/09, có ca N242 "Lê Quang Huy". Có 65 ô; ảnh ở thư mục `anh2/`, cũng đặt tên `NNN-svai-…`.

**Mỗi ô có các ảnh và số đo sau**
- Ảnh cả màn 1440 và 375, ảnh panel toàn chiều cao, ảnh sau khi bấm từng bước trong tuyến (`b2-k`).
- Số đo tự động:
  - U1: nút chính có nằm trong khung nhìn không;
  - U2: số khối tuyến, có cột "Tuyến" không;
  - U3: có đánh dấu bước "việc này" không;
  - U4: các lối vào;
  - U5: chữ rỗng;
  - B2: có nút Quay lại sau khi bấm bước không;
  - D4: có cuộn ngang ở 375 không.
- Kịch bản chỉ đọc: không bấm nút làm việc, không gửi gì.

**Đường dẫn**
- Thư mục ảnh: `C:\Users\Admin\AppData\Local\Temp\claude\s\919216923938\scratchpad\anh` và `…\anh2`. Ảnh không commit.
- Bảng số đo đầy đủ: `…\scratchpad\tonghop.md`.

**Công cụ đánh giá**
- `/intent:evaluate`: khung H1–H10, đi từng bước 3 việc nặng nhất (`03-danh-gia.md`).
- impeccable `critique`: rà thiết kế + máy dò (`03-danh-gia.md`).

**Ô chưa kiểm được** (ghi "–" trong ma trận)
- Không có dữ liệu ở cả hai bản: `phoi_hop_tvv`, `bc_ph_qua_han`, `no_owner`, `phoi_hop`.
- Kịch bản tìm nhầm tab, không phải lỗi web: lô Thi thật / Bước tiếp gộp (033, 051, 061) và lô Sửa vi phạm (seed 027).
- GV 52 dùng giao diện tiếng Anh (`ngon_ngu = en`, đúng cài đặt). Số đo U1 bằng chữ Việt không áp được cho GV này; phần GV chỉ xét qua ảnh.

**Mức lỗi**
- **P0:** người dùng không biết việc của mình, không làm được, hoặc đi lạc mất việc.
- **P1:** làm được nhưng rối, sai luật đã chốt.
- **P2:** chữ thừa, lệch nhỏ.

## Bảng lỗi

| Mã | Mức | Ô ma trận | Thấy gì | Luật / câu bị trái | Ảnh | Đề xuất sửa gọn |
|---|---|---|---|---|---|---|
| RC01 | P0 | BPXL · Nhận thông tin (Chuyển lớp) · việc con · đang làm | Panel có **2 khối tuyến**: tuyến lô ở đầu, rồi bảng em có cột **"Tuyến"** với 13 nút "Mở tuyến của …", mở ra là tuyến thứ hai "Xong 1/5". Tuyến lô có **7 bước "Cùng lúc"**, bước nào cũng đề "**Đang ở bước này:**", kể cả bước của GV cũ, GVBM, Head, TVV. "BPXL nhận thông tin · Bạn" **lặp 2 dòng**, ứng với 2 lớp đích. Số HV vênh nhau: 13 HV ở tiêu đề, "0/14" ở GV cũ, "14 HV chưa ghi" ở GVBM S, "0/10" ở TVV. Cột "Lớp mới" hiện cả lớp cũ lẫn lớp mới. Cột "Lịch đã xếp" lặp nguyên câu "Final · W3 DEC · ở lại lớp cũ" ở cả 13 dòng. Nút làm xong là công tắc "Đang làm" trên đầu panel; nút đậm duy nhất ở chân panel lại là "Việc tiếp ›". | U1 · U2 · U3 · U6 · U7 · C3 · N240 · N245 ① ② ③ ④ | `anh/048-BPXL-nhan_tin-chinh-quahan-{panel,1440,375}` · `anh2/046-sBPXL-nhan_tin-chinh-dang-panel` | Làm theo mockup v41 (đang vẽ), code ở PR-28: một khối tuyến cho lô, bỏ cột "Tuyến" và tuyến từng em. Bước của mình ghi "**Việc này · Bạn**" (khác bước người khác cả về chữ lẫn viền, không chỉ màu), bước người khác ghi "Đang làm · tên". Hai bước BPXL gộp làm một (N240). Số HV lấy một nguồn. Bảng em chỉ giữ cột BPXL cần: em · lớp đích · tuần vào. |
| RC02 | P0 | GVCN / Head / GV · Bàn giao (tuyến Chuyển lớp) · đang làm + đã xong | Trong khối tuyến, bấm bước "**TVV trao đổi với PH**" thì **panel đóng**, trang rơi về danh sách Công việc (`?nhom=cham-diem` / `?nhom=case-hoc-thuat`), mất việc đang làm, không có đường về. | B2 · B3 · N152 (thấy bước = mở xem được) · N242 | `anh2/014-sGVCN-ban_giao-chinh-dang-b2-0-1440` · `anh2/026-…-b2-*` · `anh2/036-…-b2-*` · `anh/075-Head-ban_giao-chinh-xong-b2-1-1440` · `anh/090-GV-ban_giao-chinh-xong-b2-2-1440` | Link bước TVV trong tuyến Chuyển lớp phải mở panel việc đó ở chế độ chỉ đọc (`?viec=xem_viec:chuyen_lop:…|bao_ph:…`), giống cách BPXL 049 đang làm được. Không có quyền thì để bước không bấm được, kèm tên người, chứ không đóng panel. Thêm phép kiểm: mọi `button.tb-lk` mở ra `?viec=`. |
| RC03 | P0 | Xử lý vi phạm · dòng em trong lô (GVCN, cả 2 bản) · đang làm | Đây là đúng ca chủ SP báo (N242, Lê Quang Huy). Mở riêng một em thì panel ghi "Chờ xử lý 3", tuyến ghi "Đang ở bước này: GVCN xử lý · RP1 · **Bạn**", nhưng **không có ô hay nút nào để xử lý**. Muốn xử lý phải đóng panel, mở lại cả lô. Không có "‹ Quay lại" về lô. Mô tả lặp "Miguel Stichini · bắt buộc · Miguel Stichini yêu cầu" (chữ "yêu cầu" đã bỏ theo N230). Seed có thêm dòng lạ "Trần Ngọc Hà · → Lịch sử 24/09/2026". | U1 · C2 (mở dòng gộp làm riêng được không) · N150 L16 · N230 | `anh/007-GVCN-yt_xu_ly-lo-quahan-panel` · `anh/026-…-lo-dang-panel` · `anh2/005-sGVCN-yt_xu_ly-lo-dang-panel` | Dòng em mở ra **khung xử lý của chính em đó**, dùng lại phần một em của panel lô: chọn biện pháp, nút "Xác nhận xử lý". Đầu panel có "‹ Quay lại việc chính" về lô. Bỏ chữ "· … yêu cầu"; tên người ghi chỉ hiện một lần. |
| RC04 | P0 | Mọi việc nhiều bước · **đã xong** (Nhận thông tin, Bàn giao, Bàn giao môn, Bổ sung hồ sơ, Chốt lộ trình) | Việc đã xong vẫn hiện **tuyến chung "Tạo việc · Máy → Thực hiện · Bạn"** thay cho tuyến thật của lần đó. Panel Nhận thông tin đã xong (049) có tuyến chung, bên dưới lại là tuyến thật của từng em (U2). Bấm "Thực hiện" thì mở lại đúng việc đang xem. Xử lý vi phạm đã xong (019, seed 022) thì **đã đúng**: PR-16 / N238 đã sửa, các loại việc khác chưa. | D6 · N238 ("đồng bộ MỌI loại việc") · U2 | `anh/049-BPXL-nhan_tin-chinh-xong-panel` · `anh/022-GVCN-ban_giao-chinh-xong-panel` · `anh/075-…` · `anh/090-…` · `anh/110-GDCN-ban_giao-chinh-quahan-panel` | Áp cách của PR-16 cho mọi loại việc chính có tuyến: việc đã xong vẽ tuyến của lần đó (đủ bước · người · ngày). Chỉ việc thật sự một bước mới dùng tuyến chung. Phép kiểm D6 lặp qua mọi `WorkGroupKey` có tuyến. |
| RC05 | P0 | GVCN cũ · Xử lý vi phạm sau khi HV chuyển lớp (bản chép thật) | User 29 (GVCN cũ CP ELE 31) có lô "Xử lý vi phạm CP FT 148 · 3 HV" trong "Của tôi" (`ownerId 29`). Mở ra thì panel ghi **Phụ trách: Việt Linh Nguyễn** (27, GVCN mới) và không có nút làm. HV 761 đã `sang_ft` ngày 14/12. Việc nằm sai người: người thấy việc thì không làm được, người làm được thì không thấy. | G1 · D1 · H1 (một nguồn) · U1 | `anh/` ô GVCN 29 (xem `kiemke.json` user 29, nhóm `yt_xu_ly`) | Khi HV chuyển lớp, việc Xử lý vi phạm còn mở chuyển chủ sang GVCN lớp mới theo G1 (bảng `01-bang-ra-soat.md`), hoặc giữ chủ cũ thì panel phải đúng chủ cũ. Danh sách và panel dùng cùng một hàm tính chủ việc. Cần phép kiểm [M]. |
| RC06 | P1 | Mọi tuyến (SOS, Chuyển lớp, Bàn giao, Tình hình, vi phạm) | Nhãn "**Đang ở bước này:**" (chữ đọc màn và chữ thường) gắn cho **mọi** bước đang mở, kể cả bước của người khác. Chỉ ở việc con mới có `aria-current`; ở việc chính và việc đã xong thì `dangXem = 0`, không bước nào là "việc này". Ví dụ seed SOS 018: hai bước "Đang ở bước này: GVCN … Bạn" và "Đang ở bước này: TVV … Lê Thu" trông giống hệt nhau. | U3 · N245 ③ · N212 | `anh2/018-sGVCN-phoi_hop_sos-chinh-dang-panel` · `anh/008-…` · `anh2/014-…` · `anh2/049-sHead-bao_ph_yt-chinh-dang-panel` | Sửa ở `KhoiTuyen.tsx`, một chỗ cho mọi tuyến. Ba thế: **"Việc này"** (viền trái nhấn + nền nhạt + chữ "Việc này", không bấm được) · "Đang làm · tên" · "Xong ✓ · ngày" · "Chưa tới". Việc chính đánh dấu bước của người mở, nếu có. |
| RC07 | P1 | Việc con ↔ việc chính (vi phạm, Trao đổi PH, Thực hiện xử lý, Bị trả lại) | Lối về việc chính có **3 kiểu**: (a) nút "‹ Quay lại việc chính" (009, 012, 046, 047, 048); (b) chỉ có chữ nhỏ "Việc chính: …" ở đầu, không nút (005, 019-b2, 028, 037, 038, 044, seed 017, 028, 038, 043); (c) nút ‹ đề tên việc trước, "‹ GVCN nhận thông tin · Đỗ …" (012-b2). Ở 038 / 044 / seed 043, bước "việc này" là link mở lại chính nó hoặc mở lô. | U4 · B2 · N150 L16 · N242 · V19 | `anh/019-GVCN-yt_xu_ly-chinh-xong-b2-0-1440` · `anh/038-…` · `anh/044-…` · `anh2/043-sTVV-bao_ph_yt-lo-quahan-panel` | Gốc: `web/src/ui/KhungPanel.tsx:484-486` — thân panel báo `duongCha` không có `onClick` ("việc chính không mở được ở đây") thì chỉ in chữ; dòng 463-468 còn sinh nút "‹ <tên view trước>". Sửa: thân panel việc con (bao_ph, yt_thuc_hien, yt_tra_lai) luôn báo `onClick` mở việc chính → MỘT nút "‹ Quay lại việc chính" ở đầu mọi việc con, kể cả khi mở bằng bấm bước. Bỏ dòng chữ "Việc chính:". Bước "việc này" không bấm được. **Đang làm ở PR-20b (N242).** |
| RC08 | P1 | Lô Trao đổi với PH (TVV) · đang làm | Thẻ em có "Tuyến ›", cuối thẻ có "Tuyến · Nhật ký ›", thêm "Bỏ việc…", câu tĩnh "Ghi kết quả rồi bấm Xong", nút "Xong · đã báo PH". Chân panel ghi "**Còn 5 HV chưa báo**", đầu panel ghi "0/5 đã báo". Thẻ em lặp "Vi phạm · Report 1 / Vi phạm / Report 1 / UB FT 23". Danh sách ghi nhóm "Trao đổi với PH", dòng "Vi phạm · **WL1**"; panel lại có tiêu đề "**Gọi PH báo vi phạm** · 5 HV · **Report 1**". | U4 · U5 · U6 · N243 ① ② · H4 (một khái niệm một tên) | `anh/036-TVV-bao_ph_yt-chinh-quahan-panel` · `anh/033-TVV-buoc_tiep-chinh-quahan-1440` (danh sách) · `anh2/037`, `042` | Mỗi thẻ em chỉ một lối vào tuyến (N243 ②). Bỏ chữ "chưa báo" ở chân panel; số đếm "0/5" ở đầu là đủ. Cột lý do một dòng, kiểu "Vi phạm · WL 3". Tên nhóm và tiêu đề panel dùng một tên. Bậc ở danh sách và panel lấy cùng nguồn (WL1 hay Report 1). Bỏ câu "Ghi kết quả rồi bấm Xong". **② đang làm ở PR-20b.** |
| RC09 | P1 | Việc liên phòng ban có công tắc trạng thái (SOS, Tình hình, Nhận thông tin, Xếp lịch họp, việc tay) | Nút làm xong là công tắc "○ Đang làm" trên đầu (N113), trông như một nhãn trạng thái (đã ghi [XM] 09/12, `plan.md` dòng 534). Nút đậm duy nhất ở chân panel là "Việc tiếp ›", không làm xong việc. Người mới bấm "Việc tiếp" sẽ tưởng là đã xong. | U1 · H1 · H4 · N113 | `anh2/013-sGVCN-yt_hoi_tinh_hinh-chinh-dang-1440` · `anh2/018-…` · `anh/048-…` | [XM] **đụng N113, chủ SP quyết.** Đề xuất: giữ công tắc; "Việc tiếp ›" đổi sang kiểu nút phụ; khi đã ghi Kết quả mà chưa bật Hoàn thành thì chân panel hiện nút chính "Hoàn thành". |
| RC10 | P1 | Kết quả PA / Mô tả Case / Kết quả mini test (GVCN, Head, GĐCN, GV) · 1440 + 375 | Nút lưu ("Lưu kết quả cuối", "Lưu", "Hoàn thành Case", "Ghi kết quả", "Xếp bù tuần sau") nằm **dưới nếp gấp** cả ở 1440 lẫn 375. Panel việc chung có chân lưu dính, panel Case thì không. | U1 · D4 · H4 (cùng loại thao tác cùng vị trí) | `anh/000`, `001`, `054`–`056`, `064`, `098`, `099`, `105` · `anh2/002`, `007`, `008`, `009`, `030`, `057` | Chân lưu dính đáy panel cho form Case / PA, dùng lại chân của `KhungPanel`. |
| RC11 | P1 | Nhập điểm MT cũ (GVCN, QT, cả 2 bản) | Bấm việc ở Công việc thì **chuyển sang trang Test**. Panel mở đúng MT2 nhưng báo "**Lượt này không còn ô trống**" (MT2 6/7 có điểm đủ), trong khi việc vẫn ghi "MT2 (1 HV)". Mở việc ra mà không thấy việc gì để làm. Có câu tĩnh "MT2 là MT cũ: nhập bù điểm; "-" là Không dự thi.". | U1 · H1 (việc còn thì phải có chỗ làm) | `anh/017-GVCN-missing_data-chinh-dang-1440` · `anh/118-QT-…` · `anh2/021-…` | Mở trang là có chủ đích (`MO_TRANG.missing_data` ở `prN222BatBien`) — giữ. Lỗi là panel không có gì để làm: lọc ra **đúng em còn thiếu**, kể cả em "chưa đủ" kỹ năng chứ không chỉ ô trống. Nếu thật sự không còn ô trống thì việc phải tự đóng (kiểm hàm sinh việc `lich-su:`). |
| RC12 | P1 | Việc mgmt (giao tay) có nhiều việc con · bấm việc anh em trong tuyến | Panel chỉ còn "Công việc này không được giao cho bạn." + ô Bình luận, tiêu đề "Công việc". Không thấy nội dung, người làm, hạn. | B3 · N152 | `anh/012-GVCN-mgmt-con-quahan-b2-0-1440` · `anh/047-…-b2-0` · `anh2/055`, `056` | Theo N152: ai thấy bước thì mở xem được việc đó, chỉ đọc (Mô tả · Kết quả · người · hạn), không nút làm. |
| RC13 | P1 | Khối rỗng / chữ thừa (nhiều loại) | "Hạn: **Chưa có hạn**" (019 đã xong · 041 · 069 · 095 · seed 044 · 054 · 062). "Khi chốt: **0 HV** sẵn sàng" + nút "Chốt · 0 HV" (067, seed 047). "**Chưa có**" ×6 + "R – · W2 –", "Case đang mở: Không có", "Ý thức: Chưa có xử lý · không có vi phạm chờ xử lý" (059). "Hoàn thành 09/12/26 · Đào Hà Trang **Hoàn thành**" lặp (049, 044). Ô "Kết quả / ghi chú" trống vẫn hiện ở việc đã xong (049). Chip "**Chưa báo**" thay chữ trạng thái (seed 049, 050). "Quá hạn chấm 0 lớp · 0 bài" (trang Test, 017). | U5 · D6 · N242 · N243 ① · `dau-nhin-thay-chu-trang-thai` (30/11) | ảnh như cột Thấy gì | Không có hạn thì không hiện dòng Hạn. Nút "Chốt" bị tắt khi 0 HV, lý do ghi tại nút: "4 HV chưa chọn hướng". Ẩn các khối "Không có / Chưa có". Việc đã xong: một dòng "✓ Hoàn thành · ngày · người", ẩn ô trống. Trạng thái dùng dấu ○ / ✓. **Phần "Chưa có hạn" ở việc đã xong đã nằm trong PR-20b**; việc đang mở chưa có hạn (041 / 069) thì chưa có PR nào nhận. |
| RC14 | P1 | Hạn trong panel / thẻ PA | Thẻ PA có chữ "**quá hạn 24 ngày**". Panel có chữ "quá hạn" đứng trước ngày, dòng riêng (005, 008, 036, 048, 059). | NH4 (chỉ tô màu chữ ngày, không chữ "quá hạn n ngày") | `anh/000-GVCN-ghi_ket_qua_pa-chinh-quahan-panel` · `anh/048-…` | Chỉ để ngày `dd/mm/yy` màu đỏ, qua một hàm `<Han>`. Bỏ chữ "quá hạn" trong panel và thẻ PA. Số đếm "n quá hạn" ở đầu nhóm danh sách vẫn giữ. |
| RC15 | P1 | Danh sách ↔ panel không đồng nhất | BPXL thấy dòng "Chốt lộ trình · Việc con của: Lộ trình mới" (việc của Head lọt sang hoặc tên sai). Nhãn mô tả lúc "Mô tả", lúc "Mô tả việc con", lúc "Mô tả việc chính". Tiêu đề Bàn giao Head: "Bàn giao MB FT 569 · R, W2 **cho** Nguyễn Tường Vi, Nguyễn Hải Hùng" (đọc như giao cho GV). | H4 · D1 · NH5 | `anh/059-Head-ban_giao-chinh-quahan-1440` · `anh/012-…-b2-0` | Một nhãn "Mô tả". Tiêu đề Bàn giao theo mẫu "Bàn giao môn · lớp cũ → lớp mới". Kiểm vì sao việc của Head hiện ở danh sách BPXL. |
| RC16 | P1 | Bàn giao (Head / GVCN) · chân panel | Chân panel có 4 thứ: "Đóng" · "Còn 6 HV thiếu góp ý ↑" · "Xác nhận bàn giao" · "Xác nhận · việc tiếp ›". Seed 014 có câu tĩnh "Tự lưu khi rời ô", nút "Xác nhận · 1 HV", ô "Nhận xét * (bắt buộc) **0 / 500**". | U1 (một nút chính) · V12 · N138 (không giới hạn chữ Mô tả / Kết quả) | `anh/059-…-panel` · `anh2/014-…-panel` | Chân panel: "Còn n HV ↑" + MỘT nút chính "Xác nhận · việc tiếp ›" (V12). Bỏ "Tự lưu khi rời ô" (đã có ✓ Đã lưu). Bộ đếm 500 thì chủ SP quyết có theo N138 không. Lặp chữ / số HV Bàn giao: **PR-20b** đã có mục "Bàn giao môn không lặp chữ, đúng số HV". |
| RC17 | P2 | Câu hướng dẫn tĩnh | "Ghi kết quả rồi bấm Xong" (036, seed 049), "Tự lưu khi rời ô" (014), "MT2 là MT cũ: nhập bù điểm; …" (017). | `bo-chu-thich` (07/11) · V6 · L15 | như trên | Bỏ, hoặc đưa vào nút "?" đầu trang. |
| RC18 | P2 | Danh sách Công việc | Dấu ⓘ cạnh "PA đang chạy". | L15 (trợ giúp = "?" đầu trang) | `anh/` danh sách Case GVCN | Bỏ ⓘ, gộp vào "?". |
| RC19 | P2 | Tuyến chung của việc một bước | Việc một bước (Bổ sung hồ sơ, Chốt lộ trình, Bàn giao môn) vẽ tuyến "Tạo việc · Máy → Thực hiện · Bạn". N137 / V23 có giữ "Tuyến ở mọi việc", nhưng chữ "Tạo việc · Máy" không nói việc sinh ra từ đâu. | U5 · N137 | `anh/041`, `067`, `069`, `095` | Giữ tuyến (N137), đổi chữ bước đầu theo nguồn, ví dụ "Head chuyển lớp · 10/12" hay "Máy · thiếu hồ sơ". |
| RC21 | P2 | Chân panel + định dạng ngày | Chân panel 5 kiểu: Đóng + Việc tiếp (048) · chỉ chữ "Còn 5 HV chưa báo" (036) · Đóng + 2 nút chính (059) · "Tự lưu" + Xác nhận (014) · không chân (005). Một panel lẫn `27/11/2026` và `27/11/26` (059). | H4 · NH4 · `mockup-nen-dung-web` (hạn dd/mm/yy, 12/12) | `anh/059-…-panel` · `anh/036-…` · `anh2/014-…` | Một mẫu chân: [chữ còn thiếu ↑] + một nút chính động từ; ngày qua một hàm. |
| RC20 | P2 | SOS seed 018 | Mô tả ghi "MT1 · W4 AUG", "Kỳ vọng tiếp theo: **MT2 · W3 AUG**" (MT sau nằm trước MT trước). | N239 (thứ tự MT) | `anh2/018-sGVCN-phoi_hop_sos-chinh-dang-panel` | Có thể chỉ do dữ liệu seed. PR-29 (N239) chặn thứ tự này; kiểm lại trên bản chép sau PR-29. |

## Đã đạt (giữ nguyên)
- **SOS:** bấm từng bước có "‹ Quay lại việc chính" và khối Tuyến (008, 009, 029, seed 018, 019). Đạt B2.
- **Xếp lịch họp / GĐCN–CX ghi kết quả họp:** đạt B2 (046, 050, 096, 100, seed 045, 063).
- **BPXL 048 vào bước con và Head seed 049 / 050:** đạt B2, có "Quay lại".
- **Thi thật, Báo cáo PH, Xác nhận PA, Chưa có PA:** nút chính trong khung nhìn ở cả 1440 và 375 (U1 đạt).
- **Xử lý vi phạm (việc chính, lô) và Xử lý đã xong:** tuyến đúng của lần đó (PR-16 / N238 đã sửa).
- **Nhập điểm 375:** máy đo báo cuộn ngang ở 060 / 066 / 073 / seed 000, nhưng soi ảnh thì không cắt chữ hay nút; đó là lưới bên trong cuộn được. Không tính lỗi.

## Tổng
- P0: 5 (RC01–RC05).
- P1: 11 (RC06–RC16).
- P2: 5 (RC17–RC21).
- Có 4 lỗi đã nằm trong PR đang chạy:
  - RC07 → PR-20b;
  - RC08 ② → PR-20b;
  - RC13 phần "đã xong" → PR-20b;
  - RC01 → PR-28 + mockup v41.
- Còn lại cần PR mới hoặc nối thêm phạm vi (xem `02-ke-hoach.md`).
