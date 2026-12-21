# Prompt PR-84: Chuyển lớp bổ sung (N291) + lỗi cũ chuyển lớp + chuông khi kéo hạn Báo cáo PH sớm

**Model:** Opus 5.5 · effort high. **Phương án B:** Sonnet 5.5 · high. Máy Phong, worktree riêng từ origin/main. Báo về session "PTA Plan".

Bạn làm **PR-84** của PISA Tracking. Trả lời tiếng Việt đơn giản. Skill: `karpathy-guidelines`, `ponytail` (full; `/ponytail lite` phần giao diện), impeccable `polish` / `harden` trong phạm vi PR, unslop chỉ để ĐỀ XUẤT, `critique` + `audit` + `/ponytail-review` trước khi mở PR (K15, K17). Không tự mở session con.

## Đọc trước
1. `CLAUDE.md` (K1–K30).
2. Ở THƯ MỤC CHÍNH `D:\Github\Pisa-tracking\plan.md` (bản main chưa có): `grep -n "^| N291 \|^| N286 \|^| N284 \|^| N281 \|^| N153 \|^| N143 \|^| N73 " plan.md`. Chỉ grep.
3. Mô tả hai PR vừa merge: `gh pr view 3219 --json body -q .body` (PR-81, mục [XM] + "Cần thiết · PR riêng") và `gh pr view 3218 --json body -q .body` (PR-77).
4. Code gợi ý (tự lần thêm): `web/src/modules/students/ChuyenLopPanel.tsx` (`SeGiao`, `ChuyenLopPanel`, `ChuyenLopNhieuEm`), `server/src/classes/lenhChuyen.ts` (`raLenh`, `banGiao`), `POST /students/:id/transfer`, `server/src/classes/quyenChuyenLop.ts`, đường huỷ / khôi phục lệnh, đường sửa hạn đợt Báo cáo PH của PR-77.

## Chủ SP chốt 20/12 (N291)
**A. Ô Bàn giao ở panel chuyển NHIỀU HV.** Ảnh chủ SP: panel "Chuyển lớp · CP FT 141 · 2 HV" không có lựa chọn bàn giao. Panel một HV đã có (N153 ②).
- Panel nhiều HV có khối "Sau khi lưu · việc tự giao" như panel một HV, ô tick Bàn giao mặc định bật. DÙNG LẠI `SeGiao`, không viết khối mới.
- MỘT ô cho cả lượt. Gửi `banGiao` ở mọi lời gọi `/transfer` của lượt. Không thêm request: lấy `seGiao` từ lần xem trước từng HV đang có sẵn.
- Người nhận khác nhau giữa các HV (vd lớp đến khác chi nhánh, TVV khác nhau) thì phải hiện đúng, không lấy của HV đầu rồi áp cho tất cả.
- Gửi lại HV lỗi vẫn giữ lựa chọn đã tick.
- Rà thêm: panel Cuối khoá cả lớp có tạo bàn giao mà không cho chọn không? Chỉ BÁO PTA, không tự làm.

**B. Bốn câu đã chốt.**
1. HV sang chi nhánh khác khi việc báo PH chưa xong: TVV cũ làm nốt việc đang mở, Lead TVV chi nhánh mới có MỘT tin.
2. TVV sửa / huỷ quyết định GIỮA KHOÁ của Head: cho, người ra quyết định cũ có MỘT tin. Quyết định lộ trình Cuối khoá do Head chốt vẫn khoá như PR-81. Tự sửa quyết định của mình thì không tin.
3. GVCN đang có đề xuất chuyển lớp chờ duyệt: panel Chuyển lớp điền sẵn lớp đó (tuần, lý do nếu đề xuất có); người ra quyết định đổi được.
4. Kéo hạn Báo cáo PH SỚM lên: GV còn việc của đợt đó có MỘT tin; kéo dài: không tin; Hoàn tác ngay: gỡ tin, không gửi thêm tin.

**C. Lỗi có từ trước (trái K5, sửa luôn).**
1. Chuyển nhiều HV, có HV đã có quyết định chuyển lớp: nay ghi đè im lặng. → Hàng HV đó hiện rõ quyết định đang có (lớp · tuần); lưu xong toast có Hoàn tác trả mọi HV của lượt về đúng trước đó.
2. Hoàn tác của người trước xoá luôn quyết định người sau vừa sửa → Hoàn tác chỉ chạy khi quyết định còn đúng bản người đó vừa lưu; khác rồi thì báo ai vừa sửa, không đụng dữ liệu.
3. "Ngay hôm nay" sang chi nhánh khác: panel hứa báo Head mới nhưng không có tin → gửi tin thật.
4. Tin sai / thừa: "TVV đã báo PH vi phạm · Chuyển lớp" (sai tên việc) · "Sắp nhận" của lớp đến cũ còn lại khi đổi lớp đến · "Dừng hẳn" gửi thừa.
5. Việc chính Chuyển lớp giữ mô tả và người phụ trách cũ khi quyết định đổi → cập nhật theo quyết định mới.

Lỗi nào ở C dựng lại không ra: ghi rõ cách đã thử, bỏ qua, không sửa mò.

**KHÔNG làm:** bỏ nút Hoàn thành ở việc chính (chủ SP chốt GIỮ, N284 ②; PR-79 soát) · mục "Nâng cấp" / "Ngoài luồng" của hai PR trên · bố cục mới cho panel.

## Song song
Đang chạy: PR-75 (`baoPhTvv.ts`, gộp báo PH), PR-78 (Meeting vi phạm, `tuyen.ts`), PR-82 (người theo dõi, `giaoViec.ts`, `mgmttasks.ts`, `sosCha.ts`). Sửa hẹp ở các tệp đó; trước check `git fetch` + gộp origin/main, gỡ xung đột theo bản đã merge. Không migrate; thấy buộc phải có → dừng, hỏi PTA.

## Kiểm
- **K22:** chép `D:\Github\pisa-mig\mig.sqlite` ra scratchpad, chạy bản chép với `VAO_NHANH=1`; bản gốc chỉ đọc; không DB thật, không đọc `.env`.
- Phép kiểm hỏng trước / đạt sau cho từng ý A, B, C: có / không tick → có / không việc Bàn giao cho MỌI HV của lượt; đúng người, đúng một tin; Hoàn tác khi người khác đã sửa → không đổi dữ liệu; tin không gửi chéo chi nhánh sai người.
- **K13 mức ① ĐỦ:** tự bấm theo vai TVV, Admin chi nhánh, Head, GĐCN, QT, CX, Lead TVV, GVCN, GV bộ môn (không chuyển được); gồm cả ba chỗ PR-81 chưa bấm: GĐCN / QT tự ra quyết định, GVCN xác nhận bàn giao đến hết, TVV lưu ở lớp thường chưa chốt. Rồi skill `nguoi-dung-bam-thu` (agent Opus khác) TRƯỚC check. Ảnh CẢ MÀN 1440 + 1280 ở scratchpad (K14).
- **K18:** không thêm request khi mở panel; ghi số câu `/transfer` một HV trước / sau; đường API đổi có trần ở `server/src/tests/tocDoDuong.ts`.
- **K20:** gộp origin/main → xin lượt check ở PTA Plan → `npm run check` đầy đủ. Đạt = EXIT 0 + mọi bước kiem-*. Mỗi bước ≤ 5 phút, quá 10 phút thì dừng + báo. RAM trống < 0,7 GB thì dừng.
- Đụng quyền / tin nhắn chéo chi nhánh → tự chạy `/security-review` trước khi mở PR.

## PR
Worktree `.claude/worktrees/<tên>` (K23), chỉ `git add <tệp>`, soi `--numstat`. Tiêu đề "PR-84 · Chuyển nhiều HV có ô Bàn giao, Hoàn tác an toàn, tin đúng người (N291)". Mô tả: model thật · bảng K19 · thao tác TRƯỚC → SAU · "Tốc độ + compute" · EXIT check · `ponytail:` · critique / audit / unslop · [XM] · Cần thiết / Nâng cấp / Ngoài luồng. KHÔNG merge, không deploy, không ghi tên thật HV.

Xong: nhắn "PTA Plan" một dòng: link PR + đường thư mục ảnh.
