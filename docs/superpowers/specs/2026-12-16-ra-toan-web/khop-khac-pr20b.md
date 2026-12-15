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

Không bỏ thao tác nào.

## Câu hỏi logic (B2, B4, D2, D3, D5)

| Mã câu | Trả lời | Phép kiểm |
|---|---|---|
| B2 [M][B] Việc con mở panel riêng, có Quay lại việc chính + Tuyến? | Không đổi đường mở; bước Bàn giao con mở đúng việc của nó (GVCN chung / GVBM môn), bước nhóm mở việc GVCN | RA20b-3 (cha / con, `viec`); ảnh `bgn-1440` ("‹ Quay lại việc chính") |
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
Còn lại không đường mới; Chuyển lớp, tên, thứ tự khối không thêm câu. Băm TD4-a chụp lại 7 góc (lý do + đã kiểm ở `tocDo.run.ts`).

## [XM]

- **[XM] BPXL một việc cho nhiều lớp đích** (chủ SP 17/12 "cho 1 task con thôi"): PR này chỉ gộp ở Tuyến. Ở Công việc vẫn mỗi lớp đích một việc (`viec_nhan_tin`), bấm bước gộp mở việc lớp đầu. Gộp thật cần đổi cách sinh việc / gộp dòng + Hoàn thành gộp → PR-28 (plan.md N240).
- **Vị trí khối Tuyến ở panel khác** (chủ SP 17/12 thứ tự khối): SOS việc chính vẫn để Kết quả / ghi chú trước Tuyến. Chưa rà mọi panel: PR riêng.
- **Hạn ở đầu panel đổi khi mở lại việc chính** (mở việc con rồi "‹ Quay lại việc chính"): chưa tìm gốc.
- **Bấm Hoàn thành:** đầu panel chưa hiện dòng "Hoàn thành {ngày}" cho tới khi tải lại (hạn đã thôi tô).
- **Khoá i18n "môn {mon}"** không còn dùng (K2-10): để dọn khoá ở PR dọn.
- **Tab / nút có "–" khi 0 việc** (vd "Chờ duyệt –" ở Công việc QT): ngoài danh sách lỗi PR này, không sửa.
- **Bàn giao môn:** đầu panel "0/14 HV đã ghi" (cả lớp) và bước Tuyến "13 HV chưa ghi" (em của lô) đếm hai tập khác nhau — chưa sửa.
