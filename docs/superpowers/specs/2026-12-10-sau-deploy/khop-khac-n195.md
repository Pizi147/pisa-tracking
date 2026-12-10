# Khớp / khác — N195: một bộ ô điểm đầu vào cho mọi nơi

Không có mockup mới: đổi bộ ô theo mẫu sẵn có (ô điểm của Sửa một em / Sửa cả lớp / Thêm HV). Luật hiển thị thay N183.
Ảnh (không commit, scratchpad `anh/`): `truoc-*` · `sau-*` (Sửa cả lớp, Thêm HV, Sửa một em × FT / lớp thường × 1440 / 375), `sau-bam-*` (đang nhập, hồ sơ sau lưu).

## Bảng thao tác TRƯỚC → SAU

| Việc | Trước | Sau | Ghi chú |
|---|---|---|---|
| Sửa một em — FT | L R W1 W2 S + Overall gõ tay | L R W1 W2 W S Grammar; W1 + W2 có thì W tự tính (chỉ đọc), đủ L R W S thì Overall tự tính | Không W1 W2 thì ô W gộp sửa được. |
| Sửa một em — lớp thường | L R S Grammar (không W) | Cùng bộ ô với FT, không Overall | Máy chủ nay nhận W ở lớp thường. |
| Sửa cả lớp — FT | Cột Overall riêng (`setBaseline`) | Cột Overall + L R W1 W2 W S Grammar, đi `updateStudent` › `docDauVao`; đủ L R W S thì Overall tự tính, có lưu ý "Overall tự tính x" ở cột Lưu ý | Overall gõ tay bị bỏ khi đủ môn. Lưu ý không chặn lưu, chỉ lỗi chặn. |
| Sửa cả lớp — lớp thường | L R S Grammar | L R W1 W2 W S Grammar, không cột Overall | |
| Thêm HV (dán / gõ) | Lớp thường: cột W bị bỏ qua có báo | Lớp thường nhận W | Gợi ý cột Overall: "Đủ L R W S thì Overall tự tính". |
| Em đang lấy đầu vào từ MT liên kết | Sửa ô bị chặn / lệch | Sửa một ô ghi cả bộ thành gõ tay và gỡ liên kết; Hoàn tác ghi lại giá trị cũ dạng gõ tay | |
| Overall gõ tay | Mọi số 0–9 | Phải đúng bước 0.5 | Cùng luật band khác. |
| Hiển thị đầu vào (hồ sơ HV, bảng lớp thường, hồ sơ lớp, Tổng kết) | N183: W gộp kèm chữ "W x (gộp)"; Grammar hiện riêng | Một hàm `oWDauVao` / `chuWDauVao`: W1 · W2 → W1 · W2; không thì W; không W mà có Grammar → Grammar ở chỗ W | Bỏ chữ "(gộp)". |
| Bảng lớp thường, ô đầu vào cột G+V | Trống | Số W1 · W2 / W / Grammar (không kèm tên — cột đã có tên môn); `title` = chữ đầy đủ | |
| 375 hồ sơ lớp | — | Grammar hiện "G x" | Hẹp, giữ một dòng. |

Không mất thao tác nào. Dữ liệu cũ không đổi (không migrate).

## Khớp / khác / hỏi

- **KHỚP** đề bài N195: cùng bộ ô ở 3 nơi × 2 loại lớp; FT có Overall tự tính; một hàm hiển thị; máy chủ nhận W ở lớp thường.
- **KHÁC (có lý do)**: Grammar chỉ đứng chỗ W khi không có W (có W thì Grammar vẫn ở ô Grammar riêng của bộ ô nhập).
- **Rà impeccable (critique hai phía + polish)**: máy dò 0 phát hiện trên dòng đổi (1 có sẵn: `text-[16px]` StudentDetailPage:450). Đã sửa: Sửa một em — bộ ô thành lưới đều (4 cột ở 375, 8 cột ở 1440), nhãn trên ô, ô tự tính cao bằng ô nhập; Sửa cả lớp — ô W khi có W1 + W2 hiện số tự tính mờ, chỉ đọc (trước để trống như thiếu). GIỮ: tiền tố "Đầu vào …" ở tiêu đề cột Sửa cả lớp và Overall đứng đầu cụm (mẫu sẵn có #2699; cấm điều khiển / nhóm trong tiêu đề bảng); cỡ ô bảng Thêm HV (ngoài phạm vi).
- **Ponytail-review**: gọn, không cắt.
- **Sửa kèm**: `luuSuaCaLop` trước coi mọi mục (cả lưu ý) là lỗi → lưu cả lớp FT có Overall tự tính bị chặn; nay chỉ chặn `muc === 'loi'` (phép kiểm DV-12).
