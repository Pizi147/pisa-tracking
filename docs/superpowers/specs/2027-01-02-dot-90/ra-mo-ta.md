# Đợt 90 · Rà Mô tả mọi loại việc (N621)

02/01/2027. **Chủ SP đã trả lời (N623): dòng 1, 1b, 3, 4 giữ như nay · 5, 7, 9, 10 làm · 2, 6, 8 làm theo chữ mới của chủ SP ở `ke-hoach.md`, tệp đó thắng bảng dưới.** Tên HV và nhân viên trong tệp này là tên giả.

Nguồn: bản sao dữ liệu `len-ban-270101`, mã main `f03c2a162`. Đọc `moTaTuDong` của 16 loại ở `/giao-viec/…` (tối đa 250 dòng mới nhất mỗi loại), mọi câu `cauBaoPh` của việc Trao đổi với PH, và mở panel thật của từng nhóm việc đúng vai người nhận (1440). Câu hỏi: chỉ đọc đầu panel, Mô tả và khối ngay dưới, đã biết ai, lớp nào, chuyện gì, khi nào, ai quyết, mình làm gì chưa. Luật: N571, N619, N524 ② (một câu ngắn, không chép lại thứ đã có bên dưới), N296 ①, K6.

## Cần sửa

| # | Vai | Việc (số đang mở) | Mô tả nay | Thiếu | Đề xuất |
|---|---|---|---|---|---|
| 1 | TVV | Trao đổi với PH · Tình hình học tập (7) | TVV báo PH tình hình học tập GV đã gửi. | GV nào, gửi ngày nào | TVV báo PH tình hình học tập **Trần Thị B** (GVCN) gửi ngày 30/12/26. |
| 1b | TVV | như trên, TVV hỏi trước (dữ liệu chưa có việc nào) | TVV báo PH tình hình học tập GVCN trả lời. | như trên | TVV báo PH tình hình học tập **Trần Thị B** (GVCN) trả lời ngày 30/12/26. |
| 2 | TVV | Trao đổi với PH · Chuyển lớp, dòng gộp "3 HV" | không có ô Mô tả (`PanelBaoPhNhieu`) | phải làm gì | TVV báo PH: 3 HV chuyển CP FT 131 → **CP FT 143** từ W1 JAN 2027. |
| 3 | CVXL | Xếp lịch meeting với HV (20), với PH (1) | CVXL xếp lịch để GĐCN/CX meeting với HV về SOS sau MT2. | ai họp; tên chỉ có ở Tuyến | CVXL xếp lịch để CX **Lê Thị C** meeting với HV về SOS sau MT2. |
| 4 | CX, GĐCN | Kết quả meeting với HV (109), với PH (1) | CX meeting với HV về SOS 3 sau MT5, ghi kết quả meeting. | họp ngày nào, ai xếp lịch | thêm dòng **Lịch:** chữ CVXL ghi ở việc Xếp lịch; chưa ghi thì "CVXL Phạm Văn D chưa ghi ngày giờ." |
| 5 | GVCN | Bàn giao cả lớp | GVCN bàn giao HV lớp CP FT 131 cho GVCN lớp CP FT 142, CP FT 143, CP FT RF 01. | **ghi sai**: không HV nào trong panel sang RF 01 | GVCN bàn giao HV lớp CP FT 131 cho GVCN lớp CP FT 142, CP FT 143. |
| 6 | GVCN | Xác nhận cấp bậc vi phạm HV cũ (3) | trống | làm gì, để làm gì | GVCN chọn bậc vi phạm HV đã tới trước khi có trên web, để lần xử lý sau tính tiếp đúng bậc. |
| 7 | Head | Xét kỳ vọng sau lên FT (12) | trống | xét cái gì, theo điểm nào | Head chọn Đạt hay Không đạt kỳ vọng đầu ra cho 8 HV đã lên **CP FT 148**, theo điểm MT0. 2 HV chờ điểm MT0. |
| 8 | Head | Xếp lịch MT còn thiếu (1) | trống | lớp; xếp MT nào, vì sao vướng | Head xếp MT2 cho HV lớp **MB FT RF 14**: không còn tuần nào trước ngày thi 30/01/27, xếp sớm hơn hoặc giảm số MT. |
| 9 | Head | MT sau ngày thi (1) | trống | lớp | Head dời MT2 của HV lớp **UB FT 16** về trước ngày thi, hoặc xoá MT2. |
| 10 | Admin | Theo dõi Báo cáo PH (8 đợt) | trống | phải làm gì | Admin nhắc GV viết đủ Báo cáo Final W4 DEC của 2 lớp. |

Ghi chú để làm:
- #1: `tinh_hinh_hoc_tap.nguoi_gui` / `tao_luc`, `tra_loi_boi` / `tra_loi_luc`; vai = GVCN nếu giữ lớp, không thì GV môn. Đọc trong câu `CAU_PH_SQL`, không thêm câu. `cauBaoPh` dùng chung với danh sách, Tuyến, chuông: kiểm mọi nơi gọi.
- #3, #4: tên người ở phần họp còn lại, cùng `phoi_hop_id` / `xu_ly_id`. Chưa có người họp thì giữ "GĐCN/CX". CVXL vẫn không thấy mức SOS, bậc, số vi phạm.
- #4 **khác N296 ①** (20/12: không đưa ngày giờ của việc khác vào thân panel), theo hướng N571 ③ (30/12). Chủ SP duyệt thì ghi luật mới. Số đo: 110 việc Kết quả meeting đang mở, khoảng 90 việc Xếp lịch tương ứng đã Hoàn thành; chỉ 2 có chữ, cả hai là "xin nghỉ dài ngày", không phải giờ họp. Không thêm điều kiện chặn CVXL.
- #5: `lopDichCua` (`dongMacDinh.ts`) chưa lọc HV tạm dừng; Đợt 89 đã lọc panel và số đếm (N539 ①). Phép kiểm đỏ trước. Cả bản sao chỉ lớp này dính.
- #6 đến #10: dữ kiện đã có ở `reason` của dòng việc nhưng panel không hiện. Người dùng gõ Mô tả thì chữ người gõ thắng, như các việc khác.
- Mỗi câu mới có bản Anh ở `shared/i18n/en/`.

## Đã đủ, không sửa

- **TVV:** Trao đổi với PH vì SOS, vi phạm, nhắc nhở, kết quả Progress, chuyển lớp một HV · Cập nhật kết quả thi thật · Chọn bước tiếp · Bổ sung hồ sơ.
- **GVCN:** SOS, meeting / trao đổi ngắn với HV, Chọn bước SOS, Xử lý vi phạm, Sửa vi phạm bị trả lại, Bàn giao khi đổi GV.
- **GV bộ môn:** Bàn giao môn, Nhập điểm, Chấm Speaking, Báo cáo PH, mô tả / xác nhận / nhận Case, PA và kết quả PA.
- **CVXL:** Nhận thông tin chuyển lớp, đổi GV.
- Ca nhiều HV của SOS và vi phạm: dòng "n HV" mở ra từng HV, mỗi HV panel riêng, nên không có Mô tả gộp.

## Chưa xem được trên màn

Báo kết quả Final, báo lại sau huỷ chuyển lớp, báo lại sau thu hồi: không có việc đang mở. Chốt ngày thi: không có việc đang mở. Thẻ Chờ duyệt của Head (4 thẻ sửa thông tin) chưa mở, thẻ này không có ô Mô tả việc.

## Thấy thêm, không phải câu chữ

- 16/18 việc báo PH chuyển lớp đang mở không có lý do chuyển vì người chuyển không ghi; panel hiện Lý do khi có.
- 2 việc báo PH "sau meeting" còn từ 17/12 bảo báo kết quả meeting trong khi meeting chưa có kết quả; loại này không sinh mới từ 17/12.
