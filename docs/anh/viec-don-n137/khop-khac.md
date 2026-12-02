# N137 việc đơn = hỏi → trả lời (chủ SP 03/12, PTA chốt A · B · C)

Ảnh `cap-*.png`: trái TRƯỚC, phải SAU, cả màn Công việc + panel (1440 tối thu 2/3, 375 tối). `sau-menu-*` / `sau-them-viec-con-*`: ⋯ đầu panel mở, bấm "Thêm việc con".

## Truy vết

| Việc (vai) | Khối trước | Sau | Ảnh |
|---|---|---|---|
| Tình hình học tập (GVCN · Head · QT) | "+ Thêm mô tả" trống · Kết quả · Tuyến 2 bước (TVV hỏi / GVCN trả lời) · Việc con + nút | **Mô tả = câu TVV hỏi** (GVCN chỉ đọc; người hỏi / Head / QT sửa) · Kết quả · BỎ Tuyến · BỎ Việc con rỗng | cap-tinhhinh-* |
| Việc con SOS GVCN (GVCN) | Mô tả việc chính gập · Mô tả việc con · Kết quả · Tuyến SOS | GIỮ "SOS · HV ›" + Mô tả việc chính gập · THÊM dòng "Phối hợp SOS · Xong a/b ›" (mở việc chính, nơi có Tuyến) · BỎ Tuyến | cap-sosviec-gvcn-* |
| TVV trao đổi PH về SOS (TVV) | … · Tuyến SOS · Việc con | như trên; BỎ Tuyến, BỎ Việc con rỗng | cap-sosbaoph-tvv-* |
| Nhận thông tin (Head / BPXL) | bảng HV (đổi GV: Tuyến + bảng đổi) · Việc con | GIỮ bảng HV / bảng đổi GV · BỎ Tuyến (đổi GV) · BỎ Việc con rỗng | cap-nhantin-head-* |
| Việc giao tay Vận hành (Head) | khối "Việc con · + Việc con" rỗng | BỎ khối rỗng; "Thêm việc con" vào ⋯ | cap-mgmt-head-*, sau-menu-mgmt-head-1440 |
| Xếp lịch họp / Kết quả meeting — việc con SOS (BPXL, PTA 03/12) | Tuyến SOS · Việc con rỗng | BỎ Tuyến (ghi chú bước GVCN xác nhận → Mô tả việc con điền sẵn) · THÊM "Phối hợp SOS · Xong a/b ›" · BỎ Việc con rỗng | cap-meeting-bpxl-1440, sau-meeting-bpxl-375 |
| Việc nhiều bước khác (vi phạm, Case, khung việc…) | Tuyến · Việc con rỗng | GIỮ Tuyến · BỎ Việc con rỗng (luật A áp chung) | — |

## Thao tác TRƯỚC → SAU

| Thao tác | Trước | Sau |
|---|---|---|
| Thêm việc con (chưa có việc con) | nút "+ Việc con" trong thân | ⋯ đầu panel → "Thêm việc con" → cùng form tại chỗ |
| Thêm việc con (đã có việc con) | nút trong khối | giữ nguyên |
| Thêm mô tả (việc chưa có mô tả) | link "+ Thêm mô tả" trong thân | ⋯ đầu panel → "Thêm mô tả" → ô sửa tại chỗ |
| Ghi mô tả khi tạo việc con | (không có ô) | ô "Mô tả việc con" trong form |
| Sửa câu hỏi Tình hình | chỉ ở hồ sơ HV (PATCH /tinh-hinh) | thêm: bấm Mô tả ở panel (người hỏi / Head / QT, chưa trả lời); GVCN 403 |
| Bấm bước Tuyến ở việc con SOS / Tình hình | khối Tuyến | dòng "Phối hợp SOS · Xong a/b ›" → panel việc chính (Tuyến đủ ở đó); Tình hình: không còn tuyến (hai bước = Mô tả + Kết quả) |
| Hoàn thành · Kết quả · Hạn · Phụ trách · Theo dõi · Khẩn | khối đầu | không đổi |

Không mất thao tác. Chỉnh nhỏ: việc một tầng không việc con ghi nhãn "Mô tả" (không "Mô tả việc chính").

## Không làm / để sau
- Panel Vận hành (MgmtTasksPage) vẫn ghi "Mô tả việc chính" (khối chữ riêng của Vận hành, ngoài khung chung) — đổi nhãn nếu PTA muốn.
- TVV (người hỏi) sửa câu hỏi ở panel: TVV không có Công việc với việc này — sửa ở hồ sơ HV như cũ; quyền máy chủ đã mở cho đường Mô tả (phép kiểm).
- Đã gộp main sau #2625: giữ bỏ dòng Phụ huynh / SĐT ở việc con SOS (ảnh cap-sos* chụp lại sau gộp).

## Mô tả = khối chữ (chủ SP 03/12, PTA rà ảnh)

- Mọi việc đơn / việc con: Mô tả hiện sẵn là khối chữ (máy điền khi chưa có: Xếp lịch họp / Kết quả meeting, Nhận thông tin, việc con SOS); không còn link "+ Thêm mô tả" trong panel — chưa có mô tả thì "Thêm mô tả" ở ⋯ (`sau-menu-mgmt-head-1440`, `sau-them-mota-mgmt-head-1440`).
- Form "+ Việc con": thêm ô "Mô tả việc con" → `tasks.note` (`sau-them-viec-con-gvcn-*`). + Task / + Giao việc: ô "Mô tả việc" sẵn có → `tasks.note`. + Task › Tình hình học tập: câu hỏi → `noi_dung` = Mô tả.
- Kết quả meeting (GĐCN): `sau-meetingkq-head-*` (không có ảnh trước).
