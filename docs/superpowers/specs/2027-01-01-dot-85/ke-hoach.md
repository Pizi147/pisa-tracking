# Đợt 85 · Bấm thử chung Đợt 81 đến 84, đo lại tốc độ (N605), 01/01/2027

Chủ SP: "có gì chưa làm đang cần làm cũng lên plan làm tiếp đi nhé". PTA rà lại mọi mục "để sau", "chưa bấm", "cần PTA quyết" từ Đợt 61 tới nay. Danh sách cũ đã khép ở Đợt 83 (N601); phần còn nợ thật là dưới đây. Mã luật: K13, K18, K19, K22, N399, N502.

| Phần | Việc | Ai làm |
|---|---|---|
| 85a | Bấm thử theo vai phần mới của Đợt 81 đến 84, hai lượt lần lượt (GV, GVCN, TVV · Head, CX, BPXL, Admin) | trợ lý `nguoi-dung-bam-thu`, Opus bản mới nhất · high |
| 85b | Đo lại mọi màn hay dùng, so bản 29/12 (`28fa30f`, sau Đợt 48 lượt 2) với main mới; đường nào nặng thêm quá 10 % thì tìm câu gây ra, sửa | trợ lý riêng, worktree `claude/dot-85b-toc-do`, Opus · high (phương án B: Sonnet · high) |
| 85c | PTA sửa lỗi của 85a, mỗi lỗi một phép kiểm đỏ trước; gỡ đường máy chủ `/meeting/tutor-rollup` không màn nào gọi | PTA |
| 85d | N606: tin kết thúc lớp, đổi khai giảng cho GVCN và GV bộ môn; CVXL thấy chữ GVCN ở việc Xếp lịch meeting; bỏ câu hướng dẫn "Ghi ngày giờ meeting" | PTA |

Kiểm đầy đủ một lần sau khi ghép, một PR. Lượt bấm và lượt đo không chạy cùng lúc với `npm run check`.

## 85a · Tình huống
Nguồn: mục "Để bấm thử cuối" của `ban-giao-81*.md`, `ban-giao-83*.md`; N600 đến N604. Đợt 74 đến 80 đã bấm ở Đợt 79 và 81, không bấm lại.

## 85b · Đo
- Bản chép `mig.sqlite` chép ra scratchpad rồi migrate; cùng dữ liệu cho hai bản mã. Số chuẩn: bước máy của database và số câu mỗi lời gọi.
- Thêm hai thao tác: gỡ vai một TVV nhiều HV, Hoàn tác thẻ "Giữ PA của tôi" (nhiều câu trong một lần lưu).
- Nội dung trả về trước và sau khi sửa phải giống hệt. Không nhớ kết quả theo thời gian, không đổi bảng khi chưa hỏi PTA.
- Kết quả ghi thành mục 10 của `2026-12-26-giam-doc-turso/ke-hoach.md`.

## Không làm, vì sao
- **Bình luận ở việc Nhập điểm:** đã chốt 16/12 chỉ làm khi chủ SP yêu cầu; cần thêm cột ở database.
- **In lại sổ tay PDF:** in sau khi bản mới lên web.
- Chờ chủ SP, không chặn: ảnh Turso Top Queries. Ba câu còn lại chủ SP đã trả lời (N606).
