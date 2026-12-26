# 42b · Hồ sơ Lớp, Mock Test theo từng HV

> Khung v75 đã duyệt (N506), màn 8. Làm từng việc, đánh dấu `- [ ]`, phép kiểm đỏ trước. Skill: `thiet-ke` đầu tiên, `karpathy-guidelines`, `ponytail` (lite ở giao diện). Tên hàm đọc ở nhánh gộp 39 lượt 1; lệch dòng thì tìm theo tên.

## 1. Đích
Mở lớp là thấy ngay: mấy HV đạt, mấy HV SOS, ai sắp vào, sắp đi và còn nợ bàn giao gì. Điểm mỗi HV nằm một dòng, bấm số nào sửa đúng số đó, không phải lật từng đợt MT. SOS của lớp trả lời được "HV này có khá lên không".

## 2. Cách làm và vì sao
- **Mock Test không thêm đường API.** `dongRoster` (`classes.ts`) đã trả `timeline`: mọi MT của lộ trình, đủ điểm từng ô, mức SOS, kỳ vọng. Dùng `timeline`, **không dùng `history`**: `history` cắt còn 3 MT đã có điểm, mà bản chép có 226 / 805 lộ trình trên 3 MT (nhiều nhất 8). Chỉ thêm hai trường tính từ dữ liệu đã đọc.
- **Lịch sử SOS cũng lấy từ `timeline`,** nên MT cũ không có việc phối hợp vẫn đủ thanh. `/classes/:id/phoi-hop-sos` (đang gọi khi mở tab) chỉ góp tuyến, hạn, ngày xong, ghép theo `attemptId`.
- **Dải Sắp chuyển** thêm một vế vào câu UNION có sẵn của `daiLop`, không thêm lượt đọc.
- **Phiếu MT tại chỗ** là chính thân trang `/mock-test/:id`, tách ra và bọc `KhungPanel`. Nhờ vậy giữ đủ Chỉnh lịch, Khôi phục, Dịch, không phải viết lại.
- **Sửa phiếu gốc:** bảng Tổng hợp (`BangHoSoLop`) vốn đã theo từng HV. Chỗ xếp theo đợt MT là khối cuối trang `KhoiDiemLop` → `DiemTheoLop`.

| PR | Nhánh | Gồm | Cần trên main |
|---|---|---|---|
| **42b-1** | `claude/dot-42b-1-mock-test` | Việc 1 đến 5 | 41c, 40a-1, 40c-1, 41a, 41b, 39c, 39g |
| **42b-2** | `claude/dot-42b-2-sap-chuyen-sos` | Việc 6 đến 10 | 42b-1, 40b |

- Model Opus 5.6 · high. Phương án B: Sonnet 5.6 · xhigh. **Migrate: không. Quyền: không đổi.** PTA chạy `/code-review high` cho 42b-2 (câu SQL của `daiLop`).
- **Không chạy cùng:** 42a, 42c, 42d (làm sau 42b), 42e (`ClassYThucCard`), 43a, 43b (`BanGiaoPanel`, `CuoiKhoaLop`), và mọi phiếu ở cột "Cần trên main".
- **Không làm:** Phân tích lớp (39c) · cột Công việc (41c) · bốn tầng vi phạm (40b) · Tiến độ trên lớp, Báo cáo (42d) · TVV hỏi ba bước (42e) · thanh "Chọn tất cả" của Chốt lộ trình, panel Bàn giao (43b) · Hành trình (43a).

**Đọc:** `ke-hoach.md` mục 3, phiếu 42b · `../2026-12-26-gop-y-v75/` `lan-2.md` D, `lan-4.md` D2 và Dùng chung, `lan-5.md` 1 và 2, `lan-6.md` 1, `lan-7.md` 4 và 5 · `plan.md` N477 (12), N480, N487 ④, N494, N495, N496 ① ③, N497 ②, N498 ①, N501 ④, N506 ④ · `DESIGN.md` T1 đến T7 · khung `thiet-ke/v75/y/b-3-lop.js`, `b-3-dau-ra.js`, `b-0-chung.js` (`nhomHv`, `moPhieu`), `b-1-dung-chung.js` (`B.soSos`).

## 3. Bảng tệp

| Tệp | Đổi gì |
|---|---|
| **42b-1** `shared/domain/hoSoLopMt.ts` (mới), `index.ts` | chọn MT gần nhất / MT cũ, chữ ô chờ |
| `server/src/classes/classes.ts` (`dongRoster`) | `timeline` thêm `cho`, `truot`, `vangCu` |
| `web/src/modules/classes/BangMockTest.tsx` (mới) | bảng Mock Test |
| `classes/BangHoSoLop.tsx`, `TenEm.tsx` | cột Tổng hợp, mũi đầu dòng |
| `classes/TabHocVienLop.tsx`, `ClassOverviewPage.tsx`, `DauTrangLop.tsx` | bốn cách xem, đầu lớp, bỏ khối theo đợt ở Fast Track |
| `fasttrack/PhieuMt.tsx` (mới, tách từ `MockDetailPage.tsx`) | phiếu MT |
| **42b-2** `shared/domain/soSos.ts` (mới) | so đợt SOS |
| `shared/domain/chuyenLop.ts` (`DaiLop`), `server/src/classes/daiChuyenLop.ts` | `sapChuyen`, `moiVao` |
| `classes/DaiChuyenLop.tsx`, `BangHoSoLop.tsx` | dải, nhãn Mới vào / Chuyển đi |
| `shared/domain/hocVienLop.ts` (`TAB_HO_SO_LOP`) | tách tab |
| `yThuc/ClassYThucCard.tsx`, `yThuc/BangSosLop.tsx` (mới) | hai tab, bảng SOS |
| `shared/domain/quanLyHocVien.ts`, `classes/thaoTacDongHocVien.tsx`, `students/StudentDetailPage.tsx` | ⋯ chia tầng |
| `web/src/index.css`, `shared/i18n/en/*`, `shared/huongDan/*`, `server/src/tests/tocDoDuong.ts` | nền, cột, chữ, trần |

Phép kiểm mới: `server/src/tests/prDot42b1.tests.ts`, `prDot42b2.tests.ts`, thêm vào `run.ts` bằng `bocTep`. **KIỂM** = `node node_modules/typescript/bin/tsc -p tsconfig.build.json && PISA_CHI_TEP=<tệp> node dist-server/server/src/tests/run.js`.

## 4. PR 42b-1 · Đầu lớp, Tổng hợp, Mock Test, phiếu MT

### Việc 1 · Dữ liệu và hàm thuần
- [ ] `dongRoster`, nhánh Fast Track, mỗi mục `timeline` thêm (0 câu, từ `cells`, `result.verdicts`, `vangCu` đã có): `cho: string[]` = ô phải thi, chưa điểm, không vắng / huỷ, `awaitingScore(progress)`; `truot: AssessedSkill[]` = `verdicts` có `passed === false` (W1 + W2 là một `writing`).
- [ ] `hoSoLopMt.ts`:
```ts
export function mtCuaBang<T extends { status: string; weekStart: string | null; scoredRequired: number; cho: string[] }>(tl: readonly T[], tuanNay: string): { nay: T | null; cu: T[] };
export function chuCho(o: { kn: string; cuaToi: boolean; gv: string | null }): { loai: 'cham' | 'cho'; chu: string };
```
- `mtCuaBang`: bỏ MT đã huỷ, MT tuần sau; giữ MT có điểm hoặc có ô chờ; mới nhất là `nay`, còn lại mới trước.
- `chuCho`: của mình → "Chấm ›"; người khác → "chờ {tên gọi}"; Speaking chưa ai nhận → "chờ GV Speaking".
- [ ] **Đỏ `42b1-1`** (`tuanNay` `2026-09-14`): MT1 17/08 đủ điểm, MT2 31/08 đủ, MT3 07/09 chưa điểm với `cho` = `['writing2']`, MT4 05/10 kế hoạch → `nay` = MT3, `cu` = [MT2, MT1]. MT3 đã huỷ → `nay` = MT2. Không MT nào → `nay` null. HV có 5 MT đủ điểm → `cu.length` 4 (dùng `history` thì chỉ ra 2). `chuCho({ kn: 'writing2', cuaToi: false, gv: 'Nguyễn Văn A' }).chu === 'chờ A'`.
- [ ] **Đỏ `42b1-2`** (gọi HTTP `/classes/3/roster`): ô W2 trống của MT đã thi nằm trong `cho`; ô vắng, huỷ, không học thì không; `truot.length` = `failedCount` khi `failedCount` khác null.
- [ ] KIỂM xanh. Commit `42b: timeline đủ cho bảng Mock Test`.

### Việc 2 · Đầu lớp
- [ ] Hàng tên: ‹ nguồn · mã lớp · **‹ n/N › ngay cạnh tên** (đang có ở `ThanhTruocSau`, chỉ đổi chỗ) · Fast Track · n HV · tuần · nút · ⋯. Mã lớp, chi tiết "‹ về" giữ.
- [ ] Thẻ hai cột cùng dáng đầu Hồ sơ HV. Trái: **TVV đứng trước**, rồi GVCN và GV từng môn; TVV gom từ `roster[].tvv` (0 request), nhiều TVV thì xuống dòng. Phải: Mock Test "n/m đạt kỳ vọng" · SOS n HV và từng mức · Mock Test kế (mã, tuần) · Ý thức (BPXL không có). **Không lịch học.** Bấm từng số vẫn ra danh sách như nay (`OSo`).
- [ ] "HV" viết cứng ở `meta` và `phu` của `DauTrangLop` đi qua `t('{n} HV')`. Dòng "Thiếu điểm" của 40a: bấm đợt thì mở cách xem Mock Test, lọc đúng đợt (`?che-do=mock-test&loc=thieu-3`), không sang trang Test nữa.
- [ ] **Đỏ `42b1-3`** (đọc mã): `DauTrangLop` không còn chuỗi ` HV\`` hay `</span> HV` ngoài `t(`; TVV đứng trước GVCN trong thẻ. Commit `42b: đầu lớp hai cột`.

### Việc 3 · Bốn cách xem và bảng Tổng hợp
- [ ] `CheDoHocVien` thêm `'mock-test'`. Thứ tự: **Tổng hợp · Tiến độ trên lớp · Mock Test · Kết quả đầu ra LT Normal.** Admin: Tổng hợp, Mock Test. Lớp thường: không có Mock Test. Thông tin lớp giữ cuối cho TVV, CX, Admin (câu ③). Khoá URL cũ `diem`, `tien-do`, `ket-qua`, `thong-tin` không đổi; Kết quả đầu ra vẫn chỉ hiện khi có đợt (`kqdrDot`).
- [ ] `cotCua`: Học viên · Đầu vào · Target · Kết quả (nhãn + MT nhỏ) · Case đang mở (BPXL không) · Ngày thi · TVV · (Phụ huynh như nay) · ⋯. Case đang mở lấy `/cases` đã gọi, bấm mở `NganCase` tại chỗ. HV chưa có TVV: "Chưa có TVV" chữ mờ, không vàng.
- [ ] **`TenEm`: `MuiTenMo` ra ĐẦU dòng,** trước tên, trong ô rộng cố định 28 px; HV không có gì để mở thì ô trống, nên mọi tên thẳng một mép. Soi các nơi khác đang dùng `TenEm` (tìm bằng Grep), không để chỗ nào có hai mũi. Bấm hàng vẫn mở (`bamHang`), vùng mở `MoRongEm` giữ (câu ②).
- [ ] Giữ: chip lọc trên URL, xếp theo cột, Chọn nhiều, HV cũ (`NhomHvCu`), ngày sinh, lộ trình khác lớp, thiếu thông tin, cảnh báo ý thức, HV lưu trữ ở lớp đã kết thúc. Chip "Chưa đủ dữ liệu" đổi tên "Thiếu điểm" theo khung.
- [ ] **Đỏ `42b1-4`**: tách `cacCheDoLop(o: { vai: string | null; thuong: boolean; coDot: boolean }): CheDoHocVien[]` sang `shared`: Head Fast Track có đợt → `diem,tien-do,mock-test,ket-qua`; không đợt thì bớt `ket-qua`; Admin → `diem,mock-test,thong-tin`; TVV → `…,thong-tin`; lớp thường không có `mock-test`. `42b1-5` (đọc mã): trong `TenEm`, `MuiTenMo` đứng trước `Link`. Commit `42b: bốn cách xem, mũi mở đầu dòng`.

### Việc 4 · Bảng Mock Test
- [ ] `BangMockTest({ lop, roster, … })`: Học viên · MT gần nhất (mã, tuần nhỏ) · bốn kỹ năng, **môn của người xem trước**, còn lại L R W S · Overall · Kỳ vọng (±) · Kết quả. Dùng chung `/classes/:id/roster` với Tổng hợp; chip lọc và xếp cột dùng chung hàm, chuyển ra tệp chung khi cần.
- [ ] Mũi đầu dòng chỉ có khi `cu.length > 0`; mở ra MT cũ mới trước, **thẳng cột** với dòng trên, nền `--tang-con`.
- [ ] Từng ô điểm bọc `NutDiemMt` (có quyền thì sửa, không thì xem và Dịch). **Cột W:** số W to; dưới là "W1 5.5 · W2 6.0" chữ nhỏ, **mỗi số một `NutDiemMt`** mở đúng `writing1` hoặc `writing2`; số W tự tính nên không bấm. Thẻ tiêu chí khi rê (`TheTieuChi`) giữ.
- [ ] Ô trống: vắng, huỷ, không học dùng `oHuyVang`, `OKhongHoc` như nay · quá 30 ngày `OChuaCham` của 41a · còn hạn theo `chuCho`, chữ mờ 13 px, **không vàng**, một dòng ("W1 chờ A  W2 chờ B"). Tên GV từ `overview.skillTeachers`; ô của mình = kỹ năng nằm trong `myPending`. "Chấm ›" → `duongLichTest({ classId, periodId })` đúng tuần. MT nhập bù còn trống: "–", người sửa được thì bấm nhập tại chỗ.
- [ ] HV chưa thi: "Chưa có MT", Overall = điểm Đầu vào kèm chữ nhỏ "Đầu vào", Kết quả = MT kế và tuần.
- [ ] Lưu xong gọi `roster.reload()` và phần đầu lớp; dòng đang mở vẫn mở, trang không cuộn.
- [ ] **Bỏ `KhoiDiemLop` ở lớp Fast Track** (câu ①): trang thôi xin phần `diemTheoLuot`. Nút "Nhập điểm" đầu trang đổi thành "Chấm Test", cùng với ⋯ › Nhập điểm, `ngheMoLuoiDiem` và link `?nhap-diem=` đều đi `duongLichTest` đúng lớp, đúng tuần. **Lớp thường giữ nguyên khối.** `DiemTheoLop` còn dùng ở lớp thường và panel, không xoá.
- [ ] **Đỏ `42b1-6`** (đọc mã): `BangMockTest` có `skill="writing1"` và `skill="writing2"`, không dùng `history`; `ClassOverviewPage` chỉ vẽ `KhoiDiemLop` khi `thuong`. `42b1-7` (HTTP): sửa W1 5.5 → 6.5 rồi đọc lại roster: `writing1` đổi, `writing2` giữ, `writing` tính lại. Commit `42b: bảng Mock Test theo HV`.

### Việc 5 · Phiếu MT tại chỗ
- [ ] `PhieuMt({ id, kn, trongPanel, onDong, onDoiLuot, onDoi, dsHv })` = toàn bộ thân `MockDetailPage` (hook, hộp, menu). `MockDetailPage` còn lại: đọc `useParams`, `?kn=`, gọi `PhieuMt`. Chỗ dùng `navigate` để đổi đợt hay sang HV kế: trong panel gọi `onDoiLuot`, ngoài trang như nay. Bài lớp thường vẫn chuyển hướng như nay.
- [ ] Bấm "MT 3" ở Mock Test hoặc Tổng hợp: `KhungPanel` 720, tên HV · MT, ‹ › theo danh sách đang xem. Trong phiếu mở Case hay hộp lịch thì **thay ruột hoặc hộp nhỏ**, không panel lồng panel (K4). Đóng là đứng lại đúng dòng cũ.
- [ ] Giữ: Chỉnh lịch (dời lịch, dời hạn, đưa lại, khôi phục kết quả, khôi phục lượt, Xoá MT), dải Đã huỷ / Đã xoá có Khôi phục, Dịch nhận xét, nhận xét GV phụ trách, Case và PA theo kỹ năng, Lịch sử, S-Expert. Trong panel các cột của `BangKetQuaLuot` xếp dọc như bản màn hẹp, không cuộn ngang.
- [ ] **Đỏ `42b1-8`** (đọc mã): `MockDetailPage` và `BangMockTest` cùng nhập `PhieuMt`; `PhieuMt` không có `useParams`; còn đủ khoá `doi-lich,doi-han,dua-lai,khoi-phuc-kq,khoi-phuc-luot,xoa`. Đường `/mock-test/:id?kn=speaking` vẫn mở đúng dòng.
- [ ] Phép cũ: `PISA_CHI_TEP=prUiHoSoLop,prBangEmGon,prHslMoRong,prHsm,prMtb,prMtGon,prMta,prDl,prDauVao,prBangVanHanh,prOv10a,prDot39g,hocVienLop,prTk,prDh,dot26Vang`. Đo mục 7. Gộp main, `npm run check` một lần, `/code-review high`, `/ponytail-review`. Commit `42b: phiếu MT mở tại chỗ`. `khop-khac.md`, `ban-giao-42b-1.md`, PR nháp.

## 5. PR 42b-2 · Sắp chuyển, SOS, menu

### Việc 6 · Máy chủ Sắp chuyển và Mới vào
- [ ] `DaiLop` thêm:
```ts
sapChuyen: { lenhId: number; studentId: number; ten: string; chieu: 'den' | 'di'; lop: string | null; huong: string; tuan: string;
  phieu: boolean; cho: { ten: string; toi: boolean; mon: string | null }[] }[];
moiVao: { studentId: number; lenhId: number; phieu: boolean }[];
```
- Chỉ lệnh còn chờ (`'cho'`), đi hoặc đến, tuần gần trước. Vào lớp rồi thì lệnh thành `da_chuyen`, tự rời dải. Tạm dừng, Kết thúc học không vào dải.
- `cho` chiều đi: môn chưa ghi (theo `daGhi`, `hoc`, `cung` đã có) + GVCN nếu chưa xác nhận; `mon` null = phần GVCN. Chiều đến: người của lớp cũ; chưa biết tên thì mã lớp cũ. Vế `'di'` mới và các cột thêm nằm trong **câu UNION đang có**.
- [ ] `shared`: `hienMoiVao(o: { vao: string; du: string | null; homNay: string }): boolean`. Đủ bàn giao: tới 14 ngày kể từ ngày muộn hơn giữa vào lớp và đủ. Chưa đủ: tới hết 1 tháng kể từ ngày vào; đã mất thì không hiện lại. Vế `'dich'` đang lấy 14 ngày, nới lên 45; `daNhan` vẫn lọc 14 ngày như cũ.
- HV vào lớp không có phiếu: giữ nhãn "Mới vào" trong tuần đầu như `roster.moiVao`, không có nút Đọc.
- [ ] **Đỏ `42b2-1`:** vào 07/09, đủ 02/09 → 21/09 còn, 22/09 mất; vào 07/09, đủ 20/09 → 04/10 còn, 05/10 mất; chưa đủ → 07/10 còn, 08/10 mất. `42b2-2` (dựng DB): 1 HV đi tuần sau, L đã ghi, R chưa, GVCN chưa xác nhận → lớp cũ `cho` = R và GVCN, GV Reading thấy `toi: true`; lớp mới cùng HV `chieu: 'den'`; huỷ lệnh → hai lớp đều rỗng; tới tuần, chạy `quetLenhDenHan` → rời `sapChuyen`, lớp mới có ở `moiVao`. `42b2-3`: số câu của `daiLop` không tăng, 1 hay 10 HV như nhau. Commit `42b: dữ liệu Sắp chuyển, Mới vào`.

### Việc 7 · Dải Sắp chuyển, nhãn dòng HV
- [ ] Đứng trên bảng, trong thẻ Tổng hợp. Nền `--lop-n`, viền `--lop` (**ngoại lệ có chủ ý của luật ba nền**, N497 ②), gập sẵn: mũi · **Sắp chuyển** · Đến n · Đi n · mép phải "n chờ bàn giao" chữ thường, không vàng; hết nợ thì "✓ Đã bàn giao". Không có HV thì không vẽ.
- [ ] Mở ra: Học viên · Từ / Sang · Tuần · Bàn giao ("✓ Đủ", "Chờ bạn, A", "Không cần") · nút. Mình còn nợ → **Viết bàn giao** (nút chính): `onBanGiao({ mon })` hoặc `{}` với HV đó chọn sẵn (`lenhId`). Còn lại, có phiếu → **Đọc bàn giao** (`docLenh`). Cả hai là `BanGiaoPanel` 720.
- [ ] Dòng HV: "Mới vào" + "Đọc bàn giao" (theo `moiVao`) · HV sắp đi có nhãn nhỏ "Chuyển đi {tuần}". Cả lớp cùng mới vào thì ẩn nhãn như nay (N428).
- [ ] **Dải cũ ở `DaiLopChuyen`:** thay Sắp nhận, Đã nhận, Bàn giao, Bàn giao môn **khi mọi HV của dải đó đã nằm ở Sắp chuyển hoặc Mới vào**. Phiếu của HV đã đi mà người viết còn nợ, hoặc còn sửa được trong 14 ngày, thì dải Bàn giao / Đã chuyển vẫn còn. Giữ nguyên: Chưa chuyển được, Chốt lộ trình, bàn giao đổi GV, Chỉ xem, Sắp dạy.
- [ ] **Đỏ `42b2-4`** (hàm thuần `nutBanGiao(x, laGvcn): 'viet' | 'doc' | null`): còn `toi` → `viet`; không `toi`, có phiếu → `doc`; không phiếu → null. Quét web: `--lop-n` chỉ ở dải này và chỗ đang có. Commit `42b: dải Sắp chuyển`.

### Việc 8 · Tách tab
- [ ] `TAB_HO_SO_LOP`: Tổng kết · Học viên · **Ý thức - Vi phạm** (`y-thuc`) · **Tình hình học tập - SOS** (`tinh-hinh`) · Phân tích lớp · Báo cáo PH. BPXL không có hai tab giữa. `ClassYThucCard` nhận `phan` từ trang, bỏ `TabNho`.
- [ ] **Link cũ còn đúng:** `tabMacDinhLop(s, …, sub?: string | null)`: `y-thuc` với `sub` = `tinh-hinh` hoặc `phoi-hop` → `tinh-hinh`; `mo`, `hv`, `xl` đi theo. Số việc trên tab chia đôi theo `laTh` đang có; tổng hai tab = số cũ.
- [ ] **Đỏ `42b2-5`:** `tabMacDinhLop('y-thuc', false, false, true, 'phoi-hop') === 'tinh-hinh'`; không `sub` → `y-thuc`; BPXL → `hoc-vien`. Sửa phép cũ `hocVienLop` ("3 tab"), `prTk` (TK-9). Commit `42b: tách tab SOS`.

### Việc 9 · Tab Tình hình học tập - SOS (chỉ Fast Track đổi bảng SOS)
- [ ] `soSos.ts`:
```ts
export type DotSos = { attemptId: number; muc: number; kn: string[]; overall: number | null; kyVong: number | null };
export function dotSosCua(tl): DotSos[];   // MT sosLevel >= 1, cũ trước
export function soDotSos(truoc: DotSos | null, nay: { muc: number; kn: string[] }): { loai: 'dau' | 'khong' | 'tien-bo' | 'khong-tien-bo' | 'nang-hon'; phu: string | null };
```
- [ ] **Khối SOS:** Học viên · MT, tuần · Mức · Kỹ năng · Overall · Kỳ vọng · So với đợt trước · Hạn gần nhất; mức cao trước. Màu: ✓ Không SOS, Tiến bộ xanh · Không tiến bộ vàng · Nặng hơn đỏ · Đợt đầu nhạt. HV đang SOS = `standing.sosLevel >= 1`, cùng số với đầu lớp. Hạn = `chuoiTuyen[attemptId].dangO.han`.
- [ ] Bấm dòng: `KhungPanel` 720 chứa `TuyenTaiHs` của đợt đó; HV chưa có tuyến thì mở phiếu MT. **Mũi đầu dòng** mở lịch sử ngay dưới HV: mỗi MT từng SOS một thanh, mới trên cùng, cùng cột, có "xong dd/mm"; gập sẵn; không có đợt cũ thì không có mũi. Bấm thanh mở tuyến đợt đó.
- [ ] **Khối "✓ Không SOS n"** ngay dưới, nền lùi một tầng: Học viên · Từng SOS (mức viền xám, MT) · Kỹ năng · Overall lúc SOS → nay · Không SOS từ. Mỗi đợt một dòng, tên ở dòng đầu. Vào khối khi `standing.sosLevel === 0` và không còn `provisional`. **Không ghi "Hết SOS", "Đã hết SOS".**
- [ ] **Khối Tình hình học tập** dưới cùng: `veTh` như nay, bấm dòng mở khung tuyến của lượt; nút Báo / Hỏi, Sửa, Rút, Hoàn tác, lọc Việc của tôi, Tìm HV giữ. Lớp thường giữ `DongSos` như nay (câu ④).
- [ ] **Đỏ `42b2-6`:** (3, [L, R, W]) → (1, [L]) = `tien-bo`, phụ "SOS 3 → SOS 1"; (3, [L, R, W, S]) → (3, [L, R, W]) = `tien-bo`, "4 → 3 kỹ năng"; (2, [L, R]) → (2, [L, W]) = `khong-tien-bo`, "2 → 2 kỹ năng"; (1) → (2) = `nang-hon`; `truoc` null = `dau`; `muc` 0 = `khong`. `dotSosCua` của timeline có MT nhập bù SOS 2 vẫn ra đợt đó. Quét `web/src/modules/classes`, `yThuc` và `soSos.ts`: 0 chuỗi "Hết SOS", "Đã hết SOS" (`bangLuot.ts` của Phân tích còn "Hết SOS": xem câu ⑦). Commit `42b: bảng SOS so từng đợt`.

### Việc 10 · Kết quả đầu ra tại chỗ, ⋯ chia tầng, chốt phiếu
- [ ] Fast Track: `BangKqdrLopFt` giữ, áp cột và nền mới. **Lớp thường: `CuoiKhoaLop` vẽ ngay trong cách xem Kết quả đầu ra**; `?xem=cuoi-khoa&em=` và mọi "Cuối khoá ›" mở cách xem này. Đang sửa dở mà đổi cách xem thì hỏi như khi rời trang nay. Hiện khi `dai.loTrinh` khác null hoặc link gọi tới; lớp liên tục không có.
- [ ] `tangMenuHv(muc: { key: string }[]): { tang: string; muc: … }[]` ở `quanLyHocVien.ts`: **+ Task** (Việc tuỳ chỉnh, Case, Vi phạm, Xử lý, Tình hình) · **Học tập** (Nhập điểm, Lịch MT, Kết quả thi thật, Bước tiếp, Cuối khoá) · **Hồ sơ** (Sửa thông tin, Đề xuất sửa, Tạm dừng / Kết thúc, Quay lại học, Mở hồ sơ) · **Lớp** (Chuyển lớp, Đề xuất chuyển lớp) · **Lịch sử** · Xoá cuối, đỏ. Tầng rỗng không vẽ. `mucCua` và ⋯ Hồ sơ HV cùng gọi, Danh sách dùng `mucCua` nên tự theo.
- [ ] **Đỏ `42b2-7`:** với mỗi vai (GVCN, GV, TVV, Head, Admin), tập khoá trước và sau khi chia tầng bằng nhau, khoá lạ rơi vào "Hồ sơ" chứ không mất; TVV không có Case, Vi phạm.
- [ ] Đo cột (mục 7), hướng dẫn, chữ Anh. Phép cũ: `PISA_CHI_TEP=prCt,prCt2,prDot25b,prS5fA,prS5fb,prTinhHinh,prP1YThuc,prYt4,prE,prF,prDonB,hocVienLop,prTk,prHvl,prUiHvLop,prVaiB,prLuiB,prEn,prHd`. Thử `daiLop` trên bản chép (K22). Gộp main, `npm run check` một lần, `/ponytail-review`. `khop-khac.md`, `ban-giao-42b-2.md`. PR nháp.

## 6. Thao tác cũ → mới (K11)

| Nay | Sau |
|---|---|
| Lưới "Điểm MT cả lớp" cuối trang, nhập theo đợt | Nhập cả đợt ở Test đúng lớp, đúng tuần; sửa từng số ngay ở Mock Test; lớp thường giữ |
| L R W S, Overall, MT ở Tổng hợp; xếp theo cột điểm | Chuyển sang Mock Test, xếp được như cũ |
| Bấm ô điểm để mở tóm tắt kỹ năng | Bấm số là xem / sửa; tóm tắt mở bằng mũi đầu dòng ở Tổng hợp |
| Bấm "MT3" sang Hồ sơ HV | Mở phiếu tại chỗ; tên HV vẫn sang Hồ sơ HV |
| Trang `/mock-test/:id` | Vẫn còn, cùng thân với phiếu |
| Sắp nhận, Đã nhận, Bàn giao, Bàn giao môn | Dải Sắp chuyển và nhãn Mới vào; HV đã đi còn nợ phiếu thì dải cũ còn |
| Tab Ý thức có hai tab con | Hai tab lớn, link cũ vẫn đúng |
| Dòng SOS "Mở tuyến" tại dòng | Bấm dòng mở khung tuyến 720 |
| Trang Cuối khoá riêng | Trong cách xem Kết quả đầu ra, đủ thao tác |
| Chọn nhiều, Xuất Excel, HV cũ, Thông tin lớp, thẻ ở màn nhỏ | Giữ nguyên |

## 7. Năm chỗ dễ sai, tốc độ

1. Dùng `history` nên HV từ 4 MT trở lên mất MT cũ, mất cả đợt SOS cũ. → `42b1-1`, `42b2-6`.
2. Bấm "W2" mà mở W1, hoặc sửa số W tính sẵn. → `42b1-6`, `42b1-7`.
3. Tách phiếu MT làm rơi Khôi phục / Dịch, hoặc `navigate` trong panel kéo cả trang đi. → `42b1-8`, bấm thử có Hoàn tác.
4. HV đã sang lớp mới mà GV cũ còn nợ phiếu: bỏ dải cũ là không còn chỗ viết. → `42b2-2` thêm ca này: `daChuyen` / `banGiao` vẫn khác null.
5. Link cũ `?tab=y-thuc&sub=phoi-hop&hv=`, `?nhap-diem=`, `?xem=cuoi-khoa&em=` mở ra trống. → `42b2-5`; bấm thử từng link.

**Tốc độ + compute.** Ghi số câu trước / sau, không vượt trần `tocDoDuong.ts`: `/classes/3/roster` 32 (QT 31) · `/classes/{lopFT}/ho-so?phan=overview,roster,diemTheoLuot,hvCu` 71 đến 73, nay bỏ `diemTheoLuot` nên phải **giảm**: thêm dòng đo URL mới, trần = số đo + 10 · `/classes/3/phoi-hop-sos` 21 đến 22, chỉ gọi khi mở tab. 0 đường API mới. Đổi cách xem, mở dòng, mở dải: 0 request. Phiếu MT: như trang cũ, chỉ khi bấm. Dòng đọc của `daiLop` đo bằng `scripts/do-doc/`, trước và sau khi nới 45 ngày.
**Cột** (mọi bảng của phiếu): CSS `minmax` + `min-width`, không đo bằng JS. `scripts/do-thang-cot.mjs` với `HEP=1` (40c thêm) ở 1280, 1440, 1920, và mở hẹp rồi kéo rộng: 0 ô chồng chữ. `kiem.mjs --tu 1280 --bo 63,19` sạch trên tệp vừa sửa. Ảnh 1440, 1280, sáng tối: GVCN, GV bộ môn, TVV, Head, BPXL, Admin.

## 8. Câu cần PTA quyết

| # | Câu | Khuyến nghị; chưa trả lời thì làm theo |
|---|---|---|
| ① | Bỏ hẳn lưới nhập theo đợt ở lớp Fast Track? | Bỏ: N487 ④ thay bảng theo đợt, `luat-moi.md` để chấm ở Test, ở đây chỉ sửa. Lớp thường giữ vì khung không vẽ |
| ② | Khung Tổng hợp không có vùng mở. Giữ `MoRongEm` (điểm theo lượt, Case và PA từng kỹ năng, + Case)? | Giữ theo K11, và phiếu cũng cần mũi ở đầu dòng |
| ③ | Phiếu ghi Admin chỉ Tổng hợp, Mock Test. Cách xem Thông tin lớp của TVV, CX, Admin? | Giữ, đứng cuối: Admin không có chỗ khác để đọc trọn thông tin lớp |
| ④ | Lớp thường không có Overall, kỳ vọng, nên không so đợt được | Giữ khối phối hợp như nay |
| ⑤ | "Không SOS từ" ghi gì? `lan-7.md` ghi "ngày", khung lấy ngày xong tuyến | Tuần của MT đầu tiên không còn SOS (`W2 SEP`, K7): đúng nghĩa cột, có cả khi MT cũ không có tuyến |
| ⑥ | "2 tuần sau khi đủ bàn giao" khi bàn giao xong trước ngày vào lớp | Tính từ ngày muộn hơn; nếu không, nhãn mất ngay lúc HV vừa vào |
| ⑦ | Phân tích (`NHOM_SO_TRUOC.het`, `shared/domain/bangLuot.ts`) còn ghi "Hết SOS", trái N506 ④ | Đổi thành "Không SOS" ở 39c. Khi 42b chạy mà còn thì đổi luôn chữ và bản Anh |

**PTA 26/12:** mọi câu theo khuyến nghị. Câu ①: nút Chấm Test ở đầu lớp mở đúng lớp, đúng tuần nên không mất thao tác nhập cả đợt.

## 9. Lời giao

Hai phiên, chạy lần lượt. Phiên 42b-2 dán cùng đoạn dưới, đổi: `42b-1` → `42b-2` · nhánh `claude/dot-42b-2-sap-chuyen-sos` · danh sách PR cần có → "42b-1, 40b" · "Việc 1 đến 5" → "Việc 6 đến 10".

```text
Bạn làm phần 42b-1 của Đợt 42 trong repo PISA Tracking. Model Opus 5.6, effort high (phương án B: Sonnet 5.6, xhigh). Trả lời tiếng Việt. Chủ SP đang đi vắng: đừng hỏi, chỗ chưa rõ ghi [XM] rồi làm tiếp.
1. `git fetch`, tạo nhánh `claude/dot-42b-1-mock-test` từ `origin/main`. Kiểm trên `origin/main` đã có `docs/superpowers/specs/2026-12-26-sau-v75/42b-ho-so-lop.md` và các PR 41c, 40a-1, 40c-1, 41a, 41b, 39c, 39g. Thiếu thì dừng và báo.
2. Đọc `CLAUDE.md`; `ke-hoach.md` cùng thư mục, mục 3 và phiếu 42b; rồi `42b-ho-so-lop.md`: các mục đầu, dòng "PTA" ở cuối mục 8 nếu có (thắng khuyến nghị), và đúng phần của bạn: Việc 1 đến 5. Không làm phần khác. Số dòng có thể đã lệch: tìm theo tên hàm.
3. Dựng khung để xem: `node thiet-ke/v75/dung.mjs <tệp ra>`, mở bằng trình duyệt, chọn màn 8. Khung quyết định hình; `plan.md` N479 đến N511 quyết định tính năng; mọi thao tác web đang có phải còn (K11). Trái nhau thì theo khung và ghi lại, trừ chỗ phiếu ghi chủ SP hoặc PTA đã chốt. Khung còn chữ "Đã hết SOS": web ghi "Không SOS" (N506 ④).
4. Làm từng việc: phép kiểm đỏ trước, rồi mới sửa mã; xong việc nào commit việc đó. Có giao diện thì gọi skill `thiet-ke` đầu tiên. Mở app bằng dữ liệu mẫu, chụp từng màn vừa sửa ở 1440 và 1280, sáng và tối, đặt cạnh khung rồi tự soi.
5. Xong mọi việc: gộp `origin/main`, chạy `npm run check` một lần. Đạt là EXIT 0 và mọi bước `kiem-*` đều xong.
6. Ghi `ban-giao-42b-1.md` cùng thư mục (có mục "Để bấm thử cuối") và `khop-khac.md`; push nhánh, mở PR NHÁP. Mô tả PR có bảng câu K19, dòng "Tốc độ + compute" với số đo trước và sau, kết quả đo cột, dòng cuối của check. Rồi dừng, không tự gộp.
Chỗ kế hoạch chưa nói thì chọn cách ít đổi nhất và ghi [XM] vào tệp bàn giao. Không deploy, không ghi DB thật, không đọc `.env`, không commit ảnh. Commit và PR không có dòng ghi công.
```
