# Đợt 2 · phần chung cho E, 87, 90, 89, 85 (N299)

**Model:** Opus 5.5 · high. **Phương án B:** Sonnet 5.5 · high. Báo về session "PTA Plan". Trả lời tiếng Việt đơn giản. Không tự mở session con.
**Tệp này thắng** mọi dòng "Mở khi", "Worktree", "Bấm thử", "PR mở", "check" trong đề bài riêng. Đề bài riêng và `plan.md` đọc ở THƯ MỤC CHÍNH `D:\Github\Pisa-tracking` (nhánh main thiếu). Đọc kèm `prompt-cdef-chung.md` (Skill, Cách làm, Kiểm; riêng PR-90 được migrate).

## Ai làm gì
| Session | Việc, theo thứ tự | Chờ ai |
|---|---|---|
| **E** (giữ nhánh gộp) | PR-E; rồi gộp, bấm thử, ảnh, check, PR | không chờ để code; gộp khi 87 + 90 + 89 xong |
| **87–90** | PR-87, rồi PR-90 (có migrate) | không |
| **85** (session cũ) | PR-89, rồi PR-85 | PR-89 không chờ; PR-85 chờ PTA nhắn đã gộp E + 87 + 90 |

Nền chung: `origin/main` = `8e4026cb7`. Mỗi session một worktree, một nhánh; không ghi worktree của nhau.

## Ranh giới tệp
- `traLai.ts`, `tuyen.ts`, `baoPhTvv.ts`, `giaoViec.ts`, `thongBao.ts`: của 87–90. E cần sửa thì nhắn PTA trước. 85 chỉ đụng sau khi đã gộp.
- `XacNhanXuLyPanel.tsx`, `XuLyDaXong.tsx`, `XemXuLyPanel.tsx`, `panelYThuc.tsx`: của E.
- `StudentYThucSection.tsx`, `ClassYThucCard.tsx`, `board.ts`, `shared/domain/yThuc.ts`: cả E (nút Khôi phục, kết quả họp, badge dự kiến) và 90 (Đang chờ, lộ trình cũ, chữ) đều sửa. Sửa đúng chỗ, không dời hàm, không đổi định dạng.
- `PanelTheoDoiBc.tsx`: của 85.

## Các bước
1. Viết kế hoạch ngắn `ke-hoach-pr<mã>.md` (≤ 80 dòng: làm gì, tệp nào, ca nào, phép kiểm nào, câu hỏi). Nhắn PTA, CHỜ duyệt rồi mới code. Session 85 viết `ke-hoach-pr89.md` trước; `ke-hoach-pr85.md` soát lại sau khi gộp.
2. Code. Mỗi logic đổi có phép kiểm hỏng trước, đạt sau. Mở đúng màn vừa sửa MỘT lần trên bản chép `mig.sqlite`. Không gọi agent bấm thử, không chạy check đầy đủ.
3. Commit trên nhánh của mình, chạy kiểm kiểu + phép kiểm liên quan. Nhắn PTA: nhánh, sha, việc đã làm, số đo tốc độ, điều chưa chắc. Session 87–90 báo HAI lần: xong 87, xong 90.
4. PTA chạy `/code-review high` cho phần PR-90, lỗi gửi lại session đó. Sau đó PTA nhắn E gộp.
5. E gộp 87–90 và nhánh PR-89 vào nhánh của mình, xử lý trùng, chạy kiểm kiểu + phép kiểm liên quan, nhắn PTA. PTA nhắn 85 làm PR-85 trên nền đó; xong E gộp nốt.
6. E: skill `nguoi-dung-bam-thu` MỘT lượt, ≤ 30 phút, các ca dưới đây → sửa lỗi thật, bấm lại đúng ca đó → gộp `origin/main` → xin PTA lượt check → `npm run check` đầy đủ → một PR.

## Ca bấm thử cuối đợt
1. GVCN mở lần xử lý từ Lịch sử, Tuyến, Công việc, chuông: cùng một panel.
2. Lần đã lưu, TVV chưa báo PH: GVCN thêm một nhắc nhở → việc TVV có mục mới, hạn giữ, một tin; Hoàn tác.
3. Thu hồi rồi Khôi phục ở dòng Lịch sử, hồ sơ HV và hồ sơ lớp: bậc, việc TVV, việc họp về đúng.
4. Đề xuất chờ Head: badge "Dự kiến", màn chờ theo khuôn chung; Head duyệt / từ chối.
5. Việc báo PH hai nội dung: Trả lại một, báo một; GVCN sửa rồi gửi lại.
6. Nhắc nhở → TVV có tin → đủ 3 ngày có việc → nhắc nhở mới tự vào → xong → Lịch sử.
7. GVCN đưa nhắc nhở đang ở việc của TVV vào lần xử lý rồi Hoàn tác.
8. HV sang lộ trình mới: vi phạm cũ rời hồ sơ HV và hồ sơ lớp, chỉ thấy khi mở lộ trình cũ.
9. Chuyển ba HV một lượt: mỗi TVV một tin, GVCN lớp cũ và BPXL có chuông bàn giao.
10. BPXL mở việc xếp lịch: không thấy bậc, không thấy danh sách vi phạm.
11. Huỷ họp, thu hồi khi đã hẹn họp, Hoàn tác: tin không trùng, không sót.
12. Head sửa hạn báo cáo của một dòng nhiều lớp, Hoàn tác; GV và TVV không sửa được.
13. Nhãn "Hoàn thành / Chưa hoàn thành" ở mọi loại việc; "Chờ GVCN sửa" cùng một chữ ở mọi nơi.
14. GV bộ môn mở lần xử lý: đọc đủ, không nút sửa.

## PR
Một PR, tên `Đợt 2 · Panel lần xử lý, nhắc nhở sinh việc, nhãn trạng thái, chuông, hạn báo cáo`. Mô tả: bảng K19, thao tác TRƯỚC → SAU, "Tốc độ + compute" (số đo `/my-work`, hồ sơ HV, hồ sơ lớp, hàm đêm trước / sau), migrate (chạy hai lần trên bản chép), chú thích `ponytail:`, critique / audit / unslop, [XM], nhận xét người bấm thử, EXIT check. Một `khop-khac-dot-2.md` gộp. Ảnh cả màn 1440, thêm 1280 khi bảng nhiều cột, ở scratchpad, KHÔNG commit, KHÔNG đưa lên đâu (có tên HV thật). Không ghi công Claude trong commit / PR. Ghi "CHỜ CHỦ SP DUYỆT". Không merge, không deploy.

## Dừng và hỏi PTA
- **N309:** mọi câu hỏi gửi PTA Plan (`local_24830bb0-b72a-4cca-aa66-98414284d724`), kèm đề xuất, ở cuối báo cáo. Không hỏi thẳng chủ SP, không để câu hỏi / nút chọn ở phiên mình. Chủ SP lỡ trả lời ở phiên bạn thì chép nguyên văn vào báo cáo.
Luật đá nhau · mất thao tác cũ · cần migrate ngoài PR-90 · cần bố cục chưa có mockup (K10) · một bước quá 10 phút · RAM trống < 0,7 GB.
