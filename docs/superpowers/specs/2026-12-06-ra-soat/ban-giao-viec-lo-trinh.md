# Bàn giao session code `viec-lo-trinh` (B2 / F15 / Q07) — 07/12

Worktree `.claude/worktrees/viec-lo-trinh-74591a` · báo cáo / hỏi: PTA Plan · không merge. **Chưa sửa code** — chờ PTA rà (có thể đụng luật N74).

## 1. Việc "Chốt lộ trình" sinh thế nào (code hiện tại)

`server/src/classes/lenhChuyen.ts` `tinhLopChoChotLoTrinh` → `server/src/worklist/mywork.ts` mục 2d (khoá nhóm `chot_len_ft`). Một việc MỖI LỚP, tính lúc đọc (không có dòng lưu).

| Điều kiện | Luật |
|---|---|
| Lớp `status='active'`, `is_fast_track=0`, chương trình ≠ FT, CÓ số tuần | PET / KET (lớp liên tục, không số tuần) không có việc — OV-6b2 |
| Thời điểm | từ T2 tuần trước Final (`mocLoTrinh.nhacTu`), hạn T5 tuần đó (N20); lớp không có tuần Final → khi hết khoá. Không hết hạn. |
| Còn việc khi | còn em đang học chưa có lệnh chuyển lớp `cho` (đề xuất GVCN chờ duyệt vẫn tính là chưa chốt) |
| Hướng | Lên lớp / Học lại (lớp thường đích) và Lên FT đều là "lệnh" → cả hai hướng của Q07 đi chung một việc |
| Người nhận "Của tôi" | **MỘT Head: `headCua(chi nhánh)`** = Head gán chi nhánh **sớm nhất** (`user_roles.created_at`) — N74 "việc tính lúc đọc cũng một người, ổn định". Head khác cùng chi nhánh, GĐCN (N75), Quản trị: chỉ thấy ở "Tất cả" (đứng tên người giữ). Giao tay (N73 ⑤ khung việc) thì về người được giao. |
| Dải hồ sơ lớp "Lộ trình tiếp theo" | cùng điều kiện thời điểm + cùng câu đếm, nhưng **hiện cho MỌI người xem lớp** (GD-6) |

## 2. Tái hiện

Kịch bản (scratchpad, không vào repo): chạy hàm thật trên bản chép `pisa-mig/mig.sqlite` (02/12, đã migrate) với ngày thật 07/12, rồi gọi `/api/my-work` (Của tôi + Tất cả) cho từng Head; lặp lại trên seed (ngày demo 14/09).

**Điều kiện thời điểm / loại lớp / trạng thái: KHÔNG thiếu.** Bản chép: 8 lớp thường đã tới mốc → 6 có việc (BC BE 30, BC BE 31, CP ELE 31, CP BE 73, MB BE 115, MB BE 116), 2 lớp không việc vì đã chốt đủ (CP BE 72, CP FOU 24 — 5 lệnh `cho`). Lớp chưa tới T2 tuần trước Final đúng là chưa có. Không lệnh nào `cho` có lỗi; không lớp đóng nào còn em đang học. Seed: 9 lớp tới mốc → 8 có việc, 1 đã chốt đủ.

**Thiếu ở NGƯỜI NHẬN** (bản chép, chỉ có ở dữ liệu thật — seed mỗi chi nhánh đúng một Head nên phép kiểm xanh):

| Chi nhánh | Head gán CN (theo ngày gán) | Người giữ việc | Head KHÔNG thấy việc ở "Của tôi" |
|---|---|---|---|
| CP | Văn Phòng CP (56, 06/10) · Phạm Quang Nghĩa (59, 06/10) · Lê Ngọc (85, 16/10) · chủ SP (1, 27/11) | 56 | 59, 85, **chủ SP** → chỉ phát hiện ở hồ sơ lớp (đúng mô tả B2) |
| BC | Lê Ngọc (85, 16/10) · **Đào Lan Chi (32, 05/11)** · Ánh (60) · Vi (35) | **85** | **32** — Head của BC không có Chốt lộ trình BC BE 30 / 31 |
| MB | 85 · 60 · 35 | 85 | 60, 35 |
| UB / HD | 40 / 23 trước 85 | 40 / 23 | 85, 3, 60, 35 |

`/my-work` thật: chủ SP (Head CP) "Của tôi" 0 việc Chốt; Đào Lan Chi "Của tôi" 0 (Tất cả: 2, đứng tên Lê Ngọc); Lê Ngọc "Của tôi" 4 việc của MB + BC.

Gốc: 85 / 60 / 35 được gán Head ở **cả 5 chi nhánh** bằng 5 grant riêng (không phải grant toàn hệ thống), nên `headCua` coi họ là Head của chi nhánh và chọn người gán sớm nhất. "Head toàn hệ thống chỉ theo dõi" (N74) không áp vì grant không trống chi nhánh.

**Cùng gốc — đầu ra khác thiếu người:** mọi việc Head tính lúc đọc / lùi về Head đi qua `headCua`. Bản chép, Head BC (32) cũng không có: Cập nhật KQ thi thật (`thi_that`, 5 việc đứng tên 85), Bổ sung hồ sơ (4), Khai bậc (1) của MB / BC. Việc có dòng lưu (Báo PH…) chốt người lúc sinh — cùng hàm `headCua` khi lùi về Head.

Không phải gốc: quyền (`class.edit` đủ ở mọi Head), ngưỡng / loại lớp / trạng thái (đúng luật), hướng FT / lớp thường (chung một việc). Bản deploy: chưa kiểm được (không đọc bản chính) — bản chép 02/12 đã có PR-LCb nên không phải do thiếu deploy.

## 3. Đề xuất (cần PTA / chủ SP chốt — đụng N74)

**Khuyến nghị A (sửa luật người giữ, nhỏ):** việc Head tính lúc đọc / lùi về Head chọn trong Head gán ĐÚNG chi nhánh, **bỏ người được gán Head ở MỌI chi nhánh** (coi như Head toàn hệ thống → chỉ theo dõi, đúng tinh thần N74), rồi mới tới người sớm nhất. Một chỗ sửa: `headCua` (`server/src/worklist/nguoiNhan.ts:95`). Kết quả bản chép: BC → Đào Lan Chi; MB (chỉ có 85/60/35) → giữ 85 (lùi như cũ); CP → vẫn Văn Phòng CP (sớm nhất); UB / HD không đổi. 0 câu thêm (cùng tập `giuVai`).
- Còn lại CP: chủ SP / Phạm Quang Nghĩa vẫn không có ở "Của tôi" vì 56 gán sớm hơn — muốn đổi thì Quản trị bỏ grant Head CP của tài khoản "Văn Phòng CP" (dữ liệu, không code) hoặc dùng "Giao" (N73 ⑤) — hoặc chọn B.

**Phương án B (đổi N74 cho riêng việc Head tính lúc đọc):** MỌI Head gán đúng chi nhánh (không GĐCN, không Head mọi CN) thấy việc ở "Của tôi" + badge; ai chốt trước thì việc hết cho tất cả. Trái "một việc một người" (N74) → chỉ khi chủ SP chọn.

**Không làm:** loại việc mới (F15), đổi mốc N20, thêm việc cho PET / KET (OV-6b2 — hỏi chủ SP nếu Q07 muốn gồm lớp liên tục).

## 4. Câu hỏi cho PTA / chủ SP
1. Chọn A hay B (hay chỉ sửa dữ liệu grant)? Lê Ngọc / Ánh / Vi được gán Head cả 5 CN là cố ý (Head vùng) hay nên đổi sang GĐCN / grant toàn hệ thống?
2. Q07 "lớp thường" có gồm PET / KET (lớp liên tục) không? Hiện không có việc Chốt lộ trình.

## 4b. PTA Plan chốt 07/12 (không đổi luật — sửa `headCua` đúng ý N74)
- `headCua`: trong Head gán đúng CN, ưu tiên người giữ Head ở ÍT CN nhất → gán sớm hơn → id; không ai → Head toàn hệ thống → Quản trị. 0 câu thêm (tính trên tập `giuVai` đã đọc).
- CP về "Văn Phòng CP" là dữ liệu gán vai — PTA báo chủ SP, không sửa code.
- PET / KET (lớp liên tục): KHÔNG thêm việc (Q07 chỉ lớp thường có lộ trình kế; không thêm bước khi không có đầu ra).

**Kết quả trên bản chép sau sửa:** BC → Đào Lan Chi (Chốt BC BE 30 / 31 ở "Của tôi"); CP → Văn Phòng CP (không đổi); UB / HD không đổi;
MB (chỉ có Head nhiều CN: Lê Ngọc 5 CN, Ánh 4 CN, Vi 4 CN) → **Ánh** (ít CN hơn, gán sớm hơn Vi) thay Lê Ngọc. Lê Ngọc "Của tôi" 0 việc Head. Việc lùi về Head khác (KQ thi thật, Bổ sung hồ sơ, Khai bậc) đi theo cùng hàm.
Phép kiểm VM-17 (`prVaiMoi.tests.ts`): đỏ trước sửa, xanh sau.

## 4c. Trạng thái 07/12
- Commit 29325396e (sửa `headCua` + VM-17), PR NHÁP (xem mục dưới). **Chưa chạy `npm run check`** — chờ lượt PTA; tới lượt: chạy check, đọc đến EXIT + mọi kiem-*, điền vào mô tả PR, bỏ nháp, nhắn PTA.

## 5. Sau khi chốt
Sửa `headCua` (A) hoặc `giuViecQl` (B) + phép kiểm hai Head một chi nhánh / Head mọi CN (seed hiện không có ca → dựng trong phép kiểm) + đo `/my-work` trước / sau (A: 0 câu thêm dự kiến).
