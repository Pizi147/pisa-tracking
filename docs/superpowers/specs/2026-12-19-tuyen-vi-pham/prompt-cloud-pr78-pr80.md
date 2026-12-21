# Hai prompt chạy CLOUD song song (account thứ ba): PR-78 + PR-80

Chọn hai PR này vì không trùng tệp với nhau, và cũng không trùng với phần đang dở ở máy (PR-75 `baoPhTvv.ts` / `PanelBaoPhTvv.tsx`, PR-77 Báo cáo PH). Session cloud bắt đầu từ `main` trên GitHub. Main CHƯA có luật N282 / N285 (nằm ở nhánh tài liệu chưa đẩy), nên prompt chép đủ yêu cầu.

**Model:** Opus 5.5 · high (phương án B: Sonnet 5.5 · high).

## Prompt 1: PR-78 (cloud)

```
Bạn làm PR-78 của PISA Tracking (chạy cloud, bắt đầu từ main). Trả lời bằng tiếng Việt đơn giản. Đầu phiên nói rõ model đang chạy (Opus 5.5 hoặc Sonnet 5.5), ghi model thật vào mô tả PR. Skill: karpathy-guidelines, ponytail full.

ĐỌC TRƯỚC: CLAUDE.md (K1–K30); docs/pta/so-tay.md nhóm D; plan.md các dòng: grep -n "^| N58 \|^| N67 \|^| N74 \|^| N91 \|^| N278 \|^| N279 \|^| N280 " plan.md (N279/N280 có thể chưa có trên main — bỏ qua nếu không thấy).

CHỦ SP 19/12 (nguyên văn): "Việc RP4 cần phải có meeting PH với CX/GĐCN đã có chưa? tự động add cv cho BPXL với lại GĐCN/CX ấy?" — ảnh: một lần xử lý vi phạm bậc RP4+M; tuyến chỉ có "GV ghi vi phạm · GVCN xử lý · TVV trao đổi với PH", Xong 3/3, không có việc cho BPXL hay GĐCN / CX.

HIỆN TRẠNG (PTA đã kiểm): bảng meeting_phan chỉ gắn phoi_hop_id (tuyến SOS; xem HOP_MEETING_SQL ở server/src/yThuc/baoPhTvv.ts:44). Vi phạm bậc report_4_meeting không sinh gì. Ngoài thang meeting_cx chỉ gửi CX tin "Để biết" (server/src/yThuc/xuLy.ts ~dòng 1791). Danh sách bậc: shared/domain/yThuc.ts ~dòng 166. Luật N58: Meeting CX/GĐCN gồm 3 phần độc lập không thứ tự: Xếp lịch họp (BPXL) · Kết quả meeting (GĐCN / CX) · Báo PH (TVV), áp cả vi phạm. N67: Xếp lịch tự xong khi Kết quả meeting xong. N74: mỗi việc tự sinh có một người nhận (hàm nguoiNhanTuDong).

CẦN LÀM (luật N282, chủ SP chốt 19/12):
1. Lần xử lý có Meeting (bậc report_4_meeting, Ngoài thang meeting_cx), khi chốt (không cần duyệt) hoặc Head duyệt xong: sinh Xếp lịch họp (BPXL, người nhận nguoiNhanTuDong) + Kết quả meeting (GĐCN / CX theo đúng cách Meeting SOS chọn người; TVV nhập hộ được) — DÙNG LẠI cơ chế Meeting của SOS (bảng, panel PanelMeeting.tsx, hạn, chuông, N67, N58). Gắn với lần xử lý: thêm cột liên kết vào meeting_phan; migrate CHỈ THÊM, chạy lặp không làm gì, khớp schema.sql.
2. Tuyến vi phạm (server/src/yThuc/tuyen.ts) hiện thêm các bước Meeting, bấm bước mở panel việc đó; "Xong n/N" đếm đúng.
3. Lần xử lý chỉ "xong" (vào Lịch sử) khi cả báo PH + Meeting xong. Thu hồi / Hoàn tác duyệt / Huỷ quyết định / Rút → việc Meeting chưa làm bị huỷ có lý do; Hoàn tác thì trở lại (không khoá cứng).
4. CX theo dõi lần xử lý có Meeting. Bỏ tin "Để biết" CX cũ khi đã có việc thật (một sự việc một tin).
5. Lần xử lý có Meeting đã xong trước PR: KHÔNG sinh bù; ghi vào mô tả PR cách đếm số lần như vậy (câu SQL) để PTA chạy trên bản chép.

KHÔNG ĐƯỢC: deploy, chạm DB thật / Turso, đọc hay in .env, ghi tên thật HV, merge PR, xoá nhánh, đụng PanelBaoPhTvv.tsx / KhoiEmBaoPh.tsx / MucViecCon.tsx (PR khác đang sửa). Tệp tạm không để trong repo.

KIỂM: phép kiểm fail trước / pass sau (RP4+M chốt / duyệt → 2 việc đúng người; bậc không Meeting → không sinh; Thu hồi / Hoàn tác → huỷ / trở lại; Kết quả xong → Xếp lịch tự xong; lần xử lý chỉ xong khi đủ; tuyến có bước Meeting; migrate chạy hai lần không lỗi). "Tốc độ + compute": sinh việc trong cùng giao dịch, không thêm câu mỗi lần đọc /my-work; thêm trần ở server/src/tests/tocDoDuong.ts nếu đổi đường API. npm ci rồi `npm run check` đầy đủ sau khi gộp origin/main mới nhất; chỉ báo đạt khi thấy EXIT 0 và mọi bước kiem-*. Mỗi bước dài timeout ≤ 5 phút, quá 10 phút dừng và ghi lại. Cloud không có bản chép DB thật: bấm thử theo vai + ảnh để PTA làm ở máy sau — ghi rõ "chưa bấm thử local" trong mô tả.

MỞ PR vào main, KHÔNG merge. Nhánh `pta/pr78-meeting-vi-pham`. Tiêu đề "PR-78 · vi phạm có Meeting sinh Xếp lịch họp + Kết quả meeting (N282)". Mô tả ≤ 40 dòng: model thật · tóm tắt · migrate (chỉ thêm) · bảng `mã câu | trả lời | phép kiểm` cho các câu docs/pta/cau-hoi-logic.md liên quan · "Tốc độ + compute" · EXIT check · chú thích ponytail: + kết quả /ponytail-review · "Câu hỏi PTA" nếu luật chưa rõ.

Xong: báo một dòng "PR-78 đã mở: <link>".
```

## Prompt 2: PR-80 (cloud)

```
Bạn làm PR-80 của PISA Tracking (chạy cloud, bắt đầu từ main). Trả lời bằng tiếng Việt đơn giản. Đầu phiên nói rõ model đang chạy, ghi model thật vào mô tả PR. Skill: karpathy-guidelines, ponytail lite; impeccable harden + adapt nếu có (không chạy impeccable init / document / hooks on / install).

ĐỌC TRƯỚC: CLAUDE.md (K1–K30, nhất là K9, K16); DESIGN.md mục luật mới nhất; scripts/kiem-hop-neo.mjs (phép kiểm hộp neo sẵn có).

CHỦ SP 19/12 (nguyên văn): "Đừng có để bộ lọc hay BẤT KÌ BOX THÔNG TIN NÀO BỊ CLIPPED RA NGOÀI NHÉ" — ảnh: trang Công việc (Head xem việc của một GV, panel việc mở bên phải), bấm "Lọc · 1" → hộp lọc bung sang trái, bị cắt mất phần trái ngoài mép màn, chỉ còn thấy nút "Bỏ lọc".

CẦN LÀM (luật N285):
1. Tìm gốc (hộp canh theo mép phải nút? bị cha overflow cắt?). Sửa ở CHỖ CHUNG (thành phần hộp nổi / menu dùng chung) để mọi hộp tự lật hướng / dời vào trong khi sát mép và không bị cha cắt — không vá từng chỗ.
2. Rà mọi hộp nổi: Lọc (mọi trang), menu ⋯, chọn người, lịch ONgay, gợi ý tìm kiếm (Ctrl K), chuông, hộp xác nhận / Hoàn tác, nút "?" trợ giúp, hộp nhỏ dưới nút, chip có danh sách bung. Lập bảng `hộp | trang | trước (cắt / không) | sau` vào docs/superpowers/specs/2026-12-19-tuyen-vi-pham/khop-khac-pr80.md (commit).
3. Mở rộng scripts/kiem-hop-neo.mjs (hoặc thêm phép kiểm nhỏ cùng kiểu) để bắt lỗi hộp tràn khỏi màn ở 1440 và 1280; fail trước / pass sau.
4. Không đổi bố cục, màu, phông (phông Be Vietnam Pro, chữ số Inter). Không thêm request.

KHÔNG ĐƯỢC: deploy, chạm DB thật, đọc .env, ghi tên thật HV, merge PR, xoá nhánh, đổi panel việc / tuyến (PR khác đang sửa PanelBaoPhTvv.tsx, KhoiEmBaoPh.tsx, MucViecCon.tsx, PanelMeeting.tsx — chỉ đụng thành phần hộp nổi dùng chung + chỗ gọi nếu buộc phải). Tệp tạm không để trong repo; không commit ảnh.

KIỂM: npm ci rồi `npm run check` đầy đủ sau khi gộp origin/main mới nhất; chỉ báo đạt khi thấy EXIT 0 và mọi bước kiem-*. Mỗi bước dài timeout ≤ 5 phút, quá 10 phút dừng và ghi lại. Nếu cloud chạy được web + trình duyệt: tự mở từng hộp ở mép trái / phải / dưới tại 1440 và 1280 để kiểm; không chạy được thì ghi "chưa chụp ảnh local" — PTA chụp ở máy sau.

MỞ PR vào main, KHÔNG merge. Nhánh `pta/pr80-khong-hop-bi-cat`. Tiêu đề "PR-80 · không hộp nổi nào bị cắt (N285)". Mô tả ≤ 30 dòng: model thật · gốc lỗi · bảng rà hộp rút gọn · phép kiểm mới · EXIT check · chú thích ponytail: + /ponytail-review · "Câu hỏi PTA" nếu có.

Xong: báo một dòng "PR-80 đã mở: <link>".
```
