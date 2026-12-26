# 39b · Mô tả Case, Nội dung PA, Kết quả PA

> Phiên code: dùng `superpowers:subagent-driven-development` hoặc `superpowers:executing-plans`, làm từng việc, đánh dấu ô `- [ ]`. Đọc kèm: `ke-hoach.md` mục 3 và 39b · N493, N494, N495 ⑮ ở `plan.md` · `../2026-12-26-gop-y-v75/lan-2.md` B3, B4 · `../2026-12-25-gop-y-buoi-hop/luat-moi.md` mục 3 và 10.

## 1. Đích

GV gõ vào khung có nhãn sẵn, mỗi kỳ tự chọn **Tiếp tục** hoặc **Điều chỉnh**, Kết thúc PA phải qua Head, và mọi lần lưu đều Hoàn tác được.

**Cách làm:** giữ bảng cũ, đặt luật vào hàm chung ở `shared/domain`, máy chủ là nơi chặn cuối. "Tiếp tục với nội dung mới" ghi một dòng vào bảng lịch sử PA đang có. Kết quả cuối và lần sửa dùng `ghi_dao` để đảo trọn trong một giao dịch.

- **Hai PR xếp chồng:** PR 1 `claude/dot-39b-1-case-pa` = Việc 1, 2, 3, 9 (không đổi quyền). PR 2 `claude/dot-39b-2-ket-qua-pa` = Việc 4 đến 8 và 10, mở sau khi PR 1 vào main; chạy `/security-review` và `/code-review high`.
- **Model:** Opus 5.6 · high. **Phương án B:** Sonnet 5.6 · xhigh.
- **Migrate:** không. `source`, `next_step`, `loai` là TEXT không CHECK; dòng Bài nằm trong cột `metrics`.
- **Đổi quyền: có** (PR 2): người không có quyền duyệt không còn tự khép PA, cả PA thường lẫn PA quy chế ("Kết thúc sớm…", SỬA N273 c18). Quyền xem, quyền ghi kết quả và ai được bấm Kết thúc giữ nguyên.
- **Phải vào main trước:** 35a, 35c, 35d, 36b (đã vào). **Không chạy cùng lúc:** 41b, 42a, 43b (`cases.ts`, `CasePanel.tsx`), 42c (`loaiYeuCau.ts`, `TheYeuCau.tsx`). **Chạy cùng 39a, 39c được** nếu để `mywork.ts` (39a) và `viecDaXong.ts` (39c) tới Việc 10 (PR 2), sau khi gộp main; `hieuQuaPa.ts`, `effectiveness.ts` do 39c sửa, dùng `tenKhac` của phiếu này.
- **Khung:** màn 4, `thiet-ke/v75/y/a-3-case.js` (đã theo N494), thẻ duyệt `ktpa` ở `a-5-duyet.js`. Khung để lý do từ 3 ký tự; kế hoạch giữ 8 theo N50 (6) và mã đang chạy.

**Bốn câu của đề bài, xem trên mã**

| Hỏi | Trả lời |
|---|---|
| PA lưu nội dung ở đâu | `case_interventions.description`, chỉ bản hiện tại. Bản cũ ở `case_intervention_revisions` (`old_description`, `new_description`, `followup_id`, `source`, `reason` NOT NULL), ghi qua `server/src/cases/planRevisions.ts` |
| Giữ nội dung từng kỳ thế nào | Tiếp tục mà đổi chữ: thêm một dòng revision `source = 'tiep_tuc'`, gắn `followup_id` của lần ghi. Nội dung của kỳ đã qua = `old_description` của dòng đó. Không đổi chữ: không ghi dòng |
| PA "Khác" lưu tên ở đâu | Không có cột. `kind = 'other_proposal'`, tên ghép đầu `description`: "{tên} — {mô tả}" (`ghepKhac`, `tachKhac` ở `shared/domain/khac.ts`) |
| Thẻ duyệt nào dùng cho Kết thúc PA | Không loại nào trong 21 loại dùng nguyên được: `de_xuat_pa` đòi PA đang chờ duyệt, `xin_y_kien` chỉ Trả lời, `xin_xoa` bỏ PA vào Thùng rác. Thêm loại thứ 22 `ket_thuc_pa`; khép PA dùng lại lõi của `ketThucPaQuyChe` (`cases.ts:1952`) |

**Hoàn tác từng nhánh** (đường `POST /followups/:id/hoan-tac`, hàm `hoanTacKetQuaGoc`)

| Nhánh | Đảo gì | Không đảo được khi |
|---|---|---|
| Tiếp tục, giữ chữ | Lần ghi, kỳ và hạn về trước | Kỳ sau đã ghi |
| Tiếp tục, chữ mới | Thêm: nội dung PA về bản cũ (`traDieuChinh`), xoá dòng revision | Như trên. Nội dung đã Sửa PA sau đó thì giữ bản sửa |
| Thay PA | Xoá PA mới, PA cũ chạy lại | PA mới đã có kết quả, hoặc Head đã trả lời PA "Khác" |
| Xin hỗ trợ Head | Đóng thẻ `xin_y_kien` | Head đã trả lời |
| Kết thúc PA ở form, thẻ còn chờ | Đóng thẻ `ket_thuc_pa`, đảo lần ghi | Head đã duyệt hoặc từ chối: Head Huỷ quyết định trước |
| "Kết thúc sớm…" ở thẻ PA, thẻ còn chờ | Rút thẻ, PA không đổi gì | Head đã trả lời |
| Head tự kết thúc | Ở form: đảo lần ghi như nay. Ở thẻ PA: "Mở lại PA" như nay | Có thay đổi sau |
| Kết quả cuối, Kết thúc Case | Case mở lại không hỏi, PA chạy lại (Việc 6) | Case, PA đã bị sửa sau đó |
| Kết quả cuối, Tiếp tục theo dõi | Mô tả về bản cũ, PA mới mất, mốc PA cũ về như trước | PA mới đã có kết quả, Mô tả đã sửa tiếp |
| Sửa lần ghi (mọi nhánh, Mini Test) | Về đúng bản trước khi sửa (Việc 7) | Quá 15 phút, người khác sửa, dòng đã đổi |

Chữ của lần vừa hoàn tác về lại nháp của kỳ như hiện nay, kể cả `noiDung` và dòng Bài.

## 2. Bảng tệp

| Tệp | Làm gì |
|---|---|
| **Thêm** `shared/domain/mauNhan.ts` | Ba bộ nhãn, chèn nhãn, bỏ nhãn, đếm chữ thật |
| **Thêm** `shared/domain/baiLam.ts` | Dòng Bài: kiểu, chuẩn hoá, đọc từ `metrics` |
| **Thêm** `server/src/cases/hoanTacKetQua.ts` | Danh sách bảng phải chụp, hoàn tác lần sửa |
| `shared/domain/khac.ts` | `tenKhac`, `moTaPa`, trần tên 40 |
| `shared/domain/{sosV4,cases,paDongBo,quyCheCase,yeuCauDuyet,quyCheVanHanh,nhanXet}.ts` | Quyết định, nhãn, thân gửi, loại thẻ, đếm nhận xét MT |
| `server/src/cases/cases.ts` | `updateResultGoc`, `suaKetQuaGoc`, `hoanTacKetQuaGoc`, `ketThucPaQuyChe`, `caseDetail`, các chỗ đếm chữ |
| `server/src/cases/{planRevisions,sosAuto,caseLop,chonPa}.ts`, `server/src/students/{profile,hanhTrinh}.ts` | Nội dung đợt tới, đếm chữ, tên PA |
| `server/src/duyet/loaiYeuCau.ts` | Định nghĩa thẻ `ket_thuc_pa` |
| `server/src/routes/index.ts` | Hai đường: gợi ý bài, hoàn tác lần sửa |
| `web/src/modules/cases/{CapNhatTuan,CasePanel,FormPa,TaiCho,QuickReport}.tsx` | Form kết quả, Mô tả, thẻ PA, form PA |
| **Thêm** `web/src/modules/cases/DongBai.tsx` | Ô nhập dòng Bài |
| `web/src/modules/{yThuc/CaseSosControls,duyet/TheYeuCau,fasttrack/NhanXet,fasttrack/MockDetailPage,fasttrack/HopNhapDiemHop}.tsx`, `web/src/ui/OKhac.tsx` | Nhãn ở Xác nhận PA, Rút thẻ, nhãn nhận xét MT, đếm 40 |
| **Thêm** `server/src/tests/prDot39b.tests.ts` (đăng ký cuối `run.ts`), `shared/i18n/en/dot39b.ts` | Phép kiểm, bản Anh |

Việc nào thuộc PR nào: mục 1.

## 3. Các việc

Lệnh chạy chung, gọi là **KIỂM**: `npm run build:server && PISA_CHI_TEP=prDot39b node dist-server/server/src/tests/run.js`. Đỏ trước là thấy đúng tên phép trong "KHÔNG ĐẠT"; xanh là "0 KHÔNG ĐẠT" và mã thoát 0. Dựng Case mẫu theo `caseMotPa()` ở `prHoanThanhCase.tests.ts:25`; mỗi phép bọc `thu(...)` để trả DB.

### Việc 1 · Nhãn mẫu và đếm chữ thật
- [ ] **Hàm** (`mauNhan.ts`): `MAU_MO_TA_CASE = ['Phần cần cải thiện', 'Nguyên nhân', 'Ví dụ']`, `MAU_KET_QUA_PA = ['Tiến bộ', 'Vấn đề tồn đọng']`, `MAU_NOI_DUNG_PA = ['Tập trung', 'Lưu ý']` (dữ liệu lưu, không qua `t()`). `type Mau = readonly string[]`.
  `dienMau(chu: string, mau: Mau): string` (trống: mỗi nhãn một dòng "Nhãn: "; có chữ, chưa có nhãn nào: chữ cũ vào nhãn đầu; đã có nhãn: giữ nguyên) · `chuThat(chu: string, mau: Mau): string` (qua `chuTron`, bỏ nhãn ở đầu dòng, gộp khoảng trắng) · `gonMau(chu: string, mau: Mau): string` (bỏ dòng chỉ có nhãn) · `giongMau(a: string, b: string, mau: Mau): boolean` (so sau `dienMau` rồi `gonMau`).
- [ ] **Phép đỏ** `39b-1a`: `chuThat('**Tiến bộ:** \nVấn đề tồn đọng: ', MAU_KET_QUA_PA) === ''` · `chuThat('Tập trung: Nghe chép', MAU_NOI_DUNG_PA) === 'Nghe chép'` · chữ giữa dòng "bài Ví dụ: 3" không bị cắt · `dienMau('Học Tutor', MAU_NOI_DUNG_PA) === 'Tập trung: Học Tutor\nLưu ý: '` · `gonMau('Tập trung: Nghe chép\nLưu ý: ', …) === 'Tập trung: Nghe chép'` · `giongMau('Học Tutor', 'Tập trung: Học Tutor\nLưu ý: ', …) === true`.
- [ ] **Phép đỏ** `39b-1b` (máy chủ): thân chỉ có nhãn thì 400 ở `updateResult`, `suaKetQua`, `recordIntervention`, `suaPa`, `suaCase`, `reportIssue`; "Tiến bộ: đúng 4/7" (8 chữ thật trở lên) thì lưu, và chữ lưu đã qua `gonMau`. Lần ghi cũ 5 ký tự gửi lại y nguyên vẫn lưu.
- [ ] **Sửa:** thay `x.length < CHU_TOI_THIEU_CASE` bằng `chuThat(x, mau).length` ở `cases.ts` 733, 1148, 1642, 1715, 2301, 4519, 5388, 5664; `planRevisions.ts:76`; `sosAuto.ts` 461, 820. Giữ nguyên 260, 2312, 4612, 5392 (kết luận, lý do: không có nhãn).
- [ ] KIỂM xanh, `npx tsc -p tsconfig.web.json --noEmit` sạch. Commit `39b: nhãn mẫu, chỉ có nhãn thì chưa lưu`.

### Việc 2 · Tên phương án khi chọn "Khác"
- [ ] **Hàm** (`khac.ts`): `TEN_PA_TOI_DA = 40` · `kiemTenPa(ten: unknown, cu?: string | null): string | null` (3 đến 40 ký tự; bằng `cu` thì qua dù dài hơn) · `tenKhac(pa: { kind: string; description?: string | null }): string | null` (chỉ `other_proposal` có " — ") · `moTaPa(pa): string` (phần sau tên; loại khác trả nguyên) · `ghepPa(kind: string, ten: string, moTa: string): string` (đổi " — " trong tên thành " - ").
- [ ] **Phép đỏ** `39b-2a`: `recordIntervention` với tên "Học nhóm tối thứ Ba" thì `tenKhac(iv) === 'Học nhóm tối thứ Ba'` và `moTaPa` không chứa tên; tên 41 ký tự thì 400 có số 41; tên trống thì 400. PA cũ tên 60 ký tự: `suaPa` đổi mô tả vẫn lưu và tên còn đủ 60.
- [ ] **Phép đỏ** `39b-2b`: `suaPa(p, id, { description: 'Tập trung: Part 2 đủ 90 giây' })` trên PA "Khác": `tenKhac` không đổi. Web cũ gửi cả chuỗi "{tên} — {mô tả}" thì tên không lặp hai lần. Thêm `ghiRoKhac?: string` vào thân `suaPa` để đổi tên.
- [ ] **Hiện tên** bằng `tenKhac(x) ?? <biểu thức đang có>`, không đổi cách hiện của loại khác: `cases.ts` 1965, 2083, 2103, 2147, 3497, 4130, 5045; `caseLop.ts:99`; `profile.ts:337`; `hanhTrinh.ts:412`; `loaiYeuCau.ts` 300, 392; `chonPa.ts:119`; web `CapNhatTuan` 454, `CasePanel` 938, 1036, 1061, 1720, `BanGiaoCase` 95, `BangHoSoLop` 575, `PaDangChay` 71, `KhoiChonPa` 21, `KhoiCasePa` 50. Hàm nào chỉ nhận `kind` thì nhận thêm mô tả. Chỗ chỉ gặp PA quy chế hoặc PA đề xuất đổi thì để nguyên. `mywork.ts:981`, `viecDaXong.ts:634` để Việc 10.
- [ ] **Phép đỏ** `39b-2c`: `caseDetail`, thẻ `de_xuat_pa`, Hành trình của PA trên không còn chữ "Khác" làm tên.
- [ ] **Web:** `OKhac` nhận `toiDa?: number` (mặc định 200, vi phạm giữ); có `toiDa` thì đếm "12 / 40" cạnh ô. `FormPa`: nhãn "Tên phương án", `toiDa={40}`; `giaTriCuaPa` (`paDongBo.ts:282`) tách tên vào `ghiRo`.
- [ ] KIỂM xanh. Commit `39b: tên phương án khi chọn Khác`.

### Việc 3 · Dòng "Bài / dạng bài + kết quả"
- [ ] **Hàm** (`baiLam.ts`): `type DongBai = { bai: string; kq: string }` · `chuanHoaBai(vao: unknown): DongBai[]` (bỏ dòng trống cả hai ô; mỗi ô ≤ 200 ký tự, ≤ 20 dòng, quá thì ném câu tiếng Việt) · `docBai(raw: unknown): DongBai[]`.
- [ ] **Lưu:** `metrics` = `[...dòng điểm, ...dòng bài]`; `parseMetrics` chỉ trả phần tử có `skill`. Thân `updateResult` thêm `bai?: unknown`; `chuKetQuaTuan` trả thêm `bai`; `suaChuKetQua` gửi `bai` thì thay dòng bài, giữ dòng điểm. `caseDetail().followups[]`, `moSuaKetQua().giaTri` và nháp (`luuNhapKetQua`, `docNhapKetQua`, `NhapMayChu`) thêm `bai`.
- [ ] **Phép đỏ** `39b-3a`: ghi `[{ bai: 'Matching Headings', kq: '4/7, trước 2/7' }, { bai: '', kq: '' }]` thì đọc lại một dòng, `metrics === null`; biểu đồ tiến bộ của HV không thêm điểm nào; lần ghi cũ `[{ skill: 'reading', score: 32, total: 40 }]` đọc như trước và `bai` rỗng; sửa Nhận xét không gửi `bai` thì dòng bài còn.
- [ ] **Gợi ý:** `goiYBai(p: Principal, caseId: number): string[]`, đường `GET /cases/:id/goi-y-bai`, quyền như `caseDetail`. Một câu: `bai` của 300 lần ghi mới nhất cùng `topic`; giữ chữ do chính người xem gõ hoặc có ở từ hai Case; tối đa 20, không trùng hoa thường. Chỉ trả `bai`, không trả `kq`.
- [ ] **Phép đỏ** `39b-3b`: chữ GV khác gõ ở một Case duy nhất không ra; ở hai Case thì ra; Case Listening không ra chữ của Reading; người không xem được Case thì 403.
- [ ] **Web:** `DongBai({ ds, dat, caseId }: { ds: DongBai[]; dat: (x: DongBai[]) => void; caseId: number })`: hai ô một dòng, ✕, "+ Thêm dòng", `datalist` chỉ gọi đường gợi ý khi bấm vào ô lần đầu. Gắn dưới ô Nhận xét của form Kết quả đang có.
- [ ] KIỂM xanh. Commit `39b: dòng bài đã làm trong kết quả PA`.

### Việc 4 · Tiếp tục, nội dung cho đợt tới
- [ ] **Hàm** (`planRevisions.ts`): `noiDungTiepTuc(p: Principal, iv: any, noiDung: unknown): DieuChinhPA | null` (không gửi, hoặc `giongMau` với bản cũ: null; PA "Khác": ghép lại tên) · `apDungDieuChinh(iv, patch, ctx)` nhận thêm `ctx.source?: 'adjust' | 'tiep_tuc'` · `noiDungKy(revs: any[], f: { id: number; created_at: string }, hienTai: string | null): string | null` (dòng revision đầu tiên gắn với lần ghi này hoặc ghi sau nó thì lấy `old_description`; không có thì `hienTai`).
- [ ] **Máy chủ:** `updateResult` nhận `noiDung?: string`, chỉ khi `decision: 'keep'`; `next_step` vẫn `continue`; `reason` = hằng `LY_DO_TIEP_TUC = 'Nội dung cho đợt tới'`. `caseDetail().followups[].noiDungKy`. `NGUON_SUA_PA.tiep_tuc = t('Nội dung đợt tới')`. Nháp thêm `noiDung?`.
- [ ] **Phép đỏ** `39b-4a`: PA nội dung A; lần 1 `keep` + B; lần 2 `keep` không gửi `noiDung`. `description === B`; một dòng revision `tiep_tuc`, `followup_id` = lần 1; `noiDungKy` lần 1 là A, lần 2 là B.
- [ ] **Phép đỏ** `39b-4b`: `keep` + B rồi `hoanTacKetQua`: `description === A`, 0 dòng revision, nháp có `noiDung === B`. Gửi A có thêm nhãn trống: 0 dòng revision, không lỗi "phải đổi ít nhất một thứ".
- [ ] **Phép đỏ** `39b-4c`: thân cũ `decision: 'adjust'` (số buổi, người) vẫn lưu như trước.
- [ ] KIỂM xanh. Commit `39b: Tiếp tục với nội dung mới, kỳ cũ giữ nguyên`.

### Việc 5 · Kết thúc PA cần Head duyệt (N494, N495 ⑮)
Hai cửa, một thẻ `ket_thuc_pa`: form Kết quả PA, và "Kết thúc sớm…" ở thẻ PA quy chế.
- [ ] **Shared:** `PLAN_DECISIONS`, `NEXT_STEPS` thêm `'xin_ket_thuc'`; `decisionToStep('xin_ket_thuc')` = `{ mode: 'monitor', nextStep: 'xin_ket_thuc' }`; nhãn "Kết thúc PA", `NEXT_STEP_LABEL` "Xin kết thúc PA". `NEXT_STEP_LABEL.continue`, `PLAN_DECISION_*.keep` thành "Tiếp tục".
  `quyetDinhChoPa(pa: { preset: boolean; mienPhi?: boolean }, lanCuoi: boolean): PlanDecision[]`: PA thường `['keep', 'replace', 'ask_manager', 'xin_ket_thuc']`; PA quy chế bỏ `replace`, nút "Thay PA" của nó mở form "Đề xuất PA khác" (`deXuatPa`, Head duyệt) như nay; Bổ trợ miễn phí bỏ `xin_ket_thuc` (kết thúc ở thẻ PA vì còn Mini Test). `nhomQuyetDinh` trả `tren: ['keep', 'adjust']`, còn lại vào `dieuChinh`.
  `decisionsFor(outcome)` luôn có `xin_ket_thuc`: "Không tiến bộ", "Kém hơn", "Chưa đủ dữ liệu" đều xin được. Chữ quy chế (`quyCheGhiKetQua`): `xin_ket_thuc` → "Head duyệt xong thì PA kết thúc"; bỏ câu "Chỉ kết thúc khi Tiến bộ rõ hoặc Tiến bộ một phần".
- [ ] **Máy chủ, `updateResultGoc`:** web luôn gửi `xin_ket_thuc`, lý do ≥ 8 ký tự; máy chủ chia theo quyền.
  Không có `CASE_APPROVE`: chạy như `continue` (PA vẫn chạy), rồi `guiKetThucPa(conn, iv, c, { nguoiXin, lyDo, followupId, ngay })`.
  Có `CASE_APPROVE`: đổi thành `mode: 'end'`, `nextStep: 'complete'`, `completedOn` = ngày ghi, PA khép ngay, không ra thẻ, không hỏi "Vẫn lưu?" theo mức.
  Người không có quyền mà gửi `decision: 'end'` hoặc `{ mode: 'end', nextStep: 'complete' }` (trình duyệt bản cũ): 400 "Kết thúc PA cần Head duyệt, tải lại trang." Giữ hai ngoại lệ: GV cũ (N71), Bổ trợ miễn phí theo `ketThucSom`. Chỗ chặn PA quy chế (`cases.ts:4560`) đổi từ tra `quyetDinhChoPa` sang so thẳng `replace`: thân cũ `adjust` vẫn nhận, GV gửi `replace` vẫn 400. `vaoSuaKetQua` coi `xin_ket_thuc` trên lần ghi `end` cũ là giữ lựa chọn.
- [ ] **Máy chủ, `ketThucPaQuyChe(p, interventionId, { lyDo })`** (đường `POST /interventions/:id/ket-thuc` giữ nguyên): các phép kiểm hiện có giữ (GV phụ trách, GVCN, Head; PA quy chế đang chạy; lý do 8 đến 500 ký tự). Có `CASE_APPROVE` thì khép như nay; còn lại gọi `guiKetThucPa` với `followupId: null` và PA không đổi. Trả `caseDetail` ở cả hai nhánh.
- [ ] **Hàm chung** (`cases.ts`): `guiKetThucPa(conn: any, iv: any, c: any, o: { nguoiXin: number; lyDo: string; followupId: number | null; ngay: string }): void` = `taoYeuCau` loại `ket_thuc_pa`, `doiTuongLoai: 'intervention'`, `duLieu: { followupId }`; đã có thẻ chờ thì `boSungYeuCau`.
  `khepPaSom(conn: any, iv: any, c: any, o: { nguoi: number | null; lyDo: string }): void` tách từ `ketThucPaQuyChe`: đóng thẻ đổi PA, huỷ PA mới của thẻ đó, `completed` / `ket_thuc_som`, mốc, Hành trình, `dongBoTrangThaiCase`.
  `dongKhepPa(paId: number, caseId: number): DongChup[]` là một danh sách chụp cho cả hai nơi: PA và PA mới đang chờ của thẻ đổi PA (sửa), thẻ đổi PA (sửa), chuông `duyet_ket_qua:` / `tu_duyet:` của thẻ đó (cả hai), `case_milestones`, `journey_events` (thêm). `ketThucPaQuyChe` dùng qua `chayCoChup` rồi `luuGhiDao` như nay; `prQrl2cPa` phải xanh nguyên.
- [ ] **Thẻ** (`DINH_NGHIA_LOAI`): `khiDuyet` gọi `khepPaSom`; `tuDuyetKhiHet: [CASE_APPROVE]` (N334: quá hạn thì theo người gửi); `khiTuChoi` không đổi PA; `dao.duyet` = `dongKhepPa`; `dao.sau` gọi `dongBoTrangThaiCase`; `dao.tuChoi: () => []`; `khiRut: () => {}`, `hoanTacRut: {}`; `chet` khi PA không còn `started` hoặc Case `done`. `nap` như `xin_y_kien`, thẻ không có `followupId` thì lấy lần ghi gần nhất của PA. Chữ theo khung `ktpa`: tiêu đề "Kết thúc PA · {kỹ năng}", tên PA, lý do, kết quả gần nhất, "Nếu duyệt: PA dừng từ ngày duyệt, Case còn mở". `LOAI_YC_META`: `hoc-thuat`, `duyet-tu-choi`, `HAN_DUYET_NGAY`, `theoCauHinh: true`, `hangLoat: false`.
- [ ] **Chỗ liệt kê loại phải thêm:** `cases.ts` 2158, 2167, 5131 (`nguCanhSuaKetQua`: `the`), 5206, 5250; `paKhopLanGhi`, `quyetDinhCuaLanGhi`; `loaiYeuCau.ts:582`; `quyCheVanHanh.ts:128`; `TheYeuCau.tsx:115` (`chiRut`). Thay PA, lần cuối, Head tự khép: đóng luôn thẻ `ket_thuc_pa` còn chờ của PA (`chotYeuCau`, `tu_dong`), không đợi lần quét.
- [ ] **Web:** `caseDetail().interventions[].theKetThuc: { id, lyDo, cuaToi } | null`. Còn thẻ chờ: nhãn PA "Chờ Head duyệt", dòng "Kết thúc PA · {lý do}" + Rút, ẩn "Kết quả kế" và "Kết thúc sớm…" (`nutDongPa`); kỳ tới hạn trong lúc chờ vẫn ghi được. `KetThucSom`: người không có `viewer.canApprove` thấy nút "Gửi Head duyệt", xong báo "Đã gửi Head duyệt · Hoàn tác" (Hoàn tác = Rút); Head giữ nút và Hoàn tác như nay.
- [ ] **Phép đỏ** `39b-5a`: GV gửi `xin_ket_thuc` với từng mức `partial`, `unchanged`, `worse`, `insufficient`: PA `started`, `cycle_no` tăng 1, một thẻ `cho`, `decisionBlockedReason(mức, 'xin_ket_thuc') === null`. Lý do 7 ký tự: 400. GV gửi `end`: 400, PA không đổi. GV gửi `replace` cho PA quy chế, hoặc `xin_ket_thuc` cho Bổ trợ miễn phí: 400. Head gửi `xin_ket_thuc` + `worse`, PA thường và PA quy chế: `completed` ngay, 0 thẻ, không ném `canXacNhan`.
- [ ] **Phép đỏ** `39b-5b`: Head duyệt thẻ của mức `insufficient`: `completed`, `closed_reason === 'ket_thuc_som'`; `huyQuyetDinh`: PA `started`, thẻ `cho`, 0 mốc `ket_thuc_pa`. Từ chối: PA vẫn chạy, người gửi nhận chuông có lý do. Quá hạn (`quetYeuCau`): PA khép, thẻ ghi `LY_DO_TU_DUYET`. Rút: thẻ `tu_dong`, PA chạy.
- [ ] **Phép đỏ** `39b-5c`: thẻ chờ mà GV Thay PA ở kỳ sau: thẻ `tu_dong` ngay, Head bấm Duyệt sau đó bị từ chối và PA không đổi. Hoàn tác lần ghi khi thẻ còn chờ: thẻ đóng; khi Head đã duyệt: 400 có chữ "Huỷ quyết định". GV chi nhánh khác duyệt: 403.
- [ ] **Phép đỏ** `39b-5d` ("Kết thúc sớm…", PA quy chế đã xác nhận): GVCN, rồi GV phụ trách, gửi "HV đổi lịch, ngừng PA này.": PA `started`, một thẻ `cho`, `followupId` null, 0 mốc `ket_thuc_pa`; gửi lần hai: vẫn một thẻ, lý do có "Bổ sung". GV ngoài PA: 403, 0 thẻ. Lý do "ngắn": 400. Head: `ket_thuc_som` ngay, 0 thẻ, `hoanTacKetThucPa` chạy như cũ. PA đang có thẻ đổi PA chờ, Head duyệt kết thúc: thẻ đổi PA `tu_dong`, PA mới `cancelled`; `huyQuyetDinh` rồi so mọi bảng: bằng ảnh trước khi duyệt.
- [ ] KIỂM xanh. Commit `39b: Kết thúc PA, Kết thúc sớm gửi Head duyệt`.

### Việc 6 · Kết quả cuối trong một lần lưu
- [ ] **Thân:** `updateResult` thêm `cuoi?: { ket: 'ket_thuc'; muc?: string } | { ket: 'theo_doi'; moTa: string; nhom?: string[]; luc?: string | null; paMoi: <cùng kiểu với newPlan> }`, chỉ nhận khi `lanCuoi` và PA không phải Bổ trợ miễn phí (Mini Test đạt vẫn tự kết thúc Case, chưa đạt thì Case để mở, như nay).
- [ ] **Kết thúc Case:** sau khi khép PA, gọi `closeCaseOutcome` trong cùng giao dịch: mức suy từ Tiến triển (cùng nhãn ở `CASE_OUTCOME_LABEL`), kết luận = Nhận xét. "Chưa đủ dữ liệu" không có mức tương ứng nên phải gửi `muc`. Quyền theo `canCloseCase`.
- [ ] **Tiếp tục theo dõi:** gọi `suaCaseGoc` với mô tả mới (Case MT: `observation`; còn lại: `summary`), rồi PA mới. Cùng loại với PA đang ghi (trừ "Khác"): không khép PA, `next_step = 'continue'`, nội dung qua `noiDungTiepTuc`, mốc qua `keoMoc` (`chonPa.ts:82`) theo lượt MT mới nhất của Case. Khác loại: PA cũ khép `het_moc`, `recordIntervention` PA mới; "Khác" thì chờ Head như nay.
- [ ] **Hoàn tác:** bọc phần đi kèm bằng `chayCoChup`, lưu `ghi_dao` loại `ket_qua_cuoi`, bảng `case_interventions`, id PA. `banCuoiCua(conn: any, f: { intervention_id: number; created_at: string }): BanGhiDao | null` chỉ nhận bản có `luc` ≥ `created_at` của lần ghi. `hoanTacKetQuaGoc` gọi `daoLai` bản đó trước, rồi `daoKetQua`; Case đã được mở lại bằng nút khác thì bỏ qua bản chụp. Web bỏ lần gọi `/cases/:id/outcome` và `/mo-lai`.
- [ ] **Sửa lần cuối** (khung cho đổi lại lựa chọn): `moSuaKetQua().giaTri.cuoi` đọc từ Case và bản `ket_qua_cuoi` (PA mới = dòng thêm trong bản đó). Chỉ đổi chữ: không đảo gì. Đổi mức, đổi Kết thúc / Tiếp tục theo dõi, đổi Mô tả hoặc PA mới: `daoLai` bản đó, `daoKetQua`, `updateResult` với `cuoi` mới, cùng một giao dịch, không hỏi "mở lại Case". PA mới đã có kết quả hoặc hết bản chụp (30 ngày): `chanDoi`, chỉ sửa chữ.
- [ ] **Xoá kết quả** (khung: PA mới rời Case, kỳ đó chờ ghi lại): lần ghi đã Thay PA hoặc lần cuối có PA mới thì gỡ PA mới bằng `goPaTrongTx(conn, paMoi, the, chup.tep, chup)` trong cùng mục Thùng rác, thay câu chặn ở `cases.ts:2165`; tiếp cùng loại thì trả `followup_due`, `moc_quy_che`, `moc_tu_luot` theo bản `ket_qua_cuoi`; Mô tả giữ. PA mới đã có kết quả hoặc Head đã trả lời: 400 như nay. Lần có Mini Test: vẫn dùng Sửa kết quả như nay.
- [ ] **Phép đỏ** `39b-6a` (PA mẫu của việc này: `preset = 1`, đã xác nhận, `followup_due` = hôm qua, để lần ghi là lần cuối): `ket_thuc` + "Tiến bộ rõ": Case `done`, `outcome === 'much_better'`; người ghi không có `canCloseCase`: 403 và không dòng nào đổi (đếm `case_followups` trước và sau). Sửa Tiến triển sang "Tiến bộ một phần": Case vẫn `done`, `outcome === 'improved'`. `hoanTacKetQua`: Case chưa `done`, PA `started`, không ném `canXacNhan`.
- [ ] **Phép đỏ** `39b-6b`: `theo_doi`, PA `self_study` sang `tutor`: mô tả mới, PA cũ `het_moc`, PA mới `started`, Case vẫn mở, đúng một PA chạy. Mô tả chỉ có nhãn: 400, không đổi gì. `luc` cũ: 409. Hoàn tác: ảnh `sos_cases`, `case_issues`, `case_interventions` bằng ảnh trước khi ghi (bỏ `updated_at`, `nhap_ket_qua`).
- [ ] **Phép đỏ** `39b-6c`: `theo_doi` cùng loại: số PA không đổi, `followup_due` mới muộn hơn mốc cũ, một dòng `tiep_tuc`; Xoá kết quả: `followup_due` về mốc cũ. Case còn PA khác chạy: `caseDetail` không cho hỏi kết thúc (`paCuoiHoanThanh` sai).
- [ ] **Phép đỏ** `39b-6d`: sửa lần cuối từ `ket_thuc` sang `theo_doi` + `tutor`: Case mở, một PA `tutor` chạy; sửa ngược lại: PA `tutor` mất, Case `done`. PA `tutor` đã có kết quả: đổi lựa chọn 400, sửa Nhận xét vẫn lưu. Head Xoá lần ghi Thay PA: PA mới vào Thùng rác, PA cũ `started`; Khôi phục: mọi bảng bằng ảnh trước khi xoá.
- [ ] KIỂM xanh. Commit `39b: kết quả cuối, kết thúc Case hoặc theo dõi tiếp trong một lần lưu`.

### Việc 7 · Hoàn tác lần sửa (A10)
- [ ] **Hàm** (`hoanTacKetQua.ts`): `dongKetQuaPa(sid: number, caseIds: readonly number[]): DongChup[]`, bảng cha trước bảng con: `sos_cases`, `case_issues`, `sos_case_history`, `case_milestones`, `case_interventions`, `case_followups`, `case_followup_buoi`, `case_intervention_revisions`, `mini_test`, `journey_events`, `yeu_cau_duyet`, `attachments` của PA, `notifications` của Case và PA, `ghi_dao` loại `ket_qua_cuoi` của PA. `hoanTacSuaKetQua(p: Principal, paId: number)`; đường `POST /interventions/:id/hoan-tac-sua`.
- [ ] `suaKetQuaGoc` chạy trong `chupKhac(conn, dongKetQuaPa(...), fn)` rồi `luuGhiDao` loại `sua_ket_qua`, bảng `case_interventions`, id PA; bật `defer_foreign_keys` như `huyTrongTx`. Chỉ người vừa sửa, trong `HOAN_TAC_PHUT`, còn quyền ghi PA. Lần sửa có xoá tệp của PA thay: không xoá tệp trong kho (ghi `ponytail:` tệp mồ côi).
- [ ] Bỏ `thanHoanTacSua`, `kemHeQua` (`paDongBo.ts:239`) và chỗ gọi ở `CapNhatTuan`; `prDot27` chuyển sang đường mới, giữ mọi điều khẳng định về dữ liệu.
- [ ] **Phép đỏ** `39b-7a`: sửa Tiếp tục sang Thay PA, Thay PA sang Tiếp tục, Tiếp tục sang Xin hỗ trợ, Tiếp tục sang Kết thúc PA, lần cuối Kết thúc Case sang Tiếp tục theo dõi, đổi điểm Mini Test 13/20 sang 15/20: mỗi lần hoàn tác, ảnh các bảng trên bằng ảnh trước khi sửa (bỏ `updated_at`).
- [ ] **Phép đỏ** `39b-7b`: người khác hoàn tác: 403; lần hai: 409; đã ghi kỳ sau: 409 và không dòng nào đổi.
- [ ] KIỂM xanh. Commit `39b: lần sửa kết quả PA nào cũng hoàn tác được`.

### Việc 8 · Web: form Kết quả PA
Gọi skill `thiet-ke` trước (việc theo khung đã duyệt, không vẽ lại).
- [ ] Thứ tự: Tiến triển · Nhận xét (điền sẵn `MAU_KET_QUA_PA`, xoá hết chữ thì có "Lấy lại mẫu") · Bài đã làm · Mini Test · Quyết định · Ngày ghi. Chân: "Còn thiếu: …" · Lưu nháp · nút lưu: "Lưu"; "Lưu, gửi Head duyệt" khi có thẻ (Kết thúc PA của người không có quyền duyệt, PA mới loại Khác); "Lưu, kết thúc Case"; "Lưu và chạy PA mới". PA Tutor giữ dòng buổi, nhận xét ở từng dòng.
- [ ] Quyết định: `useState<PlanDecision | ''>(g?.decision ?? '')`, không chọn sẵn. **Tiếp tục** mở ô "Hướng cải thiện" có mã kỳ tới cạnh nhãn = `dienMau(moTaPa(pa), MAU_NOI_DUNG_PA)`, bắt buộc 8 ký tự chữ thật. **Điều chỉnh** mở ba nút Thay PA · Xin hỗ trợ Head · Kết thúc PA, không nút nào chọn sẵn; Thay PA không bày lại loại đang chạy; ô "Lý do", riêng Xin hỗ trợ Head là "Cần Head giúp gì"; Kết thúc PA gửi `xin_ket_thuc` ở mọi vai, không mờ theo Tiến triển. Đang ghi kết quả thì Nội dung ở thẻ PA chỉ đọc.
- [ ] Lần cuối: hai nút **Kết thúc Case** (chọn sẵn) · **Tiếp tục theo dõi** (ô Mô tả điền sẵn + `FormPa`), chỉ hiện khi `paCuoiHoanThanh`. Bỏ ô "Lưu xong thì hoàn thành Case" ở đây và ở `KetThucSom` (`CasePanel.tsx:1387`); bỏ `hoanThanhCaseBatSan`, `onCoOHt`, `oHtMo`.
- [ ] Sửa lần ghi cũ có `adjust`: hiện là Tiếp tục, gửi lại `adjust` với số buổi, người đã ghi và nội dung đang gõ. Sửa lần cuối: hai nút lần cuối hiện theo lựa chọn đã lưu, đổi được; `chanDoi` thì khoá và ghi lý do.
- [ ] Kỳ đã ghi mở ra có Nội dung PA của kỳ đó (`noiDungKy`), nhận xét, dòng Bài, lý do.
- [ ] Nháp máy chủ đang có của kỳ này mở ra đủ chữ, quyết định trống.
- [ ] **Phép đỏ** `39b-8`: `thanGuiKetQua` (hàm thuần tách từ `luu`, đặt ở `paDongBo.ts`) cho đúng thân ở bảy lựa chọn (Kết thúc PA + "Không tiến bộ" → `xin_ket_thuc`); chưa chọn quyết định thì danh sách thiếu có "Quyết định"; Nhận xét chỉ có nhãn thì thiếu "Nhận xét".
- [ ] Mở đúng màn một lần, chụp 1440 và 1280, sáng và tối; chạy `kiem.mjs --tu 1280 --bo 63,19` trên tệp vừa sửa. Commit `39b: form kết quả PA theo khung v75`.

### Việc 9 · Web: Mô tả Case, nội dung PA, nhận xét MT
- [ ] `OGoTuLuu` nhận `mau?: Mau`: ô trống thì điền `dienMau('')`, đếm bằng `chuThat`, chỉ có nhãn thì không tự lưu và `useBaoDangSua` không báo dở. Dùng ở `MoTaCase` (cả ô S chấm chéo) và Nội dung PA (`CasePanel.tsx:1159`). `FormPa`, `CaseSosControls`, `QuickReport` cùng cách; chữ cũ không nhãn thì để nguyên khi chỉ mở ra xem.
- [ ] Thẻ PA: tên theo `tenKhac`, PA "Khác" sửa tên tại ô "Tên phương án"; kỳ đã ghi có dòng Bài. `MetricPills` chỉ nhận dòng điểm. Số buổi và người đổi ngay ở thẻ như nay.
- [ ] `ONhanXet` nhận `mau?: Mau | null`; `MockDetailPage` và `HopNhapDiemHop` truyền `MAU_MO_TA_CASE` khi có điểm và điểm dưới kỳ vọng. Chỉ chèn lúc bấm vào ô trống; rời ô mà chỉ có nhãn thì ô về trống, không gửi. `thieuNhanXetMt` đếm bằng `chuThat`.
- [ ] **Phép đỏ** `39b-9`: `thieuNhanXetMt` với chữ chỉ có nhãn trả `'ghi-nhan-xet'`; lưu nhận xét MT chỉ có nhãn bằng API thì cột vẫn NULL và Case MT vẫn chờ mô tả; ô có chữ cũ không bị chèn nhãn.
- [ ] Chụp 1440 và 1280, sáng và tối. Commit `39b: nhãn mẫu ở Mô tả Case, nội dung PA, nhận xét MT`. Chốt PR 1: gộp `origin/main`, `npm run check` một lượt (PTA xếp lượt), tệp bàn giao.

### Việc 10 · Chốt PR 2
- [ ] Gộp `origin/main`; sửa `mywork.ts:981`, `viecDaXong.ts:634` theo `tenKhac`.
- [ ] Phép kiểm cũ đổi theo luật mới, ghi rõ từng phép trong mô tả PR: `prOv12e` (OV12e-2), `prOv13a` (OV13a-8: GVCN bấm thì ra thẻ), `prSos` ("N273 c18"), `prHoanThanhCase` (HTC-1, 2, 4, 5), `prFormPaGon` (FPG-4, 5), `prMotChoHoanThanh` (N116-1), `prDot27`; `dieuChinhPa`, `rkcCase`, `prOv7b`, `prSos`, `prLuiA2`, `prPa`, `prS3f`, `sosV3`, phần viết thẳng của `run.ts` ở chỗ GV gửi `end`: đổi người ghi thành Head, hoặc đổi sang `xin_ket_thuc` rồi Head duyệt. Không xoá phép về quyền, mất dữ liệu, hoàn tác.
- [ ] Chữ "Giữ nguyên" nghĩa là quyết định PA thành "Tiếp tục" ở web, `shared/huongDan/gv.ts`, bản Anh. "Giữ nguyên" ở Trả lại, Lịch Test giữ.
- [ ] Bản chép thật (K22): chép `D:\Github\pisa-mig\mig.sqlite` ra scratchpad, chạy mọi nhánh ở bảng Hoàn tác, so mọi bảng trước và sau (bỏ `audit_logs`, `ghi_dao`, `updated_at`, `nhap_ket_qua`).
- [ ] `tocDoDuong.ts`: số đo mới; `npm run check` một lượt (PTA xếp lượt), `khop-khac.md`, tệp bàn giao có mục "Để bấm thử cuối". `plan.md` 1.6: gắn "[N479, N494 SỬA]" vào OV-12e, N56 ⑤, GD-20d; "[N495 ⑮ SỬA]" vào N273 c18.

## 4. Thao tác cũ và mới

| Cũ | Mới | Theo |
|---|---|---|
| Giữ nguyên, chọn sẵn | Tiếp tục, không chọn sẵn, có ô Hướng cải thiện | N494 · `luat-moi.md` mục 3 |
| Điều chỉnh › Sửa PA này | Nhập vào Tiếp tục; số buổi, người sửa ở thẻ PA | N494 |
| Điều chỉnh › Thay PA, Xin hỗ trợ Head | Giữ | N494 |
| Kết thúc PA khép ngay, có ngày kết thúc | Trong Điều chỉnh, ghi lý do, Head duyệt, kết thúc từ ngày duyệt; Head tự ghi thì khép ngay | N494 |
| Kết thúc PA chỉ khi Tiến bộ rõ, một phần | Mức nào cũng xin được, Head quyết | N495 ⑮ |
| "Kết thúc sớm…" PA quy chế: GV, GVCN khép ngay | Cùng nút, cùng chỗ, thành gửi Head duyệt; Head khép ngay | N495 ⑮ |
| Xoá kết quả bị chặn khi đã Thay PA | Xoá được, PA mới chưa có kết quả vào Thùng rác cùng | khung màn 4, N37 |
| Ô "Lưu xong thì hoàn thành Case" | Bỏ; lần cuối chọn sẵn Kết thúc Case | N479, mục 3 |
| Hoàn thành Case ở Kết luận, Mở lại Case, Không cần theo dõi | Giữ | K11 |
| Đề xuất PA khác (PA quy chế), Xếp bù, Mở lại PA | Giữ | K11 |
| Nháp, Lưu và sang kỹ năng tiếp, Hoàn tác, Sửa, Xoá kết quả | Giữ; Hoàn tác thêm cho lần sửa | K5, A10 |
| Tên đề xuất 200 ký tự | Tên phương án 40 ký tự; tên cũ giữ nguyên | N494 |
| Mô tả, nội dung ô trống có chữ gợi ý mờ | Nhãn điền sẵn | N479, N494 |

## 5. Năm chỗ dễ sai

1. Ô tự lưu sau 1 giây: nhãn vừa chèn bị coi là chữ mới và lưu thành Mô tả. → `39b-1b`, `39b-9`.
2. Dòng Bài nằm chung cột với điểm tự chấm: biểu đồ và nhãn "cô chấm" đọc nhầm thành điểm. → `39b-3a`.
3. Sửa hoặc Tiếp tục trên PA "Khác" ghi đè cả `description`, mất tên. → `39b-2b`, `39b-4a` chạy thêm với PA "Khác".
4. PA khép mà Head không biết: trình duyệt bản cũ gửi `end`, hoặc nút "Kết thúc sớm…" ở thẻ PA. → `39b-5a`, `39b-5d`.
5. Tiếp tục theo dõi lỗi giữa chừng để lại Case không có PA, hoặc sửa, hoàn tác được một nửa. → `39b-6a`, `39b-6b`, `39b-6d`, `39b-7b`.

## 6. Tốc độ + compute

- Ghi số câu trước và sau, đo như `tocDoDuong.ts`: `POST /interventions/:id/result`, `POST /followups/:id/sua` (trần 97, sửa chữ 76), `POST /followups/:id/hoan-tac` (trần 108), `GET /cases/:id`.
- `GET /cases/:id`: không thêm câu; `noiDungKy` tính từ lịch sử đã nạp, `theKetThuc` từ thẻ đã nạp.
- Lần cuối: từ hai request còn một. Đường mới có trần: `goiYBai` (một câu, chỉ khi bấm vào ô), `hoanTacSuaKetQua`.
- `chupKhac` thêm hai lượt đọc cho mỗi bảng ở lần Sửa: gửi gộp bằng `docTruocGhi`, đo số vòng đi về Turso.
- `/my-work`: không đổi số câu.

## 7. Câu đã quyết

| # | Câu | Kết quả |
|---|---|---|
| ① | "Kết thúc sớm…" ở thẻ PA quy chế qua Head, chung thẻ `ket_thuc_pa` | Đã chốt, chủ SP 26/12 (N495 ⑮) |
| ② | Head tự kết thúc PA thì khép ngay, vẫn ghi lý do | Đã chốt, PTA 26/12 |
| ③ | "Không tiến bộ", "Kém hơn", "Chưa đủ dữ liệu" được xin kết thúc PA | Đã chốt, chủ SP 26/12 (N495 ⑮) |
| ④ | Chia hai PR | Đã chốt, PTA 26/12 |
| ⑤ | PR 2 chạy `/security-review`, `/code-review high` | Đã chốt, PTA 26/12 |

**Giữ như nay vì chưa ai bảo đổi:** Bổ trợ miễn phí kết thúc sớm bằng Mini Test hoặc "Không làm Mini Test" (Head nhận thẻ Báo), không ra thẻ `ket_thuc_pa`. "Mở lại PA" vẫn cho GV phụ trách và GVCN, kể cả PA do Head tự kết thúc ở thẻ PA (chủ SP chốt N499 ③).

## 8. PR 3 · 39b-3: đổi lớp, quay lại học thì hạn tính lại (N499 ⑤, câu nhỏ 1 và 5; thêm lúc rà 26/12)

Nhánh `claude/dot-39b-3-quay-lai-hoc`, chạy lúc nào cũng được, không đụng tệp web của PR 1, 2. Opus 5.6 · high (B: Sonnet 5.6 · xhigh). Không đổi quyền, không đổi màn. Không migrate; thấy phải migrate thì dừng và báo.

- [ ] **Việc 11 · Kỳ Kết quả PA kế đủ 4 tuần.** HV đổi lớp (đúng ngày vào lớp mới) hoặc quay lại học: PA đang chạy có hạn kế = lưới 4 tuần tính từ ngày đó, không giữ mốc `ky_4_tuan_tu` cũ (`cases/hanChuyenLop.ts`, `cases/sosAuto.ts:235`, `shared/domain/week.ts` `hanKyGhiKetQua`). Đọc xem nay đường nào đã tính lại, đường nào chưa. Giữ: PA quy chế theo mốc quy chế · PA 1 buổi (1 tuần) · Bổ trợ miễn phí · Case ở lại GV cũ tới kỳ cuối (N219, N465): kỳ GV cũ đang nợ vẫn hạn cũ. Hoàn tác trả đúng hạn, đúng mốc.
- [ ] **Việc 12 · Hạn Thêm PA tính lại khi quay lại học.** Case chưa có PA: `han_them_pa` tính từ ngày quay lại bằng hàm đang dùng cho đổi lớp (`reset_case:han_them_pa`, `hanChuyenLop.ts:30`).
- [ ] **Việc 13 · Quay lại học bỏ quyết định Bảo lưu / Dừng học đã tới tuần.** `students/trangThaiHv.ts` `quayLaiGoc`, `chayHenQuayLai`; quyết định ở `classes/lenhChuyen.ts`. Không để HV vừa quay lại đã bị đưa về Tạm dừng. Hoàn tác Quay lại học trả quyết định về như trước, dùng bản chụp có sẵn của 37a (`ban-giao-37a.md` ý 2, `chupKhac`). Quyết định chuyển lớp giữ cách 37a.
- **Phép kiểm (đỏ trước), tệp `prDot39b3.tests.ts`:** đổi lớp giữa kỳ, đổi lớp khi đang nợ kỳ, quay lại sau 6 tuần, quay lại rồi đổi lớp ngay; mỗi ca so hạn bằng ngày cụ thể · PA 1 buổi, PA quy chế, Bổ trợ miễn phí không đổi · đổi lớp rồi Hoàn tác, quay lại rồi Hoàn tác: mọi bảng như trước · hẹn quay lại do máy chạy đêm ra cùng kết quả với bấm tay · quyết định Bảo lưu đã tới tuần, chưa tới tuần · số câu SQL không tăng theo số Case.
- PTA khi nhận: `/code-review high`, thử trên bản chép thật (K22).
