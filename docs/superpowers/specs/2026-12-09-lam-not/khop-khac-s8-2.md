# Khớp / khác — S8 PR 2 (`claude/s8-sua-loi-2`)

Ảnh (scratchpad, không commit): `sau-A-9-1440-ban-giao.png`, `sau-A-9-1440-quay-lai.png`, `sau-A-*-viec-chinh.png`, `sau-B-375-cong-viec.png`, `sau-B-7-1440-lop-cua-toi.png`, `sau-C-375-ho-so-lop.png`.

## Thao tác trước → sau
| Chỗ | Trước | Sau |
|---|---|---|
| Panel Bàn giao đổi GV (mở từ việc chính) | không có đường về việc chính | "‹ Quay lại việc chính" → Đổi GV · {lớp} (L4, L16) |
| "Bạn đã ghi" của GV cũ giữ việc bàn giao | 403 khi không `?dot=` | đọc theo khoảng ngày, cắt tới ngày đổi GV, chỉ cột của việc (L3) |
| Phiếu bàn giao còn mở — Lead TVV / TVV | 403 | đọc, chỉ đọc (L5) |
| Nút xếp L / R / W / S / % thẻ hồ sơ lớp 375 | vùng bấm 36 px | 44 px |
| Chip "Lớp của tôi" / dải chip hồ sơ lớp | "Nhập điểm {số bài}" | "Chấm bài {số việc}" như tab; số bài ở title |
| Hạn sắp / quá hạn trên dòng việc | chỉ màu | + vòng rỗng (sắp) / chấm đặc (quá) |
| Ngày Tuyến + Nhật ký trong Công việc | dd/mm/yyyy | dd/mm/yy (N176 ②) |
| Chuông gộp 30 phút "A đã sửa …" | chữ mới đè chữ cũ | giữ đủ: "sửa kết quả, sửa mô tả" |
| Ghi chú "chưa gồm Speaking chấm chung" 375 | dòng mở đầu "·" | dòng riêng, không "·" |

Không mất thao tác nào.

## KHÁC (đã được PTA chấp nhận 09/12)
- [XM] Chấm bài "2 HV" KHÔNG thêm ▾ như Vi phạm: dòng Chấm bài mở thẳng lưới điểm, không có khay HV — ▾ sẽ là mũi tên giả. Muốn giống thì phải thêm khay HV cho dòng chấm (đổi thao tác).
