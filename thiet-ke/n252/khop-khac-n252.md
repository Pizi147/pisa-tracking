# N252 · Ghi chung cho nhóm + bỏ chữ "lô" — khớp / khác

Không có mockup mới (plan.md N252: dùng khuôn sẵn có "Mô tả chung + Sửa riêng" của `LoYThucPanel`). Thử trên bản chép `mig.sqlite` (đã migrate) ở scratchpad.
Ảnh cặp trước | sau (KHÔNG commit, K14): `cap-tvv-{1440,1280,375}`, `cap-gvcn-{1440,1280,375}` + ảnh đơn `sau-tvv-1440-{xong,hoan-tac}`, `sau-gvcn-1440-{da-chep,hoan-tac}`, `sau-{head,qt}-{1440,375}`, `sau-theo-doi-1440`.

## Bảng truy vết khuôn → thành phần → ảnh

| Khuôn (LoYThucPanel) | Thành phần web | Ảnh | Kết quả |
|---|---|---|---|
| Ô chung trên danh sách HV ("Mô tả chung") | `PanelBaoPhNhieu` khối `.lo-chung`: Kết quả chung · "{a}/{b} HV đã chọn" · Ngày gọi · "Hoàn thành {n} HV" | cap-tvv-1440 | KHỚP |
| Tick từng HV, mở dòng để sửa riêng | ô tick `.lo-chon` thay dấu ○ trên dòng; mở dòng = ô Kết quả riêng như cũ | cap-tvv-1440 | KHỚP |
| Lý do không bấm được đặt cạnh nút (luật 21/10) | `chanChung`: "Chọn HV" · "Ghi kết quả chung" · quá ký tự | cap-tvv-375 | KHỚP |
| Một toast + Hoàn tác cả nhóm | `toast.hoanTac` "Đã báo PH · {n} HV" | sau-tvv-1440-xong | KHỚP |
| Bàn giao: một nhận xét cho nhiều HV | nút "Dùng cho {n} HV chưa ghi" dưới ô Nhận xét (HV chưa xác nhận, cần nhận xét, ô trống) | cap-gvcn-1440 | KHỚP |
| GIỮ: Xong / Mở lại từng HV (dấu ✓), Tuyến ›, Phụ trách · Hạn · Theo dõi một lần cho nhóm, Xác nhận Bàn giao từng HV | không đổi | cap-tvv-1440, cap-gvcn-1440 | GIỮ |

## Thao tác TRƯỚC → SAU PR

| Thao tác | Trước | Sau |
|---|---|---|
| Báo PH cho cả nhóm cùng nội dung | Mở từng HV → gõ Kết quả → Xong (n lần) | Gõ Kết quả chung một lần → "Hoàn thành {n} HV" |
| HV có kết quả riêng | Gõ trong dòng HV | Như cũ; chữ riêng thắng chữ chung (dòng ghi "Riêng: …") |
| HV có ≥ 2 nội dung (N223) | Ghi trong dòng HV | Không tick sẵn, dòng ghi "có thêm nội dung — ghi riêng"; tick tay được |
| Hoàn tác | Từng HV trên toast | Một Hoàn tác cho cả nhóm: panel về như trước khi bấm — mở lại các việc vừa xong, chữ chung về ô Kết quả chung (dòng HV không hiện "Riêng"), danh sách Công việc hiện lại dòng nhóm; sửa chữ chung rồi Hoàn thành lại → cả nhóm nhận chữ mới |
| HV lưu lỗi khi Hoàn thành chung | — | HV đó giữ nguyên, lý do ngay dòng HV; chân "⚠ {n} HV chưa lưu" |
| Xong / Mở lại một HV (dấu ✓) | Có | GIỮ |
| Bàn giao: nhận xét nhiều HV | Gõ ≥ 15 ký tự × từng HV | Gõ cho một HV → "Dùng cho {n} HV chưa ghi" (ô đã có chữ không bị ghi đè) · Hoàn tác xoá đúng ô còn chữ vừa chép |
| Bàn giao: Xác nhận | Từng HV | GIỮ từng HV |
| Chữ "lô" trên web | Có ("Về lô", "Đã báo cả lô"…) | "nhóm"; `kiem-chu-em` chặn quay lại |

## Theo vai (bản chép mig, 1440 / 1280 / 375)

| Vai | Thấy | Kết quả |
|---|---|---|
| TVV phụ trách (nhóm 5 HV Vi phạm) | Kết quả chung + Hoàn thành 5 HV; xong → 5 ✓, chân "✓ Đã báo cả nhóm", dòng xong vẫn đủ kết quả (N251); Hoàn tác → 5 HV mở, ô chung có lại chữ cũ, 0 dòng "Riêng", danh sách về 36 việc / 0 xong; sửa chữ → Hoàn thành lại → 5/5 HV chữ mới (DB) | đạt |
| Head TVV, QT (`?nguoi=` TVV) | Cùng khối, làm được (cùng quyền dòng HV) | đạt |
| Người theo dõi | Tab Đang theo dõi: từng HV, panel một việc — không có panel nhóm | không áp dụng |
| GVCN Bàn giao (14 HV chưa xác nhận) | Nút hiện khi nhận xét ≥ 15 ký tự; chép 14 HV → toast; Hoàn tác → 14 ô trống, nút hiện lại | đạt |
| 375 | Không cuộn ngang, nút không lòi mép | đạt |
