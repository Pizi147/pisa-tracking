# Prompt PR-76 (PR-B đợt Tuyến gọn): 6 ý "Cần thiết" PR-70 đã chốt (N279 ②–⑦)

**Model:** Opus 5.5 · effort high. **Phương án B:** Sonnet 5.5 · high. Máy Phong, worktree riêng. Báo về session "PTA Plan".

---

Bạn làm **PR-76** của PISA Tracking. Trả lời tiếng Việt đơn giản. Skill: `karpathy-guidelines`, `ponytail` (full; `/ponytail lite` phần giao diện), impeccable `polish` / `harden` trong phạm vi PR, `critique` + `audit` trước khi mở PR (K15, K17). Không tự mở session con.

## Đọc trước
1. `CLAUDE.md` (K1–K30) — nhất là K5, K13, K18, K19, K22, K23.
2. Ở THƯ MỤC CHÍNH `D:\Github\Pisa-tracking` (bản chưa commit): `plan.md` dòng `grep -n "^| N279 \|^| N278 \|^| N72 \|^| N197 " plan.md`; `docs/superpowers/specs/2026-12-19-ra-h/chu-sp-chot-19-12.md`; mô tả PR-70 `gh pr view 3212` mục "Cần thiết" + "Ngoài luồng" ý 2, 3.
3. Code gợi ý (tự lần thêm): `server/src/duyet/yeuCau.ts` (~dòng 165 tự chốt / tin kết quả, ~dòng 885–905 Hoàn tác "huỷ quyết định"), `server/src/duyet/loaiYeuCau.ts`, `server/src/yThuc/baoPhTvv.ts` (`nhanMacDinhBaoPh` — người theo dõi mặc định việc báo PH), `server/src/worklist/giaoViec.ts`, `web/src/modules/duyet/DemNguocYThuc.tsx` + `HopChoDuyet.tsx` (thẻ "Xử lý Ý thức"), panel việc GVCN Xử lý vi phạm, Đang theo dõi.

## Chủ SP chốt 19/12 (N279) — làm ②–⑦ (① chuông TVV việc báo PH mới thuộc PR-75)
- **②** Đề xuất xử lý chờ duyệt → Head nhận MỘT tin chuông; thẻ Tổng quan "Xử lý Ý thức" đổi đúng tên mục ở Công việc (tra tên trên web, một khái niệm một tên — K6).
- **③** Người theo dõi mặc định việc Trao đổi với PH = **Head + GĐCN + tất cả GV của HV + TVV phụ trách**; **không BPXL** (BPXL chỉ theo dõi việc ảnh hưởng xếp lịch: HV mới vào lớp, chuyển lớp…); **CX theo dõi khi là Meeting**. Người tự thêm / được tag giữ (N197). Việc đang mở: tính lúc đọc nếu được, nếu đang lưu cứng thì dọn một lần có Hoàn tác / ghi nhật ký, thử trên bản chép.
- **④** Mỗi sự việc một tin: tự chốt (`laTuDuyet`) không gửi 2 tin; Head duyệt rồi Hoàn tác ngay → gỡ / đổi khoá tin cũ, KHÔNG gửi thêm tin "Head huỷ quyết định" (= Ngoài luồng PR-70 ý 2, 3).
- **⑤** Lý do Head từ chối hiện ngay trong panel việc của GVCN (chỗ GVCN sửa và gửi lại), không phải mở chỗ khác.
- **⑥** Việc TVV bị trả lại cho GVCN sửa → hiện ở **Đang theo dõi** của TVV ("Đang ở GVCN sửa · tên", theo N72); GVCN gửi lại → về việc cần làm của TVV. Không biến mất khỏi mọi danh sách.
- **⑦** "Huỷ quyết định" có Hoàn tác (toast, K5) — Hoàn tác đưa về đúng trạng thái trước, tin chuông theo ④.

## Song song
PR-75 (chạy cùng lúc) sửa `baoPhTvv.ts` phần gộp theo loại + chuông việc mới + panel báo PH. Bạn chỉ đụng phần người theo dõi của tệp đó. Trước check: `git fetch` + gộp origin/main mới nhất; PR-75 merge trước thì gỡ xung đột theo bản đã merge.

## Kiểm
- **K22:** chép `D:\Github\pisa-mig\mig.sqlite` ra scratchpad, chạy trên bản chép, `VAO_NHANH=1`; bản gốc chỉ đọc; không DB thật.
- Phép kiểm (fail trước / pass sau) cho từng ý ②–⑦: số tin chuông đúng người, đúng 1 tin / sự việc, tự chốt 1 tin, duyệt → Hoàn tác không thêm tin; danh sách người theo dõi (có / không BPXL, CX khi Meeting); lý do từ chối trả về trong dữ liệu panel GVCN; việc chờ GVCN sửa có trong Đang theo dõi TVV; Hoàn tác Huỷ quyết định khôi phục đúng.
- **K13 mức ① ĐỦ:** tự bấm theo vai GVCN, Head, TVV, GĐCN, GV bộ môn, CX, BPXL (không thấy), QT — vi phạm cần / không cần duyệt, từ chối → sửa → gửi lại, duyệt → Hoàn tác, Huỷ quyết định → Hoàn tác; rồi skill `nguoi-dung-bam-thu` (agent Opus) TRƯỚC check. Ảnh CẢ MÀN 1440 + 1280 ở scratchpad (K14).
- **K18 Tốc độ + compute:** chuông không thêm câu mỗi lần đọc; người theo dõi lọc ở máy chủ trong câu sẵn có; ghi số câu `/my-work` TVV + Head trước / sau.
- `npm run check` đầy đủ sau khi gộp origin/main; đạt = EXIT 0 + mọi bước kiem-* (K20). Timeout mỗi bước ≤ 5 phút, quá 10 phút dừng + báo. Một check một lúc (Rà H / PR-75 có thể đang chạy — chờ lượt).

## PR
Worktree `.claude/worktrees/<tên>` (K23), chỉ `git add <tệp>`, soi `--numstat`. Tiêu đề "PR-76 · chuông Head, người theo dõi báo PH, một tin một sự việc, lý do từ chối, chờ GVCN sửa, Hoàn tác Huỷ quyết định (N279 ②–⑦)". Mô tả: model thật · bảng K19 `mã câu | trả lời | phép kiểm` · dòng "Tốc độ + compute" + số đo · EXIT check · chú thích `ponytail:` + `/ponytail-review` · critique / audit · [XM] nếu luật chưa rõ (không tự quyết) · Cần thiết / Nâng cấp / Ngoài luồng từ agent. KHÔNG merge, không deploy, không chạm DB thật, không đọc .env, không ghi tên thật HV. Tệp tạm ở scratchpad.

Xong: nhắn session "PTA Plan" một dòng: link PR + đường thư mục ảnh.
