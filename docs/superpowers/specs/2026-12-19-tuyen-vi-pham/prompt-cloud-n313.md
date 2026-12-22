# Prompt chạy CLOUD (account khác) · 21/12 tối: code N313 + N314

Session máy `n313-n314` dừng vì account này hết lượt tuần (mở lại sau 20h), nên chuyển việc code sang cloud. Kế hoạch do PTA viết, đã có trên `main` (`a73f8c9fa`). Cloud không có bản chép `mig.sqlite`: phần bấm ca thật PTA làm ở máy khi PR mở.

**Model:** Opus 5.5 · high (phương án B: Sonnet 5.5 · high).

```
Bạn làm đợt N313 + N314 của PISA Tracking (chạy cloud, bắt đầu từ main). Trả lời tiếng Việt đơn giản. Đầu phiên nói rõ model đang chạy, ghi model thật vào mô tả PR. Skill: karpathy-guidelines, ponytail lite, impeccable polish + critique + audit, unslop polish (chỉ đề xuất). Không chạy impeccable init / document / hooks on / install.

ĐỌC TRƯỚC: CLAUDE.md (K1–K30); docs/superpowers/specs/2026-12-19-tuyen-vi-pham/ke-hoach-n313.md (LÀM ĐÚNG KẾ HOẠCH, việc 1 → 7, mỗi việc một commit); luật grep -nE "^\| N31[34] " plan.md; mockup đã duyệt thiet-ke/v46/1 đến 4 (khung 5 không làm); docs/pta/so-tay.md nhóm C, D.

Hai chỗ kiểm trước khi viết (kế hoạch đã ghi): tên kỹ năng Writing ở attempt_skills (việc 1.5); nghĩa bo_qua ở Tổng kết lộ trình (việc 3; lẫn nghĩa thì không vẽ chip, ghi báo cáo). Bỏ qua phần kế hoạch nói worktree .claude/worktrees và bản chép mig.sqlite (cloud không có): dùng DB seed.

KHÔNG ĐƯỢC: deploy, chạm DB thật / Turso, đọc hay in .env, ghi tên thật HV, merge PR, xoá nhánh, sửa plan.md / trang-thai.md / DESIGN.md, commit ảnh. Tệp tạm ngoài repo.

KIỂM: phép kiểm hỏng trước / đạt sau như kế hoạch. Ghi số câu trước / sau (K18). Gộp origin/main mới nhất, npm ci, rồi npm run check đầy đủ; chỉ báo đạt khi thấy EXIT 0 VÀ mọi bước kiem-*. Mỗi bước dài timeout ≤ 5 phút, quá 10 phút dừng và ghi lại. Chạy được web + trình duyệt thì tự bấm 10 ca ở mục "Bấm thử cuối đợt" trên DB seed, chụp cả màn 1440 (+1280 bảng Mock Test, hồ sơ lớp), ảnh ngoài repo; không được thì ghi "chưa bấm thử / chưa chụp ảnh".

MỞ PR vào main, KHÔNG merge. Nhánh pta/n313-n314-ky-nang-huy. Tiêu đề "N313 + N314 · mô tả vi phạm một dòng, Đã thu hồi, lớp cũ, kỹ năng bị huỷ ghi rõ". Commit thêm docs/superpowers/specs/2026-12-19-tuyen-vi-pham/khop-khac-n313.md (thao tác TRƯỚC → SAU, truy vết khung v46 → thành phần → ảnh, có dòng BỎ / GIỮ). Mô tả PR ≤ 50 dòng theo mục "Xong khi" của kế hoạch: model thật · tóm tắt việc 1–7 · bảng mã câu | trả lời | phép kiểm · Tốc độ + compute · EXIT check + số phép · tóm tắt critique / audit / unslop · chú thích ponytail: + /ponytail-review · ba chữ PTA đề xuất cho chủ SP xem · "Câu hỏi PTA" nếu có.

Xong: báo một dòng "N313 + N314 đã mở PR: <link>".
```
