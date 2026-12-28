# Bàn giao Đợt 60b: lỗi web (N537)

Nhánh `claude/dot-60b-loi-web-f97ab2`. Phép kiểm: `server/src/tests/prDot60b.tests.ts` (D60b-1 … 7). Không đổi luật, quyền, máy chủ; không migrate.

| Ý | Nguyên nhân | Kết quả |
|---|---|---|
| 1 · gõ lý do bỏ bước SOS rồi sang việc khác | Khối chọn bước báo "đang sửa" ở ngoài khung panel nên không ai nhận | Đã sửa (`KhungPanel.tsx`): sang việc khác, ✕, rời trang, nút Lùi đều hỏi. Đã lưu, vừa mở tuyến, chỉ bỏ tích thì không hỏi. Panel Báo PH nhiều HV cũng được theo |
| 2 · mở lại Case mà dòng vẫn ✓ | Mở lại Case, Hoàn tác Chốt Case, Mở lại PA đi chung đường "đã làm" | Đã sửa: dòng bỏ ✓ ngay. Vế "Case mở từ SOS làm dòng Phối hợp SOS hiện ✓" đã hết từ Đợt 42a |
| 3 · cột Bàn giao cắt tên | Ô một dòng, nhiều người còn nợ | Đã sửa: xuống dòng giữa hai tên |
| 4 · link tab Tình hình học tập - SOS có `hv=` | Cuộn trước khi có dữ liệu, dòng không có mốc | Đã sửa: tới đúng HV; HV không có dòng thì đứng yên |
| 5 · cột tên lưới Tiến độ xê khi kéo ngang | Cột ô tích giãn thành 57,9 px, chỗ đứng yên tính 44 px | Đã sửa: đúng 44 px |
| 6 · chữ còn tiếng Việt ở bản Anh | Tên vai viết cứng ngoài từ điển; thiếu hai khoá | Đã sửa: tên vai, "Tổng hợp", "Toàn hệ thống", "MTn đã xong", tên bước "GVCN trao đổi ngắn với HV" |
| 7 · mã không ai gọi | Còn lại từ khung cũ | Đã gỡ `TheTinhHinh`, `BuocTinhHinh`, hộp Ghi kết quả cũ, tệp `PhoiHopSosSection.tsx`. Tìm tên, `tsc`, phép kiểm đều sạch. Đường `POST /attempts/:id/phoi-hop-sos` đã gỡ từ Đợt 53b |

## Để bấm thử cuối
- GVCN: việc Chọn bước SOS, bỏ một bước, gõ lý do, bấm việc khác → hỏi; mở tuyến xong bấm việc khác → không hỏi; Đổi bước cũng vậy.
- Head: Chốt một Case có PA rồi Mở lại / Hoàn tác → dòng quay lại, không ✓ (chưa đo được trên bộ mẫu).
- Bản tiếng Anh: mở Hồ sơ GV, hồ sơ lớp, Phân tích › Chi nhánh, Test › Kế hoạch.

## [XM]
- Case đã chốt rồi mở lại: máy chủ không trả lại việc "Thêm PA" nên dòng rời danh sách sau khi mở lại (`mywork.ts`, `cases.ts` `moLaiCase`). Phần máy chủ, chưa sửa.
- Đang gõ mà bấm "Công việc" trên thanh menu khi đang ở trang Công việc: panel đóng không hỏi. Có từ trước, ở mọi panel.
- Cột Bàn giao có 3–6 người thì hàng cao 55–76 px.
- Bản Anh còn chữ Việt: mô tả SOS máy viết và lưu sẵn, tên Case "[MT1] … không đạt" ở hồ sơ HV, nhãn GVCN ở `KhungThiThat.tsx` (hai chỗ sau thuộc Đợt 43a-2).
- Đường `POST /tinh-hinh/:id/tra-loi` và `/hoan-tac`: web không còn gọi, chỉ phép kiểm gọi. Chưa gỡ.
