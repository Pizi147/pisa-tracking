# Thiết kế: Thông báo + Nhắc việc (N209 · N210 · N211)

Ngày 11/12/2026 · PTA Plan brainstorm với chủ SP · trạng thái: **chủ SP duyệt 11/12** ("không thì làm đi") — PTA rà lại một vòng, bổ sung mục 4.4–4.6

## 1. Vì sao (lời chủ SP 11/12)

- "Rất nhiều GV nói rằng không biết mình đang cần phải làm cái gì, không được thông báo gì ở đâu cả, push noti thì quá lắt nhắt vì có QUÁ NHIỀU thứ được báo."
- "họ không có thông báo gì cụ thể rõ ràng, không biết sinh ra việc gì, chỗ thông báo cập nhật đang không ai quan tâm"
- "nhiều việc là 1 và không biết phải bắt đầu từ đâu"
- Muốn: số "(n)" trên tab trang; tin mới "pop up 1 cái ở bên trái… để 1 lúc rồi nó sẽ mờ dần và tắt đi"; thông báo "cần nổi trội hơn 1 chút";
  tham chiếu Base: thông báo chung + "một khu vực dành riêng cho task, và xếp theo ngày".

Số đo trên bản chép thật (27/11 – 11/12): 3 807 tin / 69 người, **3,4 % được đọc**; "Có kết quả…" (giao_viec) 1 273 tin, 25 đọc; "Chờ duyệt" 408, 0 đọc.
Push: mỗi tin chuông đều đẩy bản sao (`server/src/platform/dayTin.ts`), nên lắt nhắt.

## 2. Mục tiêu · không làm · thất bại nếu

- **Mục tiêu:** mở PISA là biết ngay việc gì gấp, bắt đầu từ đâu; mỗi tin đọc là hiểu (em nào, lớp nào, làm gì, hạn); tin ít mà đáng đọc.
- **Không làm:** không thêm bước "xem" bắt buộc; không thêm trang mới; không đổi luật sinh việc (N207/N208 lo phần đó).
- **Thất bại dù chạy được:** số trên tab / nút / chuông / Công việc lệch nhau; tin vẫn chung chung kiểu "Có kết quả · Trao đổi với PH · …";
  việc đã làm xong vẫn còn báo; push vẫn mỗi tin một lần.

## 3. Cách làm (chủ SP chọn A, 11/12)

| | Cách | Được | Mất |
|---|---|---|---|
| **A ✔** | Nút **Nhắc việc** nổi góc dưới trái mọi trang + chuông chỉ còn **thông báo** | hai chỗ hai việc rõ; nổi bật ở mọi trang; giống Base | phải có mockup mới |
| B | Sửa hộp chuông thành tab Quan trọng / Hôm nay / Muộn + Cập nhật | ít giao diện mới | vẫn dồn vào chỗ không ai mở, không nổi |
| C | Khối "Hôm nay cần làm" đầu Công việc / Tổng quan | rõ | ở trang khác không thấy |

## 4. Thiết kế

### 4.1 Nhắc việc (mới)
- Nút **tròn, chỉ biểu tượng** (không chữ, mọi cỡ màn — chủ SP 12/12; tên "Nhắc việc" ở aria-label + tooltip khi rê) góc **dưới trái**, mọi trang, badge số = **số việc khác nhau trong 3 tab** (Khẩn chưa tới hạn vẫn đếm; một việc ở 2 tab đếm 1; 0 thì không badge). 375: cùng góc, đứng trên thanh điều hướng dưới / chân lưu.
- **Trang Công việc giữ nguyên form web hiện tại** (menu, đầu trang, tab, lọc, bảng, Lớp của tôi, panel); số đỏ menu "Công việc" **giữ** (chủ SP 12/12). PR chỉ thêm nút + hộp + pop-up + đổi chuông.
- **Hạn dd/mm/yy** (12/12/26) ở hộp Nhắc việc, chuông, Xem tất cả, pop-up; giờ tin HH:mm.
- Bấm → hộp 3 tab: **Quan trọng** (Khẩn + bị trả lại) · **Hôm nay** (hạn hôm nay) · **Muộn** (quá hạn). Trong tab xếp theo hạn, gấp nhất trên.
- Mỗi dòng **một việc cụ thể**, ít chữ, trường tách rõ: tên việc (đậm) · hạn bên phải / HV · lớp · chip kỹ năng · nhãn nhỏ **Khẩn** / **Bị trả lại** (cùng họ SOS; lý do trả lại chỉ ở panel). Việc gom nhiều HV ("Phương án · 3 HV") → dòng ghi rõ "3 HV: Thiên, Hà Linh, Minh".
- Bấm dòng → mở **panel việc tại chỗ** (cùng panel Công việc). Chân hộp: "Mở Công việc ›".
- Nguồn: **bản `/my-work` App đã tải** cho badge (0 request thêm) — cùng hàm phân loại hạn với Công việc; xong việc ở đâu thì ở đây mất theo.
- Chuông **bỏ khối "Việc cần làm"** (GD-19) — việc chỉ còn ở Nhắc việc + Công việc, không hai chỗ cùng báo việc.
- Head: thẻ **Chờ bạn duyệt** của chi nhánh mình là Head vào tab theo hạn duyệt (N210).

### 4.2 Thông báo (chuông) — chỉ những gì liên quan tới mình
- Giữ: **việc mới giao cho mình · việc bị trả lại · Khẩn / SOS · được tag · được thêm vào theo dõi · việc mình giao / theo dõi đã xong · yêu cầu của mình được duyệt / từ chối**.
- Bỏ: nhắc hạn / quá hạn (đã ở Nhắc việc), tin "để biết" chỉ là nhật ký (xem ở hồ sơ HV / nhật ký Case). Bảng phân loại: mục 5.
- Mỗi tin = các trường, không câu văn: **nhãn loại · (ai) · giờ / việc + chip kỹ năng / HV · lớp · (hạn)** — vd "@ Nhắc tên bạn · Lê Thu Hà / Trao đổi với PH / Nguyễn Gia Bảo · MB FOU 21". Bấm mở đúng việc / hồ sơ tại chỗ.
- **Pop-up góc trái** khi tin mới đến (lúc đang mở PISA): 1 ô ngay TRÊN nút Nhắc việc (không che nút), ~6 giây rồi mờ tắt; rê chuột thì giữ; nhiều tin cùng lúc → một ô "5 tin mới" (bấm mở chuông).
- **Tab trình duyệt "(n)"** = số tin chuông chưa đọc; mở chuông xem / "Đã xem hết" thì hết.
- **Push chỉ cho nhóm "việc cho mình"** (gồm Khẩn / SOS, tag); nhóm "để biết" chỉ vào chuông, không đẩy. Câu chữ như tin; một người một lần một tin gộp (giữ `gopTheoNguoi`).
- Sửa bố cục "Xem tất cả" vỡ (N211): một cột, nhóm theo ngày, giờ không đè chữ.

### 4.3 Số khớp nhau (N210)
- "Chờ bạn duyệt" ở chuông / Nhắc việc / badge / Tổng quan = **chi nhánh người đó là Head (GĐCN)**, cùng hàm với trang Chờ duyệt. Quyền QT toàn hệ thống vẫn xem / duyệt qua "chi nhánh khác · Xem", không đếm là việc của mình.
- "Báo Head" có cộng vào "Tất cả" trên trang Chờ duyệt hay tách riêng phải nhất quán với số chuông (builder chọn một, ghi lý do).

## 5. Phân loại tin hiện có (đề xuất PTA — **chủ SP duyệt bảng này**)

| Nhóm | Loại (`kind`) | Ghi chú |
|---|---|---|
| **Giữ — việc cho mình** | giao_viec (chỉ khi là người được giao), case_giao, discipline, nhan_xet_speaking, phan_cong_moi, cap_nhat, lam_lai_ban_giao, duyet_tu_choi, tra_lai_vi_pham, nhac_viec, sos, duyet_moi (Head chi nhánh mình), bao_len (Head chi nhánh mình), dang_ky (QT), sap_nhan / transfer_in (GVCN lớp nhận) | duyet_moi / bao_len gộp theo lô |
| **Giữ — để biết cần thiết** | giao_viec khi mình là người giao / theo dõi và việc đã xong ("Có kết quả"), duyet_ket_qua, yt_da_duyet, tinh_hinh, ban_giao, ban_giao_gv, tag / thêm vào theo dõi (thêm loại nếu chưa có) | |
| **Bỏ — đã ở Nhắc việc** | duyet_qua_han, qua_han, cham_cheo_qua_han, cham_qua_han, case_chua_chot_pa, chot_lo_trinh, nhac_ban_giao | |
| **Bỏ — chỉ nhật ký** | huy_vang, tu_doi_lich, discipline_de_biet, case_dong_gv, schedule_move, vang_lop, doi_lich_mt, doi_lich_thuong, doi_lich_lop, duyet_tu_duyet, huy_lenh, phan_cong_gvcn, doi_tvv, bc_ph_du, bao_ph_xu_ly, phoi_hop, ket_thuc_lop | builder rà từng loại: loại nào thực ra sinh việc thì chuyển lên "Giữ" và báo PTA |

Ước 14 ngày: giữ ~2 800 / 3 807 tin, nhưng push + pop-up gộp theo lô; "Có kết quả" chỉ tới người giao / theo dõi.

### 4.4 Phân loại theo TỪNG chỗ gửi, không theo `kind`
`kind` hiện gom nhiều ý (vd `giao_viec` = việc mới, chuyển lớp, "nhắc bạn trong bình luận", "Có kết quả", cập nhật nhận tin). Builder rà **88 chỗ gọi `notify` / `notifyLo`**
(`grep -rn "notify\(Lo\)\?(" server/src`), gắn mỗi chỗ một nhóm `viec | biet | bo` (một hằng ở `notify`, không cột DB mới nếu `kind` + nhóm đủ), lập bảng chỗ gọi → nhóm → người nhận
trong `khop-khac.md`. Chỗ không chắc → ghi [XM], PTA hỏi chủ SP, không tự xếp.

### 4.5 Ngày chuyển (deploy)
Tin cũ không đổi trong DB; số "(n)" và chuông **chỉ đếm tin nhóm viec / biet tạo sau ngày chuyển** (hoặc đánh dấu đã đọc mọi tin cũ lúc deploy — builder chọn cách ít câu hơn), để ngày đầu GV không thấy "(50)".

### 4.6 Tách PR (thứ tự)
1. **PR-TB1 N210** (máy chủ + số, không đổi bố cục): "Chờ bạn duyệt" theo chi nhánh Head — làm ngay, không cần mockup.
2. **PR-TB2 phân loại tin** (máy chủ): bảng 4.4, dừng tạo nhóm `bo`, push chỉ nhóm `viec`, câu chữ tin rõ (em · lớp · việc · hạn), ngày chuyển 4.5. Không cần mockup (chữ đổi theo mẫu sẵn).
3. **Mockup** `thiet-ke/2026-12-1x-nhac-viec/`: nút + hộp Nhắc việc, pop-up, chuông mới + "Xem tất cả" (N211) — 1440 + 375, tối, trạng thái 0 / nhiều / tin mới / nhiều tin. Chủ SP duyệt.
4. **PR-TB3 giao diện** theo mockup đã duyệt (một màn một PR nếu tách được: Nhắc việc · chuông).

## 6. Ràng buộc

- Màn / thành phần mới → **mockup HTML trong `thiet-ke/`** (1440 + 375, tối, đủ trạng thái: 0 việc, nhiều việc, tin mới đến, nhiều tin cùng lúc) chủ SP duyệt trước khi code. Intent cho luồng, impeccable cho hình ảnh.
- Tốc độ + compute: Nhắc việc 0 request thêm; chuông chỉ tải khi mở (như nay); pop-up lấy từ lượt làm mới sẵn có (không thêm vòng hỏi máy chủ dày hơn 5 phút hiện tại) — nếu cần tin tức thời hơn, builder đo và đề xuất.
- Tin cũ trong DB của loại "Bỏ": không xoá, chỉ không hiện / không đếm; dừng tạo mới.
- Trợ giúp = "?" đầu trang; không ⓘ trong hộp (L15).

## 7. Để builder quyết (ghi lý do trong PR)

Thời gian pop-up (5–8 s), cách gộp lô, chữ từng loại tin, vị trí chính xác nút trên 375, có / không âm thanh (mặc định không).
