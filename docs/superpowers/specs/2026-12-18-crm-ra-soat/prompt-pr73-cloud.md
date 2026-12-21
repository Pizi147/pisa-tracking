# Prompt PR-73 (chạy cloud, tài khoản khác): chữ nút "?" khớp web thật

Model: **Opus 5.5 · medium** (phương án B: Sonnet 5.5 · high). Dán nguyên khối dưới đây vào session cloud. Session bắt đầu từ nhánh `main` trên GitHub.

```
Bạn làm PR-73 của PISA Tracking: sửa CHỮ hướng dẫn (nút "?" + sổ tay sinh từ nó) cho khớp với cách web đang chạy thật. Không đổi luật, không đổi hành vi, không đổi giao diện. Trả lời bằng tiếng Việt đơn giản. Đầu phiên nói rõ mình đang chạy model nào; ghi model thật vào mô tả PR.

ĐỌC TRƯỚC: CLAUDE.md (luật K1–K30, nhất là K1, K6, K20), docs/pta/so-tay.md nhóm B (chữ) + D (code / check), shared/huongDan/ (gv.ts, ql.ts, tvv.ts, index.ts), shared/domain/quaHan.ts, docs/cam-nang/sinh.mjs (10 dòng đầu).

NGUYÊN TẮC: chữ theo HÀNH VI HIỆN TẠI trong mã (máy chủ + shared). Mỗi chỗ sửa: đọc mã để biết web làm gì thật, rồi viết lại câu cho đúng. Câu ngắn, nhãn 1–3 từ, một khái niệm một tên (K6). Mã nói khác điều dưới đây → theo mã, ghi vào mô tả PR mục "Câu hỏi PTA". Dòng số là trên main 18/12, có thể lệch: tìm theo chữ.

CẦN SỬA (PTA soát sổ tay 18/12, plan.md dòng "soát sổ tay MANUALS"):
① Thẻ "Báo Head": luật N206 Q1 (chủ SP 11/12) đã BỎ thẻ này; Head xem quá hạn ở Tổng quan. Nút "?" còn ghi ở gv.ts (~65, 203, 214, 329, 456), ql.ts (~40, 416, 582, 758 mục thuật ngữ). Trước khi sửa: kiểm máy chủ còn sinh thẻ `bao_len_*` ở đâu không (grep server/). Không còn sinh → bỏ / đổi câu thành "quá hạn: Head thấy ở Tổng quan". Còn sinh ở chỗ nào → giữ đúng chỗ đó, ghi vào "Câu hỏi PTA".
② Hạn "Cập nhật kết quả thi thật": nút "?" TVV (tvv.ts ~226) và gợi ý trong mywork ghi "không hạn", nhưng `hanKqThiThat` (quaHan.ts) tính 14 ngày tính cả ngày thi, hạn đặt tay thắng → sửa chữ theo hàm (dùng chèn `{han:...}` nếu có khoá sẵn, đừng viết số cứng nếu đã có cơ chế chèn).
④ Bước tiếp sau thi thật: luật N51 có 3 hướng (Tạm dừng / Kết thúc học · Học tiếp · Lộ trình mới); thẻ tvv.ts ~238–247 mới ghi 2 hướng → thêm "Học tiếp" (giữ nguyên lộ trình, lớp, Target; chỉ tuỳ chọn đổi Target / lớp).
⑤ Thu hồi xử lý vi phạm: luật N125 = áp NGAY, không cần Head duyệt; `quyCheThuHoi` (quyCheYThuc.ts), ql.ts ~49, gv.ts ~478 còn ghi "Head duyệt" → sửa.
⑥ Hạn Khai bậc HV cũ: `HAN_KHAI_BAC_NGAY = 7` (quaHan.ts); `quyCheKhaiBac` còn ghi "quá 14 ngày việc tự hết" (luật cũ) và gợi ý mywork ghi "không hạn" → một câu: hạn 7 ngày; việc giữ tới khi xác nhận (kiểm mã: việc có tự hết không).
⑦ Gợi ý mywork của Bàn giao ghi "Quá hạn thì Head được báo" nhưng `LUAT_QUA_HAN` không có `ban_giao` → sửa theo mã.
KHÔNG làm mục ③ (ai làm KQ thi thật / Chọn bước tiếp: TVV, GVCN hay Head) — chủ SP chưa chốt. Không sửa chữ về luồng vi phạm sau khi Head duyệt và nút Trả lại của TVV (PR-70 đang đổi luật đó).

SỔ TAY: sau khi sửa shared/huongDan, sinh lại HTML: `node docs/cam-nang/sinh.mjs <gốc repo> docs/cam-nang`. PDF in bằng Chrome — cloud không in được thì để nguyên PDF, ghi vào mô tả PR "PDF chưa sinh lại".

PHẠM VI TỆP: shared/huongDan/*, chỗ để chữ gợi ý mywork (tìm chữ "không hạn" / "Head được báo"), quyCheYThuc.ts (chỉ chuỗi chữ), docs/cam-nang/*.html, tệp test nếu phép kiểm chữ sẵn có đòi. Không đổi hằng số, hàm tính hạn, máy chủ, giao diện.

KHÔNG ĐƯỢC: deploy, chạm DB thật / Turso, đọc hay in .env / khoá API, ghi tên thật HV, merge PR, xoá nhánh. Tệp tạm không để trong repo.

KIỂM: npm ci (nếu cần) rồi `npm run check` đầy đủ sau khi gộp origin/main mới nhất; chỉ báo đạt khi thấy EXIT 0 và mọi bước kiem-* sau phần máy chủ (có kiem-chu-em, kiểm chữ hướng dẫn). Mức bấm thử ③ KHÔNG BẤM. Mỗi bước dài timeout ≤ 5 phút, quá 10 phút thì dừng và ghi lại.

MỞ PR vào main, KHÔNG merge. Nhánh `pta/pr73-chu-huong-dan`. Tiêu đề: "PR-73 · chữ nút ? khớp web (Báo Head, hạn, Học tiếp, Thu hồi)". Mô tả PR ≤ 30 dòng:
- model thật;
- bảng `mục | tệp | chữ cũ → chữ mới (rút gọn) | mã làm chứng (file:dòng)`;
- "Câu hỏi PTA" (chỗ mã khác điều trên);
- dòng "Tốc độ + compute: chỉ chữ, không request";
- EXIT check; sổ tay HTML đã sinh lại, PDF có / chưa.

Xong: báo một dòng "PR-73 đã mở: <link>" để chủ SP chuyển cho PTA Plan.
```
