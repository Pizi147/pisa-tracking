# Kế hoạch code Đợt 4 · Chuyển lớp, lộ trình, hướng dẫn nút "?" (N315 + N317 ④ ⑥ + hướng dẫn ③ ⑤)

> **Cho session code:** làm theo từng việc bằng skill `executing-plans` (làm tại chỗ) hoặc `subagent-driven-development`. Ô `- [ ]` để đánh dấu.

**Mục tiêu:** chuyển lớp giữa khoá không để lại Test của lớp cũ; chuyển FT → lớp thường không để lại việc SOS của FT ở TVV; lộ trình đã kết thúc sửa lại được nhãn; nút "?" của TVV và Admin trả lời đúng những gì người dùng thật đã hỏi.

**Cách làm:** sửa ở đúng hàm chung của chuyển lớp (`apDungMotDong`) và đổi lộ trình (`doiLoTrinh`), dùng lại hàm sẵn có (`classProgressMany`, `huyLuotChuaDiem`, `dongPhoiHopLoTrinh`, `GhiDao`). Hai migrate dọn dữ liệu cũ, thử trên bản chép. Hướng dẫn chỉ sửa nội dung `shared/huongDan/`.

**Công nghệ:** TypeScript, React, libsql. Không thêm gói.

**Model:** Opus 5.5 · high. **Phương án B:** Sonnet 5.5 · high. Skill: `karpathy-guidelines`, `ponytail` (full cho máy chủ, lite cho giao diện), `impeccable` (polish, critique cho ô lộ trình), `unslop` (polish, chỉ đề xuất), `nguoi-dung-bam-thu` cuối đợt.

**Nguồn:** luật N315, N317, N319 (`grep -nE "^\| N31[579] " plan.md` ở `D:\Github\Pisa-tracking`); luật liên quan N71, N182, N215, Q-RL3, LO-TRINH-THEO-HV, PR-81. Kế hoạch này nằm ở thư mục chính (chưa commit): đọc bằng đường tuyệt đối.

## Ràng buộc chung
- Một đợt, một nhánh, một PR. Nền `origin/main` mới nhất. Worktree riêng trong `.claude/worktrees/`.
- **Trùng tệp với N313 (session `n313-n314` đang code):** `server/src/yThuc/baoPhTvv.ts`. Đợt này chỉ đổi đúng chỗ mã lớp (Việc 2, bước cuối). N313 merge trước thì rebase; mình xong trước thì ghi rõ trong PR để PTA xếp thứ tự merge.
- **Tránh** các tệp Đợt 3 sẽ sửa: `xuLy.ts`, `giaoViec.ts`, `transition.ts`, `mywork.ts`, `KhoiCasePa`, `phoiHop*`. Cần đụng thì dừng, hỏi PTA.
- Không thêm điều kiện chặn mới, không thêm quyền mới, không thêm đường API mới (dùng lại `POST /cycles/:id/lo-trinh` và `/hoan-tac`).
- Mọi thay đổi dữ liệu có Hoàn tác (K5): chuyển lớp đã có `hoanTacChuyenNgay.ts` chụp `assessment_attempts`, `attempt_skills`, `attempt_schedule_history`, `sos_coordination_actions`, `journey_events` → kiểm lại là đủ, không viết đường Hoàn tác mới.
- Migrate: thử trên bản chép `D:\Github\pisa-mig\mig.sqlite` (chép ra scratchpad trước, bản gốc chỉ đọc, K22). Không ghi DB thật, không đọc `.env`. Không ghi tên thật HV vào tệp, PR, log commit.
- "HV", không "em" trong chữ mới. Nhãn mới có bản tiếng Anh trong `shared/i18n/en/`.
- Số dòng dưới đây lấy ở `a73f8c9fa`; lệch thì tìm theo tên hàm.
- Chạy một tệp phép kiểm: `npm run build:server` rồi `PISA_CHI_TEP=<tên> PISA_SO_NHOM=1 node dist-server/server/src/tests/run.js`.

## Bản đồ tệp
| Tệp | Việc |
|---|---|
| `server/src/classes/luatLoTrinh.ts` (`apDungMotDong` :388, nhánh `giu` ~:490, nhánh `dong-mo` ~:466) | 1, 2 |
| `server/src/normal/regular.ts` (gần `taoBaiThuongMacDinh` :478) | 1 (hàm mới) |
| `server/src/fasttrack/doiLoTrinh.ts` (`kiemLoTrinhMoi` :47, `doiLoTrinh` ~:140) | 3 |
| `server/src/loTrinh/tongKet.ts` (`cacLoTrinh` :86) | 3 (cờ `suaLt`) |
| `web/src/modules/students/CacLoTrinh.tsx` | 3 (ô chọn tại chỗ) |
| `server/src/yThuc/baoPhTvv.ts` (`viecBaoPhCuaToi` ~:1171) | 2 (mã lớp) |
| `server/src/migrate/prN315.ts`, `prN317.ts` (mẫu `prN182.ts`) + nơi đăng ký migrate | 1, 2 |
| `shared/huongDan/tvv.ts`, `admin.ts`, `index.ts` (`CO_GI_MOI`), `kieu.ts` (`PHIEN_BAN_HD`) | 4 |
| Phép kiểm mới `server/src/tests/prDot4.tests.ts` | 1–3 |

---

### Việc 1 · N315: chuyển lớp thường giữa khoá, Test theo lớp mới

**Gốc lỗi:** nhánh `luat.khoa === 'giu'` chỉ đổi `class_id` của lượt `planned` "đi theo em", giữ nguyên `planned_period_id` (tuần của lớp cũ). Lớp mới có mốc Progress / Final khác, hoặc đã qua mốc, nhưng lượt vẫn mang tuần cũ.

**Luật (N315):** lượt Progress / Final CHƯA có điểm nào theo lớp mới (lớp, tuần mốc, GV chấm của lớp mới). Lớp mới đã qua mốc (tuần mốc kết thúc trước ngày chuyển) hoặc không có mốc đó → huỷ lượt. Lượt đã có điểm (dù một môn) giữ như cũ (N71: còn ô chờ từ tuần trước ở lại lớp cũ; bài tuần này đang dở đi theo em, giữ tuần). **Không có ngoại lệ "xếp tay"** (PTA chốt 21/12 khuya theo [XM] của session: `plan_source = 'manual'` có ở mọi đường — vắng "-", Xóa lịch, Huỷ điểm, Head xếp — nên không tách được, giữ ngoại lệ thì ca chủ SP báo không sửa được). Môn đã "Huỷ điểm" giữ trạng thái huỷ.

- [ ] **Tra dữ liệu trước (bản chép):** tìm HV chuyển BE 73 → BE 75 (theo mã lớp, không ghi tên). Xem lượt Final "W3 DEC W4 DEC" và dòng "Progress Test · Chưa có tuần" đến từ đâu. "Chưa có tuần" có cùng gốc không; khác gốc thì ghi vào báo cáo, sửa nếu nằm trong cùng hàm, không thì [XM] cho PTA.
- [ ] Phép kiểm trước (đỏ): `prDot4` · "chuyển lớp thường giữa khoá": lớp A mốc Final W3 DEC, lớp B (cùng chương trình) mốc Final W1 JAN, HV chuyển "Ngay hôm nay" giữa khoá → lượt Final chưa điểm có `class_id = B`, tuần = W1 JAN, có dòng `attempt_schedule_history` + Hành trình. Ca 2: lớp B đã qua mốc Progress → lượt Progress chưa điểm `cancelled`. Ca 3: lượt Progress có điểm L → giữ tuần. Ca 4: lượt có môn đã "Huỷ điểm", chưa điểm nào → vẫn dời, môn huỷ giữ huỷ. Ca 5: chuyển rồi Hoàn tác → so cả DB như phép kiểm sẵn có của `hoanTacChuyenNgay`. Ca 6: lệnh "Từ tuần …" thi hành tuần sau → cùng kết quả như ca 1.
- [ ] Hàm mới trong `server/src/normal/regular.ts`: `theoLopMoiKhiChuyen(ids: readonly number[], toClassId: number, ngay: string, actorUserId: number | null): { doi: number[]; huy: number[] }`. Chạy TRONG tx của nơi gọi, không kiểm quyền (việc hệ thống, như `taoBaiThuongMacDinh`). Lọc: lượt `kind IN ('progress','final')`, không có điểm nào (`CO_DIEM_SQL` / dòng `attempt_skills` có điểm). Lớp đích không phải lớp thường (`scoringMode !== 'ratio'`) → trả rỗng. Mốc lấy `classProgressMany([toClassId])` (một câu). Dời: `planned_period_id` + kỳ của từng môn trong `attempt_skills` về tuần mốc (`ensurePeriods`), `logSchedule(..., 'moved')`, Hành trình "{Progress/Final} theo lớp {mã} · {mã tuần}". Huỷ: dùng lại `huyLuotChuaDiem` (`fasttrack/mt0.ts`) với lý do chuyển lớp, đúng như các chỗ huỷ khác. Câu SQL theo lô (`theoLo`), không theo số HV.
- [ ] Gọi trong nhánh `giu` của `apDungMotDong`, sau `UPDATE ... SET class_id` và TRƯỚC `capNhatConOCho(diTheo)`: `theoLopMoiKhiChuyen(diTheo, d.toClassId, d.ngay, p.userId)`. Grep mọi nơi khác đổi `class_id` của lượt khi chuyển lớp (`apDungCaLop` :742, `lenhChuyen.ts`) và gọi cùng hàm nếu có đường lớp thường → lớp thường cùng chương trình.
- [ ] GV chấm của lớp mới: kiểm việc Nhập điểm / quyền nhập của lượt đã dời hiện ở GV lớp B, không còn ở GV lớp A (đọc theo `class_id` hay theo cột riêng: tra, sửa nếu cần).
- [ ] Migrate `prN315`: HV đã chuyển giữa khoá trước bản sửa. Chọn: lượt Progress / Final `planned`, không điểm, lộ trình lớp thường đang chạy, `class_id` = lớp hiện tại, kỳ khác mốc của lớp hiện tại, VÀ HV có ghi danh `transferred` trong cùng lộ trình. Áp `theoLopMoiKhiChuyen`. Chạy hai lần không đổi thêm. **SQL đếm trước** trên bản chép; ghi số trước → sau vào mô tả PR. Đăng ký vào danh sách migrate lần deploy tới. **Commit.**

### Việc 2 · N317 ④: FT → lớp thường đóng việc SOS của lộ trình FT

**Gốc lỗi:** nhánh `dong-mo` đóng lộ trình FT (`huyKhiVeThuong`, `ghiBanChup`) nhưng không gọi `dongPhoiHopLoTrinh`; chỉ đường Lộ trình mới (`sauThi`, :515) gọi. Phối hợp SOS (Trao đổi với PH về kết quả Test, gặp CX, Meeting) của MT FT còn chờ mãi, việc TVV hiện dưới mã lớp thường hiện tại.

- [ ] Phép kiểm trước (đỏ): HV FT có MT có điểm + Phối hợp `pending` → chuyển sang lớp thường → Phối hợp `removed`, `remove_reason_code = 'system_ket_thuc_lo_trinh'`, việc TVV "Trao đổi với PH" của nguồn đó không còn ở `viecBaoPhCuaToi`. Hoàn tác chuyển lớp → Phối hợp `pending` lại, việc TVV hiện lại.
- [ ] Sửa ở gốc: grep mọi đường đóng lộ trình FT (`learning_cycles SET status = 'completed'` hoặc `'abandoned'` trong `classes/`, `fasttrack/`, `students/`). Mỗi đường đóng lộ trình FT mà không đi qua Lộ trình mới phải gọi `dongPhoiHopLoTrinh([cycleId], ngay)` trong cùng giao dịch. Tối thiểu: nhánh `dong-mo` của `apDungMotDong` khi `tuLop.ft && !denLop.ft && curCycle`. Lộ trình lớp thường (`route IS NULL`) KHÔNG đụng: Cuối khoá đã có `sauChuyenCuoiKhoa`.
- [ ] Migrate `prN317`: `sos_coordination_actions` `pending` của lượt thuộc lộ trình FT (`route IS NOT NULL`) đã `completed` / `abandoned` → `dongPhoiHopLoTrinh(cycleIds, homNay)` (giữ dòng, có lý do hệ thống, mở lại được bằng `moLaiPhoiHopLoTrinh`). SQL đếm trước trên bản chép; tìm đúng ca TVV báo (HV đang học FT, việc SOS lớp BE còn hiện) và ghi có khớp không. Chạy hai lần không đổi thêm. **Commit.**
- [ ] Mã lớp (`viecBaoPhCuaToi`, ~:1171): việc Trao đổi với PH sinh từ Phối hợp SOS của bài thuộc lớp KHÁC lớp HV đang học → hiện mã lớp của bài (như N215 đã làm cho dòng kết quả Test: `pa_class_code`). Đọc trong cùng câu, 0 câu thêm. **Commit.**

### Việc 3 · N317 ⑥: sửa nhãn lộ trình đã kết thúc

**Luật (PTA quyết, ghi vào báo cáo để chủ SP sửa nếu khác):** lộ trình FT đã kết thúc chỉ sửa NHÃN (LT1 · LT2 · RF). Không dời lịch, không tạo / huỷ MT, kỳ vọng và SOS đã tính lúc thi giữ nguyên (N182: lộ trình đã đóng không sinh gì mới). Cùng người được đổi lộ trình đang học (`duocDoiLoTrinh`: Head, Admin chi nhánh, GVCN, TVV của HV).

- [ ] Phép kiểm trước (đỏ): lộ trình FT `completed` route LT2 + bản chụp → `doiLoTrinh(p, id, { route: 'LT1' })` → `learning_cycles.route` và mọi `ban_chup_lo_trinh.route` của lộ trình = LT1; lịch MT không đổi; Hành trình + nhật ký `cycle.update`; `hoanTacDoiLoTrinh` trả về LT2 ở cả hai bảng. GV không có quyền → 403. Lộ trình lớp thường → 400 như cũ. "Khác" / trùng → 400 như cũ.
- [ ] `kiemLoTrinhMoi(c, route, o?: { choDong?: boolean })`: `choDong` bỏ chặn `status !== 'active'`, còn lại giữ. Duyệt / đề xuất GV gọi như cũ (không truyền `choDong`).
- [ ] `doiLoTrinh`: lộ trình không `active` → nhánh mới `doiNhanLoTrinhDong(actorUserId, cycleId, route): { cu: string; moi: string }` (cùng tệp): `UPDATE learning_cycles SET route`, `UPDATE ban_chup_lo_trinh SET route WHERE cycle_id = ?`, Hành trình "Sửa lộ trình đã kết thúc: {cũ} → {mới}", `writeAudit cycle.update`. Chụp `GhiDao` hai bảng đó, `luuGhiDao` cùng `LOAI_DAO` để `hoanTacDoiLoTrinh` dùng lại. Trả cùng dạng `{ ..., dao, cau }`.
- [ ] `cacLoTrinh` trả thêm `suaLt: boolean` (một lần cho HV, `duocDoiLoTrinh`), 0 câu theo số dòng.
- [ ] `CacLoTrinh.tsx`: dòng lộ trình FT đã kết thúc, `suaLt` → tên lộ trình bấm được, mở ô chọn ngay tại chỗ (cùng kiểu ô "Lộ trình đang học" ở `StudentManagePanel.tsx:353`, K4), chọn là lưu, "✓ Đã lưu · Hoàn tác" tại ô (K5), ô vẫn sửa lại được; sau lưu chỉ `reload()` khối này. Không có quyền → chữ thường như cũ. Thêm ô theo mẫu sẵn có: không cần mockup (K10). **Commit.**

### Việc 4 · Nút "?" TVV + Admin (N317 ① ② ③ ⑤ ⑥, hướng dẫn)

Viết theo cái máy làm HÔM NAY (sau Việc 1–3), không viết điều chưa có. Chữ đậm phải có trên web (phép kiểm HD-NHAN / HD-V2 sẵn có bắt).

- [ ] `shared/huongDan/tvv.ts` `TINH_HUONG_TVV`, thêm ba thẻ (dạng `TinhHuongHd`: `ten`, `may`, `ban`, `ai`, `the`, `tuKhac`):
  - `ph-hoi-tinh-hinh` "PH hỏi tình hình học tập": bạn bấm **Hỏi tình hình học tập** (⋯ dòng HV, hoặc **+ Task** đầu hồ sơ), gõ điều PH hỏi → GVCN nhận việc, hạn 3 ngày (lớp chưa có GVCN thì Head) → GVCN trả lời, bạn nhận chuông, mở việc đọc rồi tự gọi PH. Máy không tự sinh việc gọi lại PH (chủ SP 21/12). `tuKhac`: "ph hỏi", "học thế nào", "hỏi gv", "tình hình".
  - `ph-hoi-chi-tiet` "PH hỏi kỹ kết quả": chỗ xem điểm từng kỹ năng, nhận xét GV, Case / PA của lượt trên hồ sơ HV (tra đúng tên khối / tab trên web); cần GV giải thích thêm → **Hỏi tình hình học tập**.
  - `ai-giu-case` "Xem ai đang giữ Case": chỗ thấy tên người đang giữ khi Case chưa có PA (tra đúng chỗ hiện tên hôm nay, ví dụ "Việc tiếp" khi bung dòng). N317 ① sẽ sửa sau Đợt 3; thẻ viết theo hiện trạng.
- [ ] Sửa thẻ `em-chuyen-lop` + việc `chuyen-lop` (:214): thêm "PH muốn chuyển lớp" vào `ten` / `tuKhac`; TVV tự chuyển được (PR-81): đường bấm đúng như web.
- [ ] Thẻ `doi-lo-trinh` (:261) + luật `tvv-luat-lo-trinh` (:530): thêm "lộ trình đã kết thúc ghi nhầm → bấm tên lộ trình ở **Các lộ trình**, chọn lại".
- [ ] `shared/huongDan/admin.ts` :186, :201, :221, :227, :316: bỏ "Chuyển lớp là việc của Head"; tra `quyenChuyenLop.ts` xem Admin chuyển lớp được tới đâu (chi nhánh nào, lớp nào) và viết đúng vậy; thêm câu sửa lộ trình đã kết thúc.
- [ ] `PHIEN_BAN_HD` 5 → 6 (`kieu.ts`), thêm một dòng `CO_GI_MOI` (`index.ts`) trỏ thẻ mới. Bản tiếng Anh cho mọi chữ mới. **Commit.**
- [ ] KHÔNG chạy `docs/cam-nang/sinh.mjs` trong PR: PTA sinh lại sổ tay sau merge.

---

## Tốc độ + compute
- Chuyển lớp một HV: thêm ≤ 3 câu (mốc lớp đích, dời theo lô, huỷ theo lô); cả lớp theo lô 900, không theo số HV.
- `dongPhoiHopLoTrinh`: 2 câu + đồng bộ việc TVV sẵn có.
- `cacLoTrinh`: +0 câu theo số dòng (quyền một lần). `viecBaoPhCuaToi`: 0 câu thêm, cột trong cùng câu. Ghi số đo `/my-work` (TVV) trước / sau.
- Đường API không đổi; trần `tocDoDuong.ts` giữ.

## Câu hỏi logic (K19, `docs/pta/cau-hoi-logic.md`)
Bảng `mã câu | trả lời | phép kiểm` trong mô tả PR, tối thiểu: G1 (lượt cũ dời / huỷ / giữ theo luật nào), G2, G3 (Hoàn tác chuyển lớp trả đủ lượt, Phối hợp, việc TVV), G4 (việc mồ côi ở lộ trình FT đã đóng), E1, E5 (Hoàn tác sửa nhãn trả cả bản chụp), F3 (GV gọi API sửa nhãn → 403), I1 (migrate chạy hai lần), I2 (số trước → sau trên bản chép), I3, H1 (việc TVV ở `/my-work` và chuông cùng biến mất).

## Bấm thử cuối đợt (K13)
Skill `nguoi-dung-bam-thu` một lượt, TRƯỚC check, ≤ 30 phút, vai TVV, Admin, GVCN, Head. Tình huống chính:
1. TVV chuyển HV lớp thường giữa khoá sang lớp cùng chương trình mốc khác → Kết quả Test chỉ còn lượt theo lớp mới.
2. Như 1, lớp mới đã qua mốc Progress → không còn lượt Progress.
3. Như 1 rồi Hoàn tác → mọi thứ như trước.
4. Head ra lệnh "Từ tuần …" → tuần đó lượt dời theo lớp mới.
5. HV FT có Phối hợp SOS chờ → chuyển sang lớp thường → Công việc TVV không còn việc SOS FT; Hoàn tác → hiện lại.
6. Admin mở hồ sơ HV có lộ trình FT đã kết thúc LT2 → sửa LT1 → "✓ Đã lưu · Hoàn tác" → Hoàn tác.
7. GV (không quyền) thấy tên lộ trình chữ thường, không bấm được.
8. TVV gõ "PH hỏi" ở nút "?" → ra thẻ PH hỏi tình hình; làm theo thẻ tới khi GVCN nhận việc.
9. Admin mở nút "?" tìm "chuyển lớp" → nói đúng Admin làm được gì.
10. TVV tìm "ai giữ Case" → thẻ chỉ đúng chỗ thấy tên.
Sửa lỗi thật rồi bấm lại đúng ca đó, không chạy lượt hai.

## Xong khi
- `npm run check` EXIT 0 và mọi bước `kiem-*` sau khi gộp `origin/main` (K20). Trước khi chạy: xem RAM trống; dưới 2 GB hoặc đã có 2 check đang chạy thì chờ, báo PTA.
- PR một đợt: mô tả có bảng K19, số migrate trước → sau, số đo `/my-work`, chú thích `ponytail:`, tóm tắt `critique` + `audit`, bảng thao tác TRƯỚC → SAU cho ô lộ trình (`khop-khac.md`). Ảnh cả màn 1440 hồ sơ HV (ô lộ trình), nút "?" TVV + Admin, Kết quả Test sau chuyển lớp: để ở scratchpad, gửi PTA đường dẫn (K14).
- Không merge: chờ chủ SP duyệt ảnh.
