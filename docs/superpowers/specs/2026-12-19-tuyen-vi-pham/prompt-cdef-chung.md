# Phần chung cho PR-C, D, E, F (làm theo mockup v44, N289)

**Model:** Opus 5.5 · effort high. **Phương án B:** Sonnet 5.5 · high. Máy Phong, mỗi PR một worktree. Báo về session "PTA Plan".

Đọc tệp này TRƯỚC, rồi tới đề bài riêng của PR. Trả lời tiếng Việt đơn giản. Không tự mở session con.

## Đọc trước
1. `CLAUDE.md` (K1–K30).
2. Luật, ở THƯ MỤC CHÍNH `D:\Github\Pisa-tracking\plan.md` (bản ở main có thể thiếu): `grep -n "^| N291 \|^| N289 \|^| N280 \|^| N125 " plan.md` + các mã ghi ở đề bài riêng. Chỉ grep, không đọc cả tệp.
3. Mockup chủ SP đã duyệt cả 29 khung: `thiet-ke/v44/truy-vet.md` (mục 1–6) · từng khung `thiet-ke/v44/khung.html?k=<mã>` (1440, tối) · phần đổi so với web nằm ở `v44.js` + `v44.css`.
4. `ke-hoach.md` cùng thư mục, mục 1–3. **Chỗ nào khác N289 thì N289 thắng.**

## KHÔNG làm — chủ SP đã chốt 20/12 (N291 ①)
Mockup có trạng thái "đang xin thu hồi, chờ Head duyệt" (khung C10, E4; dòng "Chờ duyệt thu hồi" ở D1; "Rút yêu cầu thu hồi"; khoá việc + tạm dừng hạn, câu 7 của N289). Trên web trạng thái này KHÔNG còn xảy ra: N125 ① cho thu hồi áp ngay, `server/src/yThuc/xuLy.ts` `thuHoiXuLy` cũng áp ngay.
→ **KHÔNG làm** phần đó, không thêm bước duyệt, không thêm khoá. Ghi BỎ trong bảng truy vết, lý do "N125, N291 ①".
GIỮ NGUYÊN, đừng nhầm: "Chờ Head duyệt" của ĐỀ XUẤT xử lý (vượt bậc, không nâng bậc, ngoài thang) và "Rút đề xuất"; sau thu hồi có Hoàn tác 60 giây + nút "Khôi phục" (N269 ⑧).

## Skill
`karpathy-guidelines` · `ponytail` (`full` cho logic, `/ponytail lite` phần giao diện) · Intent (UX từng vai) trước khi sửa bố cục · impeccable `layout` / `polish` / `clarify` / `harden` trong phạm vi PR, `critique` + `audit` trước khi mở PR · unslop chế độ polish sau impeccable; unslop chỉ được ĐỀ XUẤT ngoài mockup, không tự đưa vào code · `/ponytail-review` trước khi mở PR (K15, K17).

## Cách làm
- Hình ảnh theo mockup SÁT; tính năng theo luật, GIỮ mọi thao tác cũ (K11). Mất một thao tác mà đề bài không ghi BỎ → dừng, hỏi PTA.
- Mockup vẽ trên main `f052b17ef`. PR-75, 76, 78, 79, 82 vào sau đó: phần các PR này đã đổi thì giữ bản đã merge, chỉ áp phần v44 lên trên.
- Số dòng trong đề bài lấy ở `9515af045`, có thể đã lệch: tìm theo tên hàm.
- Thành phần dùng chung (chân panel, thẻ điểm, "Việc cần làm", "+ Task", "Đang theo dõi"): sửa một chỗ, liệt kê mọi màn dùng nó và xem lại cả màn ngoài 29 khung.
- Chữ mới hoặc đổi: cả `shared/i18n` và nút "?" (`shared/huongDan/*.ts`).
- Không migrate. Thấy buộc phải có → dừng, hỏi PTA.
- Không tự đổi luật. Xung đột luật với mockup → [XM] gửi PTA.

## Kiểm
- **N299 (20/12 chiều, thắng mọi dòng "bấm thử ① ĐỦ" ở các đề bài của đợt này):** lúc code chỉ phép kiểm máy + mở màn vừa sửa một lần; bấm thử agent, check đầy đủ, ảnh, PR làm MỘT lần cho cả đợt.
- **K22:** chép `D:\Github\pisa-mig\mig.sqlite` ra scratchpad, chạy trên bản chép với `VAO_NHANH=1`; bản gốc chỉ đọc; không DB thật, không đọc `.env`.
- Phép kiểm cho mỗi logic đổi: hỏng trước, đạt sau.
- **K13 mức ① ĐỦ:** tự bấm ma trận ở đề bài riêng, rồi skill `nguoi-dung-bam-thu` (agent Opus 5.5 khác), TRƯỚC check. Ảnh CẢ MÀN 1440 + 1280, tối, ở scratchpad (K14).
- **K18:** không thêm request khi mở màn; sau lưu chỉ tải lại phần vừa đổi; đường gọi nhiều ghi số đo trước / sau; đường API mới hoặc đổi có trần ở `server/src/tests/tocDoDuong.ts`.
- **K20:** gộp origin/main → xin lượt check ở PTA Plan → `npm run check` đầy đủ. Đạt = EXIT 0 + mọi bước kiem-*. Mỗi bước ≤ 5 phút, quá 10 phút thì dừng + báo. RAM trống < 0,7 GB thì dừng.

## PR
- Worktree `.claude/worktrees/<tên>` (K23); chỉ `git add <tệp>`, soi `--numstat`.
- `khop-khac-pr-<chữ>.md` cùng thư mục đề bài (commit): bảng truy vết khung → thành phần → ảnh, có dòng BỎ / GIỮ; bảng thao tác TRƯỚC → SAU.
- Ảnh cặp toàn trang mockup | web cho từng khung (K12). ≥ 90 % khớp chỉ là mức sàn.
- Mô tả: model thật · bảng K19 (mã câu | trả lời | phép kiểm) · thao tác TRƯỚC → SAU · "Tốc độ + compute" · EXIT check · chú thích `ponytail:` · critique / audit / unslop · [XM] · nhận xét của agent bấm thử.
- Ghi "CHỜ CHỦ SP DUYỆT". KHÔNG merge, không deploy, không ghi tên thật HV.

Xong: nhắn "PTA Plan" một dòng: link PR + đường thư mục ảnh.
