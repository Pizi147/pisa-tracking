# Prompt PR-77: Báo cáo PH — hạn không đỏ khi cả lớp đủ + Head / GĐCN / Admin sửa hạn đợt tuần / tháng (N281)

**Model:** Opus 5.5 · effort high. **Phương án B:** Sonnet 5.5 · high. Máy Phong, worktree riêng. Báo về session "PTA Plan".

---

Bạn làm **PR-77** của PISA Tracking. Trả lời tiếng Việt đơn giản. Skill: `karpathy-guidelines`, `ponytail` (full; `/ponytail lite` phần giao diện), impeccable `polish` / `harden`, `critique` + `audit` trước khi mở PR (K15, K17). Không tự mở session con.

## Đọc trước
1. `CLAUDE.md` (K1–K30) — nhất là K4, K5, K7, K13, K18, K19, K22, K23.
2. Ở THƯ MỤC CHÍNH `D:\Github\Pisa-tracking` (bản chưa commit): `plan.md` `grep -n "^| N281 \|^| N234 \|^| N231 " plan.md`.
3. Code: `web/src/modules/classes/TabBaoCaoPh.tsx` (~dòng 262–270: `ChipHan` đầu tab, `Sửa đợt` chỉ cho đợt thêm), `HopDotBaoCaoPh.tsx`, `web/src/ui/Nhan.tsx` (`ChipHan`, `HanViecXong`), `server/src/classes/baoCaoPh.ts` (`VAI_QUYET_DOT` dòng 27, `quyenBc`, `docTuyChinhDot` / `tinhTuyChinhDot`, `dotCuaLop`), `server/src/migrate/prBaoCaoPhDot.ts` (bảng `bao_cao_ph_dot`: CHECK loai bo / them, UNIQUE lớp + mã), chỗ sinh việc Báo cáo PH của GV + việc theo dõi của Admin (N234 ④) ở `/my-work`.

## Chủ SP 19/12 (nguyên văn)
"chỗ này xong hết rồi tại sao cứ để nó ghi quá hạn như thế này? Thêm nữa, hãy cho Head/ GĐCN/ Admin được phép chỉnh hạn của báo cáo tuần/ tháng nhé" — ảnh: lớp FT, đợt Tháng 11, "Cả lớp đủ 7 / 7", mọi ô ✓, đầu tab vẫn "⚠ 30/11/26" đỏ.

## Cần làm
1. **Hạn không đỏ khi cả lớp đủ:** đầu tab, cả lớp đủ (`soDu === em.length`, em > 0) → hạn như việc đã xong (bọc `HanViecXong`, xám, không ⚠). Soát mọi chỗ khác hiện hạn đợt này (Công việc GV / Admin, Phân tích, chuông nhắc mỗi ngày của Admin N234 ④): lớp đã đủ thì không tính quá hạn. Sửa ở chỗ dùng chung nếu có (gốc, không vá từng nơi).
2. **Sửa hạn đợt tuần / tháng (và đợt máy tự tính khác):** quyền = Head (`manager`), GĐCN (`branch_director`), Admin (`office_admin`), QT (`system_admin`) trong phạm vi chi nhánh lớp — kiểm ở MÁY CHỦ; GV / TVV 403. Lưu ý `VAI_QUYET_DOT` hiện chưa có GĐCN: chỉ thêm GĐCN cho quyền sửa hạn; nếu thấy GĐCN nên có luôn quyền bỏ / thêm đợt (N75: GĐCN quyền như Head) → ghi [XM], không tự mở rộng.
   - Chỗ sửa (PTA chốt, K4): theo LỚP, bấm ngay chữ hạn đầu tab → `ONgay` (gõ được + nút lịch, K7) trong hộp nhỏ ngay dưới, lưu ngay, "✓ Đã lưu · Hoàn tác" tại ô (K5), sửa lại được; có nhật ký (ai, hạn cũ → mới). Người không có quyền: chữ hạn tĩnh như nay. Đợt "+ Đợt báo cáo" giữ "Sửa đợt" như cũ.
   - Hạn mới áp cho: đầu tab, việc Báo cáo PH của GV lớp đó (Công việc, quá hạn, Phân tích GV), việc theo dõi của Admin (hạn = hạn GV + 2 ngày, N234 ④), chuông. Không đổi ngày mở đợt.
   - Lưu: bảng `bao_cao_ph_dot` không chứa được (CHECK + UNIQUE) → chọn cách ít đổi nhất (vd bảng nhỏ mới (lớp, mã đợt, hạn, người, lúc, xoá_lúc)), migrate CHỈ THÊM, chạy lặp không làm gì, khớp `schema.sql`. Đọc trong cùng câu / bộ nhớ sẵn có của `docTuyChinhDot` (không N+1, không thêm câu mỗi lớp).

## Kiểm
- **K22:** chép `D:\Github\pisa-mig\mig.sqlite` ra scratchpad, chạy migrate + bấm trên bản chép, `VAO_NHANH=1`; bản gốc chỉ đọc; không DB thật.
- Phép kiểm (fail trước / pass sau): cả lớp đủ → không quá hạn (đầu tab + `/my-work` GV / Admin); quyền sửa hạn 4 vai được / GV, TVV 403 / khác chi nhánh 403; sửa hạn → việc GV + Admin đổi hạn đúng (+2 ngày); Hoàn tác về hạn cũ; migrate chạy hai lần không lỗi.
- **K13 mức ① ĐỦ** (đụng hạn việc ở Công việc + quyền): tự bấm theo Head, GĐCN, Admin, QT, GV, TVV; rồi skill `nguoi-dung-bam-thu` (agent Opus) TRƯỚC check. Ảnh CẢ MÀN 1440 + 1280 trước / sau ở scratchpad (K14).
- **K18 Tốc độ + compute:** không thêm câu mỗi lớp; ghi số câu `/my-work` GV + Admin và tab Báo cáo PH trước / sau; đường mới có trần ở `server/src/tests/tocDoDuong.ts`.
- `npm run check` đầy đủ sau khi gộp origin/main; đạt = EXIT 0 + mọi bước kiem-* (K20). Timeout mỗi bước ≤ 5 phút, quá 10 phút dừng + báo. Ban ngày một check một lúc — PR-75, PR-76, Rà H có thể đang chạy: chờ lượt.

## PR
Worktree `.claude/worktrees/<tên>` (K23), chỉ `git add <tệp>`, soi `--numstat`. Tiêu đề "PR-77 · Báo cáo PH: hạn không đỏ khi cả lớp đủ + Head / GĐCN / Admin sửa hạn đợt (N281)". Mô tả: model thật · bảng K19 `mã câu | trả lời | phép kiểm` · bảng thao tác TRƯỚC → SAU · "Tốc độ + compute" + số đo · ghi rõ có migrate (chỉ thêm) · EXIT check · `ponytail:` + `/ponytail-review` · critique / audit · [XM] nếu có · Cần thiết / Nâng cấp / Ngoài luồng từ agent. KHÔNG merge, không deploy, không áp migrate lên DB thật, không đọc .env, không ghi tên thật HV. Tệp tạm ở scratchpad.

Xong: nhắn session "PTA Plan" một dòng: link PR + đường thư mục ảnh.
