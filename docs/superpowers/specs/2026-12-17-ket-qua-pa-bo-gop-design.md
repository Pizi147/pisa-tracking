# Kết quả PA nhóm: bỏ gộp (N266, chủ SP duyệt 17/12)

## Vì sao
Chủ SP xem ảnh PR-45 (#3131): panel nhóm Kết quả PA lẫn ô tick / "ghi riêng" / Ghi nhanh, "như một mớ hổ lốn". GV "thường mỗi người một kiểu là chủ yếu" → gộp ghi chung không đáng, chỉ gây lẫn.
Gốc lẫn: nhóm trộn PA ghi kỳ (ghi nhanh được) với PA tới Kết quả cuối / Tutor nháp nhiều dòng / Bổ trợ miễn phí (không ghi nhanh được, `ghiNhanhDuoc`).

## Cách đã cân nhắc
1. **Bỏ gộp (CHỌN):** mỗi lớp một panel, chọn HV bên trái, nút kỹ năng như bản đang chạy, bỏ ô tick. Đơn giản, hết lẫn, đúng thói quen nhận xét riêng.
2. Gộp cho đúng: chỉ cùng lớp + cùng kỹ năng, chỉ tick tên HV, Kết quả cuối tách việc riêng. Bỏ vì GV ít ghi chung; thêm một loại việc nữa.

## Thiết kế
- Danh sách Công việc: việc Kết quả PA vẫn gom theo lớp một dòng (như nay).
- Panel `CaseLo` loai `ghi-ket-qua`:
  - Trái: mỗi HV MỘT dòng tên; ✓ khi mọi PA của HV trong nhóm đã lưu. KHÔNG ô tick, KHÔNG "ghi riêng", KHÔNG dòng con kỹ năng, KHÔNG nút "Ghi nhanh HV đã chọn" / form `GhiNhanh`.
  - Phải: hàng nút kỹ năng một dòng, mỗi kỹ năng MỘT nút (gộp theo Case, thứ tự L → R → W → S — đã có ở PR-45); thân Case như panel một HV: đủ PA, mỗi PA nút "Ghi kết quả".
  - Chân: "còn n / N HV" · "HV tiếp ›".
- Giữ: nhóm Phương án "Xác nhận cả n HV" (chỉ xác nhận, không nhận xét; PR-45 đã đếm theo HV, 1 HV thì ẩn). Ghi nhanh trên DÒNG ở danh sách Công việc (OV-13b, một HV) không đổi.
- Thay N259 ① (ô tick theo PA). N259 ② (PA đã ghi gọn lại ✓) giữ.
- Máy chủ `POST /interventions/ket-qua-lo` + `shared/domain/ghiNhanhLo.ts`: gỡ nếu không còn chỗ gọi (kèm phép kiểm `prGhiNhanh` / `prTutorLo` phần lô); còn chỗ gọi thì giữ.
- Bỏ Việc để sau của ghi nhanh lô (#3132: Hoàn tác lô, form Tutor 2 ô, nhận xét chung thẻ Tutor, chip KQ cuối, "ghi riêng" 3 nghĩa).

## Làm
Trên nhánh PR-45 (`claude/pr45-ket-qua-pa-trung-4dd57c`, #3131). Không mockup mới (quay về bố cục bản đang chạy, chỉ bớt). Bấm thử ① ĐỦ: skill `nguoi-dung-bam-thu` — agent nhìn như GV / Head / QT, không như dev; ca HV 2 PA cùng kỹ năng, PA Kết quả cuối + PA kỳ, Tutor. Ảnh cả màn 1440 / 1280 trước / sau → chủ SP duyệt trước merge.
