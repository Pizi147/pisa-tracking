# 40a · Trang Test, khối "Thiếu điểm", ô chấm, hai lỗi Tổng quan

> Khung v75 đã duyệt (N506): màn 3 và 10. Làm từng việc một, phép kiểm đỏ trước; skill `thiet-ke` gọi đầu tiên, `karpathy-guidelines`, `ponytail` (lite ở giao diện). Tên hàm đọc ở nhánh gộp 39 lượt 1 (`1c231c48d`); lệch dòng thì tìm theo tên.

## 1. Đích
GV mở Test là thấy ngay bài của mình, đúng tuần. Head, GĐCN, Admin và GVCN (lớp chủ nhiệm) mở một thanh là biết lớp nào, GV nào còn thiếu bài gì, bấm là tới đúng chỗ. Ô chấm không còn nút nổi che chữ.

## 2. Cách làm và vì sao
- **Thiếu điểm không viết luật đếm mới.** `noDiemKemTuan` (`worklist/scoreDebt.ts`) đã trả từng ô còn nợ kèm tuần thi, người giữ, cờ Speaking chung, hạn; đã xử lý đổi GV, giao việc, HV dừng học, lớp cũ (N476). Nó lọc sẵn bằng chỉ mục `o_cho_tu` (lượt còn ô chờ tới hôm nay) rồi mới nối HV: đúng ý phiếu giảm dòng đọc. Chỉ thêm tên HV, tổng HV, tuần.
- **Máy chủ trả một danh sách phẳng, web gập ra hai góc** bằng một hàm thuần ở `shared`. Đổi góc không gọi lại máy chủ.
- **Trang Test giữ khung `LichTestTab`,** bỏ dải số và lọc một lớp. `lichTest` đang tính sẵn `chamTuanNay` (bài tuần trước) mà web không vẽ: dùng luôn, 0 câu thêm.
- **Ô chấm** chỉ đổi chỗ nút. Đường lưu, luật vắng, Hoàn tác giữ nguyên.

| PR | Nhánh | Gồm | Cần trên main |
|---|---|---|---|
| **40a-1** | `claude/dot-40a-1-trang-test` | Việc 1 đến 7 | 39a-2, 39a-3 |
| **40a-2** | `claude/dot-40a-2-o-cham` | Việc 8 đến 10 | 40a-1 |

- Model Opus 5.6 · high. Phương án B: Sonnet 5.6 · xhigh. Migrate: **không**.
- Quyền: **có đổi** ở 40a-1. GVCN xem Thiếu điểm của lớp mình chủ nhiệm, kể cả kỹ năng người khác dạy. PTA chạy `/security-review`. 40a-2 không đổi quyền.
- Đã vào main: 33a, 33d, 35d, 37d. Không chạy cùng: 39a, 39c, 40c (`index.css`), 41a, 41c, 42b.
- **Không làm:** dòng Chấm Test ở Công việc, Admin (39a-2) · bài quá 30 ngày (41a, chỉ chừa một dòng cuối khối; nay các bài đó vẫn đếm bình thường) · Mock Test và nút Chấm Test ở Hồ sơ Lớp (42b) · cột ô chấm ở Hồ sơ HV (42d).

**Đọc:** `ke-hoach.md` mục 3, phiếu 40a · `../2026-12-26-gop-y-v75/` `lan-2.md` C, `lan-3.md` C, `lan-4.md` C, `lan-5.md` 1, `lan-7.md` 5 · `plan.md` N471, N475, N476, N478 (4, 5), N484, N494 (1), N495 ⑬, N496 ⑨ ⑫ ⑭, N506 · `DESIGN.md` T1 đến T7 · khung `thiet-ke/v75/y/c-3-test.js`, `c-3-thieu.js`, `a-2-cham.js`, `c-10-tq.js`, `b-3-lop.js` (`veDau`).

## 3. Bảng tệp

| Tệp | Đổi gì |
|---|---|
| **40a-1** `server/src/cham/thieuDiem.ts` (mới) | quyền, đọc danh sách |
| `shared/domain/thieuDiem.ts` (mới), `index.ts` | hàm gập `gomThieuDiem` |
| `server/src/cham/canCham.ts` | `coThieuDiem`, `lopCuCua`, `tuanDenLop` |
| `server/src/routes/index.ts` | `GET /cham/thieu-diem`; tham số `den`, tuần mở sẵn ở `/cham/lich-test` |
| `server/src/fasttrack/attempts.ts` (`classScoreSheet`), `normal/regular.ts` (`regularSheet`) | `lopNay` của từng HV; tên GV theo cột |
| `web/src/modules/test/LichTestTab.tsx` | bố cục, một trang cho mọi đường vào |
| `web/src/modules/test/lichTest/KhoiThieuDiem.tsx` (mới), `HangLop.tsx`, `KhoiNo.tsx`, `NhomDau.tsx`, `kieu.ts` | khối, hàng lớp, đầu nhóm |
| xoá `lichTest/DaiSo.tsx` | dải số |
| `web/src/modules/cham/LuoiFT.tsx`, `LuoiThuong.tsx` | chỉ dòng phụ dưới tên, tên GV dưới đầu cột |
| `web/src/modules/classes/DauTrangLop.tsx`, `server/src/classes/classes.ts` | dòng Thiếu điểm, cờ `coThieuDiem` |
| `web/src/modules/worklist/TongQuanVai.tsx` · `fasttrack/absence.ts`, `skillSchedule.ts` (máy chủ), `shared/i18n/en/*` | hai lỗi Tổng quan |
| `web/src/index.css`, `shared/huongDan/gv.ts`, `ql.ts` | nền hai tầng, cột; mục "Lịch thi thật" |
| **40a-2** `fasttrack/HopNhapDiemHop.tsx`, `cham/thaoTacO.tsx` | hộp Fast Track |
| `fasttrack/ScoreEntry.tsx` (`ODiemThuong`), `cham/LuoiThuong.tsx` (`DongThuong`, `useLuuThuong`) · xoá `NutVangNoi.tsx` | lưới lớp thường |
| `shared/domain/thaoTacMt.ts` | `nutTaiO` |

Phép kiểm mới: `server/src/tests/prDot40a1.tests.ts`, `prDot40a2.tests.ts`, khuôn `prDot46.tests.ts`, thêm vào `run.ts` bằng `bocTep`. Lệnh: `node node_modules/typescript/bin/tsc -p tsconfig.build.json && PISA_CHI_TEP=prDot40a1 node dist-server/server/src/tests/run.js`.

## 4. PR 40a-1 · Trang và khối

**Việc 1 · Hàm gập Thiếu điểm.** `shared/domain/thieuDiem.ts`.
```ts
export type DongThieu = { classId: number; lop: string; cn: number | null; khung: 'ft' | 'thuong'; tuan: string; periodId: number;
  bai: string; dot: string; kn: string; ct: string | null; gvId: number | null; gv: string | null; chung: boolean; han: string | null;
  tong: number; hv: { id: number; ten: string; lopNay?: string }[] };
export function gomThieuDiem(ds: readonly DongThieu[], tuanNay: string): { hv: number; bai: number; lop: HangThieuLop[]; gv: HangThieuGv[] };
```
- `ds`: một dòng = lớp × tuần × bài × kỹ năng nhập (`writing1`, `writing2` riêng) × người giữ. MT2 và MT3 của lớp cùng tuần gộp một dòng, `dot` = "MT3, MT2".
- `hv`, `bai`, góc Theo lớp chỉ tính tuần **trước** tuần này. Tuần này chỉ vào cột "Speaking tuần này" của góc Theo GV. L, R, W tuần này không hiện (còn trong hạn, đúng khung).
- `gvId` null và `chung` → nhóm "Speaking chưa ai nhận", đếm **một lần**; `gvId` null, không `chung` → "Chưa có GV".
- Chưa chấm = cả nhóm chưa ô nào có điểm (`hv.length === tong`); còn lại là Chấm thiếu.
- Xếp lớp: hạn gần nhất trước, rồi nhiều bài. Xếp GV: nhiều bài trước, hai nhóm không tên ở cuối.
- **Đỏ `D40a1-1`** (`tuanNay` = `2026-12-21`): lớp A tuần 14/12, L thiếu 3/12 (GV 1), R thiếu 12/12 (GV 2), S chung thiếu 2/12, cùng nằm trong 12 HV; lớp B tuần 21/12, S của GV 1 thiếu 5/5, L của GV 2 thiếu 5/5 → `hv` 12, `bai` 17, `lop` 1 dòng (A, 17 bài). GV 1: số bài 3, chưa chấm 0, chấm thiếu 3, Speaking tuần này 5. GV 2: 12, 12, 0, 0. "Speaking chưa ai nhận": 2.

**Việc 2 · Đường Thiếu điểm và quyền.** `server/src/cham/thieuDiem.ts`; `GET /cham/thieu-diem?branchId&classId&tvv`.
```ts
export function lopXemThieuDiem(p: Principal, branchId?: number | null): { ql: number[]; chuNhiem: number[] };
export function thieuDiem(p: Principal, o: { branchId?: number | null; classId?: number | null; tvv?: number | null }, today?: string):
  { chiChuNhiem: boolean; tuanNay: string; ds: DongThieu[] };
```
- Quyền một chỗ: lớp `ql` = `qlDiem(boVaiCx(p), { classId })` (Head, GĐCN, Admin, Quản trị; bỏ BPXL, CX), lớp `chuNhiem` = `isCoreTeacherOf(p, classId)`. Duyệt `bangLop()`, gồm lớp đã kết thúc còn nợ. TVV, GV bộ môn: hai mảng rỗng.
- Có `classId` ngoài hai mảng → `forbidden` 403. Không có `classId` → chỉ trả phần được xem, rỗng thì `ds: []`.
- Đọc: `noDiemKemTuan(p, today, ids)` → một câu lấy HV, `kind`, `attempt_no` của các `attemptId` kèm `LOP_NAY_SQL` → một câu lấy lượt cùng lớp, kỹ năng, tuần còn phải thi để ra `tong` và `periodId` → một câu tên GV. Dùng `theoLoJson`, không hỏi theo dòng. `tvv` lọc cả `hv` lẫn `tong` bằng `emCuaTvv`; tham số đi qua `tvvLoc` như `/cham/lich-test`; `branchId` qua `cnBpxl`.
- `lichTest` trả thêm `coThieuDiem: boolean` (hai mảng không rỗng, 0 câu): web chỉ gọi đường này khi true.
- **Đỏ `D40a1-2`** (DB demo): Head MB có tổng `hv.length` tuần trước tuần này = số ô `noDiemKemTuan` cùng lớp, cùng điều kiện; GVCN gọi `classId` lớp khác → 403, lớp mình → 200 và có cả kỹ năng người khác dạy; GV bộ môn, BPXL, CX, TVV `coThieuDiem` false và gọi thẳng `classId` → 403; Head MB truyền `branchId` CP → `ds` rỗng. `D40a1-3`: hai GV Speaking cùng chi nhánh, một ô S chung → đúng một dòng, `hv.length` 1. `D40a1-4`: đổi `branchId` MB → CP với Quản trị thì tập lớp của `/cham/thieu-diem` và `/cham/lich-test` cùng đổi, không còn lớp MB.

**Việc 3 · Khối Thiếu điểm.** `KhoiThieuDiem.tsx`, đầu trang Test, trên hàng lọc.
- Thanh "Thiếu điểm · n HV · n bài", vạch trái vàng, **gập sẵn** mỗi lần vào; GVCN có chữ mờ "Lớp chủ nhiệm". Bấm cả thanh để mở. Đang tải lần đầu: giữ chỗ một dòng, không ghi "đã đủ". Lỗi: một dòng kèm Thử lại.
- `bai` = 0 → một dòng chữ xanh "✓ Đã chấm đủ", không khung, không bảng.
- Theo lớp (mặc định): Lớp · Tuần · Đợt · Thiếu (kỹ năng + GV) · Số bài · Hạn gần nhất. Theo GV: GV · Lớp · Số bài · Chưa chấm · Chấm thiếu · Speaking tuần này · Hạn gần nhất; bấm GV mở từng lượt có tên HV.
- Quá 11 dòng thì hiện 8 rồi "Còn n lớp" / "Còn n GV". Cột chia bằng `minmax`, số và ngày thẳng phải. Không nút Nhắc, không chữ "Mở".
- Bấm dòng lượt → `duongLichTest({ classId, periodId })` ngay trang này. Chừa chỗ một dòng cuối khối cho 41a, phiếu này chưa vẽ gì.

**Việc 4 · Một trang cho mọi đường vào.** Nay `classId` lọc còn một lớp ("Lớp: X ✕"). Đổi: trang luôn đủ, lớp đó mở sẵn, cuộn tới, tô sáng một nhịp.
- Web gửi `den=<id>` thay `classId` tới `/cham/lich-test`; đường dẫn trên thanh địa chỉ và `duongLichTest` **không đổi** (link cũ, chuông, `/nhap-diem/*`, `PanelGvTre`, `MockDetailPage` vẫn chạy). Máy chủ vẫn hiểu `classId` như cũ (phép kiểm cũ giữ nguyên).
- Có `den`, không có `periodId`: `tuanDenLop(p, classId, today): string` trả tuần cũ nhất còn ô của người xem ở lớp đó (`noDiemKemTuan` + `oCuaToi`; người xem không chấm: mọi ô), không còn thì tuần này. `den` ngoài "Lớp tôi dạy" → phạm vi trả về `tat-ca`.
- **N475:** `lichTest` có `den` trả thêm `lopCuCua: number[]` = lớp khác còn giữ bài của HV đang học ở `den` (một câu, khuôn `LOP_NAY_SQL`, chỉ khi có `den`). Tuần đang xem không có hàng lớp `den` thì mở hàng các lớp này. Lưới: HV đã sang lớp khác có dòng phụ "nay ở {lớp}" (chữ `en/dot33d.ts` đã có); hàng MT0 ghi "MT0". Góc Theo GV cũng ghi "nay ở".
- `khungLichTestMacDinh`: truyền `theoLop: null`, vì vào bằng lớp nào cũng thấy cả hai khung (N471).
- Giữ hỏi trước khi mất ô chưa lưu (`useChanRoiNhap`, `hoiBo`) khi bấm dòng Thiếu điểm sang tuần khác.
- **Đỏ `D40a1-5`:** `lichTest` với `den` của lớp MB FT 101 trả cùng danh sách `lop` như không có `den`; HV thi S ở lớp cũ rồi sang lớp mới, vào `den` = lớp mới → `lopCuCua` có lớp cũ, `lopNay` của HV = mã lớp mới; lớp có ô nợ tuần 31/08 và 07/09 (`TODAY` 14/09) → `tuanDenLop` = `2026-08-31`.

**Việc 5 · Bố cục trang và tuần mở sẵn.** Thứ tự: khối Thiếu điểm · hàng lọc · Quá hạn chấm · Tuần này (hoặc mã tuần) · Tuần trước · Speaking chưa ai nhận · dòng "MT cũ chưa nhập".
- **Hàng lọc giữ y web** (N496 ⑫): ô tuần `WeekPicker` có ‹ ›, công tắc khung, Còn trống · n, Lớp tôi dạy | Mọi lớp, chi nhánh có icon, TVV "Tất cả HV", Mở tất cả lớp. Bỏ: `DaiSo`, `DanhSachNguon` "Quá hạn chấm", link "Lịch thi thật ›", chip "Lớp: X ✕". Ô chi nhánh của GV chỉ có chi nhánh mình dạy (`BranchFilter` `trongQuyen`).
- **Tuần mở sẵn** (N471, N478 câu 4): đường không có `periodId` và `den`; `ngayMoTest` lùi tuần mà tuần trước không còn bài của người xem (`tongQuan.conPhaiCham` = 0) thì trả tuần này. Chỉ tính **lúc mở trang**: lần lưu đầu tiên web ghim `periodId` vào đường dẫn, `useApi` để `giuCu` cho lần đổi đó, để trang không nhảy tuần và không mất chữ đang gõ.
- **Tuần trước:** xem tuần này, người xem có phân công, `chamTuanNay` còn hàng `conBaiCuaToi` > 0 → nhóm "Tuần trước · mã" dưới Tuần này, cùng `HangLop`.
- **Speaking chưa ai nhận:** GV Speaking (`phan.khac.chamCheo`, không có `phan.toi` còn bài) → tách các hàng đó thành nhóm riêng, không gọi thêm.
- `baoDaLuu` gọi lại `/cham/lich-test` và `/cham/thieu-diem` (khi khối đang có bài) trong cùng nhịp gộp 1,5 giây.
- **Đỏ `D40a1-6`** (gọi HTTP): GV chỉ dạy L còn 1 ô tuần 07/09 → `tuan.weekStart` `2026-09-07`; nhập nốt ô đó → `2026-09-14`; có `periodId` tuần 07/09 → vẫn `2026-09-07`. Soi nguồn: `LichTestTab` không còn `DaiSo`, `duongLichThi`, `/cham/lich-test/qua-han`.

**Việc 6 · Hàng lớp hai tầng.** `HangLop.tsx`, `KhoiNo.tsx`, `NhomDau.tsx`, `index.css`.
- Cột: Lớp · Đợt · Hạn chấm · Tiến độ (+ "n bài chờ duyệt dời") · Còn lại. Cột cuối thay viên trạng thái bằng chữ: "Bạn · n bài", "Còn n bài", "GV khác · n bài", "✓ Đã chấm đủ"; ô lưu hỏng vẫn ưu tiên "n ô chưa lưu" đỏ. Mỗi lượt ở cột Đợt là một link (`DotChinh`), không chỉ lượt đầu.
- Nền hàng lớp `--tang-cha`, danh sách HV `--tang-con` (39a-2 khai hai biến; chưa có thì thêm theo `DESIGN.md` T1). Bỏ nền pha `--accent-soft` ở `.lt-hang`, bỏ `--surface-2` ở `NhomDau`. Đang mở: vạch trái, không đổi nền. Tên lớp 16 px đậm, `di-trang`. Mũi mở `MuiTenMo`.
- Lưới Fast Track: dưới tên kỹ năng ở đầu cột có tên GV nhỏ ("Bạn" nếu là mình), lấy từ `nguoiGiuO` ở `classScoreSheet`; Speaking Mock giữ ô "GV chấm S".
- "chờ GV…", "chờ chấm" chữ mờ, không vàng. Đo 1280, 1440, 1920 và mở ở 1280 rồi kéo rộng: chữ không đè cột.
- **Đỏ `D40a1-7`:** hàm thuần `chuConLai(l, chuaLuu)` ở `HangLop`: phần tôi 3 → "Bạn · 3 bài"; tôi 0, khác 4 → "GV khác · 4 bài"; quản lý còn 5 → "Còn 5 bài"; còn 0 → "✓ Đã chấm đủ"; `chuaLuu` 2 thắng tất cả.

**Việc 7 · Hồ sơ Lớp, Tổng quan, bản Anh, hướng dẫn.**
- `DauTrangLop`: dưới dải số một dòng "Thiếu điểm **n HV**" · từng đợt "MT3 · n HV ›" · "n HV thiếu từ 2 MT"; 0 thì không vẽ. Gọi `/cham/thieu-diem?classId=` chỉ khi `viewer.coThieuDiem` (máy chủ `classes.ts` tính bằng `lopXemThieuDiem`, 0 câu; cờ `canPlanWeek` có cả BPXL nên không dùng). Bấm → trang Test đúng lớp, đúng tuần (42b đổi sang tab Mock Test sau).
- `KhoiGiaoVien.tenGvO`: `ownerVai` có `teacher` → `/giao-vien/:id` như nay. Không có → `/cong-viec?nguoi=<id>` khi người xem mở được việc của người khác (`nav.workOps`, `workCx`, `workChamDiem`), còn lại chữ thường. Đầu cột "Meeting" → "Họp".
- Câu cảnh báo ghi vắng (`canhBao` ở `absence.ts`, `checkSkillWeekMove`) đi qua `t()` với tham số, thêm bản Anh; `cauDaGhiVang` không đổi.
- Hướng dẫn: hai mục `test-lich-thi-that` (`gv.ts`, `ql.ts`) chỉ sang Học viên › Lịch thi; thêm một câu về Thiếu điểm cho quản lý và GVCN.
- **Đỏ `D40a1-8`:** việc quá hạn của TVV → link không chứa `/giao-vien/`; của GV → vẫn `/giao-vien/`. `D40a1-9`: ngôn ngữ Anh, ghi vắng có cảnh báo trùng tuần → câu trả về không còn chữ có dấu tiếng Việt (trừ tên HV).

## 5. PR 40a-2 · Hộp chấm và lưới

**Việc 8 · Luật nút tại ô.** `shared/domain/thaoTacMt.ts`:
`nutTaiO(o: { dungO: boolean; coDiem: boolean; coVang: boolean; ghiVangDuoc: boolean; vuaLuu: boolean }): 'vang' | 'ba-cham' | 'da-luu' | null`.
**Đỏ `D40a2-1`:** đứng ô trống ghi vắng được → `vang`; ô trống không ghi được → `ba-cham`; có điểm hoặc đang vắng → `ba-cham`; `vuaLuu` thắng → `da-luu`; không đứng ô, không vừa lưu → `null`.

**Việc 9 · Lưới lớp thường.** Bỏ `NutVangNoi`; nút nằm **đúng chỗ ô tổng "/40"** của ô đang đứng, rộng bằng nhau, hàng không nhảy.
- Ô tổng riêng từng HV **vẫn còn** (đề khác): vẫn trong DOM, Tab từ ô điểm sang thì nút nhường chỗ, gõ được như nay. Thứ tự Tab giữ: điểm → tổng → ⋯.
- Nhãn nút là `chuNutVang` ("Vắng → W3 SEP"): lớp thường vắng thì **dời tuần kế** (N38), không huỷ như chữ trong khung. ⋯ cạnh nút giữ đủ mục.
- Rời ô là lưu (đã có). Vừa lưu: "✓ Đã lưu · Hoàn tác" tại ô tới khi sang ô khác hoặc hết 10 giây; ô vẫn sửa được. Hoàn tác dùng chính `r.dao` của `thongBaoSuaDiem`, ô mới có điểm lần đầu thì gửi `{ score: null }` như xoá trống; máy chủ không trả `dao` khi đè điểm (lần sửa có hệ quả) thì chỉ hiện "✓ Đã lưu". Có dấu tại ô thì không bật thêm toast cho lần sửa thường; toast vắng, huỷ, xoá điểm giữ.
- Sai số: viền đỏ và "Từ 0 đến n" dưới ô (`DongLoiNhap`), chữ đang gõ không mất. Bấm nút dùng `onMouseDown` + `preventDefault` như nay để không lưu nhầm trước khi ghi vắng.
- **Đỏ `D40a2-2`:** lưu 30/40 đè 25/40 rồi Hoàn tác → 25/40, đúng người nhập cũ; ô trống lưu 30 rồi Hoàn tác → ô trống, còn trong Thiếu điểm. Soi nguồn: không tệp web nào còn `NutVangNoi`.

**Việc 10 · Hộp chấm Fast Track.** `HopNhapDiem`: nút Vắng xuống **chân hộp**: `[Vắng → tuần]` (vàng, trái) · `[Lưu · đóng]` · `[Lưu · bài tiếp ›]` (chính, phải). Chỉ hiện khi ô chưa có điểm và ghi vắng được (`nutVang` như nay); ô đã có điểm thì Vắng vẫn ở ⋯. Enter vẫn là Lưu · bài tiếp.
- ⋯: Bỏ vắng · Khôi phục · Dời lịch · Huỷ điểm (đỏ, vẫn hỏi một lần). Người bỏ được kỹ năng (`duocBoKyNang`: Head, Admin đúng chi nhánh) thêm "Xoá {kỹ năng} khỏi {đợt}", mở `HopThaoTacMt` `bo-ky-nang` đã có. Cờ `quyen.boKyNang` do `classScoreSheet` trả; không cờ thì ẩn.
- Chữ dài nhất "Vắng → W3 SEP" cùng hai nút vừa một hàng ở hộp 440 px; thiếu chỗ thì nút Vắng xuống hàng riêng, không cắt chữ.
- **Đỏ `D40a2-3`:** cờ `boKyNang`: Head MB, Admin MB đúng; GV, GVCN, BPXL, Admin chi nhánh khác sai. Chạy lại `dot26Vang`, `r1LuuTiep`, `prKiemTay1011`, `scripts/kiem-hop-neo.mjs`.

## 6. Thao tác cũ → mới

| Nay | Sau |
|---|---|
| Dải "n/m bài đã chấm", "n quá hạn" | bỏ (N494); số từng lớp ở Tiến độ, Còn lại; quá hạn ở nhóm Quá hạn chấm |
| Bấm "n quá hạn" mở danh sách | quản lý, GVCN: khối Thiếu điểm; mọi vai: nhóm Quá hạn chấm |
| Lịch thi thật › | bỏ (N494); ở Danh sách › Lịch thi |
| Vào bằng lớp: chỉ một lớp, có ✕ | đủ trang, lớp mở sẵn và tô sáng |
| Ô tuần, khung, Còn trống, phạm vi, chi nhánh, TVV, Mở tất cả lớp, Xuất Excel… | giữ |
| MT cũ chưa nhập, Lớp tiếp ›, cột S Ex, "Còn chờ", GV chấm S, dời chờ duyệt | giữ |
| Viên Chờ bạn chấm / Đang chấm / Đã chấm | chữ ở cột Còn lại |
| Nút Vắng nổi dưới ô | tại chỗ "/40" (thường), chân hộp (Fast Track) |
| Gõ "-", nhận xét, tổng riêng, Lịch sử, Huỷ điểm, Khôi phục | giữ |

## 7. Năm chỗ dễ sai
1. Speaking chung đếm theo từng GV Speaking → số phồng: `D40a1-1`, `D40a1-3`.
2. GVCN thấy lớp khác hoặc CX, BPXL lọt vào vì có `plan.week`: `D40a1-2`.
3. Vừa chấm xong ô cuối, trang nhảy sang tuần này giữa lúc gõ: `D40a1-6` + ảnh bấm thật.
4. Bài lớp cũ biến mất khi vào bằng lớp mới: `D40a1-5`.
5. Nút Vắng che ô tổng làm mất chỗ gõ đề khác, hoặc bấm nút lại lưu trước: `D40a2-1`, `D40a2-2` + ảnh dùng bàn phím.

**Phép kiểm cũ phải soi:** `prDl`, `prMoTatCa`, `prHk2`, `prMt`, `prMta`, `prMon`, `prEn` (soi nguồn `LichTestTab`, `KhoiNo`) · `prDot33a` (tuần mở sẵn) · `prHd` (mục hướng dẫn) · `prDot39g`, `prNenPanel` (nền, mũi mở) · `dot26Vang`, `prChanRoiNhap`, `prW1GopTaiLai`. Sửa chữ soi được, không bỏ điều đang kiểm. `oQuaHanCham`, `dsQuaHanCham` và đường `/cham/lich-test/qua-han`: web thôi gọi, máy chủ **giữ** (sáu tệp kiểm dùng làm mốc số); ghi vào Việc để sau.

## 8. Tốc độ + compute
- Quản lý, GVCN: `/cham/thieu-diem` thay `/qua-han`, số lời gọi không tăng. GV bộ môn, TVV, CX, BPXL: bớt một. Hồ sơ Lớp: thêm một lời gọi, chỉ GVCN và quản lý.
- `/cham/lich-test`: 0 câu thêm khi không có `den`; GV L, R, W đã chấm hết tuần trước tính hai tuần lúc mở trang (chấp nhận, một lần). Có `den`: thêm tối đa một câu và phần đọc của `noDiemKemTuan` một lớp; đọc cả trang thay một lớp nên dòng đọc tăng, ghi số.
- `/classes/:id/cham`: tối đa một câu thêm (tên GV; `lopNay` là cột kèm). Không nâng trần cũ ở `tocDoDuong.ts` (QL 30, GVCN 28, GVBM 29, QT 36, TVV 29, CX 32).
- Đường mới: đích ≤ 14 câu, không tăng theo số lớp; trần = max(đo + 10, ⌈đo × 1,3⌉), đo QL, QT, GVCN, một lớp. Đo dòng đọc trước / sau bằng `scripts/do-doc/`. Cỡ thật để so: bản chép 25/12 có 511 lượt còn ô chờ, ở 84 lớp.
- K19: trả lời nhóm câu quyền, chấm test, bàn giao lớp, tốc độ của `docs/pta/cau-hoi-logic.md`.

## 9. Câu cần PTA quyết (chưa trả lời thì làm theo khuyến nghị)
1. **Chấm hết tuần trước thì mở tuần này?** N478 câu 4 bảo có; khung vẫn vẽ tuần trước. Khuyến nghị: làm theo N478, chỉ lúc mở trang.
2. **Nút Còn trống:** phiếu ghi bỏ, khung duyệt sau còn. Khuyến nghị: giữ.
3. **Chữ Vắng ở lưới lớp thường:** khung ghi huỷ bài, luật là dời tuần kế. Khuyến nghị: theo luật.
4. **"Xoá kỹ năng khỏi MT" trong ⋯ hộp chấm:** khung có cho Admin; 14/11 đã rút mục này khỏi ⋯ để khỏi lẫn với Huỷ điểm. Khuyến nghị: thêm lại cho người đã có quyền (Head, Admin), ghi rõ tên đợt.
5. **Dòng Thiếu điểm ở Hồ sơ Lớp:** phiếu chỉ GVCN, khung có cả quản lý. Khuyến nghị: cả hai.

**PTA 26/12:** 1 đến 5 theo khuyến nghị. Câu 4: khung chủ SP duyệt 26/12 có mục này, thắng lời 14/11.

## 10. Lời giao

```text
Bạn làm phần 40a-1 trong repo PISA Tracking. Model Opus 5.6, effort high (phương án B: Sonnet 5.6, xhigh). Trả lời tiếng Việt. Chủ SP đang đi vắng: đừng hỏi, chỗ chưa rõ ghi [XM] rồi làm tiếp.

1. `git fetch`, tạo nhánh `claude/dot-40a-1-trang-test` từ `origin/main`. Kiểm trên `origin/main` đã có `docs/superpowers/specs/2026-12-26-sau-v75/40a-trang-test.md` và PR 39a-2, 39a-3 đã gộp. Thiếu thì dừng và báo.
2. Đọc `CLAUDE.md`; `ke-hoach.md` cùng thư mục, mục 3 và phiếu 40a; rồi `40a-trang-test.md`: các mục đầu, dòng "PTA" ở cuối nếu có (thắng khuyến nghị), và đúng phần của bạn: Việc 1 đến 7. Không làm phần khác.
3. Dựng khung để xem: `node thiet-ke/v75/dung.mjs <tệp ra>`, mở màn 3 và 10. Khung quyết định hình; `plan.md` N471 đến N511 quyết định tính năng; mọi thao tác web đang có phải còn (K11).
4. Làm từng việc: phép kiểm đỏ trước, rồi mới sửa mã; xong việc nào commit việc đó. Gọi skill `thiet-ke` đầu tiên. Mở app bằng dữ liệu mẫu, chụp trang Test vai GV L R W, GV Speaking, GVCN, Head ở 1440 và 1280, sáng và tối, đặt cạnh khung rồi tự soi.
5. Xong mọi việc: gộp `origin/main`, chạy `npm run check` một lần. Đạt là EXIT 0 và mọi bước `kiem-*` đều xong.
6. Ghi `ban-giao-40a-1.md` (có mục "Để bấm thử cuối") và `khop-khac.md` cùng thư mục; push nhánh, mở PR NHÁP. Mô tả PR có bảng câu K19, dòng "Tốc độ + compute" với số đo trước và sau, dòng cuối của check. Rồi dừng, không tự gộp.

Chỗ kế hoạch chưa nói thì chọn cách ít đổi nhất và ghi [XM] vào tệp bàn giao. Không deploy, không ghi DB thật, không đọc `.env`, không commit ảnh, không ghi tên thật HV, GV. Commit và PR không có dòng ghi công.
```

**40a-2:** cùng lời trên, đổi: phần `40a-2` · nhánh `claude/dot-40a-2-o-cham` · bước 1 kiểm PR 40a-1 đã gộp · bước 2 làm Việc 8 đến 10 · bước 3 mở màn 3 (hộp chấm, lưới lớp thường) · bước 4 chụp hộp Fast Track (ô trống, có điểm, đang vắng) và lưới lớp thường (đang đứng, vừa lưu, sai số) · tệp `ban-giao-40a-2.md`.
