# Prompt PR-75 (PR-A đợt Tuyến gọn): Tuyến một chỗ + chỉ gộp cùng loại + chuông TVV việc mới + bỏ nút "Đã báo PH"

**Model:** Opus 5.5 · effort high. **Phương án B:** Sonnet 5.5 · high. Máy Phong, worktree riêng. Báo về session "PTA Plan".

---

Bạn làm **PR-75** của PISA Tracking. Trả lời tiếng Việt đơn giản. Skill: `karpathy-guidelines`, `ponytail` (full cho logic, `/ponytail lite` phần giao diện), impeccable `polish` / `harden` trong phạm vi PR, `critique` + `audit` trước khi mở PR (K15, K17). Không tự mở session con.

## Đọc trước
1. `CLAUDE.md` (K1–K30) — nhất là K4, K5, K8, K11, K13, K18, K19, K22, K23, K26.
2. Ở THƯ MỤC CHÍNH `D:\Github\Pisa-tracking` (bản chưa commit, worktree không có): `plan.md` dòng `grep -n "^| N280 \|^| N279 \|^| N223 \|^| N243 " plan.md`; `docs/superpowers/specs/2026-12-19-tuyen-vi-pham/ke-hoach.md` mục 1 ① ②, mục 2 ① ②, mục 4 (câu trả lời chủ SP).
3. Code: `server/src/yThuc/baoPhTvv.ts` (`gomBaoPhTheoEm` ~dòng 936, `nguonNgan`, `MOI_SQL`, `xemViecBaoPh`, chỗ sinh dòng `viec_bao_ph`), `shared/domain/baoPhTvv.ts`, `web/src/modules/congViec/PanelBaoPhTvv.tsx` (`KhoiNoiDung` dòng 91, Kết quả dòng 488), `web/src/modules/congViec/KhoiEmBaoPh.tsx` (dòng 167–176, 262), chỗ danh sách gom `gopNguon`.

## Chủ SP chốt (19/12, N280 + N279 ①)
1. **Tuyến một chỗ:** mọi panel Trao đổi với PH (một HV, nhiều HV / lô, đã xong) chỉ MỘT nút "Tuyến ›", góc phải đầu thẻ nội dung, cạnh Hạn. Thẻ lô bỏ "Tuyến ›" ở hàng cuối (`KhoiEmBaoPh.tsx:262`), giữ "Đề nghị bỏ…". Bản hẹp `nd-lk-hep` giữ một chỗ tương ứng.
2. **Chỉ gộp khi cùng MỘT LOẠI việc và cùng người phụ trách** (nguyên văn XM-2: "Chỉ gộp khi cùng một loại việc và cùng người phụ trách làm thôi"). Gộp vốn LÚC ĐỌC → đổi khoá gộp thành (HV, người giữ, loại). Loại (PTA chốt theo tên nguồn N223 ⑧): Vi phạm · Hỏi / Tình hình học tập · Phối hợp SOS · Meeting CX/GĐCN · Kết quả Test (MT / Progress / Final là MỘT loại) · Chuyển lớp. Hạn = sớm nhất trong loại; nội dung mới cùng loại khi việc còn mở → cộng vào, không chuông (giữ N223 phần còn lại). Áp ở: `/my-work` (dòng), panel mở bằng `?viec=` (chỉ nội dung cùng loại), dòng nhóm nhiều HV ở danh sách (mỗi dòng một loại — dòng "CP FT 139 · 2 HV · MT5 · Phối hợp SOS" là sai), Hoàn thành / Hoàn tác cả lô chỉ trong loại.
   - Việc đã gộp nhiều loại đang mở: **tách ngay** (XM-1) — vì gộp lúc đọc nên tự tách, KHÔNG migrate. Kiểm trên bản chép rằng việc cũ mở ra đúng từng loại, không mất nội dung / kết quả nháp.
3. **Chuông TVV việc mới (N279 ①):** nội dung báo PH tạo ra một việc MỚI (chưa có việc mở cùng loại của HV đó cho người giữ đó) → người giữ nhận MỘT tin chuông "Cần làm". Cộng vào việc cùng loại đang mở → không tin. Một sự việc một tin (khoá dedup), người tự gây không nhận tin của chính mình.
4. **Bỏ nút trùng (XM-3, nguyên văn):** "Chỉ cần có phần kết quả được ghi bên dưới và ô hoàn thành để bấm vào hoàn thành thôi, làm đồng bộ đi xem nào, giống base.vn nữa". → panel một HV: bỏ ô chọn "Kết quả · Đã báo PH" (`PanelBaoPhTvv.tsx:488`), xong = ô Hoàn thành như mọi việc khác; ô Nội dung (kết quả gọi PH) giữ, đặt dưới. Điều kiện bắt buộc trước khi Hoàn thành (có nội dung…) giữ nguyên, chặn thì báo đúng ô. Lô: dấu ○ / ✓ từng HV đang là "ô hoàn thành của từng HV" — giữ hành vi, đổi chữ "Xong · đã báo PH" → theo chữ Hoàn thành chung; nếu thấy chỗ nào hiểu hai cách → ghi [XM] trong mô tả PR, không tự bỏ thao tác (K11). Việc Meeting của TVV: cũng chỉ ô Hoàn thành (phần bố cục khác của panel Meeting để PR-C sau mockup, KHÔNG làm ở đây).

## Không làm
Panel việc con gọn (PR-C), Vi phạm đang chờ / hồ sơ HV (PR-D…F), người theo dõi / chuông Head (PR-76 đang chạy song song, đụng `baoPhTvv.ts` chỗ người theo dõi mặc định — bạn KHÔNG sửa người theo dõi). Không thêm bảng / cột.

## Kiểm
- **K22:** chép `D:\Github\pisa-mig\mig.sqlite` ra scratchpad, chạy trên bản chép, `VAO_NHANH=1`. Bản gốc chỉ đọc. Không DB thật.
- Phép kiểm (fail trước / pass sau): gộp khác loại → 2 dòng; cùng loại → 1 dòng, hạn sớm nhất; dòng nhóm lô chỉ một loại; `?viec=` id của loại A không kéo nội dung loại B; chuông chỉ khi việc mới; Hoàn thành lô chỉ trong loại; ô Kết quả cũ không còn mà Hoàn thành vẫn ghi đúng lần báo (`viec_bao_ph_lan`) + Hoàn tác.
- **K13 mức ① ĐỦ:** tự bấm từng loại việc báo PH theo từng vai (TVV, Lead TVV, QL / Head làm thay, QT, người chỉ xem) ở Công việc, chuông, hồ sơ HV; rồi skill `nguoi-dung-bam-thu` (agent Opus) TRƯỚC check. Ảnh CẢ MÀN 1440 + 1280 trước / sau ở scratchpad (K14), không commit ảnh.
- **K18 Tốc độ + compute:** đo `/my-work` TVV (số câu, ms) trước / sau; khoá gộp thêm một trường, không thêm câu; chuông không thêm câu mỗi lần đọc. Đường đổi có trần ở `server/src/tests/tocDoDuong.ts`.
- `npm run check` đầy đủ sau khi gộp origin/main mới nhất; chỉ báo đạt khi EXIT 0 + mọi bước kiem-* (K20). Timeout mỗi bước ≤ 5 phút, quá 10 phút thì dừng + báo. RAM: Rà H có thể đang chạy — một check một lúc.

## PR
Nhánh tự đặt trong `.claude/worktrees/<tên>` (K23), chỉ `git add <tệp>`, soi `--numstat`. Tiêu đề "PR-75 · Tuyến một chỗ + chỉ gộp cùng loại + chuông TVV việc mới (N280 ① ②, N279 ①)". Mô tả: model thật · bảng K19 `mã câu | trả lời | phép kiểm` (`docs/pta/cau-hoi-logic.md`, câu [M] có phép kiểm, [B] có ảnh / log bấm) · bảng thao tác TRƯỚC → SAU · dòng "Tốc độ + compute" kèm số đo · EXIT check · chú thích `ponytail:` + `/ponytail-review` · tóm tắt critique / audit · [XM] nếu có · Cần thiết / Nâng cấp / Ngoài luồng từ agent bấm thử. KHÔNG merge, không deploy, không chạm DB thật, không đọc .env, không ghi tên thật HV. Tệp tạm ở scratchpad.

Xong: nhắn session "PTA Plan" một dòng: link PR + đường thư mục ảnh.
