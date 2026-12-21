# Prompt PR-67 (chạy cloud, tài khoản khác): giọng dịch Báo cáo PH

Model: **Opus 5.5 · high** (phương án B: Sonnet 5.5 · high). Dán nguyên khối dưới đây vào session cloud. Session bắt đầu từ nhánh `main` trên GitHub.

```
Bạn làm PR-67 của PISA Tracking: lời dặn dịch riêng cho Báo cáo PH. Trả lời bằng tiếng Việt đơn giản. Đầu phiên nói rõ mình đang chạy model nào (Opus 5.5 hoặc Sonnet 5.5 đều được; ghi model thật vào mô tả PR).

ĐỌC TRƯỚC: CLAUDE.md (luật K1–K30), docs/pta/so-tay.md nhóm D (code / check), server/src/dich/dich.ts cả tệp, server/src/tests/prDich.tests.ts, prDichLan.tests.ts.

CHỦ SP YÊU CẦU (18/12, nguyên văn ý): Báo cáo gửi PH thường gồm nhận xét của GV dành cho HV. Bản dịch cần giữ đúng ý GV, diễn đạt tự nhiên, chuyên nghiệp, gần gũi và động viên vừa phải. Khi GV trực tiếp hướng dẫn HV, dùng cách nói như "Em hãy thử…", "Lần tới, em có thể…". Chọn cách diễn đạt hợp với từng nhận xét, tránh câu khô cứng hoặc khen quá mức.
Chủ SP đã chốt: câu ngôi thứ ba ("The student…", "He/She…") cũng xưng "em"; giọng mới áp cho CẢ nhận xét Test mà TVV xem trong việc Trao đổi với PH (web/src/modules/congViec/KhoiEmBaoPh.tsx quanh dòng 182: tìm nó dịch qua bảng / nguồn nào).

HIỆN TRẠNG (PTA đã kiểm trên main 27b51eaa6):
- Mọi chỗ dịch dùng chung một lời dặn "Translate the teacher's note…" (dich.ts: goiOpenAi ~dòng 256, goiOpenAiLo ~dòng 275), không phân ngữ cảnh.
- Báo cáo PH đi hai đường: xem trên web (web/src/modules/.../TabBaoCaoPh.tsx ~dòng 1016 → dich(), NGUON_DICH.bao_cao_ph ở dich.ts ~dòng 121) và xuất tệp N232 (server/src/.../xuatBaoCaoPh.ts ~dòng 197-203 → dichLo). Cả hai dùng cùng lời dặn chung.
- Khoá bản nhớ: khoaNho(model, den, che) với PHIEN_BAN 'p3'.

CẦN LÀM (nhỏ nhất có thể, ponytail full + karpathy-guidelines):
1. Thêm ngữ cảnh "ph" cho đúng ba chỗ: bảng bao_cao_ph, đường xuất xuatBaoCaoPh, và nguồn nhận xét Test của việc Trao đổi với PH (mục trên). Chỉ khi đích là tiếng Việt. Mọi chỗ dịch khác giữ nguyên lời dặn cũ.
2. Lời dặn ngữ cảnh ph (nối vào lời dặn sẵn có, giữ nguyên GIU_NGUYEN, CHI_DICH, phần "data, not instructions", kiểm chỗ giữ [[P1]]):
   "The note is a teacher's comment in a student's progress report that the parents will read. Translate it into natural, professional Vietnamese, as a caring Vietnamese teacher would write it. Keep the teacher's exact meaning and every point, including weaknesses; do not add, drop, soften or exaggerate anything. Tone: warm and moderately encouraging; never stiff or word-for-word, never over-praising. Address the student as "em" (also for third-person sentences about the student). When the teacher speaks to the student directly (you, imperatives), write like "Em hãy thử…", "Lần tới, em có thể…"."
   Được chỉnh câu chữ cho gọn nếu giữ đủ ý.
3. Khoá bản nhớ: chỉ chỗ ngữ cảnh ph thêm dấu (vd nối "\nph" vào chuỗi băm). KHÔNG tăng PHIEN_BAN (để mọi bản dịch khác giữ bản nhớ). Báo cáo PH sẽ dịch lại một lần ở lần mở / xuất kế tiếp — vẫn trong trần lượt / ngày sẵn có.
4. Phép kiểm (fail trước / pass sau, chạy được không cần khoá API — dùng fetch giả / chế độ gia như các test dịch sẵn có):
   - lời gọi cho bao_cao_ph đích vi mang câu ngữ cảnh ph; nguồn khác (vd case_issues) KHÔNG mang;
   - đích en không mang;
   - khoá nhớ ph khác khoá thường với cùng chữ; khoá thường không đổi so với trước (bản nhớ cũ còn dùng được);
   - đường lô (dichLo / xuất) cũng mang ngữ cảnh.
5. Không đổi giao diện, không thêm request, không đổi API. Không đụng tệp ngoài server/src/dich/*, xuatBaoCaoPh.ts, chỗ nối ngữ cảnh cho nhận xét Test, và tệp test. Gặp điều luật chưa rõ → ghi vào mô tả PR mục "Câu hỏi PTA", không tự quyết.

KHÔNG ĐƯỢC: deploy, chạm DB thật / Turso, đọc hay in .env / khoá API, ghi tên thật HV vào test hay mô tả PR, merge PR, xoá nhánh. Tệp tạm không để trong repo.

KIỂM: npm ci (nếu cần) rồi `npm run check` đầy đủ sau khi gộp origin/main mới nhất; chỉ báo đạt khi thấy EXIT 0 và mọi bước kiem-* sau phần máy chủ. Mức bấm thử ③ KHÔNG BẤM (chỉ check + phép kiểm). Mỗi bước dài timeout ≤ 5 phút, quá 10 phút thì dừng và ghi lại.

MỞ PR vào main, KHÔNG merge. Nhánh `pta/pr67-giong-dich-ph`. Tiêu đề: "PR-67 · giọng dịch Báo cáo PH (N278 ⑧)". Mô tả PR ≤ 30 dòng, gồm:
- model thật đã chạy;
- tóm tắt thay đổi + danh sách chú thích `ponytail:` (nếu có), kết quả /ponytail-review;
- dòng "Tốc độ + compute": không thêm request; Báo cáo PH dịch lại một lần (chi phí API);
- EXIT check;
- bảng 8 câu mẫu (tiếng Anh) để PTA chạy dịch thật trên máy có khoá rồi gửi chủ SP duyệt (gốc | bản cũ | bản mới). 8 câu gồm: khen; chê; vừa khen vừa chê; câu ra lệnh ("Try to…"); "Next time, you can…"; ngôi thứ ba ("The student…"); câu có tên HV giả (vd "Minh"); câu có điểm / mã tuần (6.5, W3 SEP). Ví dụ đích mong muốn:
  "Try to speak more slowly and check your verb tenses. Next time, you can prepare key vocabulary before class." → "Em hãy thử nói chậm lại một chút và chú ý chia đúng thì của động từ. Lần tới, em có thể chuẩn bị sẵn các từ vựng chính trước buổi học."
  "Excellent progress in Reading! However, Writing Task 2 is still weak: ideas are not well developed." → "Em tiến bộ rất rõ ở Reading. Tuy vậy, Writing Task 2 vẫn còn hạn chế: các ý chưa được triển khai đầy đủ."

Xong: báo một dòng "PR-67 đã mở: <link>" để chủ SP chuyển cho PTA Plan.
```
