# N219 — prompt giao session code (PTA, 13/12)

Chủ SP 13/12 đã duyệt khuôn ở mục 1 của `01-bang-ra-soat.md`, kể cả việc chưa tới hạn ở lại GV cũ. Chủ SP nói: "Duyệt, làm PR đầu" và "cái nào làm được song song cứ giao session con".

**Chạy song song ngay**
- A1, A2, A4: mỗi PR một session, một worktree.
- B (Nhắc việc) và C (N218): prompt ở mục 6 của `00-ke-hoach.md`.

**Chờ**
- A3 chờ A2 merge, vì cùng sửa quyền theo việc trong `permissions.ts`.
- A5 chờ A2, A3, A4 merge, vì migrate dọn cần logic mới.

**Phân chia so với mục 4 của bảng rà**
- Phần dọn N215 chuyển từ A5 về A1.
- Phần Học tiếp (hạn Case / PA) chuyển từ A2 sang A4.

**Ba PR A cùng sửa `luatLoTrinh.ts`**, mỗi PR ở một đoạn khác nhau:
- A1: rút nguồn Báo PH.
- A2: đoạn `nguoiNhan` và `banGiaoPaQuyChe`.
- A4: nhánh thi thật / Học tiếp.

Mỗi session chỉ sửa đoạn của mình. Trước khi mở PR, rebase lên `origin/main`. PTA merge theo thứ tự A1 → A2 → A4.

## 0. Luật chung cho mọi session A
**Đọc trước khi làm**
- `CLAUDE.md`.
- `plan.md` 9.0 (phần chung).
- `grep -n "^| N83 \|^| N140 \|^| N21[3-9] " plan.md`.
- `docs/superpowers/specs/2026-12-13-n219-ra-soat-cong-viec/01-bang-ra-soat.md`, đọc cả tệp: khuôn, nguyên nhân, bảng nguồn × sự kiện.

**Khuôn đã duyệt**
- Việc gắn với lớp, lượt, lần thi nơi nó phát sinh.
- Sự kiện HV xảy ra sau đó không đổi người giữ, không đổi hạn.
- Việc kết thúc bằng một trong ba cách: làm xong, máy huỷ có lý do, hoặc bàn giao sau kỳ cuối.
- Quyền đi cùng việc.
- Việc mới gắn với ngữ cảnh mới.
- Một hàm "lớp hiện tại".

Nếu gặp chỗ trái khuôn: ghi `[XM]`, nhắn PTA Plan. Không tự đổi luật.

**Skill**
- `karpathy-guidelines`.
- `superpowers:systematic-debugging`: tái hiện trên bản chép trước khi sửa.
- `superpowers:test-driven-development`: mỗi ô ✗ của bảng rà có một phép kiểm đỏ trước, rồi mới sửa.
- `ponytail` mức full; chạy `/ponytail-review` trước khi mở PR.
- PR có sửa web: gõ `/ponytail lite` đầu phiên, dùng impeccable `harden` / `polish` trong phạm vi PR.

**Bản chép DB thật**
- `D:\Github\pisa-mig\mig.sqlite` CHỈ ĐỌC: chép ra scratchpad rồi mới mở.
- Ghi số trước → sau (đếm theo bảng rà) vào mô tả PR.

**Tốc độ và compute**
- Đường API bị đổi phải có trần câu ở `server/src/tests/tocDoDuong.ts`.
- PR chạm `/my-work` ghi số câu trước → sau.

**Check**
- Xong thì nhắn PTA Plan "sẵn sàng check", chờ tới lượt mới chạy `npm run check`: cả máy chỉ một check một lúc.
- Chỉ báo "đạt" khi EXIT 0 và mọi bước `kiem-*` đều qua.

**Không được làm**
- Không merge, không deploy.
- Không commit ảnh.
- Không ghi vào worktree khác.
- Tệp tạm để ở scratchpad.

**Bàn giao:** ghi ngắn vào `ban-giao-<tên session>.md` trong thư mục này ở mỗi mốc.

## A1 — `n219-a1` · Opus 5.5 · high (phương án B: Sonnet 5.5 · high)
```
Việc: N219 A1 — sửa gấp N213a + N215 (+ dọn N215). Đọc mục 0 + A1 của docs/superpowers/specs/2026-12-13-n219-ra-soat-cong-viec/02-prompt-n219.md.
```
**1. N213a: Case khác chương trình không xác nhận được**
- Hiện trạng: panel lấy nhóm nguyên nhân theo chương trình GỐC của Case. Ví dụ FOU: môn G lưu chủ đề `writing`, nhóm G+V. Máy chủ lại kiểm theo chương trình của lộ trình hiện tại (BE): `sosAuto.ts:417–423`, `ct` lấy từ `learning_cycles.programme_code` → `maNhomHopLe`. Kết quả là máy chủ trả 400.
- Sửa: tạo MỘT hàm "chương trình của Case", lấy theo nơi phát sinh (lượt / lớp của Case).
- Dùng hàm này cho mọi chỗ gọi `maNhomHopLe` / `kiemNoiDungCase` / `caseTopicLabel`:
  - `sosAuto.ts` :366 và :423;
  - `cases.ts` :1504 và :1574;
  - `nguyenNhanO.ts` :55;
  - panel (web), nếu panel đang tự tính riêng.
- Tái hiện trên bản chép: Case 1513 và 1517 (G). Case 1516 (L) chưa rõ nguyên nhân, cần tìm.
- Kiểm 23 Case mở gốc FOU, lộ trình BE: sau khi sửa, cả 23 phải xác nhận được.
- Bấm thử bằng Playwright: GV phụ trách xác nhận Case 1513 trên bản chép.
- Nếu GV vẫn bị chặn vì quyền (GV cũ, lớp đã kết thúc): KHÔNG sửa quyền ở PR này (quyền thuộc A2), ghi `[XM]` và báo PTA.

**2. N215: việc Báo PH Progress sinh sai**
- Hiện trạng: lượt Progress `planned` (HV không làm, ô điểm trống) vẫn sinh tín hiệu → Case → nguồn `bao_ph_tvv` → việc TVV. Ví dụ: lượt 3134, nguồn 764, việc 388.
- Sửa:
  - Không sinh nguồn khi HV không có điểm Progress nào ở lượt đó (luật N215: chỉ sinh khi HV CÓ điểm ở lớp đang học).
  - Rút nguồn chưa làm (máy huỷ, ghi lý do) khi HV rời lớp của lượt (lên lớp, chuyển lớp) và khi lớp kết thúc.
  - Đường rút hiện chỉ có ở nhánh sau thi thật, `luatLoTrinh.ts:532`. Nhánh lớp kết thúc đang bỏ qua (`regular.ts:1101`).
  - Dòng việc hiện lớp CỦA LƯỢT, không hiện lớp hiện tại.
- Soát mọi đường sinh nguồn: `server/src/yThuc/baoPhTvv.ts`, `phoiHop.ts`, `tuyen.ts`, `xuLy.ts`, `classes/lienPhongBan.ts`, `duyet/loaiYeuCau.ts`, hàm đêm. Mục tiêu: không đường nào sinh lại nguồn đã rút.
- Migrate `prN215` dọn nguồn sai. Đếm ngày 11/12: 48 nguồn đang chờ, gồm 33 nguồn của lớp đã kết thúc và 14 nguồn của lượt chưa làm.
  - Chạy thử trên bản chép, ghi số trước → sau.
  - Có khoá để chỉ chạy một lần.
  - Không đụng nguồn đã làm.

**Đo:** số câu `/my-work` của TVV trước → sau.

## A2 — `n219-a2` · Opus 5.5 · high (phương án B: Sonnet 5.5 · high)
```
Việc: N219 A2 — Case / PA theo khuôn + nhận lại nhánh #2882. Đọc mục 0 + A2 của docs/superpowers/specs/2026-12-13-n219-ra-soat-cong-viec/02-prompt-n219.md.
```
**Bỏ năm đường tự đổi chủ hoặc người làm** (bảng rà mục 2, dòng N217):
1. `lopChuCase`: hiện Case / PA sinh SAU ngày chuyển, từ lượt lớp cũ, lại thuộc GV lớp mới. Sửa: thuộc người giữ phần đó ở lớp cũ lúc lượt.
2. Migrate `prChuCaseLopMoi`: chắc chắn không chạy lại. Phần dọn dữ liệu cũ để A5 làm.
3. `banGiaoPaQuyChe` (`luatLoTrinh.ts`, nhánh FT → FT): không đổi người làm PA ngay. PA ở lại GV cũ tới hết kỳ cuối rồi mới bàn giao.
4. `giuKetQua.ts:72`: người giữ Kết quả PA của kỳ chưa tới hạn là chủ Case / PA, không phải GVBM lớp hiện tại.
5. N140 thả sớm (`hanChuyenLop.ts`: `kyCuoiXong` :174, `banGiaoCaseCho` :216, `giuVaTha` :324). Case 237 bị thả ngay khi chuyển lớp 05/12, dù PA tutor 245 còn kỳ quá hạn 21/11.
   - Tái hiện trên bản chép trước khi sửa.
   - Chỉ thả khi GV cũ đã làm xong kỳ cuối. Tới ngày cuối kỳ mà chưa làm thì chưa tính là xong.

**Quyền theo việc**
- `permissions.ts:572` (`coreDangHoc`): GV đang giữ Case / PA vẫn làm được việc đó khi em đã rời lớp hoặc lớp đã kết thúc. Hiện GV chỉ còn quyền này trong 30 ngày.
- Viết thành một hàm dùng lại được, vì A3 sẽ mở rộng hàm này cho các việc khác.
- GV cũ mất vai: Head làm thay. Được cấp lại vai: việc về lại đúng GV đó (N140, 07/12). Kiểm lại hai ý này, chưa có thì làm.

**Sau khi bàn giao**
- GV mới chọn Tiếp tục hoặc Dừng hẳn. Hạn tính lại từ ngày nhận.
- Không còn trường hợp nào việc quá hạn ngay ở người mới.

**#2882** (nhánh `claude/n207-nguoi-lam-viec-a70c21`, commit 7a6004824, có cả ở máy và ở origin)
- Tạo nhánh mới từ nhánh đó, rebase lên `origin/main`.
- Bỏ ① "chủ tạm" khi ghi phân công, và bỏ migrate `prN207`: cả hai trái N217.
- Giữ ② (kỳ quá hạn thuộc người giữ lúc hạn) và N208.
- Mở PR mới, ghi "thay #2882". PTA sẽ đóng #2882.
- KHÔNG ghi vào worktree `.claude/worktrees/n207-nguoi-lam-viec-a70c21`.

**Đo và rà**
- Đo `/my-work` (GV, Head) trước → sau.
- PTA sẽ chạy `/code-review high`, nên mô tả PR ghi rõ từng đường đã bỏ, kèm phép kiểm của đường đó.

## A4 — `n219-a4` · Opus 5.5 · high (phương án B: Sonnet 5.5 · high)
```
Việc: N219 A4 — thi thật theo lần thi (N216) + hạn Case / PA khi Học tiếp. Đọc mục 0 + A4 của docs/superpowers/specs/2026-12-13-n219-ra-soat-cong-viec/02-prompt-n219.md.
```
**Hiện trạng**
- Học tiếp dùng lại lộ trình cũ (cycle).
- Việc thi thật và Bước tiếp có khoá `thi_that:{cycle}`. Kết quả lần 2 ghi đè cùng bộ cột của lần 1.
- Lần 2 mở ra panel Bước tiếp của lần 1 (vì `buoc_tiep = hoc_tiep` vẫn còn), nên không có đường nhập kết quả lần 2.
- "Xong 1/2" là tuyến giả do web dựng (`web/src/modules/congViec/MucViecCon.tsx:40`).
- Ví dụ thật: Nguyễn Phúc Gia Bảo, CP FT 131, thi 12/12, panel lại hiện Học tiếp 29/11. Ngày 11/12 có 4 HV ở tình huống này.

**Sửa**
- Khoá việc và kết quả theo LẦN THI. Kết quả của lần trước giữ nguyên làm lịch sử.
- Lần thi mới mở panel nhập kết quả, rồi đến Bước tiếp của chính lần đó.
- Bỏ tuyến giả "1/2".
- Nếu phải đổi lược đồ: có migrate cho 4 HV hiện có, chạy thử trên bản chép.

**Học tiếp: hạn Case / PA**
- Hiện Case hiện lại với hạn gốc nên quá hạn ngay.
- Sửa: Case / PA bị ẩn trong lúc chờ Bước tiếp, hạn tính lại từ ngày chọn Bước tiếp.
- Người giữ vẫn là GV cũ, theo khuôn.

**Kiểm**
- Bấm thử Playwright: một HV Học tiếp 2 lần, nhập kết quả và chọn Bước tiếp ở mỗi lần.
- Chụp ảnh trước → sau của panel, cả màn 1440 + 375, tối. Ảnh để ở scratchpad.
- Không đổi bố cục, dùng panel sẵn có.

## A3 — `n219-a3` · Opus 5.5 · high (phương án B: Sonnet 5.5 · high) — giao khi #2907 (A2) merge
```
Việc: N219 A3 — các việc GV khác theo khuôn + quyền theo việc + một hàm lớp hiện tại (N214) + panel N222 ② ③. Đọc mục 0 + A3 của docs/superpowers/specs/2026-12-13-n219-ra-soat-cong-viec/02-prompt-n219.md.
```
**Nền:** `origin/main` đã có A2 (#2907). Dùng lại đúng chỗ A2 làm: `giuViec` (`permissions.ts`, ctx `nguoiGiu`), `giuMatVai` / `banGiaoCaseCho` (`hanChuyenLop.ts`), `nguoiLucHan` (`giuKetQua.ts`). Không viết đường thứ hai.

**1. Việc chưa tới hạn ở lại GV cũ** (chủ SP 13/12: "ở lại GV cũ hết", bảng rà mục 1 + bảng nguồn × sự kiện dòng 46–55):
- Phối hợp SOS (việc con, đang lấy lớp theo ghi danh → về GVCN mới) · việc chính SOS · Ý thức xử lý / thực hiện · Hỏi tình hình (bỏ chú thích "cố ý").
- Mini Test: Người dạy nhóm giữ như cũ; không có Người dạy → người giữ PA (theo A2), KHÔNG GVCN lớp mới. Tạm dừng rồi quay lại: hạn tính lại như Case (K3-41), không hiện hạn cũ.
- Kỳ / việc quá hạn: người lúc hạn. GV cũ mất vai → Head chi nhánh làm thay; chi nhánh không có Head → thả ngay (cùng luật A2). Được cấp lại vai → về lại đúng GV đó.
- Việc kết thúc: làm xong · máy huỷ có lý do · bàn giao sau kỳ cuối (khuôn mục 0).

**2. Quyền theo việc:** mở `giuViec` cho các loại trên (người giữ làm được dù em rời lớp / lớp kết thúc). Vẫn đòi vai thật ở chi nhánh em (`khongQuyenTam`, như A2 sau rà).

**3. Một hàm "lớp hiện tại / gần nhất" (N214):** bảng rà dòng N214 + mục 1.5 (11 cách tính). Gộp về MỘT hàm máy chủ, thay `profile.ts` (theo ngày bắt đầu), `tongKet.ts` / `thiThat.ts` (theo id), bản chụp lộ trình (ưu tiên lượt cuối), dải "Đã chuyển" (xét cả tạm dừng). Tái hiện HV 362 (RF 12 → RF 13 ngày 30/11 rồi bảo lưu) trên bản chép trước. Ảnh cặp hồ sơ trước → sau (không đổi bố cục).

**4. `LIMIT 1` không ORDER BY:** grep toàn `server/src`, mỗi chỗ chọn dòng có thứ tự rõ (memory: chỉ mục đổi thứ tự dòng). Thẻ `bao_len_*` A5 bỏ (N206 Q1) → không sửa ở đó.

**5. Panel (N222, `03-ra-panel-viec.md`):**
- ② việc con tay có `cha_loai`: "‹ Quay lại việc chính" + khối Tuyến của việc chính (N212).
- ③ Nhận Case mở panel Case tại chỗ (`nhan_case` vào `lamTaiCho` + `NHOM_CASE_LO` + `PanelMotViec`).
- Tuyến vi phạm: bước sau có Quay lại về bước đầu Xác nhận xử lý (N87).
- Gỡ nhãn `DANG_SUA` ② ③ trong `prN222BatBien.tests.ts` (nếu N222-K đã merge).
- Bấm thử 5 mục "cần bấm thử" của tệp rà bằng `scripts/bam-thu-cong-viec.mjs` (nếu đã có) — ảnh CẢ MÀN 1440 + 375 vào scratchpad, gửi PTA đường dẫn. Phần web: `/ponytail lite`, impeccable `harden` + `audit` trong phạm vi.

**6. [XM] 12–13/12 còn treo (kiểm trên main, A1 / A2 đã làm thì bỏ qua):** tên khung đếm "4 HV" ≠ đầu Tuyến "5 HV" → một cách đếm · `/y-thuc/bao-ph` tính tuyến riêng → dùng tuyến chung · `ganChuCaseThieu` chọn chủ theo lớp của lượt ≠ Case mới theo lớp đang học → theo khuôn A2.

**Mô tả PR:** bảng câu hỏi logic nhóm B, C, D, E, G, H1 (`docs/pta/cau-hoi-logic.md`) · số trước → sau trên bản chép (đếm theo bảng rà) · `/my-work` GV + Head số câu trước → sau.

## A5 — `n219-a5` · Opus 5.5 · high (phương án B: Sonnet 5.5 · high) — giao khi A3 merge
```
Việc: N219 A5 — N206 Q1–Q4, Q6, Q7 + migrate dọn dữ liệu lệch + bấm thử theo vai cuối đợt. Đọc mục 0 + A5 của docs/superpowers/specs/2026-12-13-n219-ra-soat-cong-viec/02-prompt-n219.md.
```
**Đọc thêm:** `grep -n "^| N206 " plan.md` (nguyên văn Q1–Q7, chủ SP chốt 11/12). Q5 đã làm ở #2886 → chỉ kiểm.

**1. N206:**
- Q1 bỏ thẻ "Báo Head" (`bao_len_*`); Head xem quá hạn ở Tổng quan. Thẻ đang mở: đóng có lý do (không xoá cứng).
- Q2 việc "GĐCN / CX ghi kết quả họp" chỉ sinh khi ĐÃ xếp lịch họp (sửa N91).
- Q3 việc chính "SOS · {HV}" rời danh sách đang làm khi GVCN hết việc con, chỉ ở Đang theo dõi (như khung chuyển lớp N204 H1).
- Q4 Trao đổi với PH: một em một việc mở; nguồn mới cộng vào việc đang mở.
- Q7 việc TVV "Kết quả Progress" chỉ sinh sau khi GV viết xong Báo cáo PH của em.
- Q6 Case thiếu mô tả > 14 ngày (Case mở, không `case_issues` primary, không PA started) → Thùng rác, khôi phục được; PA planned kèm theo huỷ. Migrate chạy lúc deploy. Kiểm việc "viết mô tả Case" có hạn (không nằm im) — chưa có thì làm.

**2. Migrate dọn** (theo khuôn migrate sẵn có: khoá, chạy lại không đổi, ghi lịch sử):
- Case bị `prChuCaseLopMoi` (03/12) đổi chủ sai (~193) → về người giữ đúng theo khuôn A2.
- Nguồn Báo PH sai (A1 TD4-a) · 23 Case FOU → BE nếu còn · Case 1225 còn mở (A1 ghi chú).
- Chạy thử trên bản CHÉP (`mig.sqlite` chép ra scratchpad), số trước → sau vào mô tả PR. Không chạy trên DB thật.

**3. Bấm thử cuối đợt:** theo vai GV cũ, GV mới, GVCN, GVBM, TVV, Head, QT bằng `scripts/bam-thu-cong-viec.mjs` (mở rộng nếu thiếu), mỗi ô ✗ của bảng rà một kịch bản. Ảnh scratchpad, bảng vai × loại việc trong mô tả PR.

**Mô tả PR:** bảng câu hỏi logic nhóm A–H (`docs/pta/cau-hoi-logic.md`); PTA sẽ chạy `/code-review high` (migrate + logic máy chủ).

## N222-K — phép kiểm bất biến + kịch bản bấm thử Công việc (chủ SP duyệt 14/12)
**Model:** Sonnet 5.5 · medium (B: Opus 5.5 · medium). Skill: karpathy-guidelines, ponytail full. Chỉ thêm tệp kiểm + script. Phép kiểm lộ lỗi mới → báo PTA, không tự sửa code sản phẩm. Ngoại lệ: được chuyển hàm thuần (vd `lamTaiCho`) sang `shared/` để web và phép kiểm dùng chung, không đổi hành vi.
**Đọc:** `docs/pta/cau-hoi-logic.md` · `03-ra-panel-viec.md` (đường chung + 25 loại việc) · tệp kiểm sẵn có `congViec.tests.ts`, `prUiCongViec.tests.ts`, `prP1CongViec.tests.ts` · `scripts/chup-panel.mjs`.
1. `server/src/tests/prN222BatBien.tests.ts` (đăng ký như các tệp pr khác). Dựng dữ liệu đủ mọi loại việc, dùng lại hàm dựng có sẵn. Với MỌI mục /my-work, theo từng vai, kiểm:
   - **D1:** mục mở tại chỗ được, hoặc có `href` có chủ đích; không mục nào rơi vào "đã xong". Mọi link trong tin / chuông / quá hạn dùng tham số trang Công việc đọc được: người làm `?viec=`, người theo dõi `?theo-doi=`.
   - **B2 / B3:** mọi việc con thuộc tuyến trả về tham chiếu việc chính, kể cả việc con tay có `cha_loai`; người giữ một bước đọc được việc chính.
   - **C3 / H1:** số dòng gộp = số mục mở ra = badge = Nhắc việc (cùng hàm); việc xong không còn ở chờ / quá hạn.
   - **A4:** sinh việc chạy hai lần không thêm mục hay khoá trùng.
   - **E4:** việc xong (cả khi làm thay) sang "Việc đã xong" của người làm.
   - Danh sách loại việc lấy từ nguồn (nhóm / khoá thật), KHÔNG chép tay. Loại mới không qua bất biến → đỏ.
   - Lệch đang sửa (N222 ① ④ ⑤ → PR-TB3, ② ③ → A3): ghi vào `DANG_SUA`, mỗi mục có nhãn và PR sửa; kiểm NGƯỢC (vẫn đang lệch), để PR sửa phải gỡ nhãn.
   - Tệp kiểm chạy ≤ ~20 s, không đổi đường API (không động trần câu).
2. `scripts/bam-thu-cong-viec.mjs`, dựa trên `chup-panel.mjs`:
   - Chạy trên seed cục bộ, KHÔNG trên bản chép thật. Mỗi bước timeout ≤ 5 phút.
   - Đăng nhập từng vai seed: GV, GVCN, Head, QL, QT, BPXL.
   - Bấm từng loại việc có trong seed, kiểm: D1 mở tại chỗ · D2 phần chung · B2 Quay lại + Tuyến · D3 lưu giữ panel mở · D4 375 không cuộn ngang.
   - Ảnh 1440 + 375 để ở scratchpad. In bảng loại × vai: đạt / lệch.
   - Xong thì tắt dev server và Playwright của mình.
3. Kiểm và nộp:
   - Chạy build:server + tệp kiểm mới + tsc. Chưa chạy `npm run check` khi PTA chưa xếp lượt.
   - Commit, push, mở PR vào main. Mô tả PR có bảng `câu → phép kiểm`, cùng bảng bấm thử. Báo PTA.
   - Tệp tạm để ở scratchpad.
