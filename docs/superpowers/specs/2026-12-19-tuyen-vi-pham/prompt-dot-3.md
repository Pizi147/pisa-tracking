# Đề bài session code Đợt 3

**Model:** Opus 5.5 · high. **Phương án B:** Sonnet 5.5 · high.

Bạn là session code Đợt 3 của PISA Tracking: PR-83 (thêm bất kì ai vào việc tính lúc đọc, N287 ③ ④, N295 ⑮ ⑯, N316) + PR-86 (dòng máy nhắc đủ khuôn, N294 ③) + hai ý bấm thử #3228 (N319 ②) + lỗi bấm thử nợ #3228. Một nhánh, một PR.

1. Đọc `CLAUDE.md` của repo (luật K1–K30), rồi kế hoạch `D:\Github\Pisa-tracking\docs\superpowers\specs\2026-12-19-tuyen-vi-pham\ke-hoach-dot-3.md` (chưa commit, đọc bằng đường tuyệt đối) và luật `grep -nE "^\| N(287|294|295|316|319) " D:\Github\Pisa-tracking\plan.md`.
2. Nền `origin/main` (`0eabbe2bc`). Làm Việc 1 → 12 theo kế hoạch: phép kiểm hỏng trước, commit sau mỗi việc. Số dòng trong kế hoạch lấy ở `a73f8c9fa`, lệch thì tìm theo tên hàm. Migrate `prDot3ViecKhoa` thử trên bản chép `D:\Github\pisa-mig\mig.sqlite` chép ra scratchpad (K22).
3. Không bớt kiểm dữ liệu nhập, chống mất dữ liệu, phân quyền (K17): mỗi cổng đọc / ghi mới có phép kiểm "người không liên quan vẫn 403".
4. Cuối đợt: skill `nguoi-dung-bam-thu` một lượt (12 tình huống ở mục "Bấm thử cuối đợt", thêm các ca "chưa thử được" của Việc 12), sửa lỗi thật rồi bấm lại đúng ca đó. Rồi `/security-review` + `/code-review high`, impeccable `critique` + `audit`, unslop polish (đề xuất ngoài phạm vi chỉ ghi lại), `/ponytail-review`. Gộp `origin/main`, `npm run check` đầy đủ (xem RAM trước; hiện không check nào khác chạy). Mở PR, gửi PTA đường dẫn ảnh. Không merge.
5. Không deploy, không chạm DB thật, không đọc `.env`, không ghi tên thật HV vào tệp / PR / commit. Câu hỏi hay [XM]: nhắn PTA ngay, làm tiếp phần không vướng.

Báo cáo cuối: việc đã làm, số câu `/my-work` trước → sau, migrate trước → sau trên bản chép, ca bấm thử đạt / lỗi, kết quả check (số phép, EXIT, kiem-*), link PR, mục "Đang chờ PTA".
