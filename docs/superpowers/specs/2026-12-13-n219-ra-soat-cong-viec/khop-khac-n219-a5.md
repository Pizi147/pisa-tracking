# N219 A5 — N206 gọn tuyến việc vòng 2 · sửa sau rà A2 (#2907) / A3 (#2912)

Không đổi bố cục trang. Q4 thêm một khối ô tích theo mẫu có sẵn (fieldset + ô tích, `ChipHan`), nên không cần mockup mới (plan.md 1.3b).
Ảnh duyệt nằm ở scratchpad, không commit:
- `q4-2-nguon-sos-*`
- `q4-2-nguon-vi-pham-*`
- `q4-1-nguon-sos-*`
- `q4-sau-hoan-thanh-1440`

## Bảng thao tác TRƯỚC → SAU

| Ai | Thao tác | TRƯỚC | SAU |
|---|---|---|---|
| TVV (HV có ≥ 2 việc Trao đổi với PH đang mở, mình giữ) | Gọi PH một lần, báo xong | Xong từng việc: mở từng panel, ghi, bấm Xong / Hoàn thành | Panel nào cũng có khối "Cùng báo trong lần gọi này": các việc khác của em, tích sẵn, có tên nguồn + hạn. Xong / Hoàn thành một lần → mọi việc đã tích xong (một request) |
| TVV | Bỏ tích một việc | — | Việc đó giữ nguyên, chưa xong |
| TVV | Hoàn tác / Mở lại | Mở lại một việc | Mở lại cả lô vừa cùng báo |
| TVV (HV chỉ có 1 việc) | Mở panel | — | Không hiện khối (giữ nguyên như trước) |
| Head / QL | Thẻ Báo Head (Q1) | Có thẻ chờ duyệt | Bỏ. Thẻ đang chờ được migrate đóng, có lý do, không xoá |
| CX / GĐCN | Kết quả meeting (Q2) | Sinh ngay cùng Xếp lịch | Chỉ sinh khi Xếp lịch xong |
| Người giữ việc con SOS | Việc chính "SOS · HV" (Q3) | Ở Công việc dù hết việc con | Rời Công việc, còn ở Đang theo dõi |
| TVV | Kết quả Progress (Q7) | Sinh khi có điểm | Chờ Báo cáo PH của HV xong. Tuyến hiện bước chờ |

Không bỏ thao tác nào.

## [XM]

- **[XM] Q4:** làm theo phương án A: mỗi nguồn vẫn một dòng, panel có khối "Cùng báo".
  - Phương án B (một dòng mỗi HV) cần mockup; chủ SP quyết.
  - Khi panel còn mở, dòng của việc vừa cùng báo vẫn nằm trong danh sách. Đóng panel thì danh sách tải lại và dòng đó rời đi (luật T8, chủ SP 24/11).
- **[XM] VN3-2 đảo (rà A2-4):** lớp không có GV đúng kỹ năng thì việc Thêm PA về chủ Case (GVCN dự phòng). Trước đây (phép kiểm VN3-2 cũ) chủ Case không có việc Thêm PA.
  - Đây là đổi hành vi so với PR-VN3. PTA xác nhận.
- **[XM] rà A2-3:** coi ghi danh huỷ là ghi danh có 0 ngày học (ended ≤ started).
  - Vì thế GV dạy lớp trước khi em vào không đóng được Case của em.
