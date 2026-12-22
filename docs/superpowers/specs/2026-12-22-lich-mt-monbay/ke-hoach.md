# Kế hoạch lệnh `sua-lich-mt` · Sửa lịch MT Monbay theo DSHS (N348)

> **Cho session code:** làm theo skill `superpowers:executing-plans`, đánh dấu ô `- [ ]`. Skill kèm: `karpathy-guidelines`, `ponytail` full, `superpowers:test-driven-development`. Đọc `thiet-ke.md` cùng thư mục trước: **luật 0–15 nằm ở đó, kế hoạch này không chép lại.** Đây là bản 5 (22/12 khuya: luật 0a–0c, xem Việc 2 `loaiDoi`).

**Mục tiêu:** một lệnh chạy trên bản chép dữ liệu: xem trước bảng cũ → mới, rồi `--lam` mới ghi. MT máy xếp về đúng tuần gốc trong DSHS; MT sắp tới (từ tuần sau) theo hết DSHS kể cả dời tay; MT dời tay từ tuần này trở về trước giữ tuần thi, chỉ sửa tuần gốc khi muộn hơn DSHS đúng 1 tuần; MT đã xoá y nguyên; ô Listening / Reading trống được điền từ pisa_students.

**Cách làm:** ba tệp tách theo việc: đọc hai tệp nguồn (hàm thuần) → tính kế hoạch sửa (chỉ đọc DB) → ghi trong một giao dịch rồi tự kiểm. Khuôn lệnh, cách từ chối DB từ xa, cách in: chép `runDongChiNhanh.ts`.

**Model:** Opus 5.6 · high (chủ SP 22/12: "có 5.6 rồi nhé"). Phương án B: Sonnet 5.6 · high.

**Nguồn:** `plan.md` N348, N204 ①, N221, N239, N130, N15. Số dòng theo `cdab8b36e`, tìm theo tên hàm nếu lệch. Bộ thử bằng Python của PTA không commit; số để đối chiếu ở Việc 4.

## Ràng buộc
- Có `TURSO_DATABASE_URL` → từ chối, trước khi nạp `db.ts` (K22, K25). Không chạy trên `D:\Github\pisa-mig\mig.sqlite`: chép ra scratchpad.
- **Không đưa vào repo:** DSHS, pisa_students, Excel, tên / ngày sinh / số điện thoại HV. Phép kiểm dùng HV bịa trong seed. Log in ra: số dòng DSHS + mã HV.
- Chi nhánh lấy theo tham số `MB`, không gắn cứng id. Chỉ HV của chi nhánh đó, lộ trình `active` có `route`, lượt `kind = 'mock'`.
- Tuần tính bằng `mondayOf` / `weekInfo` (`server/src/platform/week.ts`), không viết công thức mới. "Tuần này" = tuần của `demoToday()`.
- Phần sửa lịch không chuông, không việc mới. Không gọi `setSkillWeek`, `updateCycle`, `createAttempt`: chúng kéo tuần gốc, kéo MT khác, chặn cuối tuần và gửi chuông.
- `assessment_scores`: không `DELETE`; chỉ ghi vào ô Listening / Reading đang trống cả `band` lẫn `raw_score` (luật 15). Dòng đã có điểm y nguyên mọi cột.
- **Tốc độ + compute:** lệnh tay, không đường API nào đổi. Đọc theo lô (`json_each`), không câu nào nằm trong vòng lặp từng HV ở bước xem.

## Dễ hỏng nhất (mỗi dòng có phép kiểm ở việc ghi trong ngoặc)
1. MT người dời tay rồi máy kéo đi chỗ khác (đổi tuần bắt đầu, N221): là máy, về DSHS. Chỉ tuần thi đổi vì vắng, tuần gốc còn đúng chỗ người chọn: là tay, để yên (Việc 2).
2. HV vừa có điểm, vừa bị dời, vừa đổi lớp giữa lúc duyệt và lúc ghi (Việc 3).
3. Dồn số MT khi thêm ở đầu: `UNIQUE (cycle_id, attempt_no)` vỡ nếu đổi từ đầu, và số của lượt đã huỷ vẫn chiếm chỗ (Việc 3).
4. Hai HV trùng tên không dấu: nhầm hồ sơ, hoặc lấy điểm người này điền cho người kia (Việc 1, 2).
5. Ô tuần gõ lệch chuẩn: `JNUE`, `SEPT`, thiếu dấu cách, kèm "(W)" hay "Không có số lần test trong gói" (Việc 1).
6. MT đã xoá trên web vẫn mang `status = 'planned'`: dễ đọc nhầm thành MT máy xếp rồi dời / huỷ / dựng lại (Việc 2).
7. Điền điểm cũ mà sinh Case, việc, chuông hàng loạt (Việc 3).

---

### Việc 1: Đọc hai tệp nguồn

**Tệp:** tạo `server/src/ops/suaLichMtDoc.ts` · phép kiểm `server/src/tests/prSuaLichMt.tests.ts` (đăng ký trong `run.ts` cạnh `prDongChiNhanh`).

**Đưa ra:**
```ts
export type OMt = { cot: number; tuan: string /* Thứ Hai ISO */; kyNang: string[] | null; hetLuot: boolean; chu: string };
export type DongDshs = { dong: number; ten: string; sinh: string[] /* ISO; ô mơ hồ ngày / tháng thì hai giá trị */; lop: string; loTrinh: string; mt: OMt[]; oLa: string[] /* ô có chữ mà không đọc ra tuần */ };
export type LuotThi = { tuan: string; lop: string; duoiNgay: string | null /* 'dd/mm' ở đuôi tên */; listening: number | null; reading: number | null };
export function docDshs(buf: Uint8Array, trang: string): DongDshs[];
export function docLuotThi(csv: string): Map<string /* khoaTen */, LuotThi[]>;
export function khoaTen(ten: string): string;
export function docTuan(chu: string): string | null;
export function tuanVaoFt(loTrinh: string, tuanWeb: string): string | null;
```
Đã chốt: DSHS bắt đầu dòng 11; tên cột K, lớp cột I (trống thì H), lộ trình cột U, mười ô MT cột AQ–AZ; dừng ở dòng có "LINK DSHS" ở cột H. Cột ngày sinh dò theo tiêu đề; đọc tháng/ngày/năm trước, đọc ngày/tháng/năm được thì thêm vào `sinh`. pisa_students: bỏ bài Placement, bỏ dòng không thuộc lớp FT / REFIRE. Chỉ lấy lớp có `FT` hoặc `REFIRE`. Tuần `Wn THÁNG` = tuần thứ n có thứ Năm trong tháng. `Registered` là giờ UTC, cộng 7 giờ. `khoaTen`: bỏ dấu, bỏ ngoặc kép, bỏ đuôi ghi chú (Refire, Retake, tạm dừng, dừng học, quay lại, HS đã cọc), chữ thường.
`tuanVaoFt`: cột lộ trình có đoạn Normal / Pre Found đứng trước đoạn FT, và `tuanWeb` lệch đầu đoạn đó ≤ 1 tuần → trả tuần đầu đoạn FT; ngược lại `null`.

- [ ] Viết phép kiểm, chạy thấy đỏ:
```ts
assert.equal(docTuan('W1 JNUE 2026'), docTuan('W1 JUN 2026'));
assert.equal(docTuan('W4 DEC 2026'), '2026-12-21');
assert.equal(docTuan('W2SEPT 2026'), '2026-09-07');
assert.equal(docTuan('chờ xếp'), null);                       // và ô này nằm trong `oLa`
assert.equal(khoaTen('Đỗ  Văn "Bịa" (Retake Nói)'), khoaTen('Do Van Bia'));
// 'W5 DEC 2026 (W)' → kyNang ['writing'], hetLuot false · 'W1 NOV 2026 - Không có số lần test trong gói' → hetLuot true · '… Học KCK' → true
// Registered '2026-12-20T18:30:00Z' → tuần 2026-12-21 (đã sang thứ Hai giờ Việt Nam)
```
- [ ] Viết `suaLichMtDoc.ts` (dùng `xlsx` sẵn có cho cả hai tệp).
- [ ] Chạy: `npm run build:server`, rồi `$env:PISA_CHI_TEP='prSuaLichMt'; node dist-server/server/src/tests/run.js` → mọi dòng đạt.
- [ ] Commit `N348: đọc DSHS và lượt thi thật`.

### Việc 2: Tính kế hoạch sửa (chỉ đọc)

**Tệp:** tạo `server/src/ops/suaLichMt.ts` · cùng tệp phép kiểm.

**Đưa ra:**
```ts
export type DoiMt = { attemptId: number; soCu: number; soMoi: number; gocCu: string | null; gocMoi: string; thiCu: string | null; thiMoi: string | null; kyNang: string[] | null; viSao: string };
export type ThemMt = { so: number; goc: string; thi: string; kyNang: string[] | null };
export type SuaHv = { dong: number; studentId: number; cycleId: number; dau: string /* dấu vân tay */; doi: DoiMt[]; them: ThemMt[]; huy: { attemptId: number; viSao: string }[]; dien: DienDiem[]; batDau: { cu: string; moi: string } | null };
export type DienDiem = { attemptId: number | null /* null = MT vừa thêm, tìm theo `so` */; so: number; kyNang: 'listening' | 'reading'; band: number; tuan: string };
export type KeHoachSua = { homNay: string; hv: SuaHv[]; deYen: { dong: number; attemptId: number; goc: string | null; dshs: string | null }[]; canXem: { dong: number; cho: string; noiDung: string }[]; khongDien: { dong: number; so: number; kyNang: string; band: number; viSao: string }[]; daXoa: { dong: number; attemptId: number; dshs: string | null }[]; chuaCoLich: number[] };
export type LoaiDoi = 'tay' | 'may' | 'chi-goc';
export function tuanNguoiChon(lichSu: DongLichSu[]): string | null;
export function loaiDoi(chon: string | null, goc: string | null, thi: string | null): LoaiDoi;
export function daXoa(luot: LuotWeb): boolean;
export function ghepHv(d: DongDshs, hoSo: HoSoHv[]): HoSoHv | 'khong-thay' | 'nhieu';
export function luotCua(hv: HoSoHv, thi: Map<string, LuotThi[]>, trungTen: ReadonlySet<string>): LuotThi[];
export function ghepMt(tuanDshs: string[], luotWeb: LuotWeb[], thi: LuotThi[]): { tuan: string | null; luot: LuotWeb | null }[];
export function tinhSuaLichMt(maCn: string, dshs: DongDshs[], thi: Map<string, LuotThi[]>): KeHoachSua;
```

**`tuanNguoiChon`** (luật 0), đọc lịch sử cũ → mới, trả tuần của dòng có người làm gần nhất, không có thì `null`:
- `skill_week_set` / `week_set`: tay, trừ lý do bắt đầu bằng `Dời theo`, `Lùi theo`, `Hoàn tác`, `Quay lại học`, `Nhập điểm`, `Theo tuần Final`, `Sửa theo DSHS` (bỏ qua, không xoá kết quả trước đó).
- `created` / `recreated`: tay, trừ lý do `Lịch MT mặc định`.
- `skill_unscheduled`: về `null`.
- Mọi dòng `actor_user_id` trống: bỏ qua.

**`loaiDoi`**: `chon` null → `may` · `goc = chon` → `tay` · `goc ≠ chon`, `thi = chon` → `chi-goc` (chỉ ghi `tuan_goc_id`) · còn lại → `may`.

**`tay` chỉ được giữ khi `(tuần DSHS ?? tuần thi trên web) ≤ tuần này`** (luật 0b). Từ tuần sau trở đi thì xử lý như `may` (luật 0a), kể cả ở phép "tuần đó đã có MT khác": MT dời tay sắp tới không chiếm chỗ.
**`tay` được giữ mà tuần gốc muộn hơn tuần DSHS đúng 1 tuần** (luật 0b): vào `doi` với `gocMoi` = tuần DSHS, `thiMoi = thiCu`, chỉ ghi `tuan_goc_id`. Các `tay` khác vào `deYen`.
**Bẫy chạy lại:** sau khi sửa, tuần gốc không còn bằng `chon`. MT nào tuần thi cũng đã khác vì vắng (dòng 24 MT4, 50, 86, 184, 211 MT1, 155 MT2) thì lần tính sau sẽ thành `may` và bị kéo cả tuần thi. Nên: sau dòng người chọn mà có dòng `Sửa theo DSHS` → `tay` luôn.

**`daXoa`** (luật 14): mọi kỹ năng `required = 0` và lịch sử có lý do "Xoá MT". Tách khỏi danh sách web TRƯỚC khi ghép, kèm tuần DSHS mà `ghepMt` (chạy với cả MT đã xoá) gán cho nó: tuần đó không được tính là thiếu ở luật 7.

**`ghepHv`**: cùng `khoaTen` và ngày sinh nằm trong `sinh`, lấy hồ sơ có lộ trình FT đang chạy; còn hai → `nhieu`. Không ai trùng ngày sinh mà cùng tên, cùng lớp chỉ có một → nhận. **`luotCua`**: `duoiNgay` có thì phải khớp ngày sinh; `trungTen` (tên có ≥ 2 HV trên toàn web, mọi chi nhánh) thì `lop` phải khớp lớp FT của HV.

**`ghepMt`** (quy hoạch động giữ thứ tự, giá nhỏ nhất). Giá ghép một cặp: MT có điểm L / R trùng lượt thi thật `e` → 0,25 mỗi tuần `e` muộn hơn tuần DSHS, 0,5 mỗi tuần sớm hơn · có điểm mà không khớp lượt nào → 0,3 × số tuần lệch · chưa điểm → 0,12 × số tuần lệch, trần 1,2; chưa có tuần → 0,3. Bỏ một MT DSHS: 1,3. Bỏ một MT web: 1,3, có điểm: 4. Sau cặp có điểm cuối cùng: ghép lần lượt theo thứ tự. **Bước cuối (luật 0c):** MT dời tay chưa điểm còn thừa → lấy tuần DSHS gần nhất, sớm hơn nó 0–4 tuần, đang ghép với MT đã xoá hoặc MT máy xếp chưa điểm; MT kia thành không có tuần DSHS. "Trùng lượt thi": có ít nhất một điểm bằng nhau, mọi điểm lệch ≤ 0,5, cách tuần thi trên web ≤ 6 tuần.

**Lộ trình cũ (ý 4 của chủ SP):** bỏ tuần DSHS và MT web đứng trước tuần bắt đầu mới. Ngoại lệ: tuần DSHS sớm hơn ≤ 2 tuần mà có điểm khớp lượt thi trong 2 tuần sau đó thì vẫn tính.

- [ ] Phép kiểm `tuanNguoiChon` + `loaiDoi`: dời tay → `tay` · dời tay rồi đổi tuần bắt đầu kéo cả gốc lẫn tuần thi (gọi thẳng `apLichMacDinh(…, { theoMoc: true, khongVeQua: true })` trên dữ liệu bịa; KHÔNG qua `updateCycle`, vì theo N351 chỗ đó chỉ kéo MT khi người đổi chọn "Dời MT theo") → `may` · dời tay rồi `Dời theo MT1` đổi cả hai → `may` · dời tay rồi vắng, gốc còn đúng → `tay` · gốc do máy, tuần thi do người → `chi-goc` · `Lịch MT mặc định` rồi máy dời vì vắng → `may` · tự tạo MT → `tay` · dời tay rồi `skill_unscheduled` → `may` · `Nhập điểm sớm — dời về tuần này` → `may`.
- [ ] Phép kiểm luật 0a, 0c: dời tay, DSHS từ tuần sau, lệch → cả tuần gốc lẫn tuần thi = DSHS · như vậy nhưng đã có điểm → chỉ tuần gốc · dời tay từ tuần sau, DSHS không ghi → huỷ · hai MT dời tay sắp tới đang nằm đúng tuần DSHS của nhau → đổi được cả hai · MT1 dời tay ở đúng tuần DSHS mà MT3 đã xoá đang giữ → MT1 nhận, không huỷ (ca dòng 29) · MT dời tay hẹn tuần này, hai MT máy xếp đứng trước → không huỷ MT dời tay (ca dòng 41).
- [ ] Phép kiểm luật 0b, DSHS là tuần này hoặc đã qua: dời tay muộn hơn DSHS 1 tuần → chỉ `tuan_goc_id` đổi · DSHS ghi tuần này, web hẹn tuần sau → tuần thi giữ · muộn 2 tuần, sớm 1 tuần → `deYen` · muộn 1 tuần rồi vắng, tuần thi muộn 2 tuần → tuần gốc về DSHS, tuần thi giữ, **ghi xong tính lại không còn gì để đổi**.
- [ ] Phép kiểm ghép: hai HV trùng tên khác ngày sinh → đúng người · hai hồ sơ cùng ngày sinh → `nhieu`; bỏ một → nhận cái còn lại · ngày sinh đảo ngày / tháng → vẫn nhận · điểm của người trùng tên ở chi nhánh khác không lọt vào `luotCua`.
- [ ] Phép kiểm `tinhSuaLichMt`: **mỗi luật 0–15 một ca**, thêm các ca: MT dời tay lệch DSHS và MT sau là máy kéo theo → chỉ MT sau về DSHS · MT1 đã xoá, DSHS có tuần của MT1 → không thêm, không dời MT2 vào tuần đó (ca dòng 12) · sáu lý do không điền của luật 15, mỗi lý do một ô · vắng tuần trước rồi thi bù → điền · tuần DSHS đã có MT dời tay khác → `canXem`, không đổi · DB trước = sau khi gọi (đếm dòng mọi bảng, mẫu `demHet` ở `prDongChiNhanh.tests.ts`).
- [ ] Viết hàm, chạy lại như Việc 1 → đạt.
- [ ] Commit `N348: tính kế hoạch sửa lịch MT`.

### Việc 3: Ghi

**Tệp:** `server/src/ops/suaLichMt.ts` (thêm) · cùng tệp phép kiểm.

**Đưa ra:**
```ts
export function vanTay(cycleId: number): string;   // chỉ: lớp đang học, lộ trình, tuần bắt đầu, từng MT (id, số, trạng thái, tuần gốc, tuần từng kỹ năng). KHÔNG có điểm.
export function ghiSuaLichMt(moi: KeHoachSua, duyet: KeHoachSua): { daSua: number; boQua: { dong: number; viSao: string }[] };
```
Chỉ ghi HV có trong cả `moi` và `duyet` với `dau` bằng nhau. Dấu khác → `boQua`, vẫn làm các HV còn lại. Ghi theo `moi` (vì có thể vừa có điểm: luật 2).

Thứ tự trong một `tx`, từng HV: tuần bắt đầu → huỷ → dồn số (từ số lớn về) → đổi tuần → thêm → điền điểm.
- **Tuần bắt đầu:** `UPDATE learning_cycles SET start_period_id`, một dòng `addJourney` "Đổi tuần bắt đầu học". Không chạy lại lịch mặc định.
- **Đổi tuần:** `attempt_skills.planned_period_id` của kỹ năng bắt buộc chưa huỷ, `plan_source = 'manual'` ở cả kỹ năng và lượt; `assessment_attempts.planned_period_id = thiMoi`, `tuan_goc_id = gocMoi`. MT có điểm: chỉ ghi `tuan_goc_id`.
- **Chỉ thi một kỹ năng (luật 10):** kỹ năng khác `required = 0`, `scope_reason = 'Sửa theo DSHS'`; kỹ năng đã có điểm thì không đụng.
- **Huỷ:** `status = 'cancelled'`, `cancel_reason = 'Sửa theo DSHS'`, `cancelled_at`; giữ số. Dọn những thứ gắn theo lượt bằng các câu trong `huyLuot`: tách phần thân giao dịch của `huyLuot` thành hàm dùng chung, không chép.
- **Thêm:** số đang thuộc một lượt đã huỷ không điểm → dùng lại dòng đó như `hoiSinhLuot`; ngược lại `INSERT` rồi `ensureSkillRows`. `lich_su` theo `laMtCu`.
- **Điền điểm (luật 15):** đọc lại ô ngay trước khi ghi, có `band` hoặc `raw_score` thì thôi (GV vừa nhập). Ghi `band`, `entered_by` NULL, `entered_at`, `nhap_dau_ngay = demoToday()`, `note = 'Điền từ pisa_students'`, xoá sáu cột `no_show_*` như nhánh `boDau` của `saveScore`; `attempt_skills.sit_status` `scheduled` → `sat` kèm `logSchedule`; `writeAudit` `score.edit` với `actorUserId: null`. KHÔNG gọi `saveScore` (cần người có quyền, tự dời tuần, tự bỏ huỷ). Xong các ô của một lượt: tuần thi trong 4 tuần gần đây (dùng chung phép so tuần của `luotSinhViec`) → `refreshOutcome(HE_THONG, attemptId)`, đưa hằng `HE_THONG` ở `absence.ts` ra dùng chung; cũ hơn → chỉ `lamMoiDiemBanChup` và đổi `status` lượt theo `resultOf`, không tín hiệu, không Case.
- **Sau mỗi lượt:** `logSchedule` hành động `week_set`, lý do `Sửa theo DSHS`, `actor: null`; `tinhLaiMtCu`; `capNhatConOCho`. Lô: `lamMoiDiemBanChup`. Một `writeAudit` cho mỗi HV, giá trị trước / sau.
- **Kiểm cuối trong cùng `tx`, sai thì ném lỗi để trả lại hết:** mọi ô đã có điểm trước khi chạy y nguyên từng cột, số ô mới có điểm = số ô `dien` đã ghi · MT trong `deYen` và `daXoa` y nguyên mọi cột trừ `attempt_no`, `updated_at` (và `status`, `kck_at_attempt` nếu vừa được điền điểm) · tính lại `tinhSuaLichMt` → HV vừa sửa không còn gì để đổi.

- [ ] Phép kiểm: ghi xong khớp từng luật · ô đã có điểm trước = sau · điền ô thi 2 tuần trước, dưới kỳ vọng → có Case đúng như GV nhập · điền ô thi 10 tuần trước, dưới kỳ vọng → 0 Case, 0 việc, 0 chuông, kể cả sau khi chạy các hàm quét đêm · GV vừa nhập ô đó sau bản duyệt → giữ điểm GV · chạy lần hai `daSua = 0`, số dòng lịch sử không tăng · **vừa có điểm** sau bản duyệt → vẫn sửa, giữ tuần thi · **vừa dời tay / đổi lớp / thêm MT** → `boQua`, HV khác vẫn sửa · thêm hai MT ở đầu lộ trình ba MT → số 1–5 liền, điểm và Case theo đúng `attempt_id` · dồn số qua một lượt đã huỷ không vỡ `UNIQUE` · ném lỗi ở kiểm cuối → DB như trước · huỷ rồi khôi phục trên web (`khoiPhucCua`) được · phần sửa lịch không thêm dòng nào ở bảng chuông và `tasks` · chạy lịch mặc định sau đó (`apLichMacDinh`) không dời, không tạo lại MT vừa huỷ.
- [ ] Viết hàm. Không đụng `learning_cycles.so_mt`: `apLichMacDinhLo` (`classes/schedule.ts`) thấy số MT đã có lượt, kể cả lượt đã huỷ, thì không tạo lại; phép kiểm trên giữ điều đó.
- [ ] Chạy `$env:PISA_CHI_TEP='prSuaLichMt,prDongChiNhanh'` và tệp phép kiểm của `huyLuot` (`grep -ln huyLuot server/src/tests`) → đạt.
- [ ] Commit `N348: ghi sửa lịch MT, tự kiểm rồi mới giữ`.

### Việc 4: Lệnh, bảng Excel, chạy trên bản chép thật

**Tệp:** tạo `server/src/ops/runSuaLichMt.ts` · sửa `package.json` (dòng `sua-lich-mt`, mẫu `dong-chi-nhanh`), `TRIEN_KHAI.md` (mục mới sau "Đóng một chi nhánh"), `CODE_MAP.md`.

```
npm run sua-lich-mt -- MB <DSHS.xlsx> <pisa_students.csv> --trang "THÁNG 122026" --ra <thư mục>                       (xem trước)
npm run sua-lich-mt -- MB <DSHS.xlsx> <pisa_students.csv> --trang "THÁNG 122026" --ra <thư mục> --lam <duyet.json>    (ghi)
```
Xem trước ghi vào `--ra`: `duyet.json` (`KeHoachSua`) và `sua-lich-mt.xlsx` bằng `dungXlsxSheet`, mười trang theo thứ tự: Đổi lịch · Để yên (dời tay) · Thêm MT · Huỷ MT · Tuần bắt đầu · Cần bạn xem · DSHS chưa ghi lịch · Điền điểm L R · Không điền điểm · MT đã xoá trên web. Thiếu `--ra`, thư mục không có, tệp không đọc được, hoặc không có trang tên đó → "Chưa làm gì cả" + in tên các trang có trong tệp (tệp hiện có cả "THÁNG 122026" và "THÁNG 12026" = tháng 1/2026, không tự đoán). `--ra` nằm trong repo → từ chối (có tên HV).

- [ ] Viết lệnh. Phép kiểm chạy bằng tiến trình con (mẫu `cp` ở `prDongChiNhanh.tests.ts`): có `TURSO_DATABASE_URL` → thoát 1, DB không đổi · không `--lam` → DB không đổi · `--lam` với tệp duyệt hỏng → thoát 1, DB không đổi.
- [ ] Chép bản 18/12 ra scratchpad, chạy xem trước với hai tệp ở `D:\Download\Claude stuff\Pisa tracking web\referrence`. **Đối chiếu số của PTA** (mốc tuần W4 DEC): 246 HV ghép được · 183 HV đổi lịch hoặc tuần bắt đầu (203 HV nếu tính cả 20 HV chỉ điền điểm) · tuần gốc 263 MT (65 là MT dời tay chỉ sửa tuần gốc: 55 đã qua, 10 của tuần này) · tuần thi 179 MT · MT dời tay sắp tới về DSHS 48 MT (28 HV) · thêm 47 MT (40 HV) · huỷ 14 MT (8 HV) · tuần bắt đầu 100 HV (bảng tay ghi 98, sót dòng 76, 79) · để yên 256 MT (76 khác DSHS) · đã xoá 28 MT (16 HV) · điền 182 ô (107 MT, 69 HV), không điền 16 ô · dồn số dòng 22, 33, 89. Bảng của PTA: chủ SP có `sua-lich-mt-monbay-5.xlsx`. Lệch → tìm ra từng HV lệch và nói vì sao, không chỉnh luật cho vừa số.
- [ ] Chạy `--lam`, rồi chạy lại xem trước → 0 HV đổi. Ghi số Case đang mở, số việc mở, số chuông trước / sau. PTA đo với 53 ô thi trong 4 tuần gần đây: +18 Case (16 tạm), +15 `viec_theo_doi`, +3 `viec_bao_ph`, +6 chuông; ô cũ hơn phải là 0. Khác thì nêu từng việc.
- [ ] Mở Kế hoạch Test và hồ sơ năm HV (dòng 22, 26, 29, 89, 199) trên bản chép đã sửa: tuần gốc, tuần thi, số MT đúng như bảng; không lỗi trên trang. Ảnh để scratchpad (K14).
- [ ] `npm run check` đầy đủ sau khi gộp main, theo lượt PTA xếp (K20).
- [ ] Mở PR. Mô tả: bảng `mã câu | trả lời | phép kiểm` theo `docs/pta/cau-hoi-logic.md` cho nhóm lịch MT và sinh việc (K19), kết quả đối chiếu số, danh sách chú thích `ponytail:`. Không merge.

## Ngoài đợt này
- Gộp hồ sơ trùng, sửa điểm nhập nhầm MT, 16 ô không điền: chỉ đưa danh sách.
- 17 MT đã xoá mà DSHS vẫn ghi: chủ SP chốt không dựng lại.

## Lúc cập nhật web (PTA nhắc chủ SP khi đến lượt, không phải việc của session code)
Lấy hai tệp mới nhất → xem trước trên bản chép mới nhất → chủ SP xem bảng → `--lam` ngay trên chính bản chép đó → rồi mới đưa lên. Sau migrate, trước khi khôi phục sang DB mới.
