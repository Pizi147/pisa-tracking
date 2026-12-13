# Bàn giao N219 A2 (session n219-a2, nhánh `claude/n219-a2-92363b`)

Cập nhật 14/12. Ghi đè ở mỗi mốc.

## Đã kiểm
- **Tái hiện Case 237 (N217)** trên bản chép tạm (`scratchpad/tai-hien-237.mjs`): đưa HV 112 về trước 05/12 rồi chạy `apDungMotDong` 10 → 15, giữa khoá, bằng mã main 5a03c8c97.
  - Kết quả: Case 237 GIỮ ở GV cũ (60, `cho_chuyen`, mốc 05/12). PA 245 vẫn là người làm 60, hạn 21/11 không đổi, không có lịch sử đổi chủ. Chọn tay người nhận hay không cũng vậy.
  - → Lần đổi chủ thật ngày 05/12 là do bản đã deploy lúc đó (trước N140). Mã hiện tại không tái hiện được đường đó.
  - Đường (3) `banGiaoPaQuyChe` vẫn sống: gọi thẳng khi Case không bị giữ thì PA đổi 60 → 1 (`scratchpad/dbg.mjs`).
- **Khuôn 1.3 "GV cũ mất vai: Head làm thay" khác mã hiện tại** (Rà #2683 (1), T07: mất vai thì thả ngay thành "chờ GV lớp mới nhận"). Đã hỏi PTA 14/12, đang chờ trả lời.

## Hướng sửa (đang làm)
1. `lopChuCase` → lớp của lượt (người giữ phần đó lúc lượt). Lớp cũ không ai còn làm thì về lớp đang học.
2. Migrate `prChuCaseLopMoi`: khoá đã có trên bản chép, không chạy lại. Phần dọn dữ liệu để A5.
3. Bỏ `banGiaoPaQuyChe`. PA đi theo chủ lúc nhận Case (`giaoChuCase`).
4. `nguoiGiuKetQua`: kỳ chưa tới hạn → chủ Case, không phải GVBM lớp hiện tại (Bổ trợ / Mini Test giữ luật cũ).
5. N140 `kyCuoiXong`: chỉ xét việc đã ghi. Thêm phép kiểm hồi quy kiểu 237.
- Quyền theo việc: `Ctx.nguoiGiu` + `giuViec` trong `permissions.ts` (SOS_EDIT, CASE_CLOSE, `coreDangHoc`). `suaDuocCase` / `canCloseCase` truyền chủ Case. A3 mở rộng bằng cách truyền `nguoiGiu`.
- #2882: áp chọn lọc (bỏ ① chủ tạm + migrate prN207; giữ ② + N208).

## Còn lại
Phép kiểm đỏ → sửa → đo `/my-work` → check → rebase → ponytail-review → PR (thay #2882).
