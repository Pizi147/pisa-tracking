---
name: nguoi-dung-bam-thu
description: Use when vừa code xong một phần có giao diện hoặc logic workflow ở PISA Tracking (panel việc, tuyến, sinh việc, chuông, Công việc, quyền, sự kiện HV, lớp / HV), CHỈ khi PTA bảo, sau khi chủ SP đã duyệt đợt đó (N392), session code không tự gọi trước check; hoặc khi PTA chạy cả bộ tình huống qua đêm.
---

# Người dùng bấm thử

Luật chủ SP 16/12 (sổ tay C21, CLAUDE.md K13). Người code tự bấm thử (C11) vẫn để lọt chỗ khó, thừa, thiếu mà chủ SP phải tự bắt. Vì vậy sau mỗi phần, một agent KHÁC (Opus bản mới nhất, định nghĩa ở `.claude/agents/nguoi-dung-bam-thu.md`) đóng vai từng người dùng, tự dựng tình huống trên bản chép DB, bấm thử trên máy tính và nhận xét như người dùng.

## Khi nào

**Từ 23/12 (N392, chủ SP), thắng mọi dòng dưới:** chỉ gọi khi PTA bảo, một lượt sau khi chủ SP đã duyệt đợt. Session code không tự gọi trước check.

**Từ 20/12 (N299, chủ SP), thắng các dòng dưới (trừ dòng trên):** gọi agent MỘT lượt ở CUỐI ĐỢT (nhiều PR liên quan đã gộp một nhánh), 10–15 tình huống chính, chỉ vai bị ảnh hưởng, tối đa 30 phút. Không gọi cho từng PR, không gọi lượt hai: sửa xong session tự bấm lại đúng ca đã sửa. Ghi giới hạn này vào đề bài của agent.

- Phần đã chạy được và đã qua phép kiểm riêng của PR → gọi agent → sửa → RỒI mới `npm run check` đầy đủ (sửa sau check thì phải check lại).
- Chỉ mức ① ĐỦ: PR đụng Công việc / tuyến / sinh việc / chuông / quyền / panel việc / sự kiện HV.
- Mức ② GỌN (PR chỉ đổi hiển thị một màn): không gọi agent, session tự bấm màn đó với vai bị ảnh hưởng + ảnh 1440 / 1280.
- Mức ③ (tốc độ, tài liệu, phép kiểm, máy chủ không vai nào thấy khác): không bấm, chỉ check + số đo (chủ SP 16/12).
- Qua đêm (PTA, đêm chủ SP bảo chạy): cả bộ `tinh-huong.md`, mỗi nhóm một agent, báo cáo gom về PTA.

## Gọi agent

Agent tool, `subagent_type: "nguoi-dung-bam-thu"`. Session không có loại agent này (session mở trước khi skill có mặt) → `subagent_type: "general-purpose"`, `model: "opus"`, đầu đề bài dán nguyên phần thân của `.claude/agents/nguoi-dung-bam-thu.md` (bỏ khối `---` đầu).

Đề bài gồm đúng bốn phần, theo thứ tự:

1. **Mục tiêu**: phần vừa sửa nói bằng lời người dùng. Ví dụ: "GVCN mở việc vi phạm thấy ngay nút Đề xuất xử lý; Head duyệt xong GVCN nhận chuông".
2. **Vai và nhóm tình huống**: các vai đụng tới + mã nhóm trong `tinh-huong.md` (vd `TH-B`, `TH-G`), thêm "mốc ngay trước và ngay sau" phần sửa.
3. **Cách chạy**: thư mục repo / worktree, nguồn dữ liệu (bảng "Chạy ở đâu"), cặp cổng riêng chưa ai dùng, thư mục ra (scratchpad của session; cloud: thư mục tạm ngoài repo).
4. **Đúng là gì**: mã luật / quyết định chủ SP mà phần này theo (`N…`), để agent đối chiếu SAU khi bấm.

Đề bài không có diff, không giải thích code, không kể cách sửa.

## Chạy ở đâu

Skill và agent nằm trong repo nên dùng được ở mọi nơi mở repo này: máy Phong, session cloud, account khác.

| Nơi | Dữ liệu | Playwright |
|---|---|---|
| Máy Phong (có `D:\Github\pisa-mig\mig.sqlite`) | Bản chép thật, chép ra thư mục ra rồi dùng, `VAO_NHANH=1` | Bản có sẵn trong npx cache, trình duyệt Edge |
| Cloud, máy khác | `PISA_DB=<thư mục ra>/demo.sqlite npm run seed`: dữ liệu giả, đủ vai, đường demo tự mở | Cài vào thư mục ra (agent tự làm) |

Bản chép thật có dữ liệu HV và PH: không đưa lên cloud, không commit, không gửi đi đâu. Trên cloud, tình huống nào cần dữ liệu thật thì agent ghi vào "Chưa thử được".

## Nhận báo cáo

| Mục trong báo cáo | Việc của session |
|---|---|
| Hiển nhiên — trong phạm vi PR (lỗi, trái luật, chữ sai, căn lệch, thiếu Hoàn tác) | Tự sửa, bấm lại đúng ca đó |
| Cần thiết / Nâng cấp (cần chủ SP quyết hoặc cần luật mới) | Không tự làm; gửi PTA nguyên văn kèm ảnh |
| Ngoài luồng (agent đã bấm tới gốc) | Không sửa trong PR; gửi PTA để ghi Việc để sau / PR riêng |

Sửa xong mà đụng tới luồng khác → gọi agent lại một lượt ngắn chỉ cho các ca đã sửa.

## Mô tả PR / tin nhắn cho PTA

Thêm mục **Người dùng bấm thử**: số tình huống × vai đã chạy · đã tự sửa gì · Cần thiết · Nâng cấp · Ngoài luồng · thư mục ảnh (ảnh không commit, K14).

## Lỗi hay gặp

| Lỗi | Hậu quả |
|---|---|
| Dán diff / giải thích code vào đề bài | Agent nhìn bằng mắt người code, mất nghĩa "người dùng" |
| Chỉ giao một vai | Sót người nhận tin, người kế tiếp, người giao, người chỉ xem |
| Gạt ý "khó / thừa" vì "đúng luật rồi" | Vẫn gửi chủ SP: đúng luật chưa chắc dễ dùng |
| Chạy trên DB thật, ghi vào `mig.sqlite` gốc, hoặc đưa bản chép thật lên cloud | Cấm (K22, K25) |
| Gọi agent sau khi đã chạy check đầy đủ | Sửa xong phải xếp lượt check lại, tốn RAM của cả máy |
