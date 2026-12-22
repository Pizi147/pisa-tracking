# Hai đề bài Đợt 10 (N356)

**Chỉ mở khi đợt Final + MT0 (PR #3247) đã gộp vào main.** Mở hai phiên cùng lúc, mỗi phiên một worktree cắt từ `origin/main` mới nhất. Model: Opus 5.6 · high. Phương án B: Sonnet 5.6 · high.

## Phiên A · Hạn và nhắc việc

Tên phiên `dot-10a`. Làm Việc 1, 2, 3, 5, 6 của Đợt 10, đúng thứ tự đó: hạn mới chỉ áp cho việc mới, hạn có giờ, khung Nhắc việc, hạn chuyển lớp theo tuần vào lớp, Head không duyệt thì làm theo người gửi.

- Không đụng Việc 4, 7, 8, 9, 10, 11: phiên `dot-10b` đang làm cùng lúc.
- Điều dễ sai nhất: việc đang mở **không được đổi hạn**, và thẻ gửi trước ngày áp dụng **không được tự duyệt**. Hai danh sách so trước / sau trên bản chép là bằng chứng bắt buộc trong mô tả PR.
- Kế hoạch: `docs/superpowers/specs/2026-12-22-nhac-viec-han/ke-hoach-dot-10.md`. Đọc phần đầu, "Chia hai phiên", "Ràng buộc", rồi từng Việc khi tới lượt; không đọc hết một lần. Luật: `grep -n "^| N3" plan.md` theo số ghi ở mỗi Việc.
- Skill: `superpowers:executing-plans`, `karpathy-guidelines`, `ponytail`. Skill giao diện chỉ gọi khi tới phần web nêu ở "Chia hai phiên".
- Mỗi Việc: viết phép kiểm, làm, chạy phép kiểm của Việc đó, commit, ghi một dòng vào tệp bàn giao. Không chạy check đầy đủ giữa chừng.
- Cuối phiên: rà sâu theo bảng, bấm thử một lượt các bước của mình (skill `nguoi-dung-bam-thu`), gộp `origin/main`, hỏi PTA lượt check, `npm run check` tới EXIT 0 và qua mọi kiem-*, mở PR.
- Thử trên bản chép của `D:\Github\pisa-mig\mig.sqlite` (chép ra scratchpad, bản gốc chỉ đọc).
- Không gộp PR, không deploy, không chạm cơ sở dữ liệu thật, không đọc `.env`, không ghi tên thật HV vào tệp, không commit ảnh. Chỉ `git add <tệp>`.
- Gặp chỗ kế hoạch không nói hoặc trái luật: hỏi PTA Plan (`local_d5640bfc-9187-4933-9d1a-ceedbeac9b2f`), làm tiếp việc khác trong lúc chờ.
- Báo về PTA một lần khi xong: số PR, sha, dòng cuối của check, đường dẫn ảnh, việc chưa làm được.

## Phiên B · Điểm, vi phạm, lịch MT

Tên phiên `dot-10b`. Làm Việc 9, 7, 8, 4, 10, 11 của Đợt 10, đúng thứ tự đó: tên mới của mức vi phạm, chữ "Đã huỷ", panel Chuyển lớp không biến mất, Admin nhập hộ, "Dời MT theo" khi đổi Tuần bắt đầu LT, hai điểm màn Công việc.

- Không đụng Việc 1, 2, 3, 5, 6: phiên `dot-10a` đang làm cùng lúc. Không migrate.
- Điều dễ sai nhất: Việc 9 chỉ đổi chữ hiện ra, dữ liệu cũ vẫn đọc đúng (ba bẫy trong kế hoạch); Việc 10 xem trước phải bằng đúng kết quả thật, và không chọn dời thì mọi MT đứng yên.
- Kế hoạch: `docs/superpowers/specs/2026-12-22-nhac-viec-han/ke-hoach-dot-10.md`. Đọc phần đầu, "Chia hai phiên", "Ràng buộc", rồi từng Việc khi tới lượt; không đọc hết một lần. Luật: `grep -n "^| N3" plan.md` theo số ghi ở mỗi Việc.
- Skill: `superpowers:executing-plans`, `karpathy-guidelines`, `ponytail`. Skill giao diện chỉ gọi khi tới phần web nêu ở "Chia hai phiên".
- Mỗi Việc: viết phép kiểm, làm, chạy phép kiểm của Việc đó, commit, ghi một dòng vào tệp bàn giao. Không chạy check đầy đủ giữa chừng.
- Cuối phiên: rà sâu theo bảng, bấm thử một lượt các bước của mình (skill `nguoi-dung-bam-thu`), gộp `origin/main`, hỏi PTA lượt check, `npm run check` tới EXIT 0 và qua mọi kiem-*, mở PR.
- Thử trên bản chép của `D:\Github\pisa-mig\mig.sqlite` (chép ra scratchpad, bản gốc chỉ đọc).
- Không gộp PR, không deploy, không chạm cơ sở dữ liệu thật, không đọc `.env`, không ghi tên thật HV vào tệp, không commit ảnh. Chỉ `git add <tệp>`.
- Gặp chỗ kế hoạch không nói hoặc trái luật: hỏi PTA Plan (`local_d5640bfc-9187-4933-9d1a-ceedbeac9b2f`), làm tiếp việc khác trong lúc chờ.
- Báo về PTA một lần khi xong: số PR, sha, dòng cuối của check, đường dẫn ảnh, việc chưa làm được.
