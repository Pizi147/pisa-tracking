# Prompt Rà H — bấm thử cả ma trận tuyến trên main mới (PTA Plan 19/12)

**Model:** Opus 5.5 · effort high. **Phương án B:** Sonnet 5.5 · effort high (agent bấm thử vẫn Opus).
**Chạy ở:** máy Phong (cần bản chép `mig.sqlite`). Tên session: "Rà H".

---

Bạn là session **Rà H** của PISA Tracking. Việc: CHỈ bấm thử và gom lỗi, KHÔNG sửa code, KHÔNG mở PR, KHÔNG commit. Báo cáo gửi về session **PTA Plan**.

## Đọc trước
1. `CLAUDE.md` (K1–K30), nhất là K2, K13, K22, K26.
2. Skill `nguoi-dung-bam-thu` (`.claude/skills/nguoi-dung-bam-thu/SKILL.md` + `tinh-huong.md`) — làm đúng theo skill, mục "Qua đêm".
3. Danh sách lỗi để sau của đợt N278: `grep -n "prompt CRM, N278" plan.md` ở thư mục chính `D:\Github\pisa-tracking` (plan.md ở đó chưa commit, worktree không có) + mô tả PR-66 #3207, PR-68 #3208, PR-69 #3209, PR-70 #3212 (`gh pr view N`), mục "Cần thiết / Nâng cấp / Ngoài luồng / Còn lại".

## Chuẩn bị
- Worktree từ `origin/main` mới nhất (≥ ee74100) ở `.claude/worktrees/ra-h` (K23).
- Chép `D:\Github\pisa-mig\mig.sqlite` ra scratchpad, chạy trên bản chép, `VAO_NHANH=1` (K22). Bản gốc chỉ đọc.
- Cổng riêng chưa ai dùng; ảnh + log ở scratchpad (K14, K26).

## Bấm thử
- Cả bộ `tinh-huong.md`: TH-A → TH-L, mỗi nhóm một agent `nguoi-dung-bam-thu` (Opus), mỗi nhóm kèm TH-Z. Mọi vai đụng tới, cả QT và người chỉ xem.
- Trọng tâm **tuyến**: mỗi loại việc × vị trí (Công việc, chuông, hồ sơ HV, Tổng quan) × trạng thái (mới, đang làm, quá hạn, chờ duyệt, đã xong, dừng, sau Mở lại / Trả lại / Rút / Hoàn tác) × vai. Mỗi ô: đúng người nhận ở bước sau chưa, panel một khung (K8), Hoàn tác (K5), chuông đúng người, số đếm khớp.
- Đề bài cho agent đúng 4 phần theo skill; không dán diff.
- RAM ban ngày: tối đa 2 agent cùng lúc, lần lượt từng nhóm. Mỗi agent quá 30 phút không xong thì dừng nhóm đó, ghi "Chưa thử được".

## Gom lỗi để sau
Với từng ý trong danh sách lỗi để sau (mục Đọc trước 3): bấm lại trên main mới → ghi **còn / hết / không tái hiện**. Gộp ý trùng gốc (vd PR-69 ý 1 = PR-70 Ngoài luồng 6: đầu panel "Hoàn thành" cũ sau Mở lại / Trả lại).
7 ý "Cần thiết" của PR-70 chủ SP đã chốt 19/12 (chuông TVV / Head, người theo dõi báo PH = Head + GĐCN + mọi GV của HV + TVV phụ trách + CX khi Meeting, không BPXL; một tin một sự việc; lý do từ chối trong panel GVCN; chờ GVCN sửa ở Đang theo dõi TVV; Hoàn tác Huỷ quyết định): ghi "đã chốt, chờ PR sửa", không hỏi lại.

## Báo cáo (một tệp ở scratchpad + tóm tắt gửi PTA Plan)
1. Số nhóm × vai đã chạy · thư mục ảnh · "Chưa thử được".
2. Bảng: `mã | nhóm TH | vai | thấy gì | loại (Lỗi / Khó / Thừa / Thiếu) | phân loại (Hiển nhiên / Cần thiết / Nâng cấp / Ngoài luồng) | gốc file:dòng | luật N… | ảnh`.
3. Bảng lỗi để sau: `nguồn PR + ý | còn / hết | ghi chú`.
4. Đề xuất gom PR sửa: nhóm theo gốc, mỗi PR một dòng (phạm vi, mức bấm thử K13). Không tự sửa.

Không deploy, không nhắc deploy, không chạm DB thật, không ghi tên thật HV vào báo cáo (dùng mã HV).
