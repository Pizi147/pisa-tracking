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

## Sửa sau rà #2914 (PTA, code-review high)

1. **Việc TVV Kết quả Progress không chờ mãi.**
   - Nguồn chờ được đồng bộ lại ở ba chỗ:
     - QL bỏ đợt Progress: việc của các lớp đó sinh ngay.
     - Mỗi đêm `doiChieuSo` (lượt đầu) gọi `sinhViecTvvChoBc(null)`: bắt ca HV rời lớp và ca HV bỏ đợt.
     - Điểm thả: quá hạn đợt Progress `NGAY_THA_CHO_BC` = 7 ngày mà Báo cáo PH vẫn thiếu thì việc TVV sinh luôn (GV không viết không chặn TVV).
   - DB dựng mới ghi sẵn khoá `pr_baoph0_da_chay`: migrate BAOPH-0 (một lần) không sinh việc theo điểm thả. Việc đó là phần của lượt đêm.
   - Không thêm nút, không đổi màn.
2. **Q2 migrate chạy MỘT lần** (khoá `pr_n206_q2_da_chay`; DB dựng mới đã ghi sẵn khoá). Phần Kết quả meeting sinh sau deploy mà Hoàn tác Xếp lịch cố ý giữ sẽ không bị gỡ.
3. **`bcProgressDuLo` tính theo lô.**
   - Tiến độ và tuỳ chỉnh đợt đọc một lần cho cả lô; lớp và ghi danh một câu mỗi lớp; bản đủ một câu cho cả lô.
   - Trước đây khoảng 3 câu mỗi nguồn.
   - Phép kiểm: lô mọi HV cùng lớp không tốn hơn 1 HV.
4. **"Cùng báo" chỉ ghi việc đang mở.** Việc đã chuyển "bỏ" trong lúc panel mở không bị ghi và không bị mở lại. Lý do: `ghiKetQuaBaoPh` mở lại việc bỏ (RKC-3a).
5. **Ngày rời lớp theo ngày giờ VN** (`ROI_LOP_SQL`, migrate N217). `ended_at` có giờ UTC thì cộng 7 giờ trước khi cắt ngày.
