# Rà lại Công việc — vùng Ý thức & phối hợp (N126 · pha 1, chưa sửa mã)

Ngày 02/12/2026 · session "ra Ý thức" · Opus 5.5 high · main `fcdcc28f7` (đã có PR-A #2503; PR-B #2505 chưa merge).

**Cách rà:** seed demo (ngày demo 14/09/2026) chạy ở worktree, bấm bằng Playwright 1440 tối + 375; so `thiet-ke/v30/cong-viec.html` (a5 a6 a8 a10 b4 c1 c2 d7 d9–d13 e2 g4) và `thiet-ke/v31/dong-bo.html` (a1 a2b a3 b1).
Vai: QT Đỗ Vũ Tuấn Phong · Head Nguyễn Khánh Vy · GVCN Trần Ngọc Hà (MB FT 101) · GV Phạm Thu Trang · TVV Phan Mai · BPXL Lương Thu Trang · CX Vũ Thanh Tâm.
**Seed KHÔNG có GĐCN, Lead TVV, Lead BPXL** — tôi thêm tay vào DB demo cục bộ (không vào mã) để xem danh sách; GĐCN không có việc vì việc đã giao lúc seed.

**Ảnh** (không vào repo) ở thư mục `C:\Users\Admin\AppData\Local\Temp\claude\1d700f08a57a0b49\12b40165-7724-4509-9a97-997b4570a878\scratchpad\yt\` — cột Ảnh dưới đây ghi đường tuyệt đối.
Tệp `mk-v30-*.png` / `mk-v31-*.png` là ảnh mockup cùng mã.

**Mức:** CHẶN (không làm được / sai dữ liệu) · SAI LUẬT · LỆCH HÌNH · THỪA CHỮ. **[KC]** = thành phần dùng chung (session "ra-khung-chung" sở hữu): tôi chỉ ghi, không sửa.

---

## 1. Bảng lệch

### A. Công việc — danh sách nhóm Ý thức & phối hợp

| # | Màn / loại việc | Vai | Khung mockup | Hiện trạng | Luật | Mức | Sửa đề xuất |
|---|---|---|---|---|---|---|---|
| 1 | Vi phạm › Xử lý | GVCN · Head · QT · CX | b4 / a5: nhãn bậc cạnh tên HV, chi tiết chỉ "Xử lý" | Nhãn **"REPORT 2"** viết hoa cả chữ; chi tiết "Xử lý · 3 vi phạm · **bậc kế tiếp: Report 2**" (lặp nhãn). Ảnh `C:\Users\Admin\AppData\Local\Temp\claude\1d700f08a57a0b49\12b40165-7724-4509-9a97-997b4570a878\scratchpad\yt\gvcn-vp1.png` | N126 ③ · N109 ②⑦ | THỪA CHỮ | Nhãn **RP2** (một hàm, xem LH6); chi tiết "Xử lý · 3 vi phạm", bỏ "bậc kế tiếp…" (`server/src/worklist/mywork.ts:2005` trường `phu`, `DanhSachViec.tsx:513`). |
| 2 | Phối hợp SOS (GVCN) | GVCN | b4: MỘT dòng "SOS · HV" + nhãn **S3** + "MT2 W4 NOV · 1/4 việc con"; việc con của GVCN lồng ngay dưới; không lô (ghi chú v30 mục 8 dòng 4, XM-7) | Dòng **lô theo lớp**: "4 HV · GVCN meeting với HV", "3 HV · Trao đổi ngắn với HV", "4 HV · Meeting CX/GĐCN (sau Mock) · HV **Meeting CX/GĐCN (sau Mock) · HV**" (lặp); dòng "SOS" chỉ có ở HV mà GVCN hết việc con, chữ chỉ "SOS", không S1–S3, không lượt, không "n/m việc con". Ảnh `C:\Users\Admin\AppData\Local\Temp\claude\1d700f08a57a0b49\12b40165-7724-4509-9a97-997b4570a878\scratchpad\yt\gvcn-yt.png` | N91 · N106 · N126 ⑥ | SAI LUẬT | Một mô hình (LH1): mỗi HV một dòng việc chính, con của GVCN lồng dưới, bỏ dòng lô (`mywork.ts` ~1650–1695 "PHOI-HOP-V2 một dòng mỗi lớp × việc" + `dongChaCongViec` chỉ hiện khi hết con). Dòng Meeting trùng: PR-B. |
| 3 | Phối hợp SOS (xem chung) | Head · QT · CX · GĐCN · Lead TVV "Tất cả" | a5: "SOS · HV" rồi con lồng (Trao đổi với PH · Trao đổi ngắn · Kết quả họp) | Con của BPXL nằm phẳng, mỗi dòng "**Xếp lịch họp  Xếp lịch họp CX/GĐCN**" (đúng câu chủ SP chê); lô GVCN; "4 HV · MT2 · Trao đổi với gia đình". Ảnh `C:\Users\Admin\AppData\Local\Temp\claude\1d700f08a57a0b49\12b40165-7724-4509-9a97-997b4570a878\scratchpad\yt\ds-head-tat.png` | N126 ⑥ ⑪ · N109 ⑤ | THỪA CHỮ + SAI LUẬT | Chi tiết bỏ phần `tieuDe` trùng `ten` (nguồn `giaoViec.ts:1865` "Xếp lịch họp CX/GĐCN · HV"); con lồng dưới việc chính như #2. |
| 4 | Xếp lịch họp | BPXL · Lead BPXL | a8: "Xếp lịch họp" | "Xếp lịch họp CX/GĐCN". Ảnh `C:\Users\Admin\AppData\Local\Temp\claude\1d700f08a57a0b49\12b40165-7724-4509-9a97-997b4570a878\scratchpad\yt\ds-bpxl.png` | N109 ⑦ · N126 ⑥ | THỪA CHỮ | Như #3. Lead BPXL "Tất cả" chỉ thấy việc BPXL — đúng N118. |
| 5 | Kết quả họp | Head (không GĐCN / CX gán CN) | d13 / a10: "Kết quả họp" | "Kết quả họp  Kết quả meeting CX/GĐCN". Ảnh `C:\Users\Admin\AppData\Local\Temp\claude\1d700f08a57a0b49\12b40165-7724-4509-9a97-997b4570a878\scratchpad\yt\ds-head.png` | N126 ⑥ | THỪA CHỮ | Như #3. |
| 6 | Trao đổi với PH | TVV | a6: chi tiết theo nguồn ("Phối hợp SOS", "Vi phạm · Tình hình", "Kết quả Progress"); nhãn S3 / bậc cạnh tên; đầu mục "6 việc · 8 HV · 1 quá hạn" | Chi tiết "Trao đổi với gia đình"; dòng vi phạm ghi "**REPORT 1**" ở cột chi tiết (không nhãn cạnh tên); không nhãn S; đầu mục chỉ "8 việc". Ảnh `C:\Users\Admin\AppData\Local\Temp\claude\1d700f08a57a0b49\12b40165-7724-4509-9a97-997b4570a878\scratchpad\yt\ds-tvv.png` | N109 ② · N106 | LỆCH HÌNH | Chi tiết = nguồn ngắn; nhãn RPn / Sn cạnh tên; đầu mục đếm việc · HV · quá hạn như mockup. |
| 7 | Đang theo dõi | Head | c1: một dòng mỗi tuyến, "n bước đang làm", nhãn bậc / S | "Đang ở 2 bước cùng lúc"; chip "SOS 2" (không S2); dòng vi phạm không nhãn bậc; mục **"Trao đổi với PH về kết quả Test"** tách khỏi "Trao đổi với PH". Ảnh `C:\Users\Admin\AppData\Local\Temp\claude\1d700f08a57a0b49\12b40165-7724-4509-9a97-997b4570a878\scratchpad\yt\theo-doi.png` | N109 ⑥ (chỉ 3 mục) · N106 | LỆCH HÌNH | Gộp về 3 mục Vi phạm · Phối hợp SOS · Trao đổi với PH; chữ "n bước đang làm"; nhãn ngắn. |
| 8 | Khẩn cấp trên Kết quả meeting | Head | b9: nhãn "Khẩn" cạnh hạn, việc vẫn mở | Bấm Khẩn cấp → dòng thành "**✓ Đã lưu** … Kết quả meeting CX/GĐCN · Ngô Bảo Châu" nền xanh, đếm 18 → 17 việc, mục 4 → 3 (như đã xong). Máy chủ chỉ nhận `POST /giao-viec/meeting/2/khan`; tải lại thì dòng về + "Khẩn" → **lỗi phía web**. Ảnh `C:\Users\Admin\AppData\Local\Temp\claude\1d700f08a57a0b49\12b40165-7724-4509-9a97-997b4570a878\scratchpad\yt\khan-1.png` | N126 ⑨ · N84 | SAI LUẬT [KC] | Dòng "vừa lưu" của danh sách không được coi bật Khẩn là xong; giữ dòng, thêm nhãn Khẩn tại chỗ (khung chung). |

### B. Panel Xử lý vi phạm

| # | Phần | Vai | Khung mockup | Hiện trạng | Luật | Mức | Sửa đề xuất |
|---|---|---|---|---|---|---|---|
| 9 | Khối vi phạm | GVCN · Head · QT | d7: Ngày · Nhóm — mô tả · người, mỗi dòng một hàng, cột thẳng | Ô chọn · ngày · chip môn · chữ dài xuống dòng ▾ · nhãn đỏ "**Quá hạn 1 ngày**" lặp từng dòng · "**Cao Khánh Linh ghi**". Ảnh `C:\Users\Admin\AppData\Local\Temp\claude\1d700f08a57a0b49\12b40165-7724-4509-9a97-997b4570a878\scratchpad\yt\gvcn-xuly-p.png` | N126 ④ | LỆCH HÌNH + THỪA CHỮ | Bỏ "ghi" (`XacNhanXuLyPanel.tsx:158, 345–346`); bỏ nhãn quá hạn từng dòng (hạn đã ở đầu panel); cột cố định ngày · môn · nội dung một dòng (▾ mở) · người. **GIỮ ô chọn** (chọn vi phạm vào đợt — thao tác cũ). |
| 10 | Bậc xử lý | GVCN | d7: "WL 1 · kế tiếp · Nâng bậc · Không nâng" | "REPORT 2 · kế tiếp · Không nâng · Vượt bậc · Ngoài thang". **Đã kiểm: "Không nâng" còn, chọn → "Khác mặc định → sẽ gửi Head duyệt… 5 ngày", nút "Gửi Head duyệt"; Head có thẻ Chờ duyệt › Ý thức** — PR-A không làm mất. HV chưa có bậc không có "Không nâng" (hợp lý). Ảnh `C:\Users\Admin\AppData\Local\Temp\claude\1d700f08a57a0b49\12b40165-7724-4509-9a97-997b4570a878\scratchpad\yt\p-khongnang.png`, `C:\Users\Admin\AppData\Local\Temp\claude\1d700f08a57a0b49\12b40165-7724-4509-9a97-997b4570a878\scratchpad\yt\cho-duyet.png` | N126 ③④ · N1 · N5 / N125 | LỆCH HÌNH | Nhãn RP2 · "giữ RP1". GIỮ 4 lựa chọn (Vượt bậc, Ngoài thang là luật N1) — mockup gộp "Nâng bậc": **[XM] giữ tính năng cũ**. |
| 11 | Mô tả | GVCN | v31 a3: Mô tả **lập sẵn** từ các vi phạm (sửa được), định dạng | Ô chữ thô "Để trống: máy ghi 'REPORT 2 · …'" + nút "Chèn" + 0/500; không B I U. | N116 ③ · N126 ② | LỆCH HÌNH [KC ô định dạng] | Điền sẵn chữ (không chỉ gợi ý); ô định dạng dùng chung. |
| 12 | Tệp đính kèm | GVCN | v31 a3: "Từ vi phạm · n" tự gộp (✕ bỏ) + Thêm tệp | Chỉ "Thêm + Tệp + Liên kết", không gộp tệp của vi phạm. | N116 ③ (Q3 "Khối Tệp riêng") · N117 | SAI LUẬT (thiếu) | Cần PR máy chủ (dữ liệu tệp của lần xử lý) — chưa có trong main. |
| 13 | Đầu / chân panel | GVCN | d7: không "+ Thêm mô tả"; chân một nút "Lưu xử lý" | "+ Thêm mô tả" đầu panel; chân "Đóng · Lưu xử lý · Lưu · việc tiếp ›"; khi chọn Không nâng: "Gửi Head duyệt" + "Lưu · việc tiếp ›" (hai nút chính khác nghĩa). | N97 · N113 | LỆCH HÌNH [KC] | "Thêm mô tả" vào ⋯; một nút chính theo lựa chọn. |
| 14 | Tuyến sau Head duyệt | GVCN | — | Bước "**Đã thực hiện**". | N112 ("Thực hiện xử lý") | SAI LUẬT (tên) | Đổi tên bước. |

### C. Panel Trao đổi với PH

| # | Phần | Vai | Khung mockup | Hiện trạng | Luật | Mức | Sửa đề xuất |
|---|---|---|---|---|---|---|---|
| 15 | Tiêu đề (nguồn vi phạm) | TVV · Head · Lead TVV · CX | g4 / d11: "Trao đổi với PH · {HV}" | "Trao đổi với PH · **REPORT 1**". Ảnh `C:\Users\Admin\AppData\Local\Temp\claude\1d700f08a57a0b49\12b40165-7724-4509-9a97-997b4570a878\scratchpad\yt\p-traodoi-vp.png` | N126 ③ | THỪA CHỮ | "Trao đổi với PH · {HV}" + nhãn RP1. |
| 16 | Mô tả (nguồn vi phạm) | TVV | B1: mô tả lập sẵn "HV bị xử lý WL 2 ngày…: 3 lần thiếu bài tập trong 2 tuần…" | Chỉ "GVCN: Đã trao đổi với HV và phụ huynh"; muốn biết vi phạm / tệp phải bung Tuyến → bước "GV ghi 3 vi phạm". | N116 (TVV đọc cùng tệp) · N72 ⑤ | SAI LUẬT | Mô tả máy điền: bậc · ngày · danh sách vi phạm + tệp của lần xử lý. |
| 17 | Trả lại một vi phạm | TVV | menu ⋯ › "Trả lại" | Ba tầng: Tuyến → bước GV ghi ▾ → dòng vi phạm "**›**" → "Trả lại". "›" nhưng mở tại chỗ. ⋯ chỉ có "Trả lại cả lần xử lý" · "Bỏ việc…". Ảnh `C:\Users\Admin\AppData\Local\Temp\claude\1d700f08a57a0b49\12b40165-7724-4509-9a97-997b4570a878\scratchpad\yt\p-tvv-vp.png` | N61 · N97 · luật V5 ("›" = đổi trang) | LỆCH HÌNH (khó tìm) | ⋯ › "Trả lại…" mở hộp chọn: một vi phạm / cả lần xử lý + lý do; dòng vi phạm dùng ▾. |
| 18 | Tuyến (nguồn SOS) | TVV | d11: Máy báo SOS → GVCN → TVV → BPXL → GĐCN | HV SOS 2 (Trịnh Bảo Ngọc): Tuyến chỉ một bước "TVV trao đổi với PH · Xong 0/1"; không có bước đầu "Máy báo SOS n". Ảnh `C:\Users\Admin\AppData\Local\Temp\claude\1d700f08a57a0b49\12b40165-7724-4509-9a97-997b4570a878\scratchpad\yt\p-traodoi.png` | N72 ② · N87 | LỆCH HÌNH | Thêm bước đầu (máy, ngày lên SOS); bước của GVCN nếu có. |
| 19 | Khối Việc con | TVV | d11: "+ Thêm việc con" dưới Tuyến, không tiêu đề | Tiêu đề "Việc con" + nút "+ Việc con" riêng. | N97 | LỆCH HÌNH [KC] | Theo khung chung. |

### D. Panel Xếp lịch họp

| # | Phần | Vai | Khung mockup | Hiện trạng | Luật | Mức | Sửa đề xuất |
|---|---|---|---|---|---|---|---|
| 20 | Thân panel | BPXL · Lead BPXL · Head | d12: Mô tả việc chính (gập) → Mô tả việc con → Ngày họp + Giờ → Kết quả / ghi chú → Tuyến | "Mô tả việc chính" gập **và** khối "Việc chính · SOS · HV … Còn 5 việc con" mở sẵn (cùng nội dung); "+ Thêm mô tả"; ô "Kết quả / ghi chú" ở trên **và** "Xếp lịch họp · phần của bạn: Ngày giờ họp · Kết quả" ở dưới (hai ô kết quả); khối "Phụ huynh 0910…". Ảnh `C:\Users\Admin\AppData\Local\Temp\claude\1d700f08a57a0b49\12b40165-7724-4509-9a97-997b4570a878\scratchpad\yt\p-xeplich.png` | N100 (ba khối chữ) · N126 ⑥ | SAI LUẬT + THỪA | Bỏ khối việc chính nhúng; MỘT ô Kết quả; Ngày họp + Giờ ngay dưới Mô tả việc con. |
| 21 | Nút trạng thái | BPXL | d12: một nút trạng thái ở đầu panel | Nút "Đang làm" ở đầu **và** nút "Hoàn thành" ở chân (Trao đổi với PH chỉ có nút đầu). | N113 · N105 | SAI LUẬT (không nhất quán) | Chỉ nút đầu; chân còn "Đóng · Việc tiếp". |
| 22 | Tuyến | BPXL | d12: Máy báo SOS → GVCN → TVV → BPXL → GĐCN | Nhóm "Cùng lúc · 3 bước" + bước trùng "**GVCN meeting CX/GĐCN (sau Mock) · HV**"; thiếu bước đầu. | N91 · spec 5.2 SOS | SAI LUẬT | Bước trùng: PR-B; thứ tự + bước đầu như mockup. |
| 23 | Tiêu đề | BPXL | d12: "Xếp lịch họp · HV" / "MB FT 101" | Tiêu đề + dòng "HV · lớp · SOS 3 · 18/09/2026" (hạn lặp với ô Hạn; "SOS 3" thay S3). | N126 ⑪ · N106 | THỪA CHỮ | Bỏ hạn ở dòng phụ; nhãn S3. |

### E. Panel Kết quả meeting

| # | Phần | Vai | Khung mockup | Hiện trạng | Luật | Mức | Sửa đề xuất |
|---|---|---|---|---|---|---|---|
| 24 | Khối việc chính nhúng | Head (người ghi khi không GĐCN / CX) | d13: chỉ "Mô tả việc chính" gập | Khối "Việc chính · SOS · Ngô Bảo Châu" có **ô hạn 19/09 + nút "Hoàn thành" của việc chính** ngay trong panel việc con. Ảnh `C:\Users\Admin\AppData\Local\Temp\claude\1d700f08a57a0b49\12b40165-7724-4509-9a97-997b4570a878\scratchpad\yt\p-kqhop.png` | N113 · N91 | SAI LUẬT (dễ bấm nhầm) | Bỏ; sửa việc chính bằng bấm tên việc chính ở đầu panel (breadcrumb "SOS · HV ›" đã có). |
| 25 | Lịch họp | Head / GĐCN / CX | d13: dòng "Lịch họp 02/12/2026 18:00" (hoặc "chưa xếp") | Không có dòng lịch họp. | N58 · d13 | LỆCH (thiếu) | Thêm dòng căn cứ Lịch họp. |
| 26 | Hạn | — | N91: con hạn 5 ngày từ lúc lên SOS | Kết quả meeting hạn **27/09** (mặc định riêng `meeting_ket_qua`, `shared/domain/hanMacDinh.ts:80`), con khác 18–19/09. | N91 ("cấu hình riêng thắng") | HỎI | Xem LH7. |
| 27 | Câu chặn máy chủ | ai không quyền | — | "Chỉ CX, TVV của HV hoặc Head ghi được kết quả meeting." (`giaoViec.ts:1285`) — thiếu GĐCN. | N75 · N126 ⑬ | THỪA / SAI CHỮ | Ghi đúng vai; theo ⑬ việc không làm được thì không hiện. |

### F. Panel lô "Meeting CX/GĐCN (sau Mock)" · "GVCN meeting với HV" · "Trao đổi ngắn với HV"

| # | Phần | Vai | Khung mockup | Hiện trạng | Luật | Mức | Sửa đề xuất |
|---|---|---|---|---|---|---|---|
| 28 | Cả panel (`BangPhoiHop.tsx`) | GVCN · Head | d10: panel việc con MỘT HV, khung chung (Trạng thái · Phụ trách · Hạn · Theo dõi), Mô tả việc chính + Mô tả việc con + Kết quả + Tuyến | Bảng HV · chấm tuyến · nút "**Xác nhận**" + "**Bỏ việc…**" từng HV + "Xác nhận 4 HV ▾"; cột Tuyến của dòng Meeting CX ghi sai bước "GVCN meeting với HV · Trần Ngọc Hà"; chân "Đã làm · hồ sơ lớp ›". Ảnh `C:\Users\Admin\AppData\Local\Temp\claude\1d700f08a57a0b49\12b40165-7724-4509-9a97-997b4570a878\scratchpad\yt\p-meet-gvcn.png`, `C:\Users\Admin\AppData\Local\Temp\claude\1d700f08a57a0b49\12b40165-7724-4509-9a97-997b4570a878\scratchpad\yt\p-gvcnmeet.png` | N126 ⑥ · N91 · N100 · N105 | SAI LUẬT | Bỏ khỏi Công việc + hồ sơ: mỗi việc con GVCN mở panel khung chung (nút Hoàn thành, ghi Kết quả). "Xác nhận n HV" một lần mất theo N91 (bỏ lô) — ghi ở khop-khac. |
| 29 | Hồ sơ HV › Việc cần làm | GVCN | v31 b1: bấm dòng → panel 60 % | "Meeting CX/GĐCN (sau Mock) · HV → **Xác nhận**", "GVCN meeting với HV → **Xác nhận**". Ảnh `C:\Users\Admin\AppData\Local\Temp\claude\1d700f08a57a0b49\12b40165-7724-4509-9a97-997b4570a878\scratchpad\yt\hshv-chau.png` | N115 · N126 ⑥ | SAI LUẬT | Như #28. |

### G. Panel SOS · việc chính

| # | Phần | Vai | Khung mockup | Hiện trạng | Luật | Mức | Sửa đề xuất |
|---|---|---|---|---|---|---|---|
| 30 | Mô tả việc chính | GVCN | d9: tên + điểm đậm, danh sách chấm | Chữ thô từng dòng. Ảnh `C:\Users\Admin\AppData\Local\Temp\claude\1d700f08a57a0b49\12b40165-7724-4509-9a97-997b4570a878\scratchpad\yt\p-sos-gvcn.png` | N103 · N126 ② | LỆCH HÌNH [KC] | Mô tả lập sẵn có định dạng (dữ liệu máy điền dùng B / danh sách). |
| 31 | Phụ trách | GVCN | d9: ô bấm "Trần Ngọc Hà ▾" | Chữ thường, không đổi được. | N72 ⑥ (đổi được mọi việc trong tuyến, gồm SOS của GVCN) | SAI LUẬT [KC?] | Ô bấm như việc khác. |
| 32 | Tiêu đề | GVCN | d9: "SOS · HV" / "MB FT 101 · W4 NOV · MT2" | "SOS · Đỗ Minh Khôi" rồi "Đỗ Minh Khôi · MB FT 101" (tên lặp, thiếu lượt / tuần). | N126 ⑪ | THỪA CHỮ | Như mockup. |
| 33 | Tuyến | mọi vai | d9 / e1: tên bước gạch chân, bấm → panel việc đó | Tên bước **không phải nút** (chỉ ▾ bung tại chỗ); có nhóm "Cùng lúc · n bước"; thiếu bước "Máy báo SOS". | N95 · N126 ① | SAI LUẬT [KC Tuyến] | Khối Tuyến dùng chung; ở hồ sơ lớp tên bước đã bấm được (mở panel 60 %). |

### H. Hồ sơ lớp › Ý thức & Phối hợp

| # | Phần | Vai | Khung mockup | Hiện trạng | Luật | Mức | Sửa đề xuất |
|---|---|---|---|---|---|---|---|
| 34 | Rê vi phạm | GVCN · Head | v31 a2b: mỗi vi phạm một dòng bấm được, rê → hộp | Rê: **cả ô Vấn đề** đổi nền một khối (một nút bọc cả ô); từng dòng vi phạm không gạch, không đổi màu. Bấm → hộp mô tả + tệp + Sửa / Xoá (đúng). Ảnh `C:\Users\Admin\AppData\Local\Temp\claude\1d700f08a57a0b49\12b40165-7724-4509-9a97-997b4570a878\scratchpad\yt\hover-vp.png`, `C:\Users\Admin\AppData\Local\Temp\claude\1d700f08a57a0b49\12b40165-7724-4509-9a97-997b4570a878\scratchpad\yt\click-vp.png` | N126 ⑤ · N116 ② | LỆCH HÌNH | Mỗi vi phạm một nút riêng: rê → gạch chân + nền dòng; focus-visible (`ClassYThucCard.tsx`). |
| 35 | Cột Đã xử lý | GVCN | a1: nhãn GVCN / TVV thẳng đường chữ | Nhãn "GVCN" nhỏ, cao hơn chữ "Lần này: Report 2" bên cạnh (lệch đường chữ — "lên xuống"). Ảnh `C:\Users\Admin\AppData\Local\Temp\claude\1d700f08a57a0b49\12b40165-7724-4509-9a97-997b4570a878\scratchpad\yt\hsl-lichsu.png` | N126 ⑤ | LỆCH HÌNH | Căn baseline, cột cố định. |
| 36 | Nhãn bậc dưới tên HV | GVCN | a1: "WL 1" | "Report 1", "WL 2". | N126 ③ | LỆCH HÌNH | RP1 / WL2 (LH6). |
| 37 | Bước đang làm | GVCN | a1: tên bước gạch chân | Màu link, không gạch. Bấm → panel 60 % (đúng). | v31 ĐX1 | LỆCH HÌNH | Gạch chân như mockup. |
| 38 | "Lịch sử · n" | GVCN | a1: chữ "Lịch sử · 3 ▾" mở trong khối | Nút viền "⏱ Lịch sử · 1 ›" ("›" = đổi trang theo V5). Bấm thử chưa thấy bung — cần kiểm lại khi sửa. | V5 · N115 | LỆCH HÌNH | Chữ + ▾. |
| 39 | HV dưới ngưỡng | GVCN | a1: không có nút trên dòng | Nút cũ "Đã xem · 1" + "Xác nhận xử lý" trong ô Vấn đề (Nguyễn Minh An) — cũng ở hồ sơ HV. Ảnh `C:\Users\Admin\AppData\Local\Temp\claude\1d700f08a57a0b49\12b40165-7724-4509-9a97-997b4570a878\scratchpad\yt\hshv-an.png` | N115 | LỆCH HÌNH | GIỮ thao tác (Ghi nhận / xử lý tự nguyện — tính năng cũ), đặt ở cột Bước đang làm hoặc hộp vi phạm; [XM] nếu khác. |
| 40 | Số tab | GVCN | a1: tab "Ý thức & Phối hợp 5" = chip "Ý thức 5" | Tab "**1**" nhưng chip "Ý thức · **7**" cùng trang. | CLAUDE.md "cùng số cùng nguồn" | SAI (số lệch) | Cùng nguồn `dongYThuc` (`ClassOverviewPage.tsx:213–215`). |
| 41 | Tab con Phối hợp SOS | GVCN | v31: dòng SOS · HV, nhãn S thẳng hàng | Chip "SOS 3" lúc cạnh tên, lúc xuống dòng (Phạm Khánh Linh, Hoàng Bảo Ngọc). Ảnh `C:\Users\Admin\AppData\Local\Temp\claude\1d700f08a57a0b49\12b40165-7724-4509-9a97-997b4570a878\scratchpad\yt\hsl-sos.png` | N106 · N126 ⑤ | LỆCH HÌNH | Nhãn S3 cố định cạnh tên, lượt ở dòng dưới. |

### I. Hồ sơ HV › Ý thức & Phối hợp

| # | Phần | Vai | Khung mockup | Hiện trạng | Luật | Mức | Sửa đề xuất |
|---|---|---|---|---|---|---|---|
| 42 | Cấp bậc | GVCN | v31 b1: "Sửa cấp bậc", thang 7 mốc | Nút "**Xác nhận cấp bậc**" kể cả HV đã có bậc từ lần xử lý (Nguyễn Minh An WL 1); thang "Report 1 · Report 2 · WL 1 · Report 4…". Ảnh `C:\Users\Admin\AppData\Local\Temp\claude\1d700f08a57a0b49\12b40165-7724-4509-9a97-997b4570a878\scratchpad\yt\hshv-an.png` | N70 · N126 ③ | LỆCH HÌNH | Tên nút theo N70 (khai lần đầu / sửa); nhãn thang ngắn. |
| 43 | Lịch sử vi phạm | GVCN | b1 | Nhãn "Report 2", "WL 1". | N126 ③ | LỆCH HÌNH | Nhãn ngắn. |

### J. Theo vai (tóm tắt)

| Vai | Đã thấy |
|---|---|
| QT | "Của tôi" 0 việc; "Tất cả" đủ nhóm; mở Xử lý vi phạm làm được ngay, có Khẩn cấp. Vùng này không gặp câu "Chỉ X… làm được". |
| Head | Của tôi: Kết quả meeting (vì không GĐCN / CX gán CN — đúng N75). Chờ duyệt có thẻ Ý thức "Ngoài thang · WL 3". Lỗi #3 #5 #8 #24. |
| GVCN | Lỗi #1 #2 #9–#14 #28–#43. |
| GV (Phạm Thu Trang) | Không có việc Ý thức mở trong seed (không có trả lại) → **chưa bấm thử "Sửa vi phạm"**. |
| TVV | Lỗi #6 #15–#19. |
| Lead TVV | Thấy như CX (đúng N76). Không có việc riêng trong seed. |
| BPXL / Lead BPXL | Lỗi #4 #20–#23. Lead chỉ thấy việc BPXL (đúng N118). |
| CX | "Tất cả" như Head. Không có Kết quả meeting của mình (CX gán toàn hệ thống, không gán CN). |
| GĐCN | Thêm tay, không có việc → **chưa bấm thử panel Kết quả meeting của GĐCN**. |

---

## 2. Lỗ hổng luật (xếp theo mức)

| # | Mức | Lỗ hổng | Khuyến nghị |
|---|---|---|---|
| LH1 | **Chặn / sai luật** | **Phối hợp SOS đang chạy HAI mô hình cùng lúc**: lô theo lớp (PHOI-HOP-V2, panel "Xác nhận / Bỏ việc") và việc chính mỗi HV (N91). Việc chính chỉ hiện khi GVCN hết việc con → GVCN không gia hạn / Hoàn thành việc chính từ danh sách; ngược lại Head ghi Kết quả meeting lại thấy nút Hoàn thành việc chính (#24). Số "Phối hợp SOS" ở Công việc (6 việc) ≠ hồ sơ lớp (10). | Một mô hình N91: mỗi HV một việc chính "SOS · HV", con lồng dưới ở mọi vai; bỏ dòng lô + `BangPhoiHop` ở Công việc / hồ sơ. Logic máy chủ làm SAU PR-B (cùng `mywork.ts`, `phoiHop.ts`). |
| LH2 | Sai luật | Dòng "Meeting CX/GĐCN (sau Mock)" của GVCN trùng phần BPXL / CX: hiện ở Công việc, ở Tuyến (bước "GVCN meeting CX/GĐCN"), ở hồ sơ HV "Việc cần làm". | PR-B đang bỏ; kiểm lại CẢ BA chỗ sau merge. |
| LH3 | Mâu thuẫn | Xếp lịch họp có **hai ô kết quả** và **hai nút Hoàn thành** (#20 #21): người làm không biết ghi vào đâu, bấm nút nào là xong; khác Trao đổi với PH. | Một ô Kết quả, một nút trạng thái (N100 / N113). Kiểm hai ô có lưu cùng cột không trước khi gộp. |
| LH4 | Luồng khó / thiếu thông tin | TVV báo PH về vi phạm nhưng mô tả việc không có vi phạm + tệp (#16); trả lại một vi phạm nằm ba tầng (#17). | Mô tả máy điền + ⋯ "Trả lại…" (chọn vi phạm / cả lần). |
| LH5 | Số lệch | Tab hồ sơ lớp "1" vs chip "Ý thức · 7" (#40); Đang theo dõi tách mục "Trao đổi với PH về kết quả Test" (#7); đầu mục TVV đếm dòng, mockup đếm việc · HV (#6). | Một nguồn đếm, cùng đơn vị (việc · HV · quá hạn). |
| LH6 | Nhãn không đồng bộ | Ít nhất 5 hàm tên bậc: `bacNgan` (`shared/domain/yThuc.ts:426`, viết hoa theo luật cũ GD-4d "lời 35"), `ClassYThucCard.tenBac`, `StudentYThucSection.tenBac`, `KhaiBacPanel.tenBac`, `ChuyenLopPanel.tenBac` → cùng một bậc hiện "REPORT 2" / "Report 2" / "WL 2". | MỘT hàm nhãn ngắn RP1 · RP2 · WL1 · RP4+M · RP5 · WL2 · RP7… cho mọi chip / dòng / thang. **Hỏi chủ SP:** văn bản gửi PH (xuất Báo cáo PH, mô tả Trao đổi với PH) giữ chữ đủ "Report 2 / Warning Letter 1"? Khuyến nghị: giữ chữ đủ chỗ PH đọc, nhãn ngắn mọi chỗ khác. |
| LH7 | Luật chưa rõ | Kết quả meeting hạn theo mặc định riêng (~14 ngày) trong khi N91 nói con hạn 5 ngày từ lúc lên SOS "trừ cấu hình riêng của Quản trị". | Khuyến nghị giữ (cấu hình riêng thắng, họp cần thời gian xếp); ⓘ ở ô Hạn ghi nguồn hạn. |
| LH8 | Chặn kiểm | Seed demo thiếu GĐCN, Lead TVV, Lead BPXL, trả lại vi phạm (Sửa vi phạm), Thực hiện xử lý đang mở, Hỏi tình hình, Khai bậc HV cũ → chủ SP / PTA không bấm thử được, ảnh cặp pha 2 thiếu dữ liệu. | Một PR seed nhỏ TRƯỚC pha 2 (không đổi luật). |
| LH9 | Quyền / chữ | Câu chặn Kết quả meeting thiếu GĐCN (#27); theo ⑬ "việc hiện ở ai thì người đó làm được" — cần soát mọi việc vùng này hiện cho người không làm được. | Sửa chữ + soát cùng PR SOS. |
| LH10 | Sai luật [KC] | Bấm Khẩn cấp: danh sách hiện "✓ Đã lưu" như xong + số đếm giảm (#8). | Khung chung sửa; vùng này chỉ kiểm lại. |

---

## 3. Đề xuất chia PR pha 2 (một màn một PR, chờ PTA / chủ SP)

| PR | Phạm vi | Phụ thuộc |
|---|---|---|
| YT-0 seed | Thêm vai + tình huống thiếu (LH8) | không |
| YT-1 nhãn + chữ dòng | Một hàm nhãn bậc ngắn (LH6) + bỏ chữ lặp dòng Công việc (#1 #3–#6) — không đổi bố cục | câu hỏi LH6 |
| YT-2 panel Xử lý vi phạm | #9–#14 (phần tệp gộp cần PR máy chủ N116 ③ riêng) | YT-1 |
| YT-3 Phối hợp SOS một mô hình | LH1: máy chủ `mywork.ts` + bỏ `BangPhoiHop` ở Công việc / hồ sơ (#2 #28 #29 #30–#33 phần của vùng) | PR-B merge |
| YT-4 Xếp lịch họp + Kết quả meeting | #20–#27 | PR-B merge (cùng `giaoViec.ts`) |
| YT-5 Trao đổi với PH | #15–#18 | YT-1 |
| YT-6 hồ sơ lớp + hồ sơ HV tab Ý thức | #34–#43 | YT-1 |

Việc [KC] (#8 #11 ô định dạng · #13 · #19 · #30 · #31 · #33) chuyển session "ra-khung-chung"; vùng này kiểm lại sau khi họ merge.
