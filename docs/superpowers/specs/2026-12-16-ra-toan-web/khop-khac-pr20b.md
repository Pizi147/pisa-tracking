# PR-20b · Công việc: panel — khớp / khác

Không đổi bố cục trang; sửa trạng thái, số, tên và thứ tự khối trong panel việc theo luật đã chốt. Không cần mockup (kế hoạch PR).
Thêm theo lời chủ SP 17/12 (nhắn thẳng vào session; Bàn giao ghi plan.md N240): thứ tự khối panel, và tuyến Chuyển lớp (Bàn giao một bước có việc con, BPXL cùng người một bước).
Ảnh trước / sau ở scratchpad, không commit:
- `truoc-*` / `sau-*`: xnpa, xemnx, sos917, sos2232, bgm29, bgm4, kqpa, khaibac, meeting, ytth ở 1440 / 1280 / 375
- `sau-tvv63`, `sau-head35`, `sau-qt1`, `sau-bpxl88` (1440) · `bgn-1440`, `bgn-375` (tuyến Chuyển lớp) · `k221-sau-bam2`, `v1-ytth198`, `v1-meeting`

## Lỗi → sửa

| Mã | Sửa | Kiểm |
|---|---|---|
| K2-05 | Panel vừa mở chưa gõ gì không báo "nháp": chân panel nhận `daSua` của khung (`trai(daSua)`), Mô tả Case chỉ báo khi có ô S đã gõ. Kết quả PA giữ "chưa chốt" (nháp máy chủ) | Ảnh `sau-xnpa`, `sau-xemnx`: không chữ "nháp" khi vừa mở |
| K2-08 + B5-11 | Khối Tuyến SOS đếm theo BƯỚC của tuyến ("Xong 1/4"), `kemCha` không đè số. Dòng "SOS · HV" ở Công việc và dòng SOS ở Case đọc cùng hàm `demBuocSos` (một lô `dungLo`) | RA20b-4 (số = tuyến từng lượt), prN91 (dòng = Case = tuyến); ảnh `sau-sos2232`: dòng 0/4 = Tuyến 0/4 |
| K2-10 | Bàn giao môn: dòng phụ `{môn} · a/b HV đã ghi` (mẫu số = HV cần ghi), bỏ chữ lặp. Tuyến lô: nhiều bước Nhận thông tin ghi "→ lớp đích" | Ảnh `sau-bgm29`, `bgn-1440` |
| K2-17 | Lưu khi trống: cuộn và đưa con trỏ vào ô lỗi đầu (khung nhóm nút → nút đầu) | Bấm thử GV 31 `gop:kq-pa:case:32:u31` |
| K2-18 | Một tên "Xác nhận cấp bậc vi phạm HV cũ" ở dòng, panel (sửa: "Xác nhận / sửa cấp bậc vi phạm"), hướng dẫn; panel lô dùng khung panel chung (`hd="xu-ly-vi-pham"`, loại "Việc · Ý thức & Phối hợp") | RA20b-1; ảnh `sau-khaibac` |
| K2-20 | Việc "Thực hiện xử lý" đã xong vẫn có hạn cũ (`hanThucHienTu(quyet_luc)`), không "Hạn: Chưa có hạn" | RA20b-2; ảnh `v1-ytth198` (Hạn 19/12/26) |
| K2-21 | Hoàn thành việc chính SOS → dòng đổi ✓ ngay (`onDaLam`), không chờ tải lại | Ảnh `k221-sau-bam2` |
| B3-07 | "Nhận Case" thành mục riêng của Case & phương án (chỉ máy sinh, không vào danh sách hạng mục việc tay) | RA20b-1 (mục, nhóm, không ở `HANG_MUC_CV`). Bộ mẫu bản chép không có việc Nhận Case để bấm thử |
| B3-09 | Ghi đủ bàn giao môn → làm mới `/giao-viec` + `/tuyen`, Tuyến thôi báo "chưa ghi · Bạn" | Bấm thử GV 4 `ban_giao_mon:82:writing2` |
| B5-02 | Việc đã Hoàn thành: đầu panel không vẽ hạn (mở từ Đã hoàn thành: `xong`; vừa bấm Hoàn thành: `useBaoXongViec`) | Ảnh `sau-meeting`: hàng "Hoàn thành 15/12/26", hạn xám |
| Chủ SP 17/12 · thứ tự khối | Mô tả việc chính → Mô tả việc con → thông tin liên quan → phần làm việc / nhập kết quả (KhoiGiaoViec prop `lamViec`, DaThucHienPanel) | Ảnh `v1-meeting`, `sau-meeting-375` |
| Chủ SP 17/12 · Chuyển lớp | Tuyến lô: có bàn giao môn thì "GVCN bàn giao" là MỘT bước (x/y việc con xong), bước con thụt hai bậc: "GVCN bàn giao chung" + "GVBM bàn giao môn …". BPXL nhận thông tin cùng người → một bước "→ lớp A, lớp B" | RA20b-3; ảnh `bgn-1440`, `bgn-375` |
| N242 · ca Lê Quang Huy | Việc Xử lý của đợt đã xong (mở từ Đã hoàn thành / Theo dõi / Quay lại) mở khung "Xử lý đã xong" của lần mới nhất (hoặc "Không xử lý" mới hơn), không còn form "Chờ xử lý" trống; không lần nào → "Việc đã đóng" (`dotDaXong` ở `shared/domain/yThuc.ts`). Việc đã xong không hạn: không ô "Chưa có hạn" | RA20b-5, RA20b-6; ảnh `truoc-lqh-1440` / `sau-lqh-1440` / `sau-lqh-375` |
| N242 · Quay lại việc chính | Việc con nào cũng có "‹ Quay lại việc chính" mở tại chỗ: tuyến vi phạm đã khép (mở Xử lý đã xong theo lần), SOS (`sos_cha`), Bàn giao đã xong (khung Vận hành của lần chuyển — tuyến lô mang `khung`), Đang theo dõi (bộ mở tại chỗ `MoChinhTheoDoi`; "Bị trả lại" dùng panel của chính việc). Lô Trao đổi với PH không còn chữ "Việc chính: SOS". Bàn giao không HV: không "0/0 HV đã ghi" | RA20b-6, RA20b-7; ma trận dưới |
| N243 ① · lô Trao đổi với PH | Cột thứ hai của dòng em = LÝ DO một dòng ("MT1 · 5.5 / 6" + kỹ năng trượt, "Vi phạm · Report 1", "Phối hợp SOS · MT1"), không chữ "Chưa báo" (dấu ○ / ✓ đã nói). Rà lô khác: Xác nhận cấp bậc lô có "Chưa khai" là GIÁ TRỊ cột bậc, giữ; Mô tả Case / PA / Nhập điểm lô không có chữ trạng thái lặp | RA20b-8; ảnh `sau-lo-lydo-1440`, `sau-lo-lydo-375` |
| N243 ② · một lối vào tuyến | Dòng em trong lô: một link "Tuyến ›" ở chân (cả người chỉ xem), bỏ link "Tuyến ›" trên thẻ nội dung (cạnh Hạn) và chữ "Tuyến · Nhật ký ›". Panel một việc: khối Tuyến trong panel là lối vào; panel nhiều nội dung: mỗi thẻ một link (mỗi thẻ một tuyến khác nhau, mockup ① N223) | RA20b-8; cột "Tuyến" của ma trận |
| RC07 (rà UX 17/12) · lối về việc chính một kiểu | Việc con chỉ MỘT nút "‹ Quay lại việc chính" (cả khi mở bằng bấm bước tuyến); bỏ dòng chữ "Việc chính: …" và nút "‹ {view trước}" khi đã có nút việc chính; lô → một em / màn nội dung giữ "‹ Về lô" / "‹ Về việc" (`giu` — lô không phải việc chính, một khái niệm một tên). Bước của chính việc đang mở trong Tuyến không là link (`TuyenViec` mặc định `laBuocCua(g)`) | RA20b-10; ảnh bản chép thật `sau-019-b2-1440`, `sau-038-b2-1440`, `sau-044-1440` / `-375`; seed `sau-043-em-1440`, `sau-043-lo-375` |
| RC16 · Bàn giao GVCN | Đầu panel đang chờ chỉ "a/b HV đủ góp ý" (bỏ "b HV" lặp); chân giữ "Còn n HV thiếu góp ý ↑" (link nhảy tới em thiếu) | RA20b-10 |

## Ma trận panel việc (loại × vị trí × trạng thái × vai) — bấm thử `mt.mjs` trên bản chép demo

QL = có "‹ Quay lại việc chính" · Tuyến = lối vào tuyến (khối = khối Tuyến trong panel; link = "Tuyến ›"; qua QL = tuyến ở việc chính).

| Loại | Vị trí | Trạng thái | Vai đã bấm | QL | Tuyến | Ghi chú |
|---|---|---|---|---|---|---|
| Trao đổi với PH (bao_ph_yt) | lô | mở | GVCN 28, 23 | — (việc gộp) | link ở chân mỗi em | không "Chưa báo"; không "Việc chính: SOS" |
| Trao đổi với PH | con trong lô (‹ Về lô) | mở | 28, 23 | ✓ | khối | |
| Trao đổi với PH | lẻ / theo dõi | mở / xong | 28, 34, 35 | ✓ | khối · nhiều nội dung: link mỗi thẻ | |
| Trao đổi với PH Progress | lẻ / theo dõi | xong | 7, 24 | — (không việc chính) | khối | |
| Phối hợp SOS việc con | con trong lô | mở | GV 7 | ✓ | khối | |
| SOS việc chính (`sos_cha`) | lô | mở | 7 | — | khối | |
| Xử lý (yt_xu_ly), Tình hình học tập | lẻ / theo dõi | mở / xong | 7, 34 | — (việc chính) | khối | xong → Xử lý đã xong |
| Thực hiện xử lý, Bị trả lại, Nhận thông tin, Ghi kết quả họp | lẻ / theo dõi | mở | 7, 28, 34 | ✓ | khối | theo dõi "Bị trả lại": trước QL✗ không tuyến → sau ✓ + khối |
| Meeting | theo dõi | mở / xong | 7, 28 | ✓ | qua QL | |
| Bàn giao / Bàn giao môn | lẻ | mở / xong | 7, 8 | ✓ | khối | xong: QL về khung Vận hành |
| Chuyển lớp (khung Vận hành) | theo dõi | mở | 28 | — (việc chính) | khối | |
| Tuyến vi phạm / SOS / Chuyển lớp | theo dõi tuyến | mở / xong | 7, 24 | ✓ khi bước đang xem là việc con | khối | |
| Case (Mô tả, PA, Kết quả PA), Nhập điểm, Báo cáo PH, Xác nhận cấp bậc | lẻ / lô | mở / xong | 7, 8 | — (Case một tuyến trong Case) | — | đúng thiết kế |

Người đã chạy (id bộ mẫu): 7, 8, 23, 24, 28, 34, 35 · 2 và 1 xem `nguoi=tat-ca`. Không panel nào rỗng khối; không ô QL✗ ở việc con.

## Bảng thao tác TRƯỚC → SAU

| Ai | Thao tác | TRƯỚC | SAU |
|---|---|---|---|
| GV / GVCN | Mở panel Xác nhận PA / Mô tả Case | Báo "chưa lưu · nháp" khi chưa gõ | Không báo; gõ rồi mới báo |
| GV | Bấm Lưu Kết quả PA khi trống | Chỉ cuộn tới ô lỗi | Cuộn + con trỏ ở ô lỗi đầu |
| GVCN | Hoàn thành việc chính SOS | Dòng giữ nguyên tới khi tải lại | Dòng ✓ ngay; Hoàn tác như cũ |
| GVCN / BPXL / GĐCN | Đọc số SOS | Dòng x/3, Tuyến x/4 | Dòng = Case = Tuyến (cùng hàm) |
| GV | Ghi bàn giao môn | Tuyến vẫn báo chưa ghi | Tuyến cập nhật khi đủ |
| GV / Head | Đọc tuyến Chuyển lớp | 7 bước ngang hàng, BPXL lặp | Bàn giao một bước có việc con; BPXL một bước |
| BPXL | Mở việc đã Hoàn thành | Hạn tô đỏ ở đầu | Không tô; hàng Hoàn thành ghi ngày |
| GVCN | Xác nhận cấp bậc HV cũ (một / lô) | Tên khác nhau, panel lô kiểu riêng | Một tên, khung panel chung |
| Mọi vai | Mở việc Xử lý của đợt đã xong | Form "Chờ xử lý" trống | Khung Xử lý đã xong của lần đó |
| Mọi vai | Từ việc con về việc chính (đã khép, SOS, Bàn giao xong, Theo dõi) | Chỉ chữ "Việc chính: …" hoặc không có | "‹ Quay lại việc chính" mở tại chỗ |
| Mọi vai | Bấm bước tuyến sang việc con khác | Hai nút ("‹ {việc trước}" + "‹ Quay lại việc chính") hoặc chỉ chữ "Việc chính:" | Một nút "‹ Quay lại việc chính"; bước của chính việc không bấm được (trước: mở lại chính nó) |
| GVCN / TVV | Đọc dòng em trong lô Trao đổi với PH | "Chưa báo" | Lý do một dòng |
| GVCN / TVV | Mở tuyến của một em trong lô | Hai link ("Tuyến ›" trên thẻ + "Tuyến · Nhật ký ›") | Một link "Tuyến ›" ở chân |

Không bỏ thao tác nào.

## Câu hỏi logic (B2, B4, D2, D3, D5)

| Mã câu | Trả lời | Phép kiểm |
|---|---|---|
| B2 [M][B] Việc con mở panel riêng, có Quay lại việc chính + Tuyến? | Không đổi đường mở; bước Bàn giao con mở đúng việc của nó (GVCN chung / GVBM môn), bước nhóm mở việc GVCN | RA20b-3 (cha / con, `viec`); ảnh `bgn-1440` ("‹ Quay lại việc chính") |
| B2 (N242 / N243) Mọi việc con có Quay lại + một lối vào tuyến? | Có ở mọi vị trí (danh sách, lô, Đã hoàn thành, Theo dõi, đợt đã khép); mỗi tuyến một lối vào (khối Tuyến, link "Tuyến ›" ở chân dòng em, hoặc qua việc chính) | RA20b-6, -7, -8; ma trận `mt.mjs` 9 lượt người (bảng trên) |
| B4 [Đ] Việc chính và việc con xong độc lập? Xong hết thì tuyến? | Hoàn thành việc chính SOS không đụng việc con (N86); dòng đổi ✓ tại chỗ. Bước nhóm Bàn giao xong khi mọi việc con xong / bỏ (`gop`) | prN91, RA20b-3 (chi tiết x/y) |
| D2 [B] Panel đủ phần chung? | Panel Xác nhận cấp bậc lô chuyển sang khung panel chung (Phụ trách / Hạn, hướng dẫn "?") | Ảnh `sau-khaibac` |
| D3 [B] Lưu xong giữ mở, dòng cập nhật tại chỗ, không mất chữ? | Hoàn thành SOS cập nhật dòng tại chỗ (`onDaLam`); chân panel không báo nháp giả; chữ đang gõ không đổi | Ảnh `k221-sau-bam2`; bấm thử xnpa |
| D5 [B] Mở lại việc đã xong xem / sửa được? | Việc đã xong mở lại: hạn cũ hiện (K2-20), không tô quá hạn (B5-02); sửa được như cũ | RA20b-2; ảnh `v1-ytth198`, `sau-meeting` |

## Tốc độ + compute

`/my-work` (đường badge) thêm câu cho K2-08 — PTA chọn phương án A (cùng hàm dựng tuyến cho dòng, Case, khối Tuyến):
- Số câu thêm là HẰNG theo lô (`demBuocSos` dựng mọi lượt SOS của danh sách trong một `dungLo`), không theo số dòng; người không có dòng SOS: 0 câu (RA20b-4).
- Không dùng lại được dữ liệu `/my-work` đã đọc: số bước phải đúng hàm dựng tuyến của khối Tuyến (Máy báo, Phối hợp, Meeting, Trao đổi với PH…), tính lại ở chỗ khác là hai nguồn.
- Trần `tocDoDuong.ts` nâng đúng số đo, lý do ghi cạnh trần.

| Vai · đường | Câu trước → sau (bộ mẫu) | Câu trước → sau (bản chép) | Máy chủ ms trung vị trước → sau (bản chép) |
|---|---|---|---|
| GVCN `/my-work` | 47 → 52 | 60 → 63 | 105 → 87 (nhiễu) |
| Head `/my-work` (không dòng SOS) | — | 77 → 77 | 189 → 192 |
| QL `/my-work?nguoi=7` | 48 → 53 | — | — |
| QT `/my-work?nguoi=tat-ca` | 61 → 64 | 96 → 98 | 440 → 399 (nhiễu) |

Đường dùng `myWork` cũng nâng theo đo: `/classes/3/viec-theo-em?chi=toi` (+3 / +4), `/giao-vien/7/viec` (+2…+5), `/giao-vien/7/o?cot=viec…` (+2 / +3), trang đầu Công việc GV 56 → 59.
N242: `GET /tuyen/chuyen_lop_lo/:neo` (chỉ khi mở MỘT tuyến lô — panel Bàn giao đã xong) 10 → 11 câu (+1 câu khung việc chính, RA20b-9); đường lô `dungTuyenLo` (Theo dõi, danh sách) không thêm. "Quay lại việc chính" khác dựng từ dữ liệu đã tải, 0 request khi vẽ (việc chính chỉ tải khi bấm). Lý do dòng em trong lô lấy từ mô tả đã tải (0 request).
Còn lại không đường mới; Chuyển lớp, tên, thứ tự khối không thêm câu. Băm TD4-a chụp lại 7 góc (lý do + đã kiểm ở `tocDo.run.ts`).

## [XM]

- **[XM] BPXL một việc cho nhiều lớp đích** (chủ SP 17/12 "cho 1 task con thôi"): PR này chỉ gộp ở Tuyến. Ở Công việc vẫn mỗi lớp đích một việc (`viec_nhan_tin`), bấm bước gộp mở việc lớp đầu. Gộp thật cần đổi cách sinh việc / gộp dòng + Hoàn thành gộp → PR-28 (plan.md N240).
- **Vị trí khối Tuyến ở panel khác** (chủ SP 17/12 thứ tự khối): SOS việc chính vẫn để Kết quả / ghi chú trước Tuyến. Chưa rà mọi panel: PR riêng.
- **Hạn ở đầu panel đổi khi mở lại việc chính** (mở việc con rồi "‹ Quay lại việc chính"): chưa tìm gốc.
- **Bấm Hoàn thành:** đầu panel chưa hiện dòng "Hoàn thành {ngày}" cho tới khi tải lại (hạn đã thôi tô).
- **Khoá i18n "môn {mon}" (K2-10), "Tuyến · Nhật ký ›" (N243)** không còn dùng: để dọn khoá ở PR dọn.
- **Tab / nút có "–" khi 0 việc** (vd "Chờ duyệt –" ở Công việc QT): ngoài danh sách lỗi PR này, không sửa.
- **[XM] Việc đã xong > 30 ngày (Đã hoàn thành `?cu=1`)**: link `?viec=` không mở được vì `/my-work/da-xong?khoa=` chỉ tìm trong 30 ngày (vd `action:8`). Có từ trước PR → Việc để sau.
- **Panel lẻ Trao đổi với PH**: ô Trạng thái vẫn ghi "Chưa báo / Đã báo PH" cạnh dấu — đó là NÚT bật / tắt (N171 ⑫), không phải cột dòng em; N243 chỉ áp dòng em trong lô. PTA xác nhận nếu cần bỏ.
- **N245**: tuyến Chuyển lớp + Bàn giao làm lại ở mockup v41 / PR-28 — PR này giữ N240 tối thiểu (KhoiTuyen 3 dòng, PanelNhanTin không đổi), thêm `khung` ở tuyến lô cho nút Quay lại (đã báo PTA).
- **RC03 (soát)**: lô → một em ("Không nâng") có "‹ Xử lý · n HV" về lô. Còn lại → PR-33: (a) seed — việc Xử lý giao cho người không có quyền DISCIPLINE_MANAGE (u7, yt_xu_ly:93) hiện trong danh sách nhưng panel không nút xử lý, "Phụ trách" hiện GVCN khác người giữ việc; (b) chữ "· … yêu cầu" thuộc N230; (c) ca mig 026 (dòng em lô không nút) chưa tái hiện trên bản chép.
- **RC08 khác ②, RC16 chân 2 nút (GD-4d), RC13 việc đang mở chưa hạn**: ngoài PR-20b.
- **Bàn giao môn:** đầu panel "0/14 HV đã ghi" (cả lớp) và bước Tuyến "13 HV chưa ghi" (em của lô) đếm hai tập khác nhau — chưa sửa.
