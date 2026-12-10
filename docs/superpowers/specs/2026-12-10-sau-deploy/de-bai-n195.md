# N195 — Điểm đầu vào: một bộ ô mọi nơi, sửa được hết (chủ SP 10/12)

Luật: `plan.md` N195 (sửa N144 / N183 / #2699). Lời chủ SP:
- "tại sao chỉ để cho phần điểm đầu vào đầy đủ cho mỗi phần thêm HV? cả phần sửa thông tin vẫn cần phải có sửa hết mọi thứ chứ, nếu có đủ W1 W2 thì hiển thị W1 W2, nếu chỉ có grammar mà không có W thì thay điểm Grammar vào chỗ đấy"
- "Lớp thường vẫn có W1 W2 nhé hoặc W gộp luôn mọi nơi đều như nhau, khi sửa thêm được hết"

## Hiện trạng (PTA đã kiểm)
| Chỗ | FT | Lớp thường |
|---|---|---|
| Thêm HV `IntakePanel` (`shared/domain/nhapHocVien.ts` `COT_BAND` / `COT_BAND_THUONG`) | Overall · L · R · W1 · W2 · W gộp · S · Grammar | L · R · Grammar · S |
| Sửa một em `StudentManagePanel.tsx` ~312–640 | L · R · W1 · W2 · S · Grammar · Overall | L · R · Grammar · S |
| Sửa cả lớp `SuaCaLopPanel.tsx` + `server/src/classes/suaCaLop.ts` | **một ô Overall** | L · R · Grammar · S |
| Hiển thị: `StudentDetailPage` ~687–790 (N183 ẩn Grammar ở FT), `BangHoSoLop` ~356–390, `BangDiemLopThuong` ~427, `ClassRoster` | W1·W2 / W gộp | Grammar ở chỗ W |

## Thiết kế (chủ SP duyệt hướng 10/12)
- **Một bộ ô dùng chung** cho Thêm HV · Sửa một em · Sửa cả lớp, cả FT và lớp thường: **L · R · W1 · W2 · W gộp · S · Grammar**; FT thêm **Overall** (đủ L R W S thì tự tính bằng `bandWriting` + `roundToHalf` như hiện tại, thiếu thì gõ tay). Lớp thường không có Overall band (tính theo tỉ lệ) — giữ như cũ.
- W gộp: chỉ dùng khi không có W1 / W2 (phiếu IELTS cũ); có đủ W1 + W2 thì W tính từ hai bài (luật `wDauVao` sẵn có).
- **Hiển thị một luật mọi nơi** (một hàm dùng chung, shared): W1 · W2 khi có → không thì W gộp → không có W mà có Grammar thì Grammar ở chỗ W. Bỏ luật N183 "FT không hiện Grammar" (thay bằng luật này).
- Lớp thường lưu W1 / W2 / W gộp: máy chủ phải nhận (kiểm `server/src/classes/intake.ts`, `suaCaLop.ts`, `students/profile.ts` đường PATCH `dauVao`, kiểu `DauVaoFt`); kiểm band 0–9 bước 0.5, Grammar chữ ≤ 20.
- Sửa cả lớp FT: đủ ô như Sửa một em (bảng ngang có thể rộng — cột hẹp 40 như IntakePanel `RONG`, cuộn ngang ở 375).
- Không đổi / xoá dữ liệu cũ, không migrate dữ liệu (cột đã có thì dùng; thiếu cột thì migrate chỉ THÊM).

## Kiểm
- Phép kiểm máy chủ: lớp thường lưu + đọc W1 / W2 / W gộp; sửa cả lớp FT lưu đủ ô; hàm hiển thị (4 trường hợp: W1W2 · W gộp · chỉ Grammar · không gì).
- Bấm thử: Thêm HV (FT + lớp thường), Sửa một em, Sửa cả lớp — 1440 + 375; hồ sơ HV + bảng lớp hiện đúng.
- `khop-khac-n195.md`: bảng thao tác TRƯỚC → SAU; ảnh trước / sau (không commit).
- Tốc độ + compute: không thêm câu ở đường đọc danh sách lớp / hồ sơ (dùng dữ liệu đã tải).
- Skill: `karpathy-guidelines`, `/ponytail lite`, impeccable `polish` + `critique` trước khi mở PR, `/ponytail-review`. Đổi ô theo mẫu sẵn có → không cần mockup.
