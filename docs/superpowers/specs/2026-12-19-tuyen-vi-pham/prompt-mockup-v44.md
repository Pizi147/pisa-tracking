# Prompt mockup v44 (PR-C, D, E, F đợt Tuyến gọn + Vi phạm)

**Model:** Opus 5.5 · effort high. **Phương án B:** — (mockup cần Opus). Máy Phong, worktree riêng. Báo về session "PTA Plan".

---

Bạn dựng **mockup v44** của PISA Tracking cho 4 phần chủ SP yêu cầu 19/12 (N280 ③ ④). CHỈ mockup HTML trong `thiet-ke/v44/`, KHÔNG sửa code web / máy chủ. Trả lời tiếng Việt đơn giản. Không tự mở session con.

## Skill (K15)
Intent (UX + chiến lược, nhìn từ TỪNG VAI — K2, câu U `docs/pta/cau-hoi-logic.md`) TRƯỚC khi vẽ; impeccable cho hình ảnh (`layout`, `polish`, `clarify`, `harden`), `critique` + `audit` trước khi mở PR — mục tiêu critique ≥ 35/40, không P0 / P1. KHÔNG dùng frontend-ui-engineering, web-design-guidelines, webapp-testing, ui-ux-pro-max, claude-frontforge, frontend-design*, taste-skill. Không chạy impeccable `init` / `document` / `hooks on`.

## Đọc trước
1. `CLAUDE.md` (K1–K16 nhất là K4, K5, K6, K7, K8, K9, K10, K12, K14, K16), `docs/pta/so-tay.md` nhóm B + C.
2. Ở THƯ MỤC CHÍNH `D:\Github\Pisa-tracking` (bản chưa commit): `docs/superpowers/specs/2026-12-19-tuyen-vi-pham/ke-hoach.md` — đọc HẾT, nhất là mục 1 ③ ④, mục 2 ③ ④.1–④.4, mục 4 (câu trả lời chủ SP); `plan.md` `grep -n "^| N280 \|^| N279 \|^| N251 \|^| N238 \|^| N246 \|^| N158 \|^| N126 \|^| N63 " plan.md`.
3. Soát mọi luật N mới hơn mockup nền (`plan.md` 1.6 tới N280 + `DESIGN.md` "Luật V5", "Luật 21/10").
4. Code web làm NỀN đúng (chụp web main làm nền, chỉ vẽ phần đổi): `PanelBaoPhTvv.tsx` (`PhanMeeting`), `PanelViec.tsx` ~dòng 655, `XuLyDaXong.tsx`, `StudentYThucSection.tsx` (dòng 184, 274), `ClassYThucCard.tsx` dòng 483, `RecordViolationPanel`, `XacNhanXuLyPanel`, `XemXuLyPanel.tsx`, `panelYThuc.tsx`. Mẫu cấu trúc thư mục: `thiet-ke/v42/`, `thiet-ke/v43/`.

## Bốn phần cần vẽ (1440, tối, đủ trạng thái; không cần 375)
- **C — Panel việc con gọn (N280 ③):** "việc con nào ra việc con nấy, thông tin chung ở việc chính". Việc chính SOS + 3 việc con (TVV Trao đổi với PH · Meeting, BPXL xếp lịch họp, GĐCN / CX ghi kết quả họp) + việc con vi phạm (TVV). Trạng thái: mở / đã xong / người chỉ xem. Việc con: đầu "‹ Quay lại việc chính" (K8) · khối việc riêng (Hoàn thành · Phụ trách · Hạn · Theo dõi) · phần riêng của bước · thông tin bước khác cần để làm = MỘT dòng chỉ đọc · Tuyến · Bình luận · Nhật ký. Bỏ khỏi việc con: khối sửa của bước khác, Case & phương án, mô tả chung SOS. **Nút xong (chủ SP XM-3, nguyên văn):** "Chỉ cần có phần kết quả được ghi bên dưới và ô hoàn thành để bấm vào hoàn thành thôi, làm đồng bộ đi xem nào, giống base.vn nữa" → không nút "Đã báo PH" riêng (PR-75 đang làm phần này cho panel báo PH thường — vẽ khớp).
- **D — Vi phạm đang chờ + hồ sơ HV hai tab (N280 ④.1, ④.2):** hồ sơ HV tab Ý thức chia hai tab con đúng tên hồ sơ lớp: "Vi phạm / Nhắc nhở" (Cấp bậc · "+ Vi phạm / Nhắc nhở" · **Vi phạm đang chờ** · Lịch sử vi phạm, lọc Vi phạm / Nhắc nhở) · "Tình hình học tập" (Hỏi / Báo tình hình · tình hình đang mở · SOS / Phối hợp · lịch sử). Vi phạm đang chờ có: vi phạm chờ GVCN · đã ghi nhận / nhắc nhở / GVCN tự ghi chưa vào lần xử lý (≤ 30 ngày) · lần xử lý đang đi (chờ Head, chờ TVV báo PH, xin thu hồi). Vào Lịch sử khi TVV đã báo PH có kết quả (hoặc ca ④.1b) / quá 30 ngày. Vẽ cả tab "Vi phạm / Nhắc nhở" hồ sơ lớp (cùng luật). Trạng thái: có / không vi phạm đang chờ, vai GVCN / Head / TVV / người không xem Ý thức (N63 ⑤ — chỉ tab "Phối hợp SOS").
- **E — Một panel cho lần xử lý (N280 ④.4):** bấm dòng Lịch sử (hồ sơ HV / lớp, Đang theo dõi, chuông, Tuyến) → **panel việc Xử lý vi phạm** (khung `XuLyDaXong`, N238 / N251), không còn `XemXuLyPanel` riêng. Thao tác chỉ `XemXuLyPanel` có (Sửa vi phạm, Thu hồi… / Rút yêu cầu thu hồi, Rút đề xuất, Sửa mô tả, + Tệp / + Liên kết) chuyển vào panel việc theo quyền. **Bỏ** "Đã thực hiện" (ngày / người thực hiện) và nút "Chưa thực hiện"; lần cũ có dữ liệu đó → hiện ở Nhật ký. Trạng thái: đã xong / chờ Head / chờ TVV, mở từ hồ sơ HV.
- **F — GVCN "Lưu và xử lý" (N280 ④.3):** chỉ GVCN của HV, chỉ khi ghi **1 HV**, mục "Vi phạm" (không phải "Chỉ nhắc nhở"): chân panel ghi vi phạm "Lưu" · "Lưu và xử lý". Bấm → lưu (toast Hoàn tác, K5) → CÙNG panel đổi sang Xử lý vi phạm, cụm = vi phạm vừa ghi (tích sẵn) + vi phạm đang chờ. Không panel lồng panel, không đổi trang (K4). Vẽ: panel ghi (GVCN 1 HV / GVCN nhiều HV — không nút / GV khác — không nút) → panel xử lý sau khi bấm.

## Cách làm
- Lập bảng "ý trong ke-hoach.md → khung / thành phần trong mockup" TRƯỚC khi vẽ (`thiet-ke/v44/truy-vet.md`), có dòng BỎ / GIỮ và bảng thao tác TRƯỚC → SAU (K11, K12).
- Dữ liệu demo hợp lý theo luật, tên giả (không tên thật HV), mã tuần `W2 OCT`, ngày dd/mm/yy chỉ cho hạn / nhật ký (K7). Ít chữ, nhãn 1–3 từ, không chú thích tĩnh (K6). Phông Be Vietnam Pro, bảng màu giữ (K16). Cột cân, chip không tràn (K9).
- Mỗi phần một trang / tab trong `v44.html` có thanh chọn khung; mỗi khung ghi trạng thái + vai.
- Tự soi ảnh từng khung 1440 (chữ xuống dòng, lệch, thừa / thiếu theo từng vai) và sửa trước khi gửi.

## PR
Worktree `.claude/worktrees/<tên>` (K23), chỉ `git add thiet-ke/v44/...`. Ảnh chụp ở scratchpad, KHÔNG commit ảnh (K14). Tiêu đề "thiet-ke(v44): mockup Tuyến gọn + Vi phạm (N280 ③ ④) — CHỜ DUYỆT, không merge". Mô tả: model thật · bảng truy vết rút gọn · điểm critique + audit · [XM] cho chỗ chủ SP cần chọn (mỗi câu một khuyến nghị + lý do). KHÔNG merge, không deploy, không chạm DB thật, không đọc .env. Tệp tạm ở scratchpad.

Xong: nhắn session "PTA Plan": link PR + đường thư mục ảnh (mỗi khung một ảnh 1440).
