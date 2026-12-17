# PR-58 · khớp / khác (N273 c3 · c22 · N277 + hai việc kèm PR-52, PR-53)

Không mockup (không đổi bố cục, K10): chỉ đổi ai nhận chuông và link của tin. Bấm thử mức ② GỌN (chuông với GV, GVCN, TVV, Head). Ảnh (KHÔNG commit, K14) ở scratchpad session.

Luật c3 (một luật): việc mới → người nhận · bước con xong → người giữ việc chính · xong → người giao · người theo dõi chỉ nhận Xong / Dừng / quá hạn.

## Tin TRƯỚC → SAU

| Tin | TRƯỚC | SAU | Luật |
|---|---|---|---|
| Việc mới (giao / đổi người) | Người nhận + người theo dõi | Người nhận; người vừa mất việc (khi đổi người) | c3 |
| Có kết quả (= việc xong: Phối hợp · Meeting · Trao đổi PH · Tình hình) | Người phụ trách + người theo dõi; Trao đổi PH link hồ sơ HV | GIỮ + người giữ việc chính SOS (link mở thẳng việc chính); Trao đổi PH link mở thẳng việc | c3, c22 |
| Bước con việc tay xong | Người theo dõi việc con | Người theo dõi việc con (Xong) + người giữ việc chính | c3 |
| Xong / Dừng / Bỏ việc | Người phụ trách + người theo dõi | GIỮ | c3 |
| Quá hạn | Người phụ trách + người theo dõi (`quaHan.ts`) | GIỮ | c3 |
| Sửa việc / sửa việc đã xong / mở lại | Người phụ trách + người theo dõi | Chỉ người phụ trách | c3 |
| Khẩn | Người phụ trách + người theo dõi | Chỉ người phụ trách | c3 |
| Bình luận | Người phụ trách + người theo dõi | Người phụ trách + người được trả lời; người được nhắc nhận "nhắc bạn" như cũ | c3 |
| Đổi lịch / huỷ / khôi phục họp | Người phụ trách + người theo dõi (gồm người dự họp) | Người phụ trách + người dự họp (TVV, GVCN); Head theo dõi không nhận | c3 |
| Lượt SOS huỷ (việc con tay) | Người nhận việc con + người theo dõi | Người nhận việc con | c3 |
| SOS việc chính Hoàn thành | Không ai | Người phụ trách + người theo dõi (trừ người bấm) "A đã xong · SOS…"; Hoàn tác trên toast gỡ tin chưa đọc | c3 |
| Đã duyệt (yêu cầu) | Link hồ sơ HV | Việc → mở thẳng panel việc; Case / PA → mở thẳng Case / PA; xin xoá Case giữ link cũ (Case đã vào Thùng rác) | c22 |
| HV mới vào lớp | GV lớp (trừ GVCN / BPXL đã nhận việc) | + Head chi nhánh lớp, MỘT chuông mỗi lô; Head bấm thì không | N277 |
| Hoàn tác Mở lại (panel khung việc, SOS) | Tin "đã mở lại" còn trong chuông | Rút tin "mở lại" chưa đọc, không gửi tin Xong lần hai | PR-52 kèm |
| HV Tạm dừng → Case vào Thùng rác | Không ai | GV giữ Case (trừ người bấm) "Case … vào Thùng rác · HV · HV Tạm dừng"; khôi phục Case gỡ tin chưa đọc | PR-53 kèm |

## Thao tác TRƯỚC → SAU

Không thêm / bỏ nút nào. Panel việc: Hoàn tác "Mở lại" gửi thêm `nhanh` (máy chủ rút chuông) — người dùng không thấy khác. Mọi thao tác cũ giữ (bấm chuông mở việc, đánh dấu đã đọc, Hoàn tác).

## [XM] hỏi PTA

1. "PA cần duyệt → Head", "Head ghi / xoá kết quả GV", "việc bàn giao mới", "TVV khi HV đổi trạng thái", "vi phạm giao việc": chưa đổi — thẻ duyệt đã ở Nhắc việc (N209). Có cần chuông thêm?
2. SOS việc chính TỰ xong (việc con xong hết, trigger) không gửi tin Xong — chỉ Hoàn thành bằng tay mới gửi.
3. Hoàn tác "Mở lại" khung việc có thể gửi lại tin "Có kết quả" (đường lưu kết quả cũ).
4. `thuSuaXong` xoá cả tin "mở lại" đã đọc (đường cũ PR-56).
