# Sau deploy 10/12 — đề bài (PTA Plan)

Lời chủ SP + luật: `plan.md` dòng **N184 · N185 · N186** (đọc nguyên văn ở đó). Ảnh chủ SP: 3 ảnh trong chat PTA 10/12 (mô tả dưới).

## PR A — N184: không hai lần xử lý vi phạm cùng đợt (máy chủ + panel)
- Hiện trạng chủ SP thấy: CP FT 131, Nguyễn Vũ Gia Như (RP5) có HAI việc "Thực hiện xử lý" (hạn 13/12 và 15/12), panel một việc có 2 vi phạm (10/11 + 08/12 Lack of Attendance).
- Bước 1 (tra, ghi `ket-qua-n184.md`): trên bản chép `D:\Github\pisa-mig\mig.sqlite` (CHÉP ra scratchpad, không sửa bản gốc) tìm vì sao một HV có 2 lần đang đi: đường nào cho tạo lần mới khi lần cũ chưa xong (Xử lý vi phạm ở hồ sơ HV / lớp / Công việc, Gộp…). Đếm có bao nhiêu HV đang bị trùng.
- Bước 2: máy chủ chặn tạo lần thứ hai khi HV đã có lần đang đi → trả về lần đang đi; web mở lần đó với vi phạm mới chọn sẵn.
- Bước 3: panel lần đang đi (GVCN) hiện "n vi phạm chưa xử lý" + nút **Gộp vào lần này** — dùng lại đường sửa lần N159 (`suaViPhamXuLy`…), không viết đường mới. TVV đã báo PH → "Báo PH bổ sung" chỉ vi phạm thêm (N159).
- Dữ liệu trùng đã có: KHÔNG tự migrate — báo PTA số lượng + đề xuất, PTA quyết.
- Trần câu ở `tocDoDuong.ts`, đo trước / sau.

## PR B — N185 + N186: một khung panel việc + bỏ nút dòng lớp (giao diện)
- N185: cùng một việc mở từ Công việc (ảnh 1: khối trái nút trạng thái "Đang làm" + lưới Phụ trách / Theo dõi / Hạn / Khẩn) và từ HV & Lớp → Ý thức (ảnh 2: Phụ trách / Hạn / Theo dõi xếp dọc, không nút trạng thái) đang ra hai kiểu đầu panel. Tìm mọi nơi mở panel việc (Công việc, HV & Lớp, hồ sơ lớp, hồ sơ HV, chuông) → một khung đầu chung (`KhungViecChung` / `KhungPanel` — dùng cái đang có, không viết mới). Theo khung panel Công việc mới nhất đã duyệt trong `thiet-ke/` (tìm mockup panel việc mới nhất, memory `khung-viec-mot-kieu`).
- N186: bỏ nút "Case · n" / "Ý thức · n" ở dòng lớp trang HV & Lớp (`LopCuaToi.tsx` `chipViecLop` → nơi vẽ ở dòng). Dải "Việc cần làm" trong hồ sơ lớp (`ThanhViecLop`, có "i / n" + "Việc tiếp ›") GIỮ; nếu nó cũng chỉ mở một việc, không đi tiếp được → ghi [XM] báo PTA.
- Ảnh cặp toàn màn 1440 + 375 (trước | sau) cho chủ SP duyệt; không commit ảnh.
