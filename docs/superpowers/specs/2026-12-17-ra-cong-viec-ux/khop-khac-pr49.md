# PR-49 · Link việc + lỗi nhỏ — khớp / khác

Nguồn: `plan.md` dòng "PR-49 · Link việc + lỗi nhỏ" (gom Việc để sau của PR-45 ①–⑤, PR-48 ① ② ⑦, PR-47 ③ ⑤, PR-36 ⑤). Không mockup (không đổi bố cục). Bấm thử mức ① ĐỦ (panel việc, quyền).
Ảnh (KHÔNG commit, K14) ở scratchpad session: `pr49-agent/`.

## Sửa

| Mục | Sửa | Kiểm |
|---|---|---|
| ① | Hai người cùng mở một kỳ Kết quả PA, người lưu sau (kỳ đã sang) nhận 409 `daChot` "Kết quả kỳ này đã được lưu — tải lại để xem, cần đổi thì bấm Sửa" (câu sẵn có của đúng ca này) thay vì "Chưa tới kỳ ghi kết quả" | R49-1 |
| ② | Link việc của người khác (dòng gộp `gop:` của GV, Nhập điểm / Kết quả PA đã xong của người khác) mở được cho người có quyền xem (QT, Head chi nhánh, CX theo N52 — cả khi "Tất cả" của CX ẩn Case & PA); Phụ trách có tên; người ngoài phạm vi 403 có lý do; khoá không có → 404 | R49-2, R49-2b, R49-2c · agent: QT / Head / CX 200, Head chi nhánh khác 403, GV / TVV 403 |
| ⑥ | Việc giao đã xong mở từ lối khác (link, Tuyến, chuông) có "Hoàn thành · ngày · người" như mở từ Đã hoàn thành (K8) | R49-6 · `bao-ph:349` |
| ③ | Case biết lượt có Phối hợp (`coTuyenPhoiHop`, cùng câu SQL sẵn có); Ngăn Case chỉ đọc Tuyến Phối hợp khi có → hết 404 ngầm `/tuyen/phoi_hop/…` | R49-3 |
| ④ | Gỡ GET `/interventions/luoi-ket-qua` (web không còn gọi) + dịch vụ + phép kiểm riêng của nó | R49-4 |
| ⑤ | Dòng Case W1 / W2 mang `kn` → khung lô có tab "Writing Task 1" và "Writing Task 2" (trước: hai tab "Writing"). Ô kỹ năng L·R·W·G·S giữ "W" (N263) | R49-5 |
| ⑦ | Câu chặn Ý thức: "Chỉ giáo viên chủ nhiệm lớp HV đang học, người được giao việc hoặc Head trong phạm vi xử lý được Ý thức của HV này." (bỏ "giáo viên bộ môn chỉ đọc" — nói sai người khi người bị chặn là TVV / GVCN cũ) | R49-7 |
| ⑧ | Ngày bước "Giao việc" ở Tuyến theo giờ VN (việc tạo 0h–7h không lùi một ngày) — cả việc chính SOS (máy chủ) và việc tay (web) | R49-8 |
| ⑨ | `<p>` bọc `ChuNhe` (có thể vẽ `<ul>`) → `<div>` ở 7 chỗ: hết cảnh báo `validateDOMNesting` | R49-9/10 |
| ⑩ | Ô chữ tự lưu: trình đọc màn hình đọc giờ lưu dd/mm/yy hh:mm thay ISO thô | R49-9/10 |

## Thao tác TRƯỚC → SAU

| Thao tác | Trước | Sau |
|---|---|---|
| Head / QT bấm link dòng gộp của GV | "Không tìm thấy việc" | Panel việc đúng dòng gộp |
| Bấm link việc đã xong của người khác | "Không tìm thấy việc" | Panel việc đã xong, đủ nội dung + "Hoàn thành …"; người ngoài phạm vi: câu lý do |
| Mở việc giao đã xong từ Tuyến / chuông | Không có dòng "Hoàn thành …" | Có |
| Lưu Kết quả PA khi người khác vừa lưu cùng kỳ | "Chưa tới kỳ ghi kết quả" | "Kết quả kỳ này đã được lưu — tải lại…" |
| HV có Case W1 + W2 | Hai tab "Writing" | "Writing Task 1" · "Writing Task 2" |
| Giữ nguyên | Mọi thao tác panel việc, Sửa Kết quả, Hoàn tác, ô kỹ năng 5 ô | Giữ |

## Chưa làm / ngoài phạm vi

| Chỗ | Lý do |
|---|---|
| Ngày lệch UTC cùng loại: `ngayNgan(x.taoLuc.slice(0,10))` ở `TinhHinh.tsx:39`, `StudentYThucSection.tsx:261, 330`, `ClassYThucCard.tsx:440` | Ngoài phạm vi PR-49 → Việc để sau |
| Ý của agent bấm thử: Cần thiết ①–④, Nâng cấp ①–④, Ngoài luồng (hook `GhiKetQuaPanel`, tab Vận hành sau giao việc) | Gửi PTA — mô tả PR mục Còn lại |
| `quyCheLuoiKetQua` (shared) + i18n `en/gd20cLuoiKetQua.ts` còn sau khi gỡ đường lưới | Mã chết vô hại; dọn ở PR dọn mã |
| PR-48 ③ ④ ⑤ ⑥ ⑧, PR-36b (h) | Không thuộc đề PR-49 |
