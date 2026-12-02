# N137 việc đơn = hỏi → trả lời (chủ SP 03/12; bản sửa khi duyệt #2641)

Ảnh `cap-*.png`: trái TRƯỚC, phải SAU, cả màn Công việc + panel (1440 tối thu 2/3, 375 tối). `sau-*.png`: chỉ có ảnh sau.

Bản sửa của chủ SP (khi duyệt): "vẫn nên để tuyến cho đồng bộ … việc TVV hỏi mới tạo ra công việc thì cái đó mặc định là xong luôn từ đầu … nếu có thêm việc con, thì sẽ thêm vào trong tuyến … những việc khác cũng như vậy".

## Truy vết

| Việc (vai) | Trước | Sau | Ảnh |
|---|---|---|---|
| Tình hình học tập (GVCN · Head) | "+ Thêm mô tả" trống · Kết quả · Tuyến (TVV hỏi mở sẵn câu hỏi) · khối Việc con | **Mô tả = câu TVV hỏi** (GVCN chỉ đọc; người hỏi / Head / QT sửa) · Kết quả = trả lời · Tuyến: TVV hỏi ✓ (gập, không lặp Mô tả) · GVCN trả lời ● · việc con thành bước thụt dưới bước GVCN | cap-tinhhinh-*, sau-tinhhinh-head-375 |
| Việc con SOS GVCN | Mô tả việc chính gập · Mô tả việc con · Kết quả · Tuyến SOS | GIỮ như trước (Tuyến SOS, "Xong a/b" ở đầu Tuyến); việc con của việc này thành bước dưới bước của nó | cap-sosviec-gvcn-* |
| TVV trao đổi PH về SOS | … · Tuyến SOS · khối Việc con | GIỮ Tuyến; BỎ khối Việc con (việc con → bước Tuyến) | cap-sosbaoph-tvv-* |
| Xếp lịch họp / Kết quả meeting (BPXL · GĐCN) | Mô tả "+ Thêm mô tả" · Tuyến SOS (mở sẵn ghi chú GVCN) · khối Việc con | Mô tả điền sẵn "Xếp lịch họp CX/GĐCN với HV / PH sau Mock." / "Họp CX/GĐCN … — ghi kết quả họp." (+ "Ghi chú GVCN: …") · Tuyến SOS (không mở sẵn bước đó — đã ở Mô tả) · BỎ khối Việc con | cap-meeting-bpxl-1440, sau-meeting-bpxl-375, sau-meetingkq-head-* |
| Nhận thông tin (Head / BPXL) | bảng HV / (đổi GV: Tuyến + bảng đổi) · khối Việc con | Mô tả điền sẵn "Nắm thông tin chuyển lớp của MB FT 104: 2 HV · vào W4 SEP." · Tuyến trước bảng (đổi GV: tuyến máy chủ; chuyển lớp: Tạo việc ✓ · Thực hiện ●) · GIỮ bảng | cap-nhantin-head-* |
| Việc giao tay Vận hành (Head · QT) | khối "Việc con" (tick · người · hạn) | Tuyến: Giao việc ✓ (người giao · ngày) · Thực hiện ● · việc con thành bước thụt dưới (bấm tên mở việc con trong cùng panel) · BỎ khối Việc con | cap-mgmt-head-*, sau-mgmt-qt-* |
| Việc khác có khối Việc con (vi phạm, Trả lại, Đã thực hiện, khung việc…) | Tuyến · khối Việc con | Tuyến (máy chủ, hoặc tự dựng Giao việc ✓ · Thực hiện) + việc con thành bước · BỎ khối Việc con | — (cùng thành phần `TuyenViec` / `MucViecCon`) |

## Thao tác TRƯỚC → SAU

| Thao tác | Trước | Sau |
|---|---|---|
| Thêm việc con | nút "+ Việc con" trong khối Việc con | NÚT có viền "+ Việc con", hàng riêng sau Tuyến (trước Nhật ký — chủ SP 03/12) + mục ⋯ "Thêm việc con" → form tại chỗ (Tên · Mô tả việc con · Người · Hạn) |
| Ghi mô tả khi tạo việc con | (không có ô) | ô "Mô tả việc con" → `tasks.note` = Mô tả của việc con |
| Xem / mở việc con | dòng trong khối Việc con (Vận hành: bấm tên) | bước trong Tuyến — bấm tên mở panel việc con (N95; "‹" về việc cha) |
| Tick xong / sửa hạn việc con | ô tick · hạn bấm trong khối Việc con | ở panel việc con (Hoàn thành · Hạn), sau khi bấm tên bước |
| Thêm mô tả (việc chưa có mô tả) | link "+ Thêm mô tả" trong thân | ⋯ đầu panel → "Thêm mô tả" → ô sửa tại chỗ |
| Sửa câu hỏi Tình hình | chỉ ở hồ sơ HV | thêm: bấm Mô tả ở panel (người hỏi / Head / QT, chưa trả lời); GVCN 403 |
| Đính tệp (việc giao tay / việc con) | khối "Tệp" + "+ Tệp" | 📎 trên thanh định dạng của ô Kết quả / Mô tả khi soạn (chủ SP 03/12); tệp đã đính = chip dưới ô Kết quả |
| Đính liên kết như tệp | "+ Liên kết" (ô địa chỉ + tên) | bỏ nút riêng — 🔗 sẵn có trên thanh chèn link trong chữ (gọn nhất, một nút); link đã đính trước vẫn hiện thành chip 🔗 |
| Gỡ tệp / link | "Gỡ" → hỏi "Gỡ …? Việc này được ghi lại." → Gỡ, rồi Hoàn tác | ✕ trên chip → gỡ ngay + Hoàn tác ở toast (Thùng rác, có audit) — bớt một bước hỏi vì đã có Hoàn tác |
| Hoàn thành · Kết quả · Hạn · Phụ trách · Theo dõi · Khẩn | khối đầu | không đổi |

Lý do dời tick / sửa hạn việc con vào panel việc con: chủ SP muốn việc con là bước Tuyến (tên · người · hạn · trạng thái, bấm tên mở panel) — một kiểu với mọi bước.

## Không làm / để sau
- Dòng "Phối hợp SOS · Xong a/b ›" (bản trước) đã bỏ theo bản sửa — số Xong nằm ở đầu Tuyến.
- Bước "Giao việc" của việc giao tay lấy ngày tạo việc (`createdAt`, thêm vào `GET /mgmt-tasks/:id`, 0 câu thêm); dữ liệu demo tạo lúc chạy seed nên ngày là ngày seed.
- Đã gộp main sau #2625: giữ bỏ dòng Phụ huynh / SĐT ở việc con SOS.
