# Rà lại Công việc — vùng THÀNH PHẦN CHUNG (N126 ①②⑦⑧⑨⑬ + khung panel N100 / N113 + dòng danh sách)

Pha 1 (chỉ rà, KHÔNG sửa mã). Session "khung chung" · 02/12 · Opus 5.5 high. Nguồn: plan.md 1.6 N84–N126 (gồm bổ sung N126 ⑨ "Khẩn tự hoàn thành", ⑬ "hiện thì làm được" — #2507, #2508),
mockup đã duyệt `thiet-ke/v30/cong-viec.html` (+ ghi chú mục 11–14), `thiet-ke/v31/dong-bo.html`.

## 0. Cách rà

- Bản demo seed của worktree (ngày demo 14/09/2026), máy dev cổng riêng (API 4110 · web 5283), tối, 1440 + 375.
- Kịch bản Playwright bấm **mọi dòng** (≤ 14 dòng / nhóm) của từng vai × phạm vi, ghi: panel mở được không · câu "Chỉ … hoặc Head làm được" · số bước Tuyến / số bước bấm được ·
  có nút Hoàn thành / Khẩn · hạn sửa được không · chữ `**` · cuộn ngang. Kết quả thô: `<ẢNH>\<vai>-<phạm vi>-<rộng>.json`.
- Vai đã bấm: **QT** (Đỗ Vũ Tuấn Phong, id 1 — Của tôi + Tất cả, 1440 + 375) · **Head** MB (Nguyễn Khánh Vy, 2 — Của tôi + Tất cả) · **GVCN** (Trần Ngọc Hà, 7 — 1440 + 375) ·
  **GV** (Phạm Thu Trang, 9) · **TVV** (Phan Mai, 27 — 1440 + 375; Nguyễn Thu Hương, 23) · **CX** (Vũ Thanh Tâm, 24 — Của tôi + Tất cả) · **BPXL** (Lương Thu Trang, 33) · **Admin** (Phạm Thanh Xuân, 26 — Tất cả; Đào Minh Ngọc, 22).
  **GĐCN: seed KHÔNG có tài khoản** → không bấm thử được (xem L9); bước "GĐCN ghi kết quả họp" rơi về Head.
- Thêm: hồ sơ HV `/hoc-vien/58?tab=y-thuc` (Ngô Bảo Châu) · hồ sơ lớp `/hoc-vien/lop/3?tab=y-thuc` · Đang theo dõi · thử API bật / tắt Khẩn ở 6 loại việc.
- **`<ẢNH>` = `C:\Users\Admin\AppData\Local\Temp\claude\412f9cae721c361c\035f7fe4-8d9e-486b-b7d3-182ddcf5457d\scratchpad\anh\`** (thư mục tạm, không vào repo; khởi động lại máy có thể mất). Ảnh mockup: `mk-v30-<mã>.png` cùng thư mục.

## 1. Tóm tắt theo yêu cầu — gốc lỗi trong mã

| Yêu cầu | Hiện trạng đã kiểm | Gốc (mã) |
|---|---|---|
| ① Tuyến bấm được mọi nơi | Gần như **không bước nào bấm được** trừ khi bước đó đang nằm trong danh sách Công việc của chính người xem. GVCN giữ "SOS · Đỗ Minh Khôi": 0/2 bước · TVV Phan Mai: 0/1–0/5 · QT hồ sơ HV: 0/5 · Đang theo dõi: 0/2 · Bàn giao (GVCN): 0/5. Bước đã xong không bao giờ bấm được (mockup f15 / e2: mọi tên bước gạch chân, kể cả đã xong). | `moBuoc` (`HoTroHocVienTab.tsx:456`) chỉ tìm dòng `phang(dsGoc)` + `lamTaiCho`; hồ sơ HV / lớp dùng danh sách "Việc cần làm" của hồ sơ; `viecCuaBuoc` (`yThuc/viecCuaBuoc.ts`) chỉ dựng được 3 loại (xu_ly · da_thuc_hien · tinh_hinh). Không có → tên thành chữ trơn. |
| ② Mô tả / Kết quả có định dạng | `OChu` = textarea, nút **B · U · •** chỉ chèn `**` / `__` / `- ` (không I, không link) — lúc sửa thấy ký hiệu thô. Chỗ khác KHÔNG có định dạng: Mô tả Xử lý (textarea + nút "Chèn"), khối "Việc chính · SOS" trong Tuyến, Kết quả họp, Trao đổi với PH, Case. Nội dung bước Tuyến (`nd-than`) in chuỗi thô. Mockup d9 / d13 / d22: soạn thảo trực quan (đậm, gạch đầu dòng hiện thật), thanh B · I · U · • · 🔗. | `KhoiGiaoViec.tsx:345–433` (`ChuNhe`, `OChu`) — theo PTA chốt XM-2 02/12 "ký hiệu nhẹ"; N126 ② (sau đó) đòi hiện định dạng như mockup. |
| ③ (⑨) Bấm Khẩn cấp | Tái hiện đúng ảnh chủ SP (Head, Trao đổi với PH · REPORT 1 · Trịnh Ngọc Ánh): dòng thành **"✓ Đã lưu …"**, 12 giây sau **biến khỏi danh sách**; không nhãn "Khẩn", chip "Khẩn cấp" không hiện → nhìn như việc tự hoàn thành. **Máy chủ đúng**: thử API 6 loại (Chốt lộ trình · Bàn giao · Nhận thông tin · việc tay · Trao đổi với PH · Xử lý) — bật Khẩn không đổi `mo` / `hoanThanh`, việc vẫn trong `/my-work` với `khan = true`. | `KhoiGiaoViec.daDoi` → `onDaDoi` = `onDaLam` của panel (`PanelViec.tsx:554`, `doi`) → `HoTroHocVienTab.daLam` (dòng 466): giữ dòng + dải "✓ Đã lưu" + **ẩn dòng chờ dữ liệu mới** (`anCho`). Việc tay: `MgmtTasksPage.tsx:520` `datKhan` gọi `xong()`. Mọi thay đổi khối đầu (Khẩn · hạn · theo dõi · mô tả · kết quả) bị coi là "đã làm xong". |
| ④ (⑦) Sửa hạn | Khối đầu có hạn sửa được cho QT / Head / CX ở: Xử lý · Xếp lịch họp · SOS việc chính · Bàn giao · Chốt lộ trình · Trao đổi với PH (một HV) · việc tay. **Không sửa được (không có khối đầu):** panel lô cũ Phối hợp SOS theo lớp — "Meeting CX/GĐCN (sau Mock)", "GVCN meeting với HV", "Trao đổi ngắn với HV" (= ảnh Meeting CX/GĐCN của chủ SP) — và dòng Trao đổi với PH gộp nhiều HV khi người xem không phải TVV. Chấm / Case / Báo cáo PH hạn khoá — đúng N119 (việc luật không giao giữ luật hạn). | `PanelPhoiHop` (`PanelViec.tsx:525`) chỉ vẽ `KhoiGiaoViec` khi `phoi_hop_viec:<id>` (một HV); dòng lô theo lớp không có khối. Dòng gộp đi `TomTatTheoDoi` (xem ⑤). |
| ⑤ (⑧⑬) QT xem mọi việc | `TomTatTheoDoi` thay panel thật khi `lamThay = false`: tóm tắt 2–3 dòng + "Chỉ {X} hoặc Head làm được việc này". QT: 5 dòng · **Head chi nhánh: 4 dòng (câu bảo "hoặc Head" trong khi người xem LÀ Head)** · CX: 33 / 52 dòng (Case, Bàn giao, Báo cáo PH, Nhận thông tin, Trao đổi với PH gộp). Cùng loại việc mà dòng một HV làm được, dòng gộp thì không. | `HoTroHocVienTab.tsx:593` (`khoaPanel`) + `:889–935` (`TomTatTheoDoi`); `lamThayCua` (`server/src/worklist/mywork.ts:2309`) thiếu nhánh cho `bao_ph_yt` gộp, `nhan_tin`, `ban_giao*` theo vai CX, `bao_cao_ph` (CX)… → rơi về `false`. |
| ⑥ Khung panel chung + dòng | Việc con SOS: **hai khối việc chính** (gập "Mô tả việc chính" + khối "Việc chính · SOS · … [ô hạn] [Hoàn thành]" trong Tuyến) · **hai nút Hoàn thành** (đầu panel + chân) · Xếp lịch họp **hai ô Kết quả** · dải "Bạn đang theo dõi · chỉ xem" (N88 đã bỏ) · việc tay còn khối "Trạng thái · Tạm ngưng" (N100 đã bỏ). Dòng: "Xếp lịch họp Xếp lịch họp CX/GĐCN", "Meeting CX/GĐCN (sau Mock) · HV" hai lần, "REPORT 1 … · bậc kế tiếp: Report 1". | `KhoiTuyen` vẽ `KhoiViecChinh` khi `!anCha` (`KhoiTuyen.tsx:58`); `KhungPanel` chân của từng panel; `PanelMeeting` khối "phần của bạn"; tên dòng ghép `tieuDe` + chi tiết ở `DanhSachViec.chiTiet`. |

## 2. Bảng lệch

Mức: **chặn** (không làm được / mất việc) · **sai luật** · **lệch hình** · **thừa chữ**. Vùng: **KC** = khung chung (session này) · **YT** = Ý thức & phối hợp · **VH** = Vận hành / Chuyển lớp / Case / Chấm.

| # | Màn / loại việc | Vai | Khung mockup | Hiện trạng web (ảnh) | Luật | Mức | Sửa đề xuất | Vùng |
|---|---|---|---|---|---|---|---|---|
| 1 | Panel Xử lý vi phạm · Tuyến | QT, Head | d7: mọi tên bước là link | 3 bước, 0 bấm được — `<ẢNH>qt-tat-ca-1440-y-thuc-2.png` | N95, N126 ① | chặn | Hàm chung dựng dòng việc từ `buoc.viec {loai,id}` cho MỌI loại (mở rộng `viecCuaBuoc`), mở `PanelViec` tại chỗ có "‹"; máy chủ trả cờ xem / làm khi panel GET như hôm nay. Bước không quyền xem nội dung: tên vẫn bấm, panel hiện phần được xem (L11). | KC |
| 2 | Trao đổi với PH · REPORT 1 (Trịnh Ngọc Ánh) · Tuyến | Head, TVV | d11: bước GV ghi / GVCN xử lý gạch chân | 3 bước, 0 bấm (bước đã xong) — `<ẢNH>khan-head-1-mo.png` | N95, f15 | chặn | như #1 (bước đã xong cũng mở). | KC |
| 3 | SOS · {HV} việc chính | GVCN (chủ việc chính) | d9: 5 bước, mọi tên gạch chân | 0/2 bước bấm được — `<ẢNH>gvcn-toi-1440.json` (sos_cha:121/123/185) | N91, N95 | chặn | như #1. | KC |
| 4 | Hồ sơ HV › Ý thức & Phối hợp · Tuyến SOS | QT | e2: "SOS · {HV}" + Tuyến, tên bước gạch chân, mở cùng panel như Công việc | 5/5 bước chữ trơn, không dòng "SOS · {HV}" — `<ẢNH>qt-hshv-58-mo.png` · `<ẢNH>mk-v30-e2.png` | N95, N115, v31 Q2 | chặn | Provider `MoViecBuoc` của hồ sơ HV dùng CÙNG hàm #1 (không phụ thuộc "Việc cần làm" của hồ sơ). Dòng "SOS · {HV}": vùng YT. | KC (+YT dòng) |
| 5 | Hồ sơ lớp › Ý thức · cột Bước đang làm | QT | v31: tên bước mở panel 60 % | "GVCN xử lý" bấm được, "Head duyệt" chữ — `<ẢNH>qt-hslop-3.png` | N115, N126 ① | sai luật | như #4. | KC |
| 6 | Đang theo dõi · mở một tuyến | GVCN | c2: panel = Tuyến (bước đang làm mở sẵn), mọi tên gạch chân, "Bỏ theo dõi" ở chân | Mở panel của BƯỚC đang làm + dải "Bạn đang theo dõi · chỉ xem"; 0/2 bước bấm; "SOS · Đỗ Minh Khôi" đầu panel không bấm được — `<ẢNH>gvcn-theodoi-mo.png` · `<ẢNH>mk-v30-c2.png` | N85, N88, N95 | sai luật | Dòng Đang theo dõi mở panel TUYẾN như c2; bỏ dải "đang theo dõi · chỉ xem"; tên bước như #1. | KC |
| 7 | Mọi ô Mô tả / Kết quả (khối chung, việc tay, SOS việc chính) | mọi vai | d9 · d13 · d22: soạn thảo trực quan B · I · U · • · 🔗, chữ hiện đúng định dạng | textarea + `**` / `__` khi sửa; thiếu I và link — `<ẢNH>head-mgmt8.png` · `<ẢNH>mk-v30-d22.png` | N97, N102, N126 ② | sai luật | MỘT thành phần `ODinhDang` (contenteditable, thanh B · I · U · • · 🔗, Ctrl+B / I / U, dán = chữ trơn) cho mọi ô; LƯU vẫn là chuỗi ký hiệu nhẹ (tương thích dữ liệu cũ) + `*nghiêng*` + `[chữ](https://…)`; HIỆN bằng phần tử React (không innerHTML), link chỉ http / https / mailto, `rel="noopener"` → không XSS; chuông / Excel / PDF dùng hàm `chuTron()` bỏ ký hiệu. Chờ PTA thay XM-2 (L6). | KC |
| 8 | Mô tả Xử lý · Kết quả họp · Trao đổi với PH · khối "Việc chính" trong Tuyến · nội dung bước Tuyến | mọi vai | như #7 | textarea trơn + nút "Chèn" (Xử lý) / chữ trơn không gạch đầu dòng (khối việc chính) / chuỗi thô (`nd-than`) — `<ẢNH>qt-tat-ca-1440-y-thuc-2.png` · `<ẢNH>qt-tat-ca-1440-y-thuc-3.png` | N126 ② | sai luật | Thay bằng `ODinhDang` (#7); nơi đọc (Tuyến bung, chuông) dùng cùng hàm hiện. Các panel thuộc vùng YT / VH chỉ đổi ô, không đổi bố cục. | KC |
| 9 | Bấm Khẩn cấp (mọi việc có nút) | Head, QT, CX | b9: dòng ở lại, lên đầu mục, nhãn "Khẩn" cạnh hạn, chip "Khẩn cấp n" | "✓ Đã lưu …" rồi dòng biến mất, không nhãn Khẩn, chip không hiện — `<ẢNH>khan-head-2-sau.png` · `<ẢNH>khan-head2-3-12s.png` | N84, N102, N126 ⑨ | chặn | Tách hai báo hiệu: `onDaDoi` (đổi thuộc tính: Khẩn · hạn · theo dõi · người · mô tả · kết quả) = chỉ tải lại `/my-work`, dòng ở nguyên, panel giữ; `onDaLam` CHỈ khi Hoàn thành / lưu xong luồng. Việc tay: `datKhan` / `patch` bỏ `xong()`. Thêm phép kiểm B5. | KC |
| 10 | Panel lô Phối hợp SOS theo lớp ("Meeting CX/GĐCN (sau Mock)", "GVCN meeting với HV", "Trao đổi ngắn với HV") | QT, Head, CX, GVCN | d9 / d10: không còn lô theo lớp; mỗi HV "SOS · {HV}" + việc con, khối đầu chung | Bảng HV + "Xác nhận" / "Bỏ việc…", không khối đầu → **không ai sửa được hạn / người / Khẩn** — `<ẢNH>qt-meeting-cx.png` | N91, N126 ⑥⑦ | chặn | Bỏ dòng lô cũ khỏi Công việc khi HV đã có "SOS · {HV}" (L2); việc con dùng khối đầu chung → hạn sửa theo N119. Bố cục panel: vùng YT; hạn / khối đầu: KC. | KC + YT |
| 11 | Trao đổi với PH gộp nhiều HV (MT1 / MT2 · Trao đổi với gia đình; Chuyển lớp) | QT, **Head**, CX | d11 / g4: cùng panel TVV dùng, Head / QT làm được | Tóm tắt + "Chỉ Phan Mai hoặc Head làm được việc này" (cả khi người xem là Head) — `<ẢNH>qt-tat-ca-1440-y-thuc-13.png` | N88, N126 ⑧⑬ | chặn | Bỏ `TomTatTheoDoi`: mọi dòng mở CÙNG panel; không quyền thì ô chỉ đọc, câu chặn đặt tại nút khi bấm (lý do + bước kế). `lamThayCua` dùng cùng hàm quyền máy chủ khi lưu cho dòng gộp (`bao_ph_yt`, `nhan_tin`, `ban_giao*`, `bao_cao_ph`). | KC |
| 12 | Nhận thông tin · Chuyển lớp | QT | d21 | Tóm tắt + "Chỉ … làm được" — `<ẢNH>qt-tat-ca-1440.json` (nhan_tin:2) | N88, N118 | chặn | như #11. | KC |
| 13 | Case (Mô tả / Xác nhận / PA / Kết quả) · Bàn giao · Báo cáo PH | CX | f7 "Chỉ xem": cùng panel, ô chỉ đọc, chân ghi ai làm được | 33 / 52 dòng chỉ ra tóm tắt + "Chỉ … làm được" — `<ẢNH>cx-tat-ca-1440.json` · `<ẢNH>cx-tat-ca-1440-van-hanh-9.png` | N52, N88, f7 | sai luật | như #11 (chế độ chỉ xem của panel thật). | KC |
| 14 | Việc con SOS (Xếp lịch họp, Trao đổi với PH…) | BPXL, QT, Head | d10 / d12: một khối gập "Mô tả việc chính", không khối việc chính thứ hai | Thêm khối "Việc chính · SOS · {HV} · Phụ trách … · Còn 5 việc con [ô hạn] [Hoàn thành]" trong Tuyến — `<ẢNH>qt-tat-ca-1440-y-thuc-3.png` · `<ẢNH>bpxl-toi-1440-y-thuc-1.png` · `<ẢNH>mk-v30-d10.png` | N100, N113 | thừa chữ | Panel việc con truyền `anCha` cho `KhoiTuyen`; sửa việc chính = bấm "SOS · {HV} ›" đầu panel. | KC |
| 15 | Mọi panel có nút trạng thái (việc con SOS, Nhận thông tin, Trao đổi với PH…) | mọi vai | N113: MỘT nút "Đang làm ⇄ Hoàn thành" ở đầu; mockup không chân | Thêm nút "Hoàn thành" ở chân + "Đóng" + "Việc tiếp ›" — `<ẢNH>bpxl-toi-1440-y-thuc-1.png` | N100, N113 | sai luật | Bỏ "Hoàn thành" ở chân khi khối đầu có nút trạng thái; "Đóng" thừa (đã có ✕) — giữ "Việc tiếp ›" khi có. | KC |
| 16 | Xếp lịch họp | BPXL | d12: Mô tả việc con → Ngày họp · Giờ → Kết quả / ghi chú → Tuyến | "Kết quả / ghi chú" ở trên + "Xếp lịch họp · phần của bạn: Ngày giờ họp (tuỳ chọn) · Kết quả (tuỳ chọn)" dưới Tuyến (hai ô Kết quả); không Mô tả việc con mà "+ Thêm mô tả" — `<ẢNH>bpxl-xeplich.png` · `<ẢNH>mk-v30-d12.png` | N100 (ba khối chữ) | sai luật | Thứ tự khung chung: Mô tả việc chính (gập) · Mô tả việc con · **trường riêng của loại** (Ngày họp · Giờ) · Kết quả / ghi chú · Tuyến · Việc con · Nhật ký. Một ô Kết quả. | KC (+YT trường riêng) |
| 17 | Đầu panel việc con | mọi vai | d10 / d12: "SOS · {HV} ›" · "{Tên việc} · {HV}" · "{Lớp}" | "Xếp lịch họp" · "Ngô Bảo Châu · MB FT 101 · SOS 3 · 18/09/2026" (lặp hạn đã có ở khối đầu, thêm chip SOS) — `<ẢNH>bpxl-toi-1440-y-thuc-1.png` | N113, ⑪ | thừa chữ | Đầu panel theo mockup: không lặp hạn / SOS. | KC |
| 18 | Tuyến · đầu khối | mọi vai | d9 / c2: "3 bước đang làm" | "Xong 0/5" | N85 | lệch hình | Đầu khối Tuyến ghi "n bước đang làm" (hết bước mở → "Xong"). | KC |
| 19 | Việc tay (Vận hành) | Head | d22: khối đầu · Mô tả · Kết quả · Việc con (danh sách + "+ Thêm việc con") · Nhật ký, không chân | Còn khối "Trạng thái · Tạm ngưng · …", dòng phụ "Giáo viên · Trong kỳ", Việc con là hộp có nút "+ Việc con", chân "Đóng" — `<ẢNH>head-mgmt8.png` · `<ẢNH>mk-v30-d22.png` | N100 (bỏ Tạm ngưng; dữ liệu cũ đọc như ghi chú) | sai luật | Bỏ khối Trạng thái — chữ Tạm ngưng cũ hiện đầu "Kết quả / ghi chú" (L8); bỏ dòng phụ; Việc con theo d22. Giữ Tệp / Liên kết (tính năng cũ, mockup không vẽ). | KC |
| 20 | Dòng Xếp lịch họp | QT, Head, CX | a5: "Xếp lịch họp" một lần | "Xếp lịch họp  Xếp lịch họp CX/GĐCN" — `<ẢNH>qt-tat-ca-1440-y-thuc-2.png` | N109 ⑦, N126 ⑥⑪ | thừa chữ | Hàm chi tiết dòng (`chiTiet`) không ghép tên việc khi chi tiết đã chứa tên. | KC |
| 21 | Dòng Meeting CX/GĐCN lô | QT, Head | — (bỏ, #10) | "Meeting CX/GĐCN (sau Mock) · HV" hai dòng giống nhau — `<ẢNH>qt-meeting-cx.png` | N126 ⑥⑪ | thừa chữ | theo #10. | YT |
| 22 | Dòng Xử lý vi phạm | mọi vai | a5: tên HV + nhãn bậc · "Xử lý" | "REPORT 1 · Xử lý 3 vi phạm · bậc kế tiếp: Report 1" — `<ẢNH>qt-tat-ca-1440-y-thuc-2.png` | N126 ③ | thừa chữ | Nhãn RP1 / WL1 …: vùng YT; bỏ "bậc kế tiếp …" trong hàm dòng chung. | YT |
| 23 | Dòng gộp "3 HV · Xử lý 8 vi phạm" | QT, Head, GVCN | a5 (dòng "3 HV" mở panel) | Bấm thân dòng chỉ bung, không mở panel (khác dòng gộp Case / Chấm mở panel có danh sách HV) | N109 ⑤ | lệch hình | Cần chốt: mọi dòng "n HV" cùng một kiểu (mở panel có danh sách HV — N109 ⑤ PTA 01/12). | KC |
| 24 | Khẩn ở việc khung (Chốt lộ trình, Bàn giao) và Xử lý vi phạm | Head, QT, CX | N84: Khẩn chỉ việc giao tay + liên phòng ban N58 | Có nút Khẩn cấp — `<ẢNH>qt-tat-ca-1440.json` (chotft:*, ban_giao:*, yt_xu_ly:93) | N84 | sai luật? | Chờ chốt (L4). | KC |
| 25 | Tab nhóm rỗng | QT, CX "Của tôi" | f1: nhóm 0 việc ghi "–", trang có trạng thái rỗng | "Vận hành · 0 việc" là ô duy nhất + Đang theo dõi — `<ẢNH>qt-toi-1440-ds.png` · `<ẢNH>cx-toi-1440-ds.png` | N101, f1 | lệch hình | Rỗng theo f1. | KC |
| 26 | Khẩn cấp — chip lọc | Head | a5 / b9: chip "⚡ Khẩn cấp n" trên hàng phạm vi | Chip chỉ hiện khi có việc khẩn trong dữ liệu ĐÃ tải; sau khi bật Khẩn (#9) danh sách không tải lại → chip không hiện | N93, N102 | sai luật | Theo #9 (tải lại `/my-work` sau khi đổi). | KC |
| 27 | 375 · GVCN danh sách | GVCN | g1 | Khớp khung (bảng nhóm 3 cột, dòng hai tầng) — `<ẢNH>gvcn-toi-375-ds.png` | — | — | Không cần sửa; kiểm lại sau PR khung. | — |

## 3. Lỗ hổng luật (xếp theo mức)

| # | Mức | Lỗ hổng | Đề xuất (chờ PTA / chủ SP) |
|---|---|---|---|
| L1 | cao | **Xem ≠ làm**: N126 ⑬ "việc đã hiện ở Công việc của ai thì người đó mở + làm được; không làm được thì không hiện" — mâu thuẫn với N52 / N88 / N126 ⑧ (CX, QT, Head xem MỌI việc trong phạm vi ở "Tất cả" / "Của GV", kể cả việc họ không làm được: Case của GV, Báo cáo PH…). | "Của tôi" = chỉ việc mình làm được (bất biến B2). "Của GV" / "Tất cả" = mọi việc trong phạm vi, mở được nội dung (chỉ xem khi không quyền), nút khoá có lý do tại nút. Ghi rõ vào N126 ⑬. |
| L2 | cao | **Hai mô hình Phối hợp SOS song song**: dòng lô theo lớp cũ (`phoi_hop_sos:<lớp>:<bước>`) và "SOS · {HV}" + việc con (N91) cùng hiện → một HV có "GVCN meeting với HV" ở lô VÀ trong Tuyến; Tuyến có bước lạ "GVCN meeting CX/GĐCN (sau Mock)". Dòng lô không có khối đầu → không ai đổi hạn / người (máy để kẹt, chỉ còn "Bỏ việc…"). | Chốt: lượt SOS đã có việc chính → Công việc chỉ hiện việc con N91; dữ liệu lô cũ chuyển một lần (migrate) thành việc con hoặc đóng có lịch sử. |
| L3 | cao | **Hạn việc con do máy sinh** (TVV trao đổi với PH, BPXL xếp lịch…): N119 ② "người nhận việc con không tự đổi hạn" vs web hôm nay cho TVV phụ trách sửa thẳng hạn Trao đổi với PH (`hanSua` ở cả 12 việc của TVV). N119 ③ "người nắm việc chính đổi hạn cả việc con **của mình**" — chưa rõ việc con máy sinh có phải "của" GVCN không. | Chốt bảng: việc con máy sinh — người phụ trách việc chính + Head / QT / CX / GĐCN sửa thẳng; người làm việc con → "Đề nghị hạn mới". |
| L4 | vừa | **Phạm vi Khẩn**: N84 = giao tay + liên phòng ban N58; web có Khẩn ở Chốt lộ trình, Bàn giao (việc "khung" LPB), Xử lý vi phạm. | Chốt giữ / bỏ; nếu giữ, ghi vào N84. |
| L5 | vừa | **Hoàn thành do ai**: việc con SOS có nút "Hoàn thành" ở cả đầu + chân và còn khối việc chính có nút Hoàn thành riêng → ba chỗ đổi trạng thái trong một panel. | Một nút ở đầu panel (N113); việc chính đổi trong panel của việc chính. |
| L6 | vừa | **Định dạng**: PTA XM-2 (02/12) "ký hiệu nhẹ" bị N126 ② thay. Chưa chốt: lưu dạng gì, link cho phép tới đâu, chuông / xuất hiện ra sao. | Lưu ký hiệu nhẹ (tương thích dữ liệu cũ) + nghiêng + link http / https / mailto; chuông + xuất = chữ trơn; hiện trên web = định dạng thật. |
| L7 | vừa | **Dòng gộp "n HV" lẫn quyền**: quyền tính theo từng việc con nhưng dòng gộp lấy một cờ → cùng loại việc dòng một HV làm được, dòng gộp không (#11). | Cờ theo từng HV trong panel; dòng gộp mở được nếu ≥ 1 HV xem được. |
| L8 | thấp | Dữ liệu cũ "Tạm ngưng" của việc tay — N100 "đọc như ghi chú" chưa nói hiện ở đâu. | Hiện đầu khối Kết quả / ghi chú (chỉ đọc), không khối Trạng thái riêng. |
| L9 | thấp | **Seed không có GĐCN / Lead TVV / Lead BPXL** → không bấm thử được các vai N75 / N76b / N118; bước "GĐCN ghi kết quả họp" rơi về Head. | Thêm 3 tài khoản demo (MB) vào seed trước PR sửa. |
| L10 | thấp | Đang theo dõi mở **bước đang làm** (panel việc) thay vì **tuyến** (c2) → người theo dõi thấy dải "chỉ xem", không thấy toàn tuyến. | Theo c2 (#6). |
| L11 | thấp | Bước Tuyến người xem **không có quyền xem nội dung** (`khongQuyen`): N95 không nói tên có bấm được không. | Tên vẫn bấm, panel chỉ hiện phần được xem (N88); không có gì để xem → chữ trơn + ⓘ lý do. |

## 4. Phép kiểm bất biến (thêm ở PR sửa — mọi vai, kể cả QT)

Chạy trên seed với: QT 1 · Head 2 · GVCN 7 · GV 9, 10 · TVV 27, 28 · CX 24 · BPXL 33 · Admin 26 (+ GĐCN / Lead khi có — L9); phạm vi Của tôi · Của GV · Tất cả.

| Mã | Bất biến | Chỗ đặt |
|---|---|---|
| B1 | Mọi dòng `GET /my-work` có đường mở (`lamTaiCho` hoặc `moTrang`) — không dòng "chết". | `server/src/tests/batBienCongViec.tests.ts` (hàm phân loại ở `shared/`) |
| B2 | Dòng của người xem (`mine`) → phép kiểm quyền máy chủ KHI LƯU của đúng loại việc trả đúng = việc của mình làm được. | như trên |
| B3 | Dòng người khác ở Của GV / Tất cả → GET nguồn panel trả 200 (xem được); QT luôn 200; `lamThay` = cùng hàm quyền lưu. | như trên |
| B4 | Mọi bước Tuyến có `viec` (mọi `loai` trong `tuyen.ts`) → web dựng được dòng tối thiểu (hàm chung #1) và GET nguồn panel trả 200 cho người xem tuyến. | như trên + bảng `loai` → nguồn panel |
| B5 | Bật / tắt Khẩn không đổi `mo` / `hoanThanh`; việc còn trong `/my-work` với `khan` đúng. | như trên |
| B6 | `coTheSuaHan` / `deNghiHan` đúng bảng N119 (+ L3 khi chốt): QT, Head CN, người giữ việc chính, người giao sửa thẳng; người nhận giao tay → đề nghị. | như trên |
| W1 | (web) Bấm mọi dòng mỗi vai: panel mở, không câu "hoặc Head làm được việc này", mọi `.tn .tb` có `viec` → có link tên bước, không cuộn ngang. | `scripts/kiem-viec-moi-vai.mjs` (Playwright, như kịch bản rà ở `<ẢNH>..\pw\ra.mjs`) |

## 5. Tốc độ + compute

- ① dựng dòng từ dữ liệu Tuyến đã tải: **0 request khi mở trang**; bấm bước = 1 GET như mở một việc (hôm nay bấm không được nên không có).
- ③ bớt: không giữ / ẩn dòng; một lần tải lại `/my-work` sau khi đổi (đã có `invalidate`).
- ⑤ bỏ `TomTatTheoDoi`: panel thật GET nguồn của nó — tóm tắt hôm nay cũng GET (`/cases/…`); không tăng câu `/my-work`. `lamThayCua` dùng dòng đã nạp, không câu thêm (đo trần ở `tocDoDuong.ts`).
- ② không request.

## 6. Đề xuất chia PR pha 2 (một thành phần một PR, chờ PTA)

1. **KC-1 Khẩn + đổi thuộc tính không là "xong"** (#9, #26, B5) — nhỏ, gấp.
2. **KC-2 Xem mọi việc** (#11–#13, B1–B3; cần L1, L7).
3. **KC-3 Tuyến bấm được mọi nơi** (#1–#6, #18, B4; cần L11).
4. **KC-4 Ô định dạng chung** (#7, #8; cần L6).
5. **KC-5 Khung panel + dòng chung** (#14–#17, #19, #20, #23, #25; cần L5, L8).
6. **KC-6 Hạn** (#10 phần hạn, B6; cần L2, L3 — làm cùng / sau PR của vùng YT về Phối hợp SOS).
