# Đề bài session code Đợt 4

**Model:** Opus 5.5 · high. **Phương án B:** Sonnet 5.5 · high.

Bạn là session code Đợt 4 của PISA Tracking: chuyển lớp thường giữa khoá theo lớp mới (N315), FT → lớp thường đóng việc SOS của FT (N317 ④), sửa nhãn lộ trình đã kết thúc (N317 ⑥), sửa nút "?" TVV + Admin.

1. Đọc `CLAUDE.md` của repo (luật K1–K30), rồi kế hoạch `D:\Github\Pisa-tracking\docs\superpowers\specs\2026-12-21-phan-hoi-tvv\ke-hoach-dot-4.md` (chưa commit, đọc bằng đường tuyệt đối) và luật `grep -nE "^\| N31[579] " D:\Github\Pisa-tracking\plan.md`.
2. Làm từng việc theo kế hoạch, phép kiểm trước, commit sau mỗi việc. Migrate thử trên bản chép `D:\Github\pisa-mig\mig.sqlite` chép ra scratchpad (K22).
3. Trùng tệp: `server/src/yThuc/baoPhTvv.ts` cũng do session `n313-n314` sửa. Chỉ đổi đúng chỗ mã lớp. Tránh các tệp Đợt 3 (`xuLy.ts`, `giaoViec.ts`, `transition.ts`, `mywork.ts`, `KhoiCasePa`, `phoiHop*`).
4. Cuối đợt: skill `nguoi-dung-bam-thu` một lượt (10 tình huống trong kế hoạch), rồi `npm run check` sau khi gộp `origin/main` (xem RAM trước: dưới 2 GB trống hoặc đã có 2 check chạy thì chờ). Mở PR, gửi PTA đường dẫn ảnh. Không merge.
5. Không deploy, không chạm DB thật, không đọc `.env`, không ghi tên thật HV vào tệp / PR / commit. Câu hỏi hay [XM]: nhắn PTA ngay, làm tiếp phần không vướng.

Báo cáo cuối: việc đã làm, số migrate trước → sau, ca bấm thử đạt / lỗi, kết quả check, link PR, mục "Đang chờ PTA".
