# Prompt PR-78: vi phạm có Meeting sinh việc Meeting (N282)

**Model:** Opus 5.5 · effort high. **Phương án B:** — (sinh việc + migrate + tuyến, cần Opus). Máy Phong, worktree riêng. Báo về session "PTA Plan".

---

Bạn làm **PR-78** của PISA Tracking. Trả lời tiếng Việt đơn giản. Skill: `karpathy-guidelines`, `ponytail` (full), impeccable `harden` nếu đụng giao diện, `critique` + `audit` trước khi mở PR (K15, K17). Không tự mở session con.

## Đọc trước
1. `CLAUDE.md` (K1–K30) — nhất là K1, K5, K8, K13, K18, K19, K22, K23.
2. Ở THƯ MỤC CHÍNH `D:\Github\Pisa-tracking` (bản chưa commit): `plan.md` `grep -n "^| N282 \|^| N58 \|^| N67 \|^| N74 \|^| N91 \|^| N278 \|^| N279 \|^| N280 " plan.md`.
3. Code: `server/src/yThuc/xuLy.ts` (`BAC_BAO_QL` dòng 202, đoạn ~1778–1810 tin CX Meeting + sinh việc sau duyệt / tự chốt), `server/src/duyet/loaiYeuCau.ts` ~637, bảng `meeting_phan` (gắn `phoi_hop_id`) + nơi SOS sinh Meeting (tìm `meeting_phan`, `cx_meeting_student` / `cx_meeting_family`, `laMeetingCx`, `hanPhanMeeting` ở `shared/domain/sos.ts` + `server/src/yThuc/`), `server/src/yThuc/tuyen.ts` (bước `meeting` của tuyến), `web/src/modules/congViec/PanelMeeting.tsx`, `shared/domain/yThuc.ts` (`THANG`, `report_4_meeting`).

## Chủ SP 19/12
Ảnh: một HV CP FT 142, vi phạm xử lý bậc RP4+M (Report 4 + Meeting CX/GĐCN); tuyến chỉ "GV ghi 1 vi phạm · GVCN xử lý · TVV trao đổi với PH", Xong 3/3. Nguyên văn: "Việc RP4 cần phải có meeting PH với CX/GĐCN đã có chưa? tự động add cv cho BPXL với lại GĐCN/CX ấy?"
PTA kiểm: chưa có. `meeting_phan` chỉ gắn SOS; bậc `report_4_meeting` không sinh gì; Ngoài thang `meeting_cx` chỉ gửi CX tin "Để biết".

## Cần làm
1. Lần xử lý có Meeting (bậc `report_4_meeting`, Ngoài thang `meeting_cx`), khi chốt (không cần duyệt) hoặc Head duyệt xong: sinh **Xếp lịch họp** (BPXL, người nhận `nguoiNhanTuDong` N74) + **Kết quả meeting** (GĐCN / CX theo đúng cách Meeting SOS chọn người; TVV nhập hộ được) — DÙNG LẠI đúng cơ chế Meeting của SOS (bảng, panel, hạn, chuông, Xếp lịch tự xong khi Kết quả xong N67, ba phần độc lập N58). Gắn với lần xử lý: thêm cột liên kết (vd `xu_ly_id` / `measure_id`) vào `meeting_phan`, migrate CHỈ THÊM, chạy lặp không làm gì, khớp `schema.sql`.
2. Tuyến vi phạm hiện thêm các bước Meeting (bấm bước mở panel việc con đó, N126 ①); "Xong n/N" đếm đúng.
3. Lần xử lý "xong" (để vào Lịch sử — N280 ④.1b) chỉ khi cả báo PH + Meeting xong. Thu hồi / Hoàn tác duyệt / Huỷ quyết định / Rút → việc Meeting chưa làm bị huỷ có ghi lý do, Hoàn tác thì trở lại (K5).
4. CX theo dõi lần xử lý có Meeting (N279 ③). Tin "Để biết" CX cũ: thay bằng việc thật, không gửi đôi (một sự việc một tin).
5. Lần xử lý có Meeting đã xong TRƯỚC PR này (dữ liệu cũ): KHÔNG tự sinh bù. Ghi số lần như vậy trên bản chép vào mô tả PR để PTA hỏi chủ SP.

## Song song
PR-76 (chuông Head, người theo dõi, Hoàn tác Huỷ quyết định) có thể đụng `xuLy.ts` / `yeuCau.ts`; PR-75 đụng `baoPhTvv.ts`; PR-79 đụng `MucViecCon.tsx` + quyền việc con. Chỉ sửa phần của bạn; trước check `git fetch` + gộp origin/main, ai merge trước thì gỡ xung đột theo bản đã merge.

## Kiểm
- **K22:** chép `D:\Github\pisa-mig\mig.sqlite` ra scratchpad, migrate + bấm trên bản chép, `VAO_NHANH=1`; bản gốc chỉ đọc; không DB thật.
- Phép kiểm (fail trước / pass sau): RP4+M chốt / duyệt → 2 việc Meeting đúng người; bậc không Meeting → không sinh; Thu hồi / Hoàn tác → huỷ / trở lại; Kết quả xong → Xếp lịch tự xong; lần xử lý chỉ "xong" khi đủ; tuyến có bước Meeting; migrate chạy hai lần không lỗi.
- **K13 mức ① ĐỦ:** tự bấm theo GVCN, Head, TVV, BPXL, GĐCN, CX, QT, người chỉ xem — RP4+M cần / không cần duyệt, từ chối, Thu hồi, Hoàn tác; rồi skill `nguoi-dung-bam-thu` (agent Opus) TRƯỚC check. Ảnh CẢ MÀN 1440 + 1280 ở scratchpad (K14).
- **K18 Tốc độ + compute:** sinh việc trong cùng giao dịch, không thêm câu mỗi lần đọc `/my-work`; số câu `/my-work` BPXL + CX trước / sau; trần ở `server/src/tests/tocDoDuong.ts`.
- `npm run check` đầy đủ sau khi gộp origin/main; đạt = EXIT 0 + mọi bước kiem-* (K20). Timeout mỗi bước ≤ 5 phút, quá 10 phút dừng + báo. Ban ngày một check một lúc — nhiều session đang chạy: chờ lượt.

## PR
Worktree `.claude/worktrees/<tên>` (K23), chỉ `git add <tệp>`, soi `--numstat`. Tiêu đề "PR-78 · vi phạm có Meeting sinh Xếp lịch họp + Kết quả meeting (N282)". Mô tả: model thật · bảng K19 · "Tốc độ + compute" + số đo · ghi rõ migrate (chỉ thêm) · số lần Meeting cũ không sinh bù · EXIT check · `ponytail:` + `/ponytail-review` · [XM] nếu luật chưa rõ · Cần thiết / Nâng cấp / Ngoài luồng từ agent. KHÔNG merge, không deploy, không áp migrate lên DB thật, không đọc .env, không ghi tên thật HV. Tệp tạm ở scratchpad.

Xong: nhắn session "PTA Plan" một dòng: link PR + đường thư mục ảnh.
