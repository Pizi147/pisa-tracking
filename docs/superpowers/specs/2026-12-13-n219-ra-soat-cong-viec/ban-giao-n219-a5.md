# Bàn giao N219 A5 (session của A3, worktree awesome-euclid-ff3ff8, nhánh `claude/n219-a5` từ main b50489931)

Cập nhật 14/12. Ghi đè ở mỗi mốc. Opus 5.5 · high.

Phạm vi (02-prompt-n219.md mục A5): N206 Q1–Q4, Q6, Q7 (Q5 chỉ kiểm) · migrate dọn · bấm thử cuối đợt (`scripts/bam-thu-cong-viec.mjs`).

## Đã làm (mỗi ý một commit)
- Q1: bỏ thẻ Báo Head (bao_len_*); migrate prN206 đóng thẻ đang chờ có lý do (bản chép: 17).
- Q2: Kết quả meeting chỉ sinh khi Xếp lịch họp xong; migrate gỡ Kết quả chưa ai chạm khi Xếp lịch chưa xong (bản chép: 22). Badge CVM1-7 đổi có chủ ý.
- Q3: việc chính "SOS · HV" rời Công việc + hồ sơ HV khi người giữ hết việc con, chỉ còn ở Đang theo dõi.
- Q7: Kết quả Progress (TVV) chỉ sinh khi Báo cáo PH của HV đủ; tuyến hiện bước chờ. Tốc độ: ~3 câu thêm mỗi lần đồng bộ nguồn đang chờ.
- Q6: Case thiếu mô tả, tạo > 14 ngày, không PA chạy → Thùng rác cùng PA chờ (khoá `pr_n206_q6_da_chay`, Khôi phục được, xoa_boi null). Bản chép: 142 Case + 63 PA.
  Việc "Mô tả Case" luôn có hạn (37 Case không hạn đều là chuyen_cap — chủ ý).
- Q4 (phương án A, đã hỏi PTA, chưa nghe → A): DB + danh sách giữ một dòng một nguồn; panel việc lẻ có khối "Cùng báo trong lần gọi này" (việc khác đang mở của
  cùng HV, mình giữ, tích sẵn) — Xong / Hoàn tác gửi `cung` trong `POST /giao-viec/bao_ph/:id/hoan-thanh`. GET panel thêm một câu (`viecBaoPhCuaToi` theo HV).
- Dọn N217 (khoá `pr_n219_chu_luot_cu_da_chay`): Case mở sinh từ lượt lớp HV đã rời, từ ngày rời trở đi, chủ khác người giữ ở lớp cũ → về người đó. Bản chép: 1 Case (1624).

## Phát hiện (ghi PR, báo PTA)
- "~193 Case prChuCaseLopMoi" — migrate đó trên bản thật đổi 0 Case. Con số thật = lịch sử owner "bàn giao khi chuyển lớp" (258 dòng / 176 Case, luồng chuyển lớp
  cũ trước N140). 78 Case còn mở, 28 khác GV cũ — cả 28 GV cũ đã xong kỳ cuối (`kyCuoiXong`) → đúng N140, KHÔNG trả về.
- Case 1225: có PA Bổ trợ 963 đang chạy = căn cứ độc lập → đúng luật A1 giữ + đã nhắc "Xem lại" 27/11; không dọn.
- Nguồn Báo PH sai (TD4-a): 0 sau migrate. Case FOU → BE: còn 7 mở, đều đã có PA (A1 đã sửa code).
- Follow-up ngoài phạm vi: mỗi đêm 19:20Z ~33 dòng lịch sử `owner_user_id` actor null "11>11" (không đổi gì) trên 39 Case.

## Sửa sau rà (commit c44bb5033 A3 · 377fd8c0e A2 · a85113e91 Q4 hai phía)
- A3: giuLucHan đòi vai thật · nguoiGiuGoc thả khi rời > 30 ngày, không khoá ngày rời tương lai · Mini Test sau tạm dừng chỉ dời hạn đã trôi (bỏ Case đã đóng) · khoaBaoPh đọc neo cùng câu panel (0 câu).
- A2: Kết quả PA chủ nghỉ → GVBM · GIU_CON_LAM_SQL một điều kiện · C02 phân công giao ghi danh · Thêm PA ở chủ Case khi lớp không GV kỹ năng (VN3-2 ĐẢO, [XM]) · phanCongCuaLuot rời không ngày → lớp đang học.
- Q4: khối "Cùng báo" cả ở panel việc lẻ (Đang làm ⇄ Hoàn thành); bấm thử bản seed: một request `{xong, cung}`, Hoàn tác mở lại cả lô, đóng panel thì dòng rời (T8).
- Ảnh Q4: scratchpad `anhq4\q4-*.png` (1 / 2 nguồn × 1440 / 375). khop-khac-n219-a5.md + dòng Việc để sau plan.md.

## Kiểm sau Q1–Q7 (commit deb25ec0b)
- /my-work về như main: cột `chu_nghi` trong câu PA ghi kết quả + câu Mini Test (không gọi `chuNghi()` riêng).
- Trần nâng (đo main 49c6be746 → nhánh, chi tiết mô tả PR): suaKetQua 97 · hoanTacKetQua 103 · TRAN_BAO_PH_LO 26/190 · TVV /my-work/theo-doi 17. TD4-a: 7 băm chụp lại (Q1/Q2/Q3/Q7).
- tocDo 93/93 · lọc 10 tệp 595/595 đạt.

## Sửa sau rà #2914 (commit 6fd003618 · 12c129b29)
- Đã sửa đủ 5 lỗi PTA nêu; chi tiết ở khop-khac, mục "Sửa sau rà #2914".
- `npm run check` đạt: 7107 kiểm, tốc độ 93, mọi bước kiem-*.

## Còn lại
- PR #2914 chờ chủ SP duyệt ảnh Q4. KHÔNG merge.
